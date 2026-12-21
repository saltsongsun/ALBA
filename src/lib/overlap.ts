import { dateList, kstAt } from './time'
import type { DayTimes, Job } from './types' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): DayTimes 추가
import { jobDay } from './pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (새로 추가)

// ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times(날짜별 시간)도 받음 (없으면 예전과 같음)
export type Shift = Pick<Job, 'start_date' | 'end_date' | 'start_time' | 'end_time'> & {
  day_times?: DayTimes | null
  /** 여러 날 행사에서 고른 날짜 (null이면 전체) */
  dates?: string[] | null
}

/** 근무하는 날마다 [시작, 끝] (밤을 넘기면 다음 날까지) */
function windows(s: Shift): [number, number][] {
  const days = s.dates?.length ? s.dates : dateList(s.start_date, s.end_date)
  return days.map((d) => {
    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간으로 · 예전: kstAt(d, s.start_time) / kstAt(d, s.end_time)
    const t = jobDay(s, d)
    const a = kstAt(d, t.start_time).getTime()
    let b = kstAt(d, t.end_time).getTime()
    if (b <= a) b += 24 * 3600_000
    return [a, b]
  })
}

/** 두 근무가 시간이 겹치는지 (같은 날 같은 시간대). 겹치면 처음 겹치는 시각(ISO), 아니면 null */
export function overlapDay(a: Shift, b: Shift): string | null {
  const wb = windows(b)
  for (const [s, e] of windows(a)) {
    const hit = wb.find(([s2, e2]) => s < e2 && s2 < e)
    if (hit) return new Date(Math.max(s, hit[0])).toISOString()
  }
  return null
}

/**
 * ✏️ 정기 개선 2026-12-07 14:35: 시간은 안 겹치지만 앞뒤로 가까이 붙은 근무 (같은 날 다른 근무를 이어 할 때 이동 시간 보라고).
 * 두 근무 사이가 maxMin분 안인 때 중 가장 짧은 것: gap(분) · first('a'면 a가 먼저 끝나고 b 시작) · at(a 근무가 시작하는 시각, 날짜 표시용).
 * since(ms)보다 먼저 끝난 a 근무 날은 셈하지 않음 (지난 날). 시간이 겹치는 근무는 overlapDay로 따로 봄 → 여기선 null
 */
export function nearGap(a: Shift, b: Shift, maxMin: number, since = 0): { gap: number; first: 'a' | 'b'; at: string } | null {
  const wb = windows(b)
  let best: { gap: number; first: 'a' | 'b'; at: string } | null = null
  for (const [s, e] of windows(a)) {
    if (e < since) continue
    for (const [s2, e2] of wb) {
      if (s < e2 && s2 < e) return null
      const first: 'a' | 'b' = s2 >= e ? 'a' : 'b'
      const gap = Math.round((first === 'a' ? s2 - e : s - e2) / 60_000)
      if (gap > maxMin || (best && best.gap <= gap)) continue
      best = { gap, first, at: new Date(s).toISOString() }
    }
  }
  return best
}

/**
 * ✏️ 정기 개선 2026-12-07 17:35: 처음 겹치는 날의 두 근무 시각과 겹치는 길이 (공고 화면 '같은 시간에 잡힌 근무' 막대·'n시간 겹쳐요'용).
 * overlapDay와 같은 순서로 찾음 (같은 날을 가리키게) · 겹치지 않으면 null
 */
export function overlapWin(a: Shift, b: Shift): { a: [number, number]; b: [number, number]; min: number } | null {
  const wb = windows(b)
  for (const [s, e] of windows(a)) {
    const hit = wb.find(([s2, e2]) => s < e2 && s2 < e)
    if (hit) return { a: [s, e], b: hit, min: Math.round((Math.min(e, hit[1]) - Math.max(s, hit[0])) / 60_000) }
  }
  return null
}

/**
 * ✏️ 정기 개선 2026-12-07 20:35: 겹치는 날을 모두 (내 근무 화면 '확정된 근무끼리 시간이 겹쳐요' 칸용 — 첫날 + '외 n일').
 * a 근무 날마다 b와 겹치는 구간이 있으면 { a, b, min } · 겹치는 구간이 since(ms)보다 먼저 끝난 날은 뺌 (지난 일)
 * (overlapWin과 같은 순서 — 첫 항목이 overlapWin과 같은 날)
 */
export function overlapAll(a: Shift, b: Shift, since = 0): { a: [number, number]; b: [number, number]; min: number }[] {
  const wb = windows(b)
  const out: { a: [number, number]; b: [number, number]; min: number }[] = []
  for (const [s, e] of windows(a)) {
    const hit = wb.find(([s2, e2]) => s < e2 && s2 < e)
    if (!hit || Math.min(e, hit[1]) <= since) continue
    out.push({ a: [s, e], b: hit, min: Math.round((Math.min(e, hit[1]) - Math.max(s, hit[0])) / 60_000) })
  }
  return out
}

/**
 * ✏️ 정기 개선 2026-12-11 00:35 — 새로 추가: a 근무 날 가운데 아직 안 끝났고(since 뒤에 끝남) bs 어느 근무와도 시간이 안 겹치는 날 수.
 * 0이면 남은 날이 모두 내 다른 근무와 겹침 → 홈 '지원 가능만'에서 뺌 (내 확정 근무와 모든 날이 겹치는 공고는 지원해도 갈 수 없음)
 */
export function freeDays(a: Shift, bs: Shift[], since = 0): number {
  const wbs = bs.map(windows)
  return windows(a).filter(([s, e]) => e > since && !wbs.some((wb) => wb.some(([s2, e2]) => s < e2 && s2 < e))).length
}
