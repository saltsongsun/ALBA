// ✏️ 새 파일 (정기 개선 2026-12-12 14:35)
/**
 * 좁은 칸의 큰 금액 글자 크기: 자릿수가 많으면 한 단계씩 작게.
 * 360px 화면 반쪽 칸에서 '1,014,800..'처럼 숫자 끝이 잘려 금액을 못 읽던 것을 막음 (값·계산은 그대로).
 * 크기는 360px에서 실제로 재어 정함 (끝이 딱 맞는 크기보다 한 단계 작게 · 640px 넘는 화면은 원래 크기).
 * Tailwind가 클래스를 찾을 수 있게 이름을 통째로 적어 둠.
 *  - tile: 원래 22px (주간 근무 '예상 인건비'·'주휴수당' 두 칸)
 *  - cell: 원래 text-lg (정산 탭 '실수령 합계'·'남은 지급' 세 칸 중)
 */
export function numFit(n: number, size: 'tile' | 'cell'): string {
  const d = String(Math.abs(Math.round(Number.isFinite(n) ? n : 0))).length
  if (size === 'tile') {
    if (d <= 6) return 'text-[22px]'
    if (d === 7) return 'text-[19px] sm:text-[22px]'
    if (d === 8) return 'text-[17px] sm:text-[22px]'
    if (d === 9) return 'text-[15px] sm:text-[22px]'
    return 'text-[13px] sm:text-[22px]'
  }
  if (d <= 6) return 'text-lg'
  if (d === 7) return 'text-[15px] sm:text-lg'
  if (d === 8) return 'text-[13px] sm:text-lg'
  return 'text-xs sm:text-lg'
}
