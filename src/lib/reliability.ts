import 'server-only'
import { allByIds, db } from './db'
import { DISMISS_NOTE } from './signals'
import { dateList, kstAt, kstDate } from './time'
import { dayStart } from './pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)
import type { DayTimes } from './types' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)

/** dismissed: 불성실로 귀가 조치된 날 */
export type Reliability = { days: number; late: number; noShow: number; dismissed: number }

const LATE_MIN = 5 // 출퇴근 탭의 '지각' 표시와 같은 기준

/**
 * 근무자별 지난 근무 성실도: 근무한 날 수, 지각, 노쇼.
 * 노쇼 = 확정됐고 근무 가능하다고 한 지난 날짜에 출근 기록이 없음. 단, 그날 그 공고에 출근 기록이 하나도 없으면
 * (앱으로 출퇴근을 안 받은 날) 세지 않음. exceptJobId는 지금 보고 있는 공고를 빼고 셀 때.
 * 이 회사 근무만 셈 (다른 회사에서의 근무 기록은 보이지 않게)
 */
export async function reliabilityFor(companyId: string, userIds: string[], exceptJobId?: string): Promise<Record<string, Reliability>> {
  const out: Record<string, Reliability> = {}
  if (!userIds.length) return out
  for (const u of userIds) out[u] = { days: 0, late: 0, noShow: 0, dismissed: 0 }
  const today = kstDate()
  // 근무자가 많거나 기록이 쌓여도 빠짐없이: 100명씩 나눠 묻고, 1000줄이 넘으면 끝까지 나눠 받음 (지각·노쇼 숫자가 적게 보이지 않게)
  const [atts, apps] = await Promise.all([
    allByIds<{ user_id: string; job_id: string; work_date: string; clock_in: string; note: string | null; job: { start_time: string; day_times?: DayTimes | null } | null }>(userIds, (ids, a, b) => {
      let q = db().from('attendance').select('id, user_id, job_id, work_date, clock_in, note, job:jobs(start_time, day_times)').eq('company_id', companyId).in('user_id', ids) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
      if (exceptJobId) q = q.neq('job_id', exceptJobId)
      return q.order('id').range(a, b)
    }),
    allByIds<{ user_id: string; job_id: string; available_dates: string[] | null; job: { start_date: string; end_date: string } | null }>(userIds, (ids, a, b) => {
      let q = db().from('applications').select('id, user_id, job_id, available_dates, job:jobs(start_date, end_date)').eq('company_id', companyId).in('user_id', ids).eq('status', 'approved')
      if (exceptJobId) q = q.neq('job_id', exceptJobId)
      return q.order('id').range(a, b)
    }),
  ])
  const worked = new Set<string>()
  for (const a of atts) {
    const key = `${a.user_id}|${a.job_id}|${a.work_date}`
    if (worked.has(key)) continue
    worked.add(key)
    out[a.user_id].days++
    if (a.note?.startsWith(DISMISS_NOTE)) out[a.user_id].dismissed++
    // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (예전: kstAt(a.work_date, a.job.start_time))
    if (a.job && (new Date(a.clock_in).getTime() - dayStart(a.job, a.work_date).getTime()) / 60_000 > LATE_MIN) out[a.user_id].late++
  }
  // 앱으로 출퇴근을 받은 날 (공고·날짜별로 누구라도 출근 기록이 있으면)
  const pastApps = apps.filter((a) => a.job && a.job.start_date < today)
  const jobIds = [...new Set(pastApps.map((a) => a.job_id))]
  const tracked = new Set(
    (
      await allByIds<{ job_id: string; work_date: string }>(jobIds, (ids, a, b) =>
        db().from('attendance').select('id, job_id, work_date').in('job_id', ids).order('id').range(a, b),
      )
    ).map((t) => `${t.job_id}|${t.work_date}`),
  )
  for (const a of pastApps) {
    for (const d of dateList(a.job!.start_date, a.job!.end_date)) {
      if (d >= today || (a.available_dates && !a.available_dates.includes(d))) continue
      if (tracked.has(`${a.job_id}|${d}`) && !worked.has(`${a.user_id}|${a.job_id}|${d}`)) out[a.user_id].noShow++
    }
  }
  return out
}

