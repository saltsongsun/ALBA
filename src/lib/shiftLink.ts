// ✏️ 새 파일 (사용자 요청 2026-12-12 "근무변경 답 기다림 실질적으로 3명인데 두번하니까 6명으로 떠 · 연동 되게해줘")
// 같은 근무자·같은 공고에 '답 기다림' 근무시간 변경 요청이 둘 이상일 때, 같은 날을 다루는 요청인지 가려냄.
// 예: 공고 시간을 고쳐 '전체 일정' 요청이 간 뒤 출퇴근 탭에서 '오늘만' 요청을 또 보냄 → 하루짜리 공고면 같은 질문
// 서버(요청 보낼 때·답할 때 예전 요청 정리)와 화면(사람 수·카드)이 같은 기준을 씀 · DB 구조는 그대로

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
