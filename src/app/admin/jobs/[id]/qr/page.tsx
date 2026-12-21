import Icon from '@/components/Icon'
import LiveNumber from '@/components/LiveNumber'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import QRCode from 'qrcode'
import AutoRefresh from '@/components/AutoRefresh'
import OtherCompanyJob from '@/components/OtherCompanyJob'
import QrBig from '@/components/QrBig' // ✏️ 정기 개선 2026-12-08 02:35
import { CopyButton, PrintButton } from '@/components/ui'
import { companyJob, jobInMyOtherCompany } from '@/lib/company'
import { getSettings } from '@/lib/data'
import { db, must } from '@/lib/db'
import { scheduleText } from '@/lib/docs'
import { EMERGENCY_MEMO, joinCode } from '@/lib/emergency'
import { requireAdmin, siteOrigin } from '@/lib/session'
// ✏️ 정기 개선 2026-12-12 14:35: fmtDateRange 추가 (행사 날이 아니면 머리 줄에 행사 날짜) · 예전: dateList, fmtDate, kstDate, kstTime
import { dateList, fmtDate, fmtDateRange, kstDate, kstTime } from '@/lib/time'
import { isUuid } from '@/lib/validate'
import { jobDay } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)

export const metadata: Metadata = { title: '긴급 투입 QR' }

