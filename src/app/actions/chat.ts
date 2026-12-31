'use server'

import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { redirect } from 'next/navigation'
import { audit, getJob, isSupportThread, SUPPORT_NAME } from '@/lib/data'
import { db, must } from '@/lib/db'
import { scheduleSummary } from '@/lib/docs'
import { won } from '@/lib/format'
import { sendAdminPush, sendPush } from '@/lib/push'
import { requireAdmin, requireUser, siteOrigin } from '@/lib/session'
import { isDate, isUuid, str } from '@/lib/validate'
import { ASK_CONFIRM, signalOf } from '@/lib/signals'
import { replyWaitNote } from '@/lib/waitNote'
import { kstDate } from '@/lib/time'
import { badSticker, plainBody } from '@/lib/stickers'
import { badButtons, hasButtonLine } from '@/lib/chatButtons'
import { isRoleSignal } from '@/lib/roles' // ✏️ 사용자 요청 2026-12-22 (#187)
import { companyJob, companyWorkerIds, workerInCompany } from '@/lib/company'
import { DELETED, isDeleted, validMessageId } from '@/lib/deleted'
import type { FormState } from './auth'

const MAX_BODY = 2000
const BURST_LIMIT = 20 // 10분에 이만큼까지 (도배 방지)

/**
 * 근무자 → 담당자 문의. 문의함은 회사마다 따로 (그 회사 관리자만 봄).
 * 공고 화면에서 열었으면 그 공고(와 그 공고의 회사)를 함께 표시
 */
export async function sendInquiry(companyId: string, jobId: string | null, _: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser('/me/chat')
  // 줄바꿈은 \n 하나로 (보내는 방식에 따라 \r\n으로 오는 것)
  const body = str(form, 'body', MAX_BODY).replace(/\r\n?/g, '\n')
  if (!body) return { error: '내용을 입력해 주세요.' }
  // 앱이 보내는 알림 문구(출근 확인 요청·기록 정정 요청 등)인 척하는 메시지는 막음 (담당자 화면이 진짜 요청으로 처리하지 않게)
  if (signalOf(body)) return { error: '이 문구로 시작하는 메시지는 보낼 수 없어요. 앱의 버튼(늦어요·출근 확인 요청·기록 정정)을 써 주세요.' }
  // ✏️ 사용자 요청 2026-12-22 (#187 · 새로 추가): 역할 제안·답('🔁 역할 제안' · '✅ 역할 바꿈' · '🙅 역할 제안 괜찮아요')인 척하는 글도 막음 (답은 '내 근무'의 버튼으로만)
  if (isRoleSignal(body)) return { error: '이 문구로 시작하는 메시지는 보낼 수 없어요. 역할 제안에는 ‘내 근무’에서 답해 주세요.' }
  if (badSticker(body)) return { error: '보낼 수 없는 이모티콘이에요.' }
  // 바로 가기 버튼은 담당자만 보냄 (근무자가 버튼 모양 글을 써도 버튼으로 보이지 않게 막음)
  if (isDeleted(body) || hasButtonLine(body)) return { error: '보낼 수 없는 내용이에요.' }
  const since = new Date(Date.now() - 10 * 60_000).toISOString()
  const [{ count }, job, { data: company }] = await Promise.all([
    db()
      .from('messages')
      .select('id', { count: 'exact', head: true })
      .eq('thread_user_id', user.id)
      .eq('from_admin', false)
      .gte('created_at', since),
    jobId && isUuid(jobId) ? getJob(jobId) : null,
    isUuid(companyId) ? db().from('companies').select('id').eq('id', companyId).eq('active', true).maybeSingle() : { data: null },
  ])
  if ((count ?? 0) >= BURST_LIMIT) return { error: '메시지를 너무 많이 보냈어요. 잠시 후 다시 보내 주세요.' }
  // 공고가 있으면 공고의 회사로
  const cid = job?.company_id ?? (company as { id: string } | null)?.id
  if (!cid) return { error: '문의할 회사를 골라 주세요.' }
  must(await db().from('messages').insert({ thread_user_id: user.id, sender_id: user.id, from_admin: false, company_id: cid, job_id: job?.id ?? null, body }))
  after(async () => sendAdminPush(cid, { title: `💬 ${user.name} 문의`, body: plainBody(body), url: `/admin/chat/${user.id}`, tag: `chat-${user.id}` }))
  // '확정 여부가 궁금해요': 아직 결과 전이면 그 자리에서 정중한 안내 (담당자의 '답장 전'은 그대로 — 확정은 담당자가)
  if (body.startsWith(ASK_CONFIRM.slice(0, 12))) await replyWaitNote(user.id, cid, job?.id ?? null).catch(() => false)
  revalidatePath('/me/chat')
  return { ok: '보냈어요' }
}

