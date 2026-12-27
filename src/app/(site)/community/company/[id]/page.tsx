import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Empty from '@/components/Empty'
// ✏️ 정기 개선 2026-12-01 12:36: 회사 첫 글자 표시 · 문의 아이콘
import CompanyMark from '@/components/CompanyMark'
import Icon from '@/components/Icon'
import { ReportButton } from '@/components/community'
import { ago, canWrite, companyReviews } from '@/lib/community'
import { db } from '@/lib/db'
import { replyMinutes, replySpan } from '@/lib/data'
import { payDays } from '@/lib/data' // ✏️ 정기 개선 2026-12-27 17:35: 보통 입금까지 걸린 날 (새로 추가)
import { payDaysText } from '@/lib/payday' // ✏️ 정기 개선 2026-12-27 17:35 (새로 추가)
import { kstDate } from '@/lib/time'
import { requireUser } from '@/lib/session'
import { isUuid } from '@/lib/validate'

export const metadata: Metadata = { title: '회사 후기' }

/** 한 회사의 후기: 평균 별점 + 별점 나눔 막대 + 최근 후기 (실제로 일한 근무자만 쓸 수 있음) */
export default async function CompanyReviewsPage(props: PageProps<'/community/company/[id]'>) {
  const { id } = await props.params
  const sp = await props.searchParams
  const sort = sp.s === 'high' || sp.s === 'low' ? sp.s : 'new'
  const user = await requireUser(`/community/company/${id}`)
  if (!isUuid(id)) notFound()
  const { data: co } = await db().from('companies').select('id, company_name, verified').eq('id', id).maybeSingle()
  const company = co as { id: string; company_name: string; verified: boolean | null } | null
  if (!company) notFound()
  // 후기와 함께: 지금 모집 중인 공고 수 · 지원에 보통 얼마 만에 답하는지 (회사를 고를 때 한눈에)
  // ✏️ 정기 개선 2026-12-27 17:35: 보통 근무 며칠 뒤 입금했는지 (이 회사 지급 기록의 중간값 · 숫자 하나만) — 아래 Promise.all과 함께 읽음 (새로 추가)
  const payDaysP = payDays(id).catch(() => null)
  const [{ avg, count, recent }, openN, replyMin, toReview] = await Promise.all([
    companyReviews(id, 50),
    db()
      .from('jobs')
      .select('id', { count: 'exact', head: true })
      .eq('company_id', id)
      .eq('audience', 'worker')
      .eq('status', 'open')
      .gte('end_date', kstDate())
      .then((r) => r.count ?? 0),
    replyMinutes(id).catch(() => null),
    // 내가 이 회사에서 일을 마친 공고 중 아직 후기를 안 쓴 가장 최근 것 (지난 근무를 찾아 들어가지 않고 바로 쓰게 · 내 기록만)
    canWrite(user) ? reviewableJob(user.id, id).catch(() => null) : null,
  ])
  // ✏️ 정기 개선 2026-12-01 12:36: 이 회사에 지원한 근무자는 후기 화면에서도 '내 지원 · 확정 n건 → 내 근무' + 이 회사 '문의'
  //   (공고 모음 화면의 회사 카드와 같은 줄 · 같은 기준: 근무자 공고 · 취소 안 됨 · 아직 안 끝남) — 후기를 보다가 바로 묻거나 내 근무로 가게
  //   읽는 것: 내 지원 · 이 회사 담당자가 나에게 보낸 안 읽은 답장 수만 (다른 사람 것 없음)
  const today = kstDate()
  const here = (
    await db()
      .from('applications')
      .select('status, job:jobs(end_date, status, company_id, audience)')
      .eq('user_id', user.id)
      .then(
        (r) => (r.data ?? []) as unknown as { status: string; job: { end_date: string; status: string; company_id: string; audience: string | null } | null }[],
        () => [],
      )
  ).filter((r) => r.job && r.job.company_id === id && (r.job.audience ?? 'worker') === 'worker' && r.job.status !== 'cancelled' && r.job.end_date >= today)
  const hereApproved = here.filter((r) => r.status === 'approved').length
  const hereWaiting = here.filter((r) => r.status === 'applied').length
  const coUnread =
    hereApproved + hereWaiting > 0
      ? await db()
          .from('messages')
          .select('id', { count: 'exact', head: true })
          .eq('thread_user_id', user.id)
          .eq('company_id', id)
          .eq('from_admin', true)
          .is('read_at', null)
          .then(
            (r) => r.count ?? 0,
            () => 0,
          )
      : 0
  const payD = await payDaysP // ✏️ 정기 개선 2026-12-27 17:35 (새로 추가)
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, k: recent.filter((r) => r.rating === n).length }))
  // 정렬: 최신 · 별점 높은 · 별점 낮은 (같으면 최신 먼저)
  const shown = [...recent].sort((a, b) => (sort === 'high' ? b.rating - a.rating : sort === 'low' ? a.rating - b.rating : 0) || b.created_at.localeCompare(a.created_at))

  return (
    <div className="space-y-4">
      <Link href="/community?c=review" className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
        ← 회사 후기
      </Link>
      <section className="card space-y-4" data-company-rating>
        <div className="flex items-center gap-3">
          {/* ✏️ 정기 개선 2026-12-01 12:36: 🏢 그림 대신 회사 이름 첫 글자 (문의함·공고 모음·내 정보와 같은 표시 — 여러 회사 중 어느 회사인지 한눈에)
              · 열 때 0.25초 톡 · 움직임 줄이기면 없음 */}
          <CompanyMark name={company.company_name} className="size-11 animate-pop rounded-full text-lg [animation-duration:250ms] motion-reduce:animate-none" />
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-xl font-extrabold">{company.company_name}</h1>
          </div>
          <Link href={`/?co=${company.id}`} className="shrink-0 text-sm font-semibold text-brand-600">
            공고 보기
          </Link>
        </div>
        {/* 회사를 고를 때 한눈에: 짧은 칩 한 줄 (확인된 회사 · 모집 중 n개 · 보통 n시간 내 답변) — 360px에서 한 줄에 들어가게 짧게 */}
        {/* ✏️ 정기 개선 2026-12-27 17:35: 조건에 '|| payD != null' 더함 (예전: 확인·모집·답변 셋만) */}
        {(company.verified === true || openN > 0 || replyMin != null || payD != null) && (
          <div className="-mt-1 flex flex-wrap gap-1.5" data-company-facts>
            {company.verified === true && <span className="badge bg-emerald-50 text-emerald-700">✓ 확인된 회사</span>}
            {openN > 0 && (
              <Link href={`/?co=${company.id}`} className="badge bg-brand-50 text-brand-700" data-company-open>
                모집 중 {openN}개
              </Link>
            )}
            {replyMin != null && (
              <span className="badge bg-bg text-sub" data-company-reply title="지원하면 결과를 알려 주기까지 보통 걸린 시간 (최근 90일)">
                보통 {replySpan(replyMin)} 내 답변
              </span>
            )}
            {/* ✏️ 정기 개선 2026-12-27 17:35 (새로 추가): '💰 보통 근무 3일 뒤 입금' — 이 회사 최근 120일 지급 기록의 중간값 (3번 넘게 있을 때만) · 열 때 0.25초 톡 · 움직임 줄이기면 없음 */}
            {payD != null && (
              <span
                className="badge animate-pop bg-amber-50 text-amber-800 [animation-duration:250ms] motion-reduce:animate-none"
                data-company-paydays={payD}
                title="근무한 날부터 급여를 넣기까지 보통 걸린 날 (최근 120일 지급 기록)"
              >
                💰 보통 {payDaysText(payD)}
              </span>
            )}
          </div>
        )}
        {/* ✏️ 정기 개선 2026-12-01 12:36: 이 회사에 지원한 근무자만 — 내 지원 현황(확정·대기) → 내 근무 · 이 회사 문의 (안 읽은 답장 수 톡) */}
        {hereApproved + hereWaiting > 0 && (
          <div className="flex gap-2" data-company-here>
            <Link href="/me" className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl bg-bg px-3.5 py-2.5 text-sm transition active:scale-[0.98]" data-company-mine>
              <span className="min-w-0 truncate">
                <b className="font-semibold">내 지원</b>
                {hereApproved > 0 && (
                  <>
                    {' · '}
                    <span className="font-semibold text-emerald-600">확정 {hereApproved}건</span>
                  </>
                )}
                {hereWaiting > 0 && ` · 대기 ${hereWaiting}건`}
              </span>
              <span className="shrink-0 font-bold whitespace-nowrap text-brand-600">내 근무 →</span>
            </Link>
            <Link
              href={`/me/chat?co=${company.id}`}
              className="relative flex shrink-0 items-center gap-1 rounded-xl bg-bg px-3 text-sm font-semibold text-sub transition active:scale-[0.96]"
              aria-label={coUnread > 0 ? `${company.company_name}에 문의 · 안 읽은 답장 ${coUnread}개` : `${company.company_name}에 문의`}
              data-company-ask={coUnread}
            >
              <Icon name="chat" className="text-brand-600" />
              문의
              {coUnread > 0 && (
                <span
                  aria-hidden
                  className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 animate-pop place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white tabular-nums [animation-duration:250ms] motion-reduce:animate-none"
                >
                  {coUnread > 9 ? '9+' : coUnread}
                </span>
              )}
            </Link>
          </div>
        )}
        {count > 0 && (
          <div className="flex items-center gap-5">
            <div className="shrink-0 text-center">
              <p className="text-4xl font-extrabold tabular-nums" data-avg>
                {avg.toFixed(1)}
              </p>
              <p className="text-sm text-amber-500" aria-hidden>
                {'★'.repeat(Math.round(avg))}
                <span className="text-line">{'★'.repeat(5 - Math.round(avg))}</span>
              </p>
              <p className="text-xs text-mute">후기 {count}개</p>
            </div>
            <ul className="min-w-0 flex-1 space-y-1">
              {dist.map(({ n, k }) => (
                <li key={n} className="flex items-center gap-2 text-xs text-mute">
                  <span className="w-3 shrink-0 tabular-nums">{n}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-bg">
                    <span className="block h-full origin-left animate-grow rounded-full bg-amber-400" style={{ width: `${recent.length ? (k / recent.length) * 100 : 0}%` }} />
                  </span>
                  <span className="w-5 shrink-0 text-right tabular-nums">{k}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {recent.length === 0 ? (
        <Empty icon="⭐" sticker="thanks" title="아직 후기가 없어요">
          {toReview ? (
            <span className="flex flex-col items-center gap-2">
              <span>이 회사에서 일한 경험을 처음으로 남겨 주세요</span>
              <Link href={`/me/review/${toReview.id}`} className="btn-primary btn-sm animate-pop" data-review-cta>
                ⭐ 후기 쓰기
              </Link>
              <span className="max-w-full truncate text-xs text-mute" data-review-cta-job>
                {toReview.title}
              </span>
            </span>
          ) : (
            <>
              이 회사에서 일했다면 <Link href="/me/history" className="font-semibold whitespace-nowrap text-brand-600">지난 근무</Link>에서 첫 후기를 남겨 주세요.
            </>
          )}
        </Empty>
      ) : (
        <>
        {/* 일한 공고 후기가 아직 없으면: 목록 위 한 줄 (누르면 바로 후기 쓰기) */}
        {toReview && (
          <Link href={`/me/review/${toReview.id}`} className="card-link flex min-w-0 items-center gap-3 px-4 py-3 animate-pop" data-review-cta>
            <span aria-hidden className="shrink-0 text-lg">
              ⭐
            </span>
            <span className="min-w-0 flex-1">
              <b className="block text-sm font-semibold">내 후기 남기기</b>
              <span className="block truncate text-xs text-mute" data-review-cta-job>
                {toReview.title}
              </span>
            </span>
            <span className="shrink-0 text-sm font-semibold text-brand-600">쓰기 →</span>
          </Link>
        )}
        {recent.length > 1 && (
          <nav aria-label="정렬" className="flex gap-2" data-review-sort>
            {(
              [
                ['new', '최신순'],
                ['high', '별점 높은순'],
                ['low', '별점 낮은순'],
              ] as const
            ).map(([k, label]) => (
              <Link
                key={k}
                href={k === 'new' ? `/community/company/${company.id}` : `/community/company/${company.id}?s=${k}`}
                aria-current={sort === k ? 'page' : undefined}
                className={`rounded-full px-3 py-1.5 text-xs font-bold ring-1 transition active:scale-95 ${sort === k ? 'bg-ink text-white ring-ink' : 'bg-white text-sub ring-line'}`}
              >
                {label}
              </Link>
            ))}
          </nav>
        )}
        <ul className="stagger space-y-2" data-review-list>
          {shown.map((r) => (
            <li key={r.id} className="card space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-amber-500" aria-label={`별점 ${r.rating}점`}>
                  {'★'.repeat(r.rating)}
                  <span className="text-line">{'★'.repeat(5 - r.rating)}</span>
                </span>
                <span className="text-xs text-mute">{ago(r.created_at)}</span>
              </div>
              <p className="text-[15px] whitespace-pre-wrap break-words">{r.body}</p>
              <div className="flex items-center justify-between gap-2">
                <p className="min-w-0 truncate text-xs text-mute">
                  {r.nick} · {r.jobTitle}
                </p>
                {r.author_id !== user.id && <ReportButton target="review" id={r.id} />}
              </div>
            </li>
          ))}
        </ul>
        </>
      )}
    </div>
  )
}

/**
 * 이 회사에서 내가 하루 이상 일을 마친(퇴근 기록 있는) 공고 중 아직 후기를 안 쓴 가장 최근 공고.
 * 지난 근무의 '후기 쓰기'와 같은 기준 (출근 기록 · 첫날이 진행 중이기만 하면 빼기) · 내 출퇴근·내 후기만 읽음
 */
async function reviewableJob(userId: string, companyId: string): Promise<{ id: string; title: string } | null> {
  const { data } = await db()
    .from('attendance')
    .select('job_id, work_date, clock_out')
    .eq('user_id', userId)
    .eq('company_id', companyId)
    .not('clock_in', 'is', null)
    .order('work_date', { ascending: false })
    .limit(100)
  const rows = ((data ?? []) as { job_id: string; work_date: string; clock_out: string | null }[])
    .filter((a) => a.clock_out)
    .sort((a, b) => b.work_date.localeCompare(a.work_date))
  const ids = [...new Set(rows.map((a) => a.job_id))]
  if (!ids.length) return null
  const [{ data: done }, { data: jobs }] = await Promise.all([
    db().from('company_reviews').select('job_id').eq('author_id', userId).in('job_id', ids),
    db().from('jobs').select('id, title, company_id').in('id', ids),
  ])
  const reviewed = new Set(((done ?? []) as { job_id: string }[]).map((r) => r.job_id))
  const byId = new Map(((jobs ?? []) as { id: string; title: string; company_id: string }[]).filter((j) => j.company_id === companyId).map((j) => [j.id, j]))
  const id = ids.find((j) => !reviewed.has(j) && byId.has(j))
  return id ? { id, title: byId.get(id)!.title } : null
}
