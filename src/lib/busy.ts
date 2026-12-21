// ✏️ 새 파일 (사용자 요청 2026-12-12 "확정이 되어있는 근무가 있을때 다른 근무에 투입안되도록 해줘"):
// 같은 시간에 이미 확정된 근무(또는 출퇴근 기록)가 있는 사람을 다른 근무에 확정·출근 처리하지 않게 막는 공통 검사.
// 관리자 쪽에서 부를 때는 companyId(그 회사 공고·기록만)를 꼭 넘김 — 다른 회사 일정은 보지도 알리지도 않음 (회사별 자료 분리 그대로)
// 근무자 본인 쪽(QR 긴급 합류·자동 확정·종료 되돌리기)은 내 자료라 companyId 없이 모든 회사
import { allByIds, db } from './db'
import { overlapAll, type Shift } from './overlap'
import { fmtDate, kstDate, kstTime } from './time'
import type { Job } from './types'

type OtherJob = Pick<Job, 'id' | 'title' | 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'status'> & { company_id?: string }
/** 같은 사람이 확정된 다른 근무 (applications + 공고) */
export type OtherApproved = { user_id: string; available_dates: string[] | null; job: OtherJob | null }
/** 겹치는 근무: 다른 공고 id·제목 · 그 공고에서 겹치는 날의 근무 [시작, 끝] (ms) */
export type Clash = { jobId: string; title: string; start: number; end: number }

/** 아직 진행 중인 공고만 (끝남·취소·임시 저장은 겹침으로 보지 않음) */
const LIVE: Job['status'][] = ['open', 'closed']

/**
 * 순수 계산 (화면과 서버가 같은 규칙을 씀): job(근무할 날 dates만)과 시간이 겹치는 확정 근무 중 가장 이른 것.
 * 이미 지난 겹침(now 전에 끝난 구간)은 셈하지 않음 · 같은 공고는 뺌
 */
export function firstClash(job: Shift & { id: string }, others: OtherApproved[], now = Date.now()): Clash | null {
  let best: Clash | null = null
  for (const o of others) {
    if (!o.job || o.job.id === job.id || !LIVE.includes(o.job.status)) continue
    const w = overlapAll(job, { ...o.job, dates: o.available_dates }, now)[0]
    if (w && (!best || w.b[0] < best.start)) best = { jobId: o.job.id, title: o.job.title, start: w.b[0], end: w.b[1] }
  }
  return best
}

/** '12/12(토) 09:00~18:00 「제목」' (안내 문구용) */
export const clashText = (c: { title: string; start: number; end: number | null }) =>
  `${fmtDate(kstDate(new Date(c.start)))} ${kstTime(new Date(c.start))}~${c.end ? kstTime(new Date(c.end)) : ''} 「${c.title}」`

/**
 * 사람마다 같은 시간에 이미 확정된 다른 근무 (가장 이른 하나).
 * people.dates: 넣으려는 공고에서 그 사람이 일할 날 (null = 공고 전체 날) · companyId를 주면 그 회사 확정만 봄
 */
export async function approvedClashes(
  job: Shift & { id: string },
  people: { userId: string; dates: string[] | null }[],
  companyId: string | null,
): Promise<Map<string, Clash>> {
  const out = new Map<string, Clash>()
  if (!people.length) return out
  // 밤샘 근무(어제 시작해 오늘 끝남)까지 보려고 어제부터
  const since = kstDate(new Date(Date.now() - 86_400_000))
  const rows = await allByIds<OtherApproved & { company_id: string }>(
    people.map((p) => p.userId),
    (part, a, b) => {
      let q = db()
        .from('applications')
        .select('id, user_id, company_id, available_dates, job:jobs(id, title, start_date, end_date, start_time, end_time, day_times, status, company_id)') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
        .in('user_id', part)
        .eq('status', 'approved')
        .neq('job_id', job.id)
      if (companyId) q = q.eq('company_id', companyId)
      return q.order('id').range(a, b)
    },
  )
  for (const p of people) {
    const mine = rows.filter(
      (r) => r.user_id === p.userId && (r.job?.end_date ?? '') >= since && (!companyId || (r.company_id === companyId && (r.job?.company_id ?? companyId) === companyId)),
    )
    const c = firstClash({ ...job, dates: p.dates }, mine)
    if (c) out.set(p.userId, c)
  }
  return out
}

/** 겹치는 출퇴근 기록: 다른 공고 id·제목 · 기록 시각 [출근, 퇴근(아직이면 null)] (ms) */
export type AttClash = { jobId: string; title: string; start: number; end: number | null }

type AttRow = {
  user_id: string
  job_id: string
  company_id: string | null
  clock_in: string
  clock_out: string | null
  adj_in: string | null
  adj_out: string | null
  job: { title: string } | null
}

/**
 * 다른 공고의 출퇴근 기록 가운데 [from, to)와 시간이 겹치는 것 (사람마다 첫 하나).
 * to=null이면 from부터 계속 · 아직 퇴근하지 않은 기록은 끝이 없는 것으로 봄 · 시각은 담당자가 고친 값(adj_in/adj_out)이 있으면 그 값.
 * 그저께부터의 기록 + 날짜와 상관없이 열려 있는 기록만 봄 · companyId를 주면 그 회사 기록만
 */
export async function attendanceClashes(jobId: string, people: { userId: string; from: Date; to: Date | null }[], companyId: string | null): Promise<Map<string, AttClash>> {
  const out = new Map<string, AttClash>()
  if (!people.length) return out
  const ids = people.map((p) => p.userId)
  const oldest = kstDate(new Date(Math.min(...people.map((p) => p.from.getTime())) - 2 * 86_400_000))
  const cols = 'id, user_id, job_id, company_id, clock_in, clock_out, adj_in, adj_out, job:jobs(title)'
  const page = (open: boolean) => (part: string[], a: number, b: number) => {
    let q = db().from('attendance').select(cols).in('user_id', part).neq('job_id', jobId)
    if (companyId) q = q.eq('company_id', companyId)
    q = open ? q.is('clock_out', null) : q.gte('work_date', oldest)
    return q.order('id').range(a, b)
  }
  const [recent, open] = await Promise.all([allByIds<AttRow>(ids, page(false)), allByIds<AttRow>(ids, page(true))])
  const rows = [...recent, ...open].filter((r) => r.job_id !== jobId && (!companyId || r.company_id === companyId))
  for (const p of people) {
    const from = p.from.getTime()
    const to = p.to ? p.to.getTime() : Infinity
    for (const r of rows) {
      if (r.user_id !== p.userId) continue
      const s = Date.parse(r.adj_in ?? r.clock_in)
      const outAt = r.adj_out ?? r.clock_out
      const e = outAt ? Date.parse(outAt) : Infinity
      if (s < to && from < e) {
        out.set(p.userId, { jobId: r.job_id, title: r.job?.title ?? '다른 공고', start: s, end: outAt ? e : null })
        break
      }
    }
  }
  return out
}
