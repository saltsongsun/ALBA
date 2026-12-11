import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Logo from '@/components/Logo'
import { InvoiceInfo, QuoteSubmitForm } from '@/components/vendor' // ✏️ 정기 개선 2026-12-11 09:35: InvoiceInfo (세금계산서 발행 정보) · 예전: import { QuoteSubmitForm } from '@/components/vendor'
import { getJob, getSettings } from '@/lib/data'
import { db } from '@/lib/db'
import { scheduleText } from '@/lib/docs'
import { phoneFmt, won } from '@/lib/format'
import { bizNoFmt } from '@/lib/members' // ✏️ 정기 개선 2026-12-11 09:35: 사업자번호 000-00-00000
import { fmtDate, fmtDateRange, kstDate, kstDateTime } from '@/lib/time'
import type { Quote, QuoteRequest } from '@/lib/types'

export const metadata: Metadata = { title: '견적 요청', robots: { index: false, follow: false } }

/**
 * 외주사가 견적 요청 링크로 여는 화면 (로그인 없음). 링크의 무작위 값(token)으로만 찾음.
 * 보여 주는 것: 우리 회사 이름, 요청 내용·마감일, 연결된 행사의 일정·장소. 다른 업체의 견적은 보이지 않음
 */
export default async function VendorQuotePage(props: PageProps<'/quote/[token]'>) {
  const { token } = await props.params
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) notFound()
  const { data } = await db().from('quotes').select('*').eq('token', token).maybeSingle()
  const q = data as Quote | null
  if (!q) notFound()
  const [{ data: reqData }, { data: vendor }] = await Promise.all([
    db().from('quote_requests').select('*').eq('id', q.request_id).maybeSingle(),
    db().from('vendors').select('name').eq('id', q.vendor_id).maybeSingle(),
  ])
  const req = reqData as QuoteRequest | null
  if (!req) notFound()
  // 견적을 요청한 회사 (해피워크가 확인한 회사인지도 — 처음 받는 업체가 믿고 견적을 낼 수 있게)
  const [settings, job, verified, pay] = await Promise.all([
    getSettings(req.company_id),
    req.job_id ? getJob(req.job_id) : null,
    db()
      .from('companies')
      .select('verified')
      .eq('id', req.company_id)
      .maybeSingle()
      .then((r) => (r.data as { verified?: boolean | null } | null)?.verified === true),
    // ✏️ 정기 개선 2026-11-30 03:36: 선정된 견적이면 그 견적으로 만든 대금(이 업체 · 요청한 회사 것만) — 언제 받는지 업체가 따로 묻지 않게
    q.status === 'selected'
      ? db()
          .from('vendor_payments')
          .select('amount, due_date, paid_at, invoice_at') // ✏️ 정기 개선 2026-12-11 09:35: 계산서 받았는지 · 예전: .select('amount, due_date, paid_at')
          .eq('quote_id', q.id)
          .eq('vendor_id', q.vendor_id)
          .eq('company_id', req.company_id)
          .order('created_at')
          .limit(1)
          .then((r) => ((r.data ?? []) as { amount: number; due_date: string | null; paid_at: string | null; invoice_at?: string | null }[])[0] ?? null, () => null) // ✏️ 정기 개선 2026-12-11 09:35: invoice_at 추가
      : null,
  ])
  const company = settings.company_name || '해피워크'
  const open = req.status === 'open' && (q.status === 'requested' || q.status === 'submitted')
  const today = kstDate()
  const late = open && req.due_date && req.due_date < today
  // 마감까지 남은 날 (받는 중일 때만): 오늘·내일이면 눈에 띄게
  const daysLeft = open && req.due_date && !late ? Math.round((Date.parse(req.due_date) - Date.parse(today)) / 86_400_000) : null
  // ✏️ 정기 개선 2026-12-11 09:35: 세금계산서 발행 정보 — 선정된 견적의 대금 건이 있고 아직 계산서를 못 받았을 때만
  // 견적을 요청한 회사(req.company_id)의 설정만 씀 · 있는 값만 줄로 · 사업자번호는 복사할 때 숫자만
  const invoiceRows =
    q.status === 'selected' && pay && !pay.invoice_at
      ? [
          { label: '상호', value: settings.company_name ?? '' },
          { label: '사업자등록번호', value: bizNoFmt(settings.business_no), copy: (settings.business_no ?? '').replace(/\D/g, '') },
          { label: '대표자', value: settings.ceo_name ?? '' },
          { label: '사업장 주소', value: settings.company_address ?? '' },
        ].filter((r) => r.value.trim())
      : []

  return (
    <div className="mx-auto max-w-xl space-y-4 px-4 pt-6 pb-16">
      <header className="flex items-center gap-2">
        <Logo />
        <span className="min-w-0 truncate font-extrabold">{company}</span>
        {verified && (
          <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700" data-quote-verified>
            ✓ 확인된 회사
          </span>
        )}
        <span className="shrink-0 text-sm text-mute">· 견적 요청</span>
      </header>

      <section className="card space-y-3">
        <p className="text-sm font-semibold text-brand-700">{(vendor as { name: string } | null)?.name ?? '협력업체'} 담당자님께</p>
        <h1 className="text-xl font-extrabold">{req.title}</h1>
        <p className="text-sm text-sub">
          {req.due_date ? (
            <>
              견적 마감 <b className={late ? 'text-rose-600' : 'text-ink'}>{fmtDate(req.due_date)}</b>
              {late && ' (지났지만 아직 받고 있어요)'}
              {daysLeft != null && (
                <span
                  className={`ml-1.5 inline-block rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${daysLeft <= 1 ? 'bg-amber-100 text-amber-800' : 'bg-bg text-sub'}`}
                  data-quote-left={daysLeft}
                >
                  {daysLeft === 0 ? '오늘까지' : daysLeft === 1 ? '내일까지' : `${daysLeft}일 남음`}
                </span>
              )}
            </>
          ) : (
            '마감일 없음'
          )}
        </p>
        {job && (
          <div className="rounded-xl bg-bg px-3.5 py-3 text-sm">
            <p className="font-semibold">{job.event_name || job.title}</p>
            <p className="text-sub">
              {fmtDateRange(job.start_date, job.end_date)} {scheduleText(job)}
              {job.location_name && ` · ${job.location_name}`}
            </p>
            {job.address && <p className="text-xs text-mute">{job.address}</p>}
          </div>
        )}
        {req.details && <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{req.details}</p>}
      </section>

      {q.amount != null && (
        <section className="card space-y-1">
          <p className="text-sm font-semibold text-sub">보내 주신 견적</p>
          <p className="text-2xl font-extrabold tabular-nums">{won(q.amount)}</p>
          <p className="text-xs text-mute">
            부가세 {q.vat_included ? '포함' : '별도'}
            {q.submitted_at && ` · ${kstDateTime(q.submitted_at)}`}
          </p>
        </section>
      )}

      {q.status === 'selected' ? (
        <section className="card py-8 text-center">
          <p className="text-3xl" aria-hidden>
            🎉
          </p>
          <p className="mt-2 font-bold">견적이 선정됐어요</p>
          {/* ✏️ 정기 개선 2026-12-11 09:35: 대금을 이미 보냈으면 '곧 연락' 대신 입금 확인 안내 · 예전: <p className="mt-1 text-sm text-sub">{company} 담당자가 곧 연락드릴게요.</p> */}
          <p className="mt-1 text-sm text-sub" data-quote-sub={pay?.paid_at ? 'paid' : undefined}>
            {pay?.paid_at ? '대금을 보냈어요. 입금을 확인해 주세요.' : `${company} 담당자가 곧 연락드릴게요.`}
          </p>
          {/* ✏️ 정기 개선 2026-11-30 03:36: 대금 한 줄 — 지급 완료 · 지급 예정일 · 아직 날짜 전 (톡 0.25초 · 움직임 줄이기면 없음) */}
          {pay && (
            <p
              className={`mx-auto mt-3 w-fit animate-pop rounded-xl px-3 py-2 text-sm [animation-duration:250ms] motion-reduce:animate-none ${pay.paid_at ? 'bg-emerald-50 text-emerald-800' : 'bg-bg text-sub'}`}
              data-quote-pay={pay.paid_at ? 'paid' : pay.due_date ? 'due' : 'none'}
            >
              대금 <b className="text-ink tabular-nums">{won(pay.amount)}</b>
              {' · '}
              {pay.paid_at ? (
                <b className="font-semibold">✓ {fmtDate(kstDate(new Date(pay.paid_at)))} 지급 완료</b>
              ) : pay.due_date ? (
                <>
                  지급 예정 <b className="font-semibold text-ink">{fmtDate(pay.due_date)}</b>
                </>
              ) : (
                '지급일이 정해지면 여기에 보여요'
              )}
            </p>
          )}
          {/* ✏️ 정기 개선 2026-12-11 09:35: 계산서를 이미 받았으면 한 줄로만 (발행 정보 카드는 안 보여요) */}
          {pay?.invoice_at && (
            <p className="mt-2 text-xs font-semibold text-emerald-700" data-quote-invoice-done>
              ✓ 세금계산서 받았어요 · {fmtDate(pay.invoice_at)}
            </p>
          )}
        </section>
      ) : q.status === 'rejected' ? (
        <section className="card py-8 text-center">
          <p className="font-bold">이번에는 다른 업체와 진행하게 됐어요</p>
          <p className="mt-1 text-sm text-sub">견적을 보내 주셔서 감사합니다. 다음에 또 부탁드릴게요.</p>
        </section>
      ) : !open ? (
        <section className="card py-8 text-center">
          <p className="font-bold">{req.status === 'cancelled' ? '견적 요청이 취소됐어요' : '견적 접수가 마감됐어요'}</p>
          <p className="mt-1 text-sm text-sub">궁금한 점은 {company} 담당자에게 문의해 주세요.</p>
        </section>
      ) : (
        <section className="card space-y-3">
          <h2 className="font-bold">{q.amount != null ? '견적 고치기' : '견적 보내기'}</h2>
          <QuoteSubmitForm token={token} amount={q.amount} vat={q.vat_included} note={q.note} />
          <p className="hint">보낸 견적은 {company}만 볼 수 있어요. 마감 전까지는 다시 보내서 고칠 수 있어요.</p>
        </section>
      )}
      {/* ✏️ 정기 개선 2026-12-11 09:35: 세금계산서 발행 정보 (줄을 누르면 복사) — 사업자번호가 없으면 담당자에게 받으라고 안내 */}
      {invoiceRows.length > 0 && (
        <InvoiceInfo
          rows={invoiceRows}
          ask={
            settings.business_no
              ? '발행한 뒤 담당자에게 알려 주시면 빨리 확인할 수 있어요.'
              : `사업자등록번호는 ${settings.contact_name ?? company} 담당자에게 받아 주세요.`
          }
        />
      )}
      {settings.contact_phone && (
        <p className="text-center text-sm text-sub">
          문의{' '}
          <a
            href={`tel:${settings.contact_phone.replace(/[^\d+]/g, '')}`}
            className="-my-2 inline-flex min-h-10 items-center gap-1 px-1 font-semibold whitespace-nowrap text-brand-600 active:opacity-60"
            data-quote-contact
          >
            {settings.contact_name ?? company} · {phoneFmt(settings.contact_phone)}
          </a>
        </p>
      )}
    </div>
  )
}
