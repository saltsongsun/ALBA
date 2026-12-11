/** 칸이 이보다 많으면 칸이 너무 가늘어져서 이어진 막대로 보여 줌 */
const SLOT_MAX = 40

/**
 * 사람 수 막대: 정원(max)만큼 칸을 나눠 몇 칸이 찼는지 한눈에 (예: 15명 모집에 7명 확정 → 15칸 중 7칸).
 * 정원보다 많이 확정되면 넘친 만큼 칸을 더해 주황으로 · 40칸이 넘으면 예전처럼 이어진 막대.
 * 처음 보일 때 왼쪽 칸부터 차례로 차오르고, 자동 갱신으로 값이 바뀌면 칸 색이 부드럽게 바뀜
 * (span으로 그려서 summary·p 안에도 넣을 수 있음)
 * ✏️ 정기 개선 2026-12-11 06:35: pending(대기 지원자 수)을 주면 확정 칸 뒤에 '확정하면 찰 칸'을 연한 칸(테두리)으로 더 보여 줌
 *   (남은 자리까지만 · 확정 칸이 다 찬 뒤 0.25초 톡 · 움직임 줄이기면 없음) — 주지 않으면 예전과 똑같음
 */
export default function SlotBar({
  value,
  max,
  color = 'bg-brand-500',
  height = 'h-2',
  className = '',
  overflow = true,
  track = 'bg-bg',
  pending = 0, // ✏️ 정기 개선 2026-12-11 06:35
}: {
  value: number
  max: number
  color?: string
  height?: string
  className?: string
  /** 정원보다 많이 확정된 칸을 주황으로 더해 보여 줄지 (근무자 화면은 정원까지만) */
  overflow?: boolean
  /** 빈 칸 색 (노란 공지 상자 안에서는 연한 노랑) */
  track?: string
  /** ✏️ 정기 개선 2026-12-11 06:35: 대기 중인 지원자 수 — 확정하면 찰 칸을 연하게 (남은 자리까지만) */
  pending?: number
}) {
  const cap = Math.max(0, max)
  const filled = Math.max(0, overflow ? value : Math.min(value, cap))
  const slots = Math.max(cap, filled)
  // ✏️ 정기 개선 2026-12-11 06:35: 대기 칸 = 남은 자리와 대기 인원 중 작은 쪽 (정원을 넘겨 그리지 않음)
  const wait = Math.max(0, Math.min(Math.floor(pending), cap - filled))
  // 예전: const label = `${cap}명 중 ${filled}명`
  const label = `${cap}명 중 ${filled}명${wait > 0 ? ` · 대기 ${wait}명` : ''}`
  if (slots === 0 || slots > SLOT_MAX) {
    const pct = Math.min(100, Math.round((filled / Math.max(cap, 1)) * 100))
    return (
      <span className={`block ${height} overflow-hidden rounded-full ${track} ${className}`} role="img" aria-label={label}>
        <span className={`block h-full origin-left animate-grow rounded-full transition-[width] duration-500 ${color}`} style={{ width: `${pct}%` }} />
      </span>
    )
  }
  return (
    <span className={`flex ${slots > 20 ? 'gap-[2px]' : 'gap-[3px]'} ${height} ${className}`} role="img" aria-label={label} data-slots={slots} data-filled={filled} data-wait={wait > 0 ? wait : undefined}>
      {Array.from({ length: slots }, (_, i) => {
        const on = i < filled
        const extra = i >= cap
        // ✏️ 정기 개선 2026-12-11 06:35: 확정 칸 바로 뒤 대기 칸 — 연한 바탕 + 안쪽 테두리, 확정 칸이 다 찬 뒤 톡 (0.25초)
        const waitSlot = !on && i < filled + wait
        if (waitSlot)
          return (
            <span
              key={i}
              className="block h-full min-w-0 flex-1 animate-[pop_0.25s_var(--ease-spring)_both] rounded-full bg-brand-100 ring-1 ring-brand-300 ring-inset motion-reduce:animate-none"
              style={{ animationDelay: `${0.25 + Math.min(i, 30) * 0.025}s` }}
              data-wait-slot
            />
          )
        return (
          <span
            key={i}
            className={`block h-full min-w-0 flex-1 rounded-full transition-colors duration-500 ${on ? `origin-left animate-grow ${extra ? 'bg-amber-400' : color}` : track}`}
            style={on ? { animationDelay: `${0.15 + Math.min(i, 30) * 0.025}s` } : undefined}
          />
        )
      })}
    </span>
  )
}
