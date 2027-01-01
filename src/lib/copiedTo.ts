// ✏️ 정기 개선 2027-01-01 12:35 새 파일: 이 공고를 이미 복사해 간 '내 다른 회사' 찾기 (공고 화면 '더보기'의 복사 줄)
// · 회사 바꾸기·복사와 같은 기록(audit_logs 'job.copy_company' · 'job.import_company', 받은 회사 company_id · 글 '원래 공고 → 복사본 …')만 읽음 — DB·복사 규칙은 그대로
// · 부르는 쪽이 넘긴 회사(내가 대표·관리자로 있는 다른 회사, 최고 관리자 권한으로만 보이는 회사·지금 회사 제외)의 기록만 · 받은 뒤 회사·원래 공고 번호를 JS에서 다시 확인
// · 복사본이 아직 그 회사에 있을 때만 (지운 공고·다른 회사로 옮겨진 번호는 뺌) · 회사마다 가장 최근 복사본 하나 + 그 회사 복사본 수
// · 읽기에 실패하면 빈 목록 (복사 버튼은 예전처럼)
import { db } from '@/lib/db'
import { isUuid } from '@/lib/validate'
import { kstDate } from '@/lib/time'

export type CopiedJob = { companyId: string; companyName: string; jobId: string; status: string; md: string; count: number }

const ACTIONS = ['job.copy_company', 'job.import_company']

export async function copiedToOf(jobId: string, companies: { id: string; name: string }[]): Promise<CopiedJob[]> {
  if (!companies.length || !isUuid(jobId)) return []
  const ids = companies.map((c) => c.id)
  const head = `${jobId} → `
  const rows = await db()
    .from('audit_logs')
    .select('detail, company_id, created_at')
    .in('action', ACTIONS)
    .in('company_id', ids)
    .like('detail', `${jobId} → %`)
    .order('created_at', { ascending: false })
    .limit(40)
    .then(
      (r) => (r.data ?? []) as { detail: string | null; company_id: string | null; created_at: string }[],
      () => [],
    )
  // 복사본 번호 → 받은 회사 · 시각 (같은 번호는 한 번만)
  const picks = new Map<string, { companyId: string; at: string }>()
  for (const r of rows) {
    if (!r.company_id || !ids.includes(r.company_id) || !r.detail?.startsWith(head)) continue
    const nid = r.detail.slice(head.length, head.length + 36)
    if (!isUuid(nid) || nid === jobId || picks.has(nid)) continue
    picks.set(nid, { companyId: r.company_id, at: r.created_at })
  }
  if (!picks.size) return []
  const jobs = await db()
    .from('jobs')
    .select('id, company_id, status')
    .in('id', [...picks.keys()])
    .in('company_id', ids)
    .then(
      (r) => (r.data ?? []) as { id: string; company_id: string; status: string }[],
      () => [],
    )
  const live = new Map(jobs.map((j) => [j.id, j]))
  // 최근 복사본부터 · 회사마다 하나 (수는 따로 셈)
  const byCo = new Map<string, CopiedJob>()
  const list = [...picks.entries()].sort((a, b) => (a[1].at < b[1].at ? 1 : -1))
  for (const [nid, p] of list) {
    const j = live.get(nid)
    // 복사본이 지금도 기록의 회사에 있을 때만
    if (!j || j.company_id !== p.companyId) continue
    const had = byCo.get(p.companyId)
    if (had) {
      had.count++
      continue
    }
    const d = kstDate(p.at)
    byCo.set(p.companyId, {
      companyId: p.companyId,
      companyName: companies.find((c) => c.id === p.companyId)?.name ?? '',
      jobId: nid,
      status: j.status,
      md: `${+d.slice(5, 7)}/${+d.slice(8, 10)}`,
      count: 1,
    })
  }
  return [...byCo.values()].filter((c) => c.companyName)
}

// ✏️ 정기 개선 2027-01-01 13:35 새로 더함: 새 공고 화면 '내 다른 회사 공고로 시작' 목록 — 그 공고를 이미 '지금 회사'로 가져왔거나 복사해 왔는지
// · 같은 기록(audit_logs 'job.copy_company' · 'job.import_company')에서 받은 회사 = 지금 회사(company_id)인 것만 읽고, JS에서 회사·원래 공고 번호(srcIds 안)를 다시 확인
// · 가져온 공고가 지금도 이 회사에 있을 때만 (지운 공고·다른 회사 번호는 뺌) · 원래 공고마다 가장 최근 것 하나 + 가져온 수
// · 읽기에 실패하면 빈 목록 (가져오기 버튼은 예전처럼 한 번에)
export type ImportedHere = { jobId: string; status: string; md: string; count: number }

export async function importedHereOf(srcIds: string[], companyId: string): Promise<Map<string, ImportedHere>> {
  const out = new Map<string, ImportedHere>()
  const srcs = srcIds.filter((s) => isUuid(s))
  if (!srcs.length || !isUuid(companyId)) return out
  const rows = await db()
    .from('audit_logs')
    .select('detail, company_id, created_at')
    .in('action', ACTIONS)
    .eq('company_id', companyId)
    .order('created_at', { ascending: false })
    .limit(200)
    .then(
      (r) => (r.data ?? []) as { detail: string | null; company_id: string | null; created_at: string }[],
      () => [],
    )
  // 가져온 공고 번호 → 원래 공고 · 시각 (같은 번호는 한 번만)
  const picks = new Map<string, { src: string; at: string }>()
  for (const r of rows) {
    if (r.company_id !== companyId || !r.detail) continue
    const src = srcs.find((s) => r.detail!.startsWith(`${s} → `))
    if (!src) continue
    const nid = r.detail.slice(src.length + 3, src.length + 3 + 36)
    if (!isUuid(nid) || nid === src || picks.has(nid)) continue
    picks.set(nid, { src, at: r.created_at })
  }
  if (!picks.size) return out
  const jobs = await db()
    .from('jobs')
    .select('id, company_id, status')
    .in('id', [...picks.keys()])
    .eq('company_id', companyId)
    .then(
      (r) => (r.data ?? []) as { id: string; company_id: string; status: string }[],
      () => [],
    )
  const live = new Map(jobs.filter((j) => j.company_id === companyId).map((j) => [j.id, j]))
  const list = [...picks.entries()].sort((a, b) => (a[1].at < b[1].at ? 1 : -1))
  for (const [nid, p] of list) {
    const j = live.get(nid)
    if (!j) continue
    const had = out.get(p.src)
    if (had) {
      had.count++
      continue
    }
    const d = kstDate(p.at)
    out.set(p.src, { jobId: nid, status: j.status, md: `${+d.slice(5, 7)}/${+d.slice(8, 10)}`, count: 1 })
  }
  return out
}
