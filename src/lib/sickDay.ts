// ✏️ 새 파일 (사용자 요청 2026-12-13 "근무 상태 전환과 / 첫날은 왔는데 둘째날에는 아파서 못온경우도 대응이 필요해"):
// 아프거나 다쳐서 그날(또는 그날부터 남은 날 모두) 못 오는 근무 — 근무일에서 어떤 날을 빼고 무엇을 남길지 계산 (근무자·담당자가 같은 규칙)
// · 이미 출근 기록이 있는 날은 빼지 않고 남김 (일한 날 급여·기록은 그대로)
// · 남는 날이 하나도 없으면(일한 날도 없음) 확정 취소 — 근무일을 빈 목록([])으로 두면 '모든 날 가능'으로 읽히므로 절대 빈 목록을 저장하지 않음
// · 남는 날이 지난 날(일한 날)뿐이어도 확정은 그대로 둠 (근무 기록이 있으면 취소할 수 없으므로)

export type SickDayPlan = {
  /** 빠지는 날 (날짜 순) */
  removed: string[]
  /** 남는 근무일 (지원서에 저장할 값 · 행사 모든 날과 같으면 null) — cancel이면 의미 없음 */
  next: string[] | null
  /** 남는 날이 없어 확정을 취소함 */
  cancel: boolean
  /** 오늘 뒤로 남은 근무일 (안내 글에 씀) */
  ahead: string[]
}

export function sickDayPlan({
  all,
  mine,
  day,
  rest,
  worked,
  today,
}: {
  /** 행사 모든 날 */
  all: string[]
  /** 지원서에 고른 날 (없거나 빈 목록이면 모든 날) */
  mine: string[] | null
  /** 못 오는 날 */
  day: string
  /** 이날 뒤로 남은 날도 모두 못 옴 */
  rest: boolean
  /** 출근 기록이 있는 날 */
  worked: string[]
  /** 오늘 (한국 날짜) */
  today: string
}): SickDayPlan {
  const before = (mine?.length ? mine : all).filter((d) => all.includes(d))
  const removed = before.filter((d) => (d === day || (rest && d > day)) && !worked.includes(d)).sort()
  const keep = [...new Set([...before.filter((d) => !removed.includes(d)), ...worked.filter((d) => all.includes(d))])].sort()
  const cancel = keep.length === 0
  return {
    removed,
    next: cancel ? null : keep.length === all.length && all.every((d) => keep.includes(d)) ? null : keep,
    cancel,
    ahead: keep.filter((d) => d >= today && d !== day),
  }
}
