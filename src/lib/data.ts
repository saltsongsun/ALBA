import 'server-only'
import { cache } from 'react'
import { allByIds, allPages, db, must } from './db'
import { withWeeklyPay } from './weekly'
import { workerRoomUnreadTotal } from './room'
import { APP_NAME } from './brand'
import { clientInfo } from './session'
import { calcDay, scheduledEnd, settle, shiftOf, workOver } from './pay'
import { fmtDate, kstAt, kstDate, kstTime } from './time'
import { isQuietNotice, needsReply, OUT_ASK_HEAD, paidAfterAsk, parsePayday, SIGNAL } from './signals'
import { paydayDate, paydayGuess } from './payday'
import { lastNudge } from './nudge' // ✏️ 정기 개선 2026-12-11 00:35: 다른 회사 칩 '일정 변경' (changeUnreadSoon)
import type { Application, Attendance, CompanySettings, Job, Settings, ShiftChange } from './types' // ✏️ 2026-12-12: ShiftChange 추가
import { parseSickDay, SICK_DAY_ACTION, sickOf, type SickReason } from './signals' // ✏️ 정기 개선 2026-12-13 18:35: 오늘 아파서·사정으로 쉼 · 먼저 귀가 (sickToday) — 새로 추가
import { signalOf } from './signals' // ✏️ 정기 개선 2026-12-15 06:35: 다른 회사 칩 '출근 확인' (arriveAskNow · 관리자 홈 할 일과 같은 알아보기) — 새로 추가
import { askToText, latestAsks, waitingAsk } from './shiftLink' // ✏️ 사용자 요청 2026-12-12: 같은 질문인 근무시간 변경 요청은 하나로 셈 · waitingAsk(변경 동의 기다리는 사람은 종료 안 누름에서 뺌) · ✏️ 정기 개선 2026-12-12 21:35: askToText 추가
import { dayStart } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)
import type { DayTimes } from './types' // ✏️ 정기 개선 2026-12-26 20:35: 집결 없음 칩이 날짜별 시간을 읽게 (새로 추가)
import { isEndOpen } from './endOpen' // ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): 예정 종료에 바로 '근무 종료' 안내를 띄우지 않으려고
import { endOpenCalm } from './endOpen' // ✏️ 정기 개선 2026-12-29 19:35: 관리자 '종료 안 누름' 수도 근무자 화면과 같은 기준 (새로 더함)
import type { JobCondition } from './types' // ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고)
import { low2027, WAGE_2027_FROM } from './wage2027' // ✏️ 정기 개선 2026-12-30 07:35: 다른 회사 칩 '새해 시급' (wage27Soon) — 새로 추가
import { firstHoliday } from './holidays' // ✏️ 정기 개선 2026-12-31 12:35: 다른 회사 칩 '공휴일' (holidaySoon) — 새로 추가
import { noticeLeftOn } from './noticeNext' // ✏️ 정기 개선 2027-01-02 00:35: 다른 회사 칩 '공지 안 보냄' (관리자 홈 '공지 안 보냄 · 내일 근무' 할 일과 같은 규칙) — 새로 추가

const COMPANY_COLS =
  'company_name, ceo_name, business_no, company_address, company_phone, contact_name, contact_phone, default_hourly_wage, workplace_5plus'

const DEFAULT_SETTINGS: Settings = {
  company_name: '회사명 (설정에서 입력)',
  ceo_name: null,
  business_no: null,
  company_address: null,
  company_phone: null,
  contact_name: null,
  contact_phone: null,
  seal_image: null,
  default_hourly_wage: 10_320,
  workplace_5plus: true,
}

/**
 * 회사 정보 (회사마다 상호·대표·직인·기본 시급). 공고·서류는 그 공고의 회사(job.company_id),
 * 관리자 화면은 지금 보고 있는 회사(admin.companyId).
 * 직인 이미지(data URL, 수백 KB)는 화면에 그릴 때만 { seal: true }로 함께 읽습니다.
 */
export async function getSettings(companyId: string): Promise<CompanySettings>
export async function getSettings(companyId: string, opts: { seal: true }): Promise<Settings>
export async function getSettings(companyId: string, opts?: { seal: true }): Promise<CompanySettings | Settings> {
  const cols = opts?.seal ? `${COMPANY_COLS}, seal_image` : COMPANY_COLS
  const data = must(await db().from('companies').select(cols).eq('id', companyId).maybeSingle())
  return (data as Settings | null) ?? DEFAULT_SETTINGS
}

/** 기본 회사 (가장 먼저 만든 회사 = 앱 운영 회사): 로그인 화면 문의처 등 회사가 정해지지 않은 곳 */
export const platformCompanyId = cache(async (): Promise<string | null> => {
  const { data } = await db().from('companies').select('id, created_at').eq('active', true).order('created_at').limit(1)
  return ((data ?? []) as { id: string }[])[0]?.id ?? null
})

/** 해피워크 고객센터: 운영 회사의 문의함 중 그 회사 공고에 지원한 적 없는 회원의 문의 */
export const SUPPORT_NAME = `${APP_NAME} 고객센터`
export async function isSupportThread(companyId: string, userId: string): Promise<boolean> {
  if (companyId !== (await platformCompanyId())) return false
  const { count } = await db().from('applications').select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('user_id', userId)
  return !count
}

export async function getPlatformSettings(): Promise<CompanySettings> {
  const id = await platformCompanyId()
  return id ? getSettings(id) : DEFAULT_SETTINGS
}

/** 직인이 등록돼 있는지만 (이미지는 읽지 않음) */
export async function hasSeal(companyId: string): Promise<boolean> {
  const { count } = await db()
    .from('companies')
    .select('id', { count: 'exact', head: true })
    .eq('id', companyId)
    .not('seal_image', 'is', null)
  return (count ?? 0) > 0
}

export async function getJob(id: string): Promise<Job | null> {
  const { data } = await db().from('jobs').select('*').eq('id', id).maybeSingle()
  return (data as Job | null) ?? null
}

/** 공고 목록과 지원 상태를 한 번에 읽을 때의 select (공고별 인원은 countApps로 셉니다) */
export const JOB_WITH_APP_STATUS = '*, applications(status), company:companies(company_name, verified)'
/** company.verified: 해피워크가 확인한 회사 (근무자에게 '✓ 확인된 회사'로 보임) */
export type JobWithAppStatus = Job & { applications: { status: string }[] | null; company?: { company_name: string; verified?: boolean | null } | null }

/** select(JOB_WITH_APP_STATUS) 결과에서 공고별로 해당 상태의 지원 수를 셉니다. */
export function countApps(jobs: JobWithAppStatus[], status: Application['status']): Record<string, number> {
  const out: Record<string, number> = {}
  for (const j of jobs) out[j.id] = (j.applications ?? []).filter((a) => a.status === status).length
  return out
}

/** 공고별 확정 인원 수 */
export async function approvedCounts(jobIds: string[]): Promise<Record<string, number>> {
  if (!jobIds.length) return {}
  const rows = must(
    await db().from('applications').select('job_id').in('job_id', jobIds).eq('status', 'approved'),
  ) as { job_id: string }[]
  const out: Record<string, number> = {}
  for (const r of rows) out[r.job_id] = (out[r.job_id] ?? 0) + 1
  return out
}

/** 지원 확정 시 공고에 지정된 서류를 서명 대기 상태로 만들어 둡니다. */
/**
 * 확정한 여러 사람의 서명할 서류를 한 번에 준비 (서식은 한 번 · 이미 있는 서류는 묶어서 확인 · 없는 것만 한꺼번에 넣음).
 * 예전엔 한 사람씩 세 번씩 차례로 물어서, 수백 명을 한꺼번에 확정하면 서버 시간이 넘어 일부만 서류가 생길 수 있었음
 * (서류가 없으면 근무 시작 전 서명을 못 해서 현장에서 막힘)
 */
export async function ensurePendingDocsMany(job: Job, userIds: string[]): Promise<string[]> {
  const users = [...new Set(userIds)]
  if (!users.length || !job.required_docs?.length) return []
  const templates = must(
    await db().from('doc_templates').select('id, kind, title').in('id', job.required_docs),
  ) as { id: string; kind: string; title: string }[]
  // 근로계약서를 종이·다른 서비스(모두싸인 등)로 받는 공고는 앱 서명에서 뺌
  const need = (job.contract_method ?? 'app') === 'app' ? templates : templates.filter((t) => t.kind !== 'contract')
  if (!need.length) return []
  const existing = await allByIds<{ job_id: string; user_id: string; template_id: string | null; status: string }>(users, (part, a, b) =>
    db().from('signed_docs').select('id, job_id, user_id, template_id, status').eq('job_id', job.id).in('user_id', part).neq('status', 'void').order('id').range(a, b),
  )
  const have = new Set(existing.filter((e) => e.job_id === job.id && e.status !== 'void').map((e) => `${e.user_id}|${e.template_id}`))
  const rows = users.flatMap((u) =>
    need.filter((t) => !have.has(`${u}|${t.id}`)).map((t) => ({ job_id: job.id, user_id: u, template_id: t.id, kind: t.kind, title: t.title })),
  )
  for (let i = 0; i < rows.length; i += 500) must(await db().from('signed_docs').insert(rows.slice(i, i + 500)))
  // 새로 서류가 생긴 사람 (서류가 왔다고 알릴 사람)
  return [...new Set(rows.map((r) => r.user_id))]
}

/** 한 사람 (위와 같은 규칙) */
export async function ensurePendingDocs(job: Job, userId: string) {
  return ensurePendingDocsMany(job, [userId])
}

/**
 * 서명 서류(근로계약서 등)를 지금 보낼 때인지 — 사용자 요청 2026-11-24 "근로계약서는 확정 후 작성 말고 모집완료 후 작성으로".
 * · 모집을 마감했으면(모집마감·종료) 보냄
 * · 아직 모집 중이어도 근무가 오늘 시작하거나, 내일 시작하는데 저녁 6시(한국)가 지났으면 보냄
 *   (마감을 깜빡해도 근무 전에 서명하게 — 안전장치. 매일 저녁 6시 알림 작업이 내일 근무 확정자에게 서류를 보내는 때와 같게:
 *    그 전에는 '모집이 끝나면 보내 드려요'로 보이고, 그 뒤에 확정한 사람은 바로 받음)
 */
export function docsDue(job: Pick<Job, 'status' | 'start_date'>, now = Date.now()): boolean {
  if (job.status !== 'open' && job.status !== 'draft') return true
  if (job.start_date <= kstDate(new Date(now))) return true
  return job.start_date <= kstDate(new Date(now + 86_400_000)) && new Date(now + 9 * 3_600_000).getUTCHours() >= 18
}

/**
 * 모집 중인 공고의 서명 서류가 저절로 가는 때 — 근무 전날 저녁 6시(매일 저녁 알림 작업) · '오늘 저녁 6시' / '내일 저녁 6시' / '11/26(목) 저녁 6시'
 * (정기 개선 2026-11-25: '근무 전날 저녁'보다 날짜를 바로 알게) · 이미 보낼 때면(docsDue) null
 */
export function docsAutoAt(job: Pick<Job, 'status' | 'start_date'>, now = Date.now(), abs = false, short = false): string | null {
  if (docsDue(job, now)) return null
  const [y, m, d] = job.start_date.split('-').map(Number)
  const eve = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10)
  const rel = eve === kstDate(new Date(now)) ? '오늘' : eve === kstDate(new Date(now + 86_400_000)) ? '내일' : null
  // short: 좁은 한 줄용 '내일 저녁' · '11/27 저녁' (정기 개선 2026-11-25 04:36 · 근무자 내 근무 카드)
  if (short) return `${rel ?? `${Number(eve.slice(5, 7))}/${Number(eve.slice(8, 10))}`} 저녁`
  // abs: 나중에 다시 읽는 알림 글에는 '오늘·내일' 대신 날짜로
  const day = abs ? fmtDate(eve) : (rel ?? fmtDate(eve))
  return `${day} 저녁 6시`
}

/** 확정한 사람의 서류: 보낼 때면 지금 만들고, 아니면 모집 마감(또는 근무 전날)에 한 번에 — 새로 서류가 생긴 사람을 돌려줌 */
export async function ensureDocsWhenDue(job: Job, userIds: string[]): Promise<string[]> {
  if (!docsDue(job)) return []
  return ensurePendingDocsMany(job, userIds)
}

