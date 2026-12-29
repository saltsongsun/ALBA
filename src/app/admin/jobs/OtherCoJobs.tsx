// ✏️ 정기 개선 2026-12-20 04:35 — 새 파일: 공고 목록 '내 다른 회사 · 행사' (오늘·내일)
//   여러 회사를 맡은 관리자가 회사를 하나씩 바꿔 보지 않아도, 다른 회사의 오늘·내일 행사가 어떻게 돌아가는지 한 화면에서
//   - 내가 대표·관리자로 있는 다른 회사만 (지금 보는 회사 · 최고 관리자 권한으로만 보이는 회사는 뺌 · 정산·주휴 '내 다른 회사' 카드와 같은 기준)
//   - 모집 중·모집 마감 공고만 (임시저장·취소·종료 뺌) · 오늘 근무가 끝났고 근무 중인 사람도 없으면 뺌 (여러 날이면 내일로)
//   - 숫자만: 확정 인원(그날 근무하기로 한 사람 · 근무 가능한 날 반영) · 지금 근무 중 인원 · 모집 인원 — 근무자 이름·번호는 안 보여 줌
//   - 줄을 누르면 그 회사로 바꾸고 그 공고를 바로 엶 (오늘은 출퇴근 탭 · switchCompany가 내 회사인지·그 회사 공고인지 다시 확인)
//   - 다른 회사에 오늘·내일 행사가 없으면 칸 자체를 안 띄움 · 못 읽으면 조용히 안 띄움 · 읽기만 (저장·확정·출퇴근 규칙은 그대로)
//   - 카드 0.25초 올라옴 · '오늘' 칩 0.25초 톡 · 근무 중 점 깜빡임 · 근무 중인 행사는 시간 막대 · 움직임 줄이기면 모두 없음
// ✏️ 정기 개선 2026-12-29 21:35: '행사 끝날 때까지' 공고 — 예정 끝 시각이 지났어도 3시간 안이고 담당자가 아직 '근무 종료 확인'을 안 보냈으면
//   주황 'HH:MM 끝 · 근무 중 n명' 대신 초록 '근무 중 n명' (근무 중 줄과 같이 위로) + 좁은 막대도 '끝날 때까지' 모양(화면 읽기 글 '예정 HH:MM 지남') — 관리자 홈·문의함과 같은 기준(endOpenCalmOf · 그 회사 문의함만)
//   버튼을 보냈거나 3시간이 넘었거나 기록을 못 읽으면 예전처럼 주황 줄 · 끝 시각 글자도 '예정 HH:MM 지남' (끝날 때까지 공고만)
import { switchCompany } from '@/app/actions/company'
import CompanyMark, { companyParts } from '@/components/CompanyMark'
import DayTrack from '@/components/DayTrack'
import { breakAt } from '@/lib/breakAt' // ✏️ 정기 개선 2026-12-24 00:35 (새로 더함)
import type { JobCondition } from '@/lib/types' // ✏️ 정기 개선 2026-12-24 00:35 (새로 더함)
import Icon from '@/components/Icon'
import { SubmitButton } from '@/components/ui'
import { allByIds, db } from '@/lib/db'
import { headcountTbd } from '@/lib/jobFields'
import { scheduledEnd } from '@/lib/pay'
import type { AdminUser } from '@/lib/session'
import { hhmm, kstAt } from '@/lib/time'
import { dayStart } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)
import { jobDay } from '@/lib/pay' // ✏️ 정기 개선 2026-12-26 20:35: 시작·끝 글자도 그날 시간 (새로 추가)
import type { DayTimes } from '@/lib/types' // ✏️ 정기 개선 2026-12-26 20:35 (새로 추가)
import { isEndOpen } from '@/lib/endOpen' // ✏️ 정기 개선 2026-12-29 21:35 (새로 추가): '행사 끝날 때까지' 공고인지
import { endOpenCalmOf } from '@/lib/data' // ✏️ 정기 개선 2026-12-29 21:35 (새로 추가): 관리자 홈과 같은 '아직 조용히 둘 기록' 기준

const SHOW = 5
const ORDER = { live: 0, before: 1, over: 2, tomorrow: 3 } as const

