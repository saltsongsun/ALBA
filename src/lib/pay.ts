import type { Attendance, DayTimes, Job } from './types' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): DayTimes 추가
import { dateList, kstAt, nightMinutes } from './time'
import type { JobCondition } from './types' // ✏️ 사용자 요청 2026-12-29 (끝나는 시간 모르는 공고) (새로 추가)
import { isEndOpen } from './endOpen' // ✏️ 사용자 요청 2026-12-29 (끝나는 시간 모르는 공고) (새로 추가)

export const MIN_WAGE_2026 = 10_320
const DAILY_INCOME_DEDUCTION = 150_000 // 일용근로소득 1일 근로소득공제
const DAILY_TAX_RATE = 0.06 * (1 - 0.55) // 세율 6%, 근로소득세액공제 55%
const BUSINESS_TAX_RATE = 0.03 // 사업소득 3% (+지방소득세 0.3%)
/** 기타소득: (지급액 − 필요경비 60%) × 20% = 지급액의 8% (+지방소득세 0.8% → 8.8%) */
const OTHER_INCOME_TAX_RATE = 0.08
/** 기타소득 과세최저한: 기타소득금액(지급액의 40%) 5만원 이하 = 지급액 12만 5천원 이하는 세금 없음 (소득세법 제84조) */
export const OTHER_INCOME_EXEMPT = 125_000
const EMPLOYMENT_INSURANCE_RATE = 0.009 // 고용보험 근로자 부담분
const MIN_WITHHOLDING = 1_000 // 소액부징수 기준
/** 계약 종료 시각을 이만큼 넘겨 기록돼야 연장 근무 확인을 물어봄 (더 짧으면 계약 종료 시각까지만 계산) */
export const OT_ASK_MIN = 10

export type PayRule = Pick<
  Job,
  | 'pay_type'
  | 'hourly_wage'
  | 'daily_wage'
  | 'break_mode'
  | 'break_minutes'
  | 'round_unit'
  | 'early_clamp'
  | 'start_time'
  | 'end_time'
  | 'day_times' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜별 시간 (없어도 됨 · 새로 추가)
  | 'premium_enabled'
  | 'allowance'
  | 'tax_type'
  | 'employment_insurance'
> & {
  /** ✏️ 사용자 요청 2026-12-29 (끝나는 시간 모르는 공고): 추가 조건 (없어도 됨 · '종료 시각: 행사 끝날 때까지' 줄만 봄 · 새로 추가) */
  conditions?: JobCondition[] | null
}

export type AttendanceTimes = Pick<
  Attendance,
  'clock_in' | 'clock_out' | 'adj_in' | 'adj_out' | 'break_override' | 'extra_pay' | 'deduction'
> & {
  work_date?: string
  ot_minutes?: number
  ot_status?: Attendance['ot_status']
  sched_start?: string | null
  sched_end?: string | null
  /** 이 기록에 붙는 주휴수당 (그 주 요건을 채웠을 때 마지막 근무일에만 · lib/weekly가 계산해 붙임) */
  weekly_pay?: number
}

/** ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 시간을 가진 공고(또는 시간 묶음) — 날짜별 시간은 있어도 되고 없어도 됨 (새로 추가) */
export type TimeRule = Pick<Job, 'start_time' | 'end_time'> & { day_times?: DayTimes | null }

/**
 * ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 공고에 적힌 그날의 시작·종료 (그날 시간을 따로 적었으면 그 시간, 아니면 기본 시간) — 새로 추가
 * 날짜를 모르면 기본 시간
 */
export function jobDay(rule: TimeRule, date?: string | null): { start_time: string; end_time: string } {
  const d = date ? rule.day_times?.[date] : undefined
  return d && d.start && d.end ? { start_time: d.start, end_time: d.end } : { start_time: rule.start_time, end_time: rule.end_time }
}

/** ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜를 따로 적은 날이 있는지 (새로 추가) */
export function hasDayTimes(rule: { day_times?: DayTimes | null }): boolean {
  return !!rule.day_times && Object.keys(rule.day_times).length > 0
}

/** ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 공고 시작 시각 (새로 추가 · 예전 kstAt(날짜, job.start_time) 자리에 씀) */
export function dayStart(rule: Pick<Job, 'start_time'> & { day_times?: DayTimes | null }, date: string): Date {
  return kstAt(date, dayStartTime(rule, date))
}

/** ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 공고 시작 시각 글자 (종료 시각을 읽지 않은 곳용 · 새로 추가) */
export function dayStartTime(rule: Pick<Job, 'start_time'> & { day_times?: DayTimes | null }, date: string): string {
  const d = rule.day_times?.[date]
  return d && d.start && d.end ? d.start : rule.start_time
}

/** 그날 이 근무자에게 적용하는 시작·종료 (근무시간 변경에 동의했으면 그 시간, 아니면 공고 시간) */
// ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 공고 시간은 그날 시간으로 (기록의 work_date 또는 date) — 근무시간 변경 동의(sched_*)는 예전처럼 맨 앞
//   예전: shiftOf(rule: Pick<Job, 'start_time' | 'end_time'>, a?: Pick<AttendanceTimes, 'sched_start' | 'sched_end'> | null)
//         { start_time: a?.sched_start ?? rule.start_time, end_time: a?.sched_end ?? rule.end_time }
export function shiftOf(
  rule: TimeRule,
  a?: (Pick<AttendanceTimes, 'sched_start' | 'sched_end'> & { work_date?: string | null }) | null,
  date?: string | null,
) {
  const base = jobDay(rule, date ?? a?.work_date)
  return { start_time: a?.sched_start ?? base.start_time, end_time: a?.sched_end ?? base.end_time }
}

export type DayPay = {
  incomplete: boolean
  spanMin: number
  breakMin: number
  paidMin: number
  overtimeMin: number
  nightMin: number
  basePay: number
  overtimePay: number
  nightPay: number
  allowance: number
  extraPay: number
  /** 주휴수당 (그 주 마지막 근무일에만 · 없으면 0) */
  weeklyPay: number
  deduction: number
  gross: number
  dailyTax: number // 일용근로 일별 소득세 (소액부징수 판단 전)
  afterMin: number // 계약 종료 시각 이후로 기록된 시간(분)
  agreedOtMin: number // 그중 서로 확인해 금액에 넣은 시간(분)
  otOpen: boolean // 연장 확인이 아직 끝나지 않음 (금액에서 빠져 있음)
}

export type Settlement = {
  days: number
  incomplete: number
  paidMin: number
  overtimeMin: number
  nightMin: number
  basePay: number
  overtimePay: number
  nightPay: number
  allowance: number
  extraPay: number
  weeklyPay: number
  gross: number
  incomeTax: number
  localTax: number
  insurance: number
  deduction: number
  totalDeduction: number
  net: number
}

const floor10 = (n: number) => Math.floor(n / 10) * 10

/**
 * 법정 최소 휴게시간(근로기준법 제54조)을 체류시간에서 역산.
 * 휴게를 뺀 근로시간이 4시간 이상이면 30분, 8시간 이상이면 1시간.
 */
export function legalBreak(spanMin: number): number {
  if (spanMin >= 540) return 60
  if (spanMin >= 270) return 30
  return 0
}

/** 그날의 계약 종료 시각 (종료가 시작보다 이르면 다음날) */
// ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 공고를 그대로 넘기면 그날 시간으로 (예전: rule.start_time·rule.end_time 그대로)
export function scheduledEnd(rule: TimeRule, workDate: string): Date {
  const day = jobDay(rule, workDate)
  const start = kstAt(workDate, day.start_time)
  const end = kstAt(workDate, day.end_time)
  return end <= start ? new Date(end.getTime() + 86_400_000) : end
}

/** 마지막 날 근무 시간까지 지났는지 (오늘 끝난 근무엔 더 지원받지 않게 · 밤샘 근무는 다음 날 끝나는 시각 기준) */
// ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간으로 (scheduledEnd가 날짜별 시간을 봄 · 예전 타입: Pick<Job, 'start_time' | 'end_time'>)
export function workOver(rule: TimeRule, lastDate: string, now = Date.now()): boolean {
  return now >= scheduledEnd(rule, lastDate).getTime()
}

