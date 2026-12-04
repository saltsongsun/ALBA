// ✏️ 정기 개선 2026-12-04 19:36: 새 파일 — 정산 화면 '새 계좌' 표시 기준 (근무자 상세 '최근 변경'과 같은 14일)
import { kstDate } from './time'

/** 근무자가 급여 계좌를 넣거나 바꾼 지 이 기간 안이면 정산 화면에 '새 계좌' (예전 계좌로 잘못 보내는 실수 막기) */
export const NEW_ACCOUNT_MS = 14 * 86_400_000

/** 최근 14일 안에 계좌를 넣거나 바꿨으면 그 날짜('12/3' 꼴 짧은 날짜), 아니면 null */
export function newAccountDate(changedAt: string | null | undefined, now = Date.now()): string | null {
  if (!changedAt) return null
  const t = new Date(changedAt).getTime()
  if (!Number.isFinite(t) || now - t > NEW_ACCOUNT_MS || t - now > 60_000) return null
  const [, m, d] = kstDate(new Date(t)).split('-').map(Number)
  return `${m}/${d}`
}
