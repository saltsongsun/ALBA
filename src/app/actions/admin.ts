'use server'

import { randomInt } from 'node:crypto'
import { rosterUnlockedFor } from '@/lib/rosterLock'
import { FINISHED_NOTE, finishIfAllOut, tellPaydayOnEnd } from '@/lib/autoFinish'
import { remindOthersToClockOut } from '@/lib/remind'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { after } from 'next/server'
import { redirect } from 'next/navigation'
import { decrypt, hashPin } from '@/lib/crypto'
import { phoneFmt, roJosa, won } from '@/lib/format'
import { planner } from '@/lib/confirmPlan'
import { audit, docsAutoAt, docsDue, ensureDocsWhenDue, ensurePendingDocsMany, getJob, getSettings, releaseDocs } from '@/lib/data'
import { issueDocsAndTell } from '@/lib/docIssue'
import { byIds, db, must } from '@/lib/db'
import { BULK_MAX } from '@/lib/limits'
import { withWeeklyPay } from '@/lib/weekly'
import { DEFAULT_TEMPLATES } from '@/lib/default-templates'
import { scheduleSummary, wageText } from '@/lib/docs'
import { HEADCOUNT_SHOWN, HEADCOUNT_TBD, hiddenFromForm } from '@/lib/jobFields'
import { calcDay, estimateDay, MIN_WAGE_2026, OT_ASK_MIN, scheduledEnd, settle, shiftOf, workOver } from '@/lib/pay'
import { low2027, minWageOn, MIN_WAGE_2027 } from '@/lib/wage2027' // ✏️ 사용자 요청 2026-12-30: 2027년 최저임금(10,700원)도 저장할 때 확인 (새로 추가)
import { dayStart, hasDayTimes, jobDay } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)
import { changedDays, dayTimesList, parseDayTimes, spanText } from '@/lib/dayTimes' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (새로 추가)
import { tellWorkers } from '@/lib/notify'
import { contractNameOf, myWorkTab } from '@/lib/members'
import { TRAIT_LABEL, traitValue } from '@/lib/traits' // ✏️ 사용자 요청 2026-12-22: 공고 '일 특징'
import { isEndOpen, withEndOpen } from '@/lib/endOpen' // ✏️ 사용자 요청 2026-12-29 (끝나는 시간 모르는 공고) (새로 추가)
import { withRole } from '@/lib/roles' // ✏️ 사용자 요청 2026-12-22 (#187): 역할별 공고
import { overLimit } from '@/lib/ratelimit'
import { sendPush } from '@/lib/push'
import { agreedShiftFor, applyAgreedShift, freezeAttendance, requestShiftChange, span, supersedeLinked } from '@/lib/shift' // ✏️ 2026-12-12: supersedeLinked 추가 // ✏️ 정기 개선 2026-11-27 23:35: span
import { DISMISS_NOTE, DISMISS_REASONS, fixTime, isComing, isFullTimeAsk, parseFix, pendingFix, SHIFT_ASK_HEAD, SIGN_NUDGE, SIGNAL, signalOf, TIME_FIX_HEAD } from '@/lib/signals' // ✏️ 정기 개선 2026-11-27 23:35: SHIFT_ASK_HEAD
import { INJURY_HELP, SICK_BY_ADMIN, SICK_NOTE, SICK_REASONS, SICK_TELL_HEAD } from '@/lib/signals' // ✏️ 사용자 요청 2026-12-13: 아파서·다쳐서 먼저 귀가
import { SICK_DAY_ACTION, SICK_DAY_TELL_HEAD, sickDayDetail } from '@/lib/signals' // ✏️ 사용자 요청 2026-12-13 (2): 아파서·다쳐서 못 온 날
import { sickCare, sickWhy } from '@/lib/signals' // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 사유 말·몸조리 말
import { sickDayPlan } from '@/lib/sickDay' // ✏️ 사용자 요청 2026-12-13 (2)
import { timeFixText } from '@/lib/timefix' // ✏️ 정기 개선 2026-11-27 07:35
import { COMPANY_COOKIE, requireAdmin } from '@/lib/session'
import { companyJob, companyRow, workerInCompany } from '@/lib/company'
import { bizNoOwners } from '@/lib/bizNo'
import { dateList, fmtDate, fmtDateRange, fromKstInput, hhmm, kstAt, kstDate, kstTime } from '@/lib/time'
import type { Attendance, Job, JobCondition, ShiftChange, SignedDoc } from '@/lib/types'
import { bool, formatRrn, int, isDate, isTime, isUuid, line, normalizePhone, oneLine, optLine, optStr, str, weakPin } from '@/lib/validate' // (isTime: ✏️ 2026-12-13 먼저 귀가 시각에도 씀)
import type { FormState } from './auth'
import { buttonToken } from '@/lib/chatButtons'
import { UNDO_OUT_NOTE } from '@/lib/undoOut' // ✏️ 사용자 요청 2026-12-12: 종료 취소 메모 앞말
import { OT_REMIND_HEAD } from '@/lib/signals' // ✏️ 정기 개선 2026-12-14 18:35: 연장 확인 다시 알리기 (새로 추가)
import { minutesText } from '@/lib/time' // ✏️ 정기 개선 2026-12-14 18:35: 위 알림 글의 '1시간 24분' (새로 추가)
import { overlapAll } from '@/lib/overlap' // ✏️ 사용자 요청 2026-12-12: 한 번에 고른 공고끼리 겹침
import { approvedClashes, attendanceClashes, clashText } from '@/lib/busy' // ✏️ 사용자 요청 2026-12-12: 같은 시간 확정·기록이 있으면 다른 근무에 투입 막기

function back(path: string, msg: string): never {
  redirect(`${path}${path.includes('?') ? '&' : '?'}m=${encodeURIComponent(msg)}`)
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

// ───────────── 공고 ─────────────

/** 이 회사의 용역계약서 서식 id (없으면 기본 용역계약서를 넣고 그 id) */
async function serviceTemplateId(companyId: string): Promise<string> {
  const { data } = await db().from('doc_templates').select('id, active').eq('company_id', companyId).eq('kind', 'service')
  const found = ((data ?? []) as { id: string; active: boolean }[]).find((t) => t.active !== false)
  if (found) return found.id
  const tpl = DEFAULT_TEMPLATES.find((t) => t.kind === 'service')!
  const created = must(await db().from('doc_templates').insert({ ...tpl, company_id: companyId, active: true }).select('id').single()) as { id: string }
  return created.id
}

/** 근무 조건: 화면에서 보낸 JSON 목록에서 빈 줄은 버리고 길이·개수를 제한 (형식이 틀리면 null) */
function parseConditions(raw: string): JobCondition[] | null {
  if (!raw) return []
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!Array.isArray(data)) return null
  return data
    .map((c) => ({ label: String(c?.label ?? '').trim().slice(0, 20), value: String(c?.value ?? '').trim().slice(0, 100) }))
    .filter((c) => c.label && c.value)
    .slice(0, 15)
}

function parseJob(form: FormData): { row?: Omit<Job, 'id' | 'created_at' | 'company_id'>; error?: string } {
  const title = str(form, 'title', 100)
  if (!title) return { error: '공고 제목을 입력해 주세요.' }
  const start_date = str(form, 'start_date')
  const end_date = str(form, 'end_date') || start_date
  if (!isDate(start_date) || !isDate(end_date)) return { error: '근무 날짜를 입력해 주세요.' }
  if (end_date < start_date) return { error: '종료일이 시작일보다 빠릅니다.' }
  const start_time = str(form, 'start_time')
  const end_time = str(form, 'end_time')
  if (!isTime(start_time) || !isTime(end_time)) return { error: '근무 시작·종료 시각을 입력해 주세요.' }
  // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 여러 날 공고에서 날짜마다 다른 시간 (기간 안·기본과 다른 날만 남김 · 하루짜리는 없음) — 새로 추가
  const days = parseDayTimes(str(form, 'day_times', 8000), { start_date, end_date, start_time, end_time })
  if (days.error) return { error: days.error }

  const latRaw = str(form, 'lat')
  const lngRaw = str(form, 'lng')
  const lat = latRaw ? Number(latRaw) : null
  const lng = lngRaw ? Number(lngRaw) : null
  if ((lat != null && !Number.isFinite(lat)) || (lng != null && !Number.isFinite(lng)) || (lat == null) !== (lng == null)) {
    return { error: '위도·경도를 둘 다 숫자로 입력하거나 둘 다 비워 주세요.' }
  }
  const gps_required = bool(form, 'gps_required')
  if (gps_required && lat == null) return { error: '현장 위치 확인을 쓰려면 행사장 위도·경도를 넣어 주세요.' }

  const pay_type = str(form, 'pay_type') === 'daily' ? 'daily' : 'hourly'
  const break_mode = (['auto', 'fixed', 'none'] as const).find((m) => m === str(form, 'break_mode')) ?? 'auto'
  // 모집 대상: 전문가 의뢰는 사업소득 3.3%로만 (근로계약이 아니므로 고용보험도 없음)
  const audience = str(form, 'audience') === 'expert' ? 'expert' : 'worker'
  const tax_type = audience === 'expert' ? 'business' : ((['daily', 'business', 'other', 'none'] as const).find((m) => m === str(form, 'tax_type')) ?? 'daily')
  // 근무시간 절사: 새 공고 기본은 30분 단위 (사용자 지시 2026-11-09 '분 단위 인정은 기본이 안 되게 · 30분 단위가 기본')
  const round = int(form, 'round_unit', 30)
  const status = (['draft', 'open', 'closed', 'done', 'cancelled'] as const).find((m) => m === str(form, 'status')) ?? 'open'
  // ✏️ 사용자 요청 2026-12-22: 'let'으로 바꿈 (아래 '일 특징'을 합치려고) · 예전: const conditions = parseConditions(…)
  let conditions = parseConditions(str(form, 'conditions', 5000))
  if (!conditions) return { error: '근무 조건을 다시 입력해 주세요.' }
  // ✏️ 사용자 요청 2026-12-22 (새로 추가): 공고 '일 특징' 칩 — 추가 조건 안 '일 특징' 한 줄로 저장 (새 DB 칸 없음)
  //   공고 만들기 화면에서 보낸 칸(traits)이 있을 때만 바꿈 · 정해진 목록(lib/traits)에 있는 것만 · 최대 5개 · 없으면 그 줄을 뺌
  if (form.has('traits')) {
    const value = traitValue(form.getAll('traits').map(String), str(form, 'trait_skill', 40))
    conditions = [...conditions.filter((c) => c.label !== TRAIT_LABEL).slice(0, value ? 14 : 15), ...(value ? [{ label: TRAIT_LABEL, value }] : [])]
  }
  // ✏️ 사용자 요청 2026-12-22 (#187 · 새로 추가): '역할' 한 줄 (한 행사를 설치·운영처럼 역할별 공고로 나눌 때) — 공고 만들기 화면에서 보낸 칸(role)이 있을 때만 · 비우면 그 줄을 뺌
  if (form.has('role')) conditions = withRole(conditions, str(form, 'role', 40))
  // ✏️ 사용자 요청 2026-12-29 (끝나는 시간 모르는 공고 · 새로 추가): '끝나는 시간을 몰라요' 체크 → 추가 조건에 '종료 시각: 행사 끝날 때까지' 한 줄 (새 DB 칸 없음)
  //   공고 만들기 화면에서 보낸 칸(end_open_form)이 있을 때만 바꿈 · 종료 시각 칸은 '예정 종료'로 그대로 꼭 받음 (계약서에 근로시간을 적어야 해서 · 근로기준법 제17조)
  if (form.has('end_open_form')) conditions = withEndOpen(conditions, bool(form, 'end_open'))
  const endOpen = isEndOpen({ conditions })
  // 일급은 늦게 끝나도 같은 돈이라 '일한 시간만큼' 줄 수 없어서 시급제만 (연장·야간 가산도 시급제에서만 계산됨)
  if (endOpen && pay_type === 'daily') return { error: '끝나는 시간을 모르는 공고는 시급제로만 올릴 수 있어요. 급여 형태를 시급제로 바꿔 주세요.' }
  // 모두싸인 등 다른 서비스 서명 링크 (https만)
  const contractUrl = str(form, 'contract_method') === 'external' ? optStr(form, 'contract_url', 500) : null
  if (contractUrl && !/^https:\/\/[^\s]+$/.test(contractUrl)) return { error: '서명 링크는 https://로 시작하는 주소로 넣어 주세요.' }

  const row = {
    title,
    event_name: optStr(form, 'event_name', 100),
    description: optStr(form, 'description', 3000),
    task: optStr(form, 'task', 300),
    location_name: optStr(form, 'location_name', 100),
    address: optLine(form, 'address', 200),
    lat,
    lng,
    gps_required,
    gps_radius_m: clamp(int(form, 'gps_radius_m', 300), 50, 5000),
    start_date,
    end_date,
    start_time,
    end_time,
    day_times: days.value ?? null, // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (새로 추가)
    headcount: clamp(int(form, 'headcount', 1), 1, 999),
    pay_type,
    hourly_wage: clamp(int(form, 'hourly_wage', MIN_WAGE_2026), 0, 1_000_000),
    daily_wage: clamp(int(form, 'daily_wage', 0), 0, 10_000_000),
    break_mode,
    break_minutes: clamp(int(form, 'break_minutes', 0), 0, 240),
    // ✏️ 사용자 요청 2026-12-29 (끝나는 시간 모르는 공고): 그 공고는 1분 단위로 (일한 시간을 깎지 않게) · 예전: [1, 5, 10, 15, 30].includes(round) ? round : 30
    round_unit: endOpen ? 1 : [1, 5, 10, 15, 30].includes(round) ? round : 30,
    early_clamp: bool(form, 'early_clamp'),
    premium_enabled: bool(form, 'premium_enabled'),
    allowance: clamp(int(form, 'allowance', 0), 0, 1_000_000),
    allowance_label: optStr(form, 'allowance_label', 20),
    tax_type,
    audience,
    employment_insurance: audience === 'expert' ? false : bool(form, 'employment_insurance'),
    pay_day: optStr(form, 'pay_day', 100),
    dress_code: optStr(form, 'dress_code', 200),
    supplies: optStr(form, 'supplies', 200),
    meeting_point: optStr(form, 'meeting_point', 200),
    manager_name: optStr(form, 'manager_name', 30),
    manager_phone: normalizePhone(str(form, 'manager_phone')) ?? optStr(form, 'manager_phone', 20),
    required_docs: form.getAll('required_docs').map(String).filter(isUuid),
    contract_method: (['app', 'paper', 'external'] as const).find((m) => m === str(form, 'contract_method')) ?? 'app',
    contract_url: contractUrl,
    auto_approve: bool(form, 'auto_approve'),
    status,
    conditions,
    // 인원 미정이면 표시를 함께 저장 (공고에는 '인원 미정' · 숫자는 최대 인원)
    hidden_fields: [...hiddenFromForm(form), ...(form.get('headcount_tbd') ? [HEADCOUNT_TBD] : [])],
  } satisfies Omit<Job, 'id' | 'created_at' | 'company_id'>

  // 최저임금 확인
  if (pay_type === 'hourly' && row.hourly_wage < MIN_WAGE_2026) {
    return { error: `시급이 2026년 최저임금(${MIN_WAGE_2026.toLocaleString()}원)보다 낮습니다.` }
  }
  if (pay_type === 'daily') {
    const est = estimateDay(row)
    const minDaily = Math.ceil((est.paidMin / 60) * MIN_WAGE_2026)
    if (row.daily_wage < minDaily) {
      return { error: `일급이 근무시간(${(est.paidMin / 60).toFixed(1)}시간) 기준 최저임금 ${minDaily.toLocaleString()}원보다 낮습니다.` }
    }
    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 시간이 다른 날도 같은 기준으로 확인 (가장 긴 날) — 새로 추가
    for (const d of dayTimesList(row)) {
      const dayEst = estimateDay({ ...row, start_date: d.date, start_time: d.start, end_time: d.end })
      const dayMin = Math.ceil((dayEst.paidMin / 60) * MIN_WAGE_2026)
      if (row.daily_wage < dayMin) {
        return { error: `일급이 ${fmtDate(d.date)} 근무시간(${(dayEst.paidMin / 60).toFixed(1)}시간) 기준 최저임금 ${dayMin.toLocaleString()}원보다 낮습니다.` }
      }
    }
  }
  // ✏️ 사용자 요청 2026-12-30 ("그렇게 바꾸자") — 새로 추가: 근무일이 2027-01-01 뒤로 걸치면 2027년 최저임금(시급 10,700원)으로도 확인
  //   공고 화면·관리자 홈의 '2027년 최저임금' 안내와 같은 셈법(low2027) · 일급은 2027년 날 중 가장 긴 날 기준 · 위 2026년 확인은 그대로
  const w27 = low2027(row)
  if (w27?.kind === 'hourly') {
    return { error: `2027년 근무일이 있어요. 시급이 2027년 최저임금(${MIN_WAGE_2027.toLocaleString()}원)보다 낮습니다.` }
  }
  if (w27?.kind === 'daily') {
    return { error: `2027년 근무일이 있어요. 일급이 ${w27.day ? `${fmtDate(w27.day)} ` : ''}근무시간 기준 2027년 최저임금 ${w27.min.toLocaleString()}원보다 낮습니다.` }
  }
  return { row }
}

/** 근무자가 알아야 할 공고 내용이 바뀌었는지: ["시간: 10:00~18:00 → 11:00~19:00", ...] */
function jobChanges(before: Job, after: Job): string[] {
  const out: string[] = []
  const line = (label: string, a: string, b: string) => a !== b && out.push(`${label}: ${a || '없음'} → ${b || '없음'}`)
  line('날짜', fmtDateRange(before.start_date, before.end_date), fmtDateRange(after.start_date, after.end_date))
  line('시간', `${hhmm(before.start_time)}~${hhmm(before.end_time)}`, `${hhmm(after.start_time)}~${hhmm(after.end_time)}`)
  // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜별로 적은 시간이 바뀐 날 (3일까지 · 외 n일) — 새로 추가
  const dayDiff = changedDays(before, after)
  if (dayDiff.length) {
    const t = (j: Job, d: string) => spanText(jobDay(j, d).start_time, jobDay(j, d).end_time).replace(/ ~ /, '~')
    out.push(`날짜별 시간: ${dayDiff.slice(0, 3).map((d) => `${fmtDate(d)} ${t(before, d)} → ${t(after, d)}`).join(', ')}${dayDiff.length > 3 ? ` 외 ${dayDiff.length - 3}일` : ''}`)
  }
  line('장소', [before.location_name, before.address].filter(Boolean).join(' '), [after.location_name, after.address].filter(Boolean).join(' '))
  line('집결', before.meeting_point ?? '', after.meeting_point ?? '')
  line('급여', wageText(before), wageText(after))
  line('복장', before.dress_code ?? '', after.dress_code ?? '')
  line('준비물', before.supplies ?? '', after.supplies ?? '')
  return out
}

export async function saveJob(jobId: string | null, _: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  const { row, error } = parseJob(form)
  if (!row) return { error }
  // 서류 서식은 이 회사 것만
  if (row.required_docs.length) {
    const own = must(
      await db().from('doc_templates').select('id, kind').eq('company_id', admin.companyId).in('id', row.required_docs),
    ) as { id: string; kind: string }[]
    // 전문가 의뢰: 근로계약서 대신 용역계약서 (없으면 기본 용역계약서를 이 회사 서식에 넣음)
    const ok = new Set(own.filter((t) => row.audience !== 'expert' || t.kind !== 'contract').map((t) => t.id))
    row.required_docs = row.required_docs.filter((d) => ok.has(d))
  }
  if (row.audience === 'expert') {
    const service = await serviceTemplateId(admin.companyId)
    if (!row.required_docs.includes(service)) row.required_docs = [service, ...row.required_docs]
  }
  let id = jobId
  let note = ''
  if (id) {
    if (!isUuid(id)) return { error: '잘못된 요청입니다.' }
    const before = await companyJob(admin, id)
    if (!before) return { error: '공고를 찾을 수 없습니다.' }
    // 취소한 행사는 '행사 취소' 상태로만 남김 (다시 모집하려면 복사해서 새 공고로)
    if (before.status === 'cancelled') row.status = 'cancelled'
    else if (row.status === 'cancelled') row.status = before.status
    const timeChanged = hhmm(before.start_time) !== hhmm(row.start_time) || hhmm(before.end_time) !== hhmm(row.end_time)
    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜별로 적은 시간이 바뀐 날 (기본 시간은 그대로여도) — 새로 추가
    const dayChanged = changedDays(before, { ...before, ...row })
    // 시간을 바꾸면 이미 일한 기록은 예전 시간으로 고정 (지난 급여가 바뀌지 않게)
    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜별 시간을 적었던 날은 그날 시간으로 · 그날 시간만 바뀌었으면 그 날 기록만 고정
    //   예전: if (timeChanged) await freezeAttendance(id, before.start_time, before.end_time)
    if (timeChanged) await freezeAttendance(id, before.start_time, before.end_time, before.day_times)
    else if (dayChanged.length) await freezeAttendance(id, before.start_time, before.end_time, before.day_times, dayChanged)
    must(await db().from('jobs').update(row).eq('id', id))
    // 서류 구성을 바꿨다면 이미 확정된 인원에게도 서명 요청
    const job = await getJob(id)
    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): available_dates 추가 (그날 일하는 확정자에게만 동의 요청) · 예전: .select('user_id, status')
    const apps = must(
      await db().from('applications').select('user_id, status, available_dates').eq('job_id', id).in('status', ['approved', 'applied']),
    ) as { user_id: string; status: string; available_dates?: string[] | null }[]
    const approved = apps.filter((a) => a.status === 'approved')
    // 근로계약서를 종이·다른 서비스로 받기로 바꿨으면 앱에서 기다리던 계약서 서명 요청은 거둠
    if (job && job.contract_method !== 'app') {
      await db().from('signed_docs').delete().eq('job_id', id).eq('kind', 'contract').eq('status', 'pending')
    }
    // 확정자 서류를 한 번에 (사람이 많아도 서버 시간이 넘지 않게) — 보낼 때(모집 마감·근무 내일 안)만 · 사용자 요청 2026-11-24
    // 이번 고치기로 보낼 때가 됐으면(마감으로 바꿈·날짜를 앞당김) 서류가 새로 생긴 사람에게 알림까지
    if (job && docsDue(job)) {
      if (!docsDue(before)) await issueDocsAndTell(job, admin.id, job.status === 'open' || job.status === 'draft' ? 'dayBefore' : 'closed')
      else await ensurePendingDocsMany(job, approved.map((a) => a.user_id))
    }
    // 일정·장소·급여가 바뀌었으면 확정자·지원자에게 바로 알림 (끝난 행사·임시저장 제외)
    const changes = job ? jobChanges(before, job) : []
    if (job && changes.length && apps.length && form.get('notify_change') && ['open', 'closed'].includes(job.status) && before.end_date >= kstDate()) {
      const n = await tellWorkers(
        apps.map((a) => a.user_id),
        {
          senderId: admin.id,
          companyId: admin.companyId,
          jobId: id,
          title: SIGNAL.change,
          // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜별 시간만 바뀌어도 계속할지 물음 · 예전: ${timeChanged ? …
          text: `${job.title}의 내용이 바뀌었어요.\n${changes.join('\n')}\n${timeChanged || dayChanged.length ? `확정된 분은 앱 '${myWorkTab(job.audience)}'에서 계속 ${job.audience === 'expert' ? '할지' : '근무할지'} 알려 주세요.` : '못 오게 되면 앱에서 담당자에게 알려 주세요.'}`,
          url: `/jobs/${id}`,
          tag: `change-${id}`,
        },
      )
      await audit(admin.id, 'job.change_notice', null, `${id} ${n}명 ${changes.map((c) => c.split(':')[0]).join(',')}`, admin.companyId)
      // ✏️ 정기 개선 2026-12-10 15:35: 알린 사람 수를 먼저 적고 동의 요청 문구를 뒤에 붙임 (예전엔 아래에서 덮어써 '동의를 요청했어요'가 저장 알림에서 빠졌음)
      note = ` 확정·지원자 ${n}명에게 바뀐 내용을 알렸어요.`
      // 근무시간이 바뀌면 확정자에게 '계속하시겠습니까' 동의를 받음 (알림은 위에서 보냄)
      // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜별 시간이 있는 공고는 아래에서 날짜마다 물음 · 예전: if (timeChanged && approved.length) {
      const perDay = hasDayTimes(before) || hasDayTimes(job)
      if (timeChanged && approved.length && !perDay) {
        await requestShiftChange({
          job,
          adminId: admin.id,
          userIds: approved.map((a) => a.user_id),
          workDate: null,
          start: job.start_time,
          end: job.end_time,
          reason: null,
          prevOf: () => ({ start: before.start_time, end: before.end_time }),
          notify: false,
        })
        note += ' 확정자에게 바뀐 시간으로 계속할지 동의를 요청했어요.'
      }
      // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 시간이 바뀐 날마다, 그날 일하는 확정자에게 그날 시간으로 동의 요청 (오늘·앞으로 날만 · 알림은 위에서 보냄) — 새로 추가
      if ((timeChanged || dayChanged.length) && approved.length && perDay) {
        const today = kstDate()
        const moved = dateList(job.start_date, job.end_date).filter((d) => {
          if (d < today) return false
          const a = jobDay(before, d)
          const b = jobDay(job, d)
          return hhmm(a.start_time) !== hhmm(b.start_time) || hhmm(a.end_time) !== hhmm(b.end_time)
        })
        let asked = 0
        for (const d of moved) {
          const users = approved.filter((a) => !a.available_dates?.length || a.available_dates.includes(d)).map((a) => a.user_id)
          if (!users.length) continue
          const now = jobDay(job, d)
          const prev = jobDay(before, d)
          asked += await requestShiftChange({
            job,
            adminId: admin.id,
            userIds: users,
            workDate: d,
            start: now.start_time,
            end: now.end_time,
            reason: null,
            prevOf: () => ({ start: prev.start_time, end: prev.end_time }),
            notify: false,
          })
        }
        if (asked) note += ' 확정자에게 바뀐 날의 시간으로 계속할지 동의를 요청했어요.'
      }
      // ✏️ 정기 개선 2026-12-10 15:35: 위로 옮김 · 예전: 여기서 note = ` 확정·지원자 ${n}명에게 바뀐 내용을 알렸어요.` (동의 요청 문구를 덮어씀)
      // 이미 서명한 계약서는 예전 내용 → 다시 받도록 안내
      if (changes.some((c) => /^(날짜|시간|장소|급여)/.test(c))) {
        const { count } = await db().from('signed_docs').select('id', { count: 'exact', head: true }).eq('job_id', id).eq('status', 'signed')
        if (count) note += ` 서명된 서류 ${count}건은 예전 내용이에요. 서류 탭에서 '다시 요청'을 눌러 주세요.`
      }
      revalidatePath('/admin/chat')
    }
  } else {
    const created = must(await db().from('jobs').insert({ ...row, company_id: admin.companyId, created_by: admin.id }).select('id').single()) as { id: string }
    id = created.id
  }
  revalidatePath('/admin/jobs')
  revalidatePath('/')
  redirect(`/admin/jobs/${id}?m=${encodeURIComponent(`저장했습니다.${note}`)}`)
}

export async function setJobStatus(jobId: string, status: Job['status']) {
  const admin = await requireAdmin()
  if (!isUuid(jobId) || !['draft', 'open', 'closed', 'done'].includes(status)) return
  const before = await companyJob(admin, jobId)
  // 취소한 행사는 되돌리지 않음 (지원이 모두 취소됨 → 복사해서 새 공고로)
  must(await db().from('jobs').update({ status }).eq('id', jobId).eq('company_id', admin.companyId).neq('status', 'cancelled'))
  revalidatePath(`/admin/jobs/${jobId}`)
  revalidatePath('/')
  // 모집을 마감하면 확정자에게 서명 서류(근로계약서 등)를 이때 보냄 (사용자 요청 2026-11-24 "모집완료 후 작성으로")
  // 이미 서류가 있는 사람은 건너뛰므로, 근무 전날 저녁 작업이 놓친 사람도 마감할 때 채워짐
  if (before && before.status !== 'cancelled' && before.status !== status && (status === 'closed' || status === 'done')) {
    const n = await issueDocsAndTell({ ...before, status }, admin.id, 'closed')
    // 모집을 마감했는데 결과를 못 들은 대기 지원자가 남음 → 지원자 탭 '미선발 알림'으로 바로 (테두리 한 번 · 마감만 하고 대기자를 잊지 않게)
    // 우리 회사 공고의 대기(보류 빼고)만 셈 · 정기 개선 2026-11-25 19:35
    if (status === 'closed') {
      const w = await db().from('applications').select('id', { count: 'exact', head: true }).eq('job_id', jobId).eq('company_id', admin.companyId).eq('status', 'applied').is('held_at', null)
      const left = w.error ? 0 : (w.count ?? 0)
      if (left > 0)
        redirect(`/admin/jobs/${jobId}?tab=apps&m=${encodeURIComponent(`모집을 마감했어요${n ? ` · 확정 ${n}명에게 서명할 서류를 보냈어요` : ''} · 대기 ${left}명에게 결과를 알려 주세요`)}#settle`)
    }
    if (n) back(`/admin/jobs/${jobId}`, `${status === 'done' ? '행사를 종료했어요' : '모집을 마감했어요'} · 확정 ${n}명에게 서명할 서류를 보냈어요`)
  }
}

