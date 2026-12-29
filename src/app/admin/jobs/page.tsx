import { headcountTbd } from '@/lib/jobFields'
import SlotBar from '@/components/SlotBar'
import Icon from '@/components/Icon'
// ✏️ 사용자 요청 2026-12-22: 공고 카드 아래 '상황별 버튼' 줄 (IconName · Fragment) — 새로 추가
import type { IconName } from '@/components/Icon'
import { Fragment } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import Empty from '@/components/Empty'
import Flash from '@/components/Flash'
import { ShareButton } from '@/components/ui'
// ✏️ 정기 개선 2026-12-26 12:35: overEndByJob 추가 ('지금 할 일'의 '종료 안 누름 n명') · 예전: import { countApps, unpaidByJob, wageTotals, type JobWithAppStatus } from '@/lib/data'
import { countApps, overEndByJob, unpaidByJob, wageTotals, type JobWithAppStatus } from '@/lib/data'
import { won } from '@/lib/format'
import { db, must } from '@/lib/db'
import { scheduleText } from '@/lib/docs'
import { requireAdmin } from '@/lib/session'
// ✏️ 정기 개선 2026-12-19 07:35: fmtDate 추가 (진행·예정 '오늘 · 12/19(토)' 묶음 제목) · 예전: import { fmtDateRange, kstDate } from '@/lib/time'
import { fmtDate, fmtDateRange, kstDate } from '@/lib/time'
import { fullAhead as fullAheadOf, JOB_WITH_APP_DATES } from '@/lib/fullness'
import { workOver } from '@/lib/pay'
import { jobDay, scheduledEnd } from '@/lib/pay' // ✏️ 정기 개선 2026-12-29 19:35 (새로 더함): '행사 끝날 때까지' 공고 예정 종료
import { END_OPEN_GRACE_MS, isEndOpen } from '@/lib/endOpen' // ✏️ 정기 개선 2026-12-29 19:35 (새로 더함)
import type { Job } from '@/lib/types'
import { viewStats } from '@/lib/views'
import SearchInput from '@/components/SearchInput'
// ✏️ 정기 개선 2026-12-05 13:36: 지난 공고를 달별로 묶을 때 '2026년 11월' (서류 메뉴와 같은 글자)
import { monthLabel } from '@/lib/docList'
// ✏️ 정기 개선 2026-12-19 07:35: 진행·예정 행사를 휴대폰 달력에 한 번에 넣기 (여러 회사 행사도 한 파일) · 새로 추가
import CalendarLink from '@/components/CalendarLink'
import { adminCalendarJobs } from '@/lib/adminCalendar'
// ✏️ 정기 개선 2026-12-20 04:35 — 새로 추가: 진행·예정 탭 '내 다른 회사 · 행사' (오늘·내일 · 숫자만 · 줄 누르면 그 회사 공고로)
import OtherCoJobs from './OtherCoJobs'
// ✏️ 정기 개선 2026-12-28 10:35 (새로 추가): 찾는 중 탭마다 맞는 수 · 내 다른 회사 공고에서도 찾기
import SearchOtherCo, { otherCoHits, tabHits, TAB_LABEL } from './SearchElsewhere'
import { DayTimesMark } from '@/components/DayTimesNote' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): '날짜마다 시간 다름' 칩 (새 부품)
import { isSibling, roleOf } from '@/lib/roles' // ✏️ 정기 개선 2026-12-22 19:35 (새로 추가): 목록의 '역할' 칩
// ✏️ 정기 개선 2026-12-30 07:35 (새로 추가): 1/1부터 2027년 최저임금(시급 10,700원)보다 낮아지는 공고에 '새해 시급 낮음' · 홈 할 일에서 오면 그 카드 테두리 반짝
import { low2027 } from '@/lib/wage2027'
import HashFocus from '@/components/HashFocus'

export const metadata: Metadata = { title: '공고' }

/** 지난 공고 탭에 한 번에 보이는 수 (더 오래된 공고는 찾기로) */
const PAST_MAX = 100

/** 찾은 글자를 옅은 노란 바탕으로 (여러 공고 중 왜 나왔는지 바로 보이게) */
function Hi({ text, term }: { text: string; term: string }) {
  const i = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-[3px] bg-amber-100 px-px text-inherit" data-hit>
        {text.slice(i, i + term.length)}
      </mark>
      {text.slice(i + term.length)}
    </>
  )
}

const STATUS: Record<Job['status'], [string, string]> = {
  open: ['모집중', 'bg-brand-50 text-brand-700'],
  closed: ['모집마감', 'bg-amber-50 text-amber-700'],
  draft: ['임시저장', 'bg-gray-100 text-mute'],
  done: ['종료', 'bg-gray-100 text-mute'],
  cancelled: ['행사 취소', 'bg-rose-50 text-rose-600'],
}
/** 목록 배지: 마지막 날 근무까지 끝났는데 아직 '모집중'이면 '근무 끝' (밤에 '모집중'으로 남아 헷갈리지 않게) */
const statusOf = (j: Pick<Job, 'status' | 'start_time' | 'end_time' | 'end_date'>): [string, string] =>
  j.status === 'open' && workOver(j, j.end_date) ? ['근무 끝', 'bg-gray-100 text-sub'] : STATUS[j.status]

/** ✏️ 사용자 요청 2026-12-22 "버튼위주로 … 상황별로 버튼을 잘 정리해줘" (새로 추가): 공고 '지금 할 일' 버튼 색 (상황마다 한 가지 색)
 *  오늘 출퇴근 = 초록 · 대기 확정/집결 = 노랑 · 서명(오늘·내일)/정산 = 빨강 · 서명(그 뒤) = 흰 바탕 */
const ACT_TONE = {
  emerald: 'bg-emerald-50 text-emerald-800 ring-emerald-200 hover:bg-emerald-100',
  amber: 'bg-amber-50 text-amber-800 ring-amber-200 hover:bg-amber-100',
  rose: 'bg-rose-50 text-rose-700 ring-rose-200 hover:bg-rose-100',
  plain: 'bg-white text-ink ring-line hover:bg-bg',
}

/** ✏️ 정기 개선 2026-12-11 15:35: 공고마다 서명 안 한 사람 수 (서명 대기 서류가 있는 사람 · 이 회사 서류만 · 한 사람 여러 장은 1명) — 새로 추가 */
async function unsignedByJob(companyId: string, ids: string[]): Promise<Record<string, number>> {
  if (!ids.length) return {}
  const r = await db().from('signed_docs').select('job_id, user_id, status, company_id').eq('company_id', companyId).eq('status', 'pending').in('job_id', ids).limit(5000)
  if (r.error) return {}
  const seen = new Set<string>()
  const out: Record<string, number> = {}
  for (const d of (r.data ?? []) as { job_id: string; user_id: string; status: string; company_id: string }[]) {
    // 한 번 더 거름 (다른 회사 서류·다른 공고·서명 끝난 서류는 세지 않음)
    if (d.company_id !== companyId || d.status !== 'pending' || !ids.includes(d.job_id)) continue
    const k = `${d.job_id}|${d.user_id}`
    if (seen.has(k)) continue
    seen.add(k)
    out[d.job_id] = (out[d.job_id] ?? 0) + 1
  }
  return out
}

