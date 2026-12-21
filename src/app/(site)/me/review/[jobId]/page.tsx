import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CompanyLabel } from '@/components/CompanyMark' // ✏️ 정기 개선 2026-12-21 16:35: 회사 줄 → CompanyLabel (예전: import CompanyMark from '@/components/CompanyMark')
import { ReviewForm } from '@/components/community'
import { canWrite, workedJob } from '@/lib/community'
import { reviewQueue } from '@/lib/community' // ✏️ 정기 개선 2026-12-21 16:35: '다음 후기' (새로 추가)
import { fmtDate } from '@/lib/time' // ✏️ 정기 개선 2026-12-21 16:35: '다음 후기' 근무 날 (새로 추가)
import { db } from '@/lib/db'
import { requireUser } from '@/lib/session'
import { isUuid } from '@/lib/validate'

export const metadata: Metadata = { title: '후기 남기기' }

/** 일한 공고의 회사·행사 후기 (공고마다 하나, 고칠 수 있음) */
export default async function ReviewPage(props: PageProps<'/me/review/[jobId]'>) {
  const { jobId } = await props.params
  const user = await requireUser(`/me/review/${jobId}`)
  if (!isUuid(jobId)) notFound()
  const [{ data: job }, worked, { data: mine }] = await Promise.all([
    db().from('jobs').select('id, title, company_id, company:companies(company_name)').eq('id', jobId).maybeSingle(),
    workedJob(user.id, jobId),
    db().from('company_reviews').select('rating, body, author_id, job_id').eq('job_id', jobId).eq('author_id', user.id).maybeSingle(),
  ])
  const j = job as { id: string; title: string; company_id: string; company?: { company_name: string } | null } | null
  if (!j) notFound()
  const had = mine as { rating: number; body: string } | null
  // ✏️ 정기 개선 2026-12-21 16:35 (새로 추가): 남긴 뒤 보여 줄 '다음 후기' — 내 근무만 (여러 회사) · 쓸 수 있는 사람만 읽음
  const queue = canWrite(user) && worked ? await reviewQueue(user.id, j.id) : { items: [], total: 0 }
  const next = queue.items.map((n) => ({ jobId: n.jobId, title: n.title, company: n.company, when: `${fmtDate(n.workDate)} 근무` }))
  return (
    <div className="space-y-4">
      <Link href="/me/history" className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
        ← 지난 근무
      </Link>
      <div>
        <h1 className="text-2xl font-extrabold">{had ? '내 후기 고치기' : '후기 남기기'}</h1>
        {/* 어느 회사·어느 일 후기인지: 회사(첫 글자 표시)는 한 줄, 공고 이름은 그 아래 (360px에서 '· 🏢'만 남고 회사 이름이 다음 줄로 넘어가지 않게) */}
        {/* ✏️ 정기 개선 2026-12-21 16:35: 다른 근무자 화면처럼 부르는 이름만 크게 (법인 표시는 1px 안쪽) + 표시 0.25초 톡 (움직임 줄이기면 바로)
            예전: <CompanyMark name={…} className="size-5 rounded-md text-[11px]" /><span className="min-w-0 truncate font-semibold">{j.company.company_name}</span> */}
        {j.company?.company_name && (
          <p className="mt-2 flex min-w-0 items-center gap-1.5 text-sm text-sub" data-review-company>
            <CompanyLabel
              name={j.company.company_name}
              markClass="size-5 rounded-md text-[11px] animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none"
              className="font-semibold"
            />
          </p>
        )}
        <p className="mt-0.5 text-sm font-semibold text-pretty text-ink" data-review-job>
          {j.title}
        </p>
      </div>
      {!canWrite(user) ? (
        <p className="card text-sm text-sub">회사 관리자·외주 업체 계정은 후기를 쓸 수 없어요.</p>
      ) : !worked ? (
        <p className="card text-sm text-sub" data-review-blocked>
          이 공고에서 출근 기록이 있는 근무자만 후기를 쓸 수 있어요.
        </p>
      ) : (
        <>
          <p className="rounded-2xl bg-bg px-4 py-3 text-sm text-sub">🙈 후기는 실명 대신 별명으로 보여요. 회사는 누가 썼는지 알 수 없어요.</p>
          <div className="card">
            {/* ✏️ 정기 개선 2026-12-21 16:35: next·nextTotal 추가 (예전: <ReviewForm jobId={j.id} rating={had?.rating} body={had?.body} />) */}
            <ReviewForm jobId={j.id} rating={had?.rating} body={had?.body} next={next} nextTotal={queue.total} />
          </div>
          <Link href={`/community/company/${j.company_id}`} className="block text-center text-sm font-semibold text-brand-600">
            이 회사 후기 모두 보기 →
          </Link>
        </>
      )}
    </div>
  )
}