/** 관리자 → 근무자 답장 (이 회사 관리자 누구나). 이 회사에 문의했거나 지원한 근무자에게만 */
export async function replyInquiry(userId: string, _: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  if (!isUuid(userId)) return { error: '잘못된 요청입니다.' }
  const body = str(form, 'body', MAX_BODY).replace(/\r\n?/g, '\n')
  if (!body) return { error: '내용을 입력해 주세요.' }
  const { count: asked } = await db().from('messages').select('id', { count: 'exact', head: true }).eq('company_id', admin.companyId).eq('thread_user_id', userId)
  if (!asked && !(await workerInCompany(admin.companyId, userId))) return { error: '이 회사에 문의하거나 지원한 근무자가 아닙니다.' }
  if (badSticker(body)) return { error: '보낼 수 없는 이모티콘이에요.' }
  if (isDeleted(body)) return { error: '보낼 수 없는 내용이에요.' }
  // 바로 가기 버튼: 정해진 목록의 버튼만 · 한 메시지에 3개까지 · 글과 함께
  if (badButtons(body)) return { error: '보낼 수 없는 버튼이에요.' }
  must(await db().from('messages').insert({ thread_user_id: userId, sender_id: admin.id, from_admin: true, company_id: admin.companyId, body }))
  const from = (await isSupportThread(admin.companyId, userId)) ? SUPPORT_NAME : admin.companyName
  after(() => sendPush([userId], { title: `💬 ${from} 답장`, body: plainBody(body), url: `/me/chat?co=${admin.companyId}`, tag: `chat-${admin.companyId}` }))
  revalidatePath(`/admin/chat/${userId}`)
  revalidatePath('/admin/chat')
  return { ok: '보냈어요' }
}

/**
 * 말풍선 아래 '답장 한 번에' 버튼 (지각 알림 → '네, 조심히 오세요.'). 직접 쓴 답장과 똑같이 보냄 (같은 확인을 거침)
 */
export async function sendReply(userId: string, body: string) {
  const form = new FormData()
  form.set('body', body)
  const r = await replyInquiry(userId, {}, form)
  // 보냈는지·못 보냈는지 한 줄로 (전엔 못 보내도 아무 말 없이 그대로였음) — 우리 회사 대화가 아니면 replyInquiry가 막음
  if (isUuid(userId)) redirect(`/admin/chat/${userId}?m=${encodeURIComponent(r?.error ?? '답장을 보냈어요.')}`)
}

/**
 * 이 회사로 온 근무자 문의를 모두 읽음으로 (사용자 요청 2026-11-08 "반복적인 일은 한 번에" — 하나씩 열지 않아도 됨).
 * 이 회사 문의만 · 출근 확인·기록 정정 같은 처리할 요청은 읽음과 상관없이 대시보드 '확인할 일'에 그대로 남음
 */
