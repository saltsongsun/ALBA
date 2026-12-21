import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { joinNow } from '@/app/actions/worker'
import Icon from '@/components/Icon'
import { wageBadge } from '@/components/JobCard'
import { ConfirmSubmit, SubmitButton } from '@/components/ui' // ✏️ 정기 개선 2026-12-08 23:35: ConfirmSubmit 추가 (예전: SubmitButton만)
import { getJob, getSettings } from '@/lib/data'
import { workerInCompany } from '@/lib/company'
import { db } from '@/lib/db'
import { scheduleText } from '@/lib/docs'
import { joinOk } from '@/lib/emergency'
import { getUser } from '@/lib/session'
import { dateList, fmtDate, fmtDateRange, kstDate, kstTime, minutesText } from '@/lib/time' // ✏️ 정기 개선 2026-12-05 07:36: dateList·fmtDateRange 추가 (예전: fmtDate, kstDate) · ✏️ 정기 개선 2026-12-08 23:35: kstTime·minutesText 추가
import { overlapAll } from '@/lib/overlap' // ✏️ 정기 개선 2026-12-08 23:35: 합류 전 겹치는 내 근무 (예전: 없음)
import { companyParts, CompanyLabel } from '@/components/CompanyMark' // ✏️ 정기 개선 2026-12-08 23:35: 다른 회사는 부르는 이름만 (예전: 없음) · ✏️ 정기 개선 2026-12-09 05:35: CompanyLabel 추가
import { isUuid } from '@/lib/validate'
import { jobDay } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)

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
  // ✏️ 정기 개선 2026-12-09 05:35: available_dates도 읽음 (QR이 안 맞을 때 '내 근무 날'을 보여 주려고 · 예전: select('status')만)
  const app = user
    ? ((await db().from('applications').select('status, available_dates').eq('job_id', job.id).eq('user_id', user.id).maybeSingle()).data as {
        status: string
        available_dates: string[] | null
      } | null)
    : null
  // ✏️ 정기 개선 2026-12-09 05:35: 이미 확정·지원한 근무자가 지난 QR(어제 찍은 사진·첫날 붙인 종이 등)이나 행사 전 QR을 열면
  //   'QR이 만료됐어요'·'공고에서 미리 지원하기' 대신 내 근무 상태와 다음에 할 일 (끝난 행사는 예전 그대로)
  //   확정 → 오늘 내 근무 날이면 'QR 없이 내 근무에서 출근' · 아니면 다음 내 근무 날 · 지원만 → '담당자 확정을 기다려요'
  //   (예전: 확정된 근무자도 'QR이 만료됐어요' → 출근 못 하는 줄 알고 담당자를 찾음 · 행사 전엔 '미리 지원하기' → 이미 지원했는데 또 지원 화면)
  //   QR 확인(joinOk)·합류(joinNow)는 그대로 — 화면 안내만
  const mine = !ok && why !== 'ended' && (app?.status === 'approved' || app?.status === 'applied') ? app : null
  const myDays = mine ? (mine.available_dates?.length ? mine.available_dates : dateList(job.start_date, job.end_date)).filter((d) => d >= today).sort() : []
  const myToday = myDays[0] === today
  // ✏️ 정기 개선 2026-12-08 23:35: 바로 합류하기 전에 시간이 겹치는 내 다른 근무 (확정·지원 · 다른 회사 것도 · 취소된 공고·이미 지난 겹침은 빼고)
  //   합류하면 남은 날 모두 확정되므로(available_dates 없음) 오늘부터 마지막 날까지로 봄 · 확정된 근무가 먼저, 그다음 먼저 겹치는 순 · 내 지원만 (user_id = 나)
  //   확정된 근무와 겹치면 '바로 합류하기'를 두 번 눌러야 (지원 칸과 같은 방식) · 합류는 막지 않음 (예전: 겹쳐도 안내 없이 바로 확정)
  //   ✏️ 사용자 요청 2026-12-12: 진행 중인 공고에 확정된 근무와 겹치면 이제 합류를 막음 (아래 버튼 자리 · 서버 joinNow도)
  const leftDays = dateList(today, job.end_date)
  const clashes =
    ok && user && app?.status !== 'approved'
      ? ((
          await db()
            .from('applications')
            .select('status, available_dates, job:jobs(id, title, start_date, end_date, start_time, end_time, day_times, status, company_id, company:companies(company_name))') // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): day_times도 읽음
            .eq('user_id', user.id)
            .in('status', ['approved', 'applied'])
            .neq('job_id', job.id)
        ).data ?? [])
          .map((m) => m as unknown as { status: string; available_dates: string[] | null; job: (Pick<typeof job, 'id' | 'title' | 'start_date' | 'end_date' | 'start_time' | 'end_time' | 'status' | 'company_id'> & { company?: { company_name: string } | null }) | null })
          .filter((m) => m.job && m.job.status !== 'cancelled' && m.job.end_date >= kstDate(new Date(Date.now() - 86_400_000)))
          .map((m) => ({ m, w: overlapAll({ ...job, dates: leftDays }, { ...m.job!, dates: m.available_dates }, Date.now())[0] }))
          .filter((x) => !!x.w)
          .sort((x, y) => Number(y.m.status === 'approved') - Number(x.m.status === 'approved') || Math.max(x.w.a[0], x.w.b[0]) - Math.max(y.w.a[0], y.w.b[0]))
      : []
  const clash = clashes[0] ?? null

  return (
    <div className="space-y-4">
      <div className="card space-y-2 text-center">
        <p className="text-sm font-bold text-rose-600">🚨 현장 긴급 투입</p>
        <h1 className="text-xl font-extrabold">{job.title}</h1>
        {company?.company_name && (
          // ✏️ 정기 개선 2026-12-09 05:35: '🏢 주식회사 테스트' → 첫 글자 표시 + 부르는 이름 (공고 화면·목록과 같게 · 법인 표시는 1px 안쪽 · 첫 글자 0.25초 톡, 움직임 줄이기면 없음)
          //   예전: <p className="text-sm font-semibold text-sub" data-join-company>🏢 {company.company_name}</p>
          <p className="flex justify-center text-sm font-semibold text-sub" data-join-company>
            <CompanyLabel name={company.company_name} markClass="size-5 rounded-md text-[11px] animate-pop [animation-duration:250ms] motion-reduce:animate-none" />
          </p>
        )}
        {/* ✏️ 정기 개선 2026-12-05 07:36: 오늘이 행사 날이 아니면 오늘 날짜 대신 이 행사의 날짜 (+ 'D-n')
            예전: 늘 오늘 날짜 ({fmtDate(kstDate())}) — 12/7 행사를 12/5에 열면 '12/5(토) 09:00~18:00'처럼 틀린 날로 보였음 */}
        <p className="text-sm text-sub" data-join-date>
          {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 행사 날이면 오늘 시간 (예전: scheduleText(job)) */}
          {onDay ? fmtDate(today) : fmtDateRange(job.start_date, job.end_date)} {scheduleText(onDay ? { ...job, ...jobDay(job, today) } : job)}
          {job.location_name && ` · ${job.location_name}`}
          {why === 'future' && dLeft > 0 && (
            <b className="ml-1.5 inline-block animate-pop rounded-full bg-brand-50 px-1.5 py-px text-xs font-bold whitespace-nowrap text-brand-700 [animation-duration:250ms] motion-reduce:animate-none" data-join-dday>
              D-{dLeft}
            </b>
          )}
        </p>
        <p className="font-bold">{wageBadge(job)}</p>
      </div>
      {mine ? (
        // ✏️ 정기 개선 2026-12-09 05:35: 이미 확정·지원한 근무 — QR이 안 맞아도 내 근무 상태 + 다음에 할 일 (아이콘 0.25초 톡 · 움직임 줄이기면 없음)
        <div className="card space-y-3 py-7 text-center" data-join-why={why ?? ''} data-join-mine={mine.status}>
          <span
            aria-hidden
            className={`mx-auto grid size-12 animate-pop place-items-center rounded-2xl text-2xl [animation-duration:250ms] motion-reduce:animate-none ${
              mine.status === 'approved' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
            }`}
          >
            <Icon name={mine.status === 'approved' ? 'check' : 'clock'} />
          </span>
          <div>
            <p className="font-bold" data-join-mine-title>
              {mine.status === 'approved' ? (myToday ? '오늘 근무가 확정돼 있어요' : '확정된 근무예요') : '이미 지원했어요'}
            </p>
            <p className="mt-1 text-sm text-balance text-sub" data-join-mine-sub>
              {mine.status === 'approved'
                ? myToday
                  ? 'QR 없이 내 근무에서 바로 출근하면 돼요.'
                  : myDays[0]
                    ? `내 근무 날은 ${fmtDate(myDays[0])}${myDays.length > 1 ? ` 외 ${myDays.length - 1}일` : ''}이에요.`
                    : '내 근무에서 날짜를 확인해 주세요.'
                : why === 'code'
                  ? '현장 담당자에게 오늘 QR을 받으면 바로 합류할 수 있어요.'
                  : '담당자가 확정하면 알려 드려요.'}
            </p>
          </div>
          <Link
            href={mine.status === 'approved' ? '/me' : `/jobs/${job.id}`}
            className={`${mine.status === 'approved' && myToday ? 'btn-primary' : 'btn-gray'} w-full`}
            data-join-next={mine.status === 'approved' ? 'me' : 'job'}
          >
            {mine.status === 'approved' ? (myToday ? '내 근무에서 출근하기' : '내 근무 보기') : '내 지원 공고 보기'}
          </Link>
        </div>
      ) : !ok ? (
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
          {/* ✏️ 정기 개선 2026-12-08 23:35: 여러 날 행사면 합류하면 남은 날 모두 확정된다는 것을 미리 (오늘 하루만인 줄 알지 않게 · 예전: 없음) */}
          {leftDays.length > 1 && (
            <p className="text-sm font-semibold text-brand-700" data-join-days={leftDays.length}>
              <span className="inline-block">오늘부터 {fmtDate(job.end_date)}까지</span> <span className="inline-block">{leftDays.length}일 모두 확정돼요</span>
            </p>
          )}
          {/* 이 회사와 처음이면: 합류하면 담당자가 내 정보를 본다는 것을 미리 (공고 지원 칸과 같은 안내) */}
          {!known && company?.company_name && (
            <p className="rounded-xl bg-bg px-3.5 py-2.5 text-left text-sm text-sub" data-join-first>
              <b className="font-semibold text-ink">{company.company_name}</b> · 처음 일하는 회사예요
              <span className="block text-xs">합류하면 이 회사 담당자가 내 정보를 봐요</span>
            </p>
          )}
          {/* ✏️ 정기 개선 2026-12-08 23:35: 시간이 겹치는 내 근무가 있으면 버튼 바로 위에 한 줄 (확정 → 빨강 · 지원만 → 주황 · 0.2초 톡 · 움직임 줄이기면 바로)
              다른 회사면 부르는 이름만 · 그 근무 시간 · 오늘이 아닌 날이면 날짜 · 여러 건이면 '외 n건' (예전: 없음) */}
          {clash &&
            (() => {
              const o = clash.m.job!
              const approved = clash.m.status === 'approved'
              const otherCo = o.company_id !== job.company_id && o.company?.company_name ? companyParts(o.company.company_name).core.trim() : null
              const day = kstDate(new Date(Math.max(clash.w.a[0], clash.w.b[0])))
              const min = Math.round((Math.min(clash.w.a[1], clash.w.b[1]) - Math.max(clash.w.a[0], clash.w.b[0], Date.now())) / 60_000)
              return (
                <div
                  className={`flex animate-[pop_0.2s_var(--ease-spring)_both] items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm ring-1 motion-reduce:animate-none ${
                    approved ? 'bg-rose-50 text-rose-800 ring-rose-200/70' : 'bg-amber-50 text-amber-900 ring-amber-200/70'
                  }`}
                  data-join-clash={approved ? 'approved' : 'applied'}
                  data-join-clash-job={o.id}
                >
                  <span aria-hidden className="shrink-0 text-base">
                    ⚠️
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block font-semibold" data-join-clash-text>
                      <span className="inline-block">{approved ? '확정된 근무와' : '지원한 근무와'}</span>{' '}
                      <span className="inline-block">
                        {day !== today && `${fmtDate(day)} `}
                        {min > 0 ? `${minutesText(min)} 겹쳐요` : '겹쳐요'}
                      </span>
                    </b>
                    <span className={`block truncate text-xs ${approved ? 'text-rose-700' : 'text-amber-800'}`} data-join-clash-sub>
                      {otherCo && (
                        <b className="font-bold" data-join-clash-co>
                          {otherCo} ·{' '}
                        </b>
                      )}
                      {o.title} · {kstTime(new Date(clash.w.b[0]))}~{kstTime(new Date(clash.w.b[1]))}
                      {clashes.length > 1 && ` 외 ${clashes.length - 1}건`}
                    </span>
                  </span>
                </div>
              )
            })()}
          {/* ✏️ 사용자 요청 2026-12-12 "확정이 되어있는 근무가 있을때 다른 근무에 투입안되도록": 확정된 근무(진행 중인 공고)와 겹치면 합류 버튼 대신 안내 + 내 근무 보기
              (예전 2026-12-08 23:35: 두 번 눌러 합류 — '겹쳐도 합류하려면 한 번 더') · 서버(joinNow)도 같은 규칙으로 막음 · 지원만 한 근무와 겹치면 예전 그대로 한 번에 */}
          {clash?.m.status === 'approved' && ['open', 'closed'].includes(clash.m.job!.status) ? (
            <div className="space-y-2" data-join-blocked>
              <p className="rounded-xl bg-bg px-3.5 py-2.5 text-left text-sm break-keep text-sub" data-join-blocked-text>
                같은 시간에 확정된 근무가 있어 <b className="text-ink">합류할 수 없어요.</b> 그 근무를 먼저 취소하거나 담당자에게 알려 주세요.
              </p>
              <Link href="/me" className="btn-gray w-full py-3.5 text-base" data-join-blocked-me>
                내 근무 보기
              </Link>
            </div>
          ) : clash?.m.status === 'approved' ? (
            <ConfirmSubmit className="btn-primary w-full py-3.5 text-base" confirmText="겹쳐도 합류하려면 한 번 더" track="바로 합류하기">
              바로 합류하기
            </ConfirmSubmit>
          ) : (
          <SubmitButton className="btn-primary w-full py-3.5 text-base" pendingText="합류 중…">
            바로 합류하기
          </SubmitButton>
          )}
        </form>
      )}
    </div>
  )
}
