import { headcountTbd } from '@/lib/jobFields'
import ApplyNote, { type RoleOption } from '@/components/ApplyNote' // ✏️ 사용자 요청 2026-12-22 (#187)
import Link from 'next/link'
import PhoneInput from '@/components/PhoneInput'
import { addWorkerToJob, approveAllApplied, decideApplication, decideSelected, holdApplication, holdSelected, rejectWaiting } from '@/app/actions/admin'
import { BULK_FORM, BulkApproveBar, PickAll } from '@/components/BulkApprove'
import { PositionInput } from '@/components/admin'
import Avatar from '@/components/Avatar'
import Empty from '@/components/Empty'
import { ContactButtons } from '@/components/Contact'
import LevelBadge from '@/components/LevelBadge'
import { companyLevels, type LevelUser } from '@/lib/xpCompany'
import SortChips from '@/components/SortChips'
import { SORT_DIM } from '@/lib/sortDim'
import LazyDetails from '@/components/LazyDetails'
import MediaOnly from '@/components/MediaOnly'
import { GroupContact } from '@/components/GroupContact'
import HashFocus from '@/components/HashFocus'
import InvitePast, { type PastWorker } from '@/components/InvitePast'
import HashFlash from '@/components/HashFlash'
import { APP_STATUS } from '@/components/JobCard'
import LiveNumber from '@/components/LiveNumber'
import PlanToast from '@/components/PlanToast'
import { planner } from '@/lib/confirmPlan'

/** 관리자 화면 배지: 근무자 화면 말('지원완료')이 아니라 관리자가 할 일 기준 ('대기' 목록과 같은 말) */
const adminLabel = (status: keyof typeof APP_STATUS) => (status === 'applied' ? '확정 대기' : APP_STATUS[status].label)
import { scoresByUser, StarAvg } from '@/components/Stars'
import { ConfirmSubmit, SubmitButton } from '@/components/ui'
import { allByIds, byIds, db, must } from '@/lib/db'
import { freeDays, overlapAll, overlapDay } from '@/lib/overlap' // ✏️ 정기 개선 2027-01-01 06:35: freeDays 더함 (이전 근무자 중 모든 날이 확정과 겹치는 사람 · 예전: { overlapAll, overlapDay })
// 예전 줄: import { overlapAll, overlapDay } from '@/lib/overlap' // ✏️ 정기 개선 2026-12-30 02:35: overlapAll 더함 (내 다른 회사 확정과 겹침 · 예전: overlapDay만)
import { isEndOpen } from '@/lib/endOpen' // ✏️ 정기 개선 2026-12-30 02:35 — 새로 추가
import { companyParts } from '@/components/CompanyMark' // ✏️ 정기 개선 2026-12-30 02:35 — 새로 추가 (짧은 회사 이름)
import { firstClash, type Clash as BusyClash } from '@/lib/busy' // ✏️ 사용자 요청 2026-12-12: 같은 시간 확정 근무가 있으면 확정 막기 (서버와 같은 규칙)
import { isInviteNo } from '@/lib/signals' // ✏️ 정기 개선 2027-01-01 07:35: 모집 알림에 '이번엔 어려워요' 답 (새로 추가)
import { reliabilityFor, type Reliability } from '@/lib/reliability'
import { estimateDay, startedTodayOnly, workOver } from '@/lib/pay'
import { staffByDay, fullDays } from '@/lib/staffing'
import { ageOn, dateList, fmtDate, hhmm, kstDate, kstDateTime, kstTime } from '@/lib/time' // ✏️ 사용자 요청 2026-12-12: kstTime 추가 (겹침 줄 시각)
import type { Job } from '@/lib/types'
import type { AppRow } from './page'
import { MEMBER_TYPES, specialtyMatch } from '@/lib/members'
import { careerText } from '@/lib/careers'
import SlotBar from '@/components/SlotBar'
import KeepChipInView from '@/components/KeepChipInView'
import AvailDays from '@/components/AvailDays' // ✏️ 정기 개선 2026-12-17 06:35: 가능일 날짜 칩
import SibWorkBadge, { type SibWork } from '@/components/SibWorkBadge' // ✏️ 정기 개선 2026-12-18 17:35: 내 다른 회사에서 일한 날 배지 (예전: 없음)
import { OFFER_DAYS, offerStates, parseTake, roleOf, TAKE_HEAD, type OfferState } from '@/lib/roles' // ✏️ 정기 개선 2026-12-23 03:35: 역할 제안 상태 (예전: 없음) · ✏️ 정기 개선 2026-12-23 11:35: parseTake·roleOf·TAKE_HEAD 더함 (역할 바꾼 사람 · 예전: OFFER_DAYS, offerStates, OfferState만)
import { RoleMoveIn, RoleMoveOut, type MoveIn, type MoveOut } from '@/components/RoleMove' // ✏️ 정기 개선 2026-12-23 11:35: 역할 바꾼 사람 표시 (예전: 없음)
import { smsHead, won } from '@/lib/format'
import { hoursText, weeklyImpact, type WeekImpact } from '@/lib/weekly'
import { WAIT_HEAD } from '@/lib/signals'
import { jobDay } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)
import { dayTimesList, spanShort, spanText } from '@/lib/dayTimes' // ✏️ 정기 개선 2026-12-27 08:35: 날짜 칩에 그날 시간 (새로 추가)

/** 지원 상태 바꾸기 버튼 (휴대폰 카드는 넓게, 표는 작게) */
/** full: 모집 인원이 다 찼으면 확정할 때 한 번 더 물어봄 (초과 확정 실수 막기) */
// ✏️ 사용자 요청 2026-12-12: blocked(같은 시간 이 회사 다른 공고에 확정됨)이면 확정 버튼 대신 누를 수 없는 '겹쳐서 확정 못 해요' · 예전: blocked 없음
// ✏️ 정기 개선 2026-12-30 03:35: sib(내가 함께 맡은 다른 회사에서 같은 시간에 확정된 사람)이면 확정을 한 번 더 눌러야 확정 — 막지는 않음(서버 규칙 그대로) · 예전: sib 없음
//   예전: function Decide({ a, wide = false, full = false, fullText = '인원 다 찼어요 · 확정?', blocked = false }: { a: AppRow; wide?: boolean; full?: boolean; fullText?: string; blocked?: boolean }) {
// ✏️ 정기 개선 2027-01-02 19:35: ended(마지막 날 근무까지 끝난 행사의 대기 지원자)이면 관리자 홈 '확정 대기' 카드와 같게 확정은 회색 · 미선발을 파랗게
//   (버튼 자리는 그대로 · 확정은 예전처럼 '끝난 행사 · 확정?' 한 번 더) + 확정을 한 번 누르면 파란 미선발 버튼이 한 번 빛남 (globals.css data-ended-confirm)
//   예전: function Decide({ a, wide = false, full = false, fullText = '인원 다 찼어요 · 확정?', blocked = false, sib = false }: { a: AppRow; wide?: boolean; full?: boolean; fullText?: string; blocked?: boolean; sib?: boolean }) {
function Decide({ a, wide = false, full = false, fullText = '인원 다 찼어요 · 확정?', blocked = false, sib = false, ended = false }: { a: AppRow; wide?: boolean; full?: boolean; fullText?: string; blocked?: boolean; sib?: boolean; ended?: boolean }) {
  const btn = (primary: boolean) => `${primary ? 'btn-primary' : 'btn-gray'} ${wide ? 'w-full' : 'btn-sm'}`
  // ✏️ 정기 개선 2027-01-02 19:35 (새로 추가): 대기(applied)일 때만 — 미선발·확정된 사람의 '대기로'·'대기로' 되돌리기는 그대로
  const endedNow = ended && a.status === 'applied'
  // 휴대폰 카드: 확인 문구가 뜬 버튼이 넓어져서(짧게 늘어나는 움직임) 문구가 두 줄로 꺾이지 않게
  const form = wide ? 'flex-1 transition-[flex-grow] duration-200 has-[[data-confirm=armed]]:grow-[3]' : ''
  return (
    <div className={`flex ${wide ? 'gap-2' : 'gap-1'}`}>
      {a.status !== 'approved' && a.status !== 'cancelled' && blocked && (
        <span
          aria-disabled="true"
          title="같은 시간에 다른 근무가 확정돼 있어요 · 그 근무를 먼저 취소하거나 대기로 바꿔 주세요"
          className={`${btn(true)} ${wide ? 'flex-1' : ''} pointer-events-none cursor-not-allowed opacity-45`}
          data-approve-blocked
        >
          {wide ? '겹쳐서 확정 못 해요' : '확정 불가'}
        </span>
      )}
      {a.status !== 'approved' && a.status !== 'cancelled' && !blocked && (
        // ✏️ 정기 개선 2026-12-30 03:35: data-sib-confirm(한 번 누르면 카드의 '확정과 겹침' 줄이 진해짐 · globals.css) + sib이면 한 번 더 확인
        //   예전: <form … className={form}> {full ? (<ConfirmSubmit className={btn(true)} confirmText={fullText}>확정</ConfirmSubmit>) : …}
        // ✏️ 정기 개선 2027-01-02 19:35: data-ended-confirm 더함 + 끝난 행사면 확정 버튼 회색 (예전: data-sib-confirm만 · className={btn(true)})
        <form action={decideApplication.bind(null, a.id, 'approved')} className={form} data-sib-confirm={sib ? '' : undefined} data-ended-confirm={endedNow ? '' : undefined}>
          {full || sib ? (
            <ConfirmSubmit
              className={btn(!endedNow)}
              // 짧게: 왜 묻는지는 같은 카드의 '⚠ ○○ 확정과 겹침' 줄이 진해지며 보여 줌 (360px에서 버튼 글자가 두 줄로 꺾이지 않게)
              confirmText={sib ? (full ? '다 참 · 겹쳐도 확정?' : '겹쳐도 확정?') : fullText}
            >
              확정
            </ConfirmSubmit>
          ) : (
            <SubmitButton className={btn(true)} pendingText="…">
              확정
            </SubmitButton>
          )}
        </form>
      )}
      {/* 보류: 근무자에게 알림 없이 따로 둠 (상태는 그대로 대기) */}
      {a.status === 'applied' && (
        <form action={holdApplication.bind(null, a.id, !a.held_at)} className={form}>
          <SubmitButton className={btn(false)} pendingText="…" track={a.held_at ? '보류 풀기' : '보류'}>
            {a.held_at ? '보류 풀기' : '보류'}
          </SubmitButton>
        </form>
      )}
      {a.status === 'applied' && (
        // ✏️ 정기 개선 2027-01-02 19:35: data-ended-reject 더함 + 끝난 행사면 미선발 버튼 파랗게 (예전: className={form} · btn(false))
        <form action={decideApplication.bind(null, a.id, 'rejected')} className={form} data-ended-reject={endedNow ? '' : undefined}>
          {/* 미선발로 정하면 근무자에게 결과 알림이 가므로 한 번 더 확인 */}
          <ConfirmSubmit className={btn(endedNow)} confirmText="미선발 알림 보낼까요?">
            미선발
          </ConfirmSubmit>
        </form>
      )}
      {(a.status === 'approved' || a.status === 'rejected') && (
        <form action={decideApplication.bind(null, a.id, 'applied')} className={form}>
          {a.status === 'approved' ? (
            // 확정을 되돌리면 서명한 서류도 무효가 되고 근무자에게 알림이 가므로 한 번 더 확인
            <ConfirmSubmit className={btn(false)} confirmText="서명 취소·알림 가요 · 대기로?">
              대기로
            </ConfirmSubmit>
          ) : (
            <SubmitButton className={btn(false)} pendingText="…">
              대기로
            </SubmitButton>
          )}
        </form>
      )}
    </div>
  )
}

/** 같은 사람이 이 회사 다른 행사에 확정된 근무 (겹침 확인용) */
type OtherApp = {
  user_id: string
  available_dates: string[] | null
  job: Pick<Job, 'id' | 'title' | 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'status'> | null
}

