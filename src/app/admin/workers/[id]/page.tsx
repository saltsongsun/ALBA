import RosterLock, { RosterOpenBar, RosterTooMany } from '@/components/RosterLock'
import { ROSTER_MINUTES, rosterUnlockedFor, rosterViewAllowed } from '@/lib/rosterLock'
import type { Metadata } from 'next'
import Link from 'next/link'
import Presence from '@/components/Presence'
import { notFound } from 'next/navigation'
import { assignWorkerToJob, deleteRating, requestAccount } from '@/app/actions/admin'
import HashFlash from '@/components/HashFlash'
import { RatingForm, ResetPin, RevealInfo, RevealRrn, WorkerEditForm } from '@/components/admin'
import Fold, { ShowMore } from '@/components/Fold'
import PhotoUpload from '@/components/PhotoUpload'
import Avatar from '@/components/Avatar'
import Icon from '@/components/Icon'
import { StarAvg, StarRow } from '@/components/Stars'
import { ConfirmSubmit } from '@/components/ui'
import Flash from '@/components/Flash'
import { decrypt } from '@/lib/crypto'
import { db, must } from '@/lib/db'
import { withWeeklyPay } from '@/lib/weekly'
import { maskAccount, maskAddress, maskName, maskPhone, won } from '@/lib/format'
import OpenOnHash from '@/components/OpenOnHash'
import { calcDay, scheduledEnd, settle, shiftOf, workingToday } from '@/lib/pay'
import { reliabilityFor } from '@/lib/reliability'
import { requireAdmin } from '@/lib/session'
import { workerInCompany } from '@/lib/company'
import { MEMBER_TYPES } from '@/lib/members'
import { ageOn, fmtDate, fmtDateLong, fmtDateRange, kstDate, kstDateTime } from '@/lib/time'
import { waitingAsk } from '@/lib/shiftLink' // ✏️ 사용자 요청 2026-12-12: 변경 동의 기다리는 사람은 '종료 안 누름' 대신
import type { Application, Attendance, Job, SignedDoc, UserRow, WorkerRating } from '@/lib/types'
import { isUuid } from '@/lib/validate'
import { careerText } from '@/lib/careers'
import { signalOf } from '@/lib/signals'
import { endOpenCalm } from '@/lib/endOpen' // ✏️ 정기 개선 2026-12-29 20:35: '행사 끝날 때까지' 공고 예정 종료 뒤 3시간 (새로 추가)
import { OUT_ASK_HEAD } from '@/lib/signals' // ✏️ 정기 개선 2026-12-29 20:35: 근무 종료 버튼을 보냈는지 (새로 추가)
// ✏️ 정기 개선 2027-01-02 17:35 (새로 추가): 서류 칸 '알림' — 한 명 서명 알림 (출퇴근 탭과 같은 서버 동작) · 방금 보냈는지 · 알림 시각
import { SIGN_NUDGE } from '@/lib/signals'
import { remindSignOne } from '@/app/actions/admin'
import { SubmitButton } from '@/components/ui'
import { kstTime } from '@/lib/time'
import { companyLevels } from '@/lib/xpCompany'
import { SCORE_BADGE, SCORE_RULE, scoreDetail, type WorkScore } from '@/lib/workScore' // ✏️ 사용자 요청 2027-01-01: 성실 점수 칩 (새로 추가)
import { workerPaydays } from '@/lib/worker-payday'
import { todayWorkLine, type WorkMsg } from '@/lib/todayWork' // ✏️
import TodayWorkLine from '@/components/TodayWorkLine' // ✏️
// ✏️ 정기 개선 2026-12-05 23:36: 근무 이력을 달별로 묶을 때 '2026년 11월' (지난 공고·대금 지급과 같은 글자)
import { monthLabel } from '@/lib/docList'
// ✏️ 정기 개선 2026-12-06 11:35: 내가 함께 맡은 다른 회사에서 일한 날 칩 (예전: 없음)
import OtherCompanyWork, { OtherCompanyWorkList, type OtherWork } from '@/components/OtherCompanyWork'
import BankCheck from '@/components/BankCheck' // ✏️ 정기 개선 2026-12-12 01:35
// ✏️ 정기 개선 2026-12-30 01:35: 내 다른 회사에서 확정된 앞으로 14일 근무 상자 · 날짜별 시간 · 날짜 목록 (새로 추가 · 예전: 없음)
import OtherCompanyNext, { type OtherNext } from '@/components/OtherCompanyNext'
import { jobDay } from '@/lib/pay'
import { dateList, hhmm, kstAt } from '@/lib/time'
import { isEndOpen } from '@/lib/endOpen'

export const metadata: Metadata = { title: '근무자 정보' }

