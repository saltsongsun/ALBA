// ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 공고에 날짜마다 다른 근무시간 — 읽기·검사·글로 쓰기 (새 파일)
// 저장 모양: jobs.day_times = { 'YYYY-MM-DD': { start: 'HH:MM', end: 'HH:MM' } } — 기본 시간과 다른 날만, 공고 기간 안의 날만
import { jobDay, type TimeRule } from './pay'
import { dateList, fmtDate, hhmm } from './time'
import type { DayTimes } from './types'
import { isDate, isTime } from './validate'

/** 하루짜리면 날짜별 시간은 없음 · 너무 긴 기간(두 달 넘음)도 받지 않음 */
export const DAY_TIMES_MAX_DAYS = 62

/** 시작~종료를 사람이 읽는 글로 (밤샘이면 '다음날') — 계약서 '근무시간'과 같은 모양 */
export function spanText(start: string, end: string): string {
  return `${hhmm(start)} ~ ${hhmm(end) <= hhmm(start) ? '다음날 ' : ''}${hhmm(end)}`
}

/**
 * 공고 저장 칸(JSON)을 읽어 검사: 공고 기간 안의 날 · HH:MM · 기본 시간과 다른 날만 남김
 * 하루짜리 공고거나 남는 날이 없으면 null
 */
export function parseDayTimes(
  raw: string,
  range: { start_date: string; end_date: string; start_time: string; end_time: string },
): { value: DayTimes | null; error?: undefined } | { value?: undefined; error: string } {
  if (!raw.trim()) return { value: null }
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { error: '날짜별 근무시간을 다시 입력해 주세요.' }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { error: '날짜별 근무시간을 다시 입력해 주세요.' }
  if (range.start_date === range.end_date) return { value: null }
  const days = new Set(dateList(range.start_date, range.end_date))
  if (days.size > DAY_TIMES_MAX_DAYS) return { error: `날짜별 근무시간은 ${DAY_TIMES_MAX_DAYS}일 안의 공고에서만 쓸 수 있어요.` }
  const out: DayTimes = {}
  for (const [d, t] of Object.entries(data as Record<string, unknown>)) {
    if (!isDate(d) || !days.has(d)) continue // 기간 밖 날짜는 버림 (기간을 줄였을 때)
    const start = String((t as { start?: unknown })?.start ?? '').slice(0, 5)
    const end = String((t as { end?: unknown })?.end ?? '').slice(0, 5)
    if (!isTime(start) || !isTime(end)) return { error: `${fmtDate(d)} 근무 시작·종료 시각을 입력해 주세요.` }
    if (start === end) return { error: `${fmtDate(d)} 시작과 종료 시각이 같아요.` }
    if (start === hhmm(range.start_time) && end === hhmm(range.end_time)) continue // 기본 시간과 같으면 따로 적지 않음
    out[d] = { start, end }
  }
  return { value: Object.keys(out).length ? out : null }
}

/** 공고 기간 안에서 기본 시간과 다른 날 (날짜순) */
export function dayTimesList(job: TimeRule & { start_date: string; end_date: string }): { date: string; start: string; end: string }[] {
  if (!job.day_times) return []
  return dateList(job.start_date, job.end_date)
    .filter((d) => job.day_times?.[d])
    .map((d) => ({ date: d, start: jobDay(job, d).start_time, end: jobDay(job, d).end_time }))
    .filter((x) => hhmm(x.start) !== hhmm(job.start_time) || hhmm(x.end) !== hhmm(job.end_time))
}

/**
 * ✏️ 정기 개선 2026-12-27 08:35 (새로 추가): 좁은 날짜 칩 안에 넣는 짧은 시간 글 — 정시끼리는 '19~22시', 분이 있으면 '9:30~18:00'
 * 밤샘(종료가 시작보다 이르거나 같음)은 종료 앞에 '다음날' (예: '22~다음날 6시' · 칩 title에는 spanText 전체를 씀)
 */
export function spanShort(start: string, end: string): string {
  const s = hhmm(start)
  const e = hhmm(end)
  const h = (t: string) => String(Number(t.slice(0, 2)))
  const whole = s.endsWith(':00') && e.endsWith(':00')
  const fmt = (t: string) => (whole ? h(t) : `${h(t)}:${t.slice(3, 5)}`)
  return `${fmt(s)}~${e <= s ? '다음날 ' : ''}${fmt(e)}${whole ? '시' : ''}`
}

/** '12/25(목) 10:00 ~ 15:00, 12/26(금) …' (없으면 '') */
export function dayTimesText(job: TimeRule & { start_date: string; end_date: string }, sep = ', '): string {
  return dayTimesList(job)
    .map((x) => `${fmtDate(x.date)} ${spanText(x.start, x.end)}`)
    .join(sep)
}

/**
 * 고치기 전·후 공고에서 그날 시간이 바뀐 날 (날짜별 시간을 적었던 날·새로 적은 날만 — 기본 시간이 바뀐 건 따로 봄)
 * 두 공고 기간에 모두 있는 날만
 */
export function changedDays(
  before: TimeRule & { start_date: string; end_date: string },
  after: TimeRule & { start_date: string; end_date: string },
): string[] {
  const keys = new Set([...Object.keys(before.day_times ?? {}), ...Object.keys(after.day_times ?? {})])
  const inBoth = new Set(dateList(before.start_date, before.end_date).filter((d) => d >= after.start_date && d <= after.end_date))
  return [...keys]
    .filter((d) => inBoth.has(d))
    .filter((d) => {
      const a = jobDay(before, d)
      const b = jobDay(after, d)
      return hhmm(a.start_time) !== hhmm(b.start_time) || hhmm(a.end_time) !== hhmm(b.end_time)
    })
    .sort()
}