export default async function AdminJobs(props: PageProps<'/admin/jobs'>) {
  const admin = await requireAdmin()
  const sp = await props.searchParams
  const tab = sp.tab === 'past' ? 'past' : sp.tab === 'draft' ? 'draft' : 'active'
  const today = kstDate()
  // 탭마다 같은 거르기 (이 회사 공고만)
  const scoped = (cols: string) => {
    const q = db().from('jobs').select(cols).eq('company_id', admin.companyId)
    if (tab === 'active') return q.in('status', ['open', 'closed']).gte('end_date', today).order('start_date')
    if (tab === 'draft') return q.eq('status', 'draft').order('created_at', { ascending: false })
    return q.or(`status.in.(done,cancelled),end_date.lt.${today}`).neq('status', 'draft').order('start_date', { ascending: false })
  }
  // 제목·행사명·장소로 찾기
  const term = typeof sp.q === 'string' ? sp.q.trim().slice(0, 50) : ''
  const hit = (j: Pick<Job, 'title' | 'event_name' | 'location_name'>) => [j.title, j.event_name, j.location_name].some((v) => v?.toLowerCase().includes(term.toLowerCase()))
  // 지난 공고는 최근 PAST_MAX개만 (행사가 쌓여도 화면이 무겁지 않게) — 찾을 때는 지난 공고 전체에서
  // (전엔 최근 100개 안에서만 찾아서 오래된 행사는 이름으로 찾아도 '없어요' → 복사·지급 확인을 못 함)
  // 먼저 제목·행사명·장소만 가볍게 읽어 맞는 공고를 고르고, 그 공고만 자세히 읽음
  const pastIds =
    tab === 'past' && term
      ? ((must(await scoped('id, title, event_name, location_name').limit(5000)) as unknown as Pick<Job, 'id' | 'title' | 'event_name' | 'location_name'>[])
          .filter(hit)
          .map((j) => j.id)
          .slice(0, PAST_MAX))
      : null
  // 지원의 가능한 날도 함께 (여러 날 행사도 남은 날이 모두 다 찼는지 지원자 탭과 같은 기준으로 · 정기 개선 2026-11-25 15:35)
  const SEL = JOB_WITH_APP_DATES
  const all =
    pastIds?.length === 0
      ? []
      : (must(await (pastIds ? scoped(SEL).in('id', pastIds) : tab === 'past' ? scoped(SEL).limit(PAST_MAX + 1) : scoped(SEL))) as unknown as JobWithAppStatus[])
  // 지난 공고가 PAST_MAX개보다 많음 (목록 끝에 '더 오래된 공고는 찾기로' 한 줄)
  const pastMore = tab === 'past' && !term && all.length > PAST_MAX
  const jobs = (term ? all.filter(hit) : all).slice(0, tab === 'past' ? PAST_MAX : undefined)
  // ✏️ 정기 개선 2026-12-28 10:35 (새로 더함): 찾는 중이면 탭마다 맞는 수 (이 회사 공고만) + 내 다른 회사 공고 (제목·날짜·상태만) — 못 읽으면 null이라 안 띄움
  const [tabHit, elsewhere] = term ? await Promise.all([tabHits(admin.companyId, term, today), otherCoHits(admin, term, today)]) : [null, null]
  const otherTabs = tabHit ? (['active', 'draft', 'past'] as const).filter((k) => k !== tab && tabHit[k] > 0) : []
  const counts = countApps(jobs, 'approved')
  // 지난 공고: 근무는 끝났는데 아직 '지급 완료'로 처리하지 않은 근무자 수 (급여 지급을 빠뜨리지 않게)
  // 공고마다 지급총액(세전, 정산 탭과 같은 계산): 출퇴근 기록이 있는 공고만
  const [views, unpaid, wages, everCount] = await Promise.all([
    viewStats(jobs.map((j) => j.id)),
    tab === 'past' ? unpaidByJob(admin.companyId, today) : {},
    wageTotals(admin.companyId, jobs),
    // 공고를 한 번도 안 올린 새 회사인지 (빈 화면을 '첫 공고' 안내로 · 복사할 지난 공고가 없으니 '복사하기'는 숨김)
    tab === 'active' && all.length === 0
      ? db()
          .from('jobs')
          .select('id', { count: 'exact', head: true })
          .eq('company_id', admin.companyId)
          .then((r) => r.count ?? 1)
      : 1,
  ])
  const firstTime = everCount === 0
  // ✏️ 정기 개선 2026-12-11 15:35: 진행·예정 공고마다 서류를 받고 아직 서명 안 한 사람 수 (앱으로 서명받는 공고만 · 이 회사 서류만 · 같은 사람 서류 여러 장은 1명)
  // → 카드·표에 '서명 안 함 n명' (오늘·내일 근무면 빨강) — 행사 전에 계약서가 빠진 공고를 목록에서 바로 찾게 (새로 추가 · 못 읽으면 배지 없음)
  const unsignedBy = await unsignedByJob(
    admin.companyId,
    tab === 'active' ? jobs.filter((j) => j.status !== 'cancelled' && j.contract_method !== 'paper' && j.contract_method !== 'external').map((j) => j.id) : [],
  )
  // ✏️ 정기 개선 2026-12-26 12:35 — 새로 추가: 오늘 근무 종료 시각이 지났는데 '근무 종료'를 안 누른 사람 수 (공고별 · 이 회사 기록만 · 관리자 홈 '종료 안 누름'과 같은 기준)
  //   → '지금 할 일'에 빨간 '종료 안 누름 n명' 버튼 (근무 시간이 끝나면 '출퇴근 보기'가 사라져서 퇴근 처리가 남은 공고를 목록에서 놓치던 것) · 못 읽으면 버튼 없음
  const overBy: Record<string, number> = tab === 'active' && jobs.some((j) => j.start_date <= today && j.end_date >= today) ? await overEndByJob(admin.companyId, today).catch(() => ({})) : {}
  // ✏️ 정기 개선 2026-12-19 07:35 — 새로 추가: 진행·예정 행사를 휴대폰 달력에 한 번에 넣기 ('행사 n일 모두 달력에 넣기' · 찾는 중엔 안 보임)
  //   이 회사 + 내가 대표·관리자로 있는 다른 회사 행사 (최고 관리자 권한으로만 보이는 회사는 뺌) · 날 수·회사 수만 (못 읽으면 줄 없음)
  const cal = tab === 'active' && !term ? await adminCalendarJobs(admin).catch(() => null) : null
  const calDays = cal ? cal.rows.reduce((s, x) => s + x.days.length, 0) : 0
  const calCos = cal ? new Set(cal.rows.map((x) => x.j.company_id)).size : 0
  // 공고 모음 링크를 열면 근무자에게 지금 보이는 '지원받는' 공고 수 (홈 '모집 중 n개'와 같은 기준:
  // 모집 중 · 근무자 공고 · 오늘이 마지막 날이고 근무까지 끝난 공고는 빼고) → 빈 링크를 올리는 일이 없게
  const linkCount = all.filter((j) => j.status === 'open' && j.audience === 'worker' && !(j.end_date === today && workOver(j, j.end_date))).length
  // 진행·예정 공고에서 오늘 하는 행사는 '오늘', 내일 시작은 '내일' (현장에서 지금 볼 공고를 바로 찾게)
  const tomorrow = kstDate(new Date(Date.now() + 86_400_000))
  const dayTag = (j: JobWithAppStatus): [string, string] | null =>
    tab !== 'active' || j.status === 'cancelled'
      ? null
      : j.start_date <= today && j.end_date >= today
        ? ['오늘', 'bg-emerald-50 text-emerald-700']
        : j.start_date === tomorrow
          ? ['내일', 'bg-sky-50 text-sky-700']
          : null
  // ✏️ 정기 개선 2026-12-19 07:35 — 새로 추가: 진행·예정 공고를 날짜로 묶어 보기 (오늘 · 내일 · 이번 주 · 다음 주 · 그 뒤)
  //   공고 3개 이상이고 묶음이 2개 이상일 때만 · 찾는 중엔 예전처럼 한 줄로 · 카드·표 내용은 그대로 (묶음 제목만 더함)
  //   예전: 진행·예정 공고를 날짜 구분 없이 한 줄로 (오늘 행사·이번 주 행사를 날짜를 하나씩 봐야 했음)
  const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)
  const thisSun = addDays(today, (7 - new Date(`${today}T00:00:00Z`).getUTCDay()) % 7)
  const nextSun = addDays(thisSun, 7)
  const nextMon = addDays(thisSun, 1)
  // '12/21' (요일 없이 짧게)
  const md = (d: string) => fmtDate(d).replace(/\(.\)$/, '')
  const dayGroups: { key: string; label: string; sub: string; list: JobWithAppStatus[] }[] = []
  if (tab === 'active' && !term) {
    const groupOf = (j: JobWithAppStatus): [string, string, string] =>
      j.start_date <= today
        ? ['today', '오늘', fmtDate(today)]
        : j.start_date === tomorrow
          ? ['tomorrow', '내일', fmtDate(tomorrow)]
          : j.start_date <= thisSun
            ? ['week', '이번 주', `~${fmtDate(thisSun)}`]
            : j.start_date <= nextSun
              ? ['next', '다음 주', nextMon.slice(0, 7) === nextSun.slice(0, 7) ? `${md(nextMon)}~${Number(nextSun.slice(8))}` : `${md(nextMon)}~${md(nextSun)}`]
              : ['later', '그 뒤', `${md(addDays(nextSun, 1))}부터`]
    for (const j of jobs) {
      const [key, label, sub] = groupOf(j)
      const g = dayGroups.find((x) => x.key === key)
      if (g) g.list.push(j)
      else dayGroups.push({ key, label, sub, list: [j] })
    }
  }
  const grouped = dayGroups.length >= 2 && jobs.length >= 3
  const grossOf = (id: string) => wages[id]?.gross ?? 0
  const waitingBy = countApps(jobs, 'applied')
  // 남은 날이 모두 확정으로 다 참 (끝난 행사·인원 미정·취소 빼고 · 지원자 탭 '✓ 인원 다 참'과 같은 기준 · lib/fullness) — 막대를 초록으로
  const fullAhead = (j: JobWithAppStatus) => fullAheadOf(j as JobWithAppStatus & { applications: { status: string; available_dates?: string[] | null }[] | null }, today)
  // 다 찼는데 모집 중이고 대기자가 남음 → '✓ 다 참' (들어가면 지원자 탭에서 '미선발 알림'이 먼저)
  const fullWait = (j: JobWithAppStatus) => j.status === 'open' && (waitingBy[j.id] ?? 0) > 0 && fullAhead(j)
  const unpaidOf = (id: string) => (unpaid as Record<string, { n: number }>)[id]?.n ?? 0
  // ✏️ 사용자 요청 2026-12-22 "버튼위주로 하고 … 상황별로 버튼을 잘 정리해줘" (새로 추가): 공고마다 '지금 할 일' 버튼 (누르면 그 공고의 그 탭으로 바로)
  //   오늘 행사 → 출퇴근 보기 · 대기 → 확정 (다 찼거나 모집 끝이면 결과 알림) · 서명 안 함 → 서류 · 미지급 → 정산 · 집결 없음 → 적기
  //   급한 차례로 3개까지 · 위 배지·숫자는 그대로 두고 버튼만 더함 · 숫자는 이 회사 것만 (위 counts·waitingBy·unsignedBy·unpaid 그대로)
  //   예전: 카드 안에 배지만 있고, 카드를 눌러 들어간 뒤 지원자·서류·정산 탭을 다시 골라야 했음
  // ✏️ 정기 개선 2026-12-30 07:35 — 새로 추가: 진행·예정 탭에서 근무일이 2027-01-01 뒤로 걸치는데 2027년 최저임금보다 낮은 공고 (관리자 홈 '2027년 최저임금보다 낮은 공고' 할 일과 같은 기준 · low2027)
  //   이 회사 공고만 (목록이 이미 이 회사 것) · 알려 주기만 — 저장 기준·급여 계산은 그대로 · 취소·임시저장은 안 셈
  const w27Of = (j: JobWithAppStatus) => (tab === 'active' && j.status !== 'cancelled' && j.status !== 'draft' ? low2027(j) : null)
  const jobActs = (j: JobWithAppStatus) => {
    const acts: { key: string; href: string; label: string; icon: IconName; tone: string }[] = []
    const base = `/admin/jobs/${j.id}`
    const ended = workOver(j, j.end_date)
    // ✏️ 정기 개선 2026-12-26 12:35 (새로 추가): 종료 시각이 지났는데 종료를 안 누른 사람이 있으면 맨 앞에 빨간 '종료 안 누름 n명' (그 출퇴근 탭으로 · 근무 종료 버튼·전화가 거기)
    //   이 버튼이 있으면 같은 탭으로 가는 '출퇴근 보기'는 안 띄움 (버튼 두 개가 같은 곳으로 가지 않게) · 취소·임시저장 공고엔 없음
    const overN = j.status === 'cancelled' || j.status === 'draft' ? 0 : (overBy[j.id] ?? 0)
    if (overN > 0) acts.push({ key: 'over', href: `${base}?tab=att&date=${today}`, label: `종료 안 누름 ${overN}명`, icon: 'flag', tone: ACT_TONE.rose })
    // ✏️ 정기 개선 2026-12-26 12:35: 앞에 'overN === 0 &&' 추가 · 예전: if (dayTag(j)?.[0] === '오늘' && (counts[j.id] ?? 0) > 0 && !ended) acts.push(…)
    // ✏️ 정기 개선 2026-12-29 19:35: '!ended' → '(!ended || endOpenLive)' — '행사 끝날 때까지' 공고는 예정 종료 뒤 3시간 안이면 행사가 이어지는 중일 수 있어서 '출퇴근 보기'를 그대로 둠
    //   (이때 '종료 안 누름'은 근무 종료 버튼을 받은 사람만 셈 · overEndByJob) · 예전: 예정 종료가 지나면 버튼이 사라져 진행 중인 행사가 목록에서 안 보였음
    const endOpenLive = isEndOpen(j) && j.end_date === today && Date.now() < scheduledEnd(jobDay(j, today), today).getTime() + END_OPEN_GRACE_MS
    if (overN === 0 && dayTag(j)?.[0] === '오늘' && (counts[j.id] ?? 0) > 0 && (!ended || endOpenLive)) acts.push({ key: 'att', href: `${base}?tab=att`, label: '출퇴근 보기', icon: 'clock', tone: ACT_TONE.emerald })
    const wait = waitingBy[j.id] ?? 0
    if (wait > 0 && j.status !== 'cancelled' && j.status !== 'draft')
      acts.push({ key: 'apps', href: `${base}?tab=apps`, label: fullWait(j) || ended || j.status !== 'open' ? `대기 ${wait}명 결과 알림` : `대기 ${wait}명 확정`, icon: 'users', tone: ACT_TONE.amber })
    const unsigned = unsignedBy[j.id] ?? 0
    if (unsigned > 0) acts.push({ key: 'docs', href: `${base}?tab=docs`, label: `서명 ${unsigned}명 알리기`, icon: 'pen', tone: dayTag(j) ? ACT_TONE.rose : ACT_TONE.plain })
    if (unpaidOf(j.id) > 0) acts.push({ key: 'pay', href: `${base}?tab=pay`, label: `정산 ${unpaidOf(j.id)}명`, icon: 'card', tone: ACT_TONE.rose })
    if (tab === 'active' && (counts[j.id] ?? 0) > 0 && !j.meeting_point?.trim() && j.status !== 'cancelled' && !ended)
      acts.push({ key: 'meet', href: `${base}/edit#meeting_point`, label: '집결 장소 적기', icon: 'pin', tone: ACT_TONE.amber })
    // ✏️ 정기 개선 2026-12-30 07:35 (새로 추가): 새해 최저 시급보다 낮으면 맨 뒤에 '시급 맞추기' (공고 수정 화면의 노란 줄 #wage-2027로 · 거기서 10,700원으로 맞추기 · 급한 일이 3개면 안 보임)
    if (w27Of(j)) acts.push({ key: 'wage27', href: `${base}/edit#wage-2027`, label: '시급 맞추기', icon: 'card', tone: ACT_TONE.amber })
    return acts.slice(0, 3)
  }
  // 버튼 줄 (휴대폰 카드 아래 · 넓은 화면 표 '할 일' 칸) — 누르면 0.97로 살짝 눌림 (0.15초 · 움직임 줄이기면 끔)
  //   tray: 휴대폰 카드 바로 밑에 붙은 받침 (카드보다 조금 좁고 아래만 둥글게 · 위 틈 0 · 아래 틈 12px) → 어느 공고 버튼인지 헷갈리지 않게
  //         버튼은 줄을 꽉 채우게 늘림 (3개면 2개 + 1개 · 360px에서 짧은 말이 어색하게 남지 않게)
  //   예전(같은 날 처음 만든 모양): 카드 밖에 둥근 칩만 떠 있음 (위·아래 틈이 4px로 같아 위 카드 것인지 아래 카드 것인지 헷갈림)
  const actRow = (j: JobWithAppStatus, className = '', tray = false) => {
    const acts = jobActs(j)
    if (!acts.length) return null
    return (
      <div
        className={`flex flex-wrap gap-1.5 ${tray ? 'mx-4 rounded-b-2xl border border-t-0 border-line bg-white/70 p-2' : ''} ${className}`}
        data-job-acts={acts.map((a) => a.key).join(' ')}
      >
        {acts.map((a) => (
          <Link
            key={a.key}
            href={a.href}
            // ✏️ 정기 개선 2026-12-26 12:35: '종료 안 누름' 버튼만 0.25초 톡 나타남 (움직임 줄이기면 없음) — 끝에 붙인 것 말고는 예전 그대로
            className={`inline-flex h-9 items-center gap-1 rounded-full px-3 text-[13px] font-bold whitespace-nowrap ring-1 transition-[background-color,transform] duration-150 active:scale-[0.97] motion-reduce:transition-none ${tray ? 'grow justify-center' : ''} ${a.tone}${a.key === 'over' ? ' animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none' : ''}`}
            data-job-act={a.key}
          >
            {/* ✏️ 정기 개선 2026-12-26 12:35 (새로 추가): '종료 안 누름'은 아이콘 앞에 빨간 점이 깜빡임 (지금 남은 일 · 움직임 줄이기면 점만) */}
            {a.key === 'over' && (
              <span className="relative inline-flex size-1.5" aria-hidden data-job-act-ping>
                <span className="absolute inset-0 animate-ping rounded-full bg-rose-400 motion-reduce:animate-none" />
                <span className="relative size-1.5 rounded-full bg-rose-500" />
              </span>
            )}
            <Icon name={a.icon} />
            {a.label}
            <span aria-hidden className="text-xs opacity-50">
              ›
            </span>
          </Link>
        ))}
      </div>
    )
  }
  // ✏️ 정기 개선 2026-12-05 13:36: 지난 공고를 달별로 묶고 접기 (서류 메뉴 '달별로 묶고 접기'와 같은 방식 · 사용자 요청 2026-12-05 "여기도 월별 관리")
  // 공고 시작일의 달 (두 달에 걸친 행사는 시작한 달) · 최근 달부터 · 달 안에서도 최근 공고부터
  // 예전: 지난 공고 최대 100개를 한 줄로 길게 (몇 월 행사인지 날짜를 하나씩 봐야 했음)
  const thisMonth = today.slice(0, 7)
  const pastMonths: [string, JobWithAppStatus[]][] = []
  if (tab === 'past') {
    const byMonth = new Map<string, JobWithAppStatus[]>()
    for (const j of [...jobs].sort((x, y) => y.start_date.localeCompare(x.start_date))) {
      const ym = j.start_date.slice(0, 7)
      byMonth.set(ym, [...(byMonth.get(ym) ?? []), j])
    }
    pastMonths.push(...[...byMonth.entries()].sort((x, y) => y[0].localeCompare(x[0])))
  }
  // 처음엔 가장 최근 달과 '미지급'이 남은 달만 펼침 (달이 하나뿐이거나 찾는 중이면 모두 펼침) — 지난 달은 접혀 한 줄 요약만
  const monthOpen = (i: number, list: JobWithAppStatus[]) => pastMonths.length <= 1 || !!term || i === 0 || list.some((j) => unpaidOf(j.id) > 0)

  // ✏️ 정기 개선 2026-12-22 19:35 — 새로 추가: 역할 공고면 '설치' 같은 칩 + 같은 행사 역할 수 (이 회사 · 이 탭에서 읽은 공고 안에서만 · 새로 읽지 않음)
  const roleTitle = (j: JobWithAppStatus) => {
    const n = 1 + all.filter((o) => isSibling(j, o)).length
    return n >= 2 ? `이 행사 역할 ${n}개 · 역할마다 시간·급여·인원이 따로예요` : '역할마다 시간·급여·인원이 따로예요'
  }
  const roleChip = (j: JobWithAppStatus, extra = '') =>
    roleOf(j) && (
      <span
        className={`badge animate-pop bg-teal-50 text-teal-800 ring-1 ring-teal-200 [animation-duration:250ms] motion-reduce:animate-none ${extra}`}
        data-job-role={roleOf(j) ?? ''}
        title={roleTitle(j)}
      >
        {roleOf(j)}
      </span>
    )
  // ✏️ 정기 개선 2026-12-05 13:36: 아래 카드·표를 그대로 함수로 (진행·예정·임시저장은 예전처럼 한 번 · 지난 공고는 달마다 한 번) — 카드·표 내용은 바꾸지 않음
  const listView = (list: JobWithAppStatus[]) => (
    <>
      {/* 휴대폰·태블릿: 카드 (표는 칸이 좁아 글자가 줄마다 꺾이거나 옆으로 넘쳐서 · 사용자 요청 2026-11-17) · 1024px 넘으면 표 */}
      <div className="stagger space-y-2 lg:hidden">
        {list.map((j) => {
          const approved = counts[j.id] ?? 0
          return (
            // ✏️ 사용자 요청 2026-12-22: 카드 바로 아래 '지금 할 일' 버튼 줄을 붙이려고 Fragment로 감쌈 (카드는 그대로 · 버튼 줄은 카드 밖이라 링크 안에 링크가 생기지 않음)
            //   예전: <Link key={j.id} …> 카드 하나만
            <Fragment key={j.id}>
            {/* ✏️ 정기 개선 2026-12-30 07:35: 새해 시급이 낮은 공고 카드에만 id·착지 표시 (홈 '2027년 최저임금보다 낮은 공고'에서 오면 이 카드로 내려와 주황 테두리 · 반짝 0.3초 · 움직임 줄이기면 반짝 끔)
                예전: <Link href={`/admin/jobs/${j.id}`} className="card-link block p-4"> */}
            <Link
              href={`/admin/jobs/${j.id}`}
              id={w27Of(j) ? `w27-${j.id}` : undefined}
              data-target-land={w27Of(j) ? '' : undefined}
              className={`card-link block p-4${w27Of(j) ? ' scroll-mt-24 data-[hash-focus]:ring-2 data-[hash-focus]:ring-amber-300' : ''}`}
            >
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <span className={`badge ${statusOf(j)[1]}`} data-job-status>{statusOf(j)[0]}</span>
                {dayTag(j) && (
                  <span className={`badge ${dayTag(j)![1]}`} data-day-tag>
                    {dayTag(j)![0]}
                  </span>
                )}
                {/* 인원 다 참 + 대기자 남음: 결과(미선발 알림)를 보낼 차례 — 처음 보일 때 톡 (움직임 줄이기면 끔) */}
                {fullWait(j) && (
                  <span className="badge animate-pop bg-emerald-50 text-emerald-700" title="인원이 다 찼어요 · 대기자에게 결과를 알려 주세요" data-job-full>
                    ✓ 다 참
                  </span>
                )}
                {waitingBy[j.id] > 0 && <span className="badge bg-amber-50 text-amber-700">대기 {waitingBy[j.id]}명</span>}
                {/* ✏️ 정기 개선 2026-12-02 13:36: 확정된 사람이 있는 진행·예정 공고인데 집결 장소가 비어 있으면 '집결 없음' (공고 화면 '집결 장소가 아직 없어요'와 같은 기준 · 근무가 다 끝났으면 없음 · 0.25초 톡) */}
                {tab === 'active' && approved > 0 && !j.meeting_point?.trim() && j.status !== 'cancelled' && !workOver(j, j.end_date) && (
                  <span className="badge animate-pop bg-amber-50 text-amber-700 [animation-duration:250ms] motion-reduce:animate-none" data-job-no-meeting>
                    집결 없음
                  </span>
                )}
                {/* ✏️ 정기 개선 2026-12-11 15:35: 서류를 받고 아직 서명 안 한 사람이 있으면 '서명 안 함 n명' (오늘·내일 근무면 빨강 · 그 밖엔 회색 · 0.25초 톡 · 움직임 줄이기면 끔) — 새로 추가 */}
                {(unsignedBy[j.id] ?? 0) > 0 && (
                  <span
                    className={`badge animate-pop [animation-duration:250ms] motion-reduce:animate-none ${dayTag(j) ? 'bg-rose-50 text-rose-600' : 'bg-gray-100 text-sub'}`}
                    title="서류를 보냈는데 아직 서명하지 않은 사람 · 공고의 서류 탭에서 다시 알릴 수 있어요"
                    data-job-unsigned={unsignedBy[j.id]}
                  >
                    서명 안 함 {unsignedBy[j.id]}명
                  </span>
                )}
                {/* ✏️ 정기 개선 2026-12-30 07:35 — 새로 추가: 1/1부터 2027년 최저임금(시급 10,700원)보다 낮아지는 공고 '새해 시급 낮음' (주황 · 0.25초 톡 · 움직임 줄이기면 끔)
                    홈 할 일 '2027년 최저임금보다 낮은 공고'가 여러 개일 때 어느 공고인지 목록에서 바로 보이게 · 길게 누르면 지금 시급과 새 최저 */}
                {(() => {
                  const w = w27Of(j)
                  return w ? (
                    <span
                      className="badge animate-pop whitespace-nowrap bg-amber-50 text-amber-700 [animation-duration:250ms] motion-reduce:animate-none"
                      title={w.kind === 'hourly' ? `지금 시급 ${won(w.now)} · 1/1부터 최저 시급 ${won(w.min)}` : `지금 일당 ${won(w.now)} · 1/1부터 최저 시급으로 계산하면 ${won(w.min)}`}
                      data-job-wage27={w.kind}
                    >
                      새해 시급 낮음
                    </span>
                  ) : null
                })()}
                {unpaidOf(j.id) > 0 && <span className="badge bg-rose-50 text-rose-600">💰 미지급 {unpaidOf(j.id)}명</span>}
                {roleChip(j) /* ✏️ 정기 개선 2026-12-22 19:35: 역할 칩 (새로 추가 · 행사 이름 바로 앞) */}
                {j.event_name && (
                  <span className="text-xs font-semibold text-mute">
                    <Hi text={j.event_name} term={term} />
                  </span>
                )}
              </div>
              <p className="font-bold">
                {j.audience === 'expert' && <span className="badge mr-1 bg-violet-50 align-middle text-violet-700">🎛️ 전문가</span>}
                <Hi text={j.title} term={term} />
              </p>
              <p className="mt-0.5 text-sm text-sub">
                {fmtDateRange(j.start_date, j.end_date)} {scheduleText(j)}
                {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 시간이 다르면 작은 칩 (새로 추가) */}
                <DayTimesMark job={j} className="ml-1" />
                {/* 장소로 찾았을 때만 장소도 (왜 나왔는지 보이게) */}
                {term && j.location_name && !hit({ title: j.title, event_name: j.event_name, location_name: null }) && (
                  <>
                    {' · '}
                    <Hi text={j.location_name} term={term} />
                  </>
                )}
              </p>
              {grossOf(j.id) > 0 && (
                <p className="mt-0.5 text-sm text-sub tabular-nums" data-job-wage>
                  지급총액 <b className="text-ink">{won(grossOf(j.id))}</b>
                  <span className="text-xs text-mute"> (세전 · {wages[j.id].people}명)</span>
                </p>
              )}
              <div className="mt-2 flex items-center gap-2 text-xs text-mute">
                {headcountTbd(j) ? (
                  <span className="min-w-0 flex-1 tabular-nums">
                    확정 <b className="text-ink">{approved}</b>명 · 인원 미정
                  </span>
                ) : (
                  <>
                    {/* ✏️ 정기 개선 2026-12-11 15:35: pending 추가 — 대기 지원자를 연한 칸으로 (확정하면 찰 자리 · 관리자 홈 '인원이 모자라요'와 같은 막대)
                        예전: <SlotBar value={approved} max={j.headcount} height="h-1.5" className="min-w-0 flex-1" color={…} /> */}
                    <SlotBar value={approved} max={j.headcount} pending={waitingBy[j.id] ?? 0} height="h-1.5" className="min-w-0 flex-1" color={fullAhead(j) ? 'bg-emerald-500' : undefined} />
                    <span className="shrink-0 tabular-nums">
                      확정 <b className="text-ink">{approved}</b>/{j.headcount}명
                    </span>
                  </>
                )}
                <span className="inline-flex shrink-0 items-center gap-1 tabular-nums" title="공고를 확인한 인원 (가입자 + 로그인 안 한 사람)" data-views>
                  <Icon name="eye" className="text-mute" /> {views[j.id]?.total ?? 0}
                  {(views[j.id]?.total ?? 0) > 0 && <span className="text-mute">(가입 {views[j.id]?.members ?? 0})</span>}
                  {(views[j.id]?.live ?? 0) > 0 && (
                    // 초록 점만 있으면 뜻을 몰라서 '지금 n' (지금 이 공고를 보고 있는 사람)
                    <b className="ml-1 whitespace-nowrap text-emerald-600" title="지금 이 공고를 보고 있는 사람" data-views-live>
                      ● 지금 {views[j.id].live}
                    </b>
                  )}
                </span>
              </div>
            </Link>
            {/* ✏️ 사용자 요청 2026-12-22 (새로 추가): 이 공고의 '지금 할 일' 버튼 — 카드 바로 밑 받침에 (위 틈 0 · 아래 틈 12px) */}
            {actRow(j, '-mt-2 mb-3', true)}
            </Fragment>
          )
        })}
      </div>

      <div className="card hidden overflow-x-auto p-0 lg:block">
        <table className="table">
          <thead>
            <tr>
              <th>공고</th>
              <th>일정</th>
              <th>확정/모집</th>
              <th>대기</th>
              <th>확인</th>
              <th className="text-right">지급총액</th>
              <th>상태</th>
              {/* ✏️ 사용자 요청 2026-12-22 (새로 추가): '할 일' 칸 — 대기 확정·서명 알리기·정산 버튼 (휴대폰 카드 아래 버튼과 같음) */}
              <th>할 일</th>
            </tr>
          </thead>
          <tbody>
            {list.map((j) => (
              <tr key={j.id}>
                <td>
                  <Link href={`/admin/jobs/${j.id}`} className="font-semibold hover:text-brand-600">
                    {j.audience === 'expert' && <span className="badge mr-1 bg-violet-50 text-violet-700">🎛️ 전문가</span>}
                    {roleChip(j, 'mr-1') /* ✏️ 정기 개선 2026-12-22 19:35: 역할 칩 (새로 추가) */}
                    <Hi text={j.title} term={term} />
                  </Link>
                  {j.event_name && (
                    <div className="text-xs text-mute">
                      <Hi text={j.event_name} term={term} />
                    </div>
                  )}
                </td>
                <td className="whitespace-nowrap">
                  {fmtDateRange(j.start_date, j.end_date)}
                  <div className="text-xs text-mute">{scheduleText(j)}</div>
                  {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 시간이 다르면 작은 칩 (새로 추가) */}
                  <DayTimesMark job={j} className="mt-0.5" />
                </td>
                <td className="whitespace-nowrap">
                  <b>{counts[j.id] ?? 0}</b>
                  {headcountTbd(j) ? ' · 미정' : `/${j.headcount}`}
                </td>
                <td className="whitespace-nowrap">
                  {waitingBy[j.id] ? <span className="badge bg-amber-50 text-amber-700">{waitingBy[j.id]}명</span> : '-'}
                  {fullWait(j) && (
                    <span className="badge ml-1 animate-pop bg-emerald-50 text-emerald-700" title="인원이 다 찼어요 · 대기자에게 결과를 알려 주세요" data-job-full>
                      ✓ 다 참
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap tabular-nums" data-views-cell>
                  {views[j.id]?.total ?? 0}명
                  {(views[j.id]?.live ?? 0) > 0 && (
                    <b className="ml-1 text-emerald-600" title="지금 이 공고를 보고 있는 사람" data-views-live>
                      ● 지금 {views[j.id].live}
                    </b>
                  )}
                  {/* 확인 = 가입자 + 로그인 안 하고 본 사람 (카톡 링크로 보고 가입은 안 한 사람 등) */}
                  {(views[j.id]?.total ?? 0) > 0 && (
                    <div className="text-xs text-mute">
                      가입자 {views[j.id].members}
                      {views[j.id].total > views[j.id].members && ` · 비회원 ${views[j.id].total - views[j.id].members}`}
                    </div>
                  )}
                </td>
                <td className="text-right whitespace-nowrap tabular-nums" data-job-wage-cell>
                  {grossOf(j.id) > 0 ? (
                    <>
                      <b>{won(grossOf(j.id))}</b>
                      <div className="text-xs text-mute">세전 · {wages[j.id].people}명</div>
                    </>
                  ) : (
                    <span className="text-mute">-</span>
                  )}
                </td>
                <td>
                  <span className={`badge ${statusOf(j)[1]}`} data-job-status>{statusOf(j)[0]}</span>
                  {unpaidOf(j.id) > 0 && <span className="badge ml-1 bg-rose-50 text-rose-600">💰 미지급 {unpaidOf(j.id)}명</span>}
                  {/* ✏️ 정기 개선 2026-12-11 15:35: 넓은 화면 표에도 '서명 안 함 n명' (카드와 같은 기준·색) — 새로 추가 */}
                  {(unsignedBy[j.id] ?? 0) > 0 && (
                    <span className={`badge ml-1 whitespace-nowrap ${dayTag(j) ? 'bg-rose-50 text-rose-600' : 'bg-gray-100 text-sub'}`} title="서류를 보냈는데 아직 서명하지 않은 사람" data-job-unsigned={unsignedBy[j.id]}>
                      서명 안 함 {unsignedBy[j.id]}명
                    </span>
                  )}
                  {/* ✏️ 정기 개선 2026-12-30 07:35 — 새로 추가: 넓은 화면 표에도 '새해 시급 낮음' (카드와 같은 기준·색) */}
                  {w27Of(j) && (
                    <span className="badge ml-1 whitespace-nowrap bg-amber-50 text-amber-700" title="1/1부터 2027년 최저 시급 10,700원보다 낮아요" data-job-wage27={w27Of(j)!.kind}>
                      새해 시급 낮음
                    </span>
                  )}
                </td>
                {/* ✏️ 사용자 요청 2026-12-22 (새로 추가): 이 공고의 '지금 할 일' 버튼 (없으면 '-') */}
                <td>{actRow(j, 'min-w-[9rem]') ?? <span className="text-mute">-</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )

  return (
    <div className="space-y-4">
      <Flash m={sp.m} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">공고 · 출퇴근</h1>
        {/* 공고를 한 번도 안 올린 새 회사: 아래 빈 칸의 '+ 첫 공고 등록' 하나만 (같은 버튼 두 개 · 홈과 같은 방식) */}
        {!firstTime && (
          <Link href="/admin/jobs/new" className="btn-primary" data-jobs-new-top>
            + 새 공고 등록
          </Link>
        )}
      </div>
      {/* 우리 회사 공고만 모은 링크: 근무자 단톡방에 한 번 올려 두면 새 공고도 그 링크에서 봄 */}
      {tab === 'active' && (
        // 두 줄로 짧게: 위 '공고 모음 링크 · QR · 공유하기' / 아래 한 줄 안내 (360px에서도 잘리지 않음)
        <div className="card space-y-1 px-4 py-3" data-share-card>
          <div className="flex items-center gap-2">
            <Icon name="megaphone" className="shrink-0 text-lg text-brand-600" />
            <span className="min-w-0 flex-1 truncate font-bold">공고 모음 링크</span>
            {/* 현장·게시판에 붙일 QR (찍으면 이 회사 공고 모음) */}
            <Link href="/admin/jobs/poster" className="chip shrink-0 whitespace-nowrap" data-poster-link>
              QR
            </Link>
            {/* 링크에 지원받는 공고가 없으면 공유 버튼은 덜 눈에 띄게 (빈 링크를 올리지 않게 · 새 회사도 첫 공고를 올린 뒤에 파랗게) */}
            <ShareButton
              className={`${linkCount > 0 ? 'chip-primary' : 'chip'} shrink-0 whitespace-nowrap`}
              title={`${admin.companyName} 모집 공고`}
              text={`${admin.companyName} 모집 공고 모음`}
              path={`/?co=${admin.companyId}`}
            />
          </div>
          {firstTime ? (
            <span className="block text-xs text-sub">첫 공고를 올린 뒤 단톡방에 올려 두세요</span>
          ) : (
            // 지금 링크에 몇 개가 보이는지 한 줄로 (초록 점: 지원받는 공고 있음 · 주황 점: 없음)
            <span className={`flex items-center gap-1.5 truncate text-xs ${linkCount > 0 ? 'text-sub' : 'font-semibold text-amber-700'}`} data-link-count={linkCount}>
              <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${linkCount > 0 ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {linkCount > 0 ? (
                <span className="truncate">
                  링크에 지금 <b className="text-ink tabular-nums">{linkCount}</b>개 · 새 공고도 여기서 봐요
                </span>
              ) : (
                <span className="truncate">지금 링크엔 지원할 공고가 없어요</span>
              )}
            </span>
          )}
        </div>
      )}
      {/* 새 회사: 임시저장·지난 공고·찾기는 비어 있으니 숨김 (첫 공고 안내 하나만 보이게) */}
      {!firstTime && (
        <>
          <div className="flex gap-1 text-sm font-semibold" data-jobs-tabs>
            {(
              [
                ['active', '진행·예정'],
                ['draft', '임시저장'],
                ['past', '지난 공고'],
              ] as const
            ).map(([k, label]) => (
              // ✏️ 정기 개선 2026-12-28 10:35: 찾는 중이면 탭을 눌러도 찾는 말이 그대로 + 글자 옆에 맞는 수 (0은 흐리게 · 0.2초 톡 · 움직임 줄이기면 끔) · 좁은 화면에서 한 줄에 들어가게 찾는 중엔 옆 여백 조금 줄임
              //   예전: href={`/admin/jobs?tab=${k}`} className={`rounded-lg px-3 py-1.5 …`} · 글자만
              <Link
                key={k}
                href={term ? `/admin/jobs?tab=${k}&q=${encodeURIComponent(term)}` : `/admin/jobs?tab=${k}`}
                className={`rounded-lg py-1.5 whitespace-nowrap ${tabHit ? 'px-2.5' : 'px-3'} ${tab === k ? 'bg-white shadow-sm' : 'text-mute'}`}
              >
                {label}
                {tabHit && (
                  <span
                    className={`ml-1 inline-block min-w-[1.25rem] animate-[pop_0.2s_ease-out_both] rounded-full px-1 text-center text-[11px] font-bold tabular-nums motion-reduce:animate-none ${
                      tabHit[k] > 0 ? 'bg-brand-50 text-brand-700' : 'bg-gray-100 text-mute'
                    }`}
                    data-tab-hits={k}
                    aria-label={`맞는 공고 ${tabHit[k]}개`}
                  >
                    {tabHit[k]}
                  </span>
                )}
              </Link>
            ))}
          </div>
          <form className="flex gap-1.5" role="search">
            <input type="hidden" name="tab" value={tab} />
            <SearchInput name="q" enterKeyHint="search" defaultValue={term} className="input py-2 text-sm" placeholder="공고 제목·행사명·장소로 찾기" aria-label="공고 찾기" />
            {term && (
              <Link href={`/admin/jobs?tab=${tab}`} className="btn-gray btn-sm shrink-0">
                지우기
              </Link>
            )}
          </form>
          {/* ✏️ 사용자 요청 2026-12-02: 지난 공고에 미지급이 있으면 '정산 화면에서 한 번에' 한 줄 (정산 · 신고자료 맨 위 '지금 정산할 일'로) */}
          {tab === 'past' && Object.keys(unpaid).length > 0 && (
            <Link
              href="/admin/reports"
              className="flex animate-pop items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700 [animation-duration:250ms] active:scale-[0.99] motion-reduce:animate-none"
              data-past-settle
            >
              <span aria-hidden>💰</span>
              <span className="min-w-0 flex-1 truncate">
                미지급 <b>{Object.keys(unpaid).length}건</b> · 정산 화면에서 한 번에
              </span>
              <span aria-hidden className="shrink-0 font-bold">→</span>
            </Link>
          )}
        </>
      )}
      {term && (
        <p className="text-sm text-sub">
          ‘{term}’ 검색 결과 {jobs.length}건
          {/* ✏️ 정기 개선 2026-12-28 10:35 (새로 더함): 결과가 있고 내 다른 회사에도 맞는 공고가 있으면 '· 내 다른 회사 n개 ↓' (목록 아래 카드로) — 앞 글은 그대로 */}
          {jobs.length > 0 && elsewhere && (
            <a href="#search-other-co" className="ml-1 font-semibold whitespace-nowrap text-brand-700" data-search-other-co-jump>
              · 내 다른 회사 {elsewhere.rows.length}개 ↓
            </a>
          )}
        </p>
      )}
      {jobs.length === 0 ? (
        // 빈 화면: 탭·검색마다 다음에 할 일 (새 회사는 '새 공고 등록'부터)
        <div data-jobs-empty={term ? 'search' : tab}>
          {term ? (
            <Empty icon="🔍" title={`‘${term}’에 맞는 공고가 없어요`}>
              <p>제목·행사명·장소로 찾아요.</p>
              {/* ✏️ 정기 개선 2026-12-28 10:35 (새로 더함): 다른 탭에 맞는 공고가 있으면 '지난 공고에서 n개 보기 ›' (찾는 말 그대로 · 0.2초 톡 · 움직임 줄이기면 끔) — 아래 '검색 지우기'는 그대로 */}
              {otherTabs.length > 0 && (
                <div className="mt-3 flex flex-wrap justify-center gap-2" data-search-tabs-hint>
                  {otherTabs.map((k, i) => (
                    <Link
                      key={k}
                      href={`/admin/jobs?tab=${k}&q=${encodeURIComponent(term)}`}
                      className="btn-primary btn-sm animate-[pop_0.2s_ease-out_both] motion-reduce:animate-none"
                      style={{ animationDelay: `${i * 60}ms` }}
                      data-search-tabs-hint-go={k}
                    >
                      {TAB_LABEL[k]}에서 {tabHit?.[k]}개 보기 ›
                    </Link>
                  ))}
                </div>
              )}
              <Link href={`/admin/jobs?tab=${tab}`} className="btn-gray btn-sm mt-3 inline-flex">
                검색 지우기
              </Link>
            </Empty>
          ) : tab === 'active' && firstTime ? (
            // 처음 시작한 회사: 복사할 지난 공고가 없으니 첫 공고만 안내
            <Empty icon="📋" title="첫 공고를 올려 보세요">
              {/* 문장마다 한 줄 (좁은 화면에서 '서류 / 서식은'처럼 어색하게 끊기지 않게) */}
              <p data-first-job>
                <span className="block">시간·시급·장소만 넣으면 바로 모집을 시작해요.</span>
                <span className="block">서류 서식은 기본으로 준비돼 있어요.</span>
              </p>
              <div className="mt-4 flex justify-center">
                <Link href="/admin/jobs/new" className="btn-primary btn-sm" data-track="첫 공고 등록">
                  + 첫 공고 등록
                </Link>
              </div>
            </Empty>
          ) : tab === 'active' ? (
            <Empty icon="📋" title="진행 중인 공고가 없어요">
              <p>시간·시급·장소만 넣으면 바로 모집을 시작해요.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Link href="/admin/jobs/new" className="btn-primary btn-sm">
                  + 새 공고 등록
                </Link>
                <Link href="/admin/jobs?tab=past" className="btn-gray btn-sm">
                  지난 공고 복사하기
                </Link>
              </div>
            </Empty>
          ) : tab === 'draft' ? (
            <Empty icon="📝" title="임시저장한 공고가 없어요">
              <p>공고 상태를 &lsquo;임시저장&rsquo;으로 두면 근무자에게 보이지 않고 여기에 모여요.</p>
            </Empty>
          ) : (
            <Empty icon="🗂️" title="지난 공고가 없어요">
              <p>끝난 행사의 공고가 여기에 남아요. 복사해서 다시 쓸 수 있어요.</p>
            </Empty>
          )}
          {/* ✏️ 정기 개선 2026-12-20 04:35 — 새로 추가: 이 회사 진행 공고가 없어도 다른 회사 오늘·내일 행사는 보이게 (검색 중·처음 시작한 회사는 안 띄움)
              예전: 빈 화면 안내만 */}
          {tab === 'active' && !term && !firstTime && (
            <div className="mt-3">
              <OtherCoJobs admin={admin} today={today} tomorrow={tomorrow} />
            </div>
          )}
          {/* ✏️ 정기 개선 2026-12-28 10:35 (새로 더함): 이 회사에 맞는 공고가 없어도 내 다른 회사에 있으면 바로 아래 카드 (줄 누르면 그 회사로 바꾸고 그 공고 열기) */}
          {term && elsewhere && (
            <div className="mt-3">
              <SearchOtherCo data={elsewhere} term={term} />
            </div>
          )}
        </div>
      ) : (
        <>
          {/* ✏️ 정기 개선 2026-12-05 13:36: 카드·표는 위 listView로 옮김 (내용 그대로) · 지난 공고는 달별로 묶어 접고 펴기
              예전: 여기에 카드·표를 바로 그림 (지난 공고도 달 구분 없이 한 줄로) */}
          {tab === 'past' ? (
            <div className="space-y-5" data-jobs-months>
              {pastMonths.map(([ym, list], i) => {
                const gross = list.reduce((s, j) => s + grossOf(j.id), 0)
                const unpaidN = list.filter((j) => unpaidOf(j.id) > 0).length
                return (
                  // 달마다 접고 펴기: 접으면 '2026년 11월 · 공고 n개 · 지급 n원 · 미지급 n건' 한 줄만
                  <details key={ym} open={monthOpen(i, list)} className="group/month" data-jobs-month={ym}>
                    <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-1 py-1.5 transition-colors duration-200 select-none before:hidden active:bg-bg [&::-webkit-details-marker]:hidden">
                      {/* 펴면 화살표가 0.2초 돌아감 (움직임 줄이기면 바로) */}
                      <svg viewBox="0 0 24 24" className="size-4 shrink-0 -rotate-90 text-mute transition-transform duration-200 group-open/month:rotate-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                      <div className="min-w-0 flex-1">
                        <h2 className="flex items-center gap-1.5 text-[17px] font-bold">
                          {monthLabel(ym)}
                          {ym === thisMonth && <span className="badge bg-brand-50 text-brand-700">이번 달</span>}
                        </h2>
                        {/* 좁은 화면에서 줄이 바뀌어도 '지급 1,200,000원'처럼 한 덩어리는 끊기지 않게 */}
                        <p className="text-xs text-sub tabular-nums" data-jobs-month-sum>
                          <span className="whitespace-nowrap">공고 {list.length}개</span>
                          {gross > 0 && (
                            <span className="whitespace-nowrap">
                              {' '}
                              · 지급 <b className="text-ink">{won(gross)}</b>
                            </span>
                          )}
                          {unpaidN > 0 && (
                            <span className="font-semibold whitespace-nowrap text-rose-600" data-jobs-month-unpaid={unpaidN}>
                              {' '}
                              · 미지급 {unpaidN}건
                            </span>
                          )}
                        </p>
                      </div>
                    </summary>
                    {/* 펼치면 공고 카드가 0.2초 내려오며 나타남 (움직임 줄이기면 바로) */}
                    <div className="mt-2 animate-[slide-down_0.2s_ease-out_both]" data-jobs-month-list>
                      {listView(list)}
                    </div>
                  </details>
                )
              })}
            </div>
          ) : grouped ? (
            // ✏️ 정기 개선 2026-12-19 07:35: 진행·예정 공고 날짜 묶음 (묶음마다 제목 한 줄 + 아래 카드·표는 예전 그대로) · 예전: listView(jobs) 한 번
            <div className="space-y-4" data-jobs-day-groups>
              {dayGroups.map((g) => {
                const crew = g.list.reduce((s, j) => s + (counts[j.id] ?? 0), 0)
                return (
                  <section key={g.key} aria-label={`${g.label} 공고 ${g.list.length}개`} data-jobs-day-group={g.key}>
                    {/* 제목 줄: '오늘 12/19(토)' · 오른쪽 '공고 n개 · 확정 n명' (처음 보일 때 0.25초 올라옴 · 움직임 줄이기면 바로) */}
                    <div className="mb-1.5 flex animate-rise items-baseline gap-2 px-1 [animation-duration:250ms] motion-reduce:animate-none">
                      <h2 className="flex min-w-0 items-baseline gap-1.5 text-[15px] font-bold">
                        {g.key === 'today' && <span className="size-2 shrink-0 self-center rounded-full bg-emerald-500" aria-hidden />}
                        <span className="whitespace-nowrap">{g.label}</span>{' '}
                        <span className="truncate text-xs font-medium text-mute tabular-nums">{g.sub}</span>
                      </h2>
                      <p className="ml-auto shrink-0 text-xs text-sub tabular-nums" data-jobs-day-sum>
                        공고 <b className="text-ink">{g.list.length}</b>개
                        <span className={crew > 0 ? '' : 'text-mute'}> · 확정 {crew}명</span>
                      </p>
                    </div>
                    {listView(g.list)}
                  </section>
                )
              })}
            </div>
          ) : (
            listView(jobs)
          )}
          {/* 지난 공고가 더 있음: 한 줄씩 짧게 (360px에서 어색하게 끊기지 않게) */}
          {pastMore && (
            <p className="text-center text-xs text-mute" data-past-more>
              <span className="block">최근 공고 {PAST_MAX}개까지 보여요</span>
              <span className="block">더 오래된 공고는 위 찾기 칸에서 찾아요</span>
            </p>
          )}
          {/* ✏️ 정기 개선 2026-12-20 04:35 — 새로 추가: 진행·예정 탭 아래 '내 다른 회사 · 행사' (오늘·내일 · 근무 중·확정 인원 숫자만 · 줄 누르면 그 회사로 바꾸고 그 공고 열기)
              검색 중이면 안 띄움 · 다른 회사에 오늘·내일 행사가 없으면 칸 자체가 없음 (예전: 이 자리에 달력 넣기 줄만) */}
          {tab === 'active' && !term && <OtherCoJobs admin={admin} today={today} tomorrow={tomorrow} />}
          {/* ✏️ 정기 개선 2026-12-30 07:35 (새로 추가): 홈 할 일 '2027년 최저임금보다 낮은 공고'에서 #w27-공고 로 오면 그 카드로 내려가 테두리 (넓은 화면은 표라 카드가 숨어 있어 건너뜀) */}
          {tab === 'active' && <HashFocus prefix="w27-" />}
          {/* ✏️ 정기 개선 2026-12-28 10:35 (새로 더함): 찾는 중 · 내 다른 회사에도 맞는 공고가 있으면 목록 아래 카드 (위 결과 줄 '· 내 다른 회사 n개 ↓'로 바로 옴) */}
          {term && elsewhere && <SearchOtherCo data={elsewhere} term={term} />}
          {/* ✏️ 정기 개선 2026-12-19 07:35 — 새로 추가: 진행·예정 행사를 휴대폰 달력에 한 번에 (내 다른 회사 행사도 같이 · 날마다 1시간 30분 전 알림)
              누르면 '✓ n일 달력 여는 중' (0.25초 톡 · 움직임 줄이기면 끔) · 근무자 이름·번호는 안 넣음 (행사·인원 숫자만) */}
          {calDays > 0 && (
            <CalendarLink
              href="/admin/calendar"
              className="tap mt-1 flex w-full min-w-0 flex-wrap items-center justify-center gap-x-1 gap-y-0.5 rounded-2xl border border-dashed border-line bg-white px-3 py-2.5 text-[13px] font-semibold"
              label={
                <>
                  <Icon name="calendar" />
                  <span className="whitespace-nowrap text-ink">
                    행사 <b className="text-brand-700 tabular-nums">{calDays}</b>일 모두 달력에 넣기
                  </span>
                  {calCos > 1 && (
                    <>
                      {' '}
                      <span className="font-medium whitespace-nowrap text-mute">· 회사 {calCos}곳</span>
                    </>
                  )}
                </>
              }
              onLabel={
                <>
                  <Icon name="check" /> {calDays}일 달력 여는 중
                </>
              }
              data-admin-cal={String(calDays)}
              data-admin-cal-cos={String(calCos)}
            />
          )}
        </>
      )}
    </div>
  )
}
