import 'server-only'
import { db } from '@/lib/db'
import { kstDate } from '@/lib/time'
import { companyParts } from '@/components/CompanyMark'

/**
 * ✏️ 정기 개선 2026-12-24 08:35 — 새 파일: 오늘 아직 출근 기록이 없는 사람이 지금 다른 곳에서 근무 중인지 (관리자 홈 '미출근' 전화 칩)
 * 출퇴근 탭 '🏃 지금 다른 곳에서 근무 중'(AttTab liveElse)과 같은 기준:
 *  - 다른 곳 = 이 회사의 다른 공고 · 또는 내가 소속된 다른 회사 (sibs — 최고 관리자로 둘러보는 회사는 부르는 쪽에서 뺌)
 *  - 근무 종료를 안 누른 기록 · 어제부터 · 시작한 지 16시간 안 (오래 남은 옛 기록은 '지금 근무 중'이 아님)
 *  - 그 밖의 회사 기록은 읽지도 않음 (회사 칸으로 거름)
 * 돌려주는 키 = `${공고 id}|${사람 id}` · co = 다른 회사 짧은 이름 (이 회사 다른 공고면 null) · 보여 주기만 함
 */
export async function liveElseOf(
  rows: { jobId: string; ids: string[] }[],
  companyId: string,
  sibs: { id: string; name: string }[],
  today: string,
): Promise<Map<string, { co: string | null; title: string; at: number }>> {
  const out = new Map<string, { co: string | null; title: string; at: number }>()
  const ids = [...new Set(rows.flatMap((r) => r.ids))]
  if (!ids.length) return out
  const yesterday = kstDate(new Date(Date.parse(`${today}T12:00:00+09:00`) - 86_400_000))
  const sibMine = sibs.filter((c) => c.id !== companyId)
  const { data } = await db()
    .from('attendance')
    .select('user_id, job_id, company_id, clock_in, adj_in, clock_out, work_date, job:jobs(title)')
    .in('user_id', ids)
    .in('company_id', [companyId, ...sibMine.map((c) => c.id)])
    .is('clock_out', null)
    .gte('work_date', yesterday)
    .limit(500)
  const now = Date.now()
  const recs = (data ?? []) as unknown as { user_id: string; job_id: string; company_id: string; clock_in: string | null; adj_in: string | null; clock_out: string | null; work_date: string; job: { title: string } | null }[]
  for (const { jobId, ids: who } of rows) {
    for (const r of recs) {
      const from = r.adj_in ?? r.clock_in
      if (!from || r.clock_out || r.job_id === jobId || !who.includes(r.user_id) || r.work_date < yesterday) continue
      const at = Date.parse(from)
      if (!(at <= now + 60_000 && now - at <= 16 * 3_600_000)) continue
      let co: string | null = null
      if (r.company_id !== companyId) {
        const sib = sibMine.find((c) => c.id === r.company_id)
        if (!sib) continue // 이 회사도, 내가 소속된 다른 회사도 아니면 안 보여 줌
        co = companyParts(sib.name).core.trim() || sib.name
      }
      const key = `${jobId}|${r.user_id}`
      const prev = out.get(key)
      if (!prev || at > prev.at) out.set(key, { co, title: r.job?.title ?? '다른 공고', at })
    }
  }
  return out
}
