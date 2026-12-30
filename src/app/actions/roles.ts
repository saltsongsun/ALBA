'use server'

// ✏️ 사용자 요청 2026-12-22 (새 파일): 한 행사 안의 역할별 공고 · 역할 제안 (관리자 ↔ 지원자)
//   · 역할마다 공고 하나 (시급·시간·인원·출퇴근·서류·정산은 모두 그 공고 기준 그대로 — 급여 계산 규칙은 바꾸지 않음)
//   · 같은 회사 · 같은 행사명 · 역할 줄이 있는 공고끼리만 묶음 (다른 회사 공고는 절대 안 섞임)
//   · DB 칸·마이그레이션 없음 (역할 = 추가 조건 '역할' 한 줄 · 제안 = 문의함 글)
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { redirect } from 'next/navigation'
import { audit, ensureDocsWhenDue, getJob, releaseDocs } from '@/lib/data'
import { db, must } from '@/lib/db'
import { wageText } from '@/lib/docs'
import { estimateDay, MIN_WAGE_2026 } from '@/lib/pay'
import { low2027, MIN_WAGE_2027 } from '@/lib/wage2027' // ✏️ 사용자 요청 2026-12-30: 2027년 최저임금(10,700원)도 확인 (새로 추가)
import { sendAdminPush, sendPush } from '@/lib/push'
import { requireAdmin, requireUser } from '@/lib/session'
import { companyJob } from '@/lib/company'
import { approvedClashes, clashText } from '@/lib/busy'
import { buttonToken } from '@/lib/chatButtons'
import { fmtDate, fmtDateRange, hhmm, kstDate } from '@/lib/time' // ✏️ 사용자 요청 2026-12-30: fmtDate 더함 (2027년 일급 안내) · 예전: import { fmtDateRange, hhmm, kstDate } from '@/lib/time'
import { int, isTime, isUuid, str } from '@/lib/validate'
import { siblingJobs } from '@/lib/roleData'
import { cleanRole, isSibling, OFFER_DAYS, OFFER_HEAD, openOffer, PASS_HEAD, roleOf, TAKE_HEAD, withRole } from '@/lib/roles'
import type { Job } from '@/lib/types'

