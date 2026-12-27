// ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 새 부품 — 날짜마다 시간이 다른 공고 표시 (서버·클라이언트 어디서나 · 'use client' 없음)
// · DayTimesMark: 기간·시간 옆 작은 칩 '날짜마다 시간 다름' (기본 시간과 다른 날이 없으면 안 보임)
// · DayTimesRows: 다른 날 목록 (div — 설명 칸(dd)·카드 안에 넣음) (토 하늘색·일 빨간색 · 8일 넘으면 6일 + '외 n일 더 보기' 접기) + '나머지 날은 기본 시간'
import { dayTimesList, spanText } from '@/lib/dayTimes'
import { kstDate } from '@/lib/time' // ✏️ 정기 개선 2026-12-26 20:35: 오늘 줄 표시용 (새로 추가)
import type { TimeRule } from '@/lib/pay'

type J = TimeRule & { start_date: string; end_date: string }
const WD = ['일', '월', '화', '수', '목', '금', '토']
const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const dow = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay()

// ✏️ 정기 개선 2026-12-27 00:35: short = 좁은 줄(역할 칩)에 '날짜별 시간'으로 짧게 · dark = 진한 바탕(지금 보는 역할) 위 흰 글자 — 둘 다 새로 더함, 안 주면 예전 그대로
export function DayTimesMark({ job, className = '', short = false, dark = false }: { job: J; className?: string; short?: boolean; dark?: boolean }) {
  const n = dayTimesList(job).length
  if (!n) return null
  return (
    <span
      className={`badge align-middle ${dark ? 'bg-white/15 text-white' : 'bg-brand-50 text-brand-700'} ${className}`} /* ✏️ 정기 개선 2026-12-27 00:35: 색만 dark일 때 바꿈 (예전: 'badge bg-brand-50 align-middle text-brand-700') */
      title={`기본 시간과 다른 날 ${n}일`}
      data-day-times-mark
    >
      {short ? '날짜별 시간' : '날짜마다 시간 다름'}
    </span>
  )
}

// ✏️ 정기 개선 2026-12-26 20:35 (새로 더함): 오늘 칩 — 이 줄(또는 '나머지 날' 줄)의 시간이 오늘 시간이라는 표시 (0.25s 톡 · 움직임 줄이기면 그냥 보임)
//   corner: 날짜 줄은 테두리 오른쪽 위 모서리에 얹음 (360px에서 시간 글자가 두 줄로 꺾이지 않게 · 줄 자리를 안 차지함)
function TodayChip({ corner = false }: { corner?: boolean }) {
  return (
    <span
      className={`animate-[pop_0.25s_ease-out_both] rounded-full bg-brand-600 font-bold text-white motion-reduce:animate-none ${
        corner ? 'absolute -top-2 right-1 px-1.5 text-[10px] leading-[14px]' : 'ml-auto shrink-0 px-1.5 text-[11px] leading-5'
      }`}
      data-day-times-today
    >
      오늘
    </span>
  )
}

// ✏️ 정기 개선 2026-12-26 20:35: today 더함 — 오늘 줄은 흰 바탕 테두리 + 끝에 '오늘' 칩, 지난 날은 흐리게 (글자·순서는 예전 그대로)
//   예전: function Line({ d, start, end }) … <span className="flex items-baseline gap-2" data-day-time={d}>
function Line({ d, start, end, today }: { d: string; start: string; end: string; today: string }) {
  const w = dow(d)
  const isToday = d === today
  const past = d < today
  return (
    <span
      className={`flex items-baseline gap-2 ${isToday ? 'relative -mx-1 mt-1.5 rounded-md bg-white px-1 ring-1 ring-brand-200' : ''} ${past ? 'opacity-60' : ''}`}
      data-day-time={d}
      data-day-time-today={isToday ? '' : undefined}
      data-day-time-past={past ? '' : undefined}
      title={past ? '지난 날' : undefined}
    >
      <span className={`w-[4.25rem] shrink-0 font-semibold tabular-nums ${w === 6 ? 'text-sky-600' : w === 0 ? 'text-rose-600' : 'text-ink'}`}>
        {md(d)}({WD[w]})
      </span>
      <span className="min-w-0 text-ink tabular-nums">{spanText(start, end)}</span>
      {isToday && <TodayChip corner />}
    </span>
  )
}

// ✏️ 정기 개선 2026-12-26 20:35: today 더함 (안 주면 한국 날짜 오늘 · 오늘 줄 표시·지난 날 흐리게에만 씀)
export function DayTimesRows({ job, className = '', today = kstDate() }: { job: J; className?: string; today?: string }) {
  const list = dayTimesList(job)
  if (!list.length) return null
  const head = list.length > 8 ? list.slice(0, 6) : list
  const rest = list.length > 8 ? list.slice(6) : []
  const total = Math.round((Date.parse(job.end_date) - Date.parse(job.start_date)) / 86_400_000) + 1
  return (
    <div className={`mt-1.5 rounded-lg bg-brand-50/70 px-2.5 py-1.5 text-[13px] leading-6 whitespace-normal ${className}`} data-day-times-list>
      <b className="block text-xs font-semibold text-brand-700">날짜마다 시간이 달라요 · {list.length}일</b>
      {head.map((x) => (
        <Line key={x.date} d={x.date} start={x.start} end={x.end} today={today} /> // ✏️ 정기 개선 2026-12-26 20:35: today 더함
      ))}
      {rest.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer list-none text-xs font-semibold text-brand-700 [&::-webkit-details-marker]:hidden">
            외 {rest.length}일 더 보기 <span className="inline-block transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none">›</span>
          </summary>
          {rest.map((x) => (
            <Line key={x.date} d={x.date} start={x.start} end={x.end} today={today} /> // ✏️ 정기 개선 2026-12-26 20:35: today 더함
          ))}
        </details>
      )}
      {/* ✏️ 정기 개선 2026-12-26 20:35: 오늘이 행사 기간이고 따로 적은 날이 아니면(기본 시간) 이 줄 끝에 '오늘' 칩 · 예전: <span className="block text-xs text-sub">나머지 날은 …</span> */}
      {list.length < total && (
        <span className="flex items-baseline gap-2 text-xs text-sub" data-day-times-rest>
          <span className="min-w-0">나머지 날은 {spanText(job.start_time, job.end_time)}</span>
          {today >= job.start_date && today <= job.end_date && !list.some((x) => x.date === today) && <TodayChip />}
        </span>
      )}
    </div>
  )
}
