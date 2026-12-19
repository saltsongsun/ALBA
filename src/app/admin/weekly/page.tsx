import type { Metadata } from 'next'
import Link from 'next/link'
import LiveNumber from '@/components/LiveNumber'
import { numFit } from '@/lib/numFit' // ✏️ 정기 개선 2026-12-12 14:35
import { byIds, db } from '@/lib/db'
import { won } from '@/lib/format'
import { requireAdmin } from '@/lib/session'
import { dateList, fmtDate, kstDate } from '@/lib/time'
import type { Job } from '@/lib/types'
import { addDays, hoursText, plannedPay, WEEKLY_PAY_FROM, weekStart, weeklyChecks, weeklyImpact, weeklyJob, type WeekCheck, type WeekImpact } from '@/lib/weekly'
import { SwipePeriod } from '@/components/SwipePeriod' // ✏️ 정기 개선 2026-12-06 08:35: 주 칸 옆으로 밀기
import { Suspense } from 'react' // ✏️ 정기 개선 2026-12-19 16:35: '내 다른 회사 · 주휴' 칸을 따로 늦게 그림 (새로 더함)
import OtherCoWeekly from './OtherCoWeekly' // ✏️ 정기 개선 2026-12-19 16:35 (새로 더함)

export const metadata: Metadata = { title: '주간 근무 · 주휴' }

const STATUS: Record<WeekCheck['status'], { label: string; tone: string; bar: string; order: number }> = {
  eligible: { label: '주휴 대상', tone: 'bg-emerald-50 text-emerald-700', bar: 'bg-emerald-500', order: 0 },
  pending: { label: '개근하면 대상', tone: 'bg-brand-50 text-brand-700', bar: 'bg-brand-500', order: 1 },
  absent: { label: '결근', tone: 'bg-rose-50 text-rose-700', bar: 'bg-rose-400', order: 2 },
  short: { label: '15시간 미만', tone: 'bg-bg text-sub', bar: 'bg-brand-300', order: 3 },
  // ✏️ (사용자 요청 2026-12-15) 15시간 이상이어도 계약이 7일 미만이거나 그 주 일요일 전에 끝나면 '짧은 계약' (흐리게 · 금액 없음) — 새로 더함
  brief: { label: '짧은 계약', tone: 'bg-bg text-mute', bar: 'bg-mute/40', order: 4 },
}
// 주휴 기준 시간 (한 주 15시간) — 근무자 줄의 막대가 여기까지 차면 시간 요건은 채운 것
const WEEK_MIN = 15 * 60

// ✏️ 정기 개선 2026-12-14 14:35: 근무자 줄 월~일 7칸 — 그날 칸 색 (새로 더함 · 예전: 없음)
//   done 일함(근무 종료까지) · open 근무 시작만 찍히고 종료가 없는 지난 날 · missed 기록 없이 지난 날(결근) · plan 아직 안 끝난 날 · none 근무 없는 날
type DayState = 'done' | 'open' | 'missed' | 'plan' | 'none'
const CELL: Record<DayState, { tone: string; label: string }> = {
  done: { tone: 'bg-emerald-500 text-white', label: '일함' },
  open: { tone: 'bg-amber-400 text-white', label: '종료 없음' },
  missed: { tone: 'bg-rose-500 text-white', label: '결근' },
  plan: { tone: 'bg-brand-50 text-brand-700 ring-1 ring-brand-200 ring-inset', label: '예정' },
  none: { tone: 'bg-bg text-mute/60', label: '' },
}
const WEEKDAY = '월화수목금토일'
// ✏️ 정기 개선 2026-12-19 16:35: 공고 줄 월~일 7칸 — 그 공고가 잡힌 날 (새로 더함 · 예전: 공고 줄엔 날짜 글자만)
//   run 지난 날·오늘 · plan 아직 안 온 날 · off 취소된 공고의 날 · none 공고 기간 밖
type JobDay = 'run' | 'plan' | 'off' | 'none'
const JOB_CELL: Record<JobDay, { tone: string; label: string }> = {
  run: { tone: 'bg-brand-500 text-white', label: '진행' },
  plan: { tone: CELL.plan.tone, label: '예정' },
  off: { tone: 'bg-line text-mute', label: '취소' },
  none: { tone: CELL.none.tone, label: '' },
}