/** 이 공고의 확정자 모두에게 서류를 만들고 (이미 있으면 그대로) 새로 생긴 사람을 돌려줌 — 모집 마감·근무 전날 */
export async function issueDocsToApproved(job: Job): Promise<string[]> {
  const rows = await allPages<{ user_id: string }>((a, b) =>
    db().from('applications').select('user_id').eq('job_id', job.id).eq('status', 'approved').order('id').range(a, b),
  )
  return ensurePendingDocsMany(job, rows.map((r) => r.user_id))
}

/**
 * 확정을 되돌리거나 취소했을 때 그 공고의 서류를 정리: 서명 대기는 지우고, 이미 서명한 서류도 무효(void)로.
 * 실제로 일한 기록이 있으면 서명한 서류는 근로 증빙이므로 그대로 둠 (무효 서류도 기록은 남음).
 * 무효로 바꾼 서류 수를 돌려줌
 */
export async function releaseDocs(jobId: string, userId: string): Promise<number> {
  await db().from('signed_docs').delete().eq('job_id', jobId).eq('user_id', userId).eq('status', 'pending')
  const { count: worked } = await db().from('attendance').select('id', { count: 'exact', head: true }).eq('job_id', jobId).eq('user_id', userId)
  if (worked) return 0
  const { data } = await db().from('signed_docs').update({ status: 'void' }).eq('job_id', jobId).eq('user_id', userId).eq('status', 'signed').select('id')
  return data?.length ?? 0
}

export async function audit(
  actorId: string | null,
  action: string,
  targetUserId: string | null = null,
  detail: string | null = null,
  companyId: string | null = null,
) {
  const { ip } = await clientInfo()
  await db().from('audit_logs').insert({ actor_id: actorId, action, target_user_id: targetUserId, detail, ip, company_id: companyId })
}

/** 근무자가 해야 할 일 수: 서명할 서류 + 근무시간 변경 답 + 담당자가 인정한 연장 확인 (아래 탭 '내 근무' 배지) */
export const todoForWorker = cache(async (userId: string): Promise<number> => {
  const [docs, shifts, ot] = await Promise.all([
    db().from('signed_docs').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('status', 'pending'),
    // ✏️ 사용자 요청 2026-12-12: 같은 날을 다루는 예전 요청은 빼고 셈 (예전: pending 줄 수를 그대로 · 두 번 보내면 2)
    db()
      .from('shift_changes')
      .select('id, job_id, user_id, work_date, start_time, end_time, created_at, job:jobs(start_date, end_date)')
      .eq('user_id', userId)
      .eq('status', 'pending')
      .limit(50)
      .then((r) => {
        const rows = (r.data ?? []) as unknown as (Pick<ShiftChange, 'id' | 'job_id' | 'user_id' | 'work_date' | 'start_time' | 'end_time' | 'created_at'> & { job: { start_date: string; end_date: string } | null })[]
        const one = new Map(rows.map((x) => [x.job_id, !!x.job && x.job.start_date === x.job.end_date]))
        return { count: latestAsks(rows, (jid) => one.get(jid) ?? false).length }
      }),
    db().from('attendance').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('ot_status', 'pending').eq('ot_by', 'admin'),
  ])
  return (docs.count ?? 0) + (shifts.count ?? 0) + (ot.count ?? 0)
})

/** 근무자가 아직 안 읽은 담당자 답장 수 (머리글·아래 탭이 같은 요청에서 한 번만 읽도록) */
export const unreadForWorker = cache(async (userId: string): Promise<number> => {
  const [{ count }, rooms] = await Promise.all([
    db().from('messages').select('id', { count: 'exact', head: true }).eq('thread_user_id', userId).eq('from_admin', true).is('read_at', null),
    // 같은 근무 단체방의 안 읽은 메시지도
    workerRoomUnreadTotal(userId).catch(() => 0),
  ])
  return (count ?? 0) + rooms
})

/**
 * 읽었지만 아직 답하지 않은 문의 대화 수 (관리자 문의 목록의 '답장 전'과 같은 기준):
 * 최근 7일 안에 사람이 직접 쓴 마지막 글이 근무자 글이고, 읽었고, 알리기만 하는 글(지각·취소 알림 등)이 아닌 대화.
 * 우리가 자동으로 보낸 안내(확정·정산일·공지 등)는 답장으로 치지 않음 · 근무자 글과 우리 글을 따로 받아 와서
 * 한꺼번에 보낸 안내가 많아도 근무자 문의가 밀려나지 않게
 */
export async function noReplyThreads(companyId: string): Promise<{ n: number; only: string | null }> {
  type M = { thread_user_id: string; from_admin: boolean; read_at: string | null; created_at: string; body: string; job_id: string | null }
  const since = new Date(Date.now() - 7 * 86_400_000).toISOString()
  const [mine, ours] = await Promise.all(
    [false, true].map((fromAdmin) =>
      db()
        .from('messages')
        .select('thread_user_id, from_admin, read_at, created_at, body, job_id')
        .eq('company_id', companyId)
        .eq('from_admin', fromAdmin)
        .gte('created_at', since)
        .order('created_at', { ascending: false })
        .limit(500)
        .then((r) => (r.data ?? []) as M[]),
    ),
  )
  const last = new Map<string, M>()
  for (const m of [...mine, ...ours]) {
    if (m.created_at < since || isQuietNotice(m)) continue
    const cur = last.get(m.thread_user_id)
    if (!cur || m.created_at > cur.created_at) last.set(m.thread_user_id, m)
  }
  // 급여 문의 뒤에 그 공고 급여를 지급했다고 알렸으면 답한 것으로 (문의 목록과 같은 기준)
  const pays = ours.filter((m) => m.body.startsWith(SIGNAL.paid))
  const wait = [...last.values()].filter((m) => !m.from_admin && !!m.read_at && needsReply(m.body) && !paidAfterAsk(m, pays.filter((p) => p.thread_user_id === m.thread_user_id)))
  // 한 사람뿐이면 홈 할 일에서 목록을 거치지 않고 그 대화로 바로
  return { n: wait.length, only: wait.length === 1 ? wait[0].thread_user_id : null }
}

/**
 * 안 읽은 근무자 문의가 모두 한 사람에게서 왔으면 그 사람 (홈 '새 문의'를 누르면 목록을 거치지 않고 그 대화로 · 탭 한 번 줄임).
 * 여러 사람이거나 너무 많아 다 못 읽었으면 null (목록으로)
 */
export async function soleUnreadThread(companyId: string): Promise<string | null> {
  const LIMIT = 1000
  const { data } = await db().from('messages').select('thread_user_id').eq('company_id', companyId).eq('from_admin', false).is('read_at', null).limit(LIMIT)
  const rows = (data ?? []) as { thread_user_id: string }[]
  const ids = new Set(rows.map((r) => r.thread_user_id))
  return ids.size === 1 && rows.length < LIMIT ? rows[0].thread_user_id : null
}

/** 관리자가 아직 안 읽은 근무자 문의 수 (이 회사로 온 문의만) */
export const unreadForAdmins = cache(async (companyId: string): Promise<number> => {
  const { count } = await db()
    .from('messages')
    .select('id', { count: 'exact', head: true })
    .eq('company_id', companyId)
    .eq('from_admin', false)
    .is('read_at', null)
  return count ?? 0
})

/**
 * ✏️ 정기 개선 2026-12-30 19:35 — 새로 추가: 그 회사에 온 안 읽은 근무자 문의 중 가장 오래된 글의 시각 (없으면 null)
 * 문의함 '다른 회사 새 문의' 칩의 'n시간째' 용 · 그 회사 company_id 글만 · 시각만 읽고 내용은 안 읽음
 */
export async function oldestUnreadAt(companyId: string): Promise<string | null> {
  const { data } = await db()
    .from('messages')
    .select('created_at')
    .eq('company_id', companyId)
    .eq('from_admin', false)
    .is('read_at', null)
    .order('created_at', { ascending: true })
    .limit(1)
  return ((data ?? []) as { created_at: string }[])[0]?.created_at ?? null
}

/**
 * 여러 회사를 맡은 관리자: 지금 보는 회사 말고 다른 회사에 온 새(안 읽은) 문의 수.
 * 맡은 회사 목록(adminCompanies) 안에서만, 12곳까지. 새 문의가 있는 회사만 돌려줌
 */
export async function otherCompaniesUnread(companies: { id: string; name: string }[], currentId: string): Promise<{ id: string; name: string; n: number }[]> {
  const others = companies.filter((c) => c.id !== currentId).slice(0, 12)
  if (!others.length) return []
  const counts = await Promise.all(others.map((c) => unreadForAdmins(c.id).catch(() => 0)))
  return others.map((c, i) => ({ id: c.id, name: c.name, n: counts[i] })).filter((c) => c.n > 0)
}

/**
 * 그 회사의 지금 일: 확정을 기다리는 지원자 수(보류 빼고 · 모집·마감 상태이고 아직 안 끝난 공고만 — 대시보드 '확정 대기'와 같은 기준)
 * + 오늘 진행하는 행사 수 · 내일 시작하는 행사 수. 공고는 한 번만 읽음
 */
async function companyNow(
  companyId: string,
  today: string,
  tomorrow: string,
): Promise<{ waiting: number; today: number; tomorrow: number; unsigned: number; pendingKeys: Set<string> }> {
  const jobs = (
    ((await db().from('jobs').select('id, status, start_date, end_date, contract_method').eq('company_id', companyId).in('status', ['open', 'closed']).gte('end_date', today)).data ?? []) as Pick<
      Job,
      'id' | 'status' | 'start_date' | 'end_date' | 'contract_method'
    >[]
  ).filter((j) => (j.status === 'open' || j.status === 'closed') && j.end_date >= today)
  const ids = jobs.map((j) => j.id)
  if (!ids.length) return { waiting: 0, today: 0, tomorrow: 0, unsigned: 0, pendingKeys: new Set() }
  // 오늘 진행하는 앱 서명 공고에서 아직 서명 안 한 사람 (대시보드 '오늘 근무 · 서명 안 함'과 같은 일 · 그 회사 서류만)
  const todaySign = jobs.filter((j) => j.start_date <= today && j.contract_method !== 'paper' && j.contract_method !== 'external').map((j) => j.id)
  const [r, docs] = await Promise.all([
    db().from('applications').select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('status', 'applied').is('held_at', null).in('job_id', ids),
    todaySign.length
      ? db().from('signed_docs').select('job_id, user_id, status').eq('company_id', companyId).in('job_id', todaySign).eq('status', 'pending').limit(2000)
      : null,
  ])
  const pending = ((docs && !docs.error ? docs.data : []) as { job_id: string; user_id: string; status: string }[]).filter((d) => d.status === 'pending' && todaySign.includes(d.job_id))
  return {
    waiting: r.error ? 0 : (r.count ?? 0),
    today: jobs.filter((j) => j.start_date <= today).length,
    tomorrow: jobs.filter((j) => j.start_date === tomorrow).length,
    unsigned: new Set(pending.map((d) => `${d.job_id}|${d.user_id}`)).size,
    // '서명 없이 근무'에서 같은 사람을 두 번 세지 않게 (진행 중 공고의 서명 대기는 '서명 안 함'에만)
    pendingKeys: new Set(pending.map((d) => `${d.job_id}|${d.user_id}`)),
  }
}

/**
 * ✏️ 정기 개선 2026-12-13 18:35 — 새로 추가: 오늘 아파서·다쳐서·개인 사정으로 쉬는 사람(rest)과 먼저 귀가한 사람(left) — 공고마다 (이 회사 자료만 · company_id).
 * rest: 활동 기록 attendance.sickday에 오늘이 든 사람 (출퇴근 탭 '이날 아파서 쉼'과 같은 기준 · 같은 사람은 가장 최근 것 · 오늘 그 공고 출근 기록이 있으면 뺌)
 * left: 오늘 근무를 마쳤고 메모가 '… 먼저 귀가'인 사람
 * 관리자 홈 '오늘 진행 행사' 카드에 씀 · 읽기에 실패하면 그 부분은 없음 (공고 30개까지)
 */