/**
 * 확정 대기 지원 가운데 '남은 근무일이 오늘뿐이고 오늘 근무가 이미 시작한(끝나지는 않은)' 것.
 * 지금 확정하면 바로 와야 해서 알림만 믿지 말고 전화로 확인해야 함 (확정은 한 번 더 묻는 데 씀)
 */
export function startedTodayOnly(
  job: Pick<Job, 'start_date' | 'end_date' | 'start_time' | 'end_time'> & { day_times?: DayTimes | null }, // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times 받음
  dates: string[] | null,
  today: string,
  now = Date.now(),
): boolean {
  // 지원 날짜는 지금 공고 날짜 안의 것만 (지원한 뒤 행사 날짜가 바뀌었으면 공고 날짜로)
  const all = dateList(job.start_date, job.end_date)
  const mine = dates?.length ? dates.filter((d) => all.includes(d)) : []
  const left = (mine.length ? mine : all).filter((d) => d >= today)
  if (left.length !== 1 || left[0] !== today) return false
  // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시작 시각 · 예전: kstAt(today, job.start_time)
  return now >= dayStart(job, today).getTime() && !workOver(job, today, now)
}

export function effectiveTimes(a: Pick<Attendance, 'clock_in' | 'clock_out' | 'adj_in' | 'adj_out'>) {
  const end = a.adj_out ?? a.clock_out
  return { start: new Date(a.adj_in ?? a.clock_in), end: end ? new Date(end) : null }
}

