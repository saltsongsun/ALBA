'use client'

// ✏️ 정기 개선 2026-12-07 05:35: 관리자 홈(/admin)은 그 화면 모양 회색 자리 (제목·새 공고 버튼·확인할 일·숫자 칸 2×2)
//   예전: 모든 관리자 화면이 <Skeleton cards={4} /> — 다른 화면(운영 센터·인사이트·커뮤니티 등)은 지금도 그대로
import { usePathname } from 'next/navigation'
import Skeleton, { AdminHomeSkeleton } from '@/components/Skeleton'

export default function Loading() {
  const path = usePathname()
  if (path === '/admin') return <AdminHomeSkeleton />
  return <Skeleton cards={4} />
}
