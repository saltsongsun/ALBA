import { headcountTbd } from '@/lib/jobFields'
import { lastNudge, lastNudgeAt } from '@/lib/nudge'
import PushLevel from '@/components/PushLevel'
import { myPushLevel } from '@/app/actions/push'
import SlotBar from '@/components/SlotBar'
import AvailDays from '@/components/AvailDays' // ✏️ 정기 개선 2026-12-17 06:35: 확정 대기 카드 가능일 날짜 칩
import Icon, { type IconName } from '@/components/Icon'
import Link from 'next/link'
// ✏️ 정기 개선 2026-12-03 13:36: 다른 회사 칩 이름 나누기 · 시작하기 '내 다른 회사 공고로 시작'의 회사 첫 글자
import CompanyMark, { companyParts } from '@/components/CompanyMark'
import { shiftOf, startedTodayOnly, workOver } from '@/lib/pay'
// ✏️ 정기 개선 2026-12-20 04:35 — 새로 추가: 오늘 진행 행사 카드 근무 시간 막대 (그날 끝 시각은 밤샘이면 다음 날 · 계산 규칙 그대로)
import { scheduledEnd } from '@/lib/pay'
import { low2027 } from '@/lib/wage2027' // ✏️ 정기 개선 2026-12-30 06:35: '2027년 최저임금보다 낮은 공고' 할 일 (새 파일)
import { MIN_WAGE_2027, WAGE_2027_FROM } from '@/lib/wage2027' // ✏️ 정기 개선 2027-01-02 02:35: 새로 더함 — '회사 기본 시급이 최저보다 낮아요' 할 일
import { firstHoliday } from '@/lib/holidays' // ✏️ 정기 개선 2026-12-31 09:35: '공휴일 근무' 할 일 (새 파일)
import DayTrack from '@/components/DayTrack'
import { breakAt } from '@/lib/breakAt' // ✏️ 정기 개선 2026-12-24 00:35 (새로 더함)
import { isEndOpen } from '@/lib/endOpen' // ✏️ 정기 개선 2026-12-29 17:35 (새로 더함): 근무 시간 막대 '예정 종료'
import { endOpenCalm } from '@/lib/endOpen' // ✏️ 정기 개선 2026-12-29 19:35 (새로 더함): '행사 끝날 때까지' 공고는 예정 종료 3시간 안·버튼 안 받은 사람을 '종료 안 누름'에서 뺌
import { outAskedPairs } from '@/lib/data' // ✏️ 정기 개선 2026-12-29 19:35 (새로 더함): 사람마다 받은 '근무 종료 확인' 시각
import JobActions from '@/components/JobActions'
import { InstallBanner } from '@/components/InstallGuide'
import { decideApplication, decideSelected, holdApplication, holdSelected, issueDocsNow, nudgeWorkers, rejectWaiting, setJobStatus } from '@/app/actions/admin'
import { BULK_FORM, BulkApproveBar, PickAll } from '@/components/BulkApprove'
import { contractNameOf } from '@/lib/members'
import AutoRefresh from '@/components/AutoRefresh'
import Avatar from '@/components/Avatar'
import { ContactButtons } from '@/components/Contact'
import LevelBadge from '@/components/LevelBadge'
import { companyLevels } from '@/lib/xpCompany'
import Empty from '@/components/Empty'
import TodoSitKeep from '@/components/TodoSitKeep' // ✏️ 정기 개선 2027-01-02 15:35: '확인할 일' 보던 칸 기억 (새 파일)
import Flash from '@/components/Flash'
import FilingChecklist from '@/components/FilingChecklist'
import { LedgerToday } from './LedgerPanel'
import { ledgerStatusIfOn } from '@/lib/ledger'
import { filingDues, prevMonthOf } from '@/lib/filing'
import LiveNumber from '@/components/LiveNumber'
import PushToggle from '@/components/PushToggle'
import { ConfirmSubmit, CopyButton, ShareButton, SubmitButton } from '@/components/ui'
import { overlapDay } from '@/lib/overlap'
import { overlapAll } from '@/lib/overlap' // ✏️ 정기 개선 2026-12-30 04:35 — 새로 추가: 확정 대기 카드 '내 다른 회사 확정과 겹침' (지원자 탭과 같은 계산)
import { firstClash, type Clash as BusyClash, type OtherApproved } from '@/lib/busy' // ✏️ 정기 개선 2026-12-13 04:35: 확정 대기 카드도 지원자 탭처럼 같은 시간 확정이면 확정 막기 (서버와 같은 규칙)
import { countApps, getSettings, hasSeal, lapsedWaiting, noReplyThreads, otherCompaniesTodo, replyMinutes, replySpan, soleUnreadThread, unpaidByJob, unreadForAdmins, workedUnsigned, type JobWithAppStatus } from '@/lib/data'
import { sickToday } from '@/lib/data' // ✏️ 정기 개선 2026-12-13 18:35: 오늘 행사 카드 '오늘 쉼 · 먼저 귀가' 줄 — 새로 추가
import { sickWord } from '@/lib/signals' // ✏️ 정기 개선 2026-12-13 18:35 — 새로 추가
import { parseArriveDistance } from '@/lib/signals' // ✏️ 정기 개선 2026-12-15 06:35: '출근 확인 요청' 줄 아래 이름·도착 시각 (길게 누르면 잡힌 거리) — 새로 추가
import { arriveFar, distText } from '@/lib/coords' // ✏️ 정기 개선 2026-12-16 06:35: 출근 확인 요청이 멀리서 왔으면 빨간 거리 (새로 추가)
import { switchCompany } from '@/app/actions/company'
import { db, must } from '@/lib/db'
import { recruitText, scheduleText, templateNeeds } from '@/lib/docs' // ✏️ 정기 개선 2026-12-09 17:35: templateNeeds 추가 · 예전: recruitText, scheduleText
import type { DocKind } from '@/lib/types' // ✏️ 정기 개선 2026-12-09 17:35: 새로 추가 (서식 빠진 칸)
import type { Job } from '@/lib/types' // ✏️ 정기 개선 2026-12-30 04:35 — 새로 추가 (다른 회사 확정 공고의 날짜별 시간·추가 조건 타입)
import { fullAhead, JOB_WITH_APP_DATES } from '@/lib/fullness'
import { FIX_DAYS, fixDateOf, isComing, isFullTimeAsk, OUT_ASK_HEAD, parseLate, pendingFix, SIGNAL, signalOf, WAIT_HEAD } from '@/lib/signals' // ✏️ 정기 개선 2026-11-29 02:36: OUT_ASK_HEAD
import { pushPublicKey } from '@/lib/push'
import { requireAdmin, siteOrigin } from '@/lib/session'
import { missingSetup } from '@/lib/setup'
import { ago, companyReviews } from '@/lib/community'
import { companyWorkerIds } from '@/lib/company'
import StartsIn from '@/components/StartsIn'
import { isBizNo } from '@/lib/validate' // ✏️ 정기 개선 2026-11-29 06:36
import NewsNote from '@/components/NewsNote'
import StartDonePop from '@/components/StartDonePop' // ✏️ 정기 개선 2026-12-04 07:36
import { smsHead, won } from '@/lib/format' // ✏️ 정기 개선 2026-12-31 15:35: smsHead 추가 (예전: import { won })
import { hoursText, weeklyImpact, type WeekImpact } from '@/lib/weekly'
import { reliabilityFor, type Reliability } from '@/lib/reliability'
import { StarAvg, scoresByUser } from '@/components/Stars'
import { ageOn, fmtDate, fmtDateRange, hhmm, kstAt, kstDate, kstDateTime, kstTime } from '@/lib/time'
import { waitingAsk } from '@/lib/shiftLink' // ✏️ 사용자 요청 2026-12-12: 변경 동의 기다리는 사람은 '종료 안 누름'에서 뺌
import { staffByDay } from '@/lib/staffing' // ✏️ 정기 개선 2026-12-14 04:35: '이날만 인원이 모자라요' — 새로 추가
import { dateList } from '@/lib/time' // ✏️ 정기 개선 2026-12-14 04:35 — 새로 추가
import { minutesText } from '@/lib/time' // ✏️ 정기 개선 2026-12-15 02:35 — 새로 추가 (연장 확인 요청 줄 '+n분')
import { dayStartTime } from '@/lib/pay' // ✏️ 정기 개선 2026-12-26 20:35: 내 근무 순서도 그날 시작 시각 (새로 추가)
import { dayStart, jobDay } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)
import type { DayTimes } from '@/lib/types' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)
import { DayTimesMark } from '@/components/DayTimesNote' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): '날짜마다 시간 다름' 칩 (새 부품)
import RoleChip from '@/components/RoleChip' // ✏️ 정기 개선 2026-12-22 23:35: 역할 공고면 공고 이름 옆에 역할 칩 (새로 추가)
import { isSibling, roleOf } from '@/lib/roles' // ✏️ 정기 개선 2026-12-22 23:35 — 새로 추가
import { liveElseOf } from '@/lib/liveElse' // ✏️ 정기 개선 2026-12-24 08:35: 미출근 전화 칩 '다른 곳 근무 중' — 새로 추가
import { allByIds } from '@/lib/db' // ✏️ 정기 개선 2026-12-30 00:35: 확정 대기 카드 '내 다른 회사에서 일한 날' 조회 (새로 추가)
import SibWorkBadge, { type SibWork } from '@/components/SibWorkBadge' // ✏️ 정기 개선 2026-12-30 00:35: 지원자 탭과 같은 배지 (새로 추가)
import { sibAdminsToInvite } from '@/lib/sib-admins' // ✏️ 정기 개선 2026-12-31 08:35: 시작하기 '내 다른 회사 관리자 n명 · 문자로 초대' (새로 추가)
import HomeCountGo from '@/components/HomeCountGo' // ✏️ 정기 개선 2027-01-02 08:35: 오늘 카드 '근무 중 · 미출근' 숫자 → 그 상태만 보기 (새로 추가)

/** 관리자로 승인된 뒤 며칠 동안 '새로 합류' 안내를 보일지 — 정기 개선 2026-11-22 20:35 */
const JOINED_DAYS = 3

/** ✏️ 정기 개선 2026-12-09 17:35: '확인할 일' 줄의 숫자 색 → 아이콘 동그라미의 옅은 바탕·글자 색 (어두운 화면은 globals.css의 같은 바탕 색 덮어쓰기를 그대로 씀) — 새로 추가 */
const TODO_TINT: Record<string, string> = {
  'text-rose-600': 'bg-rose-50 text-rose-600',
  'text-amber-700': 'bg-amber-50 text-amber-700',
  'text-violet-700': 'bg-violet-50 text-violet-700',
  'text-brand-700': 'bg-brand-50 text-brand-700',
}
/** ✏️ 정기 개선 2026-12-10 06:35: '확인할 일' 합계 동그라미 색 — 가장 급한 줄을 따라감 (새로 추가 · 예전: 늘 bg-rose-500 text-white) */
const TODO_BADGE = {
  rose: 'bg-rose-500 text-white',
  amber: 'bg-amber-100 text-amber-800',
  calm: 'bg-brand-600 text-white',
} as const

/** ✏️ 사용자 요청 2026-12-22 "버튼위주로 하고 누르면 나오는 식으로 … 상황별로 버튼을 잘 정리해줘" — 새로 추가
 *  '확인할 일' 줄을 상황 4개로 묶어 버튼으로 (출근 전 · 근무 중 · 끝난 뒤·정산 · 문의·서류) · 누르면 그 상황의 줄만 펼침 (한 번에 하나)
 *  줄 자체(문구·숫자·링크·버튼)는 그대로 — 어느 버튼 아래에 놓이는지만 정함 */
const TODO_SITS = [
  { key: 'before', label: '출근 전', icon: 'calendar' },
  { key: 'now', label: '근무 중', icon: 'clock' },
  { key: 'after', label: '끝난 뒤 · 정산', icon: 'card' },
  { key: 'desk', label: '문의 · 서류', icon: 'chat' },
] as const
type TodoSit = (typeof TODO_SITS)[number]['key']
/** 줄 key 앞부분으로 상황 정하기 — 근무 중: 미출근·종료 안 누름(오늘)·출근 확인·근무시간 변경 / 출근 전: 집결·일정 변경·공지·견적 마감
 *  끝난 뒤·정산: 기록 정정·연장 확인·종료 안 누름(지난 날)·급여 지급 전·결과 안 알림·외주 대금 / 나머지(문의·가입 신청·서명·서류·서식)는 문의·서류 */
function todoSit(key: string): TodoSit {
  if (/^(absent|over|arrive|shift)-/.test(key)) return 'now'
  if (/^(meeting|change|notice)-/.test(key) || key === 'quote-due') return 'before'
  if (key.startsWith('sibdbl-')) return 'before' // ✏️ 정기 개선 2026-12-30 05:35 (새로 더함): '다른 회사 확정과 겹침'은 출근 전에 챙길 일
  if (key === 'holiday') return 'before' // ✏️ 정기 개선 2026-12-31 09:35 (새로 더함): '공휴일 근무'는 출근 전에 챙길 일
  if (/^(fix|ot|open|unpaid|lapsed)-/.test(key) || key.startsWith('vpay-')) return 'after'
  return 'desk'
}
/** 급한 정도 (빨강 3 · 주황 2 · 그 밖 1) — 버튼 색과 처음 펼칠 상황을 고를 때 */
const todoRank = (tone: string) => (tone === 'text-rose-600' ? 3 : tone === 'text-amber-700' ? 2 : 1)
/** 상황 버튼 색: [닫힘, 펼침(채움)] · 숫자 동그라미 [닫힘, 펼침] */
const SIT_TONE = {
  rose: ['bg-white text-ink ring-rose-200 group-open/sit:bg-rose-600 group-open/sit:text-white group-open/sit:ring-rose-600', 'bg-rose-500 text-white group-open/sit:bg-white group-open/sit:text-rose-600'],
  amber: ['bg-white text-ink ring-amber-200 group-open/sit:bg-amber-500 group-open/sit:text-white group-open/sit:ring-amber-500', 'bg-amber-100 text-amber-800 group-open/sit:bg-white group-open/sit:text-amber-700'],
  calm: ['bg-white text-ink ring-line group-open/sit:bg-brand-600 group-open/sit:text-white group-open/sit:ring-brand-600', 'bg-brand-600 text-white group-open/sit:bg-white group-open/sit:text-brand-700'],
} as const
/** 버튼 자리: 휴대폰 2×2 · 넓은 화면 한 줄 4개 (버튼 높이 4rem · 사이 8px) */
const sitAt = (i: number) =>
  ({
    '--sl': i % 2 ? 'calc(50% + 4px)' : '0px',
    '--st': i >= 2 ? 'calc(4rem + 8px)' : '0px',
    '--ml': `calc((100% + 8px) * ${i} / 4)`,
  }) as React.CSSProperties
const SIT_POS = 'absolute left-[var(--sl)] top-[var(--st)] h-16 w-[calc(50%-4px)] md:left-[var(--ml)] md:top-0 md:w-[calc((100%-24px)/4)]'

const ICONS = {
  working: <path d="M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" />,
  pending: <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6" />,
  docs: <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />,
  people: <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />,
}

function Stat({ label, value, href, icon, tone }: { label: string; value: number; href: string; icon: keyof typeof ICONS; tone: string }) {
  return (
    // 이름은 한 줄 (휴대폰 두 칸에서도 꺾이지 않게 그림은 숫자 옆으로)
    <Link href={href} className="card-link block px-4 py-3 sm:px-5 sm:py-4">
      <p className="truncate text-sm font-semibold whitespace-nowrap text-mute">{label}</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        {/* ✏️ 정기 개선 2026-11-29 18:36: 0이면 숫자와 그림을 흐리게 (할 일이 있는 칸이 먼저 보이게 · 값·링크는 그대로) — 예전: 0도 검정 숫자·색 그림 */}
        <p className={`text-[26px] leading-tight font-extrabold sm:text-3xl ${value === 0 ? 'text-mute' : ''}`} data-stat-zero={value === 0 ? '' : undefined}>
          <LiveNumber value={value} countUp />
        </p>
        <span className={`grid size-8 shrink-0 place-items-center rounded-full transition-colors duration-200 ${value === 0 ? 'bg-gray-100 text-mute' : tone}`}>
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {ICONS[icon]}
          </svg>
        </span>
      </div>
    </Link>
  )
}

type MyShift = {
  // ✏️ 정기 개선 2026-12-26 20:35: day_times 타입에 적음 (이미 읽고 있던 칸 · 글자를 그날 시간으로)
  job: { id: string; title: string; company_id: string; start_date: string; end_date: string; start_time: string; end_time: string; day_times?: DayTimes | null; status: string; company: { company_name: string } | null }
  working: boolean
}

/**
 * 한 계정으로 두 역할: 맡지 않은 회사에서 오늘 근무자로 확정된 근무 (끝낸 근무는 빼고).
 * 관리자는 접속하면 관리자 화면부터 열려서, 오늘 일하러 가는 날엔 출근 화면으로 바로 가게 대시보드 맨 위에 보여 줌
 */
async function myShiftToday(userId: string, managed: string[]): Promise<MyShift | null> {
  const today = kstDate()
  const { data } = await db()
    .from('applications')
    .select('available_dates, job:jobs(id, title, company_id, start_date, end_date, start_time, end_time, day_times, status, company:companies(company_name))') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
    .eq('user_id', userId)
    .eq('status', 'approved')
  const hits = ((data ?? []) as unknown as { available_dates: string[] | null; job: MyShift['job'] | null }[]).filter(
    (r): r is { available_dates: string[] | null; job: MyShift['job'] } =>
      !!r.job &&
      !managed.includes(r.job.company_id) &&
      !['cancelled', 'draft'].includes(r.job.status) &&
      r.job.start_date <= today &&
      r.job.end_date >= today &&
      (!r.available_dates?.length || r.available_dates.includes(today)),
  )
  if (!hits.length) return null
  const { data: atts } = await db().from('attendance').select('job_id, clock_in, clock_out').eq('user_id', userId).eq('work_date', today)
  const rows = (atts ?? []) as { job_id: string; clock_in: string | null; clock_out: string | null }[]
  // 아직 안 끝낸 근무 (근무 중이면 그것부터)
  const left = hits
    .map((h) => ({ job: h.job, att: rows.find((a) => a.job_id === h.job.id) }))
    .filter((x) => !x.att?.clock_out)
    // ✏️ 정기 개선 2026-12-26 20:35: 오늘 그날 시작 시각 순 (예전: a.job.start_time.localeCompare(b.job.start_time))
    .sort((a, b) => Number(!!b.att?.clock_in) - Number(!!a.att?.clock_in) || dayStartTime(a.job, today).localeCompare(dayStartTime(b.job, today)))
  return left[0] ? { job: left[0].job, working: !!left[0].att?.clock_in } : null
}