export function calcDay(base: PayRule, a: AttendanceTimes): DayPay {
  // 근무시간 변경에 동의한 날은 그 시작·종료 시각으로 계산 (퇴근 시간 연장 등)
  // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간(shiftOf)을 이미 넣었으니 day_times는 비움 (scheduledEnd가 다시 덮어쓰지 않게)
  //   예전: const rule = { ...base, ...shiftOf(base, a) }
  const rule = { ...base, ...shiftOf(base, a), day_times: null }
  const times = effectiveTimes(a)
  let end = times.end
  let start = times.start
  // 계약 종료 시각 이후는 근무자·관리자가 서로 확인한(agreed) 만큼만 계산.
  // 근무 종료를 늦게 누르거나 잊어도 금액이 저절로 늘지 않게
  let afterMin = 0
  let agreedOtMin = 0
  // ✏️ 사용자 요청 2026-12-29 (끝나는 시간 모르는 공고): '행사 끝날 때까지' 공고는 예정 종료에서 자르지 않고 출퇴근 기록대로 (연장 확인도 묻지 않음 · afterMin 0)
  //   예전: if (end && a.work_date && rule.start_time && rule.end_time) { … } — 다른 공고는 그대로
  if (end && a.work_date && rule.start_time && rule.end_time && !isEndOpen(base)) {
    const limit = scheduledEnd(rule, a.work_date)
    if (end > limit) {
      afterMin = Math.floor((end.getTime() - limit.getTime()) / 60_000)
      agreedOtMin = a.ot_status === 'agreed' ? Math.min(Math.max(0, a.ot_minutes ?? 0), afterMin) : 0
      end = new Date(limit.getTime() + agreedOtMin * 60_000)
    }
  }
  const otOpen = afterMin >= OT_ASK_MIN && a.ot_status !== 'agreed' && a.ot_status !== 'rejected'
  // 관리자가 출근 시각을 직접 고친 경우는 그 값을 그대로 씁니다.
  if (rule.early_clamp && !a.adj_in && a.work_date && rule.start_time) {
    const scheduled = kstAt(a.work_date, rule.start_time)
    if (start < scheduled) start = scheduled
  }
  const empty: DayPay = {
    incomplete: true,
    spanMin: 0,
    breakMin: 0,
    paidMin: 0,
    overtimeMin: 0,
    nightMin: 0,
    basePay: 0,
    overtimePay: 0,
    nightPay: 0,
    allowance: 0,
    extraPay: a.extra_pay ?? 0,
    weeklyPay: 0,
    deduction: a.deduction ?? 0,
    gross: a.extra_pay ?? 0,
    dailyTax: 0,
    afterMin,
    agreedOtMin,
    otOpen,
  }
  if (!end) return empty
  // 계약 종료 뒤에 출근을 누른 경우 등: 기록은 있지만 인정 시간 0
  if (end <= start) return { ...empty, incomplete: !times.end }

  const spanMin = Math.floor((end.getTime() - start.getTime()) / 60_000)
  const breakMin =
    a.break_override ??
    (rule.break_mode === 'auto'
      ? legalBreak(spanMin)
      : rule.break_mode === 'fixed'
        ? Math.min(rule.break_minutes, spanMin)
        : 0)
  const unit = Math.max(1, rule.round_unit || 1)
  const paidMin = Math.floor(Math.max(0, spanMin - breakMin) / unit) * unit
  const overtimeMin = Math.max(0, paidMin - 480)
  const nightMin = Math.min(paidMin, nightMinutes(start, end))

  let basePay = 0
  let overtimePay = 0
  let nightPay = 0
  if (rule.pay_type === 'daily') {
    basePay = paidMin > 0 ? rule.daily_wage : 0
  } else {
    const perMin = rule.hourly_wage / 60
    basePay = Math.floor(paidMin * perMin)
    if (rule.premium_enabled) {
      overtimePay = Math.floor(overtimeMin * perMin * 0.5)
      nightPay = Math.floor(nightMin * perMin * 0.5)
    }
  }
  const allowance = paidMin > 0 ? rule.allowance : 0
  const extraPay = a.extra_pay ?? 0
  // 주휴수당: 주휴일(유급휴일) 하루치 임금이라 그날 일급과 따로 1일 근로소득공제를 적용해 세금 계산
  const weeklyPay = Math.max(0, Math.floor(a.weekly_pay ?? 0))
  const dayGross = basePay + overtimePay + nightPay + allowance + extraPay
  const gross = dayGross + weeklyPay
  const dailyTax =
    rule.tax_type === 'daily'
      ? Math.floor(Math.max(0, dayGross - DAILY_INCOME_DEDUCTION) * DAILY_TAX_RATE) + Math.floor(Math.max(0, weeklyPay - DAILY_INCOME_DEDUCTION) * DAILY_TAX_RATE)
      : 0

  return {
    incomplete: false,
    spanMin,
    breakMin,
    paidMin,
    overtimeMin,
    nightMin,
    basePay,
    overtimePay,
    nightPay,
    allowance,
    extraPay,
    weeklyPay,
    deduction: a.deduction ?? 0,
    gross,
    dailyTax,
    afterMin,
    agreedOtMin,
    otOpen,
  }
}

/**
 * 오늘 근무 중인 날 수 (출근만 하고 아직 퇴근 전 · 오늘 날짜). 근무 내역에서 '종료 기록 없음' 대신 '오늘 근무 중'으로 보여 줄 때만 씀.
 * (급여 계산은 그대로 — 퇴근해야 그날이 계산됨)
 */
export const workingToday = (rows: Pick<Attendance, 'clock_in' | 'clock_out' | 'work_date'>[], today: string) =>
  rows.filter((r) => !!r.clock_in && !r.clock_out && r.work_date === today).length

/** 한 사람·한 공고의 정산 (지급 1회 기준으로 소액부징수 판단) */
/** 절사 단위(예: 30분) 때문에 인정시간에서 빠진 분 — 휴게 뺀 실제 근무 − 인정시간 (화면에 보여 주기만 · 금액 계산과 별개) */
export function roundCut(d: Pick<DayPay, 'spanMin' | 'breakMin' | 'paidMin'>): number {
  return Math.max(0, Math.max(0, d.spanMin - d.breakMin) - d.paidMin)
}

