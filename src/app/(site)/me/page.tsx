import type { Metadata } from 'next'
import { breakWindow, siteConditions } from '@/lib/conditions'
import { breakAt } from '@/lib/breakAt' // ✏️ 정기 개선 2026-12-24 00:35 (새로 더함)
import { isEndOpen } from '@/lib/endOpen' // ✏️ 정기 개선 2026-12-29 17:35 (새로 더함): '행사 끝날 때까지' 공고면 근무 중 상자 말을 바꿈
import { roleOf } from '@/lib/roles' // ✏️ 정기 개선 2026-12-22 23:35: 역할 칩을 그릴지 (새로 추가)
import { canWrite, myReviewedJobs, newCommentsOnMine, reviewNudge } from '@/lib/community'
import LevelCard from '@/components/LevelCard'
import { computeXp, shiftFacts } from '@/lib/xp'
import { myReliability } from '@/lib/reliability' // ✏️ 사용자 요청 2027-01-01 (점수 넣어 레벨 고도화): 내 성실도 (새로 추가)
import { scoreOf } from '@/lib/workScore' // ✏️ 사용자 요청 2027-01-01: 성실 점수 (새로 추가)
import { cookies } from 'next/headers'
import Link from 'next/link'
import LiveNumber from '@/components/LiveNumber'
import { redirect } from 'next/navigation'
import { ContactButtons } from '@/components/Contact'
import Empty from '@/components/Empty'
import Flash from '@/components/Flash'
import { ShowMore } from '@/components/Fold'
import { InstallBanner } from '@/components/InstallGuide'
import PhotoPrompt from '@/components/PhotoPrompt'
import PushNudge from '@/components/PushNudge'
import PushToggle from '@/components/PushToggle'
import { APP_STATUS } from '@/components/JobCard'
import { ConfirmSubmit, SubmitButton } from '@/components/ui'
import { askToText, latestAsks, waitingAsk } from '@/lib/shiftLink' // ✏️ 사용자 요청 2026-12-12: 같은 질문인 근무시간 변경 요청은 한 장만 · ✏️ 정기 개선 2026-12-12 21:35: askToText·waitingAsk 추가 (예전: latestAsks만)
import { ClockPanel, FixRequest, ForgotClockOut, FullTimeRequest, LateNotice, StartCountdown, UndoClockOut, type Seen } from '@/components/worker' // ✏️ 사용자 요청 2026-12-12: UndoClockOut 추가 (예전: UndoClockOut 없음)
import { farPunch } from '@/lib/coords' // ✏️ 정기 개선 2026-12-16 14:35: 먼 곳에서 누른 출퇴근 안내
import { UNDO_OUT_MIN } from '@/lib/undoOut' // ✏️ 사용자 요청 2026-12-12
import SickLeave from '@/components/SickLeave' // ✏️ 사용자 요청 2026-12-13: 아파서·다쳐서 먼저 가요
import { SickDay } from '@/components/SickLeave' // ✏️ 사용자 요청 2026-12-13 (2): 아파서·다쳐서 오늘 못 가요
import { parseSickDay, SICK_DAY_ACTION, type SickReason } from '@/lib/signals' // ✏️ 사용자 요청 2026-12-13 (2)
import { endedByAdmin, INJURY_HELP, sickOf } from '@/lib/signals' // ✏️ 사용자 요청 2026-12-13
import { sickCare } from '@/lib/signals' // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 개인 사정이면 몸조리 말 빼기
import { sickWord } from '@/lib/signals' // ✏️ 정기 개선 2026-12-13 21:35: '오늘 근무를 뺐어요' 카드 — 새로 추가
import { SIGN_NUDGE } from '@/lib/signals' // ✏️ 정기 개선 2026-12-26 00:35: 담당자가 서명을 요청한 때 (새로 추가)
import { isDeleted } from '@/lib/deleted' // ✏️
import AutoRefresh from '@/components/AutoRefresh'
import { db, must } from '@/lib/db'
import { pinnedUnseenFor } from '@/lib/room' // ✏️ 정기 개선 2027-01-02 10:35: 안 본 단체방 고정 공지 (새로 추가)
import { stickerOf } from '@/lib/stickers' // ✏️ 정기 개선 2027-01-02 10:35: 고정 공지가 이모티콘이면 이름으로 (새로 추가)
import { withWeeklyPay } from '@/lib/weekly'
import { scheduleText } from '@/lib/docs'
import { mapLinks } from '@/lib/map'
import CopyAddr from '@/components/CopyAddr' // ✏️ 정기 개선 2026-12-29 13:35: 새로 추가 (오늘·다음 근무 카드 현장 주소 한 줄 · 누르면 복사)
import PrepChecklist from '@/components/PrepChecklist'
import Icon from '@/components/Icon'
import CalendarLink from '@/components/CalendarLink'
import { upcomingWorkDays } from '@/lib/ics' // ✏️ 정기 개선 2026-12-19 04:35: '확정 근무 모두 달력에 넣기'에 들어갈 날 (새로 추가)
import HashFlash from '@/components/HashFlash'
import RoleChip from '@/components/RoleChip' // ✏️ 정기 개선 2026-12-22 23:35: 역할 공고면 근무 카드 제목 옆에 역할 칩 (새로 추가)
import RoleOfferCard from '@/components/RoleOfferCard' // ✏️ 사용자 요청 2026-12-22 (#187)
import { smsHead, won } from '@/lib/format' // ✏️ 정기 개선 2026-12-31 15:35: smsHead 추가 (예전: import { won })
import { answerOvertime, answerShift, confirmComing } from '@/app/actions/worker'
import { answerOvertimeRaise } from '@/app/actions/worker' // ✏️ 사용자 요청 2026-12-21 (급여 수정 1): 늘린 연장 답하기 (새로 추가)
import { AckButton, AckMark, ChangeRows, type Notice } from '@/components/NoticeAck'
import { calcDay, workingToday, OT_ASK_MIN, scheduledEnd, settle, shiftOf, roundCut } from '@/lib/pay'
import { pushPublicKey } from '@/lib/push'
import { requireUser } from '@/lib/session'
import { isComing, isFullTimeAsk, OUT_ASK_HEAD, parseFix, parseLate, pendingFix, SHIFT_ASK_HEAD, SIGNAL, signalOf, WAIT_HEAD } from '@/lib/signals' // ✏️ 정기 개선 2026-11-28 01:35: SHIFT_ASK_HEAD · 2026-11-29 02:36: OUT_ASK_HEAD
import WaitNoteLine from '@/components/WaitNoteLine'
import { companyParts, CompanyLabel } from '@/components/CompanyMark' // ✏️ 정기 개선 2026-12-07 05:35: 서명할 서류 줄 회사 이름 짧게 · ✏️ 2026-12-09 02:35: CompanyLabel 추가
import ChipInView from '@/components/ChipInView' // ✏️ 정기 개선 2026-12-08 17:35: 서명한 서류 회사 칩
import PendingCount from '@/components/PendingCount' // ✏️ 정기 개선 2026-12-08 17:35: 서명한 서류 회사 칩 (누른 뒤 불러오는 동안)
import MyDays from '@/components/MyDays' // ✏️ 정기 개선 2026-12-17 10:35: 확정 근무의 '내 근무일' 날짜 칩
import UpcomingCoFilter from '@/components/UpcomingCoFilter' // ✏️ 정기 개선 2026-12-17 10:35: '예정된 근무' 회사별로 골라 보기
import PaydayLine from '@/components/PaydayLine'
import OwedSummary, { type OwedRow } from '@/components/OwedSummary' // ✏️ 정기 개선 2026-12-11 21:35: 입금 대기 요약
import { workerPaydays } from '@/lib/worker-payday'
import ApplySteps from '@/components/ApplySteps'
import { dateList, fmtDate, fmtDateRange, hhmm, kstAt, kstDate, kstTime, minutesText } from '@/lib/time'
import type { Application, Attendance, Job, ShiftChange, SignedDoc } from '@/lib/types'
import { canOpenJobDocs, docInquiryHref } from '@/lib/doc-access'
import { contractNameOf } from '@/lib/members'
import { docsAutoAt, docsDue, replyMinutes, replySpan } from '@/lib/data' // ✏️ 정기 개선 2026-12-17 17:35: replyMinutes·replySpan (확정 대기 카드 '이 회사는 보통 n시간 안에 답해요') · 예전: docsAutoAt, docsDue
import { payDays } from '@/lib/data' // ✏️ 정기 개선 2026-12-27 17:35: 정산일 안내 전 근무 카드 '이 회사는 보통 근무 n일 뒤 입금해요' (새로 추가)
import { accountAskers, askersText } from '@/lib/accountAsk'
import { VIEW_COOKIE } from '@/lib/view'
// ✏️ 정기 개선 2026-12-01 20:36: 이번 주 칸의 회사 첫 글자 (문의함·공고 모음과 같은 규칙)
import { companyInitial } from '@/components/CompanyMark'
import { WeekCoPick } from '@/components/WeekCoPick' // ✏️ 정기 개선 2026-12-30 23:35: 이번 주 회사 칩
// ✏️ 정기 개선 2026-12-06 02:36: 서명한 서류를 달별로 묶을 때 '2026년 11월' (관리자 서류 메뉴·지난 공고와 같은 글자)
import { monthLabel } from '@/lib/docList'
import { overlapAll } from '@/lib/overlap' // ✏️ 정기 개선 2026-12-07 20:35: 확정된 내 근무끼리 겹치는지
import { cantHref } from '@/lib/cantLink' // ✏️ 정기 개선 2026-12-12 08:35: 여러 날 근무의 '못 가요'는 그날만 빼는 칸으로 (새로 추가)
import { dayStart, jobDay } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)
import { DayTimesMark, DayTimesRows } from '@/components/DayTimesNote' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜별 시간 칩·목록 (새 부품)
import { dayTimesList, spanShort, spanText } from '@/lib/dayTimes' // ✏️ 정기 개선 2026-12-27 12:35: 내 근무일 그날 시간 (예정 근무 카드 칩·첫날 줄 · 새로 추가)
import { holidayName } from '@/lib/holidays' // ✏️ 정기 개선 2026-12-31 11:35: 주간 칸 빨간 날 (새로 추가)
import LandOn from '@/components/LandOn' // ✏️ 정기 개선 2027-01-02 06:35 (새로 추가): ?land=open-work
import { EMERGENCY_MEMO } from '@/lib/emergency' // ✏️ 정기 개선 2027-01-02 14:35 (새로 추가): 근무 중 카드 '늦게 시작' 줄 — 긴급 QR 합류는 빼기
import { ASK_LATEIN } from '@/lib/signals' // ✏️ 정기 개선 2027-01-02 14:35 (새로 추가): '늦게 시작' 줄 알림 보냈는지

export const metadata: Metadata = { title: '내 근무' }

