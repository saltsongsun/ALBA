import type { XpState } from '@/lib/xp'
import { scoreDetail, type WorkScore } from '@/lib/workScore' // ✏️ 사용자 요청 2027-01-01: 성실 점수 (새로 추가)

/**
 * 관리자 화면의 병아리 레벨 배지 'Lv.n' (명단 · 대시보드 대기 카드 · 지원자 탭 · 이전 근무자에게 모집 알리기) — 이 회사 기록으로 센 레벨 (lib/xpCompany).
 * Lv.3부터는 조금 진하게 (믿음직한 사람이 바로 눈에 띄게) · 길게 누르면 단계 이름과 기준
 */
// ✏️ 사용자 요청 2027-01-01 "점수도 넣어서 레벨시스템 고도화": 성실 점수가 있으면 배지 뒤에 ' · 96점' (이 회사 기록만 · 70점 아래는 빨간 글씨)
//   점수 글자는 ::after로 붙여 배지 글자('Lv.n')와 data-level은 그대로 · 길게 누르면 출근·정시 기록까지
//   예전: x 는 레벨·단계 이름만 · title `${단계} · 우리 회사 기록으로 센 레벨` · aria-label `레벨 n 단계`
export default function LevelBadge({
  x,
}: {
  x: (Pick<XpState, 'level'> & { stage: Pick<XpState['stage'], 'name'>; score?: WorkScore | null }) | null | undefined
}) {
  if (!x) return null
  const sc = x.score
  return (
    <span
      className={`badge tabular-nums ${x.level >= 3 ? 'bg-amber-100 text-amber-800' : 'bg-amber-50 text-amber-700'} ${sc ? `after:content-[attr(data-score-text)] after:font-semibold ${sc.tone === 'low' ? 'after:text-rose-600' : sc.tone === 'ok' ? '' : 'after:text-emerald-700'}` : ''}`}
      title={`${x.stage.name} · 우리 회사 기록으로 센 레벨${sc ? ` · 성실 ${sc.score}점 (${scoreDetail(sc)})` : ''}`}
      aria-label={`레벨 ${x.level} ${x.stage.name}${sc ? ` · 성실 점수 ${sc.score}점` : ''}`}
      data-level={x.level}
      data-score={sc?.score}
      data-score-text={sc ? `\u00a0· ${sc.score}점` : undefined}
    >
      Lv.{x.level}
    </span>
  )
}
