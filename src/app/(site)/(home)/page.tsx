import type { Metadata } from 'next'
import Link from 'next/link'
import Icon from '@/components/Icon'
import JobFind from '@/components/JobFind' // ✏️ 정기 개선 2026-12-28 08:35: 홈 '공고 찾기' 칸 (새 부품)
import { SavedJobsFilter } from '@/components/SavedJobs' // ✏️ 정기 개선 2026-12-30 15:35 (새로 추가): 관심 공고 ♥ 모아 보기
import Empty from '@/components/Empty'
import Flash from '@/components/Flash'
import JobCard from '@/components/JobCard'
import { countApps, JOB_WITH_APP_STATUS, overdueShiftFor, type JobWithAppStatus } from '@/lib/data' // ✏️ 정기 개선 2026-12-13 01:35: overdueShiftFor 추가
import { daySeats, JOB_WITH_APP_DATES, openSeatDays } from '@/lib/fullness' // ✏️ 정기 개선 2026-12-14 07:35: 여러 날 행사 날마다 남은 자리 (새로 추가)
import { byIds, db, must } from '@/lib/db' // ✏️ 정기 개선 2027-01-01 05:35: byIds 추가 (예전: { db, must })
import { scheduleText } from '@/lib/docs'
import { getUser } from '@/lib/session'
import { redirect } from 'next/navigation'
import { isPro } from '@/lib/members'
import { hhmm, kstAt, kstDate, kstTime } from '@/lib/time' // ✏️ 정기 개선 2026-12-13 01:35: hhmm 추가 (예전: kstAt, kstDate) · ✏️ 정기 개선 2026-12-26 04:35: kstTime 추가 (서명 요청 시각)
import { SIGN_NUDGE } from '@/lib/signals' // ✏️ 정기 개선 2026-12-26 04:35 (새로 추가): 담당자 서명 요청 글 첫머리
import { isInviteNo } from '@/lib/signals' // ✏️ 정기 개선 2027-01-01 07:35: 모집 알림에 '이번엔 어려워요' 답 (새로 추가)
import { waitingAsk } from '@/lib/shiftLink' // ✏️ 정기 개선 2026-12-13 01:35: 오늘 근무시간 변경 답 기다림
import type { ShiftChange } from '@/lib/types' // ✏️ 정기 개선 2026-12-13 01:35
import { estimateDay, scheduledEnd, shiftOf, workOver } from '@/lib/pay' // ✏️ 정기 개선 2026-12-21 01:35: estimateDay 추가 (예전: scheduledEnd, shiftOf, workOver)
import { shows } from '@/lib/jobFields' // ✏️ 정기 개선 2026-12-21 01:35 (새로 추가): '하루 약 ○○원'을 숨긴 공고인지
import JobSort from '@/components/JobSort' // ✏️ 정기 개선 2026-12-21 01:35 (새로 추가): 날짜순 · 일당순
import ShiftBar from '@/components/ShiftBar'
import StartCountdown from '@/components/StartCountdown'
import EndOpenOver from '@/components/EndOpenOver' // ✏️ 정기 개선 2026-12-29 18:35 (새 부품): '행사 끝날 때까지' 공고 예정 종료 지남 한 줄
import { isEndOpen } from '@/lib/endOpen' // ✏️ 정기 개선 2026-12-29 18:35 (새로 추가)
import { isUuid } from '@/lib/validate'
import { freeDays, nearGap, overlapDay } from '@/lib/overlap' // ✏️ 정기 개선 2026-12-07 17:35: nearGap 추가 (예전: overlapDay만) · ✏️ 정기 개선 2026-12-11 00:35: freeDays 추가
import { NewJobsChip } from '@/components/NewJobs'
import { companyRating, companyRatings } from '@/lib/community'
import { featureOn } from '@/lib/flags'
import { coworkerCounts } from '@/lib/coworkers'
import PushToggle from '@/components/PushToggle'
import { pushPublicKey } from '@/lib/push'
import CompanyMark, { companyParts } from '@/components/CompanyMark'
import MoreJobs from '@/components/MoreJobs'
import KeepChipInView from '@/components/KeepChipInView'
import { AREAS, areaOf, isArea, type Area } from '@/lib/area' // ✏️ 정기 개선 2026-12-20 21:35 (새로 추가): 공고 주소 → 지역(서울·경기 …) 칩
import { isTraitKey, TRAITS, traitKeysOf, type TraitKey } from '@/lib/traits' // ✏️ 정기 개선 2026-12-25 16:35 (새로 추가): '일 특징'(💪 힘쓰는 일 · 🙂 처음도 OK …)으로 거르기
import { otWaitCount } from '@/lib/otWait' // ✏️ 정기 개선 2026-12-14 22:35: 담당자가 인정한 연장 근무 '확인' 기다림 수 (새로 추가)
import { isSibling, roleOf } from '@/lib/roles' // ✏️ 정기 개선 2026-12-22 19:35 (새로 추가): 카드 '같은 행사 다른 역할'
import { roleOfferWaitCount } from '@/lib/roleOfferWait' // ✏️ 정기 개선 2026-12-23 07:35 (새로 추가): 아직 답 안 한 역할 제안 수 (인사 줄)
import ChipRowMore from '@/components/ChipRowMore' // ✏️ 정기 개선 2026-12-31 23:35: 날짜 거르기 칩 줄 '+n ›' (새로 추가)

/** 홈 공고 목록: 한 번에 보이는 공고 수 · '더 보기' 한 번에 늘어나는 수 · 최대 */
const MORE_STEP = 50
const MORE_MAX = 500

/** 회사 공고 모음 링크(/?co=회사)를 보내면: 미리보기에 회사 이름 · 모집 중 공고 수 · 그림 */
export async function generateMetadata(props: PageProps<'/'>): Promise<Metadata> {
  const sp = await props.searchParams
  const coId = typeof sp.co === 'string' && isUuid(sp.co) ? sp.co : null
  if (!coId) return {}
  const today = kstDate()
  const [{ data: co }, { data: open }] = await Promise.all([
    db().from('companies').select('company_name').eq('id', coId).eq('active', true).maybeSingle(),
    db().from('jobs').select('start_date, end_date, start_time, end_time, day_times').eq('company_id', coId).eq('audience', 'worker').eq('status', 'open').gte('end_date', today), // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
  ])
  // 오늘이 마지막 날이고 근무 시간도 끝난 공고는 '모집 중'에서 뺌 (저녁에 링크를 보내도 지원할 수 있는 공고만 셈)
  const count = ((open ?? []) as Pick<JobWithAppStatus, 'start_date' | 'end_date' | 'start_time' | 'end_time'>[]).filter((j) => !(j.end_date === today && workOver(j, j.end_date))).length
  const name = (co as { company_name: string } | null)?.company_name
  if (!name) return {}
  const title = `${name} 모집 공고`
  const description = count ? `지금 모집 중 ${count}개 · 간편가입 후 바로 지원` : '공고가 올라오면 여기에서 바로 지원할 수 있어요'
  return {
    title,
    description,
    openGraph: { title, description, type: 'website', images: [{ url: `/og/company/${coId}`, width: 1200, height: 630, alt: title }] },
  }
}

