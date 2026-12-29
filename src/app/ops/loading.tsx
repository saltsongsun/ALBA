// ✏️ 정기 개선 2026-12-29 21:35 — 새 파일: 운영센터(/ops)를 불러오는 동안 그 화면 모양 회색 자리 (OpsSkeleton)
//   예전: 이 폴더에 로딩 자리가 없어 누른 뒤 화면이 바뀔 때까지 아무 표시가 없었음 · 머리줄(운영센터 · 관리자 화면 · 로그아웃)은 그대로 보임
//   움직임 줄이기 설정이면 반짝임 멈춤 (.skeleton · globals.css)
import { OpsSkeleton } from '@/components/Skeleton'

export default function Loading() {
  return <OpsSkeleton />
}