/**
 * 공고 '서류' 탭 '지금 보내기': 모집 마감 전이라도 확정자에게 서명 서류를 바로 보냄 (관리자가 먼저 받고 싶을 때)
 * 우리 회사 공고만 (company_id) · 이미 서류가 있는 사람은 건너뜀
 */
export async function issueDocsNow(jobId: string, from?: 'dashboard' | FormData) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job || job.status === 'cancelled') return
  const n = await issueDocsAndTell(job, admin.id, 'closed')
  await audit(admin.id, 'doc.issue_now', null, `${jobId} ${n}명`, admin.companyId)
  revalidatePath(`/admin/jobs/${jobId}`)
  // 관리자 홈 할 일 '서류 안 보냄' 줄의 '보내기'에서 왔으면 홈에 그대로 (정기 개선 2026-11-25 04:36 · 공고에 들어가지 않고 바로)
  if (from === 'dashboard') {
    revalidatePath('/admin')
    back('/admin', n ? `${job.title} · 확정 ${n}명에게 서명할 서류를 보냈어요` : '보낼 사람이 없어요 · 확정자 모두 서류가 있어요')
  }
  back(`/admin/jobs/${jobId}?tab=docs`, n ? `확정 ${n}명에게 서명할 서류를 보냈어요` : '보낼 사람이 없어요 · 확정자 모두 서류가 있어요')
}

/**
 * 공고 화면 맨 위 스위치: 근무자에게 인원(남은 자리·칸 막대·'n명 모집') 보이기 켜고 끄기 — 공고 고치기의 같은 칸과 같은 값.
 * 다른 표시 항목·'인원 미정'은 그대로 두고 '켰음' 표시만 넣고 빼요. 우리 회사 공고만 (company_id)
 * 사용자 요청 2026-11-17 "채용 중인 인원 안 보이는 게 기본이고 보이기 기능을 켤 수 있게" — 고치기 화면까지 안 가도 되게
 */
export async function setHeadcountShown(jobId: string, show: boolean): Promise<{ ok?: boolean; error?: string }> {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return { error: '공고를 찾을 수 없어요.' }
  if (job.status === 'cancelled') return { error: '취소한 공고는 바꿀 수 없어요.' }
  const rest = (job.hidden_fields ?? []).filter((k) => k !== HEADCOUNT_SHOWN)
  const { error } = await db()
    .from('jobs')
    .update({ hidden_fields: show ? [...rest, HEADCOUNT_SHOWN] : rest })
    .eq('id', job.id)
    .eq('company_id', admin.companyId)
  if (error) return { error: '저장하지 못했어요. 잠시 뒤 다시 눌러 주세요.' }
  await audit(admin.id, show ? 'job.headcount_shown' : 'job.headcount_hidden', null, job.title, admin.companyId)
  revalidatePath(`/admin/jobs/${job.id}`)
  revalidatePath('/admin/jobs')
  revalidatePath(`/jobs/${job.id}`)
  revalidatePath('/')
  return { ok: true }
}

/**
 * 관리자 '행사 종료하기' (근무자의 '근무 종료'처럼 큰 버튼): 아직 근무 중인 사람은 예정 종료 시각(지났으면) 또는 지금으로 근무 종료,
 * 공고는 '행사 종료'로 바꾸고 정산 탭으로. 마지막 날부터만 (여러 날 행사의 중간 날엔 '오늘 근무 마무리'를 씀)
 * 사용자 요청 2026-11-06 "관리자도 근무자처럼 버튼들 만들어줘 · 행사 종료하기 등등"
 */
export async function endEvent(jobId: string) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return
  const path = `/admin/jobs/${jobId}`
  if (!['open', 'closed'].includes(job.status)) back(path, '이미 종료했거나 취소된 행사예요.')
  if (kstDate() < job.end_date) back(path, '마지막 날부터 행사를 종료할 수 있어요. 오늘 근무만 마치려면 \'오늘 근무 마무리\'를 눌러 주세요.')
  const open = must(
    await db().from('attendance').select('id, user_id, work_date, clock_in, sched_start, sched_end, note').eq('job_id', jobId).eq('company_id', admin.companyId).is('clock_out', null),
  ) as { id: string; user_id: string; work_date: string; clock_in: string; sched_start: string | null; sched_end: string | null; note: string | null }[]
  const now = new Date()
  const outOf = new Map<string, string>()
  await Promise.all(
    open.map(async (a) => {
      // 사람마다 그날 종료 시각이 지났으면 그 시각, 아니면 지금 (일괄 종료와 같은 규칙)
      const end = scheduledEnd(shiftOf(job, a), a.work_date)
      const out = end < now ? end : now
      const t = new Date(a.clock_in) < out ? out : now
      const note = [a.note, '행사 종료로 근무 종료'].filter(Boolean).join(' · ').slice(0, 300)
      const { error } = await db().from('attendance').update({ clock_out: t.toISOString(), note }).eq('id', a.id).is('clock_out', null)
      if (!error) outOf.set(a.user_id, kstTime(t))
    }),
  )
  must(await db().from('jobs').update({ status: 'done' }).eq('id', jobId).eq('company_id', admin.companyId).in('status', ['open', 'closed']))
  await audit(admin.id, 'job.end', null, `${jobId} 근무 종료 ${outOf.size}명`, admin.companyId)
  // 일한 근무자 모두에게 정산 예정일 안내 (지급일을 정해 둔 공고만)
  const paydayTold = await tellPaydayOnEnd(job, admin.id)
  if (outOf.size) {
    await tellWorkers([...outOf.keys()], {
      senderId: admin.id,
      companyId: admin.companyId,
      jobId,
      title: '🏁 행사가 끝났어요',
      text: (uid) => `${job.title} · 담당자가 행사를 종료하면서 ${outOf.get(uid)} 근무 종료로 기록했어요. 시각이 다르면 앱에서 기록 정정을 요청해 주세요.`,
      tag: `clockout-${jobId}`,
    })
  }
  revalidatePath(path)
  revalidatePath('/admin')
  revalidatePath('/admin/jobs')
  revalidatePath('/')
  back(
    `${path}?tab=pay`,
    `행사를 종료했어요.${outOf.size ? ` 근무 중이던 ${outOf.size}명은 근무 종료로 기록했어요.` : ''}${paydayTold ? ` ${paydayTold}명에게 정산 예정일을 알렸어요.` : ''}`,
  )
}

/**
 * 정산 예정일 알리기 (정산 탭): 이 행사에서 일한 근무자 모두에게 '💰 정산 예정일 안내' (앱 알림 + 문의함).
 * 근무자의 '지난 근무'에 그 날짜가 보임 · 사용자 요청 2026-11-06 "정산예정일자 고지기능 넣어줘"
 */
// ✏️ 정기 개선 2026-12-02 22:36: 정산 화면 '지금 정산할 일'에서도 알림 (form의 from=reports면 정산 화면으로 돌아감 · 그 밖엔 예전처럼 공고 정산 탭 · 권한·회사 확인·보내는 내용은 그대로)
export async function announcePayday(jobId: string, form: FormData) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return
  const fromReports = form.get('from') === 'reports'
  const path = fromReports ? '/admin/reports' : `/admin/jobs/${jobId}?tab=pay`
  const date = str(form, 'payday')
  if (!isDate(date)) back(path, '정산 예정일을 골라 주세요.')
  const memo = optLine(form, 'memo', 80)
  const ids = [
    ...new Set((must(await db().from('attendance').select('user_id').eq('job_id', jobId).eq('company_id', admin.companyId)) as { user_id: string }[]).map((r) => r.user_id)),
  ]
  if (!ids.length) back(path, '아직 근무 기록이 있는 근무자가 없어요.')
  await tellWorkers(ids, {
    senderId: admin.id,
    companyId: admin.companyId,
    jobId,
    title: `${SIGNAL.payday} 안내`,
    text: `${job.title} · 정산 예정일: ${fmtDate(date)}${memo ? `\n${memo}` : ''}`,
    url: '/me/history',
    tag: `payday-${jobId}`,
  })
  await audit(admin.id, 'job.payday', null, `${jobId} ${date} ${ids.length}명`, admin.companyId)
  revalidatePath(`/admin/jobs/${jobId}`)
  if (fromReports) revalidatePath('/admin/reports') // ✏️ 2026-12-02 22:36
  back(path, `${ids.length}명에게 정산 예정일(${fmtDate(date)})을 알렸어요.`)
}

/**
 * 근무 전날: '내일 갈게요'를 아직 안 누른 확정자에게 다시 알림 (문의함 + 휴대폰 알림 · 누르는 버튼이 함께 감).
 * 전화를 돌리기 전에 한 번에 알리는 용도 — 30분 안에는 또 보내지 않음 (여러 관리자가 겹쳐 누르거나 연달아 누르지 않게)
 */
export async function nudgeComing(jobId: string) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return
  const path = `/admin/jobs/${jobId}`
  const tomorrow = kstDate(new Date(Date.now() + 86_400_000))
  if (!['open', 'closed'].includes(job.status) || job.start_date !== tomorrow) back(path, '근무 전날에만 다시 알릴 수 있어요.')
  const [apps, msgs] = await Promise.all([
    db()
      .from('applications')
      .select('user_id, available_dates')
      .eq('company_id', admin.companyId)
      .eq('job_id', jobId)
      .eq('status', 'approved')
      .then((r) => must(r) as { user_id: string; available_dates: string[] | null }[]),
    db()
      .from('messages')
      .select('thread_user_id, from_admin, sender_id, body, created_at')
      .eq('company_id', admin.companyId)
      .eq('job_id', jobId)
      .order('created_at', { ascending: false })
      .limit(2000)
      .then((r) =>
        (must(r) as { thread_user_id: string; from_admin: boolean; sender_id: string | null; body: string; created_at: string }[]).sort((a, b) => b.created_at.localeCompare(a.created_at)),
      ),
  ])
  const came = new Set(msgs.filter((m) => !m.from_admin && isComing(m.body, tomorrow)).map((m) => m.thread_user_id))
  const to = [...new Set(apps.filter((a) => !a.available_dates || a.available_dates.includes(tomorrow)).map((a) => a.user_id))].filter((uid) => !came.has(uid))
  if (!to.length) back(path, '확정자 모두 ‘갈게요’를 눌렀어요.')
  // 관리자가 보낸 마지막 다시 알림 (자동 전날 안내는 보낸 사람이 없음)
  const last = msgs.find((m) => m.from_admin && m.sender_id && m.body.startsWith(SIGNAL.remind))
  if (last && Date.now() - Date.parse(last.created_at) < 30 * 60_000) back(path, `${kstTime(last.created_at)}에 다시 알렸어요. 조금 뒤에 눌러 주세요.`)
  await tellWorkers(to, {
    senderId: admin.id,
    companyId: admin.companyId,
    jobId,
    title: SIGNAL.remind,
    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간으로 (예전: hhmm(job.start_time))
    text: `${job.title} · ${fmtDate(tomorrow)} ${hhmm(jobDay(job, tomorrow).start_time)} 시작이에요.\n올 수 있으면 ‘내일 갈게요’를, 못 오게 되면 ‘못 가요’를 눌러 주세요.`,
    url: '/me#coming',
    button: 'coming',
    tag: `remind-${jobId}-${tomorrow}`,
  })
  await audit(admin.id, 'job.nudge', null, `${jobId} ${tomorrow} ${to.length}명`, admin.companyId)
  revalidatePath(path)
  back(path, `${to.length}명에게 다시 알렸어요.`)
}

export async function duplicateJob(jobId: string) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) back('/admin/jobs', '공고를 찾을 수 없습니다.')
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, created_at, updated_at, ...rest } = job as Job & { updated_at?: string }
  const created = must(
    await db()
      .from('jobs')
      .insert({ ...rest, company_id: admin.companyId, title: `${job.title} (복사)`, status: 'draft', created_by: admin.id })
      .select('id')
      .single(),
  ) as { id: string }
  redirect(`/admin/jobs/${created.id}/edit?open=schedule&m=${encodeURIComponent('복사본을 만들었습니다. 날짜를 바꾸고 공개로 저장하세요.')}`)
}

/**
 * 이 공고를 내가 맡은 다른 회사로 복사 (정기 개선 2026-11-24 11:35 — 회사마다 같은 행사를 다시 처음부터 쓰지 않게).
 * · 받을 회사는 내가 관리자(대표·관리자)로 있는 회사만 — 최고 관리자 권한으로만 보이는 회사는 안 됨. 서버가 다시 확인
 * · 지원자·출퇴근·서류는 가져가지 않음 (공고 내용만). 받는 회사에 임시 저장으로 생기고, 그 회사 화면으로 바꿔서 고치기를 엶
 * · 받을 서류: 그 회사에 같은 이름의 서식이 있으면 그것으로, 없으면 빼고 무엇을 뺐는지 알려 줌 (다른 회사 서식이 섞이지 않게)
 */
/**
 * 공고 내용을 한 회사(from)에서 다른 회사(to)로 임시 저장 공고로 복사 (두 회사 모두 내가 대표·관리자로 있는지는 부르는 쪽이 먼저 확인).
 * 받을 서류는 받는 회사의 같은 이름 · 사용 중인 서식으로 바꾸고, 없으면 빼서 이름을 돌려줌 (다른 회사 서식이 섞이지 않게)
 */
async function copyJobInto(adminId: string, job: Job, fromId: string, to: { id: string }): Promise<{ id: string; dropped: string[]; premiumDiff: boolean }> {
  const docs = job.required_docs ?? []
  let mapped: string[] = []
  const dropped: string[] = []
  if (docs.length) {
    const [mine, theirs] = await Promise.all([
      db().from('doc_templates').select('id, title').eq('company_id', fromId).in('id', docs).then((r) => must(r) as { id: string; title: string }[]),
      db().from('doc_templates').select('id, title, active').eq('company_id', to.id).then((r) => (must(r) as { id: string; title: string; active: boolean }[]).filter((t) => t.active)),
    ])
    const byTitle = new Map<string, string>()
    for (const t of theirs) if (!byTitle.has(t.title.trim())) byTitle.set(t.title.trim(), t.id)
    for (const id of docs) {
      const title = mine.find((t) => t.id === id)?.title.trim()
      if (!title) continue
      const t = byTitle.get(title)
      if (t) { if (!mapped.includes(t)) mapped.push(t) } else dropped.push(title)
    }
    mapped = mapped.slice(0, 20)
  }
  const settings = await getSettings(to.id)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, created_at, updated_at, ...rest } = job as Job & { updated_at?: string }
  const created = must(
    await db()
      .from('jobs')
      .insert({ ...rest, company_id: to.id, title: `${job.title} (복사)`, status: 'draft', created_by: adminId, required_docs: mapped })
      .select('id')
      .single(),
  ) as { id: string }
  return { id: created.id, dropped, premiumDiff: job.premium_enabled !== settings.workplace_5plus }
}

/** 복사 뒤 고치기 화면 위 안내: 한 일 · 뺀 서류 · 가산수당 차이 */
function copyNotes(head: string, r: { dropped: string[]; premiumDiff: boolean }): string {
  const notes = [head]
  if (r.dropped.length) notes.push(`이 회사에 없는 서류는 뺐어요: ${r.dropped.slice(0, 2).join(', ')}${r.dropped.length > 2 ? ` 외 ${r.dropped.length - 2}개` : ''}`)
  if (r.premiumDiff) notes.push('가산수당 설정이 이 회사 기본과 달라요')
  return notes.join(' · ')
}

export async function copyJobToCompany(jobId: string, form: FormData) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) back('/admin/jobs', '공고를 찾을 수 없어요.')
  const toId = str(form, 'company', 40)
  const target = admin.companies.find((c) => c.id === toId && c.id !== admin.companyId && c.role !== 'super')
  if (!target) back(`/admin/jobs/${jobId}`, '복사할 수 없는 회사예요.')
  const r = await copyJobInto(admin.id, job, admin.companyId, target)
  await audit(admin.id, 'job.copy_company', null, `${jobId} → ${r.id} ${admin.companyName} → ${target.name} · ${job.title}`.slice(0, 500), target.id)
  // 받은 회사 화면으로 바꿔서 바로 고치기 (회사 바꾸기와 같은 쿠키)
  ;(await cookies()).set(COMPANY_COOKIE, target.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  })
  // ✏️ 정기 개선 2027-01-01 11:35: 주소에 &from=원래 공고 번호 추가 → 수정 화면 맨 위 '지금 ‘둘째’ 화면 · ‹ 본사 원래 공고' 줄 (화면이 서버에서 다시 확인 · 권한·복사는 그대로)
  //   예전: redirect(`/admin/jobs/${r.id}/edit?open=schedule&m=${encodeURIComponent(copyNotes(…, r))}`)
  redirect(`/admin/jobs/${r.id}/edit?open=schedule&from=${jobId}&m=${encodeURIComponent(copyNotes(`${target.name}${roJosa(target.name)} 복사했어요 · 날짜를 바꾸고 공개로 저장하세요`, r))}`)
}

/**
 * 새 공고 화면 '내 다른 회사 공고로 시작': 내가 대표·관리자로 있는 다른 회사의 공고를 지금 회사로 가져와 임시 저장 (정기 개선 2026-11-24 13:35).
 * 공고 번호만 받으므로 서버가 그 공고의 회사를 다시 읽어 내 회사(최고 관리자 권한으로만 보이는 회사 제외)인지 확인. 원래 공고는 그대로
 */
export async function importJobFromCompany(form: FormData) {
  const admin = await requireAdmin()
  const jobId = str(form, 'job', 40)
  if (!isUuid(jobId)) back('/admin/jobs/new', '가져올 공고를 찾을 수 없어요.')
  const job = (await getJob(jobId)) as Job | null
  const from = job ? admin.companies.find((c) => c.id === job.company_id && c.id !== admin.companyId && c.role !== 'super') : undefined
  if (!job || !from) back('/admin/jobs/new', '가져올 공고를 찾을 수 없어요.')
  const r = await copyJobInto(admin.id, job, from.id, { id: admin.companyId })
  await audit(admin.id, 'job.import_company', null, `${jobId} → ${r.id} ${from.name} → ${admin.companyName} · ${job.title}`.slice(0, 500), admin.companyId)
  redirect(`/admin/jobs/${r.id}/edit?open=schedule&m=${encodeURIComponent(copyNotes(`${from.name}에서 가져왔어요 · 날짜를 바꾸고 공개로 저장하세요`, r))}`)
}

export async function deleteJob(jobId: string) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return
  const [{ count: atts }, { count: signed }, { count: approved }] = await Promise.all([
    db().from('attendance').select('id', { count: 'exact', head: true }).eq('job_id', jobId),
    db().from('signed_docs').select('id', { count: 'exact', head: true }).eq('job_id', jobId).eq('status', 'signed'),
    db().from('applications').select('id', { count: 'exact', head: true }).eq('job_id', jobId).eq('status', 'approved'),
  ])
  if (atts || signed) {
    back(`/admin/jobs/${jobId}`, '근무 기록이나 서명된 서류가 있어 삭제할 수 없습니다. 상태를 "종료"로 바꿔 주세요.')
  }
  // 실수 막기: 아직 안 끝난 행사에 확정된 근무자가 있으면 지우지 않음 (지우면 근무자는 알림 없이 근무가 사라짐) → 행사 취소로 알리게
  if (approved && job.status !== 'cancelled' && job.end_date >= kstDate()) {
    back(`/admin/jobs/${jobId}`, `확정된 근무자 ${approved}명이 있어 삭제하지 않았어요. 지우면 근무자는 알림 없이 근무가 사라져요. 더보기의 '행사가 취소됐나요?'로 취소하면 근무자에게 알려져요.`)
  }
  must(await db().from('jobs').delete().eq('id', jobId))
  await audit(admin.id, 'job.delete', null, jobId, admin.companyId)
  revalidatePath('/admin/jobs')
  back('/admin/jobs', '공고를 삭제했습니다.')
}

/**
 * 행사 취소 (우천·주최측 사정 등): 공고를 '행사 취소'로, 확정·대기 지원을 모두 취소하고 서명 대기 서류를 지움.
 * 확정자·지원자 각자에게 사유와 함께 알림. 이미 근무 기록이 있으면 (행사 도중) 종료로 처리하도록 막음
 */
export async function cancelEvent(jobId: string, form: FormData) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return
  const path = `/admin/jobs/${jobId}`
  if (job.status === 'cancelled') back(path, '이미 취소한 행사입니다.')
  const reason = str(form, 'reason', 200)
  if (!reason) back(path, '취소 사유를 적어 주세요. 근무자에게 그대로 전달돼요.')
  const { count: worked } = await db().from('attendance').select('id', { count: 'exact', head: true }).eq('job_id', jobId)
  if (worked) back(path, '이미 근무 기록이 있어 행사 취소로 바꿀 수 없어요. 남은 날짜는 공고를 고쳐 줄이거나 \'행사 종료\'를 눌러 주세요.')
  const apps = must(
    await db().from('applications').select('id, user_id, status').eq('job_id', jobId).in('status', ['approved', 'applied']),
  ) as { id: string; user_id: string; status: string }[]
  must(await db().from('jobs').update({ status: 'cancelled' }).eq('id', jobId).eq('company_id', admin.companyId))
  if (apps.length) {
    must(
      await db()
        .from('applications')
        .update({ status: 'cancelled', admin_memo: `행사 취소: ${reason}`.slice(0, 300) })
        .in('id', apps.map((a) => a.id)),
    )
  }
  // 서명 대기는 지우고, 이미 서명한 서류도 무효로 (근무 기록이 없는 행사라서)
  for (const a of apps) await releaseDocs(jobId, a.user_id)
  const n = await tellWorkers(
    apps.map((a) => a.user_id),
    {
      senderId: admin.id,
      companyId: job.company_id,
      jobId,
      title: SIGNAL.cancel,
      text: `${job.title} (${fmtDateRange(job.start_date, job.end_date)} ${hhmm(job.start_time)}) 행사가 취소됐어요.\n사유: ${reason}\n지원·확정은 모두 취소 처리됐어요. 불편을 드려 죄송합니다.`,
      url: '/me/chat',
      tag: `cancel-${jobId}`,
    },
  )
  await audit(admin.id, 'job.cancel', null, `${jobId} ${n}명 ${reason}`.slice(0, 500), admin.companyId)
  revalidatePath('/admin/jobs')
  revalidatePath('/admin')
  revalidatePath('/')
  back(path, `행사를 취소했어요.${n ? ` 확정·지원자 ${n}명에게 알렸어요.` : ''}`)
}

// ───────────── 지원자 ─────────────

/** 근무 확정 알림 (서류가 있으면 서명 안내) */
/**
 * 확정 알림: 근무자 문의함에 남기고(휴대폰 알림을 안 켠 사람도 앱에서 안 읽음 표시로 알게) 휴대폰 알림도.
 * 서명할 서류가 있으면 함께 안내
 */
async function tellApproved(job: Job, userIds: string[], adminId: string | null) {
  if (!userIds.length) return
  // 오늘 근무가 이미 시작한 뒤 확정된 사람 (오늘 날짜에 지원한 사람만): 지금 와 달라는 말 + 도착 시간 알리기를 맨 앞에
  // (확정 알림만 받고 내일부터인 줄 알거나, 늦는다는 말 없이 오지 않게)
  const today = kstDate()
  const startedToday =
    dateList(job.start_date, job.end_date).includes(today) && Date.now() >= dayStart(job, today).getTime() && !workOver(job, today) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) 그날 시간 (예전: kstAt(today, job.start_time))
  let late = new Set<string>()
  if (startedToday) {
    // 사람이 많아도 100명씩 나눠 물음
    const { data: rows } = await byIds<{ user_id: string; available_dates: string[] | null }>(userIds, (part) =>
      db().from('applications').select('user_id, available_dates').eq('job_id', job.id).in('user_id', part),
    )
    // 지원 날짜는 지금 공고 날짜 안의 것만 (지원 뒤 행사 날짜가 바뀌었으면 공고 날짜 전체로 봄 · 대시보드 '이미 시작'과 같게)
    const all = dateList(job.start_date, job.end_date)
    late = new Set(
      rows
        .filter((r) => {
          const mine = (r.available_dates ?? []).filter((d) => all.includes(d))
          return !mine.length || mine.includes(today)
        })
        .map((r) => r.user_id),
    )
  }
  const send = (ids: string[], now: boolean) =>
    ids.length
      ? tellWorkers(ids, {
          senderId: adminId,
          companyId: job.company_id,
          jobId: job.id,
          title: job.audience === 'expert' ? '✅ 의뢰가 확정됐어요' : '✅ 근무가 확정됐어요',
          text: [
            // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간으로 (예전: hhmm(job.start_time))
            now ? `⏰ 오늘 근무는 ${hhmm(jobDay(job, kstDate()).start_time)}에 이미 시작했어요. 아직 현장이 아니면 바로 와 주시고 ‘${myWorkTab(job.audience)}’에서 도착 시간을 알려 주세요.` : '',
            job.title,
            `${scheduleSummary(job)}${job.location_name ? ` · ${job.location_name}` : ''}`,
            job.required_docs.length
              ? docsDue(job)
                ? `✍️ 앱 ‘${myWorkTab(job.audience)}’에서 서류에 서명해 주세요.`
                : `✍️ 서명할 서류(${contractNameOf(job.audience)} 등)는 모집이 끝나면 보내 드려요. 늦어도 ${docsAutoAt(job, Date.now(), true) ?? '근무 전날 저녁'}에는 와요.`
              : '',
          ]
            .filter(Boolean)
            .join('\n'),
          // 서류가 바로 생겼으면 알림을 누를 때 '서명할 서류' 칸으로 (이미 시작한 근무면 내 근무 맨 위 — 도착 알리기)
          url: !now && job.required_docs.length && docsDue(job) ? '/me#sign-docs' : '/me',
          tag: `approved-${job.id}`,
        })
      : null
  await send(userIds.filter((u) => late.has(u)), true)
  await send(userIds.filter((u) => !late.has(u)), false)
}

/** 미선발 알림: 근무자가 결과를 몰라 계속 기다리거나 "확정됐나요?" 문의하지 않게 (문의함 + 휴대폰 알림) */
async function tellNotSelected(job: Job, userIds: string[], adminId: string, closed: boolean) {
  return tellWorkers(userIds, {
    senderId: adminId,
    companyId: job.company_id,
    jobId: job.id,
    title: '🙏 이번엔 함께하지 못해요',
    text: `${job.title}\n${scheduleSummary(job)}\n${closed ? '모집이 마감돼 ' : ''}이번에는 함께하지 못하게 됐어요. 지원해 주셔서 고마워요. 다음 행사 때 다시 만나요!`,
    // 다른 공고 목록으로 (관리자 계정이 근무자로 받아도 관리자 화면으로 넘어가지 않게 표시를 붙임)
    url: '/?from=push',
    tag: `notsel-${job.id}`,
  })
}

/**
 * 확정 뒤 관리자 안내에 붙이는 금액 (관리자에게만 · 사용자 요청 2026-11-24 "지원자를 확정하면 확정한 전체 일정 얼마인지 알려줘")
 * 한 사람: 'n일 약 ○원' · 여러 사람: '이번 n명 약 ○원' + 이 공고 확정 전체 '확정 n명 전체 약 ○원' (공고 시간대로 일했을 때의 세전 예상)
 */
async function planNote(job: Job, userIds: string[]): Promise<string> {
  const { data } = await db().from('applications').select('user_id, available_dates').eq('job_id', job.id).eq('status', 'approved').range(0, 4999)
  const rows = (data ?? []) as { user_id: string; available_dates: string[] | null }[]
  if (!rows.length) return ''
  const plan = planner(job)
  const mine = rows.filter((r) => userIds.includes(r.user_id))
  const total = rows.reduce((t, r) => t + plan(r.available_dates).gross, 0)
  const head =
    mine.length === 1
      ? `${plan(mine[0].available_dates).days}일 약 ${won(plan(mine[0].available_dates).gross)}`
      : mine.length > 1
        ? `이번 ${mine.length}명 약 ${won(mine.reduce((t, r) => t + plan(r.available_dates).gross, 0))}`
        : ''
  return [head, `확정 ${rows.length}명 전체 약 ${won(total)}`].filter(Boolean).join(' · ')
}

/**
 * ✏️ 사용자 요청 2026-12-12 "확정이 되어있는 근무가 있을때 다른 근무에 투입안되도록": 막을 때 쓰는 말과 이름 묶음
 * ('김하나·이두리 외 n명' — 한 줄에 들어가게 2명까지 이름)
 */
const BUSY_TAIL = '그 근무를 먼저 취소하거나 대기로 바꿔야 확정할 수 있어요.'
async function namesOf(ids: string[]): Promise<string> {
  if (!ids.length) return ''
  const { data } = await db().from('users').select('id, name').in('id', ids.slice(0, 2))
  const names = ((data ?? []) as { id: string; name: string }[]).map((u) => u.name)
  return `${names.join('·') || '근무자'}${ids.length > 2 ? ` 외 ${ids.length - 2}명` : ''}`
}

