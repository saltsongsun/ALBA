'use client'

import { usePathname } from 'next/navigation'
import Skeleton, { MeSkeleton, ReviewSkeleton } from '@/components/Skeleton'

/** 내 근무를 불러오는 동안: 내 근무 화면 모양(인사 · 오늘의 근무 카드 · 이번 주 칸) · 그 밖의 하위 화면(후기 쓰기 등)은 일반 카드 */
export default function Loading() {
  const path = usePathname()
  // ✏️ 정기 개선 2026-11-30 10:36: 후기 남기기(/me/review/공고)는 그 화면 모양 (예전: 일반 카드 둘 · 다른 하위 화면은 그대로)
  if (path.startsWith('/me/review/')) return <ReviewSkeleton />
  return path === '/me' ? <MeSkeleton /> : <Skeleton cards={2} />
}
