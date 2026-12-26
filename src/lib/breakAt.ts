// ✏️ 정기 개선 2026-12-24 00:35 — 새 파일: 공고에 적힌 휴게 글(예: '12:00~13:00 점심')을 그날의 실제 시각으로
//   근무 시간 막대(DayTrack · 근무자 '근무 중' 막대)에 쉬는 시간 칸을 그릴 때 씀
//   - 담당자가 공고에 적은 글 그대로 읽기만 (근무 시간·급여 계산 규칙은 그대로 · 휴게 시간을 빼는 계산은 기존 그대로)
//   - 밤샘 근무(22:00~06:00)의 '02:00~03:00'처럼 시작보다 이른 휴게는 다음 날로
//   - 근무 시간 안에 들어오지 않으면(글이 이상하거나 다른 날 시간) 그리지 않음
import { breakWindow, siteConditions } from './conditions'
import { kstAt } from './time'
import type { JobCondition } from './types'

export type BreakAt = {
  /** 휴게 시작·끝 (ISO) */
  startAt: string
  endAt: string
  /** 글자로 보일 'HH:MM' (서버 KST 기준) */
  start: string
  end: string
}

const DAY = 86_400_000

export function breakAt(conds: JobCondition[] | null | undefined, workDate: string, startAt: Date, endAt: Date): BreakAt | null {
  const { brk } = siteConditions(conds)
  const win = brk ? breakWindow(brk.value) : null
  if (!win) return null
  let s = kstAt(workDate, win.start)
  let e = kstAt(workDate, win.end)
  if (s.getTime() < startAt.getTime()) {
    s = new Date(s.getTime() + DAY)
    e = new Date(e.getTime() + DAY)
  }
  if (s.getTime() < startAt.getTime() || e.getTime() > endAt.getTime()) return null
  return { startAt: s.toISOString(), endAt: e.toISOString(), start: win.start, end: win.end }
}