/** from='dashboard': 대시보드에서 눌렀으면 처리 뒤 대시보드 위쪽에 '○○님 확정 · 알림을 보냈어요' (누가 어떻게 됐는지 바로 보이게) */
// (공고 화면처럼 두 값만 묶어 폼에 걸면 세 번째 자리에 폼 데이터가 들어오므로 'dashboard'일 때만 대시보드로)
export async function decideApplication(appId: string, status: 'approved' | 'rejected' | 'applied', from?: 'dashboard' | 'chat' | FormData) {
  const admin = await requireAdmin()
  if (!isUuid(appId) || !['approved', 'rejected', 'applied'].includes(status)) return
  // ✏️ 사용자 요청 2026-12-12: available_dates도 읽음 (같은 시간 확정 근무 확인용) · 예전: 'id, job_id, user_id, status'
  const app = await companyRow<{ id: string; job_id: string; user_id: string; company_id: string; status: string; available_dates: string[] | null }>(
    admin,
    'applications',
    appId,
    'id, job_id, user_id, status, available_dates',
  )
  if (!app) return
  // ✏️ 사용자 요청 2026-12-12 "확정이 되어있는 근무가 있을때 다른 근무에 투입안되도록": 같은 시간에 이 회사 다른 공고에 확정돼 있으면 확정하지 않음
  // (이 회사 확정만 봄 — 다른 회사 일정은 보지 않음) · 대기·미선발로 바꾸는 건 그대로
  if (status === 'approved' && app.status !== 'approved') {
    const job = await getJob(app.job_id)
    const c = job ? (await approvedClashes(job, [{ userId: app.user_id, dates: app.available_dates }], admin.companyId)).get(app.user_id) : undefined
    if (c) {
      const where = from === 'dashboard' ? '/admin' : from === 'chat' ? `/admin/chat/${app.user_id}` : `/admin/jobs/${app.job_id}?tab=apps`
      back(where, `${await namesOf([app.user_id])}님은 같은 시간 ${clashText(c)}에 확정돼 있어요. ${BUSY_TAIL}`)
    }
  }
  must(
    await db()
      .from('applications')
      // 확정·미선발·대기로 정하면 보류는 풀림
      .update({ status, decided_at: status === 'applied' ? null : new Date().toISOString(), held_at: null })
      .eq('id', appId),
  )
  if (status === 'approved') {
    const job = await getJob(app.job_id)
    if (job) {
      // 서명 서류는 모집이 끝난 뒤에 (이미 마감했거나 근무가 내일 안이면 바로)
      await ensureDocsWhenDue(job, [app.user_id])
      await tellApproved(job, [app.user_id], admin.id)
    }
  } else {
    // 되돌리면(대기로·미선발) 서명 대기 서류는 지우고, 이미 서명한 서류도 무효로 (다시 확정하면 새로 서명)
    const voided = await releaseDocs(app.job_id, app.user_id)
    if (voided) await audit(admin.id, 'doc.void_on_revert', app.user_id, `${app.job_id} ${voided}건`, admin.companyId)
    // 대기 중이던 지원을 미선발로 정하면 근무자에게 결과를 알림
    if (status === 'rejected' && app.status === 'applied') {
      const job = await getJob(app.job_id)
      if (job) await tellNotSelected(job, [app.user_id], admin.id, false)
    }
    // 확정을 되돌리면(아직 끝나지 않은 행사): 확정된 줄 알고 현장에 나오지 않게 근무자에게 알림
    if (app.status === 'approved') {
      const job = await getJob(app.job_id)
      if (job && job.end_date >= kstDate()) {
        await tellWorkers([app.user_id], {
          senderId: admin.id,
          companyId: job.company_id,
          jobId: job.id,
          title: '↩️ 근무 확정이 취소됐어요',
          text: `${job.title}\n${scheduleSummary(job)}\n담당자가 확정을 ${status === 'rejected' ? '취소' : '대기로 바꿨'}어요. 다시 확정되기 전에는 현장에 나오지 않아도 돼요. 궁금한 점은 여기로 물어봐 주세요.`,
          url: '/me/chat',
          tag: `unapproved-${job.id}`,
        })
      }
    }
  }
  revalidatePath(`/admin/jobs/${app.job_id}`)
  revalidatePath('/admin')
  if ((from === 'dashboard' || from === 'chat') && status !== 'applied') {
    const { data: u } = await db().from('users').select('name').eq('id', app.user_id).maybeSingle()
    const name = (u as { name: string } | null)?.name ?? '근무자'
    // 휴대폰 한 줄에 들어가게 짧게
    let msg = status === 'approved' ? `${name}님 확정 · 알림을 보냈어요` : app.status === 'applied' ? `${name}님 미선발 · 알림을 보냈어요` : `${name}님을 미선발로 바꿨어요`
    // 확정이면 그 사람 전체 일정 금액 + 공고 확정 전체 (관리자에게만)
    if (status === 'approved') {
      const job = await getJob(app.job_id)
      const note = job ? await planNote(job, [app.user_id]) : ''
      if (note) msg = `${msg} · ${note}`
    }
    // 문의 대화('확정 여부가 궁금해요')에서 눌렀으면 그 대화로
    if (from === 'chat') revalidatePath(`/admin/chat/${app.user_id}`)
    redirect(`${from === 'chat' ? `/admin/chat/${app.user_id}` : '/admin'}?m=${encodeURIComponent(msg)}`)
  }
}

export async function approveAllApplied(jobId: string) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return
  // ✏️ 사용자 요청 2026-12-12: available_dates도 읽고, 같은 시간 이 회사 다른 공고에 확정된 사람은 빼고 확정 · 예전: select('id, user_id') 그대로 모두 확정
  const all = must(
    // 보류한 지원자는 '모두 확정'에서 빼고
    await db().from('applications').select('id, user_id, available_dates').eq('job_id', jobId).eq('status', 'applied').is('held_at', null),
  ) as { id: string; user_id: string; available_dates: string[] | null }[]
  if (!all.length) return
  const busy = await approvedClashes(job, all.map((a) => ({ userId: a.user_id, dates: a.available_dates })), admin.companyId)
  const apps = all.filter((a) => !busy.has(a.user_id))
  const busyNote = busy.size ? ` 같은 시간 다른 근무에 확정된 ${await namesOf([...busy.keys()])}님은 확정하지 않았어요.` : ''
  if (!apps.length) back(`/admin/jobs/${jobId}?tab=apps`, `확정하지 않았어요.${busyNote} ${BUSY_TAIL}`)
  // 대기자가 많아도(수백 명) 한 번에: 100명씩 나눠 바꾸고 · 서류는 한꺼번에 (예전: 한 사람씩 차례로 → 서버 시간이 넘을 수 있었음)
  must(
    await byIds(
      apps.map((a) => a.id),
      (part) => db().from('applications').update({ status: 'approved', decided_at: new Date().toISOString() }).in('id', part),
    ),
  )
  await ensureDocsWhenDue(job, apps.map((a) => a.user_id))
  await tellApproved(job, apps.map((a) => a.user_id), admin.id)
  revalidatePath(`/admin/jobs/${jobId}`)
  // 확정한 일정 금액 (관리자에게만): 이번에 확정한 사람들 · 공고 확정 전체
  const note = await planNote(job, apps.map((a) => a.user_id))
  back(`/admin/jobs/${jobId}?tab=apps`, `${apps.length}명을 확정했어요. 근무자에게 알렸어요.${note ? ` ${note}` : ''}${busyNote}`) // ✏️ 사용자 요청 2026-12-12: busyNote 더함
}

/** 지원자 탭에서 고른 사람만 한 번에 확정 (대기 중인 지원만) */
/**
 * 지원자 보류 / 보류 풀기 (사용자 요청 2026-11-06 "확정과 미선발 외에도 보류 · 근무자에게는 알림 가지 않게").
 * 상태는 그대로 '지원'(applied) — 근무자 화면은 계속 '검토 중'이고 알림·문의함 기록 없음. 관리자 화면에서만 '보류' 칸으로 모음
 */
export async function holdApplication(appId: string, hold: boolean, from?: 'dashboard' | FormData) {
  const admin = await requireAdmin()
  if (!isUuid(appId)) return
  const app = await companyRow<{ id: string; job_id: string; user_id: string; company_id: string; status: string }>(admin, 'applications', appId, 'id, job_id, user_id, status')
  if (!app) return
  const path = from === 'dashboard' ? '/admin' : `/admin/jobs/${app.job_id}?tab=apps`
  if (app.status !== 'applied') back(path, '대기 중인 지원자만 보류할 수 있어요.')
  must(await db().from('applications').update({ held_at: hold ? new Date().toISOString() : null }).eq('id', appId).eq('status', 'applied'))
  await audit(admin.id, hold ? 'application.hold' : 'application.unhold', app.user_id, app.job_id, admin.companyId)
  const { data: u } = await db().from('users').select('name').eq('id', app.user_id).maybeSingle()
  const name = (u as { name: string } | null)?.name ?? '지원자'
  revalidatePath(`/admin/jobs/${app.job_id}`)
  revalidatePath('/admin')
  back(path, hold ? `${name}님 보류 · 근무자에게는 알리지 않았어요` : `${name}님 보류를 풀었어요 · 다시 대기`)
}

/**
 * 고른 지원자를 한 번에 확정 또는 미선발 (사용자 요청 2026-11-08 "반복적인 일을 해야할 때 한 번에").
 * scope: 공고 id(지원자 탭) 또는 'dashboard'(대시보드 · 여러 공고에 걸쳐).
 * 이 회사의 대기 중인 지원만 처리하고, 공고마다 확정 알림·서류 / 미선발 알림을 보냄
 */
export async function decideSelected(scope: string, status: 'approved' | 'rejected', form: FormData) {
  const admin = await requireAdmin()
  if (status !== 'approved' && status !== 'rejected') return
  const onJob = scope !== 'dashboard'
  if (onJob && !isUuid(scope)) return
  const path = onJob ? `/admin/jobs/${scope}?tab=apps` : '/admin'
  const all = [...new Set(form.getAll('app').map(String).filter(isUuid))]
  if (!all.length) back(path, '지원자를 골라 주세요.')
  // 한 번에 BULK_MAX명까지 (화면 막대도 그 이상이면 버튼을 잠금) · 넘게 보내오면 처리하지 않고 알려 줌 (일부만 되고 모르는 일이 없게)
  if (all.length > BULK_MAX) back(path, `한 번에 ${BULK_MAX}명까지 처리할 수 있어요. ${all.length - BULK_MAX}명을 빼고 다시 눌러 주세요.`)
  const ids = all
  // 100명씩 나눠 물음 (한 주소에 수백 명을 넣으면 거절됨)
  const rows = (
    must(
      // ✏️ 사용자 요청 2026-12-12: available_dates도 읽음 (같은 시간 확정 근무 확인용) · 예전: 'id, user_id, job_id, status, company_id'
      await byIds<{ id: string; user_id: string; job_id: string; status: string; company_id: string; available_dates: string[] | null }>(ids, (part) => {
        let q = db().from('applications').select('id, user_id, job_id, status, company_id, available_dates').in('id', part).eq('company_id', admin.companyId).eq('status', 'applied')
        if (onJob) q = q.eq('job_id', scope)
        return q
      }),
    )
  ).filter(
    (a) => a.status === 'applied' && a.company_id === admin.companyId && ids.includes(a.id) && (!onJob || a.job_id === scope),
  )
  // 공고도 이 회사 것인지 한 번 더 (공고별로 알림을 보내므로)
  const jobs = new Map<string, Job>()
  for (const jid of new Set(rows.map((a) => a.job_id))) {
    const job = await companyJob(admin, jid)
    if (job) jobs.set(jid, job)
  }
  // ✏️ 사용자 요청 2026-12-12 "확정이 되어있는 근무가 있을때 다른 근무에 투입안되도록": 확정이면 같은 시간 이 회사 다른 공고에 확정된 사람은 뺌
  // (이번에 함께 고른 다른 공고끼리 겹치는 사람도 — 먼저 나온 공고 하나만) · 예전: const apps = rows.filter((a) => jobs.has(a.job_id))
  let apps = rows.filter((a) => jobs.has(a.job_id))
  const skipped = new Set<string>()
  if (status === 'approved' && apps.length) {
    const kept: typeof apps = []
    for (const [jid, job] of jobs) {
      const mine = apps.filter((a) => a.job_id === jid)
      const busy = await approvedClashes(job, mine.map((a) => ({ userId: a.user_id, dates: a.available_dates })), admin.companyId)
      for (const a of mine) {
        const sameBatch = kept.some((k) => {
          if (k.user_id !== a.user_id) return false
          const kj = jobs.get(k.job_id)!
          return overlapAll({ ...job, dates: a.available_dates }, { ...kj, dates: k.available_dates }, Date.now()).length > 0
        })
        if (busy.has(a.user_id) || sameBatch) skipped.add(a.user_id)
        else kept.push(a)
      }
    }
    apps = kept
  }
  const busyNote = skipped.size ? ` 같은 시간 다른 근무에 확정된 ${await namesOf([...skipped])}님은 확정하지 않았어요.` : ''
  if (!apps.length) back(path, skipped.size ? `확정하지 않았어요.${busyNote} ${BUSY_TAIL}` : '이미 처리된 지원이에요.')
  must(
    await byIds(
      apps.map((a) => a.id),
      (part) => db().from('applications').update({ status, decided_at: new Date().toISOString(), held_at: null }).in('id', part).eq('status', 'applied'),
    ),
  )
  let told = 0
  for (const [jid, job] of jobs) {
    const users = apps.filter((a) => a.job_id === jid).map((a) => a.user_id)
    if (!users.length) continue
    if (status === 'approved') {
      // 서류는 공고마다 한 번에 (예전: 한 사람씩 차례로 → 수백 명이면 서버 시간이 넘어 일부만 서류가 생길 수 있었음)
      await ensureDocsWhenDue(job, users)
      await tellApproved(job, users, admin.id)
    } else told += await tellNotSelected(job, users, admin.id, false)
    revalidatePath(`/admin/jobs/${jid}`)
  }
  await audit(admin.id, status === 'approved' ? 'app.approve_selected' : 'app.reject_selected', null, `${[...jobs.keys()].join(',')} ${apps.length}명`, admin.companyId)
  revalidatePath('/admin')
  // 확정이면 이번에 확정한 일정 금액 (관리자에게만 · 한 공고면 그 공고 확정 전체도)
  let note = ''
  if (status === 'approved') {
    if (jobs.size === 1) {
      const [job] = jobs.values()
      note = await planNote(job, apps.map((a) => a.user_id))
    } else {
      // 여러 공고를 한 번에(대시보드): 이번에 확정한 사람들의 일정 금액 합계만
      let g = 0
      for (const job of jobs.values()) {
        const ids = apps.filter((a) => a.job_id === job.id).map((a) => a.user_id)
        const { data } = await db().from('applications').select('user_id, available_dates').eq('job_id', job.id).in('user_id', ids)
        const plan = planner(job)
        g += ((data ?? []) as { available_dates: string[] | null }[]).reduce((t, r) => t + plan(r.available_dates).gross, 0)
      }
      if (g > 0) note = `이번 ${apps.length}명 약 ${won(g)}`
    }
  }
  // ✏️ 사용자 요청 2026-12-12: 확정 끝에 busyNote 더함
  back(path, status === 'approved' ? `${apps.length}명을 확정했어요. 근무자에게 알렸어요.${note ? ` ${note}` : ''}${busyNote}` : `${apps.length}명을 미선발로 정하고 ${told}명에게 알렸어요.`)
}

/**
 * 고른 지원자를 한 번에 보류 (근무자에게는 알리지 않음 · 상태는 그대로 대기 — 하나씩 보류와 같게).
 * scope: 공고 id(지원자 탭) 또는 'dashboard'. 이 회사의 대기 중인 지원만
 */
export async function holdSelected(scope: string, form: FormData) {
  const admin = await requireAdmin()
  const onJob = scope !== 'dashboard'
  if (onJob && !isUuid(scope)) return
  const path = onJob ? `/admin/jobs/${scope}?tab=apps` : '/admin'
  const ids = [...new Set(form.getAll('app').map(String).filter(isUuid))]
  if (!ids.length) back(path, '보류할 지원자를 골라 주세요.')
  if (ids.length > BULK_MAX) back(path, `한 번에 ${BULK_MAX}명까지 처리할 수 있어요. ${ids.length - BULK_MAX}명을 빼고 다시 눌러 주세요.`)
  const apps = (
    must(
      await byIds<{ id: string; job_id: string; status: string; company_id: string; held_at: string | null }>(ids, (part) => {
        let q = db().from('applications').select('id, job_id, status, company_id, held_at').in('id', part).eq('company_id', admin.companyId).eq('status', 'applied')
        if (onJob) q = q.eq('job_id', scope)
        return q
      }),
    )
  ).filter(
    (a) => a.status === 'applied' && a.company_id === admin.companyId && !a.held_at && ids.includes(a.id) && (!onJob || a.job_id === scope),
  )
  if (!apps.length) back(path, '이미 처리된 지원이에요.')
  must(
    await byIds(
      apps.map((a) => a.id),
      (part) => db().from('applications').update({ held_at: new Date().toISOString() }).in('id', part).eq('status', 'applied'),
    ),
  )
  await audit(admin.id, 'application.hold_selected', null, `${[...new Set(apps.map((a) => a.job_id))].join(',')} ${apps.length}명`, admin.companyId)
  for (const jid of new Set(apps.map((a) => a.job_id))) revalidatePath(`/admin/jobs/${jid}`)
  revalidatePath('/admin')
  back(path, `${apps.length}명 보류 · 근무자에게는 알리지 않았어요`)
}

/**
 * 모집이 끝났는데 남은 대기 지원자: 한 번에 미선발로 정리하고 '이번엔 함께하지 못해요' 알림
 * (결과를 몰라 계속 기다리거나 "확정됐나요?" 문의하지 않게)
 */
// from='dashboard': 대시보드 '확인할 일'에서 눌렀으면 대시보드로 돌아가 결과 한 줄 (공고 화면처럼 폼 데이터가 마지막 자리에 들어와도 'dashboard'일 때만)
export async function rejectWaiting(jobId: string, close?: unknown, from?: unknown) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return
  const path = from === 'dashboard' ? '/admin' : `/admin/jobs/${jobId}?tab=apps`
  // close: 아직 모집 중인데 필요한 만큼 뽑았으면 (예: 10명 계획 · 5명만 뽑음) 모집을 마감하고 남은 대기자에게 알림
  const closing = close === true && job.status === 'open'
  const apps = must(
    // 보류한 지원자는 빼고 (보류는 관리자가 따로 정함)
    await db().from('applications').select('id, user_id').eq('job_id', jobId).eq('company_id', admin.companyId).eq('status', 'applied').is('held_at', null),
  ) as { id: string; user_id: string }[]
  if (!apps.length) back(path, '대기 중인 지원자가 없어요.')
  // 마감 먼저 (그 사이 새로 지원하지 못하게)
  if (closing) must(await db().from('jobs').update({ status: 'closed' }).eq('id', jobId).eq('company_id', admin.companyId).eq('status', 'open'))
  must(
    await db()
      .from('applications')
      .update({ status: 'rejected', decided_at: new Date().toISOString() })
      .in('id', apps.map((a) => a.id))
      .eq('status', 'applied'),
  )
  const n = await tellNotSelected(job, apps.map((a) => a.user_id), admin.id, true)
  // 모집을 마감했으면 확정자에게 서명 서류를 이때 보냄 (모집완료 후 작성 · 사용자 요청 2026-11-24)
  const docsSent = closing ? await issueDocsAndTell({ ...job, status: 'closed' }, admin.id, 'closed') : 0
  await audit(admin.id, closing ? 'app.close_reject_waiting' : 'app.reject_waiting', null, `${jobId} ${apps.length}명`, admin.companyId)
  revalidatePath(`/admin/jobs/${jobId}`)
  revalidatePath('/admin')
  revalidatePath('/')
  back(
    path,
    closing
      ? `모집을 마감하고 대기 ${apps.length}명에게 미선발을 알렸어요 (${n}명).${docsSent ? ` 확정 ${docsSent}명에게 서명할 서류를 보냈어요.` : ''}`
      : from === 'dashboard'
        ? `대기 ${apps.length}명 미선발 · 알림을 보냈어요` // 대시보드 위쪽 한 줄 (휴대폰 한 줄에 들어가게)
        : `대기 ${apps.length}명을 미선발로 정리하고 ${n}명에게 알렸어요.`,
  )
}

/** 근무자 정보 화면에서 모집 중인 공고에 바로 확정 (예전에 잘한 사람을 다시 부를 때) */
export async function assignWorkerToJob(userId: string, form: FormData) {
  const admin = await requireAdmin()
  if (!isUuid(userId)) return
  const path = `/admin/workers/${userId}`
  // 확인 전 회사는 우리 회사에 지원한 적 없는 회원을 바로 확정할 수 없음
  if (!admin.companyVerified && !(await workerInCompany(admin.companyId, userId))) back(path, '회사 확인을 마치면 바로 확정할 수 있어요.')
  const jobId = str(form, 'job_id', 40)
  const job = await companyJob(admin, jobId)
  if (!job || !['open', 'closed'].includes(job.status) || job.end_date < kstDate()) back(path, '확정할 공고를 골라 주세요.')
  const { data: u } = await db().from('users').select('id, name, active, role, member_type').eq('id', userId).maybeSingle()
  // 관리자·외주 업체 계정은 근무로 확정할 수 없음
  if (!u || !u.active || u.role !== 'worker' || u.member_type === 'vendor') back(path, '사용할 수 없는 계정이에요.')
  const { data: cur } = await db().from('applications').select('status').eq('job_id', job.id).eq('user_id', userId).maybeSingle()
  if ((cur as { status: string } | null)?.status === 'approved') back(path, `이미 「${job.title}」에 확정된 근무자예요.`)
  // ✏️ 사용자 요청 2026-12-12: 같은 시간 이 회사 다른 공고에 확정돼 있으면 막음
  const busyA = (await approvedClashes(job, [{ userId, dates: null }], admin.companyId)).get(userId)
  if (busyA) back(path, `${u.name}님은 같은 시간 ${clashText(busyA)}에 확정돼 있어요. ${BUSY_TAIL}`)
  must(
    await db()
      .from('applications')
      .upsert(
        { job_id: job.id, user_id: userId, status: 'approved', decided_at: new Date().toISOString(), admin_memo: '관리자 직접 추가' },
        { onConflict: 'job_id,user_id' },
      ),
  )
  await ensureDocsWhenDue(job, [userId])
  await tellApproved(job, [userId], admin.id)
  revalidatePath(`/admin/jobs/${job.id}`)
  revalidatePath(path)
  const note = await planNote(job, [userId])
  back(path, `${u.name}님을 「${job.title}」에 확정했어요. 근무자에게 알렸어요.${note ? ` ${note}` : ''}`)
}

export async function addWorkerToJob(jobId: string, form: FormData) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return
  const path = `/admin/jobs/${jobId}?tab=apps`
  // 확인 전 회사는 번호만으로 남의 회원을 데려올 수 없음 (공고 링크로 본인이 지원하게)
  if (!admin.companyVerified) back(path, '회사 확인을 마치면 번호로 직접 추가할 수 있어요. 지금은 공고 링크를 보내 지원을 받아 주세요.')
  const phone = normalizePhone(str(form, 'phone'))
  if (!phone) back(path, '휴대폰 번호를 확인해 주세요.')
  const { data: u } = await db().from('users').select('id, name, active, role, member_type').eq('phone', phone).maybeSingle()
  // 근무자(알바·전문가) 계정만 (관리자·외주 업체 계정을 끌어오지 못하게)
  if (!u || !u.active || u.role !== 'worker' || u.member_type === 'vendor') back(path, '가입된 근무자가 아닙니다. 먼저 앱에서 가입하도록 안내해 주세요.')
  // ✏️ 사용자 요청 2026-12-12: 같은 시간 이 회사 다른 공고에 확정돼 있으면 막음 (이미 이 공고에 확정이면 그대로)
  const { data: curB } = await db().from('applications').select('status').eq('job_id', jobId).eq('user_id', u.id).maybeSingle()
  const busyB = (curB as { status: string } | null)?.status === 'approved' ? undefined : (await approvedClashes(job, [{ userId: u.id, dates: null }], admin.companyId)).get(u.id)
  if (busyB) back(path, `${u.name}님은 같은 시간 ${clashText(busyB)}에 확정돼 있어요. ${BUSY_TAIL}`)
  must(
    await db()
      .from('applications')
      .upsert(
        { job_id: jobId, user_id: u.id, status: 'approved', decided_at: new Date().toISOString(), admin_memo: '관리자 직접 추가' },
        { onConflict: 'job_id,user_id' },
      ),
  )
  await ensureDocsWhenDue(job, [u.id])
  await tellApproved(job, [u.id], admin.id)
  revalidatePath(`/admin/jobs/${jobId}`)
  const note = await planNote(job, [u.id])
  back(path, `${u.name}님을 확정 인원에 추가했습니다.${note ? ` ${note}` : ''}`)
}

// ───────────── 출퇴근 ─────────────

export async function saveAttendance(attId: string, form: FormData) {
  const admin = await requireAdmin()
  // ✏️ 정기 개선 2026-11-27 07:35: 고치기 전 시각(adj_in·adj_out)도 읽음 — 바뀐 시각을 근무자에게 알릴 때 '전 → 후'
  // ✏️ 사용자 요청 2026-12-28: 지급 완료(paid)도 읽음 — 아래에서 지급 완료 기록은 고치지 않음 (예전: 'paid' 없이 읽고 지급 완료여도 저장됨)
  const att = await companyRow<Pick<Attendance, 'id' | 'job_id' | 'user_id' | 'work_date' | 'clock_in' | 'clock_out' | 'adj_in' | 'adj_out' | 'paid' | 'company_id'>>(
    admin,
    'attendance',
    attId,
    'id, job_id, user_id, work_date, clock_in, clock_out, adj_in, adj_out, paid',
  )
  if (!att) return
  const path = `/admin/jobs/${att.job_id}?tab=att&date=${att.work_date}`
  // ✏️ 사용자 요청 2026-12-28 "한 사람씩 고치기에서도 지급 완료 막아줘": 지급 완료한 기록은 시각·휴게·추가지급·메모 모두 그대로 (한 번에 고치기와 같은 규칙)
  //   고치려면 정산 탭에서 '지급완료'를 눌러 미지급으로 먼저 바꿈 · 예전: 지급 완료여도 저장됨
  if (att.paid) back(str(form, 'back') === 'pay' ? `/admin/jobs/${att.job_id}?tab=pay` : path, PAID_LOCK_MSG)
  const inV = str(form, 'adj_in')
  const outV = str(form, 'adj_out')
  const inIso = inV ? fromKstInput(inV) : null
  const outIso = outV ? fromKstInput(outV) : null
  if ((inV && !inIso) || (outV && !outIso)) back(path, '시각 형식이 올바르지 않습니다.')
  if (inIso && outIso && outIso <= inIso) back(path, '퇴근 시각이 출근 시각보다 빠릅니다.')
  // 원래 기록과 1분 이상 다를 때만 보정값으로 저장 (원본은 그대로 남김)
  const differs = (a: string | null, b: string | null) =>
    !!a && (!b || Math.abs(new Date(a).getTime() - new Date(b).getTime()) >= 60_000)
  const adjIn = differs(inIso, att.clock_in) ? inIso : null
  // 종료를 안 누른 기록은 관리자가 넣은 시각을 퇴근 기록으로 사용
  // ✏️ 사용자 요청 2026-12-12: 단, 아직 오지 않은 퇴근 시각이면 근무 중 그대로 (미리 '근무 종료'로 보이지 않게) — 예전: closeNow = !att.clock_out && !!outIso
  const futureOut = !att.clock_out && !!outIso && Date.parse(outIso) > Date.now() + 60_000
  const closeNow = !att.clock_out && !!outIso && !futureOut
  const adjOut = !closeNow && !futureOut && differs(outIso, att.clock_out) ? outIso : null
  const breakRaw = str(form, 'break_override')
  must(
    await db()
      .from('attendance')
      .update({
        adj_in: adjIn,
        adj_out: adjOut,
        ...(closeNow ? { clock_out: outIso } : {}),
        break_override: breakRaw === '' ? null : clamp(int(form, 'break_override'), 0, 600),
        extra_pay: clamp(int(form, 'extra_pay'), -10_000_000, 10_000_000),
        deduction: clamp(int(form, 'deduction'), 0, 10_000_000),
        note: optStr(form, 'note', 300),
        confirmed: bool(form, 'confirmed'),
      })
      .eq('id', attId),
  )
  await audit(admin.id, 'attendance.edit', att.user_id, `${att.work_date} ${inV || '-'}~${outV || '-'}`, admin.companyId)
  // ✏️ 정기 개선 2026-11-27 07:35: 출근·종료 시각이 (분 단위로) 바뀌었고 '근무자에게 알리기'가 켜져 있으면
  // 그 근무자의 이 회사 문의함에 '🕒 근무 시각 고침 / 11/26(목) 근무 · 출근 06:00 → 09:00' + 휴대폰 알림 (메모·추가지급만 고치면 안 감)
  const outAfter = closeNow ? outIso : (adjOut ?? att.clock_out)
  const fixText = timeFixText(
    { in: kstTime(att.adj_in ?? att.clock_in), out: att.adj_out ?? att.clock_out ? kstTime((att.adj_out ?? att.clock_out)!) : null },
    { in: kstTime(adjIn ?? att.clock_in), out: outAfter ? kstTime(outAfter) : null },
  )
  const told = !!fixText && bool(form, 'tell') && (await tellTimeFix(admin, att.job_id, att.work_date, new Map([[att.user_id, fixText]])))
  // ✏️ 사용자 요청 2026-12-12: 앞으로의 퇴근 시각은 넣지 않았다고 안내 (예전: toldNote만)
  const toldNote = `${told ? ' 근무자에게도 알렸어요.' : ''}${futureOut ? ` 퇴근 ${kstTime(outIso!)}은 아직 오지 않아 ‘근무 중’ 그대로 뒀어요.` : ''}`
  const finished = closeNow && (await finishIfAllOut(att.job_id, att.work_date))
  revalidatePath(`/admin/jobs/${att.job_id}`)
  // 정산 탭의 '시간 수정'으로 왔으면 정산 탭으로 (바뀐 금액을 바로 확인)
  if (str(form, 'back') === 'pay') back(`/admin/jobs/${att.job_id}?tab=pay`, `근무 기록을 고쳤어요. 정산 금액에 바로 반영했어요.${toldNote}${finished ? FINISHED_NOTE : ''}`)
  back(path, `근무 기록을 저장했습니다.${toldNote}${finished ? FINISHED_NOTE : ''}`)
}