export default async function HomePage(props: PageProps<'/'>) {
  const sp = await props.searchParams
  const today = kstDate()
  // 전문가·외주 업체는 전문가 화면으로 (아르바이트 공고와 섞이지 않게)
  const me = await getUser()
  if (me && me.role !== 'admin' && isPro(me.memberType)) redirect('/pro')
  // 회사가 단톡방에 올린 '우리 회사 공고 모음' 링크(/?co=회사id)면 그 회사 공고만
  const coId = typeof sp.co === 'string' && isUuid(sp.co) ? sp.co : null
  const company = coId
    ? ((await db().from('companies').select('id, company_name, verified').eq('id', coId).eq('active', true).maybeSingle()).data as {
        id: string
        company_name: string
        verified: boolean | null
      } | null)
    : null
  // 회사 공고 모음: 근무자 후기 평균 별점 (가입한 회원에게만)
  // 운영자가 '공고에 회사 후기 보이기'를 끄면 별점·후기 거르기를 숨김
  const reviewsOn = await featureOn('job_reviews')
  const rating = company && me && reviewsOn ? await companyRating(company.id).catch(() => null) : null
  // ✏️ 정기 개선 2026-12-14 07:35: JOB_WITH_APP_STATUS → JOB_WITH_APP_DATES (지원의 근무 가능한 날도 읽어 날마다 남은 자리를 셈 · 서버에서만 쓰고 카드에는 숫자만 넘김)
  //   예전: db().from('jobs').select(JOB_WITH_APP_STATUS)…
  const jobsQuery = db().from('jobs').select(JOB_WITH_APP_DATES).eq('audience', 'worker').in('status', ['open', 'closed']).gte('end_date', today)
  // 여러 회사 공고가 쌓여도 끝까지 볼 수 있게: 50개씩 '공고 더 보기' (?n=100 …, 한 번에 최대 500개)
  // 하나 더 읽어서 더 있는지 앎 · 같은 날 시작하는 공고끼리도 순서가 바뀌지 않게 id로 한 번 더 정렬
  const shown = Math.min(MORE_MAX, Math.max(MORE_STEP, Math.ceil((Number(sp.n) || MORE_STEP) / MORE_STEP) * MORE_STEP))
  // ✏️ 정기 개선 2026-12-14 22:35 (새로 추가): 담당자가 연장을 인정해 내 '맞아요, 확인'을 기다리는 근무 수 — 다른 읽기와 함께 돌고 인사 줄에서 씀 (내 기록만 · 못 읽으면 0)
  const otWaitP = getUser().then((u) => (u ? otWaitCount(u.id) : 0)).catch(() => 0)
  // ✏️ 정기 개선 2026-12-23 07:35 (새로 추가): 담당자가 보낸 '다른 역할 제안' 중 아직 답 안 한 수 — '내 근무' 제안 카드와 같은 기준 (내 글·내 지원서만 · 못 읽으면 0)
  const roleWaitP = getUser().then((u) => (u ? roleOfferWaitCount(u.id) : 0)).catch(() => 0)
  const [user, rows, myApps] = await Promise.all([
    getUser(),
    (company ? jobsQuery.eq('company_id', company.id) : jobsQuery)
      .order('start_date')
      .order('id')
      .limit(shown + 1)
      .then((r) => must(r) as JobWithAppStatus[]),
    // 내 지원 상태도 공고 목록과 함께 읽음
    getUser().then((u) =>
      u
        ? db()
            .from('applications')
            .select('job_id, status, available_dates, job:jobs(start_date, end_date, start_time, end_time, day_times, status, company_id, audience)') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
            .eq('user_id', u.id)
            .then(
              (r) =>
                must(r) as unknown as {
                  job_id: string
                  status: string
                  available_dates: string[] | null
                  job: Pick<JobWithAppStatus, 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'status' | 'company_id' | 'audience'> | null
                }[],
            )
        : [],
    ),
  ])
  const hasMore = rows.length > shown
  const jobs = rows.slice(0, shown)
  const counts = countApps(jobs, 'approved')
  // ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: 회사 담당자가 내 대화방으로 보낸 '📣 새 모집' 알림 (별점 읽기와 함께 돎)
  //   내 대화방(thread_user_id = 나) · 담당자가 보낸 것 · 목록에 있는 모집 중 공고 가운데 내가 아직 지원 안 한 것만 · 못 읽으면 없는 셈
  const appliedIds = new Set(myApps.map((r) => r.job_id))
  const inviteIds = user ? jobs.filter((j) => j.status === 'open' && !appliedIds.has(j.id)).map((j) => j.id) : []
  const invitesP = inviteIds.length
    ? byIds<{ job_id: string | null; company_id: string | null; created_at: string; body: string | null }>(inviteIds, (part) =>
        db().from('messages').select('job_id, company_id, created_at, body').eq('thread_user_id', user!.id).eq('from_admin', true).in('job_id', part),
      ).then(
        (r) => (r.error ? [] : r.data),
        () => [],
      )
    : Promise.resolve([] as { job_id: string | null; company_id: string | null; created_at: string; body: string | null }[])
  // ✏️ 정기 개선 2027-01-01 07:35 — 새로 추가: 같은 공고에 내가 '🙅 이번엔 어려워요'로 답한 글 (내 대화방 · 내가 쓴 글 · 못 읽으면 없는 셈) → 그 알림은 칩·줄에서 뺌
  const invNoP = inviteIds.length
    ? byIds<{ job_id: string | null; company_id: string | null; created_at: string; body: string | null }>(inviteIds, (part) =>
        db().from('messages').select('job_id, company_id, created_at, body').eq('thread_user_id', user!.id).eq('from_admin', false).in('job_id', part),
      ).then(
        (r) => (r.error ? [] : r.data),
        () => [],
      )
    : Promise.resolve([] as { job_id: string | null; company_id: string | null; created_at: string; body: string | null }[])
  // 회사별 근무자 후기 별점 (가입한 회원에게만, 카드에 ★4.5)
  const [ratings, palCounts] = user
    ? await Promise.all([reviewsOn ? companyRatings(jobs.map((j) => j.company_id)) : Promise.resolve({} as Awaited<ReturnType<typeof companyRatings>>), coworkerCounts(user.id, jobs.map((j) => j.id))])
    : [{} as Awaited<ReturnType<typeof companyRatings>>, {} as Record<string, number>]
  // 오늘이 마지막 날이고 근무 시간까지 끝난 공고 (지원 버튼이 없음 · 목록 맨 아래로 · '모집 중' 수에서 뺌)
  const doneToday = (j: Pick<JobWithAppStatus, 'start_date' | 'end_date' | 'start_time' | 'end_time'>) => j.end_date === today && workOver(j, j.end_date)
  // ✏️ 정기 개선 2026-12-14 07:35 — 새로 추가: 확정 인원은 다 찼지만 자리가 남은 날 (여러 날 행사 · 가장 이른 날 하나) → 카드 'M/D 1자리 남음' · '지원 가능만'에 남김
  const seatOf = (j: JobWithAppStatus) => {
    const open = openSeatDays(daySeats(j, today))
    return open.length ? { date: open[0].date, seats: open[0].seats, more: open.length - 1 } : undefined
  }
  // 회사 공고 모음: 지금 지원받는 공고 수 (모집 마감 · 오늘 근무가 끝난 공고는 빼고)
  const openCount = jobs.filter((j) => j.status === 'open' && !doneToday(j)).length
  const mine: Record<string, string> = {}
  for (const r of myApps) mine[r.job_id] = r.status
  // ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: 공고마다 마지막으로 받은 '📣 새 모집' 때 (그 공고를 낸 회사가 보낸 알림만 · 다른 회사 글은 절대 안 씀)
  const invitedAt: Record<string, string> = {}
  for (const m of await invitesP) {
    const j = m.job_id ? jobs.find((x) => x.id === m.job_id) : undefined
    if (!j || m.company_id !== j.company_id || !(m.body ?? '').startsWith('📣 새 모집')) continue
    if (!invitedAt[j.id] || m.created_at > invitedAt[j.id]) invitedAt[j.id] = m.created_at
  }
  // ✏️ 정기 개선 2027-01-01 07:35 — 새로 추가: 마지막 알림 뒤에 '이번엔 어려워요'로 답했으면 그 공고는 '나에게 온 모집'에서 뺌 (공고 회사 = 글 회사일 때만)
  for (const m of await invNoP) {
    const j = m.job_id ? jobs.find((x) => x.id === m.job_id) : undefined
    if (!j || m.company_id !== j.company_id || !invitedAt[j.id] || !isInviteNo(m.body ?? '')) continue
    if (m.created_at >= invitedAt[j.id]) delete invitedAt[j.id]
  }
  // 카드 칩에 쓸 짧은 때: 오늘 · 어제 · M/D (360px 한 줄)
  const invitedLabel = (id: string) => {
    const at = invitedAt[id]
    if (!at) return null
    const d = kstDate(at)
    return d === today ? '오늘' : d === kstDate(new Date(Date.now() - 86_400_000)) ? '어제' : `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
  }
  // 내 지원 가운데 아직 끝나지 않은 근무 (목록과 같은 기준: 근무자 공고 · 취소 안 됨 · 이 회사 공고 모음이면 이 회사만)
  // 확정·대기 수와 오늘 근무는 목록(앞의 50개)이 아니라 내 지원에서 셈 — 공고가 많아 목록에 안 들어간 내 근무도 빠지지 않게
  const myLive = myApps.filter(
    (r) => r.job && r.job.audience === 'worker' && r.job.status !== 'cancelled' && r.job.end_date >= today && (!company || r.job.company_id === company.id),
  )
  // ✏️ 정기 개선 2026-12-03 22:36: 오늘이 마지막 날이고 근무 시간까지 끝났는데 확정되지 않은 내 지원 — '확정 대기'가 아니라 '지원 결과'
  //   (공고 화면·내 근무는 이미 '행사가 끝나 이번에는 확정되지 않았어요'인데 홈만 '확정 대기 1건'이라 계속 기다리는 줄 알았음)
  const lapsedToday = (r: (typeof myLive)[number]) => r.status === 'applied' && doneToday(r.job!)
  // 회사 공고 모음: 이 회사의 지금 공고 가운데 내가 확정된 것 · 확정을 기다리는 것
  const hereApproved = company ? myLive.filter((r) => r.status === 'approved').length : 0
  // 예전: myLive.filter((r) => r.status === 'applied').length (오늘 끝난 행사 지원도 '대기'로 셈)
  const hereWaiting = company ? myLive.filter((r) => r.status === 'applied' && !lapsedToday(r)).length : 0
  const hereLapsed = company ? myLive.filter(lapsedToday).length : 0
  // ✏️ 정기 개선 2027-01-02 00:35 — 새로 추가: 확정된 내 근무(끝나지 않은 것)에 담당자가 보낸 '📢 공지' 중 아직 안 읽은 것 → 인사 줄 '새 공지 n건'
  //   내 대화방(thread_user_id = 나) · 담당자가 보낸 것 · 안 읽은 것 · 그 공고 것만(job_id) · 글의 회사 = 그 공고 회사 (아래에서 한 번 더) · 못 읽으면 없는 셈
  //   다른 읽기와 함께 돌고 인사 줄을 만들 때 기다림
  type NoticeNew = { job_id: string | null; company_id: string | null; created_at: string; body: string | null }
  const noticeJobIds = user ? myLive.filter((r) => r.status === 'approved').map((r) => r.job_id) : []
  const noticeNewP = noticeJobIds.length
    ? byIds<NoticeNew>(noticeJobIds, (part) =>
        db().from('messages').select('job_id, company_id, created_at, body').eq('thread_user_id', user!.id).eq('from_admin', true).is('read_at', null).like('body', '📢 공지%').in('job_id', part),
      ).then(
        (r) => (r.error ? [] : r.data),
        () => [],
      )
    : Promise.resolve([] as NoticeNew[])
  // 회사 공고 모음: 이 회사 담당자가 보낸 답장 가운데 아직 안 읽은 것 ('문의' 버튼에 숫자로)
  const coUnread =
    // ✏️ 정기 개선 2026-12-03 22:36: 오늘 끝난 행사 지원(결과)만 있어도 '문의' 버튼이 그대로 보여서 답장 수도 셈 (예전: hereApproved + hereWaiting > 0)
    company && user && hereApproved + hereWaiting + hereLapsed > 0
      ? await db()
          .from('messages')
          .select('id', { count: 'exact', head: true })
          .eq('thread_user_id', user.id)
          .eq('company_id', company.id)
          .eq('from_admin', true)
          .is('read_at', null)
          .then((r) => r.count ?? 0)
      : 0
  // 회사 공고 모음: 지금 지원할 수 있는 공고 (모집 중 · 자리 남음 · 오늘 근무가 이미 끝난 공고는 빼고)
  const canApply = company ? jobs.filter((j) => j.status === 'open' && (counts[j.id] ?? 0) < j.headcount && !(j.end_date === today && workOver(j, j.end_date))) : []
  // 확정·지원한 내 일정과 같은 날 같은 시간대인 공고 (지원 버튼을 누르기 전에 목록에서 미리 알게: 두 군데 겹치기 지원 실수 막기)
  const myShifts = myApps.filter((r) => (r.status === 'approved' || r.status === 'applied') && r.job && r.job.status !== 'cancelled' && r.job.end_date >= today)
  const clashes = (j: JobWithAppStatus) =>
    (!mine[j.id] || mine[j.id] === 'cancelled') && j.status === 'open' && myShifts.some((r) => r.job_id !== j.id && overlapDay(j, { ...r.job!, dates: r.available_dates }))
  // ✏️ 정기 개선 2026-12-07 17:35: 시간은 안 겹치지만 내 근무(확정·지원) 앞뒤 3시간 안에 붙은 공고 — 카드에 '🕑 내 근무와 n 간격' (공고 화면의 '같은 날 이어지는 근무'와 같은 기준)
  //   지원 전 · 모집 중 · 겹치는 공고는 빼고 (겹침 표시가 먼저) · 가장 짧은 간격(분)만
  const nearOf = (j: JobWithAppStatus): number | null => {
    if ((mine[j.id] && mine[j.id] !== 'cancelled') || j.status !== 'open' || clashes(j)) return null
    let best: number | null = null
    for (const r of myShifts) {
      if (r.job_id === j.id) continue
      const n = nearGap(j, { ...r.job!, dates: r.available_dates }, 180, Date.now())
      if (n && (best === null || n.gap < best)) best = n.gap
    }
    return best
  }

  // ✏️ 정기 개선 2026-12-11 00:35 — 새로 추가: 남은 날이 모두 내 '확정' 근무와 시간이 겹치는 공고 (지원해도 갈 수 없음 → '지원 가능만'에서 뺌)
  //   지원 전 · 모집 중만 · 여러 날 공고는 하루라도 비는 날이 있으면 그대로 (그날만 골라 지원할 수 있음) · 지원만 한(확정 전) 근무는 셈하지 않음 (카드의 '시간 겹침' 표시는 그대로)
  const myApproved = myShifts.filter((r) => r.status === 'approved')
  const fullClash = (j: JobWithAppStatus) => {
    if (!myApproved.length || !clashes(j)) return false
    const bs = myApproved.filter((r) => r.job_id !== j.id).map((r) => ({ ...r.job!, dates: r.available_dates }))
    return bs.length > 0 && freeDays(j, bs, Date.now()) === 0
  }

  // 날짜로 거르기: 오늘·내일 / 이번 주말 / 7일 안 (그리고 지원 가능한 것만)
  const when = (['soon', 'weekend', 'week'] as const).find((w) => w === sp.when) ?? null
  const avail = sp.avail === '1'
  // 근무자 후기 별점 4점 이상인 회사 공고만 (회원)
  const good = sp.good === '1' && !!user && reviewsOn
  // 전에 일했던 회사 (확정되고 근무가 시작된 공고의 회사 · 취소된 공고는 빼고) — 여러 회사 공고가 섞여도 아는 곳만 바로 (회원 · 회사 공고 모음에서는 이미 한 회사라 없음)
  const workedApps = myApps.filter((r) => r.status === 'approved' && r.job && r.job.status !== 'cancelled' && r.job.start_date <= today)
  const workedCos = new Set(workedApps.map((r) => r.job!.company_id))
  // 카드의 '✓ 일했던 곳': 그 회사의 '다른' 공고에서 일했을 때만 (지금 이 공고 하나로만 일한 회사면 그 카드엔 없음 · 공고 화면과 같은 기준)
  const workedElsewhere = (j: JobWithAppStatus) => workedApps.some((r) => r.job!.company_id === j.company_id && r.job_id !== j.id)
  const known = sp.known === '1' && !!user && !company
  // ✏️ 정기 개선 2026-12-20 21:35 (새로 추가): 지역으로 거르기 (?area=서울 · 목록에 있는 시·도 이름만 받음, 다른 값은 무시)
  const area: Area | null = isArea(sp.area) ? sp.area : null
  // ✏️ 정기 개선 2026-12-21 01:35 (새로 추가): 정렬 (?sort=pay → 하루 금액이 큰 순 · 다른 값은 무시하고 예전처럼 날짜순)
  const sort: 'pay' | null = sp.sort === 'pay' ? 'pay' : null
  // ✏️ 정기 개선 2026-12-25 16:35 (새로 추가): '일 특징'으로 거르기 (?trait=easy · 목록에 있는 특징 키만 받음, 다른 값은 무시)
  const trait: TraitKey | null = isTraitKey(sp.trait) ? sp.trait : null
  const traitCache = new Map<string, Set<TraitKey>>()
  const traitsOfJob = (j: JobWithAppStatus) => {
    let t = traitCache.get(j.id)
    if (!t) traitCache.set(j.id, (t = traitKeysOf(j.conditions)))
    return t
  }
  // 칩 줄에서 가장 오른쪽에 켜진 거르기 (줄 밖에 숨어 있으면 보이게 밀어 줌)
  const lastOn = known ? 'known' : good ? 'good' : avail ? 'avail' : when
  const plus = (n: number) => kstDate(new Date(Date.parse(`${today}T12:00:00+09:00`) + n * 86_400_000))
  const dow = new Date(`${today}T00:00:00Z`).getUTCDay() // 0 일요일
  const sat = dow === 0 ? today : plus(6 - dow)
  const sun = dow === 0 ? today : plus(7 - dow)
  const overlaps = (j: JobWithAppStatus, from: string, to: string) => j.start_date <= to && j.end_date >= from
  // ✏️ 정기 개선 2026-12-11 00:35: c(겹침 빼기, 기본 켬) 추가 — 끄면 '겹쳐서 뺀 공고'만 셀 때 씀 (예전: (j, w, a, g, k = known))
  // ✏️ 정기 개선 2026-12-20 21:35: r(지역, 기본은 고른 지역) 추가 — null이면 지역 칩 수를 셀 때 씀 (예전: (j, w, a, g, k = known, c = true))
  // ✏️ 정기 개선 2026-12-25 16:35: t(일 특징, 기본은 고른 특징) 추가 — null이면 특징 칩 수를 셀 때 씀 (예전: (j, w, a, g, k = known, c = true, r = area))
  const matches = (j: JobWithAppStatus, w: typeof when, a: boolean, g: boolean, k: boolean = known, c = true, r: Area | null = area, t: TraitKey | null = trait) => {
    if (w === 'soon' && !overlaps(j, today, plus(1))) return false
    if (w === 'weekend' && !overlaps(j, dow === 0 ? today : sat, sun)) return false
    if (w === 'week' && !overlaps(j, today, plus(7))) return false
    // ✏️ 정기 개선 2026-12-14 07:35: '(counts >= headcount && !seatOf(j))' — 다 찼어도 자리 남은 날이 있으면 지원 가능 (예전: … || (counts[j.id] ?? 0) >= j.headcount || …)
    if (a && (j.status !== 'open' || ((counts[j.id] ?? 0) >= j.headcount && !seatOf(j)) || (mine[j.id] && mine[j.id] !== 'cancelled') || (j.end_date === today && workOver(j, j.end_date)))) return false
    if (a && c && fullClash(j)) return false // ✏️ 정기 개선 2026-12-11 00:35: 남은 날이 모두 내 확정 근무와 겹치면 '지원 가능'이 아님
    if (g && !((ratings[j.company_id]?.avg ?? 0) >= 4)) return false
    if (k && !workedCos.has(j.company_id)) return false
    if (r && areaOf(j.address) !== r) return false // ✏️ 정기 개선 2026-12-20 21:35: 고른 지역의 공고만 (주소를 모르는 공고는 뺌)
    if (t && !traitsOfJob(j).has(t)) return false // ✏️ 정기 개선 2026-12-25 16:35: 고른 '일 특징'이 있는 공고만
    return true
  }
  const listed = jobs.filter((j) => matches(j, when, avail, good))
  // ✏️ 정기 개선 2026-12-20 21:35 — 새로 추가: 지역 칩 (다른 거르기는 그대로 두고 지역만 뺀 공고를 시·도별로 셈 · 많은 순, 같으면 시·도 순)
  //   공고가 6개 이상이고 지역이 2곳 이상일 때만 줄이 보임 (몇 개 안 되면 거를 필요가 없음 · 한 곳뿐이면 고를 게 없음) · 고른 지역은 0개여도 칩이 남아 풀 수 있음
  let areaBase = 0
  const areaRows = (() => {
    const n = new Map<Area, number>()
    for (const j of jobs) {
      if (!matches(j, when, avail, good, known, true, null)) continue
      areaBase++
      const a = areaOf(j.address)
      if (a) n.set(a, (n.get(a) ?? 0) + 1)
    }
    if (area && !n.has(area)) n.set(area, 0)
    return [...n].sort((x, y) => y[1] - x[1] || AREAS.indexOf(x[0]) - AREAS.indexOf(y[0]))
  })()
  const showAreas = (areaRows.length >= 2 && areaBase >= 6) || !!area
  // ✏️ 정기 개선 2026-12-25 16:35 — 새로 추가: '일 특징' 칩 (다른 거르기·지역은 그대로 두고 특징만 뺀 공고를 특징별로 셈 · 많은 순, 같으면 특징 목록 순)
  //   지역 칩과 같은 기준: 공고가 6개 이상이고 고를 특징이 2개 이상일 때만 줄이 보임
  //   모든 공고에 다 있는 특징은 칩으로 안 둠 (눌러도 그대로라 고를 게 없음) · 고른 특징은 0개여도 칩이 남아 풀 수 있음
  let traitBase = 0
  const traitRows = (() => {
    const n = new Map<TraitKey, number>()
    for (const j of jobs) {
      if (!matches(j, when, avail, good, known, true, area, null)) continue
      traitBase++
      for (const k of traitsOfJob(j)) n.set(k, (n.get(k) ?? 0) + 1)
    }
    const order = (k: TraitKey) => TRAITS.findIndex((t) => t.key === k)
    const rows = [...n].filter(([k, c]) => c < traitBase || k === trait)
    if (trait && !rows.some(([k]) => k === trait)) rows.push([trait, 0])
    return rows.sort((x, y) => y[1] - x[1] || order(x[0]) - order(y[0]))
  })()
  const showTraits = (traitRows.length >= 2 && traitBase >= 6) || !!trait
  // ✏️ 정기 개선 2026-12-11 00:35 — 새로 추가: '지원 가능만'에서 내 확정 근무와 겹쳐서 뺀 공고 수 (다른 조건은 다 맞는 것만)
  const clashOut = avail ? jobs.filter((j) => fullClash(j) && matches(j, when, true, good, known, false)).length : 0
  // 지원할 수 있는 공고를 위에, 오늘 근무가 끝난 공고는 맨 아래 따로 (제목의 숫자는 위쪽만)
  // ✏️ 정기 개선 2026-12-21 01:35: '일당순'이면 위쪽(지원할 수 있는 공고)만 하루 금액이 큰 순으로 (같으면 날짜순 그대로 · 끝난 공고는 아래 그대로)
  //   하루 금액 = 카드에 보이는 '하루 약 ○○원'과 같은 계산 (estimateDay · 일급은 일급+수당) · 급여 계산은 바꾸지 않음
  //   '하루 약'을 숨긴 시급 공고나 금액이 0인 공고는 뒤로 (왜 그 자리인지 카드에서 알 수 없어서)
  //   예전: const live = listed.filter((j) => !doneToday(j))
  const dayAmount = (j: JobWithAppStatus): number | null => {
    if (j.pay_type === 'daily') return j.daily_wage > 0 ? estimateDay(j).gross : null
    return j.hourly_wage > 0 && shows(j, 'estimate') ? estimateDay(j).gross : null
  }
  const liveByDate = listed.filter((j) => !doneToday(j))
  const payOf = new Map(liveByDate.map((j) => [j.id, dayAmount(j)] as const))
  const live = sort === 'pay' ? [...liveByDate].sort((x, y) => (payOf.get(y.id) ?? -1) - (payOf.get(x.id) ?? -1)) : liveByDate
  const done = listed.filter(doneToday)
  // 정렬 버튼: 지원할 공고가 3개 이상이고 금액이 2가지 이상일 때만 (고를 게 없으면 안 보임 · 일당순을 켰으면 끌 수 있게 늘 보임)
  const showSort = sort === 'pay' || (liveByDate.length >= 3 && new Set([...payOf.values()].filter((v) => v != null)).size >= 2)
  const payUnknown = sort === 'pay' ? liveByDate.filter((j) => payOf.get(j.id) == null).length : 0
  // '공고 더 보기'로 새로 붙은 묶음의 첫 공고 (#more-n으로 내려와 잠깐 테두리)
  const firstNew = shown > MORE_STEP ? [...live, ...done].find((j) => jobs.indexOf(j) >= shown - MORE_STEP)?.id : undefined
  // ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: 지금 보이는 모집 중 카드 가운데 회사가 나에게 알려 준 공고 (오늘 근무가 끝난 공고·지원한 공고는 뺌)
  const invitedLive = live.filter((j) => !mine[j.id] && j.status === 'open' && invitedAt[j.id])
  const invitedCos = new Set(invitedLive.map((j) => j.company_id)).size
  // 첫 카드로 내려가는 자리: '공고 더 보기' 자리와 같으면 그 이름을 그대로 씀
  const inviteAnchor = invitedLive[0] ? (invitedLive[0].id === firstNew ? `more-${shown - MORE_STEP}` : 'invited') : null
  // 볼 공고가 없거나 오늘 근무가 끝난 공고만 남음 (가입 안내를 '미리 가입해 두세요'로)
  const noLive = jobs.every(doneToday)
  // ✏️ 정기 개선 2026-12-22 19:35 — 새로 추가: 같은 행사(같은 회사 · 같은 행사명 · 둘 다 역할 줄 · 날짜 겹침)에서 함께 모집 중인 다른 역할 이름
  //   이미 읽은 이 목록 안에서만 찾음 (새로 읽지 않음 · 다른 회사 공고는 절대 묶지 않음) · 모집 중이고 오늘 근무가 안 끝난 공고만 · 같은 이름은 한 번
  const roleMatesOf = (j: JobWithAppStatus): string[] => {
    const mine = roleOf(j)
    if (!mine) return []
    const names = jobs.filter((o) => o.status === 'open' && !doneToday(o) && isSibling(j, o)).map((o) => roleOf(o))
    return [...new Set(names)].filter((r): r is string => !!r && r !== mine)
  }
  const jobCard = (j: JobWithAppStatus) => (
    <JobCard
      key={j.id}
      job={j}
      approved={counts[j.id] ?? 0}
      myStatus={mine[j.id]}
      clash={clashes(j)}
      near={nearOf(j) /* ✏️ 정기 개선 2026-12-07 17:35 */}
      seat={seatOf(j) /* ✏️ 정기 개선 2026-12-14 07:35: 자리 남은 날 (새로 추가) */}
      showNew
      rating={ratings[j.company_id]}
      pals={palCounts[j.id] ?? 0}
      worked={workedElsewhere(j)}
      track={user ? '홈 공고 카드' : '홈 공고 카드(비회원)'}
      // 회사 공고 모음에서는 위 카드에 회사 이름·확인 표시·별점이 이미 있음 → 카드마다 되풀이하지 않음
      hideCompany={!!company}
      // ✏️ 정기 개선 2027-01-01 05:35: 회사가 알려 준 첫 카드는 #invited (위 '📣 나에게 온 모집' 줄에서 내려옴) · 예전: anchorId={j.id === firstNew ? `more-${shown - MORE_STEP}` : undefined}
      anchorId={j.id === firstNew ? `more-${shown - MORE_STEP}` : j.id === invitedLive[0]?.id ? 'invited' : undefined}
      invited={!mine[j.id] && !doneToday(j) ? invitedLabel(j.id) : null /* ✏️ 정기 개선 2027-01-01 05:35: '📣 나에게 온 모집 · 오늘' 칩 (새로 추가) */}
      payFirst={sort === 'pay' && !doneToday(j) /* ✏️ 정기 개선 2026-12-21 01:35: 일당순일 때 '하루 약' 칸 (새로 추가) */}
      roleMates={roleMatesOf(j) /* ✏️ 정기 개선 2026-12-22 19:35: 같은 행사 다른 역할 (새로 추가) */}
      traitOn={trait /* ✏️ 정기 개선 2026-12-25 16:35: 홈에서 고른 '일 특징' → 카드 칩 맨 앞에 진하게 (새로 추가) */}
    />
  )
  // ✏️ 정기 개선 2026-12-20 21:35: r(지역, 기본은 지금 고른 지역) 추가 — 다른 칩을 눌러도 지역은 그대로 (예전: (w, a, g, k = known))
  // ✏️ 정기 개선 2026-12-21 01:35: o(정렬, 기본은 지금 정렬) 추가 — 거르기 칩·더 보기·조건 풀기를 눌러도 일당순 그대로 (예전: (w, a, g, k = known, r = area))
  // ✏️ 정기 개선 2026-12-25 16:35: t(일 특징, 기본은 지금 고른 특징) 추가 — 다른 칩·정렬·더 보기를 눌러도 특징은 그대로 (예전: (w, a, g, k = known, r = area, o = sort))
  const filterQuery = (w: string | null, a: boolean, g: boolean, k: boolean = known, r: Area | null = area, o: 'pay' | null = sort, t: TraitKey | null = trait) => {
    const q = new URLSearchParams()
    if (company) q.set('co', company.id)
    if (w) q.set('when', w)
    if (a) q.set('avail', '1')
    if (g) q.set('good', '1')
    if (k) q.set('known', '1')
    if (r) q.set('area', r) // ✏️ 정기 개선 2026-12-20 21:35
    if (o) q.set('sort', o) // ✏️ 정기 개선 2026-12-21 01:35
    if (t) q.set('trait', t) // ✏️ 정기 개선 2026-12-25 16:35
    return q
  }
  // ✏️ 정기 개선 2026-12-20 21:35: r(지역) 추가 (예전: (w, a, g = good, k = known) · filterQuery(w, a, g, k))
  // ✏️ 정기 개선 2026-12-21 01:35: o(정렬) 추가 (예전: (w, a, g = good, k = known, r = area) · filterQuery(w, a, g, k, r))
  // ✏️ 정기 개선 2026-12-25 16:35: t(일 특징) 추가 (예전: (w, a, g = good, k = known, r = area, o = sort) · filterQuery(w, a, g, k, r, o))
  const filterHref = (w: string | null, a: boolean, g: boolean = good, k: boolean = known, r: Area | null = area, o: 'pay' | null = sort, t: TraitKey | null = trait) => {
    const s = filterQuery(w, a, g, k, r, o, t).toString()
    return s ? `/?${s}#jobs` : '/#jobs'
  }
  // 같은 거르기 그대로 50개 더 · 새로 붙은 첫 공고로 내려감
  const moreHref = (() => {
    const q = filterQuery(when, avail, good)
    q.set('n', String(shown + MORE_STEP))
    return `/?${q}#more-${shown}`
  })()
  // 거른 결과가 없을 때: 조건을 하나 풀면 몇 개가 있는지 (빈 화면에서 막히지 않게 · 최대 2개)
  const loosen: { label: string; n: number; href: string }[] = []
  if (listed.length === 0 && jobs.length > 0) {
    const count = (w: typeof when, a: boolean, g: boolean) => jobs.filter((j) => matches(j, w, a, g)).length
    if (when) {
      for (const w2 of when === 'week' ? [null] : (['week', null] as const)) {
        const n = count(w2, avail, good)
        if (n > 0) {
          loosen.push({ label: w2 === 'week' ? '7일 안' : '날짜 전체', n, href: filterHref(w2, avail) })
          break
        }
      }
    }
    if (avail && count(when, false, good) > 0) loosen.push({ label: '마감 포함', n: count(when, false, good), href: filterHref(when, false) })
    if (good && count(when, avail, false) > 0) loosen.push({ label: '후기 조건 빼고', n: count(when, avail, false), href: filterHref(when, avail, false) })
    // 일했던 회사 공고가 없으면 다른 회사 공고까지 (가장 먼저 권함)
    const others = known ? jobs.filter((j) => matches(j, when, avail, good, false)).length : 0
    if (others > 0) loosen.unshift({ label: '다른 회사도', n: others, href: filterHref(when, avail, good, false) })
    // ✏️ 정기 개선 2026-12-20 21:35 — 새로 추가: 고른 지역에 없으면 지역을 풀면 몇 개인지 (가장 먼저 권함)
    const allAreas = area ? jobs.filter((j) => matches(j, when, avail, good, known, true, null)).length : 0
    if (allAreas > 0) loosen.unshift({ label: '지역 전체', n: allAreas, href: filterHref(when, avail, good, known, null) })
    // ✏️ 정기 개선 2026-12-25 16:35 — 새로 추가: 고른 '일 특징' 공고가 없으면 특징을 풀면 몇 개인지 (가장 먼저 권함 · 지역은 그대로)
    const allTraits = trait ? jobs.filter((j) => matches(j, when, avail, good, known, true, area, null)).length : 0
    if (allTraits > 0) loosen.unshift({ label: '특징 전체', n: allTraits, href: filterHref(when, avail, good, known, area, sort, null) })
    loosen.splice(2)
  }
  // 오늘 확정된 근무가 있으면 맨 위에서 바로 출퇴근 화면으로 (카톡 링크로 들어와도 한 번에)
  // 목록에 없는 오늘 근무(앞의 공고가 많아 50개 밖)는 따로 읽음 — 보통은 목록에 있어 더 읽지 않음
  const todayIds = myLive.filter((r) => r.status === 'approved' && r.job!.start_date <= today).map((r) => r.job_id)
  const outside = todayIds.filter((id) => !jobs.some((j) => j.id === id))
  const todayCands = [
    ...jobs.filter((j) => todayIds.includes(j.id)),
    ...(outside.length > 0 && user
      ? await db()
          .from('jobs')
          .select(JOB_WITH_APP_STATUS)
          .in('id', outside)
          .then((r) => ((r.data ?? []) as JobWithAppStatus[]).filter((j) => outside.includes(j.id)), () => [])
      : []),
  ]
  // 오늘 근무가 여럿이면 (예: 낮엔 A회사, 밤엔 B회사) 지금 할 근무로 — 근무 중 → 아직 안 끝난 근무(이른 시작 순) → 마친 근무 → 기록 없이 지난 근무
  // (전엔 첫 번째 근무만 봐서 이미 끝난 낮 근무의 '서명'을 띄우고 밤 근무 시작을 놓치게 했음)
  const candAtts: { job_id: string; clock_in: string | null; clock_out: string | null }[] =
    todayCands.length > 1 && user
      ? await db()
          .from('attendance')
          .select('job_id, clock_in, clock_out')
          .eq('user_id', user.id)
          .eq('work_date', today)
          .in('job_id', todayCands.map((j) => j.id))
          .then((r) => (r.data ?? []) as { job_id: string; clock_in: string | null; clock_out: string | null }[], () => [])
      : []
  const candRank = (j: (typeof todayCands)[number]) => {
    const a = candAtts.find((t) => t.job_id === j.id)
    return a?.clock_in && !a.clock_out ? 0 : !a && !workOver(j, today) ? 1 : a?.clock_out ? 2 : 3
  }
  const todayJob = todayCands.length > 1 ? [...todayCands].sort((x, y) => candRank(x) - candRank(y) || x.start_time.localeCompare(y.start_time))[0] : todayCands[0]
  // ✏️ 정기 개선 2026-12-06 20:35: 오늘 근무가 두 곳 이상이면 (예: 낮엔 A회사, 밤엔 B회사) 위 카드 아래에 '오늘 그다음 근무' 한 줄
  //   위 카드는 지금 할 근무 하나만 보여서, 낮 근무를 하다 보면 밤 근무가 있는 걸 홈에서 알 수 없었음
  //   아직 시작 기록이 없고 근무 시간도 남은 근무만 (마친 근무 · 기록 없이 지난 근무 · 여러 날 행사에서 오늘을 안 고른 근무는 뺌) · 이른 시작 순
  const todayDates = new Map(myLive.map((r) => [r.job_id, r.available_dates]))
  const todayNexts =
    todayJob && todayCands.length > 1
      ? todayCands
          .filter((j) => j.id !== todayJob.id && candRank(j) === 1 && (todayDates.get(j.id)?.includes(today) ?? true))
          .sort((x, y) => shiftOf(x, null, today).start_time.localeCompare(shiftOf(y, null, today).start_time)) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: shiftOf(x))
      : []
  // 오늘 근무에 아직 서명 안 한 서류가 있으면 카드가 '서명'으로 바로 (현장에 가서야 근무 시작이 잠긴 걸 알지 않게)
  // 오늘 출퇴근 상태도 함께 (근무 중·마침이면 카드 문구를 지금 상태에 맞게 — '출퇴근 전'이라고 잘못 말하지 않게)
  // ✏️ 정기 개선 2026-12-13 01:35: 세 번째로 오늘 이 근무의 근무시간 변경 요청 (답 기다림 · 동의함 — 내 것만 · 못 읽으면 없이) — 예전: [todaySignId, todayAtt]만
  const [todaySignId, todayAtt, todayAsks] =
    todayJob && user
      ? await Promise.all([
          db()
            .from('signed_docs')
            .select('id, job_id, status')
            .eq('user_id', user.id)
            .eq('job_id', todayJob.id)
            .eq('status', 'pending')
            .then(
              (r) => ((r.data ?? []) as { id: string; job_id: string; status: string }[]).find((d) => d.job_id === todayJob.id && d.status === 'pending')?.id ?? null,
              () => null,
            ),
          db()
            .from('attendance')
            .select('job_id, work_date, clock_in, clock_out, sched_start, sched_end')
            .eq('user_id', user.id)
            .eq('job_id', todayJob.id)
            .eq('work_date', today)
            .then(
              (r) =>
                (
                  (r.data ?? []) as { job_id: string; work_date: string; clock_in: string | null; clock_out: string | null; sched_start: string | null; sched_end: string | null }[]
                ).find((a) => a.job_id === todayJob.id && a.work_date === today) ?? null,
              () => null,
            ),
          db()
            .from('shift_changes')
            .select('job_id, user_id, work_date, start_time, end_time, prev_start, created_at, status')
            .eq('user_id', user.id)
            .eq('job_id', todayJob.id)
            .in('status', ['pending', 'agreed'])
            .limit(20)
            .then(
              (r) =>
                ((r.data ?? []) as Pick<ShiftChange, 'job_id' | 'user_id' | 'work_date' | 'start_time' | 'end_time' | 'prev_start' | 'created_at' | 'status'>[]).filter(
                  (c) => c.user_id === user.id && c.job_id === todayJob.id,
                ),
              () => [],
            ),
        ])
      : [null, null, []]
  const todayState: 'before' | 'working' | 'done' = todayAtt?.clock_out ? 'done' : todayAtt?.clock_in ? 'working' : 'before'
  // ✏️ 정기 개선 2026-12-14 22:35 (새로 추가): 연장 확인 기다림 — 인사 줄 '연장 확인 n건' (주황 점) · 오늘 할 일이 없으면 눌러서 내 근무의 그 카드로 바로 (#ot-confirm)
  const otWait = await otWaitP
  // ✏️ 정기 개선 2026-12-23 07:35: 역할 제안을 기다리면 '역할 제안 n건' · 오늘 할 일·연장 확인이 없으면 눌러서 '내 근무'의 제안 카드로 바로 (#role-offer)
  //   예전: const helloHref = otWait > 0 && (!todayJob || todayState === 'done') ? '/me#ot-confirm' : '/me'
  const roleWait = await roleWaitP
  const free = !todayJob || todayState === 'done'
  // ✏️ 정기 개선 2027-01-02 00:35: 안 읽은 '📢 공지' — 글의 회사가 그 공고 회사와 같은 것만 · 본문이 '📢 공지'로 시작하는 것만 (새것 먼저)
  const jobCo = new Map(myLive.map((r) => [r.job_id, r.job!.company_id]))
  const noticeNew = (await noticeNewP)
    .filter((m) => !!m.job_id && !!m.company_id && (m.body ?? '').startsWith('📢 공지') && jobCo.get(m.job_id) === m.company_id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
  // ✏️ 정기 개선 2027-01-02 00:35: 연장 확인·역할 제안이 없고 오늘 할 일도 없으면, 새 공지가 온 회사 문의함으로 바로 (내 근무의 공지 칸을 누른 것과 같은 곳 · 열면 읽음)
  //   예전: const helloHref = otWait > 0 && free ? '/me#ot-confirm' : roleWait > 0 && free ? '/me#role-offer' : '/me'
  const helloHref =
    otWait > 0 && free ? '/me#ot-confirm' : roleWait > 0 && free ? '/me#role-offer' : noticeNew.length > 0 && free ? `/me/chat?co=${noticeNew[0].company_id}` : '/me'
  // ✏️ 정기 개선 2026-12-13 01:35 (새로 추가): 오늘 나에게 적용되는 근무시간 — 내 근무의 오늘 카드와 같은 기준
  //   (출퇴근 기록에 묶인 시간 → 오늘 동의한 변경 → 공고 시간). 담당자가 공고 시간을 바꿔 내 답을 기다리면 기록은 예전 시간이라,
  //   예전엔 카드에 공고(바뀐) 시간이 보이고 시작까지 남은 시간·'시간 지남'도 공고 시간으로 셌음
  const myShift = todayJob
    ? todayAtt?.sched_start && todayAtt.sched_end
      ? shiftOf(todayJob, todayAtt)
      : (() => {
          const c = todayAsks.filter((x) => x.status === 'agreed' && x.work_date === today).sort((x, y) => y.created_at.localeCompare(x.created_at))[0]
          return c ? { start_time: c.start_time, end_time: c.end_time } : shiftOf(todayJob, null, today) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: shiftOf(todayJob))
        })()
    : null
  // ✏️ 정기 개선 2026-12-13 01:35 (새로 추가): 담당자가 오늘 근무시간을 바꿔 내 답을 기다리면 (바뀐 시간이 아직 안 끝났을 때 · 관리자 화면 '변경 동의 기다림'과 같은 기준)
  const todayAsk = todayJob && user ? waitingAsk(todayAsks.filter((c) => c.status === 'pending'), todayJob.id, user.id, today) : undefined
  // 출근 기록 없이 오늘 근무 시간이 다 지났으면 '근무가 있어요'가 아니라 '지났어요' (내 근무에서 담당자에게 알리기)
  // ✏️ 정기 개선 2026-12-13 01:35: 나에게 적용되는 시간으로 셈 (예전: workOver(todayJob, today))
  const shiftOver = !!todayJob && !!myShift && todayState === 'before' && workOver(myShift, today)
  // 근무 중인데 예정 종료(바뀐 근무시간 포함)가 지났으면: '지금 근무 중'이 아니라 '근무 종료를 아직 안 눌렀어요' → 내 근무의 종료 버튼으로 바로
  const todayShift = todayJob && todayState === 'working' ? shiftOf(todayJob, todayAtt) : null
  const todayEnd = todayShift ? scheduledEnd(todayShift, today) : null
  const outLate = !!todayEnd && Date.now() >= todayEnd.getTime()
  // 출근 전: 시작까지 남은 시간 (시각이 지났는데 아직 근무 시작을 안 눌렀으면 '아직 안 눌렀어요' → 근무 시작 버튼으로)
  // ✏️ 정기 개선 2026-12-13 01:35: 나에게 적용되는 시작 시각으로 (예전: kstAt(today, shiftOf(todayJob).start_time) — 공고 시간)
  const todayStart = todayJob && myShift && todayState === 'before' && !shiftOver ? kstAt(today, myShift.start_time) : null
  const inLate = !!todayStart && Date.now() >= todayStart.getTime()
  // 근무 중(종료 전)이면 카드 아래 얇은 막대로 근무 시간이 얼마나 지났는지
  const shiftSpan = todayShift && todayEnd && !outLate ? { from: kstAt(today, todayShift.start_time).toISOString(), to: todayEnd.toISOString() } : null
  // ✏️ 정기 개선 2026-12-13 01:35 (새로 추가): 카드가 '근무시간 변경에 답하기'로 (근무를 마쳤으면 없음)
  //   근무 중 종료 시각이 지났는데 담당자가 '근무 종료 버튼'을 따로 보냈으면 예전 안내 그대로 (내 근무의 종료 상자·맨 위 안내와 같은 기준)
  const outNudged =
    outLate && todayAsk && todayJob && user ? await overdueShiftFor(user.id).then((o) => !!o && o.jobId === todayJob.id && !!o.askedAt, () => false) : false
  const heroAsk = todayAsk && todayState !== 'done' && !outNudged ? todayAsk : undefined
  // ✏️ 정기 개선 2026-12-24 12:35 (새로 추가): 오늘 근무 카드가 '근무 종료를 아직 안 눌렀어요'를 보여 주는데, 맨 위 빨간 안내(ClockOutPrompt)도 같은 근무를 가리키면
  //   홈에서는 맨 위 안내를 숨기고 이 카드 하나로 (같은 말이 두 번 안 보이게 · 다른 화면의 맨 위 안내는 그대로 · '나중에' 규칙도 그대로)
  //   담당자가 근무 종료 버튼을 보냈으면 그 시각을 카드에 한 줄로 옮겨 보여 줌 (맨 위 안내에만 있던 말이 사라지지 않게)
  //   같은 요청 안에서 한 번만 읽음 (overdueShiftFor는 cache) · 못 읽으면 예전처럼 둘 다 보임
  const outCover =
    todayJob && user && todayState === 'working' && outLate
      ? await overdueShiftFor(user.id).then((o) => (o && o.jobId === todayJob.id ? { askedAt: o.askedAt ?? null } : null), () => null)
      : null
  // ✏️ 정기 개선 2026-12-29 18:35 (새로 추가): '행사 끝날 때까지' 공고는 예정 종료가 지나도 아직 일하는 중일 수 있어서
  //   담당자가 근무 종료 버튼을 보내지 않았고 예정 종료 뒤 3시간 안이면 (맨 위 안내가 안 뜨는 동안 · overdueShiftFor와 같은 기준)
  //   '근무 종료를 아직 안 눌렀어요'(빨강 점 · 버튼 톡) 대신 '지금 근무 중이에요' + '⏳ 예정 종료 지남 · +n' 한 줄 · 버튼은 '출퇴근 →' (누르면 예전처럼 내 근무의 종료 상자로)
  //   예전 공고(이 줄 없음)·근무 종료 버튼을 받은 때·3시간 넘으면 예전 그대로
  const endOpenCalm =
    !!todayJob && !!todayEnd && outLate && isEndOpen(todayJob) && !heroAsk && !outCover?.askedAt && Date.now() < todayEnd.getTime() + 3 * 3_600_000
  const outLateHero = outLate && !endOpenCalm
  // ✏️ 정기 개선 2026-12-26 04:35 (새로 추가): 오늘 근무 카드가 '서명 →'이면 그 공고 담당자가 서명을 요청한 때 한 줄 ('담당자가 기다려요 · 09:48', 시각은 안 잘리게)
  //   내 문의함 · 그 공고(job_id) · 그 공고 회사(company_id) 글만 · 첫 줄 '✍️ 서류 서명 요청' · 24시간 안 가장 최근 것 (내 근무 화면 서명 줄과 같은 규칙)
  //   근무 종료 버튼 줄('담당자가 기다려요')이 이미 있으면 한 줄만 (카드가 길어지지 않게) · 못 읽으면 줄 없이 예전 그대로
  const signAsk =
    todayJob && user && todaySignId && !outCover?.askedAt
      ? await db()
          .from('messages')
          .select('body, created_at, job_id, company_id, thread_user_id, from_admin')
          .eq('thread_user_id', user.id)
          .eq('job_id', todayJob.id)
          .eq('company_id', todayJob.company_id)
          .eq('from_admin', true)
          .order('created_at', { ascending: false })
          .limit(30)
          .then(
            (r) => {
              const m = ((r.data ?? []) as { body: string; created_at: string; job_id: string | null; company_id: string | null; thread_user_id: string; from_admin: boolean }[])
                .filter((x) => x.thread_user_id === user.id && x.from_admin === true && x.job_id === todayJob.id && x.company_id === todayJob.company_id && x.body.startsWith(SIGN_NUDGE) && Date.now() - Date.parse(x.created_at) < 24 * 3600_000)
                .sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
              if (!m) return null
              return { at: kstDate(m.created_at) === today ? kstTime(m.created_at) : `어제 ${kstTime(m.created_at)}`, fresh: Date.now() - Date.parse(m.created_at) < 10 * 60_000 }
            },
            () => null,
          )
      : null
  // ✏️ 정기 개선 2026-12-24 12:35 (새로 추가): 확정된 근무가 회사 두 곳 이상이면 오늘 근무 카드 제목 앞에 회사 짧은 이름 ('둘째 · 공고 제목')
  //   어느 회사 근무인지 바로 알게 (한 회사만이면 그대로) · 내 지원만 셈 (이 회사 공고 모음이면 이 회사 것만이라 늘 한 곳)
  const heroCo =
    todayJob?.company?.company_name && new Set(myLive.filter((r) => r.status === 'approved').map((r) => r.job!.company_id)).size >= 2
      ? companyParts(todayJob.company.company_name).core
      : null
  // ✏️ 정기 개선 2026-12-13 01:35 (새로 추가): 카드 시간 줄 뒤에 붙일 바뀌는 시간 ('22:30까지' · 시작도 바뀌면 '10:00~22:30')
  //   지금 시간과 다를 때만 (출근 전이면 이미 공고의 바뀐 시간이 보여서 같을 수 있음) · 서명이 먼저면 없음
  const timeAsk =
    heroAsk && !todaySignId && (hhmm(heroAsk.start_time) !== hhmm(myShift?.start_time) || hhmm(heroAsk.end_time) !== hhmm(myShift?.end_time))
      ? hhmm(heroAsk.start_time) === hhmm(myShift?.start_time)
        ? `${hhmm(heroAsk.end_time)}까지`
        : `${hhmm(heroAsk.start_time)}~${hhmm(heroAsk.end_time)}`
      : null
  // ✏️ 정기 개선 2026-12-13 01:35: 답을 기다리는 변경이 있으면 서명 다음으로 그 안내 (종료 시각이 지났으면 '변경 동의를 기다려요' — 근무 종료 상자와 같은 말)
  //   예전: 서명 → 근무 중/종료 안 누름 → 시간 지남 → 시작 안 누름 → 근무 있음 (변경 요청은 홈에서 보이지 않았음)
  const todayLabel = todaySignId
    ? todayState === 'before'
      ? '출퇴근 전 서명이 남았어요'
      : todayState === 'working'
        ? outLateHero // ✏️ 정기 개선 2026-12-29 18:35: '행사 끝날 때까지' 공고는 예정 종료 뒤에도 잠깐 '근무 중' (예전: outLate)
          ? '서명·근무 종료가 남았어요'
          : '근무 중 · 서명이 남았어요'
        : '근무 끝 · 서명이 남았어요'
    : heroAsk
      ? outLate
        ? '변경 동의를 기다려요'
        : '근무시간이 바뀌었어요'
      : todayState === 'working'
      ? outLateHero // ✏️ 정기 개선 2026-12-29 18:35: 위와 같은 이유 (예전: outLate)
        ? '근무 종료를 아직 안 눌렀어요'
        : '지금 근무 중이에요'
      : shiftOver
        ? '오늘 근무 시간이 지났어요'
        : inLate
          ? '근무 시작을 아직 안 눌렀어요'
          : '오늘 근무가 있어요'
  // 로그인한 근무자: 소개 배너 대신 한 줄 인사 + 내 근무 현황 (공고 목록이 첫 화면에 보이게)
  const upcomingCount = myLive.filter((r) => r.status === 'approved' && r.job_id !== todayJob?.id).length
  // ✏️ 정기 개선 2026-12-03 22:36: 오늘 끝난 행사 지원은 '확정 대기'에서 빼고 '지원 결과'로 (예전: myLive.filter((r) => r.status === 'applied').length)
  const waitingCount = myLive.filter((r) => r.status === 'applied' && !lapsedToday(r)).length
  const lapsedCount = myLive.filter(lapsedToday).length
  // ✏️ 정기 개선 2026-12-03 22:36: 인사 카드 한 줄 — 항목마다 작은 색 점 (초록 확정 · 주황 대기 · 회색 결과 · 오늘 근무는 상태 색, 근무 중이면 점이 살짝 깜빡임)
  //   오늘 근무 문구는 위 오늘 카드와 같은 때를 말하게: 종료 시각이 지났는데 근무 중이면 '근무 중'이 아니라 '근무 종료 전' · 출근 없이 시간이 지났으면 '시간 지남'
  //   예전: ['오늘 근무 중' | '오늘 근무 마침' | '오늘 근무 있음', '확정 n건', '확정 대기 n건'].join(' · ')
  // ✏️ 정기 개선 2026-12-13 01:35: 답을 기다리는 근무시간 변경이 있으면 '오늘 근무시간 바뀜' (주황 점 · 위 카드와 같은 때)
  const helloParts = (
    [
      todayJob &&
        (heroAsk
          ? { key: 'today', text: '오늘 근무시간 바뀜', dot: 'bg-amber-400' }
          : todayState === 'working'
          ? outLateHero // ✏️ 정기 개선 2026-12-29 18:35: '행사 끝날 때까지' 공고는 예정 종료 뒤 3시간 안이면 '오늘 근무 중'(초록) 그대로 (예전: outLate)
            ? { key: 'today', text: '오늘 근무 종료 전', dot: 'bg-rose-500' }
            : { key: 'today', text: '오늘 근무 중', dot: 'bg-emerald-500', live: true }
          : todayState === 'done'
            ? { key: 'today', text: '오늘 근무 마침', dot: 'bg-gray-400' }
            : shiftOver
              ? { key: 'today', text: '오늘 근무 시간 지남', dot: 'bg-amber-400' }
              : { key: 'today', text: '오늘 근무 있음', dot: 'bg-brand-500' }),
      // ✏️ 정기 개선 2026-12-14 22:35 (새로 추가): 담당자가 연장을 인정해 내 확인을 기다리면 오늘 근무 다음에 (할 일이라 확정·대기보다 앞)
      otWait > 0 && { key: 'ot', text: `연장 확인 ${otWait}건`, dot: 'bg-amber-400' },
      // ✏️ 정기 개선 2026-12-23 07:35 (새로 추가): 답할 역할 제안 — 내가 답해야 하는 일이라 확정·대기보다 앞 (파란 점 · 처음 보일 때 0.25초 톡)
      roleWait > 0 && { key: 'role', text: `역할 제안 ${roleWait}건`, dot: 'bg-brand-500', pop: true },
      // ✏️ 정기 개선 2027-01-02 00:35 (새로 추가): 확정된 근무에 담당자가 보낸 '📢 공지'를 아직 안 읽었으면 — 읽어야 하는 것이라 확정·대기보다 앞 (주황 점 · 처음 보일 때 0.25초 톡)
      noticeNew.length > 0 && { key: 'notice', text: `새 공지 ${noticeNew.length}건`, dot: 'bg-amber-500', pop: true },
      upcomingCount > 0 && { key: 'approved', text: `확정 ${upcomingCount}건`, dot: 'bg-emerald-500' },
      waitingCount > 0 && { key: 'waiting', text: `확정 대기 ${waitingCount}건`, dot: 'bg-amber-400' },
      lapsedCount > 0 && { key: 'result', text: `지원 결과 ${lapsedCount}건`, dot: 'bg-gray-400' },
    ] as ({ key: string; text: string; dot: string; live?: boolean; pop?: boolean } | false | null | undefined)[] // ✏️ 정기 개선 2026-12-23 07:35: pop 더함 (예전: live?: boolean까지)
  ).filter((x): x is { key: string; text: string; dot: string; live?: boolean; pop?: boolean } => !!x)

  return (
    <>
      <Flash m={sp.m} />
      {/* ✏️ 정기 개선 2026-12-24 12:35 (새로 추가): 오늘 근무 카드가 같은 근무 종료 안내를 보여 주면 맨 위 안내 상자를 홈에서만 숨김 (홈을 떠나면 이 줄도 사라져 다시 보임) */}
      {outCover && todayJob && /^[\w-]+$/.test(todayJob.id) && <style>{`[data-clockout-job="${todayJob.id}"]{display:none}`}</style>}
      {/* 회사 공고 모음 링크로 가입한 직후: 가입은 끝났고 지원은 아직이라고 분명히 + 바로 다음 할 일 하나 */}
      {/* ✏️ 정기 개선 2026-12-03 22:36: 오늘 끝난 행사에 지원한 사람도 '지원은 아직'이 아니라서 뺌 (예전: hereApproved + hereWaiting === 0) */}
      {company && user && sp.joined === '1' && hereApproved + hereWaiting + hereLapsed === 0 && (
        <div className="mb-3 animate-pop rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200/70" data-co-joined>
          <p className="font-bold text-emerald-800">🎉 가입이 끝났어요</p>
          <p className="mt-1 text-sm text-pretty text-emerald-900">
            아직 <b>지원한 공고는 없어요.</b>{' '}
            {canApply.length === 0
              ? '지금은 지원받는 공고가 없어요. 새 공고가 올라오면 바로 지원할 수 있어요.'
              : canApply.length === 1
                ? '내용을 보고 함께하고 싶으면 지원해 주세요.'
                : '아래에서 함께하고 싶은 공고를 골라 지원해 주세요.'}
          </p>
          {canApply.length === 1 ? (
            <Link href={`/jobs/${canApply[0].id}`} className="btn-primary btn-sm mt-3 min-h-10 max-w-full px-4" data-co-joined-go>
              <span className="truncate">{canApply[0].title}</span>
              <span className="shrink-0">보기 →</span>
            </Link>
          ) : (
            canApply.length > 1 && (
              <a href="#jobs" className="btn-primary btn-sm mt-3 min-h-10 px-4" data-co-joined-go>
                지원받는 공고 {canApply.length}개 보기 ↓
              </a>
            )
          )}
        </div>
      )}
      {todayJob && todayState === 'done' && !todaySignId ? (
        // 오늘 근무를 마침: 할 일이 없으니 조용한 흰 카드 (지난 근무로)
        <Link href="/me/history" data-today-hero data-today-state="done" className="card-link mb-4 flex animate-pop items-center gap-3 p-4">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Icon name="check" className="text-xl" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-emerald-700">오늘 근무를 마쳤어요 · 수고했어요</span>
            <span className="block truncate font-bold">{todayJob.title}</span>
          </span>
          <span className="shrink-0 text-sm font-bold text-brand-600">내역 →</span>
        </Link>
      ) : (
        todayJob && (
          // 오늘 근무: 초록→청록 그라데이션 카드 (할 일이 있을 때만 · 빛 번짐 없이)
          // ✏️ 정기 개선 2026-12-13 01:35: 답을 기다리는 근무시간 변경이 있으면 (서명 다음으로) 내 근무의 '근무시간이 바뀌었어요' 카드로 + data-today-ask
          //   예전: href={todaySignId ? `/docs/${todaySignId}` : outLate || inLate ? '/me#clock' : '/me'}
          <Link
            href={todaySignId ? `/docs/${todaySignId}` : heroAsk ? '/me#shift-ask' : outLate || inLate ? '/me#clock' : '/me'}
            data-today-hero
            data-today-state={todayState}
            data-today-sign={todaySignId ? '' : undefined}
            data-today-out-late={outLateHero ? '' : undefined /* ✏️ 정기 개선 2026-12-29 18:35: 예전 outLate */}
            data-today-end-open-over={endOpenCalm ? '' : undefined /* ✏️ 정기 개선 2026-12-29 18:35 (새로 추가): '행사 끝날 때까지' 공고 예정 종료 지남 */}
            data-today-in-late={inLate && !todaySignId ? '' : undefined}
            data-today-ask={heroAsk && !todaySignId ? (outLate ? 'over' : '') : undefined}
            className="relative mb-4 flex animate-pop items-center gap-3 overflow-hidden rounded-[24px] bg-[linear-gradient(135deg,#10b981_0%,#0d9488_100%)] p-4 text-white transition active:scale-[0.985]"
          >
            <span aria-hidden className="relative grid size-11 shrink-0 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/35">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="13" r="8" />
                <path d="M12 9v4l2.5 2.5M9.5 2.5h5" />
              </svg>
            </span>
            <span className="relative min-w-0 flex-1">
              {/* ✏️ 정기 개선 2026-12-06 20:35: data-lg-wrap — 글자 크게 보기에서는 '서명·근무 종료가 남…'처럼 잘리지 않고 두 줄까지 (보통 글자에서는 그대로 한 줄) */}
              <span className="block truncate text-sm font-semibold text-white/85" data-today-label data-lg-wrap>
                {/* 출근 전: '오늘 근무가 있어요' 대신 시작까지 남은 시간 (서명이 남았으면 서명 안내가 먼저) */}
                {/* ✏️ 정기 개선 2026-12-13 01:35: 답을 기다리는 변경이 있으면 남은 시간 대신 변경 안내 — 앞에 주황 점이 0.25초 톡 (움직임 줄이기면 그대로)
                    예전: {todayStart && !inLate && !todaySignId ? <StartCountdown … /> : todayLabel} */}
                {heroAsk && !todaySignId && (
                  <span aria-hidden className="mr-1.5 inline-block size-2 animate-pop rounded-full bg-amber-300 align-middle [animation-duration:250ms] motion-reduce:animate-none" />
                )}
                {todayStart && !inLate && !todaySignId && !heroAsk ? <StartCountdown at={todayStart.toISOString()} serverNow={Date.now()} /> : todayLabel}
              </span>
              {/* ✏️ 정기 개선 2026-12-24 12:35: 확정 근무가 회사 두 곳 이상이면 제목 앞에 회사 짧은 이름 (조금 옅게) — 예전: {todayJob.title}만 */}
              <span className="block truncate font-bold" data-lg-wrap>
                {heroCo && (
                  <span className="font-semibold text-white/80" data-today-co>
                    {heroCo} ·{' '}
                  </span>
                )}
                {todayJob.title}
              </span>
              {/* ✏️ 정기 개선 2026-12-13 01:35: 공고 시간이 아니라 나에게 적용되는 시간 (내 근무 오늘 카드와 같게) + 답을 기다리는 변경이면 '→ 22:30까지' (굵게)
                  예전: {scheduleText(todayJob)} — 담당자가 시간을 바꿔 답을 기다리는 동안 바뀐 공고 시간이 보였음 */}
              {/* 바뀌는 시간이 붙으면 360px에서 '→ 02:2…'처럼 잘려서, 그때만 두 줄까지 ('→ 바뀌는 시간'은 통째로 다음 줄로) — 아니면 예전처럼 한 줄 */}
              <span className={`block text-sm text-white/80 ${timeAsk ? 'line-clamp-2' : 'truncate'}`} data-today-time>
                {scheduleText(myShift ? { ...todayJob, ...myShift } : todayJob)}
                {timeAsk && (
                  <>
                    {' '}
                    <b className="whitespace-nowrap font-bold text-white" data-today-time-ask>
                      → {timeAsk}
                    </b>
                  </>
                )}
                {todayJob.location_name && ` · ${todayJob.location_name}`}
              </span>
              {/* ✏️ 정기 개선 2026-12-29 18:35 (새로 추가): '행사 끝날 때까지' 공고가 예정 종료를 지났으면 '⏳ 예정 18:00 지남 · +n분' 한 줄 (위 시간 줄이 360px에서 잘리면 예정 시각이 안 보여서 짧게 다시 · 분이 바뀔 때 0.25초 톡 · 움직임 줄이기면 그대로) */}
              {endOpenCalm && todayEnd && todayShift && <EndOpenOver end={todayEnd.toISOString()} endText={hhmm(todayShift.end_time)} serverNow={Date.now()} />}
              {/* ✏️ 정기 개선 2026-12-24 12:35 (새로 추가): 맨 위 안내를 숨겼을 때 담당자가 근무 종료 버튼을 보냈으면 그 시각 (맨 위 안내의 '담당자가 근무 종료를 기다려요'를 짧게 · 360px 한 줄 · 0.25초 톡 · 움직임 줄이기면 그대로) */}
              {outCover?.askedAt && (
                <span className="mt-0.5 block animate-pop truncate text-xs font-bold text-white [animation-duration:250ms] motion-reduce:animate-none" data-today-out-asked data-lg-wrap>
                  담당자가 기다려요 · {outCover.askedAt}
                </span>
              )}
              {/* ✏️ 정기 개선 2026-12-26 04:35 (새로 추가): 서명이 남았는데 담당자가 서명을 요청했으면 그 시각 (360px 한 줄 · 10분 안이면 점이 깜빡이고 줄이 0.25초 톡 · 움직임 줄이기면 그대로) */}
              {signAsk && (
                <span
                  className={`mt-0.5 flex items-center gap-1.5 text-xs font-bold text-white ${signAsk.fresh ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
                  data-today-sign-asked={signAsk.fresh ? 'fresh' : 'old'}
                >
                  <span className="relative flex size-2 shrink-0" aria-hidden>
                    {signAsk.fresh && <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-75 motion-reduce:hidden" />}
                    <span className="relative inline-flex size-2 rounded-full bg-amber-300" />
                  </span>
                  {/* 360px에서 시각이 잘리지 않게 글은 줄이고 시각은 따로 (위 줄이 '서명이 남았어요', 버튼이 '서명 →'라 '서명'은 뺌) */}
                  <span className="flex min-w-0" title={`담당자가 서명을 기다려요 · ${signAsk.at}`}>
                    <span className="min-w-0 truncate" data-lg-wrap>
                      담당자가 기다려요
                    </span>
                    <span className="shrink-0 whitespace-pre" data-sign-asked-at>{' · '}{signAsk.at}</span>
                  </span>
                </span>
              )}
            </span>
            {/* 서명이 먼저면 버튼이 한 번 톡 튀어 눈에 띄게 (움직임 줄이기면 그대로) */}
            {/* ✏️ 정기 개선 2026-12-13 01:35: 답을 기다리는 변경이면 '답하기 →' (주황 글씨 · 톡) — 예전: 서명 → 종료 → 시작 → 확인 → 출퇴근 → (글씨는 늘 청록) */}
            <span
              className={`relative shrink-0 rounded-full bg-[#fff] px-3 py-1.5 text-sm font-bold ${heroAsk && !todaySignId ? 'text-amber-700' : 'text-teal-700'} ${todaySignId || outLateHero || inLate || heroAsk ? 'animate-bump [animation-delay:450ms]' : ''}`}
            >
              {/* ✏️ 정기 개선 2026-12-29 18:35: '행사 끝날 때까지' 공고가 예정 종료 뒤 3시간 안이면 톡 없이 '출퇴근 →' (예전: outLate면 '종료 →' + 톡) */}
              {todaySignId ? '서명 →' : heroAsk ? '답하기 →' : outLateHero ? '종료 →' : inLate ? '시작 →' : shiftOver ? '확인 →' : '출퇴근 →'}
            </span>
            {shiftSpan && <ShiftBar from={shiftSpan.from} to={shiftSpan.to} />}
          </Link>
        )
      )}
      {/* ✏️ 정기 개선 2026-12-06 20:35: 오늘 그다음 근무 (오늘 근무가 두 곳 이상일 때만) — 어느 회사인지 첫 글자 · 시작 시각 · 공고 이름, 누르면 내 근무의 오늘 근무로
          위 카드 바로 밑에서 0.25초 동안 살짝 내려오며 나타남 (움직임 줄이기면 그대로) */}
      {todayNexts.length > 0 && (
        <Link
          href="/me#today-work"
          className="card-link -mt-2 mb-4 flex animate-slide-down items-center gap-3 [animation-delay:150ms] [animation-duration:250ms] motion-reduce:animate-none"
          data-today-next={todayNexts.length}
        >
          <CompanyMark name={todayNexts[0].company?.company_name ?? '회사'} className="size-9 rounded-full text-base" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-xs font-semibold text-sub" data-lg-wrap data-today-next-when>
              {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: shiftOf(todayNexts[0])) */}
              오늘 그다음 근무 · <b className="font-bold text-emerald-700 tabular-nums">{shiftOf(todayNexts[0], null, today).start_time.slice(0, 5)} 시작</b>
            </span>
            <span className="block truncate text-[15px] font-bold" data-lg-wrap data-today-next-title>
              {todayNexts[0].company?.company_name && todayNexts[0].company_id !== todayJob?.company_id && (
                <span className="text-sub" data-today-next-co>
                  {companyParts(todayNexts[0].company.company_name).core} ·{' '}
                </span>
              )}
              {todayNexts[0].title}
            </span>
          </span>
          {todayNexts.length > 1 && (
            <span className="shrink-0 text-xs font-semibold text-sub tabular-nums" data-today-next-more>
              외 {todayNexts.length - 1}건
            </span>
          )}
          <span aria-hidden className="shrink-0 text-sm font-bold text-brand-600">
            →
          </span>
        </Link>
      )}
      {company ? (
        // 회사 공고 모음: 어느 회사 공고인지 + 가입·로그인 뒤 이 화면으로 돌아오게
        <section className="card mb-5 space-y-3 p-4">
          <div className="flex items-center gap-3">
            {/* 회사 이름 첫 글자 (문의함·내 정보와 같은 표시 — 여러 회사 중 어느 회사인지 한눈에) */}
            <CompanyMark name={company.company_name} className="size-11 rounded-full text-lg" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{company.company_name}</span>
              {/* 링크로 처음 온 근무자가 믿을 만한 회사인지 · 지금 지원할 수 있는 공고가 몇 개인지 */}
              <span className="block truncate text-sm text-sub" data-company-sub>
                {company.verified === true && <b className="font-semibold text-emerald-600">✓ 확인된 회사 · </b>}
                {/* ✏️ 정기 개선 2026-12-08 14:35: 모집 중인 공고가 없을 때 '지금 모집 없음' (짧게 · 흐린 글씨) — 360px에서 '확인된 회사 · 지금은 모집 …'으로 잘려 보이던 것
                      ('지금 모집 없음'이 무슨 뜻인지는 바로 아래 빈 칸 '새 공고가 올라오면 여기에 보여요'가 이어서 말함)
                      예전: {openCount > 0 ? `모집 중 ${openCount}개` : '지금은 모집 중인 공고가 없어요'} */}
                {openCount > 0 ? `모집 중 ${openCount}개` : <span className="text-mute" data-company-none>지금 모집 없음</span>}
              </span>
              {rating && (
                <Link href={`/community/company/${company.id}`} className="block truncate text-sm font-semibold text-amber-600" data-company-rating-badge>
                  ★ <span className="tabular-nums">{rating.avg.toFixed(1)}</span> <span className="font-normal text-mute">· 근무자 후기 {rating.count}개 →</span>
                </Link>
              )}
            </span>
            <Link href="/#jobs" className="shrink-0 text-sm font-semibold text-brand-600">
              전체 공고
            </Link>
          </div>
          {user ? (
            // ✏️ 정기 개선 2026-12-03 22:36: 오늘 끝난 행사 지원만 있어도 이 줄 ('결과 n건' · 그 회사에 바로 문의할 수 있게) — 예전: hereApproved + hereWaiting > 0
            hereApproved + hereWaiting + hereLapsed > 0 ? (
              // 이 회사에 이미 지원한 사람: 지금 어디까지 왔는지 (확정 · 확정 대기) 한 줄로 + 이 회사 담당자에게 바로 문의
              // (문의는 지원·대화가 있는 회사만 열려서, 지원한 회사에서만 보여 줌)
              <div className="flex gap-2">
                <Link href="/me" className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl bg-bg px-3.5 py-2.5 text-sm transition active:scale-[0.98]" data-company-mine>
                  <span className="min-w-0 truncate">
                    <b className="font-semibold">내 지원</b>
                    {hereApproved > 0 && (
                      <>
                        {' · '}
                        <span className="font-semibold text-emerald-600">확정 {hereApproved}건</span>
                      </>
                    )}
                    {hereWaiting > 0 && ` · 대기 ${hereWaiting}건`}
                    {/* ✏️ 정기 개선 2026-12-03 22:36: 오늘 끝난 행사라 확정되지 않은 지원 — '대기'가 아니라 '결과' (흐린 글씨 · 누르면 내 근무의 지원 결과) */}
                    {hereLapsed > 0 && (
                      <span className="text-mute" data-company-lapsed>
                        {' · '}결과 {hereLapsed}건
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 font-bold whitespace-nowrap text-brand-600">내 근무 →</span>
                </Link>
                <Link
                  href={`/me/chat?co=${company.id}`}
                  className="relative flex shrink-0 items-center gap-1 rounded-xl bg-bg px-3 text-sm font-semibold text-sub transition active:scale-[0.96]"
                  aria-label={coUnread > 0 ? `${company.company_name}에 문의 · 안 읽은 답장 ${coUnread}개` : `${company.company_name}에 문의`}
                  data-company-ask={coUnread}
                >
                  <Icon name="chat" className="text-brand-600" />
                  문의
                  {/* 담당자 답장을 아직 안 읽었으면 숫자가 톡 */}
                  {coUnread > 0 && (
                    <span aria-hidden className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 animate-pop place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white tabular-nums">
                      {coUnread > 9 ? '9+' : coUnread}
                    </span>
                  )}
                </Link>
              </div>
            ) : (
              <Link href="/me" className="btn-gray btn-sm w-full">
                {user.name}님 내 근무 보기 →
              </Link>
            )
          ) : (
            <div className="flex gap-2">
              <Link href={`/signup?type=worker&next=${encodeURIComponent(`/?co=${company.id}`)}`} className="btn-primary btn-sm flex-1">
                간편 가입
              </Link>
              <Link href={`/login?next=${encodeURIComponent(`/?co=${company.id}`)}`} className="btn-gray btn-sm flex-1">
                로그인
              </Link>
            </div>
          )}
        </section>
      ) : user ? (
        // ✏️ 정기 개선 2026-12-14 22:35: href={helloHref} — 연장 확인을 기다리고 오늘 할 일이 없으면 내 근무의 연장 확인 칸으로 바로 (예전: href="/me")
        <Link href={helloHref} className="card-link mb-5 flex items-center gap-3 px-4 py-3.5" data-hello-card>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-bold">{user.name}님, 안녕하세요</span>
            {/* ✏️ 정기 개선 2026-12-06 20:35: data-lg-wrap — 글자 크게 보기에서 '확정 3건…●'처럼 잘리지 않고 항목 단위로 두 줄까지 (보통 글자는 그대로 한 줄) */}
            <span className="block truncate text-sm text-sub" data-lg-wrap data-hello-line>
              {/* 오늘 근무가 있으면 그 상태부터 (위 오늘 카드와 맞게 · 근무 중인데 '공고를 골라 지원해 보세요'가 나오지 않게) */}
              {/* ✏️ 정기 개선 2026-12-03 22:36: 항목마다 색 점 + 점 사이 간격 ('·'는 읽어 주기·복사에만 1px로 남겨 글자는 예전과 같음 · 한 줄 그대로) */}
              {helloParts.length === 0
                ? '함께하고 싶은 공고를 골라 지원해 보세요'
                : helloParts.map((p, i) => (
                    <span key={p.key} className={`whitespace-nowrap${i > 0 ? ' ml-2.5' : ''}`} data-hello-part={p.key}>
                      {i > 0 && <span className="inline-block size-px -mr-px overflow-hidden whitespace-pre"> · </span>}
                      <span aria-hidden className="relative mr-1 inline-flex size-1.5 -translate-y-px align-middle">
                        {p.live && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:hidden" data-hello-live />}
                        {/* ✏️ 정기 개선 2026-12-23 07:35: pop 항목(역할 제안)은 점이 0.25초 톡 (움직임 줄이기면 없음) · 예전: className={`relative inline-flex size-1.5 rounded-full ${p.dot}`} */}
                        <span className={`relative inline-flex size-1.5 rounded-full ${p.dot}${p.pop ? ' animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none' : ''}`} />
                      </span>
                      {p.text}
                    </span>
                  ))}
            </span>
          </span>
          <span className="shrink-0 text-sm font-bold text-brand-600">내 근무 →</span>
        </Link>
      ) : (
        // 로그인 전: 짧은 소개 (인사이트: 비회원은 거의 홈에서 바로 나감 → 공고가 첫 화면에 더 많이 보이게 줄임 · 가입 안내는 목록 끝에)
        <section
          data-home-intro
          className="relative mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-brand-700 px-5 py-4 text-white"
        >
          <span aria-hidden className="pointer-events-none absolute -top-12 -right-10 size-36 animate-float rounded-full bg-white/10" />
          <div className="relative">
            <h1 className="text-xl leading-snug font-extrabold text-balance">
              행사 단기 알바,
              <br />
              지원부터 정산까지 한&nbsp;번에
            </h1>
            <div className="mt-2.5 flex items-center gap-3">
              {/* 두 줄로 딱 나눔 (좁은 화면에서 '계약서·'처럼 어색하게 끊기지 않게) */}
              <p className="min-w-0 flex-1 text-[13px] leading-snug text-white/85">
                <span className="block whitespace-nowrap">1분이면 가입 끝</span>
                <span className="block whitespace-nowrap">출퇴근·급여도 앱 하나로</span>
              </p>
              <Link href="/signup?type=worker" className="btn btn-sm shrink-0 bg-white text-brand-700" data-track="홈 간편 가입(위)">
                간편 가입
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ✏️ 정기 개선 2026-12-21 01:35 (새로 추가): 제목 줄 오른쪽에 정렬 '날짜순 · 💰 일당순' (고를 게 있을 때만)
          제목 앞에 오른쪽으로 띄워 두어서 같은 줄에 보임 — 아래 제목(h2#jobs)과 그 뒤 목록의 순서·모양은 예전 그대로 */}
      {jobs.length > 0 && showSort && <JobSort on={sort} dateHref={filterHref(when, avail, good, known, area, null)} payHref={filterHref(when, avail, good, known, area, 'pay')} />}
      <h2 id="jobs" className="section-title scroll-mt-20">
        {/* 더 있으면 '50+' (지금 보이는 것만 센 수라서) */}
        모집 중인 알바 {live.length > 0 && <span className="text-brand-600">{live.length}{hasMore && '+'}</span>}
      </h2>
      {jobs.length > 0 && (
        // ✏️ 정기 개선 2026-12-31 23:35: 줄을 ChipRowMore로 감쌈 — 360px에서 오른쪽 밖에 가려진 칩 수를 끝에 '+n ›'로 알려 주고 누르면 옆으로 밀림 (출퇴근 탭 할 일 줄과 같은 부품)
        //   줄 모양·칩·순서·data-chip-row 그대로 · 다 들어가면 아무것도 안 보임 (예전: <div className="fade-x -mt-1 mb-3 flex gap-1.5 overflow-x-auto pb-1" data-chip-row>)
        <ChipRowMore className="fade-x -mt-1 mb-3 flex gap-1.5 overflow-x-auto pb-1" rowData="data-chip-row">
          {/* 오른쪽 끝에 켜진 거르기가 줄 밖에 숨어 있으면 보이게 (링크로 켠 채 들어오거나 새로 고쳤을 때) */}
          {lastOn && <KeepChipInView on={lastOn} />}
          {(
            [
              [null, '전체'],
              ['soon', '오늘·내일'],
              ['weekend', '이번 주말'],
              ['week', '7일 안'],
            ] as const
          ).map(([w, label]) => (
            <Link
              key={label}
              href={filterHref(w, avail)}
              scroll={false}
              aria-pressed={when === w}
              data-chip-on={w && lastOn === w ? '' : undefined}
              data-track={`홈 거르기: ${label}`}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition active:scale-95 ${
                when === w ? 'bg-ink text-white' : 'bg-white text-sub ring-1 ring-line'
              }`}
            >
              {label}
            </Link>
          ))}
          <Link
            href={filterHref(when, !avail)}
            scroll={false}
            aria-pressed={avail}
            data-chip-on={lastOn === 'avail' ? '' : undefined}
            data-track="홈 거르기: 지원 가능만"
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition active:scale-95 ${
              avail ? 'bg-brand-600 text-white' : 'bg-white text-sub ring-1 ring-line'
            }`}
          >
            {avail ? '✓ ' : ''}지원 가능만
          </Link>
          {/* 근무자 후기가 좋은 회사만 (후기 있는 회사가 있을 때) */}
          {user && (good || Object.values(ratings).some((r) => r.avg >= 4)) && (
            <Link
              href={filterHref(when, avail, !good)}
              scroll={false}
              data-good-filter
              aria-pressed={good}
              data-chip-on={lastOn === 'good' ? '' : undefined}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition active:scale-95 ${
                good ? 'bg-amber-500 text-white' : 'bg-white text-sub ring-1 ring-line'
              }`}
            >
              {good ? '✓ ' : '⭐ '}후기 좋은 곳
            </Link>
          )}
          {/* 전에 일했던 회사 공고만 (그 회사 공고가 지금 목록에 있을 때 · 회원) */}
          {!company && (known || jobs.some((j) => workedCos.has(j.company_id))) && (
            <Link
              href={filterHref(when, avail, good, !known)}
              scroll={false}
              data-known-filter
              aria-pressed={known}
              data-chip-on={lastOn === 'known' ? '' : undefined}
              data-track="홈 거르기: 일했던 회사"
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition active:scale-95 ${
                known ? 'bg-emerald-600 text-white' : 'bg-white text-sub ring-1 ring-line'
              }`}
            >
              {known ? '✓ ' : '🏢 '}일했던 회사
            </Link>
          )}
        </ChipRowMore>
      )}
      {/* ✏️ 정기 개선 2026-12-20 21:35 — 새로 추가: 지역 칩 줄 (📍 서울 5 · 경기 3 …) — 공고 주소의 시·도로 거르기
          지역이 2곳 이상일 때만 · 다른 거르기는 그대로 두고 셈 · 고른 칩을 다시 누르면 풀림 · 고른 칩만 톡 0.25초 (움직임 줄이기면 끔)
          작은 칩 한 줄 (360px에서 넘치면 옆으로 넘김 · 고른 칩이 밖에 숨으면 가운데로) */}
      {jobs.length > 0 && showAreas && (
        <div className="fade-x -mt-2 mb-3 flex items-center gap-1.5 overflow-x-auto pb-1" data-area-row>
          {area && <KeepChipInView on={area} />}
          <span aria-hidden className="shrink-0 text-xs text-mute">
            📍
          </span>
          {areaRows.map(([a, n]) => {
            const on = area === a
            return (
              <Link
                key={a}
                href={filterHref(when, avail, good, known, on ? null : a)}
                scroll={false}
                aria-pressed={on}
                aria-label={`${a} 공고 ${n}개${on ? ' · 고름 (다시 누르면 풀림)' : ''}`}
                data-area-chip={a}
                data-chip-on={on ? '' : undefined}
                data-track={`홈 거르기: 지역 ${a}`}
                className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold transition active:scale-95 ${
                  on ? 'animate-pop bg-brand-50 text-brand-700 ring-1 ring-brand-300 motion-reduce:animate-none' : 'bg-white text-sub ring-1 ring-line'
                }`}
              >
                {on ? '✓ ' : ''}
                {a} <span className={`tabular-nums ${on ? 'text-brand-600' : n === 0 ? 'text-mute/60' : 'text-mute'}`}>{n}</span>
              </Link>
            )
          })}
        </div>
      )}
      {/* ✏️ 정기 개선 2026-12-25 16:35 — 새로 추가: '일 특징' 칩 줄 (🙂 처음도 OK 4 · 💪 힘쓰는 일 2 …) — 공고에 적힌 특징으로 거르기
          지역 칩과 같은 모양·규칙: 다른 거르기·지역은 그대로 두고 셈 · 고른 칩을 다시 누르면 풀림 · 고른 칩만 톡 0.25초 (움직임 줄이기면 끔)
          작은 칩 한 줄 (360px에서 넘치면 옆으로 넘김 · 고른 칩이 밖에 숨으면 가운데로) · 고르면 카드에서도 그 특징 칩이 맨 앞에 진하게 */}
      {jobs.length > 0 && showTraits && (
        <div className="fade-x -mt-2 mb-3 flex items-center gap-1.5 overflow-x-auto pb-1" role="group" aria-label="일 특징으로 거르기" data-trait-row>
          {trait && <KeepChipInView on={trait} />}
          {traitRows.map(([k, n]) => {
            const t = TRAITS.find((x) => x.key === k)!
            const on = trait === k
            return (
              <Link
                key={k}
                href={filterHref(when, avail, good, known, area, sort, on ? null : k)}
                scroll={false}
                aria-pressed={on}
                aria-label={`${t.label} 공고 ${n}개${on ? ' · 고름 (다시 누르면 풀림)' : ''}`}
                title={t.hint}
                data-trait-chip={k}
                data-chip-on={on ? '' : undefined}
                data-track={`홈 거르기: 특징 ${t.label}`}
                className={`inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold transition active:scale-95 ${
                  on ? 'animate-pop bg-brand-50 text-brand-700 ring-1 ring-brand-300 [animation-duration:250ms] motion-reduce:animate-none' : 'bg-white text-sub ring-1 ring-line'
                }`}
              >
                <span aria-hidden>{on ? '✓' : t.emoji}</span>
                {t.label} <span className={`tabular-nums ${on ? 'text-brand-600' : n === 0 ? 'text-mute/60' : 'text-mute'}`}>{n}</span>
              </Link>
            )
          })}
        </div>
      )}
      {/* 거르기를 켜면 몇 개가 남았는지 바로 */}
      {/* ✏️ 정기 개선 2026-12-20 21:35: 지역(area)도 거르기로 셈 (예전: (when || avail || good || known) · key에 area 없음) */}
      {/* ✏️ 정기 개선 2026-12-25 16:35: 일 특징(trait)도 거르기로 셈 (예전: (when || avail || good || known || area) · key 끝에 trait 없음) */}
      {jobs.length > 0 && (when || avail || good || known || area || trait) && listed.length > 0 && (
        <p key={`${when}-${avail}-${good}-${known}-${area}-${trait}`} className="-mt-1 mb-2 flex animate-pop items-center justify-between gap-2 text-sm text-sub" data-filter-count>
          <span>
            조건에 맞는 공고 <b className="text-brand-700 tabular-nums">{listed.length}{hasMore && '+'}</b>개
          </span>
          {/* 거르기를 여러 개 켰을 때 한 번에 처음으로 (칩을 하나씩 다시 누르지 않게) */}
          {/* ✏️ 정기 개선 2026-12-20 21:35: 지역도 세고, 모두 풀기면 지역도 풂 (예전: [when, avail, good, known] · filterHref(null, false, false, false)) */}
          {/* ✏️ 정기 개선 2026-12-25 16:35: 특징도 세고, 모두 풀기면 특징도 풂 (예전: [when, avail, good, known, area] · filterHref(null, false, false, false, null)) */}
          {[when, avail, good, known, area, trait].filter(Boolean).length > 1 && (
            <Link href={filterHref(null, false, false, false, null, sort, null)} scroll={false} className="tap shrink-0 text-xs font-semibold text-mute" data-filter-clear data-track="홈 거르기: 모두 풀기">
              모두 풀기 ✕
            </Link>
          )}
        </p>
      )}
      {/* ✏️ 정기 개선 2026-12-11 00:35 — 새로 추가: '지원 가능만'에서 내 확정 근무와 시간이 겹쳐 뺀 공고 수 (왜 줄었는지 바로 · '전체 보기'면 '시간 겹침' 표시와 함께 다시 보임)
          한 줄 · 위에서 살짝 내려옴 0.2초 (움직임 줄이기면 끔) */}
      {jobs.length > 0 && clashOut > 0 && (
        <p
          key={`clash-${when}-${good}-${known}-${clashOut}`}
          className="-mt-1 mb-2 flex animate-[slide-down_0.2s_ease-out_both] items-center justify-between gap-2 text-xs text-amber-700 motion-reduce:animate-none"
          data-filter-clash={clashOut}
        >
          <span className="min-w-0">
            내 확정 근무와 겹치는 <b className="tabular-nums">{clashOut}</b>개는 뺐어요
          </span>
          <Link href={filterHref(when, false)} scroll={false} className="tap shrink-0 font-semibold text-amber-800" data-filter-clash-all data-track="홈 거르기: 겹친 공고도 보기">
            전체 보기 ›
          </Link>
        </p>
      )}
      {jobs.length === 0 ? (
        <div className="space-y-3" data-home-nojobs>
          {/* 회사 공고 모음에서는 위 카드가 이미 '지금 모집 없음'이라고 말함 → 여기서는 다음에 어떻게 되는지 (✏️ 정기 개선 2026-12-08 14:35 · 예전 주석: 위 카드가 이미 '지금은 모집 중인 공고가 없어요'라고 말함) */}
          <Empty icon="🔍" sticker="wait" title={company ? '새 공고가 올라오면 여기에 보여요' : '지금은 모집 중인 공고가 없어요'}>
            {company ? (
              <Link href="/#jobs" className="font-semibold text-brand-600">
                다른 회사 공고 보기 →
              </Link>
            ) : (
              '새 공고가 올라오면 단톡방으로 알려 드릴게요.'
            )}
          </Empty>
          {/* 이용 기록: 공고가 없는 날 홈에서 그대로 나가는 사람이 많음 → 알림을 안 켠 회원에게는 바로 켜는 카드 (켰으면 안 보임) */}
          {user && <PushToggle publicKey={pushPublicKey()} variant="card" reason="모집·확정을 바로 알려요" />}
        </div>
      ) : listed.length === 0 ? (
        <Empty icon="🗓️" title="조건에 맞는 공고가 없어요">
          {loosen.length > 0 ? (
            // 조건을 하나 풀면 있는 곳으로 바로 (몇 개인지 함께)
            <span className="mt-1 flex flex-wrap justify-center gap-2" data-loosen>
              {loosen.map((l, i) => (
                <Link
                  key={l.label}
                  href={l.href}
                  scroll={false}
                  className="chip-primary animate-pop whitespace-nowrap tabular-nums"
                  style={{ animationDelay: `${i * 80}ms` }}
                  data-track={`홈 빈 결과: ${l.label}`}
                >
                  {l.label} · {l.n}개 →
                </Link>
              ))}
            </span>
          ) : (
            <Link href={company ? `/?co=${company.id}#jobs` : '/#jobs'} className="font-semibold text-brand-600">
              전체 공고 보기 →
            </Link>
          )}
        </Empty>
      ) : (
        <>
          {/* ✏️ 정기 개선 2026-12-28 08:35 — 새로 추가: '공고 찾기' 칸 (공고가 6개 이상일 때만 · 화면에 있는 카드를 글자·초성으로 바로 줄임 · 서버에서 새로 읽지 않음) */}
          {live.length + done.length >= 6 && (
            <JobFind sig={`${live.length}.${done.length}.${sort ?? 'date'}.${when ?? ''}.${avail}.${good}.${known}.${area ?? ''}.${trait ?? ''}`} more={hasMore} co={!!company} />
          )}
          {/* ✏️ 정기 개선 2026-12-30 15:35 — 새로 추가: '♥ 관심 공고 n' 칩 (공고 화면에서 ♥로 담은 공고가 있을 때만 · 누르면 담은 카드만 · 화면에 있는 카드만 거름) */}
          <SavedJobsFilter sig={`${live.length}.${done.length}.${sort ?? 'date'}.${when ?? ''}.${avail}.${good}.${known}.${area ?? ''}.${trait ?? ''}`} co={company?.id ?? null} />
          {/* 지난번에 본 뒤로 새로 올라온 모집 중 공고 (이 휴대폰 기준) */}
          <NewJobsChip createdAts={jobs.filter((j) => j.status === 'open').map((j) => j.created_at)} />
          {/* 지원할 수 있는 공고가 없고 끝난 공고만 남음 (회사 공고 모음은 위 카드가 이미 '모집 중인 공고가 없어요'라고 말함) */}
          {live.length === 0 && !company && (
            <div className="space-y-2">
              {/* ✏️ 정기 개선 2026-12-25 10:35: 앞에 달력 아이콘 동그라미 + 0.25초 올라옴 (움직임 줄이기면 없음) — 글은 그대로
                  예전: <p className="rounded-2xl bg-white px-4 py-3 text-sm text-sub ring-1 ring-line" data-no-live>지금 지원할 수 있는 공고가 없어요</p> */}
              <p
                className="flex animate-[rise_0.25s_ease-out_both] items-center gap-2.5 rounded-2xl bg-white px-4 py-3 text-sm text-sub ring-1 ring-line motion-reduce:animate-none"
                data-no-live
              >
                <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-bg text-mute" data-no-live-icon>
                  <Icon name="calendar" />
                </span>
                지금 지원할 수 있는 공고가 없어요
              </p>
              {/* 오늘 공고가 모두 끝났을 때도 (공고가 아예 없을 때처럼) 알림을 안 켠 회원에게 바로 켜는 카드 — 그냥 나가지 않게 (켰으면 안 보임) */}
              {user && <PushToggle publicKey={pushPublicKey()} variant="card" reason="모집·확정을 바로 알려요" />}
            </div>
          )}
          {/* ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: 회사 담당자가 나에게 '📣 새 모집'으로 알려 준 공고가 목록에 있으면 한 줄 (누르면 그 첫 카드로 내려가 잠깐 테두리 · 0.25초 올라옴 · 움직임 줄이기면 없음) */}
          {inviteAnchor && (
            <a
              href={`#${inviteAnchor}`}
              className="mb-1 flex animate-[rise_0.25s_ease-out_both] items-center gap-2 rounded-2xl bg-brand-50 px-3.5 py-2.5 text-sm text-ink ring-1 ring-brand-100 transition active:scale-[0.98] motion-reduce:animate-none"
              data-invited-row
            >
              <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-white text-base ring-1 ring-brand-100">
                📣
              </span>
              <span className="min-w-0 flex-1 truncate">
                <b>나에게 온 모집 {invitedLive.length}개</b>
                <span className="text-sub">{invitedCos >= 2 ? ` · 회사 ${invitedCos}곳` : ' · 담당자가 알려 줬어요'}</span>
              </span>
              <span className="shrink-0 text-[13px] font-bold text-brand-600">보기 ↓</span>
            </a>
          )}
          {/* ✏️ 정기 개선 2026-12-21 01:35 (새로 추가): 일당순일 때 한 줄 안내 (금액을 모르는 공고 수 · 더 있으면 '불러온 공고 중'으로 — 360px에서 한 줄) */}
          {sort === 'pay' && live.length > 0 && (
            <p key={`sort-${payUnknown}-${hasMore}`} className="-mt-1 mb-2 animate-[slide-down_0.2s_ease-out_both] truncate text-xs text-sub motion-reduce:animate-none" data-sort-note>
              {hasMore ? '불러온 공고 중 금액이 큰 순이에요' : '하루 금액이 큰 순서예요'}
              {payUnknown > 0 && <> · 금액 모름 <b className="tabular-nums">{payUnknown}</b>개는 뒤에</>}
            </p>
          )}
          {/* ✏️ 정기 개선 2026-12-21 01:35: key(정렬) 추가 — 정렬을 바꾸면 카드가 새 순서로 차례차례 올라옴 (rise · 동작 줄이기면 끔) · 예전: key 없음 */}
          {/* ✏️ 정기 개선 2026-12-28 08:35: data-job-list 더함 ('공고 찾기'가 거를 카드 묶음 표시 · 모양은 그대로) — 예전: <div key={sort ?? 'date'} className="stagger space-y-3"> */}
          <div key={sort ?? 'date'} className="stagger space-y-3" data-job-list>
            {live.map(jobCard)}
          </div>
          {hasMore && <MoreJobs href={moreHref} />}
          {/* 오늘 근무가 끝난 공고: 맨 아래 한 줄 제목 아래로 · 살짝 흐리게 (지원 버튼이 없는 공고라 눈에 덜 띄게) */}
          {done.length > 0 && (
            <section className="mt-5 space-y-3" data-done-today>
              <h3 className="flex items-center gap-2 text-xs font-semibold whitespace-nowrap text-mute" data-done-today-head>
                <span className="h-px flex-1 bg-line" aria-hidden />
                오늘 근무가 끝난 공고 {done.length}
                <span className="h-px flex-1 bg-line" aria-hidden />
              </h3>
              {/* ✏️ 정기 개선 2026-12-28 08:35: data-job-list 더함 ('공고 찾기'가 거를 카드 묶음 · 모양은 그대로) — 예전: <div className="space-y-3 opacity-80 transition-opacity duration-200 hover:opacity-100"> */}
              <div className="space-y-3 opacity-80 transition-opacity duration-200 hover:opacity-100" data-job-list>
                {done.map(jobCard)}
              </div>
            </section>
          )}
        </>
      )}

      {/* 로그인 전: 목록을 다 본 자리(비회원이 보통 여기까지 내려 보고 나감)에 가입 안내 · 전문가·회사 안내 */}
      {!user && (
        <section data-home-join className="mt-6 space-y-3 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-line">
          <div>
            {/* 공고가 없는 날엔 '마음에 드는 공고가 있나요?'가 맞지 않음 → 미리 가입해 둘 이유를 말함 */}
            <p className="font-bold" data-join-title>
              {noLive ? '미리 가입해 두세요' : '마음에 드는 공고가 있나요?'}
            </p>
            <p className="mt-0.5 text-sm text-sub">
              {noLive ? '새 공고가 올라오면 바로 지원할 수 있어요. 이렇게 진행돼요.' : '가입은 1분이면 끝나요. 지원 뒤 확정되면 이렇게 진행돼요.'}
            </p>
          </div>
          <ol className="grid grid-cols-3 gap-1.5 text-center text-xs font-semibold text-sub" data-home-steps>
            {['공고 보고 지원', '앱에서 계약서 서명', '출퇴근 누르면 급여 정산'].map((t, i) => (
              <li key={t} className="flex flex-col items-center gap-1 rounded-2xl bg-bg px-1.5 py-2.5">
                <span aria-hidden className="grid size-6 place-items-center rounded-full bg-brand-600 text-[11px] font-extrabold text-white tabular-nums">
                  {i + 1}
                </span>
                <span className="leading-snug text-balance">{t}</span>
              </li>
            ))}
          </ol>
          <div className="flex gap-2">
            <Link
              href={`/signup?type=worker${company ? `&next=${encodeURIComponent(`/?co=${company.id}`)}` : ''}`}
              className="btn-primary flex-1"
              data-track="홈 1분 가입하기(아래)"
            >
              1분 가입하기
            </Link>
            <Link href={`/login${company ? `?next=${encodeURIComponent(`/?co=${company.id}`)}` : ''}`} className="btn-gray shrink-0" data-track="홈 로그인(아래)">
              로그인
            </Link>
          </div>
          {!company && (
            <div className="space-y-1 border-t border-line pt-3 text-sm font-semibold text-sub">
              <Link href="/pro" className="flex items-center gap-1.5 hover:text-ink" data-track="홈 전문가 안내">
                🎛️ 음향·조명·영상 전문가나 외주 업체이신가요? →
              </Link>
              <Link href="/start" className="flex items-center gap-1.5 hover:text-ink" data-track="홈 회사로 시작하기">
                🏢 사람을 뽑는 회사인가요? 회사로 시작하기 →
              </Link>
            </div>
          )}
        </section>
      )}
    </>
  )
}