type Row = {
  id: string
  company_id: string
  title: string
  status: string
  start_date: string
  end_date: string | null
  start_time: string
  end_time: string
  headcount: number
  hidden_fields: string[] | null
  /** ✏️ 정기 개선 2026-12-24 00:35 (새로 더함): 공고에 적힌 휴게 시간 (막대 위 쉬는 시간 칸 · 글 그대로) */
  conditions?: JobCondition[] | null
  /** ✏️ 정기 개선 2026-12-26 20:35 (새로 더함): 날짜마다 다른 시간 (이미 읽고 있던 칸 · 글자도 그날 시간으로 보이게 타입에 적음) */
  day_times?: DayTimes | null
}

export default async function OtherCoJobs({ admin, today, tomorrow }: { admin: AdminUser; today: string; tomorrow: string }) {
  const mine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').slice(0, 8)
  if (!mine.length) return null
  const ids = mine.map((c) => c.id)
  const now = Date.now()
  let jobs: Row[] = []
  let apps: { job_id: string; company_id: string; available_dates: string[] | null }[] = []
  // ✏️ 정기 개선 2026-12-29 21:35: user_id·clock_in·sched_start·sched_end도 받음 ('행사 끝날 때까지' 공고의 사람별 예정 끝 · 버튼 받은 뒤인지) — 예전: { job_id, company_id, work_date }
  let live: { job_id: string; company_id: string; work_date: string; user_id: string; clock_in: string | null; sched_start: string | null; sched_end: string | null }[] = []
  try {
    const r = await db()
      .from('jobs')
      // ✏️ 정기 개선 2026-12-24 00:35: 끝에 conditions (휴게 시간 칸용) — 예전: '…, headcount, hidden_fields'
      // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음 (main과 합치면서 두 칸 모두)
      .select('id, company_id, title, status, start_date, end_date, start_time, end_time, day_times, headcount, hidden_fields, conditions')
      .in('company_id', ids)
      .in('status', ['open', 'closed'])
      .gte('end_date', today)
      .lte('start_date', tomorrow)
      .order('start_date')
      .limit(60)
    if (r.error) return null
    // 한 번 더 확인 (내 다른 회사 공고 · 모집 중·마감 · 오늘이나 내일에 걸친 공고만)
    jobs = ((r.data ?? []) as Row[]).filter(
      (j) => ids.includes(j.company_id) && (j.status === 'open' || j.status === 'closed') && j.start_date <= tomorrow && (j.end_date || j.start_date) >= today,
    )
    if (!jobs.length) return null
    const jobIds = jobs.map((j) => j.id)
    ;[apps, live] = await Promise.all([
      allByIds<{ job_id: string; company_id: string; available_dates: string[] | null }>(jobIds, (part, a, b) =>
        db().from('applications').select('job_id, company_id, available_dates').in('job_id', part).in('company_id', ids).eq('status', 'approved').range(a, b),
      ),
      // ✏️ 정기 개선 2026-12-29 21:35: 고르는 칸에 user_id, clock_in, sched_start, sched_end 더함 (예전: 'job_id, company_id, work_date') — 조건(이 회사들 · 종료 안 누른 기록)은 그대로
      allByIds<{ job_id: string; company_id: string; work_date: string; user_id: string; clock_in: string | null; sched_start: string | null; sched_end: string | null }>(jobIds, (part, a, b) =>
        db().from('attendance').select('job_id, company_id, work_date, user_id, clock_in, sched_start, sched_end').in('job_id', part).in('company_id', ids).is('clock_out', null).range(a, b),
      ),
    ])
  } catch {
    return null
  }
  const coOf = new Map(jobs.map((j) => [j.id, j.company_id]))
  // ✏️ 정기 개선 2026-12-29 21:35 (새로 추가): '행사 끝날 때까지' 공고 중 오늘 예정 끝이 지났고 아직 근무 중인 사람이 있는 공고만 — 회사마다 따로 그 회사 문의함에서 버튼 기록을 읽음
  //   (그런 공고가 없으면 아무것도 안 읽음 · 못 읽으면 그 회사는 예전처럼 주황 줄)
  const calmBy = new Map<string, (a: (typeof live)[number]) => boolean>()
  try {
    const eoJobs = jobs.filter(
      (j) =>
        isEndOpen(j) &&
        j.start_date <= today &&
        (j.end_date || j.start_date) >= today &&
        now >= scheduledEnd(j, today).getTime() &&
        live.some((a) => a.job_id === j.id && a.company_id === j.company_id && a.work_date === today),
    )
    const cos = [...new Set(eoJobs.map((j) => j.company_id))]
    const fns = await Promise.all(
      cos.map((c) => endOpenCalmOf(c, new Map(eoJobs.filter((j) => j.company_id === c).map((j) => [j.id, j] as [string, Row])), today, now).catch(() => () => false)),
    )
    cos.forEach((c, i) => calmBy.set(c, fns[i]))
  } catch {
    // 못 읽으면 모두 예전처럼
  }
  const rows = jobs
    .map((j) => {
      const end = j.end_date || j.start_date
      const runsToday = j.start_date <= today && end >= today
      // 지금 근무 중 (근무 시작을 눌렀고 종료를 안 누른 사람 · 그 공고 회사 기록만 · 오늘 날짜)
      const working = live.filter((a) => a.job_id === j.id && a.company_id === j.company_id && a.work_date === today).length
      const todayOver = runsToday && now >= scheduledEnd(j, today).getTime()
      // 오늘 근무가 끝났고 근무 중인 사람도 없으면: 내일도 있으면 내일 줄로, 아니면 뺌
      const day = runsToday && !(todayOver && working === 0) ? today : j.start_date <= tomorrow && end >= tomorrow ? tomorrow : null
      if (!day) return null
      // 그날 근무하기로 한 확정 인원 (근무 가능한 날을 고르지 않았으면 모든 날)
      const crew = apps.filter((a) => a.job_id === j.id && coOf.get(a.job_id) === a.company_id && (a.available_dates ?? [day]).includes(day)).length
      const startAt = dayStart(j, day) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (예전: kstAt(day, j.start_time))
      const endAt = scheduledEnd(j, day)
      // ✏️ 정기 개선 2026-12-29 21:35: const → let ('행사 끝날 때까지' 공고는 아래에서 'live'로 바꿀 수 있게 · 계산은 그대로)
      let state: keyof typeof ORDER = day === tomorrow ? 'tomorrow' : now >= endAt.getTime() ? 'over' : now >= startAt.getTime() ? 'live' : 'before'
      // ✏️ 정기 개선 2026-12-29 21:35 (새로 추가): 끝났어도 근무 중인 사람이 모두 '아직 조용히 둘 기록'이면 (예정 끝 + 3시간 안 · 버튼 안 받음) 근무 중 줄로
      const calmFn = state === 'over' && day === today && working > 0 ? calmBy.get(j.company_id) : undefined
      const calm =
        !!calmFn &&
        live.filter((a) => a.job_id === j.id && a.company_id === j.company_id && a.work_date === today && calmFn(a)).length === working
      if (calm) state = 'live'
      const name = mine.find((c) => c.id === j.company_id)?.name ?? ''
      // ✏️ 정기 개선 2026-12-24 00:35: brk (휴게 시간 칸 · 오늘만) 더함 — 예전: { j, day, crew, working, startAt, endAt, state, name, tbd }
      const brk = day === today ? breakAt(j.conditions, day, startAt, endAt) : null
      // ✏️ 정기 개선 2026-12-29 21:35: calm 더함 — 예전: { j, day, crew, working, startAt, endAt, state, name, tbd: headcountTbd(j), brk }
      return { j, day, crew, working, startAt, endAt, state, name, tbd: headcountTbd(j), brk, calm }
    })
    .filter((r): r is NonNullable<typeof r> => !!r)
    // 오늘 먼저 (근무 중 → 시작 전 → 끝남) → 내일 → 시작 시각 → 짧은 회사 이름 가나다
    .sort(
      (a, b) =>
        ORDER[a.state] - ORDER[b.state] || a.startAt.getTime() - b.startAt.getTime() || companyParts(a.name).core.localeCompare(companyParts(b.name).core, 'ko'),
    )
  if (!rows.length) return null
  const shown = rows.slice(0, SHOW)
  const nToday = rows.filter((r) => r.day === today).length
  const nTomorrow = rows.length - nToday
  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
  return (
    <section className="card animate-[rise_0.25s_var(--ease-spring)_both] space-y-1 motion-reduce:animate-none" aria-labelledby="other-jobs-h" data-other-jobs>
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="other-jobs-h" className="min-w-0 truncate font-bold">
          <Icon name="building" /> 내 다른 회사 · 행사
        </h2>
        <span className="shrink-0 text-xs text-sub tabular-nums" data-other-jobs-sum>
          <span className={nToday > 0 ? '' : 'text-mute'}>
            오늘 <b className={nToday > 0 ? 'text-emerald-700' : ''}>{nToday}</b>
          </span>
          {' · '}
          <span className={nTomorrow > 0 ? '' : 'text-mute'}>
            내일 <b className={nTomorrow > 0 ? 'text-ink' : ''}>{nTomorrow}</b>
          </span>
        </span>
      </div>
      <ul className="-mx-2 divide-y divide-line">
        {shown.map((r) => {
          const p = companyParts(r.name)
          const short = r.tbd || r.j.headcount <= 0 ? 0 : Math.max(0, r.j.headcount - r.crew)
          return (
            // ✏️ 정기 개선 2026-12-29 21:35: data-other-jobs-calm 더함 ('행사 끝날 때까지' 공고가 예정 끝 뒤에도 근무 중 줄일 때만) — 예전: data-other-jobs-row만
            <li key={r.j.id} data-other-jobs-row={r.state} data-other-jobs-calm={r.calm ? '' : undefined}>
              <form action={switchCompany}>
                <input type="hidden" name="company" value={r.j.company_id} />
                <input type="hidden" name="open" value={r.day === today ? `/admin/jobs/${r.j.id}?tab=att&date=${r.day}` : `/admin/jobs/${r.j.id}`} />
                <input type="hidden" name="back" value="/admin/jobs" />
                <SubmitButton
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors duration-150 active:bg-bg"
                  pendingText="그 회사 공고로 바꾸는 중…"
                  track="다른 회사 행사 열기"
                >
                  <CompanyMark name={r.name} className="size-8 rounded-lg text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold" title={r.j.title}>
                      {r.j.title}
                    </span>
                    <span className="flex min-w-0 items-baseline gap-1 text-xs text-sub" data-other-jobs-sub>
                      <span className="min-w-0 truncate font-semibold text-ink" title={r.name}>
                        {p.pre && <span className={legal}>{p.pre}</span>}
                        {p.core}
                        {p.post && <span className={legal}>{p.post}</span>}
                      </span>
                      <span className="shrink-0">·</span>
                      {/* 지금 상태 한 덩어리 (줄이 좁아도 끊기지 않게) */}
                      <span className="shrink-0 whitespace-nowrap tabular-nums" data-other-jobs-state>
                        {r.state === 'live' ? (
                          <b className={r.working > 0 || r.crew === 0 ? 'text-emerald-700' : 'text-rose-600'}>
                            {r.working > 0 && (
                              <span className="relative mr-1 inline-flex size-1.5 align-middle" aria-hidden>
                                <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 motion-reduce:animate-none" />
                                <span className="relative size-1.5 rounded-full bg-emerald-500" />
                              </span>
                            )}
                            근무 중 {r.working}명
                          </b>
                        ) : r.state === 'before' ? (
                          // ✏️ 정기 개선 2026-12-26 20:35: 그날 시작 시각 (막대·순서는 이미 그날 시간 · 글자만 기본 시간이던 것 · 예전: hhmm(r.j.start_time))
                          <b className="text-brand-700">{hhmm(jobDay(r.j, r.day).start_time)} 시작</b>
                        ) : r.state === 'over' ? (
                          // 끝났는데 아직 종료를 안 누른 사람만 남은 경우 (사람 수만)
                          <span className="text-mute">
                            {/* ✏️ 정기 개선 2026-12-26 20:35: 그날 끝 시각 (예전: hhmm(r.j.end_time)) */}
                            {/* ✏️ 정기 개선 2026-12-29 21:35: '행사 끝날 때까지' 공고면 '예정 HH:MM 지남' (끝 시각은 예정일 뿐 · 예전: 'HH:MM 끝') — 다른 공고는 그대로 */}
                            {isEndOpen(r.j) ? <>예정 {hhmm(jobDay(r.j, r.day).end_time)} 지남</> : <>{hhmm(jobDay(r.j, r.day).end_time)} 끝</>}
                            {r.working > 0 && <b className="text-amber-700"> · 근무 중 {r.working}명</b>}
                          </span>
                        ) : (
                          // ✏️ 정기 개선 2026-12-26 20:35: 그날 시간 (예전: `${hhmm(r.j.start_time)}~${hhmm(r.j.end_time)}`)
                          `${hhmm(jobDay(r.j, r.day).start_time)}~${hhmm(jobDay(r.j, r.day).end_time)}`
                        )}
                      </span>
                      {/* ✏️ 정기 개선 2026-12-24 00:35 (새로 더함): 지금이 공고에 적힌 휴게 시간이면 상태 글 옆에 '· ☕ 휴게' (주황 · 짧게 — 회사 이름 자리 남김 · 끝 시각은 title·막대 화면 읽기 글)
                          상태 글('근무 중 n명')은 예전 그대로 */}
                      {r.state === 'live' && r.brk && now >= Date.parse(r.brk.startAt) && now < Date.parse(r.brk.endAt) && (
                        <span className="shrink-0 whitespace-nowrap font-semibold text-amber-700" data-other-jobs-break title={`쉬는 시간 · ${r.brk.end}까지`}>
                          · ☕ 휴게
                        </span>
                      )}
                    </span>
                    {r.state === 'live' && (
                      <DayTrack
                        startAt={r.startAt.toISOString()}
                        endAt={r.endAt.toISOString()}
                        start={hhmm(jobDay(r.j, r.day).start_time)} // ✏️ 정기 개선 2026-12-26 20:35: 그날 시간 (예전: hhmm(r.j.start_time))
                        end={hhmm(jobDay(r.j, r.day).end_time)} // ✏️ 정기 개선 2026-12-26 20:35: 그날 시간 (예전: hhmm(r.j.end_time))
                        serverNow={now}
                        brk={r.brk} // ✏️ 정기 개선 2026-12-24 00:35 (새로 더함): 쉬는 시간 칸
                        endOpen={isEndOpen(r.j)} // ✏️ 정기 개선 2026-12-29 21:35 (새로 더함): '행사 끝날 때까지' 공고면 '예정 종료까지' · 지나면 '예정 HH:MM 지남' (좁은 막대라 글자는 화면 읽기용 · 관리자 홈 막대와 같은 기준)
                        compact
                        className="mt-1.5"
                      />
                    )}
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-0.5 text-right">
                    <span
                      className={`badge ${r.day === today ? 'animate-[pop_0.25s_var(--ease-spring)_both] bg-emerald-50 text-emerald-700 motion-reduce:animate-none' : 'bg-gray-100 text-sub'}`}
                      data-other-jobs-day={r.day === today ? 'today' : 'tomorrow'}
                    >
                      {r.day === today ? '오늘' : '내일'}
                    </span>
                    {/* 확정 인원 / 모집 인원 (모자라면 주황 · 인원 미정이면 확정 인원만) */}
                    <span className={`text-xs tabular-nums ${short > 0 ? 'font-semibold text-amber-700' : r.crew > 0 ? 'text-sub' : 'text-mute'}`} data-other-jobs-crew>
                      {r.tbd || r.j.headcount <= 0 ? `확정 ${r.crew}명` : `확정 ${r.crew}/${r.j.headcount}`}
                    </span>
                  </span>
                  <span aria-hidden className="shrink-0 text-mute">
                    ›
                  </span>
                </SubmitButton>
              </form>
            </li>
          )
        })}
      </ul>
      {rows.length > SHOW && <p className="text-xs text-mute">외 {rows.length - SHOW}개</p>}
    </section>
  )
}