/**
 * ✏️ 정기 개선 2026-11-27 07:35: 담당자가 고친 출퇴근 시각을 근무자에게 알림 (한 명 고치기 · 여러 명 한 번에 고치기 공통)
 * 공고는 지금 회사 것만 다시 확인하고, 그 회사 문의함에만 남김 · 실패해도 저장은 그대로 (알림만 빠짐)
 */
async function tellTimeFix(admin: { id: string; companyId: string }, jobId: string, date: string, texts: Map<string, string>): Promise<boolean> {
  if (!texts.size) return false
  try {
    const job = await companyJob(admin, jobId)
    if (!job) return false
    await tellWorkers([...texts.keys()], {
      senderId: admin.id,
      companyId: admin.companyId,
      jobId,
      title: TIME_FIX_HEAD,
      // 공고 이름은 문의함 말풍선 위 '📌 공고 보기' 줄에 이미 나와서 날짜만 (같은 말 두 번 안 하게)
      text: (uid) => `${fmtDate(date)} 근무 · ${texts.get(uid) ?? ''}`,
      url: '/me/history',
      tag: `timefix-${jobId}-${date}`,
      // ✏️ 정기 개선 2026-11-27 09:36: 알림 아래 '근무 내역·급여 보기' 버튼 (고친 날이 '담당자가 고침'으로 보이는 곳)
      button: 'history',
    })
    return true
  } catch {
    return false
  }
}

/**
 * 근로시간 일괄 조정 (사용자 요청 2026-11-07 "근로시간 선택해서 일괄조정 가능하게"):
 * 그날 근무 기록이 있는 사람을 골라 출근·종료 시각을 한 번에 (한 사람 '수정'과 같은 규칙 — 원래 기록은 두고 보정값으로 저장,
 * 종료를 안 누른 기록은 넣은 시각을 퇴근 기록으로). 지급 완료한 기록은 그대로. 종료 시각이 출근보다 이르면 다음 날(밤샘)로 봄
 */
export async function bulkAdjustTimes(jobId: string, date: string, _: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  const job = isDate(date) ? await companyJob(admin, jobId) : null
  if (!job) return { error: '공고를 찾을 수 없습니다.' }
  const uids = [...new Set(form.getAll('uid').map(String).filter(isUuid))]
  if (!uids.length) return { error: '고칠 사람을 골라 주세요.' }
  const inT = str(form, 'in_time')
  const outT = str(form, 'out_time')
  if (!inT && !outT) return { error: '출근이나 종료 시각을 넣어 주세요.' }
  if ((inT && !isTime(inT)) || (outT && !isTime(outT))) return { error: '시각을 확인해 주세요.' }
  const rows = must(
    await db()
      .from('attendance')
      .select('id, user_id, work_date, clock_in, clock_out, adj_in, adj_out, note, paid, company_id, job_id')
      .eq('company_id', admin.companyId)
      .eq('job_id', jobId)
      .eq('work_date', date)
      .in('user_id', uids),
  ) as Pick<Attendance, 'id' | 'user_id' | 'work_date' | 'clock_in' | 'clock_out' | 'adj_in' | 'adj_out' | 'note' | 'paid' | 'company_id' | 'job_id'>[]
  const differs = (a: Date, b: string | null) => !b || Math.abs(a.getTime() - new Date(b).getTime()) >= 60_000
  let done = 0
  let paidSkip = 0
  let badSkip = 0
  let futureSkip = 0 // ✏️ 사용자 요청 2026-12-12: 근무 중인데 종료 시각이 아직 안 온 사람 (근무 중 그대로)
  let closed = false
  // ✏️ 정기 개선 2026-11-27 07:35: 사람마다 바뀐 시각 ('출근 06:00 → 09:00') — '근무자에게 알리기'가 켜져 있으면 저장 뒤 알림
  const fixTexts = new Map<string, string>()
  for (const a of rows.filter((r) => r.company_id === admin.companyId && r.job_id === jobId && r.work_date === date && uids.includes(r.user_id))) {
    if (a.paid) {
      paidSkip++
      continue
    }
    const inAt = inT ? kstAt(date, inT) : new Date(a.adj_in ?? a.clock_in)
    let outAt: Date | null = outT ? kstAt(date, outT) : a.adj_out ?? a.clock_out ? new Date((a.adj_out ?? a.clock_out)!) : null
    // 종료 시각이 출근보다 이르면 다음 날 끝난 것으로 (밤샘 근무)
    if (outT && outAt && outAt <= inAt) outAt = new Date(outAt.getTime() + 86_400_000)
    if (outAt && outAt <= inAt) {
      badSkip++
      continue
    }
    // ✏️ 사용자 요청 2026-12-12: 근무 중인 사람에게 아직 오지 않은 종료 시각은 넣지 않음 (근무 중 그대로 · 출근 시각만 고침)
    // 예전: 앞으로의 시각이어도 그대로 퇴근 기록이 돼 미리 '근무 종료'로 보였음
    const ahead = !a.clock_out && !!outT && !!outAt && outAt.getTime() > Date.now() + 60_000
    if (ahead) {
      futureSkip++
      if (!inT) continue
      outAt = null
    }
    const oT = ahead ? '' : outT
    const closeNow = !a.clock_out && !!oT && !!outAt
    const memo = `일괄 시간 조정 ${inT || kstTime(inAt)}~${oT || (outAt ? kstTime(outAt) : '')}`
    must(
      await db()
        .from('attendance')
        .update({
          ...(inT ? { adj_in: differs(inAt, a.clock_in) ? inAt.toISOString() : null } : {}),
          // ✏️ 사용자 요청 2026-12-12: outT → oT (아직 안 온 종료 시각은 넣지 않음)
          ...(oT && outAt ? (closeNow ? { clock_out: outAt.toISOString(), adj_out: null } : { adj_out: differs(outAt, a.clock_out) ? outAt.toISOString() : null }) : {}),
          note: (a.note ? `${a.note} · ${memo}` : memo).slice(0, 300),
        })
        .eq('id', a.id),
    )
    if (closeNow) closed = true
    done++
    // ✏️ 정기 개선 2026-11-27 07:35: 저장한 값 그대로 (1분 안쪽 차이는 원래 기록을 씀) 전 → 후
    const outBefore = a.adj_out ?? a.clock_out
    const inAfter = inT ? (differs(inAt, a.clock_in) ? inAt : new Date(a.clock_in)) : new Date(a.adj_in ?? a.clock_in)
    const outAfter = oT && outAt ? (closeNow || differs(outAt, a.clock_out) ? outAt : new Date(a.clock_out!)) : outBefore ? new Date(outBefore) : null // ✏️ 2026-12-12: outT → oT
    const t = timeFixText({ in: kstTime(a.adj_in ?? a.clock_in), out: outBefore ? kstTime(outBefore) : null }, { in: kstTime(inAfter), out: outAfter ? kstTime(outAfter) : null })
    if (t) fixTexts.set(a.user_id, t)
  }
  // ✏️ 사용자 요청 2026-12-12: 종료 시각이 아직 안 와서 못 고쳤으면 그렇게 안내 (예전: paidSkip이 아니면 '고칠 수 있는 기록이 없어요.')
  if (!done)
    return {
      error: paidSkip
        ? '고른 기록이 모두 지급 완료라 고치지 않았어요.'
        : futureSkip
          ? '종료 시각이 아직 오지 않았어요. 근무 중인 사람은 끝난 뒤에 넣어 주세요.'
          : '고칠 수 있는 기록이 없어요. 시각을 확인해 주세요.',
    }
  await audit(admin.id, 'attendance.bulk_adjust', null, `${date} ${done}명 ${inT || '-'}~${outT || '-'}`, admin.companyId)
  const told = bool(form, 'tell') && fixTexts.size > 0 && (await tellTimeFix(admin, jobId, date, fixTexts))
  const finished = closed && (await finishIfAllOut(jobId, date))
  revalidatePath(`/admin/jobs/${jobId}`)
  // ✏️ 사용자 요청 2026-12-12: '아직 안 끝난 n명의 종료 시각' 추가 (예전: 지급 완료 · 시각이 맞지 않는 n명만)
  const skip = [paidSkip && `지급 완료 ${paidSkip}명`, badSkip && `시각이 맞지 않는 ${badSkip}명`, futureSkip && `아직 안 끝난 ${futureSkip}명의 종료 시각`].filter(Boolean).join(' · ')
  return { ok: `${done}명 시간을 고쳤어요. 정산 금액에 바로 반영돼요.${told ? ` 바뀐 ${fixTexts.size}명에게 알렸어요.` : ''}${skip ? ` (${skip}은 그대로)` : ''}${finished ? FINISHED_NOTE : ''}` }
}

/**
 * ✏️ 사용자 요청 2026-12-28 "여러 일 한탭에서 여러일자 / 여러사람 동시에 다르게 조정가능하게 해줘" (새로 추가):
 * 근무 시간 표(출석 체크 탭 '한 번에 고치기')에서 여러 날·여러 사람의 출근·종료·휴게·추가지급·공제·메모를 줄마다 다르게 고쳐 한 번에 저장.
 * 한 사람 '수정'(saveAttendance)과 같은 규칙 — 원래 기록은 두고 1분 이상 다를 때만 보정값 · 종료를 안 누른 기록은 넣은 시각을 퇴근 기록으로 ·
 * 아직 오지 않은 종료 시각은 근무 중 그대로 · 지급 완료 기록은 그대로 · 종료가 출근보다 이르면 다음 날(밤샘).
 * 이 회사·이 공고 기록만 (회사 확인은 다른 저장과 같음) · 보낸 칸만 바꿈 · 급여 계산 규칙은 그대로
 */
const SHEET_MAX = 300
type SheetRow = { id: string; in?: string; out?: string; brk?: string | number | null; extra?: string | number; ded?: string | number; note?: string }
export async function saveTimeSheet(jobId: string, _: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  const job = isUuid(jobId) ? await companyJob(admin, jobId) : null
  if (!job) return { error: '공고를 찾을 수 없습니다.' }
  let raw: unknown = null
  try {
    raw = JSON.parse(str(form, 'rows', 200_000) || '[]')
  } catch {
    raw = null
  }
  if (!Array.isArray(raw)) return { error: '고친 내용을 읽지 못했어요. 새로고침 후 다시 해 주세요.' }
  const byId = new Map<string, SheetRow>()
  for (const r of raw.slice(0, SHEET_MAX)) if (r && typeof r === 'object' && typeof r.id === 'string' && isUuid(r.id)) byId.set(r.id, r as SheetRow)
  if (!byId.size) return { error: '고친 기록이 없어요.' }
  const rows = must(
    await db()
      .from('attendance')
      .select('id, user_id, work_date, clock_in, clock_out, adj_in, adj_out, paid, company_id, job_id')
      .eq('company_id', admin.companyId)
      .eq('job_id', jobId)
      .in('id', [...byId.keys()]),
  ) as Pick<Attendance, 'id' | 'user_id' | 'work_date' | 'clock_in' | 'clock_out' | 'adj_in' | 'adj_out' | 'paid' | 'company_id' | 'job_id'>[]
  const num = (v: unknown): number | null => {
    const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v.replace(/,/g, '')) : NaN
    return Number.isFinite(n) ? Math.round(n) : null
  }
  const differs = (a: Date, b: string | null) => !b || Math.abs(a.getTime() - new Date(b).getTime()) >= 60_000
  let done = 0
  let paidSkip = 0
  let badSkip = 0
  let futureSkip = 0
  const people = new Set<string>()
  const days = new Set<string>()
  const closedDays = new Set<string>()
  // 사람마다 바뀐 날의 '출근 06:00 → 09:00' 줄 (알리기가 켜져 있으면 한 사람에게 한 번만 · 여러 날이면 줄을 이어서)
  const fixLines = new Map<string, string[]>()
  const seen = new Set<string>()
  for (const a of rows.filter((r) => r.company_id === admin.companyId && r.job_id === jobId && byId.has(r.id))) {
    if (seen.has(a.id)) continue
    seen.add(a.id)
    const r = byId.get(a.id)!
    if (a.paid) {
      paidSkip++
      continue
    }
    const inT = typeof r.in === 'string' && r.in ? r.in : ''
    let outT = typeof r.out === 'string' && r.out ? r.out : ''
    if ((inT && !isTime(inT)) || (outT && !isTime(outT))) {
      badSkip++
      continue
    }
    const inBefore = a.adj_in ?? a.clock_in
    const outBefore = a.adj_out ?? a.clock_out
    // 출근 시각은 지금 기록된 출근 날짜 기준 (밤샘 다음 날 기록도 그 날짜 그대로)
    const inAt = inT ? kstAt(kstDate(inBefore), inT) : new Date(inBefore)
    let outAt: Date | null = outT ? kstAt(kstDate(inAt), outT) : outBefore ? new Date(outBefore) : null
    if (outT && outAt && outAt <= inAt) outAt = new Date(outAt.getTime() + 86_400_000)
    if (outAt && outAt <= inAt) {
      badSkip++
      continue
    }
    // 근무 중인 사람에게 아직 오지 않은 종료 시각은 넣지 않음 (근무 중 그대로 · 나머지 칸은 저장)
    if (!a.clock_out && outT && outAt && outAt.getTime() > Date.now() + 60_000) {
      futureSkip++
      outT = ''
      outAt = null
    }
    const closeNow = !a.clock_out && !!outT && !!outAt
    const patch: Record<string, string | number | null> = {}
    if (inT) patch.adj_in = differs(inAt, a.clock_in) ? inAt.toISOString() : null
    if (outT && outAt) {
      if (closeNow) {
        patch.clock_out = outAt.toISOString()
        patch.adj_out = null
      } else patch.adj_out = differs(outAt, a.clock_out) ? outAt.toISOString() : null
    }
    if ('brk' in r) {
      const b = r.brk === null || r.brk === '' ? null : num(r.brk)
      patch.break_override = b === null ? null : clamp(b, 0, 600)
    }
    if ('extra' in r) {
      const n = num(r.extra)
      if (n !== null) patch.extra_pay = clamp(n, -10_000_000, 10_000_000)
    }
    if ('ded' in r) {
      const n = num(r.ded)
      if (n !== null) patch.deduction = clamp(n, 0, 10_000_000)
    }
    if (typeof r.note === 'string') patch.note = r.note.trim().slice(0, 300) || null
    if (!Object.keys(patch).length) continue
    must(await db().from('attendance').update(patch).eq('id', a.id).eq('company_id', admin.companyId))
    done++
    people.add(a.user_id)
    days.add(a.work_date)
    if (closeNow) closedDays.add(a.work_date)
    await audit(admin.id, 'attendance.edit', a.user_id, `${a.work_date} ${inT || '-'}~${outT || '-'} (한 번에 고치기)`, admin.companyId)
    if (inT || outT) {
      const inAfter = inT ? (differs(inAt, a.clock_in) ? inAt : new Date(a.clock_in)) : new Date(inBefore)
      const outAfter = outT && outAt ? (closeNow || differs(outAt, a.clock_out) ? outAt : new Date(a.clock_out!)) : outBefore ? new Date(outBefore) : null
      const t = timeFixText({ in: kstTime(inBefore), out: outBefore ? kstTime(outBefore) : null }, { in: kstTime(inAfter), out: outAfter ? kstTime(outAfter) : null })
      if (t) fixLines.set(a.user_id, [...(fixLines.get(a.user_id) ?? []), `${fmtDate(a.work_date)} 근무 · ${t}`])
    }
  }
  if (!done)
    return {
      error: paidSkip
        ? '고른 기록이 모두 지급 완료라 고치지 않았어요.'
        : futureSkip
          ? '종료 시각이 아직 오지 않았어요. 근무 중인 사람은 끝난 뒤에 넣어 주세요.'
          : badSkip
            ? '시각이 맞지 않아 고치지 못했어요. 출근·종료 시각을 확인해 주세요.'
            : '바뀐 내용이 없어요.',
    }
  let told = 0
  if (bool(form, 'tell') && fixLines.size) {
    try {
      await tellWorkers([...fixLines.keys()], {
        senderId: admin.id,
        companyId: admin.companyId,
        jobId,
        title: TIME_FIX_HEAD,
        text: (uid) => (fixLines.get(uid) ?? []).join('\n'),
        url: '/me/history',
        tag: `timefix-${jobId}-sheet`,
        button: 'history',
      })
      told = fixLines.size
    } catch {
      told = 0
    }
  }
  let finished = false
  for (const d of [...closedDays].sort()) if (await finishIfAllOut(jobId, d)) finished = true
  revalidatePath(`/admin/jobs/${jobId}`)
  const skip = [paidSkip && `지급 완료 ${paidSkip}건`, badSkip && `시각이 맞지 않는 ${badSkip}건`, futureSkip && `아직 안 끝난 ${futureSkip}건의 종료 시각`].filter(Boolean).join(' · ')
  return {
    ok: `${done}건 저장했어요 (${people.size}명 · ${days.size}일). 정산 금액에 바로 반영돼요.${told ? ` 바뀐 시각을 ${told}명에게 알렸어요.` : ''}${skip ? ` (${skip}은 그대로)` : ''}${finished ? FINISHED_NOTE : ''}`,
  }
}

export async function addAttendance(jobId: string, form: FormData) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return
  const userId = str(form, 'user_id')
  const date = str(form, 'work_date')
  const path = `/admin/jobs/${jobId}?tab=att&date=${date}`
  if (!isUuid(userId) || !isDate(date)) back(path, '근무자와 날짜를 확인해 주세요.')
  // 공고 기간 안·오늘까지만 (오지 않은 날이나 공고 밖 날짜로 기록을 만들어 정산·신고·개인정보 열람 조건을 채우지 못하게 · 보안 점검 2026-11-25)
  if (date < job.start_date || date > job.end_date) back(path, `공고 기간(${fmtDateRange(job.start_date, job.end_date)}) 안의 날짜만 넣을 수 있어요.`)
  if (date > kstDate()) back(path, '아직 오지 않은 날은 넣을 수 없어요. 그날이 되면 넣어 주세요.')
  // 이 공고에 확정된 사람만 (아무 회원 id로 기록을 만들어 신고자료로 주민번호·계좌를 빼 가지 못하게)
  const { count: approvedApp } = await db().from('applications').select('id', { count: 'exact', head: true }).eq('job_id', jobId).eq('user_id', userId).eq('status', 'approved')
  if (!approvedApp) back(path, '이 공고에 확정된 근무자만 기록을 추가할 수 있어요.')
  const inT = str(form, 'in') || jobDay(job, date).start_time.slice(0, 5) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) 그날 시간 (예전: job.start_time)
  const outT = str(form, 'out')
  if (!isTime(inT) || (outT && !isTime(outT))) back(path, '시각을 확인해 주세요.')
  const clockIn = kstAt(date, inT)
  let clockOut: Date | null = outT ? kstAt(date, outT) : null
  if (clockOut && clockOut <= clockIn) clockOut = new Date(clockOut.getTime() + 24 * 3600_000)
  // ✏️ 사용자 요청 2026-12-12 "출근도 안 눌렀는데 근무 종료로 떠요": 아직 오지 않은 퇴근 시각은 넣지 않고 '근무 중'으로 기록
  // (예전: 미리 채워진 공고 종료 시각 18:00이 그대로 들어가 아침부터 '근무 종료'로 보였음 · 끝나면 근무자나 담당자가 근무 종료)
  const futureOut = !!clockOut && clockOut.getTime() > Date.now() + 60_000
  if (futureOut) clockOut = null
  // ✏️ 사용자 요청 2026-12-12 "다른 근무에 투입 안 되도록": 그 시간에 이 회사 다른 공고 기록이 있으면 넣지 않음 (한 사람이 두 현장에 겹쳐 기록되지 않게)
  const busyAdd = (await attendanceClashes(jobId, [{ userId, from: clockIn, to: clockOut }], admin.companyId)).get(userId)
  if (busyAdd) back(path, `그 시간에 이미 ${clashText(busyAdd)} 근무 기록이 있어요. 겹치는 기록은 넣을 수 없어요.`)
  const { error } = await db().from('attendance').insert({
    job_id: jobId,
    user_id: userId,
    work_date: date,
    clock_in: clockIn.toISOString(),
    clock_out: clockOut?.toISOString() ?? null,
    source: 'admin',
    note: optStr(form, 'note', 300) ?? '관리자 등록',
    ...(await agreedShiftFor(jobId, userId, date)),
  })
  if (error) back(path, error.code === '23505' ? '그날 이미 기록이 있습니다. 기존 기록을 고쳐 주세요.' : '등록하지 못했습니다.')
  // ✏️ 사용자 요청 2026-12-12: 앞으로의 퇴근 시각을 뺐으면 기록·안내에 그대로 (예전: `${date} ${inT}~${outT || '-'}` · '근무 기록을 추가했습니다.'만)
  await audit(admin.id, 'attendance.add', userId, `${date} ${inT}~${futureOut ? '-' : outT || '-'}`, admin.companyId)
  revalidatePath(`/admin/jobs/${jobId}`)
  back(path, futureOut ? `근무 기록을 추가했어요. 퇴근 ${outT}은 아직 오지 않아 ‘근무 중’으로 넣었어요.` : '근무 기록을 추가했습니다.')
}

/**
 * 현장 위치 확인이 안 돼 근무자가 보낸 '출근 확인 요청'을 받아들임: 요청한 시각으로 출근 기록 (근무자는 이후 앱에서 종료)
 * 그날 그 근무자의 가장 최근 요청을 서버에서 다시 찾음
 */
export async function approveArrival(jobId: string, userId: string, date: string, from?: 'chat' | FormData) {
  const admin = await requireAdmin()
  const job = isUuid(userId) && isDate(date) ? await companyJob(admin, jobId) : null
  if (!job) return
  const path = `/admin/jobs/${jobId}?tab=att&date=${date}`
  // 문의 대화에서 바로 눌렀으면 처리 뒤 그 대화로 (안 되는 경우는 출퇴근 탭으로 — 거기서 직접 고침)
  const done = from === 'chat' ? `/admin/chat/${userId}` : path
  const rows = must(
    await db()
      .from('messages')
      .select('body, created_at')
      .eq('thread_user_id', userId)
      .eq('job_id', jobId)
      .eq('from_admin', false)
      .gte('created_at', kstAt(date, '00:00').toISOString())
      .order('created_at', { ascending: false })
      .limit(20),
  ) as { body: string; created_at: string }[]
  const req = rows.find((m) => kstDate(m.created_at) === date && signalOf(m.body) === 'arrive')
  if (!req) back(path, '출근 확인 요청을 찾을 수 없어요.')
  const { count: approvedApp } = await db().from('applications').select('id', { count: 'exact', head: true }).eq('job_id', jobId).eq('user_id', userId).eq('status', 'approved')
  if (!approvedApp) back(path, '이 공고에 확정된 근무자가 아니에요.')
  // ✏️ 사용자 요청 2026-12-12: 그 시각부터 이 회사 다른 공고에서 근무 중(기록 있음)이면 출근 처리하지 않음
  const busyArr = (await attendanceClashes(jobId, [{ userId, from: new Date(req.created_at), to: null }], admin.companyId)).get(userId)
  if (busyArr) back(path, `이미 ${clashText(busyArr)} 근무 기록이 있어요. 그 기록을 먼저 확인해 주세요.`)
  const { error } = await db().from('attendance').insert({
    job_id: jobId,
    user_id: userId,
    work_date: date,
    clock_in: req.created_at,
    source: 'admin',
    note: `위치 확인 실패 · ${kstTime(req.created_at)} 출근 확인 요청 승인`,
    ...(await agreedShiftFor(jobId, userId, date)),
  })
  if (error) back(path, error.code === '23505' ? '이미 출근 기록이 있어요.' : '출근 처리하지 못했어요.')
  await audit(admin.id, 'attendance.arrive_ok', userId, `${date} ${kstTime(req.created_at)}`, admin.companyId)
  await tellWorkers([userId], {
    senderId: admin.id,
    companyId: admin.companyId,
    jobId,
    title: '✅ 출근 처리됐어요',
    text: `${job.title} · ${kstTime(req.created_at)} 출근으로 기록했어요. 일이 끝나면 앱에서 '근무 종료'를 눌러 주세요.`,
    tag: `arrive-ok-${jobId}`,
  })
  revalidatePath(`/admin/jobs/${jobId}`)
  revalidatePath(`/admin/chat/${userId}`)
  back(done, `${kstTime(req.created_at)} 출근으로 처리했어요.`)
}

/**
 * ✏️ 정기 개선 2026-12-15 09:35 — 새로 추가 (예전: 출근 확인 요청은 한 사람씩 '출근 처리'만 있었음)
 * 출퇴근 탭 '출근 요청 n명 모두 처리': 그날 이 공고에 출근 확인 요청을 보낸 사람을 한 번에, 각자 요청한 시각으로 출근 기록.
 * 한 사람씩 처리(approveArrival)와 같은 규칙: 이 회사 · 이 공고 글만 읽음 · 확정자(그날 근무)만 · 이미 기록 있으면 건너뜀 ·
 * 그 시각 이 회사 다른 공고에서 근무 중이면 건너뜀 · 기록·알림 문구도 같음
 */
export async function approveArrivalAll(jobId: string, date: string) {
  const admin = await requireAdmin()
  const job = isDate(date) ? await companyJob(admin, jobId) : null
  if (!job) return
  const path = `/admin/jobs/${jobId}?tab=att&date=${date}`
  const rows = must(
    await db()
      .from('messages')
      .select('thread_user_id, body, created_at')
      .eq('company_id', job.company_id)
      .eq('job_id', jobId)
      .eq('from_admin', false)
      .gte('created_at', kstAt(date, '00:00').toISOString())
      .order('created_at', { ascending: false })
      .limit(1000),
  ) as { thread_user_id: string; body: string; created_at: string }[]
  // 사람마다 그날 가장 최근 출근 확인 요청 (최신순이라 처음 만난 것)
  const reqOf = new Map<string, string>()
  for (const m of rows) {
    if (!isUuid(m.thread_user_id) || reqOf.has(m.thread_user_id) || kstDate(m.created_at) !== date || signalOf(m.body) !== 'arrive') continue
    reqOf.set(m.thread_user_id, m.created_at)
  }
  if (!reqOf.size) back(path, '출근 확인 요청을 찾을 수 없어요.')
  const ids = [...reqOf.keys()].slice(0, 500)
  const [apps, have] = await Promise.all([
    db().from('applications').select('user_id, available_dates').eq('job_id', jobId).eq('status', 'approved').in('user_id', ids).then((r) => must(r) as { user_id: string; available_dates: string[] | null }[]),
    db().from('attendance').select('user_id').eq('job_id', jobId).eq('work_date', date).in('user_id', ids).then((r) => new Set((must(r) as { user_id: string }[]).map((a) => a.user_id))),
  ])
  const todo = apps.filter((a) => (!a.available_dates || a.available_dates.includes(date)) && !have.has(a.user_id)).map((a) => a.user_id)
  if (!todo.length) back(path, have.size ? '요청한 사람은 이미 출근 기록이 있어요.' : '요청한 사람 중 이날 확정된 근무자가 없어요.')
  let list = await Promise.all(
    todo.map(async (uid) => {
      const at = reqOf.get(uid)!
      return { job_id: jobId, user_id: uid, work_date: date, clock_in: at, source: 'admin', note: `위치 확인 실패 · ${kstTime(at)} 출근 확인 요청 승인`, ...(await agreedShiftFor(jobId, uid, date)) }
    }),
  )
  const elsewhere = await attendanceClashes(jobId, list.map((r) => ({ userId: r.user_id, from: new Date(r.clock_in), to: null })), admin.companyId)
  const elseNote = elsewhere.size ? ` 다른 공고에 근무 기록이 있는 ${await namesOf([...elsewhere.keys()])}님은 넣지 않았어요.` : ''
  list = list.filter((r) => !elsewhere.has(r.user_id))
  if (!list.length) back(path, `출근 처리하지 않았어요.${elseNote} 그 기록을 먼저 확인해 주세요.`)
  // 한 번에 넣고, 그사이 누가 직접 시작해 겹치면 한 명씩 (겹친 사람만 건너뜀)
  let done = list
  const { error } = await db().from('attendance').insert(list)
  if (error) {
    const ok = await Promise.all(list.map(async (r) => !(await db().from('attendance').insert(r)).error))
    done = list.filter((_, i) => ok[i])
  }
  if (!done.length) back(path, '출근 처리하지 못했어요. 잠시 뒤에 다시 해 주세요.')
  const atOf = new Map(done.map((r) => [r.user_id, kstTime(r.clock_in)]))
  await Promise.all(done.map((r) => audit(admin.id, 'attendance.arrive_ok', r.user_id, `${date} ${kstTime(r.clock_in)}`, admin.companyId)))
  await tellWorkers([...atOf.keys()], {
    senderId: admin.id,
    companyId: admin.companyId,
    jobId,
    title: '✅ 출근 처리됐어요',
    text: (uid) => `${job.title} · ${atOf.get(uid)} 출근으로 기록했어요. 일이 끝나면 앱에서 '근무 종료'를 눌러 주세요.`,
    tag: `arrive-ok-${jobId}`,
  })
  revalidatePath(`/admin/jobs/${jobId}`)
  const skipped = reqOf.size - done.length - elsewhere.size
  back(path, `${done.length}명을 각자 요청한 시각으로 출근 처리했어요.${skipped > 0 ? ` (이미 기록이 있거나 이날 근무가 아닌 ${skipped}명은 건너뜀)` : ''}${elseNote}`)
}

