import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Flash from '@/components/Flash'
import JobForm from '@/components/JobForm'
import { sameDayJobs } from '@/lib/sameDayJobs' // ✏️ 정기 개선 2026-12-18 21:35: 같은 날 다른 행사 (새로 추가)
import OtherCompanyJob from '@/components/OtherCompanyJob'
import { getSettings } from '@/lib/data'
import { companyJob, jobInMyOtherCompany } from '@/lib/company'
import { db, must } from '@/lib/db'
import { withTplGaps } from '@/lib/docs' // ✏️ 정기 개선 2026-12-09 14:35: 서식에 빠진 꼭 넣을 칸 (새로 추가)
import { contactLabel } from '@/lib/format'
import { otherCompanyContracts } from '@/lib/otherTemplates'
import { requireAdmin } from '@/lib/session'
import { isUuid } from '@/lib/validate'

export const metadata: Metadata = { title: '공고 수정' }

export default async function EditJobPage(props: PageProps<'/admin/jobs/[id]/edit'>) {
  const admin = await requireAdmin()
  const { id } = await props.params
  const sp = await props.searchParams
  if (!isUuid(id)) notFound()
  // ✏️ 정기 개선 2026-12-10 15:35: applied(지원 대기 인원) 추가 · 예전: [job, settings, allTemplates, approved, otherTpls]
  // ✏️ 정기 개선 2026-12-18 21:35: sameDay 추가 (이 공고 자신은 뺌 · 예전: [job, settings, allTemplates, approved, otherTpls, applied])
  const [job, settings, allTemplates, approved, otherTpls, applied, sameDay] = await Promise.all([
    companyJob(admin, id),
    getSettings(admin.companyId),
    db()
      .from('doc_templates')
      // ✏️ 정기 개선 2026-12-09 14:35: body도 읽어 빠진 꼭 넣을 칸(gaps)만 넘김 (글 전체는 화면에 안 보냄) · 예전: select('id, title, kind, is_default, active')
      .select('id, title, kind, is_default, active, body').eq('company_id', admin.companyId)
      .order('created_at')
      .then((r) => withTplGaps(must(r) as { id: string; title: string; kind: string; is_default: boolean; active: boolean; body: string }[])),
    // 지금 확정된 인원 (모집 인원을 그보다 적게 고치면 바로 알려 줌)
    db()
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('company_id', admin.companyId)
      .eq('job_id', id)
      .eq('status', 'approved')
      .then((r) => r.count ?? 0, () => 0),
    // 내 다른 회사의 계약서 서식 (계약서 서식이 없을 때 여기서 바로 가져오게 · 정기 개선 2026-11-25 12:35)
    otherCompanyContracts(admin),
    // ✏️ 정기 개선 2026-12-10 15:35: 지금 지원(대기) 인원 — 저장 전 '바뀐 내용을 n명에게 알려요' (이 회사 공고만 · 숫자만)
    db()
      .from('applications')
      .select('id', { count: 'exact', head: true })
      .eq('company_id', admin.companyId)
      .eq('job_id', id)
      .eq('status', 'applied')
      .then((r) => r.count ?? 0, () => 0),
    sameDayJobs(admin, id),
  ])
  if (!job) {
    // 내가 맡은 다른 회사의 공고면: 없는 화면 대신 그 회사로 바꿔서 이 화면 열기 (정기 개선 2026-11-24 05:35)
    const other = await jobInMyOtherCompany(admin, id)
    if (!other) notFound()
    return <OtherCompanyJob title="다른 회사 공고예요" company={other} now={admin.companyName} open={`/admin/jobs/${id}/edit`} />
  }
  const templates = allTemplates.filter((t) => t.active || job.required_docs.includes(t.id))
  return (
    <div className="mx-auto max-w-3xl">
      <Flash m={sp.m} />
      <Link href={`/admin/jobs/${id}`} className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
        ← 공고로 돌아가기
      </Link>
      <h1 className="mt-2 mb-4 text-2xl font-extrabold">공고 수정</h1>
      <JobForm job={job} templates={templates} otherTpls={otherTpls} defaults={{ hourly_wage: settings.default_hourly_wage, premium: settings.workplace_5plus }} approved={approved} applied={applied /* ✏️ 정기 개선 2026-12-10 15:35 */} fallbackContact={contactLabel(settings)} openSchedule={sp.open === 'schedule'} sameDay={job.status === 'cancelled' ? [] : sameDay /* ✏️ 정기 개선 2026-12-18 21:35 */} />
    </div>
  )
}
