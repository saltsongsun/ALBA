import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { joinNow } from '@/app/actions/worker'
import Icon from '@/components/Icon'
import { wageBadge } from '@/components/JobCard'
import { SubmitButton } from '@/components/ui'
import { getJob, getSettings } from '@/lib/data'
import { workerInCompany } from '@/lib/company'
import { db } from '@/lib/db'
import { scheduleText } from '@/lib/docs'
import { joinOk } from '@/lib/emergency'
import { getUser } from '@/lib/session'
import { dateList, fmtDate, fmtDateRange, kstDate } from '@/lib/time' // ✏️ 정기 개선 2026-12-05 07:36: dateList·fmtDateRange 추가 (예전: fmtDate, kstDate)
import { isUuid } from '@/lib/validate'

export const metadata: Metadata = { title: '긴급 투입' }

/** 현장 QR로 들어온 긴급 투입 인력: 가입·로그인 → 바로 합류(확정) */
export default async function JoinPage(props: PageProps<'/join/[id]'>) {
  const { id } = await props.params
  const sp = await props.searchParams
  if (!isUuid(id)) notFound()
  const code = typeof sp.c === 'string' ? sp.c.slice(0, 40) : ''
  const [job, user] = await Promise.all([getJob(id), getUser()])
  if (!job || job.status === 'draft') notFound()
  // 현장 QR로 처음 오는 사람도 어느 회사에 합류하는지 알게 (여러 회사가 함께 쓰는 앱 · 합류하면 그 회사가 내 정보를 봄)
  const [company, known] = await Promise.all([
    getSettings(job.company_id).catch(() => null),
    user ? workerInCompany(job.company_id, user.id).catch(() => true) : true,
  ])
  const ok = joinOk(job, code)
  // ✏️ 정기 개선 2026-12-05 07:36: QR이 안 될 때 '왜'를 나눠서 (QR 코드 확인 joinOk는 그대로 · 공고의 날짜·상태만 봄)
  //   code: 행사 날인데 QR이 맞지 않음 (QR은 날마다 바뀜 → 어제 찍은 QR 등) · future: 아직 행사 날이 아님 · ended: 지난 행사 또는 끝·취소된 공고
  //   예전: 이유와 상관없이 늘 'QR이 만료됐어요 · 행사 당일에만 쓸 수 있어요' 한 가지 (다음에 할 일 없음)
  const today = kstDate()
  const onDay = dateList(job.start_date, job.end_date).includes(today)
  const why: 'code' | 'future' | 'ended' | null = ok
    ? null
    : !['open', 'closed'].includes(job.status) || job.end_date < today
      ? 'ended'
      : !onDay
        ? 'future'
        : 'code'
  const dLeft = why === 'future' ? Math.round((Date.parse(job.start_date) - Date.parse(today)) / 86_400_000) : 0
  const here = `/join/${job.id}?c=${encodeURIComponent(code)}`
  const app = user
    ? ((await db().from('applications').select('status').eq('job_id', job.id).eq('user_id', user.id).maybeSingle()).data as { status: string } | null)
    : null

  return (
    <div className="space-y-4">
      <div className="card space-y-2 text-center">
        <p className="text-sm font-bold text-rose-600">🚨 현장 긴급 투입</p>
        <h1 className="text-xl font-extrabold">{job.title}</h1>
        {company?.company_name && (
          <p className="text-sm font-semibold text-sub" data-join-company>
            🏢 {company.company_name}
          </p>
        )}
        {/* ✏️ 정기 개선 2026-12-05 07:36: 오늘이 행사 날이 아니면 오늘 날짜 대신 이 행사의 날짜 (+ 'D-n')
            예전: 늘 오늘 날짜 ({fmtDate(kstDate())}) — 12/7 행사를 12/5에 열면 '12/5(토) 09:00~18:00'처럼 틀린 날로 보였음 */}
        <p className="text-sm text-sub" data-join-date>
          {onDay ? fmtDate(today) : fmtDateRange(job.start_date, job.end_date)} {scheduleText(job)}
          {job.location_name && ` · ${job.location_name}`}
          {why === 'future' && dLeft > 0 && (
            <b className="ml-1.5 inline-block animate-pop rounded-full bg-brand-50 px-1.5 py-px text-xs font-bold whitespace-nowrap text-brand-700 [animation-duration:250ms] motion-reduce:animate-none" data-join-dday>
              D-{dLeft}
            </b>
          )}
        </p>
        <p className="font-bold">{wageBadge(job)}</p>
      </div>
      {!ok ? (
        // ✏️ 정기 개선 2026-12-05 07:36: 이유마다 제목·한 줄 안내 + 다음에 할 일 (모집 중이면 공고에서 지원 · 끝났으면 다른 알바) · 아이콘과 함께 톡 (0.25초, 움직임 줄이기면 끔)
        //   예전: <div className="card py-8 text-center"><p>QR이 만료됐어요</p><p>긴급 투입 QR은 행사 당일에만 쓸 수 있어요. 현장 담당자에게 새 QR을 보여 달라고 해 주세요.</p></div>
        <div className="card space-y-3 py-7 text-center" data-join-why={why ?? ''}>
          <span
            aria-hidden
            className={`mx-auto grid size-12 animate-pop place-items-center rounded-2xl text-2xl [animation-duration:250ms] motion-reduce:animate-none ${
              why === 'future' ? 'bg-brand-50 text-brand-600' : why === 'ended' ? 'bg-bg text-mute' : 'bg-amber-50 text-amber-600'
            }`}
          >
            <Icon name={why === 'future' ? 'calendar' : why === 'ended' ? 'flag' : 'qr'} />
          </span>
          <div>
            <p className="font-bold">{why === 'future' ? '아직 행사 날이 아니에요' : why === 'ended' ? '끝난 행사예요' : 'QR이 만료됐어요'}</p>
            <p className="mt-1 text-sm text-balance text-sub">
              {why === 'future'
                ? '긴급 투입 QR은 행사 날에만 쓸 수 있어요.'
                : why === 'ended'
                  ? '이 행사의 긴급 투입은 끝났어요.'
                  : 'QR은 날마다 바뀌어요. 현장 담당자에게 오늘 QR을 다시 보여 달라고 해 주세요.'}
            </p>
          </div>
          {why === 'ended' ? (
            <Link href="/" className="btn-gray w-full" data-join-next="jobs">
              모집 중인 알바 보기
            </Link>
          ) : job.status === 'open' ? (
            // 모집 중인 공고면 QR 없이도 공고에서 지원할 수 있음 (확정은 담당자가)
            <Link href={`/jobs/${job.id}`} className={`${why === 'future' ? 'btn-primary' : 'btn-gray'} w-full`} data-join-next="job">
              {why === 'future' ? '공고에서 미리 지원하기' : '공고에서 지원하기'}
            </Link>
          ) : null}
        </div>
      ) : !user ? (
        <div className="card space-y-3 text-center">
          <p className="font-semibold">처음이면 1분 가입, 가입했으면 로그인하면 바로 합류돼요</p>
          <div className="grid grid-cols-2 gap-2">
            <Link href={`/signup?type=worker&next=${encodeURIComponent(here)}`} className="btn-primary">
              1분 가입
            </Link>
            <Link href={`/login?next=${encodeURIComponent(here)}`} className="btn-gray">
              로그인
            </Link>
          </div>
        </div>
      ) : app?.status === 'approved' ? (
        <div className="card space-y-3 text-center">
          <p className="font-bold">이미 근무가 확정됐어요</p>
          <Link href="/me" className="btn-primary w-full">
            내 근무에서 출근하기
          </Link>
        </div>
      ) : (
        <form action={joinNow.bind(null, job.id, code)} className="card space-y-3 text-center">
          <p className="font-semibold">{user.name}님, 지금 바로 합류할까요?</p>
          <p className="text-sm text-sub">합류하면 근무가 확정돼요. 근로계약서 등 서류에 서명한 뒤 출근 버튼을 눌러 주세요.</p>
          {/* 이 회사와 처음이면: 합류하면 담당자가 내 정보를 본다는 것을 미리 (공고 지원 칸과 같은 안내) */}
          {!known && company?.company_name && (
            <p className="rounded-xl bg-bg px-3.5 py-2.5 text-left text-sm text-sub" data-join-first>
              <b className="font-semibold text-ink">{company.company_name}</b> · 처음 일하는 회사예요
              <span className="block text-xs">합류하면 이 회사 담당자가 내 정보를 봐요</span>
            </p>
          )}
          <SubmitButton className="btn-primary w-full py-3.5 text-base" pendingText="합류 중…">
            바로 합류하기
          </SubmitButton>
        </form>
      )}
    </div>
  )
}
