// ✏️ 사용자 요청 2026-12-22 (새 파일): 같은 행사의 역할 공고 읽기 (서버 전용 · 화면에서 직접 부르지 못하는 곳에 둠)
//   같은 회사 공고만 읽음 (회사별 자료 분리) · 취소된 공고는 뺌
import 'server-only'
import { db } from './db'
import { eventKey, isSibling, roleOf } from './roles'
import type { Job } from './types'

export async function siblingJobs(job: Job): Promise<Job[]> {
  if (!roleOf(job) || !eventKey(job.event_name)) return []
  const rows = (await db()
    .from('jobs')
    .select('*')
    .eq('company_id', job.company_id)
    .lte('start_date', job.end_date)
    .gte('end_date', job.start_date)
    .limit(60)
    .then((r) => r.data ?? [])) as Job[]
  return rows.filter((j) => j.status !== 'cancelled' && isSibling(job, j))
}
