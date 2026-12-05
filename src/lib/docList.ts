import 'server-only'
import { getJob, getSettings } from './data'
import { byIds, db } from './db'
import { buildDocVars, renderTemplate, type DocPerson } from './docs'
import type { PdfDoc } from './docPdf'
import { phoneFmt } from './format'
import { kstDate } from './time'
import type { CompanySnapshot, DocKind, DocTemplate, Job, Settings, SignedDoc } from './types'
import { isUuid } from './validate'
import { lastChangesForJobs } from './nudge'

/**
 * 관리자 '서류' 메뉴: 이 회사에서 근무자에게 받은(받을) 서류를 모아 보고 거르기.
 * 화면 목록과 PDF 내려받기가 같은 거르기를 써서, 화면에 보이는 서류가 그대로 PDF로 묶임
 */

export const DOC_KIND_LABEL: Record<DocKind, string> = { contract: '근로계약서', service: '용역계약서', pledge: '서약서', consent: '동의서', other: '기타' }

/** month: 'YYYY-MM' — 공고 시작일이 그 달인 서류만 (달마다 PDF로 묶을 때) */
export type DocFilter = { q: string; job: string | null; status: 'signed' | 'pending' | 'void' | null; kind: DocKind | null; month: string | null }

export function parseDocFilter(sp: Record<string, string | string[] | undefined> | URLSearchParams): DocFilter {
  const get = (k: string) => {
    const v = sp instanceof URLSearchParams ? sp.get(k) : sp[k]
    return typeof v === 'string' ? v : null
  }
  const status = get('status')
  const kind = get('kind')
  const job = get('job')
  const month = get('month')
  return {
    q: (get('q') ?? '').trim().slice(0, 40),
    job: job && isUuid(job) ? job : null,
    status: status === 'signed' || status === 'pending' || status === 'void' ? status : null,
    kind: kind && kind in DOC_KIND_LABEL ? (kind as DocKind) : null,
    month: month && /^\d{4}-(0[1-9]|1[0-2])$/.test(month) ? month : null,
  }
}

/** 거르기를 주소 뒤 글자로 (목록 ↔ PDF 링크가 같은 조건을 쓰게) */
export function filterQuery(f: DocFilter, extra: Record<string, string> = {}): string {
  const p = new URLSearchParams()
  if (f.q) p.set('q', f.q)
  if (f.job) p.set('job', f.job)
  if (f.status) p.set('status', f.status)
  if (f.kind) p.set('kind', f.kind)
  if (f.month) p.set('month', f.month)
  for (const [k, v] of Object.entries(extra)) p.set(k, v)
  const s = p.toString()
  return s ? `?${s}` : ''
}

export type DocRow = Pick<SignedDoc, 'id' | 'job_id' | 'user_id' | 'kind' | 'title' | 'status' | 'signed_at' | 'created_at'> & {
  worker: { name: string; phone: string } | null
  job: Pick<Job, 'id' | 'title' | 'start_date' | 'end_date'> | null
}

export const DOC_LIMIT = 500

/**
 * 서류가 속한 달 'YYYY-MM': 공고 시작일의 달 (두 달에 걸친 행사는 시작한 달)
 * 공고를 지웠으면 서명한 달(아직이면 요청한 달)
 */
export function docMonth(d: Pick<DocRow, 'job' | 'signed_at' | 'created_at'>): string {
  return d.job?.start_date.slice(0, 7) ?? kstDate(d.signed_at ?? d.created_at).slice(0, 7)
}

/** 'YYYY-MM' → '2026년 12월' */
export function monthLabel(ym: string): string {
  return `${Number(ym.slice(0, 4))}년 ${Number(ym.slice(5, 7))}월`
}

