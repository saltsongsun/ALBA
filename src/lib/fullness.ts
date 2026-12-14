import { headcountTbd } from './jobFields'
import { workOver } from './pay'
import { staffByDay } from './staffing'
import { dateList } from './time'
import type { Job } from './types'

/** 공고 목록·관리자 홈에서 '다 찼는지' 볼 때 쓰는 지원 정보 (날짜별로 세려고 가능한 날도 함께) */
export const JOB_WITH_APP_DATES = '*, applications(status, available_dates), company:companies(company_name, verified)'

type AppLite = { status: string; available_dates?: string[] | null }

/**
 * 남은 날(오늘 포함)이 모두 확정으로 다 찼는지 — 지원자 탭 '✓ 인원 다 참'과 같은 기준
 * · 끝난 행사(마지막 날 근무까지 끝남)·인원 미정·취소·임시저장·모집 인원 0이면 false
 * · 여러 날 행사는 날짜별로 (근무 가능한 날을 고르지 않은 확정자는 모든 날로 셈)
 * (정기 개선 2026-11-25 15:35 공고 목록 → 17:35 관리자 홈과 함께 쓰려고 옮김)
 */
export function fullAhead(j: Pick<Job, 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'headcount' | 'status' | 'hidden_fields'> & { applications?: AppLite[] | null }, today: string): boolean {
  if (headcountTbd(j) || j.status === 'cancelled' || j.status === 'draft' || !(j.headcount > 0)) return false
  if (j.end_date < today || (j.end_date === today && workOver(j, j.end_date))) return false
  const ahead = dateList(j.start_date, j.end_date).filter((d) => d >= today)
  if (!ahead.length) return false
  const approved = (j.applications ?? []).filter((a) => a.status === 'approved').map((a) => ({ available_dates: a.available_dates ?? null }))
  const byDay = staffByDay(ahead, approved)
  return ahead.every((d) => byDay[d] >= j.headcount)
}

/**
 * ✏️ 정기 개선 2026-12-14 07:35 — 새로 추가: 여러 날 행사에서 확정 인원은 다 찼지만 날마다 남은 자리 (근무자 화면 '자리 남은 날')
 * · 확정자가 근무일을 빼거나(아파서·다쳐서·개인 사정으로 그날만 쉼 포함) 처음부터 고른 날이 달라서 어떤 날은 자리가 남음
 *   → 근무자 공고 카드·공고 화면에는 'n/n명 확정'으로만 보여 다 찬 줄 알던 것
 * · fullAhead·지원자 탭 날짜 칩과 같은 셈 (근무 가능한 날을 고르지 않은 확정자는 모든 날)
 * · 하루짜리·인원 미정·모집 중이 아님·모집 인원 0·아직 다 차지 않음(평소처럼 'n자리 남음')이면 null
 * · 지난 날 · 오늘 근무가 끝난 날은 뺌 → { 날짜: 남은 자리(0 이상) } (이른 날부터)
 * 사람 정보 없이 날짜별 숫자만 돌려줌
 */
export function daySeats(j: Pick<Job, 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'headcount' | 'status' | 'hidden_fields'> & { applications?: AppLite[] | null }, today: string): Record<string, number> | null {
  if (j.start_date === j.end_date || headcountTbd(j) || j.status !== 'open' || !(j.headcount > 0)) return null
  const approved = (j.applications ?? []).filter((a) => a.status === 'approved').map((a) => ({ available_dates: a.available_dates ?? null }))
  if (approved.length < j.headcount) return null
  const ahead = dateList(j.start_date, j.end_date).filter((d) => d >= today && !workOver(j, d))
  if (!ahead.length) return null
  const byDay = staffByDay(ahead, approved)
  return Object.fromEntries(ahead.map((d) => [d, Math.max(0, j.headcount - byDay[d])]))
}

/** ✏️ 정기 개선 2026-12-14 07:35 — 새로 추가: daySeats 가운데 자리가 남은 날만 (이른 날부터) */
export function openSeatDays(seats: Record<string, number> | null): { date: string; seats: number }[] {
  return seats ? Object.entries(seats).filter(([, n]) => n > 0).map(([date, n]) => ({ date, seats: n })) : []
}