function back(path: string, msg: string): never {
  // ✏️ 사용자 요청 2026-12-30 (2027년 최저임금 서버 확인): '…#add-role'로 돌아갈 때 ?m= 안내가 # 뒤에 붙어 화면에 안 보였음 → 안내는 # 앞, #add-role은 맨 뒤로
  //    (예전: redirect(`${path}${path.includes('?') ? '&' : '?'}m=${encodeURIComponent(msg)}`) · #이 없는 주소는 예전과 똑같음)
  const [base, hash] = path.split('#')
  redirect(`${base}${base.includes('?') ? '&' : '?'}m=${encodeURIComponent(msg)}${hash ? `#${hash}` : ''}`)
}

/** 제목 끝의 ' · 역할'을 떼어 낸 앞부분 (새 역할 제목을 '행사 제목 · 운영'처럼) */
const baseTitle = (title: string, role: string | null) => (role && title.endsWith(` · ${role}`) ? title.slice(0, -(role.length + 3)) : title)

const timeText = (j: Pick<Job, 'start_date' | 'end_date' | 'start_time' | 'end_time'>) =>
  `${fmtDateRange(j.start_date, j.end_date)} ${hhmm(j.start_time)}~${hhmm(j.end_time)}`

/**
 * 관리자: '＋ 역할 추가 (같은 행사)' — 이 공고를 복사해 다른 역할 공고를 만듦 (역할 이름 · 시간 · 시급/일급 · 인원만 다르게)
 * · 이 공고에 아직 역할이 없으면 '지금 공고 역할 이름'도 함께 넣음 · 행사명이 비어 있으면 두 공고 모두 이 공고 제목으로
 * · 지원자·출퇴근·서류는 가져가지 않음 · 이 공고가 모집 중이면 새 역할도 바로 모집 중 (아니면 임시 저장)
 */
export async function addRole(jobId: string, form: FormData) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) back('/admin/jobs', '공고를 찾을 수 없습니다.')
  const path = `/admin/jobs/${job.id}`
  if (job.status === 'cancelled' || job.status === 'done') back(path, '끝났거나 취소된 공고에는 역할을 더할 수 없어요.')
  const role = cleanRole(str(form, 'role', 40))
  const baseRole = roleOf(job) ?? cleanRole(str(form, 'base_role', 40))
  if (!role) back(`${path}#add-role`, '새 역할 이름을 적어 주세요. (예: 운영)')
  if (!baseRole) back(`${path}#add-role`, '지금 공고의 역할 이름도 적어 주세요. (예: 설치)')
  if (role === baseRole) back(`${path}#add-role`, '지금 공고와 다른 역할 이름을 적어 주세요.')
  const start_time = str(form, 'role_start')
  const end_time = str(form, 'role_end')
  if (!isTime(start_time) || !isTime(end_time) || start_time === end_time) back(`${path}#add-role`, '근무 시작·끝 시간을 확인해 주세요.')
  const headcount = Math.min(999, Math.max(1, int(form, 'role_headcount', job.headcount)))
  const wage = Math.max(0, Math.min(job.pay_type === 'daily' ? 10_000_000 : 1_000_000, int(form, 'role_wage', job.pay_type === 'daily' ? job.daily_wage : job.hourly_wage)))
  const pay = job.pay_type === 'daily' ? { daily_wage: wage } : { hourly_wage: wage }
  // 최저임금 확인 (공고 저장과 같은 기준)
  if (job.pay_type !== 'daily' && wage < MIN_WAGE_2026) back(`${path}#add-role`, `시급이 2026년 최저임금(${MIN_WAGE_2026.toLocaleString()}원)보다 낮아요.`)
  if (job.pay_type === 'daily') {
    const est = estimateDay({ ...job, start_time, end_time, ...pay })
    const minDaily = Math.ceil((est.paidMin / 60) * MIN_WAGE_2026)
    if (wage < minDaily) back(`${path}#add-role`, `일급이 근무시간(${(est.paidMin / 60).toFixed(1)}시간) 기준 최저임금 ${minDaily.toLocaleString()}원보다 낮아요.`)
  }
  // ✏️ 사용자 요청 2026-12-30 ("그렇게 바꾸자") — 새로 추가: 근무일이 2027-01-01 뒤로 걸치면 2027년 최저임금(10,700원)으로도 확인 (공고 저장과 같은 셈법)
  const w27 = low2027({ ...job, ...pay, start_time, end_time })
  if (w27?.kind === 'hourly') back(`${path}#add-role`, `2027년 근무일이 있어요. 시급이 2027년 최저임금(${MIN_WAGE_2027.toLocaleString()}원)보다 낮아요.`)
  if (w27?.kind === 'daily') back(`${path}#add-role`, `2027년 근무일이 있어요. 일급이 ${w27.day ? `${fmtDate(w27.day)} ` : ''}근무시간 기준 2027년 최저임금 ${w27.min.toLocaleString()}원보다 낮아요.`)
  const event_name = job.event_name?.trim() || job.title.slice(0, 100)
  const sibs = await siblingJobs({ ...job, event_name, conditions: withRole(job.conditions, baseRole) })
  if (sibs.some((s) => roleOf(s) === role)) back(`${path}#add-role`, `‘${role}’ 역할 공고가 이미 있어요.`)
  // 이 공고: 역할 줄·행사명이 없을 때만 채움 (다른 내용은 그대로)
  if (!roleOf(job) || !job.event_name?.trim()) {
    must(await db().from('jobs').update({ conditions: withRole(job.conditions, baseRole), event_name }).eq('id', job.id).eq('company_id', admin.companyId))
  }
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, created_at, updated_at, ...rest } = job as Job & { updated_at?: string }
  const created = must(
    await db()
      .from('jobs')
      .insert({
        ...rest,
        ...pay,
        company_id: admin.companyId,
        title: `${baseTitle(job.title, roleOf(job))} · ${role}`.slice(0, 100),
        event_name,
        start_time,
        end_time,
        headcount,
        conditions: withRole(job.conditions, role),
        status: job.status === 'open' ? 'open' : 'draft',
        created_by: admin.id,
      })
      .select('id')
      .single(),
  ) as { id: string }
  await audit(admin.id, 'job.role_add', null, `${job.title} → 역할 ‘${role}’ (${hhmm(start_time)}~${hhmm(end_time)} · ${headcount}명)`, admin.companyId)
  revalidatePath('/admin/jobs')
  revalidatePath(path)
  back(`/admin/jobs/${created.id}`, `‘${role}’ 역할 공고를 만들었어요.${job.status === 'open' ? ' 바로 모집 중이에요.' : ''} 다른 내용은 ‘고치기’에서 바꿀 수 있어요.`)
}

