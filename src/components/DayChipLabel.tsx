// ✏️ 정기 개선 2026-12-12 05:35: 날짜 칩 글자 '12/13(토)'에서 요일만 색으로 (토 파랑 · 일 빨강, 달력처럼 주말이 한눈에) · 새 파일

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
  const m = label.match(/^(.*)(\([일토]\))(.*)$/)
  if (!m) return <>{label}</>
  const sun = new Date(value + 'T00:00:00Z').getUTCDay() === 0
  // 한 덩어리 span으로 감쌈: 칩이 inline-flex라 글자 조각이 따로 놓이면 사이가 벌어지고 줄바꿈 글자가 생김
  return (
    <span>
      {m[1]}
      <span className={sun ? 'text-rose-500' : 'text-sky-600'} data-weekend={sun ? 'sun' : 'sat'}>
        {m[2]}
      </span>
      {m[3]}
    </span>
  )
}
