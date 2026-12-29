'use client'

// ✏️ 정기 개선 2026-12-07 05:35: 관리자 홈(/admin)은 그 화면 모양 회색 자리 (제목·새 공고 버튼·확인할 일·숫자 칸 2×2)
//   예전: 모든 관리자 화면이 <Skeleton cards={4} /> — 다른 화면(운영 센터·인사이트·커뮤니티 등)은 지금도 그대로
import { usePathname } from 'next/navigation'
// ✏️ 정기 개선 2026-12-29 12:35: 인사이트(/admin/insights)도 그 화면 모양 회색 자리 — 같은 로딩 자리에서 주소로만 고름 (없는 화면 404 그대로)
//   예전 줄: import Skeleton, { AdminHomeSkeleton } from '@/components/Skeleton'
// ✏️ 정기 개선 2026-12-30 00:35: 커뮤니티 관리(/admin/community)도 그 화면 모양 회색 자리 (AdminCommunitySkeleton 더함 · 예전 줄: import Skeleton, { AdminHomeSkeleton, InsightsSkeleton } from '@/components/Skeleton')
import Skeleton, { AdminCommunitySkeleton, AdminHomeSkeleton, InsightsSkeleton } from '@/components/Skeleton'

export default function Loading() {
  const path = usePathname()
  if (path === '/admin') return <AdminHomeSkeleton />
  if (path === '/admin/insights') return <InsightsSkeleton /> // ✏️ 정기 개선 2026-12-29 12:35 (새 줄)
  if (path === '/admin/community') return <AdminCommunitySkeleton /> // ✏️ 정기 개선 2026-12-30 00:35 (새 줄)
  return <Skeleton cards={4} />
}
