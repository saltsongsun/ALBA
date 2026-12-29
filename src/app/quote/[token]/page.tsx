import type { Metadata } from 'next'
import Link from 'next/link' // ✏️ 정기 개선 2026-12-11 12:35: 발행했으면 알리기 (문의함)
import { notFound } from 'next/navigation'
import HashFocus from '@/components/HashFocus' // ✏️ 정기 개선 2026-12-11 12:35: '🧾 발행 정보'로 오면 카드로 내려와 테두리
import Logo from '@/components/Logo'
import { InvoiceInfo, QuoteSubmitForm } from '@/components/vendor' // ✏️ 정기 개선 2026-12-11 09:35: InvoiceInfo (세금계산서 발행 정보) · 예전: import { QuoteSubmitForm } from '@/components/vendor'
import { getJob, getSettings } from '@/lib/data'
import { db } from '@/lib/db'
import { scheduleText } from '@/lib/docs'
import { phoneFmt, won } from '@/lib/format'
import { bizNoFmt } from '@/lib/members' // ✏️ 정기 개선 2026-12-11 09:35: 사업자번호 000-00-00000
import { fmtDate, fmtDateRange, kstDate, kstDateTime } from '@/lib/time'
import { getUser } from '@/lib/session' // ✏️ 정기 개선 2026-12-11 12:35: 이 업체 계정으로 열었는지만 봄 (로그인 없어도 화면은 예전 그대로)
import { ASK_INVOICE, invoiceTag } from '@/lib/signals' // ✏️ 정기 개선 2026-12-11 12:35: 이미 알렸는지 (업체 '견적·대금'과 같은 기준)
import type { Quote, QuoteRequest } from '@/lib/types'
import NextQuotes from '@/components/NextQuotes' // ✏️ 정기 개선 2026-12-29 10:35: 내 업체 계정이면 '다음 답할 견적'
import { partnerQuotes } from '@/lib/partners' // ✏️ 정기 개선 2026-12-29 10:35: 내 업체 견적만 읽음 (업체 홈과 같은 함수)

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
          .select('id, title, amount, due_date, paid_at, invoice_at') // ✏️ 정기 개선 2026-12-11 09:35: 계산서 받았는지 · 2026-12-11 12:35: id·title (알리기 링크·이미 알렸는지) · 예전: .select('amount, due_date, paid_at')
          .eq('quote_id', q.id)
          .eq('vendor_id', q.vendor_id)
          .eq('company_id', req.company_id)
          .order('created_at')
          .limit(1)
          .then((r) => ((r.data ?? []) as { id: string; title: string; amount: number; due_date: string | null; paid_at: string | null; invoice_at?: string | null }[])[0] ?? null, () => null) // ✏️ 정기 개선 2026-12-11 09:35: invoice_at 추가 · 12:35: id·title 추가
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
  // ✏️ 정기 개선 2026-12-11 12:35: 발행 정보 카드가 보일 때, 이 견적의 업체와 이어진 계정으로 로그인해 열었으면 카드 맨 아래 '발행했으면 담당자에게 알리기'
  //   → 그 회사 문의함에 '세금계산서를 보냈어요. 제목 · 금액' 빠른 답장이 준비됨 (업체 '견적·대금'의 '알리기'와 같은 곳 · 회사 화면엔 '계산서 받음')
  //   이미 알렸으면 '✓ 담당자에게 알렸어요 · 확인 전' · 로그인 안 했거나 다른 계정이면 예전 그대로 (안내 글만) · 로그인 확인이 안 되면 없는 것으로
  const viewer = invoiceRows.length > 0 && pay ? await getUser().catch(() => null) : null
  const mine = viewer
    ? await db()
        .from('vendors')
        .select('id')
        .eq('id', q.vendor_id)
        .eq('user_id', viewer.id)
        .maybeSingle()
        .then((r) => !!r.data, () => false)
    : false
  const told =
    mine && viewer && pay
      ? await db()
          .from('messages')
          .select('body, from_admin')
          .eq('thread_user_id', viewer.id)
          .eq('company_id', req.company_id)
          .eq('from_admin', false)
          .order('created_at', { ascending: false })
          .limit(100)
          .then(
            (r) =>
              ((r.data ?? []) as { body: string; from_admin: boolean }[]).some(
                (m) => !m.from_admin && m.body.startsWith(ASK_INVOICE) && m.body.slice(ASK_INVOICE.length).trim() === invoiceTag(pay.title, won(pay.amount)),
              ),
            () => false,
          )
      : false

  // ✏️ 정기 개선 2026-12-29 10:35: '다음 답할 견적' — 이 견적의 업체와 이어진 계정으로 로그인해 열었을 때만 (예전: 없음)
  //   내 업체 견적(partnerQuotes · 업체 홈과 같은 함수) 안에 이 견적이 있어야 내 것으로 봄 → 아니면 아무것도 안 보임 (로그인 안 함·다른 계정·읽기 실패도 같음)
  //   아직 안 낸 · 받는 중인 요청만 · 이 회사 요청 먼저 → 마감이 가까운 순 (마감일 없음은 뒤) → 원래대로 최근 순
  const me = await getUser().catch(() => null)
  const myQuotes = me ? await partnerQuotes(me.id).catch(() => []) : []
  const nextQuotes = myQuotes.some((o) => o.id === q.id)
    ? myQuotes
        .filter((o) => o.id !== q.id && o.status === 'requested' && o.request?.status === 'open')
        .map((o, i) => ({ o, i }))
        .sort(
          (a, b) =>
            Number(a.o.request?.company_id !== req.company_id) - Number(b.o.request?.company_id !== req.company_id) ||
            (a.o.request?.due_date ?? '9999').localeCompare(b.o.request?.due_date ?? '9999') ||
            a.i - b.i,
        )
        .map(({ o }) => ({ id: o.id, token: o.token, title: o.request?.title ?? '', company: o.company, companyId: o.request?.company_id ?? '', due: o.request?.due_date ?? null }))
    : []
  // ✏️ 정기 개선 2026-12-29 10:35: 업체가 이 링크에서 3분 안에 보낸 견적이면 '✓ 방금 보냈어요' (담당자가 대신 적은 견적은 아님)
  const sentAt = q.submitted_by === 'vendor' && q.submitted_at ? Date.parse(q.submitted_at) : NaN
  const justSent = Number.isFinite(sentAt) && Date.now() - sentAt < 3 * 60e3 && sentAt <= Date.now() + 6e4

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
          {/* ✏️ 정기 개선 2026-12-29 10:35: 제목 줄 오른쪽에 '✓ 방금 보냈어요' (0.25초 톡 + 체크 0.3초 그림 · 움직임 줄이기면 없음) — 예전: 제목 p만 */}
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-sub">보내 주신 견적</p>
            {justSent && (
              <span
                className="inline-flex shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-emerald-700 motion-reduce:animate-none"
                data-quote-just-sent
              >
                <svg viewBox="0 0 24 24" className="size-3.5 shrink-0" fill="none" aria-hidden>
                  <path
                    d="M5 12.5l4.5 4.5L19 7.5"
                    pathLength={1}
                    className="animate-[draw_0.3s_var(--ease-spring)_0.1s_forwards] [stroke-dasharray:1] [stroke-dashoffset:1] motion-reduce:animate-none motion-reduce:[stroke-dashoffset:0]"
                    stroke="currentColor"
                    strokeWidth={2.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                방금 보냈어요
              </span>
            )}
          </div>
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
        <>
          <HashFocus prefix="invoice-info" />
          <InvoiceInfo
            rows={invoiceRows}
            // ✏️ 정기 개선 2026-12-11 12:35: 이 업체 계정이면 '알려 주시면' 글 대신 아래 알리기 버튼 (사업자번호 없을 때 글은 그대로)
            //   예전: ask={settings.business_no ? '발행한 뒤 담당자에게 알려 주시면 빨리 확인할 수 있어요.' : `사업자등록번호는 … 담당자에게 받아 주세요.`}
            ask={
              settings.business_no
                ? mine
                  ? undefined
                  : '발행한 뒤 담당자에게 알려 주시면 빨리 확인할 수 있어요.'
                : `사업자등록번호는 ${settings.contact_name ?? company} 담당자에게 받아 주세요.`
            }
            notify={
              mine && pay ? (
                told ? (
                  <Link
                    href={`/me/chat?co=${req.company_id}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-bg px-3.5 py-2.5 text-sm active:opacity-60"
                    data-invoice-notify="told"
                  >
                    <span className="min-w-0 truncate font-semibold text-sub">✓ 담당자에게 알렸어요 · 확인 전</span>
                    <span className="shrink-0 text-xs whitespace-nowrap text-mute">문의함 ›</span>
                  </Link>
                ) : (
                  // 누르면 0.15초 살짝 눌림 (움직임 줄이기면 없음)
                  <Link
                    href={`/me/chat?co=${req.company_id}&ask=invoice&pay=${pay.id}`}
                    className="flex items-center justify-between gap-2 rounded-xl bg-brand-50 px-3.5 py-2.5 text-sm font-semibold text-brand-700 transition-transform duration-150 active:scale-[0.98] motion-reduce:transition-none"
                    data-invoice-notify="new"
                  >
                    <span className="min-w-0 truncate">📨 발행했으면 담당자에게 알리기</span>
                    <span aria-hidden className="shrink-0">
                      ›
                    </span>
                  </Link>
                )
              ) : undefined
            }
          />
        </>
      )}
      {/* ✏️ 정기 개선 2026-12-29 10:35: 내 업체 계정이면 '다음 답할 견적' (이 회사 요청 먼저 · 3건까지) — 예전: 없음 */}
      <NextQuotes items={nextQuotes} companyId={req.company_id} justSent={justSent} today={today} />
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
