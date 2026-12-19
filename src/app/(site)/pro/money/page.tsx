import type { Metadata } from 'next'
import Link from 'next/link'
import Icon from '@/components/Icon'
import Empty from '@/components/Empty'
import ProMode from '@/components/ProMode'
import { phoneFmt, won, wonReadable } from '@/lib/format'
import { partnerCompanies, partnerPayments, partnerQuotes, type PartnerQuote } from '@/lib/partners'
import { PartnerShareCard } from '@/components/pro'
import { requireUser } from '@/lib/session'
import { fmtDate, kstDate } from '@/lib/time'
import { DUE_TONE, payDue, quoteDue } from '@/lib/due'
import { db } from '@/lib/db'
// ✏️ 정기 개선 2026-12-04 10:36: 고른 회사 칩이 줄 밖에 숨지 않게
import ChipInView from '@/components/ChipInView'
// ✏️ 정기 개선 2026-12-19 01:35: 회사 칩에 부르는 이름만 (법인 표시는 1px 안쪽) · 예전: 없음
import { companyParts } from '@/components/CompanyMark'
import { ASK_INVOICE, ASK_PAYDUE, invoiceTag } from '@/lib/signals'
// ✏️ 정기 개선 2026-12-05 20:36: 받은 대금을 달별로 묶을 때 '2026년 11월' (회사 쪽 대금 지급·서류 메뉴와 같은 글자)
import { monthLabel } from '@/lib/docList'

export const metadata: Metadata = { title: '견적 · 대금' }

const QUOTE_STATE: Record<PartnerQuote['status'], { label: string; cls: string }> = {
  requested: { label: '견적 대기', cls: 'bg-amber-50 text-amber-700' },
  submitted: { label: '견적 보냄', cls: 'bg-brand-50 text-brand-700' },
  selected: { label: '선정됨', cls: 'bg-emerald-50 text-emerald-700' },
  rejected: { label: '미선정', cls: 'bg-gray-100 text-mute' },
}