export function settle(rule: PayRule, days: DayPay[]): Settlement {
  const sum = (k: keyof DayPay) => days.reduce((s, d) => s + (d[k] as number), 0)
  const gross = sum('gross')
  let incomeTax = 0
  if (rule.tax_type === 'daily') incomeTax = floor10(sum('dailyTax'))
  else if (rule.tax_type === 'business') incomeTax = floor10(gross * BUSINESS_TAX_RATE)
  // 기타소득: 지급 1회(한 사람·한 공고) 기준 12만 5천원 이하면 0 (사용자 요청 2026-11-06 '8.8% · 12만 5천원 미만 공제 없음')
  else if (rule.tax_type === 'other') incomeTax = gross <= OTHER_INCOME_EXEMPT ? 0 : floor10(gross * OTHER_INCOME_TAX_RATE)
  if (incomeTax < MIN_WITHHOLDING) incomeTax = 0
  const localTax = floor10(incomeTax * 0.1)
  const insurance =
    rule.tax_type === 'daily' && rule.employment_insurance ? floor10(gross * EMPLOYMENT_INSURANCE_RATE) : 0
  const deduction = sum('deduction')
  const totalDeduction = incomeTax + localTax + insurance + deduction
  return {
    days: days.filter((d) => !d.incomplete).length,
    incomplete: days.filter((d) => d.incomplete).length,
    paidMin: sum('paidMin'),
    overtimeMin: sum('overtimeMin'),
    nightMin: sum('nightMin'),
    basePay: sum('basePay'),
    overtimePay: sum('overtimePay'),
    nightPay: sum('nightPay'),
    allowance: sum('allowance'),
    extraPay: sum('extraPay'),
    weeklyPay: sum('weeklyPay'),
    gross,
    incomeTax,
    localTax,
    insurance,
    deduction,
    totalDeduction,
    net: gross - totalDeduction,
  }
}

/** 공고에 적힌 근무시간대로 일했을 때의 하루 예상 지급액 */
// ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 예상은 기본 시간 하루로 (날짜별 시간은 빼고 계산 · 예전: calcDay(job, …))
export function estimateDay(job: PayRule & Pick<Job, 'start_date' | 'start_time' | 'end_time'>): DayPay {
  const start = kstAt(job.start_date, job.start_time)
  let end = kstAt(job.start_date, job.end_time)
  if (end <= start) end = new Date(end.getTime() + 24 * 3600_000)
  return calcDay({ ...job, day_times: null }, {
    work_date: job.start_date,
    clock_in: start.toISOString(),
    clock_out: end.toISOString(),
    adj_in: null,
    adj_out: null,
    break_override: null,
    extra_pay: 0,
    deduction: 0,
  })
}

export const TAX_LABEL: Record<Job['tax_type'], string> = {
  daily: '일용근로소득 (일 15만원 초과분 2.7% + 지방세)',
  business: '사업소득 3.3%',
  other: '기타소득 8.8% (12만 5천원 이하 공제 없음)',
  none: '공제 없음',
}

export function taxDescription(job: Pick<Job, 'tax_type' | 'employment_insurance'>): string {
  if (job.tax_type === 'none') return '공제 없음'
  if (job.tax_type === 'business') return '사업소득세 3% 및 지방소득세 0.3% 원천징수'
  if (job.tax_type === 'other') return '기타소득세 8%(필요경비 60% 공제 후 20%) 및 지방소득세 0.8% 원천징수 (지급액 12만 5천원 이하는 과세최저한으로 공제 없음)'
  const parts = ['일용근로소득세(일급 15만원 초과분의 2.7%) 및 지방소득세(소득세의 10%) 원천징수']
  if (job.employment_insurance) parts.push('고용보험료 근로자 부담분 0.9%')
  return parts.join(', ')
}

export function breakDescription(job: Pick<Job, 'break_mode' | 'break_minutes'>): string {
  if (job.break_mode === 'auto') return '근로시간 4시간 이상 30분, 8시간 이상 1시간 (근무 중 자유 이용)'
  if (job.break_mode === 'fixed') return `${job.break_minutes}분 (근무 중 자유 이용)`
  return '없음'
}
