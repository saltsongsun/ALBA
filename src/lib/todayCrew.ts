// ✏️ 새 파일 (정기 개선 2026-12-12 11:35)
// 관리자 문의함 '오늘 근무' — 이 회사에서 오늘 근무하는 사람(확정 지원 · 근무일을 고른 사람은 그 날만은 todayWorkLine이 거름)과
// 그 사람의 오늘 공고·출근 기록을 한 번에 읽음 → 문의 줄마다 대화 머리와 같은 한 줄 (lib/todayWork)
// · 공고·지원·출근 기록 모두 이 회사(company_id) 것만 읽고, 받은 뒤에도 회사·날짜를 다시 확인함
// · 읽기에 실패하면 빈 목록 (문의함은 그대로 열림)
import { db } from './db'
import type { WorkApp, WorkAtt, WorkJob } from './todayWork'

export type Crew = Map<string, { apps: WorkApp[]; atts: WorkAtt[] }>

export async function todayCrew(companyId: string, today: string): Promise<Crew> {
  const out: Crew = new Map()
  try {
    const jobs = (
      ((
        await db()
          .from('jobs')
          .select('id, title, start_date, end_date, start_time, end_time, status, company_id')
          .eq('company_id', companyId)
          .lte('start_date', today)
          .gte('end_date', today)
          .neq('status', 'cancelled')
          .limit(300)
      ).data ?? []) as (WorkJob & { company_id: string })[]
    ).filter((j) => j.company_id === companyId && j.status !== 'cancelled' && j.start_date <= today && today <= j.end_date)
    if (!jobs.length) return out
    const jobOf = new Map(jobs.map((j) => [j.id, j]))
    const [apps, atts] = await Promise.all([
      db()
        .from('applications')
        .select('user_id, job_id, available_dates, status, company_id')
        .eq('company_id', companyId)
        .eq('status', 'approved')
        .in('job_id', [...jobOf.keys()])
        .limit(5000)
        .then((r) => (r.data ?? []) as { user_id: string; job_id: string; available_dates: string[] | null; status: string; company_id: string }[]),
      db()
        .from('attendance')
        .select('user_id, job_id, work_date, clock_in, clock_out, note, company_id') // ✏️ 사용자 요청 2026-12-13 (2): note 더함 (아파서 귀가 상태) · 예전: note 없음
        .eq('company_id', companyId)
        .eq('work_date', today)
        .limit(5000)
        .then((r) => (r.data ?? []) as (WorkAtt & { user_id: string; company_id: string })[]),
    ])
    for (const a of apps) {
      const job = jobOf.get(a.job_id)
      if (!job || a.status !== 'approved' || a.company_id !== companyId) continue
      const c = out.get(a.user_id) ?? out.set(a.user_id, { apps: [], atts: [] }).get(a.user_id)!
      c.apps.push({ job, available_dates: a.available_dates })
    }
    for (const t of atts) {
      if (t.company_id !== companyId || (t.work_date && t.work_date !== today)) continue
      out.get(t.user_id)?.atts.push({ job_id: t.job_id, work_date: t.work_date, clock_in: t.clock_in, clock_out: t.clock_out, note: t.note ?? null }) // ✏️ 2026-12-13 (2): note
    }
  } catch {
    return new Map()
  }
  return out
}
