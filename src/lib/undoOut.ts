// ✏️ 새 파일 (사용자 요청 2026-12-12 "잘못 종료 누른 경우에도 수정할수 있게"): 근무 종료를 잘못 눌렀을 때 되돌리기 — 화면·서버가 함께 쓰는 값

/** 근무자가 직접 되돌릴 수 있는 시간 (근무 종료를 누르고 n분 안 · 그 뒤엔 담당자에게 정정 요청) */
export const UNDO_OUT_MIN = 10

/** 되돌린 기록의 메모 앞말 (관리자 출퇴근 탭 '종료 취소함' 배지가 이 말로 찾음) */
export const UNDO_OUT_NOTE = '종료 취소'

/** 이 메모에 종료 취소 기록이 있는지 */
export const wasUndone = (note: string | null | undefined) => !!note && note.includes(`${UNDO_OUT_NOTE} (`)