export type SickPerson = { uid: string; name: string; reason: SickReason }
export async function sickToday(companyId: string, jobIds: string[], today: string): Promise<Record<string, { rest: SickPerson[]; left: SickPerson[] }>> {
  const ids = [...new Set(jobIds)].slice(0, 30)
  if (!ids.length) return {}
  type Log = { target_user_id: string | null; detail: string | null; company_id: string | null }
  type Att = { job_id: string; user_id: string; clock_out: string | null; note: string | null; company_id: string; work_date: string }
  const [logs, atts] = await Promise.all([
    Promise.all(
      ids.map((id) =>
        db()
          .from('audit_logs')
          .select('target_user_id, detail, company_id')
          .eq('company_id', companyId)
          .eq('action', SICK_DAY_ACTION)
          .like('detail', `${id} %`)
          .order('created_at', { ascending: false })
          .limit(200)
          .then(
            (r) => (r.data ?? []) as Log[],
            () => [] as Log[],
          ),
      ),
    ),
    db()
      .from('attendance')
      .select('job_id, user_id, clock_out, note, company_id, work_date')
      .eq('company_id', companyId)
      .in('job_id', ids)
      .eq('work_date', today)
      .limit(2000)
      .then(
        (r) => ((r.data ?? []) as Att[]).filter((a) => a.company_id === companyId && a.work_date === today && ids.includes(a.job_id)),
        () => [] as Att[],
      ),
  ])
  const came = new Set(atts.map((a) => `${a.job_id}|${a.user_id}`))
  const out: Record<string, { rest: { uid: string; reason: SickReason }[]; left: { uid: string; reason: SickReason }[] }> = {}
  ids.forEach((id, i) => {
    const seen = new Set<string>()
    for (const r of logs[i]) {
      const p = parseSickDay(r.detail)
      // 받은 뒤에도 회사·공고·날짜를 다시 확인 (같은 사람은 가장 최근 것)
      if (!p || !r.target_user_id || r.company_id !== companyId || p.jobId !== id || !p.days.includes(today) || seen.has(r.target_user_id)) continue
      seen.add(r.target_user_id)
      if (!came.has(`${id}|${r.target_user_id}`)) (out[id] ??= { rest: [], left: [] }).rest.push({ uid: r.target_user_id, reason: p.reason })
    }
  })
  for (const a of atts) {
    const why = a.clock_out ? sickOf(a.note) : null
    if (why) (out[a.job_id] ??= { rest: [], left: [] }).left.push({ uid: a.user_id, reason: why })
  }
  const uids = [...new Set(Object.values(out).flatMap((s) => [...s.rest, ...s.left].map((p) => p.uid)))]
  if (!uids.length) return {}
  // 이름은 이 회사 이 공고들에 지원했던 사람 것만 (출퇴근 탭과 같게 · 확정이 취소된 사람도 지원 기록으로 찾음)
  const names = new Map(
    await db()
      .from('applications')
      .select('user_id, job_id, company_id, user:users(name)')
      .eq('company_id', companyId)
      .in('job_id', ids)
      .in('user_id', uids)
      .then(
        (r) =>
          ((r.data ?? []) as unknown as { user_id: string; job_id: string; company_id: string; user: { name: string | null } | null }[])
            .filter((w) => w.company_id === companyId && ids.includes(w.job_id) && !!w.user?.name)
            .map((w) => [w.user_id, w.user!.name as string] as const),
        () => [] as (readonly [string, string])[],
      ),
  )
  const named = (p: { uid: string; reason: SickReason }): SickPerson => ({ ...p, name: names.get(p.uid) || '근무자' })
  return Object.fromEntries(Object.entries(out).map(([id, s]) => [id, { rest: s.rest.map(named), left: s.left.map(named) }]))
}

/**
 * ✏️ 정기 개선 2026-12-14 04:35 — 새로 추가: 오늘 쉼 — 이 회사 오늘 행사에서 아파서·다쳐서·개인 사정으로 쉬거나 먼저 귀가한 사람 수 (이 회사 자료만 · company_id).
 * 관리자 홈 '오늘 진행 행사' 카드의 '오늘 쉼 · 먼저 귀가' 줄과 같은 기준 (sickToday · 같은 사람은 한 번만 셈)
 * 여러 회사를 맡은 관리자 홈의 다른 회사 칩에 씀 — 회사를 바꿔 보지 않아도 오늘 빠진 사람이 있는 회사가 보이게 (빈자리 채우기)
 */
export async function sickNow(companyId: string, today: string): Promise<number> {
  const jobs = (
    must(
      await db()
        .from('jobs')
        .select('id, status, start_date, end_date, company_id')
        .eq('company_id', companyId)
        .in('status', ['open', 'closed'])
        .lte('start_date', today)
        .gte('end_date', today)
        .limit(30),
    ) as { id: string; status: string; start_date: string; end_date: string; company_id: string }[]
  ).filter((j) => j.company_id === companyId && (j.status === 'open' || j.status === 'closed') && j.start_date <= today && j.end_date >= today)
  if (!jobs.length) return 0
  const by = await sickToday(companyId, jobs.map((j) => j.id), today)
  return new Set(Object.values(by).flatMap((s) => [...s.rest, ...s.left].map((p) => p.uid))).size
}

/**
 * 미출근: 오늘 근무가 시작했는데(끝나기 전) 아직 출근 기록이 없는 확정자 수 — 이 회사 자료만 (company_id).
 * 관리자 홈 '오늘 진행 행사' 카드의 미출근과 같은 기준 (오늘 일하는 날로 고른 사람만 · 시작 전·끝난 행사는 안 셈).
 * 여러 회사를 맡은 관리자 홈의 다른 회사 칩에 씀 — 회사를 바꿔 보지 않아도 현장에 안 온 사람이 보이게 (정기 개선 2026-11-26 11:35)
 */
export async function absentNow(companyId: string, today: string, now = Date.now()): Promise<number> {
  const jobs = (
    must(
      await db()
        .from('jobs')
        .select('id, status, start_date, end_date, start_time, end_time, day_times, company_id') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
        .eq('company_id', companyId)
        .in('status', ['open', 'closed'])
        .gte('end_date', today)
        .lte('start_date', today),
    ) as (Pick<Job, 'id' | 'status' | 'start_date' | 'end_date' | 'start_time' | 'end_time'> & { company_id: string })[]
  ).filter(
    (j) =>
      j.company_id === companyId &&
      (j.status === 'open' || j.status === 'closed') &&
      j.start_date <= today &&
      j.end_date >= today &&
      dayStart(j, today).getTime() <= now && // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: kstAt(today, j.start_time))
      !workOver(j, today, now),
  )
  if (!jobs.length) return 0
  const ids = jobs.map((j) => j.id)
  const [apps, atts] = await Promise.all([
    db()
      .from('applications')
      .select('job_id, user_id, status, available_dates, company_id')
      .eq('company_id', companyId)
      .eq('status', 'approved')
      .in('job_id', ids)
      .limit(2000)
      .then((r) => must(r) as { job_id: string; user_id: string; status: string; available_dates: string[] | null; company_id: string }[]),
    db()
      .from('attendance')
      .select('job_id, user_id, work_date, company_id')
      .eq('company_id', companyId)
      .eq('work_date', today)
      .in('job_id', ids)
      .limit(2000)
      .then((r) => must(r) as { job_id: string; user_id: string; work_date: string; company_id: string }[]),
  ])
  const arrived = new Set(atts.filter((a) => a.company_id === companyId && a.work_date === today).map((a) => `${a.job_id}|${a.user_id}`))
  return apps.filter(
    (a) =>
      a.company_id === companyId &&
      a.status === 'approved' &&
      ids.includes(a.job_id) &&
      (!a.available_dates?.length || a.available_dates.includes(today)) &&
      !arrived.has(`${a.job_id}|${a.user_id}`),
  ).length
}

/**
 * 서류 안 보냄: 오늘·내일 근무하는 확정자 가운데 서명 서류(앱 서명)가 아직 하나도 없는 사람 수 — 이 회사 자료만 (company_id).
 * 근로계약서는 모집 마감 후에 가서(사용자 요청 2026-11-24) 마감을 잊으면 근무 직전까지 비어 있을 수 있음.
 * 대시보드 '서류 안 보냄 · 공고' 할 일과 같은 기준 — 여러 회사를 맡은 관리자 홈의 다른 회사 칩에 씀 (정기 개선 2026-11-25 02:35)
 */
export async function noDocsSoon(companyId: string, today: string, tomorrow: string): Promise<number> {
  const jobs = (
    must(
      await db()
        .from('jobs')
        .select('id, status, start_date, end_date, contract_method, required_docs, company_id')
        .eq('company_id', companyId)
        .in('status', ['open', 'closed'])
        .gte('end_date', today)
        .lte('start_date', tomorrow),
    ) as (Pick<Job, 'id' | 'status' | 'start_date' | 'end_date' | 'contract_method' | 'required_docs'> & { company_id: string })[]
  ).filter(
    (j) =>
      j.company_id === companyId &&
      (j.status === 'open' || j.status === 'closed') &&
      j.end_date >= today &&
      j.start_date <= tomorrow &&
      j.contract_method !== 'paper' &&
      j.contract_method !== 'external' &&
      (j.required_docs?.length ?? 0) > 0,
  )
  if (!jobs.length) return 0
  const ids = jobs.map((j) => j.id)
  const [apps, docs] = await Promise.all([
    allByIds<{ job_id: string; user_id: string; available_dates: string[] | null; status: string }>(ids, (part, a, b) =>
      db().from('applications').select('id, job_id, user_id, available_dates, status').eq('company_id', companyId).in('job_id', part).eq('status', 'approved').order('id').range(a, b),
    ),
    allByIds<{ job_id: string; user_id: string; status: string }>(ids, (part, a, b) =>
      db().from('signed_docs').select('id, job_id, user_id, status').eq('company_id', companyId).in('job_id', part).in('status', ['pending', 'signed']).order('id').range(a, b),
    ),
  ])
  const has = new Set(docs.filter((d) => d.status === 'pending' || d.status === 'signed').map((d) => `${d.job_id}|${d.user_id}`))
  const byId = new Map(jobs.map((j) => [j.id, j]))
  const works = (a: { job_id: string; available_dates: string[] | null }, d: string) => {
    const j = byId.get(a.job_id)
    return !!j && j.start_date <= d && j.end_date >= d && (!a.available_dates || a.available_dates.includes(d))
  }
  return new Set(
    apps.filter((a) => a.status === 'approved' && !has.has(`${a.job_id}|${a.user_id}`) && (works(a, today) || works(a, tomorrow))).map((a) => `${a.job_id}|${a.user_id}`),
  ).size
}

/**
 * 일했는데 서명 안 함: 오늘 전 날짜에 출근 기록이 있는데 그 공고 서류가 아직 '서명 대기'인 사람 (최근 30일 근무 · 이 회사 자료만).
 * 근로계약서는 일하기 전에 줘야 해서, 근무가 끝났어도 빨리 받아 두도록 대시보드 '확인할 일'에 (정기 개선 2026-11-23 14:35)
 * 공고·사람마다 하나: 마지막으로 일한 날 · 공고 이름
 */
export async function workedUnsigned(companyId: string, today: string): Promise<{ job_id: string; user_id: string; title: string; last: string }[]> {
  const since = kstDate(new Date(Date.parse(`${today}T12:00:00+09:00`) - 30 * 86_400_000))
  const docs = (
    must(await db().from('signed_docs').select('job_id, user_id, status, company_id').eq('company_id', companyId).eq('status', 'pending').limit(2000)) as {
      job_id: string
      user_id: string
      status: string
      company_id: string
    }[]
  ).filter((d) => d.status === 'pending' && d.company_id === companyId)
  if (!docs.length) return []
  const atts = await allByIds<{ job_id: string; user_id: string; work_date: string; company_id: string }>(
    docs.map((d) => d.job_id),
    (part, a, b) =>
      db()
        .from('attendance')
        .select('job_id, user_id, work_date, company_id')
        .eq('company_id', companyId)
        .in('job_id', part)
        .gte('work_date', since)
        .lt('work_date', today)
        .order('id')
        .range(a, b),
  )
  // 마지막으로 일한 날 (조건을 여기서 한 번 더 — 오늘 근무는 '오늘 근무 · 서명 안 함'이 맡음)
  const last = new Map<string, string>()
  for (const a of atts) {
    if (a.company_id !== companyId || a.work_date >= today || a.work_date < since) continue
    const k = `${a.job_id}|${a.user_id}`
    if ((last.get(k) ?? '') < a.work_date) last.set(k, a.work_date)
  }
  const hit = docs.filter((d) => last.has(`${d.job_id}|${d.user_id}`))
  if (!hit.length) return []
  const jobIds = [...new Set(hit.map((d) => d.job_id))]
  const jobs = await allByIds<{ id: string; title: string; company_id: string }>(jobIds, (part, a, b) =>
    db().from('jobs').select('id, title, company_id').eq('company_id', companyId).in('id', part).order('id').range(a, b),
  )
  const titleOf = new Map(jobs.filter((j) => j.company_id === companyId).map((j) => [j.id, j.title]))
  const seen = new Set<string>()
  return hit.flatMap((d) => {
    const k = `${d.job_id}|${d.user_id}`
    // 다른 회사 공고(제목을 못 읽음)거나 같은 사람 서류가 여러 건이면 한 번만
    if (seen.has(k) || !titleOf.has(d.job_id)) return []
    seen.add(k)
    return [{ job_id: d.job_id, user_id: d.user_id, title: titleOf.get(d.job_id)!, last: last.get(k)! }]
  })
}

