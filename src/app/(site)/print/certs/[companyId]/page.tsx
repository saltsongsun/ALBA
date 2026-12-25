// ✏️ 정기 개선 2026-12-25 02:35 (새 화면): 회사별 근무확인서 묶음 — 한 회사에서 한 해 동안 일한 공고를 한 장에
//   여러 회사 일을 하는 근무자가 회사마다 '올해 이 회사에서 일한 것' 확인서를 공고 하나씩 따로 뽑지 않게
//   (실업급여·대출·장학금 서류처럼 근무처별로 내야 할 때) · 공고 하나짜리 근무확인서(/print/cert)는 그대로 둠
//   본인 기록만 (관리자·다른 회원 주소로 열면 없는 화면) · 그 회사 공고의 출퇴근 기록이 하나도 없으면 없는 화면 (아무 회사 직인이나 찍히지 않게)
//   숫자는 공고 하나짜리 확인서와 같은 기준 (종료 기록까지 있는 날 · 인정 시간) — 지난 근무 화면의 '이 회사 근무확인서' 줄과 같은 셈(certYears)
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { PrintButton } from '@/components/ui'
import { db, must } from '@/lib/db'
import { getSettings } from '@/lib/data'
import { requireUser } from '@/lib/session'
import { isUuid } from '@/lib/validate'
import { viewerMark } from '@/lib/watermark'
import Watermark from '@/components/Watermark'
import SealMark from '@/components/SealMark'
import { fmtDate, fmtDateLong, kstDate, minutesText } from '@/lib/time'
import { certYears, defaultCertYear } from '@/lib/certYear'
import type { Attendance, Job } from '@/lib/types'

export const metadata: Metadata = { title: '근무확인서 (회사별)' }

