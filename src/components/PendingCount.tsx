'use client'

// ✏️ 정기 개선 2026-12-08 17:35: 새 파일 — 칩(Link) 안의 숫자. 누른 뒤 다음 화면을 불러오는 동안 숫자 자리에 작은 동그라미가 돌아감
import { useLinkStatus } from 'next/link'

/**
 * Link 안에 넣는 숫자 (예: 회사 칩 '테스트 3'의 3)
 * 눌러서 불러오는 동안: 같은 자리에 작은 동그라미 (칩 너비가 거의 안 바뀌게 숫자 너비만큼) · 움직임 줄이기면 돌지 않음
 */
export default function PendingCount({ n, className = '' }: { n: number; className?: string }) {
  const { pending } = useLinkStatus()
  return (
    <span className={`relative inline-flex min-w-[1ch] justify-center tabular-nums ${className}`} data-pending={pending ? '' : undefined}>
      <span className={pending ? 'invisible' : undefined}>{n}</span>
      {pending && (
        <span
          aria-hidden
          className="absolute top-1/2 left-1/2 size-3 -translate-1/2 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
        />
      )}
    </span>
  )
}