export async function markAllInquiriesRead() {
  const admin = await requireAdmin()
  const rows = must(
    await db().from('messages').select('id').eq('company_id', admin.companyId).eq('from_admin', false).is('read_at', null).limit(2000),
  ) as { id: number }[]
  if (rows.length) {
    must(
      await db()
        .from('messages')
        .update({ read_at: new Date().toISOString() })
        .eq('company_id', admin.companyId)
        .eq('from_admin', false)
        .is('read_at', null),
    )
  }
  revalidatePath('/admin/chat')
  revalidatePath('/admin')
  redirect(`/admin/chat?m=${encodeURIComponent(rows.length ? `안 읽은 문의 ${rows.length}개를 모두 읽음으로 했어요.` : '안 읽은 문의가 없어요.')}`)
}

/**
 * 문의 메시지 지우기: 내가 보낸 것만 (관리자는 지금 고른 회사에서 내가 쓴 답장만).
 * 지우면 내용은 남기지 않고 양쪽 화면에 '삭제된 메시지예요'로 보임 (대화 흐름은 그대로).
 * 앱이 남긴 현장 알림·요청(늦어요·출근 확인·기록 정정 등)은 처리 기록이라 지우지 않음
 */
export async function deleteMessage(id: number | string): Promise<FormState> {
  const user = await requireUser('/me/chat')
  if (!validMessageId(id)) return { error: '잘못된 요청입니다.' }
  const { data } = await db().from('messages').select('id, thread_user_id, sender_id, from_admin, company_id, body').eq('id', id).maybeSingle()
  const m = data as { thread_user_id: string; sender_id: string | null; from_admin: boolean; company_id: string; body: string } | null
  const notMine = { error: '내가 보낸 메시지만 지울 수 있어요.' }
  if (!m || m.sender_id !== user.id) return notMine
  // 담당자로 쓴 답장은 지금 고른 회사에서만 · 근무자로 쓴 문의(관리자 계정이 다른 회사에 한 문의 포함)는 내 문의함 것만
  if (m.from_admin) {
    if (user.role !== 'admin' || m.company_id !== (await requireAdmin()).companyId) return notMine
  } else if (m.thread_user_id !== user.id) return notMine
  if (isDeleted(m.body)) return { ok: '지웠어요' }
  if (signalOf(m.body)) return { error: '앱이 보낸 현장 알림·요청은 처리 기록이라 지울 수 없어요.' }
  must(await db().from('messages').update({ body: DELETED }).eq('id', id).eq('sender_id', user.id))
  await audit(user.id, 'chat.delete', m.thread_user_id, null, m.company_id)
  revalidatePath('/me/chat')
  revalidatePath(`/admin/chat/${m.thread_user_id}`)
  revalidatePath('/admin/chat')
  return { ok: '지웠어요' }
}

/**
 * 공고 확정자에게 한 번에 공지 (각자의 문의함에 담당자 메시지로 들어감 → 근무자 앱 '문의' 탭에 표시)
 * target: all | date:YYYY-MM-DD (그날 근무자) | pos:배치이름
 */