/** 전문가·외주 업체: 여러 회사에서 받은 견적 요청과 대금(지급 예정일·세금계산서·지급 완료)을 한곳에서 */
export default async function ProMoney(props: PageProps<'/pro/money'>) {
  const user = await requireUser('/pro/money')
  const sp = await props.searchParams
  const today = kstDate()
  const [allQuotes, allPays, sent] = await Promise.all([
    partnerQuotes(user.id),
    partnerPayments(user.id),
    // '세금계산서를 보냈어요'를 이미 알린 대금 (회사|대금 표시) — 같은 알림을 또 보내지 않게 '알렸어요 · 확인 전'으로
    // '대금 지급일이 지났어요'를 이미 물어본 대금 (회사|대금 표시 (지급 예정 날짜)) — '✓ 물어봄 ›'으로 (답은 그 회사 문의함에서 · 360px 한 줄에 들어가게 짧게)
    db()
      .from('messages')
      .select('company_id, body, from_admin')
      .eq('thread_user_id', user.id)
      .eq('from_admin', false)
      .order('created_at', { ascending: false })
      .limit(300)
      .then(
        (r) =>
          new Set(
            ((r.data ?? []) as { company_id: string; body: string; from_admin: boolean }[]).flatMap((m) =>
              m.from_admin
                ? []
                : m.body.startsWith(ASK_INVOICE)
                  ? [`invoice|${m.company_id}|${m.body.slice(ASK_INVOICE.length).trim()}`]
                  : m.body.startsWith(ASK_PAYDUE)
                    ? [`paydue|${m.company_id}|${m.body.slice(ASK_PAYDUE.length).trim()}`]
                    : [],
            ),
          ),
        () => new Set<string>(),
      ),
  ])
  // 거래하는 회사 (견적을 요청했거나 대금이 있는 곳) — 두 곳 이상이면 회사별로 골라 볼 수 있게. 받을 대금이 큰 순서
  const firms = new Map<string, { id: string; name: string; unpaid: number }>()
  for (const q of allQuotes) if (q.request) firms.set(q.request.company_id, { id: q.request.company_id, name: q.company, unpaid: 0 })
  for (const p of allPays) {
    const f = firms.get(p.company_id) ?? { id: p.company_id, name: p.company, unpaid: 0 }
    if (!p.paid_at) f.unpaid += p.amount
    firms.set(p.company_id, f)
  }
  const firmList = [...firms.values()].sort((a, b) => b.unpaid - a.unpaid || a.name.localeCompare(b.name, 'ko'))
  // 고른 회사 (내가 거래하는 회사일 때만 — 아니면 전체)
  const co = typeof sp.co === 'string' && firms.has(sp.co) ? sp.co : null
  const quotes = co ? allQuotes.filter((q) => q.request?.company_id === co) : allQuotes
  const pays = co ? allPays.filter((p) => p.company_id === co) : allPays
  const unpaid = pays.filter((p) => !p.paid_at)
  const paid = pays.filter((p) => p.paid_at)
  const sum = (list: typeof pays) => list.reduce((n, p) => n + p.amount, 0)
  // 지급일이 지났는데 아직 못 받은 대금 (받을 대금 칸에 한 줄로)
  const late = unpaid.filter((p) => payDue(p.due_date, p.paid_at, today).tone === 'late')
  // ✏️ 정기 개선 2026-12-11 12:35: 대금을 만든 견적의 링크 (내 견적 중 선정된 것만) — 계산서를 아직 안 보낸 줄에서 '🧾 발행 정보'로
  //   그 회사의 상호·사업자등록번호·대표자·주소가 있는 견적 링크 카드로 바로 (여러 회사 계산서를 회사마다 따로 묻지 않게)
  const quoteToken = new Map(allQuotes.filter((q) => q.status === 'selected').map((q) => [q.id, q.token]))
  // 견적·대금이 하나도 없으면: 나를 외주사로 등록해 둔 회사가 있는지 (없으면 회사에 알려 줄 번호를 보여 줌)
  const linked = allQuotes.length === 0 && allPays.length === 0 ? await partnerCompanies(user.id) : []
  return (
    <div className="space-y-5" data-mode="pro">
      <ProMode />
      <div>
        <h1 className="text-2xl font-extrabold">견적 · 대금</h1>
        <p className="mt-1 text-sm text-sub">여러 회사에서 받은 견적 요청과 대금을 한곳에서 봐요.</p>
      </div>

      {/* 견적도 대금도 아직 없으면: 0원 칸 두 개와 빈 칸 두 개 대신 안내 하나만 (같은 '아직 없어요'를 여러 번 보이지 않게) */}
      {firmList.length > 1 && (
        <nav className="fade-x -mt-2 flex gap-1.5 overflow-x-auto pb-1" aria-label="회사별로 보기" data-pro-firms>
          {/* ✏️ 정기 개선 2026-12-04 10:36: 고른 회사 칩이 오른쪽 밖에 있으면 보이는 곳까지 밀어 줌 */}
          <ChipInView active={co ?? ''} />
          <Link href="/pro/money" scroll={false} className={`chip ${co ? '' : 'bg-ink text-white ring-0 hover:bg-ink'}`} aria-current={co ? undefined : 'true'}>
            전체
          </Link>
          {firmList.map((f) => (
            <Link
              key={f.id}
              href={`/pro/money?co=${f.id}`}
              scroll={false}
              className={`chip ${co === f.id ? 'bg-ink text-white ring-0 hover:bg-ink' : ''}`}
              aria-current={co === f.id ? 'true' : undefined}
              data-pro-firm={f.id}
            >
              {/* ✏️ 정기 개선 2026-12-19 01:35: '주식회사 테…'처럼 정작 이름이 잘리지 않게 부르는 이름만 보이고 '주식회사'·㈜는 1px 안쪽 (읽어 주기·검색엔 전체 이름)
                  예전: <span className="max-w-[9.5rem] truncate">{f.name || '회사'}</span> */}
              <span className="max-w-[9.5rem] truncate" title={f.name || undefined} data-pro-firm-name={companyParts(f.name || '회사').core.trim()}>
                {(() => {
                  const cp = companyParts(f.name || '회사')
                  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
                  return (
                    <>
                      {cp.pre && <span className={legal}>{cp.pre}</span>}
                      {cp.core}
                      {cp.post && <span className={legal}>{cp.post}</span>}
                    </>
                  )
                })()}
              </span>
              {f.unpaid > 0 && <span className={`text-xs font-medium ${co === f.id ? 'text-white/75' : 'text-mute'}`}>받을 {wonReadable(f.unpaid)}</span>}
            </Link>
          ))}
        </nav>
      )}

      {quotes.length === 0 && pays.length === 0 ? (
        <div data-pro-money-empty>
          {linked.length === 0 ? (
            <PartnerShareCard name={user.name} phone={phoneFmt(user.phone)} title="아직 받은 견적·대금이 없어요" />
          ) : (
            <Empty icon="📄" title="아직 받은 견적·대금이 없어요">
              <span className="block" data-partner-linked={linked.length}>
                {linked.length}개 회사에 외주사로 등록돼 있어요 · {linked.slice(0, 3).join(', ')}
                {linked.length > 3 && ` 외 ${linked.length - 3}곳`}
              </span>
              견적을 요청하면 여기로 와요. 선정되면 대금도 지급 예정일과 함께 보여요.
            </Empty>
          )}
        </div>
      ) : (
      <>
      <section className="grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-brand-50 px-4 py-3">
          <p className="text-xs font-semibold text-brand-700">받을 대금 {unpaid.length}건</p>
          {/* ✏️ 정기 개선 2026-11-30 01:36: 0원이면 흐리게 (값은 그대로 · 다른 화면의 0원과 같게) */}
          <p className={`text-lg font-extrabold whitespace-nowrap tabular-nums ${unpaid.length ? 'text-brand-700' : 'text-brand-700/40'}`} data-money-zero={unpaid.length ? undefined : ''}>
            {won(sum(unpaid))}
          </p>
          {late.length > 0 && (
            <p className="text-xs font-semibold whitespace-nowrap text-rose-600" data-pay-late>
              지급일 지난 {late.length}건
            </p>
          )}
        </div>
        <div className="rounded-2xl bg-white px-4 py-3 ring-1 ring-line">
          <p className="text-xs font-semibold text-mute">받은 대금 {paid.length}건</p>
          <p className={`text-lg font-extrabold whitespace-nowrap tabular-nums ${paid.length ? '' : 'text-mute'}`} data-money-zero={paid.length ? undefined : ''}>
            {won(sum(paid))}
          </p>
        </div>
      </section>

      <section>
        <h2 className="section-title">
          <Icon name="file" className="text-brand-600" /> 견적 요청 {quotes.length > 0 && <span className="text-brand-600">{quotes.length}</span>}</h2>
        {/* 대금은 있는데 견적 요청만 없으면 큰 빈 카드 대신 한 줄 (아래 대금 목록이 첫 화면에 들어오게 · 정기 개선 2026-11-24 03:35) */}
        {quotes.length === 0 ? (
          <p className="card flex animate-[rise_0.25s_var(--ease-spring)_both] items-center gap-2 px-4 py-3 text-sm" data-quote-none="money">
            <Icon name="file" className="shrink-0 text-mute" />
            <span className="min-w-0 flex-1 truncate font-semibold text-sub">받은 견적 요청이 없어요</span>
            <span className="shrink-0 text-xs whitespace-nowrap text-mute">새 요청은 알림으로</span>
          </p>
        ) : (
          (() => {
            // ✏️ 정기 개선 2026-11-28 17:36: 답할 견적(받는 중)을 위에 — 아직 안 낸 것 먼저, 그다음 마감이 가까운 순 (마감일 없음은 뒤)
            //   끝난 견적(선정·미선정·마감·취소)은 받는 중인 게 있으면 '지난 견적 n개'로 접어 둠 (없으면 그대로 펼쳐서) · 줄 모양·글자는 그대로
            const isOpen = (q: (typeof quotes)[number]) => q.request?.status === 'open' && (q.status === 'requested' || q.status === 'submitted')
            const openQ = quotes
              .filter(isOpen)
              .sort((a, b) => Number(a.status === 'submitted') - Number(b.status === 'submitted') || (a.request?.due_date ?? '9999').localeCompare(b.request?.due_date ?? '9999'))
            const doneQ = quotes.filter((q) => !isOpen(q))
            const row = (q: (typeof quotes)[number]) => {
              const st = QUOTE_STATE[q.status]
              const open = isOpen(q)
              const late = open && q.request?.due_date && q.request.due_date < today
              // 아직 안 낸 요청만 마감 배지 (홈과 같은 말: 지남 · 오늘까지 · 내일까지)
              const due = open && q.status === 'requested' ? quoteDue(q.request?.due_date, today) : null
              return (
                <Link key={q.id} href={`/quote/${q.token}`} className="flex items-center justify-between gap-3 py-3" data-money-quote={open ? q.status : 'done'}>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-mute">{q.company}</span>
                    <span className="block font-semibold">
                      {q.request?.title}
                      {/* 마감 배지는 제목 옆에 (아래 줄은 길어서 배지만 혼자 줄바꿈되지 않게) */}
                      {due && (
                        <span
                          className={`ml-1.5 inline-block animate-[pop_0.25s_ease-out_both] rounded-full px-1.5 align-[1px] text-[11px] leading-5 font-semibold whitespace-nowrap motion-reduce:animate-none ${due.tone}`}
                          data-money-quote-due={due.key}
                        >
                          {due.text}
                        </span>
                      )}
                    </span>
                    <span className="block text-xs text-sub">
                      {q.amount != null ? `${won(q.amount)} (${q.vat_included ? '부가세 포함' : '부가세 별도'})` : '아직 금액을 안 보냈어요'}
                      {q.request?.due_date && <span className={late ? 'text-rose-600' : ''}> · 마감 {fmtDate(q.request.due_date)}</span>}
                    </span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className={`badge ${st.cls}`}>{q.request?.status === 'open' || q.status === 'selected' ? st.label : '마감'}</span>
                    {open && <span className="text-xs font-bold whitespace-nowrap text-brand-600">{q.status === 'submitted' ? '고치기 →' : '견적 내기 →'}</span>}
                  </span>
                </Link>
              )
            }
            return (
              <>
                <div className="card divide-y divide-line py-1">{(openQ.length ? openQ : doneQ).map(row)}</div>
                {openQ.length > 0 && doneQ.length > 0 && (
                  <details className="group mt-2" data-money-quote-done>
                    <summary className="tap flex cursor-pointer items-center justify-center rounded-2xl py-2.5 text-sm font-semibold text-sub active:opacity-60">
                      <span className="group-open:hidden">지난 견적 {doneQ.length}개</span>
                      <span className="hidden group-open:inline">접기</span>
                    </summary>
                    <div className="card divide-y divide-line py-1 group-open:animate-slide-down group-open:[animation-duration:250ms] motion-reduce:group-open:animate-none">
                      {doneQ.map(row)}
                    </div>
                  </details>
                )}
              </>
            )
          })()
        )}
      </section>

      <section id="pay" className="scroll-mt-20">
        <h2 className="section-title">
          <Icon name="card" className="text-brand-600" /> 대금
        </h2>
        {pays.length === 0 ? (
          <p className="card flex animate-[rise_0.25s_var(--ease-spring)_both] items-center gap-2 px-4 py-3 text-sm" data-pay-none>
            <Icon name="card" className="shrink-0 text-mute" />
            <span className="min-w-0 flex-1 truncate font-semibold text-sub">아직 대금 내역이 없어요</span>
            <span className="shrink-0 text-xs whitespace-nowrap text-mute">선정되면 여기에</span>
          </p>
        ) : (
          // ✏️ 정기 개선 2026-12-05 20:36: 받은 대금은 받은 달별로 묶어 접고 펴기 (최근 달부터 · 회사 쪽 '대금 지급'과 같은 모양, 아래 data-money-months)
          //   받을 대금은 예전처럼 맨 위 카드에 그대로 · 한 줄 모양·글자는 그대로 (예전: 한 카드에 받을 것·받은 것을 이어서, 받은 것은 지급 예정일 오래된 순)
          (() => {
            const payRow = (p: (typeof pays)[number]) => {
              // 지급 완료 · n일 지남 · 오늘 지급 · D-n · 협의 중 (짧은 배지 하나로)
              const due = payDue(p.due_date, p.paid_at, today)
              return (
                <div key={p.id} className="flex items-center justify-between gap-3 py-3" data-pay-row={p.title}>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-mute">{p.company}</span>
                    <span className="block truncate font-semibold">{p.title}</span>
                    {/* 날짜 한 줄 · 계산서 한 줄 (한 줄에 이어 쓰면 360px에서 '필요'만 아래로 떨어져서) */}
                    <span className={`block truncate text-xs ${due.tone === 'late' ? 'font-semibold text-rose-600' : 'text-sub'}`}>
                      {p.paid_at ? `받은 날 ${fmtDate(p.paid_at.slice(0, 10))}` : p.due_date ? `지급 예정 ${fmtDate(p.due_date)}` : '지급일 협의 중'}
                      {/* 지급일이 지났으면 그 회사 문의함으로 바로 (물어볼 글이 빠른 답장에 준비됨) · 물어본 뒤엔 답을 보러 */}
                      {due.tone === 'late' && !p.paid_at && p.due_date && (
                        <>
                          {' · '}
                          {sent.has(`paydue|${p.company_id}|${invoiceTag(p.title, won(p.amount))} (지급 예정 ${fmtDate(p.due_date)})`) ? (
                            <Link href={`/me/chat?co=${p.company_id}`} className="tap font-normal text-sub" data-paydue-ask="asked">
                              ✓ 물어봄 ›
                            </Link>
                          ) : (
                            <Link href={`/me/chat?co=${p.company_id}&ask=paydue&pay=${p.id}`} className="tap underline-offset-2 hover:underline" data-paydue-ask="new">
                              물어보기 ›
                            </Link>
                          )}
                        </>
                      )}
                    </span>
                    {p.invoice_at ? (
                      <span className="block truncate text-xs text-mute" data-invoice="in">
                        세금계산서 접수됨
                      </span>
                    ) : sent.has(`invoice|${p.company_id}|${invoiceTag(p.title, won(p.amount))}`) ? (
                      // 보냈다고 알렸고 회사가 아직 '받음'을 누르기 전
                      <span className="block truncate text-xs text-sub" data-invoice="told">
                        ✓ 계산서 보냈다고 알렸어요 · 확인 전
                      </span>
                    ) : (
                      // 계산서를 보냈으면 그 회사 문의함으로 바로 (보낼 글이 빠른 답장에 준비됨 → 회사 화면엔 '계산서 받음' 버튼)
                      <Link
                        href={`/me/chat?co=${p.company_id}&ask=invoice&pay=${p.id}`}
                        className="tap block truncate text-xs text-sub"
                        data-invoice="need"
                      >
                        {/* 여러 줄에 같은 주황 문장이 되풀이되지 않게: 상태는 회색 · 할 일만 강조색 */}
                        세금계산서 발행 필요 · <span className="font-semibold text-brand-600">알리기 ›</span>
                      </Link>
                    )}
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <span className="font-extrabold whitespace-nowrap tabular-nums">{won(p.amount)}</span>
                    <span className={`badge tabular-nums ${DUE_TONE[due.tone]}`} data-pay-due={due.tone}>
                      {due.label}
                    </span>
                    {/* ✏️ 정기 개선 2026-12-11 12:35: 계산서를 아직 안 보낸 대금(왼쪽 '세금계산서 발행 필요 · 알리기'와 같은 기준)만 — 그 견적 링크의 발행 정보 카드로
                        0.2초 톡 (움직임 줄이기면 없음) · 견적 없이 만든 대금·선정 안 된 견적이면 안 보임 */}
                    {!p.invoice_at && !sent.has(`invoice|${p.company_id}|${invoiceTag(p.title, won(p.amount))}`) && p.quote_id && quoteToken.get(p.quote_id) && (
                      <Link
                        href={`/quote/${quoteToken.get(p.quote_id)}#invoice-info`}
                        // 누르는 곳은 위아래로만 넓힘 (오른쪽 끝이라 옆으로 넓히면 줄 밖으로 삐져나와서 · tap 대신)
                        className="relative animate-[pop_0.2s_var(--ease-spring)_both] rounded-full bg-brand-50 px-2 text-[11px] leading-5 font-semibold whitespace-nowrap text-brand-700 after:absolute after:inset-x-0 after:-inset-y-2.5 after:content-[''] active:opacity-60 motion-reduce:animate-none"
                        data-invoice-info-link={p.title}
                      >
                        🧾 발행 정보
                      </Link>
                    )}
                  </span>
                </div>
              )
            }
            // ✏️ 정기 개선 2026-12-05 20:36: 받을 대금(위 카드) · 받은 대금(받은 달별 · 최근 달부터, 달 안에서는 최근에 받은 것부터)
            const openPays = pays.filter((p) => !p.paid_at)
            const byMonth = new Map<string, typeof pays>()
            for (const p of pays) if (p.paid_at) byMonth.set(p.paid_at.slice(0, 7), [...(byMonth.get(p.paid_at.slice(0, 7)) ?? []), p])
            const months = [...byMonth.entries()]
              .sort((a, b) => b[0].localeCompare(a[0]))
              .map(([ym, list]) => [ym, [...list].sort((a, b) => (b.paid_at ?? '').localeCompare(a.paid_at ?? ''))] as const)
            // 계산서를 아직 알리지 않은 받은 대금 (줄의 '세금계산서 발행 필요 · 알리기'와 같은 기준 · 알렸으면 빼고)
            const needInvoice = (p: (typeof pays)[number]) => !p.invoice_at && !sent.has(`invoice|${p.company_id}|${invoiceTag(p.title, won(p.amount))}`)
            const thisMonth = today.slice(0, 7)
            return (
              <div className="space-y-4">
                {openPays.length > 0 && <div className="card divide-y divide-line py-1">{openPays.map(payRow)}</div>}
                {months.length > 0 && (
                  <div className="space-y-3" data-money-months>
                    {months.map(([ym, list], i) => {
                      const firmsIn = new Set(list.map((p) => p.company_id)).size
                      const noInv = list.filter(needInvoice).length
                      return (
                        // 달마다 접고 펴기: 접으면 '2026년 11월 · 받은 n건 · 합계 · 회사 n곳 · 계산서 발행 필요 n건' 한 줄만
                        //   펼쳐 두는 달: 달이 하나뿐 · 가장 최근 달 · 계산서를 아직 알리지 않은 건이 있는 달 (할 일이 접혀 숨지 않게)
                        <details key={ym} open={months.length <= 1 || i === 0 || noInv > 0} className="group/month" data-money-month={ym}>
                          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-1 py-1.5 transition-colors duration-200 select-none before:hidden active:bg-bg [&::-webkit-details-marker]:hidden">
                            {/* 펴면 화살표가 0.2초 돌아감 (움직임 줄이기면 바로) */}
                            <svg viewBox="0 0 24 24" className="size-4 shrink-0 -rotate-90 text-mute transition-transform duration-200 group-open/month:rotate-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                              <path d="M6 9l6 6 6-6" />
                            </svg>
                            <div className="min-w-0 flex-1">
                              <h3 className="flex items-center gap-1.5 text-[15px] font-bold">
                                {monthLabel(ym)}
                                {ym === thisMonth && <span className="badge bg-brand-50 text-brand-700">이번 달</span>}
                              </h3>
                              {/* 합계는 위 줄들의 금액을 그대로 더한 값 (위 '받은 대금' 칸과 같은 기준) · 여러 회사면 몇 곳인지 */}
                              <p className="text-xs text-sub tabular-nums" data-money-month-sum>
                                <span className="whitespace-nowrap">
                                  받은 {list.length}건 · <b className="text-ink">{won(list.reduce((n, p) => n + p.amount, 0))}</b>
                                </span>
                                {!co && firmsIn > 1 && <span className="whitespace-nowrap" data-money-month-firms={firmsIn}> · 회사 {firmsIn}곳</span>}
                                {noInv > 0 && (
                                  <span className="font-semibold whitespace-nowrap text-amber-700" data-money-month-noinv={noInv}>
                                    {' '}
                                    · 계산서 발행 필요 {noInv}건
                                  </span>
                                )}
                              </p>
                            </div>
                          </summary>
                          {/* 펼치면 줄들이 0.2초 내려오며 나타남 (움직임 줄이기면 바로) */}
                          <div className="card mt-2 divide-y divide-line py-1 animate-[slide-down_0.2s_ease-out_both]" data-money-month-list>
                            {list.map(payRow)}
                          </div>
                        </details>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })()
        )}
      </section>
      </>
      )}

      {user.memberType === 'expert' && (
        <Link href="/me/history" className="card-link flex items-center justify-between p-4 text-sm font-semibold">
          <span className="min-w-0 truncate" data-pro-payslip>
            <Icon name="receipt" className="text-mute" /> 전문가 의뢰로 일한 대금 (지급명세서)
          </span>
          <span className="text-brand-600">보기 →</span>
        </Link>
      )}
    </div>
  )
}