/**
 * 끝난 행사(지난 30일)인데 결과를 못 들은 대기 지원자 (공고별 · 이 회사만 · 보류한 사람은 빼고).
 * 끝난 행사는 '확정 대기'에 안 나와 잊기 쉬움 → 대시보드 '확인할 일'·다른 회사 안내에서 알려 줌
 */
export async function lapsedWaiting(companyId: string, today: string): Promise<{ id: string; title: string; n: number }[]> {
  const monthAgo = kstDate(new Date(Date.parse(`${today}T12:00:00+09:00`) - 30 * 86_400_000))
  const r = await db()
    .from('jobs')
    .select('id, title, status, end_date')
    .eq('company_id', companyId)
    .in('status', ['open', 'closed'])
    .lt('end_date', today)
    .gte('end_date', monthAgo)
    .order('end_date', { ascending: false })
    .limit(100)
  // (조건을 여기서 한 번 더 — 받은 줄이 조건과 어긋나도 끝난 행사만)
  const jobs = ((r.error ? [] : r.data) as { id: string; title: string; status: string; end_date: string }[]).filter(
    (j) => (j.status === 'open' || j.status === 'closed') && j.end_date < today && j.end_date >= monthAgo,
  )
  if (!jobs.length) return []
  const w = await db().from('applications').select('job_id').eq('company_id', companyId).in('job_id', jobs.map((j) => j.id)).eq('status', 'applied').is('held_at', null).limit(2000)
  const by = new Map<string, number>()
  for (const a of (w.error ? [] : w.data) as { job_id: string }[]) by.set(a.job_id, (by.get(a.job_id) ?? 0) + 1)
  return jobs.filter((j) => by.has(j.id)).map((j) => ({ id: j.id, title: j.title, n: by.get(j.id)! }))
}

/**
 * ✏️ 정기 개선 2026-12-29 19:35 — 새로 추가: 이 공고들에서 담당자가 사람마다 마지막으로 보낸 '🏁 근무 종료 확인' 시각 (이 회사 문의함만 · company_id)
 * { '공고 id|사람 id': 시각 } · 읽기만 — '행사 끝날 때까지' 공고에서 버튼을 받은 사람만 '종료 안 누름'으로 셈 (근무자 화면과 같은 기준)
 */
export async function outAskedPairs(companyId: string, jobIds: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>()
  if (!jobIds.length) return out
  const rows = must(
    await db()
      .from('messages')
      .select('job_id, thread_user_id, body, created_at, company_id')
      .eq('company_id', companyId)
      .in('job_id', jobIds)
      .eq('from_admin', true)
      .order('created_at', { ascending: false })
      .limit(1000),
  ) as { job_id: string | null; thread_user_id: string; body: string | null; created_at: string; company_id: string | null }[]
  for (const m of rows) {
    if (m.company_id !== companyId || !m.job_id || !jobIds.includes(m.job_id) || !m.body?.startsWith(OUT_ASK_HEAD)) continue
    const k = `${m.job_id}|${m.thread_user_id}`
    const prev = out.get(k)
    if (!prev || m.created_at > prev) out.set(k, m.created_at)
  }
  return out
}

/** ✏️ 정기 개선 2026-12-29 19:35 — 새로 추가: 아래 overEndNow·overEndByJob이 같이 씀 — '행사 끝날 때까지' 공고에서 아직 조용히 둘 기록인지
 *  그런 공고가 없으면 읽지 않음 · 버튼 기록을 못 읽으면 예전처럼 모두 '종료 안 누름'으로 셈 (안내를 놓치지 않게) */
// ✏️ 정기 개선 2026-12-29 21:35: export 더함 — 공고 목록 '내 다른 회사 · 행사' 카드(OtherCoJobs)도 같은 기준을 쓰게 (예전: 이 파일 안에서만 · 내용은 그대로)
export async function endOpenCalmOf(
  companyId: string,
  byId: Map<string, Pick<Job, 'id' | 'start_time' | 'end_time'> & { conditions?: JobCondition[] | null }>,
  today: string,
  now: number,
): Promise<(a: { job_id: string; user_id: string; clock_in?: string | null; sched_start: string | null; sched_end: string | null }) => boolean> {
  const eo = [...byId.values()].filter((j) => isEndOpen(j)).map((j) => j.id)
  if (!eo.length) return () => false
  const asked = await outAskedPairs(companyId, eo).catch(() => null)
  if (!asked) return () => false
  return (a) => {
    const j = byId.get(a.job_id)
    if (!j || !isEndOpen(j)) return false
    const at = asked.get(`${a.job_id}|${a.user_id}`)
    return endOpenCalm(j, scheduledEnd(shiftOf(j, a), today).getTime(), !!at && (!a.clock_in || at > a.clock_in), now)
  }
}

/**
 * ✏️ 정기 개선 2026-11-29 00:36: 종료 안 누름 — 오늘 근무 종료 시각이 지났는데 아직 '근무 종료'를 안 누른 사람 수 (이 회사 자료만 · company_id).
 * 관리자 홈 '오늘 진행 행사' 카드의 '종료 안 누름'과 같은 기준 (사람마다 바뀐 근무 시간이 있으면 그 종료 시각 · 오늘 기록만).
 * 여러 회사를 맡은 관리자 홈의 다른 회사 칩에 씀 — 회사를 바꿔 보지 않아도 퇴근 처리가 남은 회사가 보이게
 */
export async function overEndNow(companyId: string, today: string, now = Date.now()): Promise<number> {
  const jobs = (
    must(
      await db()
        .from('jobs')
        .select('id, status, start_date, end_date, start_time, end_time, day_times, company_id, conditions') // ✏️ 정기 개선 2026-12-29 19:35: conditions도 읽음 ('행사 끝날 때까지' 공고 알아보기 · 예전: …, company_id까지) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
        .eq('company_id', companyId)
        .in('status', ['open', 'closed'])
        .gte('end_date', today)
        .lte('start_date', today),
    ) as (Pick<Job, 'id' | 'status' | 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'conditions'> & { company_id: string })[] // ✏️ 정기 개선 2026-12-29 19:35: 'conditions' 더함
  ).filter((j) => j.company_id === companyId && (j.status === 'open' || j.status === 'closed') && j.start_date <= today && j.end_date >= today)
  if (!jobs.length) return 0
  const byId = new Map(jobs.map((j) => [j.id, j]))
  const atts = must(
    await db()
      .from('attendance')
      .select('job_id, user_id, work_date, clock_in, clock_out, sched_start, sched_end, company_id') // ✏️ 정기 개선 2026-12-29 19:35: clock_in도 (출근한 뒤 버튼을 받았는지)
      .eq('company_id', companyId)
      .eq('work_date', today)
      .is('clock_out', null)
      .in('job_id', [...byId.keys()])
      .limit(2000),
  ) as { job_id: string; user_id: string; work_date: string; clock_in?: string | null; clock_out: string | null; sched_start: string | null; sched_end: string | null; company_id: string }[] // ✏️ 정기 개선 2026-12-29 19:35: clock_in 더함
  // ✏️ 사용자 요청 2026-12-12 "일정변경이 된거면 종료를 안누름이 아니라 변경동의": 더 늦게 끝나는 근무시간 변경에 답을 기다리는 사람은 빼고 셈 (관리자 홈 카드와 같은 기준 · 이 회사 요청만)
  const asks = atts.length
    ? (must(
        await db()
          .from('shift_changes')
          .select('job_id, user_id, work_date, start_time, end_time, created_at, status, company_id')
          .eq('company_id', companyId)
          .eq('status', 'pending')
          .in('job_id', [...byId.keys()])
          .limit(500),
      ) as { job_id: string; user_id: string; work_date: string | null; start_time: string; end_time: string; created_at: string; status: string; company_id: string }[]).filter((c) => c.status === 'pending' && c.company_id === companyId)
    : []
  // ✏️ 정기 개선 2026-12-29 19:35 (새로 더함): '행사 끝날 때까지' 공고에서 예정 종료 3시간 안 · 버튼 안 받은 사람은 뺌 (근무자 화면과 같은 기준)
  const calm = await endOpenCalmOf(companyId, byId, today, now)
  return atts.filter((a) => {
    const j = byId.get(a.job_id)
    // ✏️ 사용자 요청 2026-12-12: '&& !waitingAsk(…)' 추가 · 예전: … && workOver(shiftOf(j, a), today, now)
    // ✏️ 정기 개선 2026-12-29 19:35: 끝에 '&& !calm(a)' 더함
    return !!j && a.company_id === companyId && a.work_date === today && !a.clock_out && workOver(shiftOf(j, a), today, now) && !waitingAsk(asks, a.job_id, a.user_id, today, now) && !calm(a)
  }).length
}

/**
 * ✏️ 정기 개선 2026-12-26 12:35 — 새로 추가: 종료 안 누름을 공고별로 (위 overEndNow와 같은 기준 · 이 회사 자료만 · company_id)
 * 오늘 근무 종료 시각(사람마다 바뀐 근무 시간이 있으면 그 시각)이 지났는데 아직 '근무 종료'를 안 누른 사람 수 — { 공고 id: 사람 수 } (0명인 공고는 없음)
 * 더 늦게 끝나는 근무시간 변경에 답을 기다리는 사람은 빼고 셈 (관리자 홈 카드·다른 회사 칩과 같은 말)
 * 공고 목록 '지금 할 일'의 '종료 안 누름 n명' 버튼에 씀 — 근무 시간이 끝나 '출퇴근 보기' 버튼이 사라진 뒤에도 퇴근 처리가 남은 공고가 보이게 · 읽기만
 */
export async function overEndByJob(companyId: string, today: string, now = Date.now()): Promise<Record<string, number>> {
  const jobs = (
    must(
      await db()
        .from('jobs')
        .select('id, status, start_date, end_date, start_time, end_time, day_times, company_id, conditions') // ✏️ 정기 개선 2026-12-29 19:35: conditions도 읽음 ('행사 끝날 때까지' 공고 알아보기 · 예전: …, company_id까지) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): main 합치면서 day_times도 읽음 (예전: day_times 없이 기본 시간만)
        .eq('company_id', companyId)
        .in('status', ['open', 'closed'])
        .gte('end_date', today)
        .lte('start_date', today),
    ) as (Pick<Job, 'id' | 'status' | 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'conditions'> & { company_id: string })[] // ✏️ 정기 개선 2026-12-29 19:35: 'conditions' 더함
  ).filter((j) => j.company_id === companyId && (j.status === 'open' || j.status === 'closed') && j.start_date <= today && j.end_date >= today)
  if (!jobs.length) return {}
  const byId = new Map(jobs.map((j) => [j.id, j]))
  const atts = must(
    await db()
      .from('attendance')
      .select('job_id, user_id, work_date, clock_in, clock_out, sched_start, sched_end, company_id') // ✏️ 정기 개선 2026-12-29 19:35: clock_in도 (출근한 뒤 버튼을 받았는지)
      .eq('company_id', companyId)
      .eq('work_date', today)
      .is('clock_out', null)
      .in('job_id', [...byId.keys()])
      .limit(2000),
  ) as { job_id: string; user_id: string; work_date: string; clock_in?: string | null; clock_out: string | null; sched_start: string | null; sched_end: string | null; company_id: string }[] // ✏️ 정기 개선 2026-12-29 19:35: clock_in 더함
  if (!atts.length) return {}
  const asks = (must(
    await db()
      .from('shift_changes')
      .select('job_id, user_id, work_date, start_time, end_time, created_at, status, company_id')
      .eq('company_id', companyId)
      .eq('status', 'pending')
      .in('job_id', [...byId.keys()])
      .limit(500),
  ) as { job_id: string; user_id: string; work_date: string | null; start_time: string; end_time: string; created_at: string; status: string; company_id: string }[]).filter((c) => c.status === 'pending' && c.company_id === companyId)
  const out: Record<string, number> = {}
  const seen = new Set<string>()
  const calm = await endOpenCalmOf(companyId, byId, today, now) // ✏️ 정기 개선 2026-12-29 19:35 (새로 더함): 위 overEndNow와 같은 기준
  for (const a of atts) {
    const j = byId.get(a.job_id)
    if (!j || a.company_id !== companyId || a.work_date !== today || a.clock_out) continue
    if (!workOver(shiftOf(j, a), today, now) || waitingAsk(asks, a.job_id, a.user_id, today, now)) continue
    if (calm(a)) continue // ✏️ 정기 개선 2026-12-29 19:35 (새로 더함): '행사 끝날 때까지' 공고 · 예정 종료 3시간 안 · 버튼 안 받음
    // 같은 사람 기록이 두 줄이어도 1명
    const k = `${a.job_id}|${a.user_id}`
    if (seen.has(k)) continue
    seen.add(k)
    out[a.job_id] = (out[a.job_id] ?? 0) + 1
  }
  return out
}