export default async function CompanyCertPage(props: PageProps<'/print/certs/[companyId]'>) {
  const { companyId } = await props.params
  const sp = await props.searchParams
  const viewer = await requireUser(`/print/certs/${companyId}`)
  if (!isUuid(companyId)) notFound()
  const [atts, worker] = await Promise.all([
    // 내 출퇴근 기록만 (user_id = 나) → 그 회사 공고 것만 남김
    db()
      .from('attendance')
      .select('*, job:jobs(*)')
      .eq('user_id', viewer.id)
      .order('work_date')
      .then((r) => (must(r) as (Attendance & { job: Job | null })[]).filter((a) => a.job?.company_id === companyId)),
    db()
      .from('users')
      .select('id, name, birth_date, address')
      .eq('id', viewer.id)
      .maybeSingle()
      .then((r) => r.data as { id: string; name: string; birth_date: string | null; address: string | null } | null),
  ])
  if (!atts.length || !worker) notFound()
  const groups = new Map<string, { job: Job; rows: Attendance[] }>()
  for (const a of atts) {
    const g = groups.get(a.job_id) ?? { job: a.job!, rows: [] }
    g.rows.push(a)
    groups.set(a.job_id, g)
  }
  const years = certYears([...groups.values()])
  const thisYear = kstDate().slice(0, 4)
  const wantY = typeof sp.y === 'string' && /^\d{4}$/.test(sp.y) ? sp.y : ''
  const cur = years.find((x) => x.y === wantY) ?? defaultCertYear(years, thisYear)
  const settings = await getSettings(companyId, { seal: true })
  const purpose = typeof sp.purpose === 'string' ? sp.purpose.slice(0, 40) : ''
  const yq = (y: string) => `/print/certs/${companyId}?y=${y}${purpose ? `&purpose=${encodeURIComponent(purpose)}` : ''}`

  return (
    <div className="space-y-4">
      <div className="no-print space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Link href={`/me/history?co=${companyId}`} className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
            ← 지난 근무
          </Link>
          {cur && <PrintButton />}
        </div>
        {/* 두 해 이상 일했으면 해 고르기 (고른 해 ✓ 0.2초 · 움직임 줄이기면 바로) */}
        {years.length > 1 && (
          <nav aria-label="해 고르기" className="flex flex-wrap gap-2" data-certs-years>
            {years.map((x) => {
              const on = x.y === cur?.y
              return (
                <Link
                  key={x.y}
                  href={yq(x.y)}
                  replace
                  scroll={false}
                  aria-current={on ? 'page' : undefined}
                  className={`inline-flex min-h-9 items-center gap-1 rounded-full px-3.5 text-sm font-bold ring-1 transition duration-200 active:scale-95 ${on ? 'bg-ink text-white ring-ink' : 'bg-white text-sub ring-line'}`}
                  data-certs-year={x.y}
                >
                  {on && (
                    <span aria-hidden className="inline-block animate-[pop_0.2s_var(--ease-spring)_both] motion-reduce:animate-none">
                      ✓
                    </span>
                  )}
                  {x.y}년 <span className={`tabular-nums ${on ? 'text-white/80' : 'text-mute'}`}>{x.jobs.length}</span>
                </Link>
              )
            })}
          </nav>
        )}
        {cur && (
          <form className="flex gap-2" data-cert-purpose>
            <input type="hidden" name="y" value={cur.y} />
            <input name="purpose" defaultValue={purpose} maxLength={40} className="input min-w-0 flex-1 py-1.5 text-sm" placeholder="용도 (예: 제출용) · 비워 두면 안 나와요" />
            <button className="btn-gray btn-sm shrink-0 transition active:scale-95">{purpose ? '바꾸기' : '넣기'}</button>
          </form>
        )}
      </div>
      <article className="print-sheet card relative px-6 py-10 sm:px-12" data-certs-sheet={cur?.y ?? ''}>
        <Watermark text={viewerMark(viewer)} />
        <h1 className="mb-10 text-center text-3xl font-extrabold tracking-[0.4em]">근무확인서</h1>
        {!cur ? (
          <div className="space-y-1 text-center" data-certs-empty>
            <p className="font-semibold text-sub">마친 근무가 아직 없어요</p>
            <p className="text-sm text-mute">근무 종료 기록이 들어가면 확인서가 만들어져요</p>
          </div>
        ) : (
          <>
            <table className="table border-t-2 border-ink text-[15px]">
              <tbody>
                <tr>
                  <th className="w-28">성명</th>
                  <td>{worker.name}</td>
                </tr>
                <tr>
                  <th>생년월일</th>
                  <td>{worker.birth_date ? fmtDateLong(worker.birth_date) : '-'}</td>
                </tr>
                {worker.address && (
                  <tr>
                    <th>주소</th>
                    <td className="break-keep">{worker.address}</td>
                  </tr>
                )}
                <tr>
                  <th>근무처</th>
                  <td className="break-keep">{settings.company_name}</td>
                </tr>
                <tr>
                  <th>근무기간</th>
                  <td className="break-keep" data-certs-span>
                    {fmtDateLong(cur.first)}
                    {cur.last !== cur.first ? ` ~ ${fmtDateLong(cur.last)}` : ''}
                    <span className="block text-xs text-mute">이 기간 중 아래 근무한 날</span>
                  </td>
                </tr>
                <tr>
                  <th className="whitespace-normal">근무일수 · 시간</th>
                  <td data-certs-total>
                    {cur.days}일 · 총 {minutesText(cur.paidMin)}
                    <span className="block text-xs text-mute">행사 {cur.jobs.length}개</span>
                  </td>
                </tr>
                {purpose && (
                  <tr>
                    <th>용도</th>
                    <td>
                      <span className="inline-block animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-cert-purpose-value>
                        {purpose}
                      </span>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            {/* 공고(행사)마다 한 줄: 날짜 · 행사 · 업무 · 일수·시간 — 360px에서도 옆으로 밀리지 않게 세 칸 (넘치면 이 표만 옆으로) */}
            <div className="mt-8 overflow-x-auto">
              <p className="mb-2 text-sm font-bold">근무 내역</p>
              <table className="table table-fixed border-t-2 border-ink" data-certs-rows>
                <colgroup>
                  <col className="w-[30%]" />
                  <col />
                  <col className="w-[26%]" />
                </colgroup>
                <thead>
                  <tr>
                    <th className="px-2">날짜</th>
                    <th className="px-2">행사 · 업무</th>
                    <th className="px-2 text-right">근무</th>
                  </tr>
                </thead>
                <tbody>
                  {cur.jobs.map((j) => (
                    <tr key={j.job.id} data-certs-row={j.job.id}>
                      <td className="px-2 align-top text-xs leading-5 tabular-nums">
                        {fmtDate(j.first)}
                        {j.last !== j.first && <span className="block">~ {fmtDate(j.last)}</span>}
                      </td>
                      <td className="px-2 align-top text-sm leading-5 break-keep">
                        {j.job.event_name || j.job.title}
                        <span className="block text-xs text-sub">{j.job.task || '행사 운영 보조'}</span>
                      </td>
                      <td className="px-2 text-right align-top text-xs leading-5 tabular-nums">
                        {j.days}일<span className="block">{minutesText(j.paidMin)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="my-14 text-center text-lg break-keep">위 사람은 위와 같이 근무하였음을 확인합니다.</p>
            <p className="mb-10 text-center font-semibold">{fmtDateLong(kstDate())}</p>
            <div className="mx-auto w-fit text-center">
              <p className="text-lg font-bold">{settings.company_name}</p>
              {settings.company_address && <p className="text-sm text-sub">{settings.company_address}</p>}
              <p className="mt-1">
                대표이사 {settings.ceo_name ?? ''} <SealMark seal={settings.seal_image} size="lg" />
              </p>
            </div>
          </>
        )}
      </article>
    </div>
  )
}