/**
 * '오늘 출근했는데 근무 시작을 못 눌렀어요' 문의에 답하기 (문의 대화의 말풍선에서 바로):
 * 근무 시작 시각(근무시간을 바꾸기로 합의했으면 그 시각)으로 출근을 기록하고 근무자에게 알림.
 * 실제 도착 시각이 다르면 출퇴근 탭에서 직접 넣음 (말풍선의 '다른 시각' 링크)
 */
export async function recordMissedClockIn(jobId: string, userId: string, date: string) {
  const admin = await requireAdmin()
  const job = isUuid(userId) && isDate(date) ? await companyJob(admin, jobId) : null
  if (!job) return
  const done = `/admin/chat/${userId}`
  if (date !== kstDate() || date < job.start_date || date > job.end_date) back(done, '오늘 근무가 아니에요.')
  const { count: approvedApp } = await db().from('applications').select('id', { count: 'exact', head: true }).eq('job_id', jobId).eq('user_id', userId).eq('status', 'approved')
  if (!approvedApp) back(done, '이 공고에 확정된 근무자가 아니에요.')
  const shift = await agreedShiftFor(jobId, userId, date)
  const start = hhmm(shift.sched_start ?? jobDay(job, date).start_time) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (예전: ?? job.start_time)
  const clockIn = kstAt(date, start)
  // 아직 시작 전이면 기록하지 않음 (근무자가 앱에서 직접 누르면 됨)
  if (clockIn.getTime() > Date.now()) back(done, `아직 근무 시작(${start}) 전이에요. 근무자가 앱에서 근무 시작을 누르면 돼요.`)
  // ✏️ 사용자 요청 2026-12-12: 그 시각부터 이 회사 다른 공고 기록이 있으면 넣지 않음
  const busyMiss = (await attendanceClashes(jobId, [{ userId, from: clockIn, to: null }], admin.companyId)).get(userId)
  if (busyMiss) back(done, `이미 ${clashText(busyMiss)} 근무 기록이 있어요. 겹치는 출근 기록은 넣을 수 없어요.`)
  const { error } = await db().from('attendance').insert({
    job_id: jobId,
    user_id: userId,
    work_date: date,
    clock_in: clockIn.toISOString(),
    source: 'admin',
    note: `근무 시작 못 누름 · 문의로 ${start} 출근 기록`,
    ...shift,
  })
  if (error) back(done, error.code === '23505' ? '이미 출근 기록이 있어요.' : '출근 기록을 넣지 못했어요.')
  await audit(admin.id, 'attendance.missed_ok', userId, `${date} ${start}`, admin.companyId)
  await tellWorkers([userId], {
    senderId: admin.id,
    companyId: admin.companyId,
    jobId,
    title: '✅ 출근 처리됐어요',
    text: `${job.title} · ${start} 출근으로 기록했어요. 일이 끝나면 앱에서 '근무 종료'를 눌러 주세요.`,
    tag: `arrive-ok-${jobId}`,
  })
  revalidatePath(`/admin/jobs/${jobId}`)
  revalidatePath(done)
  back(done, `${start} 출근으로 기록했어요.`)
}

/** 근무자의 기록 정정 요청에 답하기: accept면 요청한 시각으로 보정(adj_in/adj_out), 아니면 그대로 두고 알림 */
export async function decideFix(jobId: string, userId: string, date: string, accept: boolean, from?: 'chat' | FormData) {
  const admin = await requireAdmin()
  const job = isUuid(userId) && isDate(date) ? await companyJob(admin, jobId) : null
  if (!job) return
  const path = `/admin/jobs/${jobId}?tab=att&date=${date}`
  // 문의 대화에서 바로 눌렀으면 처리 뒤 그 대화로 (안 되는 경우는 출퇴근 탭으로 — 거기서 직접 고침)
  const done = from === 'chat' ? `/admin/chat/${userId}` : path
  const [msgs, { data }] = await Promise.all([
    db()
      .from('messages')
      .select('body, created_at, from_admin')
      .eq('thread_user_id', userId)
      .eq('job_id', jobId)
      .gte('created_at', kstAt(date, '00:00').toISOString())
      .order('created_at', { ascending: false })
      .limit(100)
      .then((r) => must(r) as { body: string; created_at: string; from_admin: boolean }[]),
    db().from('attendance').select('id, clock_in, clock_out, adj_in, adj_out, note, paid').eq('job_id', jobId).eq('user_id', userId).eq('work_date', date).maybeSingle(),
  ])
  const att = data as Pick<Attendance, 'id' | 'clock_in' | 'clock_out' | 'adj_in' | 'adj_out' | 'note' | 'paid'> | null
  const req = pendingFix(msgs, date)
  const fix = req && parseFix(req.body)
  if (!fix || !att?.clock_out) back(path, '답할 정정 요청이 없어요.')
  if (accept && att.paid) back(path, '이미 지급 완료한 기록은 고칠 수 없어요.')
  const word = fix.field === 'in' ? '출근' : '종료'
  const day = fmtDate(date)
  // 일찍 끝났지만 근로조건대로 인정해 달라는 요청 (같은 흐름 · 문구만 다르게)
  const full = isFullTimeAsk(req.body) && fix.field === 'out'
  if (!accept) {
    await tellWorkers([userId], {
      senderId: admin.id,
      companyId: admin.companyId,
      jobId,
      title: SIGNAL.fixNo,
      text: full
        ? `${job.title} · ${day} 근무는 근로조건대로 인정하지 않고 실제 종료 시각대로 계산해요. 궁금한 점은 문의함으로 물어봐 주세요.`
        : `${job.title} · ${day} 근무를 요청한 ${word} ${fix.time}(으)로 고치지 않고 그대로 두었어요. 궁금한 점은 문의함으로 물어봐 주세요.`,
      tag: `fix-${jobId}`,
    })
    revalidatePath(`/admin/jobs/${jobId}`)
    revalidatePath(`/admin/chat/${userId}`)
    back(done, full ? '실제 종료 시각대로 두고 근무자에게 알렸어요.' : '정정하지 않고 근무자에게 알렸어요.')
  }
  const inAt = new Date(att.adj_in ?? att.clock_in)
  const outAt = new Date(att.adj_out ?? att.clock_out)
  const want = fixTime(date, fix, inAt)
  if (fix.field === 'in' ? want >= outAt : want <= inAt) back(path, '요청한 시각이 출근·종료 순서와 맞지 않아요. 아래 ‘수정’에서 직접 고쳐 주세요.')
  const memo = full ? `일찍 종료 · 근로조건대로 ${fix.time}까지 인정` : `근무자 요청으로 ${word} ${fix.time} 정정`
  must(
    await db()
      .from('attendance')
      .update({
        [fix.field === 'in' ? 'adj_in' : 'adj_out']: want.toISOString(),
        note: (att.note ? `${att.note} · ${memo}` : memo).slice(0, 300),
      })
      .eq('id', att.id),
  )
  await audit(admin.id, full ? 'attendance.full_time_ok' : 'attendance.fix_ok', userId, `${date} ${word} ${fix.time}`, admin.companyId)
  await tellWorkers([userId], {
    senderId: admin.id,
    companyId: admin.companyId,
    jobId,
    title: SIGNAL.fixDone,
    text: full
      ? `${job.title} · ${day} 근무를 근로조건대로 ${fix.time}까지 인정했어요. 정산에 그대로 들어가요.`
      : `${job.title} · ${day} 근무의 ${word} 시각을 ${fix.time}(으)로 고쳤어요.`,
    tag: `fix-${jobId}`,
  })
  revalidatePath(`/admin/jobs/${jobId}`)
  revalidatePath(`/admin/chat/${userId}`)
  revalidatePath('/me')
  back(done, full ? `근로조건대로 ${fix.time}까지 인정했어요. 근무자에게 알렸어요.` : `${word} 시각을 ${fix.time}(으)로 고쳤어요.`)
}

/**
 * 그날 '시간 인정 요청'(일찍 끝났지만 근로조건대로 인정해 달라는 요청)을 한 번에 모두 인정
 * (이용 기록: 시간 인정 요청이 자주 옴 — 한 사람씩 누르던 것). 한 사람씩 인정(decideFix accept)과 같은 규칙:
 * 종료 기록이 있고 · 지급 전이고 · 요청 시각이 출근 뒤인 것만 · 근무자마다 결과 알림
 */
export async function decideFullTimeAll(jobId: string, date: string) {
  const admin = await requireAdmin()
  const job = isDate(date) ? await companyJob(admin, jobId) : null
  if (!job) return
  const path = `/admin/jobs/${jobId}?tab=att&date=${date}`
  const msgs = must(
    await db()
      .from('messages')
      .select('thread_user_id, body, created_at, from_admin')
      .eq('company_id', job.company_id)
      .eq('job_id', jobId)
      .gte('created_at', kstAt(date, '00:00').toISOString())
      .order('created_at', { ascending: false })
      .limit(500),
  ) as { thread_user_id: string; body: string; created_at: string; from_admin: boolean }[]
  const asks: { uid: string; fix: { field: 'in' | 'out'; time: string } }[] = []
  for (const uid of new Set(msgs.map((m) => m.thread_user_id))) {
    const req = pendingFix(
      msgs.filter((m) => m.thread_user_id === uid),
      date,
    )
    const fix = req && parseFix(req.body)
    if (req && fix && fix.field === 'out' && isFullTimeAsk(req.body)) asks.push({ uid, fix })
  }
  if (!asks.length) back(path, '인정할 시간 인정 요청이 없어요.')
  const atts = must(
    await db()
      .from('attendance')
      .select('id, user_id, clock_in, clock_out, adj_in, adj_out, note, paid')
      .eq('job_id', jobId)
      .eq('company_id', job.company_id)
      .eq('work_date', date)
      .in('user_id', asks.map((a) => a.uid)),
  ) as Pick<Attendance, 'id' | 'user_id' | 'clock_in' | 'clock_out' | 'adj_in' | 'adj_out' | 'note' | 'paid'>[]
  const day = fmtDate(date)
  let done = 0
  for (const { uid, fix } of asks) {
    const att = atts.find((a) => a.user_id === uid)
    if (!att?.clock_out || att.paid) continue
    const inAt = new Date(att.adj_in ?? att.clock_in)
    const want = fixTime(date, fix, inAt)
    if (want <= inAt) continue
    const memo = `일찍 종료 · 근로조건대로 ${fix.time}까지 인정`
    must(
      await db()
        .from('attendance')
        .update({ adj_out: want.toISOString(), note: (att.note ? `${att.note} · ${memo}` : memo).slice(0, 300) })
        .eq('id', att.id),
    )
    await audit(admin.id, 'attendance.full_time_ok', uid, `${date} 종료 ${fix.time} (모두 인정)`, admin.companyId)
    await tellWorkers([uid], {
      senderId: admin.id,
      companyId: admin.companyId,
      jobId,
      title: SIGNAL.fixDone,
      text: `${job.title} · ${day} 근무를 근로조건대로 ${fix.time}까지 인정했어요. 정산에 그대로 들어가요.`,
      tag: `fix-${jobId}`,
    })
    done++
  }
  revalidatePath(`/admin/jobs/${jobId}`)
  revalidatePath('/me')
  back(path, done ? `시간 인정 ${done}건 · 근무자마다 알렸어요.` : '인정할 수 있는 요청이 없어요 (지급 완료·종료 기록 없음).')
}

/**
 * 근무시간 변경 (퇴근 연장 등): 그날만(scope=날짜) 또는 전체 일정(scope=all).
 * 근무자마다 '계속하시겠습니까' 동의를 받고, 동의한 사람만 바뀐 시간으로 급여를 계산
 */
export async function changeShift(jobId: string, _: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return { error: '공고를 찾을 수 없습니다.' }
  if (['done', 'cancelled', 'draft'].includes(job.status)) return { error: '진행 중인 공고만 근무시간을 바꿀 수 있어요.' }
  const today = kstDate()
  const scope = str(form, 'scope')
  const start = str(form, 'start_time')
  const end = str(form, 'end_time')
  const reason = optStr(form, 'reason', 100)
  if (!isTime(start) || !isTime(end)) return { error: '시작·종료 시각을 확인해 주세요.' }
  if (hhmm(start) === hhmm(end)) return { error: '시작과 종료 시각이 같아요.' }
  const approved = must(
    await db().from('applications').select('user_id, available_dates').eq('job_id', jobId).eq('status', 'approved'),
  ) as { user_id: string; available_dates: string[] | null }[]
  let n = 0
  if (scope === 'all') {
    if (job.end_date < today) return { error: '이미 끝난 행사예요.' }
    if (hhmm(start) === hhmm(job.start_time) && hhmm(end) === hhmm(job.end_time)) return { error: '지금 시간과 같아요.' }
    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜별 시간을 적은 날의 기록은 그날 시간으로 고정 · 예전: freezeAttendance(jobId, job.start_time, job.end_time)
    await freezeAttendance(jobId, job.start_time, job.end_time, job.day_times)
    must(await db().from('jobs').update({ start_time: start, end_time: end }).eq('id', jobId))
    n = await requestShiftChange({
      job,
      adminId: admin.id,
      userIds: approved.map((a) => a.user_id),
      workDate: null,
      start,
      end,
      reason,
      prevOf: () => ({ start: job.start_time, end: job.end_time }),
    })
    revalidatePath('/')
  } else {
    if (!isDate(scope) || !dateList(job.start_date, job.end_date).includes(scope)) return { error: '날짜를 확인해 주세요.' }
    if (scope < today) return { error: '지난 날짜는 출퇴근 기록에서 직접 고쳐 주세요.' }
    const picked = new Set(form.getAll('uid').map(String))
    const targets = approved.filter((a) => (!a.available_dates || a.available_dates.includes(scope)) && picked.has(a.user_id)).map((a) => a.user_id)
    if (!targets.length) return { error: '변경할 근무자를 골라 주세요.' }
    // 사람마다 지금 그날 시간 (이미 바꾼 시간이 있으면 그것)
    const [atts, agreed] = await Promise.all([
      db().from('attendance').select('user_id, sched_start, sched_end').eq('job_id', jobId).eq('work_date', scope),
      db().from('shift_changes').select('user_id, work_date, start_time, end_time, status, created_at').eq('job_id', jobId).eq('work_date', scope).eq('status', 'agreed'),
    ])
    const attOf = new Map((must(atts) as { user_id: string; sched_start: string | null; sched_end: string | null }[]).map((a) => [a.user_id, a]))
    const agreedOf = new Map<string, Pick<ShiftChange, 'start_time' | 'end_time'>>()
    for (const c of (must(agreed) as ShiftChange[]).sort((a, b) => a.created_at.localeCompare(b.created_at))) {
      if (c.work_date === scope && c.status === 'agreed') agreedOf.set(c.user_id, c)
    }
    n = await requestShiftChange({
      job,
      adminId: admin.id,
      userIds: targets,
      workDate: scope,
      start,
      end,
      reason,
      prevOf: (uid) => {
        const a = attOf.get(uid)
        if (a?.sched_start && a.sched_end) return { start: a.sched_start, end: a.sched_end }
        const c = agreedOf.get(uid)
        // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 공고에 그날 시간을 따로 적었으면 그 시간 · 예전: { start: job.start_time, end: job.end_time }
        const day = jobDay(job, scope)
        return c ? { start: c.start_time, end: c.end_time } : { start: day.start_time, end: day.end_time }
      },
    })
  }
  if (!n) return { error: '바뀌는 사람이 없어요. 이미 그 시간이에요.' }
  await audit(admin.id, 'shift.change', null, `${jobId} ${scope} ${start}~${end} ${n}명`, admin.companyId)
  revalidatePath(`/admin/jobs/${jobId}`)
  revalidatePath('/admin/chat')
  const date = scope === 'all' ? (dateList(job.start_date, job.end_date).includes(today) ? today : job.start_date) : scope
  redirect(`/admin/jobs/${jobId}?tab=att&date=${date}&m=${encodeURIComponent(`${n}명에게 근무시간 변경 동의를 요청했어요.`)}`)
}

/** 근무자가 앱을 못 쓸 때: 현장에서 말로 동의받은 것을 관리자가 기록 (누가 기록했는지 남음) */
export async function answerShiftByAdmin(changeId: string) {
  const admin = await requireAdmin()
  const c = await companyRow<ShiftChange>(admin, 'shift_changes', changeId)
  if (!c || c.status !== 'pending') return
  must(
    await db()
      .from('shift_changes')
      .update({ status: 'agreed', answered_at: new Date().toISOString(), answered_by: admin.id, answer_ip: 'admin' })
      .eq('id', changeId)
      .eq('status', 'pending'),
  )
  await supersedeLinked(c) // ✏️ 사용자 요청 2026-12-12 "연동 되게": 같은 날을 다루는 예전 답 기다림 요청도 정리
  await applyAgreedShift(c)
  await audit(admin.id, 'shift.agree_onsite', c.user_id, `${c.job_id} ${c.work_date ?? 'all'} ${c.start_time}~${c.end_time}`, admin.companyId)
  revalidatePath(`/admin/jobs/${c.job_id}`)
}

/**
 * ✏️ 정기 개선 2026-11-27 23:35: 근무시간 변경에 아직 답하지 않은 근무자에게 다시 알리기 (출퇴근 탭 '근무시간 변경' 칸).
 * 우리 회사 공고 · 지금 보는 날(또는 전체 일정) 요청 · 아직 확정자인 사람만. 같은 사람에게는 10분에 한 번만 (여러 번 눌러도 알림이 쌓이지 않게).
 * 첫 줄은 '🔔 일정 변경'이 아닌 SHIFT_ASK_HEAD (서명한 서류가 '일정 바뀜'으로 보이지 않게) · 답·급여 규칙은 그대로
 */