/**
 * 관리자 → 지원자: '다른 역할 제안' (지원자 카드에서). 문의함에 '🔁 역할 제안' 글을 보내고 알림.
 * 근무자가 '이 역할로 바꾸기'를 눌러야 바뀜 (시급·시간이 달라서 본인 동의가 꼭 필요)
 */
export async function offerRole(appId: string, form: FormData) {
  const admin = await requireAdmin()
  const toId = str(form, 'to', 40)
  if (!isUuid(appId) || !isUuid(toId)) back('/admin/jobs', '잘못된 요청입니다.')
  const { data } = await db().from('applications').select('id, job_id, user_id, company_id, status, user:users(name)').eq('id', appId).maybeSingle()
  const app = data as { id: string; job_id: string; user_id: string; company_id: string; status: string; user?: { name: string } | null } | null
  if (!app || app.company_id !== admin.companyId) back('/admin/jobs', '지원 내역을 찾을 수 없습니다.')
  const [src, to] = await Promise.all([companyJob(admin, app.job_id), companyJob(admin, toId)])
  if (!src) back('/admin/jobs', '공고를 찾을 수 없습니다.')
  const path = `/admin/jobs/${src.id}?tab=apps`
  if (!to || !isSibling(src, to)) back(path, '같은 행사의 다른 역할 공고만 제안할 수 있어요.')
  if (!['applied', 'approved'].includes(app.status)) back(path, '대기·확정인 지원자에게만 제안할 수 있어요.')
  if (!['open', 'closed'].includes(to.status) || to.end_date < kstDate()) back(path, '제안하려는 역할 공고가 모집 중이 아니에요.')
  const [{ count: worked }, { data: there }, { data: recent }] = await Promise.all([
    db().from('attendance').select('id', { count: 'exact', head: true }).eq('job_id', src.id).eq('user_id', app.user_id),
    db().from('applications').select('id, status').eq('job_id', to.id).eq('user_id', app.user_id).maybeSingle(),
    db()
      .from('messages')
      .select('body, from_admin, created_at, job_id')
      .eq('thread_user_id', app.user_id)
      .eq('job_id', to.id)
      .gte('created_at', new Date(Date.now() - OFFER_DAYS * 86_400_000).toISOString())
      .limit(50),
  ])
  if (worked) back(path, '이미 근무 기록이 있어 역할을 바꿀 수 없어요.')
  if (there && (there as { status: string }).status !== 'cancelled') back(path, '이미 그 역할에도 지원한 사람이에요.')
  if (openOffer((recent ?? []) as { body: string; from_admin: boolean; created_at: string; job_id: string }[], to.id)) back(path, '이미 이 역할을 제안했어요. 답을 기다려 주세요.')
  const from = roleOf(src)!
  const toRole = roleOf(to)!
  const body = [
    OFFER_HEAD,
    `‘${from}’ 대신 ‘${toRole}’ 역할은 어떠세요?`,
    `${timeText(to)} · ${wageText(to).replace(/ \(.*\)$/, '')}`,
    '바꾸면 시간·급여가 이 역할 기준으로 바뀌어요.',
    buttonToken('role'),
  ].join('\n')
  must(await db().from('messages').insert({ thread_user_id: app.user_id, sender_id: admin.id, from_admin: true, company_id: admin.companyId, job_id: to.id, body }))
  await audit(admin.id, 'application.role_offer', app.user_id, `${src.title} ‘${from}’ → ‘${toRole}’`, admin.companyId)
  after(() => sendPush([app.user_id], { title: '🔁 역할 제안', body: `${admin.companyName} · ‘${toRole}’ 역할은 어떠세요?`, url: '/me#role-offer', tag: `role-${to.id}` }, { optional: true }))
  revalidatePath(`/admin/jobs/${src.id}`)
  back(path, `${app.user?.name ?? '지원자'}님에게 ‘${toRole}’ 역할을 제안했어요. 수락하면 바로 옮겨져요.`)
}