/**
 * ✏️ 정기 개선 2026-12-11 00:35 — 새로 추가: 일정 변경 안 읽음 — 오늘·내일 근무 공고에 마지막으로 보낸 '🔔 일정 변경'을 아직 안 읽은 확정자 수 (이 회사 공고·지원·문의함만 · company_id).
 * 관리자 홈 '일정 변경 안 읽음 · 오늘/내일 근무' 할 일과 같은 기준 (확정자가 있는 공고 앞 8개 · 근무가 다 끝난 공고는 빼고).
 * today: 오늘 근무가 아직 안 끝난 공고의 사람 수 (칩을 빨갛게) · n: 오늘+내일 합.
 * 여러 회사를 맡은 관리자 홈의 다른 회사 칩에 씀 — 회사를 바꿔 보지 않아도 바뀐 일정을 못 본 사람이 있는 회사가 보이게
 */
export async function changeUnreadSoon(companyId: string, today: string, tomorrow: string, now = Date.now()): Promise<{ n: number; today: number }> {
  const none = { n: 0, today: 0 }
  const jobs = (
    must(
      await db()
        .from('jobs')
        .select('id, status, start_date, end_date, start_time, end_time, day_times, company_id') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
        .eq('company_id', companyId)
        .in('status', ['open', 'closed'])
        .gte('end_date', today)
        .lte('start_date', tomorrow)
        .order('start_date')
        .limit(200),
    ) as (Pick<Job, 'id' | 'status' | 'start_date' | 'end_date' | 'start_time' | 'end_time'> & { company_id: string })[]
  )
    .filter((j) => j.company_id === companyId && (j.status === 'open' || j.status === 'closed') && j.start_date <= tomorrow && j.end_date >= today)
    .sort((a, b) => a.start_date.localeCompare(b.start_date))
  if (!jobs.length) return none
  const apps = await db().from('applications').select('job_id, user_id, company_id').eq('company_id', companyId).in('job_id', jobs.map((j) => j.id)).eq('status', 'approved').limit(5000)
  const rows = ((apps.error ? [] : apps.data) as { job_id: string; user_id: string; company_id: string }[]).filter((a) => a.company_id === companyId)
  const ok = new Set(rows.map((a) => `${a.job_id}|${a.user_id}`))
  const withApproved = new Set(rows.map((a) => a.job_id))
  // 관리자 홈과 같이: 확정자가 있는 공고 앞 8개 → 그중 근무가 다 끝나지 않은 공고
  const live = jobs.filter((j) => withApproved.has(j.id)).slice(0, 8).filter((j) => !workOver(j, j.end_date, now))
  if (!live.length) return none
  const lasts = await Promise.all(live.map((j) => lastNudge(companyId, j.id, SIGNAL.change).catch(() => null)))
  const covers = (j: (typeof live)[number], d: string) => j.start_date <= d && j.end_date >= d
  const out = { ...none }
  live.forEach((j, i) => {
    const todayLive = covers(j, today) && !workOver(j, today, now)
    if (!todayLive && !covers(j, tomorrow)) return
    const k = (lasts[i]?.to ?? []).filter((t) => !t.read && ok.has(`${j.id}|${t.uid}`)).length
    out.n += k
    if (todayLive) out.today += k
  })
  return out
}

/**
 * ✏️ 정기 개선 2026-12-15 02:35 — 새로 추가: 근무자가 '계약 시간 이후 근무를 확인해 주세요'라고 보냈는데 담당자가 아직 답하지 않은 근무 수 (이 회사 출퇴근 기록만 · company_id).
 * 관리자 홈 '연장 근무 확인 요청' 할 일과 같은 기준 (ot_status pending · ot_by worker · 정산 전 · 200개까지) · 금액·계산 규칙은 건드리지 않음 (세기만)
 * 여러 회사를 맡은 관리자 홈의 다른 회사 칩에 씀 — 회사를 바꿔 보지 않아도 연장 확인을 기다리는 근무자가 있는 회사가 보이게 · 못 읽으면 0
 */
export async function otAskNow(companyId: string): Promise<number> {
  const r = await db().from('attendance').select('id, company_id, ot_status, ot_by, paid').eq('company_id', companyId).eq('ot_status', 'pending').eq('ot_by', 'worker').eq('paid', false).limit(200)
  if (r.error) return 0
  return ((r.data ?? []) as { company_id: string; ot_status: string | null; ot_by: string | null; paid: boolean }[]).filter(
    (a) => a.company_id === companyId && a.ot_status === 'pending' && a.ot_by === 'worker' && !a.paid,
  ).length
}

/**
 * ✏️ 정기 개선 2026-12-15 06:35 — 새로 추가: 오늘 현장에 왔는데 위치 확인이 안 돼 '📍 출근 확인 요청'을 보냈고 아직 출근 처리가 안 된 근무자 수 (같은 사람은 한 번).
 * 이 회사 자료만 (문의·공고·출퇴근 기록 모두 company_id) · 관리자 홈 '출근 확인 요청 · 공고' 할 일과 같은 기준 (오늘 보낸 요청 · 그 공고 오늘 출근 기록이 없음)
 * 여러 회사를 맡은 관리자 홈의 다른 회사 칩에 씀 — 현장에서 기다리는 사람이 있는 회사를 회사를 바꾸지 않아도 보이게 · 못 읽으면 0 · 출근 처리·금액은 건드리지 않음 (세기만)
 */
export async function arriveAskNow(companyId: string, today: string): Promise<number> {
  const asks = (
    must(
      await db()
        .from('messages')
        .select('thread_user_id, job_id, body, created_at, company_id')
        .eq('company_id', companyId)
        .eq('from_admin', false)
        .like('body', '%출근 확인 요청%') // 오늘 일반 문의가 많아도 300건 안에서 밀리지 않게 (아래 signalOf로 첫 줄을 한 번 더 확인)
        .gte('created_at', kstAt(today, '00:00').toISOString())
        .limit(300),
    ) as { thread_user_id: string; job_id: string | null; body: string; created_at: string; company_id: string }[]
  ).filter((m) => m.company_id === companyId && !!m.job_id && kstDate(m.created_at) === today && signalOf(m.body) === 'arrive')
  if (!asks.length) return 0
  const ids = [...new Set(asks.map((m) => m.job_id as string))]
  const [jobs, atts] = await Promise.all([
    db()
      .from('jobs')
      .select('id, company_id')
      .eq('company_id', companyId)
      .in('id', ids)
      .then((r) => (must(r) as { id: string; company_id: string }[]).filter((j) => j.company_id === companyId).map((j) => j.id)),
    db()
      .from('attendance')
      .select('job_id, user_id, work_date, company_id')
      .eq('company_id', companyId)
      .eq('work_date', today)
      .in('job_id', ids)
      .limit(2000)
      .then((r) => must(r) as { job_id: string; user_id: string; work_date: string; company_id: string }[]),
  ])
  const ours = new Set(jobs)
  const arrived = new Set(atts.filter((a) => a.company_id === companyId && a.work_date === today).map((a) => `${a.job_id}|${a.user_id}`))
  return new Set(asks.filter((m) => ours.has(m.job_id as string) && !arrived.has(`${m.job_id}|${m.thread_user_id}`)).map((m) => m.thread_user_id)).size
}

/**
 * ✏️ 정기 개선 2026-12-20 00:35 — 새로 추가: 이 회사 외주 대금 중 지급 예정일이 지났는데 아직 지급 안 한 건 (건수 · 금액 합계).
 * 관리자 홈 '외주 대금 지급일 지남' 할 일과 같은 기준 (지급 안 함 · 예정일 < 오늘) · 이 회사 자료만 (company_id 한 번 더 확인)
 * 여러 회사를 맡은 관리자 홈의 다른 회사 칩에 씀 — 회사를 바꿔 보지 않아도 대금이 늦은 회사가 보이게 · 못 읽으면 0 · 지급 처리는 건드리지 않음 (세기만)
 */
export async function vendorLateNow(companyId: string, today: string): Promise<{ n: number; sum: number }> {
  const r = await db().from('vendor_payments').select('id, company_id, due_date, paid_at, amount').eq('company_id', companyId).is('paid_at', null).lt('due_date', today).limit(1000)
  if (r.error) return { n: 0, sum: 0 }
  const late = ((r.data ?? []) as { company_id: string; due_date: string | null; paid_at: string | null; amount: number | null }[]).filter(
    (p) => p.company_id === companyId && !p.paid_at && !!p.due_date && p.due_date < today,
  )
  return { n: late.length, sum: late.reduce((t, p) => t + (p.amount ?? 0), 0) }
}

/**
 * ✏️ 정기 개선 2026-12-26 08:35 — 새로 추가: 이 회사 오늘(시작 전)·내일 근무에 확정된 사람이 있는데 집결 장소가 비어 있는 공고 수.
 * 관리자 홈 '집결 장소 없음 · 오늘/내일 근무' 할 일과 같은 기준 (진행·예정 공고 · 확정 1명 이상 · 근무가 다 끝나지 않음 · 오늘은 시작 시각 전까지만)
 * today: 그중 오늘 시작 전인 공고 수 (칩 숫자 빨강) · 이 회사 자료만 (공고·지원 모두 company_id 한 번 더 확인) · 못 읽으면 0 · 공고는 건드리지 않음 (세기만)
 * 여러 회사를 맡은 관리자 홈의 다른 회사 칩에 씀 — 회사를 바꿔 보지 않아도 '어디로 가요?' 전화가 올 회사가 보이게
 */
export async function meetMissingSoon(companyId: string, today: string, tomorrow: string): Promise<{ n: number; today: number }> {
  const none = { n: 0, today: 0 }
  const now = new Date()
  const r = await db()
    .from('jobs')
    // ✏️ 정기 개선 2026-12-26 20:35: day_times 더 읽음 — 날짜마다 시간이 다른 공고는 그날 시작·마지막 날 끝 시각으로 (예전: 'id, status, start_date, end_date, start_time, end_time, meeting_point, company_id')
    .select('id, status, start_date, end_date, start_time, end_time, day_times, meeting_point, company_id')
    .eq('company_id', companyId)
    .in('status', ['open', 'closed'])
    .gte('end_date', today)
    .lte('start_date', tomorrow)
    .limit(200)
  if (r.error) return none
  const covers = (j: { start_date: string; end_date: string }, d: string) => j.start_date <= d && j.end_date >= d
  // ✏️ 정기 개선 2026-12-26 20:35: 오늘 시작 전 = 오늘 그날 시작 시각 전 (dayStart · 예전: kstAt(today, j.start_time) > now) · 타입에 day_times 더함
  const jobs = ((r.data ?? []) as (Pick<Job, 'id' | 'status' | 'start_date' | 'end_date' | 'start_time' | 'end_time'> & { meeting_point: string | null; company_id: string; day_times?: DayTimes | null })[]).filter(
    (j) =>
      j.company_id === companyId &&
      (j.status === 'open' || j.status === 'closed') &&
      !j.meeting_point?.trim() &&
      ((covers(j, today) && dayStart(j, today) > now) || covers(j, tomorrow)) &&
      !workOver(j, j.end_date, now.getTime()),
  )
  if (!jobs.length) return none
  const apps = await db().from('applications').select('job_id, company_id').eq('company_id', companyId).in('job_id', jobs.map((j) => j.id)).eq('status', 'approved').limit(5000)
  if (apps.error) return none
  const withApproved = new Set(((apps.data ?? []) as { job_id: string; company_id: string }[]).filter((a) => a.company_id === companyId).map((a) => a.job_id))
  const live = jobs.filter((j) => withApproved.has(j.id))
  // ✏️ 정기 개선 2026-12-26 20:35: 오늘 칩 숫자도 그날 시작 시각 기준 (예전: kstAt(today, j.start_time) > now)
  return { n: live.length, today: live.filter((j) => covers(j, today) && dayStart(j, today) > now).length }
}

