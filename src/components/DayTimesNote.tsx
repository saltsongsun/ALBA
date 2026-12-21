// ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 새 부품 — 날짜마다 시간이 다른 공고 표시 (서버·클라이언트 어디서나 · 'use client' 없음)
// · DayTimesMark: 기간·시간 옆 작은 칩 '날짜마다 시간 다름' (기본 시간과 다른 날이 없으면 안 보임)
// · DayTimesRows: 다른 날 목록 (div — 설명 칸(dd)·카드 안에 넣음) (토 하늘색·일 빨간색 · 8일 넘으면 6일 + '외 n일 더 보기' 접기) + '나머지 날은 기본 시간'
import { dayTimesList, spanText } from '@/lib/dayTimes'
import type { TimeRule } from '@/lib/pay'

type J = TimeRule & { start_date: string; end_date: string }
const WD = ['일', '월', '화', '수', '목', '금', '토']
const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const dow = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay()

export function DayTimesMark({ job, className = '' }: { job: J; className?: string }) {
  const n = dayTimesList(job).length
  if (!n) return null
  return (
    <span className={`badge bg-brand-50 align-middle text-brand-700 ${className}`} title={`기본 시간과 다른 날 ${n}일`} data-day-times-mark>
      날짜마다 시간 다름
    </span>
  )
}

function Line({ d, start, end }: { d: string; start: string; end: string }) {
  const w = dow(d)
  return (
    <span className="flex items-baseline gap-2" data-day-time={d}>
      <span className={`w-[4.25rem] shrink-0 font-semibold tabular-nums ${w === 6 ? 'text-sky-600' : w === 0 ? 'text-rose-600' : 'text-ink'}`}>
        {md(d)}({WD[w]})
      </span>
      <span className="min-w-0 text-ink tabular-nums">{spanText(start, end)}</span>
    </span>
  )
}

export function DayTimesRows({ job, className = '' }: { job: J; className?: string }) {
  const list = dayTimesList(job)
  if (!list.length) return null
  const head = list.length > 8 ? list.slice(0, 6) : list
  const rest = list.length > 8 ? list.slice(6) : []
  const total = Math.round((Date.parse(job.end_date) - Date.parse(job.start_date)) / 86_400_000) + 1
  return (
    <div className={`mt-1.5 rounded-lg bg-brand-50/70 px-2.5 py-1.5 text-[13px] leading-6 whitespace-normal ${className}`} data-day-times-list>
      <b className="block text-xs font-semibold text-brand-700">날짜마다 시간이 달라요 · {list.length}일</b>
      {head.map((x) => (
        <Line key={x.date} d={x.date} start={x.start} end={x.end} />
      ))}
      {rest.length > 0 && (
        <details className="group">
          <summary className="cursor-pointer list-none text-xs font-semibold text-brand-700 [&::-webkit-details-marker]:hidden">
            외 {rest.length}일 더 보기 <span className="inline-block transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none">›</span>
          </summary>
          {rest.map((x) => (
            <Line key={x.date} d={x.date} start={x.start} end={x.end} />
          ))}
        </details>
      )}
      {list.length < total && <span className="block text-xs text-sub">나머지 날은 {spanText(job.start_time, job.end_time)}</span>}
    </div>
  )
}