/** 행사 중 긴급 투입: 이 QR을 새 인력이 찍으면 가입·로그인 후 바로 확정 (오늘만 쓸 수 있는 코드) */
export default async function EmergencyQrPage(props: PageProps<'/admin/jobs/[id]/qr'>) {
  const admin = await requireAdmin()
  const { id } = await props.params
  if (!isUuid(id)) notFound()
  const job = await companyJob(admin, id)
  if (!job) {
    // 띄워 둔 QR 화면에서 다른 회사로 바꿨거나 즐겨찾기로 열었을 때: 내가 맡은 회사 공고면 그 회사로 바꿔서 다시 열기 (정기 개선 2026-11-24 05:35)
    const other = await jobInMyOtherCompany(admin, id)
    if (!other) notFound()
    return <OtherCompanyJob title="다른 회사 공고예요" company={other} now={admin.companyName} open={`/admin/jobs/${id}/qr`} />
  }
  const today = kstDate()
  const active = ['open', 'closed'].includes(job.status) && dateList(job.start_date, job.end_date).includes(today)
  // ✏️ 정기 개선 2026-12-12 14:35: QR을 못 만들 때 '왜'와 '다음에 할 일'을 나눠서 (QR을 만드는 조건 active는 그대로 · 공고의 날짜·상태만 봄)
  //   cancelled: 취소된 공고 · draft: 임시저장 공고 · ended: 끝낸 공고 또는 지난 행사 · future: 아직 행사 날이 아님
  //   예전: 이유와 상관없이 늘 '긴급 투입 QR은 행사 날(진행 중인 공고)에만 만들 수 있어요.' 한 줄 (언제 되는지·다음에 할 일 없음)
  const onDay = dateList(job.start_date, job.end_date).includes(today)
  const why: 'cancelled' | 'draft' | 'ended' | 'future' | null = active
    ? null
    : job.status === 'cancelled'
      ? 'cancelled'
      : job.status === 'draft'
        ? 'draft'
        : job.status === 'done' || job.end_date < today
          ? 'ended'
          : today < job.start_date
            ? 'future'
            : null
  const dLeft = why === 'future' ? Math.round((Date.parse(job.start_date) - Date.parse(today)) / 86_400_000) : 0
  const whyCard = why
    ? {
        future: { icon: 'calendar' as const, tone: 'bg-brand-50 text-brand-600', title: '행사 날에 열면 QR이 생겨요', sub: `QR은 그날만 쓸 수 있어요. ${fmtDate(job.start_date)} 행사 날에 이 화면을 다시 열어 주세요.`, href: `/admin/jobs/${job.id}?tab=apps`, label: '지원자 보기' },
        ended: { icon: 'flag' as const, tone: 'bg-bg text-mute', title: '끝난 행사예요', sub: '이 행사의 긴급 투입은 끝났어요.', href: `/admin/jobs/${job.id}?tab=pay`, label: '정산 보기' },
        cancelled: { icon: 'close' as const, tone: 'bg-rose-50 text-rose-600', title: '취소된 공고예요', sub: '취소된 공고는 QR을 만들 수 없어요.', href: `/admin/jobs/${job.id}`, label: '공고로 돌아가기' },
        draft: { icon: 'pen' as const, tone: 'bg-amber-50 text-amber-600', title: '임시저장한 공고예요', sub: "공고 상태를 '모집중'으로 올리면 행사 날에 QR을 쓸 수 있어요.", href: `/admin/jobs/${job.id}/edit`, label: '공고 고치기' },
      }[why]
    : null
  const url = `${await siteOrigin()}/join/${job.id}?c=${joinCode(job.id, today)}`
  // 현장에 붙인 QR 종이에도 어느 회사인지 (여러 회사가 같은 행사장에 있을 때 헷갈리지 않게)
  const company = await getSettings(job.company_id).catch(() => null)
  const svg = active ? await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#191f28', light: '#ffffff' } }) : ''
  const joined = active
    ? (must(
        await db()
          .from('applications')
          .select('user_id, decided_at, admin_memo, user:users(name)').eq('company_id', admin.companyId)
          .eq('job_id', job.id)
          .eq('status', 'approved')
          .eq('admin_memo', EMERGENCY_MEMO),
      ) as unknown as { user_id: string; decided_at: string | null; admin_memo: string | null; user: { name: string } | null }[]).filter(
        (a) => a.admin_memo === EMERGENCY_MEMO && a.decided_at && kstDate(a.decided_at) === today,
      )
    : []
  // 합류한 사람의 진행 상태: 서명 대기 → 서명 완료 → 근무 중
  const joinedIds = joined.map((a) => a.user_id)
  const [pendingDocs, todayAtts] = joinedIds.length
    ? await Promise.all([
        db()
          .from('signed_docs')
          .select('user_id').eq('company_id', admin.companyId)
          .eq('job_id', job.id)
          .eq('status', 'pending')
          .in('user_id', joinedIds)
          .then((r) => must(r) as { user_id: string }[]),
        db()
          .from('attendance')
          .select('user_id, clock_out').eq('company_id', admin.companyId)
          .eq('job_id', job.id)
          .eq('work_date', today)
          .in('user_id', joinedIds)
          .then((r) => must(r) as { user_id: string; clock_out: string | null }[]),
      ])
    : [[], []]
  const stateOf = (uid: string) => {
    const att = todayAtts.find((a) => a.user_id === uid)
    if (att) return att.clock_out ? { label: '근무 종료', cls: 'bg-gray-100 text-sub' } : { label: '근무 중', cls: 'bg-emerald-50 text-emerald-700' }
    const n = pendingDocs.filter((d) => d.user_id === uid).length
    return n ? { label: `서명 대기 ${n}건`, cls: 'bg-amber-50 text-amber-700' } : { label: '출근 전', cls: 'bg-brand-50 text-brand-700' }
  }

  return (
    <div className="space-y-4">
      <Link href={`/admin/jobs/${job.id}?tab=att`} className="tap no-print text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
        ← 출퇴근으로
      </Link>
      <div className="print-sheet card mx-auto max-w-md space-y-4 text-center">
        <p className="flex items-center justify-center gap-1 text-sm font-bold text-rose-600">
          <Icon name="qr" /> 긴급 투입
        </p>
        <h1 className="text-xl font-extrabold">{job.title}</h1>
        {company?.company_name && (
          <p className="-mt-2 text-sm font-semibold text-sub" data-qr-company>
            🏢 {company.company_name}
          </p>
        )}
        {/* ✏️ 정기 개선 2026-12-12 14:35: 오늘이 행사 날이 아니면 오늘 날짜 대신 이 행사의 날짜 (+ 아직 전이면 'D-n' 0.25초 톡 · 움직임 줄이기면 없음)
            예전: <p className="text-sm text-sub">{fmtDate(today)} {scheduleText(job)}…</p> — 12/14 행사를 12/12에 열면 '12/12(토) 09:00~18:00'처럼 틀린 날로 보였음 */}
        <p className="text-sm text-sub" data-qr-date>
          {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 행사 날이면 오늘 시간 (예전: scheduleText(job)) */}
          {onDay ? fmtDate(today) : fmtDateRange(job.start_date, job.end_date)} {scheduleText(onDay ? { ...job, ...jobDay(job, today) } : job)}
          {job.location_name && ` · ${job.location_name}`}
          {why === 'future' && dLeft > 0 && (
            <b className="ml-1.5 inline-block animate-pop rounded-full bg-brand-50 px-1.5 py-px text-xs font-bold whitespace-nowrap text-brand-700 [animation-duration:250ms] motion-reduce:animate-none" data-qr-dday>
              D-{dLeft}
            </b>
          )}
        </p>
        {active ? (
          <>
            {/* 라이브러리가 만든 SVG(QR 무늬)만 그대로 넣음 */}
            <div className="mx-auto w-full max-w-72 rounded-2xl bg-white p-3 ring-1 ring-line [&_svg]:h-auto [&_svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
            {/* ✏️ 정기 개선 2026-12-08 02:35: 휴대폰을 들어 여러 명에게 보여 줄 때 — 화면 가득 QR · 화면 안 꺼짐 · 합류 n명 (예전: 카드 안 작은 QR만) */}
            <QrBig svg={svg} title={job.title} sub={`${company?.company_name ? `${company.company_name} · ` : ''}${fmtDate(today)} ${scheduleText({ ...job, ...jobDay(job, today) })}`} joined={joined.length} /> {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간 (예전: scheduleText(job)) */}
            <p className="text-sm font-semibold">휴대폰 카메라로 찍으면 가입(또는 로그인) 후 바로 근무가 확정돼요.</p>
            <p className="hint">오늘({fmtDate(today)})만 쓸 수 있는 QR이에요. 확정되면 서류에 서명하고 출근 버튼을 누르면 돼요.</p>
            <div className="no-print flex justify-center gap-2">
              <CopyButton text={url} label="링크 복사" />
              <PrintButton label="QR 인쇄" />
            </div>
          </>
        ) : whyCard ? (
          // ✏️ 정기 개선 2026-12-12 14:35: 이유별 안내 — 아이콘(0.25초 톡) · 굵은 한 줄 · 짧은 설명 · 다음에 할 일 버튼 하나 (예전: 아래 회색 한 줄만)
          <div className="space-y-3 rounded-xl bg-bg px-4 py-6" data-qr-why={why}>
            <span aria-hidden className={`mx-auto grid size-12 animate-pop place-items-center rounded-2xl text-2xl [animation-duration:250ms] motion-reduce:animate-none ${whyCard.tone}`}>
              <Icon name={whyCard.icon} />
            </span>
            <div>
              <p className="font-bold">{whyCard.title}</p>
              <p className="mt-1 text-sm text-balance text-sub">{whyCard.sub}</p>
            </div>
            <Link href={whyCard.href} className={`${why === 'future' || why === 'draft' ? 'btn-primary' : 'btn-gray'} no-print w-full`} data-qr-next={why}>
              {whyCard.label}
            </Link>
          </div>
        ) : (
          <p className="rounded-xl bg-bg px-4 py-6 text-sm text-sub">긴급 투입 QR은 행사 날(진행 중인 공고)에만 만들 수 있어요.</p>
        )}
      </div>
      {active && (
        <section className="no-print card mx-auto max-w-md">
          {/* 자동 갱신 글자(시각 포함)가 길어지면 제목을 두 줄로 꺾지 않고 아래 줄로 내려감 */}
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
            {/* 새로 합류하면 숫자가 톡 · 새 줄은 살짝 올라오며 · 상태(서명 대기 → 출근 전 → 근무 중)가 바뀐 배지만 톡 (정기 개선 2026-11-24 05:35) */}
            <h2 className="font-bold whitespace-nowrap" data-qr-joined-count={joined.length}>
              오늘 QR로 합류한 사람 <LiveNumber value={joined.length} />명
            </h2>
            {/* QR을 띄워 둔 채로 합류·서명·출근이 바로 보이게 */}
            <AutoRefresh seconds={10} />
          </div>
          {joined.length === 0 ? (
            <p className="mt-1 text-sm text-mute" data-qr-joined-empty>
              아직 없어요 · 찍으면 여기에 바로 떠요
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-line text-sm">
              {joined.map((a) => (
                <li key={a.user_id} className="flex animate-[rise_0.25s_var(--ease-spring)_both] items-center justify-between gap-2 py-2" data-qr-joined={a.user_id}>
                  <Link href={`/admin/workers/${a.user_id}`} className="min-w-0 truncate font-semibold">
                    {a.user?.name ?? '알 수 없음'}
                  </Link>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="text-xs whitespace-nowrap text-mute">{kstTime(a.decided_at!)} 합류</span>
                    <span key={stateOf(a.user_id).label} className={`badge animate-[pop_0.25s_var(--ease-spring)_both] ${stateOf(a.user_id).cls}`} data-qr-state>
                      {stateOf(a.user_id).label}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
