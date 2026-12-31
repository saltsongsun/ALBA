// ✏️ 정기 개선 2027-01-01 02:35 새 파일
// 성실 점수가 생기기 전 '근무 3번' 중 몇 번 했는지 점 3개로 (채운 점 = 기록된 날) — 내 근무 레벨 카드 · 공고 지원 칸이 같이 씀
// 점은 하나씩 0.25초 톡 나타남 (60ms씩 차례로) · 움직임 줄이기면 바로 · 숫자 글자는 옆에 따로 있으므로 점은 화면 읽기에서 뺌
import { SCORE_MIN } from '@/lib/workScore'

export default function ScoreDots({ n, max = SCORE_MIN }: { n: number; max?: number }) {
  const filled = Math.max(0, Math.min(n, max))
  return (
    <span aria-hidden className="inline-flex shrink-0 items-center gap-1" data-score-dots={filled}>
      {Array.from({ length: max }, (_, i) => (
        <span
          key={i}
          className={`size-1.5 rounded-full ${i < filled ? 'animate-[pop_0.25s_var(--ease-spring)_both] bg-amber-400 motion-reduce:animate-none' : 'bg-line'}`}
          style={i < filled ? { animationDelay: `${i * 60}ms` } : undefined}
          data-score-dot={i < filled ? 'on' : 'off'}
        />
      ))}
    </span>
  )
}