/** 이 회사 서류 (최근 것부터) · 무효 서류는 '무효'를 고를 때만 */
export async function companyDocs(
  companyId: string,
  f: DocFilter,
  /** changes: 서명한 뒤 '일정 변경' 알림 시각도 함께 (이름·공고 읽기와 같이 출발 · 속도 개선 2026-11-22) */
  opts?: { changes?: boolean },
): Promise<{ rows: DocRow[]; base: DocRow[]; all: DocRow[]; changes: Map<string, string> }> {
  let query = db().from('signed_docs').select('id, job_id, user_id, kind, title, status, signed_at, created_at, company_id').eq('company_id', companyId)
  if (f.job) query = query.eq('job_id', f.job)
  const { data } = await query.order('created_at', { ascending: false }).limit(3000)
  const docs = ((data ?? []) as (DocRow & { company_id: string })[]).filter((d) => d.company_id === companyId && (!f.job || d.job_id === f.job))
  const userIds = [...new Set(docs.map((d) => d.user_id))]
  const jobIds = [...new Set(docs.map((d) => d.job_id))]
  // 서명한 서류의 공고: 그 공고의 '🔔 일정 변경' 알림 시각 (이 회사 것만 · 화면에서 '일정 바뀜' 표시)
  const signedJobs = opts?.changes ? [...new Set(docs.filter((d) => d.status === 'signed' && d.job_id).map((d) => d.job_id))] : []
  const changesP = signedJobs.length ? lastChangesForJobs(companyId, signedJobs).catch(() => new Map<string, string>()) : Promise.resolve(new Map<string, string>())
  // 사람·공고가 많아도 이름이 빠지지 않게 100개씩 나눠 물음 (한 번에 수백 개면 주소가 너무 길어 거절됨)
  const [{ data: users }, { data: jobs }, changes] = await Promise.all([
    byIds<{ id: string; name: string; phone: string }>(userIds, (ids) => db().from('users').select('id, name, phone').in('id', ids)),
    byIds<DocRow['job'] & { company_id: string }>(jobIds, (ids) => db().from('jobs').select('id, title, start_date, end_date, company_id').in('id', ids).eq('company_id', companyId)),
    changesP,
  ])
  const userOf = new Map(((users ?? []) as { id: string; name: string; phone: string }[]).map((u) => [u.id, u]))
  const jobOf = new Map(((jobs ?? []) as (DocRow['job'] & { company_id: string })[]).filter((j) => j!.company_id === companyId).map((j) => [j!.id, j]))
  const all: DocRow[] = docs
    .map((d) => ({ ...d, worker: userOf.get(d.user_id) ?? null, job: jobOf.get(d.job_id) ?? null }))
    .sort((a, b) => (b.signed_at ?? b.created_at).localeCompare(a.signed_at ?? a.created_at))
  const low = f.q.toLowerCase()
  const digits = f.q.replace(/\D/g, '')
  // base: 상태만 빼고 거른 것 (상태 칩의 숫자) · rows: 상태까지 거른 것 (무효는 '무효'를 고를 때만)
  const base = all.filter(
    (d) =>
      (!f.kind || d.kind === f.kind) &&
      (!f.month || docMonth(d) === f.month) &&
      (!low ||
        d.title.toLowerCase().includes(low) ||
        (d.worker?.name ?? '').toLowerCase().includes(low) ||
        (d.job?.title ?? '').toLowerCase().includes(low) ||
        (digits.length >= 3 && (d.worker?.phone ?? '').replace(/\D/g, '').includes(digits))),
  )
  const rows = base.filter((d) => (f.status ? d.status === f.status : d.status !== 'void'))
  return { rows: rows.slice(0, DOC_LIMIT), base, all, changes }
}

/**
 * PDF로 만들 서류 내용: 서명한 서류는 서명 당시 그대로(본문·회사 정보·직인), 아직이면 지금 서식으로 채워서 (서류 화면과 같은 규칙)
 * 같은 공고·서식·회사 설정은 한 번만 읽음
 */
export async function docsForPdf(companyId: string, ids: string[]): Promise<PdfDoc[]> {
  if (!ids.length) return []
  const { data } = await db().from('signed_docs').select('*, worker:users(name, phone, birth_date, address)').in('id', ids).eq('company_id', companyId)
  const docs = ((data ?? []) as (SignedDoc & { worker: DocPerson | null })[]).filter((d) => d.company_id === companyId && ids.includes(d.id))
  const order = new Map(ids.map((id, i) => [id, i]))
  docs.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
  let settings: Promise<Settings> | null = null
  const jobs = new Map<string, Promise<Job | null>>()
  const tpls = new Map<string, Promise<DocTemplate | null>>()
  const out: PdfDoc[] = []
  for (const doc of docs) {
    const worker = doc.worker ?? { name: '(알 수 없음)', phone: '', birth_date: null, address: null }
    let body = doc.body ?? ''
    let company: CompanySnapshot | null = doc.company_snapshot
    let seal = doc.seal_image
    if (doc.status !== 'signed') {
      settings ??= getSettings(companyId, { seal: true })
      if (!jobs.has(doc.job_id)) jobs.set(doc.job_id, getJob(doc.job_id))
      const tid = doc.template_id
      if (tid && !tpls.has(tid))
        tpls.set(
          tid,
          Promise.resolve(db().from('doc_templates').select('*').eq('id', tid).eq('company_id', companyId).maybeSingle()).then((r) => (r.data as DocTemplate | null) ?? null),
        )
      const [s, job, tpl] = await Promise.all([settings, jobs.get(doc.job_id)!, tid ? tpls.get(tid)! : null])
      body = job && tpl ? renderTemplate(tpl.body, buildDocVars(job, worker, s)) : body || `# ${doc.title}\n\n서식을 찾을 수 없어요.`
      company = s
      seal = s.seal_image
    }
    out.push({
      id: doc.id,
      title: doc.title,
      body,
      company: company ?? { company_name: '', ceo_name: null, business_no: null, company_address: null, company_phone: null },
      seal,
      worker: { name: worker.name, birth_date: worker.birth_date, phone: phoneFmt(worker.phone ?? '') },
      signature: doc.signature,
      signedAt: doc.signed_at,
      signedIp: doc.signed_ip,
      status: doc.status,
      parties: doc.kind === 'service' ? 'service' : 'labor',
    })
  }
  return out
}