// ✏️ 사용자 요청 2027-01-01 (점수 넣어 레벨 고도화) — 새로 추가: 근무자 본인이 보는 성실도 (내 근무 화면 '성실 점수')
/**
 * 내 근무 기록만으로 센 성실도 — 내가 일한 모든 회사를 합쳐서 셈 (본인 화면 전용 · 관리자 화면은 위 reliabilityFor로 그 회사 기록만).
 * 규칙은 reliabilityFor와 같음: 지각 = 그날 시작보다 5분 넘게 늦은 출근, 노쇼 = 확정된 지난 날(근무 가능일 안)에 그 공고는 출퇴근을 받았는데 내 기록이 없음.
 * 다른 사람 기록은 '그날 그 공고에 출퇴근을 받았나'만 보고 숫자·이름은 쓰지 않음.
 */
// ✏️ 정기 개선 2027-01-01 01:35 (여러 회사): 회사별로도 셈 — byCompany[회사 id] = 그 회사 관리자가 보는 것과 같은 재료 (그 회사 기록만)
//   예전: export async function myReliability(userId: string): Promise<Reliability> {
//         const out: Reliability = { days: 0, late: 0, noShow: 0, dismissed: 0 }
export type MyReliability = Reliability & { byCompany: Record<string, Reliability> }
export async function myReliability(userId: string): Promise<MyReliability> {
  const out: MyReliability = { days: 0, late: 0, noShow: 0, dismissed: 0, byCompany: {} }
  const co = (id: string | null | undefined) => (id ? (out.byCompany[id] ??= { days: 0, late: 0, noShow: 0, dismissed: 0 }) : null)
  const today = kstDate()
  const [atts, apps] = await Promise.all([
    // ✏️ 정기 개선 2027-01-01 01:35: company_id도 읽음 (회사별 점수) — 예전: select('id, job_id, work_date, clock_in, note, job:jobs(start_time, day_times)')
    allByIds<{ job_id: string; company_id: string | null; work_date: string; clock_in: string; note: string | null; job: { start_time: string; day_times?: DayTimes | null } | null }>([userId], (ids, a, b) =>
      db().from('attendance').select('id, job_id, company_id, work_date, clock_in, note, job:jobs(start_time, day_times)').in('user_id', ids).order('id').range(a, b),
    ),
    // ✏️ 정기 개선 2027-01-01 01:35: company_id도 읽음 — 예전: select('id, job_id, available_dates, job:jobs(start_date, end_date)')
    allByIds<{ job_id: string; company_id: string | null; available_dates: string[] | null; job: { start_date: string; end_date: string } | null }>([userId], (ids, a, b) =>
      db().from('applications').select('id, job_id, company_id, available_dates, job:jobs(start_date, end_date)').in('user_id', ids).eq('status', 'approved').order('id').range(a, b),
    ),
  ]).catch(() => [[], []] as [never[], never[]])
  const worked = new Set<string>()
  for (const a of atts) {
    if (a.work_date > today) continue
    const key = `${a.job_id}|${a.work_date}`
    if (worked.has(key)) continue
    worked.add(key)
    // ✏️ 정기 개선 2027-01-01 01:35: 같은 숫자를 그 회사 칸에도 더함 (예전: out만)
    const c = co(a.company_id)
    out.days++
    if (c) c.days++
    if (a.note?.startsWith(DISMISS_NOTE)) {
      out.dismissed++
      if (c) c.dismissed++
    }
    if (a.job && (new Date(a.clock_in).getTime() - dayStart(a.job, a.work_date).getTime()) / 60_000 > LATE_MIN) {
      out.late++
      if (c) c.late++
    }
  }
  const pastApps = apps.filter((a) => a.job && a.job.start_date < today)
  const jobIds = [...new Set(pastApps.map((a) => a.job_id))]
  const tracked = new Set(
    (
      await allByIds<{ job_id: string; work_date: string }>(jobIds, (ids, a, b) =>
        db().from('attendance').select('id, job_id, work_date').in('job_id', ids).lt('work_date', today).order('id').range(a, b),
      ).catch(() => [])
    ).map((t) => `${t.job_id}|${t.work_date}`),
  )
  for (const a of pastApps) {
    for (const d of dateList(a.job!.start_date, a.job!.end_date)) {
      if (d >= today || (a.available_dates && !a.available_dates.includes(d))) continue
      // ✏️ 정기 개선 2027-01-01 01:35: 그 회사 칸에도 (예전: out.noShow++ 만)
      if (tracked.has(`${a.job_id}|${d}`) && !worked.has(`${a.job_id}|${d}`)) {
        out.noShow++
        const c = co(a.company_id)
        if (c) c.noShow++
      }
    }
  }
  return out
}