/** 근무자 머리: 사진(바꾸기)·이름. 지원 전 회원이면 사진은 보기만 */
function Head({ userId, name, photoAt, editable, children }: { userId: string; name: string; photoAt: string | null; editable: boolean; children: React.ReactNode }) {
  if (editable) {
    return (
      <PhotoUpload userId={userId} name={name} photoAt={photoAt} admin>
        {children}
      </PhotoUpload>
    )
  }
  return (
    <div className="flex items-start gap-4">
      <Avatar id={userId} name={name} photoAt={photoAt} size="xl" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

export default async function WorkerPage(props: PageProps<'/admin/workers/[id]'>) {
  const admin = await requireAdmin()
  const { id } = await props.params
  if (!isUuid(id)) notFound()
  // 명단 잠금·열람 횟수 확인을 기다리는 동안 자료 조회를 미리 출발 (화면에는 확인을 통과한 뒤에만 씀)
  // 가입 회원은 모든 회사 공용이라 누구나 볼 수 있지만, 주민번호·계좌·주소·비상연락처·수정은 이 회사에 지원한 사람만
  const relatedP = workerInCompany(admin.companyId, id)
  const sp = await props.searchParams
  const today = kstDate()
  // 이 회사가 보낸 마지막 '계좌 등록 요청' (같은 요청을 거듭 보내지 않게 표시)
  const askedP = Promise.resolve(
    db()
        .from('messages')
        .select('body, created_at')
        .eq('company_id', admin.companyId)
        .eq('thread_user_id', id)
        .eq('from_admin', true)
        .order('created_at', { ascending: false })
        .limit(50)
        .then((r) => (must(r) as { body: string; created_at: string }[]).find((m) => signalOf(m.body) === 'account')?.created_at ?? null),
  )
  // ✏️ 오늘 이 회사 공고로 보낸 늦어요·현장 확인 요청 (머리 아래 '오늘 근무' 한 줄 · 이 회사 문의함만) — 정기 개선 2026-11-26 17:35
  const todayMsgsP = Promise.resolve(
    db()
      .from('messages')
      .select('job_id, body, created_at, from_admin')
      .eq('company_id', admin.companyId)
      .eq('thread_user_id', id)
      .eq('from_admin', false)
      .order('created_at', { ascending: false })
      .limit(50)
      .then((r) => (must(r) as WorkMsg[]).filter((m) => kstDate(m.created_at) === today)),
  )
  // ✏️ 정기 개선 2026-12-29 20:35 — 새로 추가: 오늘 이 회사가 이 사람에게 보낸 근무 종료 버튼 (🏁 근무 종료 확인) — '행사 끝날 때까지' 공고에서
  //   아직 안 보냈으면 '종료 안 누름' 대신 '행사 진행 중' (관리자 홈 카드와 같은 기준) · 이 회사 대화만 · 못 읽으면 null → 예전처럼 '종료 안 누름'
  const outAskMsgsP = Promise.resolve(
    db()
      .from('messages')
      .select('job_id, body, created_at, from_admin, company_id')
      .eq('company_id', admin.companyId)
      .eq('thread_user_id', id)
      .eq('from_admin', true)
      .order('created_at', { ascending: false })
      .limit(100)
      .then(
        (r) => ((r.data ?? []) as (WorkMsg & { company_id: string | null })[]).filter((m) => m.company_id === admin.companyId && m.from_admin && kstDate(m.created_at) === today && m.body?.startsWith(OUT_ASK_HEAD)),
        () => null,
      ),
  )
  // ✏️ 정기 개선 2027-01-02 17:35 — 새로 추가: 이 회사가 이 사람에게 보낸 서명 알림(✍️ 서류 서명 요청) 중 공고마다 가장 최근 시각
  //   이 회사 대화만 (company_id 한 번 더 확인) · 못 읽으면 빈 칸 → 예전처럼 '알림' 버튼만 (보내기는 서버가 10분 제한으로 다시 막음)
  const signAskP = Promise.resolve(
    db()
      .from('messages')
      .select('job_id, body, created_at, from_admin, company_id')
      .eq('company_id', admin.companyId)
      .eq('thread_user_id', id)
      .eq('from_admin', true)
      .order('created_at', { ascending: false })
      .limit(100)
      .then(
        (r) => {
          const at = new Map<string, string>()
          for (const m of (r.data ?? []) as { job_id: string | null; body: string | null; created_at: string; from_admin: boolean; company_id: string | null }[]) {
            if (m.company_id !== admin.companyId || !m.from_admin || !m.job_id) continue
            if ((m.body ?? '').split('\n')[0] !== SIGN_NUDGE) continue
            if (!at.has(m.job_id)) at.set(m.job_id, m.created_at)
          }
          return at
        },
        () => new Map<string, string>(),
      ),
  )
  const batchP = Promise.all([
    db().from('users').select('*').eq('id', id).maybeSingle(),
    db()
      .from('applications')
      .select('*, job:jobs(*)').eq('company_id', admin.companyId)
      .eq('user_id', id)
      .order('created_at', { ascending: false })
      .then((r) => must(r) as (Application & { job: Job })[]),
    db().from('attendance').select('*').eq('company_id', admin.companyId).eq('user_id', id).then((r) => must(r) as Attendance[]),
    db()
      .from('signed_docs')
      .select('id, job_id, title, status, signed_at').eq('company_id', admin.companyId)
      .eq('user_id', id)
      .order('created_at', { ascending: false })
      .then((r) => must(r) as Pick<SignedDoc, 'id' | 'job_id' | 'title' | 'status' | 'signed_at'>[]),
    db()
      .from('worker_ratings')
      .select('id, job_id, rater_id, score, comment, updated_at, job:jobs(title), rater:users!worker_ratings_rater_id_fkey(name)').eq('company_id', admin.companyId)
      .eq('user_id', id)
      .order('updated_at', { ascending: false })
      .then(
        (r) =>
          must(r) as unknown as (Pick<WorkerRating, 'id' | 'job_id' | 'rater_id' | 'score' | 'comment' | 'updated_at'> & {
            job: { title: string } | null
            rater: { name: string } | null
          })[],
      ),
    reliabilityFor(admin.companyId, [id]),
    // 바로 확정할 수 있는 공고 (모집 중·마감, 아직 끝나지 않음)
    db()
      .from('jobs')
      .select('id, title, start_date, end_date, status').eq('company_id', admin.companyId)
      .in('status', ['open', 'closed'])
      .gte('end_date', today)
      .order('start_date')
      .then((r) =>
        (must(r) as Pick<Job, 'id' | 'title' | 'start_date' | 'end_date' | 'status'>[]).filter(
          (j) => ['open', 'closed'].includes(j.status) && j.end_date >= today,
        ),
      ),
    // 이 회사에만 보이는 메모 · 이 회사 관리자인지
    db().from('company_worker_notes').select('memo').eq('company_id', admin.companyId).eq('user_id', id).maybeSingle(),
    db().from('company_members').select('role').eq('company_id', admin.companyId).eq('user_id', id).maybeSingle(),
  ])
  // ✏️ 정기 개선 2026-12-06 11:35: 내가 함께 맡은 다른 회사에서 이 사람이 일한 날 (출근 기록 있는 날 · 오늘까지)
  //   내가 소속된 회사만 (최고 관리자로 둘러보는 회사·지금 보는 회사는 빼고) → 이 회사만 맡은 관리자에겐 아무것도 안 감 — 예전: 없음
  const otherMine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
  const otherWorkP: Promise<OtherWork[]> = otherMine.length
    ? Promise.resolve(
        db()
          .from('attendance')
          .select('company_id, work_date, clock_in')
          .eq('user_id', id)
          .in('company_id', otherMine.map((c) => c.id))
          .lte('work_date', today)
          .limit(3000)
          .then((r) => {
            const by = new Map<string, Set<string>>()
            for (const a of must(r) as { company_id: string; work_date: string; clock_in: string | null }[]) {
              // 한 번 더 확인: 내가 맡은 다른 회사 · 출근한 날만
              if (!a.clock_in || a.work_date > today || !otherMine.some((c) => c.id === a.company_id)) continue
              by.set(a.company_id, (by.get(a.company_id) ?? new Set()).add(a.work_date))
            }
            return otherMine
              .filter((c) => by.has(c.id))
              .map((c) => {
                const days = [...by.get(c.id)!].sort()
                return { id: c.id, name: c.name, days: days.length, last: days[days.length - 1] }
              })
              .sort((x, y) => y.last.localeCompare(x.last))
          }),
      )
    : Promise.resolve([])
  // ✏️ 정기 개선 2026-12-30 01:35 — 새로 추가: 내가 함께 맡은 다른 회사에서 이 사람이 확정된 앞으로 14일 근무 (오늘 포함 · 아직 안 끝난 날만)
  //   위 '내 다른 회사'와 같은 회사만 (내가 소속된 곳 · 최고 관리자로 둘러보는 회사·지금 보는 회사는 빼고) · 공고 제목·다른 사람 정보는 안 가져옴
  //   고른 날(available_dates)·날짜별 시간(day_times)·밤샘 근무 반영 · 확정만 (대기·취소·미선발 빼고) · 모집 중/마감 공고만
  const nextUntil = new Date(Date.parse(`${today}T00:00:00Z`) + 13 * 86_400_000).toISOString().slice(0, 10)
  // ✏️ 정기 개선 2026-12-31 01:35: job 더함 (그 회사 공고 id — 줄을 누르면 그 회사로 바꾸고 그 공고로 · 예전: job 없음)
  type NextRaw = { company_id: string; job: string; date: string; start: string; end: string; open: boolean; a: number; b: number }
  const otherNextP: Promise<NextRaw[]> = otherMine.length
    ? Promise.resolve(
        db()
          .from('applications')
          // ✏️ 정기 개선 2026-12-31 01:35: job_id 더함 (예전: 'company_id, status, available_dates, job:jobs(…)' · 나머지 그대로)
          .select('company_id, job_id, status, available_dates, job:jobs(company_id, status, start_date, end_date, start_time, end_time, day_times, conditions)')
          .eq('user_id', id)
          .eq('status', 'approved')
          .in('company_id', otherMine.map((c) => c.id))
          .limit(500)
          .then((r) => {
            const now = Date.now()
            const out: NextRaw[] = []
            for (const a of must(r) as unknown as { company_id: string; job_id: string; status: string; available_dates: string[] | null; job: (Pick<Job, 'company_id' | 'status' | 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'day_times' | 'conditions'>) | null }[]) {
              const j = a.job
              // 한 번 더 확인: 확정 · 내가 맡은 다른 회사 · 공고도 같은 회사 · 모집 중/마감 · 14일 안
              if (a.status !== 'approved' || !j || j.company_id !== a.company_id || !otherMine.some((c) => c.id === a.company_id)) continue
              if (!['open', 'closed'].includes(j.status) || j.end_date < today || j.start_date > nextUntil) continue
              for (const d of dateList(j.start_date > today ? j.start_date : today, j.end_date < nextUntil ? j.end_date : nextUntil)) {
                if (a.available_dates?.length && !a.available_dates.includes(d)) continue
                const t = jobDay(j, d)
                const s = kstAt(d, t.start_time).getTime()
                let e = kstAt(d, t.end_time).getTime()
                if (e <= s) e += 86_400_000
                if (e <= now) continue // 오늘 이미 끝난 근무는 뺌
                out.push({ company_id: a.company_id, job: a.job_id, date: d, start: hhmm(t.start_time), end: hhmm(t.end_time), open: isEndOpen(j), a: s, b: e }) // ✏️ 정기 개선 2026-12-31 01:35: job 더함
              }
            }
            return out.sort((x, y) => x.a - y.a).slice(0, 60)
          }),
      )
    : Promise.resolve([])
  otherNextP.catch(() => {}) // ✏️ 정기 개선 2026-12-30 01:35 — 새로 추가
  otherWorkP.catch(() => {})
  relatedP.catch(() => {})
  batchP.catch(() => {})
  askedP.catch(() => {})
  todayMsgsP.catch(() => {})
  outAskMsgsP.catch(() => {}) // ✏️ 정기 개선 2026-12-29 20:35 — 새로 추가
  signAskP.catch(() => {}) // ✏️ 정기 개선 2027-01-02 17:35 — 새로 추가
  // 보안: 명단은 관리자 본인 비밀번호를 한 번 더 넣어야 열림 (10분)
  const rosterLeft = await rosterUnlockedFor(admin.id)
  if (!rosterLeft) return <RosterLock next={`/admin/workers/${id}`} minutes={ROSTER_MINUTES} /* ✏️ 정기 개선 2026-12-31 04:35: others — 내가 관리자인 다른 회사도 같이 열린다는 줄 (예전: others 없음) */ others={admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').map((c) => c.name)} />
  if (!(await rosterViewAllowed(admin, 'detail'))) return <RosterTooMany />
  const [related, [{ data }, apps, atts, docs, ratings, relMap, openJobs, { data: note }, { data: member }]] = await Promise.all([relatedP, batchP])
  const found = data as UserRow | null
  // 다른 회사 관리자·외주 업체 계정은 근무자 화면으로 열지 않음
  // 직접 가입해 확인 전인 회사는 우리 회사에 지원한 회원만 볼 수 있음
  // 우리 회사와 관계없는 회원: 탈퇴·정지 계정, 관리자·외주 업체 계정, 확인 전 회사는 못 봄
  if (!found || (!related && (found.role === 'admin' || found.member_type === 'vendor' || !admin.companyVerified || !found.active))) notFound()
  // 메모·관리자 표시는 이 회사 기준 (다른 회사 메모·소속은 보이지 않게)
  const u: UserRow = { ...found, admin_memo: (note as { memo: string | null } | null)?.memo ?? null, role: member ? 'admin' : 'worker' }
  const rel = relMap[id]
  // 앱 메시지를 열 수 있는지: 대화 화면(/admin/chat)과 같은 기준 — 이 회사에 지원했거나 이 회사와 주고받은 글이 있음
  const canChat =
    related ||
    ((await db().from('messages').select('id', { count: 'exact', head: true }).eq('company_id', admin.companyId).eq('thread_user_id', id).then((r) => r.count, () => 0)) ?? 0) > 0
  // 병아리 레벨 (명단과 같게 이 회사 기록만 · 아르바이트만) — 사용자 요청 2026-11-13 '레벨도 근무자명단에 표기'
  // 레벨 · 주휴수당 포함 금액 · 계좌 요청 기록을 함께 기다림
  // ✏️ 정기 개선 2026-12-30 01:35: 끝에 otherNextRaw(다른 회사 앞으로 14일 근무)도 함께 기다림 — 예전: const [levels, attsPay, askedRaw, pd, otherWork] = await Promise.all([ … otherWorkP … ])
  const [levels, attsPay, askedRaw, pd, otherWork, otherNextRaw] = await Promise.all([
    (u.member_type ?? 'worker') === 'worker' ? companyLevels(admin.companyId, [u]) : Promise.resolve(new Map()),
    withWeeklyPay(atts, admin.companyId),
    askedP,
    // 근무 이력의 지급 상태: 이 회사가 알린 정산일 · 이 회사로 온 급여 문의만 (다른 회사 안내는 읽지 않음)
    atts.length ? workerPaydays(id, admin.companyId).catch(() => null) : Promise.resolve(null),
    otherWorkP.catch(() => [] as OtherWork[]), // ✏️ 정기 개선 2026-12-06 11:35
    otherNextP.catch(() => [] as NextRaw[]), // ✏️ 정기 개선 2026-12-30 01:35 — 새로 추가
  ])
  // ✏️ 정기 개선 2026-12-30 01:35 — 새로 추가: 다른 회사 근무가 이 회사 확정 근무와 시간이 겹치는지 / 같은 날인지
  //   이 회사 확정 지원만 (apps는 이 회사 것만 읽음) · 모집 중/마감 공고 · 같은 14일 · 고른 날·날짜별 시간·밤샘 반영
  const myWins = otherNextRaw.length
    ? apps
        .filter((a) => a.status === 'approved' && a.job && a.job.company_id === admin.companyId && ['open', 'closed'].includes(a.job.status))
        .flatMap((a) =>
          dateList(a.job.start_date > today ? a.job.start_date : today, a.job.end_date < nextUntil ? a.job.end_date : nextUntil)
            .filter((d) => !a.available_dates?.length || a.available_dates.includes(d))
            .map((d) => {
              const t = jobDay(a.job, d)
              const s = kstAt(d, t.start_time).getTime()
              let e = kstAt(d, t.end_time).getTime()
              if (e <= s) e += 86_400_000
              return { d, s, e }
            }),
        )
    : []
  const otherNext: OtherNext[] = otherNextRaw.map((n) => ({
    id: n.company_id,
    name: otherMine.find((c) => c.id === n.company_id)?.name ?? '',
    date: n.date,
    start: n.start,
    end: n.end,
    open: n.open,
    clash: myWins.some((w) => w.s < n.b && n.a < w.e) ? 'time' : myWins.some((w) => w.d === n.date) ? 'day' : null,
    job: n.job, // ✏️ 정기 개선 2026-12-31 01:35 — 새로 추가
  }))
  // ✏️ 사용자 요청 2026-12-12 "일정변경이 된거면 종료를 안누름이 아니라 변경동의" — 새로 추가: 오늘 근무 중인 기록이 있을 때만 이 사람의 답 기다림 근무시간 변경 요청 (이 회사 요청만)
  const waitAsks = atts.some((a) => a.work_date === today && !!a.clock_in && !a.clock_out)
    ? (
        (await db()
          .from('shift_changes')
          .select('job_id, user_id, work_date, start_time, end_time, created_at, status')
          .eq('company_id', admin.companyId)
          .eq('user_id', id)
          .eq('status', 'pending')
          .limit(50)
          .then((r) => r.data ?? [], () => [])) as { job_id: string; user_id: string; work_date: string | null; start_time: string; end_time: string; created_at: string; status: string }[]
      ).filter((c) => c.status === 'pending' && c.user_id === id)
    : []
  const level = levels.get(u.id)
  const levelScore = (level?.score ?? null) as WorkScore | null // ✏️ 사용자 요청 2027-01-01: 성실 점수 (이 회사 기록만 · 새로 추가)
  const account = decrypt(u.bank_account_enc)
  const age = u.birth_date ? ageOn(u.birth_date, kstDate()) : null
  const jobs = new Map(apps.map((a) => [a.job_id, a.job]))
  // ✏️ 정기 개선 2026-12-29 20:35 — 새로 추가: 이 회사가 오늘 보낸 근무 종료 버튼 (못 읽으면 null → 예전처럼 '종료 안 누름')
  const outAsk = related ? await outAskMsgsP.catch(() => null) : null
  // ✏️ 정기 개선 2027-01-02 17:35 — 새로 추가: 서류 칸 '알림' — 공고마다 마지막 서명 알림 시각 (이 회사 대화만 · 못 읽으면 빈 칸)
  const signAskAt = related ? await signAskP.catch(() => new Map<string, string>()) : new Map<string, string>()
  // 주휴수당 포함 (정산 탭과 같은 금액 · 위에서 함께 읽음)
  const perJob = [...new Set(atts.map((a) => a.job_id))]
    .map((jid) => {
      const job = jobs.get(jid)
      if (!job) return null
      const rows = attsPay.filter((a) => a.job_id === jid)
      // 오늘 근무 시간이 끝났는데 종료를 안 누름 → '근무 중'이 아니라 '종료 안 누름' + 출퇴근에서 바로 고치기 (근무자 화면과 같은 기준: 바뀐 근무 시간 포함)
      const over = rows.find((r) => !!r.clock_in && !r.clock_out && r.work_date === today && Date.now() >= scheduledEnd(shiftOf(job, r), r.work_date).getTime())
      // ✏️ 사용자 요청 2026-12-12: 더 늦게 끝나는 근무시간 변경에 답을 기다리면 '종료 안 누름'이 아니라 '변경 동의 기다림' (관리자 홈 카드와 같은 기준)
      const wait = over ? waitingAsk(waitAsks, jid, id, today) : undefined
      // ✏️ 정기 개선 2026-12-29 20:35 — 새로 추가: '행사 끝날 때까지' 공고 · 예정 종료 + 3시간 안 · 출근 뒤 근무 종료 버튼 안 보냄 → '행사 진행 중' (위 오늘 근무 줄·관리자 홈과 같은 기준)
      const calm =
        over && !wait && outAsk
          ? endOpenCalm(job, scheduledEnd(shiftOf(job, over), over.work_date).getTime(), outAsk.some((m) => m.job_id === jid && !!over.clock_in && m.created_at > over.clock_in), Date.now())
          : false
      return {
        job,
        s: settle(job, rows.map((r) => calcDay(job, r))),
        live: workingToday(rows, today),
        // ✏️ 사용자 요청 2026-12-12: 변경 동의 기다리면 null · 예전: over ? … : null
        // ✏️ 정기 개선 2026-12-29 20:35: '행사 진행 중'이면 null (예전: over && !wait ? … : null)
        liveOver: over && !wait && !calm ? shiftOf(job, over).end_time.slice(0, 5) : null,
        liveCalm: calm && over ? shiftOf(job, over).end_time.slice(0, 5) : null, // ✏️ 정기 개선 2026-12-29 20:35 — 새로 추가
        liveWait: wait ? wait.end_time.slice(0, 5) : null, // ✏️ 사용자 요청 2026-12-12 — 새로 추가
        // ✏️ 정기 개선 2026-12-03 07:36: 오늘 근무 중인 줄의 끝 시각 (오른쪽 '근무 중'과 같은 말을 한 번 더 쓰지 않고 '18:00까지')
        liveEnd: (() => {
          const r = rows.find((x) => !!x.clock_in && !x.clock_out && x.work_date === today)
          return r ? shiftOf(job, r).end_time.slice(0, 5) : null
        })(),
        paid: rows.filter((r) => r.clock_out).length > 0 && rows.filter((r) => r.clock_out).every((r) => r.paid),
      }
    })
    .filter((x) => x !== null)
    .sort((a, b) => b.job.start_date.localeCompare(a.job.start_date))
  // 아직 지급 전인 근무 (근무 이력의 '지급 전'·'정산 M/D'와 같은 기준 · 오늘 근무 중이라 계산 전인 것은 빼고) — 위 칩에 금액 한 번에
  const unpaidNet = perJob.filter((p) => !p.paid && p.s.net > 0 && !(p.live > 0 && p.s.days === 0)).reduce((n, p) => n + p.s.net, 0)
  // 계좌 요청 기록은 이 회사에 지원한 사람만 (예전과 같게)
  const askedAt = related ? askedRaw : null
  const recentBankChange = u.bank_changed_at && Date.now() - new Date(u.bank_changed_at).getTime() < 14 * 86_400_000

  const assignable = openJobs.filter((j) => !apps.some((a) => a.job_id === j.id && a.status === 'approved'))
  // 우리 회사 서류 중 서명 대기 (위 칩 · 아래 서류 칸 요약이 같은 수)
  const pendingDocs = docs.filter((d) => d.status === 'pending').length
  // ✏️ 이 회사 오늘 근무 한 줄 (문의 대화 머리와 같은 기준: 근무 중 · 퇴근 · 출근 전 · 미출근(+늦어요 HH:MM 도착/현장 확인 요청) · 다음 근무)
  //   이 회사에 확정된 공고 · 이 회사 출퇴근 기록 · 이 회사 문의함만 — 정기 개선 2026-11-26 17:35
  // ✏️ 정기 개선 2026-12-29 20:35: 보낸 근무 종료 버튼(outAsk)도 함께 넘김 · 못 읽었으면 calmOff (예전처럼 '종료 안 누름')
  //   예전: todayWorkLine(…, await todayMsgsP.catch(() => []), today, Date.now(), { asks: waitAsks, userId: id })
  const workLine = related
    ? todayWorkLine(
        apps.filter((a) => a.status === 'approved').map((a) => ({ job: a.job, available_dates: a.available_dates })),
        atts.filter((a) => a.work_date === today),
        [...(await todayMsgsP.catch(() => [] as WorkMsg[])), ...(outAsk ?? [])],
        today,
        // ✏️ 정기 개선 2026-12-17 21:35: Date.now(), { asks, userId } 더함 — 근무 중인데 종료 시각이 지나면 '종료 안 누름'/'변경 동의 기다림' (아래 근무 이력 줄과 같은 기준 · 이 회사 요청만)
        Date.now(),
        { asks: waitAsks, userId: id, calmOff: !outAsk },
      )
    : null
  return (
    <div className="space-y-5">
      <Flash m={sp.m} />
      {/* '지급 전' 칩(#work-history)을 누르면 접힌 근무 이력을 펼침 */}
      <OpenOnHash />
      <RosterOpenBar seconds={rosterLeft} total={ROSTER_MINUTES * 60} />
      <Link href="/admin/workers" className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
        ← 근무자 목록
      </Link>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <section className="card min-w-0 space-y-3.5">
          {/* 우리 회사에 지원한 사람만 관리자가 사진을 바꿀 수 있음 (지원 전 회원은 보기만) */}
          <Head userId={u.id} name={u.name} photoAt={u.photo_at} editable={related}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <h1 className="text-2xl font-extrabold">{u.name}</h1>
              {age != null && <span className="text-sub">만 {age}세 {u.gender === 'M' ? '남' : u.gender === 'F' ? '여' : ''}</span>}
              {u.member_type && u.member_type !== 'worker' && (
                <span className={`badge ${MEMBER_TYPES[u.member_type].badge}`}>
                  {MEMBER_TYPES[u.member_type].emoji} {MEMBER_TYPES[u.member_type].label}
                </span>
              )}
              {u.is_foreigner && <span className="badge bg-brand-50 text-brand-700">외국인</span>}
              {age != null && age < 18 && <span className="badge bg-rose-50 text-rose-600">연소자 (친권자 동의 필요)</span>}
              {!u.active && <span className="badge bg-gray-100 text-mute">정지</span>}
              {/* 접속 여부: 최고 관리자만 */}
              {admin.isSuper && <Presence iso={u.last_seen_at} />}
            </div>
            {/* 지난 근무 성실도 (출퇴근 기록 기준) */}
            <p className="mt-1.5 flex flex-wrap gap-1 text-xs font-semibold tabular-nums" data-worker-rel>
              {level && (
                <span
                  className={`rounded-lg px-2 py-0.5 ${level.level >= 3 ? 'bg-amber-100 text-amber-800' : 'bg-amber-50 text-amber-700'}`}
                  title={`우리 회사 기록으로 센 레벨${level.toNext > 0 ? ` · 근무 ${level.shiftsToNext}번 더 하면 Lv.${level.level + 1}` : ''}`}
                  data-level={level.level}
                >
                  Lv.{level.level} {level.stage.name}
                </span>
              )}
              {/* ✏️ 사용자 요청 2027-01-01 "점수도 넣어서 레벨시스템 고도화" — 새로 추가: 성실 점수 칩 (이 회사 기록만 · 100점 만점 · 기록 3일 미만이면 없음)
                  레벨 칩 바로 뒤 · 70점 아래는 빨간 글씨 · 길게 누르면 셈 방법 */}
              {levelScore && (
                <span
                  className={`animate-[pop_0.25s_var(--ease-spring)_both] rounded-lg px-2 py-0.5 ${SCORE_BADGE[levelScore.tone]}`}
                  title={`${SCORE_RULE} · ${scoreDetail(levelScore)} · 우리 회사 기록만`}
                  data-worker-score={levelScore.score}
                  data-tone={levelScore.tone}
                >
                  성실 {levelScore.score}점
                </span>
              )}
              {/* 근무 일수 · 지각 · 노쇼 (· 귀가 조치)를 칩 하나로 (칩 여섯 개가 세 줄로 쌓이지 않게 · 있는 것만 색으로) — 정기 개선 2026-11-26 15:35 */}
              <span className="rounded-lg bg-bg px-2 py-0.5 text-sub" data-worker-record>
                <span className="text-emerald-700">근무 {rel.days}일</span>
                <span>
                  {' · '}지각 <b className={rel.late ? 'text-amber-700' : 'font-semibold'}>{rel.late}</b>
                </span>
                <span>
                  {' · '}노쇼 <b className={rel.noShow ? 'text-rose-600' : 'font-semibold'}>{rel.noShow}</b>
                </span>
                {rel.dismissed > 0 && (
                  <span>
                    {' · '}귀가 조치 <b className="text-rose-600">{rel.dismissed}</b>
                  </span>
                )}
              </span>
              {/* 지급 전 금액: 전화로 '돈 언제 들어와요?' 물을 때 바로 · 누르면 아래 근무 이력이 펼쳐짐 */}
              {unpaidNet > 0 && (
                <a href="#work-history" className="tap rounded-lg bg-amber-50 px-2 py-0.5 text-amber-700 tabular-nums" data-unpaid-chip>
                  지급 전 {won(unpaidNet)}
                </a>
              )}
              {/* 우리 회사 서류 중 아직 서명 안 한 것: 현장에서 '서명했어요?'를 바로 · 누르면 아래 서류 칸이 펼쳐짐 — 정기 개선 2026-11-21 13:35 */}
              {pendingDocs > 0 && (
                <a href="#worker-docs" className="tap rounded-lg bg-amber-50 px-2 py-0.5 text-amber-700 tabular-nums" data-sign-chip>
                  서명 대기 {pendingDocs}건
                </a>
              )}
              {/* ✏️ 정기 개선 2026-12-06 11:35: 내가 함께 맡은 다른 회사에서 일한 날 · 누르면 회사별로 펼침 (예전: 없음) */}
              <OtherCompanyWork rows={otherWork} />
            </p>
            {/* 전문가: 분야·소개·포트폴리오 */}
            {(u.specialty || u.intro || u.portfolio_url) && (
              <div className="mt-2 space-y-0.5 text-sm">
                {u.specialty && <p className="font-semibold text-violet-700">🎛️ {u.specialty.split(',').join(' · ')}</p>}
                {u.intro && <p className="text-sub">{u.intro}</p>}
                {u.portfolio_url && (
                  <a href={u.portfolio_url} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-brand-600 underline">
                    포트폴리오 보기 ↗
                  </a>
                )}
              </div>
            )}
          </Head>
          {/* ✏️ 정기 개선 2026-12-06 11:35: 위 '내 다른 회사' 칩을 누르면 펼쳐지는 회사별 목록 (카드 전체 너비 · 예전: 없음) */}
          {/* ✏️ 정기 개선 2026-12-31 00:35: workerId 더함 — 줄을 누르면 그 회사로 바꾸고 이 사람 화면으로 (예전: rows만) */}
          <OtherCompanyWorkList rows={otherWork} workerId={u.id} />
          {/* ✏️ 정기 개선 2026-12-30 01:35: 내 다른 회사에서 확정된 앞으로 14일 근무 (회사 · 날짜 · 시간 · 이 회사 근무와 겹침/같은 날) — 예전: 없음 */}
          {/* ✏️ 정기 개선 2026-12-31 01:35: workerId 더함 (줄을 누르면 그 회사로 바꾸고 그 공고 화면 · 예전: rows·today만) */}
          <OtherCompanyNext rows={otherNext} today={today} workerId={u.id} />
          {/* ✏️ 오늘 근무 한 줄: 전화 받고 '지금 어디예요?' 할 때 바로 · 누르면 그 공고 출퇴근 탭 — 정기 개선 2026-11-26 17:35 */}
          {workLine && <TodayWorkLine line={workLine} className="animate-rise rounded-xl bg-bg px-3 py-2 [animation-duration:250ms]" data-worker-today />}
          {/* 경력 (본인이 적은 행사 경험) */}
          {!!u.careers?.length && (
            <div className="rounded-xl bg-bg px-3.5 py-2.5" data-worker-careers>
              <p className="mb-1 text-xs font-bold text-mute">경력 {u.careers.length}</p>
              <ul className="space-y-1 text-sm">
                {u.careers.map((c, i) => (
                  <li key={i} className="flex gap-2 leading-snug text-sub">
                    <span aria-hidden className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand-500" />
                    <span className="min-w-0">{careerText(c)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <dl className="grid grid-cols-[96px_1fr] items-baseline gap-y-2.5 text-sm">
            {/* 보안: 휴대폰·주소·계좌·비상연락처는 가려 두고 '전체 보기'(기록됨) · 전화·문자도 누르면 기록하고 바로 걸기 */}
            <dt className="text-mute">휴대폰</dt>
            <RevealInfo userId={u.id} field="phone" masked={maskPhone(u.phone)} call rows>
              {/* 앱 메시지: 이 회사에 지원했거나 이 회사와 주고받은 글이 있을 때만 (없으면 대화 화면이 '찾는 화면이 없어요'로 열림 · 정기 개선 2026-11-21 05:35) */}
              {canChat && (
                <Link href={`/admin/chat/${u.id}`} className="contact-btn bg-bg text-sub hover:bg-line" data-worker-chat>
                  앱 메시지
                </Link>
              )}
            </RevealInfo>
            <dt className="text-mute">생년월일</dt>
            <dd>{u.birth_date ? fmtDateLong(u.birth_date) : '-'}</dd>
            {related && (
              <>
            <dt className="text-mute">주민등록번호</dt>
            {/* ✏️ 정기 개선 2026-12-31 01:35: 360px에서 '전체 보기' 버튼이 혼자 다음 줄로 떨어지던 것 — 가린 번호 글자 사이를 살짝 좁히고(tracking-tight) 버튼과의 간격 8→6px로 한 줄에 (글자·버튼·기록 그대로 · 더 좁으면 예전처럼 줄바꿈)
                예전: <dd> */}
            <dd className="min-w-0 [&_.font-mono]:tracking-tight [&_form]:gap-x-1.5" data-worker-rrn>
              <RevealRrn userId={u.id} masked={u.rrn_masked} />
            </dd>
            <dt className="text-mute">주소</dt>
            <dd>{u.address ? <RevealInfo userId={u.id} field="address" masked={maskAddress(u.address)} /> : '-'}</dd>
            <dt className="text-mute">계좌</dt>
            {/* ✏️ 정기 개선 2026-12-05 04:36: 명단의 '새 계좌 M/D ›'를 누르고 오면(#account-new) 이 줄이 가운데로 오고 '전체 보기'가 번쩍 (움직임 줄이기면 테두리만)
                예전: <dd> (바로 가기 자리 없음) */}
            <dd id="account-new" className="scroll-mt-24">
              <HashFlash id="account-new" />
              {account ? (
                <RevealInfo userId={u.id} field="account" masked={`${u.bank_name ?? ''} ${maskAccount(account)} (예금주 ${maskName(u.account_holder ?? u.name)})`.trim()} />
              ) : (
                // 계좌가 없으면 이 화면에서 바로 요청 (앱 문의함 + 휴대폰 알림 → 계좌번호 칸으로)
                <span id="account-ask" className="flex scroll-mt-24 flex-wrap items-center gap-x-2 gap-y-1" data-account-ask>
                  <HashFlash id="account-ask" />
                  <span className="text-rose-500">미등록</span>
                  {askedAt && (
                    <span className="text-xs text-mute" data-account-asked>
                      {fmtDate(kstDate(askedAt))} 요청함
                    </span>
                  )}
                  {u.active && (
                    <form action={requestAccount.bind(null, u.id)}>
                      <ConfirmSubmit
                        className={`contact-btn ${askedAt ? 'bg-bg text-sub hover:bg-line' : 'bg-brand-50 text-brand-700 hover:bg-brand-100'}`}
                        confirmText="한 번 더 누르면 보내요"
                      >
                        {askedAt ? '다시 요청' : '계좌 등록 요청'}
                      </ConfirmSubmit>
                    </form>
                  )}
                </span>
              )}
              {recentBankChange && <span className="badge ml-1 bg-amber-50 text-amber-700">최근 변경 {fmtDate(kstDate(u.bank_changed_at!))}</span>}
              {account && u.account_holder && u.account_holder.replace(/\s/g, '') !== u.name.replace(/\s/g, '') && (
                <span className="badge ml-1 bg-rose-50 text-rose-600">예금주 다름</span>
              )}
              {/* ✏️ 정기 개선 2026-12-12 01:35: 계좌번호 모양과 고른 은행이 엇갈려 보이면 '⚠ 은행 확인 · ○○?' (번호는 가린 그대로) · 예전: 없음 */}
              <BankCheck account={account} bank={u.bank_name} className="ml-1 inline-block" />
            </dd>
            <dt className="text-mute">비상연락처</dt>
            <dd>{u.emergency_phone ? <RevealInfo userId={u.id} field="emergency" masked={maskPhone(u.emergency_phone)} call /> : '-'}</dd>
              </>
            )}
            {admin.isSuper && (
              <>
                <dt className="text-mute">마지막 접속</dt>
                <dd data-worker-seen>{u.last_seen_at ? kstDateTime(u.last_seen_at) : '기록 없음'}</dd>
              </>
            )}
            <dt className="text-mute">가입</dt>
            <dd>
              {kstDateTime(u.created_at)}
              <span className="block text-xs text-mute">개인정보 동의 {u.privacy_agreed_at ? kstDateTime(u.privacy_agreed_at) : '-'}</span>
            </dd>
          </dl>
          {/* 가린 정보의 '전체 보기'는 버튼마다 '(기록됨)'을 붙이는 대신 여기 한 줄로 (UI 정리 2026-11-26) */}
          {related && (
            <p className="-mt-1 text-xs text-mute" data-reveal-note>
              <Icon name="lock" className="text-mute" /> 가린 정보는 &lsquo;전체 보기&rsquo;를 누르면 보여요 · 누가 봤는지 기록돼요
            </p>
          )}
          {!related && (
            <p className="rounded-xl bg-bg px-3.5 py-2.5 text-sm text-sub">
              아직 우리 회사에 지원한 적 없는 회원이에요. 공고에 확정하거나 이 사람이 지원하면 {canChat ? '주민번호·계좌·주소를 볼 수 있어요.' : '주민번호·계좌·주소를 보고 앱 메시지도 보낼 수 있어요.'}
            </p>
          )}
        </section>
        {/* 오른쪽(넓은 화면): 바로 확정 · 정보 수정 · 평가 · 근무 이력 · 지원 내역 · 서류 — 휴대폰은 아래로 차례대로 */}
        <div className="min-w-0 space-y-3" data-worker-side>
          {/* 모집 중인 공고에 바로 확정 (예전에 잘한 사람 다시 부르기) */}
          {u.active && assignable.length > 0 && (
            <section className="card space-y-2.5 p-4" data-worker-assign>
              <div>
                <h2 className="font-bold">공고에 바로 확정</h2>
                <p className="text-xs text-mute">지원 없이 이 사람을 모집 중인 공고에 확정해요</p>
              </div>
              <form action={assignWorkerToJob.bind(null, u.id)} className="flex flex-wrap items-center gap-2">
                <select name="job_id" className="input min-w-0 flex-1 py-2 text-sm" required defaultValue="">
                  <option value="" disabled>
                    공고 골라 바로 확정
                  </option>
                  {assignable.map((j) => (
                    <option key={j.id} value={j.id}>
                      {fmtDateRange(j.start_date, j.end_date)} · {j.title}
                    </option>
                  ))}
                </select>
                <ConfirmSubmit className="btn-primary btn-sm" confirmText="한 번 더 누르면 확정돼요">
                  확정으로 추가
                </ConfirmSubmit>
              </form>
            </section>
          )}
        {related && (
          <Fold
            title="정보 수정"
            summary={[u.role === 'admin' ? '관리자' : '근무자', u.active ? '사용 중' : '정지', u.admin_memo && `메모: ${u.admin_memo}`].filter(Boolean).join(' · ')}
          >
            <WorkerEditForm
              userId={u.id}
              initial={{ name: u.name, phone: admin.isSuper ? u.phone : maskPhone(u.phone), role: u.role, active: u.active, admin_memo: u.admin_memo ?? '' }}
              canSuspend={admin.isSuper}
              canEditIdentity={admin.isSuper}
              canGrant={admin.isSuper || (admin.companyVerified && admin.companies.find((c) => c.id === admin.companyId)?.role === 'owner')}
            />
            {/* 비밀번호 초기화: 근무자 계정만 (관리자 계정은 최고 관리자만) */}
            {/* 다른 회사 관리자 계정이 근무자로 일하는 경우도 최고 관리자만 (계정 가로채기 막기) */}
            {((u.role === 'worker' && found.role === 'worker') || admin.isSuper) && u.id !== admin.id && (
              <div className="mt-3 border-t border-line pt-3">
                <ResetPin userId={u.id} />
              </div>
            )}
          </Fold>
        )}

      <Fold
        title="관리자 평가"
        badge={<StarAvg scores={ratings.map((r) => r.score)} />}
        summary={ratings.length ? `${ratings.length}건 · 최근: ${ratings[0].comment || `${ratings[0].score}점`}` : '아직 평가가 없어요 · 근무자에게는 보이지 않아요'}
      >
        <p className="text-xs text-mute">근무자에게는 보이지 않아요.</p>
        {ratings.length > 0 && (
          <ShowMore
            limit={3}
            className="divide-y divide-line"
            items={ratings.map((r) => (
              <div key={r.id} className="flex items-start justify-between gap-3 py-2.5 text-sm">
                <div className="min-w-0">
                  <p>
                    <StarRow score={r.score} /> <span className="ml-1 font-semibold">{r.job?.title ?? '일반 메모'}</span>
                  </p>
                  {r.comment && <p className="mt-0.5 whitespace-pre-wrap text-sub">{r.comment}</p>}
                  <p className="mt-0.5 text-xs text-mute">
                    {r.rater?.name ?? '관리자'} · {fmtDate(kstDate(r.updated_at))}
                  </p>
                </div>
                {r.rater_id === admin.id && (
                  <form action={deleteRating.bind(null, r.id, u.id)}>
                    <ConfirmSubmit className="text-xs font-semibold text-mute underline" confirmText="지울까요?">
                      지우기
                    </ConfirmSubmit>
                  </form>
                )}
              </div>
            ))}
          />
        )}
        {related && <RatingForm userId={u.id} jobs={[...jobs.values()].filter(Boolean).map((j) => ({ id: j.id, title: j.title }))} />}
        <p className="hint">개인정보 열람 요청이 오면 보여 줘야 할 수 있으니 사실 위주로 적어 주세요.</p>
      </Fold>

      <Fold
        id="work-history"
        title="근무 이력"
        open={perJob.length > 0 && perJob.length <= 5}
        summary={
          perJob.length
            ? `행사 ${perJob.length}개 · ${perJob.reduce((n, p) => n + p.s.days, 0)}일 · 실지급 ${won(perJob.reduce((n, p) => n + p.s.net, 0))}${unpaidNet > 0 ? ` · 지급 전 ${won(unpaidNet)}` : ''}`
            : '근무 기록이 없습니다'
        }
      >
        {perJob.length === 0 ? (
          <p className="text-center text-sm text-mute">근무 기록이 없습니다.</p>
        ) : (
          // 휴대폰에서 옆으로 밀지 않게 행사마다 한 줄 (공고 · 일정·일수·지급총액 / 실지급·명세서)
          // ✏️ 정기 개선 2026-12-05 23:36: 행사가 두 달 이상에 걸치면 시작한 달별로 묶어 접고 펴기 (아래 data-work-months · 지난 공고·대금 지급과 같은 모양)
          //   한 줄 모양·글자는 그대로 · 한 달뿐이면 예전 그대로 (예전: 달 구분 없이 한 목록)
          (() => {
            // ✏️ 사용자 요청 2026-12-12: liveWait 추가 (예전: { job, s, live, liveOver, liveEnd, paid })
            // ✏️ 정기 개선 2026-12-29 20:35: liveCalm 추가 (예전: { job, s, live, liveOver, liveWait, liveEnd, paid })
            const workRow = ({ job, s, live, liveOver, liveWait, liveCalm, liveEnd, paid }: (typeof perJob)[number]) => (
              <li key={job.id} className="flex items-start gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/admin/jobs/${job.id}?tab=pay`} className="line-clamp-2 font-semibold">
                    {job.title}
                  </Link>
                  <p className="mt-0.5 text-xs text-sub">
                    <span className="whitespace-nowrap">{fmtDateRange(job.start_date, job.end_date)}</span>
                    {live > 0 && s.days === 0 ? (
                      liveOver ? (
                        <span className="font-semibold text-amber-700"> · {liveOver} 끝 · 종료 안 누름</span>
                      ) : liveCalm ? (
                        // ✏️ 정기 개선 2026-12-29 20:35 — 새로 추가: '행사 끝날 때까지' 공고 · 예정이 지났지만 아직 재촉하지 않음
                        <span className="font-semibold text-brand-700" data-live-calm> · 행사 진행 중 · 예정 {liveCalm} 지남</span>
                      ) : liveWait ? (
                        // ✏️ 사용자 요청 2026-12-12 — 새로 추가: 지금 시간은 끝났지만 더 늦게 끝나는 변경에 답을 기다리는 중
                        <span className="font-semibold text-brand-700" data-live-wait> · {liveWait}까지로 변경 동의 기다림</span>
                      ) : (
                        // ✏️ 정기 개선 2026-12-03 07:36: 예전 ' · 오늘 근무 중' (오른쪽 '● 근무 중'과 겹침) → 끝 시각
                        <span className="font-semibold text-emerald-600" data-live-end>{liveEnd ? ` · ${liveEnd}까지` : ' · 오늘 근무 중'}</span>
                      )
                    ) : (
                      <>
                        {' '}
                        · {s.days}일 · <span className="whitespace-nowrap">지급 {won(s.gross)}</span>
                      </>
                    )}
                  </p>
                </div>
                {/* 첫 근무가 아직 진행 중이면 금액·명세서는 끝난 뒤에 */}
                {live > 0 && s.days === 0 && liveOver ? (
                  // 끝날 시각이 지났는데 종료를 안 누름: 출퇴근 탭의 이 사람 줄로 바로 (끝난 시각 넣기)
                  <Link
                    href={`/admin/jobs/${job.id}?tab=att&date=${today}&fix=${u.id}#att-${u.id}`}
                    className="flex shrink-0 animate-pop items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-2 text-sm font-bold text-amber-800"
                    data-live-over
                  >
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-500 opacity-60" />
                      <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
                    </span>
                    종료 넣기 →
                  </Link>
                ) : live > 0 && s.days === 0 ? (
                  <p className="flex shrink-0 items-center gap-1.5 text-sm font-bold text-emerald-600" data-live>
                    {/* 지금 일하는 중: 작은 점이 숨 쉬듯 (움직임 줄이기면 멈춤) */}
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                      <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                    </span>
                    근무 중
                  </p>
                ) : (
                  <div className="shrink-0 text-right">
                    <p className="font-bold tabular-nums" data-net>
                      {won(s.net)}
                    </p>
                    {/* 지급 상태 한 줄 (전화로 '돈 언제 들어와요?' 물을 때 바로 답하게): 지급완료 ✓ · 정산일 지남 · 정산 M/D · 지급 전 */}
                    {(() => {
                      if (paid)
                        return (
                          <p className="flex items-center justify-end gap-0.5 text-[11px] font-bold text-emerald-700" data-pay-state="paid">
                            <svg viewBox="0 0 24 24" className="size-3 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                              <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw" />
                            </svg>
                            지급완료
                          </p>
                        )
                      const due = pd?.due(job) ?? null
                      if (due && due < today)
                        return (
                          <p className="text-[11px] font-bold whitespace-nowrap text-rose-600" data-pay-state="over">
                            정산일 {fmtDate(due)} 지남{pd?.asked(job) ? ' · 💬' : ''}
                          </p>
                        )
                      return (
                        <p className="text-[11px] font-semibold whitespace-nowrap text-amber-700" data-pay-state={due ? 'due' : 'unpaid'}>
                          {due ? `정산 ${fmtDate(due)}` : '지급 전'}
                        </p>
                      )
                    })()}
                    <Link href={`/print/payslip/${job.id}/${u.id}`} className="text-xs font-semibold text-brand-600">
                      명세서
                    </Link>
                  </div>
                )}
              </li>
            )
            // 시작한 달별 (최근 달부터 · 행사 순서는 예전처럼 시작일 최근 순)
            const byMonth = new Map<string, typeof perJob>()
            for (const p of perJob) byMonth.set(p.job.start_date.slice(0, 7), [...(byMonth.get(p.job.start_date.slice(0, 7)) ?? []), p])
            const months = [...byMonth.entries()].sort((a, b) => b[0].localeCompare(a[0]))
            if (months.length <= 1)
              return (
                <ul className="-my-2 divide-y divide-line" data-work-history>
                  {perJob.map(workRow)}
                </ul>
              )
            // 지급 전 (위 '지급 전' 칩·요약과 같은 기준: 오늘 근무 중이라 계산 전인 것은 빼고)
            const unpaidOf = (list: typeof perJob) => list.filter((p) => !p.paid && p.s.net > 0 && !(p.live > 0 && p.s.days === 0)).reduce((n, p) => n + p.s.net, 0)
            return (
              <div className="-my-1 space-y-2" data-work-history data-work-months>
                {months.map(([ym, list], i) => {
                  const unpaid = unpaidOf(list)
                  return (
                    // 달마다 접고 펴기: 접으면 '2026년 11월 · 행사 n개 · n일 · 실지급 · 지급 전' 한 줄만
                    //   펼쳐 두는 달: 가장 최근 달 · 지급 전이 남은 달 · 오늘 근무 중인 행사가 있는 달 (할 일이 접혀 숨지 않게)
                    <details key={ym} open={i === 0 || unpaid > 0 || list.some((p) => p.live > 0)} className="group/month" data-work-month={ym}>
                      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-1 py-1.5 transition-colors duration-200 select-none before:hidden active:bg-bg [&::-webkit-details-marker]:hidden">
                        {/* 펴면 화살표가 0.2초 돌아감 (움직임 줄이기면 바로) */}
                        <svg viewBox="0 0 24 24" className="size-4 shrink-0 -rotate-90 text-mute transition-transform duration-200 group-open/month:rotate-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                        <div className="min-w-0 flex-1">
                          <h3 className="flex items-center gap-1.5 text-[15px] font-bold">
                            {monthLabel(ym)}
                            {ym === today.slice(0, 7) && <span className="badge bg-brand-50 text-brand-700">이번 달</span>}
                          </h3>
                          {/* 전화로 '이번 달 얼마예요?' 물을 때 바로: 행사 수 · 일한 날 · 실지급 · 지급 전(주황) */}
                          <p className="text-xs text-sub tabular-nums" data-work-month-sum>
                            <span className="whitespace-nowrap">
                              행사 {list.length}개 · {list.reduce((n, p) => n + p.s.days, 0)}일
                            </span>
                            <span className="whitespace-nowrap">
                              {' '}
                              · 실지급 <b className="text-ink">{won(list.reduce((n, p) => n + p.s.net, 0))}</b>
                            </span>
                            {unpaid > 0 && (
                              <span className="font-semibold whitespace-nowrap text-amber-700" data-work-month-unpaid>
                                {' '}
                                · 지급 전 {won(unpaid)}
                              </span>
                            )}
                          </p>
                        </div>
                      </summary>
                      {/* 펼치면 줄들이 0.2초 내려오며 나타남 (움직임 줄이기면 바로) */}
                      <ul className="divide-y divide-line animate-[slide-down_0.2s_ease-out_both]" data-work-month-list>
                        {list.map(workRow)}
                      </ul>
                    </details>
                  )
                })}
              </div>
            )
          })()
        )}
      </Fold>

        <Fold
          title="지원 내역"
          className="divide-y divide-line"
          summary={apps.length ? `${apps.length}건 · 확정 ${apps.filter((a) => a.status === 'approved').length}건` : '없음'}
        >
          {apps.length === 0 && <p className="py-3 text-sm text-mute">없음</p>}
          {apps.map((a) => (
            <Link key={a.id} href={`/admin/jobs/${a.job_id}?tab=apps`} className="flex justify-between gap-3 py-2.5 text-sm">
              <span className="min-w-0">{a.job?.title}</span>
              <span className="shrink-0 whitespace-nowrap text-mute">{a.status === 'approved' ? '확정' : a.status === 'applied' ? '대기' : a.status === 'rejected' ? '미선발' : '취소'}</span>
            </Link>
          ))}
        </Fold>
        <Fold
          id="worker-docs"
          title="서류"
          className="divide-y divide-line"
          // ✏️ 정기 개선 2027-01-02 17:35: 접힌 요약 글은 그대로 두고 색만 — 대기가 있으면 '대기 n건'만 주황 굵게, 0건인 쪽은 흐리게 (한눈에 할 일만 보이게)
          //   예전: summary={docs.length ? `서명 ${…}건 · 대기 ${pendingDocs}건` : '없음'}
          summary={
            docs.length ? (
              <span data-worker-docs-sum>
                <span className={docs.some((d) => d.status === 'signed') ? '' : 'opacity-45'}>서명 {docs.filter((d) => d.status === 'signed').length}건</span>
                {' · '}
                <span className={pendingDocs > 0 ? 'font-semibold text-amber-600' : 'opacity-45'} data-worker-docs-wait={pendingDocs > 0 ? '' : undefined}>
                  대기 {pendingDocs}건
                </span>
              </span>
            ) : (
              '없음'
            )
          }
        >
          {docs.length === 0 && <p className="py-3 text-sm text-mute">없음</p>}
          {/* ✏️ 정기 개선 2027-01-02 17:35: 서명 대기 줄 오른쪽 '알림' — 그 공고 서류를 아직 안 한 이 사람에게 바로 서명 요청 (공고마다 첫 대기 줄에만 · 앱 서명 공고 · 이 회사 근무자일 때)
               서버는 출퇴근 탭 '알림'과 같은 remindSignOne (이 회사 공고·서류 확인 · 10분에 한 번) · 보내면 이 화면 서류 칸으로 돌아옴
               10분 안에 보냈으면 '✓ 방금/n분 전 알림' (방금이면 0.25초 톡 · 움직임 줄이기면 없음) · 그 뒤엔 '다시 알림 · HH:MM'
               다른 줄(서명 끝·무효·같은 공고 두 번째 대기)은 예전 줄 그대로 · 예전: docs.map((d) => <Link …>…</Link>) 만 */}
          {docs.map((d, i) => {
            const row = (
              <Link key={d.id} href={`/docs/${d.id}`} className="flex justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0">
                  <span className="block">{d.title}</span>
                  <span className="block truncate text-xs text-mute">{jobs.get(d.job_id)?.title}</span>
                </span>
                <span className={`shrink-0 whitespace-nowrap ${d.status === 'signed' ? 'text-emerald-600' : d.status === 'void' ? 'text-mute line-through' : 'text-amber-600'}`}>
                  {d.status === 'signed' ? `서명 ${fmtDate(kstDate(d.signed_at!))}` : d.status === 'void' ? '무효' : '대기'}
                </span>
              </Link>
            )
            const askable =
              related &&
              d.status === 'pending' &&
              jobs.get(d.job_id)?.contract_method === 'app' &&
              docs.findIndex((x) => x.job_id === d.job_id && x.status === 'pending') === i
            if (!askable) return row
            const at = signAskAt.get(d.job_id)
            const ago = at ? Date.now() - new Date(at).getTime() : Infinity
            return (
              <div key={d.id} className="flex items-center gap-2" data-worker-doc-row>
                <div className="min-w-0 flex-1">{row}</div>
                {ago < 600_000 ? (
                  <span
                    className={`badge shrink-0 bg-emerald-50 text-emerald-700 ${ago < 60_000 ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
                    data-worker-sign-asked
                  >
                    ✓ {ago < 60_000 ? '방금' : `${Math.floor(ago / 60_000)}분 전`} 알림
                  </span>
                ) : (
                  <form action={remindSignOne.bind(null, d.job_id, id, today, 'worker')} className="shrink-0" data-worker-sign-ask>
                    <SubmitButton
                      className="badge cursor-pointer bg-white text-rose-600 ring-1 ring-rose-200 transition duration-150 active:scale-95"
                      pendingText="보내는 중…"
                      track="근무자 상세 서명 알림"
                    >
                      <Icon name="bell" /> {at ? `다시 알림 · ${kstDate(at) === today ? kstTime(at) : fmtDate(kstDate(at))}` : '알림'}
                    </SubmitButton>
                  </form>
                )}
              </div>
            )
          })}
        </Fold>
        </div>
      </div>
    </div>
  )
}