export async function announceToJob(jobId: string, _: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  if (!(await companyJob(admin, jobId))) return { error: '공고를 찾을 수 없습니다.' }
  const body = str(form, 'body', MAX_BODY)
  if (!body) return { error: '공지 내용을 입력해 주세요.' }
  const target = str(form, 'target', 60) || 'all'
  const apps = must(
    await db().from('applications').select('user_id, available_dates, position').eq('job_id', jobId).eq('status', 'approved'),
  ) as { user_id: string; available_dates: string[] | null; position: string | null }[]
  const day = target.startsWith('date:') ? target.slice(5) : null
  const pos = target.startsWith('pos:') ? target.slice(4) : null
  if (day && !isDate(day)) return { error: '잘못된 요청입니다.' }
  const to = [
    ...new Set(
      apps
        .filter((a) => (day ? !a.available_dates || a.available_dates.includes(day) : true))
        .filter((a) => (pos ? (a.position ?? '') === pos : true))
        .map((a) => a.user_id),
    ),
  ]
  if (!to.length) return { error: '보낼 확정자가 없어요.' }
  must(
    await db()
      .from('messages')
      .insert(to.map((uid) => ({ thread_user_id: uid, sender_id: admin.id, from_admin: true, company_id: admin.companyId, job_id: jobId, body: `📢 공지\n${body}` }))),
  )
  await audit(admin.id, 'job.announce', null, `${jobId} ${target} ${to.length}명`, admin.companyId)
  after(async () => {
    const job = await getJob(jobId)
    // 근무 날이 다 지난 공고(정산 안내 등)는 내 근무 카드에 안 나오므로 알림을 누르면 그 회사 문의함으로 (빈 화면에 내리지 않게)
    const url = job && job.end_date < kstDate() ? `/me/chat?co=${admin.companyId}` : '/me'
    await sendPush(to, { title: `📢 공지${job ? ` · ${job.title}` : ''}`, body, url, tag: `notice-${jobId}` }, { optional: true })
  })
  revalidatePath('/admin/chat')
  return { ok: `${to.length}명에게 앱으로 보냈어요` }
}

/** 예전에 일한 근무자들에게 새 공고 모집을 앱으로 알림 (각자 문의함에 공고 링크와 함께, 이미 지원한 사람은 뺌) */
// ✏️ 정기 개선 2027-01-01 04:35 — 새로 추가: 실제로 보낸 사람(sent)도 돌려줌 → 화면에서 그 줄만 '✓ 방금 알림' (보내는 규칙은 그대로)
export type InviteState = { error?: string; ok?: string; sent?: string[] } | null
// ✏️ 정기 개선 2027-01-01 04:35: 상태 모양만 InviteState로 — 예전: export async function inviteToJob(jobId: string, _: FormState, form: FormData): Promise<FormState> {
export async function inviteToJob(jobId: string, _: InviteState, form: FormData): Promise<InviteState> {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return { error: '공고를 찾을 수 없습니다.' }
  // 이 회사에서 일했던(지원했던) 사람에게만
  const mine = new Set(await companyWorkerIds(admin.companyId))
  const ids = [...new Set(form.getAll('uid').map(String).filter(isUuid))].filter((id) => mine.has(id)).slice(0, 300)
  if (!ids.length) return { error: '알릴 사람을 골라 주세요.' }
  const applied = new Set(
    (must(await db().from('applications').select('user_id').eq('job_id', jobId).in('user_id', ids)) as { user_id: string }[]).map((a) => a.user_id),
  )
  const to = ids.filter((id) => !applied.has(id))
  if (!to.length) return { error: '고른 사람이 모두 이미 지원했어요.' }
  const pay = job.pay_type === 'daily' ? `일급 ${won(job.daily_wage)}` : `시급 ${won(job.hourly_wage)}`
  const body = [
    '📣 새 모집',
    job.title,
    `${scheduleSummary(job)}${job.location_name ? ` · ${job.location_name}` : ''}`,
    pay,
    `지원하기: ${await siteOrigin()}/jobs/${job.id}`,
  ].join('\n')
  must(await db().from('messages').insert(to.map((uid) => ({ thread_user_id: uid, sender_id: admin.id, from_admin: true, company_id: admin.companyId, job_id: job.id, body }))))
  await audit(admin.id, 'job.invite', null, `${jobId} ${to.length}명`, admin.companyId)
  after(() => sendPush(to, { title: '📣 새 모집', body: `${job.title} · ${scheduleSummary(job)}`, url: `/jobs/${job.id}`, tag: `invite-${job.id}` }, { optional: true }))
  revalidatePath('/admin/chat')
  // ✏️ 정기 개선 2027-01-01 04:35: sent 추가 — 예전: return { ok: `${to.length}명에게 앱으로 알렸어요…` }
  return { ok: `${to.length}명에게 앱으로 알렸어요${applied.size ? ` (이미 지원한 ${applied.size}명 제외)` : ''}`, sent: to }
}