/**
 * ✏️ 정기 개선 2026-12-30 07:35 — 새로 추가: 이 회사 진행·예정 공고 중 근무일이 2027-01-01 뒤로 걸치는데 2027년 최저임금(시급 10,700원)보다 낮은 공고 수.
 * 관리자 홈 '2027년 최저임금보다 낮은 공고' 할 일과 같은 기준 (low2027 · 진행·예정 = open·closed · 끝나는 날이 오늘 이후)
 * 이 회사 자료만 (company_id 한 번 더 확인) · 못 읽으면 0 · 공고는 건드리지 않음 (세기만) · 알려 주기만 — 저장 기준·급여 계산은 그대로
 * 여러 회사를 맡은 관리자 홈의 다른 회사 칩에 씀 — 회사를 바꿔 보지 않아도 새해 전에 고칠 공고가 있는 회사가 보이게
 */
export async function wage27Soon(companyId: string, today: string): Promise<number> {
  const r = await db()
    .from('jobs')
    .select('*') // 급여 셈에 쓰는 칸(쉬는 시간·반올림·날짜별 시간 등)을 빠짐없이 — 관리자 홈 activeJobs와 같은 칸
    .eq('company_id', companyId)
    .in('status', ['open', 'closed'])
    .gte('end_date', today > WAGE_2027_FROM ? today : WAGE_2027_FROM)
    .limit(500)
  if (r.error) return 0
  return ((r.data ?? []) as unknown as (Job & { company_id: string })[]).filter(
    (j) => j.company_id === companyId && (j.status === 'open' || j.status === 'closed') && j.end_date >= today && !!low2027(j),
  ).length
}

/**
 * ✏️ 정기 개선 2026-12-31 12:35 — 새로 추가: 이 회사 진행·예정 공고 중 오늘부터 7일 안의 공휴일(신정·설 등 · lib/holidays)에 근무하는 확정자 수.
 * 관리자 홈 '공휴일 근무' 할 일과 같은 기준 — 그 회사 설정이 '5인 이상 사업장'일 때만 · 공고마다 기간 안 첫 공휴일 · 근무 가능한 날을 고른 사람은 그날 고른 사람만
 * 이 회사 자료만 (설정·공고 모두 그 회사 · 공고 company_id 한 번 더 확인) · 못 읽으면 0 · 공고·급여는 건드리지 않음 (세기만 · 휴일 가산은 지금처럼 직접 넣음)
 * date·name: 가장 이른 그 공휴일 (칩에 길게 누르면 보이는 뜻) · 여러 회사를 맡은 관리자 홈의 다른 회사 칩에 씀 — 회사를 바꿔 보지 않아도 휴일 가산을 챙길 회사가 보이게
 */
export async function holidaySoon(companyId: string, today: string): Promise<{ n: number; date: string | null; name: string | null }> {
  const none = { n: 0, date: null, name: null }
  const s = await getSettings(companyId)
  if (!s.workplace_5plus) return none
  const weekEnd = kstDate(new Date(Date.now() + 6 * 86_400_000))
  const r = await db()
    .from('jobs')
    .select('id, status, start_date, end_date, company_id, applications(status, available_dates)')
    .eq('company_id', companyId)
    .in('status', ['open', 'closed'])
    .gte('end_date', today)
    .lte('start_date', weekEnd)
    .limit(300)
  if (r.error) return none
  const hits = ((r.data ?? []) as unknown as (Pick<Job, 'id' | 'status' | 'start_date' | 'end_date'> & { company_id: string; applications?: { status: string; available_dates?: string[] | null }[] | null })[])
    .flatMap((j) => {
      if (j.company_id !== companyId || (j.status !== 'open' && j.status !== 'closed') || j.end_date < today) return []
      const h = firstHoliday(j.start_date > today ? j.start_date : today, j.end_date < weekEnd ? j.end_date : weekEnd)
      if (!h) return []
      const n = (j.applications ?? []).filter((a) => a.status === 'approved' && (!a.available_dates?.length || a.available_dates.includes(h.date))).length
      return n ? [{ ...h, n }] : []
    })
    .sort((x, y) => x.date.localeCompare(y.date))
  if (!hits.length) return none
  return { n: hits.reduce((t, h) => t + h.n, 0), date: hits[0].date, name: hits[0].name }
}

/**
 * ✏️ 정기 개선 2026-12-31 13:35 (새로 추가): 회사 설정 '5인 이상' 체크 아래 — 이 회사의 가장 가까운 공휴일 근무 (앞으로 14일)
 * - 위 holidaySoon과 같은 셈(이 회사 공고만 · 모집 중·마감 · 확정자 중 그날을 고른 사람)이지만 5인 이상이 아니어도 셈
 *   (체크를 켜고 끄면 가산이 붙는지가 바뀌는 걸 바로 보여 주려고 · 가산 말은 관리자 설정 화면에만)
 * - 가장 이른 공휴일 하루만: 그날 근무하는 확정자 수 · 그날 공고가 하나면 그 공고 id (출석 체크 탭 '🎌' 줄로)
 * - 회사는 companyId 하나만 (읽은 뒤 company_id 한 번 더 확인) · 못 읽으면 null · 급여 계산·DB는 그대로
 */
export async function holidayWork(companyId: string, today: string, days = 14): Promise<{ n: number; date: string; name: string; job: string | null } | null> {
  const until = kstDate(new Date(Date.now() + (days - 1) * 86_400_000))
  const r = await db()
    .from('jobs')
    .select('id, status, start_date, end_date, company_id, applications(status, available_dates)')
    .eq('company_id', companyId)
    .in('status', ['open', 'closed'])
    .gte('end_date', today)
    .lte('start_date', until)
    .limit(300)
  if (r.error) return null
  const hits = ((r.data ?? []) as unknown as (Pick<Job, 'id' | 'status' | 'start_date' | 'end_date'> & { company_id: string; applications?: { status: string; available_dates?: string[] | null }[] | null })[]).flatMap((j) => {
    if (j.company_id !== companyId || (j.status !== 'open' && j.status !== 'closed') || j.end_date < today) return []
    const h = firstHoliday(j.start_date > today ? j.start_date : today, j.end_date < until ? j.end_date : until)
    if (!h) return []
    const n = (j.applications ?? []).filter((a) => a.status === 'approved' && (!a.available_dates?.length || a.available_dates.includes(h.date))).length
    return n ? [{ ...h, n, id: j.id }] : []
  })
  if (!hits.length) return null
  const date = hits.reduce((m, h) => (h.date < m ? h.date : m), hits[0].date)
  const same = hits.filter((h) => h.date === date)
  return { n: same.reduce((t, h) => t + h.n, 0), date, name: same[0].name, job: same.length === 1 ? same[0].id : null }
}

/**
 * 여러 회사를 맡은 관리자: 지금 보는 회사 말고 다른 회사에 쌓인 일 — 새 문의(n) + 확정을 기다리는 지원자(waiting)
 * + 오늘 진행하는 행사(today) · 내일 시작하는 행사(tomorrow) + 끝난 행사인데 결과를 못 들은 대기 지원자(lapsed).
 * 회사는 이 관리자가 속한 곳(companies)만 봄 · 12곳까지 · 아무것도 없으면 뺌 (대시보드 안내·회사 고르기 표시)
 */
