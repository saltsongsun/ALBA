/**
 * ✏️ 정기 개선 2026-12-11 18:35: '상시 근로자 5인 이상 사업장' 체크를 실제 기록과 견줘 보는 참고 숫자 — 새로 추가
 * - 날짜마다 이 회사에서 일한 사람 수 (앱 출근 기록만 · 같은 날 같은 사람은 한 번)
 * - 법(근로기준법 시행령 7조의2): 1달 동안 일한 날 가운데 5명이 안 되는 날이 절반 이상이면 5인 미만, 아니면 5인 이상으로 봄
 *   → 여기선 '5명 이상인 날이 일한 날의 절반을 넘으면' 5인 이상일 수 있다고만 알려 줌 (사무실 직원 등 앱 밖 인원은 빠져 있어 판단은 회사가)
 * - 급여·가산수당 계산 규칙은 바꾸지 않음 (체크는 새 공고의 기본값일 뿐)
 */
export type StaffDay = { d: string; n: number }

/** days(날짜 목록)마다 일한 사람 수 · 목록 밖 날짜는 버림 */
export function staffDays(rows: { user_id: string; work_date: string }[], days: string[]): StaffDay[] {
  const seen = new Map<string, Set<string>>(days.map((d) => [d, new Set<string>()]))
  for (const r of rows) seen.get(r.work_date)?.add(r.user_id)
  return days.map((d) => ({ d, n: seen.get(d)?.size ?? 0 }))
}

/** 일한 날 · 5명 이상인 날 · 5인 이상일 수 있는지 */
export function fivePlusSummary(days: StaffDay[]) {
  const worked = days.filter((x) => x.n > 0).length
  const five = days.filter((x) => x.n >= 5).length
  return { worked, five, likely: worked > 0 && five * 2 > worked }
}
