// ✏️ 정기 개선 2026-12-12 05:35: 날짜 칩 글자 '12/13(토)'에서 요일만 색으로 (토 파랑 · 일 빨강, 달력처럼 주말이 한눈에) · 새 파일
import { holidayName } from '@/lib/holidays' // ✏️ 정기 개선 2026-12-31 11:35: 공휴일도 빨간 날로 (새로 추가)

/** 'YYYY-MM-DD'가 토·일인지 */
export function isWeekend(value: string) {
  const w = new Date(value + 'T00:00:00Z').getUTCDay()
  return w === 0 || w === 6
}

/**
 * '12/13(토)' 같은 날짜 칩 글자. 요일 '(토)'만 색을 바꿈 (고른 칩·안 고른 칩 모두 읽히는 진한 색)
 * 글자는 그대로라 화면 읽기·테스트의 글자 찾기는 예전과 같음
 */
export default function DayChipLabel({ value, label }: { value: string; label: string }) {
  // ✏️ 정기 개선 2026-12-31 11:35: 공휴일(신정·설·추석·대체공휴일 등)이면 평일 요일도 빨강 + 칩에 공휴일 이름 title
  //   (달력처럼 빨간 날 · 글자는 그대로라 화면 읽기·테스트 글자 찾기 같음 · 토요일 공휴일도 빨강 · data-weekend 값은 예전 그대로)
  //   예전: const m = label.match(/^(.*)(\([일토]\))(.*)$/) · 토 파랑 / 일 빨강만
  const hol = holidayName(value)
  const m = label.match(hol ? /^(.*)(\([일월화수목금토]\))(.*)$/ : /^(.*)(\([일토]\))(.*)$/)
  if (!m) return <>{label}</>
  const dow = new Date(value + 'T00:00:00Z').getUTCDay()
  const sun = dow === 0
  const weekend = dow === 0 || dow === 6
  // 한 덩어리 span으로 감쌈: 칩이 inline-flex라 글자 조각이 따로 놓이면 사이가 벌어지고 줄바꿈 글자가 생김
  return (
    <span title={hol ?? undefined}>
      {m[1]}
      <span className={sun || hol ? 'text-rose-500' : 'text-sky-600'} data-weekend={weekend ? (sun ? 'sun' : 'sat') : undefined} data-holiday={hol ?? undefined}>
        {m[2]}
      </span>
      {m[3]}
    </span>
  )
}
