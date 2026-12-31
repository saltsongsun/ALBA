// ✏️ 정기 개선 2026-12-17 10:35 — 새 파일: 확정된 여러 날 근무의 '내 근무일'을 날짜 칩으로 (근무자 화면)
//   예전: '📅 내 근무일 12/18(금) · 12/20(일) · 12/22(화)' 글 한 줄 — 지난 날·다음 날·남은 날 수를 글을 읽어서 세야 했음
//   지원 대기 카드의 '고른 날' 칩 · 관리자 화면 가능일 칩과 같은 모양 (토 하늘 · 일 빨강)
import { fmtDate } from '@/lib/time'
import Icon from '@/components/Icon'
import { holidayName } from '@/lib/holidays' // ✏️ 정기 개선 2026-12-31 11:35: 공휴일 빨간 칩 (새로 추가)

/** 이보다 많으면 지난 날은 칩에서 빼고 남은 날부터 (360px에서 두 줄을 넘지 않게) */
const SHOW_MAX = 5

/**
 * 내 근무일 칩: 지난 날은 흐리게 · 다음 근무일은 테두리 굵게 ('다음') · 남은 날이 많으면 앞 4일 + '외 n일'
 * 머리말 '내 근무일 n일 · 남은 k일' (지난 날이 있을 때만 남은 날 수)
 * 처음 보일 때 칩이 차례로 0.25초 톡 (움직임 줄이기면 없음)
 */
// ✏️ 정기 개선 2026-12-27 12:35: times 더함 — 날짜마다 시간이 다른 공고에서 기본 시간과 다른 내 근무일은 칩 안에 그날 시간 '19~22시' (title은 전체 시간)
//   times를 안 주거나 그날이 없으면 예전 칩 그대로 · 예전: ({ days, today, big = false }: { days: string[]; today: string; big?: boolean })
export default function MyDays({
  days,
  today,
  big = false,
  times,
}: {
  days: string[]
  today: string
  big?: boolean
  times?: Record<string, { short: string; full: string }>
}) {
  const all = [...new Set(days)].sort()
  if (all.length === 0) return null
  const left = all.filter((d) => d >= today)
  const next = left[0] ?? null
  // 날이 많으면 남은 날부터 (다 지났으면 마지막 날들)
  const base = all.length > SHOW_MAX ? (left.length ? left : all.slice(-SHOW_MAX)) : all
  const shown = base.length > SHOW_MAX ? base.slice(0, SHOW_MAX - 1) : base
  const more = base.length - shown.length
  const past = all.length - left.length
  return (
    <p
      className={`mt-0.5 flex min-w-0 flex-wrap items-center gap-1 ${big ? 'text-[13px]' : 'text-xs'}`}
      aria-label={`내 근무일 ${all.map(fmtDate).join(', ')}`}
      data-my-days={all.length}
      data-my-days-left={left.length}
    >
      <span className="mr-0.5 shrink-0 font-semibold whitespace-nowrap text-brand-700">
        <Icon name="calendar" /> 내 근무일{all.length > 1 && <span className="tabular-nums"> {all.length}일</span>}
        {past > 0 && left.length > 0 && (
          <span className="font-medium text-sub" data-my-days-rest>
            {' '}
            · 남은 <span className="tabular-nums">{left.length}일</span>
          </span>
        )}
      </span>
      {shown.map((d, k) => {
        const gone = d < today
        const isNext = d === next
        const dow = new Date(`${d}T00:00:00Z`).getUTCDay()
        // ✏️ 정기 개선 2026-12-31 11:35 — 새로 추가: 공휴일(신정·설·추석 등)은 일요일처럼 빨간 칩 + title에 공휴일 이름 (토요일 공휴일도 빨강)
        const hol = holidayName(d)
        // ✏️ 정기 개선 2026-12-31 11:35: '|| hol' 한 갈래 더함 (예전: … : dow === 6 ? 파랑 : dow === 0 ? 빨강 : 회색)
        const tone = isNext
          ? 'bg-brand-50 text-brand-700 ring-2 ring-brand-400'
          : hol
            ? 'bg-rose-50/60 text-rose-600 ring-1 ring-rose-100'
            : dow === 6
            ? 'bg-sky-50 text-sky-700 ring-1 ring-sky-100'
            : dow === 0
              ? 'bg-rose-50/60 text-rose-600 ring-1 ring-rose-100'
              : 'bg-bg text-sub ring-1 ring-line'
        return (
          <span
            key={d}
            // ✏️ 정기 개선 2026-12-31 11:35: title 날짜 뒤에 공휴일 이름 (예전: `${fmtDate(d)}${times?.[d] ? …`)
            title={`${fmtDate(d)}${hol ? ` ${hol}` : ''}${times?.[d] ? ` ${times[d].full}` : ''}${isNext ? ' · 다음 근무일' : gone ? ' · 지난 날' : ''}`} // ✏️ 정기 개선 2026-12-27 12:35: 그날 시간이 다르면 title에 전체 시간 (예전: 날짜·다음/지난 날만)
            className={`shrink-0 animate-pop rounded-md px-1.5 py-px font-semibold whitespace-nowrap tabular-nums [animation-duration:250ms] motion-reduce:animate-none ${tone} ${gone ? 'opacity-50' : ''}`}
            style={{ animationDelay: `${Math.min(k, 6) * 40}ms` }}
            data-my-day={d}
            data-my-day-holiday={hol ?? undefined} // ✏️ 정기 개선 2026-12-31 11:35: 새로 추가
            data-my-day-next={isNext ? '' : undefined}
            data-my-day-past={gone ? '' : undefined}
          >
            {fmtDate(d)}
            {/* ✏️ 정기 개선 2026-12-27 12:35 (새로 더함): 기본 시간과 다른 날이면 날짜 뒤에 그날 시간 (조금 옅게 · 칩 안 한 덩어리라 줄이 바뀌어도 칩째로 넘어감) */}
            {times?.[d] && (
              <span className="ml-1 font-medium opacity-80" data-my-day-time={d}>
                {times[d].short}
              </span>
            )}
          </span>
        )
      })}
      {more > 0 && (
        <span className="shrink-0 font-semibold whitespace-nowrap text-sub" data-my-days-more>
          외 {more}일
        </span>
      )}
    </p>
  )
}
