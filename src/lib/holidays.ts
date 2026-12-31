// ✏️ 정기 개선 2026-12-31 09:35 새 파일
/**
 * 공휴일 근무 안내용 (급여 계산 규칙은 그대로 · 화면에 알려 주고 관리자가 '추가지급'에 직접 넣게 도움)
 *
 * 날짜가 해마다 같은 관공서 공휴일만 (월-일). 설날·추석·부처님오신날 같은 음력 공휴일, 대체공휴일, 선거일은
 * 해마다 날짜가 달라 넣지 않음 — 그런 날은 안내가 안 나올 뿐 (잘못된 날에 안내가 나오지는 않음).
 * 5인 이상 사업장은 공휴일(유급휴일)에 일하면 휴일근로 가산 50% (8시간 넘는 시간은 100%) — 근로기준법 제56조
 */
const FIXED: Record<string, string> = {
  '01-01': '신정',
  '03-01': '삼일절',
  '05-05': '어린이날',
  '06-06': '현충일',
  '08-15': '광복절',
  '10-03': '개천절',
  '10-09': '한글날',
  '12-25': '성탄절',
}

/** 'YYYY-MM-DD' → 공휴일 이름 (정해진 날만) · 아니면 null */
export function holidayName(date: string): string | null {
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) return null
  return FIXED[date.slice(5)] ?? null
}

/** from ~ to (둘 다 포함, 'YYYY-MM-DD') 안의 첫 공휴일 · 없으면 null */
export function firstHoliday(from: string, to: string): { date: string; name: string } | null {
  if (!/^\d{4}-\d\d-\d\d$/.test(from) || !/^\d{4}-\d\d-\d\d$/.test(to) || from > to) return null
  const d = new Date(`${from}T00:00:00Z`)
  for (let i = 0; i < 400; i++) {
    const s = d.toISOString().slice(0, 10)
    if (s > to) return null
    const name = holidayName(s)
    if (name) return { date: s, name }
    d.setUTCDate(d.getUTCDate() + 1)
  }
  return null
}

/**
 * 휴일 가산 어림 (시급 공고만 · 원 단위 내림): 일한 분 × 시급 × 50%
 * 8시간 넘는 시간은 연장 가산과 겹쳐 100% — 공고에 가산(연장·야간 50%)이 꺼져 있으면 그 시간 50%를 더 얹음
 */
export function holidayExtra(paidMin: number, hourly: number, premiumOn: boolean): number {
  if (!(paidMin > 0) || !(hourly > 0)) return 0
  const perMin = hourly / 60
  return Math.floor(paidMin * perMin * 0.5) + (premiumOn ? 0 : Math.floor(Math.max(0, paidMin - 480) * perMin * 0.5))
}