export async function remindShiftAnswer(jobId: string, date: string, _: FormState, _form?: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return { error: '공고를 찾을 수 없습니다.' }
  if (['done', 'cancelled', 'draft'].includes(job.status)) return { error: '진행 중인 공고만 알릴 수 있어요.' }
  if (!isDate(date) || date < kstDate()) return { error: '지난 날짜는 알리지 않아요.' }
  const [pendingRows, approvedRows] = await Promise.all([
    db()
      .from('shift_changes')
      .select('*')
      .eq('company_id', job.company_id)
      .eq('job_id', jobId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(500)
      .then((r) => must(r) as ShiftChange[]),
    db()
      .from('applications')
      .select('user_id')
      .eq('job_id', jobId)
      .eq('status', 'approved')
      .then((r) => must(r) as { user_id: string }[]),
  ])
  const approved = new Set(approvedRows.map((a) => a.user_id))
  // 사람마다 가장 최근 요청 (화면의 '대기'와 같은 기준: 이날 것 + 전체 일정)
  const latest = new Map<string, ShiftChange>()
  for (const c of pendingRows.sort((a, b) => b.created_at.localeCompare(a.created_at))) {
    if (c.status !== 'pending' || c.job_id !== jobId || !approved.has(c.user_id)) continue
    if (c.work_date !== date && c.work_date !== null) continue
    if (!latest.has(c.user_id)) latest.set(c.user_id, c)
  }
  if (!latest.size) return { error: '답을 기다리는 사람이 없어요.' }
  // 10분 안에 이미 다시 알린 사람은 빼기
  const since = new Date(Date.now() - 10 * 60_000).toISOString()
  const recent = new Set(
    (
      must(
        await db()
          .from('messages')
          .select('thread_user_id, body, created_at')
          .eq('company_id', job.company_id)
          .eq('job_id', jobId)
          .eq('from_admin', true)
          .gte('created_at', since)
          .limit(1000),
      ) as { thread_user_id: string; body: string; created_at: string }[]
    )
      // ✏️ 정기 개선 2026-11-28 01:35: 시각도 한 번 더 확인 (10분보다 오래된 알림은 셈하지 않음)
      .filter((m) => m.created_at >= since && m.body.startsWith(SHIFT_ASK_HEAD))
      .map((m) => m.thread_user_id),
  )
  const to = [...latest.keys()].filter((u) => !recent.has(u))
  if (!to.length) return { error: '방금 알렸어요. 10분 뒤에 다시 보낼 수 있어요.' }
  await tellWorkers(to, {
    senderId: admin.id,
    companyId: job.company_id,
    jobId,
    title: SHIFT_ASK_HEAD,
    text: (uid) => {
      const c = latest.get(uid)!
      const when = c.work_date ? `${fmtDate(c.work_date)} ` : '전체 일정 '
      return `${job.title} · ${when}근무시간 ${span(c.prev_start, c.prev_end)} → ${span(c.start_time, c.end_time)} 변경에 아직 답이 없어요.\n계속 근무하실 수 있는지 앱 '내 근무'에서 알려 주세요.`
    },
    tag: `shift-${jobId}`,
    // ✏️ 정기 개선 2026-11-28 01:35: 문의 채팅에 '근무시간 변경에 답하기' 버튼 · 휴대폰 알림을 누르면 '내 근무'의 답하기 칸으로 바로
    button: 'shift',
    url: '/me#shift-ask',
  })
  await audit(admin.id, 'shift.remind', null, `${jobId} ${date} ${to.length}명`, admin.companyId)
  revalidatePath('/admin/chat')
  return { ok: `${to.length}명에게 다시 알렸어요.` }
}

/**
 * 불성실 근무자 귀가 조치 (근로계약서의 '근로계약의 해지' 조항): 지금 시각으로 근무 종료 처리하고 사유를 기록·알림.
 * 일한 시간까지의 급여는 그대로 계산됨. 여러 날 행사면 남은 날 근무도 취소할 수 있음
 */
export async function dismissWorker(attId: string, form: FormData) {
  const admin = await requireAdmin()
  if (!isUuid(attId)) return
  const { data } = await db().from('attendance').select('*, job:jobs(*)').eq('id', attId).maybeSingle()
  const att = data as (Attendance & { job: Job | null }) | null
  if (!att || !att.job || att.company_id !== admin.companyId) return
  const path = `/admin/jobs/${att.job_id}?tab=att&date=${att.work_date}`
  if (att.clock_out) back(path, '이미 근무가 끝난 기록이에요.')
  const reason = DISMISS_REASONS.find((r) => r === str(form, 'reason'))
  if (!reason) back(path, '귀가 조치 사유를 골라 주세요.')
  const memo = optStr(form, 'memo', 200)
  const now = new Date()
  must(
    await db()
      .from('attendance')
      .update({ clock_out: now.toISOString(), note: `${DISMISS_NOTE}(${reason})${memo ? ` · ${memo}` : ''}`.slice(0, 300) })
      .eq('id', attId)
      .is('clock_out', null),
  )
  // 여러 날 행사: 남은 날 근무도 취소 (확정 취소)
  const restCancelled = bool(form, 'cancel_rest') && att.job.end_date > att.work_date
  if (restCancelled) {
    must(
      await db()
        .from('applications')
        .update({ status: 'cancelled', admin_memo: `${DISMISS_NOTE}(${reason}) ${att.work_date}`.slice(0, 300) })
        .eq('job_id', att.job_id)
        .eq('user_id', att.user_id),
    )
  }
  await audit(admin.id, 'attendance.dismiss', att.user_id, `${att.job_id} ${att.work_date} ${reason}${restCancelled ? ' +남은 날 취소' : ''}`, admin.companyId)
  await tellWorkers([att.user_id], {
    senderId: admin.id,
    companyId: admin.companyId,
    jobId: att.job_id,
    title: '🏠 귀가 조치 안내',
    text: [
      `${att.job.title} · 오늘 근무는 ${kstTime(now)}에 종료 처리됐어요.`,
      `사유: ${reason}${memo ? ` (${memo})` : ''}`,
      restCancelled && '남은 날짜의 근무도 취소됐어요.',
      `${kstTime(att.adj_in ?? att.clock_in)}부터 ${kstTime(now)}까지 일한 시간의 급여는 지급돼요. 이의가 있으면 문의함으로 남겨 주세요.`,
    ]
      .filter(Boolean)
      .join('\n'),
    tag: `dismiss-${att.job_id}`,
  })
  const finished = await finishIfAllOut(att.job_id, att.work_date)
  revalidatePath(`/admin/jobs/${att.job_id}`)
  revalidatePath('/admin/chat')
  back(path, `귀가 조치했어요. ${kstTime(now)} 종료로 기록하고 근무자에게 알렸어요.${finished ? FINISHED_NOTE : ''}`)
}

/**
 * ✏️ 사용자 요청 2026-12-13 "아파서 앱에서 조작이 어렵거나 / 다쳐서 집에 귀가 했거나 할때 메뉴가 없어" (새로 추가 · 예전: 없음):
 * 아프거나 다쳐서 먼저 집에 간 근무자를 담당자가 대신 '근무 종료'로 기록 (지금 · n분 전 · 직접 고른 시각 — 출근 뒤 ~ 지금 사이만).
 * 귀가 조치(불성실)와 달리 신뢰도에 넣지 않음 (메모가 '귀가 조치'로 시작하지 않음) · 그 시각까지 일한 시간 급여는 그대로 계산.
 * 근무자에게는 '몸조리 잘 하세요' 안내 (다쳤으면 산재 안내 한 줄) · 이 회사 기록만 (company_id 확인은 귀가 조치와 같음)
 */
export async function sickLeaveByAdmin(attId: string, form: FormData) {
  const admin = await requireAdmin()
  if (!isUuid(attId)) return
  const { data } = await db().from('attendance').select('*, job:jobs(*)').eq('id', attId).maybeSingle()
  const att = data as (Attendance & { job: Job | null }) | null
  if (!att || !att.job || att.company_id !== admin.companyId) return
  const path = `/admin/jobs/${att.job_id}?tab=att&date=${att.work_date}`
  if (att.clock_out) back(path, '이미 근무가 끝난 기록이에요.')
  const reason = SICK_REASONS.find((r) => r === str(form, 'reason'))
  if (!reason) back(path, '까닭을 골라 주세요.') // ✏️ (3) 개인 사정도 — 예전: '아파서인지 다쳐서인지 골라 주세요.'
  const memo = optStr(form, 'sick_memo', 200) // ✏️ 사용자 요청 2026-12-13: 칸 이름 sick_memo (같은 줄의 '귀가 조치' 메모 칸과 이름이 겹치지 않게)
  const now = Date.now()
  // 간 시각: 직접 고른 시각(HH:MM)이 있으면 그것 (지금보다 뒤면 어제 그 시각 — 밤샘 근무) · 없으면 '지금 / 10·30·60분 전'
  const at = str(form, 'at', 5)
  const ago = [0, 10, 30, 60].includes(Number(str(form, 'ago'))) ? Number(str(form, 'ago')) : 0
  let t = now - ago * 60_000
  if (isTime(at)) {
    t = kstAt(kstDate(new Date(now)), at).getTime()
    if (t > now + 60_000) t -= 86_400_000
  }
  const inAt = Date.parse(att.adj_in ?? att.clock_in)
  if (t < inAt) back(path, `출근 시각(${kstTime(inAt)})보다 앞선 시각은 고를 수 없어요.`)
  t = Math.min(t, now) // 앞으로의 퇴근 시각은 넣지 않음 (사용자 요청 2026-12-12 '미래 퇴근 막기'와 같게)
  const tail = `${reason} ${SICK_NOTE} · ${SICK_BY_ADMIN}${memo ? ` · ${memo}` : ''}`
  const head = att.note ? att.note.slice(0, Math.max(0, 300 - tail.length - 3)) : ''
  const { data: done } = await db()
    .from('attendance')
    .update({ clock_out: new Date(t).toISOString(), note: (head ? `${head} · ${tail}` : tail).slice(0, 300) })
    .eq('id', attId)
    .eq('company_id', admin.companyId)
    .is('clock_out', null)
    .select('id')
  if (!(done as { id: string }[] | null)?.length) back(path, '이미 근무가 끝난 기록이에요.')
  await audit(admin.id, 'attendance.sick', att.user_id, `${att.job_id} ${att.work_date} ${reason} ${kstTime(t)}`, admin.companyId)
  await tellWorkers([att.user_id], {
    senderId: admin.id,
    companyId: admin.companyId,
    jobId: att.job_id,
    title: SICK_TELL_HEAD,
    text: [
      `${att.job.title} · 오늘 근무는 ${kstTime(t)}에 끝난 것으로 기록했어요.`,
      `사유: ${sickWhy(reason)}${memo ? ` (${memo})` : ''}`, // ✏️ (3) — 예전: ${reason === '아파서' ? '몸이 아파서' : '다쳐서'}
      `${kstTime(inAt)}부터 ${kstTime(t)}까지 일한 시간의 급여는 지급돼요.`,
      reason === '다쳐서' && INJURY_HELP,
      `${sickCare(reason, '몸조리 잘 하세요. ')}기록이 다르면 문의함으로 알려 주세요.`, // ✏️ (3) 개인 사정이면 몸조리 말 빼기 — 예전: '몸조리 잘 하세요. 기록이 다르면 …'
    ]
      .filter(Boolean)
      .join('\n'),
    tag: `sick-${att.job_id}`,
  })
  const finished = await finishIfAllOut(att.job_id, att.work_date)
  revalidatePath(`/admin/jobs/${att.job_id}`)
  revalidatePath('/admin/chat')
  back(path, `${reason} 먼저 귀가로 기록했어요. ${kstTime(t)} 종료 · 근무자에게 알렸어요.${finished ? FINISHED_NOTE : ''}`)
}

/**
 * ✏️ 사용자 요청 2026-12-13 "근무 상태 전환과 / 첫날은 왔는데 둘째날에는 아파서 못온경우도 대응이 필요해" (새로 추가 · 예전: 없음):
 * 확정자가 아프거나 다쳐서 그날(골랐으면 그날부터 남은 날 모두) 못 오면 담당자가 '아파서 쉼'으로 바꿈 — 근무일에서 그날을 빼서 결근(신뢰도)에 안 들어가고
 * 그날 인원 부족이 바로 보임 · 이미 일한 날은 그대로 · 남는 날이 하나도 없으면(일한 날도 없음) 확정 취소 (서류 정리 · 근무자에게 알림)
 * 지난 날도 바꿀 수 있음 (못 왔던 날을 나중에 '아파서'로 정리) · 그날 출퇴근 기록이 있으면 안 됨 (근무 중이면 '먼저 귀가' 쪽)
 * 이 회사 지원서만 (company_id 확인) · 활동 기록(attendance.sickday)을 남겨 출퇴근 탭에 '🤒 아파서 쉼'으로 보임
 */
export async function sickDayByAdmin(appId: string, date: string, form: FormData) {
  const admin = await requireAdmin()
  if (!isUuid(appId) || !isDate(date)) return
  const { data } = await db()
    .from('applications')
    .select('id, user_id, job_id, company_id, status, available_dates, job:jobs(id, title, start_date, end_date, start_time, day_times, status, company_id)') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
    .eq('id', appId)
    .maybeSingle()
  const app = data as {
    id: string
    user_id: string
    job_id: string
    company_id: string
    status: string
    available_dates: string[] | null
    job: Pick<Job, 'id' | 'title' | 'start_date' | 'end_date' | 'start_time' | 'status' | 'company_id'> | null
  } | null
  if (!app || !app.job || app.company_id !== admin.companyId || app.job.company_id !== admin.companyId) return
  const job = app.job
  const path = `/admin/jobs/${app.job_id}?tab=att&date=${date}`
  if (app.status !== 'approved') back(path, '확정된 근무자만 바꿀 수 있어요.')
  if (job.status === 'cancelled' || job.status === 'draft') back(path, '진행 중인 공고만 바꿀 수 있어요.')
  if (date < job.start_date || date > job.end_date) back(path, '행사 날이 아니에요.')
  const reason = SICK_REASONS.find((r) => r === str(form, 'reason'))
  if (!reason) back(path, '까닭을 골라 주세요.') // ✏️ (3) 개인 사정도 — 예전: '아파서인지 다쳐서인지 골라 주세요.'
  const all = dateList(job.start_date, job.end_date)
  const mineDays = app.available_dates?.length ? app.available_dates : all
  if (!mineDays.includes(date)) back(path, '이날은 이 사람의 근무일이 아니에요.')
  const { data: attRows } = await db().from('attendance').select('work_date').eq('job_id', app.job_id).eq('user_id', app.user_id).eq('company_id', admin.companyId)
  const worked = [...new Set(((attRows ?? []) as { work_date: string }[]).map((a) => a.work_date))]
  // ✏️ (3): 메뉴 이름 바뀜 — 예전: ‘아파서·다쳐서 먼저 귀가’
  if (worked.includes(date)) back(path, '이날 출퇴근 기록이 있어요. 근무 중이었다면 ‘아프거나 사정이 있어 먼저 귀가’로 기록해 주세요.')
  const memo = optStr(form, 'sick_memo', 100) // ✏️ 사용자 요청 2026-12-13: 칸 이름 sick_memo (같은 줄의 '귀가 조치' 메모 칸과 이름이 겹치지 않게)
  const rest = str(form, 'rest') === '1'
  const today = kstDate()
  const plan = sickDayPlan({ all, mine: app.available_dates, day: date, rest, worked, today })
  if (!plan.removed.length) back(path, '바뀐 날이 없어요.')
  const { data: done } = plan.cancel
    ? await db().from('applications').update({ status: 'cancelled' }).eq('id', app.id).eq('company_id', admin.companyId).eq('status', 'approved').select('id')
    : await db().from('applications').update({ available_dates: plan.next }).eq('id', app.id).eq('company_id', admin.companyId).eq('status', 'approved').select('id')
  if (!(done as { id: string }[] | null)?.length) back(path, '지원 상태가 바뀌었어요. 화면을 새로 고쳐 주세요.')
  if (plan.cancel) await releaseDocs(app.job_id, app.user_id)
  await audit(admin.id, SICK_DAY_ACTION, app.user_id, sickDayDetail(app.job_id, plan.removed, reason), admin.companyId)
  const days = plan.removed.map(fmtDate).join(', ')
  const left = plan.ahead.filter((d) => d > date)
  await tellWorkers([app.user_id], {
    senderId: admin.id,
    companyId: admin.companyId,
    jobId: app.job_id,
    title: SICK_DAY_TELL_HEAD,
    text: [
      `${job.title} · ${days} 근무는 ${sickWhy(reason)} 쉬는 것으로 바꿨어요.${memo ? ` (${memo})` : ''}`, // ✏️ (3) — 예전: ${reason === '아파서' ? '몸이 아파서' : '다쳐서'}
      plan.cancel ? '남은 근무일이 없어 이 근무는 취소됐어요.' : left.length ? `남은 근무일: ${left.map(fmtDate).join(', ')}` : '이 행사에서 남은 근무일은 없어요.',
      reason === '다쳐서' && INJURY_HELP,
      `${sickCare(reason, '몸조리 잘 하세요. ')}다르게 기록됐으면 문의함으로 알려 주세요.`, // ✏️ (3) — 예전: '몸조리 잘 하세요. 다르게 기록됐으면 …'
    ]
      .filter(Boolean)
      .join('\n'),
    tag: `sickday-${app.job_id}`,
  })
  revalidatePath(`/admin/jobs/${app.job_id}`)
  revalidatePath('/admin/chat')
  // ✏️ (3): 개인 사정이면 '개인 사정으로 쉬는 날로' — 예전: `${days} ${reason} 쉼으로 바꿨어요.…` (아파서·다쳐서는 그대로)
  back(path, `${days} ${reason === '개인 사정으로' ? '개인 사정으로 쉬는 날로' : `${reason} 쉼으로`} 바꿨어요.${plan.cancel ? ' 남은 근무일이 없어 확정을 취소했어요.' : ''} 근무자에게 알렸어요.`)
}

/** ✏️ 사용자 요청 2026-12-28: 지급 완료 기록을 한 사람씩 고치거나 지울 때 안내 (saveAttendance · deleteAttendance 공통) */
const PAID_LOCK_MSG = '지급 완료된 기록이라 고칠 수 없어요. 고치려면 정산 탭에서 ‘지급완료’를 눌러 미지급으로 먼저 바꿔 주세요.'

export async function deleteAttendance(attId: string) {
  const admin = await requireAdmin()
  // ✏️ 사용자 요청 2026-12-28: 지급 완료(paid)도 읽어서 지급 완료 기록은 지우지 않음 (고치기와 같은 규칙) — 예전: 'id, job_id, user_id, work_date'만 읽고 바로 삭제
  const att = await companyRow<Pick<Attendance, 'id' | 'job_id' | 'user_id' | 'work_date' | 'paid' | 'company_id'>>(admin, 'attendance', attId, 'id, job_id, user_id, work_date, paid')
  if (!att) return
  if (att.paid) back(`/admin/jobs/${att.job_id}?tab=att&date=${att.work_date}`, PAID_LOCK_MSG)
  must(await db().from('attendance').delete().eq('id', attId))
  await audit(admin.id, 'attendance.delete', att.user_id, att.work_date, admin.companyId)
  revalidatePath(`/admin/jobs/${att.job_id}`)
  back(`/admin/jobs/${att.job_id}?tab=att&date=${att.work_date}`, '근무 기록을 삭제했습니다.')
}

/**
 * ✏️ 새 기능 (사용자 요청 2026-12-12 "잘못 종료 누른 경우에도 수정할수 있게"): 근무 종료를 잘못 누른 기록을 '다시 근무 중'으로 되돌림.
 * 출퇴근 탭 그 사람 줄의 '다시 근무 중으로' (한 사람: form의 att_ids 하나) — 퇴근 시각(앱 기록·고친 시각)과 퇴근 위치를 비우고,
 * 메모에 '종료 취소 (HH:MM 종료)'를 남겨 기록이 보이게. 근무자에게는 문의함·휴대폰으로 '다시 근무 중이에요' + 근무 종료 버튼.
 * 되돌리는 기록: 우리 회사(company_id) 이 공고 · 지급 전 · 퇴근이 기록됨 · 오늘 또는 어제(밤샘) 근무 · 퇴근한 지 12시간 안.
 * 그 사람이 지금 다른 근무 중이면 되돌리지 않음 (근무 중 기록은 한 번에 하나) · 공고가 '행사 종료'였으면 '모집 마감'으로 (행사가 아직 진행 중)
 * 급여 계산 규칙은 그대로 (다시 퇴근하면 그 시각으로 계산) · 예전: 퇴근 시각만 고칠 수 있었고 '근무 중'으로는 못 돌림
 */
export async function reopenAttendance(jobId: string, date: string, form: FormData) {
  const admin = await requireAdmin()
  const job = isDate(date) ? await companyJob(admin, jobId) : null
  if (!job) return
  const path = `/admin/jobs/${jobId}?tab=att&date=${date}`
  if (job.status === 'cancelled' || job.status === 'draft') back(path, '취소됐거나 임시 저장인 공고예요.')
  const today = kstDate()
  const yesterday = kstDate(new Date(Date.now() - 86_400_000))
  if (date !== today && date !== yesterday) back(path, '오늘(밤샘이면 어제) 근무만 다시 근무 중으로 돌릴 수 있어요. 지난 기록은 ‘기록 보기 · 수정’에서 시각을 고쳐 주세요.')
  const ids = [...new Set(form.getAll('att_ids').map(String).filter(isUuid))].slice(0, 500)
  if (!ids.length) back(path, '되돌릴 기록을 골라 주세요.')
  const rows = must(
    await db()
      .from('attendance')
      .select('id, user_id, work_date, clock_out, paid, note, company_id, job_id')
      .eq('company_id', admin.companyId)
      .eq('job_id', jobId)
      .eq('work_date', date)
      .in('id', ids),
  ) as Pick<Attendance, 'id' | 'user_id' | 'work_date' | 'clock_out' | 'paid' | 'note' | 'company_id' | 'job_id'>[]
  const now = Date.now()
  const mine = rows.filter((a) => a.company_id === admin.companyId && a.job_id === jobId && a.work_date === date && ids.includes(a.id))
  const paidN = mine.filter((a) => a.paid).length
  const oldN = mine.filter((a) => !a.paid && a.clock_out && now - Date.parse(a.clock_out) > 12 * 3_600_000).length
  const cand = mine.filter((a) => !a.paid && a.clock_out && now - Date.parse(a.clock_out) <= 12 * 3_600_000)
  if (!cand.length)
    back(
      path,
      paidN
        ? '지급 완료한 기록은 되돌릴 수 없어요.'
        : oldN
          ? '퇴근한 지 12시간이 넘은 기록이에요. ‘기록 보기 · 수정’에서 퇴근 시각을 고쳐 주세요.'
          : '이미 근무 중이에요.',
    )
  // 지금 다른 근무 중인 사람은 건너뜀 (어느 근무인지는 말하지 않음)
  const busy = new Set(
    (must(await db().from('attendance').select('user_id').in('user_id', [...new Set(cand.map((a) => a.user_id))]).is('clock_out', null)) as { user_id: string }[]).map((r) => r.user_id),
  )
  // ✏️ 사용자 요청 2026-12-12 "다른 근무에 투입 안 되도록": 잘못 종료한 뒤 이 회사 다른 공고에 기록이 생긴 사람도 건너뜀 (되돌리면 두 기록이 겹침)
  const after = await attendanceClashes(jobId, cand.map((a) => ({ userId: a.user_id, from: new Date(a.clock_out!), to: null })), admin.companyId)
  for (const uid of after.keys()) busy.add(uid)
  const outOf = new Map<string, string>()
  for (const a of cand) {
    if (busy.has(a.user_id)) continue
    const was = kstTime(a.clock_out!)
    const note = [a.note, `${UNDO_OUT_NOTE} (${was} 종료)`].filter(Boolean).join(' · ').slice(0, 300)
    const { data: done, error } = await db()
      .from('attendance')
      .update({ clock_out: null, adj_out: null, out_lat: null, out_lng: null, out_distance_m: null, confirmed: false, note })
      .eq('id', a.id)
      .eq('company_id', admin.companyId)
      .eq('paid', false)
      .eq('clock_out', a.clock_out!)
      .select('id')
    if (!error && (done as { id: string }[] | null)?.length) {
      outOf.set(a.user_id, was)
      busy.add(a.user_id)
    }
  }
  if (!outOf.size) back(path, '지금은 되돌릴 수 없어요. ‘기록 보기 · 수정’에서 퇴근 시각을 고쳐 주세요.')
  // 행사 종료(전원 퇴근으로 자동 종료 포함)였으면 아직 진행 중인 행사로 (모집은 마감된 채)
  let reopened = false
  if (job.status === 'done') {
    const { data: ch } = await db().from('jobs').update({ status: 'closed' }).eq('id', jobId).eq('company_id', admin.companyId).eq('status', 'done').select('id')
    reopened = !!(ch as { id: string }[] | null)?.length
  }
  await audit(admin.id, 'attendance.reopen', outOf.size === 1 ? [...outOf.keys()][0] : null, `${date} ${outOf.size}명 종료 취소${reopened ? ' · 행사 다시 진행' : ''}`, admin.companyId)
  await tellWorkers([...outOf.keys()], {
    senderId: admin.id,
    companyId: admin.companyId,
    jobId,
    title: '↩️ 다시 근무 중이에요',
    text: (uid) => `${job.title} · 담당자가 ${outOf.get(uid)} 근무 종료를 취소했어요. 지금은 근무 중이에요. 일이 끝나면 앱에서 '근무 종료'를 눌러 주세요.`,
    url: '/me#clock',
    tag: `reopen-${jobId}`,
    button: 'clock-out',
  })
  revalidatePath(`/admin/jobs/${jobId}`)
  revalidatePath('/admin')
  revalidatePath('/admin/jobs')
  revalidatePath('/')
  const skipped = cand.length - outOf.size + paidN + oldN
  const msg = `${outOf.size}명을 다시 근무 중으로 바꿨어요. 근무자에게 알렸어요.${reopened ? ' 행사도 다시 진행 중으로 바꿨어요.' : ''}${skipped ? ` (되돌리지 못한 ${skipped}명은 그대로)` : ''}`
  // 되돌린 사람 줄로 (그 줄이 잠깐 초록 테두리 · 안내 문구는 주소의 m)
  const first = [...outOf.keys()][0]
  redirect(`${path}&reopened=${first}&m=${encodeURIComponent(msg)}#att-${first}`)
}

/** 아직 종료를 안 누른 사람들을 공고 종료 시각(이미 지났다면)이나 지금 시각으로 일괄 종료 */
export async function bulkClockOut(jobId: string, date: string) {
  const admin = await requireAdmin()
  const job = isDate(date) ? await companyJob(admin, jobId) : null
  if (!job) return
  const open = must(
    await db().from('attendance').select('id, clock_in, sched_start, sched_end').eq('job_id', jobId).eq('work_date', date).is('clock_out', null),
  ) as { id: string; clock_in: string; sched_start: string | null; sched_end: string | null }[]
  for (const a of open) {
    // 사람마다 그날 종료 시각 (연장에 동의했으면 그 시각)이 지났으면 그 시각, 아니면 지금
    const end = scheduledEnd(shiftOf(job, a), date)
    const out = end < new Date() ? end : new Date()
    const t = new Date(a.clock_in) < out ? out : new Date()
    await db().from('attendance').update({ clock_out: t.toISOString(), note: '관리자 일괄 종료' }).eq('id', a.id)
  }
  const finished = open.length > 0 && (await finishIfAllOut(jobId, date))
  revalidatePath(`/admin/jobs/${jobId}`)
  back(`/admin/jobs/${jobId}?tab=att&date=${date}`, `${open.length}명을 근무 종료 처리했습니다.${finished ? FINISHED_NOTE : ''}`)
}

/** 출석 체크로 고른 사람 (form의 user_ids · 중복·이상한 값 빼고 최대 500명) */
const pickedIds = (form: FormData) => [...new Set(form.getAll('user_ids').map(String).filter(isUuid))].slice(0, 500)

/**
 * 출석 체크 → 고른 사람들 한 번에 근무 시작 (오늘만).
 * 이 공고에 확정되고 그날 근무하는 사람만 · 이미 기록이 있으면 건너뜀 · 시각은 지금 또는 (이미 지났으면) 그 사람의 근무 시작 시각.
 * 근무자 문의함·휴대폰으로 '출근 처리됐어요' 알림 (일이 끝나면 근무자가 직접 종료하거나 관리자가 일괄 종료)
 */
export async function bulkClockIn(jobId: string, date: string, form: FormData) {
  const admin = await requireAdmin()
  const job = isDate(date) ? await companyJob(admin, jobId) : null
  if (!job) return
  const path = `/admin/jobs/${jobId}?tab=att&date=${date}&view=check`
  if (date !== kstDate()) back(path, '출석 체크로 근무 시작은 오늘만 할 수 있어요. 다른 날은 기록 추가로 넣어 주세요.')
  // 오늘이 공고 기간 안일 때만 (보안 점검 2026-11-25)
  if (date < job.start_date || date > job.end_date) back(path, '오늘은 이 공고의 근무일이 아니에요.')
  if (job.status === 'cancelled' || job.status === 'draft') back(path, '취소됐거나 임시 저장인 공고예요.')
  const ids = pickedIds(form)
  if (!ids.length) back(path, '근무를 시작할 사람을 골라 주세요.')
  const [apps, have] = await Promise.all([
    db().from('applications').select('user_id, available_dates').eq('job_id', jobId).eq('status', 'approved').in('user_id', ids).then((r) => must(r) as { user_id: string; available_dates: string[] | null }[]),
    db().from('attendance').select('user_id').eq('job_id', jobId).eq('work_date', date).in('user_id', ids).then((r) => new Set((must(r) as { user_id: string }[]).map((a) => a.user_id))),
  ])
  // 이 공고 확정자 중 그날 근무하는 사람만 (아무 회원 id로 기록을 만들지 못하게)
  const todo = apps.filter((a) => (!a.available_dates || a.available_dates.includes(date)) && !have.has(a.user_id)).map((a) => a.user_id)
  if (!todo.length) back(path, have.size ? '고른 사람은 이미 근무를 시작했어요.' : '이날 근무하는 확정자를 골라 주세요.')
  const now = new Date()
  const atStart = form.get('at') === 'start'
  let rows = await Promise.all( // ✏️ 사용자 요청 2026-12-12: 다른 공고 근무 중인 사람을 빼려고 let (예전: const)
    todo.map(async (uid) => {
      const sched = await agreedShiftFor(jobId, uid, date)
      const start = kstAt(date, sched.sched_start ?? jobDay(job, date).start_time) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간) (예전: ?? job.start_time)
      const at = atStart && start < now ? start : now
      return { job_id: jobId, user_id: uid, work_date: date, clock_in: at.toISOString(), source: 'admin', note: '관리자 출석 체크', ...sched }
    }),
  )
  // ✏️ 사용자 요청 2026-12-12 "확정이 되어있는 근무가 있을때 다른 근무에 투입안되도록": 그 시각에 이 회사 다른 공고에서 근무 중(기록이 겹침)인 사람은 건너뜀
  // (예전: 다른 공고 기록을 보지 않아 한 사람이 두 공고에 동시에 출근으로 들어갈 수 있었음)
  const elsewhere = await attendanceClashes(jobId, rows.map((r) => ({ userId: r.user_id, from: new Date(r.clock_in), to: null })), admin.companyId)
  const elseNote = elsewhere.size ? ` 다른 공고에서 근무 중인 ${await namesOf([...elsewhere.keys()])}님은 넣지 않았어요.` : ''
  rows = rows.filter((r) => !elsewhere.has(r.user_id))
  if (!rows.length) back(path, `근무 시작으로 기록하지 않았어요.${elseNote} 그 공고에서 먼저 근무 종료해 주세요.`)
  // 한 번에 넣고, 그사이 누가 직접 시작해 겹치면 한 명씩 (겹친 사람만 건너뜀)
  let done = rows
  const { error } = await db().from('attendance').insert(rows)
  if (error) {
    const ok = await Promise.all(rows.map(async (r) => !(await db().from('attendance').insert(r)).error))
    done = rows.filter((_, i) => ok[i])
  }
  if (!done.length) back(path, '근무 시작으로 기록하지 못했어요. 잠시 뒤에 다시 해 주세요.')
  const atOf = new Map(done.map((r) => [r.user_id, kstTime(r.clock_in)]))
  await audit(admin.id, 'attendance.bulk_in', null, `${date} ${done.length}명${atStart ? ' (근무 시작 시각으로)' : ''}`, admin.companyId)
  await tellWorkers([...atOf.keys()], {
    senderId: admin.id,
    companyId: admin.companyId,
    jobId,
    title: '✅ 출근 처리됐어요',
    text: (uid) => `${job.title} · 담당자가 출석을 확인하고 ${atOf.get(uid)} 근무 시작으로 기록했어요. 일이 끝나면 앱에서 '근무 종료'를 눌러 주세요.`,
    tag: `clockin-${jobId}`,
  })
  revalidatePath(`/admin/jobs/${jobId}`)
  // ✏️ 사용자 요청 2026-12-12: 다른 공고 근무 중이라 뺀 사람은 따로 알림 (예전: skipped = ids.length - done.length · elseNote 없음)
  const skipped = ids.length - done.length - elsewhere.size
  back(path, `${done.length}명 근무 시작으로 기록했어요.${skipped > 0 ? ` (이미 시작했거나 이날 근무가 아닌 ${skipped}명은 건너뜀)` : ''}${elseNote}`)
}

/**
 * 출석 체크에서 고른 '근무 중'인 사람들만 한 번에 근무 종료.
 * 시각은 미종료 일괄 종료와 같게: 그 사람의 종료 시각(연장에 동의했으면 그 시각)이 지났으면 그 시각, 아니면 지금. 근무자에게 알림
 */
export async function bulkClockOutPicked(jobId: string, date: string, form: FormData) {
  const admin = await requireAdmin()
  const job = isDate(date) ? await companyJob(admin, jobId) : null
  if (!job) return
  const path = `/admin/jobs/${jobId}?tab=att&date=${date}&view=check`
  if (date > kstDate()) back(path, '아직 오지 않은 날이에요.')
  const ids = pickedIds(form)
  if (!ids.length) back(path, '근무를 종료할 사람을 골라 주세요.')
  const open = must(
    await db().from('attendance').select('id, user_id, clock_in, sched_start, sched_end, note').eq('job_id', jobId).eq('work_date', date).is('clock_out', null).in('user_id', ids),
  ) as { id: string; user_id: string; clock_in: string; sched_start: string | null; sched_end: string | null; note: string | null }[]
  if (!open.length) back(path, '고른 사람 중 근무 중인 사람이 없어요.')
  const now = new Date()
  const outOf = new Map<string, string>()
  await Promise.all(
    open.map(async (a) => {
      const end = scheduledEnd(shiftOf(job, a), date)
      const out = end < now ? end : now
      const t = new Date(a.clock_in) < out ? out : now
      const note = [a.note, '관리자 일괄 종료'].filter(Boolean).join(' · ').slice(0, 300)
      const { error } = await db().from('attendance').update({ clock_out: t.toISOString(), note }).eq('id', a.id).is('clock_out', null)
      if (!error) outOf.set(a.user_id, kstTime(t))
    }),
  )
  await audit(admin.id, 'attendance.bulk_out', null, `${date} ${outOf.size}명`, admin.companyId)
  await tellWorkers([...outOf.keys()], {
    senderId: admin.id,
    companyId: admin.companyId,
    jobId,
    title: '🏁 근무 종료로 기록했어요',
    text: (uid) => `${job.title} · 담당자가 ${outOf.get(uid)} 근무 종료로 기록했어요. 시각이 다르면 앱에서 기록 정정을 요청해 주세요.`,
    tag: `clockout-${jobId}`,
  })
  const finished = outOf.size > 0 && (await finishIfAllOut(jobId, date))
  // 고르지 않은 사람 중 종료 시각이 지났는데 아직 근무 중인 사람에게 '근무 종료를 눌러 주세요'
  if (!finished && outOf.size > 0) after(() => remindOthersToClockOut(jobId, date, null).then(() => null, () => null))
  revalidatePath(`/admin/jobs/${jobId}`)
  back(path, `${outOf.size}명 근무 종료로 기록했어요.${finished ? FINISHED_NOTE : ''}`)
}

export async function confirmDay(jobId: string, date: string) {
  const admin = await requireAdmin()
  if (!isDate(date) || !(await companyJob(admin, jobId))) return
  must(
    await db().from('attendance').update({ confirmed: true }).eq('job_id', jobId).eq('work_date', date).not('clock_out', 'is', null),
  )
  revalidatePath(`/admin/jobs/${jobId}`)
  back(`/admin/jobs/${jobId}?tab=att&date=${date}`, '퇴근 기록이 있는 근무를 모두 확정했습니다.')
}

/** 지급 완료로 바꾼 근무자에게 이 공고 실지급액과 함께 알림 (급여 들어왔는지 묻지 않아도 되게) */
async function tellPaid(adminId: string, jobId: string, userIds: string[]) {
  const job = userIds.length ? await getJob(jobId) : null
  if (!job) return
  // 주휴수당까지 넣은 실지급액 (정산 탭과 같은 금액)
  const rows = await withWeeklyPay(
    must(await db().from('attendance').select('*').eq('job_id', jobId).in('user_id', userIds).not('clock_out', 'is', null)) as Attendance[],
    job.company_id,
  )
  const net = new Map(userIds.map((u) => [u, settle(job, rows.filter((r) => r.user_id === u).map((r) => calcDay(job, r))).net]))
  await tellWorkers(userIds, {
    senderId: adminId,
    companyId: job.company_id,
    jobId,
    title: SIGNAL.paid,
    text: (uid) => {
      const n = net.get(uid) ?? 0
      // 조사: 금액이 있으면 '…실지급액)을', 없으면 '급여를' (정기 개선 2026-11-21 07:35 — '급여을'로 나오던 것)
      return `${job.title} 급여${n > 0 ? ` ${n.toLocaleString()}원(세금 뗀 실지급액)을` : '를'} 등록한 계좌로 보냈어요. '근무 내역'에서 명세서를 볼 수 있어요.`
    },
    url: '/me/history',
    tag: `paid-${jobId}`,
  })
}

export async function setPaid(jobId: string, userId: string, paid: boolean) {
  const admin = await requireAdmin()
  if (!isUuid(userId) || !(await companyJob(admin, jobId))) return
  // 이번에 새로 지급 완료가 되는 근무가 있을 때만 알림 (눌렀다 풀었다 해도 한 번만)
  const { count: newlyPaid } = paid
    ? await db()
        .from('attendance')
        .select('id', { count: 'exact', head: true })
        .eq('job_id', jobId)
        .eq('user_id', userId)
        .eq('paid', false)
        .not('clock_out', 'is', null)
    : { count: 0 }
  must(
    await db()
      .from('attendance')
      .update({ paid, paid_at: paid ? new Date().toISOString() : null, ...(paid ? { confirmed: true } : {}) })
      .eq('job_id', jobId)
      .eq('user_id', userId)
      .not('clock_out', 'is', null),
  )
  await audit(admin.id, paid ? 'pay.mark_paid' : 'pay.unmark_paid', userId, jobId, admin.companyId)
  if (newlyPaid) await tellPaid(admin.id, jobId, [userId])
  revalidatePath(`/admin/jobs/${jobId}`)
}

/**
 * 계약 종료 시각 이후 근무(연장) 결정. approve: 근무자가 요청했으면 확정, 아니면 인정 제안(근무자가 확인해야 확정)
 * reject: 인정하지 않음 (계약 종료 시각까지만 계산)
 */
export async function decideOvertime(attendanceId: string, decision: 'approve' | 'reject') {
  const admin = await requireAdmin()
  if (!isUuid(attendanceId) || !['approve', 'reject'].includes(decision)) return
  const { data } = await db().from('attendance').select('*, job:jobs(*)').eq('id', attendanceId).maybeSingle()
  const att = data as (Attendance & { job: Job | null }) | null
  if (!att || !att.job || att.paid || att.company_id !== admin.companyId) return
  const { afterMin } = calcDay(att.job, att)
  if (afterMin < OT_ASK_MIN) return
  const patch =
    decision === 'reject'
      ? { ot_by: 'admin', ot_status: 'rejected' }
      : att.ot_status === 'pending' && att.ot_by === 'worker'
        ? { ot_status: 'agreed' }
        : { ot_minutes: afterMin, ot_by: 'admin', ot_status: 'pending' }
  must(await db().from('attendance').update(patch).eq('id', attendanceId))
  await audit(admin.id, `overtime.${decision}`, att.user_id, `${att.work_date} ${afterMin}분`, admin.companyId)
  const msg =
    decision === 'reject'
      ? '담당자가 계약 시간 이후 근무를 인정하지 않았어요.'
      : patch.ot_status === 'agreed'
        ? '연장 근무가 확정돼 급여에 들어갔어요.'
        : '담당자가 연장 근무를 인정했어요. 맞으면 앱에서 확인해 주세요.'
  // ✏️ 정기 개선 2026-12-14 22:35: 알림을 누르면 내 근무의 연장 확인 카드로 바로 (url '/me#ot-confirm' — 예전: '/me')
  after(() => sendPush([att.user_id], { title: '⏱ 연장 근무', body: msg, url: '/me#ot-confirm', tag: `ot-${attendanceId}` }))
  revalidatePath(`/admin/jobs/${att.job_id}`)
}