/** 근로계약서를 종이·다른 서비스(모두싸인 등)로 받는 공고: 아직 안 받았으면 안내 */
function ContractNote({ job, received, compact = false }: { job: Job; received: string | null; compact?: boolean }) {
  if (!job.contract_method || job.contract_method === 'app' || received) return null
  // 전문가 의뢰는 용역계약서 (근로자로 오해하지 않게)
  const name = contractNameOf(job.audience)
  if (compact) {
    return (
      <p className="mt-1 text-xs font-semibold text-amber-700">
        📝 {name} {job.contract_method === 'paper' ? '현장에서 종이로 작성' : '전자계약(모두싸인 등)으로 서명 필요'}
      </p>
    )
  }
  return job.contract_method === 'paper' ? (
    <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">
      📝 <b>{name}는 종이로 작성해요.</b> 근무 시작 전에 현장 담당자에게 받아 서명해 주세요.
    </p>
  ) : (
    <div className="space-y-2 rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700 ring-1 ring-brand-100">
      <p>
        ✍️ <b>{name}를 전자계약(모두싸인 등)으로 서명해 주세요.</b>{' '}
        {job.contract_url ? '' : '문자·카카오톡으로 온 서명 링크를 확인해 주세요.'}
      </p>
      {job.contract_url && (
        <a href={job.contract_url} target="_blank" rel="noreferrer" className="btn-primary btn-sm">
          서명하러 가기 →
        </a>
      )}
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-12-14 22:35 (새로 추가): 연장 확인 카드의 시간 막대 — 계산된 시간(청록)과 계약 종료 뒤 더 기록된 시간(주황)을 한 줄로
 *   담당자가 일부만 인정했으면 인정한 만큼 진한 주황 · 나머지는 연한 주황 / 인정 안 됨이면 연한 빨강
 *   아래 작은 줄: '계산 09:00~18:00' · '확인 전 ~18:40'(실제 퇴근 시각 — 위 글에는 없던 정보) · 막대는 0.25초 자라남 (움직임 줄이기면 없음)
 *   시각은 담당자가 고친 것이 있으면 그것 · 계산은 calcDay와 같은 기준으로 보여 주기만 함 (금액·규칙은 그대로)
 */
function OtBar({ job, a, afterMin }: { job: Job; a: Attendance; afterMin: number }) {
  const sh = shiftOf(job, a)
  const p0 = kstAt(a.work_date, sh.start_time).getTime()
  const p1 = scheduledEnd(sh, a.work_date).getTime()
  const inRaw = Date.parse(a.adj_in ?? a.clock_in)
  const w1 = Date.parse((a.adj_out ?? a.clock_out) ?? '')
  // 이른 출근을 시작 시각부터 세는 공고면 막대도 그렇게 (calcDay와 같음)
  const w0 = job.early_clamp && !a.adj_in && inRaw < p0 ? p0 : inRaw
  if (!(p1 > p0) || !(w1 > p1) || !(p1 > w0)) return null
  const lo = w0
  const hi = w1
  const pct = (t: number) => ((t - lo) / (hi - lo)) * 100
  const okMin = a.ot_status === 'pending' && a.ot_by === 'admin' ? Math.min(Math.max(0, a.ot_minutes ?? 0), afterMin) : 0
  const okEnd = p1 + okMin * 60_000
  const no = a.ot_status === 'rejected'
  const label = `계산된 시간 ${kstTime(w0)}~${kstTime(p1)}, 계약 종료 뒤 ${minutesText(afterMin)} 더 기록${okMin > 0 ? `, 그중 담당자 인정 ${minutesText(okMin)}` : ''}${no ? ', 인정 안 됨' : ''}`
  return (
    <div data-ot-bar>
      <div className="relative flex h-2 overflow-hidden rounded-full bg-bg ring-1 ring-line" role="img" aria-label={label}>
        <span
          className="h-full origin-left animate-grow bg-brand-500 [animation-delay:0ms] [animation-duration:250ms] motion-reduce:animate-none"
          style={{ width: `${pct(p1).toFixed(2)}%` }}
          data-ot-bar-paid
        />
        {okMin > 0 && (
          <span
            className="h-full origin-left animate-grow bg-amber-500 [animation-delay:120ms] [animation-duration:250ms] motion-reduce:animate-none"
            style={{ width: `${(pct(okEnd) - pct(p1)).toFixed(2)}%` }}
            data-ot-bar-ok
          />
        )}
        <span
          className={`h-full flex-1 origin-left animate-grow ${no ? 'bg-rose-200' : 'bg-amber-300/70'} [animation-delay:120ms] [animation-duration:250ms] motion-reduce:animate-none`}
          data-ot-bar-extra
        />
      </div>
      <p className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-[11px] text-mute tabular-nums">
        <span className="flex items-center gap-1 whitespace-nowrap">
          <span aria-hidden className="size-2 rounded-full bg-brand-500" />
          계산 {kstTime(w0)}~{kstTime(p1)}
        </span>
        <span className="flex items-center gap-1 whitespace-nowrap" data-ot-bar-out>
          <span aria-hidden className={`size-2 rounded-full ${no ? 'bg-rose-200' : okMin > 0 ? 'bg-amber-500' : 'bg-amber-300'}`} />
          {no ? '빠짐' : '확인 전'} ~{kstTime(w1)}
        </span>
      </p>
    </div>
  )
}

/**
 * ✏️ 사용자 요청 2026-12-21 (급여 수정 1) (새로 추가): 늘려 인정한 연장 막대 — 확인된 연장까지(청록) · 늘린 만큼(주황) · 남은 기록(연한 주황)
 *   아래 작은 줄: '계산 ~19:24' · '늘림 ~20:00' · 0.25초 자라남 (움직임 줄이기면 없음) · 보여 주기만 (금액·규칙은 그대로)
 */
function OtRaiseBar({ job, a, agreedMin, raise }: { job: Job; a: Attendance; agreedMin: number; raise: number }) {
  const sh = shiftOf(job, a)
  const p0 = kstAt(a.work_date, sh.start_time).getTime()
  const p1 = scheduledEnd(sh, a.work_date).getTime()
  const inRaw = Date.parse(a.adj_in ?? a.clock_in)
  const w1 = Date.parse((a.adj_out ?? a.clock_out) ?? '')
  const w0 = job.early_clamp && !a.adj_in && inRaw < p0 ? p0 : inRaw
  if (!(p1 > p0) || !(w1 > p1) || !(p1 > w0)) return null
  const pct = (t: number) => ((t - w0) / (w1 - w0)) * 100
  const okEnd = Math.min(w1, p1 + agreedMin * 60_000)
  const upEnd = Math.min(w1, p1 + raise * 60_000)
  const label = `계산된 시간 ${kstTime(w0)}~${kstTime(okEnd)}, 늘려 인정 ${minutesText(raise - agreedMin)} 더 (~${kstTime(upEnd)}), 내 확인 전`
  return (
    <div data-ot-raise-bar>
      <div className="relative flex h-2 overflow-hidden rounded-full bg-bg ring-1 ring-line" role="img" aria-label={label}>
        <span
          className="h-full origin-left animate-grow bg-brand-500 [animation-duration:250ms] motion-reduce:animate-none"
          style={{ width: `${pct(okEnd).toFixed(2)}%` }}
        />
        <span
          className="h-full origin-left animate-grow bg-amber-500 [animation-delay:120ms] [animation-duration:250ms] motion-reduce:animate-none"
          style={{ width: `${(pct(upEnd) - pct(okEnd)).toFixed(2)}%` }}
          data-ot-raise-bar-up
        />
        <span className="h-full flex-1 bg-amber-300/50" />
      </div>
      <p className="mt-1 flex flex-wrap items-center justify-between gap-x-3 text-[11px] text-mute tabular-nums">
        <span className="flex items-center gap-1 whitespace-nowrap">
          <span aria-hidden className="size-2 rounded-full bg-brand-500" />
          계산 {kstTime(w0)}~{kstTime(okEnd)}
        </span>
        <span className="flex items-center gap-1 whitespace-nowrap">
          <span aria-hidden className="size-2 rounded-full bg-amber-500" />
          늘림 ~{kstTime(upEnd)} · 내 확인 전
        </span>
      </p>
    </div>
  )
}

type AppWithJob = Application & { job: Job & { company?: { company_name: string } | null } }

/** 어느 회사 근무인지 (해피워크는 여러 회사가 공고를 올리므로, 여러 회사 일을 하는 근무자가 헷갈리지 않게) */
function CompanyName({ job, className = '' }: { job: { company?: { company_name: string } | null }; className?: string }) {
  const name = job.company?.company_name
  // ✏️ 정기 개선 2026-12-09 02:35: '🏢 주식회사 테스트' → 첫 글자 표시 + 부르는 이름 (공고 목록·공고 화면과 같게 · 법인 표시는 1px 안쪽)
  //   예전: <p className={`truncate text-xs font-semibold text-sub ${className}`}>🏢 {name}</p>
  return name ? (
    <p className={`flex min-w-0 text-xs font-semibold text-sub ${className}`} data-me-company>
      <CompanyLabel name={name} />
    </p>
  ) : null
}

export default async function MePage(props: PageProps<'/me'>) {
  const sp = await props.searchParams
  const user = await requireUser('/me')
  // 앱 아이콘으로 열었을 때(?app=1) 관리자는 관리자 화면부터 (첫 화면 '/'와 같게 · '근무자 화면으로 보기' 중이면 그대로)
  if (sp.app === '1' && user.role === 'admin' && (await cookies()).get(VIEW_COOKIE)?.value !== 'worker') redirect('/admin')
  // 외주 업체는 근무(출퇴근)가 없으므로 전문가 화면으로
  if (user.memberType === 'vendor' && user.role !== 'admin') redirect('/pro')
  // 전문가: '근무' 대신 '일', 빈 화면에서 전문가 의뢰 목록으로
  const pro = user.memberType === 'expert' && user.role !== 'admin'
  const today = kstDate()

  // 최근에 일한 공고 후기 안내 (다른 것과 함께 읽음)
  const nudgeP = canWrite(user) && !pro ? reviewNudge(user.id) : Promise.resolve(null)
  // 근무 내역 카드의 정산일 (담당자가 알린 날 · 없으면 공고 지급일 · '지난 근무'와 같은 계산) — 다른 것과 함께 읽음
  const paydaysP = workerPaydays(user.id).catch(() => null)
  // 계좌 등록을 요청한 회사 (계좌 안내 줄에 '○○에서 기다려요' · 못 읽으면 기본 문구 — 정기 개선 2026-11-26 07:35)
  const askersP = accountAskers(user.id).catch(() => [])
  // 커뮤니티를 마지막으로 본 뒤 내 글에 달린 새 댓글
  const seenRaw = (await cookies()).get('cm_seen')?.value
  const newCommentsP = canWrite(user) ? newCommentsOnMine(user.id, seenRaw ? decodeURIComponent(seenRaw) : null) : Promise.resolve(null)
  const [apps, atts, docs, me, adminJobMsgs, mySignals, shifts, adminReplies] = await Promise.all([
    db()
      .from('applications')
      .select('*, job:jobs(*, company:companies(company_name))')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .then((r) => (must(r) as AppWithJob[]).filter((a) => a.job)),
    db()
      .from('attendance')
      .select('*')
      .eq('user_id', user.id)
      .order('work_date', { ascending: false })
      .then((r) => must(r) as Attendance[]),
    db()
      .from('signed_docs')
      .select('id, job_id, title, status, signed_at')
      .eq('user_id', user.id)
      .neq('status', 'void')
      .then((r) => must(r) as Pick<SignedDoc, 'id' | 'job_id' | 'title' | 'status' | 'signed_at'>[]),
    db()
      .from('users')
      .select('photo_at, bank_account_enc, emergency_phone, address, careers')
      .eq('id', user.id)
      .maybeSingle()
      .then((r) => r.data as { photo_at: string | null; bank_account_enc: string | null; emergency_phone: string | null; address: string | null; careers: unknown } | null),
    // 담당자가 공고 확정자에게 보낸 공지 (오늘 근무 카드에 최근 것 하나)
    db()
      .from('messages')
      .select('id, job_id, body, created_at, read_at')
      .eq('thread_user_id', user.id)
      .eq('from_admin', true)
      .not('job_id', 'is', null)
      .order('created_at', { ascending: false })
      .limit(30)
      .then((r) => (must(r) as Notice[]).sort((a, b) => b.created_at.localeCompare(a.created_at))),
    // 오늘 내가 담당자에게 보낸 현장 알림 (늦어요 등)
    db()
      .from('messages')
      // ✏️ read_at: 담당자가 읽었는지 (늦어요·출근 확인 요청 아래 '✓ 담당자가 읽었어요' · 정기 개선 2026-11-26 19:35)
      .select('job_id, body, created_at, read_at')
      .eq('thread_user_id', user.id)
      .eq('from_admin', false)
      .not('job_id', 'is', null)
      .gte('created_at', kstAt(today, '00:00').toISOString())
      .order('created_at', { ascending: false })
      .limit(20)
      .then((r) => (must(r) as { job_id: string; body: string; created_at: string; read_at: string | null }[]).filter((m) => kstDate(m.created_at) === today)),
    // 담당자가 바꾼 근무시간: 답을 기다리는 것 + 오늘 동의한 것
    db()
      .from('shift_changes')
      .select('*')
      .eq('user_id', user.id)
      .in('status', ['pending', 'agreed'])
      .order('created_at', { ascending: false })
      .limit(30)
      .then((r) => (must(r) as ShiftChange[]).sort((a, b) => b.created_at.localeCompare(a.created_at))),
    // ✏️ 오늘 담당자가 직접 쓴 답장 (회사별 문의함 · 앱이 보낸 자동 알림은 빼고) — 늦어요·출근 확인 요청 아래 '담당자: …' (정기 개선 2026-11-26 19:35)
    db()
      .from('messages')
      .select('company_id, body, created_at')
      .eq('thread_user_id', user.id)
      .eq('from_admin', true)
      .gte('created_at', kstAt(today, '00:00').toISOString())
      .order('created_at', { ascending: false })
      .limit(50)
      .then((r) =>
        ((r.data ?? []) as { company_id: string; body: string; created_at: string }[]).filter(
          (m) => kstDate(m.created_at) === today && !signalOf(m.body) && !/^\p{Extended_Pictographic}/u.test(m.body.trim()) && !isDeleted(m.body),
        ),
      ),
  ])
  // 근무 내역 정산(주휴 포함)은 출퇴근 기록만 있으면 되니 지금 바로 출발 (아래 다른 조회를 기다린 뒤 따로 기다리지 않게 · 속도 개선 2026-11-22)
  const attsPayP = withWeeklyPay(atts)
  attsPayP.catch(() => {})
  const notices = adminJobMsgs.filter((m) => m.body.startsWith('📢 공지') || signalOf(m.body) === 'change')
  // 오늘 보낸 기록 정정 요청 중 담당자가 아직 답하지 않은 것 (공고별)
  const fixSent = (jobId: string) => {
    const req = pendingFix(
      [
        ...mySignals.filter((m) => m.job_id === jobId).map((m) => ({ ...m, from_admin: false })),
        ...adminJobMsgs.filter((m) => m.job_id === jobId).map((m) => ({ ...m, from_admin: true })),
      ],
      today,
    )
    const f = req && parseFix(req.body)
    return req && f ? { ...f, at: kstTime(req.created_at), full: isFullTimeAsk(req.body) && f.field === 'out' } : null
  }
  // 오늘 '시간 인정 요청'에 담당자가 답했으면 (인정 / 실제대로): 요청 칸 대신 결과를 그 자리에 (다시 요청하지 않게)
  const fullAnswer = (jobId: string) => {
    const m = adminJobMsgs
      .filter((x) => x.job_id === jobId && kstDate(x.created_at) === today && ['fixDone', 'fixNo'].includes(signalOf(x.body) ?? '') && x.body.includes('근로조건대로'))
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
    if (!m) return null
    return signalOf(m.body) === 'fixDone' ? { ok: true as const, time: m.body.match(/(\d{1,2}:\d{2})까지 인정/)?.[1] ?? null } : { ok: false as const, time: null }
  }
  const pendingShifts = shifts.filter((c) => c.status === 'pending')
  // 오늘 적용되는 시간 (동의한 변경이 있으면 그것)
  const todayShift = (job: Job, att?: Attendance | null) => {
    if (att?.sched_start && att.sched_end) return shiftOf(job, att)
    const c = shifts.find((x) => x.job_id === job.id && x.status === 'agreed' && x.work_date === today)
    return c ? { start_time: c.start_time, end_time: c.end_time } : shiftOf(job, null, today) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: shiftOf(job))
  }
  // '일찍 누른 출근은 시작 시각부터 인정' 공고에 시작 시각 전에 근무를 시작했으면: 급여를 세기 시작하는 시각 (담당자가 시작을 고쳤으면 그 시각대로라 안내 안 함)
  const paidFromOf = (job: Job, att: Attendance) => {
    if (!job.early_clamp || att.adj_in) return undefined
    const start = todayShift(job, att).start_time
    return Date.parse(att.clock_in) < kstAt(att.work_date, start).getTime() ? hhmm(start) : undefined
  }
  const lateSent = new Map<string, { minutes: number; eta: string; at: string }>()
  // ✏️ 그 알림이 언제 갔고 담당자가 읽었는지 (정기 개선 2026-11-26 19:35)
  const lateMeta = new Map<string, { iso: string; readAt: string | null }>()
  for (const m of mySignals) {
    const l = signalOf(m.body) === 'late' ? parseLate(m.body) : null
    if (l && !lateSent.has(m.job_id)) {
      lateSent.set(m.job_id, { ...l, at: kstTime(m.created_at) })
      lateMeta.set(m.job_id, { iso: m.created_at, readAt: m.read_at })
    }
  }
  // 오늘 보낸 출근 확인 요청 (위치 확인이 안 될 때): 공고별 마지막 요청 시각 — 출근 기록이 생기면 화면에서 사라짐
  const arriveSent = new Map<string, string>()
  const arriveMeta = new Map<string, { iso: string; readAt: string | null }>() // ✏️
  for (const m of mySignals)
    if (signalOf(m.body) === 'arrive' && !arriveSent.has(m.job_id)) {
      arriveSent.set(m.job_id, kstTime(m.created_at))
      arriveMeta.set(m.job_id, { iso: m.created_at, readAt: m.read_at })
    }
  // ✏️ 보낸 알림을 담당자가 봤는지: 그 뒤 그 회사 담당자가 쓴 마지막 답장 → 읽은 시각 → 아직 (그 회사 문의함 것만 · 정기 개선 2026-11-26 19:35)
  const seenOf = (companyId: string, meta: { iso: string; readAt: string | null } | undefined): Seen | null => {
    if (!meta) return null
    const reply = adminReplies.find((r) => r.company_id === companyId && r.created_at > meta.iso)
    return { reply: reply ? reply.body.replace(/\s+/g, ' ').trim().slice(0, 60) : null, readAt: meta.readAt ? kstTime(meta.readAt) : null, href: `/me/chat?co=${companyId}` }
  }
  // 내일 근무에 '내일 갈게요'를 이미 눌렀는지 (공고별 누른 시각) — 오늘 보낸 것만 보면 됨 (전날에만 누를 수 있음)
  const tomorrow = kstDate(new Date(Date.parse(`${today}T12:00:00+09:00`) + 86_400_000))
  const comingSent = new Map<string, string>()
  for (const m of mySignals) if (isComing(m.body, tomorrow) && !comingSent.has(m.job_id)) comingSent.set(m.job_id, kstTime(m.created_at))
  const latestNotice = new Map<string, Notice>()
  for (const n of notices) if (!latestNotice.has(n.job_id)) latestNotice.set(n.job_id, n)
  // 결과가 늦어 회사에서 받은 정중한 기다림 안내 (공고별 가장 최근 것) — 확정 대기 칸에 '🙏 기다림 안내를 받았어요'
  const waitNoted = new Map<string, Notice>()
  for (const n of adminJobMsgs) if (n.body.startsWith(WAIT_HEAD) && !waitNoted.has(n.job_id)) waitNoted.set(n.job_id, n)
  // 다음 근무 카드엔 '📢 공지'만 (일정 변경은 아래 🔔 줄이 따로 알림) — 전날 보낸 '내일 집결은…'을 홈에서 바로
  const latestAnnounce = new Map<string, Notice>()
  for (const n of notices) if (n.body.startsWith('📢 공지') && !latestAnnounce.has(n.job_id)) latestAnnounce.set(n.job_id, n)
  // 공지 칸: 누르면 그 회사 문의함으로 바로 (여러 회사에서 일하면 대화 목록부터 나와 한 번 더 골라야 하던 것) · 안 읽었으면 '새'
  const noticeBox = (n: Notice, companyId: string, label: string, clamp: string) => {
    const at = kstDate(n.created_at) === today ? kstTime(n.created_at) : `${fmtDate(kstDate(n.created_at))} ${kstTime(n.created_at)}`
    return (
      <div className="mt-2 rounded-xl bg-amber-50 text-sm ring-1 ring-amber-200" data-job-notice={n.read_at ? 'read' : 'new'}>
        <Link href={`/me/chat?co=${companyId}`} className="block rounded-xl px-3 py-2.5 transition active:scale-[0.98]">
          <span className="flex items-center justify-between gap-2 text-xs font-bold text-amber-800">
            <span className="flex min-w-0 items-center gap-1.5">
              {label}
              <AckMark n={n} />
            </span>
            <span className="shrink-0 font-medium whitespace-nowrap text-amber-700">{at}</span>
          </span>
          <span className={`mt-0.5 ${clamp} block whitespace-pre-wrap text-ink`}>{n.body.replace(/^.*\n?/, '')}</span>
        </Link>
        <AckButton n={n} />
      </div>
    )
  }
  const photoAt = me?.photo_at ?? null
  const hasAccount = !!me?.bank_account_enc


  const openAtt = atts.find((a) => !a.clock_out) ?? null
  const approved = apps.filter((a) => a.status === 'approved')
  const todayApps = approved.filter(
    (a) => (a.job.start_date <= today && a.job.end_date >= today) || openAtt?.job_id === a.job_id,
  )
  // ✏️ 사용자 요청 2026-12-13 (2) "근무 상태 전환과 / 첫날은 왔는데 둘째날에는 아파서 못온경우도": 오늘 아파서·다쳐서 쉬는 근무 (새로 추가)
  //   활동 기록 attendance.sickday 중 내 것 · 그 공고 회사가 남긴 것만 → '오늘은 내 근무일이 아니에요' 대신 '🤒 오늘은 아파서 쉬는 날이에요'
  //   오늘이 근무일에서 빠진 확정 근무가 있을 때만 읽음 · 읽기에 실패하면 예전 카드 그대로
  const sickToday = new Map<string, SickReason>()
  // ✏️ 정기 개선 2026-12-13 21:35 — 새로 추가: 오늘 이미 아파서·다쳐서·개인 사정으로 알린 근무 (가장 최근 하나 · 내 기록 · 그 공고 회사가 남긴 것만)
  //   '오늘 못 가요'로 뺀 근무(하루짜리라 취소된 것도) 또는 '먼저 귀가'로 끝낸 근무 → 아직 시작 안 한 오늘 다른 근무의 '오늘 못 가요' 칸을 펼쳐 같은 까닭을 골라 둠
  type SickHint = { reason: SickReason; jobId: string; companyId: string; company: string; left: boolean; byAdmin: boolean; at: string }
  // 하루짜리라(또는 남은 날이 없어) 취소된 근무는 오늘 근무 목록에서 사라지므로 맨 위에 '오늘 근무를 뺐어요' 확인 카드 (최근 3건)
  const sickGone: { jobId: string; title: string; company: string; reason: SickReason; byAdmin: boolean; at: string }[] = []
  let sickHint: SickHint | null = null
  // ✏️ 정기 개선 2026-12-14 01:35 — 새로 추가: 아파서·다쳐서·사정으로 빠진 날 (이번 주 칸에 '쉼' · 내 지원이고 그 공고 회사 기록만 · 아래에서 읽은 기록 안에서만)
  const sickRest = new Map<string, SickReason>()
  for (const t of atts) {
    const r = t.work_date === today && t.clock_out ? sickOf(t.note) : null
    const mine = r ? apps.find((x) => x.job_id === t.job_id) : null
    if (r && mine && (!sickHint || Date.parse(t.clock_out!) > Date.parse(sickHint.at))) sickHint = { reason: r, jobId: t.job_id, companyId: mine.job.company_id, company: mine.job.company?.company_name ?? '', left: true, byAdmin: endedByAdmin(t.note), at: t.clock_out! }
  }
  // 아직 시작 안 한 오늘 근무 ('오늘 못 가요' 칸이 보이는 근무와 같은 조건 · 기록 없이 시간이 다 지난 근무는 뺌)
  const sickAhead = (a: AppWithJob) =>
    !(a.available_dates && !a.available_dates.includes(today)) &&
    !atts.some((t) => t.job_id === a.job_id && t.work_date === today) &&
    openAtt?.job_id !== a.job_id &&
    a.job.status !== 'cancelled' &&
    a.job.start_date <= today &&
    today <= a.job.end_date &&
    new Date() < scheduledEnd(todayShift(a.job), today)
  // ✏️ 정기 개선 2026-12-13 21:35: 아직 시작 안 한 오늘 근무가 있거나 오늘 취소된 근무가 있을 때도 읽음 · created_at·actor_id 추가 — 예전: 오늘이 근무일에서 빠진 근무가 있을 때만 · select('detail, company_id, target_user_id')
  if (
    todayApps.some((a) => a.available_dates && !a.available_dates.includes(today)) ||
    todayApps.some(sickAhead) ||
    apps.some((a) => a.status === 'cancelled' && a.job.start_date <= today && today <= a.job.end_date)
  ) {
    try {
      const { data: sickRows } = await db()
        .from('audit_logs')
        .select('detail, company_id, target_user_id, created_at, actor_id')
        .eq('target_user_id', user.id)
        .eq('action', SICK_DAY_ACTION)
        .order('created_at', { ascending: false })
        .limit(50)
      for (const r of (sickRows ?? []) as { detail: string | null; company_id: string | null; target_user_id: string | null; created_at: string | null; actor_id: string | null }[]) {
        const p = parseSickDay(r.detail)
        // ✏️ 정기 개선 2026-12-14 01:35 — 새로 추가: 빠진 날 모으기 (최근 기록 먼저 읽으므로 이미 있으면 그대로 · 내 지원 · 그 공고 회사 기록만)
        if (p && r.target_user_id === user.id && apps.some((x) => x.job_id === p.jobId && x.job.company_id === r.company_id)) {
          for (const d of p.days) if (!sickRest.has(d)) sickRest.set(d, p.reason)
        }
        // ✏️ 정기 개선 2026-12-13 21:35 — 새로 추가: 가장 최근 '오늘 못 가요' 기록 (취소된 근무도 · 내 지원이고 그 공고 회사 기록일 때만)
        if (p && r.target_user_id === user.id && p.days.includes(today) && r.created_at && (!sickHint || Date.parse(r.created_at) > Date.parse(sickHint.at))) {
          const mine = apps.find((x) => x.job_id === p.jobId && x.job.company_id === r.company_id)
          if (mine) sickHint = { reason: p.reason, jobId: p.jobId, companyId: mine.job.company_id, company: mine.job.company?.company_name ?? '', left: false, byAdmin: r.actor_id !== user.id, at: r.created_at }
        }
        if (p && r.target_user_id === user.id && p.days.includes(today) && sickGone.length < 3 && !sickGone.some((g) => g.jobId === p.jobId)) {
          const gone = apps.find((x) => x.job_id === p.jobId && x.job.company_id === r.company_id && x.status === 'cancelled')
          if (gone) sickGone.push({ jobId: p.jobId, title: gone.job.title, company: gone.job.company?.company_name ?? '', reason: p.reason, byAdmin: r.actor_id !== user.id, at: r.created_at ?? '' })
        }
        if (!p || r.target_user_id !== user.id || !p.days.includes(today) || sickToday.has(p.jobId)) continue
        const own = todayApps.find((x) => x.job_id === p.jobId)
        if (own && own.job.company_id === r.company_id) sickToday.set(p.jobId, p.reason)
      }
      // ✏️ 정기 개선 2026-12-13 21:35 — 새로 추가: '오늘 근무를 뺐어요' 카드는 최근 것 먼저 (읽어 온 순서에 기대지 않음)
      sickGone.sort((x, y) => (Date.parse(y.at) || 0) - (Date.parse(x.at) || 0))
    } catch {}
  }
  // 출근 기록 없이 오늘 근무 시간이 다 지남 (도착 알림도 안 보냄) — 오늘 근무 카드에서 '시간이 지났어요'로 · 맨 아래로
  const overNoRecord = (a: AppWithJob) =>
    openAtt?.job_id !== a.job_id &&
    !atts.some((t) => t.job_id === a.job_id && t.work_date === today) &&
    !arriveSent.has(a.job_id) &&
    !(a.available_dates && !a.available_dates.includes(today)) &&
    Date.now() >= scheduledEnd(todayShift(a.job), today).getTime()
  const todayRank = (a: AppWithJob) =>
    openAtt?.job_id === a.job_id ? 0 : overNoRecord(a) ? 3 : atts.some((t) => t.job_id === a.job_id && t.work_date === today && t.clock_out) ? 2 : 1
  // 여러 날 행사는 사람마다 근무일이 다름 (고른 날 중 오늘 이후 첫날)
  const firstDay = (a: AppWithJob) => (a.available_dates ?? [a.job.start_date]).filter((d) => d >= today).sort()[0] ?? a.job.start_date
  // ✏️ 정기 개선 2026-12-27 12:35 — 새로 추가: 날짜마다 시간이 다른 공고에서 내 근무일 중 기본 시간과 다른 날의 시간 (근무 가능한 날을 골랐으면 그 날만 · 아니면 모든 날)
  //   '예정된 근무' 목록 카드의 날짜 칩 '19~22시' · 첫날 줄에 씀 (날짜별 시간이 없는 공고는 빈 값 → 예전 그대로)
  const myDayTimes = (a: AppWithJob) => {
    const m: Record<string, { short: string; full: string }> = {}
    for (const x of dayTimesList(a.job)) if (!a.available_dates || a.available_dates.includes(x.date)) m[x.date] = { short: spanShort(x.start, x.end), full: spanText(x.start, x.end) }
    return m
  }
  const upcoming = approved.filter((a) => a.job.start_date > today).sort((a, b) => firstDay(a).localeCompare(firstDay(b)))
  const nextApp = upcoming[0] ?? null
  // 오늘 근무가 없는 날은 다음 근무를 '오늘의 근무' 자리에 크게 보여 주므로, 아래 '예정된 근무' 목록에서는 그 근무를 뺌 (같은 근무를 두 번 보이지 않게)
  const heroNext = todayApps.length === 0 ? nextApp : null
  // ✏️ 정기 개선 2027-01-02 10:35 — 새로 추가: 오늘 근무·다음 근무 카드의 단체방에 걸린 고정 공지 중 아직 안 본 것 (내 확정 근무 · 그 공고 회사 메시지만)
  //   아래 레벨 점수 읽기와 같이 기다림 (따로 늦어지지 않게) · 못 읽으면 빈 값 → 카드는 예전 그대로
  const roomPinsP = pinnedUnseenFor(user.id, [...todayApps, ...(heroNext ? [heroNext] : [])].map((a) => ({ id: a.job_id, company_id: a.job.company_id }))).catch(
    () => new Map<string, { body: string; pinned_at: string }>(),
  )
  const restUpcoming = heroNext ? upcoming.filter((x) => x.id !== heroNext.id) : upcoming
  // ✏️ 정기 개선 2026-12-17 10:35 — 새로 추가: '예정된 근무'의 회사별 개수 (내 확정 근무 안에서만 · 많은 순)
  //   칩은 예정 근무가 3건 이상이고 회사가 두 곳 이상일 때만 · 회사 이름을 모르는 근무가 하나라도 있으면 칩 없이 예전 목록 그대로
  const upCos = (() => {
    const m = new Map<string, { id: string; name: string; n: number }>()
    for (const a of restUpcoming) {
      const id = a.job.company_id
      const name = a.job.company?.company_name
      if (!id || !name) continue
      m.set(id, { id, name, n: (m.get(id)?.n ?? 0) + 1 })
    }
    return [...m.values()].sort((x, y) => y.n - x.n || x.name.localeCompare(y.name, 'ko'))
  })()
  const upCoChips = restUpcoming.length >= 3 && upCos.length > 1 && upCos.reduce((s, c) => s + c.n, 0) === restUpcoming.length
  // ✏️ 정기 개선 2026-12-19 04:35 — 새로 추가: '근무 n일 모두 달력에 넣기' (내 확정 근무 · 오늘부터 · 고른 날만 · 취소 공고 뺌 — 달력 파일 /me/calendar/all 과 같은 규칙)
  //   확정 근무가 두 건 이상일 때만 '예정된 근무' 맨 아래에 한 줄 · 회사가 두 곳 이상이면 '· 회사 n곳'
  const calAll = upcomingWorkDays(approved, today)
  const calAllDays = calAll.reduce((s, x) => s + x.days.length, 0)
  const calAllCos = new Set(calAll.map((x) => x.app.job.company_id).filter(Boolean)).size
  // ✏️ 정기 개선 2026-12-16 22:35 — 새로 추가: 최근 24시간 안에 새로 확정된 예정 근무 (내 지원 · 담당자가 확정한 시각 decided_at · 취소된 공고 뺌)
  //   여러 회사에 지원해 두면 문자로 '확정됐어요'를 받아도 어느 근무인지 찾기 어려워서 → 맨 위 한 줄 '새로 확정된 근무 n건' + 카드마다 '✓ 새로 확정 · 오늘 14:05' + 이번 주 칸 초록 점
  const freshAt = (a: AppWithJob) => (a.decided_at ? Date.parse(a.decided_at) : NaN)
  const freshOk = upcoming.filter((a) => a.job.status !== 'cancelled' && Date.now() - freshAt(a) < 24 * 3600_000 && freshAt(a) <= Date.now() + 60_000)
  const freshOkIds = new Set(freshOk.map((a) => a.id))
  // 언제 확정됐는지: 10분 안이면 '방금' · 아니면 '오늘 14:05' / '어제 21:10'
  const freshWhen = (a: AppWithJob) => (Date.now() - freshAt(a) < 10 * 60_000 ? '방금' : `${kstDate(new Date(freshAt(a))) === today ? '오늘' : '어제'} ${kstTime(new Date(freshAt(a)))}`)
  // 다음 근무 장소로 가는 길 (전날 미리 확인 · 장소 정보가 없으면 없음)
  const nextMap = heroNext ? mapLinks({ name: heroNext.job.location_name, address: heroNext.job.address, lat: heroNext.job.lat, lng: heroNext.job.lng }) : null
  // 확정했지만 서명 서류가 아직 안 온 예정 근무: 모집이 끝나면(마감·근무 전날 저녁) 보내 줌 → 카드에 한 줄
  // (근로계약서는 모집 마감 후 · 사용자 요청 2026-11-24 — 서류가 왜 없는지 궁금하지 않게 · 정기 개선 20:36)
  // 앱으로 서명할 서식이 있을 때만 (종이·다른 서비스로 받는 근로계약서만 있으면 앱 서류가 오지 않음 — 서류 만드는 규칙과 같게)
  const hasDocJob = new Set(docs.map((d) => d.job_id))
  const laterCand = upcoming.filter((a) => !hasDocJob.has(a.job_id) && (a.job.required_docs?.length ?? 0) > 0 && !docsDue(a.job))
  const laterTpl = laterCand.length
    ? (((await db().from('doc_templates').select('id, kind').in('id', [...new Set(laterCand.flatMap((a) => a.job.required_docs))].slice(0, 200))).data ?? []) as { id: string; kind: string }[])
    : []
  const tplKind = new Map(laterTpl.map((t) => [t.id, t.kind]))
  const docsLaterJobs = new Set(
    laterCand
      .filter((a) => a.job.required_docs.some((id) => tplKind.has(id) && ((a.job.contract_method ?? 'app') === 'app' || tplKind.get(id) !== 'contract')))
      .map((a) => a.job_id),
  )
  // 예정 근무에 덧붙는 줄: 배치 · 계약서 안내 · 서류는 모집이 끝나면 · 일정이 바뀐 알림 (큰 카드와 목록 카드가 같이 씀)
  const upcomingExtras = (a: AppWithJob) => (
    <>
      {/* ✏️ 정기 개선 2026-12-16 22:35 — 새로 추가: 최근 24시간 안에 확정된 근무면 '✓ 새로 확정 · 오늘 14:05' (초록 ✓ 0.25초 톡 · 움직임 줄이기면 없음) — 나머지 줄은 그대로 */}
      {freshOkIds.has(a.id) && (
        <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-emerald-700" data-fresh-ok={a.id}>
          <span
            aria-hidden
            className="grid size-4 shrink-0 animate-pop place-items-center rounded-full bg-emerald-600 text-[10px] leading-none text-white [animation-duration:250ms] motion-reduce:animate-none"
          >
            ✓
          </span>
          새로 확정 · {freshWhen(a)}
        </p>
      )}
      {a.position && <p className="mt-0.5 text-sm font-semibold text-brand-700"><Icon name="pin" /> 배치 · {a.position}</p>}
      <ContractNote job={a.job} received={a.contract_received_at} compact />
      {docsLaterJobs.has(a.job_id) && (
        <p className="mt-0.5 flex items-center gap-1 text-xs text-sub" data-docs-later>
          <Icon name="file" className="shrink-0 text-mute" />
          {/* 늦어도 언제 오는지 (근무 전날 저녁 · 마감하면 더 일찍) — 정기 개선 2026-11-25 04:36 */}
          <span className="min-w-0 truncate">{docsAutoAt(a.job, Date.now(), false, true) ? `서명할 서류는 늦어도 ${docsAutoAt(a.job, Date.now(), false, true)}에 와요` : '서명할 서류는 모집이 끝나면 와요'}</span>
        </p>
      )}
    </>
  )
  // ✏️ 정기 개선 2026-12-24 17:35 — 새로 추가: 복장·준비물을 체크 칩으로 나눌 수 있는지 (쉼표·가운뎃점 등으로 나눔 · 20자 넘는 말이 있으면 칩 대신 적힌 그대로 한 줄씩 — 빠지는 말이 없게)
  const prepSplit = (job: AppWithJob['job']) => {
    const parts = `${job.dress_code ?? ''},${job.supplies ?? ''}`.split(/[,·、/\n]+/).map((x) => x.trim()).filter((x) => x.length > 0)
    const uniq = [...new Set(parts)]
    return uniq.length >= 2 && uniq.length <= 8 && uniq.every((x) => x.length <= 20) ? uniq : null
  }
  // 복장·준비물을 적힌 그대로 한 줄씩 (칩으로 못 나눌 때)
  const prepRows = (job: AppWithJob['job'], tag: string) => (
    <>
      {job.dress_code && (
        <p className="text-sm text-sub" {...{ [`data-${tag}-dress`]: '' }}>
          <Icon name="shirt" className="text-mute" /> <b className="font-semibold text-sub">복장</b> {job.dress_code}
        </p>
      )}
      {job.supplies && (
        <p className="text-sm text-sub" {...{ [`data-${tag}-supplies`]: '' }}>
          <Icon name="bag" className="text-mute" /> <b className="font-semibold text-sub">준비물</b> {job.supplies}
        </p>
      )}
    </>
  )
  // ✏️ 정기 개선 2026-12-24 17:35 — 새로 추가: '예정된 근무' 목록의 내일 근무 카드에 '내일 챙길 것' (집결 · 복장·준비물 체크)
  //   · 오늘 근무가 있어 위 '다음 근무' 큰 카드가 안 나올 때, 또는 내일 근무가 두 건 이상일 때 목록 카드에서도 전날 밤 미리 챙기게
  //   · 체크는 큰 카드·오늘 근무 카드와 같은 저장 칸 (prep-공고-그날) → 내일 아침 오늘 근무 카드에 그대로 이어짐
  //   · 내일 근무만 (모레부터는 목록을 짧게) · 취소된 공고 뺌 · 0.25초 올라오며 나타남 (움직임 줄이기면 그대로)
  const tomorrowPrep = (a: AppWithJob) => {
    const j = a.job
    if (firstDay(a) !== tomorrow || j.status === 'cancelled' || !(j.meeting_point || j.dress_code || j.supplies)) return null
    const chips = prepSplit(j)
    return (
      <div className="mt-2 animate-rise space-y-1 [animation-duration:250ms] motion-reduce:animate-none" data-tomorrow-prep={a.job_id}>
        {j.meeting_point && (
          <p className="text-sm text-sub" data-tomorrow-meet>
            <Icon name="flag" className="text-mute" /> <b className="font-semibold text-sub">집결</b> {j.meeting_point}
          </p>
        )}
        {chips ? <PrepChecklist storageKey={`prep-${a.job_id}-${firstDay(a)}`} items={chips} /> : prepRows(j, 'tomorrow')}
      </div>
    )
  }
  // 확정 뒤 담당자가 시간·장소를 바꿨으면 눈에 띄게 — 무엇이 어떻게 바뀌었는지 바로 (공고까지 안 들어가도) · 안 읽었으면 '새'
  // (카드 전체 너비 — 목록 카드의 좁은 왼쪽 칸에 넣으면 두 줄로 꺾이고 새 값이 잘림)
  const changeNote = (a: AppWithJob) => {
    const n = latestNotice.get(a.job_id)
    if (!n || signalOf(n.body) !== 'change') return null
    return (
      <div className="mt-2 rounded-xl bg-amber-50 text-sm ring-1 ring-amber-200" data-change-note={n.read_at ? 'read' : 'new'}>
        <Link href={`/me/chat?co=${a.job.company_id}`} className="block rounded-xl px-3 py-2.5 transition active:scale-[0.98]">
          <span className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
            🔔 {fmtDate(kstDate(n.created_at))}에 일정이 바뀌었어요
            <AckMark n={n} />
          </span>
          <ChangeRows body={n.body} />
        </Link>
        <AckButton n={n} />
      </div>
    )
  }
  // 근무 전날: '내일 갈게요' 한 번 → 담당자 화면에 출근 확인으로 모임 (전날 밤 전화 돌리는 일을 줄임)
  // ✏️ 정기 개선 2026-12-14 01:35: 오늘 아파서·다쳐서·사정으로 쉬거나 먼저 귀가했으면 '다음 근무' 큰 카드(내일)의 이 줄 위에 한 줄 (새로 추가 · 나머지 그대로)
  //   예전: <>…</> 없이 아래 p/form만 · 큰 카드일 때만 (아래 목록 카드는 '내일 근무도 있어요' 칸이 따로 가리킴)
  const comingRow = (a: AppWithJob) =>
    firstDay(a) === tomorrow && a.job.status !== 'cancelled' && (
    <>
    {sickHint && a.id === sickBigNext && (
      <p className="mt-3 animate-pop rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-900 [animation-duration:250ms] motion-reduce:animate-none" data-coming-sick={sickHint.reason}>
        <b className="font-semibold">
          {sickWord(sickHint.reason)} 오늘 {sickHint.left ? '먼저 귀가했어요' : '쉬는 날이에요'}.
        </b>{' '}
        내일도 어려우면 오늘 미리 ‘못 가요’를 눌러 주세요.
      </p>
    )}
    {comingSent.has(a.job_id) ? (
      <p id={a.id === comingFirst ? 'coming' : undefined} className="mt-3 flex scroll-mt-24 items-center justify-between gap-2 border-t border-line pt-2 text-sm" data-coming="done">
        <span className="flex min-w-0 items-center gap-1.5 font-semibold whitespace-nowrap text-emerald-700">
          <span aria-hidden className="grid size-5 shrink-0 animate-pop place-items-center rounded-full bg-emerald-600 text-[11px] leading-none font-bold text-white">
            ✓
          </span>
          내일 출근 확인함 · {comingSent.get(a.job_id)}
        </span>
        {/* 확인한 뒤에 사정이 생겼을 때: 공고의 '근무를 못 하게 됐어요'로 (전화 먼저 안내가 거기 있음) */}
        {/* ✏️ 정기 개선 2026-12-12 08:35: 여러 날 근무(남은 날 2일 이상)면 내일만 빼는 '근무일 빼기' 칸으로 — 예전: 늘 href={`/jobs/${a.job_id}?cant=1#cant`} */}
        <Link href={cantHref(a.job_id, a.job, a.available_dates, tomorrow, today)} className="-mr-1 inline-flex min-h-10 shrink-0 items-center px-1 text-xs font-semibold whitespace-nowrap text-sub active:opacity-60" data-coming-cant>
          못 가게 됐어요
        </Link>
      </p>
    ) : (
      <form id={a.id === comingFirst ? 'coming' : undefined} action={confirmComing.bind(null, a.id)} className="mt-3 flex scroll-mt-24 items-center gap-2 border-t border-line pt-3" data-coming="ask">
        <span className="min-w-0 flex-1 text-sm text-sub">
          <b className="font-semibold text-ink">내일</b> 올 수 있나요?
        </span>
        {/* 못 오면 전날에 바로 알리게: 공고의 '근무를 못 하게 됐어요' 칸을 열어 둠 (담당자가 대신할 사람을 구할 시간) */}
        {/* ✏️ 정기 개선 2026-12-12 08:35: 여러 날 근무(남은 날 2일 이상)면 내일만 빼는 '근무일 빼기' 칸으로 — 예전: 늘 href={`/jobs/${a.job_id}?cant=1#cant`} */}
        <Link href={cantHref(a.job_id, a.job, a.available_dates, tomorrow, today)} className="btn-gray btn-sm min-h-10 shrink-0 px-3 whitespace-nowrap" data-coming-cant>
          못 가요
        </Link>
        <SubmitButton className="btn-primary btn-sm min-h-10 shrink-0 px-4 whitespace-nowrap" pendingText="알리는 중…" track="내일 갈게요">
          내일 갈게요
        </SubmitButton>
      </form>
    )}
    </>
    ) /* ✏️ 정기 개선 2026-12-14 01:35 — 예전: ))  (조각 <>…</>을 닫음) */
  // 문의함 안내의 '출근 확인하기' 버튼이 데려올 곳 (내일 근무가 여러 개면 첫 카드)
  const comingFirst = upcoming.find((x) => firstDay(x) === tomorrow && x.job.status !== 'cancelled')?.id ?? null
  const dLabel = (d: string) => {
    const n = Math.round((Date.parse(d) - Date.parse(today)) / 86_400_000)
    return n === 1 ? '내일' : `D-${n}`
  }
  // ✏️ 정기 개선 2026-12-07 20:35: 확정된 내 근무끼리 시간이 겹침 (두 회사에서 같은 시간에 확정된 때 등) → 위에 칸 하나 + 이번 주 칸 주황
  //   · 내 지원만 (user_id = 나) · 취소된 공고·끝난 근무·이미 지나간 겹침은 뺌 · 처음 겹치는 시각 순 · 칸에는 3쌍까지
  const liveApproved = approved.filter((a) => a.job.status !== 'cancelled' && a.job.end_date >= today)
  const clashPairs: { a: AppWithJob; b: AppWithJob; wins: ReturnType<typeof overlapAll> }[] = []
  for (let i = 0; i < liveApproved.length; i++) {
    for (let j = i + 1; j < liveApproved.length; j++) {
      const [x, y] = [liveApproved[i], liveApproved[j]]
      const wins = overlapAll({ ...x.job, dates: x.available_dates }, { ...y.job, dates: y.available_dates }, Date.now())
      if (!wins.length) continue
      // 그날 먼저 시작하는 근무를 위에 (막대도 같은 순서)
      clashPairs.push(wins[0].a[0] <= wins[0].b[0] ? { a: x, b: y, wins } : { a: y, b: x, wins: wins.map((w) => ({ a: w.b, b: w.a, min: w.min })) })
    }
  }
  const clashAt = (p: (typeof clashPairs)[number]) => Math.max(p.wins[0].a[0], p.wins[0].b[0])
  clashPairs.sort((p, q) => clashAt(p) - clashAt(q))
  const clashDays = new Set(clashPairs.flatMap((p) => p.wins.map((w) => kstDate(new Date(Math.max(w.a[0], w.b[0]))))))
  const waiting = apps.filter((a) => a.status === 'applied' && a.job.end_date >= today)
  // 이번 주 내 근무 한눈에: 오늘부터 7일, 근무가 있는 날은 파랗게 (누르면 그 근무 카드로)
  const week = Array.from({ length: 7 }, (_, i) => kstDate(new Date(Date.parse(`${today}T12:00:00+09:00`) + i * 86_400_000)))
  const workDays = (a: AppWithJob) => a.available_dates ?? dateList(a.job.start_date, a.job.end_date)
  const weekWork = week.map((d) => approved.filter((a) => a.job.status !== 'cancelled' && workDays(a).includes(d)))
  const weekCount = weekWork.filter((w) => w.length > 0).length
  // ✏️ 정기 개선 2026-12-08 20:35: 오늘 근무를 마친 뒤 보여 줄 '다음 근무' — 내 확정 근무(취소된 공고 빼고) 중 오늘 다음 첫 근무일 (여러 날 행사의 다음 날도)
  //   · 그날 서로 동의한 시간 변경이 있으면 그 시작 시각 · 같은 날이면 먼저 시작하는 근무 (예전: 없음)
  const nextWork = (() => {
    let best: { a: AppWithJob; d: string; start: string } | null = null
    for (const a of approved) {
      if (a.job.status === 'cancelled') continue
      const d = workDays(a).filter((x) => x > today).sort()[0]
      if (!d) continue
      const c = shifts.find((x) => x.job_id === a.job_id && x.status === 'agreed' && x.work_date === d)
      const start = hhmm(c?.start_time ?? a.job.start_time)
      if (!best || d < best.d || (d === best.d && start < best.start)) best = { a, d, start }
    }
    return best
  })()
  // ✏️ 정기 개선 2026-12-14 01:35 — 새로 추가: 오늘 아파서·다쳐서·사정으로 알렸거나 먼저 귀가했으면(sickHint) 내일 근무를 미리 보여 줌 (못 가면 오늘 알리게)
  //   내 확정 근무 중 내일이 내 근무일인 것 (취소된 공고 빼고 · 고른 날이 있으면 그날만 · 그날 서로 동의한 시간 변경이 있으면 그 시작 시각) · 시작 순
  //   오늘 근무가 없어 내일 근무가 '다음 근무' 큰 카드로 보이면 그 카드의 '내일 올 수 있나요?' 위에 한 줄을 더하고 아래 칸에서는 뺌 (같은 말 두 번 안 함)
  const sickBigNext = todayApps.length === 0 && nextApp && firstDay(nextApp) === tomorrow ? nextApp.id : null
  const sickTomorrow = sickHint
    ? approved
        .filter((a) => a.job.status !== 'cancelled' && a.id !== sickBigNext && (a.available_dates?.length ? a.available_dates : dateList(a.job.start_date, a.job.end_date)).includes(tomorrow))
        .map((a) => ({ a, start: hhmm(shifts.find((x) => x.job_id === a.job_id && x.status === 'agreed' && x.work_date === tomorrow)?.start_time ?? a.job.start_time) }))
        .sort((x, y) => x.start.localeCompare(y.start))
    : []
  // 오늘 아직 할 근무가 남았는지 (그 근무 카드가 위에 있으니 '다음 근무' 줄은 안 보임) — 오늘 근무일이고, 종료 기록이 없고, 시간이 지나 버린 근무도 아님
  const todayLeft = (a: AppWithJob) =>
    todayApps.some(
      (x) =>
        x.id !== a.id &&
        x.job.status !== 'cancelled' &&
        workDays(x).includes(today) &&
        !atts.some((t) => t.job_id === x.job_id && t.work_date === today && t.clock_out) &&
        !overNoRecord(x),
    )
  // ✏️ 정기 개선 2026-12-01 20:36: 이번 주에 두 회사 이상 일하면 칸마다 점 대신 그날 회사 첫 글자 (어느 날이 어느 회사 일인지 한눈에 · 한 회사만이면 예전처럼 점)
  const weekCos = new Set(weekWork.flat().map((a) => a.job.company_id))
  const weekInitials = (w: AppWithJob[]) => [...new Map(w.map((a) => [a.job.company_id, companyInitial(a.job.company?.company_name ?? '회사')])).values()].slice(0, 2)
  // ✏️ 정기 개선 2026-12-30 23:35 — 새로 추가: 이번 주 확정 근무가 두 회사 이상이면 회사별 근무 날 수 (칸의 첫 글자가 어느 회사인지 + 누르면 그 회사 날만 진하게) · 많은 날 → 이름 순
  const weekCoList =
    weekCos.size > 1
      ? [...weekCos]
          .map((cid) => ({
            id: cid,
            name: weekWork.flat().find((a) => a.job.company_id === cid)?.job.company?.company_name ?? '회사',
            days: weekWork.filter((w) => w.some((a) => a.job.company_id === cid)).length,
          }))
          .sort((x, y) => y.days - x.days || x.name.localeCompare(y.name, 'ko'))
      : []
  // 서류는 근무가 확정된 동안만 열 수 있음 (지원 취소·확정 되돌림이면 관리자 문의)
  const appStatus = new Map(apps.map((a) => [a.job_id, a.status]))
  const docOpen = (jobId: string) => canOpenJobDocs(appStatus.get(jobId))
  const pendingDocs = docs.filter((d) => d.status === 'pending' && docOpen(d.job_id))
  // 서명한 서류 중 서명한 뒤에 그 공고의 '🔔 일정 변경'을 받은 것: '일정 바뀜' (내 문의함 알림만 · 정기 개선 2026-11-22 08:35)
  const signedJobIds = [...new Set(docs.filter((d) => d.status === 'signed' && d.signed_at).map((d) => d.job_id))]
  const lastChange = new Map<string, string>()
  if (signedJobIds.length) {
    const { data: ch } = await db()
      .from('messages')
      .select('created_at, body, job_id, thread_user_id')
      .eq('thread_user_id', user.id)
      .eq('from_admin', true)
      .in('job_id', signedJobIds.slice(0, 100))
      .order('created_at', { ascending: false })
      .limit(500)
    for (const m of (ch ?? []) as { created_at: string; body: string; job_id: string | null; thread_user_id: string }[]) {
      if (m.thread_user_id !== user.id || !m.job_id || signalOf(m.body) !== 'change') continue
      if (m.created_at > (lastChange.get(m.job_id) ?? '')) lastChange.set(m.job_id, m.created_at)
    }
  }
  const docChanged = (d: { job_id: string; signed_at: string | null }) => !!d.signed_at && (lastChange.get(d.job_id) ?? '') > d.signed_at
  // 오늘 근무인데 현장 담당 번호가 없는 공고: 그 회사의 문의 연락처로 (근무 날 연락할 곳이 없지 않게 · 회사 설정의 문의 담당자)
  const noMgr = [...new Set(todayApps.filter((a) => !a.job.manager_phone).map((a) => a.job.company_id))]
  const coContact = new Map<string, { name: string | null; phone: string }>(
    noMgr.length
      ? (
          ((await db()
            .from('companies')
            .select('id, contact_name, contact_phone, company_phone')
            .in('id', noMgr)
            .then(
              (r) => r.data,
              () => null,
            )) ?? []) as { id: string; contact_name: string | null; contact_phone: string | null; company_phone: string | null }[]
        )
          .filter((c) => c.contact_phone || c.company_phone)
          .map((c) => [c.id, { name: c.contact_name, phone: (c.contact_phone || c.company_phone)! }])
      : [],
  )
  // 오늘의 근무 카드가 그 공고의 '서명 ›' 줄을 보여 주는 경우 (오늘이 내 근무일이고 지난 근무 종료를 따로 받는 중이 아니면)
  // → 위 '서명할 서류' 카드에서는 그 서류를 뺌 (같은 안내를 한 화면에 두 번 보이지 않게 · 다른 공고 서류만 남음)
  const signInToday = new Set(
    todayApps
      .filter((a) => {
        const open = openAtt?.job_id === a.job_id ? openAtt : null
        const worked = atts.some((t) => t.job_id === a.job_id && t.work_date === today)
        const notChosen = a.available_dates && !a.available_dates.includes(today)
        const forgot = open && open.work_date < today && Date.now() >= scheduledEnd(shiftOf(a.job, open), open.work_date).getTime()
        return !(notChosen && !worked && !open) && !forgot
      })
      .map((a) => a.job_id),
  )
  // 서명할 서류마다 그 근무가 언제인지: 이미 시작·끝났으면 빨갛게 위로 (근로계약서는 일하기 전에 받는 것) · 아니면 'M/D 근무 전' (정기 개선 2026-11-23 18:36)
  const appOfJob = new Map(apps.map((a) => [a.job_id, a]))
  const docWhen = (jobId: string): { late: boolean; text: string; day: string } => {
    const a = appOfJob.get(jobId)
    if (!a?.job) return { late: false, text: '', day: '9999-12-31' }
    const days = a.available_dates?.length ? [...a.available_dates].sort() : null
    const first = days ? days[0] : a.job.start_date
    const last = days ? days[days.length - 1] : a.job.end_date
    if (last < today) return { late: true, text: '근무 끝남', day: first }
    if (first <= today) return { late: true, text: '근무 시작됨', day: first }
    return { late: false, text: `${fmtDate(first)} 근무 전`, day: first }
  }
  const topDocs = pendingDocs
    .filter((d) => !signInToday.has(d.job_id))
    .sort((x, y) => {
      const a = docWhen(x.job_id), b = docWhen(y.job_id)
      return Number(b.late) - Number(a.late) || a.day.localeCompare(b.day)
    })
  // 위 카드가 없으면 바로 가기(/me#sign-docs)는 오늘의 근무 카드의 첫 '서명 ›' 줄로
  const signAnchorJob = topDocs.length === 0 ? pendingDocs.find((d) => signInToday.has(d.job_id))?.job_id : undefined
  // ✏️ 정기 개선 2026-12-26 00:35 (새로 추가): 이 공고 담당자가 서명을 요청한 때 (첫 줄 '✍️ 서류 서명 요청' · 24시간 안 · 내 문의함 최근 30개 안 · 가장 최근 것)
  //   서명 줄 아래 '담당자가 서명을 기다려요 · HH:MM' — 알림을 놓쳐도 화면에서 바로 보이게 ('담당자가 근무 종료를 기다려요'와 같은 꼴)
  //   서명할 서류가 남은 공고 줄에만 · 그 공고(job_id)로 온 글만 · 10분 안이면 점이 깜빡이고 줄이 톡 0.25초 (움직임 줄이기면 없음)
  const signAskOf = (jobId: string) => {
    const m = adminJobMsgs.find((x) => x.job_id === jobId && x.body.startsWith(SIGN_NUDGE) && Date.now() - Date.parse(x.created_at) < 24 * 3600_000)
    if (!m) return null
    const fresh = Date.now() - Date.parse(m.created_at) < 10 * 60_000
    return { at: kstDate(m.created_at) === today ? kstTime(m.created_at) : `어제 ${kstTime(m.created_at)}`, fresh }
  }
  const signAskLine = (jobId: string, tone: 'amber' | 'rose' = 'amber') => {
    const ask = signAskOf(jobId)
    if (!ask) return null
    return (
      <p
        className={`flex items-center gap-1.5 px-1 text-xs font-semibold ${tone === 'rose' ? 'text-rose-700' : 'text-amber-800'} ${ask.fresh ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
        data-sign-asked={ask.fresh ? 'fresh' : 'old'}
      >
        <span className="relative flex size-2 shrink-0" aria-hidden>
          {ask.fresh && <span className={`absolute inline-flex size-full animate-ping rounded-full opacity-75 motion-reduce:hidden ${tone === 'rose' ? 'bg-rose-400' : 'bg-amber-400'}`} />}
          <span className={`relative inline-flex size-2 rounded-full ${tone === 'rose' ? 'bg-rose-500' : 'bg-amber-500'}`} />
        </span>
        <span className="min-w-0 truncate">담당자가 서명을 기다려요 · {ask.at}</span>
      </p>
    )
  }
  const jobsById = new Map(apps.map((a) => [a.job_id, a.job]))
  // ✏️ 사용자 요청 2026-12-12 "두번하니까 6명으로 떠 · 연동 되게": 같은 날을 다루는 예전 답 기다림 요청은 카드에서 뺌 (새 요청 하나만 · 답하면 예전 것도 정리됨)
  const askShifts = latestAsks(pendingShifts, (jid) => {
    const j = jobsById.get(jid)
    return !!j && j.start_date === j.end_date
  })
  // ✏️ 정기 개선 2026-12-12 21:35 (새로 추가): 근무시간 변경 요청이 오늘 이 근무에 해당하는지 (날짜를 정한 요청은 그날 · 전체 일정 요청은 공고 기간 안이면)
  const askCoversToday = (c: ShiftChange) => {
    const j = jobsById.get(c.job_id)
    return c.work_date ? c.work_date === today : !!j && j.start_date <= today && today <= j.end_date
  }
  // ✏️ 정기 개선 2026-12-12 21:35 (새로 추가): 지금 근무 중인데 담당자가 끝나는 시간을 늦춰 답을 기다리면 — 원래 끝나는 시각이 지났는지 / 한 시간 안인지
  //   (답하기 전엔 출퇴근 기록이 예전 시각으로 묶여 그 뒤 시간이 급여에 안 들어감 · 표시만 하고 계산 규칙은 그대로)
  const askDue = (c: ShiftChange) => {
    if (!askCoversToday(c) || openAtt?.job_id !== c.job_id || openAtt.work_date !== today) return null
    const prevEnd = scheduledEnd({ start_time: c.prev_start, end_time: c.prev_end }, today).getTime()
    if (scheduledEnd({ start_time: c.start_time, end_time: c.end_time }, today).getTime() <= prevEnd) return null
    const left = Math.ceil((prevEnd - Date.now()) / 60_000)
    if (left <= 0) return { over: true as const, end: hhmm(c.prev_end), left: 0 }
    return left <= 60 ? { over: false as const, end: hhmm(c.prev_end), left } : null
  }
  // 서류 목록 아랫줄: 어느 회사 · 어느 공고 서류인지 (여러 회사 근로계약서가 같은 이름이어도 구분되게)
  const docJobLine = (jobId: string) => {
    const j = jobsById.get(jobId)
    return [j?.company?.company_name, j?.title].filter(Boolean).join(' · ')
  }
  // ✏️ 정기 개선 2026-12-07 05:35: 서명할 서류가 두 곳 이상 회사 것이면 (새로 추가 · 한 회사면 예전 그대로)
  //   제목 옆 '· 회사 n곳' + 줄마다 회사 이름을 짧게 굵게 (법인 표시는 1px 안쪽에 숨김 — 읽어 주기·복사는 전체 이름 그대로) → 공고 이름이 덜 잘리고 어느 회사 서류인지 바로 보임
  const signCoCount = new Set(topDocs.map((d) => jobsById.get(d.job_id)?.company_id ?? '')).size
  const weekAgo = kstDate(new Date(Date.now() - 7 * 86_400_000).toISOString())
  const otItems = atts
    .filter((a) => a.clock_out && !a.paid)
    .map((a) => {
      const job = jobsById.get(a.job_id)
      if (!job) return null
      const d = calcDay(job, a)
      const recentReject = a.ot_status === 'rejected' && a.ot_by === 'admin' && a.work_date >= weekAgo
      // ✏️ 사용자 요청 2026-12-21 (급여 수정 1): 담당자가 확인된 연장을 늘려 인정했으면(ot_raise_minutes) 그 줄도 — 내가 '맞아요'를 눌러야 급여에 들어감
      //   예전: return d.afterMin >= OT_ASK_MIN && (d.otOpen || recentReject) ? { a, job, afterMin: d.afterMin } : null
      const raise = a.ot_status === 'agreed' && a.ot_raise_minutes != null ? Math.min(a.ot_raise_minutes, d.afterMin) : 0
      const raiseWait = raise > d.agreedOtMin
      return d.afterMin >= OT_ASK_MIN && (d.otOpen || recentReject || raiseWait)
        ? { a, job, afterMin: d.afterMin, raise: raiseWait ? raise : 0, agreedMin: d.agreedOtMin }
        : null
    })
    .filter((x) => x !== null)
  // ✏️ 정기 개선 2026-12-14 22:35 (새로 추가): 연장 확인 카드 — 내가 일한 회사가 두 곳 이상이면 줄마다 어느 회사 근무인지 (짧은 이름 · 한 회사면 예전 그대로)
  const otCoMany = new Set([...jobsById.values()].map((j) => j?.company_id ?? '')).size > 1

  // 근무 내역: 공고별 정산 (주휴수당 포함 · 회사가 정산할 금액과 같게)
  const [attsPay, pd] = await Promise.all([attsPayP, paydaysP])
  const history = [...new Set(atts.map((a) => a.job_id))]
    .map((jobId) => {
      const job = jobsById.get(jobId)
      if (!job) return null
      const rows = attsPay.filter((a) => a.job_id === jobId)
      const s = settle(job, rows.map((r) => calcDay(job, r)))
      // 오늘 아직 근무 중이면 '종료 기록 없음'이 아니라 '오늘 근무 중' (퇴근하면 그날이 계산됨)
      const live = workingToday(rows, today)
      // 근무 시간이 끝났는데 종료를 안 누름 → '끝나면 계산돼요' 대신 '종료를 눌러야 계산돼요' (오늘 근무 카드의 안내와 같은 말)
      const liveOver = rows.some((r) => !!r.clock_in && !r.clock_out && r.work_date === today && Date.now() >= scheduledEnd(todayShift(job, r), r.work_date).getTime())
      return { job, rows, s, live, liveOver, paid: rows.every((r) => r.paid) }
    })
    .filter((x) => x !== null)
  // ✏️ 정기 개선 2026-12-27 17:35 (새로 추가): 아래 근무 카드(최근 3개) 중 입금 전인데 정산일 안내가 아직 없는 공고의 회사만 —
  //   그 회사가 보통 근무 며칠 뒤 입금했는지 (회사별 지급 기록 중간값 · 숫자만 · 다른 회사 값은 그 회사 카드에만)
  const typicalCos = [...new Set(history.slice(0, 3).filter((h) => !h.paid && !(h.live > 0 && h.s.days === 0) && pd && !pd.label(h.job) && h.job.company_id).map((h) => h.job.company_id as string))]
  const typicalBy = new Map(await Promise.all(typicalCos.map(async (c) => [c, await payDays(c).catch(() => null)] as const)))
  // ✏️ 정기 개선 2026-12-11 21:35: 입금 대기 요약 (회사별) — 아래 근무 카드는 최근 3개뿐이라 예전 공고의 '정산일 지남'이 안 보이던 것
  //   두 건 이상이거나, 카드에 안 보이는 공고가 입금 전일 때만 (한 건이 카드에 이미 보이면 같은 말 반복 안 함)
  //   금액·정산일은 카드·지난 근무와 같은 값(s.net · pd)을 더하고 고르기만 함 · 내 기록만
  const owedJobs = history.filter((h) => !h.paid && h.s.net > 0)
  const shownJobs = new Set(history.slice(0, 3).map((h) => h.job.id))
  const owedRows: OwedRow[] =
    owedJobs.length >= 2 || owedJobs.some((h) => !shownJobs.has(h.job.id))
      ? [
          ...owedJobs
            .reduce((m, h) => {
              const id = h.job.company_id ?? ''
              const g = m.get(id) ?? { id, name: h.job.company?.company_name ?? '회사', jobs: [] as typeof owedJobs }
              g.jobs.push(h)
              m.set(id, g)
              return m
            }, new Map<string, { id: string; name: string; jobs: typeof owedJobs }>())
            .values(),
        ]
          .map((g) => {
            // 가장 급한 공고: 정산일이 지난 것(오래된 순) → 다가오는 것(빠른 순) → 날짜 모름
            const rank = (h: (typeof owedJobs)[number]) => {
              const d = pd?.due(h.job) ?? null
              return d ? (d < today ? `0${d}` : `1${d}`) : '2'
            }
            const top = [...g.jobs].sort((a, b) => rank(a).localeCompare(rank(b)))[0]
            const due = pd?.due(top.job) ?? null
            return {
              companyId: g.id,
              name: g.name,
              net: g.jobs.reduce((s, h) => s + h.s.net, 0),
              n: g.jobs.length,
              state: (due ? (due < today ? 'late' : 'soon') : 'none') as OwedRow['state'],
              jobId: top.job.id,
              label: pd?.label(top.job) ?? null,
              due,
              asked: pd?.asked(top.job) ?? false,
            }
          })
          .sort((a, b) => ({ late: 0, soon: 1, none: 2 })[a.state] - ({ late: 0, soon: 1, none: 2 })[b.state] || (a.due ?? '').localeCompare(b.due ?? '') || b.net - a.net)
      : []
  // 지난 근무에서 회사로 골라 볼 수 있는지 (일한 회사가 두 곳 이상일 때만 그 화면에 회사 칩이 있음)
  const owedFilterable = new Set(history.map((h) => h.job.company_id)).size > 1

  // 계좌·사진 등록 안내 (근무 날에는 오늘의 근무 아래에) — 둘 다면 한 카드에 두 줄로 (위아래로 덜 길게)
  // 계좌를 요청한 회사가 있으면 누가 기다리는지 (확정 전이어도 보임 · 작은 깜빡임 점)
  const askers = hasAccount ? [] : await askersP
  const nags = [
    // 근무가 잡혔거나 일한 적이 있는데 계좌가 없으면 (급여를 못 받음)
    !hasAccount && (approved.length > 0 || atts.length > 0 || askers.length > 0)
      ? {
          key: 'account',
          href: '/me/profile#bank_account',
          icon: 'card' as const,
          tone: 'bg-rose-50 text-rose-600',
          title: '급여 계좌를 등록해 주세요',
          sub: askers.length ? `${askersText(askers)}에서 기다려요` : '급여를 받으려면 꼭 필요해요',
          go: '등록',
          ping: askers.length > 0,
        }
      : null,
    !photoAt ? { key: 'photo', href: '/me/profile#photo', icon: 'camera' as const, tone: 'bg-brand-50 text-brand-600', title: '얼굴 사진을 올려 주세요', sub: '현장 담당자가 알아보기 쉬워요', go: '올리기', ping: false } : null,
  ].filter((n) => n !== null)
  const profileNags = nags.length ? (
    <div className="card divide-y divide-line overflow-hidden p-0" data-profile-nags>
      {nags.map((n) => (
        <Link key={n.key} href={n.href} className="flex items-center gap-3 px-4 py-3 transition-colors active:bg-bg" data-nag={n.key}>
          <span aria-hidden className={`relative grid size-9 shrink-0 place-items-center rounded-xl text-lg ${n.tone}`}>
            <Icon name={n.icon} />
            {/* 회사가 계좌를 기다리는 중: 모서리에 작은 점 (움직임 줄이기면 깜빡이지 않음) */}
            {n.ping && (
              <span className="absolute -top-0.5 -right-0.5 flex size-2.5" data-nag-ping>
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex size-2.5 rounded-full bg-amber-500" />
              </span>
            )}
          </span>
          {/* ✏️ 정기 개선 2026-12-06 20:35: data-lg-wrap — 글자 크게 보기에서 '급여 계좌를 등록해 주…'처럼 할 일이 잘리지 않고 두 줄까지 (보통 글자는 그대로) */}
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold" data-lg-wrap>{n.title}</span>
            <span className={`block truncate text-[13px] ${n.ping ? 'font-semibold text-amber-700' : 'text-sub'}`} data-nag-sub data-lg-wrap>
              {n.sub}
            </span>
          </span>
          <span className="shrink-0 whitespace-nowrap text-sm font-semibold text-brand-600">{n.go} →</span>
        </Link>
      ))}
    </div>
  ) : null

  // ✏️ 사용자 요청 2027-01-01 (점수 넣어 레벨 고도화): 성실 점수 재료(내 근무 기록 · 모든 회사)도 같이 물음 · 못 읽으면 점수 줄 없이
  //   예전: const [nudge, newComments, reviewedJobs] = await Promise.all([nudgeP, newCommentsP, …후기])
  const [nudge, newComments, reviewedJobs, myRel] = await Promise.all([
    nudgeP,
    newCommentsP,
    // 레벨 카드의 '후기' 점수 (못 읽으면 0)
    !pro && user.role !== 'admin' ? myReviewedJobs(user.id).catch(() => new Set<string>()) : Promise.resolve(new Set<string>()),
    !pro && user.role !== 'admin' ? myReliability(user.id).catch(() => null) : Promise.resolve(null),
  ])
  const roomPins = await roomPinsP // ✏️ 정기 개선 2027-01-02 10:35 (새로 추가)
  // ✏️ 정기 개선 2027-01-02 10:35 — 새로 추가: 카드 안 한 줄 '📌 단체방 공지 · 첫 줄 ›' → 그 단체방 (?pin=1 이면 방 위 공지가 한 번 반짝)
  //   방을 열면 읽은 때가 바뀌어 다음부터 안 보임 · 같은 글을 1:1 공지로도 받아 바로 위 공지 칸에 이미 보이면 겹치지 않게 뺌
  const roomPinLine = (jobId: string, noticeBody?: string | null) => {
    const p = roomPins.get(jobId)
    if (!p) return null
    const st = stickerOf(p.body)
    const first = st ? `[이모티콘] ${st.label}` : (p.body.split('\n').map((x) => x.trim()).find(Boolean) ?? '')
    if (!first) return null
    const flat = (x: string) => x.replace(/\s+/g, '')
    if (noticeBody && !st && flat(noticeBody).includes(flat(first))) return null
    return (
      <Link
        href={`/me/chat/room/${jobId}?pin=1`}
        className="mt-2 flex min-w-0 items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-sm ring-1 ring-amber-200 transition active:scale-[0.98]"
        data-room-pin-unseen={jobId}
      >
        <span aria-hidden className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none">
          📌
        </span>
        <span className="shrink-0 text-xs font-bold text-amber-800">단체방 공지</span>
        <span className="min-w-0 flex-1 truncate text-ink">{first}</span>
        <span aria-hidden className="shrink-0 text-amber-700">
          ›
        </span>
      </Link>
    )
  }
  // 병아리 레벨 (아르바이트만 · 기록으로 계산, 저장하지 않음)
  const xp =
    !pro && user.role !== 'admin'
      ? computeXp({
          shifts: atts.map((a) => {
            const job = jobsById.get(a.job_id)
            const start = a.sched_start ?? job?.start_time
            return shiftFacts(a, start ? kstAt(a.work_date, start) : null)
          }),
          signedDocs: docs.filter((d) => d.status === 'signed').length,
          reviews: reviewedJobs.size,
          profileComplete: !!(me?.photo_at && me.bank_account_enc && me.emergency_phone && me.address && Array.isArray(me.careers) && me.careers.length > 0),
        })
      : null
  // ✏️ 사용자 요청 2027-01-01: 레벨 카드에 성실 점수 (기록 3번 전이면 null → '근무 3번 하면 생겨요') · 못 읽었으면 undefined → 줄 없음
  if (xp) xp.score = myRel ? scoreOf(myRel) : undefined
  // ✏️ 정기 개선 2027-01-01 01:35 (여러 회사): 회사마다 보는 성실 점수 — 2곳 이상에서 기록이 있을 때만 (내 기록만 · 그 회사 관리자는 그 회사 기록으로 센 점수만 봄)
  //   이름은 짧게(법인 표시 뺌) · 기록 많은 회사 먼저 · 최대 4곳 (예전: 없음)
  const coIds = xp && myRel ? Object.keys(myRel.byCompany) : []
  const coScores =
    coIds.length >= 2
      ? await db()
          .from('companies')
          .select('id, company_name')
          .in('id', coIds)
          .then((r) =>
            ((r.data ?? []) as { id: string; company_name: string }[])
              .map((c) => {
                const rr = myRel!.byCompany[c.id]
                const sc = scoreOf(rr)
                return { name: companyParts(c.company_name).core.trim() || c.company_name, full: c.company_name, score: sc?.score ?? null, tone: sc?.tone ?? null, n: rr.days + rr.noShow }
              })
              .sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'ko')),
          )
          .then((l) => (l.length >= 2 ? l : []), () => [])
      : []
  // 확정 대기 (지원하고 결과를 기다리는 공고). 오늘·다음 근무가 없으면 이 칸이 가장 궁금한 것이라 '오늘의 근무' 위로 올림
  // 곧 시작(하루 안)인데 아직 확정 전이면: 그 줄에서 바로 담당자에게 문의 (확정된 줄 알고 가거나, 안 된 줄 알고 안 가는 일을 막음)
  // 마지막 날 근무 시간까지 끝났는데 확정되지 않은 지원 (오늘 끝난 행사 · 밤을 넘기는 근무는 끝 시각이 다음 날):
  // '지원완료'로 계속 기다리지 않게 '행사가 끝나 확정되지 않았어요' · 맨 위로 올리지 않고 아래로
  // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 마지막 날 시간으로 (예전: kstAt(a.job.end_date, a.job.end_time) + 밤샘이면 하루)
  const endMsOf = (a: AppWithJob) => scheduledEnd(a.job, a.job.end_date).getTime()
  const lapsedApp = (a: AppWithJob) => a.job.status !== 'cancelled' && Date.now() >= endMsOf(a)
  const waitingLive = waiting.filter((a) => !lapsedApp(a))
  const waitingRows = [...waitingLive, ...waiting.filter(lapsedApp)]
  const waitingFirst = todayApps.length === 0 && !nextApp && waitingLive.length > 0
  // 오늘 하는 근무에 지원하고 확정을 기다리는 중: '오늘 예정된 근무가 없어요'라고 하면 안 가도 되는 줄 알 수 있어서 그대로 말함
  const waitToday = waitingLive.some((a) => workDays(a).includes(today))
  // 오늘 확정을 기다리는 근무의 시작 시각 (가장 이른 것) — 위 확정 대기 칸이 이미 '아직 확정 전'이라고 하니 아래 줄은 시각만 (같은 말 두 번 하지 않게)
  const waitTodayApp = waitingLive
    .filter((a) => workDays(a).includes(today))
    .sort((x, y) => x.job.start_time.localeCompare(y.job.start_time))[0]
  const waitTodayStart = waitTodayApp?.job.start_time.slice(0, 5)
  // 그 근무가 이미 시작했으면 '시작했어요' (위 칸의 '시작했는데 아직 확정 전이에요'와 같은 때) — 정기 개선 2026-11-21 15:35
  const waitTodayStarted = !!waitTodayApp && Date.now() >= dayStart(waitTodayApp.job, today).getTime() // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: kstAt(today, …start_time))
  // 이번 주 칸: 확정이 없는 날에 지원하고 기다리는 근무가 있으면 점선 (같은 날 또 지원하기 전에 한눈에 · 누르면 그 대기 카드로)
  const weekWait = week.map((d, i) => (weekWork[i].length ? [] : waitingLive.filter((a) => workDays(a).includes(d))))
  const weekWaitCount = weekWait.filter((w) => w.length > 0).length
  // ✏️ 정기 개선 2026-12-14 01:35 — 새로 추가: 이번 주 칸의 '쉼' — 아파서·다쳐서·사정으로 빠진 날 중 그날 확정·대기 근무가 하나도 없는 날 (내 기록 · 그 공고 회사 기록만)
  const weekRest = week.map((d, i) => (weekWork[i].length || weekWait[i].length ? undefined : sickRest.get(d)))
  const weekRestCount = weekRest.filter(Boolean).length
  const soonMs = Date.now() + 24 * 3600_000
  // ✏️ 정기 개선 2026-12-17 02:35 — 새로 추가: 확정을 기다리는 지원과 시간이 겹치는 내 확정 근무 (모든 회사 · 내 지원만 · 취소된 공고·끝난 지원·이미 지난 겹침 뺌)
  //   서버는 같은 회사 안에서만 겹치는 확정을 막아서, 다른 회사 지원이 나중에 확정되면 두 곳이 겹칠 수 있음 → 대기 카드에 빨간 줄 + 겹치는 날 빼기 / 지원 취소
  //   best: 가장 먼저 겹치는 확정 근무와 그날 구간 · days: 이 지원에서 겹치는 내 근무일 (그날 칩을 빨갛게)
  const waitClashOf = (a: AppWithJob) => {
    if (a.job.status === 'cancelled' || lapsedApp(a)) return null
    let best: { o: AppWithJob; w: ReturnType<typeof overlapAll>[number] } | null = null
    const days = new Set<string>()
    for (const o of liveApproved) {
      if (o.job_id === a.job_id) continue
      const wins = overlapAll({ ...a.job, dates: a.available_dates }, { ...o.job, dates: o.available_dates }, Date.now())
      for (const w of wins) days.add(kstDate(new Date(w.a[0])))
      if (wins[0] && (!best || Math.max(wins[0].a[0], wins[0].b[0]) < Math.max(best.w.a[0], best.w.b[0]))) best = { o, w: wins[0] }
    }
    return best ? { ...best, days } : null
  }
  // ✏️ 정기 개선 2026-12-17 13:35 — 새로 추가: '확정 대기'의 회사별 개수 (내 지원 안에서만 · 많은 순 · '예정된 근무' 칩과 같은 규칙)
  //   여러 회사에 지원해 두면 어느 회사 지원이 몇 건 기다리는지 한눈에 · 칩은 3건 이상이고 회사가 두 곳 이상일 때만
  //   회사 이름을 모르는 지원이 하나라도 있으면 칩 없이 예전 목록 그대로
  const waitCos = (() => {
    const m = new Map<string, { id: string; name: string; n: number }>()
    for (const a of waitingRows) {
      const id = a.job.company_id
      const name = a.job.company?.company_name
      if (!id || !name) continue
      m.set(id, { id, name, n: (m.get(id)?.n ?? 0) + 1 })
    }
    return [...m.values()].sort((x, y) => y.n - x.n || x.name.localeCompare(y.name, 'ko'))
  })()
  const waitCoChips = waitingRows.length >= 3 && waitCos.length > 1 && waitCos.reduce((s, c) => s + c.n, 0) === waitingRows.length
  // ✏️ 정기 개선 2026-12-17 17:35 — 새로 추가: 회사마다 지원에 보통 답하는 시간 (공고 화면 '이 회사는 보통 n시간 안에 답해요'와 같은 값 · 회사별로 다름 ·
  //   결과가 3건이 안 되면 없음 · 진행 중인 대기 지원의 회사만 · 6곳까지 · 못 읽으면 줄 없음)
  const replyOf = new Map<string, number | null>()
  await Promise.all(
    [...new Set(waitingLive.filter((a) => a.job.status !== 'cancelled' && a.job.company_id).map((a) => a.job.company_id))]
      .slice(0, 6)
      .map(async (cid) => replyOf.set(cid, await replyMinutes(cid).catch(() => null))),
  )
  // 기다린 시간이 그 회사 보통 답 시간보다 길면 '늦어지는 중' · 두 배를 넘고 하루가 지나면 '물어보기 ›' (공고 문의로 '확정 여부가 궁금해요')
  const waitReply = (a: AppWithJob) => {
    const min = a.job.company_id ? replyOf.get(a.job.company_id) : null
    const t = a.created_at ? Date.parse(a.created_at) : NaN
    if (min == null || !Number.isFinite(t)) return null
    const waited = (Date.now() - t) / 60_000
    if (waited < 0) return null
    const late = waited > min && waited >= 60
    return { span: replySpan(min), late, ask: late && waited >= Math.max(2 * min, 24 * 60) }
  }
  // ✏️ 정기 개선 2026-12-17 13:35 — 새로 추가: 지원한 지 며칠 됐는지 (내 지원 시각 created_at · 한국 날짜 기준) — '오늘 지원' · '어제 지원' · 'n일 전 지원'
  const waitAge = (a: AppWithJob) => {
    const t = a.created_at ? Date.parse(a.created_at) : NaN
    if (!Number.isFinite(t)) return null
    const n = Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${kstDate(new Date(t))}T00:00:00Z`)) / 86_400_000)
    if (n < 0) return null
    return { n, text: n === 0 ? '오늘 지원' : n === 1 ? '어제 지원' : `${n}일 전 지원` }
  }
  const waitingSection = waiting.length > 0 && (
    <section data-waiting={waitingFirst ? 'first' : 'below'}>
      {/* ✏️ 정기 개선 2026-12-17 13:35: 제목 옆에 몇 건 · 회사 몇 곳인지 (회사가 두 곳 이상일 때만 '회사 n곳')
          예전: <h2 className="section-title">{waitingLive.length ? '확정 대기' : '지원 결과'}</h2> */}
      <h2 className="section-title">
        {waitingLive.length ? '확정 대기' : '지원 결과'}{' '}
        <span className="text-sm font-semibold text-mute" data-wait-count={waitingRows.length}>
          · {waitingRows.length}건{waitCos.length > 1 && ` · 회사 ${waitCos.length}곳`}
        </span>
      </h2>
      {/* ✏️ 정기 개선 2026-12-17 13:35: 3건 이상 · 회사 두 곳 이상이면 회사 칩으로 골라 보기 (UpcomingCoFilter scope="wait") · 아니면 예전 목록 그대로 */}
      {((list: React.ReactNode) =>
        waitCoChips ? (
          <UpcomingCoFilter scope="wait" cos={waitCos} total={waitingRows.length}>
            {list}
          </UpcomingCoFilter>
        ) : (
          list
        ))(
      <div className="stagger space-y-2">
        {waitingRows.map((a, i) => {
          const day = (a.available_dates ?? []).filter((d) => d >= today).sort()[0] ?? (a.job.start_date >= today ? a.job.start_date : today)
          const startMs = dayStart(a.job, day).getTime() // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (예전: kstAt(day, a.job.start_time))
          // 마지막 날 근무 시간까지 끝났으면 물어볼 것이 없음
          const lapsed = lapsedApp(a)
          const soon = a.job.status !== 'cancelled' && startMs <= soonMs && !lapsed
          const started = startMs <= Date.now()
          // ✏️ 정기 개선 2026-12-17 02:35 — 새로 추가: 겹치는 확정 근무 · 내가 고른 남은 날 (여러 날 행사에서 일부 날만 골랐을 때)
          const wc = waitClashOf(a)
          const chosen = a.available_dates && a.job.start_date !== a.job.end_date && !lapsed ? a.available_dates.filter((d) => d >= today).sort() : []
          const allDays = dateList(a.job.start_date, a.job.end_date).filter((d) => d >= today)
          const showChosen = chosen.length > 0 && chosen.length < allDays.length
          // 겹치는 날을 빼도 남는 날이 있으면 '겹치는 날 빼기'(그날 체크를 풀어 둔 근무 가능한 날 바꾸기), 아니면 '지원 취소'(공고의 지원 칸)
          const wcDay = wc ? [...wc.days].sort()[0] : ''
          const wcLive = (a.available_dates ?? allDays).filter((d) => d >= today)
          const wcSkip = !!wc && a.job.start_date !== a.job.end_date && wcLive.length > 1 && wcLive.includes(wcDay) && wcLive.some((d) => !wc.days.has(d))
          const wcCo = wc && wc.o.job.company_id !== a.job.company_id && wc.o.job.company?.company_name ? wc.o.job.company.company_name : null
          return (
            <div
              key={a.id}
              id={`wait-${a.id}`}
              className="card-link scroll-mt-20 py-4 target:ring-2 target:ring-brand-300"
              // ✏️ 정기 개선 2026-12-06 05:35: '이번 주' 칸을 눌러 내려오면 테두리가 짧게 한 번 퍼짐 (globals.css [data-target-land])
              data-target-land
              data-waiting-app={a.job_id}
              data-waiting-lapsed={lapsed ? '' : undefined}
              data-wait-co={a.job.company_id || undefined} // ✏️ 정기 개선 2026-12-17 13:35: 회사 칩으로 거를 때 쓰는 회사 표시 (새로 추가)
            >
              {/* 맨 위로 올라온 첫 지원: 지금 어디까지 왔고 다음에 무엇을 하는지 (지원 ✓ → 확정 → 서명 → 출근) */}
              {waitingFirst && i === 0 && !lapsed && (
                <div className="mb-3">
                  <ApplySteps step={2} />
                </div>
              )}
              <Link href={`/jobs/${a.job_id}`} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  {/* ✏️ 정기 개선 2026-12-22 23:35: 역할 공고면 제목 뒤에 역할 칩 (같은 행사 여러 역할에 지원했을 때 어느 역할인지 바로 보임 · 역할 없는 공고는 그대로)
                      예전: <p className="font-bold">{a.job.title}</p> */}
                  <p className="font-bold">{a.job.title}{roleOf(a.job) && <>{' '}<RoleChip job={a.job} /></>}</p>
                  <CompanyName job={a.job} />
                  <p className="text-sm text-sub">{fmtDateRange(a.job.start_date, a.job.end_date)}</p>
                  {/* ✏️ 정기 개선 2026-12-17 02:35 — 새로 추가: 여러 날 행사에서 일부 날만 골랐으면 '고른 날' 칩 (토 하늘 · 일 빨강 · 겹치는 날은 빨간 칩 ·
                      3일까지 다 · 넘으면 2일 + '외 n일' · 360px 한 줄 · 0.25초 차례로 톡 · 움직임 줄이기면 없음) */}
                  {showChosen && (
                    <p className="mt-1 flex min-w-0 items-center gap-1 text-[12px] whitespace-nowrap" data-wait-days={chosen.length}>
                      <span className="shrink-0 text-mute">고른 날</span>
                      {(chosen.length > 3 ? chosen.slice(0, 2) : chosen).map((d, k) => {
                        const dow = new Date(`${d}T00:00:00Z`).getUTCDay()
                        const hit = wc?.days.has(d)
                        return (
                          <span
                            key={d}
                            title={`${fmtDate(d)}${hit ? ' · 확정된 근무와 겹침' : ''}`}
                            aria-label={`${fmtDate(d)}${hit ? ' 확정된 근무와 겹침' : ''}`}
                            className={`shrink-0 animate-pop rounded-md px-1.5 py-px font-semibold tabular-nums ring-1 [animation-duration:250ms] motion-reduce:animate-none ${
                              hit ? 'bg-rose-50 text-rose-700 ring-rose-300' : dow === 6 ? 'bg-sky-50 text-sky-700 ring-sky-100' : dow === 0 ? 'bg-rose-50/60 text-rose-600 ring-rose-100' : 'bg-bg text-sub ring-line'
                            }`}
                            style={{ animationDelay: `${k * 40}ms` }}
                            data-wait-day={d}
                            data-wait-day-hit={hit ? '' : undefined}
                          >
                            {Number(d.slice(5, 7))}/{Number(d.slice(8, 10))}
                          </span>
                        )
                      })}
                      {chosen.length > 3 && (
                        <span className="shrink-0 font-semibold text-sub" data-wait-days-more>
                          외 {chosen.length - 2}일
                        </span>
                      )}
                    </p>
                  )}
                  {/* 모집이 마감됐으면 결과를 기다리는 중이라고 (계속 지원 중인 줄 알지 않게) · 행사가 끝났으면 결과를 바로 */}
                  {lapsed ? (
                    <p className="text-xs font-semibold text-sub">행사가 끝나 이번에는 확정되지 않았어요</p>
                  ) : (
                    a.job.status === 'closed' && <p className="text-xs font-semibold text-amber-700">모집 마감 · 결과를 곧 알려 드려요</p>
                  )}
                </div>
                {lapsed ? (
                  <span className="badge shrink-0 bg-bg text-mute">미확정</span>
                ) : (
                  // ✏️ 정기 개선 2026-12-17 13:35: 배지 아래에 '며칠 전 지원' 작은 글씨 (오른쪽 칸 · 줄 바꿈 없음 · 0.25초 톡 · 움직임 줄이기면 없음)
                  //   예전: 배지만 있었음 (첫 카드는 배지 없음 — 그대로) · 지원 시각을 모르면 예전과 똑같이 배지만
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    {waitingFirst && i === 0 ? null : (
                      // 위에 진행 단계(지원 ✓ → 확정 …)가 보이는 첫 카드는 배지를 빼서 같은 말을 두 번 보이지 않게 (정기 개선 2026-11-22 08:35)
                      <span className={`badge shrink-0 ${APP_STATUS.applied.cls}`}>지원완료</span>
                    )}
                    {(() => {
                      const age = waitAge(a)
                      return (
                        age && (
                          <span
                            className="animate-pop text-[11px] font-medium whitespace-nowrap text-mute tabular-nums [animation-duration:250ms] motion-reduce:animate-none"
                            title={a.created_at ? `${fmtDate(kstDate(new Date(a.created_at)))} 지원` : undefined}
                            data-wait-age={age.n}
                          >
                            {age.text}
                          </span>
                        )
                      )
                    })()}
                  </span>
                )}
              </Link>
              {/* ✏️ 정기 개선 2026-12-17 02:35 — 새로 추가: 확정된 내 근무와 시간이 겹침 (다른 회사 근무면 짧은 회사 이름)
                  · 첫 줄 '확정 근무와 n시간 겹쳐요' · 둘째 줄 날짜(외 n일) · 시간 · 회사 · 제목 (넘치면 말줄임)
                  · 오른쪽: 겹치지 않는 날이 남으면 '날 빼기 ›'(그날 체크를 푼 채 근무 가능한 날 바꾸기) · 아니면 '지원 취소 ›'(공고 지원 칸)
                  · 0.25초 톡 · 누르면 살짝 눌림 · 움직임 줄이기면 없음 */}
              {wc && (
                <Link
                  href={wcSkip ? `/jobs/${a.job_id}?skip=${wcDay}#change-dates` : `/jobs/${a.job_id}#apply`}
                  className="mt-2.5 flex min-h-10 animate-pop items-center justify-between gap-2 rounded-xl bg-rose-50 px-3 py-2 text-[13px] ring-1 ring-rose-200/70 transition [animation-duration:250ms] active:scale-[0.98] motion-reduce:animate-none"
                  data-waiting-clash={wc.o.job_id}
                  data-waiting-clash-act={wcSkip ? 'skip' : 'cancel'}
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 font-semibold text-rose-800" data-waiting-clash-text>
                      <span aria-hidden className="grid size-4 shrink-0 place-items-center rounded-full bg-rose-600 text-[10px] leading-none font-bold text-white">!</span>
                      확정 근무와 {minutesText(wc.w.min)} 겹쳐요
                    </span>
                    <span className="block truncate text-xs text-rose-700" data-waiting-clash-what>
                      <span className="tabular-nums">
                        {fmtDate(wcDay)}
                        {wc.days.size > 1 ? ` 외 ${wc.days.size - 1}일` : ''} · {hhmm(wc.o.job.start_time)}~{hhmm(wc.o.job.end_time)}
                      </span>
                      {' · '}
                      {wcCo && (
                        <b className="font-bold" title={wcCo} data-waiting-clash-co>
                          {companyParts(wcCo).core.trim()}{' '}
                        </b>
                      )}
                      {wc.o.job.title}
                    </span>
                  </span>
                  <span className="shrink-0 font-bold whitespace-nowrap text-rose-700">{wcSkip ? '날 빼기 ›' : '지원 취소 ›'}</span>
                </Link>
              )}
              {soon && (
                // 줄 전체가 누르는 곳 (글자만 누르게 하면 작아서 빗나감)
                <Link
                  href={`/me/chat?job=${a.job_id}&ask=confirm`}
                  className="mt-2.5 flex min-h-10 items-center justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[13px] transition active:scale-[0.98]"
                  data-waiting-soon={started ? 'started' : 'soon'}
                >
                  <span className="min-w-0 font-semibold text-amber-900">{started ? '시작했는데 아직 확정 전이에요' : '곧 시작인데 아직 확정 전이에요'}</span>
                  <span className="shrink-0 font-bold whitespace-nowrap text-brand-700">담당자에게 문의 →</span>
                </Link>
              )}
              {/* 회사에서 이미 '조금만 기다려 주세요' 안내를 보냈으면 (곧 시작이라 물어볼 줄이 있으면 그 줄만) */}
              {!soon && !lapsed && a.job.status !== 'cancelled' && waitNoted.has(a.job_id) && (
                <WaitNoteLine companyId={a.job.company_id} unread={!waitNoted.get(a.job_id)!.read_at} />
              )}
              {/* ✏️ 정기 개선 2026-12-17 17:35 — 새로 추가: 이 회사가 지원에 보통 답하는 시간 (회사마다 다름 · 공고 화면과 같은 말)
                  · 보통보다 오래 기다리면 글씨 주황 + '늦어지는 중' · 두 배가 넘고 하루가 지나면 '물어보기 ›' (공고 문의 '확정 여부가 궁금해요')
                  · 곧 시작(문의 줄이 따로 있음) · 기다림 안내를 받음 · 끝난 지원 · 취소된 공고엔 없음 · 0.25초 톡 · 누르면 살짝 눌림 · 움직임 줄이기면 없음 */}
              {!soon && !lapsed && a.job.status !== 'cancelled' && !waitNoted.has(a.job_id) && (() => {
                const rep = waitReply(a)
                return (
                  rep && (
                    <div className="mt-2 flex min-w-0 items-center justify-between gap-2 text-xs" data-wait-reply={rep.ask ? 'ask' : rep.late ? 'late' : 'ok'}>
                      <span className={`flex min-w-0 items-center gap-1.5 ${rep.late ? 'text-amber-800' : 'text-mute'}`}>
                        <Icon name="clock" className={`size-3.5 shrink-0 ${rep.late ? 'text-amber-600' : ''}`} />
                        <span className="truncate" data-wait-reply-text>
                          이 회사는 보통 {rep.span} 안에 답해요
                        </span>
                      </span>
                      {rep.ask ? (
                        <Link
                          href={`/me/chat?job=${a.job_id}&ask=confirm`}
                          className="-my-1.5 flex min-h-8 shrink-0 animate-pop items-center rounded-full bg-brand-50 px-2.5 font-bold whitespace-nowrap text-brand-700 ring-1 ring-brand-100 transition [animation-duration:250ms] active:scale-95 motion-reduce:animate-none"
                          data-wait-reply-ask
                        >
                          물어보기 ›
                        </Link>
                      ) : rep.late ? (
                        <span className="shrink-0 animate-pop rounded-full bg-amber-50 px-2 py-0.5 font-semibold whitespace-nowrap text-amber-800 ring-1 ring-amber-200 [animation-duration:250ms] motion-reduce:animate-none" data-wait-reply-late>
                          늦어지는 중
                        </span>
                      ) : null}
                    </div>
                  )
                )
              })()}
            </div>
          )
        })}
      </div>
      )}
    </section>
  )

  // 레벨 카드 · 이번 주 내 근무 · 새 댓글 · 후기 권유: 근무가 없는 날엔 위쪽, 근무 날엔 '오늘의 근무' 아래 (출퇴근 버튼을 밀어내지 않게)
  const extras = (
    <>
      {/* 병아리 레벨 카드는 지금 할 일(시간 변경 답·연장 확인·서명·계좌·사진) 다음에 (재미용이라 할 일을 밀어내지 않게) */}
      {/* ✏️ 사용자 요청 2027-01-01: 성실 점수 '근무 n/3번'을 위해 기록 수도 넘김 (예전: <LevelCard s={xp} />) */}
      {/* ✏️ 정기 개선 2027-01-01 01:35: 회사마다 보는 점수도 넘김 (예전: <LevelCard s={xp} base={…} />) */}
      {xp && <LevelCard s={xp} base={myRel ? myRel.days + myRel.noShow : 0} cos={coScores} />}

      {/* ✏️ 정기 개선 2026-12-14 01:35: 아파서 빠진 날만 있어도 보임 — 예전: weekCount + weekWaitCount > 0 */}
      {weekCount + weekWaitCount + weekRestCount > 0 && (
        <section aria-label="이번 주 내 근무" data-week>
          <div className="mb-2 flex items-baseline justify-between">
            <h2 className="text-[15px] font-bold">이번 주 내 {pro ? '일' : '근무'}</h2>
            <span className="text-sm font-semibold text-brand-700" data-week-count>
              {weekCount > 0 && `${weekCount}일`}
              {weekCount > 0 && weekWaitCount > 0 && ' · '}
              {weekWaitCount > 0 && <span className="text-sub">대기 {weekWaitCount}일</span>}
              {/* ✏️ 정기 개선 2026-12-14 01:35 — 새로 추가: 아파서 빠진 날 수 (하늘색 칸이 무슨 뜻인지) */}
              {weekRestCount > 0 && (
                <span className="text-sky-700" data-week-rest-count={weekRestCount}>
                  {weekCount + weekWaitCount > 0 && ' · '}쉼 {weekRestCount}일
                </span>
              )}
              {/* ✏️ 정기 개선 2026-12-07 20:35: 주황 칸이 무슨 뜻인지 (이번 주에 겹치는 날이 있을 때만 · 예전: 없음) */}
              {week.some((d, i) => weekWork[i].length > 0 && clashDays.has(d)) && (
                <span className="text-amber-600" data-week-clash-count>
                  {' · '}겹침 {week.filter((d, i) => weekWork[i].length > 0 && clashDays.has(d)).length}일
                </span>
              )}
              {/* ✏️ 정기 개선 2026-12-16 22:35 — 새로 추가: 초록 점이 무슨 뜻인지 (이번 주에 새로 확정된 날이 있을 때만) */}
              {week.some((d, i) => weekWork[i].some((x) => freshOkIds.has(x.id))) && (
                <span className="text-emerald-700" data-week-fresh-count>
                  {' · '}새 확정 {week.filter((d, i) => weekWork[i].some((x) => freshOkIds.has(x.id))).length}일
                </span>
              )}
            </span>
          </div>
          <ol className="grid grid-cols-7 gap-1">
            {week.map((d, i) => {
              const w = weekWork[i]
              const wait = weekWait[i]
              const dow = new Date(`${d}T00:00:00Z`).getUTCDay()
              const label = ['일', '월', '화', '수', '목', '금', '토'][dow]
              // ✏️ 정기 개선 2026-12-31 11:35 — 새로 추가: 공휴일(신정·설·추석·대체공휴일 등)이면 빨간 날 — 빈 칸은 일요일처럼 빨간 글자, 근무·대기·쉼 칸은 왼쪽 위 작은 빨간 점
              const hol = holidayName(d)
              // ✏️ 정기 개선 2026-12-07 20:35: 확정된 근무끼리 시간이 겹치는 날은 주황 칸 → 누르면 위 '확정된 근무 시간이 겹쳐요' 칸으로 (예전: 근무 있는 날은 모두 파랑)
              const clash = w.length > 0 && clashDays.has(d)
              // ✏️ 정기 개선 2026-12-14 01:35 — 새로 추가: 아파서·다쳐서·사정으로 빠진 날 (그날 근무·대기 없음) → 하늘색 칸 + 점 자리에 '쉼'
              const rest = weekRest[i]
              // ✏️ 정기 개선 2026-12-30 22:35 — 새로 추가: 오늘 칸에 지금 근무 중인 근무(오늘 시작을 누르고 아직 종료 전)가 있으면 점 자리 첫 점을 초록 + 퍼지는 링으로 (움직임 줄이기면 링 없음)
              const liveCell = i === 0 && !!openAtt && openAtt.work_date === today && w.some((x) => x.job_id === openAtt.job_id)
              // ✏️ 정기 개선 2026-12-14 01:35: rest 칸 색 한 줄 더함 — 예전: 근무 없음 · 대기 없음이면 흰 칸
              const cls = rest
                ? 'bg-sky-50 text-sky-800 ring-1 ring-sky-200'
                : clash
                ? 'bg-amber-500 text-white shadow-sm shadow-amber-500/30 active:scale-95'
                : w.length
                ? 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 active:scale-95'
                : wait.length
                  ? 'border border-dashed border-brand-400 bg-brand-50/60 text-brand-700 active:scale-95'
                  : `bg-white ring-1 ring-line ${i === 0 ? 'ring-2 ring-brand-300' : ''} ${dow === 0 || hol ? 'text-rose-500' : dow === 6 ? 'text-brand-500' : 'text-sub'}` // ✏️ 정기 개선 2026-12-31 11:35: '|| hol' 더함 (예전: dow === 0 ? 'text-rose-500' …)
              const inner = (
                <>
                  <span className="text-[11px] leading-none font-semibold opacity-80">{i === 0 ? '오늘' : label}</span>
                  <span className="text-base leading-tight font-extrabold tabular-nums">{Number(d.slice(8))}</span>
                  {/* 근무 하나에 점 하나 (같은 날 두 회사 근무면 점 둘 · 3개까지) */}
                  {/* ✏️ 정기 개선 2026-12-14 01:35 — 새로 추가: 쉬는 날은 점 대신 '쉼' (점 자리 높이 그대로 · 읽어 주기에도 '쉼') — 예전: 바로 아래 줄부터 */}
                  {rest ? (
                    <span className="flex h-1.5 items-center text-[10px] leading-none font-extrabold" data-week-rest={rest}>
                      쉼
                    </span>
                  ) : weekCos.size > 1 && w.length > 0 ? (
                    // ✏️ 정기 개선 2026-12-01 20:36: 여러 회사 주간 — 점 자리에 회사 첫 글자 (같은 날 두 회사면 둘 · 칸과 함께 톡)
                    <span aria-hidden className="flex h-1.5 items-center gap-0.5 text-[10px] leading-none font-extrabold" data-week-dots={w.length} data-week-co={weekInitials(w).join('')}>
                      {weekInitials(w).map((c) => (
                        <span key={c}>{c}</span>
                      ))}
                    </span>
                  ) : (
                  <span aria-hidden className="flex gap-0.5" data-week-dots={w.length}>
                    {/* ✏️ 정기 개선 2026-12-30 22:35: 지금 근무 중이면 첫 점만 초록 점 + 퍼지는 링 (점 크기·자리 그대로) — 예전: 늘 아래 한 줄 (<span key={k} className={`size-1.5 rounded-full …`} />) */}
                    {Array.from({ length: Math.max(1, Math.min(w.length, 3)) }, (_, k) =>
                      liveCell && k === 0 ? (
                        <span key={k} className="relative flex size-1.5" data-week-live>
                          <span className="absolute inset-0 animate-ping rounded-full bg-emerald-300 motion-reduce:animate-none" />
                          <span className="relative size-1.5 rounded-full bg-emerald-300" />
                        </span>
                      ) : (
                        <span key={k} className={`size-1.5 rounded-full ${w.length ? 'bg-white' : wait.length ? 'ring-1 ring-brand-500' : 'bg-transparent'}`} />
                      ),
                    )}
                  </span>
                  )}
                </>
              )
              return (
                // ✏️ 정기 개선 2026-12-30 23:35: 칸에 날짜·회사 표시 + 회사 칩으로 흐리게(0.2초) + 달 바뀌는 날 '1월' 표시 자리(relative) — 예전: <li key={d}>
                <li
                  key={d}
                  className="relative transition-opacity duration-200 motion-reduce:transition-none data-[week-dim]:opacity-30"
                  data-week-day={d}
                  data-week-cos={[...new Set(w.map((a) => a.job.company_id))].join(' ') || undefined}
                  title={hol ?? undefined} // ✏️ 정기 개선 2026-12-31 11:35: 새로 추가 (공휴일 이름)
                  data-week-holiday={hol ?? undefined} // ✏️ 정기 개선 2026-12-31 11:35: 새로 추가
                >
                  {/* ✏️ 정기 개선 2026-12-31 11:35 — 새로 추가: 색이 칠해진 칸(근무·대기·쉼)은 글자색으로 빨간 날을 못 보여 줘서 왼쪽 위에 작은 빨간 점 (칸이 톡 한 뒤 0.25초 톡 · 움직임 줄이기면 없음 · 칸 크기 그대로) */}
                  {hol && (w.length > 0 || wait.length > 0 || !!rest) && (
                    <span
                      aria-hidden
                      className="pointer-events-none absolute -top-0.5 -left-0.5 z-[1] size-2.5 animate-[pop_0.25s_var(--ease-spring)_both] rounded-full bg-rose-500 ring-2 ring-white motion-reduce:animate-none"
                      style={{ animationDelay: `${i * 30 + 180}ms` }}
                      data-week-holiday-dot
                    />
                  )}
                  {/* ✏️ 정기 개선 2026-12-30 23:35 — 새로 추가: 이번 주 안에서 달이 바뀌는 날(1일) 칸 위에 작은 '1월' (칸 크기 그대로 · 0.25초 톡 · 움직임 줄이기면 없음) */}
                  {i > 0 && d.endsWith('-01') && (
                    <span aria-hidden className="pointer-events-none absolute inset-x-0 -top-1.5 z-[1] flex justify-center">
                      <span className="animate-[pop_0.25s_var(--ease-spring)_both] rounded-full bg-ink px-1 text-[9px] leading-[13px] font-bold text-white motion-reduce:animate-none" style={{ animationDelay: `${i * 30 + 150}ms` }} data-week-month={Number(d.slice(5, 7))}>
                        {Number(d.slice(5, 7))}월
                      </span>
                    </span>
                  )}
                  {w.length ? (
                    <a
                      // ✏️ 정기 개선 2026-12-07 20:35: 겹치는 날은 겹침 칸으로 · 읽어 주기에 '시간 겹침' (예전: 늘 그날 근무 카드로)
                      href={clash ? '#my-clash' : i === 0 || todayApps.some((t) => t.id === w[0].id) ? '#today-work' : `#work-${w[0].id}`}
                      // ✏️ 정기 개선 2026-12-16 22:35: 새로 확정된 근무가 있는 날은 읽어 주기에 ' · 새로 확정' (예전: … ${clash ? ' · 시간 겹침' : ''}`})
                      // ✏️ 정기 개선 2026-12-30 22:35: 지금 근무 중이면 읽어 주기에 ' · 지금 근무 중' (예전: … ${w.some((x) => freshOkIds.has(x.id)) ? ' · 새로 확정' : ''}`})
                      aria-label={`${fmtDate(d)} ${w.map((x) => x.job.title).join(', ')}${clash ? ' · 시간 겹침' : ''}${w.some((x) => freshOkIds.has(x.id)) ? ' · 새로 확정' : ''}${liveCell ? ' · 지금 근무 중' : ''}`}
                      // ✏️ 정기 개선 2026-12-16 22:35: 새로 확정된 날만 relative 추가 (오른쪽 위 초록 점 자리 · 예전: … rounded-xl py-2 transition ${cls}`})
                      className={`flex animate-pop flex-col items-center gap-1 rounded-xl py-2 transition ${cls}${w.some((x) => freshOkIds.has(x.id)) ? ' relative' : ''}`}
                      style={{ animationDelay: `${i * 30}ms` }}
                      data-week-clash={clash ? '' : undefined}
                    >
                      {inner}
                      {/* ✏️ 정기 개선 2026-12-16 22:35 — 새로 추가: 최근 24시간 안에 새로 확정된 근무가 있는 날 → 오른쪽 위 초록 점 (칸이 톡 한 뒤 0.25초 톡 · 움직임 줄이기면 없음) */}
                      {w.some((x) => freshOkIds.has(x.id)) && (
                        <span
                          aria-hidden
                          className="absolute -top-1 -right-1 size-3 animate-pop rounded-full bg-emerald-500 ring-2 ring-white [animation-duration:250ms] motion-reduce:animate-none"
                          style={{ animationDelay: `${i * 30 + 200}ms` }}
                          data-week-fresh={d}
                        />
                      )}
                    </a>
                  ) : wait.length ? (
                    <a
                      href={`#wait-${wait[0].id}`}
                      aria-label={`${fmtDate(d)} 확정 대기: ${wait.map((x) => x.job.title).join(', ')}`}
                      className={`flex animate-pop flex-col items-center gap-1 rounded-xl py-2 transition ${cls}`}
                      style={{ animationDelay: `${i * 30}ms` }}
                      data-week-wait
                    >
                      {inner}
                    </a>
                  ) : (
                    // ✏️ 정기 개선 2026-12-14 01:35: 쉬는 날 칸도 다른 칸처럼 톡 (움직임 줄이기면 없음) — 예전: className={`flex flex-col items-center gap-1 rounded-xl py-2 ${cls}`}
                    <span
                      className={`flex flex-col items-center gap-1 rounded-xl py-2 ${cls} ${rest ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
                      style={rest ? { animationDelay: `${i * 30}ms` } : undefined}
                      data-week-rest-day={rest ? d : undefined}
                    >
                      {inner}
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
          {/* ✏️ 정기 개선 2026-12-31 11:35 — 새로 추가: 이번 주에 공휴일이 있으면 아래 한 줄 '● 빨간 날 1/1 신정' (날짜·이름만 · 여러 날이면 이어서 줄바꿈 · 0.25초 톡 · 움직임 줄이기면 없음) */}
          {week.some((d) => holidayName(d)) && (
            <p className="mt-1.5 flex animate-[pop_0.25s_var(--ease-spring)_both] flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-mute [animation-delay:250ms] motion-reduce:animate-none" data-week-holidays>
              <span className="inline-flex items-center gap-1.5 font-semibold text-rose-600">
                <span aria-hidden className="inline-block size-2 rounded-full bg-rose-500" /> 빨간 날
              </span>
              {week
                .filter((d) => holidayName(d))
                .map((d) => (
                  <span key={d} className="whitespace-nowrap tabular-nums" data-week-holiday-name={d}>
                    {Number(d.slice(5, 7))}/{Number(d.slice(8))} {holidayName(d)}
                  </span>
                ))}
            </p>
          )}
          {weekWaitCount > 0 && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-mute" data-week-legend>
              <span aria-hidden className="inline-block h-3 w-4 rounded border border-dashed border-brand-400 bg-brand-50/60" /> 점선은 확정 대기
            </p>
          )}
          {/* ✏️ 정기 개선 2026-12-30 23:35 — 새로 추가: 이번 주 확정 근무가 두 회사 이상일 때만 회사 칩 (회사 표시 + 짧은 이름 + n일 · 누르면 그 회사 날만 진하게) */}
          {weekCoList.length > 1 && <WeekCoPick cos={weekCoList} />}
        </section>
      )}

      {/* 내 커뮤니티 글에 새 댓글 */}
      {newComments && (
        <Link href={`/community/${newComments.postId}`} className="card-link flex animate-pop items-center gap-3 p-4" data-new-comments>
          <span aria-hidden className="relative grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-xl text-brand-600">
            <Icon name="chat" />
            <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white tabular-nums">
              {newComments.count > 9 ? '9+' : newComments.count}
            </span>
          </span>
          <span className="min-w-0 flex-1">
            <b className="block text-[15px]">내 글에 새 댓글이 달렸어요</b>
            <span className="block truncate text-sm text-sub">{newComments.title}</span>
          </span>
          <span className="shrink-0 text-sm font-bold text-brand-600">보기</span>
        </Link>
      )}

      {/* 최근에 일한 공고 후기: 다음 근무자에게 도움 (일한 사람만, 별명) */}
      {nudge && (
        <Link href={`/me/review/${nudge.jobId}`} className="card-link flex animate-pop items-center gap-3 p-4" data-review-nudge>
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-amber-50 text-xl">
            ⭐
          </span>
          <span className="min-w-0 flex-1">
            <b className="block text-[15px]">{fmtDate(nudge.workDate)} 일, 어땠나요?</b>
            <span className="block truncate text-sm text-sub">{nudge.title}</span>
          </span>
          <span className="shrink-0 text-sm font-bold text-amber-600">후기 쓰기</span>
        </Link>
      )}
    </>
  )
  return (
    <div className="space-y-5">
      <Flash m={sp.m} />
      {/* 근무 날·답을 기다리는 일이 있으면: 담당자의 출근 처리·시간 변경·정정 결과가 새로 고치지 않아도 보이게 */}
      {(todayApps.length > 0 || pendingShifts.length > 0) && (
        // 출근 확인을 요청해 두었으면 담당자가 처리하는 대로 빨리 바뀌게 (20초)
        <AutoRefresh seconds={todayApps.some((a) => arriveSent.has(a.job_id) && !atts.some((t) => t.job_id === a.job_id && t.work_date === today)) ? 20 : 60} quiet />
      )}
      <InstallBanner />
      {/* 아직 알림을 안 켰으면 (켰거나 지원 안 되는 기기면 안 보임) */}
      <PushToggle publicKey={pushPublicKey()} variant="card" />
      <div className="flex items-end justify-between">
        <div>
          {/* 어느 화면인지 (아래 메뉴 이름과 같게) */}
          <p className="text-sm font-semibold text-brand-600" data-page-name>
            {/* 전문가는 아래 메뉴 이름이 '내 일' */}
            {pro ? '내 일' : '내 근무'} · {fmtDate(today)}
          </p>
          <h1 className="text-[26px] leading-tight font-extrabold">{user.name}님, 안녕하세요</h1>
        </div>
        <Link href="/me/profile" className="btn-white btn-sm">
          내 정보
        </Link>
      </div>
      {/* ✏️ 사용자 요청 2026-12-22 (#187 · 새로 추가): 담당자가 같은 행사의 다른 역할을 제안했을 때 — 바꾸기 / 괜찮아요 (제안이 없으면 아무것도 안 보임) */}
      <RoleOfferCard userId={user.id} />
      {/* 담당자가 근무시간을 바꿨을 때: 계속하시겠습니까? */}
      {pendingShifts.length > 0 && (
        // ✏️ 정기 개선 2026-11-28 01:35: id · 바로 가기(채팅 버튼 · 알림)로 오면 테두리 한 번 (0.3초 · 움직임 줄이기면 없음)
        <section id="shift-ask" data-target-ring className="card animate-pop scroll-mt-24 space-y-3 bg-brand-50/40 ring-brand-100">
          <div>
            <h2 className="font-bold">🕒 근무시간이 바뀌었어요</h2>
            <p className="text-sm text-sub">바뀐 시간으로 계속 근무하실 수 있는지 알려 주세요. 동의하면 바뀐 시간까지 급여가 계산돼요.</p>
          </div>
          {/* ✏️ 정기 개선 2026-12-13 01:35 (새로 추가): 다른 화면(홈 오늘 카드 '답하기' · 맨 위 안내 · 문의 버튼)에서 /me#shift-ask로 오면 첫 요청 칸 둘레가 몇 번 번쩍임
              (화면 이동으로 오면 주소의 #만 바뀌어 위 테두리(:target)가 안 생겼음 · 움직임 줄이기면 테두리만 — globals.css [data-flash]) */}
          {askShifts.length > 0 && <HashFlash id="shift-ask" pick="[data-shift-ask-item]" />}
          {askShifts.map((c) => { /* ✏️ 2026-12-12: pendingShifts → askShifts */
            const job = jobsById.get(c.job_id)
            const ext = hhmm(c.start_time) === hhmm(c.prev_start) && hhmm(c.end_time) > hhmm(c.prev_end)
            // ✏️ 정기 개선 2026-11-28 01:35: 이 요청 뒤에 담당자가 '다시 알리기'를 보냈으면 그 시각 (그 공고 회사가 보낸 글만 · 최근 30개 안)
            const asked = adminJobMsgs.find((m) => m.job_id === c.job_id && m.body.startsWith(SHIFT_ASK_HEAD) && m.created_at > c.created_at)
            return (
              // ✏️ 정기 개선 2026-12-13 01:35: data-shift-ask-item (바로 가기로 왔을 때 번쩍일 칸)
              <div key={c.id} className="space-y-2.5 rounded-xl bg-white p-3.5 text-sm" data-shift-ask-item>
                <p className="font-semibold">
                  {c.work_date ? fmtDate(c.work_date) : '전체 일정'} · {job?.title ?? '근무'}
                </p>
                {/* ✏️ 정기 개선 2026-11-28 01:35: 어느 회사 요청인지 (여러 회사 일을 하는 근무자) + 담당자가 답을 기다리는지 */}
                {job && <CompanyName job={job} className="-mt-1.5" />}
                {asked && (
                  <p className="-mt-1 animate-pop text-xs font-semibold text-amber-700 [animation-duration:250ms]" data-shift-asked>
                    담당자가 답을 기다려요 · {kstTime(asked.created_at)}
                  </p>
                )}
                <p className="flex flex-wrap items-center gap-1.5 text-base">
                  <span className="text-mute line-through">
                    {hhmm(c.prev_start)}~{hhmm(c.prev_end)}
                  </span>
                  <span aria-hidden>→</span>
                  <b className="text-brand-700">
                    {hhmm(c.start_time)}~{hhmm(c.end_time)}
                  </b>
                  {ext && <span className="badge bg-brand-600 text-white">연장</span>}
                </p>
                {c.reason && <p className="text-sub">사유: {c.reason}</p>}
                {/* ✏️ 정기 개선 2026-12-12 21:35 (새로 추가): 지금 근무 중이면 원래 끝나는 시각 기준으로 얼마나 급한지
                    지남 → 노란 상자 '원래 종료 시각(15:00)이 지났어요 · 답하기 전엔 15:00까지만 급여에 들어가요' / 한 시간 안 → 한 줄 'n분 남았어요' (0.25초 톡 · 움직임 줄이기면 없음) */}
                {(() => {
                  const due = askDue(c)
                  if (!due) return null
                  return due.over ? (
                    <div className="animate-pop space-y-0.5 rounded-lg bg-amber-50 px-3 py-2 ring-1 ring-amber-200 [animation-duration:250ms] motion-reduce:animate-none" data-shift-ask-due="over">
                      <p className="flex items-center gap-1.5 font-bold text-amber-800">
                        <Icon name="clock" className="size-4 shrink-0" />
                        원래 종료 시각({due.end})이 지났어요
                      </p>
                      <p className="text-xs text-amber-800">답하기 전엔 {due.end}까지만 급여에 들어가요</p>
                    </div>
                  ) : (
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700" data-shift-ask-due="soon">
                      <Icon name="clock" className="size-3.5 shrink-0" />
                      원래 종료 시각({due.end})까지 {due.left}분 남았어요
                    </p>
                  )
                })()}
                <p className="font-bold">계속하시겠습니까?</p>
                {/* ✏️ 정기 개선 2026-11-28 01:35: 360px에서 '아니요, 어려워요'가 두 줄로 꺾이지 않게 두 버튼 옆 여백·글자를 조금 줄임 (글은 그대로) */}
                <div className="grid grid-cols-2 gap-2" data-shift-answer-btns>
                  <form action={answerShift.bind(null, c.id, 'agree')}>
                    <SubmitButton className="btn-primary w-full px-2 text-[15px]" pendingText="처리 중…">
                      네, 계속할게요
                    </SubmitButton>
                  </form>
                  <form action={answerShift.bind(null, c.id, 'decline')}>
                    <ConfirmSubmit
                      className="btn-gray w-full px-2 text-[15px]"
                      confirmText={c.work_date ? `원래 ${hhmm(c.prev_end)}에 마칠까요?` : '근무 확정이 취소돼요. 괜찮나요?'}
                    >
                      아니요, 어려워요
                    </ConfirmSubmit>
                  </form>
                </div>
              </div>
            )
          })}
        </section>
      )}

      {/* 계약 종료 시각 이후로 기록된 근무: 서로 확인해야 급여에 들어감 */}
      {/* ✏️ 정기 개선 2026-12-14 22:35: id="ot-confirm" — 홈 인사 줄 '연장 확인 n건'·담당자 알림(다시 알리기)에서 바로 이 카드로 · 담당자가 인정한 줄을 번쩍여 어디를 누를지 보이게 (예전: id 없음 · 알림은 내 근무 맨 위로) */}
      {/* ✏️ 사용자 요청 2026-12-21 (급여 수정 1): 늘린 연장 줄(raise)도 번쩍 (예전: pick="[data-ot-item='admin']") */}
      {otItems.length > 0 && <HashFlash id="ot-confirm" pick="[data-ot-item='admin'], [data-ot-item='raise']" />}
      {otItems.length > 0 && (
        <section id="ot-confirm" className="card animate-pop scroll-mt-20 space-y-3 bg-amber-50/50 ring-amber-200/70" data-ot-card>
          <div>
            <h2 className="font-bold">⏱ 계약 시간 이후 근무 확인</h2>
            <p className="text-sm text-sub">계약 종료 시각 이후 시간은 담당자와 서로 확인한 뒤에만 급여에 들어가요.</p>
          </div>
          {/* ✏️ 사용자 요청 2026-12-21 (급여 수정 1): raise·agreedMin 추가 (예전: {otItems.map(({ a, job, afterMin }) => () */}
          {otItems.map(({ a, job, afterMin, raise, agreedMin }) => (
            // ✏️ 정기 개선 2026-12-14 22:35: data-ot-item — 이 줄이 지금 누구 차례인지 (ask 내가 고를 차례 · admin 담당자가 인정해 내 확인 차례 · wait 담당자 확인 기다림 · no 인정 안 됨) — 예전: 속성 없음
            <div
              key={a.id}
              className="space-y-2 rounded-xl bg-white p-3.5 text-sm"
              // ✏️ 사용자 요청 2026-12-21 (급여 수정 1): 'raise' 담당자가 늘려 인정해 내 확인 차례 (예전: 맨 앞 raise > 0 ? 'raise' : 없음)
              data-ot-item={raise > 0 ? 'raise' : !a.ot_status ? 'ask' : a.ot_status === 'pending' ? (a.ot_by === 'admin' ? 'admin' : 'wait') : 'no'}
            >
              {/* ✏️ 정기 개선 2026-12-14 22:35 (새로 추가): 여러 회사에서 일했으면 어느 회사 근무인지 (첫 글자 표시 + 짧은 이름 · 법인 표시는 1px 안쪽) */}
              {otCoMany && job.company?.company_name && (
                <p className="flex min-w-0 text-xs font-semibold text-sub" data-ot-company>
                  <CompanyLabel name={job.company.company_name} />
                </p>
              )}
              <p className="font-semibold">
                {fmtDate(a.work_date)} · {job.title}
              </p>
              {/* ✏️ 사용자 요청 2026-12-21 (급여 수정 1): 늘려 인정한 줄은 '지금은 확인된 연장까지 계산' + 늘린 만큼 막대 + 맞아요/예전대로 (새로 추가 · 아래 예전 줄은 그대로) */}
              {raise > 0 ? (
                <>
                  <p className="text-sub">
                    계약 종료 {hhmm(shiftOf(job, a).end_time)} 이후 <b className="text-ink">{minutesText(afterMin)}</b>이 기록됐어요. 지금은 확인된 연장{' '}
                    {minutesText(agreedMin)}까지 계산돼 있어요.
                  </p>
                  <OtRaiseBar job={job} a={a} agreedMin={agreedMin} raise={raise} />
                  <div className="space-y-2" data-ot-raise>
                    <p className="font-semibold text-brand-700">
                      담당자가 연장을 {minutesText(agreedMin)}에서 {minutesText(raise)}으로 늘려 인정했어요. 맞으면 확인을 눌러 주세요.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <form action={answerOvertimeRaise.bind(null, a.id, 'accept')}>
                        <SubmitButton className="btn-primary btn-sm" pendingText="확인 중…" track="늘린 연장 확인">
                          맞아요, 확인
                        </SubmitButton>
                      </form>
                      <form action={answerOvertimeRaise.bind(null, a.id, 'decline')}>
                        <SubmitButton className="btn-gray btn-sm" pendingText="처리 중…" track="늘린 연장 예전대로">
                          아니요, 예전대로
                        </SubmitButton>
                      </form>
                    </div>
                  </div>
                </>
              ) : (
                <>
              <p className="text-sub">
                계약 종료 {hhmm(shiftOf(job, a).end_time)} 이후 <b className="text-ink">{minutesText(afterMin)}</b>이 더 기록됐어요. 지금은{' '}
                {hhmm(shiftOf(job, a).end_time)}까지만 계산돼 있어요.
              </p>
              <OtBar job={job} a={a} afterMin={afterMin} />
              {!a.ot_status ? (
                <div className="flex flex-wrap gap-2">
                  <form action={answerOvertime.bind(null, a.id, 'request')}>
                    <SubmitButton className="btn-primary btn-sm" pendingText="보내는 중…">
                      연장 근무했어요 · 확인 요청
                    </SubmitButton>
                  </form>
                  <form action={answerOvertime.bind(null, a.id, 'decline')}>
                    <SubmitButton className="btn-gray btn-sm" pendingText="처리 중…">
                      아니요, {hhmm(shiftOf(job, a).end_time)}에 끝났어요
                    </SubmitButton>
                  </form>
                </div>
              ) : a.ot_status === 'pending' && a.ot_by === 'worker' ? (
                <p className="font-semibold text-amber-700">연장 {minutesText(a.ot_minutes)} 확인 요청함 · 담당자 확인을 기다리는 중</p>
              ) : a.ot_status === 'pending' && a.ot_by === 'admin' ? (
                <div className="space-y-2">
                  <p className="font-semibold text-brand-700">담당자가 연장 {minutesText(Math.min(a.ot_minutes, afterMin))}을 인정했어요. 맞으면 확인을 눌러 주세요.</p>
                  <div className="flex flex-wrap gap-2">
                    <form action={answerOvertime.bind(null, a.id, 'accept')}>
                      <SubmitButton className="btn-primary btn-sm" pendingText="확인 중…">
                        맞아요, 확인
                      </SubmitButton>
                    </form>
                    {/* ✏️ 정기 개선 2026-12-14 22:35: 그 회사 문의 대화로 바로 (여러 회사면 목록에서 다시 고르지 않게) — 예전: href="/me/chat" */}
                    <Link href={`/me/chat?co=${job.company_id}`} className="btn-gray btn-sm" data-ot-ask-link>
                      다르면 문의하기
                    </Link>
                  </div>
                </div>
              ) : (
                <p className="text-rose-600">
                  담당자가 연장을 인정하지 않았어요.{' '}
                  {/* ✏️ 정기 개선 2026-12-14 22:35: 그 회사 문의 대화로 바로 — 예전: href="/me/chat" */}
                  <Link href={`/me/chat?co=${job.company_id}`} className="font-semibold underline" data-ot-ask-link>
                    문의하기
                  </Link>
                </p>
              )}
                </>
              )}
            </div>
          ))}
        </section>
      )}

      {pendingDocs.length > 0 && <HashFlash id="sign-docs" />}
      {topDocs.length > 0 && (
        // 흰 카드 + 작은 아이콘 (오늘 근무의 서류는 오늘의 근무 카드에 '서명 ›'으로 있어 여기서는 뺌)
        <section id="sign-docs" className="card animate-pop scroll-mt-20" data-sign-card>
          <h2 className="mb-2.5 flex items-center gap-1.5 font-bold">
            <Icon name="pen" className="text-amber-600" />
            서명할 서류가 {topDocs.length}건 있어요
            {signCoCount > 1 && (
              <span className="text-sm font-semibold whitespace-nowrap text-mute" data-sign-companies>
                · 회사 {signCoCount}곳
              </span>
            )}
          </h2>
          <div className="space-y-2">
            {topDocs.map((d, i) => {
              const when = docWhen(d.job_id)
              return (
                // 아랫줄 맨 앞에 근무가 언제인지 (근무 끝남·근무 시작됨은 빨강) · 줄이 차례로 살짝 올라옴 (0.25초 · 움직임 줄이기면 바로)
                <Link
                  key={d.id}
                  href={`/docs/${d.id}`}
                  className="flex animate-[rise_0.25s_var(--ease-spring)_both] items-center justify-between gap-3 rounded-xl bg-bg px-4 py-3 font-semibold transition active:scale-[0.98]"
                  style={{ animationDelay: `${Math.min(i, 5) * 40}ms` }}
                  data-sign-doc={when.late ? 'late' : 'before'}
                >
                  <span className="min-w-0">
                    <span className="block">{d.title}</span>
                    <span className="block truncate text-xs font-medium text-mute">
                      {when.text && (
                        <>
                          <b className={when.late ? 'font-bold text-rose-600' : 'font-semibold text-amber-700'} data-sign-when>
                            {when.text}
                          </b>
                          {' · '}
                        </>
                      )}
                      {signCoCount > 1 && jobsById.get(d.job_id)?.company?.company_name ? (
                        (() => {
                          const j = jobsById.get(d.job_id)!
                          const cp = companyParts(j.company!.company_name)
                          const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
                          return (
                            <>
                              <b className="font-bold text-sub" data-sign-company>
                                {cp.pre && <span className={legal}>{cp.pre}</span>}
                                {cp.core}
                                {cp.post && <span className={legal}>{cp.post}</span>}
                              </b>
                              {j.title ? ` · ${j.title}` : ''}
                            </>
                          )
                        })()
                      ) : (
                        docJobLine(d.job_id)
                      )}
                    </span>
                    {/* ✏️ 정기 개선 2026-12-26 00:35 (새로 추가): 담당자가 이 공고 서명을 요청했으면 셋째 줄 '담당자가 서명을 기다려요 · HH:MM' (같은 공고 서류가 여럿이면 첫 줄에만) */}
                    {topDocs.findIndex((x) => x.job_id === d.job_id) === i && signAskOf(d.job_id) && (
                      <span
                        className={`mt-0.5 flex items-center gap-1 text-xs font-bold text-amber-700 ${signAskOf(d.job_id)!.fresh ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
                        data-sign-asked={signAskOf(d.job_id)!.fresh ? 'fresh' : 'old'}
                      >
                        <span className="size-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden />
                        <span className="min-w-0 truncate">담당자가 서명을 기다려요 · {signAskOf(d.job_id)!.at}</span>
                      </span>
                    )}
                  </span>
                  <span className={`shrink-0 whitespace-nowrap ${when.late ? 'text-rose-600' : 'text-brand-600'}`}>서명 →</span>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* ✏️ 정기 개선 2026-12-07 20:35: 확정된 내 근무끼리 시간이 겹쳐요 (새 칸 · 예전: 없음 — 공고 화면에서 지원할 때만 알려 줬음)
          · 쌍마다: 첫 겹치는 날 · 'n시간 겹쳐요' · '외 n일' / 두 근무 줄 (다른 회사끼리면 짧은 회사 이름) + 줄마다 '못 가요' (공고의 '근무를 못 하게 됐어요' 칸으로)
          · 아래 막대 두 줄 (색 점과 같은 색) + 겹치는 구간 빨간 띠 — 0.25초 자라남, 띠는 그 뒤 0.2초 (움직임 줄이기면 바로)
          · 이번 주 칸의 주황 날짜를 누르면 이 칸으로 와서 테두리가 한 번 (data-target-land) */}
      {clashPairs.length > 0 && (
        <section
          id="my-clash"
          className="animate-pop scroll-mt-20 rounded-2xl bg-amber-50 p-4 text-sm ring-1 ring-amber-200/70 motion-reduce:animate-none"
          data-target-land
          data-my-clash={clashPairs.length}
        >
          <h2 className="font-bold text-amber-900">⚠️ 확정된 근무 시간이 겹쳐요</h2>
          <ul className="mt-2 space-y-3 text-amber-900">
            {clashPairs.slice(0, 3).map(({ a, b, wins }) => {
              const w = wins[0]
              const lo = Math.min(w.a[0], w.b[0])
              const span = Math.max(w.a[1], w.b[1]) - lo || 1
              const pos = (s: number, e: number) => ({ left: `${((s - lo) / span) * 100}%`, width: `${((e - s) / span) * 100}%` })
              const twoCo = a.job.company_id !== b.job.company_id
              const rows = [
                { x: a, dot: 'bg-amber-400' },
                { x: b, dot: 'bg-brand-500' },
              ]
              return (
                <li key={`${a.id}-${b.id}`} className="min-w-0" data-my-clash-pair={`${a.job_id}|${b.job_id}`} data-my-clash-min={w.min}>
                  <p className="text-[13px] font-semibold text-amber-800">
                    <span className="whitespace-nowrap">{fmtDate(kstDate(new Date(Math.max(w.a[0], w.b[0]))))}</span>
                    {' · '}
                    <b className="font-semibold whitespace-nowrap text-rose-700" data-my-clash-text>
                      {w.min > 0 ? `${minutesText(w.min)} 겹쳐요` : '겹쳐요'}
                    </b>
                    {wins.length > 1 && (
                      <span className="font-normal whitespace-nowrap" data-my-clash-more>
                        {' '}
                        · 외 {wins.length - 1}일
                      </span>
                    )}
                  </p>
                  <div className="mt-1.5 space-y-1.5">
                    {rows.map(({ x, dot }, k) => (
                      <div key={x.id} className="flex min-w-0 items-center gap-2" data-my-clash-job={x.job_id}>
                        <span aria-hidden className={`size-2 shrink-0 rounded-full ${dot}`} />
                        <Link href={`/jobs/${x.job_id}`} className="min-w-0 flex-1">
                          <span className="flex min-w-0 items-center gap-1.5 font-semibold">
                            {twoCo && x.job.company?.company_name && (
                              <span className="shrink-0 rounded-full bg-white px-1.5 py-px text-[11px] font-bold text-amber-800 ring-1 ring-amber-200" data-my-clash-co>
                                {companyParts(x.job.company.company_name).core.trim()}
                              </span>
                            )}
                            <span className="min-w-0 truncate underline">{x.job.title}</span>
                          </span>
                          <span className="block text-xs text-amber-700 tabular-nums">
                            {hhmm(x.job.start_time)}~{hhmm(x.job.end_time)}
                          </span>
                        </Link>
                        <Link
                          // ✏️ 정기 개선 2026-12-12 08:35: 여러 날 근무(남은 날 2일 이상)면 겹치는 그날만 빼는 '근무일 빼기' 칸으로 — 예전: 늘 href={`/jobs/${x.job_id}?cant=1#cant`}
                          href={cantHref(x.job_id, x.job, x.available_dates, kstDate(new Date(k === 0 ? w.a[0] : w.b[0])), today)}
                          className="inline-flex min-h-9 shrink-0 items-center rounded-lg bg-white px-2.5 text-xs font-semibold whitespace-nowrap text-amber-800 ring-1 ring-amber-200 transition active:scale-95"
                          data-my-clash-cant={x.job_id}
                        >
                          못 가요
                        </Link>
                      </div>
                    ))}
                  </div>
                  <div aria-hidden className="relative mt-2 flex flex-col gap-0.5" data-my-clash-bar>
                    {rows.map(({ x, dot }, k) => {
                      const [s, e] = k === 0 ? w.a : w.b
                      return (
                        <div key={x.id} className="relative h-1.5 overflow-hidden rounded-full bg-amber-100">
                          <span
                            className={`absolute inset-y-0 origin-left animate-[grow_0.25s_var(--ease-spring)_both] rounded-full motion-reduce:animate-none ${dot}`}
                            style={{ ...pos(s, e), animationDelay: `${k * 50}ms` }}
                            data-my-clash-bar-row={k}
                          />
                        </div>
                      )
                    })}
                    <span
                      className="absolute -inset-y-0.5 animate-[pop_0.2s_var(--ease-spring)_0.25s_both] rounded bg-rose-500/25 ring-1 ring-rose-500/60 motion-reduce:animate-none"
                      style={pos(Math.max(w.a[0], w.b[0]), Math.min(w.a[1], w.b[1]))}
                      data-my-clash-bar-over
                    />
                  </div>
                </li>
              )
            })}
          </ul>
          {clashPairs.length > 3 && (
            <p className="mt-2 text-xs font-semibold text-amber-800" data-my-clash-rest>
              겹치는 근무가 {clashPairs.length - 3}건 더 있어요
            </p>
          )}
          {/* 문장마다 한 덩어리 (360px에서 '미리 / 알려'처럼 문장 가운데서 줄이 나뉘지 않게) */}
          <p className="mt-2 text-amber-800" data-my-clash-foot>
            <span className="inline-block">같은 시간에는 한 곳만 갈 수 있어요.</span> <span className="inline-block">못 가는 곳에 미리 알려 주세요.</span>
          </p>
        </section>
      )}

      {/* ✏️ 정기 개선 2026-12-16 22:35 — 새로 추가: 최근 24시간 안에 새로 확정된 예정 근무 한 줄 (여러 회사에 지원해 둔 근무자가 문자를 받고 와도 어느 근무인지 바로)
          '새로 확정된 근무 n건' + 회사(부르는 이름 · 법인 표시는 1px 안쪽) · 첫 근무 날 (2건까지 · 그 뒤 '외 n건') → 누르면 그 근무 카드로 (테두리 한 번)
          0.25초 올라옴 + ✓ 톡 · 움직임 줄이기면 없음 · 내 지원만 (확정 시각은 담당자가 확정한 때) */}
      {freshOk.length > 0 && (
        <a
          href={`#work-${freshOk[0].id}`}
          className="card-link flex animate-rise items-center gap-3 px-4 py-3 ring-1 ring-emerald-200 [animation-duration:250ms] motion-reduce:animate-none"
          data-fresh-ok-top={freshOk.length}
        >
          <span
            aria-hidden
            className="grid size-9 shrink-0 animate-pop place-items-center rounded-full bg-emerald-50 text-lg text-emerald-600 [animation-delay:120ms] [animation-duration:250ms] motion-reduce:animate-none"
          >
            <Icon name="check" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-emerald-800">새로 확정된 근무 {freshOk.length}건</span>
            <span className="block truncate text-sm text-sub" data-fresh-ok-what>
              {freshOk.slice(0, 2).map((a, i) => {
                const cp = companyParts(a.job.company?.company_name ?? '')
                const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
                return (
                  <span key={a.id} data-fresh-ok-item={a.id}>
                    {i > 0 && ' · '}
                    {cp.core.trim() && (
                      <b className="font-semibold text-ink">
                        {cp.pre && <span className={legal}>{cp.pre}</span>}
                        {cp.core}
                        {cp.post && <span className={legal}>{cp.post}</span>}
                      </b>
                    )}{' '}
                    {/* 2건 이상이면 요일 없이 '12/18' (360px 한 줄 · 요일은 카드·이번 주 칸에 있음) */}
                    {freshOk.length > 1 ? firstDay(a).slice(5).split('-').map(Number).join('/') : fmtDate(firstDay(a))}
                  </span>
                )
              })}
              {freshOk.length > 2 && ` 외 ${freshOk.length - 2}건`}
            </span>
          </span>
          <span className="shrink-0 text-sm font-semibold text-brand-600">보기 ↓</span>
        </a>
      )}

      {/* 사진이 없으면 (사진 필수 전에 가입한 사람 포함) 열 때 등록 창을 띄우고, 카드로도 계속 안내
          · 지금 근무 중이면 창은 띄우지 않음 (근무 종료 버튼을 가리지 않게 · 아래 '얼굴 사진을 올려 주세요' 카드는 그대로) */}
      {!photoAt && user.role === 'worker' && !openAtt && <PhotoPrompt userId={user.id} name={user.name} />}
      {/* 알림을 안 켰으면 켜기 권유 (사진 등록 창이 떠 있으면 그 뒤에, '나중에'면 하루 쉼 · 근무 중에는 안 띄움) */}
      {!openAtt && <PushNudge publicKey={pushPublicKey()} reason="알림을 켜야 확정 소식을 놓치지 않아요" />}
      {/* 근무 날에는 출퇴근 버튼이 먼저 보이게 계좌·사진 안내를 오늘의 근무 아래로 */}
      {todayApps.length === 0 && profileNags}
      {/* 근무가 없는 날: 레벨 카드·이번 주·새 댓글·후기 권유가 먼저 */}
      {/* 확정 대기 칸이 맨 위로 올라온 때(지원하고 기다리는 중)는 레벨·이번 주 칸을 그 아래로 (지원한 공고가 첫 화면에 다 보이게) */}
      {todayApps.length === 0 && !waitingFirst && extras}
      {/* 지원하고 결과를 기다리는 중이면(오늘·다음 근무 없음) 그 공고부터 */}
      {waitingFirst && waitingSection}
      {waitingFirst && extras}

      <section id="today-work" className="scroll-mt-20">
        <h2 className="section-title">오늘의 {pro ? '일' : '근무'}</h2>
        {/* ✏️ 정기 개선 2026-12-13 21:35 — 새로 추가: '오늘 못 가요'로 빼서 취소된 근무 (하루짜리 · 남은 날 없음)는 목록에서 사라지므로 여기서 확인
            회사 짧은 이름 · 공고 제목 (최근 3건 · 내 지원 · 그 공고 회사 기록만) · 카드 0.25초 올라옴 + ✓ 톡, 움직임 줄이기면 없음 */}
        {sickGone.length > 0 && (
          <div className="mb-3 animate-rise space-y-1.5 rounded-xl bg-sky-50 px-4 py-3 [animation-duration:250ms] motion-reduce:animate-none" data-sick-gone={sickGone.length}>
            <p className="flex items-center gap-1.5 font-bold text-sky-900">
              <span
                aria-hidden
                className="grid size-5 shrink-0 animate-pop place-items-center rounded-full bg-sky-600 text-[11px] text-white [animation-delay:120ms] [animation-duration:250ms] motion-reduce:animate-none"
              >
                ✓
              </span>
              {sickWord(sickGone[0].reason)} 오늘 근무를 뺐어요
            </p>
            <ul className="space-y-0.5 text-sm text-sub">
              {sickGone.map((g) => (
                <li key={g.jobId} className="truncate" data-sick-gone-job={g.jobId}>
                  <b className="font-semibold text-ink">{companyParts(g.company).core.trim()}</b> · {g.title}
                </li>
              ))}
            </ul>
            {sickGone.some((g) => g.reason === '다쳐서') && <p className="text-xs text-amber-800">🩹 {INJURY_HELP}</p>}
            <p className="text-xs text-mute">
              {sickGone.every((g) => g.byAdmin) ? '담당자가 기록했어요' : '담당자에게 알렸어요'} · 이 근무는 취소됐어요. {sickCare(sickGone[0].reason, '몸조리 잘 하세요. ')}결근으로 남지 않아요.
            </p>
          </div>
        )}
        {todayApps.length === 0 ? (
          nextApp ? (
            // 오늘 근무가 없으면 다음 근무를 크게 (며칠 남았는지·시간·장소·길찾기)
            // 이 근무는 아래 '예정된 근무' 목록에 다시 나오지 않음 → 달력에 넣기·전날 출근 확인도 여기에 (이번 주 칸을 누르면 이 카드로)
            <div
              id={`work-${nextApp.id}`}
              data-target-land // ✏️ 정기 개선 2026-12-06 05:35: '이번 주' 칸을 눌러 내려오면 테두리가 짧게 한 번 퍼짐
              className="card scroll-mt-20 space-y-2 bg-[linear-gradient(160deg,color-mix(in_oklab,var(--color-brand-500)_10%,white)_0%,white_60%)] ring-brand-100 target:ring-2 target:ring-brand-300"
              data-next-work
            >
              <p className="flex items-center gap-2 text-sm font-bold text-brand-700">
                <span className="badge bg-brand-600 text-white">{dLabel(firstDay(nextApp))}</span>
                다음 근무
                <Link href={`/jobs/${nextApp.job_id}`} className="ml-auto text-sm font-semibold text-brand-600">
                  공고 보기 →
                </Link>
              </p>
              <Link href={`/jobs/${nextApp.job_id}`} className="block text-lg font-bold">
                {nextApp.job.title}
                {/* ✏️ 정기 개선 2026-12-22 23:35 — 새로 추가: 역할 공고면 제목 뒤에 역할 칩 (역할 없는 공고는 아무것도 안 그림) */}
                {roleOf(nextApp.job) && <>{' '}<RoleChip job={nextApp.job} className="align-[3px]" /></>}
              </Link>
              <CompanyName job={nextApp.job} />
              <p className="text-sm text-sub">
                {fmtDateRange(nextApp.job.start_date, nextApp.job.end_date)} {scheduleText(nextApp.job)}
                {nextApp.job.location_name && ` · ${nextApp.job.location_name}`}
              </p>
              {/* ✏️ 정기 개선 2026-12-29 13:35 (새로 추가): 다음 근무 현장 주소 한 줄 — 누르면 복사 · 예전: 장소 이름만 */}
              {nextApp.job.address?.trim() && <CopyAddr address={nextApp.job.address.trim()} where="next" />}
              {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 시간이 다르면 그 날 목록 (새로 추가) */}
              {/* ✏️ 정기 개선 2026-12-27 12:35: mine 더함 — 일부 날만 일하면 내 근무일 줄만 펼치고 나머지는 접기 (예전: <DayTimesRows job={nextApp.job} />) */}
              <DayTimesRows job={nextApp.job} mine={nextApp.available_dates} />
              {/* ✏️ 정기 개선 2026-12-17 10:35: '내 근무일'을 날짜 칩으로 (지난 날 흐리게 · 다음 근무일 굵은 테두리 · 남은 날 수 · 토 하늘 · 일 빨강 · 0.25초 차례로 톡)
                  예전: {nextApp.available_dates && <p className="text-sm font-semibold text-brand-700"><Icon name="calendar" /> 내 근무일 {nextApp.available_dates.map(fmtDate).join(' · ')}</p>} */}
              {nextApp.available_dates && <MyDays days={nextApp.available_dates} today={today} big />}
              {nextApp.job.meeting_point && <p className="text-sm text-sub"><Icon name="flag" className="text-mute" /> 집결 {nextApp.job.meeting_point}</p>}
              {/* 미리 알아 두면 좋은 휴게·식사 (공고에 적힌 그대로 · 한 줄씩) */}
              {(() => {
                const { brk, meal } = siteConditions(nextApp.job.conditions)
                return (
                  <>
                    {brk && <p className="truncate text-sm text-sub" data-next-break><Icon name="clock" className="text-mute" /> 휴게 {brk.value}</p>}
                    {meal && <p className="truncate text-sm text-sub" data-next-meal><Icon name="meal" className="text-mute" /> 식사 {meal.value}</p>}
                  </>
                )
              })()}
              {upcomingExtras(nextApp)}
              {changeNote(nextApp)}
              {latestAnnounce.has(nextApp.job_id) && noticeBox(latestAnnounce.get(nextApp.job_id)!, nextApp.job.company_id, '📢 담당자 공지', 'line-clamp-3')}
              {/* ✏️ 정기 개선 2027-01-02 10:35: 다음 근무(오늘 근무 없는 날 크게 보이는 카드)도 안 본 단체방 고정 공지 한 줄 (새로 추가) */}
              {heroNext?.id === nextApp.id && roomPinLine(nextApp.job_id, latestAnnounce.get(nextApp.job_id)?.body)}
              {/* 전날 미리 챙기기: 근무 날 오늘 근무 카드와 같은 체크가 이어짐 */}
              {(() => {
                const items = [...new Set(`${nextApp.job.dress_code ?? ''},${nextApp.job.supplies ?? ''}`.split(/[,·、/\n]+/).map((x) => x.trim()).filter((x) => x.length > 0 && x.length <= 20))].slice(0, 8)
                return items.length >= 2 ? <PrepChecklist storageKey={`prep-${nextApp.job_id}-${firstDay(nextApp)}`} items={items} /> : null
              })()}
              {/* ✏️ 정기 개선 2026-12-24 17:35 — 새로 추가: 위 체크 칩이 안 나올 때(복장·준비물이 하나뿐이거나 길게 적힘) 적힌 그대로 한 줄씩 — 예전엔 이때 복장·준비물이 이 카드에 안 보였음 (칩이 나오면 아무것도 안 그림) */}
              {(() => {
                const items = [...new Set(`${nextApp.job.dress_code ?? ''},${nextApp.job.supplies ?? ''}`.split(/[,·、/\n]+/).map((x) => x.trim()).filter((x) => x.length > 0 && x.length <= 20))].slice(0, 8)
                return items.length < 2 ? prepRows(nextApp.job, 'next') : null
              })()}
              {/* 360px에서 한 줄 (두 줄로 넘어가 '출퇴근을 눌러요.'만 떨어지던 것) */}
              <p className="text-xs text-mute" data-next-hint>오늘은 쉬는 날 · 근무 날 여기서 출퇴근해요</p>
              {/* 전날 미리: 휴대폰 달력에 넣기(.ics) · 가는 길 보기 (좌표가 있으면 길찾기, 주소만 있으면 지도) */}
              <div className="flex flex-wrap gap-1.5">
                <CalendarLink href={`/me/calendar/${nextApp.id}`} data-next-calendar />
                {nextMap && (
                  <a href={nextMap.route ?? nextMap.kakao} target="_blank" rel="noreferrer" className="chip h-8 px-3 text-xs" data-next-map>
                    <Icon name="route" /> {nextMap.route ? '길찾기' : '지도'}
                  </a>
                )}
              </div>
              {comingRow(nextApp)}
            </div>
          ) : waitingFirst && waitToday ? (
            // 오늘 근무가 확정 대기: 위 확정 대기 칸을 가리키는 한 줄 (다른 알바 보기를 권하지 않음 — 같은 날 겹쳐 지원하지 않게)
            // 누르면 그 공고 화면 (누름 반응 · 정기 개선 2026-11-21 15:35)
            <Link
              href={`/jobs/${waitTodayApp!.job_id}`}
              className="card-link flex items-center gap-3 py-3.5 text-sm"
              data-today-empty="waiting"
              data-today-wait-started={waitTodayStarted ? '' : undefined}
              transitionTypes={['nav-forward']}
            >
              <span className="relative flex size-2.5 shrink-0" aria-hidden>
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex size-2.5 rounded-full bg-amber-500" />
              </span>
              <span className="min-w-0 flex-1">
                <b className="block font-semibold text-ink tabular-nums" data-today-wait-start>
                  오늘 {waitTodayStart}
                  {waitTodayStarted ? '에 시작했어요' : ' 시작'}
                </b>
                <span className="block text-xs text-mute">확정되면 바로 알려 드려요</span>
              </span>
              <span aria-hidden className="shrink-0 text-mute">
                ›
              </span>
            </Link>
          ) : waitingFirst ? (
            // 확정을 기다리는 지원이 위에 있으면 한 줄로만 (큰 빈 화면 안내가 그 칸을 아래로 밀지 않게)
            <Link href={pro ? '/pro' : '/'} className="card-link flex items-center justify-between gap-3 py-3.5 text-sm" data-today-empty="compact">
              <span className="min-w-0 text-sub">{pro ? '오늘 예정된 일이 없어요' : '오늘 예정된 근무가 없어요'}</span>
              <span className="shrink-0 font-semibold whitespace-nowrap text-brand-600">{pro ? '다른 의뢰 보기 →' : '다른 알바 보기 →'}</span>
            </Link>
          ) : (
            <Empty icon="🌤️" sticker="schedule" title={pro ? '오늘 예정된 일이 없어요' : '오늘 예정된 근무가 없어요'}>
              {/* 전문가는 알바 공고가 아닌 전문가 의뢰 목록으로 */}
              <Link href={pro ? '/pro' : '/'} className="font-semibold text-brand-600">
                {pro ? '모집 중인 의뢰 보기 →' : '모집 중인 알바 보기 →'}
              </Link>
            </Empty>
          )
        ) : (
          <div className="stagger space-y-3">
            {/* ✏️ 정기 개선 2027-01-02 06:35 (새로 추가): 채팅 등에서 '근무 시작'이 '아직 종료하지 않은 근무'에 막혀 넘어오면(?land=open-work) 그 근무 칸 가운데로 + 둘레 한 번 (내 기록만) */}
            {sp.land === 'open-work' && openAtt && todayApps.some((x) => x.job_id === openAtt.job_id) && (
              <LandOn id={`today-${todayApps.find((x) => x.job_id === openAtt.job_id)!.id}`} />
            )}
            {/* ✏️ 정기 개선 2027-01-02 13:35 (새로 추가): 단체방 머리 '오늘 내 근무' 줄에서 넘어오면(?land=today&job=) 그 공고 오늘 근무 칸 가운데로 + 둘레 한 번 (내 확정 근무만 · 다른 공고 id면 없음) */}
            {sp.land === 'today' && typeof sp.job === 'string' && todayApps.some((x) => x.job_id === sp.job) && (
              <LandOn id={`today-${todayApps.find((x) => x.job_id === sp.job)!.id}`} />
            )}
            {[...todayApps]
              // 오늘 근무가 여럿이면 (예: 낮엔 A회사, 밤엔 B회사) 지금 할 근무가 맨 위:
              // 근무 중 → 아직 남은 근무 → 마친 근무 → 기록 없이 시간이 지난 근무 (지난 근무가 다음 근무를 아래로 밀지 않게)
              .sort((x, y) => todayRank(x) - todayRank(y))
              .map((a) => {
              const job = a.job
              const todayAtt = atts.find((t) => t.job_id === job.id && t.work_date === today)
              const open = openAtt?.job_id === job.id ? openAtt : null
              const jobDocs = pendingDocs.filter((d) => d.job_id === job.id)
              const docsLeft = jobDocs.length
              const notChosen = a.available_dates && !a.available_dates.includes(today)
              const map = mapLinks({ name: job.location_name, address: job.address, lat: job.lat, lng: job.lng })
              // 지난 근무를 종료하지 않고 그 근무 시간도 끝났으면: 끝난 시각을 따로 받음 (지금 누르면 다음 날 시각이 찍힘)
              const forgot = open && open.work_date < today && Date.now() >= scheduledEnd(shiftOf(job, open), open.work_date).getTime() ? open : null
              // 기록 없이 근무 시간이 지난 근무: 서명·출근 안내 대신 '시간이 지났어요' 한 칸 (휴게·준비물 줄도 뺌)
              const over = overNoRecord(a)
              // ✏️ 정기 개선 2026-12-16 18:35 (새로 추가): 다른 근무(다른 회사일 수도)를 아직 종료하지 않았으면 — 이 카드 '근무 시작' 위에 안내 한 줄 (내 기록만 · 서버 규칙은 그대로)
              const otherOpen = openAtt && openAtt.job_id !== job.id ? openAtt : null
              const otherApp = otherOpen ? (todayApps.find((x) => x.job_id === otherOpen.job_id) ?? null) : null
              return (
                // ✏️ 정기 개선 2026-12-16 18:35: 카드마다 id(today-…) + 눌러 내려오면 테두리 한 번 (data-target-land · 움직임 줄이기면 없음) — 예전: id·scroll-mt-24·data-target-land 없음
                // ✏️ 정기 개선 2027-01-02 06:35: data-open-work (종료 안 한 근무 칸 표시 · '근무 시작'이 막혔을 때 이 칸으로 데려감) — 그 밖엔 그대로
                <div key={a.id} id={`today-${a.id}`} data-target-land className={`card relative scroll-mt-24 space-y-4 ring-1 ${over ? 'ring-line' : 'ring-brand-100'}`} data-today-card={over ? 'over' : ''} data-open-work={open ? job.id : undefined}>
                  <div>
                    {/* ✏️ 정기 개선 2026-12-09 02:35: 회사는 첫 글자 표시 + 부르는 이름, 행사 이름은 그 뒤 (길면 행사 이름부터 줄어듦)
                        예전: <p className="truncate text-xs font-semibold text-mute">{['🏢 회사 이름', job.event_name].join(' · ')}</p> */}
                    <p className="flex min-w-0 items-center gap-1 text-xs font-semibold whitespace-nowrap text-mute" data-today-company>
                      {job.company?.company_name && <CompanyLabel name={job.company.company_name} className="max-w-full shrink-0" />}
                      {job.company?.company_name && job.event_name && <span aria-hidden>·</span>}
                      {job.event_name && <span className="min-w-0 truncate">{job.event_name}</span>}
                    </p>
                    {/* 제목을 누르면 공고 (인사이트: 오늘 근무 카드 제목을 여러 번 눌러도 아무 일이 없었음) */}
                    <h3 className="text-lg font-bold">
                      <Link href={`/jobs/${job.id}`} className="transition-opacity active:opacity-60" data-today-title>
                        {job.title}
                        <span aria-hidden className="whitespace-nowrap text-base font-semibold text-mute">{'\u00a0'}›</span>
                      </Link>
                      {/* ✏️ 정기 개선 2026-12-22 23:35 — 새로 추가: 역할 공고면 제목 뒤에 역할 칩 (오늘 어느 역할로 일하는지 · 역할 없는 공고는 아무것도 안 그림) */}
                      {roleOf(job) && <>{' '}<RoleChip job={job} className="align-[3px]" /></>}
                    </h3>
                    <p className="text-sm text-sub">
                      {(() => {
                        // 오늘 바뀐 시간에 동의했으면 그 시간으로
                        const t = todayShift(job, todayAtt)
                        // ✏️ 정기 개선 2026-12-12 21:35: 이 근무의 시간 변경에 아직 답하지 않았으면 '(변경 동의)'를 붙이지 않음
                        //    (공고 시간을 바꾸면 답 안 한 사람의 기록은 예전 시간으로 묶여 공고 시간과 달라져서 '변경 동의'로 잘못 보였음 → 지금 적용되는 시간만, 아래 '답해 주세요' 칩)
                        //    공고 시간과 같아도 동의한 변경이 있으면 '(변경 동의)' · 방금(10분 안) 동의했으면 ✓ 톡 (0.25초 · 움직임 줄이기면 없음)
                        //    예전: 공고 시간과 다르면 늘 '(변경 동의)', 같으면 공고 시간 그대로
                        const asked = askShifts.find((c) => c.job_id === job.id && askCoversToday(c))
                        const agreed = shifts.find((c) => c.job_id === job.id && c.status === 'agreed' && askCoversToday(c) && hhmm(c.start_time) === hhmm(t.start_time) && hhmm(c.end_time) === hhmm(t.end_time))
                        // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 공고의 오늘 시간과 비교·표시 (예전: job.start_time·job.end_time · scheduleText(job))
                        const base = { ...job, ...jobDay(job, today) }
                        const differs = hhmm(t.start_time) !== hhmm(base.start_time) || hhmm(t.end_time) !== hhmm(base.end_time)
                        if (asked) return differs ? `${hhmm(t.start_time)} ~ ${hhmm(t.end_time)}` : scheduleText(base)
                        const fresh = !!agreed?.answered_at && Date.now() - Date.parse(agreed.answered_at) < 10 * 60_000
                        return differs || agreed ? (
                          <b className={`text-brand-700 ${fresh ? 'rounded bg-emerald-50 px-1' : ''}`}>
                            {hhmm(t.start_time)} ~ {hhmm(t.end_time)} (변경 동의)
                            {fresh && (
                              <span aria-hidden className="ml-0.5 inline-block animate-pop text-emerald-600 [animation-duration:250ms] motion-reduce:animate-none" data-today-shift-agreed>
                                ✓
                              </span>
                            )}
                          </b>
                        ) : (
                          scheduleText(base) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (예전: scheduleText(job))
                        )
                      })()}
                      {job.location_name && ` · ${job.location_name}`}
                    </p>
                    {/* ✏️ 정기 개선 2026-12-29 13:35 (새로 추가): 공고에 주소가 있으면 현장 주소 한 줄 — 누르면 복사 (택시·지도 앱에 붙여 넣기)
                        시간이 지난 근무·오늘 근무를 끝낸 뒤에는 안 보임 · 예전: 장소 이름만 (주소는 공고를 열어야 보였음) */}
                    {job.address?.trim() && !over && !todayAtt?.clock_out && <CopyAddr address={job.address.trim()} where="today" />}
                    {/* ✏️ 정기 개선 2026-12-12 21:35 (새로 추가): 담당자가 오늘 근무시간을 바꿔 답을 기다리면 → 위 '근무시간이 바뀌었어요' 카드로 (테두리 한 번)
                        누르면 살짝 눌림 0.15초 · 나타날 때 0.25초 톡 (움직임 줄이기면 없음) */}
                    {(() => {
                      const asked = askShifts.find((c) => c.job_id === job.id && askCoversToday(c))
                      if (!asked) return null
                      const due = askDue(asked)
                      const to = askToText(asked)
                      // 같은 화면 안 이동이라 <a> (Link는 주소만 바꿔 테두리(:target)가 안 생김)
                      return (
                        <a
                          href="#shift-ask"
                          className={`mt-1.5 inline-flex animate-pop items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ring-1 transition-transform duration-150 [animation-duration:250ms] active:scale-95 motion-reduce:animate-none motion-reduce:transition-none ${due?.over ? 'bg-amber-100 text-amber-900 ring-amber-300' : 'bg-amber-50 text-amber-800 ring-amber-200'}`}
                          data-today-shift-ask={due?.over ? 'over' : ''}
                        >
                          <Icon name="clock" className="size-3.5" />
                          {to} 바꿀지 답해 주세요
                          <span aria-hidden>↑</span>
                        </a>
                      )
                    })()}
                    {/* 출근 전에 챙길 것: 집결 장소·복장·준비물 + 현장에서 자주 묻는 휴게·식사 (담당자가 공고에 적은 그대로) */}
                    {(() => {
                      const { brk, meal } = siteConditions(job.conditions)
                      const win = brk ? breakWindow(brk.value) : null
                      const nowT = kstTime(new Date())
                      // 근무 중이고 지금이 휴게 시간이면: '지금 휴게 시간 · 13:00까지' (초록 점이 천천히 깜빡 · 움직임 줄이기면 멈춤)
                      const breakNow = !!(open && win && nowT >= win.start && nowT < win.end)
                      if (over || !(job.meeting_point || job.dress_code || job.supplies || brk || meal)) return null
                      return (
                      <ul className="mt-2 space-y-1 rounded-xl bg-bg px-3 py-2.5 text-sm">
                        {brk &&
                          (breakNow ? (
                            <li className="flex items-center gap-1.5 font-semibold text-emerald-700" data-break-now>
                              <span aria-hidden className="size-2 shrink-0 animate-pulse rounded-full bg-emerald-500" />
                              지금 휴게 시간 · {win!.end}까지
                            </li>
                          ) : (
                            <li className="truncate" data-break>
                              <Icon name="clock" className="text-mute" /> <b className="font-semibold text-sub">휴게</b> {brk.value}
                            </li>
                          ))}
                        {meal && (
                          <li className="truncate" data-meal>
                            <Icon name="meal" className="text-mute" /> <b className="font-semibold text-sub">식사</b> {meal.value}
                          </li>
                        )}
                        {job.meeting_point && (
                          <li>
                            <Icon name="flag" className="text-mute" /> <b className="font-semibold text-sub">집결</b> {job.meeting_point}
                          </li>
                        )}
                        {job.dress_code && (
                          <li>
                            <Icon name="shirt" className="text-mute" /> <b className="font-semibold text-sub">복장</b> {job.dress_code}
                          </li>
                        )}
                        {job.supplies && (
                          <li>
                            <Icon name="bag" className="text-mute" /> <b className="font-semibold text-sub">준비물</b> {job.supplies}
                          </li>
                        )}
                      </ul>
                      )
                    })()}
                    {/* 준비물·복장 하나씩 체크 (2개 이상일 때) */}
                    {(() => {
                      const items = [...new Set(`${job.dress_code ?? ''},${job.supplies ?? ''}`.split(/[,·、/\n]+/).map((x) => x.trim()).filter((x) => x.length > 0 && x.length <= 20))].slice(0, 8)
                      return items.length >= 2 ? <PrepChecklist storageKey={`prep-${job.id}-${today}`} items={items} /> : null
                    })()}
                    {a.position && (
                      <p className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-brand-50 px-2.5 py-1 text-sm font-bold text-brand-700">
                        <Icon name="pin" /> 내 배치 · {a.position}
                      </p>
                    )}
                    {(() => {
                      const n = latestNotice.get(job.id)
                      return n ? noticeBox(n, job.company_id, signalOf(n.body) === 'change' ? SIGNAL.change : '📢 담당자 공지', 'line-clamp-3') : null
                    })()}
                    {/* ✏️ 정기 개선 2027-01-02 10:35: 단체방에 걸린 고정 공지를 아직 안 봤으면 한 줄 (방을 열면 사라짐 · 위 공지 칸과 같은 글이면 안 보임) (새로 추가) */}
                    {roomPinLine(job.id, latestNotice.get(job.id)?.body)}
                    {(() => {
                      // 현장 담당 번호가 없으면 회사 문의 담당자 (전화·문자 버튼은 같은 자리)
                      const co = !job.manager_phone ? coContact.get(job.company_id) : undefined
                      // ✏️ 정기 개선 2026-12-04 04:36: 담당자 이름 칸에 '담당'·'담당자'·'현장 담당'을 그대로 적은 공고 — '현장 담당 담당'처럼 겹치지 않게 앞의 그 말만 뺌 (이름은 그대로)
                      // 예전: label: `현장 담당 ${job.manager_name ?? ''}`.trim() · name: `담당자 ${job.manager_name ?? ''}`.trim() · label: `회사 담당 ${co.name ?? ''}`.trim()
                      const bare = (n: string | null | undefined) => (n ?? '').trim().replace(/^(현장\s*)?담당(자)?(\s+|$)/, '').trim()
                      const who = job.manager_phone
                        ? { label: `현장 담당 ${bare(job.manager_name)}`.trim(), phone: job.manager_phone, name: `담당자 ${bare(job.manager_name)}`.trim(), kind: 'site' }
                        : co
                          ? { label: `회사 담당 ${bare(co.name)}`.trim(), phone: co.phone, name: `${job.company?.company_name ?? '회사'} 담당자`, kind: 'company' }
                          : null
                      if (!who && !map) return null
                      return (
                      // ✏️ 정기 개선 2026-12-15 12:35: 출근 확인을 10분 넘게 기다리면 아래 상자의 '오래 걸리면 … 전화해 주세요 ↑'가 이 줄로 (id·scroll-mt·내려앉으면 테두리 한 번 · 예전: id 없음)
                      <div id={`contact-${job.id}`} data-target-land className="mt-2 flex scroll-mt-24 flex-wrap items-center gap-2 rounded-lg text-sm">
                        {who && (
                          <>
                            <span className="text-sub" data-today-contact={who.kind}>
                              {who.label}
                            </span>
                            {/* ✏️ 정기 개선 2026-12-31 15:35: smsBody 더함 — 문자 앱에 '[회사 · 공고] 이름입니다.' 첫 줄 (늦을 때 바로 이어서 쓰게 · 담당자가 어느 공고 문자인지 바로 알게)
                                예전: <ContactButtons phone={who.phone} name={who.name} showNumber={false} /> */}
                            <ContactButtons phone={who.phone} name={who.name} showNumber={false} smsBody={`${smsHead(job.company?.company_name, job.title)} ${user.name}입니다. `} />
                          </>
                        )}
                        {map && (
                          <a href={map.route ?? map.kakao} target="_blank" rel="noreferrer" className="contact-btn bg-bg text-sub hover:bg-line">
                            <Icon name="route" /> {map.route ? '길찾기' : '지도'}
                          </a>
                        )}
                      </div>
                      )
                    })()}
                  </div>
                  <ContractNote job={job} received={a.contract_received_at} />
                  {notChosen && !todayAtt && !open && sickToday.has(job.id) ? (
                    // ✏️ 사용자 요청 2026-12-13 (2): 오늘 아파서·다쳐서 쉬는 날로 바뀐 근무 — 상태를 바로 알 수 있게 (새로 추가 · 예전: 아래 '오늘은 내 근무일이 아니에요' 카드)
                    <div className="animate-rise space-y-2 rounded-xl bg-sky-50 px-4 py-3 [animation-duration:250ms] motion-reduce:animate-none" data-today-sick={sickToday.get(job.id)}>
                      {/* ✏️ (3): 개인 사정이면 '🙏 오늘은 개인 사정으로 쉬는 날이에요' — 예전: 다쳐서 아니면 모두 '🤒 오늘은 아파서 쉬는 날이에요' */}
                      <p className="font-bold text-sky-900">{sickToday.get(job.id) === '다쳐서' ? '🩹 오늘은 다쳐서 쉬는 날이에요' : sickToday.get(job.id) === '개인 사정으로' ? '🙏 오늘은 개인 사정으로 쉬는 날이에요' : '🤒 오늘은 아파서 쉬는 날이에요'}</p>
                      <p className="text-sm text-sub">
                        담당자에게 알렸어요 ·{' '}
                        {(() => {
                          const next = a.available_dates!.filter((d) => d > today).sort()[0]
                          return next ? `다음 근무일은 ${fmtDate(next)}이에요.` : '이 행사에서 남은 근무일이 없어요.'
                        })()}
                      </p>
                      {sickToday.get(job.id) === '다쳐서' && <p className="text-xs text-amber-800">🩹 {INJURY_HELP}</p>}
                      {/* ✏️ (3): 개인 사정이면 '몸조리 잘 하세요.' 빼기 — 예전: 늘 '몸조리 잘 하세요. 쉬는 날은 …' */}
                      <p className="text-xs text-mute">{sickCare(sickToday.get(job.id), '몸조리 잘 하세요. ')}쉬는 날은 결근으로 남지 않아요.</p>
                    </div>
                  ) : notChosen && !todayAtt && !open ? (
                    // 오늘은 내 근무일이 아님 (지원할 때 고르지 않았거나 '이날은 못 가요'로 뺀 날): 근무 시작은 접어 둠
                    <div className="space-y-2 rounded-xl bg-bg px-4 py-3">
                      <p className="font-bold">🗓️ 오늘은 내 근무일이 아니에요</p>
                      <p className="text-sm text-sub">
                        {(() => {
                          const next = a.available_dates!.filter((d) => d > today).sort()[0]
                          return next ? `다음 근무일은 ${fmtDate(next)}이에요.` : '이 행사에서 남은 근무일이 없어요.'
                        })()}
                      </p>
                      <details className="text-sm">
                        <summary className="cursor-pointer py-1 font-semibold text-sub">담당자가 오늘 나와 달라고 했나요?</summary>
                        <div className="mt-2">
                          <ClockPanel jobId={job.id} open={null} useLocation={job.lat != null} gpsRequired={job.gps_required} askedAt={arriveSent.get(job.id)} askSeen={seenOf(job.company_id, arriveMeta.get(job.id))} routeHref={map?.route ?? null} /* ✏️ 정기 개선 2026-12-16 02:35: 위치에 막혔을 때 '길찾기 ›' */ />
                        </div>
                      </details>
                    </div>
                  ) : forgot ? (
                    <ForgotClockOut
                      attendanceId={forgot.id}
                      dateLabel={fmtDate(forgot.work_date)}
                      startText={kstTime(forgot.clock_in)}
                      endText={hhmm(shiftOf(job, forgot).end_time)}
                    />
                  ) : open ? (
                    // 이미 근무 중이면 (담당자가 출석 체크로 시작해 줬거나, 시작한 뒤 서류가 새로 왔으면) 서류가 남아도 '근무 종료'는 그대로
                    <div className="space-y-2">
                      <ClockPanel
                        jobId={job.id}
                        // ✏️ 정기 개선 2026-11-27 09:36: 담당자가 고친 출근 시각이 있으면 그 시각으로 (경과 시간·진행 막대도) + 원래 시각은 '담당자가 고침' 줄로
                        open={{ id: open.id, clock_in: open.adj_in ?? open.clock_in, startText: kstTime(open.adj_in ?? open.clock_in), fixedFrom: open.adj_in && kstTime(open.adj_in) !== kstTime(open.clock_in) ? kstTime(open.clock_in) : null }}
                        endAt={scheduledEnd(todayShift(job, open), open.work_date).toISOString()}
                        endText={hhmm(todayShift(job, open).end_time)}
                        useLocation={job.lat != null}
                        gpsRequired={job.gps_required}
                        serverNow={Date.now()}
                        paidFrom={paidFromOf(job, open)}
                        // ✏️ 정기 개선 2026-12-24 00:35 (새로 더함): 공고에 적힌 휴게 시간 → '종료까지' 막대 위 주황 칸 + '☕ 휴게 12:00~13:00' / '☕ 쉬는 시간 · 13:00까지' (내 근무 시간 안일 때만 · 글 그대로)
                        brk={breakAt(job.conditions, open.work_date, kstAt(open.work_date, todayShift(job, open).start_time), scheduledEnd(todayShift(job, open), open.work_date))}
                        // ✏️ 정기 개선 2026-12-29 17:35 (새로 더함): '행사 끝날 때까지' 공고 → '예정 종료(…)까지' · 예정 종료가 지나면 차분한 '⏳ 예정 … 지남 · n 더 일하는 중'
                        endOpen={isEndOpen(job)}
                        // ✏️ 정기 개선 2026-12-15 12:35 (새로 추가): 담당자가 내 출근 확인 요청을 승인해 시작된 근무 (내 기록의 source·note) → '✓ 담당자 확인' 줄 + 기다리던 화면이었으면 효과 한 번
                        arriveOk={open.source === 'admin' && !!open.note?.includes('출근 확인 요청 승인')}
                        // ✏️ 정기 개선 2026-11-29 02:36: 오늘 출근한 뒤 이 공고 담당자가 보낸 '🏁 근무 종료 확인' (가장 최근 것 · 내 문의함 최근 30개 안)
                        outAskedAt={(() => {
                          const m = adminJobMsgs.find((x) => x.job_id === job.id && x.body.startsWith(OUT_ASK_HEAD) && x.created_at > open.clock_in)
                          return m ? kstTime(m.created_at) : null
                        })()}
                        // ✏️ 정기 개선 2026-12-12 21:35 (새로 추가): 담당자가 이 근무시간을 바꿔 답을 기다리면 (바뀐 시간이 아직 안 끝났을 때 · 관리자 화면 '변경 동의 기다림'과 같은 기준)
                        //   종료 시각이 지났다는 상자에 '근무 종료를 눌러 주세요' 대신 '변경 동의를 기다려요 · 18:30까지로 바꿀지 위에서 답해 주세요'
                        changeAskTo={(() => {
                          const c = waitingAsk(askShifts, job.id, user.id, open.work_date)
                          return c ? askToText(c) : null
                        })()}
                      />
                      {/* ✏️ 사용자 요청 2026-12-13 "아파서 앱에서 조작이 어렵거나 / 다쳐서 집에 귀가 했거나 할때 메뉴가 없어": 근무 중 '아파서·다쳐서 먼저 가야 하나요?' (작게 접힌 칸 · 누르면 지금 종료 + 담당자에게 알림) — 예전: 없음 */}
                      <SickLeave attId={open.id} />
                      {/* ✏️ 정기 개선 2027-01-02 14:35 (새로 추가): 예정 시작보다 10분 넘게 늦게 '근무 시작'을 눌렀으면 — 기록된 시각·늦은 분 한 줄 + '담당자에게 알리기' (현장엔 제시간에 왔는데 늦게 누른 실수를 바로 고치게)
                          지난 근무 화면 '늦게 시작' 줄과 같은 기준: 합의된 근무 시간 · 10분 넘게 · 긴급 QR 합류 빼고 · 담당자가 시작 시각을 고쳤으면(adj_in) 안 보임
                          '늦어요' 알림을 미리 보냈거나 담당자 승인으로 시작된 근무도 안 보임 · 보여 주기만 (급여 계산·기록은 그대로 · 담당자가 고침) */}
                      {(() => {
                        if (open.work_date !== today || open.adj_in || open.source === 'admin' || a.admin_memo === EMERGENCY_MEMO || lateSent.has(job.id)) return null
                        const sh = todayShift(job, open)
                        const start = kstAt(open.work_date, sh.start_time).getTime()
                        const min = Math.round((Date.parse(open.clock_in) - start) / 60_000)
                        if (min <= 10) return null
                        const asked = mySignals.find((m) => m.job_id === job.id && m.body.startsWith(ASK_LATEIN))
                        const late = min >= 60 ? `${Math.floor(min / 60)}시간${min % 60 ? ` ${min % 60}분` : ''}` : `${min}분`
                        return (
                          <div className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-[13px] text-amber-900" data-live-late={min}>
                            <span className="min-w-0 flex-1 leading-snug">
                              {/* 360px에서 어색하게 꺾이지 않게 두 줄로 짧게: 큰 숫자(늦은 분) 한 줄 + 예정·기록 시각 한 줄 */}
                              <span className="block truncate font-semibold">⏱ {late} 늦게 시작</span>
                              <span className="block truncate text-xs text-amber-800/80">예정 {hhmm(sh.start_time)} · 기록 {kstTime(open.clock_in)}{asked ? ` · ✓ ${kstTime(asked.created_at)} 알림` : ''}</span>
                            </span>
                            {asked ? (
                              <span className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] rounded-full bg-white px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 motion-reduce:animate-none" data-live-late-asked>
                                {asked.read_at ? '✓ 읽음' : '읽기 전'}
                              </span>
                            ) : (
                              <Link
                                href={`/me/chat?job=${job.id}&ask=latein`}
                                className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] rounded-full bg-white px-3 py-1.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200 transition active:scale-95 motion-reduce:animate-none"
                                data-live-late-ask
                                aria-label="제시간에 왔다면 담당자에게 시작 시각을 고쳐 달라고 알리기"
                              >
                                시각 고치기 ›
                              </Link>
                            )}
                          </div>
                        )
                      })()}
                      {docsLeft > 0 && (
                        <Link
                          id={signAnchorJob === job.id ? 'sign-docs' : undefined}
                          href={`/docs/${jobDocs[0].id}`}
                          className="flex scroll-mt-24 items-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-800 transition active:scale-[0.98]"
                          data-sign-left
                        >
                          {/* ✏️ 정기 개선 2026-12-06 20:35: data-lg-wrap (글자 크게 보기에서 두 줄까지) */}
                          <span className="min-w-0 flex-1 truncate font-semibold" data-lg-wrap>서명할 서류 {docsLeft}건이 남았어요</span>
                          <span className="shrink-0 font-bold whitespace-nowrap">서명 ›</span>
                        </Link>
                      )}
                      {/* ✏️ 정기 개선 2026-12-26 00:35 (새로 추가): 담당자가 서명을 요청했으면 '담당자가 서명을 기다려요 · HH:MM' */}
                      {docsLeft > 0 && signAskLine(job.id)}
                      {/* ✏️ 정기 개선 2026-12-16 18:35 (새로 추가): 근무 중에 오늘 그다음 근무(다른 회사일 수도)가 남았으면 '그다음 근무 20:00' + 이 근무 끝과의 간격 한 줄
                          · 내 확정 근무만 (취소된 공고·오늘 고르지 않은 날·이미 기록 있는 근무·시간이 다 지난 근무 빼고) · 그날 서로 동의한 시간 변경이 있으면 그 시각
                          · 간격 30분 이하 노란 · 겹치면 빨간 · 다른 회사면 짧은 이름 (법인 표시는 1px) · 누르면 그 카드로 (테두리 한 번) · 0.25초 올라옴 (움직임 줄이기면 없음) · 예전: 없음 */}
                      {(() => {
                        const thisEnd = scheduledEnd(todayShift(job, open), open.work_date).getTime()
                        const nx = todayApps
                          .filter(
                            (x) =>
                              x.id !== a.id &&
                              x.job.status !== 'cancelled' &&
                              workDays(x).includes(today) &&
                              !atts.some((t) => t.job_id === x.job_id && t.work_date === today) &&
                              !overNoRecord(x),
                          )
                          .map((x) => ({ x, st: todayShift(x.job).start_time, at: kstAt(today, todayShift(x.job).start_time).getTime() }))
                          .sort((p, q) => p.at - q.at)[0]
                        if (!nx) return null
                        const gap = Math.round((nx.at - thisEnd) / 60_000)
                        const dur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`)
                        const tone = gap < 0 ? 'over' : gap <= 30 ? 'tight' : 'ok'
                        const cp = companyParts(nx.x.job.company?.company_name ?? '')
                        const showCo = nx.x.job.company_id !== job.company_id && !!cp.core
                        const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
                        return (
                          <a
                            href={`#today-${nx.x.id}`}
                            className="flex animate-rise items-center gap-2.5 rounded-xl bg-bg px-3.5 py-2.5 text-left text-sm transition [animation-duration:250ms] active:scale-[0.98] motion-reduce:animate-none"
                            data-live-next={nx.x.id}
                          >
                            <Icon name="calendar" className="shrink-0 text-brand-600" />
                            <span className="min-w-0 flex-1">
                              <span className="flex min-w-0 items-center gap-1.5">
                                <b className="min-w-0 truncate font-semibold text-ink tabular-nums" data-live-next-when>
                                  그다음 근무 {hhmm(nx.st)}
                                </b>
                                <span
                                  className={`shrink-0 rounded-full px-1.5 py-px text-[11px] font-semibold whitespace-nowrap ${tone === 'over' ? 'bg-rose-50 text-rose-700' : tone === 'tight' ? 'bg-amber-50 text-amber-700' : 'bg-white text-sub ring-1 ring-line'}`}
                                  data-live-next-gap={tone}
                                >
                                  {gap < 0 ? `${dur(-gap)} 겹침` : gap === 0 ? '바로 이어서' : `${dur(gap)} 간격`}
                                </span>
                              </span>
                              <span className="block truncate text-xs text-mute" data-live-next-what>
                                {showCo && (
                                  <span className="font-semibold text-sub" data-live-next-co={cp.core.trim()}>
                                    {cp.pre && <span className={legal}>{cp.pre}</span>}
                                    {cp.core}
                                    {cp.post && <span className={legal}>{cp.post}</span>}
                                  </span>
                                )}
                                {showCo ? ` · ${nx.x.job.title}` : nx.x.job.title}
                              </span>
                            </span>
                            <span aria-hidden className="shrink-0 text-mute">
                              ›
                            </span>
                          </a>
                        )
                      })()}
                    </div>
                  ) : docsLeft > 0 && !over && !todayAtt?.clock_out ? (
                    // 누르면 바로 그 서류 서명 화면 (위로 올라가 찾지 않게) · 여러 건이면 서명 뒤 다음 서류로 이어짐
                    // ✏️ 오늘 근무를 이미 마쳤으면 '근무를 시작할 수 있어요'가 아니라 아래 '오늘 근무 완료'에 서명 줄 (정기 개선 2026-11-26 21:35)
                    // ✏️ 정기 개선 2026-12-26 00:35: <>…</>로 묶고 아래에 '담당자가 서명을 기다려요 · HH:MM' 한 줄 (담당자가 요청했을 때만) — 예전: <Link …data-sign-before-start> 하나만
                    <>
                    <Link
                      id={signAnchorJob === job.id ? 'sign-docs' : undefined}
                      href={`/docs/${jobDocs[0].id}`}
                      className="flex scroll-mt-24 items-center gap-2 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800 transition active:scale-[0.98]"
                      data-sign-before-start
                    >
                      <span className="min-w-0 flex-1 font-semibold text-balance">서류 {docsLeft}건에 서명하면 근무를 시작할 수 있어요</span>
                      <span className="shrink-0 font-bold whitespace-nowrap">서명 ›</span>
                    </Link>
                    {signAskLine(job.id)}
                    </>
                  ) : todayAtt?.clock_out ? (
                    <div className="space-y-3">
                      <div className="rounded-xl bg-bg px-4 py-3 text-center">
                        <p className="font-bold">오늘 근무 완료 👏</p>
                        {/* 담당자가 고친(보정) 시각이 있으면 그것으로 */}
                        <p className="text-sm text-sub">
                          {kstTime(todayAtt.adj_in ?? todayAtt.clock_in)} ~ {kstTime(todayAtt.adj_out ?? todayAtt.clock_out)} (
                          {minutesText(calcDay(job, todayAtt).paidMin)} 인정)
                        </p>
                        {/* ✏️ 정기 개선 2026-12-08 20:35: 예정 시간(옅은 파란 칸) 위에 실제 일한 시간(초록 막대) — 일찍·늦게 끝났는지 한눈에 · 막대는 0.25초 자라남 (움직임 줄이기면 없음)
                            · 시각은 담당자가 고친 것이 있으면 그것 · 예전: 이 막대 없음 (위 글 그대로) */}
                        {(() => {
                          const sh = todayShift(job, todayAtt)
                          const p0 = kstAt(todayAtt.work_date, sh.start_time).getTime()
                          const p1 = scheduledEnd(sh, todayAtt.work_date).getTime()
                          const w0 = Date.parse(todayAtt.adj_in ?? todayAtt.clock_in)
                          const w1 = Date.parse((todayAtt.adj_out ?? todayAtt.clock_out)!)
                          const lo = Math.min(p0, w0)
                          const hi = Math.max(p1, w1)
                          if (!(p1 > p0) || !(w1 > w0) || !(hi > lo)) return null
                          const at = (t: number) => `${(((t - lo) / (hi - lo)) * 100).toFixed(2)}%`
                          const span = (a0: number, a1: number) => ({ left: at(a0), width: `${(((a1 - a0) / (hi - lo)) * 100).toFixed(2)}%` })
                          return (
                            <div className="mx-auto mt-2 max-w-64" data-done-bar>
                              <div className="relative h-1.5 overflow-hidden rounded-full bg-white ring-1 ring-line" aria-hidden>
                                <span className="absolute inset-y-0 bg-brand-100" style={span(p0, p1)} data-done-bar-plan />
                                <span
                                  className="absolute inset-y-0 origin-left animate-grow rounded-full bg-emerald-500 [animation-delay:0ms] [animation-duration:250ms] motion-reduce:animate-none"
                                  style={span(w0, w1)}
                                  data-done-bar-work
                                />
                              </div>
                              <p className="mt-1 flex items-center justify-center gap-3 text-[11px] text-mute">
                                <span className="flex items-center gap-1 whitespace-nowrap">
                                  <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
                                  일한 시간
                                </span>
                                <span className="flex items-center gap-1 whitespace-nowrap tabular-nums" data-done-bar-planned>
                                  <span aria-hidden className="size-2 rounded-full bg-brand-100 ring-1 ring-brand-200" />
                                  예정 {hhmm(sh.start_time)}~{hhmm(sh.end_time)}
                                </span>
                              </p>
                            </div>
                          )
                        })()}
                        {/* 30분 단위 등으로 빠진 시간이 있으면 한 줄로 (왜 덜 인정됐는지 바로 알 수 있게) */}
                        {roundCut(calcDay(job, todayAtt)) > 0 && (
                          <p className="text-xs text-mute" data-round-cut>
                            {job.round_unit}분 단위 계산이라 {minutesText(roundCut(calcDay(job, todayAtt)))}은 빠졌어요
                          </p>
                        )}
                        {/* 오늘 번 돈 (세금 떼기 전, 연장은 서로 확인한 만큼만) · 0에서 올라가며 보임 */}
                        {calcDay(job, todayAtt).gross > 0 && (
                          <p className="mt-1 text-lg font-extrabold text-brand-700 tabular-nums" data-today-gross>
                            오늘 약 <LiveNumber value={calcDay(job, todayAtt).gross} countUp />원 <span className="text-xs font-semibold text-mute">세전</span>
                          </p>
                        )}
                        {/* ✏️ 사용자 요청 2026-12-13: 아파서·다쳐서 먼저 귀가한 날이면 한마디 (담당자가 대신 기록했는지 · 다쳤으면 산재 안내) · 0.25초 톡 (움직임 줄이기면 없음) — 예전: 없음 */}
                        {sickOf(todayAtt.note) && (
                          <div className="mt-2 animate-pop space-y-1 [animation-duration:250ms] motion-reduce:animate-none" data-done-sick>
                            <p className="text-sm font-semibold text-sky-700">
                              {/* ✏️ (3): 개인 사정이면 🙏 · '몸조리 잘 하세요' 빼기 — 예전: 🤒 … · 몸조리 잘 하세요 */}
                              {sickOf(todayAtt.note) === '개인 사정으로' ? '🙏' : '🤒'} {endedByAdmin(todayAtt.note) ? '담당자가 먼저 귀가로 기록했어요' : '담당자에게 알렸어요'}
                              {sickCare(sickOf(todayAtt.note), ' · 몸조리 잘 하세요')}
                            </p>
                            {sickOf(todayAtt.note) === '다쳐서' && <p className="rounded-lg bg-amber-50 px-3 py-2 text-left text-xs text-amber-800">🩹 {INJURY_HELP}</p>}
                          </div>
                        )}
                      </div>
                      {/* ✏️ 사용자 요청 2026-12-12 "잘못 종료 누른 경우에도 수정할수 있게": 근무 종료를 누르고 10분 안이면 '잘못 눌렀어요 · 다시 근무 중으로'
                          (지급 전 · 담당자가 퇴근 시각을 안 고침 · 행사가 아직 진행 중일 때만 · 시간이 지나면 사라지고 아래 '기록 정정 요청'으로) — 예전: 없음 */}
                      {!todayAtt.paid &&
                        !todayAtt.adj_out &&
                        (job.status === 'open' || job.status === 'closed') &&
                        Date.parse(todayAtt.clock_out) <= Date.now() + 60_000 && // ✏️ 사용자 요청 2026-12-12: 담당자가 미리 넣은 앞으로의 퇴근 시각이면 안 보임 (근무자가 누른 게 아님)
                        Date.now() - Date.parse(todayAtt.clock_out) < UNDO_OUT_MIN * 60_000 &&
                        !endedByAdmin(todayAtt.note) && ( // ✏️ 사용자 요청 2026-12-13: 담당자가 끝낸 기록(귀가 조치 · 먼저 귀가 대신 기록)이면 안 보임
                          <UndoClockOut attendanceId={todayAtt.id} outAt={todayAtt.clock_out} serverNow={Date.now()} />
                        )}
                      {/* ✏️ 근무는 끝났는데 서명 안 한 서류가 남음: 완료 요약은 그대로 두고 바로 아래 한 줄 (근무 전 안내가 완료 화면을 가리지 않게 · 정기 개선 2026-11-26 21:35) */}
                      {docsLeft > 0 && (
                        <Link
                          id={signAnchorJob === job.id ? 'sign-docs' : undefined}
                          href={`/docs/${jobDocs[0].id}`}
                          className="flex scroll-mt-24 animate-pop items-center gap-2 rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700 transition [animation-duration:250ms] active:scale-[0.98]"
                          data-sign-left="done"
                        >
                          {/* ✏️ 정기 개선 2026-12-06 20:35: data-lg-wrap (글자 크게 보기에서 두 줄까지) */}
                          <span className="min-w-0 flex-1 truncate font-semibold" data-lg-wrap>근무 끝 · 서명할 서류 {docsLeft}건</span>
                          <span className="shrink-0 font-bold whitespace-nowrap">서명 ›</span>
                        </Link>
                      )}
                      {/* ✏️ 정기 개선 2026-12-26 00:35 (새로 추가): 담당자가 서명을 요청했으면 '담당자가 서명을 기다려요 · HH:MM' (근무 끝 줄과 같은 빨강) */}
                      {docsLeft > 0 && signAskLine(job.id, 'rose')}
                      {/* ✏️ 정기 개선 2026-12-08 20:35: 오늘 남은 근무가 없으면 '다음 근무' 한 줄 (언제·몇 시 / 어느 회사·어느 공고 — 아래 '예정된 근무' 카드가 있으면 누르면 그 카드로)
                          · 다음 근무도 지원 결과 기다리는 것도 없으면 '다음 근무는 아직 없어요 · 알바 보기' · 0.25초 올라옴 (움직임 줄이기면 없음) · 예전: 이 줄 없음 */}
                      {!todayLeft(a) &&
                        (nextWork ? (
                          (() => {
                            const n = nextWork
                            const inList = n.a.job.start_date > today
                            const cp = companyParts(n.a.job.company?.company_name ?? '')
                            const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
                            const body = (
                              <>
                                <Icon name="calendar" className="shrink-0 text-brand-600" />
                                <span className="min-w-0 flex-1">
                                  <b className="block truncate font-semibold text-ink tabular-nums" data-done-next-when>
                                    다음 근무 · {n.d === tomorrow ? '내일' : fmtDate(n.d)} {n.start}
                                  </b>
                                  <span className="block truncate text-xs text-mute" data-done-next-what>
                                    {n.a.id === a.id ? (
                                      `이어서 · ${n.a.job.title}`
                                    ) : (
                                      <>
                                        {cp.core && (
                                          <span className="font-semibold text-sub" data-done-next-co={cp.core.trim()}>
                                            {cp.pre && <span className={legal}>{cp.pre}</span>}
                                            {cp.core}
                                            {cp.post && <span className={legal}>{cp.post}</span>}
                                          </span>
                                        )}
                                        {cp.core ? ` · ${n.a.job.title}` : n.a.job.title}
                                      </>
                                    )}
                                  </span>
                                </span>
                                {inList && (
                                  <span aria-hidden className="shrink-0 text-mute">
                                    ›
                                  </span>
                                )}
                              </>
                            )
                            const cls = 'flex animate-rise items-center gap-2.5 rounded-xl bg-bg px-3.5 py-2.5 text-left text-sm [animation-duration:250ms] motion-reduce:animate-none'
                            return inList ? (
                              <a href={`#work-${n.a.id}`} className={`${cls} transition active:scale-[0.98]`} data-done-next={n.a.id}>
                                {body}
                              </a>
                            ) : (
                              <div className={cls} data-done-next={n.a.id}>
                                {body}
                              </div>
                            )
                          })()
                        ) : waiting.length === 0 ? (
                          <Link
                            href={pro ? '/pro' : '/'}
                            className="flex animate-rise items-center justify-between gap-2 rounded-xl px-3.5 py-1.5 text-sm [animation-duration:250ms] motion-reduce:animate-none"
                            data-done-next="none"
                          >
                            <span className="min-w-0 truncate text-mute">다음 근무는 아직 없어요</span>
                            <span className="shrink-0 font-semibold whitespace-nowrap text-brand-600">{pro ? '의뢰 보기 →' : '알바 보기 →'}</span>
                          </Link>
                        ) : null)}
                      {/* 예정보다 일찍 끝났으면: 근로조건대로 시간 인정 요청 (담당자 승인 → 정산에 그대로) */}
                      {!todayAtt.paid &&
                        (() => {
                          const end = scheduledEnd(todayShift(job, todayAtt), todayAtt.work_date)
                          const out = new Date(todayAtt.adj_out ?? todayAtt.clock_out)
                          const sent = fixSent(job.id)
                          const early = out.getTime() < end.getTime() - 60_000
                          const ans = sent ? null : fullAnswer(job.id)
                          // 담당자가 답했으면 결과 한 줄 (인정: 기록이 정말 바뀌었을 때만 초록 · 실제대로: 아직 일찍 끝난 채일 때 회색 + 문의)
                          // (답한 뒤 담당자가 기록을 다시 고쳤으면 결과 대신 전처럼 요청 칸)
                          const answer = ans && (ans.ok ? !early : early) ? ans : null
                          if (answer)
                            return answer.ok ? (
                              <p className="animate-pop rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm font-semibold text-emerald-800" role="status" data-full-time-answer="ok">
                                {/* 휴대폰 한 줄에 들어가게 짧게 */}
                                ✓ {answer.time ? `${answer.time}까지 ` : ''}시간 인정됐어요
                              </p>
                            ) : (
                              <p className="flex items-center justify-between gap-2 rounded-xl bg-bg px-3.5 py-2.5 text-sm text-sub" data-full-time-answer="no">
                                <span className="min-w-0">실제 종료 시각대로 계산해요</span>
                                <Link href={`/me/chat?co=${job.company_id}`} className="shrink-0 font-semibold whitespace-nowrap text-brand-700">
                                  문의 →
                                </Link>
                              </p>
                            )
                          return early || sent?.full ? (
                            <FullTimeRequest attendanceId={todayAtt.id} endText={kstTime(end)} outText={kstTime(out)} sent={sent?.full ? sent.at : null} />
                          ) : null
                        })()}
                      {!todayAtt.paid && (
                        <FixRequest
                          attendanceId={todayAtt.id}
                          workDate={todayAtt.work_date}
                          inAt={todayAtt.adj_in ?? todayAtt.clock_in}
                          outAt={(todayAtt.adj_out ?? todayAtt.clock_out)!}
                          inText={kstTime(todayAtt.adj_in ?? todayAtt.clock_in)}
                          outText={kstTime(todayAtt.adj_out ?? todayAtt.clock_out)}
                          sent={fixSent(job.id)?.full ? null : fixSent(job.id)}
                          // ✏️ 정기 개선 2026-12-16 14:35: 현장에서 많이 먼 곳에서 누른 기록이면 정정 요청을 먼저 권함 (예전: 없음)
                          far={farPunch(todayAtt, job)}
                        />
                      )}
                    </div>
                  ) : !arriveSent.has(job.id) && Date.now() >= scheduledEnd(todayShift(job), today).getTime() ? (
                    // 근무 시간이 다 지났는데 출근 기록이 없음: 큰 '근무 시작' 대신 안내 + 담당자에게 알리기
                    // (끝난 뒤에 근무 시작을 누르면 금액이 0인 기록이 생김) · 정말 지금 시작해야 하면 접힌 칸에서
                    <div className="space-y-2 rounded-xl bg-bg px-4 py-3" data-shift-over>
                      <p className="font-bold">오늘 근무 시간이 지났어요</p>
                      <p className="text-sm text-sub">
                        {hhmm(todayShift(job).start_time)}~{hhmm(todayShift(job).end_time)} · 출근 기록이 없어요
                      </p>
                      <Link
                        href={`/me/chat?co=${job.company_id}&ask=missed`}
                        className="flex items-center justify-center gap-1.5 rounded-xl bg-white py-2.5 text-sm font-bold text-brand-700 ring-1 ring-line transition active:scale-[0.98]"
                        data-shift-over-ask
                      >
                        출근했다면 담당자에게 알리기 →
                      </Link>
                      {docsLeft > 0 && (
                        // 출근했는데 기록만 빠졌다면 서류도 필요 (작게 · 큰 '서명하면 시작' 안내는 시간이 지나 맞지 않음)
                        <Link href={`/docs/${jobDocs[0].id}`} className="tap block text-sm font-semibold text-amber-700" data-shift-over-sign>
                          서명할 서류 {docsLeft}건 ›
                        </Link>
                      )}
                      <details className="text-sm">
                        <summary className="cursor-pointer py-1 font-semibold text-sub">지금 근무를 시작해야 하나요?</summary>
                        <div className="mt-2">
                          <ClockPanel jobId={job.id} open={null} useLocation={job.lat != null} gpsRequired={job.gps_required} askedAt={arriveSent.get(job.id)} askSeen={seenOf(job.company_id, arriveMeta.get(job.id))} routeHref={map?.route ?? null} /* ✏️ 정기 개선 2026-12-16 02:35: 위치에 막혔을 때 '길찾기 ›' */ />
                        </div>
                      </details>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {/* ✏️ 정기 개선 2026-12-16 18:35 (새로 추가): 다른 근무를 아직 종료하지 않았으면 '근무 시작'을 눌러도 막히니 (서버: '아직 종료하지 않은 근무가 있습니다') 미리 한 줄
                          · 다른 회사면 그 회사 짧은 이름 (법인 표시는 1px) · 공고 · 시작 시각 · 누르면 위 근무 중 카드로 (테두리 한 번)
                          · 이 근무 시작 시각이 지났으면 빨간 톤 · 0.25초 톡 (움직임 줄이기면 없음) · 예전: 없음 (누르면 오류 글만) */}
                      {otherOpen &&
                        (() => {
                          const oj = otherApp?.job ?? null
                          const cp = companyParts(oj?.company?.company_name ?? '')
                          const showCo = !!oj && oj.company_id !== job.company_id && !!cp.core
                          const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
                          const inAt = otherOpen.adj_in ?? otherOpen.clock_in
                          const late = Date.now() >= kstAt(today, todayShift(job).start_time).getTime()
                          return (
                            <a
                              href={otherApp ? `#today-${otherApp.id}` : '#today-work'}
                              className={`flex animate-pop items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm ring-1 transition [animation-duration:250ms] active:scale-[0.98] motion-reduce:animate-none ${late ? 'bg-rose-50 ring-rose-200' : 'bg-amber-50 ring-amber-200'}`}
                              data-other-open={late ? 'late' : 'soon'}
                            >
                              <span className="relative mt-1.5 flex size-2.5 shrink-0" aria-hidden>
                                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" />
                                <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <b className={`block font-semibold ${late ? 'text-rose-800' : 'text-amber-900'}`}>다른 근무가 아직 진행 중이에요</b>
                                <span className="block truncate text-xs text-sub" data-other-open-what>
                                  {showCo && (
                                    <span className="font-semibold text-ink" data-other-open-co={cp.core.trim()}>
                                      {cp.pre && <span className={legal}>{cp.pre}</span>}
                                      {cp.core}
                                      {cp.post && <span className={legal}>{cp.post}</span>}
                                    </span>
                                  )}
                                  {showCo ? ' · ' : ''}
                                  {oj?.title ?? '근무'} · {otherOpen.work_date < today ? `${fmtDate(otherOpen.work_date)} ` : ''}
                                  {kstTime(inAt)} 시작
                                </span>
                                <span className={`mt-0.5 block text-xs font-bold ${late ? 'text-rose-700' : 'text-amber-800'}`}>먼저 그 근무를 종료해 주세요 ↑</span>
                              </span>
                            </a>
                          )
                        })()}
                      {/* 출근 확인을 요청해 두었으면 '근무 시작을 눌러 주세요' 안내는 빼고 (기다리는 중 안내만) */}
                      {!arriveSent.has(job.id) && <StartCountdown
                        startAt={kstAt(today, todayShift(job).start_time).toISOString()}
                        endAt={scheduledEnd(todayShift(job), today).toISOString()}
                        startText={hhmm(todayShift(job).start_time)}
                        serverNow={Date.now()}
                        confirmedAt={a.decided_at}
                      />}
                      <ClockPanel
                        jobId={job.id}
                        open={null}
                        useLocation={job.lat != null}
                        gpsRequired={job.gps_required}
                        askedAt={arriveSent.get(job.id)} askSeen={seenOf(job.company_id, arriveMeta.get(job.id))}
                        // ✏️ 정기 개선 2026-12-15 12:35 (새로 추가): 기다리는 상자의 'n분째' (서버 시각으로 처음 그림) + 10분 넘으면 위 연락처 줄로 가는 안내 (그 줄이 있을 때만)
                        askedIso={arriveMeta.get(job.id)?.iso ?? null}
                        serverNow={Date.now()}
                        waitHelp={job.manager_phone ? { href: `#contact-${job.id}`, who: '현장 담당' } : coContact.has(job.company_id) ? { href: `#contact-${job.id}`, who: '회사 담당' } : null}
                        startAt={kstAt(today, todayShift(job).start_time).toISOString()}
                        paidFrom={job.early_clamp ? hhmm(todayShift(job).start_time) : undefined}
                        // ✏️ 정기 개선 2026-12-16 02:35 (새로 추가): 현장 위치 확인에 '멀어서' 막혔을 때 거리 막대 옆 '길찾기 ›' (위 연락처 줄과 같은 링크)
                        routeHref={map?.route ?? null}
                      />
                    </div>
                  )}
                  {/* 출근 전이고 근무가 끝나기 전: 늦으면 담당자에게 알리기 */}
                  {!todayAtt && !open && !notChosen && new Date() < scheduledEnd(todayShift(job), today) && (
                    <LateNotice
                      jobId={job.id}
                      sent={lateSent.get(job.id) ?? null}
                      seen={seenOf(job.company_id, lateMeta.get(job.id))}
                      // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: kstAt(today, job.start_time))
                      startAt={dayStart(job, today).toISOString()}
                      started={Date.now() > dayStart(job, today).getTime()}
                      // 시작 뒤에 확정된 사람: 확정 알림이 '도착 시간 알리기'를 가리키므로 눈에 띄게
                      stress={!!a.decided_at && Date.parse(a.decided_at) > dayStart(job, today).getTime()}
                    />
                  )}
                  {/* ✏️ 사용자 요청 2026-12-13 (2) "첫날은 왔는데 둘째날에는 아파서 못온경우도": 출근 전 · 오늘이 내 근무일 → '아파서·다쳐서 오늘 못 가요' 접힌 칸 (새로 추가)
                      오늘을 근무일에서 빼고 담당자에게 알림 · 마지막 날이어도 됨 (이미 일한 날은 그대로) */}
                  {!todayAtt && !open && !notChosen && job.status !== 'cancelled' && job.start_date <= today && today <= job.end_date && (
                    <SickDay
                      appId={a.id}
                      ahead={(a.available_dates?.length ? a.available_dates : dateList(job.start_date, job.end_date)).filter((d) => d > today).sort()}
                      worked={atts.some((t) => t.job_id === job.id && t.work_date < today)}
                      today={today}
                      // ✏️ 정기 개선 2026-12-13 21:35 — 새로 추가: 오늘 다른 근무를 이미 아파서·다쳐서·사정으로 알렸으면 이 칸을 펼쳐 같은 까닭을 골라 둠 (누르는 건 근무자가)
                      //   where: 다른 회사면 그 회사 짧은 이름 · 같은 회사면 '다른 근무' · 예전: 이 값 없음 (늘 접힌 칸, 까닭 안 고름)
                      hint={
                        sickHint && sickHint.jobId !== job.id && sickAhead(a)
                          ? {
                              reason: sickHint.reason,
                              left: sickHint.left,
                              byAdmin: sickHint.byAdmin,
                              where: sickHint.companyId === job.company_id ? '' : companyParts(sickHint.company).core.trim(),
                            }
                          : undefined
                      }
                    />
                  )}
                </div>
              )
            })}
          </div>
        )}
        {/* ✏️ 정기 개선 2026-12-14 01:35 — 새로 추가: 오늘 아파서·다쳐서·사정으로 쉬거나 먼저 귀가했으면 내일 근무를 여기서 미리 (오늘 근무 카드 아래 · 출퇴근 버튼을 밀어내지 않게)
            시작 시각 · 회사 짧은 이름 · 공고 제목 (3건까지 · 줄을 누르면 공고) · '못 가요' → 공고의 '근무를 못 하게 됐어요' (여러 날이면 내일만 빼는 칸 · 위 '내일 올 수 있나요?'와 같은 곳)
            · 0.25초 올라옴, 움직임 줄이기면 없음 · 내 확정 근무만 */}
        {sickTomorrow.length > 0 && (
          <div className="mt-3 animate-rise space-y-1 rounded-xl bg-white px-4 py-3 ring-1 ring-sky-200 [animation-duration:250ms] motion-reduce:animate-none" data-sick-tomorrow={sickTomorrow.length}>
            <p className="flex items-center gap-1.5 text-sm font-bold text-sky-900">
              <span aria-hidden>🗓</span>
              내일 근무도 있어요
              {sickTomorrow.length > 1 && <span className="font-semibold text-sky-700 tabular-nums">· {sickTomorrow.length}건</span>}
            </p>
            <ul className="divide-y divide-line">
              {sickTomorrow.slice(0, 3).map(({ a, start }) => (
                <li key={a.id} className="flex items-center gap-2 py-1" data-sick-tomorrow-job={a.job_id}>
                  <Link href={`/jobs/${a.job_id}`} className="min-w-0 flex-1 truncate py-1.5 text-sm text-sub active:opacity-60">
                    <b className="font-semibold text-ink tabular-nums">{start}</b> · <b className="font-semibold text-ink">{companyParts(a.job.company?.company_name ?? '').core.trim()}</b> · {a.job.title}
                  </Link>
                  <Link
                    href={cantHref(a.job_id, a.job, a.available_dates, tomorrow, today)}
                    className="btn-gray btn-sm min-h-10 shrink-0 px-3 whitespace-nowrap transition active:scale-95 motion-reduce:transition-none"
                    data-sick-tomorrow-cant
                  >
                    못 가요
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-xs text-mute">내일도 어려우면 오늘 미리 알려 주세요. 담당자가 대신할 사람을 구할 수 있어요.</p>
          </div>
        )}
      </section>
      {todayApps.length > 0 && profileNags}
      {/* 근무 날: 출퇴근 버튼(오늘의 근무)과 할 일 다음에 레벨 카드·이번 주 등 (버튼이 첫 화면에 보이게) */}
      {todayApps.length > 0 && extras}

      {restUpcoming.length > 0 && (
        <section>
          {/* ✏️ 정기 개선 2026-12-17 10:35: 제목 옆에 몇 건 · 회사 몇 곳인지 (회사가 두 곳 이상일 때만 '회사 n곳') · 예전: <h2 className="section-title">예정된 근무</h2> */}
          <h2 className="section-title">
            예정된 근무{' '}
            <span className="text-sm font-semibold text-mute" data-up-count={restUpcoming.length}>
              · {restUpcoming.length}건{upCos.length > 1 && ` · 회사 ${upCos.length}곳`}
            </span>
          </h2>
          {/* ✏️ 정기 개선 2026-12-17 10:35: 예정 근무 3건 이상 · 회사 두 곳 이상이면 회사 칩으로 골라 보기 (UpcomingCoFilter) · 아니면 예전 목록 그대로 */}
          {((list: React.ReactNode) =>
            upCoChips ? (
              <UpcomingCoFilter cos={upCos} total={restUpcoming.length}>
                {list}
              </UpcomingCoFilter>
            ) : (
              list
            ))(
          <div className="stagger space-y-2">
            {restUpcoming.map((a) => (
              <div
                key={a.id}
                id={`work-${a.id}`}
                className="card scroll-mt-20 py-4 target:ring-2 target:ring-brand-300"
                data-up-co={a.job.company_id || undefined} // ✏️ 정기 개선 2026-12-17 10:35: 회사 칩으로 거를 때 쓰는 회사 표시 (새로 추가)
                data-target-land // ✏️ 정기 개선 2026-12-06 05:35: '이번 주' 칸을 눌러 내려오면 테두리가 짧게 한 번 퍼짐 (예전: 이 속성 없음 · 나머지 그대로)
              >
              <div className="flex items-center gap-3">
                <Link href={`/jobs/${a.job_id}`} className="min-w-0 flex-1">
                  {/* ✏️ 정기 개선 2026-12-22 23:35: 역할 공고면 제목 뒤에 역할 칩 (역할 없는 공고는 그대로)
                      예전: <p className="font-bold">{a.job.title}</p> */}
                  <p className="font-bold">{a.job.title}{roleOf(a.job) && <>{' '}<RoleChip job={a.job} /></>}</p>
                  <CompanyName job={a.job} />
                  <p className="text-sm text-sub">
                    {fmtDateRange(a.job.start_date, a.job.end_date)} {scheduleText(a.job)}
                    {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 시간이 다르면 작은 칩 (새로 추가) */}
                    <DayTimesMark job={a.job} className="ml-1" />
                  </p>
                  {/* ✏️ 정기 개선 2026-12-27 12:35 — 새로 추가: 모든 날 일하는 여러 날 근무인데 첫날 시간이 기본과 다르면 '⏰ 첫날 12/28(월) 19:00 ~ 22:00' (0.25초 톡 · 움직임 줄이기면 그냥 보임)
                      근무 가능한 날을 골랐으면 아래 날짜 칩 안에 시간이 보이므로 이 줄은 없음 · 첫날이 기본 시간이면 없음 */}
                  {!a.available_dates && myDayTimes(a)[firstDay(a)] && (
                    <p
                      className="mt-0.5 animate-pop text-xs font-semibold text-brand-700 tabular-nums [animation-duration:250ms] motion-reduce:animate-none"
                      data-up-first-time={firstDay(a)}
                    >
                      ⏰ 첫날 {fmtDate(firstDay(a))} {myDayTimes(a)[firstDay(a)].full}
                    </p>
                  )}
                  {/* ✏️ 정기 개선 2026-12-17 10:35: '내 근무일'을 날짜 칩으로 (위 '다음 근무' 카드와 같은 모양)
                      예전: {a.available_dates && <p className="mt-0.5 text-xs font-semibold text-brand-700"><Icon name="calendar" /> 내 근무일 {a.available_dates.map(fmtDate).join(' · ')}</p>} */}
                  {/* ✏️ 정기 개선 2026-12-27 12:35: times 더함 — 기본 시간과 다른 내 근무일은 칩 안에 그날 시간 (예전: <MyDays days={a.available_dates} today={today} />) */}
                  {a.available_dates && <MyDays days={a.available_dates} today={today} times={myDayTimes(a)} />}
                  {upcomingExtras(a)}
                </Link>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  {/* ✏️ 정기 개선 2026-12-07 20:35: 며칠 남았는지 ('내일'은 진하게 · 그 뒤는 D-n 옅게 — 위 '다음 근무' 큰 카드와 같은 말) · 예전: '확정' 배지만 */}
                  <span
                    className={`badge whitespace-nowrap ${firstDay(a) === tomorrow ? 'bg-brand-600 text-white' : 'bg-bg text-sub ring-1 ring-line'}`}
                    data-up-dday={dLabel(firstDay(a))}
                  >
                    {dLabel(firstDay(a))}
                  </span>
                  <span className={`badge ${APP_STATUS.approved.cls}`}>확정</span>
                  {/* 휴대폰 달력에 넣기 (.ics) */}
                  <CalendarLink href={`/me/calendar/${a.id}`} />
                </div>
              </div>
              {changeNote(a)}
              {latestAnnounce.has(a.job_id) && noticeBox(latestAnnounce.get(a.job_id)!, a.job.company_id, '📢 담당자 공지', 'line-clamp-2')}
              {/* ✏️ 정기 개선 2026-12-24 17:35 — 새로 추가: 내일 근무면 '집결 · 챙길 것 체크' (위 tomorrowPrep · 모레부터는 아무것도 안 그림) */}
              {tomorrowPrep(a)}
              {comingRow(a)}
              </div>
            ))}
          </div>
          )}
          {/* ✏️ 정기 개선 2026-12-19 04:35 — 새로 추가: 확정 근무 두 건 이상이면 한 번에 달력에 넣기 (여러 회사 근무도 한 파일 · 위 카드의 '달력에 넣기'는 그대로)
              누르면 '✓ n일 달력 여는 중' + 같이 들어가는 근무 칸도 위에서부터 차례로 '✓ 같이 넣는 중' (0.25초 톡 · 움직임 줄이기면 톡 없음) */}
          {calAll.length >= 2 && (
            <CalendarLink
              href="/me/calendar/all"
              covers={calAll.map((x) => x.app.id)}
              className="tap mt-2 flex w-full min-w-0 flex-wrap items-center justify-center gap-x-1 gap-y-0.5 rounded-2xl border border-dashed border-line bg-white px-3 py-2.5 text-[13px] font-semibold"
              label={
                <>
                  <Icon name="calendar" />
                  <span className="whitespace-nowrap text-ink">
                    근무 <b className="text-brand-700">{calAllDays}</b>일 모두 달력에 넣기
                  </span>
                  {calAllCos > 1 && (
                    <>
                      {' '}
                      <span className="font-medium whitespace-nowrap text-mute">· 회사 {calAllCos}곳</span>
                    </>
                  )}
                </>
              }
              onLabel={
                <>
                  <Icon name="check" /> {calAllDays}일 달력 여는 중
                </>
              }
              data-cal-all={String(calAllDays)}
              data-cal-all-cos={String(calAllCos)}
            />
          )}
        </section>
      )}

      {!waitingFirst && waitingSection}

      {history.length > 0 && (
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-[17px] font-bold">근무 내역 · 급여</h2>
            <Link href="/me/history" className="tap text-sm font-semibold text-brand-600">
              지난 근무 전체 →
            </Link>
          </div>
          {/* ✏️ 정기 개선 2026-12-11 21:35: 입금 대기 요약 (회사별 · 정산일 지남 먼저) — 새로 추가 */}
          <OwedSummary rows={owedRows} today={today} filterable={owedFilterable} />
          <div className="stagger space-y-2">
            {/* ✏️ 정기 개선 2026-12-27 21:35: rows 더 꺼냄 — 마지막 근무일('평소보다 n일 늦어요' 기준) (예전: ({ job, s, live, liveOver, paid })) */}
            {history.slice(0, 3).map(({ job, rows, s, live, liveOver, paid }) => {
              // 첫날 근무 중: 오른쪽에 '오늘 근무 중 / 끝나면 계산돼요' 한 번만 (왼쪽에 같은 말 반복 안 함)
              const firstLive = live > 0 && s.days === 0
              // ✏️ 정기 개선 2026-12-27 21:35 (새로 추가): 이 공고 마지막 근무일 (내 출근 기록 중 가장 늦은 날)
              const lastDay = rows.reduce((m, r) => (r.work_date > m ? r.work_date : m), '')
              const miss = s.incomplete - live
              return (
              <div key={job.id} className="card space-y-3" data-history-job={job.id}>
                <div className="flex items-start justify-between gap-3">
                  {/* 제목·회사·날짜 줄 어디를 눌러도 공고로 (이용 기록: 회사·날짜 줄을 여러 번 누름) — 제목 링크가 왼쪽 칸 전체를 덮음 */}
                  <div className="relative min-w-0" data-history-info>
                    {/* 제목을 누르면 공고 ('지난 근무' 화면과 같게 — 이용 기록: 제목을 눌러도 반응이 없어 여러 번 누름) */}
                    <Link href={`/jobs/${job.id}`} className="block font-bold transition-opacity after:absolute after:inset-0 after:content-[''] active:opacity-60" data-history-title>
                      {job.title}
                      {/* ✏️ 정기 개선 2026-12-22 23:35 — 새로 추가: 역할 공고면 제목 뒤에 역할 칩 (어느 역할로 일했는지 · 역할 없는 공고는 아무것도 안 그림) */}
                      {roleOf(job) && <>{' '}<RoleChip job={job} /></>}
                      <span aria-hidden className="whitespace-nowrap text-sm font-semibold text-mute">{'\u00a0'}›</span>
                    </Link>
                    <CompanyName job={job} />
                    {(!firstLive || miss > 0) && (
                      <p className="text-sm text-sub">
                        {/* 첫날 근무 중이면 '0일 · 0분' 없이 (오른쪽에 '오늘 근무 중') */}
                        {!firstLive && `${s.days}일 · ${minutesText(s.paidMin)}`}
                        {live > 0 && !firstLive && (
                          <span className={`font-semibold ${liveOver ? 'text-amber-600' : 'text-emerald-600'}`} data-live-shift data-live-over={liveOver ? '' : undefined}>
                            {' · '}
                            {liveOver ? '오늘 종료 전' : '오늘 근무 중'}
                          </span>
                        )}
                        {miss > 0 && <span className="text-amber-600">{firstLive ? '' : ' · '}종료 기록 없음 {miss}일</span>}
                      </p>
                    )}
                    {/* 언제 들어오는지 (정산 예정 · D-n / 지났으면 바로 문의) — 지난 근무와 같은 한 줄 */}
                    {/* ✏️ 정기 개선 2026-12-27 17:35: typical 더함 — 정산일 안내가 없으면 '이 회사는 보통 근무 n일 뒤 입금해요' (예전: typical 없음) */}
                    {/* ✏️ 정기 개선 2026-12-27 21:35: last·waitAsked 더함 — 정산일 안내 없이 평소보다 3일 넘게 늦으면 '평소보다 n일 늦어요 · 물어보기' (예전: last·waitAsked 없음) */}
                    {!paid && !firstLive && pd && <PaydayLine jobId={job.id} companyId={job.company_id} label={pd.label(job)} due={pd.due(job)} asked={pd.asked(job)} today={today} typical={typicalBy.get(job.company_id ?? '') ?? null} last={lastDay || null} waitAsked={lastDay ? pd.askedSince(job, lastDay) : false} />}
                  </div>
                  <div className="shrink-0 text-right">
                    {firstLive ? (
                      // 첫날 근무 중: 0원 대신 (퇴근하면 계산됨)
                      <>
                        <p className={`text-base font-extrabold whitespace-nowrap ${liveOver ? 'text-amber-600' : 'text-emerald-600'}`} data-live-shift data-live-over={liveOver ? '' : undefined}>
                          {liveOver ? '근무 종료 전' : '오늘 근무 중'}
                        </p>
                        <p className="text-xs whitespace-nowrap text-mute">{liveOver ? '종료를 눌러야 계산돼요' : '끝나면 계산돼요'}</p>
                      </>
                    ) : (
                      <>
                        <p className="text-lg font-extrabold whitespace-nowrap">{won(s.net)}</p>
                        {paid ? (
                          // 지급 끝: 체크가 그려지며 초록 (들어왔다는 걸 한눈에)
                          <p className="flex items-center justify-end gap-0.5 text-xs font-bold whitespace-nowrap text-emerald-700" data-paid-done>
                            <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                              <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw" />
                            </svg>
                            지급완료
                          </p>
                        ) : (
                          <p className="text-xs whitespace-nowrap text-mute">실수령 예상</p>
                        )}
                      </>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {/* 첫 근무가 아직 진행 중이면 명세서·확인서는 끝난 뒤에 (0원 명세서 막기) */}
                  {!(live > 0 && s.days === 0) && (
                    <>
                      <Link href={`/print/payslip/${job.id}/${user.id}`} className="btn-soft btn-sm">
                        {job.tax_type === 'business' || job.tax_type === 'other' ? '지급명세서' : '임금명세서'}
                      </Link>
                      <Link href={`/print/cert/${job.id}/${user.id}`} className="btn-gray btn-sm">
                        근무확인서
                      </Link>
                    </>
                  )}
                  {docOpen(job.id)
                    ? docs
                        .filter((d) => d.job_id === job.id && d.status === 'signed')
                        .map((d) => (
                          <Link key={d.id} href={`/docs/${d.id}`} className="btn-gray btn-sm">
                            {d.title}
                          </Link>
                        ))
                    : docs.some((d) => d.job_id === job.id && d.status === 'signed') && (
                        <Link href={docInquiryHref(job.id)} className="btn-gray btn-sm text-mute">
                          🔒 서류는 관리자 문의
                        </Link>
                      )}
                </div>
              </div>
              )
            })}
          </div>
        </section>
      )}

      {docs.some((d) => d.status === 'signed') && (
        // ✏️ 정기 개선 2026-12-08 17:35: id·data-my-docs (회사 칩으로 고를 때 기준 · 예전: <section>)
        <section id="my-docs" className="scroll-mt-20" data-my-docs>
          <h2 className="section-title">서명한 서류</h2>
          {/* ✏️ 정기 개선 2026-12-06 02:36: 서명한 달이 두 달 이상이면 서명한 달별로 묶어 접고 펴기 (아래 data-my-doc-months · 관리자 '서류' 메뉴와 같은 모양)
              한 줄 모양·글자는 그대로 · 한 달뿐이면 예전 그대로 (예전: 달 구분 없이 최근 4건 + 더 보기) */}
          {(() => {
            // ✏️ 정기 개선 2026-12-08 17:35: 서명한 서류가 두 곳 이상 회사 것이면 제목 아래 '전체 n · 회사 n' 칩 → 고른 회사 서류만 (새로 추가)
            //   내 서류 안에서만 고름 (?docs=회사 — 내 서류에 없는 회사 번호면 그냥 전체) · 한 회사뿐이면 칩 없이 예전 그대로
            //   예전: const signed = docs.filter((d) => d.status === 'signed') — 언제나 전체
            const signedAll = docs.filter((d) => d.status === 'signed')
            const docCoOf = (d: (typeof signedAll)[number]) => jobsById.get(d.job_id)?.company_id ?? ''
            const docCos = new Map<string, { id: string; name: string; n: number }>()
            for (const d of signedAll) {
              const id = docCoOf(d)
              const name = jobsById.get(d.job_id)?.company?.company_name
              if (!id || !name) continue
              docCos.set(id, { id, name, n: (docCos.get(id)?.n ?? 0) + 1 })
            }
            const docCoList = [...docCos.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name, 'ko'))
            const docCo = docCoList.length > 1 && typeof sp.docs === 'string' && docCos.has(sp.docs) ? sp.docs : ''
            const signed = docCo ? signedAll.filter((d) => docCoOf(d) === docCo) : signedAll
            const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
            // ✏️ 정기 개선 2026-12-08 17:35: 줄 아래 '회사 · 공고'에서 회사는 부르는 이름만 (법인 표시는 1px 안쪽 — 읽어 주기·복사는 전체 이름) → 공고 이름이 덜 잘림
            //   회사 칩으로 한 회사를 골랐으면 회사 이름 없이 공고 이름만 · 예전: {docJobLine(d.job_id)} ('주식회사 테스트 · 공고 이름')
            const docLine = (jobId: string) => {
              const j = jobsById.get(jobId)
              const name = j?.company?.company_name
              if (!name || docCo) return j?.title ?? docJobLine(jobId)
              const cp = companyParts(name)
              return (
                <>
                  <span data-my-doc-co={cp.core.trim()}>
                    {cp.pre && <span className={legal}>{cp.pre}</span>}
                    {cp.core}
                    {cp.post && <span className={legal}>{cp.post}</span>}
                  </span>
                  {j?.title ? ` · ${j.title}` : ''}
                </>
              )
            }
            const docRow = (d: (typeof signed)[number]) => (
              <Link key={d.id} href={docOpen(d.job_id) ? `/docs/${d.id}` : docInquiryHref(d.job_id)} className="flex items-center justify-between gap-3 py-3 text-sm" data-my-doc-row={docCoOf(d) || undefined}>
                <span className="min-w-0">
                  <b className={`block ${docOpen(d.job_id) ? '' : 'text-mute'}`}>{d.title}</b>
                  <span className="block truncate text-xs text-mute">{docLine(d.job_id)}</span>
                </span>
                {docOpen(d.job_id) ? (
                  docChanged(d) ? (
                    // 서명 뒤 일정이 바뀐 서류: 열면 위에 바뀐 내용이 보임
                    <span className="shrink-0 text-xs font-semibold whitespace-nowrap text-amber-700" data-my-doc-changed>
                      일정 바뀜 →
                    </span>
                  ) : (
                    <span className="shrink-0 whitespace-nowrap text-mute">보기 →</span>
                  )
                ) : (
                  <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-mute">🔒 관리자 문의</span>
                )}
              </Link>
            )
            // ✏️ 정기 개선 2026-12-08 17:35: 회사 칩 줄 (새로 추가 · 두 곳 이상일 때만) — 지난 근무의 회사 칩과 같은 모양을 조금 작게
            //   누르면 이 화면 그대로(위치 유지) 고른 회사 서류만 · 고른 칩은 0.2초 톡 · 바뀐 목록은 0.25초 살짝 올라오며 나타남 (움직임 줄이기면 없음)
            //   고른 칩이 줄 밖에 있으면 보이는 곳까지 밀어 줌 (ChipInView) · 누른 뒤 불러오는 동안 숫자 자리에 작은 동그라미 (PendingCount)
            const chips =
              docCoList.length > 1 ? (
                <nav aria-label="회사별 서류 보기" className="fade-x -mx-4 mb-2 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" data-my-doc-cos>
                  <ChipInView active={docCo} />
                  {[{ id: '', name: '전체', n: signedAll.length }, ...docCoList].map((c) => {
                    const on = c.id === docCo
                    const cp = companyParts(c.name)
                    return (
                      <Link
                        key={c.id || 'all'}
                        href={c.id ? `/me?docs=${c.id}` : '/me'}
                        replace
                        scroll={false}
                        aria-current={on ? 'true' : undefined}
                        title={c.id ? c.name : undefined}
                        className={`flex max-w-[60vw] shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-bold whitespace-nowrap ring-1 transition active:scale-95 ${on ? 'bg-ink text-white ring-ink' : 'bg-white text-sub ring-line'} ${on && docCo ? 'animate-pop [animation-duration:200ms] motion-reduce:animate-none' : ''}`}
                        data-my-doc-co-chip={c.id || 'all'}
                      >
                        <span className="min-w-0 truncate">
                          {c.id && cp.pre && <span className={legal}>{cp.pre}</span>}
                          {c.id ? cp.core : c.name}
                          {c.id && cp.post && <span className={legal}>{cp.post}</span>}
                        </span>
                        <PendingCount n={c.n} className={on ? 'text-white/80' : 'text-mute'} />
                      </Link>
                    )
                  })}
                </nav>
              ) : null
            const wrap = (list: React.ReactNode) => (
              <>
                {chips}
                {docCo ? (
                  <div key={docCo} className="animate-rise [animation-duration:250ms] motion-reduce:animate-none" data-my-doc-picked={docCo}>
                    {list}
                  </div>
                ) : (
                  list
                )}
              </>
            )
            // 서명한 달 (한국 시각 · 서명 시각이 없는 서류가 하나라도 있으면 예전 목록 그대로)
            const byMonth = new Map<string, typeof signed>()
            for (const d of signed) if (d.signed_at) byMonth.set(kstDate(d.signed_at).slice(0, 7), [...(byMonth.get(kstDate(d.signed_at).slice(0, 7)) ?? []), d])
            const months = [...byMonth.entries()].sort((a, b) => b[0].localeCompare(a[0]))
            if (months.length <= 1 || signed.some((d) => !d.signed_at))
              // ✏️ 정기 개선 2026-12-08 17:35: return wrap(…) — 위 회사 칩 줄을 목록 위에 (예전: return ( … ))
              return wrap(
                // 행사마다 쌓이므로 최근 4건만 펼쳐 두고 나머지는 더 보기
                <ShowMore limit={4} className="card divide-y divide-line py-1" restClassName="divide-y divide-line border-t border-line" items={signed.map(docRow)} />
              )
            const thisMonth = kstDate().slice(0, 7)
            return wrap(
              <div className="space-y-3" data-my-doc-months>
                {months.map(([ym, list], i) => {
                  const firms = new Set(list.map((d) => jobsById.get(d.job_id)?.company_id).filter(Boolean)).size
                  const changed = list.filter((d) => docOpen(d.job_id) && docChanged(d)).length
                  return (
                    // 달마다 접고 펴기: 접으면 '2026년 11월 · 서류 n건 · 회사 n곳 · 일정 바뀜 n건' 한 줄만
                    //   펼쳐 두는 달: 가장 최근 달 · 서명 뒤 일정이 바뀐 서류가 있는 달 (확인할 서류가 접혀 숨지 않게)
                    <details key={ym} open={i === 0 || changed > 0} className="group/month" data-my-doc-month={ym}>
                      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-1 py-1.5 transition-colors duration-200 select-none before:hidden active:bg-bg [&::-webkit-details-marker]:hidden">
                        {/* 펴면 화살표가 0.2초 돌아감 (움직임 줄이기면 바로) */}
                        <svg viewBox="0 0 24 24" className="size-4 shrink-0 -rotate-90 text-mute transition-transform duration-200 group-open/month:rotate-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                        <div className="min-w-0 flex-1">
                          <h3 className="flex items-center gap-1.5 text-[15px] font-bold">
                            {monthLabel(ym)}
                            {ym === thisMonth && <span className="badge bg-brand-50 text-brand-700">이번 달</span>}
                          </h3>
                          {/* 서류 수 · 여러 회사면 몇 곳 · 서명 뒤 일정이 바뀐 서류(주황) */}
                          <p className="text-xs text-sub tabular-nums" data-my-doc-month-sum>
                            <span className="whitespace-nowrap">서류 {list.length}건</span>
                            {firms > 1 && (
                              <span className="whitespace-nowrap" data-my-doc-month-firms={firms}>
                                {' '}
                                · 회사 {firms}곳
                              </span>
                            )}
                            {changed > 0 && (
                              <span className="font-semibold whitespace-nowrap text-amber-700" data-my-doc-month-changed={changed}>
                                {' '}
                                · 일정 바뀜 {changed}건
                              </span>
                            )}
                          </p>
                        </div>
                      </summary>
                      {/* 펼치면 줄들이 0.2초 내려오며 나타남 (움직임 줄이기면 바로) · 달 안에서는 최근에 서명한 것부터 */}
                      <div className="card mt-2 divide-y divide-line py-1 animate-[slide-down_0.2s_ease-out_both]" data-my-doc-month-list>
                        {[...list].sort((a, b) => (b.signed_at ?? '').localeCompare(a.signed_at ?? '')).map(docRow)}
                      </div>
                    </details>
                  )
                })}
              </div>
            )
          })()}
        </section>
      )}
    </div>
  )
}
