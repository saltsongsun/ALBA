// ✏️ 정기 개선 2026-12-22 23:35 (새 파일): 역할 공고 칩 하나 — '내 근무' 카드·관리자 대시보드에서 같이 씀
//   · 한 행사를 역할별 공고로 나누면(사용자 요청 #187) 제목이 같은 공고가 여러 개 → 어느 역할인지 칩으로 바로 구별
//   · 역할 줄이 없는 예전 공고는 아무것도 안 그림 (화면 그대로)
//   · 색·모양은 홈 공고 카드·관리자 공고 목록의 역할 칩과 같음 (청록) · 0.25초 톡 · 움직임 줄이기면 없음
//   · 서버 화면에서 바로 씀 (상태·클릭 없음)
import { roleOf } from '@/lib/roles'
import type { JobCondition } from '@/lib/types'

export default function RoleChip({
  job,
  title,
  className = '',
}: {
  job: { conditions?: JobCondition[] | null }
  /** 길게 누르거나 마우스를 올렸을 때 보이는 설명 (없으면 '역할마다 시간·급여가 따로예요') */
  title?: string
  className?: string
}) {
  const role = roleOf(job)
  if (!role) return null
  return (
    <span
      className={`badge animate-pop bg-teal-50 align-[1px] text-teal-800 ring-1 ring-teal-200 [animation-duration:250ms] motion-reduce:animate-none ${className}`}
      data-role-tag={role}
      title={title ?? '역할마다 시간·급여가 따로예요'}
    >
      {role}
    </span>
  )
}
