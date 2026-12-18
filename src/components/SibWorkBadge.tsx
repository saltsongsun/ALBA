/**
 * ✏️ 정기 개선 2026-12-18 17:35 (새로 만든 파일 · 예전: 없음)
 * 지원자 탭(관리자): 내가 함께 맡은 다른 회사에서 이 지원자가 일한 날 — 배지 하나로 짧게
 * - 회사는 내가 소속된 곳만 (최고 관리자로 둘러보는 회사·지금 보는 회사는 빼고) · 이 회사만 맡은 관리자에겐 안 보임 (서버에서 거름)
 * - 회사 한 곳: '다른 회사 둘째 3일' · 여러 곳: '내 다른 회사 2곳 · 5일' (근무자 명단·근무자 정보 칩과 같은 말)
 * - 좁은 카드에선 회사 이름만 줄여서(…) 한 줄 유지 · 0.25초 톡 · 움직임 줄이기면 없음
 */
import { companyParts } from './CompanyMark'

export type SibWork = { name: string; days: number }

export default function SibWorkBadge({ rows }: { rows: SibWork[] | undefined }) {
  if (!rows?.length) return null
  const total = rows.reduce((n, r) => n + r.days, 0)
  const one = rows.length === 1 ? rows[0] : null
  return (
    <span
      className="badge max-w-full animate-pop gap-1 bg-brand-50 text-brand-700 [animation-duration:250ms] motion-reduce:animate-none"
      title={`내가 함께 맡은 다른 회사에서 일한 날 · ${rows.map((r) => `${r.name} ${r.days}일`).join(' · ')}`}
      data-app-sib={rows.length}
    >
      {one ? (
        <>
          {/* 칸 사이 띄어쓰기: 화면 읽기·복사할 때 '다른 회사 둘째 3일'로 (보이는 간격은 gap) */}
          <span className="shrink-0">다른 회사</span>{' '}
          <b className="min-w-0 truncate font-bold">{companyParts(one.name).core}</b>{' '}
          <span className="shrink-0">{one.days}일</span>
        </>
      ) : (
        <span className="whitespace-nowrap">
          내 다른 회사 {rows.length}곳 · {total}일
        </span>
      )}
    </span>
  )
}