/** 근무자: 지금 지원(대기·확정)한 같은 행사의 다른 역할 지원서 */
async function mySiblingApp(userId: string, to: Job) {
  const { data } = await db()
    .from('applications')
    .select('id, job_id, status, available_dates, message, decided_at, job:jobs(*)')
    .eq('user_id', userId)
    .eq('company_id', to.company_id)
    .in('status', ['applied', 'approved'])
    .limit(100)
  const rows = (data ?? []) as unknown as { id: string; job_id: string; status: 'applied' | 'approved'; available_dates: string[] | null; message: string | null; decided_at: string | null; job: Job | null }[]
  return rows.find((r) => r.job && isSibling(to, r.job)) ?? null
}

/** 근무자: 받은 역할 제안 수락 → 지원서를 그 역할 공고로 옮김 (상태는 그대로 · 근무 기록이 없을 때만) */
export async function takeRoleOffer(toId: string) {
  const user = await requireUser('/me')
  const to = isUuid(toId) ? await getJob(toId) : null
  if (!to) back('/me', '공고를 찾을 수 없습니다.')
  const { data: msgs } = await db()
    .from('messages')
    .select('body, from_admin, created_at, job_id, company_id')
    .eq('thread_user_id', user.id)
    .eq('job_id', to.id)
    .gte('created_at', new Date(Date.now() - OFFER_DAYS * 86_400_000).toISOString())
    .limit(50)
  const offer = openOffer((msgs ?? []) as { body: string; from_admin: boolean; created_at: string; job_id: string; company_id: string }[], to.id)
  if (!offer || offer.company_id !== to.company_id) back('/me', '답할 역할 제안이 없어요.')
  if (!['open', 'closed'].includes(to.status) || to.end_date < kstDate()) back('/me', '그 역할 공고는 이제 모집하지 않아요. 담당자에게 문의해 주세요.')
  const src = await mySiblingApp(user.id, to)
  if (!src?.job) back('/me', '바꿀 지원 내역을 찾을 수 없어요.')
  const { count: worked } = await db().from('attendance').select('id', { count: 'exact', head: true }).eq('job_id', src.job_id).eq('user_id', user.id)
  if (worked) back('/me', '이미 근무 기록이 있어 역할을 바꿀 수 없어요. 담당자에게 문의해 주세요.')
  const multi = to.start_date !== to.end_date
  const dates = multi && src.available_dates?.length ? src.available_dates.filter((d) => d >= to.start_date && d <= to.end_date) : []
  // 확정이면 같은 시간 다른 확정 근무가 있는지 (지금 역할은 빼고 봄)
  if (src.status === 'approved') {
    const c = (await approvedClashes(to, [{ userId: user.id, dates: dates.length ? dates : null }], null)).get(user.id)
    if (c && c.jobId !== src.job_id) back('/me', `같은 시간에 확정된 근무가 있어요: ${clashText(c)}`)
  }
  const { data: there } = await db().from('applications').select('id, status').eq('job_id', to.id).eq('user_id', user.id).maybeSingle()
  const row = { status: src.status, available_dates: dates.length ? dates : null, message: src.message, decided_at: src.decided_at }
  if (there) {
    // 예전에 이 역할에 지원했다가 취소한 줄이 있으면 그 줄을 다시 쓰고 지금 역할 지원은 취소 (한 사람 한 공고 한 줄)
    if ((there as { status: string }).status !== 'cancelled') back('/me', '이미 그 역할에 지원했어요.')
    must(await db().from('applications').update(row).eq('id', (there as { id: string }).id).eq('user_id', user.id))
    must(await db().from('applications').update({ status: 'cancelled' }).eq('id', src.id).eq('user_id', user.id))
  } else {
    must(await db().from('applications').update({ job_id: to.id, available_dates: row.available_dates }).eq('id', src.id).eq('user_id', user.id))
  }
  // 확정이었으면 서류도 새 역할 기준으로 (예전 역할 서명 대기는 지우고, 새 역할 서류는 보낼 때면 지금)
  if (src.status === 'approved') {
    await releaseDocs(src.job_id, user.id)
    await ensureDocsWhenDue(to, [user.id])
  }
  const from = roleOf(src.job) ?? '지금'
  const toRole = roleOf(to) ?? '새'
  must(
    await db()
      .from('messages')
      .insert({ thread_user_id: user.id, sender_id: user.id, from_admin: false, company_id: to.company_id, job_id: to.id, body: `${TAKE_HEAD}\n‘${from}’ → ‘${toRole}’ 역할로 바꿨어요.` }),
  )
  await audit(user.id, 'application.role_take', user.id, `${src.job.title} ‘${from}’ → ‘${toRole}’`, to.company_id)
  after(() => sendAdminPush(to.company_id, { title: '✅ 역할 바꿈', body: `${user.name} · ‘${from}’ → ‘${toRole}’`, url: `/admin/jobs/${to.id}?tab=apps`, tag: `role-${to.id}` }, { optional: true }))
  revalidatePath('/me')
  back(`/jobs/${to.id}`, `‘${toRole}’ 역할로 바꿨어요. 시간·급여는 이 공고 기준이에요.`)
}