export async function otherCompaniesTodo(
  /** role: 그 회사에서 내 역할 — 대표('owner')인 회사만 관리자 가입 신청 수를 셈 (승인은 대표만 할 수 있어서) */
  companies: { id: string; name: string; role?: string }[],
  currentId: string,
  /** 관리자 홈에서만: 약속한 정산일이 오늘이거나 지났는데 지급 전인 근무자 수 · 서명 없이 근무한 사람 수 (메뉴의 회사 바꾸기에서는 묻지 않음 — 화면마다 느려지지 않게) */
  withPay = false,
  // ✏️ 정기 개선 2026-12-11 00:35: change · changeToday 추가 (예전: … absent: number; overEnd: number }[]>)
  // ✏️ 정기 개선 2026-12-14 04:35: sick 추가 (예전: … change: number; changeToday: number }[]>)
  // ✏️ 정기 개선 2026-12-15 02:35: ot 추가 (예전: … changeToday: number; sick: number }[]>)
  // ✏️ 정기 개선 2026-12-15 06:35: arrive 추가 (예전: … sick: number; ot: number }[]>)
  // ✏️ 정기 개선 2026-12-20 00:35: vpay · vpaySum 추가 (예전: … ot: number; arrive: number }[]>)
  // ✏️ 정기 개선 2026-12-26 08:35: meet · meetToday 추가 (예전: … vpay: number; vpaySum: number }[]>)
  // ✏️ 정기 개선 2026-12-30 07:35: w27 추가 (예전: … meet: number; meetToday: number }[]>)
  // ✏️ 정기 개선 2026-12-31 12:35: hol · holDate · holName 추가 (예전: … meetToday: number; w27: number }[]>)
  // ✏️ 정기 개선 2027-01-02 00:35: notice 추가 (예전: … holDate: string | null; holName: string | null }[]>)
): Promise<{ id: string; name: string; n: number; waiting: number; today: number; tomorrow: number; unsigned: number; lapsed: number; payLate: number; join: number; worked: number; nodoc: number; absent: number; overEnd: number; change: number; changeToday: number; sick: number; ot: number; arrive: number; vpay: number; vpaySum: number; meet: number; meetToday: number; w27: number; hol: number; holDate: string | null; holName: string | null; notice: number }[]> {
  const others = companies.filter((c) => c.id !== currentId).slice(0, 12)
  if (!others.length) return []
  const today = kstDate()
  const tomorrow = kstDate(new Date(Date.now() + 86_400_000))
  const rows = await Promise.all(
    others.map(async (c) => {
      // ✏️ 정기 개선 2026-12-11 00:35: change 추가 (예전: const [n, now, lapsed, payLate, join, worked, nodoc, absent, overEnd] = …)
      // ✏️ 정기 개선 2026-12-14 04:35: sick 추가 (예전: const [n, now, lapsed, payLate, join, worked, nodoc, absent, overEnd, change] = …)
      // ✏️ 정기 개선 2026-12-15 02:35: ot 추가 (예전: const [n, now, lapsed, payLate, join, worked, nodoc, absent, overEnd, change, sick] = …)
      // ✏️ 정기 개선 2026-12-15 06:35: arrive 추가 (예전: const [n, now, lapsed, payLate, join, worked, nodoc, absent, overEnd, change, sick, ot] = …)
      // ✏️ 정기 개선 2026-12-20 00:35: vlate 추가 (예전: const [n, now, lapsed, payLate, join, worked, nodoc, absent, overEnd, change, sick, ot, arrive] = …)
      // ✏️ 정기 개선 2026-12-26 08:35: meet 추가 (예전: const [n, now, lapsed, payLate, join, worked, nodoc, absent, overEnd, change, sick, ot, arrive, vlate] = …)
      // ✏️ 정기 개선 2026-12-30 07:35: w27 추가 (예전: const [n, now, lapsed, payLate, join, worked, nodoc, absent, overEnd, change, sick, ot, arrive, vlate, meet] = …)
      // ✏️ 정기 개선 2026-12-31 12:35: hol 추가 (예전: const [n, now, lapsed, payLate, join, worked, nodoc, absent, overEnd, change, sick, ot, arrive, vlate, meet, w27] = …)
      // ✏️ 정기 개선 2027-01-02 00:35: notice 추가 (예전: const [n, now, lapsed, payLate, join, worked, nodoc, absent, overEnd, change, sick, ot, arrive, vlate, meet, w27, hol] = …)
      const [n, now, lapsed, payLate, join, worked, nodoc, absent, overEnd, change, sick, ot, arrive, vlate, meet, w27, hol, notice] = await Promise.all([
        unreadForAdmins(c.id).catch(() => 0),
        companyNow(c.id, today, tomorrow).catch(() => ({ waiting: 0, today: 0, tomorrow: 0, unsigned: 0, pendingKeys: new Set<string>() })),
        lapsedWaiting(c.id, today).then(
          (l) => l.reduce((t, j) => t + j.n, 0),
          () => 0,
        ),
        withPay
          ? unpaidByJob(c.id, today).then(
              (u) => Object.values(u).reduce((t, j) => t + (j.payday && j.payday <= today ? j.n : 0), 0),
              () => 0,
            )
          : 0,
        // 내가 대표인 다른 회사에 승인을 기다리는 관리자 가입 신청 (지금 보는 회사에서만 보이면 다른 회사 신청은 묻혀서 · 정기 개선 2026-11-23 03:35)
        c.role === 'owner'
          ? db()
              .from('company_join_requests')
              .select('user_id', { count: 'exact', head: true })
              .eq('company_id', c.id)
              .then(
                (r) => (r.error ? 0 : (r.count ?? 0)),
                () => 0,
              )
          : 0,
        // 관리자 홈에서만: 그 회사에서 일했는데(지난 날 출근 기록) 서류 서명이 아직인 사람 — 대시보드 '일했는데 서명 안 함'과 같은 기준 (정기 개선 2026-11-23 16:35)
        withPay ? workedUnsigned(c.id, today).catch(() => []) : [],
        // 관리자 홈에서만: 오늘·내일 근무 확정자 중 서명 서류가 아직 안 간 사람 (그 회사로 바꾸면 '서류 안 보냄 · 공고' 할 일)
        withPay ? noDocsSoon(c.id, today, tomorrow).catch(() => 0) : 0,
        // 관리자 홈에서만: 그 회사 오늘 행사가 시작했는데 아직 안 온 확정자 (회사를 바꾸면 '오늘 진행 행사' 카드에서 전화·근무 시작 버튼) — 정기 개선 2026-11-26 11:35
        withPay ? absentNow(c.id, today).catch(() => 0) : 0,
        // ✏️ 정기 개선 2026-11-29 00:36: 관리자 홈에서만 · 그 회사 오늘 종료 시각이 지났는데 근무 종료를 안 누른 사람 (회사를 바꾸면 '근무 종료 안 누름 · 공고 오늘' 할 일)
        withPay ? overEndNow(c.id, today).catch(() => 0) : 0,
        // ✏️ 정기 개선 2026-12-11 00:35: 관리자 홈에서만 · 그 회사 오늘·내일 근무 확정자 중 마지막 '🔔 일정 변경'을 아직 안 읽은 사람 (회사를 바꾸면 '일정 변경 안 읽음 · 오늘/내일 근무' 할 일)
        withPay ? changeUnreadSoon(c.id, today, tomorrow).catch(() => ({ n: 0, today: 0 })) : { n: 0, today: 0 },
        // ✏️ 정기 개선 2026-12-14 04:35: 관리자 홈에서만 · 그 회사 오늘 행사에서 아파서·다쳐서·개인 사정으로 쉬거나 먼저 귀가한 사람 (회사를 바꾸면 '오늘 진행 행사' 카드의 '오늘 쉼 · 먼저 귀가' 줄)
        withPay ? sickNow(c.id, today).catch(() => 0) : 0,
        // ✏️ 정기 개선 2026-12-15 02:35: 관리자 홈에서만 · 그 회사 근무자가 연장 근무 확인을 요청했는데 아직 답하지 않은 근무 (회사를 바꾸면 '연장 근무 확인 요청' 할 일)
        withPay ? otAskNow(c.id).catch(() => 0) : 0,
        // ✏️ 정기 개선 2026-12-15 06:35: 관리자 홈에서만 · 그 회사 오늘 현장에 왔는데 위치 확인이 안 돼 출근 처리를 기다리는 사람 (회사를 바꾸면 '출근 확인 요청 · 공고' 할 일)
        withPay ? arriveAskNow(c.id, today).catch(() => 0) : 0,
        // ✏️ 정기 개선 2026-12-20 00:35: 관리자 홈에서만 · 그 회사 외주 대금 중 지급일이 지났는데 아직 지급 안 한 건 (회사를 바꾸면 '외주 대금 지급일 지남' 할 일)
        withPay ? vendorLateNow(c.id, today).catch(() => ({ n: 0, sum: 0 })) : { n: 0, sum: 0 },
        // ✏️ 정기 개선 2026-12-26 08:35: 관리자 홈에서만 · 그 회사 오늘(시작 전)·내일 근무에 확정자가 있는데 집결 장소가 빈 공고 (회사를 바꾸면 '집결 장소 없음 · 오늘/내일 근무' 할 일)
        withPay ? meetMissingSoon(c.id, today, tomorrow).catch(() => ({ n: 0, today: 0 })) : { n: 0, today: 0 },
        // ✏️ 정기 개선 2026-12-30 07:35: 관리자 홈에서만 · 그 회사 진행·예정 공고 중 2027년 최저임금(1/1부터 시급 10,700원)보다 낮은 공고 (회사를 바꾸면 '2027년 최저임금보다 낮은 공고' 할 일)
        withPay ? wage27Soon(c.id, today).catch(() => 0) : 0,
        // ✏️ 정기 개선 2026-12-31 12:35: 관리자 홈에서만 · 그 회사(5인 이상 사업장) 7일 안 공휴일에 근무하는 확정자 (회사를 바꾸면 '공휴일 근무' 할 일)
        withPay ? holidaySoon(c.id, today).catch(() => ({ n: 0, date: null, name: null })) : { n: 0, date: null, name: null },
        // ✏️ 정기 개선 2027-01-02 00:35: 관리자 홈에서만 · 그 회사 내일 시작하는 공고 중 확정자가 있는데 '📢 공지'를 한 번도 안 보낸 공고 수 (회사를 바꾸면 '공지 안 보냄 · 내일 근무' 할 일)
        //   noticeLeftOn: 그 회사 공고만(company_id + JS 한 번 더) · 그 회사 문의함·그 공고 것만 · 못 읽으면 0 (total은 지금 공고 몫이 더해져 안 씀)
        withPay ? noticeLeftOn(c.id, tomorrow, '').then((r) => r?.left.length ?? 0, () => 0) : 0,
      ])
      const { pendingKeys, ...counts } = now
      const workedN = worked.filter((w) => !pendingKeys.has(`${w.job_id}|${w.user_id}`)).length
      // ✏️ 정기 개선 2026-12-11 00:35: change · changeToday 추가 (예전: … nodoc, absent, overEnd })
      // ✏️ 정기 개선 2026-12-14 04:35: sick 추가 (예전: … change: change.n, changeToday: change.today })
      // ✏️ 정기 개선 2026-12-15 02:35: ot 추가 (예전: … changeToday: change.today, sick })
      // ✏️ 정기 개선 2026-12-15 06:35: arrive 추가 (예전: … sick, ot })
      // ✏️ 정기 개선 2026-12-20 00:35: vpay · vpaySum 추가 (예전: … sick, ot, arrive })
      // ✏️ 정기 개선 2026-12-26 08:35: meet · meetToday 추가 (예전: … vpay: vlate.n, vpaySum: vlate.sum })
      // ✏️ 정기 개선 2026-12-30 07:35: w27 추가 (예전: … meet: meet.n, meetToday: meet.today })
      // ✏️ 정기 개선 2026-12-31 12:35: hol · holDate · holName 추가 (예전: … meetToday: meet.today, w27 })
      // ✏️ 정기 개선 2027-01-02 00:35: notice 추가 (예전: … w27, hol: hol.n, holDate: hol.date, holName: hol.name })
      return { id: c.id, name: c.name, n, ...counts, lapsed, payLate, join, worked: workedN, nodoc, absent, overEnd, change: change.n, changeToday: change.today, sick, ot, arrive, vpay: vlate.n, vpaySum: vlate.sum, meet: meet.n, meetToday: meet.today, w27, hol: hol.n, holDate: hol.date, holName: hol.name, notice }
    }),
  )
  // ✏️ 정기 개선 2026-12-11 00:35: '|| c.change > 0' 추가 (일정 변경 안 읽음만 있는 회사도 칩이 보이게)
  // ✏️ 정기 개선 2026-12-14 04:35: '|| c.sick > 0' 추가 (오늘 쉼만 있는 회사도 칩이 보이게 · 예전: … || c.change > 0)
  // ✏️ 정기 개선 2026-12-15 02:35: '|| c.ot > 0' 추가 (연장 확인 요청만 있는 회사도 칩이 보이게 · 예전: … || c.sick > 0)
  // ✏️ 정기 개선 2026-12-15 06:35: '|| c.arrive > 0' 추가 (출근 확인 요청만 있는 회사도 칩이 보이게 · 예전: … || c.ot > 0)
  // ✏️ 정기 개선 2026-12-20 00:35: '|| c.vpay > 0' 추가 (외주 대금 지급일 지남만 있는 회사도 칩이 보이게 · 예전: … || c.arrive > 0)
  // ✏️ 정기 개선 2026-12-26 08:35: '|| c.meet > 0' 추가 (집결 장소 없음만 있는 회사도 칩이 보이게 · 예전: … || c.vpay > 0)
  // ✏️ 정기 개선 2026-12-30 07:35: '|| c.w27 > 0' 추가 (새해 시급 낮은 공고만 있는 회사도 칩이 보이게 · 예전: … || c.meet > 0)
  // ✏️ 정기 개선 2026-12-31 12:35: '|| c.hol > 0' 추가 (공휴일 근무만 있는 회사도 칩이 보이게 · 예전: … || c.w27 > 0)
  // ✏️ 정기 개선 2027-01-02 00:35: '|| c.notice > 0' 추가 (공지 안 보낸 내일 공고만 있는 회사도 칩이 보이게 · 예전: … || c.hol > 0)
  return rows.filter((c) => c.n > 0 || c.waiting > 0 || c.today > 0 || c.tomorrow > 0 || c.lapsed > 0 || c.payLate > 0 || c.join > 0 || c.worked > 0 || c.nodoc > 0 || c.absent > 0 || c.overEnd > 0 || c.change > 0 || c.sick > 0 || c.ot > 0 || c.arrive > 0 || c.vpay > 0 || c.meet > 0 || c.w27 > 0 || c.hol > 0 || c.notice > 0)
}

/**
 * 끝난 행사에서 근무를 마쳤는데 아직 '지급 완료'로 처리하지 않은 근무자 수 (공고별, 이 회사만).
 * 급여 지급을 빠뜨리지 않게 대시보드 '확인할 일'·지난 공고 목록에 표시
 */
export async function unpaidByJob(companyId: string, today: string): Promise<Record<string, { title: string; n: number; payday: string | null }>> {
  // 1000줄이 넘으면 DB가 말없이 잘라서 끝까지 나눠 받음 (지급 안 한 사람이 빠지지 않게)
  const rows = (
    await allPages<{ job_id: string; user_id: string; clock_out: string | null; paid: boolean }>((a, b) =>
      db().from('attendance').select('job_id, user_id, clock_out, paid').eq('company_id', companyId).eq('paid', false).order('id').range(a, b),
    )
  ).filter((r) => !r.paid && r.clock_out)
  const ids = [...new Set(rows.map((r) => r.job_id))]
  if (!ids.length) return {}
  const jobs = must(await db().from('jobs').select('id, title, end_date, status, pay_day').eq('company_id', companyId).in('id', ids)) as Pick<
    Job,
    'id' | 'title' | 'end_date' | 'status' | 'pay_day'
  >[]
  const endedJobs = jobs.filter((j) => j.end_date < today && j.status !== 'cancelled')
  const ended = new Map(endedJobs.map((j) => [j.id, j.title]))
  const users: Record<string, Set<string>> = {}
  for (const r of rows) if (ended.has(r.job_id)) (users[r.job_id] ??= new Set()).add(r.user_id)
  // 근무자에게 약속한 정산일: 마지막으로 알린 '💰 정산 예정일' (우리 회사 문의함) · 알린 적 없으면 공고의 지급일 글자로 짐작
  const told = new Map<string, string>()
  const endedIds = Object.keys(users)
  if (endedIds.length) {
    const notes = await allByIds<{ job_id: string; body: string; created_at: string }>(endedIds, (part, a, b) =>
      db()
        .from('messages')
        .select('id, job_id, body, created_at')
        .eq('company_id', companyId)
        .eq('from_admin', true)
        .in('job_id', part)
        .like('body', `${SIGNAL.payday}%`)
        .order('id')
        .range(a, b),
    ).catch(() => [] as { job_id: string; body: string; created_at: string }[])
    for (const m of notes.filter((x) => x.body.startsWith(SIGNAL.payday)).sort((a, b) => b.created_at.localeCompare(a.created_at))) {
      if (told.has(m.job_id)) continue
      const d = paydayDate(parsePayday(m.body), kstDate(new Date(m.created_at)))
      if (d) told.set(m.job_id, d)
    }
  }
  const byId = new Map(endedJobs.map((j) => [j.id, j]))
  return Object.fromEntries(
    Object.entries(users).map(([id, s]) => {
      const j = byId.get(id)!
      return [id, { title: ended.get(id)!, n: s.size, payday: told.get(id) ?? paydayGuess(j.pay_day, j.end_date)?.date ?? null }]
    }),
  )
}

