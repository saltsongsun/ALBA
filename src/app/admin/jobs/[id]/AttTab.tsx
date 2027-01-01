import Icon from '@/components/Icon'
import Link from 'next/link'
// ✏️ 사용자 요청 2026-12-12: reopenAttendance 더함 (잘못 누른 근무 종료 → 다시 근무 중) · 예전: reopenAttendance 없음
import { addAttendance, answerShiftByAdmin, approveArrival, bulkAdjustTimes, bulkClockIn, bulkClockOut, bulkClockOutPicked, dismissWorker, confirmDay, decideFix, decideFullTimeAll, decideOvertime, deleteAttendance, nudgeWorkers, rateQuick, reopenAttendance, saveAttendance } from '@/app/actions/admin'
import { sickLeaveByAdmin } from '@/app/actions/admin' // ✏️ 사용자 요청 2026-12-13: 아파서·다쳐서 먼저 귀가 (담당자가 대신 기록)
import { INJURY_HELP, SICK_REASONS, sickOf } from '@/lib/signals' // ✏️ 사용자 요청 2026-12-13
import { sickDayByAdmin } from '@/app/actions/admin' // ✏️ 사용자 요청 2026-12-13 (2): 아파서·다쳐서 못 온 날 → 쉼으로
import { parseSickDay, SICK_DAY_ACTION, sickWord, type SickReason } from '@/lib/signals' // ✏️ 사용자 요청 2026-12-13 (2)

import { PositionInput, QuickRate } from '@/components/admin'
import AutoRefresh from '@/components/AutoRefresh'
import BulkAdjust from '@/components/BulkAdjust'
import Avatar from '@/components/Avatar'
import Empty from '@/components/Empty'
import { ContactButtons } from '@/components/Contact'
import { GroupContact } from '@/components/GroupContact'
import LiveNumber from '@/components/LiveNumber'
import RollCall from '@/components/RollCall'
import ShiftChange from '@/components/ShiftChange'
import { ConfirmSubmit, CopyButton, SubmitButton } from '@/components/ui'
import { allPages, db, must } from '@/lib/db'
import { companyParts } from '@/components/CompanyMark' // ✏️ 정기 개선 2026-12-23 20:35: 다른 회사 짧은 이름 (예전: 없음)
import { phoneFmt, smsHead, won } from '@/lib/format'
// ✏️ 정기 개선 2026-12-10 00:35: estimateDay 더함 (이날 근무 시간의 밤 시간·7시간 넘는지 · 만 18세 미만 안내) · 예전: calcDay, OT_ASK_MIN, scheduledEnd, shiftOf, workOver만
import { calcDay, estimateDay, OT_ASK_MIN, scheduledEnd, shiftOf, workOver } from '@/lib/pay'
import { hasDayTimes, jobDay } from '@/lib/pay' // ✏️ 정기 개선 2026-12-27 08:35: 이날 시간 (날짜마다 시간이 다른 공고 · 새로 추가)
import { dayTimesList, spanShort, spanText } from '@/lib/dayTimes' // ✏️ 정기 개선 2026-12-27 08:35: 날짜 칩 시간 · '이날 시간' 줄 (새로 추가)
import { DISMISS_NOTE, DISMISS_REASONS, FULL_TIME_MARK, isFullTimeAsk, parseArriveDistance, parseFix, parseLate, pendingFix, signalOf } from '@/lib/signals'
// ✏️ 정기 개선 2026-12-10 00:35: ageOn 더함 (만 18세 미만 안내) · 예전: ageOn 없음
import { ageOn, fmtDate, hhmm, kstAt, kstDate, kstTime, minutesText, toKstInput } from '@/lib/time'
import type { Attendance, Job, ShiftChange as Change } from '@/lib/types'
import type { AppRow, WorkerLite } from './page'
import { EMERGENCY_MEMO } from '@/lib/emergency'
import { staffByDay } from '@/lib/staffing'
import { headcountTbd } from '@/lib/jobFields'
import KeepChipInView from '@/components/KeepChipInView'
import EarlyFix from '@/components/EarlyFix'
import TellPreview from '@/components/TellPreview' // ✏️ 정기 개선 2026-11-27 07:35
import HashFocus from '@/components/HashFocus' // ✏️ 정기 개선 2026-12-10 00:35: 만 18세 미만 이름 칩 → 그 사람 줄로
import HolidayFill from '@/components/HolidayFill' // ✏️ 정기 개선 2026-12-31 09:35: 공휴일 근무 '휴일 가산 50% ≈ n원 · 추가지급에 넣기' (새로 추가)
import { holidayExtra, holidayName } from '@/lib/holidays' // ✏️ 정기 개선 2026-12-31 09:35: 정해진 날 공휴일 (새로 추가)
import { wasUndone } from '@/lib/undoOut'
import DismissScore from '@/components/DismissScore' // ✏️ 정기 개선 2027-01-01 08:35: 귀가 조치 칸 성실 점수 미리 보기 (새로 추가)
import { reliabilityFor, type Reliability } from '@/lib/reliability' // ✏️ 정기 개선 2027-01-01 08:35: 이 회사 기록만으로 센 성실 점수 재료 (새로 추가)
import { remindOvertime } from '@/app/actions/admin' // ✏️ 정기 개선 2026-12-14 18:35: 연장 확인 다시 알리기 (새로 추가)
import { raiseOvertime } from '@/app/actions/admin' // ✏️ 사용자 요청 2026-12-21 (급여 수정 1): 확인된 연장 다시 늘려 인정 (새로 추가)
import { approveArrivalAll } from '@/app/actions/admin' // ✏️ 정기 개선 2026-12-15 09:35: 출근 요청 n명 모두 처리 (새로 추가)
import { arriveFar, distText } from '@/lib/coords' // ✏️ 정기 개선 2026-12-16 06:35: 출근 확인 요청 때 잡힌 거리 판단 (새로 추가)
import { OT_REMIND_HEAD } from '@/lib/signals' // ✏️ 정기 개선 2026-12-14 18:35
import { SIGN_NUDGE } from '@/lib/signals' // ✏️ 정기 개선 2026-12-26 00:35: 서명 요청 보낸 때 (새로 추가)
import { remindSignOne } from '@/app/actions/admin' // ✏️ 정기 개선 2026-12-26 00:35: '서명 안 함' 한 명 알림 (새로 추가)
import ChipRowMore from '@/components/ChipRowMore' // ✏️ 정기 개선 2026-12-28 09:35: 할 일 버튼 줄 '+n ›' (새로 추가)
import { fixTime } from '@/lib/signals' // ✏️ 정기 개선 2026-12-20 12:35: 정정·시간 인정 요청대로 고치면 근무가 얼마나 바뀌는지 (새로 추가)
import { attendanceClashes, type AttClash } from '@/lib/busy' // ✏️ 사용자 요청 2026-12-12: 이 회사 다른 공고 기록과 겹침 // ✏️ 사용자 요청 2026-12-12: '종료 취소함' 배지

// ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 관리자 사유 칸 이름 (새로 추가 · 예전: 아파서·다쳐서 둘만 안에 적혀 있었음)
const reasonLabel = (r: SickReason) => (r === '다쳐서' ? '🩹 다쳐서' : r === '개인 사정으로' ? '🙏 개인 사정' : '🤒 아파서')
// ✏️ 사용자 요청 2026-12-22 "버튼위주로 하고 누르면 나오는 식 · 상황별로 버튼을 잘 정리" (새로 추가): 사람 카드 아래 '상황별 버튼' 줄의 모양
//   ACT_BTN = 접기 제목(summary)을 한 줄 버튼으로 (칸 위쪽 줄에 나란히 · 누른 버튼은 진하게 채움 · 0.15초 색 바뀜 · 움직임 줄이기면 끔)
//   ACT_PANEL = 펼친 칸은 버튼 색과 같은 옅은 상자 · ACT_TONE = 버튼별 색 (기록 = 검정 · 아파서 = 하늘 · 귀가 조치 = 빨강)
const ACT_BTN =
  'absolute top-3 flex h-10 cursor-pointer items-center justify-center gap-1 rounded-xl px-1 text-[13px] font-bold whitespace-nowrap ring-1 transition-[background-color,color,box-shadow,transform] duration-150 select-none before:hidden active:scale-[0.97] motion-reduce:transition-none'
const ACT_PANEL = 'group/act open:rounded-xl open:p-3 open:ring-1'
const ACT_TONE = {
  ink: ['bg-white text-ink ring-line group-open/act:bg-ink group-open/act:text-white group-open/act:ring-ink', 'open:bg-white open:ring-line'],
  sky: ['bg-sky-50 text-sky-800 ring-sky-200 group-open/act:bg-sky-600 group-open/act:text-white group-open/act:ring-sky-600', 'open:bg-sky-50/70 open:ring-sky-100'],
  rose: ['bg-rose-50 text-rose-700 ring-rose-200 group-open/act:bg-rose-600 group-open/act:text-white group-open/act:ring-rose-600', 'open:bg-rose-50/70 open:ring-rose-100'],
} as const