/** 근무자: 받은 역할 제안 '괜찮아요' (지금 역할 그대로) */
export async function passRoleOffer(toId: string) {
  const user = await requireUser('/me')
  const to = isUuid(toId) ? await getJob(toId) : null
  if (!to) back('/me', '공고를 찾을 수 없습니다.')
  const { data: msgs } = await db()
    .from('messages')
    .select('body, from_admin, created_at, job_id, company_id')
    .eq('thread_user_id', user.id)
    .eq('job_id', to.id)
    .gte('created_at', new Date(Date.now() - OFFER_DAYS * 86_400_000).toISOString())
    .limit(50)
  const offer = openOffer((msgs ?? []) as { body: string; from_admin: boolean; created_at: string; job_id: string; company_id: string }[], to.id)
  if (!offer || offer.company_id !== to.company_id) back('/me', '답할 역할 제안이 없어요.')
  const src = await mySiblingApp(user.id, to)
  const from = (src?.job && roleOf(src.job)) || '지금'
  must(
    await db()
      .from('messages')
      .insert({ thread_user_id: user.id, sender_id: user.id, from_admin: false, company_id: to.company_id, job_id: to.id, body: `${PASS_HEAD}\n‘${from}’ 역할 그대로 할게요.` }),
  )
  after(() => sendAdminPush(to.company_id, { title: '🙅 역할 제안 괜찮아요', body: `${user.name} · ‘${from}’ 그대로`, url: `/admin/chat/${user.id}`, tag: `role-${to.id}` }, { optional: true }))
  revalidatePath('/me')
  back('/me', `괜찮다고 알렸어요. ‘${from}’ 역할 그대로예요.`)
}
