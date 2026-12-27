// ✏️ 정기 개선 2026-12-18 21:35 (새 파일): 공고 쓰기·고치기 '같은 날 다른 행사'
//   이 회사 공고 + 내가 대표·관리자로 있는 다른 회사 공고만 (최고 관리자 권한으로만 보이는 회사는 뺌 · 다른 회사 화면들과 같은 기준)
//   오늘부터 120일 안 · 취소·종료된 공고 빼고 · 다른 회사의 임시 저장 공고는 뺌 · 고치는 중인 공고 자신도 뺌
//   보여 주기만 (제목·날짜·시간·확정 인원 수) · 저장·확정 규칙은 그대로 · 못 읽으면 아무것도 안 보임
import 'server-only'
import type { DayJob } from '@/components/SameDayJobs'
import { companyParts } from '@/components/CompanyMark'
import { allByIds, db } from './db'
import type { AdminUser } from './session'
import { kstDate } from './time'
import { dayTimesList } from './dayTimes' // ✏️ 정기 개선 2026-12-27 04:35: 날짜마다 시간이 다른 공고는 그날 시간도 넘김 (새로 추가)
import type { DayTimes } from './types' // ✏️ 정기 개선 2026-12-27 04:35 (새로 추가)

// ✏️ 정기 개선 2026-12-27 04:35: day_times 칸 타입 추가 (예전: day_times 없이 같은 모양)
type Row = { id: string; company_id: string; title: string; start_date: string; end_date: string | null; start_time: string; end_time: string; status: string; day_times?: DayTimes | null }

export async function sameDayJobs(admin: AdminUser, skip?: string): Promise<DayJob[]> {
  const mine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
  const ids = [admin.companyId, ...mine.map((c) => c.id)]
  const today = kstDate()
  const until = new Date(Date.parse(today + 'T00:00:00Z') + 120 * 86_400_000).toISOString().slice(0, 10)
  try {
    const r = await db()
      .from('jobs')
      .select('id, company_id, title, start_date, end_date, start_time, end_time, day_times, status') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
      .in('company_id', ids)
      .gte('end_date', today)
      .lte('start_date', until)
      .order('start_date')
      .limit(80)
    if (r.error) return []
    const rows = ((r.data ?? []) as Row[]).filter(
      (j) =>
        ids.includes(j.company_id) &&
        j.id !== skip &&
        j.status !== 'cancelled' &&
        j.status !== 'done' &&
        (j.company_id === admin.companyId || j.status !== 'draft'),
    )
    if (!rows.length) return []
    // 확정 인원 (숫자만 · 이 공고들의 회사 것만)
    const apps = await allByIds<{ job_id: string }>(
      rows.map((j) => j.id),
      (part, a, b) => db().from('applications').select('job_id').in('job_id', part).in('company_id', ids).eq('status', 'approved').range(a, b),
    ).catch(() => [] as { job_id: string }[])
    const count = new Map<string, number>()
    for (const a of apps) count.set(a.job_id, (count.get(a.job_id) ?? 0) + 1)
    return rows.map((j) => {
      const own = j.company_id === admin.companyId
      const name = own ? admin.companyName : (mine.find((c) => c.id === j.company_id)?.name ?? '')
      return {
        id: j.id,
        own,
        co: companyParts(name).core.trim() || name,
        title: j.title,
        sd: j.start_date,
        ed: j.end_date || j.start_date,
        st: j.start_time.slice(0, 5),
        et: j.end_time.slice(0, 5),
        draft: j.status === 'draft',
        approved: count.get(j.id) ?? 0,
        // ✏️ 정기 개선 2026-12-27 04:35: 기본 시간과 다른 날만 {날짜: 시작·끝} (공고 기간 안 · 없으면 칸 없음 · 새로 추가)
        ...dtOf(j),
      }
    })
  } catch {
    return []
  }
}

/**
 * ✏️ 정기 개선 2026-12-27 04:35 (새로 추가): 날짜마다 시간이 다른 공고면 그 날들의 시작·끝 (HH:MM)
 * 공고 기간 안에서 기본 시간과 다른 날만 · 없으면 빈 것 (예전 모양 그대로)
 */
function dtOf(j: Row): { dt?: Record<string, { start: string; end: string }> } {
  if (!j.day_times) return {}
  const list = dayTimesList({ start_time: j.start_time, end_time: j.end_time, day_times: j.day_times, start_date: j.start_date, end_date: j.end_date || j.start_date })
  if (!list.length) return {}
  return { dt: Object.fromEntries(list.map((x) => [x.date, { start: x.start.slice(0, 5), end: x.end.slice(0, 5) }])) }
}