export type JobWage = { gross: number; net: number; paidNet: number; people: number; incomplete: number }

/** 출퇴근 기록으로 사람별 정산 → 공고 합계 (정산 탭과 같은 계산 · 규칙은 lib/pay 그대로) */
export function wageTotal(job: Job, atts: Attendance[]): JobWage {
  const byUser = new Map<string, Attendance[]>()
  for (const a of atts) if (a.job_id === job.id) byUser.set(a.user_id, [...(byUser.get(a.user_id) ?? []), a])
  const out: JobWage = { gross: 0, net: 0, paidNet: 0, people: 0, incomplete: 0 }
  for (const mine of byUser.values()) {
    const s = settle(job, mine.map((a) => calcDay(job, a)))
    const done = mine.filter((a) => a.clock_out)
    out.gross += s.gross
    out.net += s.net
    out.incomplete += s.incomplete
    if (s.gross > 0) out.people++
    if (done.length > 0 && done.every((a) => a.paid)) out.paidNet += s.net
  }
  return out
}

/** 공고 목록용: 이 회사 공고들의 지급총액 (세전) · 실수령 · 지급 완료 금액 */
export async function wageTotals(companyId: string, jobs: Job[]): Promise<Record<string, JobWage>> {
  if (!jobs.length) return {}
  // 1000줄이 넘으면 DB가 말없이 잘라서 끝까지 나눠 받음 (큰 행사의 지급총액이 적게 보이지 않게 · 공고가 많으면 100개씩)
  const raw = await allByIds<Attendance>(
    jobs.map((j) => j.id),
    (ids, a, b) => db().from('attendance').select('*').eq('company_id', companyId).in('job_id', ids).order('id').range(a, b),
  )
  // 주휴수당도 함께 (정산 탭과 같은 금액)
  const atts = await withWeeklyPay(raw, companyId)
  return Object.fromEntries(jobs.map((j) => [j.id, wageTotal(j, atts)]))
}

/**
 * 예정 종료 시각이 지났는데 아직 '근무 중'인 내 기록 (어느 화면에서든 근무 종료를 누르라고 알려 주려고).
 * 없으면 null · 머리글·아래쪽 안내가 같은 요청에서 한 번만 읽도록 cache
 */
export const overdueShiftFor = cache(async (userId: string): Promise<{ endText: string; title: string; askedAt?: string | null; askedIso?: string | null; changeAsk?: string | null; jobId?: string | null; endOpen?: boolean } | null> => { // ✏️ 정기 개선 2026-12-12 21:35: changeAsk 추가 · ✏️ 정기 개선 2026-12-13 01:35: jobId 추가 (홈 오늘 카드가 같은 근무인지 보려고) · ✏️ 정기 개선 2026-12-29 17:35: endOpen 추가 ('행사 끝날 때까지' 공고면 맨 위 안내 말을 '예정 종료'로)
  const { data } = await db()
    .from('attendance')
    // ✏️ 정기 개선 2026-11-29 08:36: job_id·clock_in도 (담당자가 그 공고로 '근무 종료 버튼'을 보냈는지 찾으려고)
    // ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): conditions도 읽음 (예전: job:jobs(title, start_time, end_time, day_times))
    .select('job_id, clock_in, work_date, clock_out, sched_start, sched_end, job:jobs(title, start_time, end_time, day_times, conditions)') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
    .eq('user_id', userId)
    .is('clock_out', null)
    .order('clock_in', { ascending: false })
    .limit(1)
  // ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고): job에 conditions 더함 (예전: Pick<Job, 'title' | 'start_time' | 'end_time'>)
  const a = ((data ?? []) as unknown as (Pick<Attendance, 'job_id' | 'clock_in' | 'work_date' | 'clock_out' | 'sched_start' | 'sched_end'> & { job: (Pick<Job, 'title' | 'start_time' | 'end_time'> & { conditions?: JobCondition[] | null }) | null })[]).find((r) => !r.clock_out)
  if (!a?.job) return null
  const shift = shiftOf(a.job, a)
  if (scheduledEnd(shift, a.work_date).getTime() > Date.now()) return null
  // ✏️ 정기 개선 2026-11-29 08:36: 출근한 뒤 이 공고 담당자가 보낸 '🏁 근무 종료 확인' (가장 최근 것 · 내 문의함에서만 · 못 읽으면 없이)
  // 어느 화면에서든 위 안내에 '담당자가 근무 종료를 기다려요 · HH:MM' · '나중에'로 숨겼어도 그 뒤에 온 안내면 다시 보임
  const asked = a.job_id
    ? await Promise.resolve(
        db()
          .from('messages')
          .select('body, created_at, job_id, thread_user_id')
          .eq('thread_user_id', userId)
          .eq('job_id', a.job_id)
          .eq('from_admin', true)
          .order('created_at', { ascending: false })
          .limit(20),
      )
        .then((r) =>
          ((r.data ?? []) as { body: string; created_at: string; job_id: string; thread_user_id: string }[])
            .filter((m) => m.thread_user_id === userId && m.job_id === a.job_id && m.body.startsWith(OUT_ASK_HEAD) && m.created_at > a.clock_in)
            .sort((x, y) => y.created_at.localeCompare(x.created_at))[0],
        )
        .catch(() => undefined)
    : undefined
  // ✏️ 사용자 요청 2026-12-29 (종료 시간 모르는 공고, 새로 추가): 끝나는 시간을 모르는 공고는 예정 종료가 지나도 바로 안내하지 않음
  //   담당자가 '근무 종료 버튼'을 보냈을 때, 또는 예정 종료에서 3시간이 지났을 때(깜빡 잊었을 수 있어서)만 안내
  if (isEndOpen(a.job) && !asked && scheduledEnd(shift, a.work_date).getTime() + 3 * 3_600_000 > Date.now()) return null
  // ✏️ 정기 개선 2026-12-12 21:35 (새로 추가): 담당자가 이 근무시간을 바꿔 내 답을 기다리는 중이면 바뀌는 시간 ('18:30까지로')
  //   바뀐 시간이 아직 안 끝났을 때만 (관리자 화면 '변경 동의 기다림'과 같은 기준 waitingAsk) · 내 요청만 · 못 읽으면 예전 안내 그대로
  const ask = a.job_id
    ? await Promise.resolve(
        db()
          .from('shift_changes')
          .select('job_id, user_id, work_date, start_time, end_time, prev_start, created_at, status')
          .eq('user_id', userId)
          .eq('job_id', a.job_id)
          .eq('status', 'pending')
          .limit(20),
      )
        .then((r) => {
          const rows = ((r.data ?? []) as Pick<ShiftChange, 'job_id' | 'user_id' | 'work_date' | 'start_time' | 'end_time' | 'prev_start' | 'created_at' | 'status'>[]).filter((c) => c.status === 'pending' && c.user_id === userId)
          return waitingAsk(rows, a.job_id, userId, a.work_date)
        })
        .catch(() => undefined)
    : undefined
  // ✏️ 정기 개선 2026-12-13 01:35: jobId 추가 (예전: endText·title·askedAt·askedIso·changeAsk)
  // ✏️ 정기 개선 2026-12-29 17:35: endOpen 추가 (예전: endText·title·askedAt·askedIso·changeAsk·jobId)
  return { endText: shift.end_time.slice(0, 5), title: a.job.title, askedAt: asked ? kstTime(asked.created_at) : null, askedIso: asked?.created_at ?? null, changeAsk: ask ? askToText(ask) : null, jobId: a.job_id ?? null, endOpen: isEndOpen(a.job) }
})

/**
 * 회사가 지원에 답하는 데 보통 걸리는 시간(분) — 최근 90일 확정·미선발된 지원의 중간값.
 * 지원하고 기다리는 근무자에게 '이 회사는 보통 3시간 안에 답해요'로 (회사마다 다름).
 * 관리자가 직접 추가했거나 바로 확정된 것(1분 안)은 빼고, 3건이 안 되면 null (몇 건으로는 믿기 어려워서)
 */
export async function replyMinutes(companyId: string): Promise<number | null> {
  const since = new Date(Date.now() - 90 * 86_400_000).toISOString()
  const rows = ((
    await db()
      .from('applications')
      .select('created_at, decided_at, status')
      .eq('company_id', companyId)
      .in('status', ['approved', 'rejected'])
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(200)
  ).data ?? []) as { created_at: string; decided_at: string | null; status: string }[]
  const mins = rows
    .filter((r) => r.decided_at && (r.status === 'approved' || r.status === 'rejected') && r.created_at >= since)
    .map((r) => (Date.parse(r.decided_at!) - Date.parse(r.created_at)) / 60_000)
    .filter((m) => m >= 1)
    .sort((a, b) => a - b)
  if (mins.length < 3) return null
  const mid = Math.floor(mins.length / 2)
  return mins.length % 2 ? mins[mid] : (mins[mid - 1] + mins[mid]) / 2
}

/** 120 → '2시간', 30 → '1시간', 2000 → '2일' (넉넉히 올려서) */
export function replySpan(min: number): string {
  if (min <= 60) return '1시간'
  if (min < 24 * 60) return `${Math.ceil(min / 60)}시간`
  return `${Math.ceil(min / (24 * 60))}일`
}

/**
 * ✏️ 정기 개선 2026-12-27 17:35 (새 함수): 회사가 근무 뒤 보통 며칠 만에 급여를 넣었는지 — 최근 120일 지급 기록(지급 표시한 날 − 근무한 날)의 중간값.
 * 근무자가 회사를 고를 때(회사 후기 화면 · 공고 급여 칸)와 정산일 안내가 아직 없는 근무 카드에서 '보통 근무 n일 뒤 입금'으로.
 * 그 회사 기록만 읽음 (company_id로 거르고 한 번 더 확인) · 사람·금액은 읽지 않음 · 숫자 하나만 돌려줌.
 * 같은 공고·같은 근무일·같은 날 한꺼번에 지급한 건 한 번으로 셈 (큰 행사 한 번이 값을 다 차지하지 않게) · 3번이 안 되면 null.
 * 지급 표시가 근무일보다 앞선 기록(잘못 들어간 값)은 뺌
 */
export async function payDays(companyId: string): Promise<number | null> {
  const sinceDate = kstDate(new Date(Date.now() - 120 * 86_400_000))
  const rows = ((
    await db()
      .from('attendance')
      .select('job_id, work_date, paid_at, company_id')
      .eq('company_id', companyId)
      .eq('paid', true)
      .gte('work_date', sinceDate)
      .order('work_date', { ascending: false })
      .limit(500)
  ).data ?? []) as { job_id: string | null; work_date: string; paid_at: string | null; company_id: string }[]
  const at = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))
  const seen = new Set<string>()
  const days: number[] = []
  for (const r of rows) {
    if (r.company_id !== companyId || !r.paid_at || !r.work_date || r.work_date < sinceDate) continue
    const paidDay = kstDate(new Date(r.paid_at))
    const k = `${r.job_id ?? ''}|${r.work_date}|${paidDay}`
    if (seen.has(k)) continue
    seen.add(k)
    const d = Math.round((at(paidDay) - at(r.work_date)) / 86_400_000)
    if (d >= 0) days.push(d)
  }
  if (days.length < 3) return null
  days.sort((a, b) => a - b)
  const mid = Math.floor(days.length / 2)
  // 넉넉히 올려서 (2.5일 → 3일)
  return Math.ceil(days.length % 2 ? days[mid] : (days[mid - 1] + days[mid]) / 2)
}
