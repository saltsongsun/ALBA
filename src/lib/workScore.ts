// ✏️ 사용자 요청 2027-01-01 "점수도 넣어서 레벨시스템 고도화" — 새 파일
/**
 * 성실 점수 (100점 만점) — 레벨(쌓이는 경험치)과 따로 보는 '얼마나 믿고 맡길 수 있나' 점수.
 * 따로 저장하지 않고 이미 있는 출퇴근·확정 기록으로 그때그때 셈 (DB를 바꾸지 않음) · 급여·확정에는 쓰지 않음.
 * 재료는 관리자 화면 '근무 n일 · 지각 · 노쇼 · 귀가 조치' 줄과 같은 숫자 (lib/reliability) — 담당자가 줄을 보고 점수를 맞춰 볼 수 있게.
 *   점수 = 확정된 날 출근 비율 × 60 + 정시 출근 비율 × 40 − 불성실 귀가 조치 1번당 10 (0~100)
 *   기록이 3일보다 적으면 점수를 내지 않음 (한두 번으로 정해지지 않게)
 * 관리자에게는 그 회사 기록만으로 센 점수만 보임 (회사별 자료 분리) · 근무자 본인은 모든 회사 기록으로 센 점수를 봄.
 * 이 파일은 화면(클라이언트)에서도 쓰므로 서버 전용 코드를 넣지 않음.
 */

/** reliability.ts 의 Reliability 와 같은 모양 (서버 전용 파일을 화면에서 부르지 않으려고 따로 적음) */
export type ScoreInput = { days: number; late: number; noShow: number; dismissed: number }

export type WorkScoreTone = 'great' | 'good' | 'ok' | 'low'

export type WorkScore = {
  score: number
  tone: WorkScoreTone
  /** 근무자에게 보이는 한마디 */
  grade: string
  worked: number
  noShow: number
  /** 정시 출근한 날 (근무한 날 − 지각) */
  onTime: number
  late: number
  dismissed: number
}

/** 점수를 내기 시작하는 기록 수 (근무한 날 + 노쇼한 날) */
export const SCORE_MIN = 3

export const SCORE_RULE = '확정된 날 출근 60점 + 정시 출근 40점 (100점 만점)'

const GRADE: Record<WorkScoreTone, string> = { great: '최고예요', good: '좋아요', ok: '보통이에요', low: '조금 더 힘내요' }

export function toneOf(score: number): WorkScoreTone {
  return score >= 95 ? 'great' : score >= 85 ? 'good' : score >= 70 ? 'ok' : 'low'
}

export function scoreOf(r: ScoreInput | null | undefined): WorkScore | null {
  if (!r) return null
  const worked = Math.max(0, r.days)
  const noShow = Math.max(0, r.noShow)
  if (worked + noShow < SCORE_MIN) return null
  const late = Math.min(worked, Math.max(0, r.late))
  const came = worked / (worked + noShow)
  const punctual = worked ? (worked - late) / worked : 0
  const score = Math.max(0, Math.min(100, Math.round(100 * (0.6 * came + 0.4 * punctual)) - 10 * Math.max(0, r.dismissed)))
  const tone = toneOf(score)
  return { score, tone, grade: GRADE[tone], worked, noShow, onTime: worked - late, late, dismissed: Math.max(0, r.dismissed) }
}

/** 글자 색 (근무자·관리자 화면 같은 색) */
export const SCORE_TEXT: Record<WorkScoreTone, string> = {
  great: 'text-emerald-700',
  good: 'text-emerald-700',
  ok: 'text-amber-700',
  low: 'text-rose-600',
}
/** 막대 색 */
export const SCORE_BAR: Record<WorkScoreTone, string> = {
  great: 'bg-emerald-500',
  good: 'bg-emerald-400',
  ok: 'bg-amber-400',
  low: 'bg-rose-400',
}
/** 작은 배지 바탕 */
export const SCORE_BADGE: Record<WorkScoreTone, string> = {
  great: 'bg-emerald-50 text-emerald-700',
  good: 'bg-emerald-50 text-emerald-700',
  ok: 'bg-amber-50 text-amber-700',
  low: 'bg-rose-50 text-rose-600',
}

/** 길게 누르면 보이는 설명 '출근 10/10일 · 정시 9/10' (귀가 조치가 있으면 덧붙임) */
export function scoreDetail(s: WorkScore): string {
  return `출근 ${s.worked}/${s.worked + s.noShow}일 · 정시 ${s.onTime}/${s.worked}${s.dismissed ? ` · 귀가 조치 ${s.dismissed}` : ''}`
}

/** 점수를 올리는 데 가장 도움이 되는 한마디 (노쇼 → 지각 순 · 없으면 null) */
export function scoreTip(s: WorkScore): string | null {
  if (s.score >= 95) return null
  if (s.noShow > 0) return '못 가는 날은 미리 ‘못 가요’를 눌러 주세요'
  if (s.late > 0) return '시작 시각 전에 출근을 눌러 주세요'
  return null
}

// ✏️ 정기 개선 2027-01-01 03:35 — 새로 추가: 다음 근무를 제시간에 하면 몇 점이 되나 (내 근무 레벨 카드 '다음 근무 제시간에 출근하면 76점')
/** 다음 근무 하루를 정시에 출근했을 때의 점수 · 지금보다 오르지 않으면 null (100점·귀가 조치만 남은 경우 등) */
export function scoreAfterOnTime(s: WorkScore): number | null {
  const n = scoreOf({ days: s.worked + 1, late: s.late, noShow: s.noShow, dismissed: s.dismissed })
  return n && n.score > s.score ? n.score : null
}
