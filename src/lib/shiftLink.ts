// ✏️ 새 파일 (사용자 요청 2026-12-12 "근무변경 답 기다림 실질적으로 3명인데 두번하니까 6명으로 떠 · 연동 되게해줘")
// 같은 근무자·같은 공고에 '답 기다림' 근무시간 변경 요청이 둘 이상일 때, 같은 날을 다루는 요청인지 가려냄.
// 예: 공고 시간을 고쳐 '전체 일정' 요청이 간 뒤 출퇴근 탭에서 '오늘만' 요청을 또 보냄 → 하루짜리 공고면 같은 질문
// 서버(요청 보낼 때·답할 때 예전 요청 정리)와 화면(사람 수·카드)이 같은 기준을 씀 · DB 구조는 그대로

import { workOver } from './pay' // ✏️ 사용자 요청 2026-12-12: 바뀐 시간도 끝났는지 (waitingAsk)

type Ask = { id: string; job_id: string; user_id: string; work_date: string | null; start_time: string; end_time: string; created_at: string }

const hm = (t: string) => t.slice(0, 5)

/**
 * a(새로 보냈거나 방금 답한 요청)와 함께 정리할 b인지: 같은 사람·같은 공고 · b가 a가 다루는 날 안에 있음 · b가 더 예전이거나 시간이 같음.
 * a가 '전체 일정'이면 그날만 요청도 다룸 · a가 그날만이면 같은 날, 그리고 하루짜리 공고(singleDay)의 '전체 일정'
 */
export function linkedAsk(a: Ask, b: Ask, singleDay: boolean): boolean {
  if (a.id === b.id || a.job_id !== b.job_id || a.user_id !== b.user_id) return false
  const covers = a.work_date === null || a.work_date === b.work_date || (singleDay && b.work_date === null)
  return covers && (b.created_at <= a.created_at || (hm(a.start_time) === hm(b.start_time) && hm(a.end_time) === hm(b.end_time)))
}

/** 화면에 보일 답 기다림 요청: 사람·공고마다 새 요청에 가려진 예전 요청은 뺌 (새것부터) */
export function latestAsks<T extends Ask>(rows: T[], singleDayOf: (jobId: string) => boolean): T[] {
  const keep: T[] = []
  for (const r of [...rows].sort((x, y) => y.created_at.localeCompare(x.created_at))) {
    if (!keep.some((k) => linkedAsk(k, r, singleDayOf(r.job_id)))) keep.push(r)
  }
  return keep
}

/**
 * ✏️ 사용자 요청 2026-12-12 "관리자가 일정변경이 된거면 종료를 안누름이 아니라 변경동의가 나와야지" — 새로 추가:
 * 그날 지금 시간(동의 전 시간)으로는 끝났지만, 더 늦게 끝나는 근무시간 변경 요청에 답을 기다리는 중이면 그 요청 (가장 새것).
 * 바뀐 시간도 이미 끝났으면 undefined → 예전처럼 '종료 안 누름'. 관리자 홈 카드·다른 회사 칩·근무자 상세가 같은 기준을 씀
 */
export function waitingAsk<T extends Pick<Ask, 'job_id' | 'user_id' | 'work_date' | 'start_time' | 'end_time' | 'created_at'>>(
  asks: T[],
  jobId: string,
  userId: string,
  day: string,
  now = Date.now(),
): T | undefined {
  const hit = asks
    .filter((a) => a.job_id === jobId && a.user_id === userId && (a.work_date === null || a.work_date === day))
    .sort((x, y) => y.created_at.localeCompare(x.created_at))[0]
  return hit && !workOver({ start_time: hit.start_time, end_time: hit.end_time }, day, now) ? hit : undefined
}

/**
 * ✏️ 정기 개선 2026-12-12 21:35 (새로 추가): 바뀌는 근무시간을 짧게 — 시작이 같으면 '18:30까지로', 다르면 '10:00~18:30으로'
 * 내 근무의 '바꿀지 답해 주세요' 칩 · 근무 종료 안내 상자 · 어느 화면에서나 뜨는 맨 위 안내가 같은 말을 씀
 */
export function askToText(c: { prev_start: string; start_time: string; end_time: string }): string {
  return hm(c.start_time) === hm(c.prev_start) ? `${hm(c.end_time)}까지로` : `${hm(c.start_time)}~${hm(c.end_time)}으로`
}