export default async function AdminHome(props: PageProps<'/admin'>) {
  const admin = await requireAdmin()
  // 화면 맨 아래 '알림 받는 정도'도 처음에 함께 출발 (그리는 도중에 따로 기다리지 않게)
  const pushLevelP = myPushLevel()
  pushLevelP.catch(() => {})
  // 오늘 대금 시트 연동 한 줄: 처음에 함께 출발 (화면 끝에서 차례로 기다리지 않게 · 속도 개선 2026-11-22)
  const ledgerTodayP = ledgerStatusIfOn(admin.companyId)
  const sp = await props.searchParams
  // 다른 조회와 상관없는 것(외주·시작하기·후기)은 먼저 출발 (한 번에 기다리는 횟수를 줄임)
  // 외주: 지급일 지남·곧 지급·지급했는데 세금계산서 없음·마감 지난 견적
  // 대표 관리자: 승인을 기다리는 관리자 가입 신청
  const isOwner = admin.isSuper || admin.companies.find((c) => c.id === admin.companyId)?.role === 'owner'
  // 지난달에 끝난 근무가 있으면 이번 달 신고 마감 칸 (우리 회사 기록만 · 날짜 조건은 한 번 더 확인)
  const filingToday = kstDate()
  const filingMonth = prevMonthOf(filingToday)
  const filingP = db()
    .from('attendance')
    .select('work_date, clock_out')
    .eq('company_id', admin.companyId)
    .gte('work_date', `${filingMonth}-01`)
    .lt('work_date', `${filingToday.slice(0, 7)}-01`)
    .not('clock_out', 'is', null)
    .limit(20)
    .then(
      (r) => ((r.data ?? []) as { work_date: string; clock_out: string | null }[]).some((a) => a.work_date.startsWith(filingMonth) && !!a.clock_out),
      () => false,
    )
  const openReqsP = db()
    .from('quote_requests')
    .select('id, title, due_date, status').eq('company_id', admin.companyId)
    .eq('status', 'open')
    .then((r) => (r.error ? [] : (r.data as { id: string; title: string; due_date: string | null; status: string }[]).filter((q) => q.status === 'open')))
  const vendorP = Promise.all([
    db()
      .from('vendor_payments')
      .select('id, due_date, paid_at, invoice_at').eq('company_id', admin.companyId)
      .then((r) => (r.error ? [] : (r.data as { id: string; due_date: string | null; paid_at: string | null; invoice_at: string | null }[]))),
    openReqsP,
    // 견적은 우리 회사의 열린 견적 요청에 달린 것만 읽음 (견적 표에는 회사 칸이 없어 요청 id로 좁힘 —
    // 예전엔 모든 회사의 견적 금액을 통째로 읽어 와 여기서 골랐음: 화면엔 안 나왔지만 다른 회사 자료는 아예 읽지 않게)
    openReqsP.then((reqs) =>
      reqs.length
        ? db()
            .from('quotes')
            .select('request_id, amount')
            .in('request_id', reqs.map((q) => q.id))
            .then((r) => (r.error ? [] : (r.data as { request_id: string; amount: number | null }[]).filter((q) => reqs.some((x) => x.id === q.request_id))))
        : [],
    ),
    isOwner
      ? db()
          .from('company_join_requests')
          .select('user_id', { count: 'exact', head: true })
          .eq('company_id', admin.companyId)
          .then((r) => (r.error ? 0 : (r.count ?? 0)))
      : 0,
    // 새 회사 시작하기 체크리스트: 공고를 올린 적·지원을 받은 적·관리자가 더 있는지
    db().from('jobs').select('id', { count: 'exact', head: true }).eq('company_id', admin.companyId).then((r) => r.count ?? 0),
    db().from('applications').select('id', { count: 'exact', head: true }).eq('company_id', admin.companyId).then((r) => r.count ?? 0),
    db().from('company_members').select('user_id', { count: 'exact', head: true }).eq('company_id', admin.companyId).then((r) => r.count ?? 0),
  ])
  // 우리 회사 근무자 후기 (별명, 커뮤니티에 모두 공개된 것과 같음). 못 읽어도 대시보드는 그대로
  const reviewsP = companyReviews(admin.companyId, 2).catch(() => null)
  // 다른 회사에서 오늘 내 근무 (운영자 계정은 근무자로 지원하지 않음)
  const myShiftP = admin.isSuper
    ? Promise.resolve(null)
    : myShiftToday(
        admin.id,
        admin.companies.map((c) => c.id),
      ).catch(() => null)
  // 여러 회사를 맡았으면: 다른 회사에 온 새 문의 (바로 그 회사로 바꿔 보기)
  // 여러 회사를 맡았으면: 다른 회사의 새 문의 + 확정을 기다리는 지원자 (회사를 바꿔 보지 않아도 알게)
  const othersP = admin.companies.length > 1 ? otherCompaniesTodo(admin.companies, admin.companyId, true).catch(() => []) : Promise.resolve([])
  // 일했는데(지난 날 출근 기록) 서류에 아직 서명 안 한 사람 · 이 회사만 (정기 개선 2026-11-23 14:35)
  const workedUnsignedP = workedUnsigned(admin.companyId, kstDate()).catch(() => [])
  // 새로 합류한 회사 (사흘 안에 관리자로 승인된 곳 · 대표가 아닌 관리자 · 내 소속만): 지금 회사면 한 줄 환영, 다른 회사면 '다른 회사' 줄에 '새로 합류'
  //   승인 알림을 누르면 예전 회사가 먼저 열릴 수 있어서 (첫 회사로 열림) — 정기 개선 2026-11-22 20:35
  const joinedCut = Date.now() - JOINED_DAYS * 86_400_000
  const joinedP: Promise<string[]> = admin.isSuper
    ? Promise.resolve([])
    : Promise.resolve(db()
        .from('company_members')
        .select('company_id, role, created_at')
        .eq('user_id', admin.id)
        .eq('role', 'admin')
        .gte('created_at', new Date(joinedCut).toISOString())
        .then(
          (r) =>
            r.error
              ? []
              : ((r.data ?? []) as { company_id: string; role: string; created_at: string }[])
                  .filter((m) => m.role === 'admin' && Date.parse(m.created_at) >= joinedCut && admin.companies.some((c) => c.id === m.company_id))
                  .map((m) => m.company_id),
          () => [],
        ))
  // (아래 다른 조회가 먼저 실패해도 '처리 안 된 실패'로 서버가 멈추지 않게)
  vendorP.catch(() => {})
  const today = kstDate()
  const [settings, sealSet, activeJobs, pending, working, pendingDocs, workerCount, unreadChats, noReply, soleUnread] = await Promise.all([
    getSettings(admin.companyId),
    hasSeal(admin.companyId),
    db()
      .from('jobs')
      // 지원의 가능한 날도 함께 ('진행·예정 공고'에서 남은 날이 모두 다 찼는지 날짜별로 · 정기 개선 2026-11-25 17:35)
      .select(JOB_WITH_APP_DATES).eq('company_id', admin.companyId)
      .in('status', ['open', 'closed'])
      .gte('end_date', today)
      .order('start_date')
      .then((r) => must(r) as JobWithAppStatus[]),
    db()
      .from('applications')
      .select('id, created_at, message, available_dates, job:jobs(id, title, start_date, end_date, start_time, end_time, day_times), user:users(id, name, phone, birth_date, photo_at, member_type, bank_account_enc, emergency_phone, address, careers)').eq('company_id', admin.companyId) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
      .eq('status', 'applied')
      .is('held_at', null) // 보류한 지원자는 '확정 대기'에서 빼고 공고의 지원자 탭 '보류'에서
      .order('created_at', { ascending: false })
      .limit(30) // PENDING_LIMIT (아래)
      .then(
        (r) =>
          must(r) as unknown as {
            id: string
            created_at: string
            message: string | null
            available_dates: string[] | null
            job: { id: string; title: string; start_date: string; end_date: string; start_time: string; end_time: string }
            user: {
              id: string
              name: string
              phone: string
              birth_date: string | null
              photo_at: string | null
              // 레벨 칩의 '내 정보 다 채우기'만 봄 (화면에 그리지 않음)
              member_type: string | null
              bank_account_enc: string | null
              emergency_phone: string | null
              address: string | null
              careers: unknown
            }
          }[],
      ),
    db().from('attendance').select('job_id').eq('company_id', admin.companyId).is('clock_out', null).then((r) => must(r) as { job_id: string }[]),
    db().from('signed_docs').select('id', { count: 'exact', head: true }).eq('company_id', admin.companyId).eq('status', 'pending'),
    // 가입한 근무자 수 (근무자 계정은 모든 회사 공용, 외주 업체 계정은 빼고)
    // 확인 전인 회사는 근무자 화면처럼 '우리 회사에 지원한 회원'만 셈 (눌러 들어간 명단과 숫자가 같게 · 전체 회원 수는 확인 뒤)
    admin.companyVerified
      ? db().from('users').select('id', { count: 'exact', head: true }).eq('role', 'worker').eq('active', true).neq('member_type', 'vendor').then((r) => ({ count: r.count }))
      : companyWorkerIds(admin.companyId).then((ids) => ({ count: ids.length as number | null })),
    unreadForAdmins(admin.companyId),
    // 읽고 아직 답하지 않은 문의 (못 읽어도 화면은 그대로)
    noReplyThreads(admin.companyId).catch(() => ({ n: 0, only: null })),
    // 새 문의가 한 사람에게서만 왔으면 그 대화로 바로
    soleUnreadThread(admin.companyId).catch(() => null),
  ])
  const noReplyChats = noReply.n
  // ✏️ 정기 개선 2026-12-02 02:36: '새 문의' 줄 아래 가장 최근에 온 안 읽은 문의 한 줄 (누가 무엇을 물었는지 열지 않고도 · 이 회사로 온 것만 · 못 읽으면 예전 그대로)
  const lastAskP: Promise<{ name: string; line: string; at: string } | null> =
    unreadChats > 0
      ? Promise.resolve(
          db()
            .from('messages')
            .select('body, created_at, user:users!messages_thread_user_id_fkey(name)')
            .eq('company_id', admin.companyId)
            .eq('from_admin', false)
            .is('read_at', null)
            .order('created_at', { ascending: false })
            .limit(1)
            .then(
              (r) => {
                const m = ((r.data ?? []) as unknown as { body: string; created_at: string; user: { name: string } | null }[]).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
                const line = m?.body.split('\n', 1)[0].trim()
                return m && line ? { name: m.user?.name ?? '근무자', line, at: m.created_at } : null
              },
              () => null,
            ),
        )
      : Promise.resolve(null)
  const counts = countApps(activeJobs, 'approved')
  const waitingBy = countApps(activeJobs, 'applied')
  // 확정 대기 지원자 카드에 쓰는 조회 (레벨·근무 이력·평가·답변 속도·주휴·겹침): 첫 조회가 끝나자마자 출발해
  // 아래 오늘 행사·할 일 조회와 함께 돎 (예전에는 할 일 조회가 다 끝난 뒤 하나씩 차례로 기다렸음)
  const pendingExtrasP = (async () => {
    const pendingApps = pending.filter((p) => p.job && p.job.end_date >= today)
    // 대기 지원자의 병아리 레벨 (명단과 같게 이 회사 기록만 · 아르바이트만) — 확정할 때 경험 많은 사람이 바로 보이게
    const pendingLvP = companyLevels(admin.companyId, [...new Map(pendingApps.filter((p) => (p.user.member_type ?? 'worker') === 'worker').map((p) => [p.user.id, p.user])).values()])
    // 확정 대기는 최근 30명까지만 불러옴 → 더 있으면 진짜 수를 따로 세어 '나머지 n명'을 알려 줌 (빠뜨리지 않게)
    const PENDING_LIMIT = 30
    const pendingTotalP: Promise<number> =
      pending.length >= PENDING_LIMIT && activeJobs.length
        ? Promise.resolve(
            db()
              .from('applications')
              .select('id', { count: 'exact', head: true })
              .eq('company_id', admin.companyId)
              .eq('status', 'applied')
              .is('held_at', null)
              .in('job_id', activeJobs.map((j) => j.id)),
          ).then((r) => Math.max(pendingApps.length, r.count ?? 0))
        : Promise.resolve(pendingApps.length)
    // 모집 인원이 이미 다 찬 공고의 지원자는 확정할 때 한 번 더 물어봄
    const headOf = new Map(activeJobs.map((j) => [j.id, j.headcount]))
    const isFull = (jobId: string) => (counts[jobId] ?? 0) >= (headOf.get(jobId) ?? Infinity)
    // 지원자마다 이 회사에서의 근무·지각·노쇼와 관리자 평가 (공고의 지원자 탭과 같은 내용 · 대시보드에서 바로 정하게)
    const pendUids = [...new Set(pendingApps.map((p) => p.user.id))]
    const relP: Promise<[Record<string, Reliability>, Record<string, number[]>]> = pendUids.length
      ? Promise.all([
          reliabilityFor(admin.companyId, pendUids).catch(() => ({}) as Record<string, Reliability>),
          db()
            .from('worker_ratings')
            .select('user_id, score')
            .eq('company_id', admin.companyId)
            .in('user_id', pendUids)
            .then(
              (r) => scoresByUser((r.data ?? []) as { user_id: string; score: number }[]),
              () => ({}) as Record<string, number[]>,
            ),
        ])
      : Promise.resolve([{}, {}])
    // 우리 회사가 지원에 보통 얼마 만에 답하는지 (근무자 공고 화면에 보이는 것과 같은 값)
    const replyP: Promise<number | null> = pendingApps.length ? replyMinutes(admin.companyId).catch(() => null) : Promise.resolve(null)
    // 추가 근로 → 주휴수당 (관리자에게만): 확정하면 같은 회사 다른 공고와 합쳐 한 주 15시간을 넘는 지원자
    const weeklyOf = new Map<string, WeekImpact>()
    // ✏️ (사용자 요청 2026-12-15) 15시간을 넘어도 짧은 계약이라 주휴가 없는 지원자 — 흐린 '짧은 계약 · 주휴 없음' 칩용 (새로 더함 · 확정 버튼 경고에는 안 씀)
    const briefOf = new Map<string, WeekImpact>()
    const weeklyP = Promise.all(
      [...new Set(pendingApps.map((p) => p.job.id))].map(async (jid) => {
        const job = activeJobs.find((j) => j.id === jid)
        if (!job) return
        const m = await weeklyImpact(
          job,
          pendingApps.filter((p) => p.job.id === jid).map((p) => ({ user_id: p.user.id, status: 'applied', available_dates: p.available_dates })),
        ).catch(() => new Map<string, WeekImpact>())
        for (const [uid, w] of m) if (w.kind === 'becomes') weeklyOf.set(`${jid}|${uid}`, w)
        // ✏️ (새로 더함) 짧은 계약
        for (const [uid, w] of m) if (w.kind === 'brief') briefOf.set(`${jid}|${uid}`, w)
      }),
    )
    const weeklyFor = (p: (typeof pendingApps)[number]) => weeklyOf.get(`${p.job.id}|${p.user.id}`)
    const briefFor = (p: (typeof pendingApps)[number]) => briefOf.get(`${p.job.id}|${p.user.id}`)
    // 같은 사람이 같은 날 다른 공고에 이미 확정돼 있으면 (이 회사 안에서만) 확정 전에 한 번 더 — 지원자 탭과 같게
    type Other = { user_id: string; available_dates: string[] | null; job: { id: string; title: string; start_date: string; end_date: string; start_time: string; end_time: string; status: string } | null }
    const othersP: Promise<Other[]> = pendingApps.length
      ? Promise.resolve(db()
          .from('applications')
          .select('user_id, available_dates, job:jobs(id, title, start_date, end_date, start_time, end_time, day_times, status)') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
          .eq('company_id', admin.companyId)
          .in('user_id', [...new Set(pendingApps.map((p) => p.user.id))])
          .eq('status', 'approved')
          .then(
            (r) => ((r.data ?? []) as unknown as Other[]).filter((o) => o.job && o.job.end_date >= today && o.job.status !== 'cancelled'),
            () => [] as Other[],
          ))
      : Promise.resolve([])
    // 결과가 늦어 '조금만 기다려 주세요' 안내(🙏 지원 결과 안내)가 자동으로 간 지원자 — 근무자가 무슨 말을 들었는지 알고 정하게
    const notedP: Promise<Set<string>> = pendUids.length
      ? Promise.resolve(
          db()
            .from('messages')
            .select('thread_user_id, job_id, body')
            .eq('company_id', admin.companyId)
            .eq('from_admin', true)
            .in('thread_user_id', pendUids)
            .like('body', `${WAIT_HEAD}%`)
            .limit(1000),
        ).then(
          (r) => new Set(((r.data ?? []) as { thread_user_id: string; job_id: string | null; body: string }[]).filter((m) => m.body.startsWith(WAIT_HEAD)).map((m) => `${m.thread_user_id}|${m.job_id}`)),
          () => new Set<string>(),
        )
      : Promise.resolve(new Set<string>())
    // 이 회사가 아직 한 번도 확정해 본 적이 없으면 '확정하면 어떻게 되나요?' 안내를 접어서 (처음 쓰는 회사 · 못 읽으면 안 보임)
    const firstP: Promise<boolean> = pendingApps.length
      ? Promise.resolve(db().from('applications').select('id', { count: 'exact', head: true }).eq('company_id', admin.companyId).eq('status', 'approved')).then(
          (r) => !r.error && r.count === 0,
          () => false,
        )
      : Promise.resolve(false)
    // ✏️ 정기 개선 2026-12-30 00:35 — 새로 추가: 지원자가 내가 함께 맡은 다른 회사에서 일한 날 (출근한 날 · 오늘까지 · 회사별 날 수)
    //   공고 지원자 탭 배지와 같은 기준 — 회사는 내가 소속된 곳만 (최고 관리자로 둘러보는 회사·지금 회사는 뺌) · 이 회사만 맡은 관리자는 조회도 안 함
    //   못 읽으면 배지 없음 (카드의 다른 내용은 그대로)
    const sibMine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
    const sibP: Promise<Map<string, SibWork[]>> =
      sibMine.length && pendUids.length
        ? allByIds<{ user_id: string; company_id: string; work_date: string; clock_in: string | null }>(pendUids, (part, a, b) =>
            db()
              .from('attendance')
              .select('id, user_id, company_id, work_date, clock_in')
              .in('company_id', sibMine.map((c) => c.id))
              .in('user_id', part)
              .lte('work_date', today)
              .order('id')
              .range(a, b),
          ).then(
            (rows) => {
              const by = new Map<string, Map<string, Set<string>>>()
              for (const r of rows) {
                // 한 번 더 확인: 내가 맡은 다른 회사 · 출근한 날 · 오늘까지
                if (!r.clock_in || r.work_date > today || !sibMine.some((c) => c.id === r.company_id)) continue
                const m = by.get(r.user_id) ?? new Map<string, Set<string>>()
                m.set(r.company_id, (m.get(r.company_id) ?? new Set<string>()).add(r.work_date))
                by.set(r.user_id, m)
              }
              return new Map(
                [...by].map(([uid, m]) => [
                  uid,
                  sibMine
                    .filter((c) => m.has(c.id))
                    .map((c) => ({ name: c.name, days: m.get(c.id)!.size }))
                    .sort((x, y) => y.days - x.days),
                ]),
              )
            },
            () => new Map<string, SibWork[]>(),
          )
        : Promise.resolve(new Map<string, SibWork[]>())
    // ✏️ 정기 개선 2026-12-30 04:35 — 새로 추가: 확정 대기 지원자가 내가 함께 맡은 다른 회사에서 같은 시간에 '확정'된 근무 (지원자 탭 '⚠ 둘째 확정과 겹침'과 같은 규칙)
    //   회사는 위 sibMine만 (내가 소속된 곳 · 최고 관리자로 둘러보는 회사·지금 회사는 뺌) · 이 회사만 맡은 관리자는 조회도 안 함
    //   알려 주기만 함 (확정을 막지 않음 · 서버 규칙은 그대로 이 회사 안에서만) · 공고 제목·다른 사람 정보는 안 가져오고 회사 짧은 이름·날짜·시간만 · 못 읽으면 줄 없음
    //   지원(p.id)마다 — 같은 사람이 이 회사 여러 공고에 지원했으면 공고마다 따로 계산
    type SibClash = { name: string; s: number; e: number; open: boolean; more: number }
    const sibClashP: Promise<Map<string, SibClash>> =
      sibMine.length && pendUids.length
        ? allByIds<{
            user_id: string
            company_id: string
            status: string
            available_dates: string[] | null
            job: Pick<Job, 'id' | 'company_id' | 'status' | 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'day_times' | 'conditions'> | null
          }>(pendUids, (part, a, b) =>
            db()
              .from('applications')
              .select('id, user_id, company_id, status, available_dates, job:jobs(id, company_id, status, start_date, end_date, start_time, end_time, day_times, conditions)')
              .in('company_id', sibMine.map((c) => c.id))
              .in('user_id', part)
              .eq('status', 'approved')
              .order('id')
              .range(a, b),
          ).then(
            (rows) => {
              const now = Date.now()
              const out = new Map<string, SibClash>()
              for (const p of pendingApps) {
                const wins: { s: number; e: number; name: string; open: boolean }[] = []
                for (const r of rows) {
                  const j = r.job
                  // 한 번 더 확인: 이 사람 · 확정 · 내가 맡은 다른 회사 · 공고도 같은 회사 · 모집 중/마감 · 안 끝남
                  if (r.user_id !== p.user.id || r.status !== 'approved' || !j || j.company_id !== r.company_id) continue
                  const co = sibMine.find((c) => c.id === r.company_id)
                  if (!co || !['open', 'closed'].includes(j.status) || j.end_date < today) continue
                  for (const w of overlapAll({ ...p.job, dates: p.available_dates }, { ...j, dates: r.available_dates }, now))
                    wins.push({ s: w.b[0], e: w.b[1], name: co.name, open: isEndOpen(j) })
                }
                if (!wins.length) continue
                wins.sort((x, y) => x.s - y.s)
                out.set(p.id, { ...wins[0], more: wins.length - 1 })
              }
              return out
            },
            () => new Map<string, SibClash>(),
          )
        : Promise.resolve(new Map<string, SibClash>())
    // ✏️ 정기 개선 2026-12-30 04:35: 위 sibClashP도 함께 기다리고 sibClash를 돌려줌 (예전: [… firstConfirm, sib] = await Promise.all([… firstP, sibP]) · return { …, firstConfirm, sib })
    const [pendingLv, pendingTotal, , others, [rel, scores], replyMin, noted, firstConfirm, sib, sibClash] = await Promise.all([pendingLvP, pendingTotalP, weeklyP, othersP, relP, replyP, notedP, firstP, sibP, sibClashP])
    const pendingMore = pendingTotal - pendingApps.length
    return { pendingApps, pendingLv, pendingTotal, pendingMore, isFull, headOf, weeklyFor, briefFor, others, rel, scores, replyMin, noted, firstConfirm, sib, sibClash }
  })()
  pendingExtrasP.catch(() => {})
  // 곧(모레까지) 시작하거나 진행 중인데 확정 인원이 모자란 행사: 취소로 빈자리가 생겼을 때 바로 보이게
  const soon = kstDate(new Date(Date.now() + 2 * 86_400_000))
  const tomorrow = kstDate(new Date(Date.now() + 86_400_000))
  // 마지막 날 근무까지 다 끝난 행사는 빼요 (밤에 '진행 중인데 인원이 모자라요 · 대기 1명 확정하러 가기'가 남지 않게)
  // 인원 미정 공고는 한 명이라도 확정했으면 '모자라요'로 보지 않음 (적게 뽑을 수도 있는 공고)
  const short = activeJobs.filter((j) => j.start_date <= soon && (counts[j.id] ?? 0) < j.headcount && !(headcountTbd(j) && (counts[j.id] ?? 0) > 0) && !workOver(j, j.end_date))
  // 이미 시작한 행사 (어제 이전 시작 · 오늘 시작 시각이 지남): '오늘 09:00 시작' 대신 '진행 중'
  const nowAt = Date.now()
  // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 첫날 시간으로 (예전: (j: { start_date: string; start_time: string }) … kstAt(today, hhmm(j.start_time)))
  const begun = (j: { start_date: string; start_time: string; end_time: string; day_times?: DayTimes | null }) => j.start_date < today || (j.start_date === today && dayStart(j, today).getTime() <= nowAt)
  // ✏️ 정기 개선 2026-12-14 04:35 — 새로 추가: 이날만 인원이 모자란 여러 날 행사 (위 '인원이 모자라요'에는 없는 공고만 · 모레까지 · 그날 근무가 끝나지 않은 날만)
  //   확정 인원은 다 찼어도 날마다 근무하는 사람이 다를 수 있음 — 확정자가 근무일을 빼거나(아파서·다쳐서·개인 사정으로 그날만 쉼 포함) 처음부터 고른 날이 달라서
  //   지원자 탭 날짜 칩과 같은 기준 (staffByDay · 근무 가능한 날을 고르지 않은 사람은 모든 날) · 공고마다 가장 이른 모자란 날 하나 (+ 외 n일) · 인원 미정 공고는 뺌
  const dayShort = activeJobs.flatMap((j) => {
    if (j.start_date === j.end_date || headcountTbd(j) || !(j.headcount > 0) || short.includes(j)) return []
    const days = dateList(j.start_date, j.end_date).filter((d) => d >= today && d <= soon && !workOver(j, d))
    if (!days.length) return []
    const apps = (j.applications ?? []) as { status: string; available_dates?: string[] | null }[]
    const pick = (st: string) => apps.filter((a) => a.status === st).map((a) => ({ available_dates: a.available_dates ?? null }))
    const byDay = staffByDay(days, pick('approved'))
    const waitDay = staffByDay(days, pick('applied'))
    const gaps = days.filter((d) => byDay[d] < j.headcount)
    if (!gaps.length) return []
    return [{ j, d: gaps[0], n: byDay[gaps[0]], wait: waitDay[gaps[0]], more: gaps.length - 1 }]
  })
  // 모자란 공고의 단톡방 모집 글 (공고 화면의 '문구 복사'와 같은 글 · 모집 중인 공고만)
  // ✏️ 정기 개선 2026-12-14 04:35: '|| dayShort.some(…)' 추가 (이날만 모자란 공고도 모집 글 복사 · 예전: short.some((j) => j.status === 'open') ? …)
  const shortOrigin = short.some((j) => j.status === 'open') || dayShort.some((x) => x.j.status === 'open') ? await siteOrigin() : ''
  const todayJobs = activeJobs.filter((j) => j.start_date <= today && j.end_date >= today)
  // ✏️ 정기 개선 2026-12-22 23:35 — 새로 추가: 역할 칩 설명 ('이 행사 역할 n개' · 이 회사 진행·예정 공고 안에서만 셈 · 공고 목록 칩과 같은 말)
  const roleTip = (j: JobWithAppStatus) => {
    const n = 1 + activeJobs.filter((o) => isSibling(j, o)).length
    return n >= 2 ? `이 행사 역할 ${n}개 · 역할마다 시간·급여·인원이 따로예요` : '역할마다 시간·급여·인원이 따로예요'
  }
  const workingBy: Record<string, number> = {}
  for (const w of working) workingBy[w.job_id] = (workingBy[w.job_id] ?? 0) + 1
  // 오늘 행사의 미출근: 오늘 근무하기로 한 확정자 중 출근 기록이 없는 사람 (시작 시각이 지난 행사만 표시)
  const todayIds = todayJobs.map((j) => j.id)
  // 기록 정정 요청을 받는 가장 이른 근무 날 (근무자 쪽과 같게 오늘 포함 FIX_DAYS일)
  const fixFrom = kstDate(new Date(Date.now() - (FIX_DAYS - 1) * 86_400_000))
  // ✏️ 정기 개선 2026-11-28 21:36: 사람마다 바뀐 근무 시간(sched_*)이 있으면 그 종료 시각으로 '종료 지남'을 봄
  // ✏️ 정기 개선 2026-12-29 19:35: clock_in? 더함 (출근한 뒤 근무 종료 버튼을 받았는지 · 예전: job_id·user_id·clock_out·sched_start·sched_end)
  type TodayAtt = { job_id: string; user_id: string; clock_in?: string | null; clock_out: string | null; sched_start: string | null; sched_end: string | null }
  const todayP = todayIds.length
    ? Promise.all([
        db()
          .from('applications')
          .select('job_id, user_id, available_dates').eq('company_id', admin.companyId)
          .in('job_id', todayIds)
          .eq('status', 'approved')
          .then((r) => must(r) as { job_id: string; user_id: string; available_dates: string[] | null }[]),
        // ✏️ 정기 개선 2026-11-28 21:36: 근무 종료를 눌렀는지(clock_out)·사람마다 바뀐 근무 시간도 함께 — 종료 시각이 지났는데 아직 근무 중인 사람을 오늘 행사 카드에
        db()
          .from('attendance')
          .select('job_id, user_id, clock_in, clock_out, sched_start, sched_end').eq('company_id', admin.companyId) // ✏️ 정기 개선 2026-12-29 19:35: clock_in도 읽음
          .in('job_id', todayIds)
          .eq('work_date', today)
          .then((r) => must(r) as TodayAtt[]),
      ])
    : Promise.resolve([[], []] as [{ job_id: string; user_id: string; available_dates: string[] | null }[], TodayAtt[]])
  // ✏️ 정기 개선 2026-12-13 18:35 — 새로 추가: 오늘 아파서·다쳐서·개인 사정으로 쉬는 사람 · 먼저 귀가한 사람 (이 회사 · 오늘 행사만 · 읽기에 실패하면 줄 없음)
  type SickBy = Awaited<ReturnType<typeof sickToday>>
  const sickP: Promise<SickBy> = todayIds.length ? sickToday(admin.companyId, todayIds, today).catch(() => ({}) as SickBy) : Promise.resolve({} as SickBy)
  const started = (j: JobWithAppStatus) => dayStart(j, today) <= new Date() // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: kstAt(today, j.start_time))

  const group0 = <T,>(rows: T[], keyOf: (r: T) => string) => {
    const m = new Map<string, T[]>()
    for (const r of rows) m.set(keyOf(r), [...(m.get(keyOf(r)) ?? []), r])
    return [...m.values()]
  }
  // 확인할 일: 공고마다 흩어진 '답을 기다리는 일'을 한곳에 (공고·날짜별로 묶어 바로 그 화면으로)
  const titleOf = new Map(activeJobs.map((j) => [j.id, j.title]))
  const outsideJobs = activeJobs.filter((j) => j.contract_method !== 'app' && j.start_date <= soon)
  // 오늘·내일 근무하는데 앱 서류(근로계약서 등)에 아직 서명 안 한 확정자
  // (오늘: 서명 전이면 근무 시작이 막히고 근로계약서는 일하기 전에 줘야 해서 가장 먼저 · 내일: 현장에서 막히지 않게 하루 전에)
  const appSign = (j: JobWithAppStatus) => j.contract_method !== 'paper' && j.contract_method !== 'external'
  const covers = (j: JobWithAppStatus, d: string) => j.start_date <= d && j.end_date >= d
  const signJobs = activeJobs.filter((j) => appSign(j) && (covers(j, today) || covers(j, tomorrow)))
  // 내일 시작하는 공고: 근무자가 '내일 갈게요'를 누른 수 (공고 카드에 한 마디 — 공고마다 들어가 보지 않아도 되게). 아래 조회들과 함께 기다림
  const startTomorrow = activeJobs.filter((j) => j.start_date === tomorrow && (counts[j.id] ?? 0) > 0)
  const comingP: Promise<Map<string, number>> = startTomorrow.length
    ? Promise.resolve(
        db()
          .from('messages')
          .select('thread_user_id, job_id, body')
          .eq('company_id', admin.companyId)
          .in('job_id', startTomorrow.map((j) => j.id))
          .eq('from_admin', false)
          .like('body', `${SIGNAL.coming}%`)
          .limit(1000),
      ).then(
        (r) => {
          const by = new Map<string, Set<string>>()
          for (const m of (r.data ?? []) as { thread_user_id: string; job_id: string; body: string }[]) {
            if (!isComing(m.body, tomorrow)) continue
            by.set(m.job_id, (by.get(m.job_id) ?? new Set()).add(m.thread_user_id))
          }
          return new Map([...by].map(([id, set]) => [id, set.size]))
        },
        () => new Map<string, number>(),
      )
    : Promise.resolve(new Map<string, number>())
  // 끝난 행사(지난 30일)인데 결과를 못 들은 대기 지원자: 공고마다 한 줄 + 바로 '미선발 알림'
  // (끝난 행사는 위 '확정 대기'에 안 나와 잊기 쉬움 → 지원자는 계속 기다리거나 '확정됐나요?' 문의 · 보류한 사람은 빼고)
  const lapsedP = lapsedWaiting(admin.companyId, today).catch(() => [] as { id: string; title: string; n: number }[])
  // 오늘·내일 근무가 있는 공고: 마지막 공지를 아직 안 읽은 확정자 (현장 전에 놓치지 않게 — 누르면 공고의 공지 칸이 펼쳐진 채로)
  const noticeJobs = activeJobs.filter((j) => j.start_date <= tomorrow && j.end_date >= today && (counts[j.id] ?? 0) > 0).slice(0, 8)
  const noticeUnreadP: Promise<{ id: string; title: string; n: number }[]> = noticeJobs.length
    ? Promise.all([
        db()
          .from('applications')
          .select('job_id, user_id')
          .eq('company_id', admin.companyId)
          .in('job_id', noticeJobs.map((j) => j.id))
          .eq('status', 'approved')
          .then((r) => new Set(((r.data ?? []) as { job_id: string; user_id: string }[]).map((a) => `${a.job_id}|${a.user_id}`))),
        Promise.all(noticeJobs.map((j) => lastNudge(admin.companyId, j.id, '📢 공지').catch(() => null))),
      ]).then(
        ([ok, lasts]) =>
          noticeJobs
            .map((j, i) => ({ id: j.id, title: j.title, n: (lasts[i]?.to ?? []).filter((t) => !t.read && ok.has(`${j.id}|${t.uid}`)).length }))
            .filter((x) => x.n > 0),
        () => [],
      )
    : Promise.resolve([])
  noticeUnreadP.catch(() => {})
  // ✏️ 정기 개선 2027-01-01 21:35: 내일 첫 근무인데 확정자에게 '📢 공지'를 한 번도 안 보낸 공고 — 새로 추가
  //   (집결·복장·준비물 안내 없이 현장에 오는 일 줄이기 · 이 회사 문의함·이 공고 것만 (company_id·job_id) · 확정자 있는 공고만
  //    · 조회 실패면 줄 없음 (안 보낸 걸로 잘못 알리지 않게) · 누르면 공고 공지 칸이 펼쳐지고 '📋 공고 내용 넣기'가 반짝)
  const noticeNoneP: Promise<{ id: string; title: string; n: number }[]> = startTomorrow.length
    ? Promise.resolve(
        db()
          .from('messages')
          .select('job_id')
          .eq('company_id', admin.companyId)
          .in('job_id', startTomorrow.map((j) => j.id))
          .eq('from_admin', true)
          .like('body', '📢 공지%')
          .limit(1000),
      ).then(
        (r) => {
          if (r.error) return []
          const sent = new Set(((r.data ?? []) as { job_id: string }[]).map((m) => m.job_id))
          return startTomorrow.filter((j) => !sent.has(j.id)).map((j) => ({ id: j.id, title: j.title, n: counts[j.id] ?? 0 }))
        },
        () => [],
      )
    : Promise.resolve([])
  noticeNoneP.catch(() => {})
  // ✏️ 정기 개선 2026-12-10 21:35: 오늘·내일 근무가 있는 공고를 고쳐 보낸 마지막 '🔔 일정 변경'을 아직 안 읽은 확정자 — 새로 추가
  //   (바뀐 장소·시간을 모른 채 현장에 오지 않게 · 누르면 공고 화면 '일정 변경 확인' 칸으로 · 이 회사 문의함·이 공고 것만 (lastNudge가 company_id·job_id로 좁힘)
  //    · 지금 확정자만 셈 · 근무가 다 끝난 날은 빼고 · 오늘 근무가 이미 끝났으면 내일 근무로 · 못 읽으면 줄 없음)
  const changeJobs = noticeJobs.filter((j) => !workOver(j, j.end_date))
  const changeUnreadP: Promise<{ id: string; title: string; n: number; today: boolean }[]> = changeJobs.length
    ? Promise.all([
        db()
          .from('applications')
          .select('job_id, user_id')
          .eq('company_id', admin.companyId)
          .in('job_id', changeJobs.map((j) => j.id))
          .eq('status', 'approved')
          .then((r) => new Set(((r.data ?? []) as { job_id: string; user_id: string }[]).map((a) => `${a.job_id}|${a.user_id}`))),
        Promise.all(changeJobs.map((j) => lastNudge(admin.companyId, j.id, SIGNAL.change).catch(() => null))),
      ]).then(
        ([ok, lasts]) =>
          changeJobs
            .map((j, i) => {
              const todayLive = covers(j, today) && !workOver(j, today)
              return { id: j.id, title: j.title, today: todayLive, day: todayLive || covers(j, tomorrow), n: (lasts[i]?.to ?? []).filter((t) => !t.read && ok.has(`${j.id}|${t.uid}`)).length }
            })
            .filter((x) => x.day && x.n > 0)
            .map(({ id, title, n, today }) => ({ id, title, n, today })),
        () => [],
      )
    : Promise.resolve([])
  changeUnreadP.catch(() => {})
  // ✏️ 정기 개선 2026-12-30 05:35 — 새로 추가: 앞으로 7일 안 이 회사 확정자가 내가 함께 맡은 다른 회사에서도 같은 시간에 '확정'됐으면 '확인할 일'에 한 줄
  //   (지원자 탭 '⚠ 둘째 확정과 겹침'과 같은 계산 · 이 회사에서 먼저 확정한 뒤 다른 회사가 나중에 확정하면 이 회사 관리자는 몰랐던 빈틈)
  //   회사는 내가 소속된 다른 회사만 (최고 관리자로 둘러보는 중이면 조회 안 함 · 이 회사만 맡은 관리자도 조회 안 함) · 알려 주기만 함 (확정·서버 규칙은 그대로)
  //   공고마다 겹치는 사람 수만 셈 (이름·전화·다른 회사 공고 제목은 안 가져옴) · 근무가 다 끝난 공고는 빼고 · 못 읽으면 줄 없음
  const roleNow = admin.companies.find((c) => c.id === admin.companyId)?.role
  const dblCos = roleNow && roleNow !== 'super' ? admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super') : []
  const dblUntil = kstDate(new Date(Date.now() + 6 * 86_400_000))
  const dblJobs = activeJobs.filter((j) => j.start_date <= dblUntil && (counts[j.id] ?? 0) > 0 && !workOver(j, j.end_date)).slice(0, 20)
  const sibDblP: Promise<{ id: string; title: string; n: number; s: number; app: string }[]> =
    dblCos.length && dblJobs.length
      ? Promise.resolve(
          db()
            .from('applications')
            .select('id, job_id, user_id, available_dates')
            .eq('company_id', admin.companyId)
            .in('job_id', dblJobs.map((j) => j.id))
            .eq('status', 'approved'),
        )
          .then(async (r) => {
            if (r.error) return []
            const mine = (r.data ?? []) as { id: string; job_id: string; user_id: string; available_dates: string[] | null }[]
            const uids = [...new Set(mine.map((a) => a.user_id))]
            if (!uids.length) return []
            const rows = await allByIds<{
              user_id: string
              company_id: string
              status: string
              available_dates: string[] | null
              job: Pick<Job, 'id' | 'company_id' | 'status' | 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'day_times' | 'conditions'> | null
            }>(uids, (part, a, b) =>
              db()
                .from('applications')
                .select('id, user_id, company_id, status, available_dates, job:jobs(id, company_id, status, start_date, end_date, start_time, end_time, day_times, conditions)')
                .in('company_id', dblCos.map((c) => c.id))
                .in('user_id', part)
                .eq('status', 'approved')
                .order('id')
                .range(a, b),
            )
            const now = Date.now()
            const edge = Date.parse(`${dblUntil}T00:00:00+09:00`) + 86_400_000
            const byJob = new Map<string, { users: Set<string>; s: number; app: string }>()
            for (const a of mine) {
              const j = dblJobs.find((x) => x.id === a.job_id)
              if (!j) continue
              let first = Infinity
              for (const o of rows) {
                const oj = o.job
                // 한 번 더 확인: 같은 사람 · 확정 · 내가 소속된 다른 회사 · 공고도 같은 회사 · 모집 중/마감 · 안 끝남
                if (o.user_id !== a.user_id || o.status !== 'approved' || !oj || oj.company_id !== o.company_id) continue
                if (!dblCos.some((c) => c.id === o.company_id) || !['open', 'closed'].includes(oj.status) || oj.end_date < today) continue
                for (const w of overlapAll({ ...j, dates: a.available_dates }, { ...oj, dates: o.available_dates }, now)) if (w.a[0] < edge) first = Math.min(first, w.a[0])
              }
              if (first === Infinity) continue
              const g = byJob.get(j.id) ?? { users: new Set<string>(), s: first, app: a.id }
              g.users.add(a.user_id)
              if (first < g.s) Object.assign(g, { s: first, app: a.id })
              byJob.set(j.id, g)
            }
            return [...byJob]
              .map(([id, g]) => ({ id, title: dblJobs.find((x) => x.id === id)?.title ?? '', n: g.users.size, s: g.s, app: g.app }))
              .sort((x, y) => x.s - y.s)
          })
          .then(
            (v) => v,
            () => [],
          )
      : Promise.resolve([])
  sibDblP.catch(() => {})
  // ✏️ 정기 개선 2026-12-09 17:35: 진행·예정 공고가 앱으로 받는 계약서(근로·용역) 서식에 꼭 넣을 칸(기간·시간·휴게·임금·지급일·장소·업무 / 용역: 기간·업무·대금·지급일)이 빠졌으면 '확인할 일'에 서식마다 한 줄 — 새로 추가
  //   (공고 서류 탭 '서식에 … 칸이 없어요'와 같은 기준 · 이 회사 서식만 · 근무가 다 끝난 공고·마감했는데 확정자 없는 공고는 빼고 · 서식 글은 화면으로 보내지 않고 빠진 칸 이름만 · 못 읽으면 줄 없음)
  const gapJobs = activeJobs.filter((j) => (j.required_docs?.length ?? 0) > 0 && !workOver(j, j.end_date) && (j.status === 'open' || (counts[j.id] ?? 0) > 0))
  const tplGapP: Promise<{ id: string; title: string; kind: string; missing: string[]; jobs: JobWithAppStatus[] }[]> = gapJobs.length
    ? Promise.resolve(
        db()
          .from('doc_templates')
          .select('id, title, kind, body')
          .eq('company_id', admin.companyId)
          .in('id', [...new Set(gapJobs.flatMap((j) => j.required_docs))])
          .in('kind', ['contract', 'service']),
      ).then(
        (r) =>
          ((r.data ?? []) as { id: string; title: string; kind: string; body: string | null }[])
            .map((t) => ({
              id: t.id,
              title: t.title,
              kind: t.kind,
              missing: templateNeeds(t.kind as DocKind, t.body ?? '').missing.map((m) => m.label),
              // 근로계약서를 종이·다른 서비스로 받는 공고는 앱 서식을 쓰지 않음 (공고 화면과 같은 기준)
              jobs: gapJobs.filter((j) => j.required_docs.includes(t.id) && (j.contract_method === 'app' || t.kind !== 'contract')),
            }))
            .filter((t) => t.missing.length > 0 && t.jobs.length > 0),
        () => [],
      )
    : Promise.resolve([])
  tplGapP.catch(() => {})
  // 오늘 출근 현황과 확인할 일 조회를 한꺼번에
  todayP.catch(() => {})
  const [[todayApps, todayAtts], [otAsk, shiftWait, openOld, fieldMsgs, outsideApps, unsignedBy, fixMsgs, unpaid]] = await Promise.all([todayP, Promise.all([
    // 근무자가 계약 시간 이후 근무를 확인해 달라고 한 것
    db()
      .from('attendance')
      // ✏️ 정기 개선 2026-12-15 02:35: user_id · ot_minutes 추가 (할 일 줄에 '누가 · 계약 후 몇 분' + 한 사람이면 그 사람 연장 칸으로) · 예전: .select('job_id, work_date, job:jobs(title)') · …as { job_id; work_date; job }[]
      .select('job_id, work_date, user_id, ot_minutes, job:jobs(title)').eq('company_id', admin.companyId)
      .eq('ot_status', 'pending')
      .eq('ot_by', 'worker')
      .eq('paid', false)
      .limit(200)
      .then((r) => must(r) as unknown as { job_id: string; work_date: string; user_id: string; ot_minutes: number | null; job: { title: string } | null }[]),
    // 근무시간 변경에 아직 답하지 않은 근무자
    db()
      .from('shift_changes')
      // ✏️ 사용자 요청 2026-12-12: user_id도 읽어 사람 수로 셈 (예전: 'job_id, work_date, status' · 요청 수로 세어 두 번 보낸 사람이 2명으로)
      // ✏️ 사용자 요청 2026-12-12 "일정변경이 된거면 종료를 안누름이 아니라 변경동의": start_time·end_time·created_at도 (오늘 카드에서 변경 동의 기다리는 사람을 가려냄) · 예전: 'job_id, user_id, work_date, status'
      .select('job_id, user_id, work_date, status, start_time, end_time, created_at').eq('company_id', admin.companyId)
      .eq('status', 'pending')
      .limit(500)
      .then((r) => (must(r) as { job_id: string; user_id: string; work_date: string | null; status: string; start_time: string; end_time: string; created_at: string }[]).filter((c) => c.status === 'pending')),
    // 지난 날짜인데 근무 종료를 안 누른 기록
    db()
      .from('attendance')
      .select('job_id, work_date, clock_out, job:jobs(title)').eq('company_id', admin.companyId)
      .is('clock_out', null)
      .lt('work_date', today)
      .limit(200)
      .then((r) =>
        (must(r) as unknown as { job_id: string; work_date: string; clock_out: string | null; job: { title: string } | null }[]).filter(
          (a) => !a.clock_out && a.work_date < today,
        ),
      ),
    // 오늘 현장 위치 확인이 안 돼 출근 확인을 요청한 근무자
    todayIds.length
      ? db()
          .from('messages')
          .select('thread_user_id, job_id, body, created_at').eq('company_id', admin.companyId)
          .in('job_id', todayIds)
          .eq('from_admin', false)
          .gte('created_at', kstAt(today, '00:00').toISOString())
          .limit(300)
          .then((r) =>
            (must(r) as { thread_user_id: string; job_id: string; body: string; created_at: string }[]).filter(
              // 늦어요(late)도 함께 — 오늘 행사 카드 미출근 전화 칩에 'HH:MM 도착' 표시 (정기 개선 2026-11-26 15:35)
              (m) => kstDate(m.created_at) === today && ['arrive', 'late'].includes(signalOf(m.body) ?? ''),
            ),
          )
      : [],
    // 곧 시작하는(진행 중 포함) 종이·외부 계약서 공고의 확정자 중 아직 계약서를 안 받은 사람
    outsideJobs.length
      ? db()
          .from('applications')
          .select('job_id, contract_received_at').eq('company_id', admin.companyId)
          .in('job_id', outsideJobs.map((j) => j.id))
          .eq('status', 'approved')
          .then((r) => (must(r) as { job_id: string; contract_received_at: string | null }[]).filter((a) => !a.contract_received_at))
      : [],
    signJobs.length
      ? Promise.all([
          db()
            .from('applications')
            .select('job_id, user_id, available_dates').eq('company_id', admin.companyId)
            .in('job_id', signJobs.map((j) => j.id))
            .eq('status', 'approved')
            .then((r) => must(r) as { job_id: string; user_id: string; available_dates: string[] | null }[]),
          // 서명 대기 + 서명함 (서류가 아직 없는 확정자도 가리려고 — 근로계약서는 모집 마감 후 · 사용자 요청 2026-11-24)
          db()
            .from('signed_docs')
            .select('job_id, user_id, status').eq('company_id', admin.companyId)
            .in('job_id', signJobs.map((j) => j.id))
            .in('status', ['pending', 'signed'])
            .then((r) => (must(r) as { job_id: string; user_id: string; status: string }[]).filter((d) => d.status === 'pending' || d.status === 'signed')),
        ]).then(([apps, docs]) => {
          const pending = new Set(docs.filter((d) => d.status === 'pending').map((d) => `${d.job_id}|${d.user_id}`))
          const hasDoc = new Set(docs.map((d) => `${d.job_id}|${d.user_id}`))
          const jobOf = new Map(signJobs.map((j) => [j.id, j]))
          const works = (a: { job_id: string; available_dates: string[] | null }, d: string) =>
            !!jobOf.get(a.job_id) && covers(jobOf.get(a.job_id)!, d) && (!a.available_dates || a.available_dates.includes(d))
          const unsigned = apps.filter((a) => pending.has(`${a.job_id}|${a.user_id}`))
          // 오늘 근무하는 사람은 '오늘'에만 (여러 날 행사에서 같은 사람이 두 줄에 겹치지 않게)
          const todayRows = unsigned.filter((a) => works(a, today))
          // 오늘·내일 근무인데 서류가 아직 안 간 확정자 (모집 중이라 아직 안 보냄 · 저녁 작업이 놓침) — 서류 탭에서 바로 보내게 (정기 개선 2026-11-24 22:36)
          const nodoc = apps.filter((a) => (jobOf.get(a.job_id)?.required_docs?.length ?? 0) > 0 && !hasDoc.has(`${a.job_id}|${a.user_id}`) && (works(a, today) || works(a, tomorrow)))
          return { today: todayRows, tomorrow: unsigned.filter((a) => !todayRows.includes(a) && works(a, tomorrow)), nodoc }
        })
      : { today: [], tomorrow: [], nodoc: [] },
    // 최근 며칠 근무에 대한 기록 정정 요청과 그 답 (답하지 않은 것만 셈 · 지난 근무를 다음 날 요청할 수 있어서 며칠 치)
    db()
      .from('messages')
      .select('thread_user_id, job_id, body, created_at, from_admin').eq('company_id', admin.companyId)
      .not('job_id', 'is', null)
      .like('body', '%기록 정정%')
      .gte('created_at', kstAt(fixFrom, '00:00').toISOString())
      .order('created_at', { ascending: false })
      .limit(500)
      .then((r) =>
        (must(r) as { thread_user_id: string; job_id: string; body: string; created_at: string; from_admin: boolean }[]).filter((m) =>
          ['fix', 'fixDone', 'fixNo'].includes(signalOf(m.body) ?? ''),
        ),
      ),
    // 끝난 행사인데 아직 '지급 완료'로 처리하지 않은 근무자 (급여 지급을 빠뜨리지 않게)
    unpaidByJob(admin.companyId, today),
  ])])
  const comingBy = await comingP
  // ✏️ 정기 개선 2026-12-09 17:35: tplGaps 추가 · 예전: const [lapsedJobs, noticeUnread] = await Promise.all([lapsedP, noticeUnreadP])
  // ✏️ 정기 개선 2026-12-10 21:35: changeUnread 추가 · 예전: const [lapsedJobs, noticeUnread, tplGaps] = await Promise.all([lapsedP, noticeUnreadP, tplGapP])
  // ✏️ 정기 개선 2026-12-30 05:35: 위 sibDblP(다른 회사 확정과 겹침)도 함께 기다림 (예전: const [lapsedJobs, noticeUnread, tplGaps, changeUnread] = await Promise.all([lapsedP, noticeUnreadP, tplGapP, changeUnreadP]))
  // ✏️ 정기 개선 2027-01-01 21:35: 위 noticeNoneP(내일 근무 · 공지 안 보냄)도 함께 기다림 (예전: const [lapsedJobs, noticeUnread, tplGaps, changeUnread, sibDbl] = await Promise.all([lapsedP, noticeUnreadP, tplGapP, changeUnreadP, sibDblP]))
  const [lapsedJobs, noticeUnread, tplGaps, changeUnread, sibDbl, noticeNone] = await Promise.all([lapsedP, noticeUnreadP, tplGapP, changeUnreadP, sibDblP, noticeNoneP])
  const arrived = new Set(todayAtts.map((a) => `${a.job_id}|${a.user_id}`))
  const arriveMsgs = fieldMsgs.filter((m) => signalOf(m.body) === 'arrive')
  // 오늘 '늦어요'(도착 예정 시각) · '현장인데 위치 확인이 안 돼요'를 보낸 사람: 가장 최근 것 하나 (이 회사 · 오늘 행사 문의함에서만)
  // 미출근 전화 칩에 짧게 표시하고, '근무 시작 버튼'은 이 사람들을 빼고 보냄 (서버 nudgeWorkers와 같은 기준) — 정기 개선 2026-11-26 15:35
  const toldOf = new Map<string, { kind: 'late' | 'arrive'; eta: string | null }>()
  for (const m of [...fieldMsgs].sort((x, y) => y.created_at.localeCompare(x.created_at))) {
    const key = `${m.job_id}|${m.thread_user_id}`
    if (toldOf.has(key)) continue
    const kind = signalOf(m.body) === 'late' ? 'late' : 'arrive'
    toldOf.set(key, { kind, eta: kind === 'late' ? (parseLate(m.body)?.eta ?? null) : null })
  }
  const absentBy: Record<string, number> = {}
  const absentIds: Record<string, string[]> = {}
  for (const a of todayApps) {
    if (a.available_dates && !a.available_dates.includes(today)) continue
    if (!arrived.has(`${a.job_id}|${a.user_id}`)) {
      absentBy[a.job_id] = (absentBy[a.job_id] ?? 0) + 1
      ;(absentIds[a.job_id] ??= []).push(a.user_id)
    }
  }
  // 아직 아무 말 없는 사람을 앞에 (전화할 사람 먼저) · 늦는다고 알렸거나 현장 도착 확인을 요청한 사람은 뒤로
  for (const id of Object.keys(absentIds)) absentIds[id].sort((x, y) => Number(toldOf.has(`${id}|${x}`)) - Number(toldOf.has(`${id}|${y}`)))
  // '근무 시작 버튼'을 받을 사람 수 (늦어요·출근 확인 요청을 보낸 사람은 서버에서 빼므로 확인 문구도 같은 수로)
  const nudgeN = (jobId: string) => (absentIds[jobId] ?? []).filter((u) => !toldOf.has(`${jobId}|${u}`)).length
  // 시작했는데(근무 시간 안) 아직 출근 기록이 없는 사람: 이름·번호 (대시보드에서 바로 전화 · 공고당 3명까지)
  const callJobs = todayJobs.filter((j) => started(j) && !workOver(j, today) && (absentIds[j.id]?.length ?? 0) > 0)
  // ✏️ 정기 개선 2026-11-28 21:36: 오늘 종료 시각이 지났는데 아직 '근무 종료'를 안 누른 사람 (이 회사 · 오늘 행사 · 오늘 기록만)
  // 오늘 행사 카드에서 이름을 눌러 바로 전화 · 앱으로 '근무 종료' 버튼을 한 번에 (출퇴근 탭 '근무 종료 버튼'과 같은 알림 · 받을 사람은 서버에서 다시 셈)
  const overIds: Record<string, string[]> = {}
  const overEnds: Record<string, Set<string>> = {}
  // '보낼까요?' 숫자는 서버가 실제로 보내는 사람 수와 같게 (그 공고 오늘 근무 종료를 안 누른 모든 사람)
  const openToday: Record<string, number> = {}
  // ✏️ 사용자 요청 2026-12-12: 지금 시간으로는 끝났지만 더 늦게 끝나는 근무시간 변경에 답을 기다리는 사람 (공고마다 · 바뀐 종료 시각) — 새로 추가
  const waitIds: Record<string, string[]> = {}
  const waitEnds: Record<string, Set<string>> = {}
  // ✏️ 정기 개선 2026-12-29 19:35 — 새로 추가: '행사 끝날 때까지' 공고에서 예정 종료가 지났지만 아직 재촉하지 않을 사람 (근무자 화면과 같은 기준 · lib/endOpen endOpenCalm)
  //   예정 종료 3시간 안 · 출근한 뒤 '근무 종료 확인'을 안 받음 → 빨간 '종료 안 누름'·확인할 일 줄 대신 카드에 '행사 진행 중 · 끝나면 근무 종료 버튼' 한 줄
  //   그런 공고가 없으면 읽지 않음 · 버튼 기록을 못 읽으면 예전처럼 모두 '종료 안 누름'
  const calmIds: Record<string, string[]> = {}
  const eoToday = todayJobs.filter((j) => isEndOpen(j)).map((j) => j.id)
  const outAsked = eoToday.length ? await outAskedPairs(admin.companyId, eoToday).catch(() => null) : null
  for (const a of todayAtts) {
    const j = todayJobs.find((t) => t.id === a.job_id)
    if (!j || a.clock_out) continue
    openToday[a.job_id] = (openToday[a.job_id] ?? 0) + 1
    const sh = shiftOf(j, a)
    if (!workOver(sh, today)) continue
    // ✏️ 사용자 요청 2026-12-12 "관리자가 일정변경이 된거면 종료를 안누름이 아니라 변경동의가 나와야지": 더 늦게 끝나는 변경 요청에 답을 기다리는 사람은 '변경 동의 기다림'으로 따로 (바뀐 시간도 끝났으면 예전처럼 종료 안 누름)
    const ask = waitingAsk(shiftWait, a.job_id, a.user_id, today)
    if (ask) {
      ;(waitIds[a.job_id] ??= []).push(a.user_id)
      ;(waitEnds[a.job_id] ??= new Set()).add(hhmm(ask.end_time))
      continue
    }
    // ✏️ 정기 개선 2026-12-29 19:35 (새로 더함): '행사 끝날 때까지' 공고 · 예정 종료 3시간 안 · 출근한 뒤 버튼 안 받음 → 따로 (위 calmIds)
    if (outAsked) {
      const at = outAsked.get(`${a.job_id}|${a.user_id}`)
      if (endOpenCalm(j, scheduledEnd(sh, today).getTime(), !!at && (!a.clock_in || at > a.clock_in))) {
        ;(calmIds[a.job_id] ??= []).push(a.user_id)
        continue
      }
    }
    ;(overIds[a.job_id] ??= []).push(a.user_id)
    ;(overEnds[a.job_id] ??= new Set()).add(hhmm(sh.end_time))
  }
  const overJobs = todayJobs.filter((j) => (overIds[j.id]?.length ?? 0) > 0)
  // 종료 시각이 모두 같으면 'HH:MM 지남' (사람마다 다르면 시각 없이)
  const overEnd = (jobId: string) => (overEnds[jobId]?.size === 1 ? [...overEnds[jobId]][0] : null)
  // ✏️ 사용자 요청 2026-12-12: 변경 동의 기다리는 사람이 있는 오늘 행사 · 바뀐 종료 시각이 모두 같으면 'HH:MM으로' — 새로 추가
  const waitJobs = todayJobs.filter((j) => (waitIds[j.id]?.length ?? 0) > 0)
  const waitEnd = (jobId: string) => (waitEnds[jobId]?.size === 1 ? [...waitEnds[jobId]][0] : null)
  // ✏️ 사용자 요청 2026-12-12: 변경 동의 기다리는 사람 이름·번호도 함께 읽음 · 예전: [...absent 3명, ...over 3명]
  const callIds = [...new Set([...callJobs.flatMap((j) => absentIds[j.id].slice(0, 3)), ...overJobs.flatMap((j) => overIds[j.id].slice(0, 3)), ...waitJobs.flatMap((j) => waitIds[j.id].slice(0, 3))])]
  // ✏️ 정기 개선 2026-12-24 08:35 — 새로 추가: 미출근 전화 칩에 '다른 곳 근무 중' (출퇴근 탭 '🏃 지금 다른 곳에서 근무 중'과 같은 기준)
  //   칩에 보이는 사람(공고마다 앞 3명)만 · 지금 이 회사 다른 공고, 또는 내가 소속된 다른 회사(최고 관리자로 둘러보는 회사는 아님)에서 근무 종료를 안 누른 채 근무 중
  //   종료를 안 누른 채 남은 옛 기록이 '지금 근무 중'으로 보이지 않게 시작한 지 16시간 안만 · 보여 주기만 함 ('근무 시작 버튼' 받을 사람·출근 처리 규칙은 그대로)
  const liveElseP = liveElseOf(
    callJobs.map((j) => ({ jobId: j.id, ids: absentIds[j.id].slice(0, 3) })),
    admin.companyId,
    admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').map((c) => ({ id: c.id, name: c.name })),
    today,
  ).catch(() => new Map<string, { co: string | null; title: string; at: number }>())
  // 이름·번호 + 오늘 '근무 시작 버튼'을 마지막으로 보낸 때 (이 회사 · 그 공고 문의함에서만 · 정기 개선 2026-11-26 09:35)
  const [callRows, nudgedRows, overNudgedRows] = await Promise.all([
    callIds.length
      ? db()
          .from('users')
          .select('id, name, phone')
          .in('id', callIds)
          .then((r) => (r.data ?? []) as { id: string; name: string; phone: string | null }[])
      : Promise.resolve([] as { id: string; name: string; phone: string | null }[]),
    Promise.all(callJobs.map((j) => lastNudgeAt(admin.companyId, j.id, '⏰ 출근 확인').then((at) => [j.id, at] as const).catch(() => [j.id, null] as const))),
    // ✏️ 정기 개선 2026-11-28 21:36: 오늘 '근무 종료 버튼'을 마지막으로 보낸 때 (같은 머리말 · 이 회사 · 그 공고 문의함에서만)
    // ✏️ 정기 개선 2026-11-29 02:36: 받은 사람·읽었는지도 함께 (lastNudge · '✓ HH:MM 근무 종료 버튼 보냄 · 읽음 n/m')
    Promise.all(overJobs.map((j) => lastNudge(admin.companyId, j.id, OUT_ASK_HEAD).then((x) => [j.id, x?.at ?? null, x?.to ?? []] as const).catch(() => [j.id, null, []] as const))),
  ])
  const callUsers = new Map(callRows.map((u) => [u.id, u]))
  const liveElse = await liveElseP // ✏️ 정기 개선 2026-12-24 08:35: 위 이름·번호 조회와 함께 이미 출발해 있음 (예전: 없음)
  // ✏️ 정기 개선 2026-12-13 18:35 — 새로 추가: 오늘 행사 카드의 '오늘 쉼 · 먼저 귀가' 줄 (쉬는 날로 바꾼 뒤 다시 오늘을 근무일로 넣은 사람은 빼서 출퇴근 탭과 같은 기준)
  const sickBy = await sickP
  const onRoster = new Set(todayApps.filter((a) => !a.available_dates || a.available_dates.includes(today)).map((a) => `${a.job_id}|${a.user_id}`))
  const sickOfJob = (jobId: string) => {
    const rest = (sickBy[jobId]?.rest ?? []).filter((p) => !onRoster.has(`${jobId}|${p.uid}`))
    const left = sickBy[jobId]?.left ?? []
    return { rest, left, all: [...rest.map((p) => ({ ...p, left: false })), ...left.map((p) => ({ ...p, left: true }))] }
  }
  // 오늘 보낸 것만 (어제 보낸 알림은 '보냄'으로 치지 않음)
  const nudgedAt = new Map(nudgedRows.filter(([, at]) => !!at && kstDate(at) === today).map(([id, at]) => [id, at as string]))
  const overNudgedAt = new Map(overNudgedRows.filter(([, at]) => !!at && kstDate(at) === today).map(([id, at]) => [id, at as string]))
  // ✏️ 정기 개선 2026-11-29 02:36: 그때 보낸 사람 중 읽은 사람 (오늘 보낸 것만)
  const overNudgedRead = new Map(overNudgedRows.filter(([, at]) => !!at && kstDate(at) === today).map(([id, , to]) => [id, { read: to.filter((t) => t.read).length, n: to.length }]))
  // 공고 · 사람 · 근무 날마다 아직 답하지 않은 요청
  const fixWait = group0(fixMsgs, (m) => `${m.job_id}|${m.thread_user_id}|${fixDateOf(m.body, m.created_at)}`)
    .map((g) => pendingFix(g, fixDateOf(g[0].body, g[0].created_at)))
    .filter((m) => m !== null)
  // notify: 줄 오른쪽에 바로 '미선발 알림' (끝난 행사의 대기 지원자 · 그 공고 id)
  // sub: 아래 작은 줄 (줄 글자가 잘려도 어떤 공고인지 보이게 공고 이름을 위로)
  // send: 줄 오른쪽에 바로 '보내기' (서류가 아직 안 간 확정자에게 서명 서류 · 그 공고 id)
  // ✏️ 정기 개선 2026-12-15 02:35: otWho 추가 — 연장 근무 확인 요청 줄 아래 '이름 (외 n명) · (최대) +n분' (예전: … ask?: { name; line; at } })
  // ✏️ 정기 개선 2026-12-15 06:35: arriveWho 추가 — 출근 확인 요청 줄 아래 '이름 (외 n명) · HH:MM 도착' (예전: … otWho?: { name; more; min } })
  type Todo = { key: string; icon: IconName; text: string; n: number; href: string; tone: string; unit?: string; notify?: string; sub?: string; send?: string; ask?: { name: string; line: string; at: string }; otWho?: { name: string; more: number; min: number }; arriveWho?: { name: string; more: number; at: string; distance: number | null; far?: boolean } } // ✏️ 정기 개선 2026-12-16 06:35: arriveWho.far 더함
  const [vpays, vreqs, vquotes, joinWait, jobsEver, appsEver, memberCount] = await vendorP
  // ✏️ 정기 개선 2026-12-03 13:36: 공고를 한 번도 안 올린 새 회사 — 내가 대표·관리자로 있는 다른 회사에 공고가 있으면 '시작하기'에서 바로 그 공고 가져오기로
  // 지금 회사에 소속일 때만 (최고 관리자 권한으로 들러 본 회사에는 내 회사 공고를 권하지 않음) · 새 공고 화면 '내 다른 회사 공고로 시작'과 같은 기준 (취소한 공고 빼고 · 최근 6개)
  // 새 회사일 때만 읽음 (다른 때는 조회 없음) · 공고 내용은 읽지 않고 어느 회사인지만 · 못 읽으면 안 보임
  const roleHere = admin.companies.find((c) => c.id === admin.companyId)?.role
  const importFrom = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
  const startImport =
    jobsEver === 0 && roleHere && roleHere !== 'super' && importFrom.length > 0
      ? await db()
          .from('jobs')
          .select('company_id, status')
          .in('company_id', importFrom.map((c) => c.id))
          .neq('status', 'cancelled')
          .order('created_at', { ascending: false })
          .limit(6)
          .then(
            (r) => {
              const rows = ((r.data ?? []) as { company_id: string; status: string }[]).filter((j) => j.status !== 'cancelled' && importFrom.some((c) => c.id === j.company_id))
              const names = [...new Set(rows.map((j) => j.company_id))].map((id) => importFrom.find((c) => c.id === id)!.name)
              return rows.length > 0 ? { n: rows.length, first: names[0], more: names.length - 1 } : null
            },
            () => null,
          )
      : null
  // ✏️ 정기 개선 2026-12-31 08:35 (새로 추가): '함께 일할 관리자 초대'가 남은 새 회사 — 내가 함께 맡은 다른 회사 관리자 중 이 회사엔 아직 없는 사람 (이름·수만)
  //   회사 설정 '내 다른 회사 관리자 · 문자로 초대'와 같은 기준 (대표만 · 최고 관리자 제외 · 내 소속 회사만 · 번호 없는 사람 제외) · 관리자가 나 혼자일 때만 읽음 · 못 읽으면 안 보임
  const startTeamP = isOwner && !admin.isSuper && memberCount <= 1 && importFrom.length > 0 ? sibAdminsToInvite(admin).catch(() => null) : Promise.resolve(null)
  const [reviews, otherTodo, myShift, joined, workedUnsignedAll] = await Promise.all([reviewsP, othersP, myShiftP, joinedP, workedUnsignedP])
  const startTeam = await startTeamP // ✏️ 정기 개선 2026-12-31 08:35 (새로 추가): 위 조회는 함께 돌고 여기서 받음
  // 새로 합류한 다른 회사는 할 일이 없어도 '다른 회사' 줄에 (누르면 그 회사로) — 정기 개선 2026-11-22 20:35
  const otherUnread = [
    ...otherTodo.map((c) => ({ ...c, joined: joined.includes(c.id) })),
    ...admin.companies
      .filter((c) => c.id !== admin.companyId && joined.includes(c.id) && !otherTodo.some((o) => o.id === c.id))
      // ✏️ 정기 개선 2026-12-11 00:35: change · changeToday: 0 추가 (예전: … absent: 0, overEnd: 0, joined: true)
      // ✏️ 정기 개선 2026-12-14 04:35: sick: 0 추가 (예전: … change: 0, changeToday: 0, joined: true)
      // ✏️ 정기 개선 2026-12-15 02:35: ot: 0 추가 (예전: … changeToday: 0, sick: 0, joined: true)
      // ✏️ 정기 개선 2026-12-15 06:35: arrive: 0 추가 (예전: … sick: 0, ot: 0, joined: true)
      // ✏️ 정기 개선 2026-12-20 00:35: vpay: 0, vpaySum: 0 추가 (예전: … ot: 0, arrive: 0, joined: true)
      // ✏️ 정기 개선 2026-12-26 08:35: meet: 0, meetToday: 0 추가 (예전: … vpay: 0, vpaySum: 0, joined: true)
      // ✏️ 정기 개선 2026-12-30 07:35: w27: 0 추가 (예전: … meet: 0, meetToday: 0, joined: true)
      // ✏️ 정기 개선 2026-12-31 12:35: hol: 0, holDate·holName: null 추가 (예전: … meetToday: 0, w27: 0, joined: true)
      // ✏️ 정기 개선 2027-01-02 00:35: notice: 0 추가 (예전: … holDate: null, holName: null, joined: true)
      .map((c) => ({ id: c.id, name: c.name, n: 0, waiting: 0, today: 0, tomorrow: 0, unsigned: 0, lapsed: 0, payLate: 0, join: 0, worked: 0, nodoc: 0, absent: 0, overEnd: 0, change: 0, changeToday: 0, sick: 0, ot: 0, arrive: 0, vpay: 0, vpaySum: 0, meet: 0, meetToday: 0, w27: 0, hol: 0, holDate: null as string | null, holName: null as string | null, notice: 0, joined: true })),
  ]
  // 지금 회사에 새로 합류했으면: 대표 관리자 이름 (관리자 목록에서 연락처를 보도록 · 못 읽으면 이름 없이)
  const joinedHere = joined.includes(admin.companyId)
  const ownerName = joinedHere
    ? await Promise.resolve(db()
        .from('company_members')
        .select('user_id')
        .eq('company_id', admin.companyId)
        .eq('role', 'owner')
        .limit(1)
        .then(async (r) => {
          const id = (r.data as { user_id: string }[] | null)?.[0]?.user_id
          if (r.error || !id) return null
          const u = await db().from('users').select('name').eq('id', id).maybeSingle()
          return (u.data as { name: string } | null)?.name ?? null
        }))
        .catch(() => null)
    : null
  const in3 = kstDate(new Date(Date.now() + 3 * 86_400_000))
  const payOverdue = vpays.filter((p) => !p.paid_at && p.due_date && p.due_date < today)
  const paySoon = vpays.filter((p) => !p.paid_at && p.due_date && p.due_date >= today && p.due_date <= in3)
  const paidNoInvoice = vpays.filter((p) => p.paid_at && !p.invoice_at)
  const quoteDue = vreqs.filter((r) => r.due_date && r.due_date <= today && vquotes.some((q) => q.request_id === r.id && q.amount != null))
  const vendorTodos: Todo[] = ([
    joinWait > 0 && { key: 'join', icon: 'users' as const, text: '관리자 가입 신청 · 승인해 주세요', n: joinWait, href: '/admin/settings#admins', tone: 'text-amber-700' },
    payOverdue.length > 0 && { key: 'vpay-overdue', icon: 'card' as const, text: '외주 대금 지급일 지남', n: payOverdue.length, href: '/admin/vendors?tab=pay', tone: 'text-rose-600', unit: '건' },
    paySoon.length > 0 && { key: 'vpay-soon', icon: 'card' as const, text: '외주 대금 3일 안 지급', n: paySoon.length, href: '/admin/vendors?tab=pay', tone: 'text-amber-700', unit: '건' },
    paidNoInvoice.length > 0 && { key: 'vpay-invoice', icon: 'receipt' as const, text: '지급했는데 세금계산서 안 받음', n: paidNoInvoice.length, href: '/admin/vendors?tab=pay&show=paid', tone: 'text-amber-700', unit: '건' },
    quoteDue.length > 0 && {
      key: 'quote-due',
      icon: 'file' as const,
      text: quoteDue.length === 1 ? `견적 마감 · 비교하고 선정 · ${quoteDue[0].title}` : '견적 마감 · 비교하고 선정',
      n: quoteDue.length,
      href: quoteDue.length === 1 ? `/admin/vendors/requests/${quoteDue[0].id}` : '/admin/vendors?tab=quotes',
      tone: 'text-brand-700',
      unit: '건',
    },
  ] as (Todo | false)[]).filter((t): t is Todo => !!t)
  const group = group0
  // ✏️ 정기 개선 2026-12-15 02:35 — 새로 추가: '연장 근무 확인 요청' 줄 아래에 보일 이름 (위 이 회사 출퇴근 기록(company_id)에서 나온 사람만 · 요청이 있을 때만 읽음 · 이름만 · 못 읽으면 이름 줄 없이 예전처럼)
  // ✏️ 정기 개선 2026-12-15 06:35: 오늘 '출근 확인 요청'을 보내고 아직 출근 처리 안 된 사람 (위 이 회사 오늘 행사 문의(company_id)에서만) — 이름도 같은 번에 읽음
  //   예전: otAsk.length > 0 ? … .in('id', [...new Set(otAsk.map((a) => a.user_id))].slice(0, 100))
  const arriveWait = arriveMsgs.filter((m) => !arrived.has(`${m.job_id}|${m.thread_user_id}`))
  const otNames = new Map<string, string>(
    otAsk.length > 0 || arriveWait.length > 0
      ? await db()
          .from('users')
          .select('id, name')
          .in('id', [...new Set([...otAsk.map((a) => a.user_id), ...arriveWait.map((m) => m.thread_user_id)])].slice(0, 100))
          .then(
            (r) => (r.error ? [] : ((r.data ?? []) as { id: string; name: string | null }[]).filter((u) => !!u.name).map((u) => [u.id, u.name as string] as [string, string])),
            () => [] as [string, string][],
          )
      : [],
  )
  const todos: Todo[] = [
    // 새 문의 (따로 띄우던 띠를 할 일 맨 위로)
    // ✏️ 정기 개선 2026-12-02 02:36: 가장 최근 안 읽은 문의 한 줄 (ask)
    ...(unreadChats > 0 ? [{ key: 'chat', icon: 'chat' as const, text: '새 문의 · 답장해 주세요', n: unreadChats, unit: '건', href: soleUnread ? `/admin/chat/${soleUnread}` : '/admin/chat', tone: 'text-rose-600', ask: (await lastAskP) ?? undefined }] : []),
    // 읽기만 하고 답하지 않은 문의 (문의 목록의 '답장 전'만 모아 보기로)
    ...(noReplyChats > 0 ? [{ key: 'noreply', icon: 'chat' as const, text: '읽고 아직 답하지 않은 문의', n: noReplyChats, unit: '건', href: noReply.only ? `/admin/chat/${noReply.only}` : '/admin/chat?noreply=1', tone: 'text-amber-700' }] : []),
    // 시작했는데 아직 안 온 확정자: 공고마다 한 줄 · 누르면 같은 화면 '오늘 진행 행사' 카드로 내려가 테두리가 한 번 (전화·근무 시작 버튼이 거기 있음)
    // 다른 회사 칩 '미출근 n'을 눌러 회사를 바꿨을 때도 맨 위에서 바로 보이게 — 정기 개선 2026-11-26 11:35
    ...callJobs.map((j) => ({
      key: `absent-${j.id}`,
      icon: 'phone' as const,
      text: `미출근 · ${j.title}`,
      n: absentIds[j.id].length,
      href: `#today-${j.id}`,
      tone: 'text-rose-600',
    })),
    // ✏️ 정기 개선 2026-11-28 21:36: 오늘 종료 시각이 지났는데 '근무 종료'를 안 누른 사람 — 누르면 오늘 행사 카드로 (전화·근무 종료 버튼이 거기)
    // (지난 날짜는 아래 '근무 종료 안 누름 · 공고 날짜' 줄이 출퇴근 탭으로 — 오늘은 아직 근무자가 직접 누를 수 있어서 카드로)
    ...overJobs.map((j) => ({
      key: `over-${j.id}`,
      icon: 'flag' as const,
      text: `근무 종료 안 누름 · ${j.title} 오늘`,
      n: overIds[j.id].length,
      href: `#today-${j.id}`,
      tone: 'text-rose-600',
    })),
    // ✏️ 정기 개선 2026-12-15 06:35: 줄 아래 '이름 (외 n명) · HH:MM 도착'(가장 먼저 온 사람) + 한 사람이면 출퇴근 탭 그 사람 줄로 바로 (#att-사람)
    //   예전: ...group(arriveMsgs.filter(…), …).map((g) => ({ key, icon: 'pin', text, n: new Set(…).size, href: `/admin/jobs/${g[0].job_id}?tab=att&date=${today}`, tone }))
    ...group(arriveWait, (m) => m.job_id).map((g) => {
      const people = [...new Set(g.map((m) => m.thread_user_id))]
      const first = [...g].sort((x, y) => x.created_at.localeCompare(y.created_at))[0]
      const firstName = otNames.get(first.thread_user_id)
      return {
        key: `arrive-${g[0].job_id}`,
        icon: 'pin' as const,
        text: `출근 확인 요청 · ${titleOf.get(g[0].job_id) ?? '공고'}`,
        n: people.length,
        // ✏️ 정기 개선 2026-12-15 09:35: 여러 명이면 출퇴근 탭 '출근 요청 n명 모두 처리' 칩으로 (#arrive-all) — 예전: 여러 명이면 # 없이 탭 맨 위
        href: `/admin/jobs/${g[0].job_id}?tab=att&date=${today}${people.length === 1 ? `#att-${people[0]}` : '#arrive-all'}`,
        tone: 'text-brand-700',
        // ✏️ 정기 개선 2026-12-16 06:35: far — 가장 먼저 온 사람이 행사장 반경 밖 2km 넘게 잡혔는지 (줄 끝 빨간 '약 12km' · 공고에 좌표가 있을 때만)
        //   예전: arriveWho: { name, more, at, distance }
        ...(firstName
          ? (() => {
              const j = activeJobs.find((x) => x.id === g[0].job_id)
              const distance = parseArriveDistance(first.body)
              const far = !!j && j.lat != null && j.lng != null && arriveFar(distance, j.gps_radius_m) === 'far'
              return { arriveWho: { name: firstName, more: people.length - 1, at: kstTime(new Date(first.created_at)), distance, far } }
            })()
          : {}),
      }
    }),
    // 공고 · 근무 날마다 한 줄 (지난 근무에 대한 요청이면 아래 작은 줄에 그날 · 누르면 그날 출퇴근 탭)
    ...group(fixWait, (m) => `${m.job_id}|${fixDateOf(m.body, m.created_at)}`).map((g) => {
      const day = fixDateOf(g[0].body, g[0].created_at)
      return {
        key: `fix-${g[0].job_id}-${day}`,
        icon: 'pen' as const,
        // 일찍 끝났지만 근로조건대로 인정해 달라는 요청은 '시간 인정 요청'으로
        text: `${g.every((m) => isFullTimeAsk(m.body)) ? '시간 인정 요청' : g.some((m) => isFullTimeAsk(m.body)) ? '정정·시간 인정 요청' : '기록 정정 요청'} · ${titleOf.get(g[0].job_id) ?? g[0].body.split('\n')[1]?.split(' · ')[0] ?? '공고'}`,
        n: g.length,
        href: `/admin/jobs/${g[0].job_id}?tab=att&date=${day}`,
        tone: 'text-violet-700',
        ...(day !== today ? { sub: `${fmtDate(day)} 근무` } : {}),
      }
    }),
    // ✏️ 정기 개선 2026-12-02 15:36: 오늘·내일 근무에 확정된 사람이 있는데 집결 장소가 비어 있는 공고 — 누르면 공고 고치기의 집결 칸으로
    //   (전날·당일 '어디로 가요?' 문의·전화 줄이기 · 공고 화면 '집결 장소가 아직 없어요'·목록 '집결 없음'과 같은 기준 · 숫자는 확정 인원 · 근무가 다 끝났으면 없음)
    // ✏️ 정기 개선 2026-12-26 08:35: 오늘 근무는 시작 시각 전까지만 — 이미 시작했으면(사람들이 모였거나 '미출근'으로 따로 보임) 급한 '오늘 근무'로 안 남김
    //   · 내일도 근무가 이어지면 '내일 근무'(주황)로 · 오늘로 끝나는 공고면 줄 없음 (공고 화면 '집결 장소가 아직 없어요'·목록 '집결 없음' 배지는 그대로)
    //   예전: .filter((j) => (covers(j, today) || covers(j, tomorrow)) && …) · text: `… ${covers(j, today) ? '오늘' : '내일'} 근무` · tone: covers(j, today) ? 'text-rose-600' : 'text-amber-700'
    ...activeJobs
      .filter((j) => ((covers(j, today) && !started(j)) || covers(j, tomorrow)) && (counts[j.id] ?? 0) > 0 && !j.meeting_point?.trim() && !workOver(j, j.end_date))
      .map((j) => {
        const todayAhead = covers(j, today) && !started(j)
        return {
          key: `meeting-${j.id}`,
          icon: 'pin' as const,
          text: `집결 장소 없음 · ${todayAhead ? '오늘' : '내일'} 근무`,
          n: counts[j.id],
          href: `/admin/jobs/${j.id}/edit#meeting_point`,
          tone: todayAhead ? 'text-rose-600' : 'text-amber-700',
          sub: j.title,
        }
      }),
    // ✏️ 정기 개선 2026-12-10 21:35: 공고를 고친 뒤 보낸 '🔔 일정 변경'을 안 읽은 확정자 — 누르면 공고 화면 '일정 변경 확인' 칸 (전화·문자) — 새로 추가
    ...changeUnread.map((j) => ({
      key: `change-${j.id}`,
      icon: 'bell' as const,
      text: `일정 변경 안 읽음 · ${j.today ? '오늘' : '내일'} 근무`,
      n: j.n,
      href: `/admin/jobs/${j.id}#change-reads`,
      tone: j.today ? 'text-rose-600' : 'text-amber-700',
      sub: j.title,
    })),
    // ✏️ 정기 개선 2026-12-30 05:35 — 새로 추가: 앞으로 7일 안 이 회사 확정자가 내가 소속된 다른 회사에서도 같은 시간에 확정됨 (사람 수만 · 가장 이른 날)
    //   한 명이면 지원자 탭 그 사람 카드로 (카드의 '⚠ … 확정과 겹침' 줄이 한 번 반짝) · 여러 명이면 지원자 탭으로 · 오늘·내일이면 빨강, 그 뒤면 주황
    ...sibDbl.map((j) => {
      const d = kstDate(new Date(j.s))
      return {
        key: `sibdbl-${j.id}`,
        icon: 'alert' as const,
        text: `다른 회사 확정과 겹침 · ${d <= today ? '오늘' : d === tomorrow ? '내일' : fmtDate(d)} 근무`,
        n: j.n,
        href: j.n === 1 ? `/admin/jobs/${j.id}?tab=apps#app-${j.app}` : `/admin/jobs/${j.id}?tab=apps`,
        tone: d <= tomorrow ? 'text-rose-600' : 'text-amber-700',
        sub: j.title,
      }
    }),
    // ✏️ 정기 개선 2026-12-30 06:35 — 새로 추가: 근무일이 2027-01-01 뒤로 걸치는 진행·예정 공고 중 2027년 최저임금(시급 10,700원)보다 낮은 공고 수
    //   이 회사 공고만 (위에서 읽은 activeJobs로만 셈 · 조회 더 없음) · 한 개면 그 공고 수정 화면의 노란 줄(#wage-2027)로 · 여러 개면 공고 목록으로 · 주황
    //   알려 주기만 — 저장할 때 막는 기준(2026년 10,320원)·급여 계산은 그대로
    ...((w27) =>
      w27.length
        ? [
            {
              key: 'wage27',
              icon: 'card' as const,
              text: '2027년 최저임금보다 낮은 공고',
              n: w27.length,
              unit: '개',
              // ✏️ 정기 개선 2026-12-30 07:35: 여러 개면 공고 목록의 첫 공고 카드로 (목록에 '새해 시급 낮음' 표시 · 카드 테두리 반짝) (예전: … : '/admin/jobs')
              href: w27.length === 1 ? `/admin/jobs/${w27[0].id}/edit#wage-2027` : `/admin/jobs#w27-${w27[0].id}`,
              tone: 'text-amber-700',
              sub: w27.length === 1 ? w27[0].title : `${w27[0].title} 외 ${w27.length - 1}개`,
            },
          ]
        : [])(activeJobs.filter((j) => low2027(j))),
    // ✏️ 정기 개선 2027-01-02 02:35 — 새로 추가: 이 회사 설정의 기본 시급이 올해(2027) 최저 시급보다 낮으면 한 줄
    //   위에서 읽은 이 회사 설정(getSettings(admin.companyId))만 봄 · 조회 더 없음 · 다른 회사 시급은 안 읽음
    //   새 공고 칸에 이 시급이 먼저 들어가 저장이 막히니 미리 고치게 → 회사 설정의 기본 시급 칸(#wage-default · 반짝)으로 · 주황 · '1칸'(합계엔 1로 셈)
    //   알려 주기만 — 회사 설정을 저장하면 서버가 올해 최저로 올려 맞추는 규칙·급여 계산은 그대로
    ...(today >= WAGE_2027_FROM && settings.default_hourly_wage > 0 && settings.default_hourly_wage < MIN_WAGE_2027
      ? [
          {
            key: 'wage-default',
            icon: 'card' as const,
            text: '회사 기본 시급이 최저보다 낮아요',
            n: 1,
            unit: '칸',
            href: '/admin/settings#wage-default',
            tone: 'text-amber-700',
            sub: `지금 ${settings.default_hourly_wage.toLocaleString()}원 · 최저 ${MIN_WAGE_2027.toLocaleString()}원`, // 360px 한 줄 (처음엔 '· 2027년 최저'였는데 잘려서 줄임)
          },
        ]
      : []),
    // ✏️ 정기 개선 2026-12-31 09:35 — 새로 추가: 공휴일 근무 (이 회사 설정이 '5인 이상 사업장'일 때만)
    //   오늘부터 7일 안의 정해진 날 공휴일(신정·삼일절 등 · lib/holidays)에 확정자가 근무하는 진행·예정 공고 — 확정자 수 (근무 가능한 날을 고른 사람은 그날 고른 사람만)
    //   이 회사 공고만 (위에서 읽은 activeJobs로만 셈 · 조회 더 없음) · 앱은 휴일 가산(50%)을 자동으로 더하지 않으니 알려 주기만 (급여 계산 규칙 그대로)
    //   한 공고면 그날 출석 체크 탭의 '🎌 공휴일' 줄(#holiday-note)로 · 여러 개면 가장 이른 공고의 그날로 · 주황
    ...((hol) =>
      hol.length
        ? [
            {
              key: 'holiday',
              icon: 'calendar' as const,
              text: `공휴일 근무 · ${hol[0].date <= today ? '오늘' : hol[0].date === tomorrow ? '내일' : fmtDate(hol[0].date)} ${hol[0].name}`,
              n: hol.reduce((x, h) => x + h.n, 0),
              href: `/admin/jobs/${hol[0].id}?tab=att&date=${hol[0].date}#holiday-note`,
              tone: 'text-amber-700',
              sub: `${hol.length === 1 ? hol[0].title : `${hol[0].title} 외 ${hol.length - 1}개`} · 휴일 가산 50%는 직접 넣어요`,
            },
          ]
        : [])(
      settings.workplace_5plus
        ? activeJobs
            .flatMap((j) => {
              if (j.company_id !== admin.companyId) return []
              const weekEnd = kstDate(new Date(Date.now() + 6 * 86_400_000))
              const h = firstHoliday(j.start_date > today ? j.start_date : today, j.end_date < weekEnd ? j.end_date : weekEnd)
              if (!h) return []
              const apps = (j.applications ?? []) as { status: string; available_dates?: string[] | null }[]
              const n = apps.filter((a) => a.status === 'approved' && (!a.available_dates?.length || a.available_dates.includes(h.date))).length
              return n ? [{ id: j.id, title: j.title, date: h.date, name: h.name, n }] : []
            })
            .sort((x, y) => x.date.localeCompare(y.date))
        : [],
    ),
    ...noticeUnread.map((j) => ({
      key: `notice-${j.id}`,
      icon: 'megaphone' as const,
      text: `공지 안 읽음 · ${j.title}`,
      n: j.n,
      href: `/admin/jobs/${j.id}?tab=apps&notice=1#announce`,
      tone: 'text-amber-700',
    })),
    // ✏️ 정기 개선 2027-01-01 21:35: 내일 첫 근무인데 공지를 한 번도 안 보낸 공고 — 한 줄로 묶음 (n = 확정자 수 · 여러 개면 '외 n개')
    //   누르면 첫 공고의 공지 칸이 펼쳐진 채로 + fill=1이면 '📋 공고 내용 넣기'가 반짝 (한 번에 채우고 보내게)
    ...(noticeNone.length
      ? [
          {
            key: 'notice-none',
            icon: 'megaphone' as const,
            text: '공지 안 보냄 · 내일 근무',
            n: noticeNone.reduce((a, j) => a + j.n, 0),
            href: `/admin/jobs/${noticeNone[0].id}?tab=apps&notice=1&fill=1#announce`,
            tone: 'text-amber-700',
            sub: noticeNone.length > 1 ? `${noticeNone[0].title} 외 ${noticeNone.length - 1}개` : noticeNone[0].title,
          },
        ]
      : []),
    // 오늘 근무인데 서명 전: 근무 시작이 막혀 있어서 빨갛게 · 누르면 서류 탭 '서명 안 한 n명'의 앱 알림 버튼이 번쩍
    ...group(unsignedBy.today, (a) => a.job_id).map((g) => ({
      key: `unsigned-today-${g[0].job_id}`,
      icon: 'pen' as const,
      text: `오늘 근무 · 서명 안 함 · ${titleOf.get(g[0].job_id) ?? '공고'}`,
      n: g.length,
      href: `/admin/jobs/${g[0].job_id}?tab=docs#unsigned`,
      tone: 'text-rose-600',
    })),
    // 서류가 아직 안 간 확정자 (오늘·내일 근무): 누르면 서류 탭 '지금 보내기'가 번쩍
    ...group(unsignedBy.nodoc, (a) => a.job_id).map((g) => {
      const j = signJobs.find((x) => x.id === g[0].job_id)
      const day = j && covers(j, today) ? '오늘' : '내일'
      return {
        key: `nodoc-${g[0].job_id}`,
        icon: 'pen' as const,
        // 오른쪽 '보내기' 버튼 자리 때문에 위 줄은 짧게 '서류 안 보냄 · 내일 근무' · 공고 이름은 아래 작은 줄 (정기 개선 2026-11-25 04:36)
        text: `서류 안 보냄 · ${day} 근무`,
        n: g.length,
        href: `/admin/jobs/${g[0].job_id}?tab=docs#docs-waiting`,
        tone: day === '오늘' ? 'text-rose-600' : 'text-amber-700',
        sub: titleOf.get(g[0].job_id) ?? '공고',
        send: g[0].job_id,
      }
    }),
    ...group(unsignedBy.tomorrow, (a) => a.job_id).map((g) => ({
      key: `unsigned-${g[0].job_id}`,
      icon: 'pen' as const,
      text: `내일 근무 · 서명 안 함 · ${titleOf.get(g[0].job_id) ?? '공고'}`,
      n: g.length,
      href: `/admin/jobs/${g[0].job_id}?tab=docs#unsigned`,
      tone: 'text-amber-700',
    })),
    // 일했는데 서명 안 함: 지난 날 출근 기록이 있는데 서류가 아직 서명 대기 (근로계약서는 일하기 전에 줘야 해서 빨갛게)
    // 오늘 근무로 위 줄에 이미 나온 사람은 빼고 · 아래 작은 줄에 마지막으로 일한 날 · 누르면 그 공고 서류 탭 '서명 안 한 n명' (정기 개선 2026-11-23 14:35)
    ...group(
      workedUnsignedAll.filter((w) => !unsignedBy.today.some((a) => a.job_id === w.job_id && a.user_id === w.user_id)),
      (w) => w.job_id,
    ).map((g) => ({
      key: `worked-unsigned-${g[0].job_id}`,
      icon: 'pen' as const,
      text: `일했는데 서명 안 함 · ${g[0].title}`,
      n: g.length,
      href: `/admin/jobs/${g[0].job_id}?tab=docs#unsigned`,
      tone: 'text-rose-600',
      sub: `${fmtDate(g.reduce((d, w) => (w.last > d ? w.last : d), g[0].last))} 근무`,
    })),
    // ✏️ 정기 개선 2026-12-15 02:35: 한 사람이면 출퇴근 탭에서 그 사람 연장 칸(#ot-사람)으로 바로 + 아래 줄 '이름 (외 n명) · (최대) +n분' (가장 긴 사람 이름 먼저 · 이름을 못 읽으면 줄 없이 예전처럼)
    //   예전: href: `/admin/jobs/${g[0].job_id}?tab=att&date=${g[0].work_date}` (그날 출퇴근 탭 맨 위로 · 누가 몇 분인지는 들어가 봐야 알았음)
    ...group(otAsk, (a) => `${a.job_id}|${a.work_date}`).map((g) => {
      const people = [...new Set(g.map((a) => a.user_id))]
      const top = [...g].sort((a, b) => (b.ot_minutes ?? 0) - (a.ot_minutes ?? 0))[0]
      const topName = otNames.get(top.user_id)
      return {
        key: `ot-${g[0].job_id}-${g[0].work_date}`,
        icon: 'clock' as const,
        text: `연장 근무 확인 요청 · ${g[0].job?.title ?? titleOf.get(g[0].job_id) ?? '공고'} ${fmtDate(g[0].work_date)}`,
        n: g.length,
        href: `/admin/jobs/${g[0].job_id}?tab=att&date=${g[0].work_date}${people.length === 1 ? `#ot-${people[0]}` : ''}`,
        tone: 'text-amber-700',
        ...(topName && (top.ot_minutes ?? 0) > 0 ? { otWho: { name: topName, more: people.length - 1, min: top.ot_minutes ?? 0 } } : {}),
      }
    }),
    ...group(openOld, (a) => `${a.job_id}|${a.work_date}`).map((g) => ({
      key: `open-${g[0].job_id}-${g[0].work_date}`,
      icon: 'flag' as const,
      text: `근무 종료 안 누름 · ${g[0].job?.title ?? titleOf.get(g[0].job_id) ?? '공고'} ${fmtDate(g[0].work_date)}`,
      n: g.length,
      href: `/admin/jobs/${g[0].job_id}?tab=att&date=${g[0].work_date}`,
      tone: 'text-rose-600',
    })),
    ...group(shiftWait, (c) => c.job_id).map((g) => {
      const date = g.find((c) => c.work_date)?.work_date
      return {
        key: `shift-${g[0].job_id}`,
        icon: 'clock' as const,
        text: `근무시간 변경 답 기다림 · ${titleOf.get(g[0].job_id) ?? '공고'}`,
        // ✏️ 사용자 요청 2026-12-12 "실질적으로 3명인데 두번하니까 6명으로 떠": 요청 수가 아니라 사람 수 (예전: g.length)
        n: new Set(g.map((c) => c.user_id)).size,
        // ✏️ 정기 개선 2026-11-27 23:35: '근무시간 변경' 칸을 열어 둔 채로 (답 대기 이름 · 다시 알리기가 바로 보이게)
        href: `/admin/jobs/${g[0].job_id}?tab=att${date ? `&date=${date}` : ''}&shift=1#shift`,
        tone: 'text-brand-700',
      }
    }),
    ...group(outsideApps, (a) => a.job_id).map((g) => ({
      key: `contract-${g[0].job_id}`,
      icon: 'file' as const,
      text: `${contractNameOf(activeJobs.find((j) => j.id === g[0].job_id)?.audience)} 미수령 · ${titleOf.get(g[0].job_id) ?? '공고'}`,
      n: g.length,
      href: `/admin/jobs/${g[0].job_id}?tab=docs`,
      tone: 'text-rose-600',
    })),
    // ✏️ 정기 개선 2026-12-09 17:35: 계약서 서식에 꼭 넣을 칸이 빠짐 — 서식마다 한 줄 · 숫자는 빠진 칸 수 · 누르면 서식의 빠진 칸 상자로 (공고가 하나면 저장 후 그 공고 서류 탭으로) — 새로 추가
    //   오늘·내일 근무하는 확정자가 있으면 빨갛게 (곧 서명) · 아니면 주황
    ...tplGaps.map((t) => {
      const soonSign = t.jobs.some((j) => (counts[j.id] ?? 0) > 0 && (covers(j, today) || covers(j, tomorrow)))
      return {
        key: `tplgap-${t.id}`,
        icon: 'file' as const,
        text: t.missing.length <= 2 ? `서식에 ${t.missing.join('·')} 칸 없음` : '서식에 꼭 넣을 칸 없음',
        n: t.missing.length,
        unit: '칸',
        href: `/admin/docs/${t.id}?need=1${t.jobs.length === 1 ? `&job=${t.jobs[0].id}` : ''}`,
        tone: soonSign ? 'text-rose-600' : 'text-amber-700',
        sub: `${t.title || (t.kind === 'service' ? '용역계약서' : '근로계약서')} · ${t.jobs.length === 1 ? t.jobs[0].title : `공고 ${t.jobs.length}개에 씀`}`,
      }
    }),
    // 급여 지급 전: 근무자에게 약속한 정산일이 오늘이거나 지났으면 빨갛게 · 그 날짜를 아래 작은 줄에 (정산일이 이른 것부터)
    ...Object.entries(unpaid)
      .sort(([, a], [, b]) => (a.payday ?? '9999').localeCompare(b.payday ?? '9999'))
      .map(([id, u]) => ({
        key: `unpaid-${id}`,
        icon: 'card' as const,
        text: `급여 지급 전 · ${u.title}`,
        n: u.n,
        href: `/admin/jobs/${id}?tab=pay`,
        tone: u.payday && u.payday <= today ? 'text-rose-600' : 'text-amber-700',
        ...(u.payday ? { sub: u.payday < today ? `정산일 ${fmtDate(u.payday)} 지남` : u.payday === today ? '오늘이 정산일이에요' : `정산일 ${fmtDate(u.payday)}` } : {}),
      })),
    ...lapsedJobs.map((j) => ({
      key: `lapsed-${j.id}`,
      icon: 'users' as const,
      text: j.title,
      sub: '끝난 행사 · 결과 안 알림',
      n: j.n,
      href: `/admin/jobs/${j.id}?tab=apps`,
      tone: 'text-sub',
      notify: j.id,
    })),
    ...vendorTodos,
  ]
  // ✏️ 정기 개선 2026-12-10 06:35: '확인할 일' 합계 · 숫자 동그라미 색 (새로 추가 · 예전: 화면에서 todos.reduce((t, x) => t + x.n, 0), 늘 빨강)
  //   서식에 빠진 칸 줄('칸')은 서식 1개 = 할 일 1개 · 나머지(명·건)는 그대로 더함 · 색은 가장 급한 줄 (빨강 > 주황 > 그 밖)
  // ✏️ 정기 개선 2027-01-02 02:35: '기본 시급' 줄(1칸)은 서식 줄이 아니라 뺌 — 예전: todos.filter((t) => t.unit === '칸').length
  const todoTplRows = todos.filter((t) => t.unit === '칸' && t.key !== 'wage-default').length
  const todoTotal = todos.reduce((t, x) => t + (x.unit === '칸' ? 1 : x.n), 0)
  const todoTone: keyof typeof TODO_BADGE = todos.some((t) => t.tone === 'text-rose-600') ? 'rose' : todos.some((t) => t.tone === 'text-amber-700') ? 'amber' : 'calm'
  // ✏️ 사용자 요청 2026-12-22 '상황별 버튼' — 새로 추가: 줄을 상황 4개로 나눔 (줄 순서는 위 목록 그대로)
  //   n = 그 상황 합계 (위 합계와 같은 방식 · 서식 칸 줄은 1) · top = 가장 급한 줄 (버튼 아래 작은 줄) · 처음 펼칠 상황 = 가장 급한 줄이 있는 곳 (같으면 근무 중 → 출근 전 → 끝난 뒤 → 문의·서류)
  const sits = TODO_SITS.map((s) => {
    const items = todos.filter((t) => todoSit(t.key) === s.key)
    const top = items.reduce<Todo | undefined>((b, t) => (!b || todoRank(t.tone) > todoRank(b.tone) ? t : b), undefined)
    const rank = top ? todoRank(top.tone) : 0
    return { ...s, items, top, rank, n: items.reduce((x, t) => x + (t.unit === '칸' ? 1 : t.n), 0), tone: (rank === 3 ? 'rose' : rank === 2 ? 'amber' : 'calm') as keyof typeof SIT_TONE }
  })
  const SIT_FIRST: TodoSit[] = ['now', 'before', 'after', 'desk']
  const sitOpen = sits
    .filter((s) => s.items.length > 0)
    .sort((a, b) => b.rank - a.rank || SIT_FIRST.indexOf(a.key) - SIT_FIRST.indexOf(b.key))[0]?.key
  // ✏️ 정기 개선 2026-12-30 00:35: sib 더함 (내 다른 회사에서 일한 날 · 예전: … noted, firstConfirm } = await pendingExtrasP)
  // ✏️ 정기 개선 2026-12-30 04:35: sibClash 더함 (내 다른 회사 확정과 겹침 · 예전: … firstConfirm, sib } = await pendingExtrasP)
  const { pendingApps, pendingLv, pendingTotal, pendingMore, isFull, headOf, weeklyFor, briefFor, others, rel, scores, replyMin, noted, firstConfirm, sib, sibClash } = await pendingExtrasP
  // '보통 3시간 내 답변 · 가장 오래 기다린 지원 2일째' (한 시간 넘게 기다린 지원자가 있을 때만 뒤쪽)
  const oldestMin = pendingApps.length ? (Date.now() - Math.min(...pendingApps.map((p) => Date.parse(p.created_at)))) / 60_000 : 0
  const waitLine = [
    replyMin != null ? `보통 ${replySpan(replyMin)} 내 답변` : null,
    oldestMin >= 60 ? `가장 오래 기다린 지원 ${oldestMin < 24 * 60 ? `${Math.floor(oldestMin / 60)}시간째` : `${Math.floor(oldestMin / (24 * 60))}일째`}` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  // '★ 4.0 (1) · 근무 3일 · 지각 1 · 노쇼 1' (처음이면 '첫 근무') — 지원자 탭과 같은 말
  const RelLine = ({ uid }: { uid: string }) => {
    const r = rel[uid]
    return (
      <span className="flex min-w-0 items-center gap-1.5 text-xs text-mute" data-pending-rel>
        {/* 병아리 레벨은 이름 줄이 아니라 여기 (이름·나이·지원 시각이 한 줄에 그대로 남게) */}
        <LevelBadge x={pendingLv.get(uid)} />
        {scores[uid] && <StarAvg scores={scores[uid]} />}
        <span className="min-w-0 truncate">
          {!r || (r.days === 0 && r.noShow === 0) ? (
            '첫 근무'
          ) : (
            <>
              근무 {r.days}일{r.late > 0 && ` · 지각 ${r.late}`}
              {r.noShow > 0 && <b className="text-rose-600"> · 노쇼 {r.noShow}</b>}
              {r.dismissed > 0 && <b className="text-rose-600"> · 귀가 조치 {r.dismissed}</b>}
            </>
          )}
        </span>
      </span>
    )
  }
  const clashOf = new Map<string, { id: string; title: string; at: string }>()
  for (const p of pendingApps) {
    for (const o of others) {
      if (o.user_id !== p.user.id || !o.job || o.job.id === p.job.id) continue
      const at = overlapDay({ ...p.job, dates: p.available_dates }, { ...o.job, dates: o.available_dates })
      if (at) {
        clashOf.set(p.id, { id: o.job.id, title: o.job.title, at })
        break
      }
    }
  }
  // ✏️ 정기 개선 2026-12-13 04:35: 같은 시간에 이 회사 다른 공고(진행 중)에 이미 확정된 지원자 — 서버 decideApplication이 막는 것과 같은 규칙(firstClash · 이미 지난 겹침은 빼고)
  //   (others는 이 회사 확정만 읽음 → 다른 회사 일정은 보지도 알리지도 않음) · 예전: 주황 '겹쳐요 · 확정?'을 두 번 누르면 그제야 서버가 막고 위쪽에 빨간 글
  const blockOf = new Map<string, BusyClash>()
  for (const p of pendingApps) {
    const c = firstClash({ ...p.job, dates: p.available_dates }, others.filter((o) => o.user_id === p.user.id) as OtherApproved[])
    if (c) blockOf.set(p.id, c)
  }
  const Clash = ({ p }: { p: (typeof pendingApps)[number] }) => {
    // ✏️ 정기 개선 2026-12-13 04:35: 확정을 막은 사람은 빨간 줄 '⛔ 같은 시간 확정 · 날짜 시간 · 공고' (누르면 그 공고 지원자 탭 — 거기서 취소·대기로 · 0.25초 톡, 움직임 줄이기면 그대로) · 그 밖엔 예전 주황 줄 그대로
    const b = blockOf.get(p.id)
    if (b)
      return (
        <Link
          href={`/admin/jobs/${b.jobId}?tab=apps`}
          className="flex max-w-full animate-pop items-start gap-1 rounded-lg bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 [animation-duration:250ms] motion-reduce:animate-none"
          title="같은 시간에 다른 근무가 확정돼 있어 여기서 확정할 수 없어요 · 누르면 그 공고"
          data-dash-busy={b.jobId}
        >
          <span aria-hidden>⛔</span>
          {/* 어느 공고와 겹치는지가 핵심이라 360px에서 공고 이름이 잘리지 않게 두 줄까지 (지원자 탭은 예전처럼 한 줄) */}
          <span className="line-clamp-2 min-w-0" data-dash-busy-text>
            같은 시간 확정 · {fmtDate(kstDate(new Date(b.start)))} {kstTime(new Date(b.start))}~{kstTime(new Date(b.end))} {b.title}
          </span>
        </Link>
      )
    const c = clashOf.get(p.id)
    if (!c) return null
    return (
      <Link href={`/admin/jobs/${c.id}`} className="block truncate rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200" data-dash-clash>
        ⚠️ {fmtDate(kstDate(c.at))} 다른 근무와 겹침 · {c.title}
      </Link>
    )
  }
  // ✏️ 정기 개선 2026-12-30 04:35 — 새로 추가: '⚠ 둘째 확정과 겹침 · 내일 10:00~18:00' (내가 함께 맡은 다른 회사 · 알려 주기만 · 지원자 탭과 같은 줄)
  //   누르면 근무자 정보의 '내 다른 회사 · 앞으로 14일 근무' 상자로 (14일 안일 때만 #other-next · 그 뒤면 근무자 정보 맨 위)
  const sibUntil = new Date(Date.parse(`${today}T00:00:00Z`) + 13 * 86_400_000).toISOString().slice(0, 10)
  const sibTomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
  const SibClashLine = ({ p }: { p: (typeof pendingApps)[number] }) => {
    const c = sibClash.get(p.id)
    if (!c) return null
    const d = kstDate(new Date(c.s))
    // '외 n건'이 붙으면 요일을 빼서 360px에서 회사 이름이 잘리지 않게 (요일·건수는 설명에 그대로)
    const day = d === today ? '오늘' : d === sibTomorrow ? '내일' : c.more > 0 ? fmtDate(d).replace(/\(.\)$/, '') : fmtDate(d)
    const time = c.open ? `${kstTime(new Date(c.s))}부터` : `${kstTime(new Date(c.s))}~${kstTime(new Date(c.e))}`
    return (
      <Link
        href={`/admin/workers/${p.user.id}${d <= sibUntil ? '#other-next' : ''}`}
        className="flex max-w-full animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 motion-reduce:animate-none"
        title={`내가 함께 맡은 ${c.name}에서 ${fmtDate(d)} ${time}에 확정된 근무가 있어요${c.more > 0 ? ` (외 ${c.more}건)` : ''} · 확정은 막지 않아요 · 누르면 근무자 정보`}
        data-app-sib-clash={p.user.id}
        data-dash-sib-clash
      >
        <span aria-hidden>⚠</span>
        <b className="min-w-0 truncate">{companyParts(c.name).core}</b>
        <span className="shrink-0">
          확정과 겹침 · {day} {time}
          {c.more > 0 && <span className="font-normal"> 외 {c.more}건</span>}
        </span>
      </Link>
    )
  }
  // 다른 회사 확정과 겹치면 확정을 한 번 더 물음 (끝난 행사·이 회사 겹침이면 그쪽 문구가 먼저 · 막지는 않음)
  const sibConfirm = (p: (typeof pendingApps)[number]) => !ended(p) && !clashOf.has(p.id) && sibClash.has(p.id)
  // 마지막 날 근무까지 끝난 행사의 지원자: 확정은 한 번 더 묻고 '끝난 행사' 표시 (밤에 끝난 행사를 확정하는 실수 막기 · 미선발·보류는 그대로)
  const ended = (p: (typeof pendingApps)[number]) => workOver(p.job, p.job.end_date)
  // 남은 근무일이 오늘뿐인데 오늘 근무가 이미 시작함: 확정하면 바로 와야 해서 한 번 더 묻고 '전화로 확인' 안내 (알림만 믿고 기다리지 않게)
  // 겹침·인원·주휴처럼 다른 까닭이 있으면 확인 문구는 그쪽 (주황 줄은 따로 보임)
  const startedNow = (p: (typeof pendingApps)[number]) => !ended(p) && startedTodayOnly(p.job, p.available_dates, today)
  // ✏️ 정기 개선 2026-12-31 15:35 (새로 추가): 한 사람 '문자'에 미리 넣을 첫 줄 '[회사 · 공고]' (지원자 탭과 같은 글)
  const pendingSms = (p: (typeof pendingApps)[number]) =>
    startedNow(p)
      ? `${smsHead(admin.companyName, p.job.title)} 오늘 ${hhmm(jobDay(p.job, today).start_time)}에 시작했어요. 지금 오실 수 있나요?`
      : `${smsHead(admin.companyName, p.job.title)} `
  // 오늘 하는 근무인데 아직 시작 전: 확정 대기 카드에 '오늘 HH:MM 시작' (여러 공고 지원자 중 먼저 정할 사람이 보이게)
  const startsToday = (p: (typeof pendingApps)[number]) =>
    !ended(p) &&
    !startedNow(p) &&
    (p.available_dates?.length ? p.available_dates.includes(today) : p.job.start_date <= today && p.job.end_date >= today) &&
    Date.now() < dayStart(p.job, today).getTime() // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: kstAt(today, p.job.start_time))
  // ✏️ 정기 개선 2026-12-30 04:35: 이 회사 겹침 다음에 '겹쳐도 확정?' / 다 찼으면 '다 참 · 겹쳐도 확정?' (내 다른 회사 확정과 겹침 · 지원자 탭과 같은 문구)
  //   예전: ended → '끝난 행사 · 확정?' : clashOf → '겹쳐요 · 확정?' : isFull → … (다른 회사 겹침은 묻지 않았음)
  const confirmText = (p: (typeof pendingApps)[number]) =>
    ended(p)
      ? '끝난 행사 · 확정?'
      : clashOf.has(p.id)
        ? '겹쳐요 · 확정?'
        : sibConfirm(p)
        ? isFull(p.job.id)
          ? '다 참 · 겹쳐도 확정?'
          : '겹쳐도 확정?'
        : isFull(p.job.id)
          ? '인원 다 찼어요 · 확정?'
          : weeklyFor(p)
            ? '주휴 대상이 돼요 · 확정?'
            : startedNow(p)
              ? '이미 시작 · 확정?'
              : null
  const WeeklyNote = ({ p }: { p: (typeof pendingApps)[number] }) => {
    const w = weeklyFor(p)
    // ✏️ (사용자 요청 2026-12-15) 15시간을 넘어도 짧은 계약이면 흐린 '짧은 계약 · 주휴 없음' (예전: 짧은 계약도 '확정하면 주휴 대상'으로 보였음)
    const bw = w ? null : briefFor(p)
    if (bw)
      return (
        <Link
          href={`/admin/weekly?w=${bw.weekStart}`}
          title={bw.contract ? `${hoursText(bw.after)} · 계약 ${bw.contract.days}일 · 7일 이상 이어지고 그 주 일요일까지 계약이 있어야 주휴` : hoursText(bw.after)}
          className="inline-block max-w-full truncate rounded-full bg-bg px-2.5 py-0.5 text-xs font-semibold text-mute"
          data-weekly-impact="brief"
        >
          짧은 계약 · 주휴 없음
        </Link>
      )
    if (!w) return null
    return (
      <Link
        href={`/admin/weekly?w=${w.weekStart}`}
        title={`${hoursText(w.before)} → ${hoursText(w.after)}`}
        className="inline-block max-w-full truncate rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800"
        data-weekly-impact="becomes"
      >
        확정하면 주휴 대상 · 약 {won(w.amount)}
      </Link>
    )
  }
  // 확정 대기 지원자: 5명까지 바로, 나머지는 '더보기'
  const PENDING_SHOW = 5
  // 여러 명 골라 한 번에 확정·미선발 (공고가 달라도) · 공고별 남은 자리와 주휴 대상은 확정 전에 한 번 더
  // ✏️ 정기 개선 2026-12-13 04:35: 같은 시간 확정(blockOf)인 사람도 체크칸 data-warn '근무 겹침' (한 번에 확정해도 서버가 그 사람은 빼고 알려 줌) · 예전: clashOf만
  const pickBox = (p: (typeof pendingApps)[number]) =>
    pendingApps.length > 1 ? (
      <label className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg active:bg-bg" aria-label={`${p.user.name} 고르기`}>
        <input
          type="checkbox"
          name="app"
          value={p.id}
          form={BULK_FORM}
          data-job={p.job.id}
          data-left={headOf.has(p.job.id) ? Math.max(0, headOf.get(p.job.id)! - (counts[p.job.id] ?? 0)) : undefined}
          // ✏️ 정기 개선 2026-12-30 04:35: 근무 겹침 다음에 '다른 회사 겹침' (내가 함께 맡은 다른 회사 확정과 겹침 · 한 번에 확정할 때 한 번 더 물음)
          //   예전: … '근무 겹침' : weeklyFor(p) ? '주휴 대상' : …
          data-warn={ended(p) ? '끝난 행사' : clashOf.has(p.id) || blockOf.has(p.id) ? '근무 겹침' : sibClash.has(p.id) ? '다른 회사 겹침' : weeklyFor(p) ? '주휴 대상' : startedNow(p) ? '이미 시작' : undefined}
          className="size-5 accent-brand-600"
        />
      </label>
    ) : null
  const pendingFirst = pendingApps.slice(0, PENDING_SHOW)
  const pendingRest = pendingApps.slice(PENDING_SHOW)
  const GROW = 'flex-1 transition-[flex-grow] duration-200 has-[[data-confirm=armed]]:grow-[3]'
  // 결과가 늦어 정중한 기다림 안내가 자동으로 간 사람 (누르면 그 대화 — 근무자가 무슨 말을 들었는지 보고 정하게)
  const notedBadge = (p: (typeof pendingApps)[number], className = '') =>
    noted.has(`${p.user.id}|${p.job.id}`) && (
      <Link href={`/admin/chat/${p.user.id}`} className={`badge shrink-0 bg-bg text-mute ${className}`} title="결과가 늦어 '조금만 기다려 주세요' 안내가 자동으로 갔어요 · 누르면 대화" data-pending-noted>
        🙏 기다림 안내
      </Link>
    )
  const pendingCard = (p: (typeof pendingApps)[number]) => (
    // ✏️ 정기 개선 2026-12-30 04:35: data-pending-card 더함 (확정 버튼을 한 번 누르면 이 카드의 '확정과 겹침' 줄을 강조하려고 · 예전: 속성 없음)
    <div key={p.id} className="card space-y-2.5 p-4 transition-shadow duration-200 has-checked:ring-2 has-checked:ring-brand-400" data-pending-card>
      <div className="flex items-center gap-3">
        {pickBox(p)}
        <Avatar id={p.user.id} name={p.user.name} photoAt={p.user.photo_at} size="lg" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <Link href={`/admin/workers/${p.user.id}`} className="text-[17px] font-bold">
              {p.user.name}
            </Link>
            {p.user.birth_date && <span className="text-sm text-mute">만 {ageOn(p.user.birth_date)}세</span>}
            {/* 지원한 때 (글자를 늘리면 360px에서 이름 줄이 두 줄로 꺾여서 설명은 title로만 · UI 정리 2026-11-26) */}
            {/* ✏️ 정기 개선 2026-12-17 17:35: 우리 회사가 보통 답하는 시간(위 '보통 n시간 내 답변')보다 오래 기다린 지원이면 시각을 주황 + 앞에 작은 점 (0.25초 톡 · 움직임 줄이기면 없음)
                  · 글자는 그대로라 이름 줄 길이는 안 바뀜 · 근무자 '확정 대기' 카드의 '늦어지는 중'과 같은 기준
                  예전: <span className="ml-auto text-xs text-mute" title="지원한 때">{kstDateTime(p.created_at)}</span> */}
            {(() => {
              const slow = replyMin != null && (Date.now() - Date.parse(p.created_at)) / 60_000 > Math.max(replyMin, 60)
              // ✏️ 사용자 요청 2027-01-01 (점수 작업 중 360px 점검): 12/29 페이퍼로지체로 바꾼 뒤 숫자가 넓어져 '10/2(금) 09:00'이 이름 아래 둘째 줄로 꺾임
              //   → 이 시각만 입력칸처럼 Pretendard + 살짝 좁은 자간 (글자·색·점은 그대로)
              //   예전: className={`ml-auto text-xs ${slow ? 'text-amber-700' : 'text-mute'}`}
              return (
                <span
                  className={`ml-auto text-xs tracking-tight [font-family:'Pretendard_Variable',Pretendard,sans-serif] ${slow ? 'text-amber-700' : 'text-mute'}`}
                  title={slow ? `지원한 때 · 보통 ${replySpan(replyMin ?? 0)} 안에 답하는데 더 기다리고 있어요` : '지원한 때'}
                  data-pending-slow={slow ? '' : undefined}
                >
                  {slow && <span aria-hidden className="mr-1 inline-block size-1.5 animate-pop rounded-full bg-amber-500 align-middle [animation-duration:250ms] motion-reduce:animate-none" />}
                  {kstDateTime(p.created_at)}
                  {slow && <span className="sr-only"> · 보통보다 오래 기다림</span>}
                </span>
              )
            })()}
          </div>
          <RelLine uid={p.user.id} />
          {/* ✏️ 정기 개선 2026-12-30 00:35 — 새 줄: 내가 함께 맡은 다른 회사에서 일한 날 '다른 회사 둘째 3일' (지원자 탭과 같은 배지 · 이 회사에선 '첫 근무'여도 바로 보이게 · 없으면 줄 없음) */}
          {sib.has(p.user.id) && (
            <div className="mt-1 flex min-w-0" data-pending-sib>
              <SibWorkBadge rows={sib.get(p.user.id)} />
            </div>
          )}
        </div>
      </div>
      <div className="flex min-w-0 items-center gap-1.5">
        <Link href={`/admin/jobs/${p.job.id}?tab=apps`} className="block min-w-0 truncate text-sm font-semibold text-sub">
          <Icon name="pin" className="text-mute" /> {p.job.title}
        </Link>
        {ended(p) && (
          <span className="badge shrink-0 bg-bg text-mute" data-pending-ended>
            끝난 행사
          </span>
        )}
        {startsToday(p) && (
          <span className="badge shrink-0 bg-amber-50 text-amber-800" data-pending-today>
            {/* ✏️ 정기 개선 2026-12-26 20:35: 오늘 그날 시작 시각 (날짜마다 시간이 다른 공고 · 예전: hhmm(p.job.start_time)) */}
            오늘 {hhmm(jobDay(p.job, today).start_time)} 시작
          </span>
        )}
        {notedBadge(p)}
      </div>
      {/* ✏️ 정기 개선 2026-12-17 06:35: 여러 날 행사는 가능일을 날짜 칩으로 (행사 날 모두 · 고른 날 진하게 · 안 고른 날 줄 긋기 · '가능일 n/m일')
          칩을 누르면 그 공고 지원자 탭에서 그날 근무할 수 있는 사람만 · 모든 날 가능(고른 날 없음)도 '모든 날 n일'로 보임 · 하루짜리 행사는 예전 그대로
          예전: {(p.available_dates || p.message) && (
                  <div className="rounded-xl bg-bg px-3 py-2 text-sm text-sub">
                    {p.available_dates && <p>가능일 {p.available_dates.map(fmtDate).join(', ')}</p>}
                    {p.message && <p>“{p.message}”</p>}
                  </div>
                )} */}
      {(() => {
        const days = dateList(p.job.start_date, p.job.end_date)
        const multiDay = days.length > 1
        if (!p.available_dates && !p.message && !multiDay) return null
        return (
          <div className={`${multiDay ? 'space-y-1 ' : ''}rounded-xl bg-bg px-3 py-2 text-sm text-sub`}>
            {multiDay ? (
              <AvailDays dates={days} picked={p.available_dates} today={kstDate()} href={(d) => `/admin/jobs/${p.job.id}?tab=apps&day=${d}`} />
            ) : (
              p.available_dates && <p>가능일 {p.available_dates.map(fmtDate).join(', ')}</p>
            )}
            {p.message && <p>“{p.message}”</p>}
          </div>
        )
      })()}
      <Clash p={p} />
      {/* ✏️ 정기 개선 2026-12-30 04:35 — 새 줄: 내 다른 회사 확정과 겹침 (없으면 줄 없음) */}
      <SibClashLine p={p} />
      {startedNow(p) && (
        // 오늘 근무가 이미 시작: 확정하면 지금 와야 하니 전화로 먼저 확인 (아래 전화 버튼)
        <p className="truncate rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200" data-pending-started>
          {/* ✏️ 정기 개선 2026-12-26 20:35: 오늘 그날 시작 시각 (예전: hhmm(p.job.start_time)) */}
          ⏰ 오늘 {hhmm(jobDay(p.job, today).start_time)}에 이미 시작했어요 · 확정 전에 전화로 확인
        </p>
      )}
      <WeeklyNote p={p} />
      {/* ✏️ 정기 개선 2026-12-31 15:35: smsBody 더함 — 문자 앱에 '[회사 · 공고]' 첫 줄 (이미 시작한 오늘 근무면 '지금 오실 수 있나요?'까지)
          예전: <ContactButtons phone={p.user.phone} name={p.user.name} urgent={startedNow(p)} /> */}
      <ContactButtons phone={p.user.phone} name={p.user.name} urgent={startedNow(p)} smsBody={pendingSms(p)} />
      {/* 확인 문구가 뜬 버튼이 넓어짐 (문구가 두 줄로 꺾이지 않게 · 지원자 탭과 같게) */}
      <div className="flex gap-2" data-dash-decide>
        {/* ✏️ 정기 개선 2026-12-13 04:35: 같은 시간 확정이면 확정 버튼 대신 누를 수 없는 '확정 불가' (지원자 탭 표와 같은 말 · 까닭은 바로 위 빨간 줄 · 360px 세 칸에 한 줄로 들어가게 짧게) — 보류·미선발은 그대로 · 예전: 늘 확정 버튼 */}
        {blockOf.has(p.id) ? (
          <span
            aria-disabled="true"
            title="같은 시간에 다른 근무가 확정돼 있어요 · 그 근무를 먼저 취소하거나 대기로 바꿔 주세요"
            className="btn-primary pointer-events-none flex-1 cursor-not-allowed opacity-45"
            data-approve-blocked
          >
            확정 불가
          </span>
        ) : (
          // ✏️ 정기 개선 2026-12-30 04:35: data-sib-confirm 더함 (다른 회사 겹침으로 한 번 더 물을 때 · 예전: 속성 없음)
          // ✏️ 정기 개선 2027-01-02 19:35: data-ended-confirm 더함 (끝난 행사 확정을 한 번 누르면 파란 미선발 버튼이 한 번 빛남 · globals.css · 예전: 없음)
          <form action={decideApplication.bind(null, p.id, 'approved', 'dashboard')} className={GROW} data-sib-confirm={sibConfirm(p) ? '' : undefined} data-ended-confirm={ended(p) ? '' : undefined}>
            {confirmText(p) ? (
              // 끝난 행사: 확정은 회색으로 낮추고 미선발을 파랗게 (자리는 그대로 · 손에 익은 위치에서 잘못 누르지 않게)
              <ConfirmSubmit className={`${ended(p) ? 'btn-gray' : 'btn-primary'} w-full`} confirmText={confirmText(p)!}>
                확정
              </ConfirmSubmit>
            ) : (
              <SubmitButton className="btn-primary w-full" pendingText="확정 중…">
                확정
              </SubmitButton>
            )}
          </form>
        )}
        {/* 보류: 근무자에게 알림 없이 따로 (공고의 지원자 탭 '보류'로) */}
        <form action={holdApplication.bind(null, p.id, true, 'dashboard')} className={GROW}>
          <SubmitButton className="btn-gray w-full" pendingText="…" track="보류(대시보드)">
            보류
          </SubmitButton>
        </form>
        {/* ✏️ 정기 개선 2027-01-02 19:35: data-ended-reject 더함 (위와 같은 빛남의 대상 · 예전: className={GROW}만) */}
        <form action={decideApplication.bind(null, p.id, 'rejected', 'dashboard')} className={GROW} data-ended-reject={ended(p) ? '' : undefined}>
          {/* 미선발로 정하면 근무자에게 결과 알림이 가므로 한 번 더 확인 */}
          <ConfirmSubmit className={`${ended(p) ? 'btn-primary' : 'btn-gray'} w-full`} confirmText="미선발 알림?">
            미선발
          </ConfirmSubmit>
        </form>
      </div>
    </div>
  )
  const pendingRow = (p: (typeof pendingApps)[number]) => (
    <tr key={p.id} className="[&:has(:checked)>td]:bg-brand-50">
      <td className="whitespace-nowrap">
        <span className="mr-1 inline-block align-middle">{pickBox(p)}</span>
        <span className="mr-2 inline-block align-middle">
          <Avatar id={p.user.id} name={p.user.name} photoAt={p.user.photo_at} size="sm" />
        </span>
        <Link href={`/admin/workers/${p.user.id}`} className="font-semibold">
          {p.user.name}
        </Link>
        {p.user.birth_date && <span className="ml-1 text-xs text-mute">만 {ageOn(p.user.birth_date)}세</span>}
        <div className="mt-1">
          <RelLine uid={p.user.id} />
        </div>
        {/* ✏️ 정기 개선 2026-12-30 00:35 — 새 줄: 넓은 화면 표에도 같은 배지 (없으면 줄 없음) */}
        {sib.has(p.user.id) && (
          <div className="mt-1 flex min-w-0" data-pending-sib>
            <SibWorkBadge rows={sib.get(p.user.id)} />
          </div>
        )}
        <div className="mt-1">
          {/* ✏️ 정기 개선 2026-12-31 15:35: smsBody 더함 (예전: smsBody 없음) */}
          <ContactButtons phone={p.user.phone} name={p.user.name} stack smsBody={pendingSms(p)} />
        </div>
      </td>
      <td>
        <Link href={`/admin/jobs/${p.job.id}?tab=apps`} className="font-medium">
          {p.job.title}
        </Link>
        {notedBadge(p, 'ml-1.5 align-middle')}
        <div className="mt-1 max-w-xs space-y-1">
          <Clash p={p} />
          {/* ✏️ 정기 개선 2026-12-30 04:35 — 새 줄: 넓은 화면 표에도 같은 줄 */}
          <SibClashLine p={p} />
          <WeeklyNote p={p} />
        </div>
      </td>
      <td className="max-w-xs text-xs text-sub">
        {p.available_dates?.map(fmtDate).join(', ')}
        {p.message && <div>“{p.message}”</div>}
      </td>
      {/* ✏️ 정기 개선 2026-12-17 17:35: 보통 답 시간보다 오래 기다린 지원은 주황 (휴대폰 카드와 같은 기준) · 예전: <td className="text-xs whitespace-nowrap text-mute">{kstDateTime(p.created_at)}</td> */}
      <td
        className={`text-xs whitespace-nowrap ${replyMin != null && (Date.now() - Date.parse(p.created_at)) / 60_000 > Math.max(replyMin, 60) ? 'text-amber-700' : 'text-mute'}`}
        data-pending-slow={replyMin != null && (Date.now() - Date.parse(p.created_at)) / 60_000 > Math.max(replyMin, 60) ? '' : undefined}
      >
        {kstDateTime(p.created_at)}
      </td>
      <td className="whitespace-nowrap">
        <div className="flex gap-1">
          {/* ✏️ 정기 개선 2026-12-13 04:35: 같은 시간 확정이면 누를 수 없는 '확정 불가' (휴대폰 카드와 같게) — 예전: 늘 확정 버튼 */}
          {blockOf.has(p.id) ? (
            <span
              aria-disabled="true"
              title="같은 시간에 다른 근무가 확정돼 있어요 · 그 근무를 먼저 취소하거나 대기로 바꿔 주세요"
              className="btn-primary btn-sm pointer-events-none cursor-not-allowed opacity-45"
              data-approve-blocked
            >
              확정 불가
            </span>
          ) : (
            // ✏️ 정기 개선 2026-12-30 04:35: data-sib-confirm 더함 (휴대폰 카드와 같게 · 예전: 속성 없음)
            <form action={decideApplication.bind(null, p.id, 'approved', 'dashboard')} data-sib-confirm={sibConfirm(p) ? '' : undefined}>
              {confirmText(p) ? (
                <ConfirmSubmit className={`${ended(p) ? 'btn-gray' : 'btn-primary'} btn-sm`} confirmText={confirmText(p)!}>
                  확정
                </ConfirmSubmit>
              ) : (
                <SubmitButton className="btn-primary btn-sm" pendingText="…">
                  확정
                </SubmitButton>
              )}
            </form>
          )}
          <form action={decideApplication.bind(null, p.id, 'rejected', 'dashboard')}>
            <ConfirmSubmit className={`${ended(p) ? 'btn-primary' : 'btn-gray'} btn-sm`} confirmText="미선발 알림 보낼까요?">
              미선발
            </ConfirmSubmit>
          </form>
        </div>
      </td>
    </tr>
  )
  // 계약서에 들어가는 회사 정보 (회사 설정 맨 위 체크 목록과 같은 4가지)
  // ✏️ 정기 개선 2026-11-27 17:36: 빈 칸 전체도 (시작하기 1단계에 '무엇이 남았는지' · 몇 칸 채웠는지)
  const missingInfo = missingSetup(settings, sealSet)
  const firstEmpty = missingInfo[0]
  // 회사 설정의 첫 빈 칸으로 바로 (커서까지). 빈 칸이 있으면 '시작하기'의 '회사 정보 채우기'가 남아 있음
  const setupHref = `/admin/settings${firstEmpty ? `#${firstEmpty.key}` : ''}`
  // 새 회사가 처음 할 일 (필수 3가지를 마치면 사라짐, 관리자 초대는 대표 관리자에게만 · 선택)
  const startSteps = [
    // ✏️ 정기 개선 2026-11-27 17:36: 1~2칸만 남았으면 '회사 주소·직인만 남았어요' (3칸 이상이면 예전 안내 그대로)
    {
      key: 'info',
      done: !firstEmpty,
      title: '회사 정보 채우기',
      desc: missingInfo.length > 0 && missingInfo.length <= 2 ? `${missingInfo.map((m) => m.label).join('·')}만 남았어요` : '직인·주소 등 계약서에 들어가요',
      href: setupHref,
      optional: false,
    },
    { key: 'job', done: jobsEver > 0, title: '첫 공고 올리기', desc: '시간·시급·장소만 넣으면 돼요', href: '/admin/jobs/new', optional: false },
    { key: 'share', done: appsEver > 0, title: '근무자 모으기', desc: '공고 모음 링크를 단톡방에', href: '/admin/jobs', optional: false },
    ...(isOwner ? [{ key: 'team', done: memberCount > 1, title: '함께 일할 관리자 초대', desc: '초대 코드로 직원 초대 (선택)', href: '/admin/settings#admins', optional: true }] : []),
  ]
  const showStart = startSteps.some((st) => !st.optional && !st.done)
  // 첫 공고를 올렸는데 아직 지원이 없으면: 공고 모음 링크를 여기서 바로 복사·공유 (공고 화면까지 가지 않게)
  const shareNow = showStart && jobsEver > 0 && appsEver === 0
  const companyLink = shareNow ? `${await siteOrigin()}/?co=${admin.companyId}` : ''
  const startDone = startSteps.filter((st) => st.done).length
  // 공고를 한 번도 안 올린 새 회사: 0만 있는 숫자 칸과 '오늘 행사 없음'·'확정 대기 없음' 빈 칸은 빼고 '시작하기'에 집중
  // (같은 '아직 없어요'를 여러 번 보여 주지 않게 · 공고 칸의 '새 공고 등록' 하나만 남김)
  const fresh = jobsEver === 0
  // ✏️ 정기 개선 2026-11-29 06:36: 확인 전 회사 — 운영자가 확인할 때 보는 두 가지 (사업자등록번호를 국세청 계산법으로 · 문의 연락처로 전화)
  // 회사 관리 화면의 점검 줄과 같은 기준 · 비었거나 다르면 그 칸으로 바로 (회사 설정 #칸)
  const verifyChecks = admin.companyVerified
    ? []
    : ([
        { key: 'business_no', label: '사업자등록번호', state: !settings.business_no ? 'empty' : isBizNo(settings.business_no) ? 'ok' : 'bad' },
        { key: 'contact_phone', label: '문의 연락처', state: settings.contact_phone ? 'ok' : 'empty' },
      ] as const)
  const verifyReady = verifyChecks.filter((c) => c.state === 'ok').length

  return (
    <div className="space-y-5">
      <Flash m={sp.m} />
      {/* 휴대폰 관리자도 앱으로 설치 (누르면 바로 설치 창 · 이미 앱이면 안 보임) */}
      <InstallBanner />
      {/* 직접 가입해 확인 전인 회사: 무엇이 되고 무엇이 확인 뒤에 열리는지 */}
      {!admin.companyVerified && (
        // 한 줄로 짧게 (되는 것) · 눌러서 자세히 (확인 뒤에 열리는 것 · 끝나면 알림)
        // ✏️ 정기 개선 2026-11-29 06:36: group · 펼치면 내용이 0.25초 내려옴 (움직임 줄이기면 바로) + 확인 준비 상태 배지 · 빨리 확인받는 데 필요한 두 가지
        <details className="group rounded-2xl bg-amber-50 text-sm text-amber-900 ring-1 ring-amber-200/70" data-unverified>
          <summary className="cursor-pointer px-4 py-3">
            <span className="inline-flex w-[calc(100%-1.25em)] items-center justify-between gap-2 align-top">
              <b className="font-bold">🔒 회사 확인 중이에요</b>
              {/* 확인 준비: 두 가지가 다 맞으면 초록 '✓ 준비 끝' · 아니면 '준비 n/2' (0.25초 톡) */}
              <span
                className={`shrink-0 animate-pop rounded-full px-2 py-0.5 text-[11px] font-bold whitespace-nowrap [animation-duration:250ms] motion-reduce:animate-none ${verifyReady === verifyChecks.length ? 'bg-emerald-100 text-emerald-700' : 'bg-white text-amber-700 ring-1 ring-amber-200'}`}
                data-verify-ready={`${verifyReady}/${verifyChecks.length}`}
              >
                {verifyReady === verifyChecks.length ? '✓ 준비 끝' : `준비 ${verifyReady}/${verifyChecks.length}`}
              </span>
            </span>
            <span className="mt-0.5 block pl-[1em] text-[13px] text-amber-900/85">공고·확정·서류·출퇴근·정산은 지금 바로 돼요</span>
          </summary>
          <div className="space-y-1.5 border-t border-amber-200/70 px-4 py-3 group-open:animate-slide-down group-open:[animation-duration:250ms] motion-reduce:group-open:animate-none">
            <p>
              확인 뒤에 열려요 · <b>해피워크 전체 회원 명단</b>(다른 회사에 지원한 사람까지) · 번호로 직접 추가
            </p>
            <p className="text-[13px] text-amber-900/85">확인이 끝나면 휴대폰 알림으로 알려 드려요. 아래에서 알림을 켜 두세요.</p>
            {/* ✏️ 정기 개선 2026-11-29 06:36: 빨리 확인받으려면 — 운영자가 보는 두 가지 (맞으면 ✓ · 비었거나 다르면 그 칸으로) */}
            <div className="mt-1 space-y-1 rounded-xl bg-white/70 px-3 py-2" data-verify-checks>
              <p className="text-[13px] font-semibold">빨리 확인받으려면 · 운영자가 이 정보로 확인해요</p>
              {verifyChecks.map((c) => (
                <p key={c.key} className="flex items-center justify-between gap-2 text-[13px]" data-verify-check={c.key} data-verify-state={c.state}>
                  <span className="min-w-0 truncate">{c.label}</span>
                  {c.state === 'ok' ? (
                    <span className="shrink-0 font-semibold whitespace-nowrap text-emerald-700">✓ {c.key === 'business_no' ? '형식 맞음' : '있음'}</span>
                  ) : (
                    <Link href={`/admin/settings#${c.key}`} className={`tap shrink-0 font-semibold whitespace-nowrap ${c.state === 'bad' ? 'text-rose-600' : 'text-amber-700'}`}>
                      {c.state === 'bad' ? '형식이 달라요 · 고치기 ›' : '비어 있어요 · 채우기 ›'}
                    </Link>
                  )}
                </p>
              ))}
            </div>
          </div>
        </details>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold">{fmtDate(today)} 현황</h1>
          <AutoRefresh />
        </div>
        {/* 공고를 한 번도 안 올린 새 회사는 '시작하기'와 공고 칸에 같은 버튼이 있어 위쪽은 뺌 (같은 버튼 세 번 → 한 번 · 화면 단순하게) */}
        {!fresh && (
          <Link href="/admin/jobs/new" className="btn-primary" data-dash-new-job>
            + 새 공고 등록
          </Link>
        )}
      </div>
      {/* 새 소식 한 줄 (회사마다 바뀐 규칙 알리기 · 닫으면 다시 안 보임 · 이달 말까지) */}
      {today <= '2026-11-30' && !fresh && (
        <NewsNote id="weekly-pay-2026-11" href="/admin/weekly">
          주휴수당이 정산에 자동으로 들어가요 ›
        </NewsNote>
      )}
      {/* 이 회사에 새로 합류한 관리자: 어느 회사 관리자가 됐는지 + 대표 관리자 (누르면 관리자 목록 · 닫으면 다시 안 보임 · 사흘 동안) — 정기 개선 2026-11-22 20:35 */}
      {joinedHere && (
        <NewsNote id={`joined-${admin.companyId}`} href="/admin/settings#admins">
          {admin.companyName} 관리자가 됐어요{ownerName ? ` · 대표 ${ownerName}` : ''} ›
        </NewsNote>
      )}
      {/* 한 계정으로 두 역할: 다른 회사에서 오늘 내 근무 → 근무자 화면 '내 근무'로 바로 (출근·종료는 거기서) */}
      {myShift && (
        <a href="/api/view?to=worker&next=/me" className="card-link flex animate-pop items-center gap-3 p-3.5 ring-emerald-200/80" data-my-shift>
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-lg text-emerald-600">
            <Icon name="clock" />
          </span>
          {/* 세 줄: 언제(근무 중) · 무슨 일 · 어느 회사 (360px에서 회사 이름이 잘리지 않게 따로) */}
          <span className="min-w-0 flex-1 leading-snug">
            <span className="block truncate text-xs font-bold text-emerald-700">
              {/* ✏️ 정기 개선 2026-12-26 20:35: 오늘 그날 시간 (예전: hhmm(myShift.job.end_time) · hhmm(myShift.job.start_time)) */}
              {myShift.working ? `내 근무 중 · ${hhmm(jobDay(myShift.job, today).end_time)}까지` : `오늘 내 근무 · ${hhmm(jobDay(myShift.job, today).start_time)} 시작`}
            </span>
            <b className="block truncate">{myShift.job.title}</b>
            {myShift.job.company?.company_name && <span className="block truncate text-xs text-sub">{myShift.job.company.company_name}</span>}
          </span>
          <span className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap text-white ${myShift.working ? 'bg-rose-500' : 'bg-emerald-600'}`}>
            {myShift.working ? '근무 종료' : '출근하기'}
          </span>
        </a>
      )}
      {otherUnread.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm" data-other-companies>
          <span className="font-semibold text-brand-700">
            <Icon name="building" />{' '}
            {/* ✏️ 정기 개선 2026-12-11 00:35: '|| c.change > 0' 추가 (일정 변경 안 읽음도 확인할 일) */}
            {/* ✏️ 정기 개선 2026-12-14 04:35: '|| c.sick > 0' 추가 (오늘 쉼 · 먼저 귀가도 확인할 일 — 빈자리) */}
            {/* ✏️ 정기 개선 2026-12-15 02:35: '|| c.ot > 0' 추가 (연장 확인 요청도 확인할 일 · 예전: … || c.sick > 0 || c.waiting > 0 …) */}
            {/* ✏️ 정기 개선 2026-12-15 06:35: '|| c.arrive > 0' 추가 (출근 확인 요청도 확인할 일 · 예전: … || c.ot > 0 || c.waiting > 0 …) */}
            {/* ✏️ 정기 개선 2026-12-20 00:35: '|| c.vpay > 0' 추가 (외주 대금 지급일 지남도 확인할 일 · 예전: … || c.nodoc > 0) */}
            {/* ✏️ 정기 개선 2026-12-26 08:35: '|| c.meet > 0' 추가 (집결 장소 없음도 확인할 일 · 예전: … || c.vpay > 0) */}
            {/* ✏️ 정기 개선 2026-12-30 07:35: '|| c.w27 > 0' 추가 (새해 최저 시급보다 낮은 공고도 확인할 일 · 예전: … || c.meet > 0) */}
            {/* ✏️ 정기 개선 2026-12-31 12:35: '|| c.hol > 0' 추가 (공휴일 근무도 확인할 일 · 예전: … || c.w27 > 0) */}
            {otherUnread.some((c) => c.absent > 0 || c.overEnd > 0 || c.change > 0 || c.sick > 0 || c.ot > 0 || c.arrive > 0 || c.waiting > 0 || c.lapsed > 0 || c.unsigned > 0 || c.payLate > 0 || c.join > 0 || c.worked > 0 || c.nodoc > 0 || c.vpay > 0 || c.meet > 0 || c.w27 > 0 || c.hol > 0)
              ? '다른 회사에 확인할 일'
              : otherUnread.some((c) => c.n > 0)
                ? '다른 회사에 새 문의'
                : otherUnread.some((c) => c.today > 0 || c.tomorrow > 0)
                  ? '다른 회사 행사'
                  : '새로 합류한 회사'}
          </span>
          {otherUnread.map((c) => (
            <form key={c.id} action={switchCompany} className="max-w-full">
              <input type="hidden" name="company" value={c.id} />
              {/* 누르면 그 회사로: 새 문의 n · 확정을 기다리는 지원자 n (있는 것만) */}
              {/* ✏️ 정기 개선 2027-01-01 14:35: 360px에서 숫자 칩이 많으면 회사 이름이 '테...'로 잘리던 것 → 칩이 두 줄로 늘어나 숫자들이 둘째 줄로 내려감 (이름은 그대로 다 보임)
                  한 줄에 다 들어가면 예전과 같은 알약 모양·높이 36px (줄 높이 22px + 위아래 7px · 모서리 18px = 반지름 그대로) · 두 줄이면 모서리 둥근 상자
                  글·숫자·순서·누르는 동작은 그대로 · 예전: className={`chip max-w-full${c.joined ? ' relative' : ''}`} */}
              <SubmitButton className={`chip h-auto min-h-9 max-w-full flex-wrap content-center gap-y-0.5 rounded-[18px] py-[7px] leading-[22px]${c.joined ? ' relative' : ''}`} pendingText="바꾸는 중…" track="다른 회사 문의로 바꾸기">
                {/* ✏️ 정기 개선 2026-12-03 13:36: 360px에서 '주식회사 테...'처럼 정작 이름이 잘리던 것 → 화면엔 부르는 이름만 굵게 (뒤 숫자들과 구분 · 주식회사·㈜는 읽어 주기에만 · 길게 누르면 전체 이름)
                    예전: <span className="min-w-0 truncate">{c.name}</span>
                    법인 표시는 1px 안쪽에 숨김 (sr-only는 따로 떨어진 덩어리가 되어 복사·읽기에서 '주식회사↵테스트'로 끊김 → 한 줄 '주식회사 테스트' 그대로) */}
                {(() => {
                  const p = companyParts(c.name)
                  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
                  return (
                    <span className="min-w-0 truncate font-bold" title={c.name} data-other-name={p.core.trim()}>
                      {p.pre && <span className={legal} data-legal>{p.pre}</span>}
                      {p.core}
                      {p.post && <span className={legal} data-legal>{p.post}</span>}
                    </span>
                  )
                })()}
                {/* 사흘 안에 관리자로 승인된 회사 (할 일이 없어도 보임 · 누르면 그 회사로) — 칩 위 모서리에 작은 꼬리표 (회사 이름 자리를 줄이지 않게) — 정기 개선 2026-11-22 20:35 */}
                {c.joined && (
                  <span className="absolute -top-2 left-2.5 animate-pop rounded-full bg-brand-600 px-1.5 text-[10px] leading-4 font-bold whitespace-nowrap text-white" data-other-joined>
                    새로 합류
                  </span>
                )}
                {/* 그 회사 오늘 행사가 시작했는데 아직 안 온 확정자 (지금 현장 일이라 맨 앞 · 회사를 바꾸면 '오늘 진행 행사' 카드에서 전화·근무 시작 버튼)
                    살아 있는 숫자라 작은 점이 깜빡임 (움직임 줄이기면 점만) — 정기 개선 2026-11-26 11:35 */}
                {c.absent > 0 && (
                  <span className="flex shrink-0 animate-pop items-center gap-1 whitespace-nowrap" data-other-absent>
                    <span className="relative flex size-1.5" aria-hidden>
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-rose-400 opacity-75 motion-reduce:hidden" />
                      <span className="relative inline-flex size-1.5 rounded-full bg-rose-500" />
                    </span>
                    미출근 <b className="text-rose-600">{c.absent}</b>
                  </span>
                )}
                {/* ✏️ 정기 개선 2026-11-29 00:36: 그 회사 오늘 종료 시각이 지났는데 근무 종료를 안 누른 사람 (회사를 바꾸면 '근무 종료 안 누름 · 공고 오늘' 할 일 → 오늘 행사 카드의 전화·근무 종료 버튼)
                    처음 보일 때 톡 (0.25초 · 움직임 줄이기면 끔) */}
                {c.overEnd > 0 && (
                  <span className="shrink-0 animate-pop whitespace-nowrap motion-reduce:animate-none" data-other-overend>
                    종료 안 누름 <b className="text-rose-600">{c.overEnd}</b>
                  </span>
                )}
                {/* ✏️ 정기 개선 2026-12-11 00:35 — 새로 추가: 그 회사 오늘·내일 근무 확정자 중 마지막 '🔔 일정 변경'을 아직 안 읽은 사람
                    (회사를 바꾸면 '일정 변경 안 읽음 · 오늘/내일 근무' 할 일 → 공고의 '일정 변경 확인' 칸에서 전화·문자)
                    오늘 근무면 빨강 · 내일만이면 주황 · 처음 보일 때 톡 (0.25초 · 움직임 줄이기면 끔)
                    360px에서 회사 이름이 '둘…'로 잘리지 않게 칩에는 '변경 안 읽음'으로 짧게 ('서명 안 함'·'서류 안 보냄'과 같은 꼴) · 길게 누르면 전체 뜻 */}
                {c.change > 0 && (
                  <span
                    className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] whitespace-nowrap motion-reduce:animate-none"
                    title={`${c.changeToday > 0 ? '오늘' : '내일'} 근무 확정자 중 일정 변경 알림을 안 읽은 사람 ${c.change}명`}
                    data-other-change
                    data-other-change-today={c.changeToday > 0 ? '' : undefined}
                  >
                    변경 안 읽음 <b className={c.changeToday > 0 ? 'text-rose-600' : 'text-amber-600'}>{c.change}</b>
                  </span>
                )}
                {/* ✏️ 정기 개선 2026-12-26 08:35 — 새로 추가: 그 회사 오늘(시작 전)·내일 근무에 확정된 사람이 있는데 집결 장소가 빈 공고 수
                    (회사를 바꾸면 '집결 장소 없음 · 오늘/내일 근무' 할 일 → 공고 고치기의 집결 칸 · 전날·당일 '어디로 가요?' 전화 줄이기)
                    오늘 시작 전이면 빨강 · 내일만이면 주황 · 오늘 근무가 이미 시작했으면 오늘 것은 안 셈 (그 회사 할 일과 같은 기준)
                    '변경 안 읽음'과 같은 꼴로 짧게 · 처음 보일 때 톡 (0.25초 · 움직임 줄이기면 끔) · 길게 누르면 전체 뜻 */}
                {c.meet > 0 && (
                  <span
                    className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] whitespace-nowrap motion-reduce:animate-none"
                    title={`${c.meetToday > 0 ? '오늘' : '내일'} 근무 확정자가 있는데 집결 장소가 비어 있는 공고 ${c.meet}개`}
                    data-other-meet={c.meet}
                    data-other-meet-today={c.meetToday > 0 ? '' : undefined}
                  >
                    집결 없음 <b className={c.meetToday > 0 ? 'text-rose-600' : 'text-amber-600'}>{c.meet}</b>
                  </span>
                )}
                {/* ✏️ 정기 개선 2027-01-02 00:35 — 새로 추가: 그 회사 내일 시작하는 공고 중 확정자가 있는데 '📢 공지'를 한 번도 안 보낸 공고 수
                    (회사를 바꾸면 '공지 안 보냄 · 내일 근무' 할 일 → 그 공고 공지 칸 · 전날 밤 '내일 어디로 몇 시까지?' 문의 줄이기)
                    그 회사 할 일과 같은 규칙(noticeLeftOn · 그 회사 공고·그 회사 문의함만) · 내일 일이라 주황 · 알려 주기만 (보내는 규칙 그대로)
                    다른 칩과 같은 꼴로 짧게 · 처음 보일 때 톡 (0.25초 · 움직임 줄이기면 끔) · 길게 누르면 전체 뜻 */}
                {c.notice > 0 && (
                  <span
                    className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] whitespace-nowrap motion-reduce:animate-none"
                    title={`내일 근무 확정자가 있는데 '📢 공지'를 한 번도 안 보낸 공고 ${c.notice}개`}
                    data-other-notice={c.notice}
                  >
                    공지 안 보냄 <b className="text-amber-600">{c.notice}</b>
                  </span>
                )}
                {/* ✏️ 정기 개선 2026-12-30 07:35 — 새로 추가: 그 회사 진행·예정 공고 중 1/1부터 2027년 최저임금(시급 10,700원)보다 낮아지는 공고 수 (회사를 바꾸면 '2027년 최저임금보다 낮은 공고' 할 일)
                    새해 전에 고칠 공고가 있는 회사를 회사를 바꾸지 않고 알게 · 급하지 않으니 주황 · 알려 주기만 (저장 기준·급여 계산은 그대로)
                    다른 칩과 같은 꼴로 짧게 · 처음 보일 때 톡 (0.25초 · 움직임 줄이기면 끔) · 길게 누르면 전체 뜻 */}
                {c.w27 > 0 && (
                  <span
                    className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] whitespace-nowrap motion-reduce:animate-none"
                    title={`1/1부터 최저 시급 10,700원보다 낮은 진행·예정 공고 ${c.w27}개`}
                    data-other-w27={c.w27}
                  >
                    새해 시급 <b className="text-amber-600">{c.w27}</b>
                  </span>
                )}
                {/* ✏️ 정기 개선 2026-12-14 04:35 — 새로 추가: 그 회사 오늘 행사에서 아파서·다쳐서·개인 사정으로 쉬거나 먼저 귀가한 사람 (같은 사람은 한 번 · 회사를 바꾸면 '오늘 진행 행사' 카드의 '오늘 쉼 · 먼저 귀가' 줄)
                    빈자리를 채울지 볼 수 있게 · 쉼 색(하늘)은 근무자 '이번 주 쉼' 칸과 같음 · 처음 보일 때 톡 (0.25초 · 움직임 줄이기면 끔) · 길게 누르면 전체 뜻 */}
                {c.sick > 0 && (
                  <span
                    className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] whitespace-nowrap motion-reduce:animate-none"
                    title={`오늘 아파서·다쳐서·개인 사정으로 쉬거나 먼저 귀가한 사람 ${c.sick}명`}
                    data-other-sick={c.sick}
                  >
                    쉼 <b className="text-sky-700">{c.sick}</b>
                  </span>
                )}
                {/* ✏️ 정기 개선 2026-12-15 02:35 — 새로 추가: 그 회사 근무자가 '계약 시간 이후 근무를 확인해 주세요'라고 보냈는데 아직 답하지 않은 근무 (회사를 바꾸면 '연장 근무 확인 요청' 할 일 → 출퇴근 탭 그 사람 연장 칸)
                    정산 전에 정해야 금액이 맞음 · 주황(곧 할 일) · 처음 보일 때 톡 (0.25초 · 움직임 줄이기면 끔) · 길게 누르면 전체 뜻 */}
                {c.ot > 0 && (
                  <span
                    className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] whitespace-nowrap motion-reduce:animate-none"
                    title={`근무자가 계약 시간 이후 근무를 확인해 달라고 한 근무 ${c.ot}건 (아직 답 안 함)`}
                    data-other-ot={c.ot}
                  >
                    연장 확인 <b className="text-amber-600">{c.ot}</b>
                  </span>
                )}
                {/* ✏️ 정기 개선 2026-12-15 06:35 — 새로 추가: 그 회사 오늘 행사에 현장에 왔는데 위치 확인이 안 돼 '출근 확인 요청'을 보내고 아직 출근 처리 안 된 사람
                    (회사를 바꾸면 '출근 확인 요청 · 공고' 할 일 → 출퇴근 탭 '출근 처리') · 현장에서 기다리는 중이라 파랑 굵게 · 처음 보일 때 톡 (0.25초 · 움직임 줄이기면 끔) · 길게 누르면 전체 뜻 */}
                {c.arrive > 0 && (
                  <span
                    className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] whitespace-nowrap motion-reduce:animate-none"
                    title={`현장에 왔는데 위치 확인이 안 돼 출근 처리를 기다리는 근무자 ${c.arrive}명 (미출근 수에 들어 있어요)`}
                    data-other-arrive={c.arrive}
                  >
                    출근 확인 <b className="text-brand-700">{c.arrive}</b>
                  </span>
                )}
                {/* 내가 대표인 그 회사에 승인을 기다리는 관리자 가입 신청 (회사를 바꾸면 '관리자 가입 신청 · 승인해 주세요' 할 일 → 관리자 목록) — 정기 개선 2026-11-23 03:35 */}
                {c.join > 0 && (
                  <span className="shrink-0 whitespace-nowrap" data-other-join>
                    관리자 신청 <b className="text-amber-600">{c.join}</b>
                  </span>
                )}
                {/* 그 회사에서 근무자에게 약속한 정산일이 오늘이거나 지났는데 아직 지급 전 (회사를 바꾸면 '급여 지급 전' 할 일에 빨갛게) */}
                {c.payLate > 0 && (
                  <span className="shrink-0 whitespace-nowrap" data-other-paylate>
                    정산일 지남 <b className="text-rose-600">{c.payLate}</b>
                  </span>
                )}
                {/* ✏️ 정기 개선 2026-12-20 00:35 — 새로 추가: 그 회사 외주 대금 중 지급 예정일이 지났는데 아직 지급 안 한 건 (회사를 바꾸면 '외주 대금 지급일 지남' 할 일 → 외주 관리 대금 지급 탭)
                    근무자 '정산일 지남'과 같은 꼴로 짧게 · 빨강 · 처음 보일 때 톡 (0.25초 · 움직임 줄이기면 끔) · 길게 누르면 건수와 금액 */}
                {c.vpay > 0 && (
                  <span
                    className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] whitespace-nowrap motion-reduce:animate-none"
                    title={`외주 대금 지급일이 지났는데 아직 지급 안 한 건 ${c.vpay}건 · ${won(c.vpaySum)}`}
                    data-other-vpay={c.vpay}
                  >
                    대금 지남 <b className="text-rose-600">{c.vpay}</b>
                  </span>
                )}
                {c.n > 0 && (
                  <span className="shrink-0 whitespace-nowrap" data-other-unread-n>
                    문의 <b className="text-rose-600">{c.n}</b>
                  </span>
                )}
                {/* 그 회사 오늘 행사에서 서명 안 한 사람 (서명 전이면 근무 시작이 막힘 — 회사를 바꾸면 '확인할 일' 맨 위에)
                    + 일했는데 서류 서명이 아직인 사람 (회사를 바꾸면 '일했는데 서명 안 함' 할 일 · 같은 사람은 한 번만)
                    칩은 짧게 한 마디로 합쳐서 (회사 이름이 잘리지 않게) — 정기 개선 2026-11-23 16:35 */}
                {c.unsigned + c.worked > 0 && (
                  <span className="shrink-0 whitespace-nowrap" data-other-unsigned data-other-worked={c.worked || undefined}>
                    서명 안 함 <b className="text-rose-600">{c.unsigned + c.worked}</b>
                  </span>
                )}
                {/* 그 회사 오늘·내일 근무 확정자 중 서명 서류가 아직 안 간 사람 (모집 마감 전 · 회사를 바꾸면 '서류 안 보냄 · 공고' 할 일)
                    처음 보일 때 톡 (짧게 · 움직임 줄이기면 끔) — 정기 개선 2026-11-25 02:35 */}
                {c.nodoc > 0 && (
                  <span className="shrink-0 animate-pop whitespace-nowrap" data-other-nodoc>
                    서류 안 보냄 <b className="text-amber-600">{c.nodoc}</b>
                  </span>
                )}
                {c.waiting > 0 && (
                  <span className="shrink-0 whitespace-nowrap" data-other-waiting>
                    대기 <b className="text-amber-600">{c.waiting}</b>
                  </span>
                )}
                {/* 그 회사의 끝난 행사에서 결과를 못 들은 대기 지원자 (그 회사 대시보드 '확인할 일'에서 바로 알림) */}
                {c.lapsed > 0 && (
                  <span className="shrink-0 whitespace-nowrap" data-other-lapsed>
                    결과 안 알림 <b className="text-sub">{c.lapsed}</b>
                  </span>
                )}
                {/* 그 회사에서 오늘 진행하는 행사 · (오늘 것이 없으면) 내일 시작하는 행사 — 회사를 바꿔 보지 않아도 놓치지 않게
                    '미출근'이 보이면 오늘 행사가 있다는 뜻이라 줄임 (칩이 길어져 회사 이름이 잘리지 않게 · 정기 개선 2026-11-26 11:35)
                    ✏️ 정기 개선 2026-12-11 00:35: 오늘 근무 '변경 안 읽음'(빨강)이 보이면 '오늘 행사'도 줄임 · 내일 근무 '변경 안 읽음'만 있으면 '내일 행사'도 줄임 (같은 뜻이 겹침)
                    예전: {c.absent > 0 || c.overEnd > 0 ? null : c.today > 0 ? (…) : (c.tomorrow > 0 && (…))} */}
                {/* ✏️ 정기 개선 2026-12-14 04:35: '|| c.sick > 0' 추가 (오늘 '쉼'이 보이면 오늘 행사가 있다는 뜻이라 '오늘 행사'를 줄임 · 예전: c.absent > 0 || c.overEnd > 0 || c.changeToday > 0 ? null : …) */}
                {/* ✏️ 정기 개선 2026-12-26 08:35: '|| c.meetToday > 0' 추가 (오늘 '집결 없음'(빨강)이 보이면 오늘 행사가 있다는 뜻이라 줄임) · 내일 '집결 없음'만 있으면 '내일 행사'도 줄임 ('c.meet === 0 &&') */}
                {c.absent > 0 || c.overEnd > 0 || c.changeToday > 0 || c.sick > 0 || c.meetToday > 0 ? null : c.today > 0 ? (
                  <span className="shrink-0 whitespace-nowrap" data-other-today>
                    오늘 행사 <b className="text-emerald-600">{c.today}</b>
                  </span>
                ) : (
                  c.tomorrow > 0 &&
                  c.change === 0 &&
                  c.meet === 0 && // ✏️ 정기 개선 2026-12-11 00:35: 'c.change === 0 &&' 추가 · ✏️ 정기 개선 2026-12-26 08:35: 'c.meet === 0 &&' 추가
                  c.notice === 0 && ( // ✏️ 정기 개선 2027-01-02 00:35: 'c.notice === 0 &&' 추가 ('공지 안 보냄'이 보이면 내일 근무가 있다는 뜻이라 '내일 행사'를 줄임 · 예전: c.meet === 0 && ( …)
                    <span className="shrink-0 whitespace-nowrap" data-other-tomorrow>
                      내일 행사 <b className="text-brand-600">{c.tomorrow}</b>
                    </span>
                  )
                )}
                {/* ✏️ 정기 개선 2026-12-31 12:35 — 새로 추가: 그 회사(5인 이상 사업장) 7일 안 공휴일에 근무하는 확정자 수 (회사를 바꾸면 '공휴일 근무' 할 일과 같은 기준)
                    휴일 가산(50%)을 직접 넣어야 하는 회사를 회사를 바꾸지 않고 알게 · 급하지 않으니 주황 · 알려 주기만 (급여 계산·서버 그대로)
                    다른 칩과 같은 꼴로 짧게 '🎌 1/1 n' (날짜는 공휴일 날 · 요일 빼서) · 처음 보일 때 톡 (0.25초 · 움직임 줄이기면 끔) · 길게 누르면 전체 뜻
                    가장 덜 급한 칩이라 맨 끝 · 360px에서 자리가 모자라면 이 칩이 먼저 비켜서 회사 이름·다른 칩은 예전 그대로 (바깥 칸이 먼저 줄고, 칩이 다 안 들어가면 보이지 않는 둘째 줄로 넘어감)
                    -ml-1/pl-1: 칩 사이 간격(gap-1)을 안쪽으로 옮겨 비켜섰을 때 빈 간격도 남지 않게 */}
                {/* ✏️ 정기 개선 2027-01-01 14:35: 칩이 두 줄로 늘어날 수 있게 되어 높이를 한 줄 높이(22px)에 맞춤 — 자리가 모자라면 이제 숨지 않고 둘째 줄로 내려가 다 보임 (그래도 한 줄에 안 들어가면 예전처럼 비켜섬)
                    예전: 바깥 칸·빈 칸·칩 'h-9' · 칩 'leading-9' */}
                {c.hol > 0 && c.holDate && (
                  <span className="-ml-1 flex h-[22px] min-w-0 shrink-[100000] flex-wrap overflow-hidden" data-other-hol-fit>
                    <span aria-hidden className="h-[22px] w-0" />
                    <span
                      className="h-[22px] shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] pl-1 leading-[22px] whitespace-nowrap motion-reduce:animate-none"
                      title={`${fmtDate(c.holDate)} ${c.holName ?? '공휴일'}에 근무하는 확정자 ${c.hol}명 · 5인 이상은 휴일 가산 50%를 직접 넣어요`}
                      data-other-hol={c.hol}
                    >
                      🎌 {Number(c.holDate.slice(5, 7))}/{Number(c.holDate.slice(8, 10))} <b className="text-amber-600">{c.hol}</b>
                    </span>
                  </span>
                )}
              </SubmitButton>
            </form>
          ))}
        </div>
      )}
      {todos.length > 0 && (
        <section className="card animate-pop space-y-2 p-4">
          <h2 className="flex items-center gap-2 font-bold">
            <Icon name="check" className="text-brand-600" />
            확인할 일
            {/* 30초마다 새로 읽을 때 합계가 바뀌면 숫자가 톡 (같으면 그대로 · 움직임 줄이기면 바로) — 정기 개선 2026-11-23 16:35 */}
            {/* ✏️ 정기 개선 2026-12-10 06:35: 합계에서 '서식에 빠진 칸'은 칸 수 대신 서식 1개로 셈 (서식 하나에 7칸이 빠지면 할 일이 7개 늘어 보이던 것 — 사람·건과 칸을 그냥 더함)
                · 숫자 동그라미 색은 가장 급한 줄을 따라감 (빨강 줄이 있으면 빨강 · 주황만 있으면 주황 · 답 기다림만 있으면 파랑) · 바뀌면 색이 0.2초에 걸쳐 바뀜
                예전: key·숫자 = todos.reduce((t, x) => t + x.n, 0) · 늘 bg-rose-500 text-white */}
            <span
              key={todoTotal}
              className={`animate-[pop_0.25s_var(--ease-spring)_both] rounded-full px-2 py-0.5 text-xs font-bold transition-colors duration-200 motion-reduce:transition-none ${TODO_BADGE[todoTone]}`}
              data-todo-total
              data-todo-total-tone={todoTone}
              title={todoTplRows > 0 ? `서식에 빠진 칸은 서식 ${todoTplRows}개로 셌어요` : undefined}
            >
              {todoTotal}
            </span>
          </h2>
          {/* ✏️ 사용자 요청 2026-12-22 "버튼위주로 하고 누르면 나오는 식으로 … 상황별로 버튼을 잘 정리해줘" — 예전: 모든 줄을 한 목록(<ul>)으로 길게 · todos.map
              상황 버튼 4개 (출근 전 · 근무 중 · 끝난 뒤·정산 · 문의·서류 / 휴대폰 2×2 · 넓은 화면 한 줄) · 버튼에 상황 합계 + 가장 급한 줄 한 줄
              누르면 그 상황의 줄만 버튼 아래에 펼침 (한 번에 하나 · details name) · 처음엔 가장 급한 상황 하나만 펼쳐 둠 · 할 일 없는 상황은 흐린 '✓ 할 일 없음' 칸
              버튼 색 = 그 상황에서 가장 급한 줄 (빨강·주황·파랑) · 펼친 버튼은 그 색으로 채움 (0.15초) · 누르는 동안 0.97배 · 숫자가 바뀌면 톡 (0.25초) · 움직임 줄이기면 끔
              줄 하나하나(문구·숫자·링크·버튼)는 예전 그대로 */}
          <div className="relative pt-[9.25rem] md:pt-[4.75rem]" data-todo-sits={sitOpen ?? ''}>
            {/* ✏️ 정기 개선 2027-01-02 15:35: 새로 더함 — 칸 안 줄을 눌러 갔다가 '뒤로' 오면 보던 칸을 다시 펼침 (화면에 그리는 것 없음) */}
            <TodoSitKeep />
            {sits.map((s, si) =>
              s.items.length === 0 ? (
                <div key={s.key} className={`${SIT_POS} flex flex-col justify-center gap-0.5 rounded-xl bg-bg px-3 text-mute`} style={sitAt(si)} data-todo-sit-empty={s.key}>
                  <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold">
                    <Icon name={s.icon} />
                    <span className="min-w-0 truncate">{s.label}</span>
                  </span>
                  <span className="text-[11px]">✓ 할 일 없음</span>
                </div>
              ) : (
                <details key={s.key} name="todo-sit" open={s.key === sitOpen} className="group/sit" data-todo-sit={s.key} data-todo-sit-n={s.n}>
                  <summary
                    className={`${SIT_POS} flex cursor-pointer flex-col justify-center gap-0.5 rounded-xl px-3 ring-1 transition-[background-color,color,box-shadow,transform] duration-150 select-none before:hidden active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100 ${SIT_TONE[s.tone][0]}`}
                    style={sitAt(si)}
                    data-todo-sit-btn={s.key}
                    data-todo-sit-tone={s.tone}
                  >
                    <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-bold">
                      <Icon name={s.icon} />
                      <span className="min-w-0 truncate">{s.label}</span>
                      <b
                        key={s.n}
                        className={`ml-auto shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] rounded-full px-1.5 py-px text-[11px] transition-colors duration-150 motion-reduce:animate-none motion-reduce:transition-none ${SIT_TONE[s.tone][1]}`}
                        data-todo-sit-count
                      >
                        {s.n}
                      </b>
                    </span>
                    {/* ✏️ 정기 개선 2027-01-02 15:35: 버튼 아래 작은 줄이 말 중간에서 잘리지 않게 (예: '새 문의 · 답장해 주세…') — ' · ' 마디마다 따로 놓고 한 줄에 안 들어가는 마디는 통째로 숨김 ('새 문의')
                        첫 마디만 넘칠 때 … · '외 n'은 늘 오른쪽 끝 · 글(innerText)·숨긴 마디도 그대로 (길게 누르면 전체 뜻)
                        예전: <span className="min-w-0 truncate">{s.top.key.startsWith('lapsed-') ? `결과 안 알림 · ${s.top.text}` : s.top.text}</span>
                              {s.items.length > 1 && <span className="shrink-0 whitespace-nowrap">&nbsp;외 {s.items.length - 1}</span>} */}
                    {s.top && (
                      <span className="flex min-w-0 text-[11px] leading-4 opacity-80" data-todo-sit-top>
                        {(() => {
                          const full = s.top.key.startsWith('lapsed-') ? `결과 안 알림 · ${s.top.text}` : s.top.text
                          const segs = full.split(' · ')
                          return (
                            <span className="flex h-4 min-w-0 flex-wrap overflow-hidden" title={full} data-todo-sit-segs={segs.length}>
                              {segs.map((g, gi) =>
                                gi === 0 ? (
                                  <span key={gi} className="max-w-full min-w-0 truncate">
                                    {g}
                                  </span>
                                ) : (
                                  <span key={gi} className="shrink-0 whitespace-nowrap">
                                    {`\u00a0· ${g}`}
                                  </span>
                                ),
                              )}
                            </span>
                          )
                        })()}
                        {s.items.length > 1 && <span className="ml-auto shrink-0 whitespace-nowrap pl-1">외 {s.items.length - 1}</span>}
                      </span>
                    )}
                  </summary>
          <ul className="divide-y divide-line" data-todo-panel={s.key}>
            {s.items.map((t, i) => (
              // 줄이 위에서부터 차례로 살짝 올라옴 (0.25초 · 새로 생긴 일만 다시 올라옴 · 움직임 줄이기면 바로)
              <li
                key={t.key}
                className="flex animate-[rise_0.25s_var(--ease-spring)_both] items-center gap-2"
                style={{ animationDelay: `${Math.min(i, 6) * 30}ms` }}
                data-todo={t.key}
              >
                {/* 같은 화면 아래 칸으로 가는 줄(#이름)은 보통 링크로 — 도착한 칸의 테두리가 한 번 (:target) */}
                {(() => {
                  const Row = t.href.startsWith('#') ? 'a' : Link
                  return (
                <Row href={t.href} className="group/todo flex min-w-0 flex-1 items-center gap-3 py-2.5 text-sm transition active:scale-[0.99]">
                  {/* ✏️ 정기 개선 2026-12-09 17:35: 아이콘 동그라미를 숫자 색에 맞춰 옅게 (빨강=지금 바로 · 주황=곧 · 보라·파랑=답 기다림) — 줄마다 급한 정도가 한눈에
                      누르는 동안 아이콘이 살짝 작아짐 (0.15초 · 움직임 줄이기면 없음) · 예전: bg-bg text-sub 한 가지 회색 */}
                  <span aria-hidden className={`grid size-8 shrink-0 place-items-center rounded-full text-[17px] transition-transform duration-150 group-active/todo:scale-90 motion-reduce:transition-none motion-reduce:group-active/todo:scale-100 ${TODO_TINT[t.tone] ?? 'bg-bg text-sub'}`} data-todo-tint={TODO_TINT[t.tone] ? t.tone.replace(/^text-|-\d+$/g, '') : 'none'}>
                    <Icon name={t.icon} />
                  </span>
                  {t.ask ? (
                    // ✏️ 정기 개선 2026-12-02 02:36: '이름: 물어본 말' 한 줄 · 새 문의가 오면 그 줄만 0.25초 톡 (움직임 줄이기면 없음)
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{t.text}</span>
                      <span key={t.ask.at} className="block animate-[pop_0.25s_var(--ease-spring)_both] truncate text-xs text-mute motion-reduce:animate-none" data-todo-ask>
                        <b className="font-semibold text-sub">{t.ask.name}</b> “{t.ask.line}”
                      </span>
                    </span>
                  ) : t.otWho ? (
                    // ✏️ 정기 개선 2026-12-15 02:35 — 새로 추가: 연장 근무 확인 요청 줄 아래 '이름 (외 n명) · (최대) +n분' — 들어가 보지 않아도 누가 얼마나 더 일했다고 했는지 (금액은 정할 때 출퇴근 탭에서)
                    //   360px에서 분이 잘리지 않게 이름 쪽이 먼저 줄어듦 · 분은 주황 굵게 · 길게 누르면 전체 뜻 · 숫자가 바뀌면 그 줄만 0.25초 톡 (움직임 줄이기면 없음)
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{t.text}</span>
                      <span
                        key={`${t.otWho.name}|${t.otWho.more}|${t.otWho.min}`}
                        className="flex min-w-0 animate-[pop_0.25s_var(--ease-spring)_both] items-baseline gap-1 text-xs text-mute motion-reduce:animate-none"
                        title={`계약 종료 시각 뒤 ${t.otWho.more > 0 ? '가장 길게 ' : ''}${minutesText(t.otWho.min)} 더 일했다고 확인을 요청했어요`}
                        data-todo-ot-who
                      >
                        <span className="min-w-0 truncate">
                          <b className="font-semibold text-sub">{t.otWho.name}</b>
                          {t.otWho.more > 0 && ` 외 ${t.otWho.more}명`}
                        </span>
                        <span className="shrink-0 whitespace-nowrap">
                          ·{' '}
                          <b className="font-semibold text-amber-700" data-todo-ot-min={t.otWho.min}>
                            {t.otWho.more > 0 ? '최대 ' : ''}+{minutesText(t.otWho.min)}
                          </b>
                        </span>
                      </span>
                    </span>
                  ) : t.arriveWho ? (
                    // ✏️ 정기 개선 2026-12-15 06:35 — 새로 추가: 출근 확인 요청 줄 아래 '이름 (외 n명) · HH:MM 도착' — 누가 언제부터 현장에서 기다리는지 들어가 보지 않아도 (가장 먼저 온 사람)
                    //   360px에서 시각이 잘리지 않게 이름 쪽이 먼저 줄어듦 · 기다리는 중이라 작은 파란 점이 은은하게 깜빡 (움직임 줄이기면 점 숨김) · 길게 누르면 잡힌 거리 · 바뀌면 그 줄만 0.25초 톡
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{t.text}</span>
                      <span
                        key={`${t.arriveWho.name}|${t.arriveWho.more}|${t.arriveWho.at}`}
                        className="flex min-w-0 animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 text-xs text-mute motion-reduce:animate-none"
                        title={`${t.arriveWho.at}에 현장에 왔다고 했어요 · ${t.arriveWho.distance != null ? `행사장에서 약 ${t.arriveWho.distance.toLocaleString('ko-KR')}m로 잡힘` : '위치를 못 읽음'}`}
                        data-todo-arrive-who
                      >
                        <span aria-hidden className="relative grid size-1.5 shrink-0 place-items-center motion-reduce:hidden">
                          <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-400 opacity-60" />
                          <span className="relative inline-flex size-1.5 rounded-full bg-brand-600" />
                        </span>
                        <span className="min-w-0 truncate">
                          <b className="font-semibold text-sub">{t.arriveWho.name}</b>
                          {t.arriveWho.more > 0 && ` 외 ${t.arriveWho.more}명`}
                        </span>
                        <span className="shrink-0 whitespace-nowrap">
                          · <b className="font-semibold text-brand-700" data-todo-arrive-at={t.arriveWho.at}>{t.arriveWho.at} 도착</b>
                        </span>
                        {/* ✏️ 정기 개선 2026-12-16 06:35 (새로 추가): 행사장 반경 밖 2km 넘게 잡혔으면 빨간 '약 12km' — 출근 처리 전에 전화로 확인하게 (거리는 원래 길게 눌러야 보였음) */}
                        {t.arriveWho.far && t.arriveWho.distance != null && (
                          <span className="shrink-0 whitespace-nowrap font-bold text-rose-600" data-todo-arrive-far={t.arriveWho.distance}>
                            · 약 {distText(t.arriveWho.distance)}
                          </span>
                        )}
                      </span>
                    </span>
                  ) : t.sub ? (
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{t.text}</span>
                      <span className="block truncate text-xs text-mute">{t.sub}</span>
                    </span>
                  ) : (
                    <span className="min-w-0 flex-1 truncate">{t.text}</span>
                  )}
                  <b className={`shrink-0 ${t.tone}`}>
                    {t.n}
                    {t.unit ?? '명'}
                  </b>
                  {!t.notify && !t.send && (
                    <span aria-hidden className="shrink-0 text-mute">
                      {t.href.startsWith('#') ? '↓' : '›'}
                    </span>
                  )}
                </Row>
                  )
                })()}
                {/* 끝난 행사의 대기 지원자: 공고에 들어가지 않고 여기서 바로 결과 알림 (두 번 눌러 확인 · 누르면 버튼이 넓어지며 확인 문구) */}
                {t.notify && (
                  <form action={rejectWaiting.bind(null, t.notify, false, 'dashboard')} className="shrink-0" data-lapsed-notify>
                    <ConfirmSubmit className="btn-gray btn-sm" confirmText={`${t.n}명에게 알릴까요?`} track="끝난 행사 미선발 알림(대시보드)">
                      미선발 알림
                    </ConfirmSubmit>
                  </form>
                )}
                {/* 서류가 아직 안 간 확정자: 공고에 들어가지 않고 여기서 바로 '보내기' (두 번 눌러 확인 · 보내면 홈에 그대로 안내) — 정기 개선 2026-11-25 04:36 */}
                {t.send && (
                  <form action={issueDocsNow.bind(null, t.send, 'dashboard')} className="shrink-0" data-todo-send>
                    <ConfirmSubmit className="btn-gray btn-sm" confirmText={`${t.n}명에게 보낼까요?`} track="서류 지금 보내기(대시보드)">
                      보내기
                    </ConfirmSubmit>
                  </form>
                )}
              </li>
            ))}
          </ul>
                </details>
              ),
            )}
          </div>
        </section>
      )}
      {/* 인원이 모자란 공고: 흰 카드 + 작은 빨간 점 · 공고마다 한 줄 (사용자 요청 '디자인 더 깔끔하게') */}
      {short.length > 0 && (
        <section className="card animate-pop space-y-1" data-shortage>
          <h2 className="flex items-center gap-2 font-bold">
            {/* 이미 시작한 행사만 남았으면 '곧 시작하는데'가 맞지 않음 */}
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-rose-500" /> {short.every(begun) ? '진행 중인데 인원이 모자라요' : '곧 시작하는데 인원이 모자라요'}
          </h2>
          {/* 처음 모집하는 회사만 짧은 안내 (알릴 예전 근무자가 없어서) */}
          {appsEver === 0 && <p className="text-sm text-sub">아직 지원자가 없어요. 공고 모음 링크를 단톡방에 올리거나 QR을 붙여 모집을 알려 보세요.</p>}
          <ul className="divide-y divide-line">
            {short.map((j) => {
              const gap = j.headcount - (counts[j.id] ?? 0)
              const wait = waitingBy[j.id] ?? 0
              const when = begun(j) ? '진행 중 ·' : j.start_date === today ? '오늘' : j.start_date === tomorrow ? '내일' : fmtDate(j.start_date)
              return (
                <li key={j.id} className="space-y-1.5 py-2.5">
                  <div className="flex items-center gap-2">
                    <Link href={`/admin/jobs/${j.id}?tab=apps`} className="min-w-0 flex-1 truncate font-semibold">
                      {j.title}
                    </Link>
                    {/* ✏️ 정기 개선 2026-12-22 23:35 — 새로 추가: 역할 공고면 이름 뒤에 역할 칩 (이름이 길어 줄어도 칩은 그대로 · 역할 없는 공고는 아무것도 안 그림) */}
                    {roleOf(j) && <RoleChip job={j} title={roleTip(j)} className="shrink-0" />}
                    {/* 인원 미정 공고는 아무도 확정 안 됐을 때만 여기 나옴 → '10명 부족' 대신 '확정 0명' */}
                    <span className="shrink-0 text-sm font-bold text-rose-600" data-short-gap>
                      {headcountTbd(j) ? '확정 0명' : `${gap}명 부족`}
                    </span>
                  </div>
                  {/* ✏️ 정기 개선 2026-12-11 06:35: 정원만큼 칸 막대 — 확정(진한 칸) · 대기(연한 칸, 확정하면 찰 자리) · 빈 칸이 한눈에
                      대기가 있으면 오른쪽에 '대기로 다 채워요'(초록) / '대기 다 확정해도 n명 부족' · 인원 미정 공고는 막대 없음 */}
                  {!headcountTbd(j) && (
                    <div className="flex items-center gap-2" data-short-bar>
                      <SlotBar value={counts[j.id] ?? 0} max={j.headcount} pending={wait} className="min-w-0 flex-1" />
                      {wait > 0 && (
                        <span className={`shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] whitespace-nowrap text-[11px] font-semibold motion-reduce:animate-none ${wait >= gap ? 'text-emerald-700' : 'text-sub'}`} data-short-cover={wait >= gap ? 'full' : gap - wait}>
                          {wait >= gap ? '✓ 대기로 다 채워요' : `대기 다 확정해도 ${gap - wait}명 부족`}
                        </span>
                      )}
                    </div>
                  )}
                  <p className="text-xs text-sub">
                    {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (예전: hhmm(j.start_time)) */}
                    {when} {hhmm(jobDay(j, j.start_date < today ? today : j.start_date).start_time)} 시작 · {headcountTbd(j) ? '인원 미정' : `확정 ${counts[j.id] ?? 0}/${j.headcount}명`} · 대기 {wait}명
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {wait === 0 && appsEver === 0 ? (
                      // 처음 모집하는 회사: 알릴 예전 근무자가 없으니 공고 모음 링크·QR로
                      <Link href="/admin/jobs/poster" className="chip-primary h-8" data-short-share>
                        공고 링크·QR로 알리기
                      </Link>
                    ) : (
                      <Link href={`/admin/jobs/${j.id}?tab=apps`} className="chip-primary h-8">
                        {wait > 0 ? `대기 ${wait}명 확정하러 가기` : '예전 근무자에게 알리기'}
                      </Link>
                    )}
                    {/* 단톡방에 올릴 모집 글을 공고 화면까지 가지 않고 바로 복사 (링크 포함) */}
                    {j.status === 'open' && (
                      <span data-short-copy className="contents">
                        <CopyButton text={recruitText(j, `${shortOrigin}/jobs/${j.id}`, settings.company_name)} label="모집 글 복사" className="chip h-8" />
                      </span>
                    )}
                    {j.status === 'closed' && (
                      <form action={setJobStatus.bind(null, j.id, 'open')}>
                        <SubmitButton className="chip h-8" pendingText="여는 중…">
                          모집 다시 열기
                        </SubmitButton>
                      </form>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      {/* ✏️ 정기 개선 2026-12-14 04:35 — 새로 추가: 여러 날 행사에서 이날만 인원이 모자란 날 (확정 인원은 다 찼지만 그날 근무하는 사람이 모자람)
          확정자가 근무일을 빼거나 아파서·다쳐서·개인 사정으로 그날만 쉬면 위 '인원이 모자라요'에는 안 보여서 빈자리를 놓치던 것
          공고마다 한 줄: 가장 이른 모자란 날 · 그날 칸 막대(확정 진한 칸 · 그날 대기 연한 칸) · 누르면 지원자 탭에서 그날 가능한 사람만
          카드는 0.25초 톡 · 날 표시는 살짝 늦게 톡 (움직임 줄이기면 끔) · 위 카드와 같은 모양 (주황 점 = 하루만) */}
      {dayShort.length > 0 && (
        <section className="card animate-[pop_0.25s_var(--ease-spring)_both] space-y-1 motion-reduce:animate-none" data-day-short={dayShort.length}>
          <h2 className="flex items-center gap-2 font-bold">
            <span aria-hidden className="size-2 shrink-0 rounded-full bg-amber-500" /> 이날만 인원이 모자라요
          </h2>
          <ul className="divide-y divide-line">
            {dayShort.map(({ j, d, n, wait, more }) => {
              const gap = j.headcount - n
              const when = d === today ? '오늘' : d === tomorrow ? '내일' : fmtDate(d)
              const href = `/admin/jobs/${j.id}?tab=apps&day=${d}`
              return (
                <li key={j.id} className="space-y-1.5 py-2.5" data-day-short-job={j.id} data-day-short-date={d}>
                  <div className="flex items-center gap-2">
                    <Link href={href} className="min-w-0 flex-1 truncate font-semibold">
                      {j.title}
                    </Link>
                    {/* ✏️ 정기 개선 2026-12-22 23:35 — 새로 추가: 역할 공고면 이름 뒤에 역할 칩 (역할 없는 공고는 아무것도 안 그림) */}
                    {roleOf(j) && <RoleChip job={j} title={roleTip(j)} className="shrink-0" />}
                    <span className="shrink-0 text-sm font-bold whitespace-nowrap text-rose-600" data-day-short-gap={gap}>
                      <span className="mr-1 inline-block animate-[pop_0.25s_var(--ease-spring)_0.15s_both] rounded-md bg-amber-50 px-1.5 text-xs text-amber-800 ring-1 ring-amber-200 motion-reduce:animate-none" data-day-short-when>
                        {when}
                      </span>
                      {gap}명 부족
                    </span>
                  </div>
                  <div className="flex items-center gap-2" data-day-short-bar>
                    <SlotBar value={n} max={j.headcount} pending={wait} className="min-w-0 flex-1" />
                    {wait > 0 && (
                      <span className={`shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] whitespace-nowrap text-[11px] font-semibold motion-reduce:animate-none ${wait >= gap ? 'text-emerald-700' : 'text-sub'}`} data-day-short-cover={wait >= gap ? 'full' : gap - wait}>
                        {wait >= gap ? '✓ 그날 대기로 채워요' : `대기 다 확정해도 ${gap - wait}명 부족`}
                      </span>
                    )}
                  </div>
                  {/* 대기가 없으면 '그날 대기 0명'은 뺌 (360px에서 '· 외 n일'이 두 줄로 끊기지 않게 · 숫자 0은 막대와 버튼이 이미 말해 줌) */}
                  <p className="text-xs text-sub">
                    {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (예전: hhmm(j.start_time)) */}
                    {fmtDate(d)} {hhmm(jobDay(j, d).start_time)} 시작 · 이날 확정 {n}/{j.headcount}명{wait > 0 && ` · 그날 대기 ${wait}명`}
                    {more > 0 && (
                      <span className="whitespace-nowrap" data-day-short-more={more}>
                        {' '}
                        · 외 {more}일
                      </span>
                    )}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <Link href={wait > 0 ? href : `/admin/jobs/${j.id}?tab=apps`} className="chip-primary h-8" data-day-short-go>
                      {wait > 0 ? `그날 대기 ${wait}명 보기` : '예전 근무자에게 알리기'}
                    </Link>
                    {j.status === 'open' && (
                      <span data-day-short-copy className="contents">
                        <CopyButton text={recruitText(j, `${shortOrigin}/jobs/${j.id}`, settings.company_name)} label="모집 글 복사" className="chip h-8" />
                      </span>
                    )}
                    {j.status === 'closed' && (
                      <form action={setJobStatus.bind(null, j.id, 'open')}>
                        <SubmitButton className="chip h-8" pendingText="여는 중…">
                          모집 다시 열기
                        </SubmitButton>
                      </form>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      {/* 새 회사: 무엇부터 하면 되는지 (다 하면 사라짐) */}
      {showStart && (
        <section className="card space-y-3 p-4" data-start-steps>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold">🚀 해피워크 시작하기</h2>
            <span className="shrink-0 text-sm font-bold text-brand-600">
              {startDone}/{startSteps.length}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-bg">
            <div className="h-full origin-left animate-grow rounded-full bg-brand-500" style={{ width: `${Math.round((startDone / startSteps.length) * 100)}%` }} />
          </div>
          {/* ✏️ 정기 개선 2026-12-04 07:36: 지난번 본 뒤 새로 끝낸 단계만 ✓ 0.25초 톡 · 줄 잠깐 초록 · '방금 완료' (아래 data-step-* 표시를 씀 · 예전엔 그냥 '완료') */}
          <StartDonePop companyId={admin.companyId} done={startSteps.filter((st) => st.done).map((st) => st.key)} />
          <ol className="divide-y divide-line">
            {startSteps.map((st, i) => {
              // 아직 안 한 첫 단계 = 지금 할 일 (연한 바탕 + 진한 번호로 어디부터 하면 되는지 바로 보이게)
              const next = !st.done && startSteps.findIndex((x) => !x.done) === i
              return (
              // ✏️ 정기 개선 2026-12-04 07:36: data-step-key (예전: <li key={st.key}>)
              <li key={st.key} data-step-key={st.key}>
                <Link
                  href={st.href}
                  className={`flex items-center gap-3 py-2.5 transition active:scale-[0.99] ${next ? '-mx-2 my-1 rounded-xl bg-brand-50/70 px-2 ring-1 ring-brand-100' : ''}`}
                  data-done={st.done ? '1' : undefined}
                  data-next-step={next ? '' : undefined}
                >
                  <span
                    aria-hidden
                    data-step-check={st.done ? '' : undefined} // ✏️ 정기 개선 2026-12-04 07:36
                    className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold ${st.done ? 'bg-emerald-500 text-white' : next ? 'bg-brand-600 text-white' : 'bg-brand-50 text-brand-700'}`}
                  >
                    {st.done ? '✓' : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    {st.key === 'info' && !st.done ? (
                      // ✏️ 정기 개선 2026-11-27 17:36: 제목 옆 4칸 막대 (계약서에 들어가는 4가지 중 채운 만큼 · 칸마다 0.25초씩 차오름 · 움직임 줄이기면 바로)
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-sm font-bold">{st.title}</span>
                        <span className="flex shrink-0 gap-0.5" role="img" aria-label={`4가지 중 ${4 - missingInfo.length}가지 채움`} data-info-bar={4 - missingInfo.length}>
                          {[0, 1, 2, 3].map((k) => (
                            <span key={k} className="h-1.5 w-2.5 overflow-hidden rounded-full bg-brand-100">
                              {k < 4 - missingInfo.length && (
                                <span className="block h-full origin-left animate-[grow_0.25s_ease-out_both] rounded-full bg-brand-500" style={{ animationDelay: `${k * 60}ms` }} />
                              )}
                            </span>
                          ))}
                        </span>
                      </span>
                    ) : (
                      <span className={`block truncate text-sm font-bold ${st.done ? 'text-mute line-through' : ''}`}>{st.title}</span>
                    )}
                    {/* ✏️ 정기 개선 2026-12-04 07:36: data-step-desc (방금 끝낸 단계는 '방금 완료'로) · 예전: <span className="block truncate text-xs text-sub">…</span> */}
                    <span className="block truncate text-xs text-sub" data-step-desc>
                      {st.done ? '완료' : st.desc}
                    </span>
                  </span>
                  {next ? (
                    <span className="shrink-0 rounded-full bg-brand-600 px-2.5 py-1 text-xs font-bold text-white">지금 하기</span>
                  ) : (
                    !st.done && (
                      <span aria-hidden className="shrink-0 text-mute">
                        ›
                      </span>
                    )
                  )}
                </Link>
                {/* ✏️ 정기 개선 2026-12-03 13:36: '첫 공고 올리기' 바로 아래 — 또는 내 다른 회사 공고로 시작 (누르면 새 공고 화면의 '내 다른 회사 공고로 시작'이 펼쳐진 채로)
                    회사 이름은 부르는 이름만 (길게 누르면 전체) · 공고 제목은 안 보임 · 360px에서 잘리지 않게 두 덩어리로 줄바꿈 · 0.25초 올라옴 (움직임 줄이기면 바로) */}
                {st.key === 'job' && !st.done && startImport && (
                  <Link
                    href="/admin/jobs/new?import=1"
                    className="mb-2 flex animate-[rise_0.25s_var(--ease-spring)_both] items-center gap-3 rounded-xl bg-white px-3 py-2.5 ring-1 ring-brand-100 transition active:scale-[0.99] motion-reduce:animate-none"
                    data-start-import={startImport.n}
                  >
                    <CompanyMark name={startImport.first} className="size-8 rounded-full text-sm" />
                    <span className="min-w-0 flex-1 leading-snug">
                      <b className="block text-sm">또는 내 다른 회사 공고로 시작</b>
                      <span className="block text-xs break-keep text-sub" title={startImport.first} data-start-import-from>
                        <span className="inline-block">
                          {companyParts(startImport.first).core.trim()}
                          {startImport.more > 0 ? ` 외 ${startImport.more}곳` : ''} 공고 {startImport.n}개
                        </span>{' '}
                        <span className="inline-block">· 날짜만 바꿔 올려요</span>
                      </span>
                    </span>
                    <span aria-hidden className="shrink-0 font-bold text-brand-600">
                      ›
                    </span>
                  </Link>
                )}
                {/* ✏️ 정기 개선 2026-12-31 08:35 (새로 추가): '함께 일할 관리자 초대' 바로 아래 — 내 다른 회사 관리자 중 이 회사엔 아직 없는 사람이 있으면 한 줄
                    누르면 회사 설정 '내 다른 회사 관리자 · 문자로 초대' 칸으로 내려가 테두리가 한 번 퍼짐 · 이름·수만 (번호는 안 보임)
                    대표만 · 최고 관리자로 둘러본 회사는 없음 · 내 소속 회사만 · 360px에서 두 덩어리로 줄바꿈 · 0.25초 올라옴 (움직임 줄이기면 바로) */}
                {st.key === 'team' && !st.done && startTeam && (
                  <Link
                    href="/admin/settings#sib-invite"
                    className="mb-2 flex animate-[rise_0.25s_var(--ease-spring)_both] items-center gap-3 rounded-xl bg-white px-3 py-2.5 ring-1 ring-brand-100 transition active:scale-[0.99] motion-reduce:animate-none"
                    data-start-team={startTeam.n}
                  >
                    <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
                      {startTeam.names[0].slice(0, 1)}
                    </span>
                    <span className="min-w-0 flex-1 leading-snug">
                      <b className="block text-sm">내 다른 회사 관리자 {startTeam.n}명</b>
                      <span className="block text-xs break-keep text-sub" data-start-team-names>
                        <span className="inline-block">
                          {startTeam.names[0]}
                          {startTeam.n > 1 ? ` 외 ${startTeam.n - 1}명` : ''}
                        </span>{' '}
                        <span className="inline-block">· 문자로 바로 초대해요</span>
                      </span>
                    </span>
                    <span aria-hidden className="shrink-0 font-bold text-brand-600">
                      ›
                    </span>
                  </Link>
                )}
              </li>
              )
            })}
          </ol>
          {shareNow && (
            <div className="space-y-2.5 rounded-2xl bg-brand-50 px-3.5 py-3" data-start-share>
              <p>
                <b className="block text-sm">공고 모음 링크를 단톡방에 올려 주세요</b>
                <span className="block text-xs text-sub">근무자가 이 링크로 보고 바로 지원해요</span>
              </p>
              <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
                <CopyButton text={companyLink} label="링크 복사" className="btn-gray btn-sm" />
                <ShareButton title={`${admin.companyName} 모집 공고`} text={`${admin.companyName} 모집 공고 모음`} path={`/?co=${admin.companyId}`} className="btn-primary btn-sm" />
                {/* 현장·게시판에 붙일 인쇄용 QR */}
                <Link href="/admin/jobs/poster" className="btn-gray btn-sm" data-start-qr>
                  QR
                </Link>
              </div>
            </div>
          )}
        </section>
      )}
      {!fresh && (
      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4" data-dash-stats>
        <Stat label="지금 근무 중" value={working.length} href="/admin/jobs" icon="working" tone="bg-emerald-50 text-emerald-600" />
        <Stat label="확정 대기 지원" value={pendingTotal} href="#pending" icon="pending" tone="bg-amber-50 text-amber-600" />
        <Stat label="서명 대기 서류" value={pendingDocs.count ?? 0} href="/admin/docs?status=pending" icon="docs" tone="bg-brand-50 text-brand-600" />
        <Stat label={admin.companyVerified ? '가입 근무자' : '우리 지원자'} value={workerCount.count ?? 0} href="/admin/workers" icon="people" tone="bg-gray-100 text-sub" />
      </div>
      )}

      {!fresh && (
      <section>
        <h2 className="section-title">오늘 진행 행사</h2>
        {todayJobs.length === 0 ? (
          <Empty icon="🗓️" title="오늘 진행하는 행사가 없어요">
            <Link href="/admin/jobs" className="font-semibold text-brand-600">
              공고 보기 →
            </Link>
          </Empty>
        ) : (
          // ✏️ 정기 개선 2026-12-24 21:35: grid-cols-1 더함 — 320px 폰에서 근무 시간 막대 글자(☕ 휴게 · 종료까지)가 칸을 333px로 넓혀 화면이 옆으로 밀리던 것 막기 (예전: className="stagger grid gap-3 md:grid-cols-2")
          <div className="stagger grid grid-cols-1 gap-3 md:grid-cols-2">
            {todayJobs.map((j) => (
              <div key={j.id} id={`today-${j.id}`} className="card scroll-mt-24 space-y-3" data-today-job data-target-ring>
                <Link href={`/admin/jobs/${j.id}?tab=att&date=${today}`} className="block transition active:scale-[0.99]">
                {/* ✏️ 정기 개선 2026-12-22 23:35: 역할 공고면 이름 뒤에 역할 칩 (역할 없는 공고는 그대로)
                    예전: <p className="font-bold">{j.title}</p> */}
                <p className="font-bold">{j.title}{roleOf(j) && <>{' '}<RoleChip job={j} title={roleTip(j)} /></>}</p>
                <p className="text-sm text-sub">
                  {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: scheduleText(j)) */}
                  {scheduleText({ ...j, ...jobDay(j, today) })}
                  {j.location_name && ` · ${j.location_name}`}
                </p>
                <p className="mt-3 flex items-baseline justify-between gap-2 text-sm">
                  {!started(j) && !(workingBy[j.id] ?? 0) ? (
                    // 시작 전: '근무 중 0명' 대신 시작 시각과 남은 시간 (30초마다 줄어듦)
                    // 시작 시각은 굵게 한 줄 · 남은 시간은 아래 작은 줄 (한 줄로 이으면 오른쪽 '확정·모집'까지 두 줄로 꺾임)
                    <span className="min-w-0 font-bold text-brand-600" data-today-before>
                      {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: hhmm(j.start_time) · kstAt(today, j.start_time)) */}
                      {hhmm(jobDay(j, today).start_time)} 시작
                      <StartsIn startAt={dayStart(j, today).toISOString()} serverNow={Date.now()} />
                    </span>
                  ) : (
                  <span className="font-bold text-emerald-600">
                    {/* ✏️ 정기 개선 2027-01-02 08:35: 숫자 칸을 누르면 카드 대신 출퇴근 탭에서 그 상태인 사람만 (?st=working / ?st=absent · 공고 위 숫자와 같은 주소)
                        1명 이상일 때만 점선 밑줄 + 눌림 0.15초 / 0명은 흐리게 (글자는 그대로). 예전:
                        근무 중 <LiveNumber value={workingBy[j.id] ?? 0} />명
                        {started(j) && (absentBy[j.id] ?? 0) > 0 && (
                          <span className="ml-2 text-rose-600">
                            미출근 <LiveNumber value={absentBy[j.id]} />명
                          </span>
                        )} */}
                    <HomeCountGo st="working" n={workingBy[j.id] ?? 0} href={`/admin/jobs/${j.id}?tab=att&date=${today}&st=working#att-stats`}>
                      근무 중 <LiveNumber value={workingBy[j.id] ?? 0} />명
                    </HomeCountGo>
                    {started(j) && (absentBy[j.id] ?? 0) > 0 && (
                      <span className="ml-2 text-rose-600">
                        <HomeCountGo st="absent" n={absentBy[j.id]} href={`/admin/jobs/${j.id}?tab=att&date=${today}&st=absent#att-stats`}>
                          미출근 <LiveNumber value={absentBy[j.id]} />명
                        </HomeCountGo>
                      </span>
                    )}
                  </span>
                  )}
                  <span className="shrink-0 text-mute">
                    확정 {counts[j.id] ?? 0}명 · {headcountTbd(j) ? '인원 미정' : `모집 ${j.headcount}명`}
                  </span>
                </p>
                <SlotBar value={workingBy[j.id] ?? 0} max={counts[j.id] ?? 0} color="bg-emerald-500" className="mt-2" />
                {/* ✏️ 정기 개선 2026-12-20 04:35 — 새로 추가: 시작한 뒤에만 근무 시간 막대 (09:00 ─ 지금 점 ─ '종료까지 n시간 n분 · 18:00' / 끝나면 '18:00 끝')
                    30초마다 점이 움직임 · 처음 0.25초 차오름 · 움직임 줄이기면 없음 · 시작 전에는 위 '시작까지'가 있어서 안 띄움 (예전: 사람 수 막대만) */}
                {started(j) && (
                  <DayTrack
                    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: kstAt(today, j.start_time))
                    startAt={dayStart(j, today).toISOString()}
                    endAt={scheduledEnd(j, today).toISOString()}
                    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (예전: hhmm(j.start_time) · hhmm(j.end_time))
                    start={hhmm(jobDay(j, today).start_time)}
                    end={hhmm(jobDay(j, today).end_time)}
                    serverNow={Date.now()}
                    className="mt-2.5"
                    // ✏️ 정기 개선 2026-12-24 00:35 (새로 더함): 공고에 적힌 휴게 시간 칸 + 쉬는 중이면 '☕ 쉬는 시간 · 13:00까지' (공고 글 그대로 · 계산 규칙은 그대로)
                    brk={breakAt(j.conditions, today, dayStart(j, today), scheduledEnd(j, today))} // ✏️ 정기 개선 2026-12-26 20:35: 휴게 칸도 그날 시작 시각 기준 (예전: kstAt(today, j.start_time))
                    endOpen={isEndOpen(j)} // ✏️ 정기 개선 2026-12-29 17:35 (새로 더함): '행사 끝날 때까지' 공고면 '예정 종료까지' · 지나면 '⏳ 예정 HH:MM 지남'
                  />
                )}
                </Link>
                {/* 시작했는데 아직 안 온 사람: 이름을 누르면 바로 전화 (출퇴근 탭까지 가지 않게) */}
                {callJobs.includes(j) && (
                  <div className="flex flex-wrap items-center gap-1.5" data-absent-call>
                    <span className="text-xs font-semibold text-rose-600">미출근</span>
                    {absentIds[j.id].slice(0, 3).map((id, i) => {
                      const u = callUsers.get(id)
                      // 늦는다고 알렸으면 도착 예정 시각 · 현장 위치 확인을 요청했으면 '현장' (이미 연락 온 사람 — 전화할 사람과 구분 · 정기 개선 2026-11-26 15:35)
                      const told = toldOf.get(`${j.id}|${id}`)
                      // ✏️ 정기 개선 2026-12-24 08:35 (새로 추가): 연락이 없는데 지금 다른 곳(이 회사 다른 공고 · 내가 소속된 다른 회사)에서 근무 중이면 '· 다른 공고 근무 중' / '· ○○ 근무 중'
                      //   늦어요·현장 연락이 있으면 그 글을 그대로 (예전 표시 그대로) · 0.25초 톡 · 움직임 줄이기면 없음
                      const live = told ? undefined : liveElse.get(`${j.id}|${id}`)
                      return u?.phone ? (
                        <a
                          key={id}
                          href={`tel:${u.phone}`}
                          className="chip animate-pop gap-1 py-1 text-xs"
                          style={{ animationDelay: `${i * 40}ms` }}
                          // ✏️ 정기 개선 2026-12-24 08:35: live면 ' · 지금 다른 곳에서 근무 중' 더함 (예전: 늦어요·현장 연락만)
                          aria-label={`${u.name}에게 전화${told ? (told.kind === 'late' ? ` · ${told.eta ?? ''} 도착 예정` : ' · 현장 도착 확인 요청') : live ? ` · 지금 ${live.co ?? `‘${live.title}’`}에서 근무 중` : ''}`}
                          data-absent-told={told?.kind}
                          data-absent-live={live ? (live.co ? 'sib' : 'same') : undefined}
                          title={live ? `지금 ${live.co ?? `‘${live.title}’`}에서 근무 중 · ${kstTime(new Date(live.at).toISOString())}부터` : undefined}
                        >
                          <Icon name="phone" className="text-emerald-600" /> {u.name}
                          {told && (
                            <span className={`font-semibold whitespace-nowrap ${told.kind === 'late' ? 'text-amber-700' : 'text-brand-700'}`}>
                              · {told.kind === 'late' ? (told.eta ? `${told.eta} 도착` : '늦어요') : '현장'}
                            </span>
                          )}
                          {live && (
                            <span className="inline-flex min-w-0 items-center whitespace-nowrap font-semibold text-sky-700 animate-pop [animation-duration:250ms] motion-reduce:animate-none" data-absent-live-text>
                              ·&nbsp;<span className="max-w-[6.5em] truncate">{live.co ?? '다른 공고'}</span>&nbsp;근무 중
                            </span>
                          )}
                        </a>
                      ) : null
                    })}
                    {absentIds[j.id].length > 3 && (
                      <Link href={`/admin/jobs/${j.id}?tab=att&date=${today}`} className="text-xs font-semibold text-brand-600">
                        외 {absentIds[j.id].length - 3}명 →
                      </Link>
                    )}
                  </div>
                )}
                {/* 안 온 사람에게 앱 '근무 시작' 버튼을 한 번에 (두 번 눌러 보냄 · 대시보드에 그대로 · 늦는다고 알린 사람은 서버에서 뺌)
                    오늘 이미 보냈으면 보낸 시각을 함께 — 정기 개선 2026-11-26 09:35 */}
                {/* 늦어요·현장 확인 요청을 보낸 사람만 남았으면 보낼 사람이 없어 줄을 숨김 (확인 문구 숫자도 실제로 받는 사람 수) */}
                {callJobs.includes(j) && nudgeN(j.id) > 0 && (
                  <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5" data-absent-nudge>
                    <span className="min-w-0 truncate text-xs text-sub">
                      {nudgedAt.has(j.id) ? (
                        <span className="inline-block animate-pop font-semibold text-emerald-700" data-absent-nudged>
                          ✓ {kstTime(nudgedAt.get(j.id)!)} 근무 시작 버튼 보냄
                        </span>
                      ) : (
                        <>앱으로 근무 시작 버튼 보내기</>
                      )}
                    </span>
                    <form action={nudgeWorkers.bind(null, j.id, 'clockin', today, 'dashboard')} className="shrink-0">
                      <ConfirmSubmit className="btn-gray btn-sm" confirmText={`${nudgeN(j.id)}명에게 보낼까요?`} track="근무 시작 버튼(대시보드)">
                        {nudgedAt.has(j.id) ? '다시 보내기' : '보내기'}
                      </ConfirmSubmit>
                    </form>
                  </div>
                )}
                {/* ✏️ 사용자 요청 2026-12-12 "관리자가 일정변경이 된거면 종료를 안누름이 아니라 변경동의가 나와야지" — 새로 추가:
                    동의 전 시간으로는 끝났지만 더 늦게 끝나는 근무시간 변경에 답을 기다리는 사람 → '변경 동의 기다림 · HH:MM까지로' + 이름(전화) + 출퇴근 탭 '현장 동의 받음'으로
                    (파란 줄 · 칩 톡 0.25초 · 움직임 줄이기면 없음 · 이 사람들은 아래 '종료 안 누름'에 안 셈) */}
                {waitJobs.includes(j) && (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-2.5" data-shift-wait-row>
                    <span className="text-xs font-semibold whitespace-nowrap text-brand-700" data-shift-wait-label>
                      <Icon name="clock" /> 변경 동의 기다림{waitEnd(j.id) ? ` · ${waitEnd(j.id)}까지로` : ''}
                    </span>
                    {waitIds[j.id].slice(0, 3).map((id, i) => {
                      const u = callUsers.get(id)
                      return u?.phone ? (
                        <a
                          key={id}
                          href={`tel:${u.phone}`}
                          className="chip animate-pop gap-1 py-1 text-xs [animation-duration:250ms] motion-reduce:animate-none"
                          style={{ animationDelay: `${i * 40}ms` }}
                          aria-label={`${u.name}에게 전화`}
                          data-shift-wait-call
                        >
                          <Icon name="phone" className="text-emerald-600" /> {u.name}
                        </a>
                      ) : null
                    })}
                    <Link href={`/admin/jobs/${j.id}?tab=att&date=${today}&shift=1#shift`} className="ml-auto text-xs font-semibold whitespace-nowrap text-brand-600" data-shift-wait-link>
                      {waitIds[j.id].length > 3 ? `외 ${waitIds[j.id].length - 3}명 · ` : ''}동의 확인 →
                    </Link>
                  </div>
                )}
                {/* ✏️ 정기 개선 2026-11-28 21:36: 종료 시각이 지났는데 아직 근무 종료를 안 누른 사람 — 이름을 누르면 전화 · 앱으로 '근무 종료' 버튼 (두 번 눌러 보냄 · 대시보드 그 카드로 돌아옴)
                    아래 '행사 종료하기'(종료 시각으로 한꺼번에 종료)는 그대로 — 근무자가 직접 누르게 먼저 알릴 수 있게 */}
                {overJobs.includes(j) && (
                  <div className="space-y-2.5 border-t border-line pt-2.5" data-over-end>
                    <div className="flex flex-wrap items-center gap-1.5" data-over-call>
                      <span className="text-xs font-semibold whitespace-nowrap text-rose-600">
                        종료 안 누름{overEnd(j.id) ? ` · ${overEnd(j.id)} 지남` : ''}
                      </span>
                      {overIds[j.id].slice(0, 3).map((id, i) => {
                        const u = callUsers.get(id)
                        return u?.phone ? (
                          <a
                            key={id}
                            href={`tel:${u.phone}`}
                            className="chip animate-pop gap-1 py-1 text-xs motion-reduce:animate-none"
                            style={{ animationDelay: `${i * 40}ms` }}
                            aria-label={`${u.name}에게 전화`}
                          >
                            <Icon name="phone" className="text-emerald-600" /> {u.name}
                          </a>
                        ) : null
                      })}
                      {overIds[j.id].length > 3 && (
                        <Link href={`/admin/jobs/${j.id}?tab=att&date=${today}`} className="text-xs font-semibold text-brand-600">
                          외 {overIds[j.id].length - 3}명 →
                        </Link>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2" data-over-nudge>
                      <span className="min-w-0 truncate text-xs text-sub">
                        {overNudgedAt.has(j.id) ? (
                          <span className="inline-block animate-pop font-semibold text-emerald-700 motion-reduce:animate-none" data-over-nudged>
                            ✓ {kstTime(overNudgedAt.get(j.id)!)} 근무 종료 버튼 보냄
                          </span>
                        ) : null}
                        {/* ✏️ 정기 개선 2026-11-29 02:36: 받은 사람 중 몇 명이 읽었는지 (다 읽으면 초록 · 숫자가 바뀌면 톡 0.25초 · 움직임 줄이기면 없음) */}
                        {overNudgedAt.has(j.id) && (overNudgedRead.get(j.id)?.n ?? 0) > 0 ? (
                          <span
                            key={overNudgedRead.get(j.id)!.read}
                            className={`ml-1 inline-block animate-pop font-semibold whitespace-nowrap [animation-duration:250ms] motion-reduce:animate-none ${overNudgedRead.get(j.id)!.read >= overNudgedRead.get(j.id)!.n ? 'text-emerald-700' : 'text-sub'}`}
                            data-over-read
                          >
                            · 읽음 {overNudgedRead.get(j.id)!.read}/{overNudgedRead.get(j.id)!.n}
                          </span>
                        ) : null}
                        {overNudgedAt.has(j.id) ? null : <>앱으로 근무 종료 버튼 보내기</>}
                      </span>
                      <form action={nudgeWorkers.bind(null, j.id, 'clockout', today, 'dashboard')} className="shrink-0">
                        <ConfirmSubmit className="btn-gray btn-sm" confirmText={`${openToday[j.id] ?? overIds[j.id].length}명에게 보낼까요?`} track="근무 종료 버튼(대시보드)">
                          {overNudgedAt.has(j.id) ? '다시 보내기' : '보내기'}
                        </ConfirmSubmit>
                      </form>
                    </div>
                  </div>
                )}
                {/* ✏️ 정기 개선 2026-12-29 19:35 — 새로 추가: '행사 끝날 때까지' 공고에서 예정 종료가 지났지만 아직 재촉하지 않을 때 (위 빨간 '종료 안 누름' 대신)
                    예정 시각은 위 근무 시간 막대에 '⏳ 예정 HH:MM 지남'으로 이미 있어서 다시 안 적음 · 행사가 끝나면 누를 버튼만 한 줄
                    보내면 받은 사람은 예전처럼 '종료 안 누름 · 읽음 n/m'으로 옮겨 감 · 0.25초 올라옴 (움직임 줄이기면 없음) */}
                {(calmIds[j.id]?.length ?? 0) > 0 && !overJobs.includes(j) && (
                  <div className="flex animate-rise items-center justify-between gap-2 border-t border-line pt-2.5 [animation-duration:250ms] motion-reduce:animate-none" data-end-open-calm>
                    <span className="min-w-0 truncate text-xs text-sub" data-lg-wrap>
                      <b className="font-semibold text-brand-700">행사 진행 중</b> · {calmIds[j.id].length}명
                    </span>
                    <form action={nudgeWorkers.bind(null, j.id, 'clockout', today, 'dashboard')} className="shrink-0">
                      <ConfirmSubmit className="btn-gray btn-sm" confirmText={`${openToday[j.id] ?? calmIds[j.id].length}명에게 보낼까요?`} track="근무 종료 버튼(대시보드)">
                        끝나면 종료 버튼
                      </ConfirmSubmit>
                    </form>
                  </div>
                )}
                {/* ✏️ 정기 개선 2026-12-13 18:35 — 새로 추가: 오늘 아파서·다쳐서·개인 사정으로 쉬는 사람 · 먼저 귀가한 사람 (이름 · 사유 칩 3명까지 → 출퇴근 탭 '이날 쉼' 상자로)
                    결근·미출근에는 안 셈 · 칩 톡 0.25초 차례로 · 움직임 줄이기면 없음 */}
                {sickOfJob(j.id).all.length > 0 &&
                  (() => {
                    const sk = sickOfJob(j.id)
                    return (
                      <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-2.5" data-today-sick>
                        <span className="text-xs font-semibold whitespace-nowrap text-sky-700" data-today-sick-label>
                          {[sk.rest.length ? `오늘 쉼 ${sk.rest.length}` : '', sk.left.length ? `먼저 귀가 ${sk.left.length}` : ''].filter(Boolean).join(' · ')}
                        </span>
                        {sk.all.slice(0, 3).map((p, i) => (
                          <span
                            key={`${p.uid}|${p.left}`}
                            className="chip animate-pop gap-1 py-1 text-xs [animation-duration:250ms] motion-reduce:animate-none"
                            style={{ animationDelay: `${i * 40}ms` }}
                            data-today-sick-name={p.left ? 'left' : 'rest'}
                          >
                            {p.name}
                            <span className={`font-normal whitespace-nowrap ${p.reason === '다쳐서' ? 'text-amber-700' : p.reason === '개인 사정으로' ? 'text-slate-600' : 'text-sky-700'}`}>
                              {sickWord(p.reason)}
                              {p.left ? ' 귀가' : ''}
                            </span>
                          </span>
                        ))}
                        <Link
                          href={`/admin/jobs/${j.id}?tab=att&date=${today}${sk.rest.length ? '#sick-rest' : ''}`}
                          className="ml-auto text-xs font-semibold whitespace-nowrap text-brand-600"
                          data-today-sick-link
                        >
                          {sk.all.length > 3 ? `외 ${sk.all.length - 3}명 · ` : ''}출퇴근 보기 →
                        </Link>
                      </div>
                    )
                  })()}
                {/* 지금 할 일 큰 버튼 (출석 체크 · 오늘 근무 마무리 · 행사 종료하기) */}
                <JobActions job={j} today={today} working={workingBy[j.id] ?? 0} compact />
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      {!fresh && (
      <section id="pending">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="section-title mb-0">
            확정 대기 지원자{pendingTotal > 0 && <span className="ml-1.5 text-brand-600 tabular-nums">{pendingTotal}</span>}
          </h2>
          {/* 여러 명을 한 번에: 보이는 지원자를 모두 고른 뒤 아래 막대에서 확정·미선발 */}
          {pendingApps.length > 1 && <PickAll label="모두 고르기" />}
        </div>
        {/* 우리 회사 답변 시간(근무자 공고 화면에도 보임) · 가장 오래 기다린 지원자 — 빨리 답하게 */}
        {waitLine && (
          <p className="-mt-2 mb-3 truncate text-xs text-mute" title="'보통 n시간 내 답변'은 지원한 근무자의 공고 화면에도 보여요" data-dash-wait>
            {waitLine}
          </p>
        )}
        {/* 처음 확정하는 회사: 누르면 무엇이 일어나는지 접어 둠 (확정·미선발·보류 차이 · 한 번이라도 확정하면 사라짐) — 정기 개선 2026-11-22 18:35 */}
        {firstConfirm && (
          <details className="group mb-3 rounded-2xl bg-brand-50 px-4 py-2.5 text-sm text-brand-900" data-first-confirm>
            <summary className="tap cursor-pointer font-semibold text-brand-700">처음이세요? 확정하면 이렇게 돼요</summary>
            <ul className="mt-2 space-y-1.5 group-open:animate-[slide-down_0.22s_ease-out_both]" data-first-confirm-rows>
              {/* 서류는 확정할 때가 아니라 모집이 끝나면 감 (사용자 요청 2026-11-24 '모집완료 후 작성') — 안내도 바뀐 때에 맞춤 · 정기 개선 2026-11-25 08:35 */}
              <li>
                <b>확정</b> · 근무자에게 앱 알림이 가요
              </li>
              <li data-first-confirm-docs>
                <b>서류</b> · 모집을 마감하면 확정자에게 서명할 서류가 가요 <span className="whitespace-nowrap">(늦어도 근무 전날 저녁)</span>
              </li>
              <li>
                <b>단체방</b> · 확정한 사람은 그 행사 단체방에 함께해요
              </li>
              <li>
                <b>미선발</b> · 근무자에게 결과 알림이 가요
              </li>
              <li>
                <b>보류</b> · 근무자에게 알리지 않고 잠시 미뤄 둬요
              </li>
            </ul>
          </details>
        )}
        {pendingApps.length === 0 ? (
          <Empty icon="📭" title="확정을 기다리는 지원자가 없어요">
            <Link href="/admin/jobs" className="font-semibold text-brand-600">
              공고 모음 링크 공유하기 →
            </Link>
          </Empty>
        ) : (
          <>
            {/* 휴대폰·태블릿: 카드 (확정·미선발 버튼까지 옆으로 밀지 않고 바로 · 좁은 표에서 공고 이름이 낱말마다 꺾이던 것) */}
            <div className="stagger space-y-2 lg:hidden">{pendingFirst.map(pendingCard)}</div>

            <div className="card hidden overflow-x-auto p-0 lg:block">
              <table className="table">
                <thead>
                  <tr>
                    <th>지원자</th>
                    <th>공고</th>
                    <th>가능일 · 한마디</th>
                    <th>지원 시각</th>
                    <th />
                  </tr>
                </thead>
                <tbody>{pendingFirst.map(pendingRow)}</tbody>
              </table>
            </div>
            {/* 5명이 넘으면 나머지는 접어 둠 (대시보드가 길어지지 않게) */}
            {pendingRest.length > 0 && (
              <details className="group mt-2" data-pending-more>
                <summary className="flex cursor-pointer list-none items-center justify-center gap-1.5 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-sub ring-1 ring-line before:hidden [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">나머지 {pendingRest.length}명 더보기</span>
                  <span className="hidden group-open:inline">접기</span>
                  <svg viewBox="0 0 24 24" className="size-4 text-mute transition group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                </summary>
                <div className="mt-2 space-y-2 lg:hidden">{pendingRest.map(pendingCard)}</div>
                <div className="card mt-2 hidden overflow-x-auto p-0 lg:block">
                  <table className="table">
                    <tbody>{pendingRest.map(pendingRow)}</tbody>
                  </table>
                </div>
              </details>
            )}
            {/* 감싸지 않고 바로 (감싸면 막대가 화면 아래에 붙지 못함) */}
            {/* 30명 넘게 기다리면: 여기엔 최근 30명만 · 나머지는 공고 목록(공고마다 '대기 n명')에서 */}
            {pendingMore > 0 && (
              <Link href="/admin/jobs" className="mt-2 flex items-center gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm text-amber-900" data-pending-more-total>
                <span className="min-w-0 flex-1 truncate">
                  최근 {pendingApps.length}명만 보여요 · 나머지 <b>{pendingMore}명</b>은 공고 목록에서
                </span>
                <span aria-hidden className="shrink-0">›</span>
              </Link>
            )}
            {pendingApps.length > 1 && (
              <BulkApproveBar
                className="mt-2"
                approve={decideSelected.bind(null, 'dashboard', 'approved')}
                reject={decideSelected.bind(null, 'dashboard', 'rejected')}
                hold={holdSelected.bind(null, 'dashboard')}
              />
            )}
          </>
        )}
      </section>
      )}

      {/* 대금 시트(거래장부): 오늘 아침 연동 결과 한 줄 (장부 회사 관리자만) */}
      <LedgerToday status={ledgerTodayP} />
      {/* 지난달 근무가 있으면: 이번 달 신고 마감 (원천세 · 근로내용확인신고 · 일용근로소득 지급명세) */}
      {(await filingP) && filingDues(filingToday).length > 0 && (
        <FilingChecklist companyId={admin.companyId} month={filingMonth} monthLabel={`${Number(filingMonth.slice(5, 7))}월`} dues={filingDues(filingToday)} />
      )}

      <section>
        <h2 className="section-title">진행·예정 공고</h2>
        {/* ✏️ 정기 개선 2026-12-31 08:35: 새 회사(공고를 한 번도 안 올림)이고 위 '해피워크 시작하기'가 떠 있으면 — 같은 말(시간·시급·장소만 넣으면…)과 큰 📋 칸을 반복하지 않고 한 줄로
            '진행 중인 공고가 없어요' + '+ 새 공고' 버튼 하나 (같은 /admin/jobs/new) · 0.2초 페이드(pt-fade) (움직임 줄이기면 바로) · 다른 때는 아래 예전 칸 그대로
            (예전: 항상 <Empty icon="📋" title="진행 중인 공고가 없어요">…<Link …>+ 새 공고 등록</Link></Empty>) */}
        {activeJobs.length === 0 && fresh && showStart && (
          <div
            className="card flex animate-[pt-fade_0.2s_ease-out_both] items-center justify-between gap-3 py-3 motion-reduce:animate-none"
            data-dash-jobs-empty
            data-dash-jobs-empty-compact
          >
            <p className="min-w-0 text-sm text-sub">진행 중인 공고가 없어요</p>
            <Link href="/admin/jobs/new" className="btn-gray btn-sm shrink-0">
              + 새 공고
            </Link>
          </div>
        )}
        {activeJobs.length === 0 && !(fresh && showStart) && (
          <div data-dash-jobs-empty>
            <Empty icon="📋" title="진행 중인 공고가 없어요">
              <p>시간·시급·장소만 넣으면 바로 모집을 시작해요.</p>
              <Link href="/admin/jobs/new" className="btn-primary btn-sm mt-3 inline-flex">
                + 새 공고 등록
              </Link>
            </Empty>
          </div>
        )}
        {/* ✏️ 정기 개선 2026-12-24 21:35: grid-cols-1 더함 — 좁은 폰에서 긴 글자가 칸을 넓히지 않게 (예전: className="stagger grid gap-3 md:grid-cols-2") */}
        <div className="stagger grid grid-cols-1 gap-3 md:grid-cols-2" data-dash-active>
          {activeJobs.map((j) => {
            // 남은 날이 모두 확정으로 다 참 → 막대 초록 · 모집 중인데 대기자가 남으면 '✓ 다 참 · 대기 n명' (공고 목록과 같은 기준 · 정기 개선 2026-11-25 17:35)
            const full = fullAhead(j, today)
            const fullWait = full && j.status === 'open' ? (waitingBy[j.id] ?? 0) : 0
            return (
            <Link key={j.id} href={`/admin/jobs/${j.id}`} className="card-link block">
              {/* ✏️ 정기 개선 2026-12-22 23:35: 역할 공고면 이름 뒤에 역할 칩 (역할 없는 공고는 그대로)
                  예전: <p className="font-bold">{j.title}</p> */}
              <p className="font-bold">{j.title}{roleOf(j) && <>{' '}<RoleChip job={j} title={roleTip(j)} /></>}</p>
              <p className="text-sm text-sub">
                {fmtDateRange(j.start_date, j.end_date)} {scheduleText(j)}
                {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 시간이 다르면 작은 칩 (새로 추가) */}
                <DayTimesMark job={j} className="ml-1" />
              </p>
              <p className="mt-1 text-sm">
                확정 <b>{counts[j.id] ?? 0}</b>
                {headcountTbd(j) ? '명 · 인원 미정' : `/${j.headcount}명`}
                {/* 내일 시작: 확정자 가운데 '내일 갈게요'를 누른 수 (다 눌렀으면 초록) */}
                {j.start_date === tomorrow && (counts[j.id] ?? 0) > 0 &&
                  (() => {
                    const n = Math.min(comingBy.get(j.id) ?? 0, counts[j.id] ?? 0)
                    return (
                      <span className={`ml-1.5 text-xs font-semibold whitespace-nowrap ${n >= (counts[j.id] ?? 0) ? 'text-emerald-600' : n ? 'text-amber-600' : 'text-mute'}`} data-dash-coming={n}>
                        · 내일 ‘갈게요’ {n}명
                      </span>
                    )
                  })()}
                {j.status === 'closed' && <span className="badge ml-2 bg-gray-100 text-mute">모집마감</span>}
                {/* 다 찼는데 대기자가 남음: 들어가면 지원자 탭에서 '미선발 알림'이 먼저 (처음 보일 때 톡 · 움직임 줄이기면 끔) */}
                {fullWait > 0 && (
                  <span className="badge ml-2 animate-pop bg-emerald-50 whitespace-nowrap text-emerald-700" title="인원이 다 찼어요 · 대기자에게 결과를 알려 주세요" data-dash-full>
                    ✓ 다 참 · 대기 {fullWait}명
                  </span>
                )}
              </p>
              {/* ✏️ 정기 개선 2026-12-11 15:35: pending 추가 — 대기 지원자를 연한 칸으로 (위 '인원이 모자라요' 막대와 같은 모양)
                  예전: <SlotBar value={counts[j.id] ?? 0} max={j.headcount} className="mt-2" color={…} /> */}
              {!headcountTbd(j) && <SlotBar value={counts[j.id] ?? 0} max={j.headcount} pending={waitingBy[j.id] ?? 0} className="mt-2" color={full ? 'bg-emerald-500' : undefined} />}
            </Link>
            )
          })}
        </div>
      </section>

      {/* 근무자 후기 (급한 일이 아니라 맨 아래): 평균 별점 + 최근 2개 (실제로 일한 근무자가 별명으로 남긴 것) */}
      {reviews && reviews.count > 0 && (
        <Link href={`/community/company/${admin.companyId}`} className="card-link block space-y-2.5 p-4" data-admin-reviews>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold">⭐ 근무자 후기</h2>
            <span className="text-sm font-semibold text-brand-600">모두 보기 →</span>
          </div>
          <p className="flex items-baseline gap-2">
            <b className="text-2xl font-extrabold tabular-nums">{reviews.avg.toFixed(1)}</b>
            <span className="text-amber-500" aria-hidden>
              {'★'.repeat(Math.round(reviews.avg))}
              <span className="text-line">{'★'.repeat(5 - Math.round(reviews.avg))}</span>
            </span>
            <span className="text-sm text-mute">후기 {reviews.count}개</span>
          </p>
          <ul className="space-y-1.5">
            {reviews.recent.map((r) => (
              <li key={r.id} className="rounded-xl bg-bg px-3 py-2 text-sm">
                <p className="line-clamp-2">
                  <b className="text-amber-500">{'★'.repeat(r.rating)}</b> {r.body}
                </p>
                <p className="truncate text-xs text-mute">
                  {r.jobTitle} · {ago(r.created_at)}
                </p>
              </li>
            ))}
          </ul>
        </Link>
      )}
      {/* 휴대폰 알림 켜기·상태 (맨 아래) */}
      <div className="card space-y-4 p-4" data-push-settings>
        <PushToggle publicKey={pushPublicKey()} admin />
        {/* ✏️ 정기 개선 2026-12-04 01:36: 소속 회사 수를 넘겨 2곳 이상이면 '회사 n곳 모두 적용' (최고 관리자로 들러 본 회사는 빼고) · 예전: <PushLevel initial={await pushLevelP} admin /> */}
        <PushLevel initial={await pushLevelP} admin companies={admin.companies.filter((c) => c.role !== 'super').length} />
      </div>
    </div>
  )
}
