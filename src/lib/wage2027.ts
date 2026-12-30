// 정기 개선 2026-12-30 06:35 새 파일
// 2027년 최저임금: 시간급 10,700원 (고용노동부 2026-08-05 결정·고시 · 2027-01-01부터)
// 알려 주기만 해요 — 저장할 때 막는 기준(MIN_WAGE_2026)·급여 계산·서버 검사는 그대로
//   (서버가 2027년 근무일에 10,700원을 쓰게 바꾸는 건 급여 규칙 변경이라 승인 뒤에 · 제안만)
// ✏️ 사용자 요청 2026-12-30 ("그렇게 바꾸자"): 이제 서버도 저장할 때 이 기준으로 확인해요 — 위 두 줄은 예전 설명
//   · 공고 저장(saveJob)·역할 공고(addRole): 근무일이 2027-01-01 뒤로 걸치면 low2027로 확인 → 낮으면 저장 안 됨
//   · 회사 기본 시급: 저장하는 날(한국 날짜)이 2027년이면 10,700원 밑으로는 안 내려감 (minWageOn)
//   · 급여 계산(정산·명세서)은 그대로 — 저장할 때 확인만
import { estimateDay, MIN_WAGE_2026, type PayRule } from './pay' // ✏️ 사용자 요청 2026-12-30: MIN_WAGE_2026 더함 (minWageOn용) · 예전: import { estimateDay, type PayRule } from './pay'
import { dayTimesList } from './dayTimes'
import type { Job } from './types'

export const MIN_WAGE_2027 = 10_700
/** 이날부터 2027년 최저임금 */
export const WAGE_2027_FROM = '2027-01-01'

type WageJob = PayRule & Pick<Job, 'start_date' | 'end_date' | 'start_time' | 'end_time'>

/**
 * ✏️ 사용자 요청 2026-12-30 — 새로 추가: 그날 기준 최저 시급 (2027-01-01부터 10,700원 · 그 전 10,320원)
 * 회사 기본 시급 저장·새 회사 기본값에 씀 (그날 = 한국 날짜 'YYYY-MM-DD')
 */
export const minWageOn = (date: string) => (date >= WAGE_2027_FROM ? MIN_WAGE_2027 : MIN_WAGE_2026)

/** 공고 근무일 중 2027년 날이 있는지 (끝나는 날 기준) */
export const reaches2027 = (endDate: string | null | undefined) => !!endDate && endDate >= WAGE_2027_FROM

/** 일급 공고: 그날 근무시간 × 10,700원 (가장 긴 2027년 날 기준 · 서버 검사와 같은 셈법) */
function minDaily2027(job: WageJob): { min: number; day: string | null } {
  // 기본 시간은 2027년에 걸친 첫날로 셈 (기간이 1/1 전부터면 1/1)
  const first = job.start_date >= WAGE_2027_FROM ? job.start_date : WAGE_2027_FROM
  const base = estimateDay({ ...job, start_date: first })
  let best = { min: Math.ceil((base.paidMin / 60) * MIN_WAGE_2027), day: null as string | null }
  for (const d of dayTimesList(job)) {
    if (d.date < WAGE_2027_FROM) continue
    const est = estimateDay({ ...job, start_date: d.date, start_time: d.start, end_time: d.end })
    const min = Math.ceil((est.paidMin / 60) * MIN_WAGE_2027)
    if (min > best.min) best = { min, day: d.date }
  }
  return best
}

/**
 * 2027년 근무일이 있는데 급여가 2027년 최저임금보다 낮으면 { kind, now, min }
 * 시급: 시급 < 10,700 · 일급: 일급 < 근무시간 × 10,700 · 그 밖엔 null
 */
export function low2027(job: WageJob): { kind: 'hourly' | 'daily'; now: number; min: number; day: string | null } | null {
  if (!reaches2027(job.end_date)) return null
  if (job.pay_type === 'hourly') {
    const now = Number(job.hourly_wage) || 0
    return now > 0 && now < MIN_WAGE_2027 ? { kind: 'hourly', now, min: MIN_WAGE_2027, day: null } : null
  }
  if (job.pay_type === 'daily') {
    const now = Number(job.daily_wage) || 0
    if (now <= 0) return null
    const m = minDaily2027(job)
    return m.min > 0 && now < m.min ? { kind: 'daily', now, min: m.min, day: m.day } : null
  }
  return null
}
