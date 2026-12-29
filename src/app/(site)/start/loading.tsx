// ✏️ 정기 개선 2026-12-29 22:35 — 새 파일: '회사로 시작하기'(/start)를 불러오는 동안 그 화면 모양 회색 자리 (StartSkeleton)
//   예전: 이 폴더에 로딩 자리가 없어 누른 뒤 화면이 바뀔 때까지 아무 표시가 없었음 · 머리줄은 그대로 보임
//   /start/wait는 자기 회색 자리(JoinWaitSkeleton)를 그대로 씀 · 움직임 줄이기 설정이면 반짝임 멈춤 (.skeleton · globals.css)
import { StartSkeleton } from '@/components/Skeleton'

export default function Loading() {
  return <StartSkeleton />
}