type WApp = { job_id: string; user_id: string; status: string; available_dates: string[] | null; held_at?: string | null }

/**
 * 주간 근무 · 주휴 (사용자 요청 2026-11-07 "여러 일을 진행할 때 예상 금액·주휴수당 요건을 자동으로 계산 + 여러 일을 관리").
 * 한 주(월~일)에 걸친 여러 공고를 한 화면에: 공고별 일정·확정 인원·예상 인건비 · 근무자별 여러 공고 합산 시간과 주휴 요건(대상·예정·결근·15시간 미만)·금액.
 * 주휴수당은 요건을 채운 주의 마지막 근무일 정산에 자동으로 들어감 (lib/weekly · 정산 탭·명세서·정산표·신고자료 같은 금액)
 */
export default async function WeeklyPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await requireAdmin()
  const sp = await props.searchParams
  const today = kstDate()
  const pick = typeof sp.w === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(sp.w) ? sp.w : today
  const ws = weekStart(pick)
  const we = addDays(ws, 6)
  const days = dateList(ws, we)

  const [jobs, checks] = await Promise.all([
    db()
      .from('jobs')
      .select('*')
      .eq('company_id', admin.companyId)
      .lte('start_date', we)
      .gte('end_date', ws)
      .order('start_date')
      .then((r) => ((r.data ?? []) as Job[]).filter((j) => j.start_date <= we && j.end_date >= ws && j.status !== 'draft').sort((a, b) => a.start_date.localeCompare(b.start_date))),
    weeklyChecks(admin.companyId, ws, we).catch(() => [] as WeekCheck[]),
  ])
  // 공고를 한 번도 올리지 않은 회사 (새 회사): 0원 칸·빈 목록 둘 대신 어떻게 모이는지 한 줄 + 첫 공고로 (못 읽었으면 그대로)
  const neverJobs =
    jobs.length === 0
      ? await db()
          .from('jobs')
          .select('id', { count: 'exact', head: true })
          .eq('company_id', admin.companyId)
          .neq('status', 'draft')
          .then((r) => !r.error && (r.count ?? 1) === 0, () => false)
      : false
  if (neverJobs)
    return (
      <div className="space-y-4" data-weekly>
        <h1 className="text-2xl font-extrabold">주간 근무 · 주휴</h1>
        <section className="card flex flex-col items-center gap-3 py-8 text-center" data-weekly-first>
          <span aria-hidden className="animate-float text-4xl">
            📅
          </span>
          <div className="space-y-1">
            <p className="font-semibold text-sub">아직 올린 공고가 없어요</p>
            <p className="text-sm break-keep text-balance text-mute">공고를 올리면 주마다 인건비와 주휴수당이 여기에 모여요</p>
          </div>
          <Link href="/admin/jobs/new" className="btn-primary btn-sm animate-pop" data-weekly-first-job>
            + 첫 공고 올리기
          </Link>
        </section>
        <Rule />
      </div>
    )
  // 공고별 확정·대기 지원 (가능한 날짜까지)
  const allApps = jobs.length
    ? await db()
        .from('applications')
        .select('job_id, user_id, status, available_dates, held_at')
        .eq('company_id', admin.companyId)
        .in('status', ['approved', 'applied'])
        .in(
          'job_id',
          jobs.map((j) => j.id),
        )
        .then((r) => ((r.data ?? []) as WApp[]).filter((a) => a.status === 'approved' || a.status === 'applied'))
    : ([] as WApp[])
  const apps = allApps.filter((a) => a.status === 'approved')
  // 추가 근로 → 주휴수당 (관리자에게만): 대기 지원자를 확정하면 이 주 15시간을 넘는 사람
  const extra = (
    await Promise.all(
      jobs
        .filter((j) => weeklyJob(j) && j.status !== 'done' && j.end_date >= today)
        .map(async (j) => {
          const waiting = allApps.filter((a) => a.job_id === j.id && a.status === 'applied' && !a.held_at)
          if (!waiting.length) return []
          const m = await weeklyImpact(j, waiting).catch(() => new Map<string, WeekImpact>())
          return [...m].filter(([, w]) => w.kind === 'becomes' && w.weekStart === ws).map(([uid, w]) => ({ job: j, uid, w }))
        }),
    )
  ).flat()
  const userIds = [...new Set([...checks.map((c) => c.userId), ...extra.map((x) => x.uid)])]
  // 사람이 많아도 이름이 빠지지 않게 100명씩 나눠 물음
  const names = await byIds<{ id: string; name: string }>(userIds, (ids) => db().from('users').select('id, name').in('id', ids)).then(
    (r) => new Map(r.data.map((u) => [u.id, u.name])),
  )

  // 공고별: 이 주에 잡힌 날 · 확정 인원 · 예정대로 일했을 때 예상 지급액 (세전, 연장·야간·수당 포함, 주휴는 아래 따로)
  const jobRows = jobs.map((j) => {
    const inWeek = days.filter((d) => d >= j.start_date && d <= j.end_date)
    const approved = apps.filter((a) => a.job_id === j.id)
    let cost = 0
    let workerDays = 0
    if (j.status !== 'cancelled') {
      for (const a of approved) {
        for (const d of inWeek) {
          if (a.available_dates?.length && !a.available_dates.includes(d)) continue
          cost += plannedPay(j, d).gross
          workerDays++
        }
      }
    }
    return { j, inWeek, approved: approved.length, cost, workerDays, weekly: weeklyJob(j) }
  })
  const labor = jobRows.reduce((t, r) => t + r.cost, 0)
  const holiday = checks.filter((c) => c.status === 'eligible' || c.status === 'pending')
  const holidayWon = holiday.reduce((t, c) => t + c.amount, 0)
  const sorted = [...checks].sort((a, b) => STATUS[a.status].order - STATUS[b.status].order || b.minutes - a.minutes || (names.get(a.userId) ?? '').localeCompare(names.get(b.userId) ?? '', 'ko'))
  const before = ws < WEEKLY_PAY_FROM
  const thisWeek = weekStart(today) === ws
  const range = `${fmtDate(ws)} ~ ${fmtDate(we)}`

  // 근무자 줄 둘째 줄: 대상·예정은 '시간 · 공고 수', 결근·15시간 미만은 그 이유만 (짧게)
  const sub = (c: WeekCheck) => {
    const jobsN = new Set(c.days.map((d) => d.jobId)).size
    if (c.status === 'absent') return `${hoursText(c.minutes)} · ${c.reason}`
    if (c.status === 'short') return `${hoursText(c.minutes)} · 15시간까지 ${hoursText(WEEK_MIN - c.minutes)}`
    // ✏️ (사용자 요청 2026-12-15) 짧은 계약: '16시간 · 계약 3일 (12/11~12/13) · 7일 미만' (새로 더함)
    if (c.status === 'brief') return `${hoursText(c.minutes)} · ${c.reason}`
    return `${hoursText(c.minutes)}${jobsN > 1 ? ` · 공고 ${jobsN}개` : ''}${c.status === 'pending' ? ` · 남은 ${new Set(c.days.filter((d) => !d.done).map((d) => d.date)).size}일` : ''}`
  }
  // ✏️ 정기 개선 2026-12-14 14:35: 근무자 줄 월~일 7칸 (이 회사 공고의 그 주 근무만 · 같은 날 공고 둘이면 결근 > 종료 없음 > 예정 > 일함 순으로 보여 줌) — 새로 더함
  const dayStates = (c: WeekCheck): DayState[] =>
    days.map((d) => {
      const ds = c.days.filter((x) => x.date === d)
      if (!ds.length) return 'none'
      if (ds.some((x) => x.missed)) return 'missed'
      if (ds.some((x) => !x.done && x.attId && d < today)) return 'open'
      return ds.every((x) => x.done) ? 'done' : 'plan'
    })
  // ✏️ 정기 개선 2026-12-14 14:35: 고칠 날 바로가기 (새로 더함 · 예전: 줄을 누르면 근무자 화면으로만 → 공고 → 출퇴근 탭 → 날짜 → 사람을 다시 찾아야 했음)
  //   · 지난 날인데 근무 시작만 찍히고 종료가 없음 (모든 줄 · 그날 급여가 계산되지 않음)
  //   · '결근' 줄: 기록 없이 지난 날 (실제로 일했는데 안 찍었으면 고쳐야 주휴가 맞음)
  //   → 그 공고 출퇴근 탭 그날 · 그 사람 고치기 칸이 열린 채로 (?fix · 예전부터 있던 열기 방법 그대로)
  const fixOf = (c: WeekCheck) => {
    const open = c.days.filter((d) => !d.done && !d.missed && d.attId && d.date < today)
    if (open.length) return { day: open[0], more: new Set(open.map((d) => d.date)).size - 1, kind: 'open' as const }
    const missed = c.status === 'absent' ? c.days.filter((d) => d.missed) : []
    if (missed.length) return { day: missed[0], more: new Set(missed.map((d) => d.date)).size - 1, kind: 'missed' as const }
    return null
  }
  const anyOpen = sorted.some((c) => dayStates(c).includes('open'))
  // ✏️ 정기 개선 2026-12-15 18:35: 근무자 한 줄을 함수로 꺼냄 (위 목록 · 아래 접힌 짧은 계약 목록이 같은 줄을 씀) — 줄 안 내용은 예전 그대로
  //   예전: 아래 <ul> 안에서 {sorted.map((c) => { … })} 로 바로 그림
  const personLi = (c: WeekCheck) => {
    const st = STATUS[c.status]
    // ✏️ 정기 개선 2026-12-14 14:35: 7칸 · 고칠 날 (새로 더함)
    const states = dayStates(c)
    const fx = fixOf(c)
    return (
      <li key={c.userId} data-weekly-person data-status={c.status}>
        <Link href={`/admin/workers/${c.userId}`} className="flex items-center gap-3 px-4 py-2.5 active:bg-bg">
          <span className="min-w-0 flex-1">
            <b className="block truncate text-sm">{names.get(c.userId) ?? '근무자'}</b>
            <span className="block truncate text-xs text-sub">{sub(c)}</span>
            {/* ✏️ 정기 개선 2026-12-14 14:35: 월~일 7칸 (일함 초록 · 예정 연파랑 · 종료 없음 주황 · 결근 빨강 · 오늘 테두리) — 칸이 왼쪽부터 0.2초씩 톡 (움직임 줄이기면 없음) · 새로 더함 */}
            <span
              className="mt-1 flex gap-[3px]"
              role="img"
              aria-label={states.map((s, i) => (s === 'none' ? '' : `${WEEKDAY[i]} ${CELL[s].label}`)).filter(Boolean).join(' · ')}
              data-weekly-days
            >
              {states.map((s, i) => (
                <span
                  key={days[i]}
                  className={`grid size-4 animate-[pop_0.2s_var(--ease-spring)_both] place-items-center rounded-[5px] text-[9px] leading-none font-bold motion-reduce:animate-none ${CELL[s].tone} ${days[i] === today ? 'outline outline-offset-1 outline-ink/40' : ''}`}
                  style={{ animationDelay: `${i * 30}ms` }}
                  data-day={days[i]}
                  data-day-state={s}
                  data-today={days[i] === today || undefined}
                >
                  {WEEKDAY[i]}
                </span>
              ))}
            </span>
            {/* 15시간까지 얼마나 찼는지 (꽉 차면 시간 요건 충족) */}
            <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-line" data-weekly-bar>
              <span
                className={`block h-full origin-left animate-grow rounded-full ${st.bar}`}
                style={{ width: `${Math.min(100, Math.round((c.minutes / WEEK_MIN) * 100))}%` }}
              />
            </span>
          </span>
          <span className="shrink-0 text-right">
            <span className={`block rounded-full px-2 py-0.5 text-[11px] font-bold ${st.tone}`}>{st.label}</span>
            {c.amount > 0 && (
              <b className={`mt-0.5 block text-sm tabular-nums ${c.status === 'eligible' ? 'text-emerald-700' : 'text-sub'}`} data-weekly-amount>
                {won(c.amount)}
              </b>
            )}
          </span>
        </Link>
        {/* ✏️ 정기 개선 2026-12-14 14:35: 고칠 날 바로가기 — 줄 아래 한 줄 (그 공고 출퇴근 탭 그날 · 그 사람 고치기 칸이 열린 채로 · 누르면 살짝 눌림 0.15초) · 새로 더함
            종료 없음: 'M/D(요일) 근무 종료 안 찍힘 · 고치기 ›' (주황) · 결근: '일했다면 M/D(요일) 기록 고치기 ›' (빨강) · 여러 날이면 '외 n일' (첫날로 감) */}
        {fx && (
          <Link
            href={`/admin/jobs/${fx.day.jobId}?tab=att&date=${fx.day.date}&fix=${c.userId}#att-${c.userId}`}
            className={`-mt-1.5 flex animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 px-4 pb-2.5 text-xs font-bold transition-transform duration-150 active:scale-[0.98] motion-reduce:animate-none ${fx.kind === 'open' ? 'text-amber-800' : 'text-rose-700'}`}
            data-weekly-fix={fx.kind}
          >
            <span className="min-w-0 truncate">
              {fx.kind === 'open' ? `${fmtDate(fx.day.date)}${fx.more > 0 ? ` 외 ${fx.more}일` : ''} 근무 종료 안 찍힘` : `일했다면 ${fmtDate(fx.day.date)}${fx.more > 0 ? ` 외 ${fx.more}일` : ''} 기록`}
            </span>
            <span className="shrink-0">{fx.kind === 'open' ? '· 고치기 ›' : '고치기 ›'}</span>
          </Link>
        )}
      </li>
    )
  }
  // ✏️ 정기 개선 2026-12-15 18:35: 고칠 날이 없는 '짧은 계약 · 주휴 없음' 줄이 2명 이상이면 목록 아래에 접어 둠 (주휴와 상관없는 줄이 대상·예정 줄을 밀어내지 않게)
  //   · 고칠 날 바로가기가 있는 짧은 계약 줄, 1명뿐인 짧은 계약 줄은 예전처럼 목록 안에 · 제목의 '근무자 n명'은 예전처럼 전체 수 (새로 더함)
  const briefFold = sorted.filter((c) => c.status === 'brief' && !fixOf(c))
  const folded = new Set(briefFold.length >= 2 ? briefFold.map((c) => c.userId) : [])
  const shown = folded.size ? sorted.filter((c) => !folded.has(c.userId)) : sorted
  // ✏️ 정기 개선 2026-12-19 16:35: 공고 줄 월~일 7칸 (근무자 줄 7칸과 같은 크기 · 지난 날·오늘 진한 칸 · 남은 날 연한 칸 · 취소 회색 · 오늘 테두리)
  //   칸이 왼쪽부터 0.2초씩 톡 (움직임 줄이기면 없음) · 새로 더함 — 공고 줄 날짜 글자·금액은 예전 그대로
  const jobStrip = (j: Job) => {
    const states: JobDay[] = days.map((d) => (d < j.start_date || d > j.end_date ? 'none' : j.status === 'cancelled' ? 'off' : d <= today ? 'run' : 'plan'))
    return (
      <span
        className="mt-1 flex gap-[3px]"
        role="img"
        aria-label={states.map((s, i) => (s === 'none' ? '' : `${WEEKDAY[i]} ${JOB_CELL[s].label}`)).filter(Boolean).join(' · ')}
        data-weekly-job-days
      >
        {states.map((s, i) => (
          <span
            key={days[i]}
            className={`grid size-4 animate-[pop_0.2s_var(--ease-spring)_both] place-items-center rounded-[5px] text-[9px] leading-none font-bold motion-reduce:animate-none ${JOB_CELL[s].tone} ${days[i] === today ? 'outline outline-offset-1 outline-ink/40' : ''}`}
            style={{ animationDelay: `${i * 30}ms` }}
            data-day={days[i]}
            data-day-state={s}
            data-today={days[i] === today || undefined}
          >
            {WEEKDAY[i]}
          </span>
        ))}
      </span>
    )
  }
  // ✏️ 정기 개선 2026-12-19 16:35: strip(둘째 줄 아래 칸) 받을 수 있게 (새로 더함 · 없으면 예전 그대로)
  const Row = ({ href, title, sub: s2, right, data, strip }: { href: string; title: string; sub: string; right: React.ReactNode; data: Record<string, string>; strip?: React.ReactNode }) => (
    <li>
      <Link href={href} className="flex items-center gap-3 px-4 py-2.5 active:bg-bg" {...data}>
        <span className="min-w-0 flex-1">
          <b className="block truncate text-sm">{title}</b>
          <span className="block truncate text-xs text-sub">{s2}</span>
          {strip}
        </span>
        {right}
      </Link>
    </li>
  )

  return (
    <div className="space-y-4" data-weekly>
      <h1 className="text-2xl font-extrabold">주간 근무 · 주휴</h1>

      {/* 주 고르기: 양쪽 화살표 칸 · 가운데 날짜 (360px에서 꺾이거나 잘리지 않게) */}
      {/* ✏️ 정기 개선 2026-12-06 08:35: 이 칸을 손가락으로 옆으로 밀어도 지난 주·다음 주로 (오른쪽 → 지난 주 · 왼쪽 → 다음 주 · ← → 키도) — 화살표·날짜 버튼은 예전 그대로 (예전: 감싸는 칸 없음) */}
      <SwipePeriod prev="[data-week-prev]" next="[data-week-next]" label="[data-week-range]">
      <nav className="flex items-center gap-1.5 rounded-2xl bg-white p-1.5 ring-1 ring-line" aria-label="주 고르기" data-week-nav>
        <Link href={`/admin/weekly?w=${addDays(ws, -7)}`} className="grid size-10 shrink-0 place-items-center rounded-xl text-lg font-bold text-sub active:bg-bg" aria-label="지난 주" data-week-prev>
          ‹
        </Link>
        {/* 주를 바꾸면 날짜가 톡 (0.25초 · 움직임 줄이기면 바로 · 정기 개선 2026-11-23 10:35) */}
        <Link key={ws} href="/admin/weekly" className="min-w-0 flex-1 animate-[pop_0.25s_var(--ease-spring)_both] text-center text-sm leading-tight font-bold whitespace-nowrap" data-week-range>
          <span className={`block text-[11px] font-semibold ${thisWeek ? 'text-brand-600' : 'text-mute'}`}>{thisWeek ? '이번 주' : '이번 주로'}</span>
          {range}
        </Link>
        <Link href={`/admin/weekly?w=${addDays(ws, 7)}`} className="grid size-10 shrink-0 place-items-center rounded-xl text-lg font-bold text-sub active:bg-bg" aria-label="다음 주" data-week-next>
          ›
        </Link>
      </nav>
      </SwipePeriod>

      {/* 한눈에: 숫자 둘 */}
      {/* 숫자를 누르면 그 숫자의 내역으로 (인건비 → 공고별 · 주휴 → 근무자별, 내려간 곳 테두리가 한 번 퍼짐) · 주를 바꾸면 살짝 올라옴 */}
      <div key={ws} className="grid animate-[rise_0.25s_var(--ease-spring)_both] grid-cols-2 gap-3" data-weekly-tiles>
        <a href="#weekly-jobs" className="card-link min-w-0 px-4 py-3" data-weekly-tile="labor">
          <p className="truncate text-xs font-semibold text-mute">예상 인건비 ›</p>
          {/* ✏️ 정기 개선 2026-11-29 00:36: 0원이면 흐리게 (꼭 필요한 숫자만 크게 · 없는 금액이 눈에 띄지 않게) */}
          {/* ✏️ 정기 개선 2026-12-12 14:35: 100만 원이 넘으면 자릿수만큼 글자를 한 단계씩 작게 (360px에서 '1,014,800..'처럼 끝이 잘리던 것 · numFit)
              예전: className={`truncate text-[22px] leading-tight …`} (늘 22px) */}
          <p className={`truncate ${numFit(labor + holidayWon, 'tile')} leading-tight font-extrabold tabular-nums transition-colors duration-200 ${labor + holidayWon === 0 ? 'text-mute' : ''}`} data-weekly-zero={labor + holidayWon === 0 || undefined} data-num-fit>
            <LiveNumber value={labor + holidayWon} countUp />
            <span className="text-sm font-bold">원</span>
          </p>
        </a>
        <a href="#weekly-people" className="card-link min-w-0 px-4 py-3" data-weekly-tile="holiday">
          <p className="truncate text-xs font-semibold text-mute">주휴수당 · {holiday.length}명 ›</p>
          {/* ✏️ 정기 개선 2026-11-29 00:36: 주휴 대상이 없어 0원이면 초록 대신 흐리게 (받을 돈처럼 보이지 않게) */}
          {/* ✏️ 정기 개선 2026-12-12 14:35: 위 칸과 같이 자릿수가 많으면 작게 (예전: 늘 text-[22px]) */}
          <p className={`truncate ${numFit(holidayWon, 'tile')} leading-tight font-extrabold tabular-nums transition-colors duration-200 ${holidayWon === 0 ? 'text-mute' : 'text-emerald-700'}`} data-weekly-zero={holidayWon === 0 || undefined} data-num-fit>
            <LiveNumber value={holidayWon} countUp />
            <span className="text-sm font-bold">원</span>
          </p>
        </a>
      </div>
      {before && (
        <p className="rounded-xl bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900" data-weekly-before>
          자동 계산 전 주 · 확인용 (정산 금액엔 없음)
        </p>
      )}

      {/* ✏️ 정기 개선 2026-12-19 16:35: 내 다른 회사 · 주휴 (회사를 여러 곳 맡은 관리자만 · 다른 회사에 이 주 주휴 대상·종료 안 찍힘이 있을 때만 · 숫자만) — 새로 더함
          화면 위쪽이 먼저 뜨고 이 칸은 다 읽으면 나타남 (못 읽으면 칸 없음) */}
      {admin.companies.length > 1 && (
        <Suspense fallback={null}>
          <OtherCoWeekly admin={admin} ws={ws} we={we} today={today} />
        </Suspense>
      )}

      {/* 추가 근로 → 주휴수당 (관리자에게만): 대기 지원자를 확정하면 이 주 15시간을 넘는 사람 */}
      {extra.length > 0 && (
        <section className="card p-0" data-weekly-extra>
          <h2 className="px-4 pt-3.5 pb-2 font-bold">확정하면 주휴 대상 {extra.length}명</h2>
          <ul className="divide-y divide-line border-t border-line">
            {extra.map(({ job: j, uid, w }) => (
              <Row
                key={`${j.id}|${uid}`}
                href={`/admin/jobs/${j.id}?tab=apps`}
                title={names.get(uid) ?? '지원자'}
                sub={`${j.title} · ${hoursText(w.before)}→${hoursText(w.after)}`}
                right={<b className="shrink-0 text-sm text-emerald-700 tabular-nums">{won(w.amount)}</b>}
                data={{ 'data-weekly-extra-row': '' }}
              />
            ))}
          </ul>
        </section>
      )}

      {/* 근무자별 주휴 */}
      <section id="weekly-people" className="card scroll-mt-20 p-0" data-weekly-people data-target-flash>
        {/* ✏️ 정기 개선 2026-12-14 14:35: 제목 오른쪽에 7칸 색 안내 (근무자가 있을 때만 · 종료 없음은 그런 날이 있을 때만) — 예전: <h2 className="px-4 pt-3.5 pb-2 font-bold">근무자 {sorted.length}명</h2> */}
        <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
          <h2 className="shrink-0 font-bold">근무자 {sorted.length}명</h2>
          {sorted.length > 0 && (
            <span className="flex min-w-0 flex-wrap justify-end gap-x-2 gap-y-0.5 text-[11px] font-semibold text-mute" data-weekly-legend>
              {(['done', 'plan', ...(anyOpen ? ['open' as const] : []), 'missed'] as DayState[]).map((s) => (
                <span key={s} className="flex items-center gap-1 whitespace-nowrap">
                  <i aria-hidden className={`block size-2 rounded-[3px] ${CELL[s].tone}`} />
                  {CELL[s].label}
                </span>
              ))}
            </span>
          )}
        </div>
        {sorted.length === 0 ? (
          <p className="border-t border-line px-4 py-3 text-sm text-sub">이 주에 잡힌 근무가 없어요</p>
        ) : (
          // ✏️ 정기 개선 2026-12-15 18:35: 위 목록(shown) + 접힌 짧은 계약 목록 — 예전: <ul …>{sorted.map((c) => { … })}</ul> 하나
          <>
            {shown.length > 0 && <ul className="divide-y divide-line border-t border-line">{shown.map(personLi)}</ul>}
            {folded.size > 0 && (
              <details className="group border-t border-line" data-weekly-brief-fold>
                {/* 접힌 줄: '짧은 계약 3명 · 주휴 없음' + 이름 한 줄 (흐리게) · 오른쪽 화살표가 0.2초 돌아감 (움직임 줄이기면 바로) · 펼친 줄은 위와 같은 모양 */}
                <summary className="flex cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors select-none before:hidden active:bg-bg" data-weekly-brief-summary>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-sm text-sub">
                      짧은 계약 {folded.size}명 <span className="font-semibold text-mute">· 주휴 없음</span>
                    </b>
                    <span className="block truncate text-xs text-mute" data-weekly-brief-names>
                      {briefFold.map((c) => names.get(c.userId) ?? '근무자').join(' · ')}
                    </span>
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    className="size-4 shrink-0 text-mute transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </summary>
                <ul className="divide-y divide-line border-t border-line">{briefFold.map(personLi)}</ul>
              </details>
            )}
          </>
        )}
      </section>

      {/* 공고별 예상 인건비 */}
      <section id="weekly-jobs" className="card scroll-mt-20 p-0" data-weekly-jobs data-target-flash>
        <h2 className="px-4 pt-3.5 pb-2 font-bold">공고 {jobRows.length}개</h2>
        {jobRows.length === 0 ? (
          <p className="border-t border-line px-4 py-3 text-sm text-sub">이 주에 잡힌 공고가 없어요</p>
        ) : (
          <ul className="divide-y divide-line border-t border-line">
            {jobRows.map(({ j, inWeek, approved, cost }) => (
              <Row
                key={j.id}
                href={`/admin/jobs/${j.id}?tab=pay`}
                title={j.title}
                sub={`${inWeek.length === 1 ? fmtDate(inWeek[0]) : `${fmtDate(inWeek[0])}~${fmtDate(inWeek[inWeek.length - 1])}`} · 확정 ${approved}명`}
                right={<span className="shrink-0 text-sm font-bold tabular-nums">{j.status === 'cancelled' ? <span className="text-xs text-mute">취소</span> : won(cost)}</span>}
                data={{ 'data-weekly-job': '' }}
                strip={jobStrip(j)}
              />
            ))}
          </ul>
        )}
      </section>

      <Rule />
    </div>
  )
}

/** 계산 규칙은 접어 둠 (새 회사 첫 안내에서도 같이) */
function Rule() {
  return (
    <details className="px-1 text-xs text-sub" data-weekly-rule>
      <summary className="cursor-pointer font-semibold">주휴수당 계산 방법</summary>
      <ul className="mt-2 list-disc space-y-1 pl-5">
        <li>같은 회사 공고를 합쳐 한 주(월~일) 15시간 이상 + 그 주 근무일 개근</li>
        {/* ✏️ (사용자 요청 2026-12-15) 요건 ③ 안내 — 새로 더함 */}
        <li data-weekly-rule-contract>계약(공고 기간을 이어 붙인 것)이 7일 이상이고 그 주 일요일까지 이어져야 해요 · 1~3일 행사 계약은 15시간을 넘어도 주휴 없음</li>
        <li>소정시간(40시간까지) ÷ 40 × 8시간 × 시급 · 근로소득 알바 공고만</li>
        <li>그 주 마지막 근무일 정산에 자동으로 들어가요 (명세서·정산표·신고자료)</li>
        <li>예상 인건비: 확정된 사람이 예정대로 일했을 때의 세전 금액</li>
      </ul>
    </details>
  )
}