/**
 * ✏️ 정기 개선 2026-12-14 18:35: 담당자가 연장을 인정했는데(ot_by admin · pending) 근무자가 아직 '맞아요, 확인'을 안 눌렀을 때
 * 그 사람에게 확인을 다시 알림 (문의함 + 휴대폰 알림 · 새로 추가). 연장 상태·금액 계산은 그대로 — 알리기만
 * 회사 확인은 위 decideOvertime과 같음 (기록·공고 모두 우리 회사) · 같은 근무는 10분에 한 번
 */
export async function remindOvertime(attendanceId: string) {
  const admin = await requireAdmin()
  if (!isUuid(attendanceId)) return
  const { data } = await db().from('attendance').select('*, job:jobs(*)').eq('id', attendanceId).maybeSingle()
  const att = data as (Attendance & { job: Job | null }) | null
  if (!att || !att.job || att.paid || att.company_id !== admin.companyId || att.job.company_id !== admin.companyId) return
  if (att.ot_status !== 'pending' || att.ot_by !== 'admin') return
  const { afterMin } = calcDay(att.job, att)
  if (afterMin < OT_ASK_MIN) return
  // 돌아갈 때 그 사람 연장 칸(#ot-사람)으로 (back()은 주소 끝에 m=을 붙여 #을 못 씀)
  const backTo = (msg: string): never => redirect(`/admin/jobs/${att.job_id}?tab=att&date=${att.work_date}&m=${encodeURIComponent(msg)}#ot-${att.user_id}`)
  if (await overLimit(`ot-remind:${att.id}`, 1, 600)) backTo('방금 알렸어요. 10분 뒤에 다시 보낼 수 있어요.')
  await tellWorkers([att.user_id], {
    senderId: admin.id,
    companyId: att.job.company_id,
    jobId: att.job_id,
    title: OT_REMIND_HEAD,
    // 둘째 줄 맨 앞 '{M/D(요일)} '로 출퇴근 탭이 그날 보낸 알림을 알아봄 (lib/signals OT_REMIND_HEAD)
    text: `${fmtDate(att.work_date)} ${att.job.title} · 담당자가 연장 ${minutesText(Math.min(att.ot_minutes ?? 0, afterMin))}을 인정했어요. 맞으면 앱의 내 근무에서 ‘맞아요, 확인’을 눌러 주세요.`,
    // ✏️ 정기 개선 2026-12-14 22:35: 내 근무의 연장 확인 카드로 바로 (예전: url: '/me')
    url: '/me#ot-confirm',
    tag: `ot-${att.id}`,
  })
  await audit(admin.id, 'overtime.remind', att.user_id, `${att.work_date} ${afterMin}분`, admin.companyId)
  revalidatePath(`/admin/jobs/${att.job_id}`)
  backTo('연장 확인을 다시 알렸어요.')
}

// ✏️ 정기 개선 2026-12-26 00:35 (새로 추가): 출퇴근 탭 줄의 '서명 안 함' 옆 '알림' — 그 사람 한 명에게만 서명 요청 (문의함 + 휴대폰 알림)
//   이 회사 공고(companyJob · 앱 서명 공고)이고 그 사람이 이 공고 서류를 아직 서명하지 않았을 때만 (이 회사 서류 · 서버에서 다시 셈)
//   같은 사람에게는 10분에 한 번 · 글은 서류 탭 '앱 알림'(nudgeWorkers 'sign')과 같은 말 · 돌아오면 그 사람 줄(#att-사람)로
// ✏️ 정기 개선 2027-01-02 17:35: back — 'worker'면 근무자 상세 화면 '서류' 칸(#worker-docs)에서 누른 것 → 그 화면으로 돌아감 (주지 않으면 예전처럼 출퇴근 탭 그 사람 줄)
//   회사 확인(companyJob · 이 회사 서류)과 10분 제한·보내는 글은 그대로 · 예전: remindSignOne(jobId: string, userId: string, date: string)
//   (출퇴근 탭처럼 세 칸만 묶으면 넷째 칸에 폼 데이터가 들어오므로 unknown으로 받고 'worker'일 때만 씀)
export async function remindSignOne(jobId: string, userId: string, date: string, back?: unknown) {
  const admin = await requireAdmin()
  if (!isUuid(jobId) || !isUuid(userId) || !isDate(date)) return
  const job = await companyJob(admin, jobId)
  if (!job || job.contract_method !== 'app') return
  // ✏️ 정기 개선 2027-01-02 17:35: back === 'worker'면 근무자 상세 서류 칸으로 · 예전: 아래 줄 그대로 (출퇴근 탭)
  const backTo = (msg: string): never =>
    back === 'worker'
      ? redirect(`/admin/workers/${userId}?m=${encodeURIComponent(msg)}#worker-docs`)
      : redirect(`/admin/jobs/${jobId}?tab=att&date=${date}&m=${encodeURIComponent(msg)}#att-${userId}`)
  const left = must(
    await db().from('signed_docs').select('id').eq('company_id', job.company_id).eq('job_id', jobId).eq('user_id', userId).eq('status', 'pending').limit(1),
  ) as { id: string }[]
  if (!left.length) backTo('서명할 서류가 없어요.')
  if (await overLimit(`sign-one:${jobId}:${userId}`, 1, 600)) backTo('방금 알렸어요. 10분 뒤에 다시 보낼 수 있어요.')
  await tellWorkers([userId], {
    senderId: admin.id,
    companyId: job.company_id,
    jobId,
    title: SIGN_NUDGE,
    text:
      job.start_date <= kstDate()
        ? `${job.title} 서류에 아직 서명하지 않았어요. 앱 '${myWorkTab(job.audience)}'에서 서명해 주세요.`
        : `${job.title} ${job.audience === 'expert' ? '시작' : '근무'} 전에 앱 '${myWorkTab(job.audience)}'에서 서류에 서명해 주세요. 서명해야 근무 시작 버튼이 열려요.`,
    url: '/me#sign-docs',
    tag: `sign-${jobId}`,
    button: 'sign',
  })
  await audit(admin.id, 'nudge.sign', userId, `${jobId} 1명`, admin.companyId)
  revalidatePath('/admin/chat')
  revalidatePath(`/admin/jobs/${jobId}`)
  // ✏️ 정기 개선 2027-01-02 17:35: 근무자 상세 화면의 '✓ 방금 알림'도 바로 보이게 (예전: 없음)
  revalidatePath(`/admin/workers/${userId}`)
  backTo('서명 알림을 보냈어요.')
}

/**
 * ✏️ 사용자 요청 2026-12-21 (급여 수정 1): 확인된 연장보다 근무가 더 길었을 때(종료 시각을 나중에 고친 경우 등)
 * '○○분으로 다시 인정' — 새로 추가. 근무자가 앱에서 '맞아요'를 누르기 전까지 급여는 예전에 확인된 연장 그대로
 * (계산 규칙은 그대로: 확인된 ot_minutes만 급여에 들어감 · 이 함수는 늘린 값을 ot_raise_minutes에 '확인 대기'로만 적음)
 * raise: 늘려 인정 제안 / cancel: 제안 거두기 · 회사 확인은 remindOvertime과 같음 (기록·공고 모두 우리 회사), 지급 끝난 근무는 안 됨
 */
export async function raiseOvertime(attendanceId: string, mode: 'raise' | 'cancel') {
  const admin = await requireAdmin()
  if (!isUuid(attendanceId) || !['raise', 'cancel'].includes(mode)) return
  const { data } = await db().from('attendance').select('*, job:jobs(*)').eq('id', attendanceId).maybeSingle()
  const att = data as (Attendance & { job: Job | null }) | null
  if (!att || !att.job || att.paid || att.company_id !== admin.companyId || att.job.company_id !== admin.companyId) return
  if (att.ot_status !== 'agreed') return
  const { afterMin, agreedOtMin } = calcDay(att.job, att)
  const backTo = (msg: string): never => redirect(`/admin/jobs/${att.job_id}?tab=att&date=${att.work_date}&m=${encodeURIComponent(msg)}#ot-${att.user_id}`)
  if (mode === 'cancel') {
    if (att.ot_raise_minutes == null) return
    must(await db().from('attendance').update({ ot_raise_minutes: null }).eq('id', attendanceId))
    await audit(admin.id, 'overtime.raise_cancel', att.user_id, `${att.work_date} ${att.ot_raise_minutes}분`, admin.companyId)
    revalidatePath(`/admin/jobs/${att.job_id}`)
    backTo(`늘린 연장을 거뒀어요. 연장은 ${minutesText(agreedOtMin)} 그대로예요.`)
  }
  // 확인된 연장보다 10분 이상 더 일했을 때만 (짧은 차이로 근무자를 다시 부르지 않음)
  if (afterMin - agreedOtMin < OT_ASK_MIN) return
  if (att.ot_raise_minutes === afterMin) backTo('이미 늘려 인정했어요. 근무자 확인을 기다려요.')
  must(await db().from('attendance').update({ ot_raise_minutes: afterMin }).eq('id', attendanceId))
  await audit(admin.id, 'overtime.raise', att.user_id, `${att.work_date} ${agreedOtMin}분→${afterMin}분`, admin.companyId)
  const body = `${fmtDate(att.work_date)} ${att.job.title} · 담당자가 연장을 ${minutesText(agreedOtMin)}에서 ${minutesText(afterMin)}으로 늘려 인정했어요. 맞으면 앱에서 확인해 주세요.`
  after(() => sendPush([att.user_id], { title: '⏱ 연장 근무', body, url: '/me#ot-confirm', tag: `ot-${attendanceId}` }))
  revalidatePath(`/admin/jobs/${att.job_id}`)
  backTo(`연장 ${minutesText(afterMin)}으로 늘려 인정했어요. 근무자가 확인하면 급여에 들어가요.`)
}

/**
 * 근무자에게 할 일 알림 (각자 문의함 + 휴대폰 알림). 받을 사람은 서버에서 다시 셈
 * sign: 서명 안 한 서류가 있는 사람 / clockin: 그날 근무인데 출근 기록 없음 / clockout: 근무 종료를 안 누름
 */
export async function nudgeWorkers(
  jobId: string,
  kind: 'sign' | 'clockin' | 'clockout' | 'account' | 'contract',
  date: string | null,
  // 대시보드 '오늘 진행 행사' 미출근 줄에서 보냈으면 대시보드에 그대로 (출근 확인만 · 정기 개선 2026-11-26 09:35)
  // (다른 곳은 인자 3개로 묶어 폼 데이터가 이 자리에 들어오므로 'dashboard' 글자일 때만)
  from?: 'dashboard' | FormData,
) {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job || !['sign', 'clockin', 'clockout', 'account', 'contract'].includes(kind)) return
  if ((kind === 'clockin' || kind === 'clockout') && (!date || !isDate(date))) return
  let to: string[] = []
  if (kind === 'contract') {
    // 종이·다른 서비스로 받는 근로계약서를 아직 안 받은 확정자
    const rows = must(
      await db().from('applications').select('user_id, contract_received_at').eq('job_id', jobId).eq('status', 'approved'),
    ) as { user_id: string; contract_received_at: string | null }[]
    to = job.contract_method === 'app' ? [] : rows.filter((r) => !r.contract_received_at).map((r) => r.user_id)
  } else if (kind === 'account') {
    // 이 행사에서 일한 사람 중 계좌가 없는 사람 (정산 탭의 '계좌 미등록'과 같은 기준)
    const atts = must(await db().from('attendance').select('user_id').eq('job_id', jobId)) as { user_id: string }[]
    const ids = [...new Set(atts.map((r) => r.user_id))]
    if (ids.length) {
      const rows = must(await db().from('users').select('id').in('id', ids).is('bank_account_enc', null)) as { id: string }[]
      to = rows.map((r) => r.id)
    }
  } else if (kind === 'sign') {
    const rows = must(await db().from('signed_docs').select('user_id').eq('job_id', jobId).eq('status', 'pending')) as { user_id: string }[]
    to = rows.map((r) => r.user_id)
  } else {
    const atts = must(await db().from('attendance').select('user_id, clock_out').eq('job_id', jobId).eq('work_date', date!)) as {
      user_id: string
      clock_out: string | null
    }[]
    if (kind === 'clockout') to = atts.filter((a) => !a.clock_out).map((a) => a.user_id)
    else {
      const came = new Set(atts.map((a) => a.user_id))
      const apps = must(await db().from('applications').select('user_id, available_dates').eq('job_id', jobId).eq('status', 'approved')) as {
        user_id: string
        available_dates: string[] | null
      }[]
      // 늦는다고 알렸거나 출근 확인을 요청한 사람은 빼고
      const told = new Set(
        (
          must(
            await db()
              .from('messages')
              .select('thread_user_id, body, created_at')
              .eq('job_id', jobId)
              .eq('from_admin', false)
              .gte('created_at', kstAt(date!, '00:00').toISOString())
              .limit(500),
          ) as { thread_user_id: string; body: string; created_at: string }[]
        )
          .filter((m) => kstDate(m.created_at) === date && ['late', 'arrive'].includes(signalOf(m.body) ?? ''))
          .map((m) => m.thread_user_id),
      )
      to = apps
        .filter((a) => (!a.available_dates || a.available_dates.includes(date!)) && !came.has(a.user_id) && !told.has(a.user_id))
        .map((a) => a.user_id)
    }
  }
  to = [...new Set(to)]
  // ✏️ 정기 개선 2026-11-28 21:36: 대시보드 '종료 안 누름' 줄에서 보낸 근무 종료 버튼도 대시보드 그 카드로 (받을 사람·회사 확인은 위와 같음)
  const toDash = from === 'dashboard' && (kind === 'clockin' || kind === 'clockout')
  // ✏️ 정기 개선 2026-12-03 01:36: 정산 화면 '지금 정산할 일'의 '계좌 미등록 n명 · 요청'에서 보냈으면 정산 화면으로 (받을 사람·회사 확인은 위와 같음)
  const toReports = kind === 'account' && from instanceof FormData && from.get('from') === 'reports'
  const backTo =
    toDash
      ? '/admin?from=today'
      : toReports
        ? '/admin/reports?from=settle'
        : kind === 'sign' || kind === 'contract'
        ? `/admin/jobs/${jobId}?tab=docs`
        : kind === 'account'
          ? `/admin/jobs/${jobId}?tab=pay`
          : `/admin/jobs/${jobId}?tab=att&date=${date}`
  // 대시보드에서 보냈으면 그 행사 카드로 돌아옴 (위로 튀지 않게)
  const hash = toDash ? `#today-${jobId}` : ''
  if (!to.length) redirect(`${backTo}&m=${encodeURIComponent('알릴 사람이 없어요.')}${hash}`)
  const [title, text] = {
    // 근무가 이미 시작됐거나 끝난 공고면 '근무 전에'가 아니라 '아직 서명 안 함'으로 (대시보드 '일했는데 서명 안 함'에서 보내는 알림 — 정기 개선 2026-11-23 14:35)
    sign: [
      SIGN_NUDGE,
      job.start_date <= kstDate()
        ? `${job.title} 서류에 아직 서명하지 않았어요. 앱 '${myWorkTab(job.audience)}'에서 서명해 주세요.`
        : `${job.title} ${job.audience === 'expert' ? '시작' : '근무'} 전에 앱 '${myWorkTab(job.audience)}'에서 서류에 서명해 주세요. 서명해야 근무 시작 버튼이 열려요.`,
    ],
    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간으로 (예전: hhmm(job.start_time))
    clockin: ['⏰ 출근 확인', `${job.title} · 근무 시작 시각(${hhmm(jobDay(job, kstDate()).start_time)})이 지났어요. 현장에 도착했으면 앱에서 '근무 시작'을 눌러 주세요.`],
    clockout: ['🏁 근무 종료 확인', `${job.title} · 일이 끝났으면 앱에서 '근무 종료'를 눌러 주세요. 계약 시간 이후는 서로 확인한 뒤에만 급여에 들어가요.`],
    account: [SIGNAL.account, `${job.title} 급여를 보내 드리려면 계좌가 필요해요. 앱 '내 정보'에서 은행·계좌번호·예금주를 등록해 주세요.`],
    contract: [
      `📝 ${contractNameOf(job.audience)} 작성 안내`,
      job.contract_method === 'paper'
        ? `${job.title} ${contractNameOf(job.audience)}는 종이로 작성해요. ${job.audience === 'expert' ? '시작' : '근무 시작'} 전에 현장 담당자에게 받아 서명해 주세요.`
        : `${job.title} ${contractNameOf(job.audience)}는 전자계약(모두싸인 등)으로 받아요. ${job.contract_url ? `아래 링크에서 서명해 주세요.\n${job.contract_url}` : '문자·카카오톡으로 온 서명 링크를 확인해 서명해 주세요.'}`,
    ],
  }[kind]
  // 문의 채팅에 바로 가기 버튼도 (출근·종료는 채팅 안에서 바로 누르는 근무 버튼) · 휴대폰 알림을 누르면 그 버튼이 있는 곳으로
  const BTN = { sign: 'sign', clockin: 'clock-in', clockout: 'clock-out', account: 'account', contract: null }[kind]
  const URL_OF = { sign: '/me#sign-docs', clockin: '/me#clock', clockout: '/me#clock', account: '/me/profile#bank_account', contract: '/me' }[kind]
  must(
    await db()
      .from('messages')
      .insert(
        to.map((uid) => ({ thread_user_id: uid, sender_id: admin.id, from_admin: true, company_id: job.company_id, job_id: jobId, body: `${title}\n${text}${BTN ? `\n${buttonToken(BTN)}` : ''}` })),
      ),
  )
  await audit(admin.id, `nudge.${kind}`, null, `${jobId} ${date ?? ''} ${to.length}명`, admin.companyId)
  after(() => sendPush(to, { title, body: text, url: URL_OF, tag: `${kind}-${jobId}` }))
  revalidatePath('/admin/chat')
  if (toReports) revalidatePath('/admin/reports') // ✏️ 2026-12-03 01:36
  redirect(`${backTo}&m=${encodeURIComponent(`${to.length}명에게 앱 알림을 보냈어요.`)}${hash}`)
}

/**
 * 근무자 화면에서 한 사람에게 계좌 등록 요청 (앱 문의함 + 휴대폰 알림 · 누르면 계좌번호 칸으로).
 * 우리 회사에 지원한 사람에게만 (정산 탭의 '계좌 등록 요청'과 같은 문구)
 */
export async function requestAccount(userId: string) {
  const admin = await requireAdmin()
  if (!isUuid(userId) || !(await workerInCompany(admin.companyId, userId))) return
  const back = `/admin/workers/${userId}`
  const u = must(await db().from('users').select('id, bank_account_enc').eq('id', userId).maybeSingle()) as {
    id: string
    bank_account_enc: string | null
  } | null
  if (!u) return
  if (u.bank_account_enc) redirect(`${back}?m=${encodeURIComponent('이미 계좌가 등록돼 있어요.')}`)
  if (await overLimit(`account-ask:${admin.id}`, 60, 3600)) redirect(`${back}?m=${encodeURIComponent('요청을 너무 자주 보냈어요. 잠시 뒤에 다시 보내 주세요.')}`)
  const text = `급여를 보내 드리려면 계좌가 필요해요. 앱 '내 정보'에서 은행·계좌번호·예금주를 등록해 주세요.`
  must(
    await db()
      .from('messages')
      .insert({ thread_user_id: userId, sender_id: admin.id, from_admin: true, company_id: admin.companyId, job_id: null, body: `${SIGNAL.account}\n${text}` }),
  )
  await audit(admin.id, 'nudge.account', userId, '1명', admin.companyId)
  after(() => sendPush([userId], { title: SIGNAL.account, body: text, url: '/me/profile#bank_account', tag: `account-${userId}` }))
  revalidatePath('/admin/chat')
  redirect(`${back}?m=${encodeURIComponent('계좌 등록 요청을 보냈어요.')}`)
}

/**
 * 은행 앱으로 이체할 목록 (미지급 근무자의 은행·계좌·예금주·실지급액). 화면에는 계좌를 가려 두고,
 * 누를 때만 서버에서 꺼내 복사하며 기록을 남김
 */
export async function transferList(jobId: string): Promise<{ ok?: string; error?: string; n?: number; locked?: boolean }> {
  const admin = await requireAdmin()
  const job = await companyJob(admin, jobId)
  if (!job) return { error: '공고를 찾을 수 없습니다.' }
  // 보안: 계좌번호 전체 → 명단 잠금(비밀번호 한 번 더)을 푼 10분 안에만 (화면은 정산 탭 잠금 화면으로 · 보안 점검 2026-11-25)
  if (!(await rosterUnlockedFor(admin.id))) return { error: '계좌번호가 있어 비밀번호를 한 번 더 확인해요.', locked: true }
  if (await overLimit(`export:${admin.id}`, 30, 3600)) return { error: '내려받기가 너무 잦아요. 한 시간 뒤에 다시 시도해 주세요.' }
  // 이체 금액도 주휴수당까지 (정산 탭과 같은 금액)
  const rows = await withWeeklyPay(
    must(await db().from('attendance').select('*').eq('job_id', jobId).eq('paid', false).not('clock_out', 'is', null)) as Attendance[],
    job.company_id,
  )
  const ids = [...new Set(rows.map((r) => r.user_id))]
  if (!ids.length) return { error: '지급할 근무가 없어요.' }
  const users = must(await db().from('users').select('id, name, bank_name, bank_account_enc, account_holder').in('id', ids)) as {
    id: string
    name: string
    bank_name: string | null
    bank_account_enc: string | null
    account_holder: string | null
  }[]
  const lines = users
    .map((u) => {
      const net = settle(job, rows.filter((r) => r.user_id === u.id).map((r) => calcDay(job, r))).net
      const acc = decrypt(u.bank_account_enc)
      // 칸(탭)·줄을 바꾸는 글자나 엑셀 수식으로 이체 목록을 조작하지 못하게 한 줄 글자로
      const cell = (v: string) => oneLine(v).replace(/^[=+\-@]/, "'$&")
      return { u, net, line: [cell(u.bank_name ?? '은행 미등록'), cell(acc ?? '계좌 미등록'), cell(u.account_holder || u.name), String(net)].join('\t') }
    })
    .filter((x) => x.net > 0)
    .sort((a, b) => a.u.name.localeCompare(b.u.name, 'ko'))
  if (!lines.length) return { error: '지급할 금액이 없어요.' }
  await audit(admin.id, 'pay.transfer_list', null, `${jobId} ${lines.length}명`, admin.companyId)
  return { ok: ['은행\t계좌번호\t예금주\t금액', ...lines.map((x) => x.line)].join('\n'), n: lines.length }
}

/** 입금을 마친 뒤 한 번에: 이 공고의 퇴근까지 기록된 미지급 근무를 모두 지급 완료로 */
// ✏️ 사용자 요청 2026-12-02: 정산 화면 '지금 정산할 일'에서도 누름 (form의 from=reports면 정산 화면으로 돌아감 · 그 밖엔 예전처럼 공고 정산 탭 · 권한·회사 확인·바꾸는 내용은 그대로)
export async function setAllPaid(jobId: string, form?: FormData) {
  const fromReports = form instanceof FormData && form.get('from') === 'reports'
  const admin = await requireAdmin()
  if (!(await companyJob(admin, jobId))) return
  const unpaid = must(
    await db().from('attendance').select('user_id').eq('job_id', jobId).eq('paid', false).not('clock_out', 'is', null),
  ) as { user_id: string }[]
  must(
    await db()
      .from('attendance')
      .update({ paid: true, paid_at: new Date().toISOString(), confirmed: true })
      .eq('job_id', jobId)
      .eq('paid', false)
      .not('clock_out', 'is', null),
  )
  await audit(admin.id, 'pay.mark_paid_all', null, jobId, admin.companyId)
  const paidTo = [...new Set(unpaid.map((r) => r.user_id))]
  await tellPaid(admin.id, jobId, paidTo)
  revalidatePath(`/admin/jobs/${jobId}`)
  if (fromReports) revalidatePath('/admin/reports') // ✏️ 2026-12-02
  if (paidTo.length) back(fromReports ? '/admin/reports' : `/admin/jobs/${jobId}?tab=pay`, `${paidTo.length}명을 지급 완료로 바꾸고 알렸어요.`)
}

/**
 * 정산 탭에서 고른 사람만 한 번에 지급 완료 + 급여 알림 (나눠서 보낼 때 · 사용자 요청 2026-11-08 "반복적인 일은 한 번에").
 * 이 회사 공고인지 확인하고, 그 공고의 퇴근까지 끝난 근무만 바꿈
 */
export async function setPaidSelected(jobId: string, form: FormData) {
  const admin = await requireAdmin()
  if (!(await companyJob(admin, jobId))) return
  const path = `/admin/jobs/${jobId}?tab=pay`
  const ids = [...new Set(form.getAll('pay').map(String).filter(isUuid))].slice(0, 300)
  if (!ids.length) back(path, '지급 완료로 바꿀 사람을 골라 주세요.')
  const unpaid = must(
    await db().from('attendance').select('user_id').eq('job_id', jobId).in('user_id', ids).eq('paid', false).not('clock_out', 'is', null),
  ) as { user_id: string }[]
  const paidTo = [...new Set(unpaid.map((r) => r.user_id))].filter((u) => ids.includes(u))
  if (!paidTo.length) back(path, '이미 지급 완료예요.')
  must(
    await db()
      .from('attendance')
      .update({ paid: true, paid_at: new Date().toISOString(), confirmed: true })
      .eq('job_id', jobId)
      .in('user_id', paidTo)
      .eq('paid', false)
      .not('clock_out', 'is', null),
  )
  await audit(admin.id, 'pay.mark_paid_selected', null, `${jobId} ${paidTo.length}명`, admin.companyId)
  await tellPaid(admin.id, jobId, paidTo)
  revalidatePath(`/admin/jobs/${jobId}`)
  back(path, `${paidTo.length}명을 지급 완료로 바꾸고 알렸어요.`)
}

// ───────────── 서류 ─────────────

export async function voidDoc(docId: string) {
  const admin = await requireAdmin()
  const doc = await companyRow<{ id: string; job_id: string; user_id: string; status: string; company_id: string }>(admin, 'signed_docs', docId, 'id, job_id, user_id, status')
  if (!doc) return
  if (doc.status === 'pending') must(await db().from('signed_docs').delete().eq('id', docId))
  else must(await db().from('signed_docs').update({ status: 'void' }).eq('id', docId))
  await audit(admin.id, 'doc.void', doc.user_id, docId, admin.companyId)
  revalidatePath(`/admin/jobs/${doc.job_id}`)
}

/** 종이·다른 서비스(모두싸인 등)로 받은 근로계약서를 받았다고 표시하거나 취소 */
export async function setContractReceived(appId: string, received: boolean) {
  const admin = await requireAdmin()
  const app = await companyRow<{ id: string; job_id: string; user_id: string; company_id: string }>(admin, 'applications', appId, 'id, job_id, user_id')
  if (!app) return
  must(await db().from('applications').update({ contract_received_at: received ? new Date().toISOString() : null }).eq('id', appId))
  await audit(admin.id, received ? 'contract.received' : 'contract.unreceived', app.user_id, app.job_id, admin.companyId)
  revalidatePath(`/admin/jobs/${app.job_id}`)
}

/**
 * 종이·다른 서비스로 받은 계약서: 고른 사람을 한 번에 '받음'으로 (사용자 요청 2026-11-08 "반복적인 일은 한 번에").
 * 이 회사 공고의 확정자 중 아직 안 받은 사람만
 */
export async function setContractReceivedSelected(jobId: string, form: FormData) {
  const admin = await requireAdmin()
  if (!(await companyJob(admin, jobId))) return
  const path = `/admin/jobs/${jobId}?tab=docs`
  const ids = [...new Set(form.getAll('rcv').map(String).filter(isUuid))].slice(0, 300)
  if (!ids.length) back(path, '받음으로 표시할 사람을 골라 주세요.')
  const apps = (
    must(
      await db()
        .from('applications')
        .select('id, user_id, job_id, company_id, status, contract_received_at')
        .in('id', ids)
        .eq('job_id', jobId)
        .eq('company_id', admin.companyId)
        .eq('status', 'approved')
        .is('contract_received_at', null),
    ) as { id: string; user_id: string; job_id: string; company_id: string; status: string; contract_received_at: string | null }[]
  ).filter((a) => a.job_id === jobId && a.company_id === admin.companyId && a.status === 'approved' && !a.contract_received_at && ids.includes(a.id))
  if (!apps.length) back(path, '이미 받음으로 표시돼 있어요.')
  must(
    await db()
      .from('applications')
      .update({ contract_received_at: new Date().toISOString() })
      .in('id', apps.map((a) => a.id))
      .is('contract_received_at', null),
  )
  await audit(admin.id, 'contract.received_selected', null, `${jobId} ${apps.length}명`, admin.companyId)
  revalidatePath(`/admin/jobs/${jobId}`)
  back(path, `${apps.length}명을 받음으로 표시했어요.`)
}