/** 예전에 다른 행사에서 일한 근무자 (이 공고에 아직 지원하지 않은 사람, 최근 근무 순 200명까지) */
// ✏️ 정기 개선 2027-01-01 06:35: sibMine 추가 (내가 함께 맡은 다른 회사 — 같은 시간 확정 찾기) — 예전: async function pastWorkers(job: Job, apps: AppRow[]): Promise<PastWorker[]> {
async function pastWorkers(job: Job, apps: AppRow[], sibMine: { id: string; name: string }[] = []): Promise<PastWorker[]> {
  const rows = must(
    await db().from('attendance').select('user_id').eq('company_id', job.company_id).neq('job_id', job.id).order('work_date', { ascending: false }).limit(3000),
  ) as { user_id: string }[]
  const applied = new Set(apps.map((a) => a.user_id))
  const ids = [...new Set(rows.map((r) => r.user_id))].filter((u) => !applied.has(u)).slice(0, 200)
  if (!ids.length) return []
  // ✏️ 정기 개선 2027-01-01 04:35: 이 공고를 이미 앱으로 알린 사람(📣 새 모집 · 이 회사 · 이 공고) 함께 받음 — 예전: const [users, rel, ratings] = await Promise.all([
  // ✏️ 정기 개선 2027-01-01 06:35: 같은 시간에 이미 확정된 근무(busy)도 함께 받음 — 예전: const [users, rel, ratings, invites] = await Promise.all([
  // ✏️ 정기 개선 2027-01-01 07:35: 근무자의 '🙅 이번엔 어려워요' 답(noReplies)도 함께 받음 — 예전: const [users, rel, ratings, invites, busy] = await Promise.all([
  const [users, rel, ratings, invites, busy, noReplies] = await Promise.all([
    // 사람이 많아도 빠지지 않게 100명씩 나눠 물음
    byIds<{ id: string; name: string; phone: string; active: boolean; role: string; member_type: string | null } & LevelUser>(ids, (part) =>
      db()
        .from('users')
        // 레벨을 세려고 내 정보 채움 여부(계좌·비상연락처·주소·경력)도 받음 — 값은 화면에 넘기지 않음
        .select('id, name, phone, photo_at, active, role, member_type, bank_account_enc, emergency_phone, address, careers')
        .in('id', part),
    ).then((r) => must(r)),
    reliabilityFor(job.company_id, ids),
    allByIds<{ user_id: string; score: number }>(ids, (part, a, b) =>
      db().from('worker_ratings').select('id, user_id, score').eq('company_id', job.company_id).in('user_id', part).order('id').range(a, b),
    ),
    // ✏️ 정기 개선 2027-01-01 04:35 — 새로 추가: 이 공고 모집 알림을 받은 사람 (이 회사·이 공고·관리자가 보낸 '📣 새 모집'만 · 못 읽으면 없는 셈)
    byIds<{ thread_user_id: string; created_at: string; body: string | null }>(ids, (part) =>
      db()
        .from('messages')
        .select('thread_user_id, created_at, body')
        .eq('company_id', job.company_id)
        .eq('job_id', job.id)
        .eq('from_admin', true)
        .in('thread_user_id', part),
    ).then(
      (r) => (r.error ? [] : r.data),
      () => [],
    ),
    // ✏️ 정기 개선 2027-01-01 06:35 — 새로 추가: 같은 시간에 이미 '확정'된 근무 (이 회사 + 내가 함께 맡은 다른 회사만 · 이 공고는 뺌 · 못 읽으면 없는 셈)
    //   이 회사 확정은 서버 decideApplication이 막는 것과 같은 규칙(firstClash) · 다른 회사 공고 제목은 화면에 넘기지 않고 짧은 회사 이름·날짜·시간만
    allByIds<{
      user_id: string
      company_id: string
      available_dates: string[] | null
      job: (Pick<Job, 'id' | 'title' | 'company_id' | 'status' | 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'day_times' | 'conditions'>) | null
    }>(ids, (part, a, b) =>
      db()
        .from('applications')
        .select('id, user_id, company_id, available_dates, job:jobs(id, title, company_id, status, start_date, end_date, start_time, end_time, day_times, conditions)')
        .in('company_id', [job.company_id, ...sibMine.map((c) => c.id)])
        .in('user_id', part)
        .eq('status', 'approved')
        .neq('job_id', job.id)
        .order('id')
        .range(a, b),
    ).catch(() => []),
    // ✏️ 정기 개선 2027-01-01 07:35 — 새로 추가: 이 공고 모집 알림에 근무자가 '이번엔 어려워요'로 답한 글 (이 회사·이 공고·근무자가 쓴 글만 · 못 읽으면 없는 셈)
    byIds<{ thread_user_id: string; created_at: string; body: string | null }>(ids, (part) =>
      db()
        .from('messages')
        .select('thread_user_id, created_at, body')
        .eq('company_id', job.company_id)
        .eq('job_id', job.id)
        .eq('from_admin', false)
        .in('thread_user_id', part),
    ).then(
      (r) => (r.error ? [] : r.data),
      () => [],
    ),
  ])
  const scores = scoresByUser(ratings)
  // ✏️ 정기 개선 2027-01-01 06:35 — 새로 추가: 사람마다 같은 시간 확정 (이 회사 것을 먼저 · 없으면 내 다른 회사) + 남은 날이 모두 겹치는지(all)
  const busyNow = Date.now()
  const busyDay = kstDate()
  const busyTomorrow = new Date(Date.parse(`${busyDay}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
  const busyOf = new Map<string, NonNullable<PastWorker['busy']>>()
  for (const uid of ids) {
    // 한 번 더 확인: 이 사람 · 공고도 같은 회사 · 이 회사나 내가 맡은 다른 회사 · 모집 중/마감 · 안 끝남
    const mine = busy.filter(
      (r) =>
        r.user_id === uid &&
        !!r.job &&
        r.job.company_id === r.company_id &&
        (r.company_id === job.company_id || sibMine.some((c) => c.id === r.company_id)) &&
        ['open', 'closed'].includes(r.job.status) &&
        r.job.end_date >= busyDay,
    )
    if (!mine.length) continue
    const self = { ...job, dates: null }
    const here = mine.filter((r) => r.company_id === job.company_id)
    const c = firstClash(self, here, busyNow) ?? firstClash(self, mine.filter((r) => r.company_id !== job.company_id), busyNow)
    if (!c) continue
    const hit = mine.find((r) => r.job!.id === c.jobId)!
    const co = hit.company_id === job.company_id ? null : (sibMine.find((x) => x.id === hit.company_id)?.name ?? null)
    const d = kstDate(new Date(c.start))
    const day = d === busyDay ? '오늘' : d === busyTomorrow ? '내일' : fmtDate(d)
    const time = isEndOpen(hit.job!) ? `${kstTime(new Date(c.start))}부터` : `${kstTime(new Date(c.start))}~${kstTime(new Date(c.end))}`
    busyOf.set(uid, {
      all: freeDays(self, mine.map((r) => ({ ...r.job!, dates: r.available_dates })), busyNow) === 0,
      when: `${day} ${time}`,
      title: co ? null : hit.job!.title,
      co: co ? companyParts(co).core : null,
    })
  }
  // ✏️ 정기 개선 2027-01-01 04:35 — 새로 추가: 사람마다 마지막으로 알린 때 → '오늘' / 'M/D' (360px 한 줄에 들어가게 짧게)
  const invitedAt = new Map<string, string>()
  for (const m of invites) {
    if (!(m.body ?? '').startsWith('📣 새 모집')) continue
    const was = invitedAt.get(m.thread_user_id)
    if (!was || m.created_at > was) invitedAt.set(m.thread_user_id, m.created_at)
  }
  const today = kstDate()
  const invitedLabel = (at: string | undefined) => {
    if (!at) return null
    const d = kstDate(at)
    return d === today ? '오늘' : `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
  }
  // ✏️ 정기 개선 2027-01-01 07:35 — 새로 추가: 마지막 알림 뒤에 '이번엔 어려워요'로 답한 때 (다시 알렸으면 답은 지난 것이라 안 셈)
  const declinedAt = new Map<string, string>()
  for (const m of noReplies) {
    if (!isInviteNo(m.body ?? '')) continue
    const was = declinedAt.get(m.thread_user_id)
    if (!was || m.created_at > was) declinedAt.set(m.thread_user_id, m.created_at)
  }
  const declinedLabel = (uid: string) => {
    const at = declinedAt.get(uid)
    const inv = invitedAt.get(uid)
    return at && (!inv || at >= inv) ? invitedLabel(at) : null
  }
  const active = users.filter((u) => u.active && u.role === 'worker')
  // 병아리 레벨: 명단·지원자 카드와 같게 이 회사 기록만 (전문가는 없음)
  const levels = await companyLevels(
    job.company_id,
    active.filter((u) => (u.member_type ?? 'worker') === 'worker'),
  )
  return active
    .map((u) => {
      const s = scores[u.id]
      const x = levels.get(u.id)
      return {
        id: u.id,
        name: u.name,
        phone: u.phone,
        photo_at: u.photo_at,
        ...rel[u.id],
        avg: s?.length ? s.reduce((a, b) => a + b, 0) / s.length : null,
        // ✏️ 사용자 요청 2027-01-01 (점수 넣어 레벨 고도화): 성실 점수도 함께 (예전: lv: x ? { level: x.level, stage: { name: x.stage.name } } : null)
        lv: x ? { level: x.level, stage: { name: x.stage.name }, score: x.score } : null,
        invited: invitedLabel(invitedAt.get(u.id)), // ✏️ 정기 개선 2027-01-01 04:35 (새로 추가): 이 공고를 이미 알린 때
        busy: busyOf.get(u.id) ?? null, // ✏️ 정기 개선 2027-01-01 06:35 (새로 추가): 같은 시간에 이미 확정된 근무
        declined: declinedLabel(u.id), // ✏️ 정기 개선 2027-01-01 07:35 (새로 추가): 알림에 '이번엔 어려워요'로 답한 때
      }
    })
    .sort((a, b) => a.noShow + a.dismissed - (b.noShow + b.dismissed) || (b.avg ?? 0) - (a.avg ?? 0) || b.days - a.days)
}

export default async function AppsTab({
  job,
  apps,
  origin,
  sort = 'time',
  day = null,
  canAddDirect = true,
  company = '',
  sibCos = [],
  roleOffers = [],
  roleSibs = [],
}: {
  job: Job
  apps: AppRow[]
  origin: string
  /** 번호로 직접 추가 (직접 가입해 확인 전인 회사는 못 함) */
  canAddDirect?: boolean
  sort?: string
  /** 여러 날 행사: 이날 근무 가능한 사람만 보기 */
  day?: string | null
  /** 문자 머리에 회사 이름 */
  company?: string
  /** ✏️ 정기 개선 2026-12-18 17:35: 내가 함께 맡은 다른 회사 (소속된 곳만 · 최고 관리자로 둘러보는 회사·지금 회사는 빼고 · 예전: 없음) */
  sibCos?: { id: string; name: string }[]
  /** ✏️ 사용자 요청 2026-12-22 (#187): 같은 행사의 다른 역할 공고 (제안할 수 있는 것만) */
  roleOffers?: RoleOption[]
  /** ✏️ 정기 개선 2026-12-23 11:35: 같은 행사의 다른 역할 공고 모두 (같은 회사 · 취소 뺌 · 끝난 것도) — 역할을 바꿔 옮겨 오고 간 사람을 찾을 때 (예전: 없음) */
  roleSibs?: { id: string; role: string }[]
}) {
  const ids = apps.map((a) => a.user_id)
  // ✏️ 정기 개선 2026-12-18 17:35: 지원자가 내가 함께 맡은 다른 회사에서 일한 날 (출근한 날 · 오늘까지 · 회사별 날 수)
  //   근무자 명단 배지와 같은 기준 · 이 공고 회사는 한 번 더 뺌 · 이 회사만 맡은 관리자에겐 조회도 안 함 — 예전: 없음
  const sibMine = sibCos.filter((c) => c.id !== job.company_id)
  const sibToday = kstDate()
  const sibP: Promise<Map<string, SibWork[]>> =
    sibMine.length && ids.length
      ? allByIds<{ user_id: string; company_id: string; work_date: string; clock_in: string | null }>(ids, (part, a, b) =>
          db()
            .from('attendance')
            .select('id, user_id, company_id, work_date, clock_in')
            .in('company_id', sibMine.map((c) => c.id))
            .in('user_id', part)
            .lte('work_date', sibToday)
            .order('id')
            .range(a, b),
        ).then(
          (rows) => {
            const by = new Map<string, Map<string, Set<string>>>()
            for (const r of rows) {
              // 한 번 더 확인: 내가 맡은 다른 회사 · 출근한 날 · 오늘까지
              if (!r.clock_in || r.work_date > sibToday || !sibMine.some((c) => c.id === r.company_id)) continue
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
  // ✏️ 정기 개선 2026-12-30 02:35 — 새로 추가: 대기·확정 지원자가 내가 함께 맡은 다른 회사에서 같은 시간에 '확정'된 근무
  //   위 '내 다른 회사' 배지와 같은 회사만 (내가 소속된 곳 · 최고 관리자로 둘러보는 회사·이 공고 회사는 빼고) · 이 회사만 맡은 관리자에겐 조회도 안 함
  //   알려 주기만 함 (확정을 막지 않음 · 서버 규칙은 그대로 이 회사 안에서만) · 공고 제목·다른 사람 정보는 안 가져오고 회사 짧은 이름·날짜·시간만
  type SibClash = { name: string; s: number; e: number; open: boolean; more: number }
  const sibClashUsers = apps.filter((a) => a.status === 'applied' || a.status === 'approved')
  const sibClashP: Promise<Map<string, SibClash>> =
    sibMine.length && sibClashUsers.length
      ? allByIds<{
          user_id: string
          company_id: string
          status: string
          available_dates: string[] | null
          job: (Pick<Job, 'id' | 'company_id' | 'status' | 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'day_times' | 'conditions'>) | null
        }>(sibClashUsers.map((a) => a.user_id), (part, a, b) =>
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
            for (const me of sibClashUsers) {
              const wins: { s: number; e: number; name: string; open: boolean }[] = []
              for (const r of rows) {
                const j = r.job
                // 한 번 더 확인: 이 사람 · 확정 · 내가 맡은 다른 회사 · 공고도 같은 회사 · 모집 중/마감 · 안 끝남
                if (r.user_id !== me.user_id || r.status !== 'approved' || !j || j.company_id !== r.company_id) continue
                const co = sibMine.find((c) => c.id === r.company_id)
                if (!co || !['open', 'closed'].includes(j.status) || j.end_date < sibToday) continue
                for (const w of overlapAll({ ...job, dates: me.available_dates }, { ...j, dates: r.available_dates }, now))
                  wins.push({ s: w.b[0], e: w.b[1], name: co.name, open: isEndOpen(j) })
              }
              if (!wins.length) continue
              wins.sort((x, y) => x.s - y.s)
              out.set(me.user_id, { ...wins[0], more: wins.length - 1 })
            }
            return out
          },
          () => new Map<string, SibClash>(),
        )
      : Promise.resolve(new Map<string, SibClash>())
  // ✏️ 정기 개선 2026-12-23 03:35 (새로 추가 · 예전: 없음): 대기·확정 지원자에게 보낸 '역할 제안'의 지금 상태
  //   이 공고 회사 글만 · 같은 행사의 다른 역할 공고(제안할 수 있는 것)만 · 14일 안 → 카드에 '운영 제안 · 답 기다림 / 안 바꿈'
  const offerIds = roleOffers.map((o) => o.id)
  const offerUsers = apps.filter((a) => a.status === 'applied' || a.status === 'approved').map((a) => a.user_id)
  const offerSince = new Date(Date.now() - OFFER_DAYS * 86_400_000).toISOString()
  type OfferMsg = { thread_user_id: string; company_id: string; job_id: string | null; body: string; from_admin: boolean; created_at: string }
  const offerP: Promise<Map<string, OfferState[]>> =
    offerIds.length && offerUsers.length
      ? allByIds<OfferMsg>(offerUsers, (part, a, b) =>
          db()
            .from('messages')
            .select('id, thread_user_id, company_id, job_id, body, from_admin, created_at')
            .eq('company_id', job.company_id)
            .in('job_id', offerIds)
            .in('thread_user_id', part)
            .gte('created_at', offerSince)
            .order('id')
            .range(a, b),
        ).then(
          (rows) => {
            const by = new Map<string, OfferMsg[]>()
            // 한 번 더 확인: 이 회사 글 · 제안할 수 있는 역할 공고 글만
            for (const r of rows) if (r.company_id === job.company_id && r.job_id && offerIds.includes(r.job_id)) by.set(r.thread_user_id, [...(by.get(r.thread_user_id) ?? []), r])
            return new Map([...by].map(([uid, ms]) => [uid, offerStates(ms, offerIds)]).filter(([, s]) => (s as OfferState[]).length) as [string, OfferState[]][])
          },
          () => new Map<string, OfferState[]>(),
        )
      : Promise.resolve(new Map<string, OfferState[]>())
  // ✏️ 정기 개선 2026-12-23 11:35 (새로 추가 · 예전: 없음): 역할 제안을 받아 역할을 바꾼 사람 ('✅ 역할 바꿈' 글 — 근무자가 문의로 직접 못 보내는 머리말)
  //   이 공고 회사 글만 · 이 공고와 같은 행사 역할 공고 글만 · 사람마다 가장 최근 것
  //   옮겨 옴: 이 공고로 바꾼 사람 → 카드에 '🔁 ‘설치’에서 옮겨 옴 · 오늘 14:20'
  //   옮겨 감: 이 역할에서 다른 역할로 바꾼 사람 → 지금 그 역할 공고에 대기·확정으로 있는 사람만 (같은 회사 공고에서 한 번 더 확인) → 위쪽 한 줄
  const myRole = roleOf(job)
  const sibRoleIds = roleSibs.map((r) => r.id)
  const moveIds = myRole && sibRoleIds.length ? [job.id, ...sibRoleIds] : []
  type MoveMsg = { thread_user_id: string; company_id: string; job_id: string | null; body: string; created_at: string }
  const noMove = { inOf: new Map<string, MoveIn>(), out: [] as MoveOut[] }
  const moveP: Promise<typeof noMove> = moveIds.length
    ? Promise.resolve(
        db()
        .from('messages')
        .select('thread_user_id, company_id, job_id, body, created_at')
        .eq('company_id', job.company_id)
        .eq('from_admin', false)
        .in('job_id', moveIds)
        .ilike('body', `${TAKE_HEAD}%`)
        .order('created_at', { ascending: false })
        .limit(300)
        .then(async ({ data }) => {
          // 한 번 더 확인: 이 회사 글 · 같은 행사 역할 공고 글 · 글 모양이 맞는 것만 · 사람마다 가장 최근 것
          const last = new Map<string, MoveMsg & { from: string; to: string }>()
          for (const r of (data ?? []) as MoveMsg[]) {
            const t = parseTake(r.body)
            if (!t || r.company_id !== job.company_id || !r.job_id || !moveIds.includes(r.job_id)) continue
            const prev = last.get(r.thread_user_id)
            if (!prev || r.created_at > prev.created_at) last.set(r.thread_user_id, { ...r, ...t })
          }
          const inOf = new Map<string, MoveIn>()
          const outMsg: (MoveMsg & { from: string; to: string })[] = []
          const here = new Set(apps.filter((a) => a.status === 'applied' || a.status === 'approved').map((a) => a.user_id))
          for (const [uid, m] of last) {
            if (m.job_id === job.id) inOf.set(uid, { from: m.from, fromId: roleSibs.find((s) => s.role === m.from)?.id ?? null, at: m.created_at })
            else if (m.from === myRole && !here.has(uid)) outMsg.push(m)
          }
          if (!outMsg.length) return { inOf, out: [] }
          const uids = outMsg.map((m) => m.thread_user_id)
          const [nowApps, names] = await Promise.all([
            db().from('applications').select('id, user_id, job_id, status').in('job_id', sibRoleIds).in('user_id', uids).in('status', ['applied', 'approved']).limit(500),
            db().from('users').select('id, name').in('id', uids).limit(500),
          ])
          const nameOf = new Map(((names.data ?? []) as { id: string; name: string }[]).map((u) => [u.id, u.name]))
          const appOf = new Map(
            ((nowApps.data ?? []) as { id: string; user_id: string; job_id: string; status: string }[])
              .filter((x) => sibRoleIds.includes(x.job_id) && ['applied', 'approved'].includes(x.status))
              .map((x) => [x.user_id, x]),
          )
          const out: MoveOut[] = []
          for (const m of outMsg) {
            const now = appOf.get(m.thread_user_id)
            if (!now) continue
            out.push({ name: nameOf.get(m.thread_user_id) ?? '근무자', to: roleSibs.find((s) => s.id === now.job_id)?.role ?? m.to, toId: now.job_id, appId: now.id, at: m.created_at })
          }
          return { inOf, out: out.sort((x, y) => y.at.localeCompare(x.at)) }
        }),
      ).catch(() => noMove)
    : Promise.resolve(noMove)
  // 모집 중인 공고면 예전 근무자에게 모집을 알릴 수 있게
  // 아래 조회들은 서로 기다릴 필요가 없어서 한 번에 출발 (예전에는 하나씩 차례로 기다려 지원자 탭이 늦게 떴음)
  // ✏️ 정기 개선 2027-01-01 06:35: sibMine 넘김 (내 다른 회사 확정과 겹침도 보려고) — 예전: … ? pastWorkers(job, apps) : …
  const pastP = job.status === 'open' && job.end_date >= kstDate() ? pastWorkers(job, apps, sibMine) : Promise.resolve([] as PastWorker[])
  // 다른 행사에서의 근무·지각·노쇼, 관리자 평가 평균 (근무자에게는 보이지 않음)
  // 지원자의 병아리 레벨 (명단과 같게 이 회사 기록만 · 아르바이트만)
  const levelsP = companyLevels(
    job.company_id,
    [...new Map(apps.filter((a) => (a.user.member_type ?? 'worker') === 'worker').map((a) => [a.user_id, { ...a.user, id: a.user_id }])).values()],
  )
  // 추가 근로 → 주휴수당 (관리자에게만): 이 공고를 확정하면 같은 회사 다른 공고와 합쳐 한 주 15시간을 넘는 사람
  const impactP = weeklyImpact(job, apps).catch(() => new Map<string, WeekImpact>())
  const relP = ids.length
    ? Promise.all([
        reliabilityFor(job.company_id, ids, job.id),
        // 지원자가 많아도(수백 명) 빠지지 않게 100명씩 나눠 묻고, 1000줄이 넘으면 끝까지 나눠 받음
        allByIds<{ user_id: string; score: number }>(ids, (part, a, b) =>
          db().from('worker_ratings').select('id, user_id, score').eq('company_id', job.company_id).in('user_id', part).order('id').range(a, b),
        ),
        // 같은 사람이 다른 행사에 확정된 근무 (같은 시간에 겹치면 표시)
        allByIds<OtherApp>(ids, (part, a, b) =>
          db()
            .from('applications')
            .select('id, user_id, available_dates, job:jobs(id, title, start_date, end_date, start_time, end_time, day_times, status)') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
            .eq('company_id', job.company_id)
            .in('user_id', part)
            .eq('status', 'approved')
            .neq('job_id', job.id)
            .order('id')
            .range(a, b),
        ),
        // 시나리오: 지난번에 문제가 있던 사람이 또 지원 → 우리 회사 메모를 지원 카드에 (근무자에게는 안 보임)
        byIds<{ user_id: string; memo: string | null }>(ids, (part) => db().from('company_worker_notes').select('user_id, memo').eq('company_id', job.company_id).in('user_id', part))
          .then(
            (r) => new Map(((r.data ?? []) as { user_id: string; memo: string | null }[]).filter((n) => n.memo?.trim()).map((n) => [n.user_id, n.memo!.trim()])),
            () => new Map<string, string>(),
          ),
      ])
    : Promise.resolve(
        [{} as Record<string, Reliability>, [] as { user_id: string; score: number }[], [] as OtherApp[], new Map<string, string>()] as [
          Record<string, Reliability>,
          { user_id: string; score: number }[],
          OtherApp[],
          Map<string, string>,
        ],
      )
  // 결과가 늦어 정중한 기다림 안내(🙏 지원 결과 안내)가 자동으로 간 확정 대기자 (대시보드와 같은 표시 · 이 공고 · 우리 회사 문의함만)
  const waitIds = apps.filter((a) => a.status === 'applied').map((a) => a.user_id)
  const notedP = allByIds<{ thread_user_id: string; body: string }>(waitIds, (part, from, to) =>
    db()
      .from('messages')
      .select('id, thread_user_id, body')
      .eq('company_id', job.company_id)
      .eq('job_id', job.id)
      .eq('from_admin', true)
      .in('thread_user_id', part)
      .like('body', `${WAIT_HEAD}%`)
      .order('id')
      .range(from, to),
  ).then(
    (rows) => new Set(rows.filter((m) => m.body.startsWith(WAIT_HEAD)).map((m) => m.thread_user_id)),
    () => new Set<string>(),
  )
  const [past, levels, [rel, ratings, others, notes], impact, noted] = await Promise.all([pastP, levelsP, relP, impactP, notedP])
  const sib = await sibP // ✏️ 정기 개선 2026-12-18 17:35: 위 조회들과 함께 이미 출발해 있음 (예전: 없음)
  const offerOf = await offerP // ✏️ 정기 개선 2026-12-23 03:35: 역할 제안 상태 (위 조회들과 함께 이미 출발 · 예전: 없음)
  const moves = await moveP // ✏️ 정기 개선 2026-12-23 11:35: 역할 바꾼 사람 (위 조회들과 함께 이미 출발 · 예전: 없음)
  const sibClash = await sibClashP // ✏️ 정기 개선 2026-12-30 02:35: 내 다른 회사 확정과 겹침 (위 조회들과 함께 이미 출발 · 예전: 없음)
  const today = kstDate()
  const clashOf = new Map<string, { id: string; title: string; at: string }>()
  for (const a of apps) {
    if (a.status !== 'applied' && a.status !== 'approved') continue
    for (const o of others) {
      if (o.user_id !== a.user_id || !o.job || o.job.end_date < today || o.job.status === 'cancelled') continue
      const at = overlapDay({ ...job, dates: a.available_dates }, { ...o.job, dates: o.available_dates })
      if (at) {
        clashOf.set(a.user_id, { id: o.job.id, title: o.job.title, at })
        break
      }
    }
  }
  // ✏️ 사용자 요청 2026-12-12 "확정이 되어있는 근무가 있을때 다른 근무에 투입안되도록": 아직 확정 전인 사람 중 같은 시간에 이 회사 다른 공고(진행 중)에 확정된 사람
  // (서버 decideApplication과 같은 규칙 · 이미 지난 겹침은 빼고) → 확정 버튼을 막고 빨간 줄로 어디에 확정돼 있는지
  const blockOf = new Map<string, BusyClash>()
  for (const a of apps) {
    if (a.status !== 'applied' && a.status !== 'rejected') continue
    const c = firstClash({ ...job, dates: a.available_dates }, others.filter((o) => o.user_id === a.user_id))
    if (c) blockOf.set(a.user_id, c)
  }
  const Memo = ({ uid }: { uid: string }) => {
    const m = notes.get(uid)
    if (!m) return null
    return (
      <Link href={`/admin/workers/${uid}`} className="mt-1 block truncate rounded-lg bg-amber-50 px-2 py-1 text-xs text-amber-900 ring-1 ring-amber-200" data-worker-memo>
        📝 우리 메모 · {m}
      </Link>
    )
  }
  const Clash = ({ uid }: { uid: string }) => {
    // ✏️ 사용자 요청 2026-12-12: 확정을 막은 사람은 빨간 줄 '⛔ 같은 시간 확정 · 날짜 시간 · 공고' (누르면 그 공고 지원자 탭 — 거기서 취소·대기로) · 그 밖엔 예전 그대로
    const b = blockOf.get(uid)
    if (b)
      return (
        <Link
          href={`/admin/jobs/${b.jobId}?tab=apps`}
          className="mt-1 flex max-w-full animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 motion-reduce:animate-none"
          title="이 사람은 같은 시간에 다른 근무가 확정돼 있어 여기서 확정할 수 없어요 · 누르면 그 공고"
          data-app-busy={b.jobId}
        >
          <span aria-hidden>⛔</span>
          <span className="min-w-0 truncate">
            같은 시간 확정 · {fmtDate(kstDate(new Date(b.start)))} {kstTime(new Date(b.start))}~{kstTime(new Date(b.end))} {b.title}
          </span>
        </Link>
      )
    const c = clashOf.get(uid)
    if (!c) return null
    return (
      <Link href={`/admin/jobs/${c.id}`} className="mt-1 inline-block rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
        ⚠️ {fmtDate(kstDate(c.at))} 다른 근무와 겹침 · {c.title}
      </Link>
    )
  }
  // ✏️ 정기 개선 2026-12-30 02:35 — 새로 추가: '⚠ 둘째 확정과 겹침 · 내일 10:00~18:00' (내가 함께 맡은 다른 회사 · 알려 주기만)
  //   누르면 근무자 정보의 '내 다른 회사 · 앞으로 14일 근무' 상자로 (14일 안일 때만 #other-next · 그 뒤면 근무자 정보 맨 위)
  const sibUntil = new Date(Date.parse(`${today}T00:00:00Z`) + 13 * 86_400_000).toISOString().slice(0, 10)
  const sibTomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
  const SibClash = ({ uid }: { uid: string }) => {
    const c = sibClash.get(uid)
    if (!c) return null
    const d = kstDate(new Date(c.s))
    // '외 n건'이 붙으면 요일을 빼서 360px에서 회사 이름이 잘리지 않게 (요일·건수는 설명에 그대로)
    const day = d === today ? '오늘' : d === sibTomorrow ? '내일' : c.more > 0 ? fmtDate(d).replace(/\(.\)$/, '') : fmtDate(d)
    const time = c.open ? `${kstTime(new Date(c.s))}부터` : `${kstTime(new Date(c.s))}~${kstTime(new Date(c.e))}`
    return (
      <Link
        href={`/admin/workers/${uid}${d <= sibUntil ? '#other-next' : ''}`}
        className="mt-1 flex max-w-full animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200 motion-reduce:animate-none"
        title={`내가 함께 맡은 ${c.name}에서 ${fmtDate(d)} ${time}에 확정된 근무가 있어요${c.more > 0 ? ` (외 ${c.more}건)` : ''} · 확정은 막지 않아요 · 누르면 근무자 정보`}
        data-app-sib-clash={uid}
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
  const becomes = (a: AppRow) => a.status === 'applied' && impact.get(a.user_id)?.kind === 'becomes'
  // 짧게 한 줄: '확정하면 주휴 대상 · 약 33,024원' (누르면 주간 화면에서 자세히)
  const Weekly = ({ a }: { a: AppRow }) => {
    const w = impact.get(a.user_id)
    if (!w || (a.status !== 'applied' && a.status !== 'approved')) return null
    // ✏️ (사용자 요청 2026-12-15) 짧은 계약(7일 미만 · 그 주 일요일 전에 끝남)이면 '짧은 계약 · 주휴 없음' (흐리게) — 예전: 15시간만 넘으면 '주휴 대상'
    const brief = w.kind === 'brief'
    const text = brief ? '짧은 계약 · 주휴 없음' : a.status === 'approved' ? `주휴 대상 · 약 ${won(w.amount)}` : w.kind === 'becomes' ? `확정하면 주휴 대상 · 약 ${won(w.amount)}` : '이미 주휴 대상 주'
    return (
      <Link
        href={`/admin/weekly?w=${w.weekStart}`}
        title={
          brief && w.contract
            ? `${fmtDate(w.weekStart)} 주 ${hoursText(w.after)} · 계약 ${w.contract.days}일 (${fmtDate(w.contract.from)}~${fmtDate(w.contract.to)}) · 7일 이상 이어지고 그 주 일요일까지 계약이 있어야 주휴`
            : `${fmtDate(w.weekStart)} 주 ${hoursText(w.before)} → ${hoursText(w.after)}`
        }
        className={`mt-1 inline-block max-w-full truncate rounded-full px-2.5 py-0.5 text-xs font-semibold ${brief ? 'bg-bg text-mute' : becomes(a) ? 'bg-emerald-50 text-emerald-800' : 'bg-bg text-sub'}`}
        data-weekly-impact={brief ? 'brief' : a.status === 'approved' ? 'approved' : w.kind}
      >
        {text}
      </Link>
    )
  }
  const scores = scoresByUser(ratings)
  const relText = (uid: string) => {
    const r = rel[uid]
    if (!r || (r.days === 0 && r.noShow === 0)) return '첫 근무'
    return (
      <>
        근무 {r.days}일{r.late > 0 && ` · 지각 ${r.late}`}
        {r.noShow > 0 && <b className="text-rose-600"> · 노쇼 {r.noShow}</b>}
        {r.dismissed > 0 && <b className="text-rose-600"> · 귀가 조치 {r.dismissed}</b>}
      </>
    )
  }
  // 보류한 지원자는 '대기'에서 빼고 따로 (확정·미선발을 나중에 정함)
  const isHeld = (a: AppRow) => a.status === 'applied' && !!a.held_at
  // ✏️ 정기 개선 2026-12-18 17:35: 방금(1분 안) 결과를 바꾼 지원 (확정·미선발은 decided_at · 보류는 held_at) — 상태 배지 톡 (예전: 없음)
  const decideNow = Date.now()
  const justDecided = (a: AppRow) => {
    const t = isHeld(a) ? a.held_at : a.status === 'approved' || a.status === 'rejected' ? a.decided_at : null
    const ms = t ? decideNow - Date.parse(t) : NaN
    return ms >= 0 && ms < 60_000
  }
  const waiting = apps.filter((a) => a.status === 'applied' && !a.held_at).length
  const heldN = apps.filter(isHeld).length
  const approved = apps.filter((a) => a.status === 'approved')
  // 확정한 일정 금액 (관리자에게만 · 사용자 요청 2026-11-24): 사람마다 고른 날 × 하루 예정 금액 · 확정 전체 합계
  const planOf = planner(job)
  const planTotal = approved.reduce((t, a) => t + planOf(a.available_dates).gross, 0)
  // 날짜별 확정 인원 (여러 날 행사는 사람마다 가능한 날이 달라서 날마다 셈)
  const dates = dateList(job.start_date, job.end_date)
  const multi = dates.length > 1
  // ✏️ 사용자 요청 2026-12-28 (새로 추가 · 넓은 화면 표에서만 씀): '가능일 · 한마디' 칸 첫 줄 — 가능일 + 확정 금액을 한 줄로
  //   · 모든 날을 골랐거나(또는 날을 안 골랐으면) 흐린 '모든 날' · 일부만 골랐으면 그 날짜를 진하게 (4개 넘으면 3개 + '외 n일', 전체는 길게 누르면)
  //   · 금액: 모든 날 일정과 같으면 보통 글(흐린 색) · 다르면 초록 굵게 — 다른 사람만 눈에 띄게 (계산은 예전 planOf 그대로)
  const fullPlan = planOf(null)
  const availLine = (picked: string[] | null) => {
    if (!picked || dates.every((d) => picked.includes(d)))
      return (
        <span className="text-mute" data-app-avail="all">
          모든 날
        </span>
      )
    const list = [...picked].sort()
    const shown = list.length > 4 ? list.slice(0, 3) : list
    return (
      <span className="font-semibold text-ink" title={list.map(fmtDate).join(', ')} data-app-avail={list.length}>
        {shown.map(fmtDate).join(', ')}
        {list.length > shown.length && <span className="font-normal text-mute"> 외 {list.length - shown.length}일</span>}
      </span>
    )
  }
  const planLine = (plan: ReturnType<typeof planOf>, lead: boolean) => {
    const same = plan.days === fullPlan.days && plan.gross === fullPlan.gross
    return (
      <span
        className={`animate-pop tabular-nums motion-reduce:animate-none ${same ? 'text-sub' : 'font-semibold text-emerald-700'}`}
        title={same ? '모든 날 확정 일정 금액 (세전 · 대략)' : '고른 날만 계산한 금액 (세전 · 대략)'}
        data-app-plan={same ? 'all' : 'part'}
      >
        {lead && (
          <span aria-hidden className="mr-1.5 text-mute">
            ·
          </span>
        )}
        {plan.days}일 · 약 {won(plan.gross)}
      </span>
    )
  }
  // ✏️ 정기 개선 2026-12-27 08:35: 기본 시간과 다른 날 (날짜 칩 셋째 줄 · 새로 추가) — 날짜별 시간이 없는 공고는 빈 목록이라 칩이 예전 그대로
  const ownTimes = new Map(multi ? dayTimesList(job).map((x) => [x.date, x] as const) : [])
  const byDay = staffByDay(dates, approved)
  const waitByDay = staffByDay(dates, apps.filter((a) => a.status === 'applied'))
  // 만 18세 미만: 야간(22~06시)·하루 7시간 넘는 근무는 제한 (근로기준법 제69·70조) → 이 공고가 해당하면 확정할 때 한 번 더
  const est = estimateDay(job)
  const minorLimits = [est.nightMin > 0 && '야간', est.paidMin > 420 && '7시간 초과'].filter((x): x is string => !!x)
  const isMinor = (a: AppRow) => !!a.user.birth_date && ageOn(a.user.birth_date, job.start_date) < 18
  const minorWarn = (a: AppRow) => (isMinor(a) && minorLimits.length ? `${minorLimits.join('·')} 근무 제한` : null)
  // 마지막 날 근무까지 끝난 행사: 확정은 한 번 더 (밤에 끝난 행사를 확정하는 실수 막기 · 대시보드와 같게)
  const jobEnded = workOver(job, job.end_date)
  // 남은 근무일이 오늘뿐인데 오늘 근무가 이미 시작함: 확정은 한 번 더 · '전화로 확인' 안내 (대시보드와 같게)
  const startedNow = (a: AppRow) => a.status === 'applied' && !jobEnded && startedTodayOnly(job, a.available_dates, today)
  // ✏️ 정기 개선 2026-12-31 15:35 (새로 추가): 한 사람 '문자'에 미리 넣을 첫 줄 — 받는 사람이 어느 회사·공고 문자인지 바로 알게
  const smsOf = (a: AppRow) =>
    startedNow(a) ? `${smsHead(company, job.title)} 오늘 ${hhmm(jobDay(job, today).start_time)}에 시작했어요. 지금 오실 수 있나요?` : `${smsHead(company, job.title)} `
  const fullOf = (a: AppRow) => {
    if (jobEnded && a.status === 'applied') return { full: true, text: '끝난 행사 · 확정?' }
    const over = fullDays(a, dates, byDay, job.headcount)
    const warn = minorWarn(a)
    // 확정하면 주휴수당이 생기는 사람도 한 번 더 (관리자에게만 보임)
    const weekly = becomes(a)
    // 같은 날 이미 확정된 다른 근무가 있으면 한 번 더 (한 사람을 두 현장에 보내지 않게)
    const clash = a.status === 'applied' && clashOf.has(a.user_id)
    // 오늘 근무가 이미 시작 (다른 까닭이 있으면 그 문구 · 카드의 주황 줄은 따로 보임)
    const started = startedNow(a)
    return {
      full: over.length > 0 || !!warn || weekly || clash || started,
      text: warn
        ? `연소자 ${minorLimits.join('·')} · 확정?`
        : clash
          ? '겹쳐요 · 확정?'
          : weekly && over.length === 0
          ? '주휴 대상이 돼요 · 확정?'
          : started && over.length === 0
          ? '이미 시작 · 확정?'
          : !multi
          ? '인원 다 찼어요 · 확정?'
          : over.length === dates.length || over.length > 2
            ? '모든 날 인원 다 참 · 확정?'
            : `${over.map(fmtDate).join('·')} 다 참 · 확정?`,
    }
  }
  // 인원 미정 공고: 모집 인원 숫자는 '최대 인원' (부족 표시는 아무도 확정 안 된 날만)
  const tbd = headcountTbd(job)
  const minorsWaiting = minorLimits.length ? apps.filter((a) => a.status === 'applied' && isMinor(a)).length : 0
  // 확정하면 주휴수당이 생기는 대기 지원자 (관리자에게만 · 모두 확정 전에 한 번 더)
  const weeklyWaiting = apps.filter((a) => becomes(a) && !a.held_at).length
  const allOver = jobEnded || dates.some((d) => byDay[d] + waitByDay[d] > job.headcount) || minorsWaiting > 0 || weeklyWaiting > 0
  // ✏️ 정기 개선 2026-12-30 03:35 — 새로 추가: '대기 n명 모두 확정'에 들어가는 사람(보류·이 회사 겹침으로 서버가 빼는 사람 제외) 중 내 다른 회사 확정과 겹치는 사람 수
  //   1명 이상이면 '모두 확정'도 한 번 더 누르게 (막지는 않음 · 서버 approveAllApplied 그대로)
  const sibWaiting = apps.filter((a) => a.status === 'applied' && !a.held_at && !blockOf.has(a.user_id) && sibClash.has(a.user_id)).length
  // 모집이 끝났는데(마감·종료·지난 행사·남은 날 인원 다 참) 대기자가 남아 있으면: 미선발로 정리하고 결과 알리기
  // 마지막 날 근무까지 끝났으면(오늘 저녁 포함) 모집도 끝난 것: 대기자는 확정이 아니라 미선발 알림으로 정리
  const recruitDone =
    jobEnded ||
    job.status !== 'open' || job.end_date < today || dates.filter((d) => d >= today).every((d) => byDay[d] >= job.headcount)
  const canRejectWaiting = waiting > 0 && job.status !== 'cancelled' && recruitDone
  // 아직 모집 중인데 필요한 만큼 뽑았으면 (예: 10명 계획 · 5명만): 마감하고 남은 대기자에게 미선발 알림을 한 번에
  // (안 뽑힌 사람이 결과를 몰라 '확정됐나요?' 연락하지 않게 · 사용자 요청 2026-11-12)
  const canCloseNotify = !canRejectWaiting && waiting > 0 && job.status === 'open' && approved.length > 0 && job.end_date >= today
  // 남은 날 모두 확정이 꽉 참 (끝난 행사·인원 미정 빼고) — 요약 줄 '✓ 인원 다 참' (정리 2026-11-25)
  const ahead = dates.filter((d) => d >= today)
  const fullNow = !jobEnded && !tbd && ahead.length > 0 && ahead.every((d) => byDay[d] >= job.headcount)
  const shownDay = day && dates.includes(day) ? day : null
  const order = { approved: 0, applied: 1, rejected: 2, cancelled: 3 }
  // 정렬: 지원순(기본) · 레벨 높은 순(이 회사 기록으로 센 병아리 레벨 · 전문가는 뒤) · 평점 높은 순 · 경험 많은 순 · 성실한 순(노쇼·귀가 조치·지각 적은 순)
  const avg = (uid: string) => {
    const s = scores[uid]
    return s?.length ? s.reduce((x, y) => x + y, 0) / s.length : 0
  }
  // ✏️ 정기 개선 2026-12-02 08:36: 지원자 전문 분야 말이 의뢰 글에 있는지 (카드의 '✓ 분야 맞음'과 같은 기준)
  const fieldOk = (a: AppRow) => specialtyMatch(a.user.specialty, `${job.title} ${job.task ?? ''} ${job.event_name ?? ''}`).length > 0
  const fieldN = job.audience === 'expert' ? apps.filter((a) => a.status !== 'cancelled' && a.status !== 'rejected' && fieldOk(a)).length : 0
  const by: Record<string, (a: AppRow, b: AppRow) => number> = {
    time: () => 0,
    level: (a, b) => (levels.get(b.user_id)?.xp ?? -1) - (levels.get(a.user_id)?.xp ?? -1),
    rating: (a, b) => avg(b.user_id) - avg(a.user_id),
    exp: (a, b) => (rel[b.user_id]?.days ?? 0) - (rel[a.user_id]?.days ?? 0),
    // ✏️ 정기 개선 2027-01-01 01:35: '성실한 순' = 카드 배지의 성실 점수 높은 순 (배지 숫자와 순서가 어긋나지 않게 · 이 회사 기록만)
    //   점수 없는 사람(기록 3번 전)·전문가는 뒤 · 점수가 같으면 예전 순서(노쇼·귀가 조치·지각 적은 순 → 경험 많은 순)
    //   예전: reliable: (a, b) => { const bad = …; return bad(a.user_id) - bad(b.user_id) || 경험 차이 },
    reliable: (a, b) => {
      const sc = (u: string) => levels.get(u)?.score?.score ?? -1
      const bad = (u: string) => (rel[u]?.noShow ?? 0) * 3 + (rel[u]?.dismissed ?? 0) * 3 + (rel[u]?.late ?? 0)
      return sc(b.user_id) - sc(a.user_id) || bad(a.user_id) - bad(b.user_id) || (rel[b.user_id]?.days ?? 0) - (rel[a.user_id]?.days ?? 0)
    },
    // ✏️ 정기 개선 2026-12-02 08:36: 전문가 의뢰만 — '✓ 분야 맞음' 지원자 먼저 (같으면 지원순 그대로)
    ...(job.audience === 'expert' ? { field: (a: AppRow, b: AppRow) => Number(fieldOk(b)) - Number(fieldOk(a)) } : {}),
  }
  const cmp = by[sort] ?? by.time
  const sorted = [...apps]
    .filter((a) => !shownDay || !a.available_dates || a.available_dates.includes(shownDay))
    .sort((a, b) => order[a.status] - order[b.status] || cmp(a, b))

  // 휴대폰: 대기는 펼쳐 두고, 확정은 대기가 있으면 접어 둠, 미선발·취소는 접어 둠 (카드가 길어서)
  // 여러 명 골라 한 번에 확정·미선발 (대기 중인 지원자만) · data-warn: 확정 전에 한 번 더 물어볼 까닭
  const pickBox = (a: AppRow) =>
    a.status === 'applied' && !a.held_at && waiting > 1 ? (
      <label className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg active:bg-bg" aria-label={`${a.user.name} 고르기`}>
        <input
          type="checkbox"
          name="app"
          value={a.id}
          form={BULK_FORM}
          // ✏️ 정기 개선 2026-12-30 04:35: 근무 겹침 다음에 '다른 회사 겹침' (위 '⚠ … 확정과 겹침' 줄이 있는 사람 · 고른 사람 확정에서 한 번 더 물음)
          //   예전: … clashOf.has(a.user_id) ? '근무 겹침' : becomes(a) ? '주휴 대상' : …
          data-warn={jobEnded ? '끝난 행사' : minorWarn(a) ? '연소자' : clashOf.has(a.user_id) ? '근무 겹침' : sibClash.has(a.user_id) ? '다른 회사 겹침' : becomes(a) ? '주휴 대상' : startedNow(a) ? '이미 시작' : undefined}
          className="size-5 accent-brand-600"
        />
      </label>
    ) : null
  const mobileCard = (a: AppRow) => {
    const age = a.user.birth_date ? ageOn(a.user.birth_date, job.start_date) : null
    return (
      // 고르면 카드 테두리가 파랗게 (어떤 사람을 골랐는지 한눈에)
      // id: 문의 화면의 '지원자 보기'가 이 사람 카드로 바로 내려옴 (#app-…) — 온 카드는 테두리로 표시
      <div key={a.id} id={`app-${a.id}`} className={`card scroll-mt-32 space-y-2.5 p-4 transition-shadow duration-200 data-[hash-focus]:ring-2 data-[hash-focus]:ring-brand-400 has-checked:ring-2 has-checked:ring-brand-400 ${a.status === 'cancelled' || a.status === 'rejected' ? 'opacity-50' : ''}`}>
        <div className="flex items-center gap-3">
          {pickBox(a)}
          <Avatar id={a.user_id} name={a.user.name} photoAt={a.user.photo_at} size="lg" />
          {/* ✏️ 정기 개선 2026-12-18 17:35: 머리 두 줄 — 1줄 이름 ··· 상태(확정 대기·보류…) / 2줄 레벨·나이·배지
               360px에서 상태 배지만 홀로 둘째 줄 오른쪽 끝으로 밀려 빈칸이 생기던 것 고침 · 긴 배지는 2줄 전체 너비로 그대로
               예전: 한 칸에 이름·레벨·나이·배지·상태(ml-auto)를 모두 넣어 줄바꿈 */}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex min-w-0 items-center gap-2" data-app-head>
              <Link href={`/admin/workers/${a.user_id}`} className="min-w-0 truncate text-[17px] font-bold">
                {a.user.name}
              </Link>
              {/* 방금(1분 안) 확정·미선발·보류로 바꾼 카드는 상태가 0.25초 톡 (눌렀더니 바뀐 게 보이게 · 움직임 줄이기면 없음) */}
              {isHeld(a) ? (
                <span className={`badge ml-auto shrink-0 bg-violet-50 text-violet-700 ${justDecided(a) ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`} data-held data-app-status={justDecided(a) ? 'new' : undefined}>
                  보류
                </span>
              ) : (
                <span className={`badge ml-auto shrink-0 ${APP_STATUS[a.status].cls} ${justDecided(a) ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`} data-app-status={justDecided(a) ? 'new' : undefined}>
                  {adminLabel(a.status)}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-1.5 empty:hidden" data-app-meta>
              <LevelBadge x={levels.get(a.user_id)} />
              {age != null && <span className="text-sm text-mute">만 {age}세</span>}
              {a.user.member_type && a.user.member_type !== 'worker' && (
                <span className={`badge ${MEMBER_TYPES[a.user.member_type].badge}`}>
                  {MEMBER_TYPES[a.user.member_type].emoji} {MEMBER_TYPES[a.user.member_type].short}
                  {a.user.specialty ? ` · ${a.user.specialty.split(',').slice(0, 2).join('·')}` : ''}
                </span>
              )}
              {/* ✏️ 정기 개선 2026-12-01 17:36: 전문가 의뢰 — 지원자 전문 분야 말이 의뢰 글(제목·업무·행사 이름)에 들어 있으면 '✓ 분야 맞음' (맞는 사람을 빨리 고르게 · 분야 이름은 옆 배지에 이미 있어 되풀이하지 않음) */}
              {job.audience === 'expert' && specialtyMatch(a.user.specialty, `${job.title} ${job.task ?? ''} ${job.event_name ?? ''}`).length > 0 && (
                <span className="badge animate-pop bg-emerald-50 text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none" data-app-field-match>
                  ✓ 분야 맞음
                </span>
              )}
              {scores[a.user_id] && <StarAvg scores={scores[a.user_id]} />}
              {age != null && age < 18 && <span className="badge bg-rose-50 text-rose-600">연소자</span>}
              {minorWarn(a) && <span className="badge bg-rose-600 text-white">🌙 {minorWarn(a)}</span>}
            </div>
          </div>
        </div>
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-mute">
          <span>
            {relText(a.user_id)} · 지원 {kstDateTime(a.created_at)}
          </span>
          {/* ✏️ 정기 개선 2026-12-18 17:35: 내가 함께 맡은 다른 회사에서 일한 날 '다른 회사 둘째 3일' (예전: 없음) */}
          <SibWorkBadge rows={sib.get(a.user_id)} />
          {/* ✏️ 정기 개선 2026-12-23 11:35: 역할 제안을 받아 이 역할로 옮겨 온 사람 '🔁 ‘설치’에서 옮겨 옴 · 오늘 14:20' (대기·확정만 · 예전: 없음) */}
          {(a.status === 'applied' || a.status === 'approved') && <RoleMoveIn m={moves.inOf.get(a.user_id)} />}
          {/* 결과가 늦어 '조금만 기다려 주세요' 안내가 자동으로 간 사람 (누르면 그 대화) */}
          {a.status === 'applied' && noted.has(a.user_id) && (
            <Link href={`/admin/chat/${a.user_id}`} className="badge bg-bg text-mute" title="결과가 늦어 '조금만 기다려 주세요' 안내가 자동으로 갔어요 · 누르면 대화" data-app-noted>
              🙏 기다림 안내
            </Link>
          )}
        </p>
        <Clash uid={a.user_id} />
        {/* ✏️ 정기 개선 2026-12-30 02:35: 내 다른 회사 확정과 겹침 (예전: 없음) */}
        <SibClash uid={a.user_id} />
        {startedNow(a) && (
          <p className="mt-1 truncate rounded-lg bg-amber-50 px-2 py-1 text-xs font-semibold text-amber-800 ring-1 ring-amber-200" data-app-started>
            {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: hhmm(job.start_time)) */}
            ⏰ 오늘 {hhmm(jobDay(job, kstDate()).start_time)}에 이미 시작했어요 · 확정 전에 전화로 확인
          </p>
        )}
        <Weekly a={a} />
        <Memo uid={a.user_id} />
        {/* 확정한 사람: 이 사람 전체 일정 금액 (확정하면 톡 나타남) */}
        {a.status === 'approved' && (() => {
          const pl = planOf(a.available_dates)
          return (
            <p className="flex animate-pop items-center gap-1.5 text-sm" data-app-plan>
              <span className="text-mute">확정 일정</span>
              <b className="tabular-nums">{pl.days}일</b>
              <span className="text-mute">· 약</span>
              <b className="text-emerald-700 tabular-nums">{won(pl.gross)}</b>
            </p>
          )
        })()}
        {/* ✏️ 정기 개선 2026-12-17 06:35: empty:hidden 더함 — 하루짜리 행사에서 가능일 줄을 빼면 한마디·경력이 없을 때 빈 회색 상자가 남지 않게 (예전: className="rounded-xl bg-bg px-3 py-2 text-sm text-sub") */}
        <div className="rounded-xl bg-bg px-3 py-2 text-sm text-sub empty:hidden">
          {/* ✏️ 정기 개선 2026-12-17 06:35: 가능일을 날짜 칩으로 — 여러 날 행사는 행사 날 모두 칩(고른 날 진하게 · 안 고른 날 줄 긋기 · 대기자는 이미 다 찬 날 주황 '· 참')
              '가능일 n/m일 · 다 찬 날 n일' · 칩을 누르면 그날 근무할 수 있는 사람만 (위 날짜 칩과 같은 거르기 · 다시 누르면 풀기)
              하루짜리 행사는 위 공고 날짜와 같은 말이라 줄을 뺌
              예전: <p>가능일 {a.available_dates ? a.available_dates.map(fmtDate).join(', ') : '전체'}</p> */}
          {multi && (
            <AvailDays
              dates={dates}
              picked={a.available_dates}
              full={a.status === 'applied' && !tbd ? fullDays(a, dates, byDay, job.headcount).filter((d) => d >= today) : []}
              on={shownDay}
              today={today}
              href={(d) => `/admin/jobs/${job.id}?tab=apps${sort === 'time' ? '' : `&sort=${sort}`}${shownDay === d ? '' : `&day=${d}`}`}
            />
          )}
          {/* ✏️ 사용자 요청 2026-12-22 (#187): 한마디 + '🙋 다른 역할 가능' · '💡 제안' 칩 + '🔁 다른 역할 제안' (대기·확정만)
              예전: {a.message && <p className="text-ink">“{a.message}”</p>} */}
          {/* ✏️ 정기 개선 2026-12-23 03:35: offers 더함 (보낸 역할 제안 상태 칩 · 답 기다림인 역할은 고르는 칸에서 뺌)
              예전: <ApplyNote msg={a.message} appId={…} options={roleOffers} /> */}
          <ApplyNote msg={a.message} appId={a.status === 'applied' || a.status === 'approved' ? a.id : undefined} options={roleOffers} offers={a.status === 'applied' || a.status === 'approved' ? offerOf.get(a.user_id) : undefined} />
          {!!a.user.careers?.length && (
            <p className="mt-0.5 text-xs">
              🎪 {careerText(a.user.careers[0])}
              {a.user.careers.length > 1 && ` 외 ${a.user.careers.length - 1}건`}
            </p>
          )}
        </div>
        {/* ✏️ 정기 개선 2026-12-31 15:35: smsBody 더함 — 문자 앱에 '[회사 · 공고]' 첫 줄 (이미 시작한 오늘 근무면 '지금 오실 수 있나요?'까지)
            예전: <ContactButtons phone={a.user.phone} name={a.user.name} urgent={startedNow(a)} /> */}
        <ContactButtons phone={a.user.phone} name={a.user.name} urgent={startedNow(a)} smsBody={smsOf(a)} />
        {a.status === 'approved' && <PositionInput appId={a.id} value={a.position} listId={`pos-${job.id}`} />}
        <Decide a={a} wide full={fullOf(a).full} fullText={fullOf(a).text} blocked={blockOf.has(a.user_id)} sib={sibClash.has(a.user_id)} ended={jobEnded} /> {/* ✏️ 사용자 요청 2026-12-12: blocked 더함 · ✏️ 정기 개선 2026-12-30 03:35: sib 더함 (내 다른 회사 확정과 겹치면 한 번 더 · 예전: sib 없음) · ✏️ 정기 개선 2027-01-02 19:35: ended 더함 (예전: 없음) */}
      </div>
    )
  }
  // 사람 더 모으기 (이전 근무자에게 알리기 · 번호로 추가): 모집 중이면 목록 위, 모집이 끝났으면(마감·끝난 행사·인원 다 참) 목록 아래 — 정리 2026-11-25
  const addTools =
    past.length > 0 || canAddDirect ? (
      <div className="space-y-2" data-apps-add>
        {past.length > 0 && <InvitePast jobId={job.id} jobTitle={job.title} company={company} link={`${origin}/jobs/${job.id}`} workers={past} />}
        <div className="flex flex-wrap gap-2 empty:hidden">
          {canAddDirect && (
            // 가끔 쓰는 '번호로 직접 추가'는 접어 둠 (누르면 칸이 한 줄로 열림 · 화면을 덜 차지하게)
            <details className="group open:basis-full" data-direct-add>
              <summary className="btn-white btn-sm cursor-pointer list-none before:hidden group-open:bg-line [&::-webkit-details-marker]:hidden">＋ 번호로 추가</summary>
              {/* 접혀 있을 때는 아예 숨김 (좁은 버튼 폭에 맞춰 칸이 꺾여 그려지지 않게) */}
              <form action={addWorkerToJob.bind(null, job.id)} className="mt-2 hidden animate-pop gap-1.5 group-open:flex">
                <PhoneInput name="phone" className="input min-w-0 flex-1 py-1.5 text-sm" placeholder="가입자 휴대폰 번호" aria-label="가입자 휴대폰 번호" />
                <SubmitButton className="btn-primary btn-sm shrink-0">직접 추가</SubmitButton>
              </form>
            </details>
          )}
        </div>
      </div>
    ) : null
  const groups: [string, AppRow[], boolean][] = [
    ['대기', sorted.filter((a) => a.status === 'applied' && !a.held_at), true],
    ['보류', sorted.filter(isHeld), waiting === 0],
    ['확정', sorted.filter((a) => a.status === 'approved'), waiting === 0],
    ['미선발·취소', sorted.filter((a) => a.status === 'rejected' || a.status === 'cancelled'), false],
  ]

  return (
    <div className="space-y-4">
      {/* 배치 칸에서 이미 쓴 배치를 골라 넣게 */}
      <datalist id={`pos-${job.id}`}>
        {[...new Set(approved.map((a) => a.position).filter(Boolean))].map((p) => (
          <option key={p} value={p!} />
        ))}
      </datalist>
      {/* 한 사람씩 확정·되돌리면 머리글 아래 '확정 n명 · 전체 약 ○원 · +○원' (확정한 카드는 접힌 칸으로 들어가므로) */}
      <PlanToast total={planTotal} count={approved.length} />
      {/* 위쪽 정리 (사용자 요청 2026-11-25 'uiux 정리'): 요약 → 할 일(확정·미선발) → 주휴 한 줄 → 확정자 연락 순서로 · 내용은 그대로
          · 인원이 다 찼거나 모집이 끝났으면 '미선발 알림'이 먼저(파란 버튼) · '모두 확정'은 흰 버튼 (끝난 행사와 같은 규칙 · 넘치게 확정하는 실수 막기)
          · '번호로 추가'는 '이전 근무자에게 모집 알리기'와 같은 곳(사람 더 모으기)으로 옮김 */}
      <div className="space-y-2.5" data-apps-head>
        <p className="text-sm text-sub">
          확정 <b className="text-ink">{approved.length}</b>
          {tbd ? '명 · 인원 미정' : ` / 모집 ${job.headcount}명`} · 대기 {waiting}명{heldN > 0 && ` · 보류 ${heldN}명`}
          {/* 끝난 행사에 대기자가 남았으면: 확정 대신 미선발로 정리할 때 (대시보드의 '끝난 행사'와 같은 표시) */}
          {/* ✏️ 정기 개선 2026-12-31 18:35: 아래(확정 전체 일정 뒤)에서 여기로 옮김 — 첫 줄 '대기 n명' 옆에 붙게 · 글자·색·data 그대로 · 톡 튀어나옴 0.25s (움직임 줄이기면 멈춤)
              예전 className: "badge ml-1.5 bg-bg text-mute" */}
          {jobEnded && waiting > 0 && (
            <span className="badge ml-1.5 animate-pop bg-bg text-mute [animation-duration:250ms] motion-reduce:animate-none" data-apps-ended>
              끝난 행사
            </span>
          )}
          {/* 남은 날 모두 확정이 꽉 참: 더 뽑을 필요 없음을 한눈에 */}
          {fullNow && (
            <span className="badge ml-1.5 animate-pop bg-emerald-50 text-emerald-700" data-apps-full>
              ✓ 인원 다 참
            </span>
          )}
          {/* 확정한 전체 일정 금액 (확정·되돌리기 하면 숫자가 통 튐) */}
          {/* ✏️ 사용자 요청 2026-12-28: 넓은 화면(1024px~)에선 요약과 같은 줄에 가는 세로선으로 이어 붙임 (휴대폰은 예전처럼 다음 줄) · 예전: className="block whitespace-nowrap" */}
          {approved.length > 0 && (
            <span className="block whitespace-nowrap lg:ml-2 lg:inline lg:border-l lg:border-line lg:pl-2" data-apps-plan-total>
              확정 전체 일정 약 <LiveNumber value={planTotal} className="font-bold text-emerald-700" />원
            </span>
          )}
          {/* ✏️ 정기 개선 2026-12-31 18:35: '끝난 행사' 표를 위(대기 n명 바로 뒤)로 옮김 — 휴대폰에서 '확정 전체 일정' 줄 아래 혼자 떨어져 있던 것 (예전: 이 자리) */}
        </p>
        {/* ✏️ 정기 개선 2026-12-23 11:35 (새로 추가 · 예전: 없음): 이 역할에서 다른 역할로 옮긴 사람 (지금 그 역할에 대기·확정으로 있는 사람만 · 이름 → 그 공고의 그 사람 카드) */}
        <RoleMoveOut rows={moves.out} />
        {/* 마감 직후(#settle)면 '미선발 알림' 버튼으로 — 공고 상태가 바뀌면(모집 중 → 마감) 다시 살펴봄 */}
        {canRejectWaiting && <HashFlash key={job.status} id="settle" />}
        {/* ✏️ 사용자 요청 2026-12-28 "너무 UIUX 난잡해 깔끔하게 해줘": 넓은 화면(1024px~)에선 할 일 버튼(왼쪽)과 확정자 연락(오른쪽, 가는 세로선으로 나눔)을 한 줄에
            · 주휴 한 줄은 그 아래 · 휴대폰은 예전 순서·모양 그대로 (할 일 → 주휴 → 연락) · 버튼 내용·색은 그대로
            예전: 할 일 버튼 줄 / 주휴 한 줄 / 확정자 연락 줄이 각각 따로 (넓은 화면에서도 2~3줄) */}
        <div className="space-y-2.5 empty:hidden lg:flex lg:flex-wrap lg:items-center lg:gap-x-3 lg:gap-y-2 lg:space-y-0" data-apps-actions>
        {(waiting > 0 || canCloseNotify) && (
          <div className="flex flex-wrap gap-2" data-apps-decide>
            {/* 모집이 끝났거나(마감·끝난 행사·남은 날 인원 다 참) 대기자가 남음: '미선발 알림'이 먼저(파란 버튼) */}
            {canRejectWaiting && (
              // id="settle": '모집 마감'을 눌렀는데 대기자가 남으면 여기(#settle)로 와서 이 버튼이 가운데로 오고 둘레가 번쩍임 (HashFlash · 움직임 줄이기면 테두리만 · 정기 개선 2026-11-25 19:35)
              <form action={rejectWaiting.bind(null, job.id)} id="settle" data-ended-notify={jobEnded ? '' : undefined} data-settle-first>
                <ConfirmSubmit className="btn-primary btn-sm" confirmText={jobEnded ? `끝난 행사 · 대기 ${waiting}명에게 미선발 알림?` : `대기 ${waiting}명 미선발 · 알림 보낼까요?`}>
                  🙏 대기 {waiting}명 미선발 알림
                </ConfirmSubmit>
              </form>
            )}
            {waiting > 0 && (
              <form action={approveAllApplied.bind(null, job.id)} data-approve-all>
                {/* 모집 인원을 넘기게 되면 한 번 더 확인 */}
                {/* ✏️ 정기 개선 2026-12-30 03:35: 내 다른 회사 확정과 겹치는 대기자가 있어도 한 번 더 (예전: {allOver ? ( ) */}
                {allOver || sibWaiting > 0 ? (
                  <ConfirmSubmit
                    className={canRejectWaiting ? 'btn-white btn-sm' : 'btn-primary btn-sm'}
                    confirmText={
                      jobEnded
                        ? `끝난 행사 · ${waiting}명 모두 확정?`
                        : minorsWaiting
                        ? `연소자 ${minorsWaiting}명(${minorLimits.join('·')}) 포함 · 확정?`
                        : sibWaiting // ✏️ 정기 개선 2026-12-30 03:35 — 새로 추가 (연소자 다음 · 주휴·인원 앞)
                        ? `다른 회사와 겹치는 ${sibWaiting}명 포함 · 확정?`
                        : weeklyWaiting && !dates.some((d) => byDay[d] + waitByDay[d] > job.headcount)
                          ? `주휴 대상 ${weeklyWaiting}명 생겨요 · 모두 확정?`
                          : multi
                          ? `${tbd ? '최대' : '모집'} ${job.headcount}명을 넘는 날이 있어요 · 확정?`
                          : `${tbd ? '최대' : '모집'} ${job.headcount}명 → ${approved.length + waiting}명 돼요 · 확정?`
                    }
                  >
                    대기 {waiting}명 모두 확정
                  </ConfirmSubmit>
                ) : (
                  <SubmitButton className={canRejectWaiting ? 'btn-white btn-sm' : 'btn-primary btn-sm'}>대기 {waiting}명 모두 확정</SubmitButton>
                )}
              </form>
            )}
            {canCloseNotify && (
              <form action={rejectWaiting.bind(null, job.id, true)} data-close-notify>
                {/* 회색 바탕 위라 흰 버튼 (회색 버튼은 바탕과 같은 색이라 글자처럼만 보임 — batch187) */}
                <ConfirmSubmit className="btn-white btn-sm" confirmText={`모집 마감 · 대기 ${waiting}명에게 알릴까요?`}>
                  🙏 마감하고 대기 {waiting}명 미선발 알림
                </ConfirmSubmit>
              </form>
            )}
          </div>
        )}
        {/* 추가 근로 → 주휴수당 (관리자에게만): 확정하면 한 주 15시간을 넘는 대기 지원자 — 한 줄로 */}
        {(() => {
          const n = apps.filter(becomes)
          if (!n.length) return null
          return (
            // ✏️ 사용자 요청 2026-12-28: 넓은 화면에선 버튼 줄 아래 한 줄 전체로 (lg:order-last lg:basis-full · 휴대폰은 예전 그대로)
            <Link href={`/admin/weekly?w=${job.start_date}`} className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-900 lg:order-last lg:basis-full" data-weekly-impact-summary>
              <b className="min-w-0 flex-1 truncate">확정하면 주휴 대상 {n.length}명 · 약 {won(n.reduce((t, a) => t + (impact.get(a.user_id)?.amount ?? 0), 0))}</b>
              <span aria-hidden className="shrink-0">›</span>
            </Link>
          )
        })()}
        {/* 확정자 연락 (문자 · 번호 복사) — 할 일 아래 한 줄 */}
        {/* ✏️ 사용자 요청 2026-12-28: 넓은 화면에선 할 일 버튼 오른쪽 끝 (할 일 버튼이 있으면 가는 세로선으로 나눔) · 예전: 감싸는 div 없이 GroupContact만 */}
        {approved.some((a) => (a.user.phone ?? '').replace(/\D/g, '').length >= 9) && (
          <div className={waiting > 0 || canCloseNotify ? 'lg:ml-auto lg:border-l lg:border-line lg:pl-3' : ''} data-apps-contact>
            {/* ✏️ 정기 개선 2026-12-31 14:35: ack 추가 — 누르면 '문자 앱을 열었어요 · 받는 사람 n명' 안내 (예전: ack 없음) */}
            <GroupContact ack phones={approved.map((a) => a.user.phone)} label={`확정 ${approved.length}명에게 문자`} body={`${smsHead(company, job.title)} `} copyClassName="btn-white btn-sm" />
          </div>
        )}
        </div>
      </div>
      {/* 여러 날 행사: 날짜별 확정 인원 (모자란 날은 빨갛게) · 누르면 그날 가능한 사람만 */}
      {multi && (
        <div className="space-y-2">
          <div className="fade-x flex gap-1.5 overflow-x-auto pb-1">
            {/* ✏️ 정기 개선 2026-12-04 13:36: 10:36에 여기 넣은 ChipInView를 뺌 — 이 줄 끝에 원래 있던 KeepChipInView가 같은 일을 해서 둘이 겹쳤음 (원래 것은 그대로) */}
            {dates.map((d) => {
              // 인원 미정: 숫자는 최대 인원이라 '부족'은 아무도 확정 안 된 날만
              const short = d >= today && (tbd ? byDay[d] === 0 : byDay[d] < job.headcount)
              const on = shownDay === d
              return (
                <Link
                  key={d}
                  href={`/admin/jobs/${job.id}?tab=apps${sort === 'time' ? '' : `&sort=${sort}`}${on ? '' : `&day=${d}`}`}
                  scroll={false}
                  data-chip-on={on ? '' : undefined}
                  className={`flex shrink-0 flex-col items-center rounded-xl px-3 py-1.5 text-xs font-semibold ring-1 transition active:scale-95 ${
                    on ? 'bg-ink text-white ring-ink' : short ? 'bg-rose-50 text-rose-700 ring-rose-200' : 'bg-white text-sub ring-line'
                  }`}
                >
                  <span>{fmtDate(d)}</span>
                  <span className="tabular-nums">
                    {tbd ? `확정 ${byDay[d]}명` : `확정 ${byDay[d]}/${job.headcount}`}
                    {short && !on && !tbd && ` · ${job.headcount - byDay[d]} 부족`}
                  </span>
                  {/* ✏️ 정기 개선 2026-12-27 08:35: 그날만 시간이 다르면 짧게 '19~22시' (새로 추가 · 다른 날 칩은 예전 그대로) */}
                  {ownTimes.has(d) && (
                    <span
                      className={`text-[10px] font-medium tabular-nums ${on ? 'text-white/80' : 'text-brand-700'}`}
                      title={`이날 ${spanText(ownTimes.get(d)!.start, ownTimes.get(d)!.end)}`}
                      data-apps-chip-time={d}
                    >
                      {spanShort(ownTimes.get(d)!.start, ownTimes.get(d)!.end)}
                    </span>
                  )}
                  {/* 날마다 몇 칸 찼는지 얇은 막대 (처음 보일 때 칸이 차례로 차오름 · 인원 미정은 정원이 없어 막대 없음) */}
                  {!tbd && (
                    <SlotBar
                      value={byDay[d]}
                      max={job.headcount}
                      height="h-1"
                      className="mt-1 w-full"
                      color={on ? 'bg-white' : short ? 'bg-rose-500' : 'bg-brand-500'}
                      track={on ? 'bg-white/25' : short ? 'bg-rose-100' : 'bg-bg'}
                    />
                  )}
                </Link>
              )
            })}
            {/* 고른 날짜가 줄 밖에 숨어 있으면 가운데로 */}
            {shownDay && <KeepChipInView on={shownDay} />}
          </div>
          {shownDay && (
            <p className="flex items-center justify-between gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm text-brand-700">
              <span>
                <b>{fmtDate(shownDay)}</b>에 근무할 수 있는 사람만 보는 중 · 대기 {waitByDay[shownDay]}명
                {/* ✏️ 정기 개선 2026-12-14 07:35 — 새로 추가: 고른 날이 모자라면 '· n명 부족' (켜진 칩에는 부족 수가 안 보여서 · 0.25초 톡 · 움직임 줄이기면 없음) */}
                {!tbd && shownDay >= today && byDay[shownDay] < job.headcount && (
                  <b className="ml-1 inline-block animate-[pop_0.25s_var(--ease-spring)_both] text-rose-600 tabular-nums motion-reduce:animate-none" data-day-short={job.headcount - byDay[shownDay]}>
                    · {job.headcount - byDay[shownDay]}명 부족
                  </b>
                )}
              </span>
              <Link href={`/admin/jobs/${job.id}?tab=apps`} scroll={false} className="shrink-0 font-semibold underline">
                전체 보기
              </Link>
            </p>
          )}
        </div>
      )}
      {apps.length > 1 && (
        // 누르면 그 칩이 바로 켜지고 아래 지원자 목록이 새 순서를 받을 때까지 살짝 흐려짐 (SORT_DIM)
        <SortChips
          label="지원자 정렬"
          value={by[sort] ? sort : 'time'}
          options={(
            [
              ['time', '지원순'],
              // ✏️ 정기 개선 2026-12-02 08:36: 전문가 의뢰에만 '분야 맞는 순'
              ...(job.audience === 'expert' ? ([['field', '분야 맞는 순']] as const) : []),
              ['level', '레벨 높은 순'],
              ['rating', '평점 높은 순'],
              ['exp', '경험 많은 순'],
              ['reliable', '성실한 순'],
            ] as const
          ).map(([k, label]) => ({
            value: k,
            label,
            href: `/admin/jobs/${job.id}?tab=apps${k === 'time' ? '' : `&sort=${k}`}${shownDay ? `&day=${shownDay}` : ''}`,
          }))}
        />
      )}
      {/* ✏️ 정기 개선 2026-12-02 08:36: '분야 맞는 순'인데 맞는 사람이 없으면 한 줄 (순서는 지원순과 같음 · 0.25초 톡 · 움직임 줄이기면 없음) */}
      {sort === 'field' && job.audience === 'expert' && apps.length > 1 && fieldN === 0 && (
        <p className="animate-pop text-xs font-semibold text-mute [animation-duration:250ms] motion-reduce:animate-none" data-field-none>
          분야가 맞는 지원자가 아직 없어요 · 지원순으로 보여요
        </p>
      )}
      {!recruitDone && addTools}
      {apps.length === 0 ? (
        // 빈 화면: 다음에 할 일을 알려 줌 (모집 중일 때만 — 끝난 공고엔 권하지 않음)
        <Empty icon="📣" title="아직 지원자가 없어요">
          {job.status === 'open' && job.end_date >= kstDate() ? '위의 모집 문구를 단톡방에 올려 보세요' : undefined}
        </Empty>
      ) : (
        <>
          {/* 휴대폰·태블릿: 카드 (확정·미선발 버튼과 한마디를 옆으로 밀지 않고 바로) · 1024px 넘으면 표 */}
          {/* 문의 화면 '지원자 보기'로 왔으면 그 사람 카드로 내려가 테두리로 표시 */}
          <HashFocus prefix="app-" />
          {/* 휴대폰 카드·PC 표 중 화면에 맞는 것만 그림 (예전엔 둘 다 그려 하나를 숨김 — 사람이 많으면 다시 그리기가 두 배) */}
          <MediaOnly query="(max-width: 1023.98px)">
            <div className={`space-y-2 lg:hidden ${SORT_DIM}`} data-app-list>
              {groups.map(([label, list, open]) =>
                list.length === 0 ? null : open ? (
                  <div key={label} className="stagger space-y-2" data-app-group={label}>
                    {label !== '대기' ? (
                      <h3 className="pt-2 text-sm font-bold text-sub">{label} {list.length}명</h3>
                    ) : (
                      waiting > 1 && (
                        // 여러 명을 한 번에: 모두 고른 뒤 아래 막대에서 확정·미선발
                        <div className="flex items-center justify-between gap-2 pl-1">
                          <h3 className="text-sm font-bold text-sub">대기 {list.length}명</h3>
                          <PickAll label="모두 고르기" />
                        </div>
                      )
                    )}
                    {list.map(mobileCard)}
                  </div>
                ) : (
                  // 접힌 칸은 펼칠 때 그림 (수백 명이면 미리 그려 두느라 느렸음)
                  <LazyDetails
                    key={label}
                    className="pt-2"
                    group={label}
                    ids={list.map((a) => `app-${a.id}`) /* ✏️ 정기 개선 2026-12-10 00:35: #app-로 오면 펼쳐 그 카드로 (예전: 없음) */}
                    summaryClassName="cursor-pointer py-1 text-sm font-bold text-sub"
                    summary={
                      <>
                        {label} {list.length}명
                        {/* ✏️ 정기 개선 2026-12-18 17:35: 방금(1분 안) 확정·보류·미선발로 옮긴 사람이 있으면 접힌 칸 제목에 '방금 n명' 0.25초 톡
                             (대기 카드가 사라지고 어디로 갔는지 보이게 · 움직임 줄이기면 없음) — 예전: 없음 */}
                        {list.some(justDecided) && (
                          <span
                            className={`badge ml-1.5 animate-pop align-middle [animation-duration:250ms] motion-reduce:animate-none ${label === '확정' ? 'bg-emerald-50 text-emerald-700' : label === '보류' ? 'bg-violet-50 text-violet-700' : 'bg-bg text-sub'}`}
                            data-app-group-new={list.filter(justDecided).length}
                          >
                            방금 {list.filter(justDecided).length}명
                          </span>
                        )}
                      </>
                    }
                  >
                    <div className="mt-2 space-y-2">{list.map(mobileCard)}</div>
                  </LazyDetails>
                ),
              )}
            </div>
          </MediaOnly>

          <MediaOnly query="(min-width: 1024px)">
            <div className={`card hidden overflow-x-auto p-0 lg:block ${SORT_DIM}`}>
              {/* ✏️ 사용자 요청 2026-12-28 "너무 UIUX 난잡해 깔끔하게 해줘": 넓은 화면 표 — 칸 내용은 그대로 두고 줄을 낮고 가지런하게
                  · 칸 글을 위쪽에 맞춤 (줄마다 높이가 달라도 첫 줄이 한 줄로 보이게) · '지원' 칸은 '상태' 칸 아래 작은 글로 합침 (7칸 → 6칸)
                  · 가능일: 모든 날이면 '모든 날', 고른 날만이면 진하게 · 금액은 모두 같으면 흐리게, 다르면 초록 (다른 사람만 눈에 띔)
                  · 한마디·경력은 한 줄로 자르고 전체는 길게 누르면(title)
                  예전: <table className="table"> · 칸 7개(이름·연락처·가능일 · 한마디·이력·지원·상태·버튼) · 가능일/금액/한마디/경력이 줄마다 2~4줄 */}
              <table className="table [&_td]:align-top" data-apps-table>
                <thead>
                  <tr>
                    <th className="whitespace-nowrap">
                      {waiting > 1 && (
                        <span className="mr-1 inline-block align-middle">
                          <PickAll />
                        </span>
                      )}
                      이름
                    </th>
                    <th>연락처</th>
                    <th>가능일 · 한마디</th>
                    <th>이력</th>
                    {/* ✏️ 사용자 요청 2026-12-28: '지원' 칸을 '상태' 칸으로 합침 (지원 시각은 상태 아래 작은 글) · 예전: <th>지원</th> <th>상태</th> */}
                    <th>상태 · 지원</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {sorted.map((a) => {
                    const age = a.user.birth_date ? ageOn(a.user.birth_date, job.start_date) : null
                    return (
                      <tr key={a.id} className={`[&:has(:checked)>td]:bg-brand-50 ${a.status === 'cancelled' || a.status === 'rejected' ? 'opacity-50' : ''}`}>
                        <td className="whitespace-nowrap">
                          <span className="mr-1 inline-block align-middle">{pickBox(a)}</span>
                          <span className="mr-2 inline-block align-middle">
                            <Avatar id={a.user_id} name={a.user.name} photoAt={a.user.photo_at} size="sm" />
                          </span>
                          <Link href={`/admin/workers/${a.user_id}`} className="font-semibold hover:text-brand-600">
                            {a.user.name}
                          </Link>
                          {age != null && <span className="ml-1 text-xs text-mute">만 {age}세</span>}
                          {scores[a.user_id] && (
                            <span className="ml-1">
                              <StarAvg scores={scores[a.user_id]} />
                            </span>
                          )}
                          {age != null && age < 18 && <span className="badge ml-1 bg-rose-50 text-rose-600">연소자</span>}
                          {minorWarn(a) && <span className="badge ml-1 bg-rose-600 text-white">🌙 {minorWarn(a)}</span>}
                          {a.status === 'approved' && (
                            <div className="mt-1">
                              <PositionInput appId={a.id} value={a.position} listId={`pos-${job.id}`} />
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap">
                          {/* ✏️ 정기 개선 2026-12-31 15:35: smsBody 더함 (예전: smsBody 없음) */}
                          <ContactButtons phone={a.user.phone} name={a.user.name} stack smsBody={smsOf(a)} />
                        </td>
                        <td className="min-w-48 text-xs text-sub">
                          {/* ✏️ 사용자 요청 2026-12-28: 가능일 · 금액을 한 줄로 (내용은 그대로) — 아래 예전 모양 그대로 적어 둠
                              예전: {a.available_dates ? a.available_dates.map(fmtDate).join(', ') : '전체'}
                                    {a.status === 'approved' && <div className="mt-0.5 animate-pop font-semibold text-emerald-700 tabular-nums" data-app-plan>{n}일 · 약 {금액}</div>}
                              · 하루짜리 공고는 날짜가 하나뿐이라 날짜 글은 뺌 (예전: 모든 줄에 같은 날짜/'전체') */}
                          <div className="max-w-[20rem] space-y-0.5">
                            {(multi || a.status === 'approved') && (
                              <div className="flex flex-wrap items-baseline gap-x-1.5 tabular-nums" data-app-days>
                                {multi && availLine(a.available_dates)}
                                {a.status === 'approved' && planLine(planOf(a.available_dates), multi)}
                              </div>
                            )}
                            {/* ✏️ 사용자 요청 2026-12-22 (#187): 한마디 + 다른 역할 가능 · 제안 칩 · 예전: {a.message && <div className="mt-0.5 text-ink">“{a.message}”</div>} */}
                            {/* ✏️ 정기 개선 2026-12-23 07:35: 넓은 화면 표에도 보낸 역할 제안 상태 칩 (보기만 · 제안 보내기는 카드에서) · 예전: <ApplyNote msg={a.message} block /> */}
                            {/* ✏️ 사용자 요청 2026-12-28: clamp 더함 — 한마디는 한 줄로 자르고 전체는 길게 누르면 (예전: clamp 없이 여러 줄) */}
                            <ApplyNote msg={a.message} block clamp options={roleOffers} offers={a.status === 'applied' || a.status === 'approved' ? offerOf.get(a.user_id) : undefined} />
                            {/* ✏️ 사용자 요청 2026-12-28: 경력 한 줄 — 흐린 글 · 넘치면 잘라 '…' (line-clamp-1: 1024px에서도 표가 틀 안에 들어가게) · 길게 누르면 경력 전체 (예전: <div className="mt-0.5"> 그대로 꺾여 2줄까지) */}
                            {!!a.user.careers?.length && (
                              <div className="line-clamp-1 text-mute" title={a.user.careers.map(careerText).join('\n')} data-app-career>
                                🎪 {careerText(a.user.careers[0])}
                                {a.user.careers.length > 1 && ` 외 ${a.user.careers.length - 1}건`}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="text-xs whitespace-nowrap text-sub">
                          {relText(a.user_id)}
                          {/* ✏️ 정기 개선 2026-12-18 17:35: 내가 함께 맡은 다른 회사에서 일한 날 (예전: 없음) */}
                          {sib.has(a.user_id) && (
                            <div className="mt-0.5">
                              <SibWorkBadge rows={sib.get(a.user_id)} />
                            </div>
                          )}
                          {/* ✏️ 정기 개선 2026-12-23 11:35: 옮겨 온 사람 (넓은 화면 표 · 대기·확정만 · 예전: 없음) */}
                          {(a.status === 'applied' || a.status === 'approved') && moves.inOf.has(a.user_id) && (
                            <div className="mt-0.5 whitespace-normal">
                              <RoleMoveIn m={moves.inOf.get(a.user_id)} />
                            </div>
                          )}
                          <div>
                            <Clash uid={a.user_id} />
                            {/* ✏️ 정기 개선 2026-12-30 02:35: 내 다른 회사 확정과 겹침 (예전: 없음) */}
                            <SibClash uid={a.user_id} />
                            <Weekly a={a} />
                            <Memo uid={a.user_id} />
                          </div>
                        </td>
                        {/* ✏️ 사용자 요청 2026-12-28: '지원' 칸과 '상태' 칸을 한 칸으로 — 상태 칩 아래 지원 시각(작은 회색) · 기다림 안내는 그 아래 그대로
                            예전: <td className="text-xs whitespace-nowrap text-mute">{지원 시각}{기다림 안내}</td> <td>{상태 칩}</td> 두 칸 */}
                        <td className="whitespace-nowrap">
                          {isHeld(a) ? <span className="badge bg-violet-50 text-violet-700">보류</span> : <span className={`badge ${APP_STATUS[a.status].cls}`}>{adminLabel(a.status)}</span>}
                          <div className="mt-1 text-[11px] text-mute tabular-nums" title="지원한 시각" data-app-applied-at>
                            {kstDateTime(a.created_at)} 지원
                          </div>
                          {a.status === 'applied' && noted.has(a.user_id) && (
                            <div className="mt-1 text-xs">
                              <Link href={`/admin/chat/${a.user_id}`} className="badge bg-bg text-mute" title="결과가 늦어 '조금만 기다려 주세요' 안내가 자동으로 갔어요 · 누르면 대화" data-app-noted>
                                🙏 기다림 안내
                              </Link>
                            </div>
                          )}
                        </td>
                        <td className="whitespace-nowrap">
                          <Decide a={a} full={fullOf(a).full} fullText={fullOf(a).text} blocked={blockOf.has(a.user_id)} sib={sibClash.has(a.user_id)} ended={jobEnded} /> {/* ✏️ 사용자 요청 2026-12-12: blocked 더함 · ✏️ 정기 개선 2026-12-30 03:35: sib 더함 (예전: sib 없음) · ✏️ 정기 개선 2027-01-02 19:35: ended 더함 (예전: 없음) */}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </MediaOnly>
        </>
      )}
      {recruitDone && addTools}
      {/* ✏️ 정기 개선 2026-12-10 00:35: 긴 빨간 글 한 덩어리 → '확정자 중 만 18세 미만 n명' + 이름(만 n세) 칩(누르면 그 사람 카드로 · 접힌 묶음이면 펼침)
          + 받을 서류 한 줄(이 공고에 걸리는 제한이 있으면 함께) · 예전 글은 그대로 '자세히'에 접어 둠. 칩 pop 0.25s (움직임 줄이기면 없음)
          예전: <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">만 18세 미만 근무자는 … 근로 제한이 있습니다.</p> 한 줄만 */}
      {(() => {
        const minorsOk = apps.filter((a) => a.status === 'approved' && a.user.birth_date && ageOn(a.user.birth_date, job.start_date) < 18)
        if (!minorsOk.length) return null
        return (
          <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800 ring-1 ring-rose-200/70" data-apps-minor={minorsOk.length}>
            <p className="font-semibold break-keep" data-apps-minor-title>
              📝 확정자 중 만 18세 미만 {minorsOk.length}명
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {minorsOk.map((a) => (
                <a
                  key={a.id}
                  href={`#app-${a.id}`}
                  className="inline-flex min-w-0 animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 rounded-full bg-white/70 px-2.5 py-1 text-xs font-semibold ring-1 ring-black/5 transition active:scale-95 motion-reduce:animate-none"
                  data-apps-minor-name={a.user_id}
                >
                  <span className="max-w-[9rem] truncate">{a.user.name}</span>{' '}
                  <span className="shrink-0 font-normal opacity-80">만 {ageOn(a.user.birth_date!, job.start_date)}세</span>
                </a>
              ))}
            </div>
            <p className="mt-1.5 text-xs break-keep text-rose-700" data-apps-minor-sub>
              친권자 동의서·가족관계증명서 받아 두기
              {minorLimits.length ? (
                <>
                  {' · '}
                  {/* 360px에서 '7시간 / 초과'처럼 중간에서 끊기지 않게 한 덩어리로 */}
                  <span className="inline-block">이 공고는 {minorLimits.join('·')} 근무 제한</span>
                </>
              ) : null}
            </p>
            <details className="mt-1 text-xs text-rose-700" data-apps-minor-more>
              <summary className="tap cursor-pointer font-semibold">자세히</summary>
              <p className="mt-1 break-keep">
                만 18세 미만 근무자는 친권자(후견인) 동의서와 가족관계증명서를 받아 두어야 하며(근로기준법 제66조), 하루 7시간·야간(22~06시) 근로 제한이
                있습니다.
              </p>
            </details>
          </div>
        )
      })()}
      {/* 고른 지원자가 있으면 아래에 붙는 '미선발 n명 · 선택 n명 확정' */}
      {waiting > 1 && (
        <BulkApproveBar
          approve={decideSelected.bind(null, job.id, 'approved')}
          reject={decideSelected.bind(null, job.id, 'rejected')}
          hold={holdSelected.bind(null, job.id)}
          headcount={job.headcount}
          approved={approved.length}
          tbd={tbd}
        />
      )}
    </div>
  )
}
