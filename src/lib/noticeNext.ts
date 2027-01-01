// ✏️ 정기 개선 2027-01-01 22:35 — 새 파일: '공지 다음 공고로 이어 보내기'
//   대시보드 '공지 안 보냄 · 내일 근무'(fill=1)로 공고에 들어와 공지를 보낸 뒤, 같은 날 시작하는 이 회사의 다른 공고 중
//   확정자가 있고 '📢 공지'를 한 번도 안 보낸 공고를 차례로 보여 주려고 씀 (대시보드 할 일과 같은 규칙)
//   · 이 회사 공고만 (company_id로 좁히고 JS로 한 번 더 확인) · 이 회사 문의함 · 그 공고 것만 (company_id·job_id)
//   · 조회가 실패하면 null (다 보냈다고 잘못 알리지 않게 — 화면은 줄 없음)
import { db } from '@/lib/db'

export type NoticeLeft = { id: string; title: string; n: number }

/** day에 시작하는 이 회사 공고 중 확정자가 있고 '📢 공지'를 안 보낸 것 (지금 공고 빼고 · 시작 시각 → 제목 순)
 *  total: 그날 시작하는 확정자 있는 공고 수 (지금 공고 포함 · 진행 점 표시용) */
export async function noticeLeftOn(companyId: string, day: string, exceptId: string): Promise<{ left: NoticeLeft[]; total: number } | null> {
  try {
    const jr = await db()
      .from('jobs')
      .select('id, title, start_time, company_id, status, start_date, applications(status)')
      .eq('company_id', companyId)
      .in('status', ['open', 'closed'])
      .eq('start_date', day)
      .limit(200)
    if (jr.error) return null
    type Row = { id: string; title: string; start_time: string | null; company_id: string; status: string; start_date: string; applications: { status: string }[] | null }
    const withCrew = ((jr.data ?? []) as Row[])
      .filter((j) => j.company_id === companyId && j.start_date === day && ['open', 'closed'].includes(j.status))
      .map((j) => ({ id: j.id, title: j.title, at: j.start_time ?? '', n: (j.applications ?? []).filter((a) => a.status === 'approved').length }))
      .filter((j) => j.n > 0)
    const total = withCrew.length + (withCrew.some((j) => j.id === exceptId) ? 0 : 1) // 지금 공고는 확정자가 있어야 공지를 보낼 수 있으니 늘 셈
    const jobs = withCrew.filter((j) => j.id !== exceptId)
    if (!jobs.length) return { left: [], total }
    const mr = await db()
      .from('messages')
      .select('job_id')
      .eq('company_id', companyId)
      .in('job_id', jobs.map((j) => j.id))
      .eq('from_admin', true)
      .like('body', '📢 공지%')
      .limit(1000)
    if (mr.error) return null
    const sent = new Set(((mr.data ?? []) as { job_id: string }[]).map((m) => m.job_id))
    const left = jobs
      .filter((j) => !sent.has(j.id))
      .sort((a, b) => a.at.localeCompare(b.at) || a.title.localeCompare(b.title, 'ko'))
      .map(({ id, title, n }) => ({ id, title, n }))
    return { left, total }
  } catch {
    return null
  }
}