export default async function AttTab({
  job,
  apps,
  waiting = [],
  atts,
  users,
  date,
  dates,
  myScores,
  pos,
  st = null,
  openShift = false,
  faces = false,
  check = false,
  fix = null,
  fromPay = false,
  bulk = null,
  bulkIn = null,
  company = '',
  reopened = null,
  sibCos = [], // ✏️ 정기 개선 2026-12-23 20:35: 내가 함께 맡은 다른 회사 (예전: 없음)
  fivePlus = false, // ✏️ 정기 개선 2026-12-31 09:35: 이 회사 설정 '5인 이상 사업장' (공휴일 근무 안내 · 예전: 없음)
}: {
  job: Job
  apps: AppRow[]
  /** 확정 대기 중인 지원자 (이날 모자란 인원을 채울 사람) */
  waiting?: AppRow[]
  atts: Attendance[]
  users: Map<string, WorkerLite>
  date: string
  dates: string[]
  myScores: Record<string, number>
  /** 배치로 거르기 ('-'는 미배치, null이면 전체) */
  pos: string | null
  /** 상태로 거르기 (위 숫자 칸을 누름): 근무 중 · 종료 · 미출근 · 지각(명단 줄의 '지각 n') — 한 번 더 누르면 전체 */
  st?: 'working' | 'done' | 'absent' | 'late' | null
  /** 근무시간 변경 칸을 펼쳐서 보여 줌 */
  openShift?: boolean
  /** 얼굴 명단으로 보기 (현장 입구에서 얼굴 확인용) */
  faces?: boolean
  /** 출석 체크 (얼굴 보며 체크 → 한 번에 근무 시작·종료, 오늘만) */
  check?: boolean
  /** 정산 탭 '출퇴근에서 고치기'로 온 사람 (그 줄로 가서 잠깐 반짝) */
  fix?: string | null
  /** 정산 탭의 '시간 수정'으로 왔으면 저장한 뒤 정산 탭으로 돌아감 */
  fromPay?: boolean
  /** ✏️ 정기 개선 2026-11-27 11:36: 정산 탭 '일찍 찍힌 출근 · 한 번에 고치기' — 미리 고를 사람 · 채울 출근 시각 */
  bulk?: string[] | null
  bulkIn?: string | null
  /** 문자 머리에 회사 이름 */
  company?: string
  /** ✏️ 사용자 요청 2026-12-12: 방금 '다시 근무 중으로' 되돌린 사람 (그 줄이 잠깐 초록 테두리 · 접힌 줄이면 펼침) */
  reopened?: string | null
  /** ✏️ 정기 개선 2026-12-23 20:35 (새로 추가): 내가 소속된 다른 회사 (최고 관리자로 둘러보는 회사·지금 회사 빼고) — 오늘 미출근자가 거기서 근무 중인지 */
  sibCos?: { id: string; name: string }[]
  /** ✏️ 정기 개선 2026-12-31 09:35: 이 회사가 5인 이상 사업장이면 공휴일 근무에 휴일 가산 안내 (예전: 없음) */
  fivePlus?: boolean
}) {
  // 근무시간 변경 요청 · 그날 주고받은 메시지(현장 알림·기록 정정)를 한 번에 읽음 (예전: 세 번을 차례로)
  const [changeRows, dayMsgs, unsignedRows] = await Promise.all([
    db()
      .from('shift_changes')
      .select('*')
      .eq('company_id', job.company_id)
      .eq('job_id', job.id)
      .neq('status', 'superseded')
      .order('created_at', { ascending: false })
      .limit(500)
      .then((r) => must(r) as Change[]),
    db()
      .from('messages')
      .select('thread_user_id, body, created_at, from_admin')
      .eq('company_id', job.company_id)
      .eq('job_id', job.id)
      .gte('created_at', kstAt(date, '00:00').toISOString())
      .order('created_at', { ascending: false })
      .limit(1000)
      .then((r) => must(r) as { thread_user_id: string; body: string; created_at: string; from_admin: boolean }[]),
    // 앱 서명 공고: 이 공고 서류에 아직 서명하지 않은 사람 (담당자가 출석 체크로 근무를 시작해 줘도 서명은 남아 있음 → 줄에 '서명 안 함')
    job.contract_method === 'app'
      ? allPages<{ user_id: string }>((from, to) =>
          db().from('signed_docs').select('user_id').eq('company_id', job.company_id).eq('job_id', job.id).eq('status', 'pending').order('id').range(from, to),
        ).catch(() => [])
      : Promise.resolve([] as { user_id: string }[]),
  ])
  const unsigned = new Set(unsignedRows.map((d) => d.user_id))
  // ✏️ 사용자 요청 2026-12-13 (2) "근무 상태 전환과 / 첫날은 왔는데 둘째날에는 아파서 못온경우도": 이날 아파서·다쳐서 쉬는 사람 (새로 추가)
  //   활동 기록 attendance.sickday (이 회사 · 이 공고 · 이날) — 근무일에서 빠져 명단에는 없지만 '🤒 아파서 쉼'으로 따로 보여 줌 · 읽기에 실패하면 없음
  const sickOn = new Map<string, SickReason>()
  {
    const rows = await db()
      .from('audit_logs')
      .select('target_user_id, detail, company_id')
      .eq('company_id', job.company_id)
      .eq('action', SICK_DAY_ACTION)
      .like('detail', `${job.id} %`)
      .order('created_at', { ascending: false })
      .limit(500)
      .then((r) => (r.data ?? []) as { target_user_id: string | null; detail: string | null; company_id: string | null }[], () => [])
    for (const r of rows) {
      const p = parseSickDay(r.detail)
      // 받은 뒤에도 회사·공고·날짜를 다시 확인 (같은 사람은 가장 최근 것)
      if (!p || !r.target_user_id || r.company_id !== job.company_id || p.jobId !== job.id || !p.days.includes(date) || sickOn.has(r.target_user_id)) continue
      sickOn.set(r.target_user_id, p.reason)
    }
  }
  // 근무시간 변경 요청과 동의 (이날 것 + 전체 일정): 사람마다 가장 최근 것
  const changes = changeRows
    .filter((c) => (c.work_date === date || c.work_date === null) && c.status !== 'superseded')
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
  const changeOf = new Map<string, Change>()
  for (const c of changes) if (!changeOf.has(c.user_id)) changeOf.set(c.user_id, c)
  // 그날 근무자가 보낸 현장 알림 (늦어요 · 출근 확인 요청): 사람마다 가장 최근 것
  const signals = dayMsgs.filter((m) => !m.from_admin && kstDate(m.created_at) === date)
  const lateOf = new Map<string, { minutes: number; eta: string; at: string; reason: string | null }>()
  // ✏️ 정기 개선 2026-12-15 09:35: 요청 시각 원본(iso)도 담음 — 'n분째 기다려요' 계산용 (예전: { at, distance }만)
  const arriveOf = new Map<string, { at: string; distance: number | null; iso: string }>()
  for (const m of signals) {
    const kind = signalOf(m.body)
    if (kind === 'late' && !lateOf.has(m.thread_user_id)) {
      const l = parseLate(m.body)
      if (l) lateOf.set(m.thread_user_id, { ...l, at: kstTime(m.created_at), reason: m.body.match(/사유: (.+)/)?.[1] ?? null })
    }
    if (kind === 'arrive' && !arriveOf.has(m.thread_user_id)) arriveOf.set(m.thread_user_id, { at: kstTime(m.created_at), distance: parseArriveDistance(m.body), iso: m.created_at })
  }
  // 근무자의 기록 정정 요청 (출근·종료 시각이 잘못 찍힘): 아직 답하지 않은 것
  const threads = dayMsgs.filter((m) => ['fix', 'fixDone', 'fixNo'].includes(signalOf(m.body) ?? ''))
  const fixOf = new Map<string, { field: 'in' | 'out'; time: string; at: string; reason: string | null; full: boolean }>()
  for (const uid of new Set(threads.map((m) => m.thread_user_id))) {
    const req = pendingFix(
      threads.filter((m) => m.thread_user_id === uid),
      date,
    )
    const fix = req && parseFix(req.body)
    if (req && fix) {
      // 일찍 끝났지만 근로조건대로 인정해 달라는 요청이면 사유에서 그 말은 빼고 덧붙인 말만
      const full = isFullTimeAsk(req.body) && fix.field === 'out'
      const raw = req.body.match(/사유: (.+)/)?.[1] ?? null
      const reason = full ? (raw?.replace(FULL_TIME_MARK, '').replace(/^ · /, '').trim() || null) : raw
      fixOf.set(uid, { ...fix, at: kstTime(req.created_at), reason, full })
    }
  }
  // ✏️ 정기 개선 2026-12-14 18:35: 이날 근무의 '연장 확인 다시 알리기'를 마지막으로 보낸 때 (사람마다 · 새로 추가)
  //   우리가 보낸 글 중 첫 줄이 OT_REMIND_HEAD이고 둘째 줄이 이날 날짜로 시작하는 것 (dayMsgs는 이 회사·이 공고 · 최신순 → 처음 만난 것이 마지막)
  const otRemindAt = new Map<string, string>()
  for (const m of dayMsgs) {
    const [head, second = ''] = m.body.split('\n')
    if (m.from_admin && head === OT_REMIND_HEAD && second.startsWith(`${fmtDate(date)} `) && !otRemindAt.has(m.thread_user_id)) otRemindAt.set(m.thread_user_id, m.created_at)
  }
  // ✏️ 정기 개선 2026-12-26 00:35 (새로 추가): 사람마다 이날부터 받은 마지막 서명 요청 (한 명 '알림' · 서류 탭 '앱 알림' 모두 · 첫 줄 SIGN_NUDGE)
  //   dayMsgs는 이 회사 · 이 공고 · 최신순 → 처음 만난 것이 마지막
  const signAskAt = new Map<string, string>()
  for (const m of dayMsgs) if (m.from_admin && m.body.split('\n')[0] === SIGN_NUDGE && !signAskAt.has(m.thread_user_id)) signAskAt.set(m.thread_user_id, m.created_at)
  // 서명 안 한 사람 줄의 '알림' 버튼 · 보낸 때 (10분 안에는 버튼 대신 '✓ 방금/n분 전 알림' — 서버도 10분에 한 번만 보냄 · 방금이면 톡 0.25초 · 움직임 줄이기면 없음)
  const signAsk = (uid: string, cls = '') => {
    if (!unsigned.has(uid)) return null
    const at = signAskAt.get(uid)
    const min = at ? Math.max(0, Math.floor((Date.now() - Date.parse(at)) / 60_000)) : null
    if (at && min !== null && min < 10)
      return (
        <span
          className={`badge bg-emerald-50 text-emerald-700 ${min < 1 ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''} ${cls}`}
          data-att-sign-asked={min < 1 ? 'now' : 'recent'}
        >
          ✓ {min < 1 ? '방금' : `${min}분 전`} 알림
        </span>
      )
    return (
      <form action={remindSignOne.bind(null, job.id, uid, date)} className={`inline-block ${cls}`} data-att-sign-ask>
        <SubmitButton
          className="badge cursor-pointer bg-white text-rose-600 ring-1 ring-rose-200 transition duration-150 active:scale-95"
          pendingText="보내는 중…"
          track="서명 한 명 알림"
        >
          <Icon name="bell" /> {at ? `다시 알림 · ${kstDate(at) === kstDate() ? kstTime(at) : fmtDate(kstDate(at))}` : '알림'}
        </SubmitButton>
      </form>
    )
  }
  const dayAtts = atts.filter((a) => a.work_date === date)
  // 이날 '시간 인정 요청' (일찍 끝났지만 근로조건대로): 둘 이상이면 위에 '모두 인정' 한 줄 (한 사람씩 누르지 않게 · 지급 전 · 종료 기록 있는 것만)
  const fullAsks = [...fixOf.entries()].filter(([uid, f]) => f.full && dayAtts.some((a) => a.user_id === uid && a.clock_out && !a.paid))
  // 이날 지금 적용 중인 시간 (이날 동의받은 변경 → 출근 기록에 적용된 시간 → 공고 시간). 연장을 또 할 때 이 시각부터 더함
  const dayShift = (() => {
    const agreed = changes.find((c) => c.work_date === date && c.status === 'agreed')
    if (agreed) return { start: agreed.start_time, end: agreed.end_time }
    const tally = new Map<string, number>()
    for (const a of dayAtts) if (a.sched_start && a.sched_end) tally.set(`${a.sched_start}|${a.sched_end}`, (tally.get(`${a.sched_start}|${a.sched_end}`) ?? 0) + 1)
    const top = [...tally.entries()].sort((x, y) => y[1] - x[1])[0]?.[0]
    if (top) {
      const [start, end] = top.split('|')
      return { start, end }
    }
    // ✏️ 정기 개선 2026-12-27 08:35: 공고 시간은 이날 시간 (날짜마다 시간이 다른 공고 · 출근 기록이 아직 없는 날도 그날 시간으로 시간 변경·출석 체크·한꺼번에 고치기를 채움)
    //   예전: return { start: job.start_time, end: job.end_time }
    return { start: jobDay(job, date).start_time, end: jobDay(job, date).end_time }
  })()
  // ✏️ 정기 개선 2026-12-27 08:35: 기본 시간과 다른 날 (날짜 칩 시간 · '이날 시간' 줄 · 새로 추가) — 날짜별 시간이 없는 공고는 빈 목록
  const ownTimes = new Map(hasDayTimes(job) ? dayTimesList(job).map((x) => [x.date, x] as const) : [])
  const byUser = new Map(dayAtts.map((a) => [a.user_id, a]))
  const roster = [
    ...apps.filter((a) => !a.available_dates || a.available_dates.includes(date) || byUser.has(a.user_id)).map((a) => a.user_id),
    ...dayAtts.map((a) => a.user_id),
  ].filter((v, i, arr) => arr.indexOf(v) === i)
  const notScheduled = apps.filter((a) => !roster.includes(a.user_id))
  const absent = roster.filter((u) => !byUser.has(u))
  // ✏️ 사용자 요청 2026-12-13 (2): 이날 아파서·다쳐서 쉬는 사람 (명단 밖 · 근무일에서 빠짐) · 먼저 귀가한 사람 (종료 기록 메모) — 새로 추가
  const sickRest = [...sickOn.keys()].filter((u) => !roster.includes(u))
  const sickLeft = dayAtts.filter((a) => a.clock_out && sickOf(a.note)).length
  // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 개인 사정으로 쉬는 사람은 따로 셈 ('🙏 사정으로 쉼 n') — 예전: 모두 '아파서 쉼'
  const restPersonal = sickRest.filter((u) => sickOn.get(u) === '개인 사정으로').length
  const restSick = sickRest.length - restPersonal
  // 확정이 취소돼 명단(users)에 없는 사람은 이름만 따로 읽음 (이 공고에 지원했던 사람만 · 활동 기록이 이 회사 것일 때만 여기 옴)
  const sickNames = new Map<string, string>(sickRest.map((u) => [u, users.get(u)?.name ?? ''] as const))
  const nameless = sickRest.filter((u) => !sickNames.get(u))
  if (nameless.length) {
    const { data: who } = await db().from('applications').select('user_id, company_id, user:users(name)').eq('job_id', job.id).eq('company_id', job.company_id).in('user_id', nameless)
    for (const w of (who ?? []) as unknown as { user_id: string; company_id: string; user: { name: string } | null }[]) {
      if (w.company_id === job.company_id && w.user?.name) sickNames.set(w.user_id, w.user.name)
    }
  }
  const nudgeable = absent.filter((u) => !lateOf.has(u) && !arriveOf.has(u)).length
  // ✏️ 정기 개선 2026-12-15 09:35: 아직 기록 없이 출근 확인을 요청한 사람 (2명 이상이면 '모두 처리' 칩) — 새로 추가
  const askers = absent.filter((u) => arriveOf.has(u))
  // ✏️ 정기 개선 2026-12-16 06:35 (새로 추가): 그중 행사장에서 반경 밖 2km 넘게 잡힌 사람 ('모두 처리' 칩에 '먼 곳 n' · 첫 누름 문구가 알려 줌 — 처리 규칙은 그대로)
  const farAskers = job.lat != null && job.lng != null ? askers.filter((u) => arriveFar(arriveOf.get(u)?.distance, job.gps_radius_m) === 'far').length : 0
  const today = kstDate()
  // ✏️ 사용자 요청 2026-12-12 "잘못 종료 누른 경우에도 수정할수 있게": '다시 근무 중으로' 되돌릴 수 있는 기록 (서버 reopenAttendance와 같은 기준 —
  // 지급 전 · 오늘 또는 어제(밤샘) · 퇴근한 지 12시간 안 · 취소·임시 저장 공고 아님)
  // 눈에 띄는 줄(likelyMistake)은 예정 종료 전에 끝났거나 끝난 지 30분 안일 때만 · 그 밖엔 '기록 보기 · 수정' 안에 작은 버튼
  const yesterday = kstDate(new Date(Date.now() - 86_400_000))
  const canReopen = (a: Attendance) =>
    !!a.clock_out &&
    !a.paid &&
    (a.work_date === today || a.work_date === yesterday) &&
    Date.now() - Date.parse(a.clock_out) <= 12 * 3_600_000 &&
    job.status !== 'cancelled' &&
    job.status !== 'draft'
  const likelyMistake = (a: Attendance) =>
    !!a.clock_out && (Date.parse(a.clock_out) < scheduledEnd(shiftOf(job, a), a.work_date).getTime() - 60_000 || Date.now() - Date.parse(a.clock_out) < 30 * 60_000)
  // ✏️ 사용자 요청 2026-12-12 "출근도 안 눌렀는데 근무 종료로 떠요": 퇴근 시각이 아직 오지 않은 기록 (예전 '수기 등록'에 미리 채워진 종료 시각이 들어감)
  const aheadOut = (a: Attendance) => !!a.clock_out && Date.parse(a.clock_out) > Date.now() + 60_000
  // 이날 근무 시작 시각이 지났는지 (미출근자 비상연락처를 눈에 띄게)
  const started = date < today || (date === today && Date.now() >= kstAt(date, dayShift.start).getTime())
  // 이날 근무 시간까지 다 지났는지 (지난 날 · 오늘 종료 시각 뒤): 미출근자에게 '도착하면 근무 시작'은 늦었으니 '근무했다면 알려 주세요'로
  const dayOver = date < today || (date === today && Date.now() >= scheduledEnd({ start_time: dayShift.start, end_time: dayShift.end }, date).getTime())
  // 시작 시각 전(오늘 시작 전·앞으로의 날)은 '미출근'이 아니라 '출근 전' (공고 화면 큰 버튼과 같게 · 사용자 지적 2026-11-07)
  const notYet = !started
  // 날짜별 확정 인원 → 모집 인원보다 모자란 날 (지난 날은 빼고)
  const byDay = staffByDay(dates, apps)
  // 이날 근무가 아직 안 끝났을 때만 (끝난 날은 더 채울 수 없으니 '부족'·'대기자 →'를 안 띄움)
  // 인원 미정 공고: 숫자는 최대 인원이라 적게 뽑을 수 있음 → 아무도 확정 안 된 날만 '부족'
  const tbd = headcountTbd(job)
  const shortOn = (d: string) => d >= today && !workOver(job, d) && (tbd ? byDay[d] === 0 : byDay[d] < job.headcount)
  const waitToday = waiting.filter((a) => !a.available_dates || a.available_dates.includes(date)).length
  const working = dayAtts.filter((a) => !a.clock_out).length
  const done = dayAtts.filter((a) => a.clock_out).length
  // 배치: 같은 배치끼리 모아 보여 주고, 배치별로 거를 수 있게 (미배치는 맨 뒤)
  const appOf = new Map(apps.map((a) => [a.user_id, a]))
  const posOf = (uid: string) => appOf.get(uid)?.position ?? ''
  const positions = [...new Set(apps.map((a) => a.position).filter((p): p is string => !!p))].sort((a, b) => a.localeCompare(b, 'ko'))
  const ordered = [...roster].sort((a, b) => (posOf(a) || '\uffff').localeCompare(posOf(b) || '\uffff', 'ko'))
  const byPos = pos === null ? ordered : ordered.filter((u) => posOf(u) === (pos === '-' ? '' : pos))
  // 현황 복사 (행사 주최·윗선에 보고할 때): 이름·번호 없이 숫자만 — 확정 · 근무 중 · 퇴근 · 미출근 · 지각 · 배치별 나온 사람/확정
  // 지각: 시작 시각보다 5분 넘게 늦게 출근 (아래 줄마다 붙는 '지각 n분' 배지와 같은 기준)
  const lateSet = new Set(dayAtts.filter((a) => (new Date(a.clock_in).getTime() - kstAt(a.work_date, shiftOf(job, a).start_time).getTime()) / 60_000 > 5).map((a) => a.user_id))
  const lateN = lateSet.size
  const statusText = (() => {
    const absentWord = notYet ? '출근 전' : dayOver ? '기록 없음' : '미출근'
    const head = `[${job.title}] ${fmtDate(date)}${date === today ? ` ${kstTime(new Date().toISOString())}` : ''} 출근 현황`
    // ✏️ 사용자 요청 2026-12-13 (2): 끝에 '· 먼저 귀가 n · 아파서 쉼 n' (있을 때만) — 예전: 지각까지만
    // ✏️ (3): '아파서 쉼'과 '사정으로 쉼'을 나눠 셈 — 예전: ${sickRest.length ? ` · 아파서 쉼 ${sickRest.length}` : ''}
    const nums = `확정 ${roster.length}명 · 근무 중 ${working} · 퇴근 ${done} · ${absentWord} ${absent.length}${lateN ? ` · 지각 ${lateN}` : ''}${sickLeft ? ` · 먼저 귀가 ${sickLeft}` : ''}${restSick ? ` · 아파서 쉼 ${restSick}` : ''}${restPersonal ? ` · 사정으로 쉼 ${restPersonal}` : ''}`
    const groups = positions.length ? [...positions, ...(roster.some((u) => !posOf(u)) ? [''] : [])] : []
    const byGroup = groups.map((p) => {
      const g = roster.filter((u) => posOf(u) === p)
      return `${p || '미배치'} ${g.filter((u) => byUser.has(u)).length}/${g.length}`
    })
    return [head, nums, ...(byGroup.length ? [byGroup.join(' · ')] : [])].join('\n')
  })()
  // 상태로 거르기: 위 숫자 칸(근무 중·종료·미출근)을 누르면 그 사람들만 (사람이 많은 날 미출근자만 골라 연락하기 쉽게)
  const stOf = (uid: string) => {
    const a = byUser.get(uid)
    return !a ? 'absent' : !a.clock_out ? 'working' : 'done'
  }
  const shown = st === 'late' ? byPos.filter((u) => lateSet.has(u)) : st ? byPos.filter((u) => stOf(u) === st) : byPos
  // 사람이 많으면(9명 이상) 자세히 목록을 한 줄씩 접어 둠 (위아래로 너무 길어지지 않게)
  const compact = roster.length > 8
  // 출석 체크는 오늘(진행 중인 공고)만
  const canCheck = date === today && !['cancelled', 'draft'].includes(job.status)
  const view: 'list' | 'faces' | 'check' = check && canCheck ? 'check' : faces ? 'faces' : 'list'
  // ✏️ 사용자 요청 2026-12-12 "확정이 되어있는 근무가 있을때 다른 근무에 투입안되도록":
  // overlapOf — 이날 기록이 이 회사 다른 공고 기록과 시간이 겹치는 사람 (줄에 빨간 '⚠ 겹침 · 공고' → 그 공고 출퇴근 탭 · 지울 기록 고르기 쉽게)
  // busyNow — 출석 체크(오늘)에서 미출근인데 지금 이 회사 다른 공고에서 근무 중인 사람 (카드를 못 고름 · 서버 bulkClockIn도 건너뜀)
  // ✏️ 정기 개선 2026-12-23 20:35 (새로 추가): 오늘 목록 — 아직 이 공고에 출근 기록이 없는데, 지금 다른 곳에서 근무 중인 사람
  //   다른 곳 = 이 회사의 다른 공고 · 또는 내가 함께 맡은 다른 회사(소속된 곳만 · 최고 관리자로 둘러보는 회사는 아님)
  //   보여 주기만 함 (출근 처리·겹침 막기 규칙은 그대로) · 출석 체크 화면의 busyNow(이 회사만 · 카드 막기)와는 따로
  //   종료를 안 누른 채 남은 옛 기록이 '지금 근무 중'으로 보이지 않게 시작한 지 16시간 안만
  type LiveElse = { jobId: string; day: string; title: string; at: number; co: { id: string; name: string } | null }
  const sibMine = sibCos.filter((c) => c.id !== job.company_id)
  const liveElseP: Promise<Map<string, LiveElse>> =
    view === 'list' && date === today && absent.length
      ? Promise.resolve(
          db()
            .from('attendance')
            .select('user_id, job_id, company_id, clock_in, adj_in, clock_out, work_date, job:jobs(title)')
            .in('user_id', absent)
            .in('company_id', [job.company_id, ...sibMine.map((c) => c.id)])
            .is('clock_out', null)
            .gte('work_date', yesterday)
            .limit(500),
        ).then(
          ({ data }) => {
            const out = new Map<string, LiveElse>()
            const now = Date.now()
            for (const r of (data ?? []) as unknown as { user_id: string; job_id: string; company_id: string; clock_in: string | null; adj_in: string | null; clock_out: string | null; work_date: string; job: { title: string } | null }[]) {
              const from = r.adj_in ?? r.clock_in
              if (!from || r.clock_out || r.job_id === job.id || !absent.includes(r.user_id) || r.work_date < yesterday) continue
              const at = Date.parse(from)
              if (!(at <= now + 60_000 && now - at <= 16 * 3_600_000)) continue
              const co = r.company_id === job.company_id ? null : (sibMine.find((c) => c.id === r.company_id) ?? undefined)
              if (co === undefined) continue // 이 회사도, 내가 맡은 다른 회사도 아니면 안 보여 줌
              const prev = out.get(r.user_id)
              if (!prev || at > prev.at) out.set(r.user_id, { jobId: r.job_id, day: r.work_date, title: r.job?.title ?? '다른 공고', at, co })
            }
            return out
          },
          () => new Map<string, LiveElse>(),
        )
      : Promise.resolve(new Map<string, LiveElse>())
  // ✏️ 정기 개선 2027-01-01 08:35 — 새로 추가: 지금 근무 중인 사람(귀가 조치 칸이 보이는 사람)의 성실 점수 재료 — '점수 92 → 82' 미리 보기용
  //   reliabilityFor가 company_id로 거름 → 이 회사 기록만 (다른 회사 귀가 조치·노쇼는 안 섞임) · 못 읽으면 점수 줄 없이 '−10점으로 남아요'만 · 아래 두 조회와 함께 출발
  const liveIds = dayAtts.filter((x) => !x.clock_out).map((x) => x.user_id)
  const relNowP: Promise<Record<string, Reliability>> = liveIds.length ? reliabilityFor(job.company_id, liveIds).catch(() => ({})) : Promise.resolve({})
  const [overlapOf, busyNow] = await Promise.all([
    attendanceClashes(
      job.id,
      dayAtts.map((a) => ({ userId: a.user_id, from: new Date(a.adj_in ?? a.clock_in), to: a.adj_out ?? a.clock_out ? new Date((a.adj_out ?? a.clock_out)!) : null })),
      job.company_id,
    ).catch(() => new Map<string, AttClash>()),
    view === 'check' && date === today
      ? attendanceClashes(job.id, absent.map((u) => ({ userId: u, from: new Date(), to: null })), job.company_id).catch(() => new Map<string, AttClash>())
      : Promise.resolve(new Map<string, AttClash>()),
  ])
  const liveElse = await liveElseP // ✏️ 정기 개선 2026-12-23 20:35: 위 두 조회와 함께 이미 출발해 있음 (예전: 없음)
  const relNow = await relNowP // ✏️ 정기 개선 2027-01-01 08:35 (새로 추가)
  // 줄에 붙는 짧은 글 ('어제'는 밤샘 근무일 때만)
  const liveWhen = (l: LiveElse) => `${kstDate(new Date(l.at)) === today ? '' : '어제 '}${kstTime(new Date(l.at).toISOString())}~`
  // ✏️ 정기 개선 2026-12-10 00:35: 이날 명단 중 만 18세 미만 (그날 생년월일 기준 · 이 공고 명단에 있는 사람만)
  //   이날 실제 근무 시간(동의받은 변경·퇴근 연장 포함 = dayShift)으로 밤 10시~아침 6시가 들어가는지 · 하루 7시간 넘는지 (근로기준법 제69·70조 · 지원자 탭 '연소자' 칩과 같은 기준)
  //   오늘(밤샘이면 어제 날짜) 밤 9시 30분~아침 6시에 아직 근무 중인 사람이 있으면 빨간 줄로 한 번 더
  const minorAge = (uid: string) => {
    const b = users.get(uid)?.birth_date
    if (!b) return null
    const n = ageOn(b, date)
    return n >= 0 && n < 18 ? n : null
  }
  const minors = roster.filter((uid) => minorAge(uid) !== null)
  const dayEst = minors.length ? estimateDay({ ...job, start_date: date, start_time: dayShift.start, end_time: dayShift.end }) : null
  const minorLimits = dayEst ? [dayEst.nightMin > 0 && '밤 10시~아침 6시 포함', dayEst.paidMin > 420 && '7시간 넘음'].filter((x): x is string => !!x) : []
  const minorsWorking = minors.filter((uid) => byUser.has(uid) && !byUser.get(uid)!.clock_out)
  const nowMin = (() => {
    const [h, m] = kstTime(new Date()).split(':').map(Number)
    return h * 60 + m
  })()
  const minorNight =
    !!dayEst &&
    dayEst.nightMin > 0 &&
    minorsWorking.length > 0 &&
    (nowMin >= 21 * 60 + 30 || nowMin < 6 * 60) &&
    (date === today || (nowMin < 6 * 60 && date === kstDate(new Date(Date.now() - 86_400_000))))
  // 이름 칩: 자세히 목록(거르기 없음)이면 같은 화면 안에서 바로 그 줄로 (#minor-) · 아니면 거르기 없는 자세히 목록으로 옮기며 그 줄로
  const minorHref = (uid: string) => (view === 'list' && pos === null && !st ? `#minor-${uid}` : `${hrefOf(null, 'list', null)}#minor-${uid}`)
  // 배치·보기·상태를 함께 들고 다니는 주소 (하나를 바꿔도 나머지는 그대로)
  const hrefOf = (p: string | null, v: 'list' | 'faces' | 'check', s: typeof st) =>
    `/admin/jobs/${job.id}?tab=att&date=${date}${p === null ? '' : `&pos=${encodeURIComponent(p)}`}${v === 'list' ? '' : `&view=${v}`}${s ? `&st=${s}` : ''}`
  const posHref = (p: string | null) => hrefOf(p, view, st)
  const viewHref = (v: 'list' | 'faces' | 'check') => hrefOf(pos, v, st)
  const stHref = (s: NonNullable<typeof st>) => hrefOf(pos, view, st === s ? null : s)
  const ST_LABEL = { working: date < today ? '퇴근 기록 없음' : '근무 중', done: '종료', absent: notYet ? '출근 전' : '미출근', late: '지각' } as const

  return (
    <div className="space-y-4">
      {/* ✏️ 정기 개선 2026-12-14 14:35: '#att-사람'으로 오면(주간 근무 '고치기' · 정산 탭 · 문의 · 근무자 화면 · 정산·신고의 고치기 링크) 그 사람 카드 머리까지 내려감 (새로 더함)
          예전: 앱 안에서 넘어오면 공고 맨 위에 멈춰 있어 고치기 칸이 열린 카드를 직접 찾아 내려가야 했음 (브라우저는 앱 안 이동에선 #으로 안 내려 줌) */}
      <HashFocus key={`${date}|${fix ?? ''}`} prefix="att-" block="start" />
      {/* ✏️ 정기 개선 2026-12-14 18:35: 정산 탭 '연장 확인 전 · 확인 ›'으로 오면 그 사람 연장 칸(#ot-사람) / '확정 전 · 그날 ›'이면 '이날 근무 확정' 버튼(#confirm-day)으로 (새로 추가) */}
      <HashFocus key={`ot|${date}`} prefix="ot-" />
      <HashFocus key={`cd|${date}`} prefix="confirm-day" />
      {/* ✏️ 정기 개선 2026-12-15 09:35: 관리자 홈 '출근 확인 요청' 줄(여러 명)에서 오면 '출근 요청 n명 모두 처리' 칩으로 (새로 추가) */}
      <HashFocus key={`aa|${date}`} prefix="arrive-all" />
      {/* 날짜 (행사가 여러 날이면 옆으로 넘김) */}
      <div className="fade-x flex gap-1.5 overflow-x-auto pb-1">
        {dates.map((d) => {
          const n = atts.filter((a) => a.work_date === d).length
          const dt = ownTimes.get(d) // ✏️ 정기 개선 2026-12-27 08:35: 기본 시간과 다른 날이면 칩 안에 그날 시간 (새로 추가)
          return (
            <Link
              key={d}
              href={`/admin/jobs/${job.id}?tab=att&date=${d}`}
              data-chip-on={d === date ? '' : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition active:scale-95 ${
                d === date ? 'bg-ink text-white' : 'bg-white text-sub ring-1 ring-line'
              }`}
            >
              {fmtDate(d)}
              {/* ✏️ 정기 개선 2026-12-27 08:35: 그날만 시간이 다르면 짧게 '19~22시' (날짜 옆 · 고른 칩은 흰 글자 그대로 · 새로 추가) */}
              {dt && (
                <span className={`text-[11px] font-medium tabular-nums ${d === date ? 'text-white/80' : 'text-brand-700'}`} title={`이날 ${spanText(dt.start, dt.end)}`} data-att-chip-time={d}>
                  {spanShort(dt.start, dt.end)}
                </span>
              )}
              {n > 0 && <span className={`rounded-full px-1.5 text-xs ${d === date ? 'bg-white/20' : 'bg-bg'}`}>{n}</span>}
              {shortOn(d) && <span className="size-1.5 rounded-full bg-rose-500" aria-label="인원 부족" />}
            </Link>
          )
        })}
        {/* 고른 날짜가 줄 밖에 숨어 있으면 가운데로 */}
        {dates.length > 1 && <KeepChipInView on={date} />}
      </div>
      {/* ✏️ 정기 개선 2026-12-27 08:35 (새로 추가): 날짜마다 시간이 다른 공고 — 고른 날의 공고 시간을 한 줄로 (날짜를 바꾸면 0.25초 톡 · 움직임 줄이기면 그냥 보임)
          · 그날만 다르면 '⏰ 12/28(일) 19:00 ~ 22:00 · 기본 09:00 ~ 18:00' (브랜드색) · 기본 시간인 날은 '12/27(토) 기본 시간 09:00 ~ 18:00 · 시간 다른 날 n일' (회색)
          · 그날 시간 변경에 동의받아 지금 다른 시간이 적용 중이면 끝에 '· 지금 HH:MM ~ HH:MM 적용 중' (주황)
          · 날짜별 시간이 없는 공고·하루짜리 공고는 안 보임 (예전 화면 그대로) */}
      {dates.length > 1 && ownTimes.size > 0 && (() => {
        const own = ownTimes.get(date)
        const base = jobDay(job, date)
        const applied = hhmm(dayShift.start) !== hhmm(base.start_time) || hhmm(dayShift.end) !== hhmm(base.end_time)
        return (
          <p
            key={`dt-${date}`}
            className={`-mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 rounded-xl px-3 py-2 text-xs animate-[pop_0.25s_ease-out_both] motion-reduce:animate-none ${own ? 'bg-brand-50 text-brand-800' : 'bg-bg text-sub'}`}
            data-att-day-time={own ? 'own' : 'base'}
          >
            {own ? (
              <>
                <b className="whitespace-nowrap font-bold tabular-nums">⏰ {fmtDate(date)} {spanText(own.start, own.end)}</b>
                <span className="whitespace-nowrap text-brand-700/80 tabular-nums">· 기본 {spanText(job.start_time, job.end_time)}</span>
              </>
            ) : (
              <>
                <span className="whitespace-nowrap tabular-nums">
                  {fmtDate(date)} 기본 시간 <b className="font-semibold text-ink">{spanText(job.start_time, job.end_time)}</b>
                </span>
                <span className="whitespace-nowrap text-mute">· 시간 다른 날 {ownTimes.size}일</span>
              </>
            )}
            {applied && (
              <span className="whitespace-nowrap font-semibold text-amber-700 tabular-nums" data-att-day-time-applied>
                · 지금 {spanText(dayShift.start, dayShift.end)} 적용 중
              </span>
            )}
          </p>
        )
      })()}

      {/* ✏️ 정기 개선 2026-12-31 09:35 (새로 추가): 고른 날이 정해진 날 공휴일(신정·삼일절·어린이날·현충일·광복절·개천절·한글날·성탄절)이고
          이 회사가 '5인 이상 사업장'이면 한 줄 — 휴일 가산 50%는 앱이 자동으로 더하지 않으니 기록마다 '추가지급에 넣기'로 (급여 계산 규칙은 그대로)
          관리자 홈 '공휴일 근무' 할 일에서 #holiday-note로 옴 (HashFocus 테두리 · 새로 고침·주소로 오면 data-target-land 한 번 퍼짐 · 움직임 줄이기면 없음) · 5인 미만·평일은 안 보임 */}
      {fivePlus && holidayName(date) && (
        <>
          <HashFocus key={`hn|${date}`} prefix="holiday-note" />
          <p
            id="holiday-note"
            data-target-land
            className="-mt-2 flex scroll-mt-24 flex-wrap items-baseline gap-x-1.5 gap-y-0.5 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900 animate-[pop_0.25s_ease-out_both] data-[hash-focus]:ring-2 data-[hash-focus]:ring-amber-300 motion-reduce:animate-none"
          >
            <b className="whitespace-nowrap font-bold">🎌 {fmtDate(date)} {holidayName(date)}</b>
            <span className="whitespace-nowrap">· 5인 이상은 휴일 가산 50%</span>
            <span className="whitespace-nowrap text-amber-800/80">· 앱이 자동으로 더하지 않아요</span>
            <span className="whitespace-nowrap text-amber-800/80">· 기록 고치기에서 ‘추가지급에 넣기’</span>
          </p>
        </>
      )}

      {/* 근무시간 변경·퇴근 연장 (근무자 동의) */}
      {!['done', 'cancelled', 'draft'].includes(job.status) && job.end_date >= today && (
        <ShiftChange
          jobId={job.id}
          date={date}
          dateLabel={fmtDate(date)}
          canDay={date >= today}
          start={dayShift.start}
          end={dayShift.end}
          workers={apps
            .filter((a) => !a.available_dates || a.available_dates.includes(date))
            .map((a) => ({ id: a.user_id, name: a.user.name }))}
          open={openShift}
          // ✏️ 정기 개선 2026-11-27 23:35: 보낸 요청의 답 (위 '시간 변경 동의 · 대기 · 어려움'과 같은 기준) + 근무가 아직 안 끝난 날만 다시 알리기
          answers={(() => {
            const sc = roster.map((u) => changeOf.get(u)).filter((c): c is Change => !!c)
            return {
              agreed: sc.filter((c) => c.status === 'agreed').length,
              declined: sc.filter((c) => c.status === 'declined').length,
              waiting: sc.filter((c) => c.status === 'pending').map((c) => ({ id: c.user_id, name: users.get(c.user_id)?.name ?? '근무자' })),
            }
          })()}
          canRemind={!dayOver}
        />
      )}

      {/* 이날 확정 인원이 모집 인원보다 적으면: 이날 가능한 대기자로 바로 채우기 */}
      {shortOn(date) && !['done', 'cancelled', 'draft'].includes(job.status) && (
        <Link
          href={`/admin/jobs/${job.id}?tab=apps${dates.length > 1 ? `&day=${date}` : ''}`}
          className="flex items-center justify-between gap-2 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-200 transition active:scale-[0.99]"
        >
          {/* 날짜는 바로 위 날짜 칩에 있으니 빼고 한 줄로 (360px에서 'n명 부족'만 다음 줄로 떨어지던 것) */}
          <span className="min-w-0 whitespace-nowrap">
            {tbd ? (
              <>
                {/* 짧게 한 줄 (오른쪽 '이날 가능한 대기자 →'와 함께 360px에 들어가게 · 지원자 탭 칩과 같은 말) */}
                ⚠️ 확정 <b>0명</b>
              </>
            ) : (
              <>
                ⚠️ 확정 <b>{byDay[date]}</b>/{job.headcount}명 · <b>{job.headcount - byDay[date]}명 부족</b>
              </>
            )}
          </span>
          <span className="shrink-0 font-semibold whitespace-nowrap">{waitToday > 0 ? `대기자 ${waitToday}명 →` : '지원자 보기 →'}</span>
        </Link>
      )}

      {fullAsks.length > 1 && !['cancelled', 'draft'].includes(job.status) && (
        <form
          action={decideFullTimeAll.bind(null, job.id, date)}
          className="flex animate-pop items-center justify-between gap-2 rounded-2xl bg-violet-50 px-4 py-3 text-sm text-violet-900 ring-1 ring-violet-200"
          data-full-time-all
        >
          <span className="min-w-0">
            🙏 <b>시간 인정 요청 {fullAsks.length}건</b>
            <span className="block text-xs text-violet-800">일찍 끝났지만 근로조건대로</span>
          </span>
          <ConfirmSubmit className="chip-primary h-9 shrink-0 px-3.5 text-sm" confirmText={`${fullAsks.length}건 모두 인정?`} track="시간 인정 모두 인정">
            모두 인정
          </ConfirmSubmit>
        </form>
      )}

      {/* ✏️ 정기 개선 2026-12-10 00:35: 이날 만 18세 미만 근무자 한 칸 — '만 18세 미만 n명' + 이날 근무 시간에 걸리는 제한 칩(밤 10시~아침 6시 포함 · 7시간 넘음)
          + 이름(만 n세) 칩(누르면 아래 그 사람 줄로 · 근무 중이면 초록 점) + 짧은 안내 한두 줄. 제한이 있으면 빨강, 없으면 노랑.
          오늘 밤 9시 30분~아침 6시에 아직 근무 중이면 '밤 10시 전에 끝내 주세요 / 지금은 밤 시간이에요 · 근무 중 n명' 굵은 줄.
          나타날 때 pop 0.25s (움직임 줄이기면 없음) · 예전: 출퇴근 탭에는 나이 안내 없음 (지원자 탭의 '연소자' 칩만) */}
      {minors.length > 0 && (
        <div
          className={`animate-[pop_0.25s_var(--ease-spring)_both] rounded-2xl px-4 py-3 text-sm ring-1 motion-reduce:animate-none ${
            minorLimits.length ? 'bg-rose-50 text-rose-800 ring-rose-200/70' : 'bg-amber-50 text-amber-900 ring-amber-200/70'
          }`}
          data-att-minor={minorNight ? 'night' : minorLimits.length ? 'limit' : 'basic'}
        >
          <HashFocus key={`${view}|${pos ?? ''}|${st ?? ''}`} prefix="minor-" />
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <b className="font-semibold break-keep" data-att-minor-title>
              {minorLimits.length ? '🌙' : '📝'} 만 18세 미만 {minors.length}명
            </b>
            {minorLimits.map((l) => (
              <span key={l} className="rounded-full bg-white/70 px-2 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-rose-200" data-att-minor-limit>
                {l}
              </span>
            ))}
          </p>
          {minorNight && (
            <p className="mt-1 font-bold break-keep text-rose-700" data-att-minor-night>
              {nowMin >= 22 * 60 || nowMin < 6 * 60 ? '지금은 밤 시간(22~06시)이에요' : '밤 10시 전에 끝내 주세요'} · 근무 중 {minorsWorking.length}명
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5" data-att-minor-names>
            {minors.map((uid) => {
              const chip = (
                <>
                  {minorsWorking.includes(uid) && <span className="size-1.5 shrink-0 rounded-full bg-emerald-500" aria-label="근무 중" />}
                  <span className="max-w-[9rem] truncate">{users.get(uid)?.name ?? '알 수 없음'}</span>{' '}
                  <span className="shrink-0 font-normal opacity-80">만 {minorAge(uid)}세</span>
                </>
              )
              const cls = 'inline-flex min-w-0 items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold ring-1 ring-black/5 transition active:scale-95'
              const href = minorHref(uid)
              return href.startsWith('#') ? (
                <a key={uid} href={href} className={cls} data-att-minor-name={uid}>
                  {chip}
                </a>
              ) : (
                <Link key={uid} href={href} className={cls} data-att-minor-name={uid}>
                  {chip}
                </Link>
              )
            })}
          </div>
          <p className="mt-1.5 text-xs break-keep opacity-90" data-att-minor-sub>
            {dayEst && dayEst.nightMin > 0 && <span className="block">밤 근무는 본인 동의와 노동부 인가가 있어야 해요</span>}
            {dayEst && dayEst.paidMin > 420 && <span className="block">하루 7시간까지 · 합의하면 1시간 더</span>}
            <span className="block">친권자 동의서·가족관계증명서를 받았는지 확인해 주세요</span>
          </p>
        </div>
      )}

      {/* 이날 현황: 근무 중 · 종료 · 미출근 */}
      {/* ✏️ 정기 개선 2027-01-02 07:35: 공고 위 숫자 줄에서 누르고 내려오면 이 칸으로 (id·scroll-mt·data-target-land 더함 — 도착하면 테두리 한 번 0.3초, 움직임 줄이기면 없음) · 예전: <div className="card p-4"> */}
      <div id="att-stats" className="card scroll-mt-24 p-4" data-target-land>
        <div className="grid grid-cols-3 divide-x divide-line text-center">
          {(
            [
              // 지난 날짜에 퇴근이 없으면 '근무 중'이 아니라 '퇴근 기록 없음'
              // ✏️ 정기 개선 2026-11-29 16:36: 0명인 칸은 흐리게 (미출근 칸과 같게 · 숫자가 있는 칸이 먼저 보이게) — 예전: 근무 중 0은 초록 · 종료 0은 검정
              ['working', working, date < today ? (working ? 'text-amber-600' : 'text-mute') : working ? 'text-emerald-600' : 'text-mute'],
              ['done', done, done ? 'text-ink' : 'text-mute'],
              ['absent', absent.length, absent.length && !notYet ? 'text-rose-500' : 'text-mute'],
            ] as const
          ).map(([key, n, tone]) => {
            const inner = (
              <>
                <p className="text-xs font-semibold text-mute">{ST_LABEL[key]}</p>
                <p className={`mt-0.5 text-2xl font-extrabold ${tone}`}>
                  <LiveNumber value={n} />
                </p>
              </>
            )
            // 명단이 있으면 누를 수 있음: 그 상태인 사람만 보기 (한 번 더 누르면 전체)
            // (칸 사이 세로줄은 바깥 칸에 그대로 두고, 누르는 부분만 둥글게)
            return (
              <div key={key} className="px-1">
                {roster.length > 0 ? (
                  <Link
                    href={stHref(key)}
                    scroll={false}
                    data-att-stat={key}
                    aria-current={st === key ? 'true' : undefined}
                    aria-label={`${ST_LABEL[key]} ${n}명${st === key ? ' · 전체 보기' : '만 보기'}`}
                    className={`block rounded-xl py-1 transition active:scale-95 ${st === key ? 'bg-bg ring-1 ring-line' : ''}`}
                  >
                    {inner}
                  </Link>
                ) : (
                  inner
                )}
              </div>
            )
          })}
        </div>
        <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-bg">
          <div className="bg-emerald-500 transition-[width] duration-500" style={{ width: `${(working / Math.max(roster.length, 1)) * 100}%` }} />
          <div className="bg-ink/60 transition-[width] duration-500" style={{ width: `${(done / Math.max(roster.length, 1)) * 100}%` }} />
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-mute">
          <span>
            명단 {roster.length}명
            {/* 지각한 사람만 보기 (정산·평가 때 누가 늦었는지 바로) · 한 번 더 누르면 전체 */}
            {lateN > 0 && (
              <Link
                href={stHref('late')}
                scroll={false}
                data-att-stat="late"
                aria-current={st === 'late' ? 'true' : undefined}
                aria-label={`지각 ${lateN}명${st === 'late' ? ' · 전체 보기' : '만 보기'}`}
                className={`tap ml-1.5 inline-block whitespace-nowrap rounded-full px-1.5 font-bold text-rose-600 underline-offset-2 transition active:scale-95 ${st === 'late' ? 'bg-rose-50 ring-1 ring-rose-200' : 'hover:underline'}`}
              >
                · 지각 {lateN}
              </Link>
            )}
            {(() => {
              const late = absent.filter((u) => lateOf.has(u)).length
              const ask = absent.filter((u) => arriveOf.has(u)).length
              const sc = roster.map((u) => changeOf.get(u)).filter((c): c is Change => !!c)
              const agreed = sc.filter((c) => c.status === 'agreed').length
              const waiting = sc.filter((c) => c.status === 'pending').length
              const declined = sc.filter((c) => c.status === 'declined').length
              return (
                <>
                  {sc.length > 0 && (
                    <b className="ml-1.5 whitespace-nowrap text-brand-700">
                      · 시간 변경 동의 {agreed}
                      {waiting > 0 && ` · 대기 ${waiting}`}
                      {declined > 0 && ` · 어려움 ${declined}`}
                    </b>
                  )}
                  {late > 0 && <b className="ml-1.5 whitespace-nowrap text-amber-700">· 늦음 알림 {late}</b>}
                  {ask > 0 && <b className="ml-1.5 whitespace-nowrap text-brand-700">· 출근 요청 {ask}</b>}
                  {/* ✏️ 사용자 요청 2026-12-13 (2): 먼저 귀가 · 아파서 쉼 (있을 때만 · 아래 '아파서 쉼' 줄로) — 새로 추가 */}
                  {sickLeft > 0 && (
                    <b className="ml-1.5 whitespace-nowrap text-sky-700" data-att-sick-count="left">
                      · 🤒 먼저 귀가 {sickLeft}
                    </b>
                  )}
                  {/* ✏️ (3): 개인 사정은 '🙏 사정으로 쉼'으로 따로 (회색 · 같은 줄로) — 예전: sickRest.length 하나로 '🤒 아파서 쉼' */}
                  {restSick > 0 && (
                    <a href="#sick-rest" className="tap ml-1.5 inline-block whitespace-nowrap font-bold text-sky-700 underline-offset-2 hover:underline" data-att-sick-count="rest">
                      · 🤒 아파서 쉼 {restSick}
                    </a>
                  )}
                  {restPersonal > 0 && (
                    <a href="#sick-rest" className="tap ml-1.5 inline-block whitespace-nowrap font-bold text-slate-600 underline-offset-2 hover:underline" data-att-sick-count="rest-personal">
                      · 🙏 사정으로 쉼 {restPersonal}
                    </a>
                  )}
                </>
              )
            })()}
          </span>
          {date === today && <AutoRefresh />}
        </div>
      </div>

      {/* 할 일: 한 줄로 (넘치면 옆으로 넘김) */}
      {/* ✏️ 정기 개선 2026-12-28 09:35: 줄을 ChipRowMore로 감쌈 — 좁은 휴대폰에서 가려진 버튼 수를 오른쪽 끝 '+n ›'로 알려 주고 누르면 옆으로 밀림 (줄 모양·버튼·순서 그대로)
          예전: <div className="fade-x flex gap-1.5 overflow-x-auto pb-1"> … </div> */}
      {roster.length > 0 && (
        <ChipRowMore className="fade-x flex gap-1.5 overflow-x-auto pb-1">
          {/* ✏️ 정기 개선 2026-12-15 09:35: 출근 확인 요청이 2명 이상이면 맨 앞에 '모두 처리' (두 번 눌러 처리 · 각자 요청한 시각으로) — 새로 추가
              예전: 사람마다 카드 안 '출근 처리'를 하나씩 눌러야 했음 (한 명일 때는 카드 버튼 그대로) */}
          {askers.length >= 2 && (
            <form
              action={approveArrivalAll.bind(null, job.id, date)}
              id="arrive-all"
              data-arrive-all={askers.length}
              className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] rounded-full transition-shadow duration-200 data-[hash-focus]:ring-2 data-[hash-focus]:ring-brand-400 data-[hash-focus]:ring-offset-1 motion-reduce:animate-none"
              data-target-land
            >
              {/* ✏️ 정기 개선 2026-12-16 06:35: 멀리서 요청한 사람이 섞이면 칩 끝 '먼 곳 n' + 첫 누름 문구로 한 번 더 알림 (0.25초 톡 · 움직임 줄이기면 없음)
                  예전: confirmText={`${askers.length}명 모두 각자 요청한 시각으로 출근 처리할까요?`} · 칩 글자 '📍 출근 요청 n명 모두 처리'만 */}
              <ConfirmSubmit
                className="chip-primary"
                confirmText={farAskers > 0 ? `멀리서 요청한 ${farAskers}명도 있어요 · 그래도 모두 처리할까요?` : `${askers.length}명 모두 각자 요청한 시각으로 출근 처리할까요?`}
              >
                📍 출근 요청 {askers.length}명 모두 처리
                {farAskers > 0 && (
                  <span data-arrive-all-far={farAskers} className="ml-1.5 inline-block animate-pop rounded-full bg-rose-500 px-1.5 text-[11px] leading-4 font-bold text-white [animation-duration:250ms] motion-reduce:animate-none">
                    먼 곳 {farAskers}
                  </span>
                )}
              </ConfirmSubmit>
            </form>
          )}
          {started && absent.length > 0 && (
            // ✏️ 정기 개선 2026-12-31 14:35: ack 추가 — 누르면 '문자 앱을 열었어요 · 받는 사람 n명' 안내 (예전: ack 없음)
            <GroupContact
              ack
              copy={false}
              className={dayOver ? 'chip' : 'chip-primary'}
              phones={absent.map((u) => users.get(u)?.phone)}
              label={dayOver ? `기록 없음 ${absent.length}명 문자` : `미출근 ${absent.length}명 문자`}
              body={
                dayOver
                  ? `${smsHead(company, job.title)} ${fmtDate(date)} 근무의 출퇴근 기록이 없어요. 근무하셨다면 이 문자로 알려 주세요.`
                  : `${smsHead(company, job.title)} 출근 확인 부탁드립니다. 현장에 도착하면 앱에서 '근무 시작'을 눌러 주세요.`
              }
            />
          )}
          {/* 앱 문의함 + 휴대폰 알림으로 한 번에 (두 번 눌러 보냄). 늦는다고 알렸거나 출근 확인을 요청한 사람은 빼고
              문의 채팅에 근무 시작·종료 버튼이 함께 가서 근무자가 채팅에서 바로 누름 · 알림을 누르면 근무 버튼으로 */}
          {/* 근무 시간이 다 지난 날엔 안 보냄 (이미 끝난 근무에 '근무 시작'을 누르라고 하지 않게) */}
          {started && !dayOver && nudgeable > 0 && (
            <form action={nudgeWorkers.bind(null, job.id, 'clockin', date)} className="shrink-0">
              <ConfirmSubmit className="chip" confirmText={`${nudgeable}명에게 근무 시작 버튼을 보낼까요?`}>
                미출근 {nudgeable}명 · 근무 시작 버튼
              </ConfirmSubmit>
            </form>
          )}
          {working > 0 && (
            <form action={nudgeWorkers.bind(null, job.id, 'clockout', date)} className="shrink-0">
              <ConfirmSubmit className="chip" confirmText={`${working}명에게 근무 종료 버튼을 보낼까요?`}>
                근무 중 {working}명 · 근무 종료 버튼
              </ConfirmSubmit>
            </form>
          )}
          {/* ✏️ 정기 개선 2026-12-31 14:35: ack 추가 — 누르면 '문자 앱을 열었어요 · 받는 사람 n명' 안내 (예전: ack 없음) */}
          <GroupContact ack copy={false} className="chip" phones={roster.map((u) => users.get(u)?.phone)} label={`전체 ${roster.length}명 문자`} body={`${smsHead(company, job.title)} `} />
          <CopyButton text={roster.map((u) => phoneFmt(users.get(u)?.phone)).filter(Boolean).join(', ')} label="번호 복사" className="chip" />
          {/* 보고용 현황: 숫자만 (이름·번호 없이 바로 보낼 수 있게) */}
          <CopyButton text={statusText} label="현황 복사" className="chip" />
          {/* 단톡방·현장 공유용 명단: 배치별로 이름·연락처 */}
          <CopyButton
            text={[
              `[${job.title}] ${fmtDate(date)} 명단 ${roster.length}명`,
              ...[...new Set(ordered.map((u) => posOf(u)))].flatMap((p) => {
                const group = ordered.filter((u) => posOf(u) === p)
                return [
                  '',
                  `■ ${p || '미배치'} (${group.length})`,
                  ...group.map((u) => `${users.get(u)?.name ?? '알 수 없음'} ${phoneFmt(users.get(u)?.phone)}`.trim()),
                ]
              }),
            ].join('\n')}
            label="명단 복사"
            className="chip"
          />
          {/* 현장 인터넷이 안 될 때: 종이 출석부 (이름·배치·연락처·출근·퇴근·서명) */}
          <Link href={`/print/roster/${job.id}?date=${date}`} className="chip" data-roster-link>
            출석부 인쇄
          </Link>
          {working > 0 && (
            <form action={bulkClockOut.bind(null, job.id, date)} className="shrink-0">
              <ConfirmSubmit className="chip" confirmText={`${working}명 종료할까요?`}>
                미종료 일괄 종료
              </ConfirmSubmit>
            </form>
          )}
          {done > 0 && (
            // ✏️ 정기 개선 2026-12-14 18:35: id="confirm-day" + 정산 탭에서 오면 둘레 테두리 (0.2초 · 주소로 바로 오면 한 번 퍼짐 · 움직임 줄이기면 퍼짐 없음) — 예전: className="shrink-0"
            <form
              action={confirmDay.bind(null, job.id, date)}
              id="confirm-day"
              className="shrink-0 rounded-full transition-shadow duration-200 data-[hash-focus]:ring-2 data-[hash-focus]:ring-brand-400 data-[hash-focus]:ring-offset-1"
              data-target-land
            >
              <SubmitButton className="chip" pendingText="확정 중…">
                이날 근무 확정
              </SubmitButton>
            </form>
          )}
        </ChipRowMore>
      )}

      {/* 근로시간 일괄 조정 (사용자 요청 2026-11-07): 이날 기록이 있는 사람을 골라 출근·종료 시각을 한 번에 */}
      {dayAtts.length > 0 && (
        // ✏️ 정기 개선 2026-11-27 11:36: 정산 탭에서 '한 번에 고치기'로 오면 펼친 채 · 테두리 한 번 (0.3초 · 움직임 줄이기면 globals.css 전체 규칙으로 바로)
        <details
          id="bulk-adjust"
          open={bulk?.length ? true : undefined}
          className={`card scroll-mt-24 p-0 ${bulk?.length ? 'animate-[flash-ring_0.3s_ease-out_1]' : ''}`}
          data-bulk-adjust
        >
          {/* ✏️ 정기 개선 2026-12-31 16:35: 아래 '근무 시간 한 번에 고치기'(여러 날)와 헷갈리지 않게 오른쪽 끝에 작은 '이날' 표 (::after · 제목 글자는 그대로)
              (예전 className: "flex cursor-pointer items-center gap-2 px-4 py-3 font-bold") */}
          <summary
            data-sub="이날"
            className="flex cursor-pointer items-center gap-2 px-4 py-3 font-bold after:ml-auto after:shrink-0 after:rounded-full after:bg-bg after:px-2 after:py-0.5 after:text-[11px] after:font-semibold after:text-sub after:content-[attr(data-sub)]"
          >
            {/* 위 '근무시간 변경'(시계)과 구분: 기록 고치기는 연필 — 정기 개선 2026-11-22 20:35 */}
            <Icon name="pen" className="text-brand-600" /> 여러 명 시간 한 번에 고치기
          </summary>
          <div className="border-t border-line px-4 py-3.5">
            <BulkAdjust
              action={bulkAdjustTimes.bind(null, job.id, date)}
              people={dayAtts.map((a) => ({
                uid: a.user_id,
                name: users.get(a.user_id)?.name ?? '알 수 없음',
                inText: kstTime(a.adj_in ?? a.clock_in),
                outText: a.adj_out ?? a.clock_out ? kstTime((a.adj_out ?? a.clock_out)!) : null,
                paid: a.paid,
              }))}
              startText={hhmm(dayShift.start)}
              endText={hhmm(dayShift.end)}
              initialPicked={bulk ?? undefined}
              initialIn={bulk?.length ? (bulkIn ?? undefined) : undefined}
              backHref={bulk?.length && fromPay ? `/admin/jobs/${job.id}?tab=pay` : undefined}
            />
          </div>
        </details>
      )}

      {/* 배치별 보기 (배치를 하나라도 정했을 때만) */}
      {positions.length > 0 && roster.length > 0 && (
        // ✏️ 정기 개선 2026-12-04 13:36: data-pos-row 표시만 더함 (점검용 · 예전: 표시 없음)
        <div data-pos-row className="fade-x flex gap-1.5 overflow-x-auto pb-1">
          {(
            [
              [null, '전체', roster.length],
              ...positions.map((p) => [p, p, roster.filter((u) => posOf(u) === p).length] as const),
              ['-', '미배치', roster.filter((u) => !posOf(u)).length],
            ] as const
          ).map(([value, label, n]) => (
            <Link
              key={label}
              href={posHref(value)}
              // ✏️ 정기 개선 2026-12-04 13:36: 고른 칩 표시(data-chip-on·aria-current) — 아래 KeepChipInView가 그 칩을 줄 안으로 데려옴 (예전: 표시 없음)
              data-chip-on={pos === value ? '' : undefined}
              aria-current={pos === value ? 'true' : undefined}
              // ✏️ 정기 개선 2026-12-04 13:36: 0명인 배치('미배치 0' 등)는 글자를 흐리게 (고른 칩은 그대로 · 누를 수 있음 · 예전: 다른 칩과 같은 색)
              data-pos-zero={n === 0 && pos !== value ? '' : undefined}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] font-semibold transition active:scale-95 ${
                pos === value ? 'bg-brand-600 text-white' : `bg-white ring-1 ring-line ${n === 0 ? 'text-mute' : 'text-sub'}`
              }`}
            >
              {label} {n}
            </Link>
          ))}
          {/* ✏️ 정기 개선 2026-12-04 13:36: 배치가 많아 고른 배치 칩이 360px 줄 밖에 숨어 있으면 가운데로 (날짜 줄과 같은 KeepChipInView · 움직임 줄이기면 바로) */}
          <KeepChipInView on={pos ?? 'all'} />
        </div>
      )}
      <datalist id={`pos-${job.id}`}>
        {positions.map((p) => (
          <option key={p} value={p} />
        ))}
      </datalist>

      {/* ✏️ 사용자 요청 2026-12-28 "여러 일 한탭에서 여러일자 / 여러사람 동시에 다르게 조정가능하게 해줘" (새로 추가):
          여러 날·여러 명 근무 시간을 한 화면에서 고치는 표로 가는 입구 (기록이 있을 때 · 출석 체크 보기에서는 숨김 · 예전: 한 사람씩 '기록 보기 · 수정'만) */}
      {atts.length > 0 && view !== 'check' && (
        <Link
          href={`/admin/jobs/${job.id}?tab=att&view=sheet&date=${date}`}
          className="card-link flex items-center gap-3 !py-3"
          data-att-sheet-link
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
            <Icon name="pen" />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block truncate text-[15px]">근무 시간 한 번에 고치기</b>
            <span className="block truncate text-xs text-mute">
              여러 날 · 여러 명을 한 화면에서 · 기록 {atts.length}건
            </span>
          </span>
          <span aria-hidden className="shrink-0 text-lg text-mute">
            ›
          </span>
        </Link>
      )}
      {/* 보기: 자세한 목록 / 얼굴 명단 (입구에서 얼굴로 확인) / 출석 체크 (오늘: 체크 → 한 번에 시작·종료) */}
      {roster.length > 0 && (
        <div className="flex gap-1 rounded-xl bg-white p-1 text-sm font-semibold ring-1 ring-line" data-att-views>
          {(
            [
              ['list', '자세히', null],
              ['faces', '얼굴 명단', 'users'],
              ...(canCheck ? ([['check', '출석 체크', 'check']] as const) : []),
            ] as const
          ).map(([v, label, icon]) => (
            <Link
              key={v}
              href={viewHref(v)}
              scroll={false}
              data-view={v}
              className={`flex flex-1 items-center justify-center gap-1 rounded-lg py-1.5 whitespace-nowrap transition ${view === v ? 'bg-ink text-white' : 'text-mute'}`}
            >
              {icon && <Icon name={icon} />}
              {label}
            </Link>
          ))}
        </div>
      )}
      {/* 상태로 거르는 중이면: 무엇만 보는 중인지 + 전체로 돌아가기 */}
      {st && roster.length > 0 && (
        <p className="flex animate-pop items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 text-sm ring-1 ring-line" data-att-stat-on={st}>
          <span className="min-w-0 truncate">
            <b>{ST_LABEL[st]}</b> {shown.length}명만 보는 중
          </span>
          <Link href={hrefOf(pos, view, null)} scroll={false} className="shrink-0 font-semibold text-brand-600">
            전체 보기
          </Link>
        </p>
      )}
      {view === 'check' && (
        <RollCall
          people={shown.map((uid) => {
            const a = byUser.get(uid)
            const late = lateOf.get(uid)
            return {
              id: uid,
              name: users.get(uid)?.name ?? '알 수 없음',
              photoAt: users.get(uid)?.photo_at ?? null,
              pos: posOf(uid),
              state: !a ? 'absent' : !a.clock_out ? 'working' : 'done',
              hint: a ? undefined : arriveOf.has(uid) ? '출근 요청' : late ? `${minutesText(late.minutes)} 늦음` : undefined,
              busy: a ? undefined : busyNow.get(uid)?.title, // ✏️ 사용자 요청 2026-12-12: 다른 공고 근무 중
            }
          })}
          start={bulkClockIn.bind(null, job.id, date)}
          end={bulkClockOutPicked.bind(null, job.id, date)}
          startTime={hhmm(dayShift.start)}
          startPassed={Date.now() >= kstAt(date, dayShift.start).getTime()}
        />
      )}
      {view === 'faces' && (
        <div className="stagger grid grid-cols-3 gap-1.5 sm:grid-cols-5 lg:grid-cols-6" data-faces-grid>
          {shown.map((uid) => {
            const u = users.get(uid)
            const a = byUser.get(uid)
            const label = !a ? (arriveOf.has(uid) ? '출근 요청' : lateOf.has(uid) ? '늦음 알림' : notYet ? '출근 전' : '미출근') : !a.clock_out ? (date < today ? '퇴근 기록 없음' : '근무 중') : '종료'
            const cls = !a
              ? arriveOf.has(uid)
                ? 'bg-brand-600 text-white'
                : lateOf.has(uid)
                  ? 'bg-amber-100 text-amber-800'
                  : notYet
                    ? 'bg-gray-100 text-mute'
                    : 'bg-rose-50 text-rose-600'
              : !a.clock_out
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-gray-100 text-sub'
            return (
              <div key={uid} className="card flex min-w-0 flex-col items-center px-1.5 py-2.5 text-center">
                {/* 사진을 누르면 크게 (입구에서 얼굴 확인) */}
                <Avatar id={uid} name={u?.name ?? '?'} photoAt={u?.photo_at} size="lg" />
                <p className="mt-1.5 w-full truncate text-[14px] leading-tight font-bold">{u?.name ?? '알 수 없음'}</p>
                <p className="w-full truncate text-[11px] leading-tight font-semibold text-brand-700">{posOf(uid) ? `📍 ${posOf(uid)}` : '\u00a0'}</p>
                <span className={`badge mt-1 max-w-full truncate px-2 text-[11px] ${cls}`}>{label}</span>
              </div>
            )
          })}
        </div>
      )}

      <div className={`stagger space-y-2 ${view !== 'list' ? 'hidden' : ''}`}>
        {/* 빈 화면: 다음에 할 일 (이날 가능한 대기자가 있으면 확정하러, 없으면 지원자 탭 안내) */}
        {roster.length === 0 && (
          <Empty icon="🗓️" title="이날 근무 명단이 없어요">
            {waitToday > 0 ? (
              <Link href={`/admin/jobs/${job.id}?tab=apps`} className="font-semibold text-brand-600" data-empty-next="apps">
                대기 {waitToday}명 확정하러 가기 →
              </Link>
            ) : (
              '지원자를 확정하면 여기에 보여요'
            )}
          </Empty>
        )}
        {roster.length > 0 && shown.length === 0 && <div className="card py-8 text-center text-mute">{st ? `${ST_LABEL[st]}인 사람이 없어요.` : '이 배치에는 아직 사람이 없어요.'}</div>}
        {shown.map((uid) => {
          const u = users.get(uid)
          const a = byUser.get(uid)
          const pay = a ? calcDay(job, a) : null
          const far = (d: number | null) => d != null && d > job.gps_radius_m
          // ✏️ 정기 개선 2026-12-16 10:35: 현장에서 많이 먼 곳(반경보다 300m(또는 반경) 넘게 더)에서 누른 출근·퇴근 (새로 추가 · 기준은 정산 탭 '먼 곳에서 누른 출퇴근'과 같은 arriveFar)
          //   farSides = 그 기록에서 많이 먼 쪽들(먼 순서) → '위치 벗어남' 배지 뒤 '· 퇴근 약 12km' · farFix = 그중 아직 시간을 안 고쳤고 지급 전인 쪽 → 기록 칸 안내 줄
          const farSides = !a
            ? []
            : [
                { side: '출근' as const, m: a.in_distance_m, fixed: !!a.adj_in },
                { side: '퇴근' as const, m: a.clock_out ? a.out_distance_m : null, fixed: !!a.adj_out },
              ]
                .filter((x): x is { side: '출근' | '퇴근'; m: number; fixed: boolean } => x.m != null && ['mid', 'far'].includes(arriveFar(x.m, job.gps_radius_m)))
                .sort((x, y) => y.m - x.m)
          const farFix = a && !a.paid ? farSides.filter((x) => !x.fixed) : []
          // ✏️ 정기 개선 2026-12-20 12:35 (새로 추가): 예정 종료보다 일찍 끝난 기록 — 정산 탭 '일찍 끝난 근무'와 같은 기준 (그 기록의 예정 종료 · 동의한 변경 · 밤샘은 다음 날)
          //   shortMin = 예정 종료 − 종료(고친 종료가 있으면 그것) · 10분 넘으면 기록 줄에 '일찍 끝남 n' 배지
          //   먼저 귀가(아파서·다쳐서·개인 사정)·귀가 조치는 따로 배지가 있어 뺌 · 근무 중·퇴근 없음도 뺌
          //   shortFix = 60분 넘게 일찍 · 종료를 아직 안 고침 · 지급 전 (정산 탭 상자에 드는 기록) → 배지를 누르면 기록 칸이 열리고 안내 한 줄 · 금액 계산은 그대로
          const shortEnd = a?.clock_out ? scheduledEnd(shiftOf(job, a), a.work_date).getTime() : 0
          const shortMin = a?.clock_out && !sickOf(a.note) && !a.note?.startsWith(DISMISS_NOTE) ? Math.round((shortEnd - Date.parse(a.adj_out ?? a.clock_out)) / 60_000) : 0
          const shortFix = !!a && shortMin > 60 && !a.adj_out && !a.paid
          // ✏️ 정기 개선 2026-12-22 00:35 (새로 추가): 예정 시작보다 1시간 넘게 늦게 누른 근무 시작 — 정산 탭 '늦게 시작한 근무'와 같은 기준 (그 기록의 예정 시작 · 동의한 변경)
          //   lateMin = 근무 시작을 누른 시각 − 예정 시작 (아래 '지각 n' 배지와 같은 계산) · lateFix = 60분 넘게 · 출근을 아직 안 고침 · 지급 전 · 긴급 QR 합류가 아님
          //   → '지각 n' 배지를 누르면 기록 칸이 열리고 안내 한 줄 · 금액 계산은 그대로 (시작 뒤만 들어감)
          const lateStart = a ? kstAt(a.work_date, shiftOf(job, a).start_time).getTime() : 0
          const lateMin = a ? Math.round((Date.parse(a.clock_in) - lateStart) / 60_000) : 0
          const lateFix = !!a && lateMin > 60 && !a.adj_in && !a.paid && appOf.get(uid)?.admin_memo !== EMERGENCY_MEMO
          const late = !a ? lateOf.get(uid) : undefined
          const ask = !a ? arriveOf.get(uid) : undefined
          // ✏️ 사용자 요청 2026-12-22 (새로 추가): 이 사람 카드에 보일 '상황별 버튼' — 아래 칸들이 나오는 조건과 똑같이 고름 (보이는 칸·조건은 그대로)
          //   근무 중: 기록 수정 · 먼저 귀가 · 귀가 조치 / 끝남: 기록 보기 · 수정 / 출근 전: 출퇴근 등록(그날부터) · 못 와요
          //   actAt = 버튼 줄에서 몇 번째 칸인지 (칸 너비를 똑같이 나눔 · 사이 6px)
          const actKeys = [
            a ? 'rec' : date > today ? '' : 'add',
            a && !a.clock_out ? 'sick' : '',
            a && !a.clock_out ? 'dismiss' : '',
            !a && appOf.get(uid) && job.status !== 'cancelled' && job.status !== 'draft' ? 'sickday' : '',
          ].filter(Boolean)
          const actAt = (k: string) => ({
            left: `calc((100% + 6px) * ${actKeys.indexOf(k)} / ${actKeys.length})`,
            width: `calc((100% - ${6 * (actKeys.length - 1)}px) / ${actKeys.length})`,
          })
          const status = !a
            ? ask
              ? { label: '출근 요청', cls: 'bg-brand-600 text-white' }
              : late
                ? { label: `${minutesText(late.minutes)} 늦음`, cls: 'bg-amber-100 text-amber-800' }
                : notYet
                  ? { label: '출근 전', cls: 'bg-gray-100 text-mute' }
                  : { label: '미출근', cls: 'bg-rose-50 text-rose-600' }
            : !a.clock_out
              ? // 지난 날짜인데 퇴근이 없으면 '근무 중'이 아니라 고칠 일
                date < today
                ? { label: '퇴근 기록 없음', cls: 'bg-amber-100 text-amber-800' }
                : { label: '근무 중', cls: 'bg-emerald-50 text-emerald-700' }
              : a.confirmed
                ? { label: '확정', cls: 'bg-ink text-white' }
                : { label: '종료', cls: 'bg-gray-100 text-sub' }
          return (
            <div
              key={uid}
              id={`att-${uid}`}
              data-att-row={uid}
              // ✏️ 정기 개선 2026-12-10 00:35: 위 '만 18세 미만' 이름 칩으로 내려오면 이 줄 테두리 (has-[data-hash-focus] · 0.2초) — 예전: 없음
              // ✏️ 사용자 요청 2026-12-12: 방금 '다시 근무 중으로' 되돌린 줄은 초록 테두리 + 0.32초 톡 (움직임 줄이기면 톡 없음) — 예전: fix만
              className={`card scroll-mt-24 transition-shadow duration-200 has-[[data-hash-focus]]:ring-2 has-[[data-hash-focus]]:ring-rose-300 ${compact ? 'p-3' : 'p-4'} ${fix === uid ? 'animate-pop ring-2 ring-amber-300' : reopened === uid ? 'animate-pop ring-2 ring-emerald-300 motion-reduce:animate-none' : ''}`}
              data-att-reopened={reopened === uid ? '' : undefined}
            >
              {(() => {
                const head = (
                  // ✏️ 정기 개선 2026-12-10 00:35: 만 18세 미만이면 id="minor-…" (위 이름 칩이 가리키는 곳) — 예전: id 없음
                  <div className="flex items-center gap-3" id={minorAge(uid) !== null ? `minor-${uid}` : undefined}>
                    {/* 얼굴 사진 (눌러서 크게) + 오른쪽 아래 상태 점 */}
                    <span className="relative shrink-0">
                      <Avatar id={uid} name={u?.name ?? '?'} photoAt={u?.photo_at} size="lg" />
                      <span className="absolute right-0 bottom-0 flex size-3.5 rounded-full ring-2 ring-white">
                        {a && !a.clock_out && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />}
                        <span className={`relative inline-flex size-3.5 rounded-full ${!a ? 'bg-gray-300' : !a.clock_out ? 'bg-emerald-500' : a.confirmed ? 'bg-ink' : 'bg-brand-500'}`} />
                      </span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/workers/${uid}`} className="block truncate text-[17px] font-bold">
                        {u?.name ?? '알 수 없음'}
                      </Link>
                      {appOf.get(uid) && <PositionInput appId={appOf.get(uid)!.id} value={appOf.get(uid)!.position} listId={`pos-${job.id}`} />}
                      {appOf.get(uid)?.admin_memo === EMERGENCY_MEMO && <span className="badge mt-1 mr-1 bg-rose-600 text-white">
                          <Icon name="qr" /> 긴급 투입
                        </span>}
                      {job.contract_method !== 'app' && appOf.get(uid) && !appOf.get(uid)!.contract_received_at && (
                        <Link href={`/admin/jobs/${job.id}?tab=docs`} className="badge mt-1 bg-rose-50 text-rose-600">
                          <Icon name="file" /> 계약서 미수령
                        </Link>
                      )}
                      {unsigned.has(uid) && (
                        <Link href={`/admin/jobs/${job.id}?tab=docs#unsigned`} className="badge mt-1 bg-rose-50 text-rose-600 transition active:scale-95" data-att-unsigned>
                          <Icon name="pen" /> 서명 안 함
                        </Link>
                      )}
                      {/* ✏️ 정기 개선 2026-12-26 00:35 (새로 추가): '서명 안 함' 옆 '알림' — 이 사람에게만 서명 요청 (10분 안에 보냈으면 '✓ 방금 알림') */}
                      {signAsk(uid, 'mt-1 ml-1')}
                      {/* ✏️ 정기 개선 2026-12-10 00:35: 만 18세 미만 배지 (이날 근무에 제한이 걸리면 빨강, 아니면 노랑 · 위 '만 18세 미만' 칸과 같은 기준) — 예전: 없음 */}
                      {minorAge(uid) !== null && (
                        <span className={`badge mt-1 ml-1 ${minorLimits.length ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`} data-att-minor-badge>
                          만 {minorAge(uid)}세
                        </span>
                      )}
                    </div>
                    <span className={`badge shrink-0 ${status.cls}`}>{status.label}</span>
                  </div>
                )
                const rest = (
                  <>
                  {/* ✏️ 정기 개선 2026-12-23 20:35 (새로 추가): 오늘 아직 출근 기록이 없는데 지금 다른 곳에서 근무 중인 사람 — 카드 폭 전체 한 칸
                      (첫 줄 = 공고·회사 이름 크게, 둘째 줄 = 이 회사 다른 공고/다른 회사 · 지금 근무 중 · 시작 시각)
                      이 회사 다른 공고면 눌러서 그 공고 출퇴근 줄로, 내 다른 회사면 보여 주기만 · 0.25초 톡 · 움직임 줄이기면 없음 */}
                  {!a && liveElse.has(uid) && (() => {
                    const l = liveElse.get(uid)!
                    const cls = 'mt-2.5 flex items-center gap-2.5 rounded-xl bg-sky-50 px-3 py-2 text-sky-900 animate-pop [animation-duration:250ms] motion-reduce:animate-none'
                    const body = (
                      <>
                        <span aria-hidden className="shrink-0 text-base">🏃</span>
                        <span className="min-w-0 flex-1 leading-tight">
                          <b className="block truncate text-sm" data-live-name>{l.co ? companyParts(l.co.name).core : `‘${l.title}’`}</b>
                          <span className="block truncate text-xs text-sky-700 tabular-nums" data-live-sub>{l.co ? '다른 회사' : '이 회사 다른 공고'} · 지금 근무 중 · {liveWhen(l)}</span>
                        </span>
                        {!l.co && <span className="shrink-0 text-xs font-semibold text-sky-700">보기 ›</span>}
                      </>
                    )
                    return l.co ? (
                      <div className={cls} title={`지금 ${l.co.name}에서 근무 중 · ${liveWhen(l)}`} data-att-live-else="sib">{body}</div>
                    ) : (
                      <Link href={`/admin/jobs/${l.jobId}?tab=att&date=${l.day}#att-${uid}`} className={`${cls} transition active:scale-[0.98]`} title={`지금 ‘${l.title}’에서 근무 중 · ${liveWhen(l)}`} data-att-live-else="same">
                        {body}
                      </Link>
                    )
                  })()}
                  {/* 근무시간 변경 동의 */}
                  {(() => {
                    const c = changeOf.get(uid)
                    if (!c) return null
                    const to = `${hhmm(c.start_time)}~${hhmm(c.end_time)}`
                    const scope = c.work_date ? '' : '전체 일정 '
                    if (c.status === 'agreed')
                      return (
                        <p className="mt-2.5 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                          ✓ {scope}
                          <b>{to}</b> 동의{c.answered_by && c.answered_by !== uid ? ' (현장 동의)' : ''} · {c.answered_at ? kstTime(c.answered_at) : ''}
                        </p>
                      )
                    if (c.status === 'declined')
                      return (
                        <p className="mt-2.5 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">
                          ✕ {scope}
                          {to} 변경 어려움 · {c.work_date ? `원래 ${hhmm(c.prev_end)}에 종료` : '확정 취소됨'}
                        </p>
                      )
                    return (
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
                        <span className="min-w-0 flex-1">
                          <Icon name="clock" /> {scope}
                          <b>{to}</b> 변경 · 근무자 동의 기다리는 중
                        </span>
                        <form action={answerShiftByAdmin.bind(null, c.id)}>
                          <ConfirmSubmit className="chip h-8 px-3 text-xs" confirmText="현장에서 동의받았나요?">
                            현장 동의 받음
                          </ConfirmSubmit>
                        </form>
                      </div>
                    )
                  })()}

                  {/* 현장 위치 확인이 안 된 근무자의 출근 확인 요청: 요청 시각으로 바로 출근 처리 */}
                  {ask && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-sm ring-1 ring-brand-100">
                      <span className="min-w-0 flex-1 text-brand-700">
                        📍 <b>{ask.at}</b> 현장 도착 · 위치 확인 실패{ask.distance != null ? ` (약 ${ask.distance.toLocaleString()}m로 잡힘)` : ''}
                        {/* ✏️ 정기 개선 2026-12-15 09:35: 오늘이면 요청한 지 얼마나 됐는지 (10분 넘으면 주황) — 새로 추가 */}
                        {date === today &&
                          (() => {
                            const waitMin = Math.max(0, Math.floor((Date.now() - new Date(ask.iso).getTime()) / 60_000))
                            return (
                              <span data-arrive-wait-min={waitMin} className={`ml-1 inline-block whitespace-nowrap rounded-full px-1.5 text-xs font-bold ${waitMin >= 10 ? 'bg-amber-100 text-amber-800' : 'bg-white/70 text-brand-700'}`}>
                                {waitMin < 1 ? '방금 요청' : `${waitMin}분째 기다려요`}
                              </span>
                            )
                          })()}
                      </span>
                      <form action={approveArrival.bind(null, job.id, uid, date)}>
                        <SubmitButton className="chip-primary h-8 px-3 text-xs" pendingText="처리 중…">
                          {ask.at} 출근 처리
                        </SubmitButton>
                      </form>
                      {/* ✏️ 정기 개선 2026-12-16 06:35 (새로 추가): 잡힌 거리 막대 + 한 줄 판단 — 출근 처리 전에 '현장 근처인지, 멀리서 누른 건지' 바로 보이게
                          초록 칸 = 허용 반경 · 점 = 요청할 때 잡힌 위치 (반경 끝에서 점까지 0.25초에 자람 · 점은 톡 · 움직임 줄이기면 없음)
                          반경 근처(실내·지하에서 흔함) 초록 / 반경 밖 2km 안 주황 / 2km 넘게 빨강 + '전화로 확인' / 못 읽음 회색
                          거리 숫자는 위 줄 '(약 1,234m로 잡힘)' 그대로 (여기선 되풀이 안 함) · 공고에 좌표가 없으면 이 줄 없음 · 출근 처리 규칙·버튼은 그대로
                          예전: 위 줄 끝 '(약 1,234m로 잡힘)'만 */}
                      {job.lat != null &&
                        job.lng != null &&
                        (() => {
                          const r = job.gps_radius_m
                          const d = ask.distance
                          const kind = arriveFar(d, r)
                          const span = Math.max(d ?? 0, r) * 1.12
                          const zone = Math.min(80, Math.max(8, (r / span) * 100))
                          const me = d == null ? 0 : kind === 'in' ? Math.max(4, Math.min(zone - 2, (d / span) * 100)) : Math.min(94, Math.max(zone + 6, (d / span) * 100))
                          const tel = u?.phone?.replace(/\D/g, '')
                          const tone = kind === 'far' ? 'text-rose-700' : kind === 'mid' ? 'text-amber-800' : kind === 'none' ? 'text-sub' : 'text-emerald-700'
                          return (
                            <div
                              data-arrive-dist={kind}
                              title={d != null ? `행사장에서 약 ${d.toLocaleString('ko-KR')}m로 잡혔어요 (허용 반경 ${r.toLocaleString('ko-KR')}m)${kind === 'near' ? ' · 실내·지하에서는 이만큼 멀게 잡히곤 해요' : ''}` : '요청할 때 위치를 읽지 못했어요 (위치 꺼짐 등)'}
                              className="flex w-full basis-full items-center gap-2 text-xs"
                            >
                              {d != null && (
                                <span aria-hidden className="relative h-1.5 w-14 shrink-0 rounded-full bg-white ring-1 ring-brand-100">
                                  <span className="absolute inset-y-0 left-0 rounded-full bg-emerald-400" style={{ width: `${zone}%` }} />
                                  {kind !== 'in' && (
                                    <span
                                      className={`absolute inset-y-0 origin-left animate-grow rounded-r-full [animation-delay:0ms] [animation-duration:250ms] motion-reduce:animate-none ${kind === 'far' ? 'bg-rose-200' : kind === 'mid' ? 'bg-amber-200' : 'bg-emerald-200'}`}
                                      style={{ left: `${zone}%`, width: `${me - zone}%` }}
                                    />
                                  )}
                                  <span
                                    data-arrive-dot
                                    className={`absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 animate-pop rounded-full ring-2 ring-white [animation-delay:150ms] [animation-duration:250ms] motion-reduce:animate-none ${kind === 'far' ? 'bg-rose-500' : kind === 'mid' ? 'bg-amber-500' : 'bg-emerald-600'}`}
                                    style={{ left: `${me}%` }}
                                  />
                                </span>
                              )}
                              <span className={`min-w-0 flex-1 break-keep font-semibold ${tone}`} data-arrive-dist-text>
                                {kind === 'none'
                                  ? '위치를 못 읽었어요'
                                  : kind === 'in'
                                    ? `반경 ${distText(r)} 안`
                                    : kind === 'near'
                                      ? '반경 근처 · 실내면 흔해요'
                                      : kind === 'mid'
                                        ? `반경 ${distText(r)} 밖`
                                        : null}
                                {kind === 'far' &&
                                  (tel ? (
                                    <a href={`tel:${tel}`} className="underline-offset-2 hover:underline" data-arrive-call>
                                      멀어요 · 전화로 확인 ›
                                    </a>
                                  ) : (
                                    '멀어요 · 전화로 확인해 주세요'
                                  ))}
                              </span>
                            </div>
                          )
                        })()}
                    </div>
                  )}
                  {late && !ask && (
                    <p className="mt-2.5 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
                      <Icon name="clock" /> {late.at}에 알림 · 약 {minutesText(late.minutes)} 늦음, <b>{late.eta} 도착 예정</b>
                      {late.reason && <span className="text-amber-800"> · {late.reason}</span>}
                    </p>
                  )}

                  {a && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-sm">
                      <span className="font-semibold tabular-nums">
                        {kstTime(a.adj_in ?? a.clock_in)} ~ {a.adj_out ?? a.clock_out ? kstTime((a.adj_out ?? a.clock_out)!) : date < today ? '퇴근 기록 없음' : '근무 중'}
                      </span>
                      {pay && !pay.incomplete && (
                        <span className="text-sub">
                          · {minutesText(pay.paidMin)} · {won(pay.gross)}
                        </span>
                      )}
                      {(() => {
                        const diff = (new Date(a.clock_in).getTime() - kstAt(a.work_date, shiftOf(job, a).start_time).getTime()) / 60_000
                        // ✏️ 정기 개선 2026-12-22 00:35: 1시간 넘게 늦고 아직 안 고친 지급 전 기록(긴급 QR 합류 제외)이면 배지를 눌러 이 사람 기록 칸을 엶 ('· 보기 ›' · 이미 열려 있으면 그냥 배지)
                        //   예전: if (diff > 5) return <span className="badge bg-rose-50 text-rose-600">지각 {minutesText(Math.round(diff))}</span> (색·글자·조건은 그대로)
                        if (diff > 5 && lateFix && fix !== uid)
                          return (
                            <Link
                              href={`/admin/jobs/${job.id}?tab=att&date=${date}&fix=${uid}#att-${uid}`}
                              className="badge bg-rose-50 text-rose-600 transition active:scale-95"
                              data-att-late={lateMin}
                            >
                              지각 {minutesText(Math.round(diff))} · 보기 ›
                            </Link>
                          )
                        if (diff > 5) return <span className="badge bg-rose-50 text-rose-600">지각 {minutesText(Math.round(diff))}</span>
                        // ✏️ 정기 개선 2026-11-27 09:36: 시작 전 근무를 급여에 넣는 공고에서 1시간 넘게 일찍 찍힌 출근(아직 안 고침 · 지급 전)은
                        // 배지를 누르면 이 사람 기록 고치기 칸이 열림 ('출근을 HH:MM로 맞추기' 버튼이 있는 곳 · 정산 탭 '일찍 찍힌 출근'과 같은 기준)
                        if (diff < -60 && !job.early_clamp && !a.adj_in && !a.paid)
                          return (
                            <Link
                              href={`/admin/jobs/${job.id}?tab=att&date=${date}&fix=${uid}#att-${uid}`}
                              className="badge bg-sky-50 text-sky-700 transition active:scale-95"
                              data-att-early-fix
                            >
                              조기 {minutesText(Math.round(-diff))} · 고치기 ›
                            </Link>
                          )
                        if (diff < -10) return <span className="badge bg-sky-50 text-sky-700">조기 {minutesText(Math.round(-diff))}{job.early_clamp ? '(미인정)' : ''}</span>
                        return null
                      })()}
                      {/* ✏️ 정기 개선 2026-12-20 12:35 (새로 추가): 예정 종료보다 10분 넘게 일찍 끝남 → '일찍 끝남 n' (남색 · 정산 탭 '일찍 끝난 근무'와 같은 색)
                          1시간 넘고 아직 안 고친 지급 전 기록이면 배지를 눌러 이 사람 기록 칸을 엶 ('· 보기 ›' · 이미 열려 있으면 그냥 배지) */}
                      {shortMin > 10 &&
                        (shortFix && fix !== uid ? (
                          <Link
                            href={`/admin/jobs/${job.id}?tab=att&date=${date}&fix=${uid}#att-${uid}`}
                            className="badge bg-indigo-50 text-indigo-700 transition active:scale-95"
                            data-att-short={shortMin}
                          >
                            일찍 끝남 {minutesText(shortMin)} · 보기 ›
                          </Link>
                        ) : (
                          <span className="badge bg-indigo-50 text-indigo-700" data-att-short={shortMin}>
                            일찍 끝남 {minutesText(shortMin)}
                          </span>
                        ))}
                      {(a.adj_in || a.adj_out) && <span className="badge bg-amber-50 text-amber-700">보정</span>}
                      {a.source === 'admin' && <span className="badge bg-gray-100 text-sub">관리자 등록</span>}
                      {/* ✏️ 정기 개선 2026-12-16 10:35: 많이 먼 쪽은 '· 퇴근 약 12km'를 뒤에 붙임 (보이는 조건·색 그대로) — 예전: '위치 벗어남'만 */}
                      {(far(a.in_distance_m) || far(a.out_distance_m)) && (
                        <span className="badge bg-rose-50 text-rose-600" data-att-far={farSides[0] ? (farSides[0].side === '퇴근' ? 'out' : 'in') : undefined}>
                          위치 벗어남
                          {farSides[0] && (
                            <span className="tabular-nums">
                              {/* 배지가 inline-flex라 보통 띄어쓰기는 사라짐 → 붙지 않는 칸(nbsp) */}
                              {'\u00a0'}· {farSides[0].side} 약 {distText(farSides[0].m)}
                            </span>
                          )}
                        </span>
                      )}
                      {a.paid && <span className="badge bg-emerald-50 text-emerald-700">지급</span>}
                      {a.note?.startsWith(DISMISS_NOTE) && <span className="badge bg-rose-600 text-white">{a.note.split(' · ')[0]}</span>}
                      {/* ✏️ 사용자 요청 2026-12-13: 아파서·다쳐서 먼저 귀가한 기록 (끝난 기록만 · 신뢰도에 안 들어감) — 예전: 없음 */}
                      {a.clock_out && sickOf(a.note) && (
                        // ✏️ (3): 개인 사정은 회색 '🙏 사정으로 귀가' — 예전: 다쳐서 아니면 모두 '🤒 아파서 귀가'
                        <span className={`badge ${sickOf(a.note) === '다쳐서' ? 'bg-amber-50 text-amber-800' : sickOf(a.note) === '개인 사정으로' ? 'bg-slate-100 text-slate-700' : 'bg-sky-50 text-sky-700'}`} title={a.note ?? ''} data-att-sick-badge>
                          {sickWord(sickOf(a.note)!)} 귀가
                        </span>
                      )}
                      {/* ✏️ 사용자 요청 2026-12-12: 근무 종료를 되돌린 적이 있는 기록 (담당자 '다시 근무 중으로' 또는 근무자 10분 안 되돌리기 · 메모에 남은 말로) — 예전: 없음 */}
                      {wasUndone(a.note) && (
                        <span className="badge bg-gray-100 text-sub" title={a.note ?? ''} data-att-undone>
                          ↩ 종료 취소함
                        </span>
                      )}
                      {/* ✏️ 사용자 요청 2026-12-12: 같은 시간 이 회사 다른 공고에도 기록이 있으면 빨간 배지 (누르면 그 공고 출퇴근 탭 그 사람 줄) — 예전: 없음 */}
                      {overlapOf.get(uid) &&
                        (() => {
                          const o = overlapOf.get(uid)!
                          return (
                            <Link
                              href={`/admin/jobs/${o.jobId}?tab=att&date=${kstDate(new Date(o.start))}#att-${uid}`}
                              className="badge max-w-full animate-[pop_0.25s_var(--ease-spring)_both] bg-rose-50 text-rose-700 ring-1 ring-rose-200 motion-reduce:animate-none"
                              title={`같은 시간 「${o.title}」에도 근무 기록이 있어요 · 한쪽 기록을 확인해 주세요`}
                              data-att-overlap={o.jobId}
                            >
                              <span className="min-w-0 truncate">
                                ⚠ 겹침 · {o.title} {kstTime(new Date(o.start))}~{o.end ? kstTime(new Date(o.end)) : '근무 중'}
                              </span>
                            </Link>
                          )
                        })()}
                    </div>
                  )}

                  {/* ✏️ 사용자 요청 2026-12-12 "잘못 종료 누른 경우에도 수정할수 있게": 근무 종료가 잘못 눌린 것 같으면 (예정 종료 전에 끝남 · 끝난 지 30분 안)
                      'HH:MM 종료 · 잘못 눌렀나요?' + '다시 근무 중으로' (두 번 눌러야 · 근무자에게 알림 · 공고가 '행사 종료'였으면 다시 진행 중으로) — 예전: 퇴근 시각만 고칠 수 있었음 */}
                  {a && canReopen(a) && likelyMistake(a) && (
                    <form
                      action={reopenAttendance.bind(null, job.id, date)}
                      // ✏️ 사용자 요청 2026-12-12: 퇴근이 미리 적힌 기록은 호박색 줄 + '퇴근 미리 적힘' (예전: 늘 bg-bg · 'HH:MM 종료 · 잘못 눌렀나요?')
                      className={`mt-2.5 flex items-center gap-2 rounded-xl px-3 py-2 text-sm ${aheadOut(a) ? 'animate-[pop_0.25s_var(--ease-spring)_both] bg-amber-50 ring-1 ring-amber-200 motion-reduce:animate-none' : 'bg-bg'}`}
                      data-att-reopen={uid}
                      data-att-reopen-ahead={aheadOut(a) ? 'true' : undefined}
                    >
                      <input type="hidden" name="att_ids" value={a.id} />
                      {aheadOut(a) ? (
                        <span className="min-w-0 flex-1 truncate text-amber-900">
                          퇴근 <b className="font-semibold tabular-nums">{kstTime(a.clock_out!)}</b>이 미리 적혀 있어요
                        </span>
                      ) : (
                        <span className="min-w-0 flex-1 truncate text-sub">
                          <b className="font-semibold text-ink tabular-nums">{kstTime(a.clock_out!)}</b> 종료 · 잘못 눌렀나요?
                        </span>
                      )}
                      <ConfirmSubmit className="chip h-8 shrink-0 px-3 text-xs" confirmText="한 번 더 누르면 근무 중" track="종료 취소">
                        {aheadOut(a) ? '↩ 근무 중으로' : '↩ 다시 근무 중으로'}
                      </ConfirmSubmit>
                    </form>
                  )}

                  {/* 근무자의 기록 정정 요청: 요청대로 한 번에 고치거나 그대로 두기 */}
                  {a?.clock_out &&
                    (() => {
                      const f = fixOf.get(uid)
                      if (!f) return null
                      // ✏️ 정기 개선 2026-12-20 12:35 (새로 추가): 요청대로 고치면 근무가 얼마나 늘거나 주는지 '근무 +4시간' 칩
                      //   기록된 시각(고친 시각이 있으면 그것)과 요청 시각의 분 차이만 · 금액은 말하지 않음 (휴게·단위는 고친 뒤 정산에서) — 근무자 화면 정정 요청 줄과 같은 기준
                      //   늘면 초록 · 줄면 주황 · 0.2초 톡 (움직임 줄이기면 없음) · 버튼·고치는 규칙은 그대로
                      const fixDiff = (() => {
                        const inAt = new Date(a.adj_in ?? a.clock_in)
                        const cur = f.field === 'in' ? inAt.getTime() : Date.parse((a.adj_out ?? a.clock_out)!)
                        const min = Math.round((fixTime(a.work_date, f, inAt).getTime() - cur) / 60_000)
                        if (!min) return null
                        const longer = f.field === 'in' ? min < 0 : min > 0
                        return (
                          <span
                            className={`ml-1 inline-block animate-pop rounded-full px-1.5 py-px align-[1px] text-[11px] font-bold whitespace-nowrap tabular-nums [animation-duration:200ms] motion-reduce:animate-none ${longer ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}
                            data-fix-diff-admin={longer ? 'longer' : 'shorter'}
                          >
                            근무 {longer ? '+' : '−'}
                            {minutesText(Math.abs(min))}
                          </span>
                        )
                      })()
                      // 일찍 끝났어도 근로조건대로 인정해 달라는 요청 (승인하면 종료 시각을 예정 종료 시각으로)
                      if (f.full)
                        return (
                          <div className="mt-2.5 space-y-2 rounded-xl bg-violet-50 px-3 py-2.5 text-sm text-violet-900 ring-1 ring-violet-200" data-full-time-ask>
                            <p>
                              🙏 {f.at} <b>시간 인정 요청</b> · {kstTime((a.adj_out ?? a.clock_out)!)}에 끝났지만 <b>근로조건대로 {f.time}까지</b>
                              {/* ✏️ 정기 개선 2026-12-20 12:35: 인정하면 늘어나는 근무 (새로 추가) */}
                              {fixDiff}
                              {f.reason && <span className="text-violet-800"> · {f.reason}</span>}
                            </p>
                            <div className="flex flex-wrap gap-2">
                              <form action={decideFix.bind(null, job.id, uid, date, true)}>
                                <SubmitButton className="chip-primary h-8 px-3 text-xs" pendingText="인정하는 중…">
                                  {f.time}까지 인정
                                </SubmitButton>
                              </form>
                              <form action={decideFix.bind(null, job.id, uid, date, false)}>
                                <ConfirmSubmit className="chip h-8 px-3 text-xs" confirmText="한 번 더 누르면 실제대로 둬요">
                                  실제 시각대로
                                </ConfirmSubmit>
                              </form>
                            </div>
                          </div>
                        )
                      return (
                        <div className="mt-2.5 space-y-2 rounded-xl bg-violet-50 px-3 py-2.5 text-sm text-violet-900 ring-1 ring-violet-200">
                          <p>
                            <Icon name="pen" /> {f.at} 정정 요청 · <b>실제 {f.field === 'in' ? '출근' : '종료'} {f.time}</b>
                            <span className="text-violet-700">
                              {' '}
                              (지금 {kstTime(f.field === 'in' ? (a.adj_in ?? a.clock_in) : (a.adj_out ?? a.clock_out)!)})
                            </span>
                            {/* ✏️ 정기 개선 2026-12-20 12:35: 요청대로 고치면 바뀌는 근무 (새로 추가) */}
                            {fixDiff}
                            {f.reason && <span className="text-violet-800"> · {f.reason}</span>}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <form action={decideFix.bind(null, job.id, uid, date, true)}>
                              <SubmitButton className="chip-primary h-8 px-3 text-xs" pendingText="고치는 중…">
                                요청대로 {f.time}(으)로 고치기
                              </SubmitButton>
                            </form>
                            <form action={decideFix.bind(null, job.id, uid, date, false)}>
                              <ConfirmSubmit className="chip h-8 px-3 text-xs" confirmText="한 번 더 누르면 그대로 둬요">
                                그대로 두기
                              </ConfirmSubmit>
                            </form>
                          </div>
                        </div>
                      )
                    })()}

                  {/* 계약 종료 시각 이후 기록: 서로 확인해야 금액에 들어감 */}
                  {a && pay && pay.afterMin >= OT_ASK_MIN && (
                    // ✏️ 정기 개선 2026-12-14 18:35: id="ot-사람" (정산 탭 '연장 확인 전 · 확인 ›'이 여기로) + 그렇게 오면 테두리 0.2초 · 주소로 오면 한 번 퍼짐 (움직임 줄이기면 퍼짐 없음)
                    //   예전: <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-sm">
                    <div
                      id={`ot-${uid}`}
                      className="mt-2 flex scroll-mt-24 flex-wrap items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-sm transition-shadow duration-200 data-[hash-focus]:ring-2 data-[hash-focus]:ring-amber-400"
                      data-att-ot={a.ot_status ?? 'open'}
                      data-target-land
                    >
                      <span className="font-semibold text-amber-800">계약 후 {minutesText(pay.afterMin)}</span>
                      <span className="text-amber-700">
                        {a.ot_status === 'agreed'
                          ? `· 연장 ${minutesText(pay.agreedOtMin)} 확정`
                          : a.ot_status === 'rejected'
                            ? `· 불인정${a.ot_by === 'worker' ? ' (근무자: 제시간 종료)' : ''}`
                            : a.ot_status === 'pending' && a.ot_by === 'worker'
                              ? '· 근무자가 연장 확인 요청'
                              : a.ot_status === 'pending'
                                ? '· 인정함, 근무자 확인 대기'
                                : '· 금액 미포함'}
                      </span>
                      {/* ✏️ 정기 개선 2026-12-14 18:35: 다시 알린 때 '· 방금/n분 전/HH:MM 다시 알림' (10분 안은 진하게 · 방금이면 톡 0.25초 · 움직임 줄이기면 없음 · 새로 추가) */}
                      {a.ot_status === 'pending' &&
                        a.ot_by === 'admin' &&
                        otRemindAt.has(uid) &&
                        (() => {
                          const at = otRemindAt.get(uid)!
                          const min = Math.max(0, Math.floor((Date.now() - Date.parse(at)) / 60_000))
                          const when = min < 1 ? '방금' : min < 60 ? `${min}분 전` : kstDate(at) === today ? kstTime(at) : fmtDate(kstDate(at))
                          return (
                            <span
                              className={`text-xs whitespace-nowrap ${min < 10 ? 'font-semibold text-amber-800' : 'text-amber-700/80'} ${min < 1 ? 'inline-block animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
                              data-ot-reminded={min < 1 ? 'now' : 'old'}
                            >
                              · {when} 다시 알림
                            </span>
                          )
                        })()}
                      {!a.paid && a.ot_status !== 'agreed' && (
                        <span className="ml-auto flex gap-1">
                          {/* ✏️ 정기 개선 2026-12-14 18:35: 내가 인정했는데 근무자가 아직 확인 안 함 → '다시 알리기' (문의함 + 휴대폰 알림 · 10분에 한 번 · 새로 추가) */}
                          {a.ot_status === 'pending' && a.ot_by === 'admin' && (
                            <form action={remindOvertime.bind(null, a.id)} data-ot-remind>
                              <SubmitButton className="chip-primary h-7 px-2.5 text-xs" pendingText="…" track="연장 확인 다시 알리기">
                                다시 알리기
                              </SubmitButton>
                            </form>
                          )}
                          {!(a.ot_status === 'pending' && a.ot_by === 'admin') && (
                            <form action={decideOvertime.bind(null, a.id, 'approve')}>
                              <SubmitButton className="chip-primary h-7 px-2.5 text-xs" pendingText="…">
                                {a.ot_status === 'pending' && a.ot_by === 'worker' ? '인정' : '연장 인정'}
                              </SubmitButton>
                            </form>
                          )}
                          {a.ot_status !== 'rejected' && (
                            <form action={decideOvertime.bind(null, a.id, 'reject')}>
                              <SubmitButton className="chip h-7 px-2.5 text-xs" pendingText="…">
                                불인정
                              </SubmitButton>
                            </form>
                          )}
                        </span>
                      )}
                      {/* ✏️ 사용자 요청 2026-12-21 (급여 수정 1): 확인된 연장보다 10분 이상 더 일했으면(종료 시각을 나중에 고친 경우 등) '○○으로 다시 인정' (새로 추가)
                          누르면 근무자에게 다시 확인을 받음 — 근무자가 '맞아요'를 누르기 전까지 급여는 예전에 확인된 연장 그대로 · 늘려 둔 동안은 '근무자 확인 대기 · 취소' */}
                      {!a.paid &&
                        a.ot_status === 'agreed' &&
                        (a.ot_raise_minutes != null ? (
                          <span className="ml-auto flex flex-wrap items-center justify-end gap-1" data-ot-raise="wait">
                            <span className="inline-block animate-pop text-xs font-semibold text-amber-800 [animation-duration:250ms] motion-reduce:animate-none">
                              {minutesText(Math.min(a.ot_raise_minutes, pay.afterMin))}으로 늘림 · 근무자 확인 대기
                            </span>
                            <form action={raiseOvertime.bind(null, a.id, 'cancel')} data-ot-raise-cancel>
                              <SubmitButton className="chip h-7 px-2.5 text-xs" pendingText="…" track="늘린 연장 거두기">
                                취소
                              </SubmitButton>
                            </form>
                          </span>
                        ) : pay.afterMin - pay.agreedOtMin >= OT_ASK_MIN ? (
                          <form action={raiseOvertime.bind(null, a.id, 'raise')} className="ml-auto" data-ot-raise-btn>
                            <SubmitButton className="chip-primary h-7 px-2.5 text-xs" pendingText="…" track="연장 다시 인정">
                              {minutesText(pay.afterMin)}으로 다시 인정
                            </SubmitButton>
                          </form>
                        ) : null)}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="flex flex-wrap items-center gap-1.5">
                      {/* ✏️ 정기 개선 2026-12-31 15:35: smsBody 더함 — 문자 앱에 '[회사 · 공고]' 첫 줄을 미리 넣음 (미출근이면 '미출근 n명 문자'와 같은 출근 확인 글 · 기록 없이 지난 날이면 기록 없음 글)
                          예전: <ContactButtons phone={u?.phone} name={u?.name} showNumber={false} /> */}
                      <ContactButtons
                        phone={u?.phone}
                        name={u?.name}
                        showNumber={false}
                        smsBody={
                          !a && started
                            ? dayOver
                              ? `${smsHead(company, job.title)} ${fmtDate(date)} 근무의 출퇴근 기록이 없어요. 근무하셨다면 이 문자로 알려 주세요.`
                              : `${smsHead(company, job.title)} 출근 확인 부탁드립니다. 현장에 도착하면 앱에서 '근무 시작'을 눌러 주세요.`
                            : `${smsHead(company, job.title)} `
                        }
                      />
                      {/* 연락이 안 되는 미출근자·현장 사고 때: 근무자가 넣어 둔 비상연락처로 바로 전화 */}
                      {(u?.emergency_phone ?? '').replace(/\D/g, '').length >= 9 && (
                        <a
                          href={`tel:${u!.emergency_phone!.replace(/\D/g, '')}`}
                          aria-label={`${u?.name ?? ''} 비상연락처에 전화`}
                          className={`contact-btn ${!a && started ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200' : 'bg-bg text-sub'}`}
                        >
                          🆘 비상연락처
                        </a>
                      )}
                    </span>
                    {/* 관리자끼리만 보는 별점 (다시 누르면 바뀜) · 별을 크게 하면서 '평가' 글자는 빼고 한 줄에 (읽어 주기용 이름은 남김) */}
                    <span className="inline-flex items-center" role="group" aria-label="관리자 평가 (관리자끼리만 봐요)">
                      <QuickRate action={rateQuick.bind(null, uid, job.id)} score={myScores[uid] ?? null} />
                    </span>
                  </div>

                  {/* ✏️ 사용자 요청 2026-12-13 "아파서 앱에서 조작이 어렵거나 / 다쳐서 집에 귀가 했거나 할때 메뉴가 없어" (새로 추가 · 예전: 없음 — 귀가 조치(불성실)만 있었음):
                      근무자가 아파서 앱을 누르기 어렵거나 이미 집에 갔을 때 담당자가 대신 '근무 종료' 기록 (지금 · n분 전 · 직접 고른 시각)
                      · 그 시각까지 일한 시간 급여는 그대로 · 신뢰도에 안 들어감 · 근무자에게 '몸조리 잘 하세요' 안내 · 다쳐서를 고르면 산재 안내 (0.25초 톡 · 움직임 줄이기면 없음) */}
                  {/* ✏️ 사용자 요청 2026-12-22 "버튼위주로 하고 누르면 나오는 식 · 상황별로 버튼을 잘 정리" (새로 추가):
                      아래 칸들(기록 보기·수정 / 출퇴근 등록 / 먼저 귀가 / 귀가 조치 / 못 와요)의 제목을 위쪽 한 줄 버튼으로 모음 (상황에 맞는 버튼만 · 같은 너비)
                      누르면 그 칸만 버튼 아래에 펼침 (한 사람 안에서 하나만 열림 · 다시 누르면 닫힘) · 칸 안의 글·버튼·동작은 그대로
                      예전: 칸마다 위에 줄을 긋고 글자 제목이 세로로 쌓여 있었음 (mt-3 border-t border-line pt-2.5 · 글자만 · 눈에 잘 안 띔) */}
                  <div className={`relative mt-3 border-t border-line ${actKeys.length ? 'pt-[3.75rem]' : 'pt-2.5'}`} data-att-acts={actKeys.join(' ')}>
                  {a && !a.clock_out && (
                    // ✏️ 사용자 요청 2026-12-22: 칸 → '🤒 먼저 귀가' 버튼 (하늘색) · 펼치면 하늘색 상자 · 맨 위에 예전 제목 한 줄
                    //   예전: <details className="mt-3 border-t border-line pt-2.5"> · <summary className="tap cursor-pointer text-sm font-semibold text-sky-700">🤒 아프거나 사정이 있어 먼저 귀가</summary>
                    <details name={`act-${uid}`} className={`${ACT_PANEL} ${ACT_TONE.sky[1]}`} data-att-sick-fold>
                      <summary className={`${ACT_BTN} ${ACT_TONE.sky[0]}`} style={actAt('sick')} title="아프거나 사정이 있어 먼저 귀가" data-att-sick>
                        {/* ✏️ (3): 개인 사정도 — 예전: 🤒 아파서·다쳐서 먼저 귀가 */}
                        🤒 먼저 귀가
                      </summary>
                      <p className="text-[13px] font-bold text-sky-900" data-att-act-title>
                        🤒 아프거나 사정이 있어 먼저 귀가
                      </p>
                      <form action={sickLeaveByAdmin.bind(null, a.id)} className="group/sick mt-2 space-y-2.5">
                        <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="먼저 귀가한 사유">
                          {SICK_REASONS.map((r, i) => (
                            <label
                              key={r}
                              // ✏️ (3): 세 번째 '개인 사정'은 두 칸 너비 — 예전: 두 칸만
                              className={`cursor-pointer rounded-xl bg-white px-3 py-2 text-center text-sm font-semibold text-sub ring-1 ring-line transition-colors duration-150 has-checked:bg-sky-600 has-checked:text-white has-checked:ring-sky-600 motion-reduce:transition-none ${r === '개인 사정으로' ? 'col-span-2' : ''}`}
                            >
                              <input type="radio" name="reason" value={r} defaultChecked={i === 0} className="sr-only" data-injury={r === '다쳐서' ? '' : undefined} />
                              {reasonLabel(r) /* ✏️ (3) — 예전: {r === '다쳐서' ? '🩹 다쳐서' : '🤒 아파서'} */}
                            </label>
                          ))}
                        </div>
                        <div>
                          <p className="mb-1 text-xs font-semibold text-sub">간 시각</p>
                          <div className="flex flex-wrap gap-1.5">
                            {[0, 10, 30, 60]
                              .filter((m) => m === 0 || Date.now() - m * 60_000 >= Date.parse(a.adj_in ?? a.clock_in))
                              .map((m) => (
                                <label
                                  key={m}
                                  className="cursor-pointer rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold text-sub ring-1 ring-line has-checked:bg-sky-600 has-checked:text-white has-checked:ring-sky-600"
                                >
                                  <input type="radio" name="ago" value={m} defaultChecked={m === 0} className="sr-only" />
                                  {m === 0 ? '지금' : m === 60 ? '1시간 전' : `${m}분 전`}
                                </label>
                              ))}
                          </div>
                          <label className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-sub">
                            <span>직접 고르기</span>
                            <input type="time" name="at" className="input w-32 py-1.5 text-sm" aria-label="간 시각 직접 고르기" data-att-sick-at />
                            <span className="text-mute">출근 {kstTime(a.adj_in ?? a.clock_in)} 뒤로</span>
                          </label>
                        </div>
                        <p
                          className="hidden animate-pop rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 [animation-duration:250ms] group-has-[[data-injury]:checked]/sick:block motion-reduce:animate-none"
                          data-att-injury
                        >
                          🩹 {INJURY_HELP}. 다친 때·곳·까닭을 메모에 남겨 두세요.
                        </p>
                        <input name="sick_memo" maxLength={200} className="input py-2 text-sm" placeholder="상황 메모 (선택) 예: 어지러워서 쉬다가 귀가" />
                        {/* ✏️ (3): 개인 사정이면 몸조리 말이 안 가서 '안내'로 — 예전: 근무자에게 ‘몸조리 잘 하세요’ 안내를 보내요. */}
                        <p className="hint">고른 시각에 근무가 끝난 것으로 기록하고 근무자에게 안내를 보내요. 그때까지 일한 시간 급여는 지급되고, 귀가 조치와 달리 신뢰도에는 들어가지 않아요.</p>
                        <ConfirmSubmit className="btn-primary btn-sm" confirmText="먼저 귀가로 기록할까요?" track="먼저 귀가 기록">
                          먼저 귀가로 기록
                        </ConfirmSubmit>
                      </form>
                    </details>
                  )}

                  {/* 불성실 근무자 귀가 조치: 지금 시각으로 종료하고 사유를 남겨 알림 (일한 시간 급여는 지급) */}
                  {a && !a.clock_out && (
                    // ✏️ 사용자 요청 2026-12-22: 칸 → '귀가 조치' 버튼 (빨강 · 집 그림 그대로) · 펼치면 빨간 상자 · 맨 위에 예전 제목 한 줄
                    //   예전: <details className="mt-3 border-t border-line pt-2.5"> · <summary className="tap cursor-pointer text-sm font-semibold text-rose-600"><Icon name="home" /> 귀가 조치 (불성실 근무)</summary>
                    <details name={`act-${uid}`} className={`${ACT_PANEL} ${ACT_TONE.rose[1]}`} data-att-dismiss-fold>
                      <summary className={`${ACT_BTN} ${ACT_TONE.rose[0]}`} style={actAt('dismiss')} title="귀가 조치 (불성실 근무)" data-att-dismiss>
                        <Icon name="home" /> 귀가 조치
                      </summary>
                      <p className="text-[13px] font-bold text-rose-800" data-att-act-title>
                        귀가 조치 (불성실 근무)
                      </p>
                      {/* ✏️ 정기 개선 2027-01-01 08:35 — 새로 추가: 누르기 전에 이 회사 성실 점수 '92 → 82점' + 막대 · 아파서·다쳐서면 '🤒 먼저 귀가로 · 점수 그대로 ›' (아래 사유·메모·버튼은 그대로) */}
                      <DismissScore rel={relNow[uid] ?? null} />
                      <form action={dismissWorker.bind(null, a.id)} className="mt-2 space-y-2.5">
                        <div className="flex flex-wrap gap-1.5">
                          {DISMISS_REASONS.map((r, i) => (
                            <label
                              key={r}
                              className="has-checked:bg-rose-600 has-checked:text-white has-checked:ring-rose-600 cursor-pointer rounded-full bg-white px-3 py-1.5 text-[13px] font-semibold text-sub ring-1 ring-line"
                            >
                              <input type="radio" name="reason" value={r} defaultChecked={i === 0} className="sr-only" />
                              {r}
                            </label>
                          ))}
                        </div>
                        <input name="memo" maxLength={200} className="input py-2 text-sm" placeholder="상황 메모 (선택) 예: 14시경 두 번 주의 후에도 자리 이탈" />
                        {job.end_date > date && (
                          <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" name="cancel_rest" className="size-4 accent-rose-600" /> 남은 날짜 근무도 취소
                          </label>
                        )}
                        <p className="hint">지금 시각으로 근무를 종료하고 사유를 근무자에게 알려요. 일한 시간까지의 급여는 지급돼요(근로계약서 ‘근로계약의 해지’ 조항).</p>
                        <ConfirmSubmit className="btn-danger btn-sm" confirmText="정말 귀가 조치할까요?">
                          귀가 조치
                        </ConfirmSubmit>
                      </form>
                    </details>
                  )}

                  {/* ✏️ 사용자 요청 2026-12-13 (2) "근무 상태 전환과 / 첫날은 왔는데 둘째날에는 아파서 못온경우도 대응이 필요해" (새로 추가 · 예전: 없음):
                      아직 출근 기록이 없는 확정자가 아프거나 다쳐서 못 온다고 하면 '아파서 쉼'으로 바꿈 — 이날(골랐으면 남은 날도)을 근무일에서 빼서 결근으로 안 남고
                      이날 인원 부족이 바로 보임 · 남는 날이 없으면 확정 취소 · 근무자에게 '몸조리 잘 하세요' 안내 · 앞으로의 날·지난 날도 됨 */}
                  {!a && appOf.get(uid) && job.status !== 'cancelled' && job.status !== 'draft' && (() => {
                    const app = appOf.get(uid)!
                    const later = (app.available_dates?.length ? app.available_dates : dates).filter((d) => d > date).sort()
                    return (
                      // ✏️ 사용자 요청 2026-12-22: 칸 → '🤒 못 와요' 버튼 (하늘색) · 펼치면 하늘색 상자 · 맨 위에 예전 제목 한 줄
                      //   예전: <details className="mt-3 border-t border-line pt-2.5"> · <summary className="tap cursor-pointer text-sm font-semibold text-sky-700">🤒 아프거나 사정이 있어 못 와요</summary>
                      <details name={`act-${uid}`} className={`${ACT_PANEL} ${ACT_TONE.sky[1]}`} data-att-sickday-fold={uid}>
                        <summary className={`${ACT_BTN} ${ACT_TONE.sky[0]}`} style={actAt('sickday')} title="아프거나 사정이 있어 못 와요" data-att-sickday>
                          {/* ✏️ (3): 개인 사정도 — 예전: 🤒 아파서·다쳐서 못 와요 */}
                          🤒 못 와요
                        </summary>
                        <p className="text-[13px] font-bold text-sky-900" data-att-act-title>
                          🤒 아프거나 사정이 있어 못 와요
                        </p>
                        <form action={sickDayByAdmin.bind(null, app.id, date)} className="group/sickday mt-2 space-y-2.5">
                          <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="못 오는 사유">
                            {SICK_REASONS.map((r, i) => (
                              <label
                                key={r}
                                // ✏️ (3): 세 번째 '개인 사정'은 두 칸 너비 — 예전: 두 칸만
                                className={`cursor-pointer rounded-xl bg-white px-3 py-2 text-center text-sm font-semibold text-sub ring-1 ring-line transition-colors duration-150 has-checked:bg-sky-600 has-checked:text-white has-checked:ring-sky-600 motion-reduce:transition-none ${r === '개인 사정으로' ? 'col-span-2' : ''}`}
                              >
                                <input type="radio" name="reason" value={r} defaultChecked={i === 0} className="sr-only" data-injury={r === '다쳐서' ? '' : undefined} />
                                {reasonLabel(r) /* ✏️ (3) — 예전: {r === '다쳐서' ? '🩹 다쳐서' : '🤒 아파서'} */}
                              </label>
                            ))}
                          </div>
                          <p
                            className="hidden animate-pop rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 [animation-duration:250ms] group-has-[[data-injury]:checked]/sickday:block motion-reduce:animate-none"
                            data-att-sickday-injury
                          >
                            🩹 {INJURY_HELP}
                          </p>
                          {later.length > 0 && (
                            <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm text-sub" data-att-sickday-rest>
                              <input type="checkbox" name="rest" value="1" className="size-4 accent-sky-600" />
                              <span>
                                남은 날도 못 와요 <span className="text-mute">({later.length > 2 ? `${fmtDate(later[0])} 외 ${later.length - 1}일` : later.map(fmtDate).join(', ')})</span>
                              </span>
                            </label>
                          )}
                          <input name="sick_memo" maxLength={100} className="input py-2 text-sm" placeholder="상황 메모 (선택) 예: 독감으로 병원" />
                          {/* ✏️ (3): 예전: 근무자에게 ‘몸조리 잘 하세요’ 안내를 보내요. */}
                          <p className="hint">{fmtDate(date)} 근무를 빼서 결근으로 남지 않고, 근무자에게 안내를 보내요. 남는 근무일이 없으면 확정이 취소돼요.</p>
                          {/* ✏️ (3): 사유가 셋이라 '쉬는 날로' — 예전: confirmText="아파서 쉼으로 바꿀까요?" · 아파서 쉼으로 바꾸기 */}
                          <ConfirmSubmit className="btn-primary btn-sm" confirmText="쉬는 날로 바꿀까요?" track="아파서 쉼">
                            쉬는 날로 바꾸기
                          </ConfirmSubmit>
                        </form>
                      </details>
                    )
                  })()}

                  {a ? (
                    // 정산 탭의 '✏️ 시간 수정'으로 왔으면 펼친 채로
                    // ✏️ 사용자 요청 2026-12-22: 칸 → '기록 수정' 버튼 (흰 바탕 검정 글 · 연필 그림 · 버튼이 하나뿐이면 '기록 보기 · 수정' 그대로) · 펼치면 흰 상자 · 펼친 채로 오는 조건 그대로
                    //   예전: <details open={…} className="mt-3 border-t border-line pt-2.5"> · <summary className="cursor-pointer text-sm font-semibold text-sub">기록 보기 · 수정</summary>
                    <details name={`act-${uid}`} open={fix === uid ? true : undefined} className={`${ACT_PANEL} ${ACT_TONE.ink[1]}`} data-att-rec-fold>
                      <summary className={`${ACT_BTN} ${ACT_TONE.ink[0]}`} style={actAt('rec')} title="기록 보기 · 수정" data-att-rec>
                        <Icon name="pen" /> {actKeys.length >= 3 ? '기록 수정' : '기록 보기 · 수정'}
                      </summary>
                      <div className="mt-2 rounded-xl bg-bg px-3 py-2 text-xs text-sub">
                        앱 기록: 출근 {kstTime(a.clock_in)}
                        {/* ✏️ 정기 개선 2026-12-16 10:35: 거리는 1km부터 'n.nkm'로 짧게 · 많이 먼 쪽은 빨간 굵은 글자 — 예전: ' (현장에서 1234m)' · ' (1234m)' 그대로 회색 */}
                        {a.in_distance_m != null && (
                          <span className={farSides.some((x) => x.side === '출근') ? 'font-semibold text-rose-600' : undefined} data-att-dist="in">
                            {' '}
                            (현장에서 {distText(a.in_distance_m)})
                          </span>
                        )}{' '}
                        · 퇴근 {a.clock_out ? kstTime(a.clock_out) : '없음'}
                        {a.out_distance_m != null && (
                          <span className={farSides.some((x) => x.side === '퇴근') ? 'font-semibold text-rose-600' : undefined} data-att-dist="out">
                            {' '}
                            ({distText(a.out_distance_m)})
                          </span>
                        )}
                        {pay && !pay.incomplete && ` · 체류 ${minutesText(pay.spanMin)}, 휴게 ${pay.breakMin}분`}
                        {pay && pay.overtimeMin > 0 && `, 연장 ${minutesText(pay.overtimeMin)}`}
                        {pay && pay.nightMin > 0 && `, 야간 ${minutesText(pay.nightMin)}`}
                        {a.note && <div className="mt-1">메모: {a.note}</div>}
                      </div>
                      {/* ✏️ 정기 개선 2026-12-16 10:35: 많이 먼 곳에서 누른 쪽이 아직 그대로면 무엇을 보면 되는지 한 줄 (새로 추가 · 시간을 고치면(보정)·지급하면 사라짐)
                          정산 탭 '먼 곳에서 누른 출퇴근'에서 왔으면 톡 튀어나옴 (0.25초 · 움직임 줄이기면 없음) */}
                      {farFix.length > 0 && (
                        <p
                          className={`mt-2 flex items-start gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-900 ${fix === uid && fromPay ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
                          data-att-far-note={farFix.map((x) => (x.side === '퇴근' ? 'out' : 'in')).join(',')}
                        >
                          <Icon name="pin" className="mt-0.5 shrink-0 text-rose-600" />
                          <span className="min-w-0 break-keep text-pretty">
                            <b className="block">현장에서 먼 곳에서 눌렀어요</b>
                            <span className="tabular-nums">{farFix.map((x) => `${x.side} 약 ${distText(x.m)}`).join(' · ')}</span> 떨어진 곳 · 실제 시각과 다르면 아래 칸을 고쳐 주세요
                          </span>
                        </p>
                      )}
                      {/* ✏️ 정기 개선 2026-12-20 12:35 (새로 추가): 예정보다 1시간 넘게 일찍 끝났고 아직 그대로인 기록 (지급 전) — 무엇을 보면 되는지 한 줄 + 얇은 막대
                          막대 = 그날 예정 시간(시작 → 예정 종료) 중 종료까지 한 만큼 (정산 탭 막대와 같은 계산 · 0.25초 차오름 · 움직임 줄이기면 없음)
                          근무자가 '시간 인정 요청'을 보냈으면 위 요청 칸이 같은 일을 하니 안 보임 · 퇴근을 고치거나(보정) 지급하면 사라짐 · 금액 계산은 그대로
                          정산 탭 '일찍 끝난 근무'에서 왔으면 톡 튀어나옴 (0.25초) */}
                      {shortFix &&
                        !fixOf.get(uid)?.full &&
                        (() => {
                          const sh = shiftOf(job, a)
                          const startAt = kstAt(a.work_date, sh.start_time).getTime()
                          const out = Date.parse(a.clock_out!)
                          const pct = shortEnd > startAt ? Math.max(0, Math.min(100, Math.round(((out - startAt) / (shortEnd - startAt)) * 100))) : 0
                          return (
                            <div
                              className={`mt-2 rounded-xl bg-indigo-50 px-3 py-2 text-xs text-indigo-900 ${fix === uid && fromPay ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
                              data-att-short-note={shortMin}
                            >
                              <p className="flex items-start gap-1.5">
                                <Icon name="clock" className="mt-0.5 shrink-0 text-indigo-600" />
                                <span className="min-w-0 break-keep text-pretty">
                                  <b className="block">예정보다 {minutesText(shortMin)} 일찍 끝났어요</b>
                                  지금은 일한 시간만 계산돼요 · 실제와 다르면 아래 퇴근 칸을 고쳐 주세요
                                </span>
                              </p>
                              <div className="mt-1.5 flex items-center gap-2 tabular-nums" data-att-short-bar={pct}>
                                <span className="shrink-0">{sh.start_time.slice(0, 5)}</span>
                                <span aria-hidden="true" className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white ring-1 ring-indigo-100">
                                  <span className="absolute inset-y-0 left-0 origin-left animate-[grow_0.25s_ease-out_both] rounded-full bg-indigo-500 motion-reduce:animate-none" style={{ width: `${pct}%` }} />
                                </span>
                                <span className="shrink-0" data-att-short-ends>
                                  {kstTime(a.clock_out!)} 끝 · 예정 {sh.end_time.slice(0, 5)}
                                </span>
                              </div>
                            </div>
                          )
                        })()}
                      {/* ✏️ 정기 개선 2026-12-22 00:35 (새로 추가): 예정보다 1시간 넘게 늦게 시작했고 아직 그대로인 기록 (지급 전 · 긴급 QR 합류 제외) — 위 '일찍 끝남' 안내의 짝
                          막대 = 그날 예정 시간(시작 → 예정 종료) 중 시작을 누른 뒤 몫 (정산 탭 막대와 같은 계산 · 오른쪽에 붙어 0.25초 차오름 · 움직임 줄이기면 없음)
                          근무자가 출근 시각 정정이나 '시간 인정 요청'을 보냈으면 위 요청 칸이 같은 일을 하니 안 보임 · 출근을 고치거나(보정) 지급하면 사라짐 · 금액 계산은 그대로
                          정산 탭 '늦게 시작한 근무'에서 왔으면 톡 튀어나옴 (0.25초) */}
                      {lateFix &&
                        !fixOf.get(uid)?.full &&
                        fixOf.get(uid)?.field !== 'in' &&
                        (() => {
                          const sh = shiftOf(job, a)
                          const endAt = scheduledEnd(sh, a.work_date).getTime()
                          const pct = endAt > lateStart ? Math.max(0, Math.min(100, Math.round(((endAt - Date.parse(a.clock_in)) / (endAt - lateStart)) * 100))) : 0
                          return (
                            <div
                              className={`mt-2 rounded-xl bg-orange-50 px-3 py-2 text-xs text-orange-900 ${fix === uid && fromPay ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
                              data-att-late-note={lateMin}
                            >
                              <p className="flex items-start gap-1.5">
                                <Icon name="clock" className="mt-0.5 shrink-0 text-orange-600" />
                                <span className="min-w-0 break-keep text-pretty">
                                  <b className="block">예정보다 {minutesText(lateMin)} 늦게 시작했어요</b>
                                  지금은 시작 뒤만 계산돼요 · 실제와 다르면 아래 출근 칸을 고쳐 주세요
                                </span>
                              </p>
                              <div className="mt-1.5 flex items-center gap-2 tabular-nums" data-att-late-bar={pct}>
                                <span className="shrink-0" data-att-late-starts>
                                  예정 {sh.start_time.slice(0, 5)} · {kstTime(a.clock_in)} 시작
                                </span>
                                <span aria-hidden="true" className="relative h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-white ring-1 ring-orange-100">
                                  <span className="absolute inset-y-0 right-0 origin-right animate-[grow_0.25s_ease-out_both] rounded-full bg-orange-400 motion-reduce:animate-none" style={{ width: `${pct}%` }} />
                                </span>
                                <span className="shrink-0">{sh.end_time.slice(0, 5)}</span>
                              </div>
                            </div>
                          )
                        })()}
                      {/* ✏️ 사용자 요청 2026-12-28 "한 사람씩 고치기에서도 지급 완료 막아줘": 지급 완료 기록은 고치는 칸 대신 잠금 안내 한 줄 + 정산 탭 바로 가기
                          (서버 saveAttendance도 막음 · 지급 전 기록은 아래 칸 그대로) — 예전: 지급 완료여도 아래 칸이 열려 저장됨 */}
                      {a.paid ? (
                        <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-gray-50 px-3 py-2.5 text-sm" data-att-paid-lock>
                          <span className="font-semibold text-ink">🔒 지급 완료된 기록이에요</span>
                          <span className="min-w-0 break-keep text-xs text-mute">고치려면 정산 탭에서 미지급으로 먼저 바꿔 주세요</span>
                          {/* ✏️ 정기 개선 2026-12-28 02:35: 정산 탭의 이 사람 '지급완료' 버튼으로 바로 (unpay=사람 · date=이 기록 날 → 미지급으로 바꾸면 '기록 고치러 가기')
                              예전: href={`/admin/jobs/${job.id}?tab=pay`} (정산 탭 맨 위 · 긴 표에서 사람을 찾아야 했음) */}
                          <Link href={`/admin/jobs/${job.id}?tab=pay&unpay=${uid}&date=${a.work_date}`} className="ml-auto shrink-0 text-xs font-semibold text-brand-600">
                            정산 탭 ›
                          </Link>
                        </div>
                      ) : (
                      <form action={saveAttendance.bind(null, a.id)} className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-6" data-att-edit={fix === uid ? 'open' : undefined}>
                        {fromPay && fix === uid && <input type="hidden" name="back" value="pay" />}
                        <label className="col-span-2 sm:col-span-2">
                          <span className="label">출근</span>
                          <input type="datetime-local" name="adj_in" className="input py-2 text-sm" defaultValue={toKstInput(a.adj_in ?? a.clock_in)} />
                        </label>
                        <label className="col-span-2 sm:col-span-2">
                          <span className="label">퇴근</span>
                          <input type="datetime-local" name="adj_out" className="input py-2 text-sm" defaultValue={toKstInput(a.adj_out ?? a.clock_out)} />
                        </label>
                        {/* ✏️ 정기 개선 2026-11-27 03:36: 시작보다 1시간 넘게 일찍 찍힌 출근 (시작 전 근무를 급여에 넣는 공고 · 아직 고치지 않은 기록)
                            → 눌러서 출근칸을 그날 시작 시각으로 (저장은 아래 '저장'으로 · 정산 탭 '일찍 찍힌 출근'에서 바로 이 칸이 열림) */}
                        {!job.early_clamp && !a.adj_in && kstAt(a.work_date, shiftOf(job, a).start_time).getTime() - Date.parse(a.clock_in) > 60 * 60_000 && (
                          <EarlyFix name="adj_in" value={`${a.work_date}T${shiftOf(job, a).start_time.slice(0, 5)}`} label={shiftOf(job, a).start_time.slice(0, 5)} />
                        )}
                        <label>
                          <span className="label">휴게(분)</span>
                          <input type="number" name="break_override" className="input py-2 text-sm" defaultValue={a.break_override ?? ''} placeholder="규칙대로" />
                        </label>
                        <label>
                          <span className="label">추가지급</span>
                          <input type="number" name="extra_pay" className="input py-2 text-sm" defaultValue={a.extra_pay} step={1000} />
                        </label>
                        {/* ✏️ 정기 개선 2026-12-31 09:35 (새로 추가): 공휴일에 일한 기록 · 5인 이상 회사 → '🎌 신정 근무 · 휴일 가산 50% ≈ n원 · 추가지급에 넣기'
                            (시급: 일한 분 × 시급 × 50% · 연장 가산이 꺼진 공고면 8시간 넘는 시간 50% 더 · 일당: 금액 없이 안내만) — 누르면 위 '추가지급'에 더하기만, 저장은 아래 '저장' */}
                        {fivePlus && pay && pay.paidMin > 0 && holidayName(a.work_date) && (
                          <HolidayFill
                            name={holidayName(a.work_date)!}
                            amount={job.pay_type === 'hourly' ? holidayExtra(pay.paidMin, job.hourly_wage, job.premium_enabled) : 0}
                            current={a.extra_pay ?? 0}
                          />
                        )}
                        <label>
                          <span className="label">기타공제</span>
                          <input type="number" name="deduction" className="input py-2 text-sm" defaultValue={a.deduction} step={1000} />
                        </label>
                        <label className="col-span-2 sm:col-span-4">
                          <span className="label">메모</span>
                          <input name="note" className="input py-2 text-sm" defaultValue={a.note ?? ''} placeholder="지각·조퇴 사유 등" />
                        </label>
                        <label className="flex items-end gap-2 pb-2 text-sm font-semibold">
                          <input type="checkbox" name="confirmed" defaultChecked={a.confirmed} className="size-5 accent-brand-600" />
                          확정
                        </label>
                        {/* ✏️ 정기 개선 2026-11-27 07:35: 출근·퇴근 칸을 바꾸면 '근무자에게 알리기 · 출근 06:00 → 09:00' (기본 켬 · 끄면 안 보냄) */}
                        <TellPreview
                          nowIn={kstTime(a.adj_in ?? a.clock_in)}
                          nowOut={a.adj_out ?? a.clock_out ? kstTime((a.adj_out ?? a.clock_out)!) : null}
                          appIn={kstTime(a.clock_in)}
                          appOut={a.clock_out ? kstTime(a.clock_out) : null}
                        />
                        <div className="col-span-2 flex items-end gap-2 sm:col-span-6">
                          <SubmitButton className="btn-primary btn-sm">저장</SubmitButton>
                        </div>
                      </form>
                      )}
                      {/* ✏️ 사용자 요청 2026-12-12: 위 줄이 안 보이는 기록(예정 종료 뒤 끝나고 30분 지남)도 여기서 '다시 근무 중으로' (같은 기준 · 두 번 눌러야) — 예전: 없음 */}
                      {canReopen(a) && !likelyMistake(a) && (
                        <form action={reopenAttendance.bind(null, job.id, date)} className="mt-2 text-right" data-att-reopen-fold={uid}>
                          <input type="hidden" name="att_ids" value={a.id} />
                          <ConfirmSubmit className="btn-gray btn-sm" confirmText="한 번 더 누르면 근무 중" track="종료 취소">
                            ↩ 종료 취소 · 다시 근무 중으로
                          </ConfirmSubmit>
                        </form>
                      )}
                      {/* ✏️ 사용자 요청 2026-12-28: 지급 완료 기록은 '기록 삭제'도 숨김 (서버 deleteAttendance도 막음) — 예전: 늘 보임 */}
                      {!a.paid && (
                      <form action={deleteAttendance.bind(null, a.id)} className="mt-2 text-right">
                        <ConfirmSubmit className="btn-danger btn-sm" confirmText="기록을 삭제할까요?">
                          기록 삭제
                        </ConfirmSubmit>
                      </form>
                      )}
                    </details>
                  ) : date > today ? (
                    // 아직 오지 않은 날은 수기 등록이 안 됨 (서버도 막음 · 보안 점검 2026-11-25)
                    // ✏️ 사용자 요청 2026-12-22: 위 버튼 줄 상자 안으로 들어가서 줄·여백은 상자가 맡음 (글은 그대로) — 예전: className="mt-3 border-t border-line pt-2.5 text-xs text-mute"
                    <p className="text-xs text-mute" data-att-add-later>
                      수기 등록은 그날부터 할 수 있어요
                    </p>
                  ) : (
                    // 문의 화면 '기록 넣기'로 왔으면 펼친 채로
                    // ✏️ 사용자 요청 2026-12-22: 칸 → '출퇴근 등록' 버튼 (흰 바탕 · 연필 그림) · 펼치면 흰 상자 · 맨 위에 예전 제목 한 줄 · 펼친 채로 오는 조건 그대로
                    //   예전: <details open={…} className="mt-3 border-t border-line pt-2.5" data-att-add={…}> · <summary className="cursor-pointer text-sm font-semibold text-sub">수기로 출퇴근 등록</summary>
                    <details name={`act-${uid}`} open={fix === uid ? true : undefined} className={`${ACT_PANEL} ${ACT_TONE.ink[1]}`} data-att-add={fix === uid ? 'open' : undefined}>
                      <summary className={`${ACT_BTN} ${ACT_TONE.ink[0]}`} style={actAt('add')} title="수기로 출퇴근 등록" data-att-add-btn>
                        <Icon name="pen" /> 출퇴근 등록
                      </summary>
                      <p className="text-[13px] font-bold text-ink" data-att-act-title>
                        수기로 출퇴근 등록
                      </p>
                      <form action={addAttendance.bind(null, job.id)} className="mt-2 flex flex-wrap items-end gap-2">
                        <input type="hidden" name="user_id" value={uid} />
                        <input type="hidden" name="work_date" value={date} />
                        <label>
                          <span className="label">출근</span>
                          {/* ✏️ 정기 개선 2026-12-27 08:35: 이날 시간으로 미리 채움 (날짜마다 시간이 다른 공고) · 예전: defaultValue={job.start_time.slice(0, 5)} */}
                          <input type="time" name="in" className="input py-2 text-sm" defaultValue={jobDay(job, date).start_time.slice(0, 5)} />
                        </label>
                        <label>
                          <span className="label">퇴근</span>
                          {/* ✏️ 사용자 요청 2026-12-12 "출근도 안 눌렀는데 근무 종료로 떠요": 이날 근무가 아직 안 끝났으면 퇴근 칸을 비워 둠 (비우면 '근무 중')
                              예전: 늘 공고 종료 시각(18:00)이 미리 채워져 아침에 넣어도 바로 '근무 종료'가 됐음 */}
                          {/* ✏️ 정기 개선 2026-12-27 08:35: 이날 종료 시각 (예전: dayOver ? job.end_time.slice(0, 5) : undefined) */}
                          <input type="time" name="out" className="input py-2 text-sm" defaultValue={dayOver ? jobDay(job, date).end_time.slice(0, 5) : undefined} data-att-add-out />
                        </label>
                        <input name="note" className="input w-48 py-2 text-sm" placeholder="사유 (휴대폰 방전 등)" />
                        <SubmitButton className="btn-gray btn-sm">등록</SubmitButton>
                        {!dayOver && (
                          <p className="w-full text-xs text-mute" data-att-add-hint>
                            퇴근은 비워 두면 <b className="font-semibold text-sub">근무 중</b>으로 기록돼요
                          </p>
                        )}
                      </form>
                    </details>
                  )}
                  {/* ✏️ 사용자 요청 2026-12-22: 위 '상황별 버튼' 상자 끝 (새로 추가) */}
                  </div>
                  </>
                )
                if (!compact) return (
                  <>
                    {head}
                    {rest}
                  </>
                )
                // 사람이 많을 때: 한 줄로 접어 두고 누르면 펼침 (처리할 일이 있는 사람은 펼쳐 둠)
                const out = a ? (a.adj_out ?? a.clock_out) : null
                const when = a ? `${kstTime(a.adj_in ?? a.clock_in)}~${out ? kstTime(out) : ''}` : late ? `${late.eta} 도착 예정` : ''
                const needs =
                  !!ask ||
                  fix === uid ||
                  reopened === uid || // ✏️ 사용자 요청 2026-12-12: 방금 되돌린 사람 줄은 펼침
                  overlapOf.has(uid) || // ✏️ 사용자 요청 2026-12-12: 다른 공고 기록과 겹치는 사람 줄도 펼침
                  (!!a?.clock_out && fixOf.has(uid)) ||
                  (!!a && !a.clock_out && date < today) ||
                  changeOf.get(uid)?.status === 'declined' ||
                  (!!a && !!pay && pay.afterMin >= OT_ASK_MIN && !a.paid && a.ot_status !== 'agreed' && a.ot_status !== 'rejected')
                return (
                  <details open={needs} className="group" data-att-fold>
                    {/* ✏️ 정기 개선 2026-12-10 00:35: 만 18세 미만이면 id="minor-…"(위 이름 칩이 가리키는 곳) + '만 n세' 배지 (접힌 한 줄에도) — 예전: 없음 */}
                    <summary className="flex cursor-pointer list-none items-center gap-2.5 before:hidden [&::-webkit-details-marker]:hidden" id={minorAge(uid) !== null ? `minor-${uid}` : undefined}>
                      <Avatar id={uid} name={u?.name ?? '?'} photoAt={u?.photo_at} size="md" zoom={false} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold">{u?.name ?? '알 수 없음'}</span>
                        {/* ✏️ 정기 개선 2026-12-23 20:35: 접힌 줄에도 '🏃 다른 곳 근무 중' (위 배지와 같은 기준 · 하늘색 글) — 예전: 배치·시각만 */}
                        <span className="block truncate text-xs text-mute tabular-nums">
                          {[posOf(uid), when].filter(Boolean).join(' · ') || (!a && liveElse.has(uid) ? '' : '\u00a0')}
                          {!a && liveElse.has(uid) && (() => {
                            const l = liveElse.get(uid)!
                            return (
                              // ✏️ 정기 개선 2026-12-24 00:35: 360px 접힌 줄에서 시각이 잘리지 않게 짧게 '🏃 둘째회사 05:12~' (회사 이름 짧은 이름 · 다른 공고면 '다른 공고') + 전체 글은 title·화면 읽기 글로
                              //   예전: '🏃 다른 회사 둘째회사 근무 중 05:12~' (좁으면 끝의 시각이 '…'로 잘림)
                              <span className="font-semibold text-sky-700" data-att-live-else-fold={l.co ? 'sib' : 'same'} title={`${l.co ? `다른 회사 ${companyParts(l.co.name).core}` : '다른 공고'} 근무 중 ${liveWhen(l)}`}>
                                {[posOf(uid), when].some(Boolean) ? ' · ' : ''}🏃 <span aria-hidden>{l.co ? companyParts(l.co.name).core : '다른 공고'} {liveWhen(l)}</span>
                                <span className="sr-only">{l.co ? `다른 회사 ${companyParts(l.co.name).core}` : '다른 공고'} 근무 중 {liveWhen(l)}</span>
                              </span>
                            )
                          })()}
                        </span>
                      </span>
                      {minorAge(uid) !== null && (
                        <span className={`badge shrink-0 ${minorLimits.length ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`} data-att-minor-badge>
                          만 {minorAge(uid)}세
                        </span>
                      )}
                      <span className={`badge shrink-0 ${status.cls}`}>{status.label}</span>
                      <svg viewBox="0 0 24 24" className="size-4 shrink-0 text-mute transition group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </summary>
                    <div className="mt-3 border-t border-line pt-3">
                      {/* 펼치면: 이름·사진은 위 줄에 있으니 배치·표시만 */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Link href={`/admin/workers/${uid}`} className="chip h-8 px-3 text-xs">
                          근무자 정보
                        </Link>
                        {appOf.get(uid) && <PositionInput appId={appOf.get(uid)!.id} value={appOf.get(uid)!.position} listId={`pos-${job.id}`} />}
                        {appOf.get(uid)?.admin_memo === EMERGENCY_MEMO && (
                          <span className="badge bg-rose-600 text-white">
                            <Icon name="qr" /> 긴급 투입
                          </span>
                        )}
                        {job.contract_method !== 'app' && appOf.get(uid) && !appOf.get(uid)!.contract_received_at && (
                          <Link href={`/admin/jobs/${job.id}?tab=docs`} className="badge bg-rose-50 text-rose-600">
                            <Icon name="file" /> 계약서 미수령
                          </Link>
                        )}
                        {unsigned.has(uid) && (
                          <Link href={`/admin/jobs/${job.id}?tab=docs#unsigned`} className="badge bg-rose-50 text-rose-600 transition active:scale-95" data-att-unsigned>
                            <Icon name="pen" /> 서명 안 함
                          </Link>
                        )}
                        {/* ✏️ 정기 개선 2026-12-26 00:35 (새로 추가): 접힌 줄을 펼쳐도 같은 '알림' */}
                        {signAsk(uid)}
                      </div>
                      {rest}
                    </div>
                  </details>
                )
              })()}
            </div>
          )
        })}
      </div>
      {/* ✏️ 사용자 요청 2026-12-13 (2): 이날 아파서·다쳐서 쉬는 사람 — 이름 · 사유 칩 (새로 추가 · 톡 0.25초 · 움직임 줄이기면 없음) */}
      {sickRest.length > 0 && (
        // ✏️ 정기 개선 2026-12-13 18:35: 관리자 홈 '오늘 쉼 · 출퇴근 보기 →'로 오면 이 상자를 가운데로 + 테두리 (HashFocus · data-[hash-focus] 0.2초 · 새로 고침·주소로 오면 data-target-land 한 번 퍼짐 · 움직임 줄이기면 퍼짐 없음)
        //   예전: className="scroll-mt-24 animate-pop rounded-xl bg-sky-50 px-3.5 py-2.5 text-sm [animation-duration:250ms] motion-reduce:animate-none" (data-target-land · HashFocus 없음)
        <div
          id="sick-rest"
          className="scroll-mt-24 animate-pop rounded-xl bg-sky-50 px-3.5 py-2.5 text-sm transition-shadow duration-200 [animation-duration:250ms] data-[hash-focus]:ring-2 data-[hash-focus]:ring-sky-300 motion-reduce:animate-none"
          data-att-sick-rest
          data-target-land
        >
          <HashFocus prefix="sick-rest" />
          {/* ✏️ (3): 개인 사정이 있으면 '아파서·사정으로 쉼' — 예전: 🤒 이날 아파서 쉼 n명 */}
          <p className="font-bold text-sky-900">🤒 이날 {restPersonal ? (restSick ? '아파서·사정으로' : '사정으로') : '아파서'} 쉼 {sickRest.length}명</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {sickRest.map((u) => (
              <span key={u} className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-sky-800 ring-1 ring-sky-200" data-att-sick-rest-name={u}>
                {sickNames.get(u) || '근무자'} <span className="font-normal text-sky-700">{sickWord(sickOn.get(u)!)}</span>
              </span>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-sub">근무일에서 빠져 결근으로 남지 않아요.</p>
        </div>
      )}
      {/* ✏️ 사용자 요청 2026-12-13 (2): 아파서 쉬는 사람은 위 줄에 따로 보여서 여기서는 뺌 — 예전: notScheduled 모두 */}
      {notScheduled.filter((a) => !sickOn.has(a.user_id)).length > 0 && (
        <p className="text-xs text-mute">
          이날 근무 불가로 지원한 확정자: {notScheduled.filter((a) => !sickOn.has(a.user_id)).map((a) => a.user.name).join(', ')}
        </p>
      )}
    </div>
  )
}
