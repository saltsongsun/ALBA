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
import { recentJobValues } from '@/lib/recent-job' // ✏️ 정기 개선 2026-12-26 08:35: 집결 장소가 비었을 때 '최근' 칩 (새로 추가)
import { requireAdmin } from '@/lib/session'
import { isUuid } from '@/lib/validate'
import CopyOrigin from '@/components/CopyOrigin' // ✏️ 정기 개선 2027-01-01 11:35: 다른 회사로 복사한 뒤 '지금 ‘둘째’ 화면 · ‹ 본사 원래 공고' (새 파일)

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
  // ✏️ 정기 개선 2026-12-26 08:35 — 새로 추가: 집결 장소가 비어 있을 때만 이 회사 지난 공고에 쓴 집결 장소 (최근 것부터 겹치지 않게 2개 · 이 공고는 뺌 · 못 읽으면 칩 없음)
  //   관리자 홈 '집결 장소 없음 · 오늘/내일 근무'를 눌러 여기(#meeting_point)로 오면 다시 치지 않고 눌러서 넣게 (새 공고 '최근' 칩과 같은 규칙 · 이 회사 공고만)
  const meetingRecent: string[] = job.meeting_point?.trim()
    ? []
    : await db()
        .from('jobs')
        .select('meeting_point, created_at, company_id')
        .eq('company_id', admin.companyId)
        .neq('id', id)
        .order('created_at', { ascending: false })
        .limit(20)
        .then(
          (r) =>
            recentJobValues(
              ((r.data ?? []) as { meeting_point: string | null; created_at: string; company_id: string }[]).filter((j) => j.company_id === admin.companyId) as unknown as Parameters<typeof recentJobValues>[0],
            ).meetings ?? [],
          () => [],
        )
  // ✏️ 정기 개선 2027-01-01 11:35 — 새로 추가: '다른 회사로 복사'로 막 온 화면(?from=원래 공고)이면 원래 공고의 회사를 서버에서 다시 읽음
  //   내가 대표·관리자인 다른 회사(최고 관리자 권한으로만 보이는 회사·지금 회사 제외) 공고일 때만 줄을 그림 · 주소를 고쳐 넣은 번호·남의 회사 공고는 아무것도 안 보임 (못 읽어도 없음)
  const fromId = typeof sp.from === 'string' && isUuid(sp.from) && sp.from !== id ? sp.from : null
  const mineOther = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
  const origin =
    fromId && mineOther.length
      ? await db()
          .from('jobs')
          .select('id, company_id')
          .eq('id', fromId)
          .in(
            'company_id',
            mineOther.map((c) => c.id),
          )
          .maybeSingle()
          .then(
            (r) => {
              const row = r.data as { id: string; company_id: string } | null
              const co = row && mineOther.find((c) => c.id === row.company_id)
              return row && co ? { jobId: row.id, companyId: co.id, companyName: co.name } : null
            },
            () => null,
          )
      : null
  // ✏️ 정기 개선 2027-01-01 15:35 (새로 추가): 현장 담당자 '나로 채우기'에 쓸 내 이름·번호 (새 공고 화면과 같은 규칙 · 운영자가 둘러볼 때·번호 없으면 없음)
  const myRole = admin.companies.find((c) => c.id === admin.companyId)?.role
  const myFill = myRole && myRole !== 'super' && admin.phone ? { name: admin.name, phone: admin.phone } : undefined
  return (
    <div className="mx-auto max-w-3xl">
      <Flash m={sp.m} />
      <Link href={`/admin/jobs/${id}`} className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
        ← 공고로 돌아가기
      </Link>
      {origin && <CopyOrigin now={admin.companyName} from={origin} />}
      <h1 className="mt-2 mb-4 text-2xl font-extrabold">공고 수정</h1>
      {/* ✏️ 정기 개선 2027-01-01 15:35: me 추가 (현장 담당자 두 칸이 비었을 때 '나로 채우기' · 이 회사 관리자로 들어온 경우만) — 나머지 속성은 예전 그대로 */}
      <JobForm me={myFill} job={job} templates={templates} otherTpls={otherTpls} defaults={{ hourly_wage: settings.default_hourly_wage, premium: settings.workplace_5plus }} approved={approved} applied={applied /* ✏️ 정기 개선 2026-12-10 15:35 */} fallbackContact={contactLabel(settings)} openSchedule={sp.open === 'schedule'} sameDay={job.status === 'cancelled' ? [] : sameDay /* ✏️ 정기 개선 2026-12-18 21:35 */} meetingRecent={meetingRecent /* ✏️ 정기 개선 2026-12-26 08:35 */} />
    </div>
  )
}
