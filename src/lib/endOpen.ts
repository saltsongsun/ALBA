// ✏️ 사용자 요청 2026-12-29 (새 파일): 끝나는 시간을 모르는 공고 ('행사 끝날 때까지')
//   예) 행사가 몇 시에 끝날지 모를 때 — 공고·계약서에는 '10:00 ~ 끝날 때까지 (예정 18:00)'
//   법: 근로기준법 제17조·기간제법 제17조는 계약서에 근로시간(시업·종업)을 적게 함 → 종료를 아예 비우지 않고 '예정 종료'를 꼭 적음
//   급여: 예정 종료가 지나도 출퇴근 기록대로 계산 (연장 동의를 따로 묻지 않음 · 일한 시간은 모두 지급 — 근로기준법 제43조)
//   DB 칸을 새로 만들지 않음: 공고의 '추가 조건'(jobs.conditions) 안 한 줄로 저장 (역할·일 특징과 같은 방식)
//   → 예전 공고(이 줄 없음)는 하나도 바뀌지 않음
import type { JobCondition } from './types'
import { ROLE_LABEL } from './roles'
import { TRAIT_LABEL } from './traits'

export const END_OPEN_LABEL = '종료 시각'
export const END_OPEN_VALUE = '행사 끝날 때까지'

/** 끝나는 시간을 모르는 공고인지 (추가 조건에 '종료 시각: 행사 끝날 때까지' 줄이 있으면) */
export function isEndOpen(job: { conditions?: JobCondition[] | null } | null | undefined): boolean {
  const all = Array.isArray(job?.conditions) ? job.conditions : []
  return all.some((c) => c?.label === END_OPEN_LABEL && c?.value === END_OPEN_VALUE)
}

/** 추가 조건에서 이 줄을 뺀 나머지 (화면·글에 같은 말을 두 번 보이지 않게)
 *  이름과 값이 둘 다 같은 줄만 뺌 — 관리자가 직접 '종료 시각: …'처럼 적은 다른 줄은 그대로 둠 */
export function withoutEndOpen(conditions: JobCondition[] | null | undefined): JobCondition[] {
  return (Array.isArray(conditions) ? conditions : []).filter((c) => !(c?.label === END_OPEN_LABEL && c?.value === END_OPEN_VALUE))
}

/** 이 줄을 넣거나 뺌 · 다른 줄 순서는 그대로 · 조건은 최대 15줄
 *  15줄이 꽉 찼으면 맨 뒤 '일반' 줄 하나만 비움 (역할·일 특징 줄은 지킴 — 이 줄이 급여 계산에 쓰여서 잘리면 안 됨) */
export function withEndOpen(conditions: JobCondition[] | null | undefined, on: boolean): JobCondition[] {
  const rest = withoutEndOpen(conditions)
  if (!on) return rest
  while (rest.length >= 15) {
    let i = rest.length - 1
    while (i >= 0 && (rest[i]?.label === ROLE_LABEL || rest[i]?.label === TRAIT_LABEL)) i--
    if (i < 0) break
    rest.splice(i, 1)
  }
  return [...rest, { label: END_OPEN_LABEL, value: END_OPEN_VALUE }]
}

/** 계약서 '근무시간' 뒤에 붙는 말 (끝나는 시간을 모르는 공고만 · 아니면 '') */
export const END_OPEN_DOC_NOTE = ' · 실제 종료가 예정과 다르면 출퇴근 기록에 따라 실제 근로시간으로 계산하여 지급'

// ✏️ 정기 개선 2026-12-29 19:35 — 새로 추가: 관리자 화면도 근무자 화면(data.ts overdueShiftFor)과 같은 기준으로
//   '행사 끝날 때까지' 공고는 예정 종료가 지나도 3시간 안이고, 출근한 뒤 담당자가 그 사람에게 '🏁 근무 종료 확인'을 안 보냈으면
//   아직 '종료 안 누름'으로 재촉하지 않음 (행사가 길어져 일하는 중일 수 있어서) · 3시간이 지나거나 버튼을 보내면 예전처럼 '종료 안 누름'
export const END_OPEN_GRACE_MS = 3 * 3_600_000

/** 예정 종료가 지났지만 아직 조용히 둘 사람인지 (schedEndMs: 그 사람 예정 종료 · asked: 출근한 뒤 근무 종료 버튼을 받았는지) */
export function endOpenCalm(job: { conditions?: JobCondition[] | null } | null | undefined, schedEndMs: number, asked: boolean, now = Date.now()): boolean {
  return isEndOpen(job) && !asked && now < schedEndMs + END_OPEN_GRACE_MS
}