/** 무효 처리 후 같은 서식으로 다시 서명 요청 */
export async function rerequestDoc(docId: string) {
  const admin = await requireAdmin()
  const doc = await companyRow<SignedDoc>(admin, 'signed_docs', docId)
  if (!doc || doc.status !== 'signed') return
  must(await db().from('signed_docs').update({ status: 'void' }).eq('id', docId))
  must(
    await db()
      .from('signed_docs')
      .insert({ company_id: doc.company_id, job_id: doc.job_id, user_id: doc.user_id, template_id: doc.template_id, kind: doc.kind, title: doc.title }),
  )
  await audit(admin.id, 'doc.rerequest', doc.user_id, docId, admin.companyId)
  revalidatePath(`/admin/jobs/${doc.job_id}`)
}

/**
 * 서류 탭 '서명한 뒤 일정이 바뀐 서류 n건' → 한 번에 재서명 요청 (하나씩 누르는 '재서명'과 같은 일을 여러 건에)
 * 우리 회사 · 이 공고 · 서명 완료 서류만 · 끝나면 서류 탭 '서명 안 한 n명'(#unsigned)으로 돌아가 앱 알림 버튼이 번쩍 (정기 개선 2026-11-22 10:35)
 */
export async function rerequestDocs(jobId: string, docIds: string[]) {
  const admin = await requireAdmin()
  if (!isUuid(jobId)) return
  const ids = [...new Set(docIds.filter((id) => isUuid(id)))].slice(0, 500)
  if (!ids.length) return
  const rows = must(
    await db().from('signed_docs').select('*').eq('company_id', admin.companyId).eq('job_id', jobId).eq('status', 'signed').in('id', ids),
  ) as SignedDoc[]
  const docs = rows.filter((d) => d.company_id === admin.companyId && d.job_id === jobId && d.status === 'signed' && ids.includes(d.id))
  if (docs.length) {
    must(await db().from('signed_docs').update({ status: 'void' }).eq('company_id', admin.companyId).in('id', docs.map((d) => d.id)))
    must(
      await db()
        .from('signed_docs')
        .insert(docs.map((d) => ({ company_id: d.company_id, job_id: d.job_id, user_id: d.user_id, template_id: d.template_id, kind: d.kind, title: d.title, status: 'pending' }))),
    )
    await Promise.all(docs.map((d) => audit(admin.id, 'doc.rerequest', d.user_id, d.id, admin.companyId)))
  }
  revalidatePath(`/admin/jobs/${jobId}`)
  const people = new Set(docs.map((d) => d.user_id)).size
  redirect(
    `/admin/jobs/${jobId}?tab=docs&m=${encodeURIComponent(docs.length ? `${people}명에게 다시 서명을 받을 서류를 만들었어요 · 아래 '앱 알림'으로 알려 주세요` : '다시 요청할 서류가 없어요')}#unsigned`,
  )
}

export async function saveTemplate(id: string | null, _: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  const title = str(form, 'title', 100)
  const body = str(form, 'body', 20_000).replace(/\r\n?/g, '\n')
  if (!title || !body) return { error: '제목과 내용을 입력해 주세요.' }
  const kind = (['contract', 'service', 'pledge', 'consent', 'other'] as const).find((k) => k === str(form, 'kind')) ?? 'other'
  const row = { title, body, kind, is_default: bool(form, 'is_default'), active: !bool(form, 'inactive') }
  if (id && isUuid(id)) {
    if (!(await companyRow(admin, 'doc_templates', id, 'id'))) return { error: '서식을 찾을 수 없습니다.' }
    must(await db().from('doc_templates').update(row).eq('id', id).eq('company_id', admin.companyId))
  } else {
    const created = must(await db().from('doc_templates').insert({ ...row, company_id: admin.companyId }).select('id').single()) as { id: string }
    id = created.id
  }
  revalidatePath('/admin/docs')
  // ✏️ 정기 개선 2026-12-09 14:35: 공고 서류 탭의 '고치기'로 왔으면 그 공고 서류 탭으로 돌아감 (이 회사 공고일 때만 · 아니면 예전처럼 서식 화면) · 새로 추가
  const backJob = str(form, 'job', 40)
  if (backJob && isUuid(backJob) && (await companyRow(admin, 'jobs', backJob, 'id, company_id'))) {
    redirect(`/admin/jobs/${backJob}?tab=docs&m=${encodeURIComponent('서식을 고쳤어요. 서명 기다리는 서류와 앞으로 보내는 서류에 들어가요.')}`)
  }
  redirect(`/admin/docs/${id}?m=${encodeURIComponent('저장했습니다. 이미 서명된 서류는 서명 당시 내용 그대로 보관됩니다.')}`)
}

export async function restoreDefaultTemplates() {
  const admin = await requireAdmin()
  const existing = must(await db().from('doc_templates').select('title').eq('company_id', admin.companyId)) as { title: string }[]
  const titles = new Set(existing.map((t) => t.title))
  const missing = DEFAULT_TEMPLATES.filter((t) => !titles.has(t.title))
  if (missing.length) must(await db().from('doc_templates').insert(missing.map((t) => ({ ...t, company_id: admin.companyId }))))
  revalidatePath('/admin/docs')
  back('/admin/docs?tab=tpl', missing.length ? `기본 서식 ${missing.length}개를 추가했습니다.` : '기본 서식이 이미 모두 있습니다.')
}

/**
 * 공고 쓰기·고치기 화면에서 바로: 빠진 기본 서식 불러오기 (정기 개선 2026-11-25 10:35)
 * · 위 restoreDefaultTemplates와 같은 일(이름이 같은 서식은 건너뜀)이지만 서류 화면으로 옮기지 않고 새로 생긴 서식을 돌려줌
 *   → 처음 쓰는 회사가 공고를 쓰다가 서류 메뉴로 나가 쓰던 내용을 잃지 않게
 * · 지금 회사(admin.companyId) 서식만 만들고 돌려줌
 */
export async function restoreDefaultTemplatesHere(): Promise<{ added: { id: string; title: string; kind: string; is_default: boolean }[] }> {
  const admin = await requireAdmin()
  const existing = must(await db().from('doc_templates').select('title').eq('company_id', admin.companyId)) as { title: string }[]
  const titles = new Set(existing.map((t) => t.title))
  const missing = DEFAULT_TEMPLATES.filter((t) => !titles.has(t.title))
  if (!missing.length) return { added: [] }
  const added = must(
    await db()
      .from('doc_templates')
      .insert(missing.map((t) => ({ ...t, company_id: admin.companyId })))
      .select('id, title, kind, is_default'),
  ) as { id: string; title: string; kind: string; is_default: boolean }[]
  revalidatePath('/admin/docs')
  return { added }
}

/**
 * 공고 쓰기·고치기 화면에서 바로: 내가 맡은 다른 회사의 계약서 서식을 지금 회사로 가져오기 (정기 개선 2026-11-25 12:35)
 * · 아래 copyTemplate과 같은 확인(내가 대표·관리자로 속한 다른 회사 서식만 · 최고 관리자 권한으로만 보이는 회사는 안 됨 ·
 *   같은 이름이면 '(회사에서)' · 새 공고 기본 체크는 끔 · 기록)이지만 서식 화면으로 옮기지 않고 새 서식을 돌려줌 (쓰던 공고 그대로)
 * · 글에 원래 회사 이름이 그대로 있으면 named: true (화면에서 고치라고 알려 줌)
 */
export async function copyTemplateHere(
  id: string,
): Promise<{ added?: { id: string; title: string; kind: string; is_default: boolean }; from?: string; named?: boolean; error?: string }> {
  const admin = await requireAdmin()
  if (!isUuid(id)) return { error: '가져올 서식을 찾을 수 없어요.' }
  const { data } = await db().from('doc_templates').select('company_id, title, kind, body, active').eq('id', id).maybeSingle()
  const src = data as { company_id: string; title: string; kind: string; body: string; active: boolean } | null
  const from = src && src.company_id !== admin.companyId ? admin.companies.find((c) => c.id === src.company_id && c.role !== 'super') : undefined
  if (!src || !from || !src.active) return { error: '가져올 서식을 찾을 수 없어요.' }
  const mine = must(await db().from('doc_templates').select('title').eq('company_id', admin.companyId)) as { title: string }[]
  const title = (mine.some((t) => t.title === src.title) ? `${src.title} (${from.name}에서)` : src.title).slice(0, 100)
  const added = must(
    await db()
      .from('doc_templates')
      .insert({ company_id: admin.companyId, title, kind: src.kind, body: src.body, is_default: false, active: true })
      .select('id, title, kind, is_default')
      .single(),
  ) as { id: string; title: string; kind: string; is_default: boolean }
  await audit(admin.id, 'template.copy', null, `${from.name} → ${admin.companyName} · ${title}`, admin.companyId)
  revalidatePath('/admin/docs')
  return { added, from: from.name, named: from.name.length >= 2 && src.body.includes(from.name) }
}

/**
 * 내가 맡은 다른 회사의 서식을 지금 회사로 복사 (정기 개선 2026-11-24 09:35)
 * · 가져오는 서식은 내가 관리자(대표·관리자)로 속한 다른 회사 것만 — 최고 관리자라도 속하지 않은 회사 것은 없는 것처럼
 * · 원래 서식은 그대로 · 같은 이름이 있으면 '(회사 이름에서)'를 붙임 · 새 공고 기본 체크는 끔 (복사만으로 공고에 붙지 않게)
 * · 글에 원래 회사 이름이 그대로 적혀 있으면 고치라고 알려 줌 (서류에는 보통 {{회사명}} 자리채움을 씀)
 */
export async function copyTemplate(form: FormData) {
  const admin = await requireAdmin()
  const id = str(form, 'id', 40)
  const fail = () => back('/admin/docs?tab=tpl', '가져올 서식을 찾을 수 없어요.')
  if (!isUuid(id)) fail()
  const { data } = await db().from('doc_templates').select('company_id, title, kind, body').eq('id', id).maybeSingle()
  const src = data as { company_id: string; title: string; kind: string; body: string } | null
  const from = src && src.company_id !== admin.companyId ? admin.companies.find((c) => c.id === src.company_id && c.role !== 'super') : undefined
  if (!src || !from) return fail()
  const mine = must(await db().from('doc_templates').select('title').eq('company_id', admin.companyId)) as { title: string }[]
  const title = (mine.some((t) => t.title === src.title) ? `${src.title} (${from.name}에서)` : src.title).slice(0, 100)
  const created = must(
    await db()
      .from('doc_templates')
      .insert({ company_id: admin.companyId, title, kind: src.kind, body: src.body, is_default: false, active: true })
      .select('id')
      .single(),
  ) as { id: string }
  await audit(admin.id, 'template.copy', null, `${from.name} → ${admin.companyName} · ${title}`, admin.companyId)
  revalidatePath('/admin/docs')
  const named = from.name.length >= 2 && src.body.includes(from.name)
  redirect(
    `/admin/docs/${created.id}?m=${encodeURIComponent(named ? `${from.name}에서 가져왔어요 · 글에 '${from.name}' 이름이 그대로 있어요. 고쳐 주세요` : `${from.name}에서 가져왔어요 · 원래 서식은 그대로예요`)}`,
  )
}

// ───────────── 근무자 ─────────────

/**
 * 이 회사와 실제로 일하는(확정됐거나 출퇴근 기록이 있는) 근무자 계정인지.
 * 주민번호 보기·비밀번호 초기화처럼 민감한 일은 '지원만 한' 사람이나 관리자·최고 관리자 계정에는 못 하게
 */
async function workingWorker(companyId: string, userId: string, adminToo = false): Promise<{ role: string; is_super: boolean; member_type: string | null } | null> {
  if (!isUuid(userId)) return null
  const [{ data: u }, { count: apps }, { count: atts }, { count: member }] = await Promise.all([
    db().from('users').select('role, is_super, member_type').eq('id', userId).maybeSingle(),
    db().from('applications').select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('user_id', userId).eq('status', 'approved'),
    db().from('attendance').select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('user_id', userId),
    db().from('company_members').select('user_id', { count: 'exact', head: true }).eq('company_id', companyId).eq('user_id', userId),
  ])
  const user = u as { role: string; is_super: boolean; member_type: string | null } | null
  // 관리자 계정은 기본으로 안 됨 (비밀번호 초기화 등으로 다른 회사 관리자 계정을 가로채지 못하게).
  // adminToo(주민번호 신고용 열람만): 우리 회사에서 근무자로 일한 다른 회사 관리자 계정까지 — 이 회사 동료 관리자·운영자 계정은 안 됨
  if (!user || user.is_super || ((apps ?? 0) === 0 && (atts ?? 0) === 0)) return null
  if (user.role !== 'worker' && !(adminToo && user.role === 'admin' && (member ?? 0) === 0)) return null
  return user
}

export async function revealRrn(userId: string, _: FormState): Promise<FormState> {
  const admin = await requireAdmin()
  // 근무자 명단 잠금을 푼 관리자만 (명단 화면을 거치지 않은 요청도 막음)
  if (!(await rosterUnlockedFor(admin.id))) return { error: '근무자 명단 잠금이 풀려 있지 않아요. 근무자 화면에서 비밀번호를 넣어 주세요.' }
  // 주민번호는 신고용: 이 회사에서 출퇴근 기록이 있는 근무자만 (지원만 했거나 관리자 계정이면 안 됨)
  const { count: worked } = await db().from('attendance').select('id', { count: 'exact', head: true }).eq('company_id', admin.companyId).eq('user_id', userId)
  if (!(await workingWorker(admin.companyId, userId, true)) || !worked) return { error: '이 회사에서 근무한 기록이 있는 근무자만 볼 수 있어요.' }
  // 관리자 계정이 털려도 주민번호를 한꺼번에 빼 가지 못하게 열람 횟수 제한
  if (await overLimit(`rrn-view:${admin.id}`, 30, 3600)) return { error: '주민등록번호 열람이 너무 잦아요. 한 시간 뒤에 다시 시도해 주세요.' }
  const { data } = await db().from('users').select('rrn_enc').eq('id', userId).maybeSingle()
  const rrn = decrypt(data?.rrn_enc)
  if (!rrn) return { error: '등록된 주민등록번호가 없습니다.' }
  await audit(admin.id, 'rrn.view', userId, '관리자 화면 열람', admin.companyId)
  return { ok: formatRrn(rrn) }
}

/** 전체 보기로 볼 수 있는 근무자 정보 (주민번호는 revealRrn) */
export type RevealField = 'phone' | 'address' | 'account' | 'emergency'
const REVEAL_LABEL: Record<RevealField, string> = { phone: '휴대폰 번호', address: '주소', account: '계좌', emergency: '비상연락처' }

/**
 * 보안: 근무자 상세의 휴대폰·주소·계좌·비상연락처는 가려 두고, '전체 보기'를 눌렀을 때만 보여 주며 누가 언제 봤는지 기록.
 * 명단 잠금을 푼 관리자만 · 주소·계좌·비상연락처는 이 회사에 지원한 근무자만 (휴대폰은 확인된 회사면 회원 누구나) · 열람 횟수 제한
 */
export async function revealWorkerField(userId: string, field: RevealField): Promise<{ ok?: string; error?: string }> {
  const admin = await requireAdmin()
  if (!isUuid(userId) || !(field in REVEAL_LABEL)) return { error: '잘못된 요청입니다.' }
  if (!(await rosterUnlockedFor(admin.id))) return { error: '근무자 명단 잠금이 풀려 있지 않아요. 근무자 화면에서 비밀번호를 넣어 주세요.' }
  const related = await workerInCompany(admin.companyId, userId)
  if (field === 'phone' ? !related && !admin.companyVerified : !related) return { error: '이 회사에 지원한 근무자만 볼 수 있어요.' }
  if (await overLimit(`contact-view:${admin.id}`, 120, 3600)) return { error: '열람이 너무 잦아요. 한 시간 뒤에 다시 시도해 주세요.' }
  const { data } = await db().from('users').select('name, phone, address, bank_name, bank_account_enc, account_holder, emergency_phone').eq('id', userId).maybeSingle()
  const u = data as { name: string; phone: string; address: string | null; bank_name: string | null; bank_account_enc: string | null; account_holder: string | null; emergency_phone: string | null } | null
  if (!u) return { error: '근무자를 찾을 수 없어요.' }
  let value: string | null = null
  if (field === 'phone') value = phoneFmt(u.phone)
  else if (field === 'address') value = u.address
  else if (field === 'emergency') value = u.emergency_phone ? phoneFmt(u.emergency_phone) : null
  else {
    const acc = decrypt(u.bank_account_enc)
    value = acc ? `${u.bank_name ?? ''} ${acc} (예금주 ${u.account_holder ?? u.name})`.trim() : null
  }
  if (!value) return { error: `등록된 ${REVEAL_LABEL[field]}가 없어요.` }
  await audit(admin.id, `${field}.view`, userId, `관리자 화면 열람 · ${REVEAL_LABEL[field]}`, admin.companyId)
  return { ok: value }
}

export async function resetPin(userId: string, _: FormState): Promise<FormState> {
  const admin = await requireAdmin()
  // 계정 가로채기 막기: 확인된 회사만, 이 회사에 확정됐거나 일한 '근무자' 계정만 (관리자·최고 관리자 계정은 최고 관리자만)
  if (!admin.isSuper) {
    if (!admin.companyVerified) return { error: '회사 확인을 마치면 비밀번호를 초기화할 수 있어요.' }
    if (!(await workingWorker(admin.companyId, userId))) return { error: '이 회사에 확정됐거나 근무한 근무자만 초기화할 수 있어요.' }
  } else if (userId === admin.id) {
    return { error: '내 비밀번호는 내 정보에서 바꿔 주세요.' }
  }
  const { data } = await db().from('users').select('session_version').eq('id', userId).maybeSingle()
  if (!data) return { error: '근무자를 찾을 수 없습니다.' }
  // 임시 비밀번호도 추측하기 쉬운 번호는 피함
  let temp = String(randomInt(0, 1_000_000)).padStart(6, '0')
  while (weakPin(temp)) temp = String(randomInt(0, 1_000_000)).padStart(6, '0')
  must(
    await db()
      .from('users')
      .update({ pin_hash: await hashPin(temp), session_version: data.session_version + 1, failed_logins: 0, locked_until: null })
      .eq('id', userId),
  )
  await audit(admin.id, 'pin.reset', userId, null, admin.companyId)
  return { ok: temp }
}

/**
 * 근무자 정보 고치기 (이 회사에 지원한 근무자만). 근무자 계정은 모든 회사 공용이라
 * · 관리자 체크 = 이 회사의 관리자로 추가/해제 (다른 회사 소속은 그대로)
 * · 메모 = 이 회사에만 보이는 메모
 * · 계정 정지는 모든 회사에 영향을 주므로 최고 관리자만
 */
export async function updateWorker(userId: string, _: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  if (!(await workerInCompany(admin.companyId, userId))) return { error: '이 회사에 지원한 근무자가 아닙니다.' }
  const name = line(form, 'name', 30)
  const { data: cur } = await db().from('users').select('role, active, is_super, name, phone, session_version').eq('id', userId).maybeSingle()
  if (!cur) return { error: '근무자를 찾을 수 없습니다.' }
  // 휴대폰 칸은 최고 관리자에게만 보냄 (다른 관리자 화면에는 가린 번호만) → 칸이 없으면 지금 번호 그대로
  const phoneIn = form.has('phone') ? str(form, 'phone') : null
  const phone = phoneIn === null ? cur.phone : normalizePhone(phoneIn)
  if (name.length < 2 || !phone) return { error: '이름과 휴대폰 번호를 확인해 주세요.' }
  const { data: dup } = await db().from('users').select('id').eq('phone', phone).neq('id', userId).maybeSingle()
  if (dup) return { error: '다른 계정이 쓰는 휴대폰 번호입니다.' }
  const makeAdmin = str(form, 'role') === 'admin'
  if (userId === admin.id && !makeAdmin) return { error: '자기 자신의 관리자 권한은 해제할 수 없습니다.' }
  if (cur.is_super && !makeAdmin) return { error: '최고 관리자의 관리자 권한은 해제할 수 없습니다.' }
  // 계정은 모든 회사 공용: 최고 관리자가 아니면 관리자·최고 관리자 계정은 못 고치고, 로그인 번호(휴대폰)는 바꿀 수 없음
  if (!admin.isSuper) {
    const nameChanged = name !== oneLine(cur.name ?? '')
    if ((cur.is_super || cur.role === 'admin') && userId !== admin.id) {
      if (nameChanged || phone !== cur.phone) return { error: '관리자 계정의 이름·번호는 최고 관리자만 바꿀 수 있어요.' }
    }
    if (phone !== cur.phone) return { error: '휴대폰 번호(로그인 번호)는 본인이 내 정보에서 바꾸거나 최고 관리자에게 요청해 주세요.' }
    if (nameChanged && !admin.companyVerified) return { error: '회사 확인을 마치면 이름을 고칠 수 있어요.' }
  }
  // 이 회사 관리자 추가·해제: 최고 관리자나 확인된 회사의 대표 관리자만 (일반 관리자는 그대로 둠)
  const canGrant = admin.isSuper || (admin.companyVerified && admin.companies.find((c) => c.id === admin.companyId)?.role === 'owner')
  const { data: curMember } = await db().from('company_members').select('role').eq('company_id', admin.companyId).eq('user_id', userId).maybeSingle()
  if (!canGrant && makeAdmin !== !!curMember) return { error: '관리자 추가·해제는 대표 관리자만 할 수 있어요.' }
  if (!canGrant) {
    // 권한 변경 없음
  } else if (makeAdmin) {
    if (!curMember) must(await db().from('company_members').insert({ company_id: admin.companyId, user_id: userId, role: 'admin' }))
  } else if (curMember) {
    must(await db().from('company_members').delete().eq('company_id', admin.companyId).eq('user_id', userId))
  }
  const { count: left } = await db().from('company_members').select('user_id', { count: 'exact', head: true }).eq('user_id', userId)
  const role = makeAdmin || (left ?? 0) > 0 || cur.is_super ? 'admin' : 'worker'
  must(
    await db()
      .from('users')
      // 권한이 바뀌면 다시 로그인하게 (근무자 로그인 30일이 관리자 권한으로 이어지지 않게)
      .update({ name, phone, role, ...(role !== cur.role ? { session_version: cur.session_version + 1 } : {}), ...(admin.isSuper ? { active: !bool(form, 'inactive') } : {}) })
      .eq('id', userId),
  )
  // 이 회사에만 보이는 메모
  must(
    await db()
      .from('company_worker_notes')
      .upsert({ company_id: admin.companyId, user_id: userId, memo: optStr(form, 'admin_memo', 1000), updated_at: new Date().toISOString() }, { onConflict: 'company_id,user_id' }),
  )
  await audit(admin.id, 'user.edit', userId, makeAdmin ? 'admin' : 'worker', admin.companyId)
  revalidatePath(`/admin/workers/${userId}`)
  return { ok: '저장했습니다.' }
}

// ───────────── 회사 설정 ─────────────

const SEAL_TYPES = ['image/png', 'image/jpeg', 'image/webp']

export async function saveSettings(_: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  const company_name = line(form, 'company_name', 100)
  if (!company_name) return { error: '상호를 입력해 주세요.' }
  const update: Record<string, unknown> = {
    company_name,
    ceo_name: optLine(form, 'ceo_name', 30),
    business_no: optStr(form, 'business_no', 20),
    company_address: optStr(form, 'company_address', 200),
    company_phone: optStr(form, 'company_phone', 30),
    contact_name: optLine(form, 'contact_name', 30),
    contact_phone: normalizePhone(str(form, 'contact_phone')) ?? optStr(form, 'contact_phone', 20),
    // ✏️ 사용자 요청 2026-12-30: 저장하는 날(한국 날짜)이 2027년이면 최저 10,700원으로 맞춤 (그 전엔 예전처럼 10,320원)
    //   예전: default_hourly_wage: Math.max(MIN_WAGE_2026, int(form, 'default_hourly_wage', MIN_WAGE_2026)),
    default_hourly_wage: Math.max(minWageOn(kstDate()), int(form, 'default_hourly_wage', minWageOn(kstDate()))),
    workplace_5plus: bool(form, 'workplace_5plus'),
  }
  // 화면에서 줄여 보낸 직인 (data URL). 예전 방식(파일 그대로)도 받음
  const sealData = str(form, 'seal_data', 600_000)
  const seal = form.get('seal')
  if (sealData) {
    if (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(sealData)) return { error: '직인 이미지를 다시 골라 주세요.' }
    if (sealData.length > 560_000) return { error: '직인 이미지가 너무 커요. 다른 사진으로 골라 주세요.' }
    update.seal_image = sealData
  } else if (seal instanceof File && seal.size > 0) {
    if (!SEAL_TYPES.includes(seal.type)) return { error: '직인은 PNG·JPG·WEBP 이미지로 올려 주세요.' }
    if (seal.size > 400_000) return { error: '직인 이미지는 400KB 이하로 올려 주세요.' }
    update.seal_image = `data:${seal.type};base64,${Buffer.from(await seal.arrayBuffer()).toString('base64')}`
  } else if (bool(form, 'remove_seal')) {
    update.seal_image = null
  }
  // 다른 회사가 이미 쓰는 사업자등록번호로 바꾸지 못하게 (남의 번호가 근로계약서·임금명세서에 들어가지 않게)
  // 원래 저장돼 있던 번호 그대로면 막지 않음 (예전 자료 때문에 저장이 막히지 않게)
  const bizDigits = String(update.business_no ?? '').replace(/\D/g, '')
  if (bizDigits.length === 10) {
    const owners = await bizNoOwners(bizDigits)
    if (owners.some((id) => id !== admin.companyId) && !owners.includes(admin.companyId)) {
      return { error: '다른 회사가 이미 쓰는 사업자등록번호예요. 사업자등록증의 번호와 다시 맞춰 보세요.' }
    }
  }
  must(await db().from('companies').update(update).eq('id', admin.companyId))
  await audit(admin.id, 'company.settings', null, company_name, admin.companyId)
  revalidatePath('/admin/settings')
  return { ok: '저장했습니다.' }
}

// ───────────── 관리자 평점 (근무자에게는 보이지 않음) ─────────────

const SCORE_RANGE = (n: number) => n >= 1 && n <= 5

/** 출퇴근 화면에서 별 하나 눌러 바로 매기기 (같은 공고·같은 관리자는 다시 누르면 바뀜, 메모는 그대로) */
export async function rateQuick(userId: string, jobId: string, form: FormData) {
  const admin = await requireAdmin()
  const score = int(form, 'score', 0)
  if (!isUuid(userId) || !SCORE_RANGE(score) || !(await companyJob(admin, jobId))) return
  // 이 공고에 지원했거나 일한 사람만 평가
  const [{ count: a1 }, { count: a2 }] = await Promise.all([
    db().from('applications').select('id', { count: 'exact', head: true }).eq('job_id', jobId).eq('user_id', userId),
    db().from('attendance').select('id', { count: 'exact', head: true }).eq('job_id', jobId).eq('user_id', userId),
  ])
  if (!a1 && !a2) return
  must(
    await db()
      .from('worker_ratings')
      .upsert({ company_id: admin.companyId, user_id: userId, job_id: jobId, rater_id: admin.id, score }, { onConflict: 'user_id,job_id,rater_id' }),
  )
  revalidatePath(`/admin/jobs/${jobId}`)
  revalidatePath(`/admin/workers/${userId}`)
}

/** 근무자 정보 화면에서 별점·메모 저장 (공고를 고르지 않으면 일반 메모로 새로 추가) */
export async function rateWorker(userId: string, _: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  if (!(await workerInCompany(admin.companyId, userId))) return { error: '이 회사에 지원한 근무자가 아닙니다.' }
  const score = int(form, 'score', 0)
  if (!SCORE_RANGE(score)) return { error: '별점을 골라 주세요.' }
  const jobId = str(form, 'job_id')
  const job = jobId ? await companyJob(admin, jobId) : null
  if (jobId && !job) return { error: '공고를 찾을 수 없습니다.' }
  must(
    await db()
      .from('worker_ratings')
      .upsert(
        { company_id: admin.companyId, user_id: userId, job_id: job?.id ?? null, rater_id: admin.id, score, comment: optStr(form, 'comment', 500) },
        { onConflict: 'user_id,job_id,rater_id' },
      ),
  )
  revalidatePath(`/admin/workers/${userId}`)
  return { ok: '평가를 저장했습니다.' }
}

/** 내가 쓴 평가만 지울 수 있음 */
export async function deleteRating(ratingId: string, userId: string) {
  const admin = await requireAdmin()
  if (!isUuid(ratingId)) return
  must(await db().from('worker_ratings').delete().eq('id', ratingId).eq('rater_id', admin.id).eq('company_id', admin.companyId))
  revalidatePath(`/admin/workers/${userId}`)
}

/** 확정 근무자의 현장 배치 (빈칸이면 미배치) */
export async function setPosition(appId: string, _: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin()
  if (!isUuid(appId)) return { error: '잘못된 요청입니다.' }
  const position = str(form, 'position', 30) || null
  const app = must(await db().from('applications').update({ position }).eq('id', appId).eq('company_id', admin.companyId).select('job_id').maybeSingle()) as {
    job_id: string
  } | null
  if (!app) return { error: '지원 내역을 찾을 수 없습니다.' }
  revalidatePath(`/admin/jobs/${app.job_id}`)
  return { ok: position ? '배치했어요' : '배치를 비웠어요' }
}
