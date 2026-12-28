import type { Metadata } from 'next'
import Link from 'next/link'
import { deletePayment, importVendorFromCompany, markInvoice, markVendorPaid, setPaymentDue } from '@/app/actions/vendor' // ✏️ 정기 개선 2026-11-28 05:36: importVendorFromCompany
import { ContactButtons } from '@/components/Contact'
import Empty from '@/components/Empty'
import Flash from '@/components/Flash'
import Fold from '@/components/Fold'
import HashFocus from '@/components/HashFocus' // ✏️ 정기 개선 2026-11-28 11:36
import { ConfirmSubmit, CopyButton, SubmitButton } from '@/components/ui'
import { PaymentForm, QuoteRequestForm, VendorForm, type QuoteReuse } from '@/components/vendor' // ✏️ 정기 개선 2026-11-28 07:36: QuoteReuse
import { decrypt } from '@/lib/crypto'
import { db, must } from '@/lib/db'
import { maskAccount, won } from '@/lib/format'
import { requireAdmin } from '@/lib/session'
import { getSettings } from '@/lib/data'
import { GroupContact } from '@/components/GroupContact'
import { fmtDate, kstDate } from '@/lib/time'
import type { Job, Quote, QuoteRequest, Vendor, VendorPayment } from '@/lib/types'
import { isUuid } from '@/lib/validate'
import { lowestQuote, payState, vatTotal } from '@/lib/vendors' // ✏️ 정기 개선 2026-12-05 17:36: vatTotal (달 합계)
// ✏️ 정기 개선 2026-12-05 17:36: 지급 완료를 달별로 묶을 때 '2026년 11월' (서류 메뉴·지난 공고와 같은 글자)
import { monthLabel } from '@/lib/docList'
import { quoteDue } from '@/lib/due' // ✏️ 정기 개선 2026-11-28 17:36
// ✏️ 정기 개선 2026-12-04 16:36: 탭 밑줄 미끄러짐
import TabSlide from '@/components/TabSlide'
import VendorFind from '@/components/VendorFind' // ✏️ 정기 개선 2026-12-28 12:35: 새로 추가 (업체 찾기 · 내 다른 회사 업체도 함께)

export const metadata: Metadata = { title: '외주 관리' }

const TABS = [
  ['quotes', '견적 요청'],
  ['pay', '대금 지급'],
  ['list', '업체'],
] as const

export default async function VendorsPage(props: PageProps<'/admin/vendors'>) {
  const admin = await requireAdmin()
  const sp = await props.searchParams
  const tab = TABS.find(([k]) => k === sp.tab)?.[0] ?? 'quotes'
  const show = sp.show === 'paid' ? 'paid' : sp.show === 'all' ? 'all' : 'unpaid'
  const presetJob = typeof sp.job === 'string' && isUuid(sp.job) ? sp.job : ''
  const today = kstDate()
  const [vendors, requests, payments, jobs] = await Promise.all([
    db()
      .from('vendors')
      .select('*').eq('company_id', admin.companyId)
      .then((r) => (must(r) as Vendor[]).sort((a, b) => a.name.localeCompare(b.name, 'ko'))),
    db()
      .from('quote_requests')
      .select('*').eq('company_id', admin.companyId)
      .order('created_at', { ascending: false })
      .limit(200)
      .then((r) => (must(r) as QuoteRequest[]).sort((a, b) => b.created_at.localeCompare(a.created_at))),
    db()
      .from('vendor_payments')
      .select('*').eq('company_id', admin.companyId)
      .then((r) => must(r) as VendorPayment[]),
    // 연결할 공고: 최근 끝났거나 앞으로 있을 공고
    db()
      .from('jobs')
      .select('id, title, start_date, end_date, status').eq('company_id', admin.companyId)
      .gte('end_date', kstDate(new Date(Date.now() - 90 * 86_400_000)))
      .order('start_date', { ascending: false })
      .limit(200)
      .then((r) => (must(r) as Pick<Job, 'id' | 'title' | 'start_date' | 'end_date' | 'status'>[]).filter((j) => j.status !== 'draft')),
  ])
  // 견적은 이 회사 견적 요청에 딸린 것만
  const quotes = requests.length
    ? (must(
        await db().from('quotes').select('id, request_id, vendor_id, amount, vat_included, status').in('request_id', requests.map((r) => r.id)),
      ) as Pick<Quote, 'id' | 'request_id' | 'vendor_id' | 'amount' | 'vat_included' | 'status'>[])
    : []
  const vendorOf = new Map(vendors.map((v) => [v.id, v]))
  const jobOf = new Map(jobs.map((j) => [j.id, j]))
  const jobOpts = jobs.map((j) => ({ id: j.id, label: `${fmtDate(j.start_date)} · ${j.title}` }))
  const activeVendors = vendors.filter((v) => v.active)
  // ✏️ 정기 개선 2026-11-28 05:36: 내가 대표·관리자로 있는 다른 회사의 외주사 중 이 회사에 아직 없는 곳 (업체 탭 '내 다른 회사 업체 가져오기')
  // 최고 관리자 권한으로만 보이는 회사는 빼고 · 같은 상호·연락처·사업자번호가 이미 있으면 뺌 · 계좌는 읽지 않음
  // ✏️ 정기 개선 2026-11-28 09:36: 견적 탭이 비어 있는 새 회사에도 같은 목록으로 '내 다른 회사 업체 가져오기 · n곳' 버튼 (같은 조건 · 계좌는 읽지 않음)
  const emptyQuotes = tab === 'quotes' && activeVendors.length === 0 && requests.length === 0
  const otherCos = tab === 'list' || emptyQuotes ? admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super') : []
  const dg = (x: string | null | undefined) => (x ?? '').replace(/\D/g, '')
  const importable = otherCos.length
    ? (
        must(
          await db()
            .from('vendors')
            .select('id, company_id, name, category, contact_name, phone, business_no, active')
            .in('company_id', otherCos.map((c) => c.id))
            .eq('active', true)
            .limit(300),
        ) as Pick<Vendor, 'id' | 'company_id' | 'name' | 'category' | 'contact_name' | 'phone' | 'business_no' | 'active'>[]
      )
        .filter((o) => o.active && otherCos.some((c) => c.id === o.company_id))
        .filter(
          (o) =>
            !vendors.some(
              (m) =>
                m.name.trim() === o.name.trim() ||
                (dg(o.phone).length >= 9 && dg(m.phone) === dg(o.phone)) ||
                (dg(o.business_no).length === 10 && dg(m.business_no) === dg(o.business_no)),
            ),
        )
        .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
    : []
  const coName = new Map(otherCos.map((c) => [c.id, c.name]))
  // ✏️ 정기 개선 2026-11-28 07:36: 새 견적 요청 '지난 요청으로 채우기' — 이 회사 최근 요청(제목이 같으면 최근 것 하나) 4개 + 그때 업체(지금 거래 중인 곳만)
  // 내가 대표·관리자로 있는 다른 회사의 최근 요청은 제목·내용만 3개 (최고 관리자 권한으로만 보이는 회사는 빼고 · 업체·금액은 읽지 않음)
  const activeIds = new Set(activeVendors.map((v) => v.id))
  const seenTitle = new Set<string>()
  const reuse: QuoteReuse[] = []
  if (tab === 'quotes') {
    for (const r of requests) {
      const k = r.title.trim()
      if (seenTitle.has(k)) continue
      seenTitle.add(k)
      reuse.push({ id: r.id, title: r.title, details: r.details, vendorIds: [...new Set(quotes.filter((q) => q.request_id === r.id).map((q) => q.vendor_id))].filter((v) => activeIds.has(v)) })
      if (reuse.length >= 4) break
    }
    const reqCos = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
    if (reqCos.length) {
      const others = (
        must(
          await db()
            .from('quote_requests')
            .select('id, company_id, title, details, created_at')
            .in('company_id', reqCos.map((c) => c.id))
            .order('created_at', { ascending: false })
            .limit(30),
        ) as Pick<QuoteRequest, 'id' | 'company_id' | 'title' | 'details' | 'created_at'>[]
      )
        .filter((o) => reqCos.some((c) => c.id === o.company_id))
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
      let n = 0
      for (const o of others) {
        const k = o.title.trim()
        if (seenTitle.has(k)) continue
        seenTitle.add(k)
        reuse.push({ id: o.id, title: o.title, details: o.details, vendorIds: [], from: reqCos.find((c) => c.id === o.company_id)?.name ?? '다른 회사' })
        if (++n >= 3) break
      }
    }
  }

  // 지급 목록: 지급일 지난 것 → 곧 → 예정(날짜순, 날짜 없는 건 뒤) → 지급 완료(최근 순)
  const rank = { overdue: 0, soon: 1, planned: 2, paid: 3 }
  const payRows = payments
    .map((p) => ({ p, st: payState(p, today) }))
    .filter(({ st }) => (show === 'unpaid' ? st.key !== 'paid' : show === 'paid' ? st.key === 'paid' : true))
    .sort(
      (a, b) =>
        rank[a.st.key] - rank[b.st.key] ||
        (a.st.key === 'paid' ? (b.p.paid_at ?? '').localeCompare(a.p.paid_at ?? '') : (a.p.due_date ?? '9999').localeCompare(b.p.due_date ?? '9999')),
    )
  // ✏️ 정기 개선 2026-12-05 17:36: '지급 완료'·'전체'에서 지급한 건은 지급한 달별로 묶음 (최근 달부터) · 지급 전 건은 예전처럼 위에 그대로
  const payOpenRows = payRows.filter(({ st }) => st.key !== 'paid')
  const payMonths: [string, typeof payRows][] = []
  {
    const byMonth = new Map<string, typeof payRows>()
    for (const r of payRows) {
      if (r.st.key !== 'paid' || !r.p.paid_at) continue
      const ym = r.p.paid_at.slice(0, 7)
      byMonth.set(ym, [...(byMonth.get(ym) ?? []), r])
    }
    payMonths.push(...[...byMonth.entries()].sort((x, y) => y[0].localeCompare(x[0])))
  }
  const thisMonth = today.slice(0, 7)
  // 처음엔 최근 달과 세금계산서를 아직 안 받은 건이 있는 달만 펼침 (달이 하나면 펼침) · 주소의 #pay-… 건이 접힌 달에 있으면 HashFocus가 펼침
  const payMonthOpen = (i: number, list: typeof payRows) => payMonths.length <= 1 || i === 0 || list.some(({ p }) => !p.invoice_at)
  const unpaid = payments.filter((p) => !p.paid_at)
  const overdue = unpaid.filter((p) => p.due_date && p.due_date < today)
  const noInvoice = payments.filter((p) => !p.invoice_at)
  const openRequests = requests.filter((r) => r.status === 'open')
  // 세금계산서를 아직 안 보낸 업체 (연락처 있는 곳만) → 대금 지급 탭에서 한 번에 문자로 요청 · 발행에 필요한 우리 사업자번호를 넣어 보냄
  const invoiceVendors = [...new Set(noInvoice.map((p) => p.vendor_id))].map((id) => vendorOf.get(id)).filter((v): v is Vendor => !!v?.phone)
  // ✏️ 정기 개선 2026-12-11 09:35: 같은 설정에서 대표자·사업장 주소도 꺼내 문자에 함께 (업체가 따로 묻지 않고 바로 발행) — 우리 회사(admin.companyId) 설정만
  // 예전: const bizNo = tab === 'pay' && invoiceVendors.length > 0 ? ((await getSettings(admin.companyId)).business_no ?? '') : ''
  const invoiceSet = tab === 'pay' && invoiceVendors.length > 0 ? await getSettings(admin.companyId) : null
  const bizNo = invoiceSet?.business_no ?? ''
  const invoiceExtra = [invoiceSet?.ceo_name && `대표 ${invoiceSet.ceo_name}`, invoiceSet?.company_address && `주소 ${invoiceSet.company_address}`].filter(Boolean).join('\n')
  const nothing = openRequests.length === 0 && unpaid.length === 0 && noInvoice.length === 0

  return (
    <div className="space-y-5">
      <Flash m={sp.m} />
      <div>
        <h1 className="text-2xl font-extrabold">외주 관리</h1>
        <p className="mt-1 text-sm text-sub">견적 비교 · 대금 지급 · 세금계산서를 한곳에서</p>
      </div>

      {/* 한눈에: 지급할 금액만 크게 + 진행 중 견적 · 지급일 지남 · 계산서 안 받음 짧은 칩 (아무것도 없으면 숫자 0 칸들 없이) */}
      {!nothing && (
        <section className="card space-y-2.5 px-4 py-3.5" data-vendor-summary>
          <Link href="/admin/vendors?tab=pay" className="flex items-baseline justify-between gap-3">
            <span className="text-xs font-semibold text-mute">지급할 금액</span>
            <span className="truncate text-xl font-extrabold tabular-nums">{won(unpaid.reduce((n, p) => n + p.amount, 0))}</span>
          </Link>
          {/* ✏️ 정기 개선 2026-12-20 00:35 — 새로 추가: 위 '지급할 금액'을 언제 줘야 하는지 한 줄 막대로 (지급일 지남 빨강 · 3일 안 주황 · 그 뒤·예정일 없음 회색)
              대금 지급 탭 배지와 같은 기준(payState) · 지남·3일 안이 하나도 없으면 막대 없음 (다 회색이라 볼 게 없음) · 0원인 칸은 설명에서 뺌
              숫자는 위 금액을 나눈 것뿐 (계산 규칙·저장 자료는 그대로) · 0.25초 차오름 (칸마다 조금씩 늦게) · 움직임 줄이기면 바로
              '대금 지급' 탭에서만 보임 — 첫 화면(견적·업체 탭) 위 칸은 예전처럼 낮게 (batch116 '카드 낮게') */}
          {(() => {
            const total = unpaid.reduce((n, p) => n + p.amount, 0)
            const part = (k: 'overdue' | 'soon' | 'planned') => unpaid.filter((p) => payState(p, today).key === k).reduce((n, p) => n + p.amount, 0)
            const parts = (
              [
                ['overdue', '지남', part('overdue'), 'bg-rose-500'],
                ['soon', '3일 안', part('soon'), 'bg-amber-400'],
                ['planned', '예정', part('planned'), 'bg-gray-300'],
              ] as const
            ).filter(([, , n]) => n > 0)
            if (tab !== 'pay' || total <= 0 || !parts.some(([k]) => k !== 'planned')) return null
            // 아주 적은 몫도 칸이 보이게 최소 4% · 마지막 칸은 남은 자리를 채움
            const pct = (n: number) => `${Math.max(4, Math.round((n / total) * 100))}%`
            return (
              <Link href="/admin/vendors?tab=pay" className="block space-y-1.5" data-vendor-timing>
                <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-bg" aria-hidden>
                  {parts.map(([k, , n, bg], i) => (
                    <span
                      key={k}
                      className={`h-full origin-left animate-[grow_0.25s_ease-out_both] rounded-full motion-reduce:animate-none ${bg} ${i === parts.length - 1 ? 'min-w-1 flex-1' : 'shrink-0'}`}
                      style={{ width: i === parts.length - 1 ? undefined : pct(n), animationDelay: `${i * 0.06}s` }}
                      data-vendor-timing-part={k}
                    />
                  ))}
                </div>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-sub">
                  {parts.map(([k, label, n, bg]) => (
                    <span key={k} className="flex items-center gap-1 whitespace-nowrap" data-vendor-timing-key={k}>
                      <i aria-hidden className={`size-2 shrink-0 rounded-full ${bg}`} />
                      {label} <b className={`tabular-nums ${k === 'overdue' ? 'text-rose-700' : 'text-ink'}`}>{won(n)}</b>
                    </span>
                  ))}
                </p>
              </Link>
            )
          })()}
          <div className="flex flex-wrap gap-1.5 text-xs font-semibold">
            {(
              [
                ['진행 중 견적', openRequests.length, '/admin/vendors?tab=quotes', 'bg-brand-50 text-brand-700'],
                ['지급일 지남', overdue.length, '/admin/vendors?tab=pay', 'bg-rose-50 text-rose-700'],
                ['계산서 안 받음', noInvoice.length, '/admin/vendors?tab=pay&show=all', 'bg-amber-50 text-amber-800'],
              ] as const
            ).map(([k, n, href, tone]) => (
              <Link key={k} href={href} className={`rounded-full px-2.5 py-1 ${n ? tone : 'bg-bg text-mute'}`} data-vendor-chip={k}>
                {k} {n}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ✏️ 정기 개선 2026-11-28 19:36: 탭 누름 반응(살짝 흐려짐) · '업체' 탭에 거래 중인 업체 수 (위 요약 칸에 없는 숫자만) · 바꾼 탭 내용은 0.25초 살짝 올라옴 */}
      {/* ✏️ 정기 개선 2026-12-04 16:36: relative 더함 (밑줄 미끄러짐 막대의 자리 기준 · 예전: flex border-b border-line) */}
      <div className="relative flex border-b border-line">
        {TABS.map(([k, label]) => (
          <Link
            key={k}
            href={`/admin/vendors?tab=${k}`}
            aria-current={tab === k ? 'page' : undefined}
            className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-bold transition active:opacity-60 ${tab === k ? 'border-ink text-ink' : 'border-transparent text-mute'}`}
          >
            {label}
            {k === 'pay' && overdue.length > 0 && <span className="ml-1 rounded-full bg-rose-500 px-1.5 text-[10px] text-white">{overdue.length}</span>}
            {k === 'list' && activeVendors.length > 0 && (
              <span className="ml-1 text-xs font-semibold text-mute tabular-nums" data-vendor-tab-count>
                {activeVendors.length}
              </span>
            )}
          </Link>
        ))}
        {/* ✏️ 정기 개선 2026-12-04 16:36: 탭을 바꾸면 밑줄이 옛 탭에서 새 탭으로 0.25초 미끄러짐 (움직임 줄이기면 그대로 바뀜) */}
        <TabSlide group="vendor-tabs" active={tab} />
      </div>

      {/* 새 회사: 등록한 업체가 아직 없으면 견적 양식 대신 '업체부터 등록' 한 단계만 */}
      {tab === 'quotes' && activeVendors.length === 0 && requests.length === 0 && (
        <div data-vendor-first data-vendor-panel="quotes" className="animate-[rise_0.25s_var(--ease-spring)_both] motion-reduce:animate-none">
          <Empty icon="🏢" title="견적을 받으려면 업체부터 등록해요">
            <p>상호·연락처만 넣으면 돼요. 등록하면 여러 업체에 한꺼번에 견적을 받아 비교할 수 있어요.</p>
            <Link href="/admin/vendors?tab=list" className="btn-primary mt-4 inline-flex px-5 py-2.5 text-sm">
              업체 등록하러 가기
            </Link>
            {/* ✏️ 정기 개선 2026-11-28 09:36: 내 다른 회사에 업체가 있으면 한 번에 가져오러 (업체 탭 '가져오기' 칸이 펼쳐지고 테두리 한 번) */}
            {importable.length > 0 && (
              <div className="mt-2">
                <Link
                  href="/admin/vendors?tab=list&import=1#vendor-import"
                  data-vendor-import-cta
                  className="btn-gray inline-flex animate-[pop_0.25s_ease-out_both] px-5 py-2.5 text-sm whitespace-nowrap motion-reduce:animate-none"
                >
                  내 다른 회사 업체 가져오기 · {importable.length}곳
                </Link>
              </div>
            )}
          </Empty>
        </div>
      )}
      {tab === 'quotes' && (activeVendors.length > 0 || requests.length > 0) && (
        <div className="space-y-3 animate-[rise_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-vendor-panel="quotes">
          <Fold title="＋ 새 견적 요청" summary="여러 업체에 같은 내용으로 견적을 받아 비교해요" open={!!presetJob || requests.length === 0} className="space-y-4">
            <QuoteRequestForm
              vendors={activeVendors.map((v) => ({ id: v.id, label: v.name, category: v.category }))}
              jobs={jobOpts}
              jobId={presetJob}
              recent={reuse} // ✏️ 정기 개선 2026-11-28 07:36
            />
          </Fold>
          {requests.length === 0 ? (
            <Empty icon="📄" title="아직 견적 요청이 없어요">
              위에서 업체를 골라 견적을 요청해 보세요.
            </Empty>
          ) : (
            // ✏️ 정기 개선 2026-11-28 17:36: 받는 중인 요청은 마감이 가까운 순 (마감일 없음은 뒤 · 같으면 원래 순서)
            [...[...openRequests].sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999')), ...requests.filter((r) => r.status !== 'open')].map((r) => {
              const qs = quotes.filter((q) => q.request_id === r.id)
              const got = qs.filter((q) => q.amount != null)
              // 최저는 부가세 포함 기준 (견적 비교 화면과 같게)
              const { low, anyExcluded } = lowestQuote(qs)
              const picked = qs.find((q) => q.status === 'selected')
              const late = r.status === 'open' && r.due_date && r.due_date < today
              return (
                <Link key={r.id} href={`/admin/vendors/requests/${r.id}`} className="card-link block space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="min-w-0 font-bold">{r.title}</p>
                    <span
                      className={`badge shrink-0 ${
                        r.status === 'open' ? (late ? 'bg-amber-100 text-amber-800' : 'bg-brand-50 text-brand-700') : r.status === 'closed' ? 'bg-ink text-white' : 'bg-gray-100 text-mute'
                      }`}
                    >
                      {r.status === 'open' ? (late ? '마감일 지남' : '견적 받는 중') : r.status === 'closed' ? (picked ? '선정 완료' : '마감') : '취소'}
                    </span>
                  </div>
                  <p className="text-sm text-sub">
                    받은 견적 <b className="text-ink">{got.length}</b>/{qs.length}곳
                    {low != null && (
                      <>
                        {' · '}
                        <span className="whitespace-nowrap" data-request-low>
                          최저 {won(low)}
                          {anyExcluded && <span className="text-xs text-mute"> 부가세 포함</span>}
                        </span>
                      </>
                    )}
                    {picked && <> · 선정 {vendorOf.get(picked.vendor_id)?.name} {won(picked.amount)}</>}
                  </p>
                  <p className="text-xs text-mute">
                    {r.due_date ? `마감 ${fmtDate(r.due_date)}` : '마감일 없음'}
                    {/* ✏️ 정기 개선 2026-11-28 17:36: 받는 중이고 마감이 오늘·내일이면 짧은 배지 (지난 것은 위 '마감일 지남'이 이미 알려 줌 · 0.25초 톡) */}
                    {(() => {
                      const due = r.status === 'open' ? quoteDue(r.due_date, today) : null
                      return due && due.key !== 'late' ? (
                        <span
                          className={`ml-1.5 inline-block animate-[pop_0.25s_ease-out_both] rounded-full px-1.5 text-[11px] leading-5 font-semibold whitespace-nowrap motion-reduce:animate-none ${due.tone}`}
                          data-request-due={due.key}
                        >
                          {due.text}
                        </span>
                      ) : null
                    })()}
                    {r.job_id && jobOf.get(r.job_id) && ` · ${jobOf.get(r.job_id)!.title}`}
                  </p>
                </Link>
              )
            })
          )}
        </div>
      )}

      {tab === 'pay' && <HashFocus prefix="pay-" /> /* ✏️ 정기 개선 2026-11-28 11:36 */}
      {tab === 'pay' && (
        <div className="space-y-3 animate-[rise_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-vendor-panel="pay">
          {invoiceVendors.length > 0 && (
            // 한 줄: '계산서 안 받은 업체 n곳' + 문자로 요청 (받는 사람·문구·우리 사업자번호를 채운 채 문자 앱이 열림)
            <div className="flex items-center gap-2 rounded-2xl bg-white py-1.5 pr-1.5 pl-3.5 ring-1 ring-line" data-invoice-ask>
              <p className="min-w-0 flex-1 truncate text-sm text-sub">
                계산서 안 받은 업체 <b className="text-ink">{invoiceVendors.length}곳</b>
              </p>
              <GroupContact
                copy={false}
                className="chip-primary shrink-0 whitespace-nowrap"
                phones={invoiceVendors.map((v) => v.phone)}
                label="문자로 계산서 요청"
                // ✏️ 정기 개선 2026-12-11 09:35: 대표·주소 줄 추가 · 예전: body={`[${admin.companyName}] 대금 건 세금계산서 발행을 부탁드려요.${bizNo ? `\n사업자등록번호 ${bizNo}` : ''}`}
                body={`[${admin.companyName}] 대금 건 세금계산서 발행을 부탁드려요.${bizNo ? `\n사업자등록번호 ${bizNo}` : ''}${invoiceExtra ? `\n${invoiceExtra}` : ''}`}
              />
            </div>
          )}
          {/* 접힌 줄은 360px 한 줄 (예전 문구는 끝이 잘려 '(선정한 견적은 자동으로 올…'로 보였음) */}
          <Fold title="＋ 지급 건 등록" summary="견적 없이 직접 등록 · 선정한 견적은 자동" open={!!presetJob} className="space-y-4">
            {activeVendors.length === 0 ? (
              <p className="text-sm text-mute">먼저 ‘업체’ 탭에서 외주사를 등록해 주세요.</p>
            ) : (
              <PaymentForm
                vendors={activeVendors.map((v) => ({ id: v.id, label: v.name }))}
                jobs={jobOpts}
                initial={presetJob ? { vendor_id: '', job_id: presetJob, title: '', amount: 0, vat_included: true, due_date: null, memo: null } : undefined}
              />
            )}
          </Fold>
          <div className="flex gap-1.5">
            {(
              [
                ['unpaid', `지급 전 ${unpaid.length}`],
                ['paid', '지급 완료'],
                ['all', '전체'],
              ] as const
            ).map(([k, label]) => (
              <Link
                key={k}
                href={`/admin/vendors?tab=pay${k === 'unpaid' ? '' : `&show=${k}`}`}
                className={`rounded-full px-3 py-1.5 text-[13px] font-semibold ring-1 ${show === k ? 'bg-ink text-white ring-ink' : 'bg-white text-sub ring-line'}`}
              >
                {label}
              </Link>
            ))}
          </div>
          {payRows.length === 0 ? (
            <Empty icon="💸" title={show === 'unpaid' ? '지급할 대금이 없어요' : '지급 내역이 없어요'}>
              견적을 선정하거나 위에서 직접 등록하면 여기에 올라와요.
            </Empty>
          ) : (
            // ✏️ 정기 개선 2026-12-05 17:36: 지급 완료 건은 지급한 달별로 묶어 접고 펴기 (아래 data-pay-months) — 카드 모양은 그대로 (예전: payRows.map 한 줄로 쭉)
            (() => {
              const payCard = ({ p, st }: (typeof payRows)[number]) => {
              const v = vendorOf.get(p.vendor_id)
              const account = v ? decrypt(v.bank_account_enc) : null
              const job = p.job_id ? jobOf.get(p.job_id) : null
              return (
                // ✏️ 정기 개선 2026-11-28 11:36: id·scroll-mt·data-[hash-focus] 테두리 — 견적 화면 '대금 지급에서 보기 →'로 오면 그 지급 건이 가운데로 + 테두리
                <div
                  key={p.id}
                  id={`pay-${p.id}`}
                  className={`card scroll-mt-32 space-y-2.5 p-4 transition-shadow duration-200 data-[hash-focus]:ring-2 data-[hash-focus]:ring-brand-400 ${st.key === 'overdue' ? 'ring-2 ring-rose-200' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link href={`/admin/vendors/${p.vendor_id}`} className="font-bold">
                        {v?.name ?? '알 수 없는 업체'}
                      </Link>
                      <p className="text-sm text-sub">{p.title}</p>
                      {job && (
                        <Link href={`/admin/jobs/${job.id}?tab=pay`} className="text-xs text-mute underline">
                          {job.title}
                        </Link>
                      )}
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-lg font-extrabold tabular-nums">{won(p.amount)}</p>
                      <p className="text-[11px] text-mute">부가세 {p.vat_included ? '포함' : '별도'}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className={`badge ${st.cls}`}>{st.label}</span>
                    {/* ✏️ 정기 개선 2026-12-20 00:35: '지급 예정 M/D' 뒤에 남은 날 짧게 (D+n 빨강 · D-n 주황, 3일 안만) — 업체 화면과 같은 꼴 · 오늘은 배지가 '오늘 지급'이라 안 붙임
                        예전: … <span className="text-sub">지급 예정 {fmtDate(p.due_date)}</span> … */}
                    {p.paid_at ? <span className="text-mute">{fmtDate(p.paid_at)} 지급</span> : p.due_date ? <span className="text-sub">지급 예정 {fmtDate(p.due_date)}<DueLeft p={p} today={today} /></span> : <span className="text-amber-700">지급 예정일 없음</span>}
                    {p.invoice_at ? (
                      <span className="badge bg-emerald-50 text-emerald-700">계산서 받음 {fmtDate(p.invoice_at)}</span>
                    ) : (
                      <span className="badge bg-amber-50 text-amber-700">계산서 안 받음</span>
                    )}
                  </div>
                  {!p.paid_at && account && (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-bg px-3 py-2 text-sm">
                      <span className="min-w-0 flex-1 text-sub">
                        {v?.bank_name} {maskAccount(account)} · {v?.account_holder ?? v?.name}
                      </span>
                      <CopyButton text={`${v?.bank_name ?? ''} ${account} ${v?.account_holder ?? v?.name ?? ''}`.trim()} label="계좌 복사" className="chip h-8 px-3 text-xs" />
                    </div>
                  )}
                  {!p.paid_at && !account && <p className="text-xs text-rose-600">계좌가 등록되지 않았어요 · 업체 정보에서 등록해 주세요.</p>}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!p.paid_at && (
                      <form action={setPaymentDue.bind(null, p.id)} className="flex items-center gap-1">
                        <input type="date" name="due_date" defaultValue={p.due_date ?? ''} className="input h-8 w-36 py-0 text-xs" aria-label="지급 예정일" />
                        <SubmitButton className="chip h-8 px-2.5 text-xs" pendingText="…">
                          날짜 저장
                        </SubmitButton>
                      </form>
                    )}
                    <form action={markInvoice.bind(null, p.id, !p.invoice_at)}>
                      <SubmitButton className="chip h-8 px-2.5 text-xs" pendingText="…">
                        {p.invoice_at ? '계산서 취소' : '🧾 계산서 받음'}
                      </SubmitButton>
                    </form>
                    <form action={markVendorPaid.bind(null, p.id, !p.paid_at)}>
                      {p.paid_at ? (
                        <ConfirmSubmit className="chip h-8 px-2.5 text-xs" confirmText="지급 완료를 취소할까요?">
                          지급 취소
                        </ConfirmSubmit>
                      ) : (
                        <ConfirmSubmit className="chip-primary h-8 px-2.5 text-xs" confirmText={`${won(p.amount)} 지급 완료?`}>
                          💸 지급 완료
                        </ConfirmSubmit>
                      )}
                    </form>
                    {!p.paid_at && (
                      <form action={deletePayment.bind(null, p.id)} className="ml-auto">
                        <ConfirmSubmit className="h-8 px-2 text-xs font-semibold text-mute" confirmText="지울까요?">
                          지우기
                        </ConfirmSubmit>
                      </form>
                    )}
                  </div>
                </div>
              )
              }
              return (
                <>
                  {payOpenRows.map(payCard)}
                  {payMonths.length > 0 && (
                    <div className="space-y-5" data-pay-months>
                      {payMonths.map(([ym, list], i) => {
                        const sum = list.reduce((s, { p }) => s + (vatTotal(p) ?? 0), 0)
                        const vatMixed = list.some(({ p }) => !p.vat_included)
                        const noInv = list.filter(({ p }) => !p.invoice_at).length
                        return (
                          // 달마다 접고 펴기: 접으면 '2026년 11월 · 지급 n건 · 합계 · 계산서 n건 안 받음' 한 줄만 (지난 공고·서류 메뉴와 같은 모양)
                          <details key={ym} open={payMonthOpen(i, list)} className="group/month" data-pay-month={ym}>
                            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-1 py-1.5 transition-colors duration-200 select-none before:hidden active:bg-bg [&::-webkit-details-marker]:hidden">
                              {/* 펴면 화살표가 0.2초 돌아감 (움직임 줄이기면 바로) */}
                              <svg viewBox="0 0 24 24" className="size-4 shrink-0 -rotate-90 text-mute transition-transform duration-200 group-open/month:rotate-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                                <path d="M6 9l6 6 6-6" />
                              </svg>
                              <div className="min-w-0 flex-1">
                                <h2 className="flex items-center gap-1.5 text-[17px] font-bold">
                                  {monthLabel(ym)}
                                  {ym === thisMonth && <span className="badge bg-brand-50 text-brand-700">이번 달</span>}
                                </h2>
                                {/* 합계는 부가세 포함으로 (별도 건은 10% 더함 · 실제로 나간 돈) · 별도 건이 섞인 달만 '부가세 포함'을 붙임 */}
                                <p className="text-xs text-sub tabular-nums" data-pay-month-sum>
                                  <span className="whitespace-nowrap">
                                    지급 {list.length}건 · <b className="text-ink">{won(sum)}</b>
                                    {vatMixed && <span className="text-mute"> (부가세 포함)</span>}
                                  </span>
                                  {noInv > 0 && (
                                    <span className="font-semibold whitespace-nowrap text-amber-700" data-pay-month-noinv={noInv}>
                                      {' '}
                                      · 계산서 {noInv}건 안 받음
                                    </span>
                                  )}
                                </p>
                              </div>
                            </summary>
                            {/* 펼치면 지급 카드가 0.2초 내려오며 나타남 (움직임 줄이기면 바로) */}
                            <div className="mt-2 space-y-3 animate-[slide-down_0.2s_ease-out_both]" data-pay-month-list>
                              {list.map(payCard)}
                            </div>
                          </details>
                        )
                      })}
                    </div>
                  )}
                </>
              )
            })()
          )}
        </div>
      )}

      {tab === 'list' && (
        <div className="space-y-3 animate-[rise_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-vendor-panel="list">
          {/* 업체가 없으면 등록 칸을 펼친 채로 · 따로 '없어요' 카드는 두지 않음 (같은 말 반복 안 함) */}
          <Fold
            title="＋ 외주사 등록"
            summary="상호·분야·담당자·연락처·대금 받을 계좌"
            badge={
              vendors.length === 0 ? (
                <span className="badge bg-bg text-mute" data-vendor-empty>
                  아직 없어요
                </span>
              ) : undefined
            }
            open={vendors.length === 0}
            className="space-y-4"
          >
            <VendorForm existing={vendors.map((v) => ({ id: v.id, name: v.name, phone: v.phone, business_no: v.business_no }))} />
          </Fold>
          {/* ✏️ 정기 개선 2026-12-28 12:35: 새로 추가 — '업체 찾기' 칸 (이 회사 업체가 있고, 이 회사 업체 + 가져올 수 있는 내 다른 회사 업체가 4곳 이상일 때)
              상호·분야·담당자·초성으로 아래 카드와 '내 다른 회사 업체 가져오기' 줄을 함께 거름 — 화면에 이미 그린 것만 (새로 읽는 자료 없음) */}
          {vendors.length > 0 && vendors.length + importable.length >= 4 && <VendorFind />}
          {/* ✏️ 정기 개선 2026-11-28 05:36: 내 다른 회사에 등록한 업체를 한 번에 (상호·분야·담당자·연락처만 · 계좌는 이 회사에서 다시) — 접어 둠 */}
          {importable.length > 0 && (
            <Fold
              id="vendor-import" // ✏️ 정기 개선 2026-11-28 09:36: 견적 탭 '가져오기' 버튼으로 오면 펼친 채로 테두리 한 번
              open={sp.import === '1'}
              flash={sp.import === '1'}
              title="내 다른 회사 업체 가져오기"
              summary={`${importable[0].name}${importable.length > 1 ? ` 등 ${importable.length}곳` : ''} · 계좌는 빼고 가져와요`}
              className="space-y-2"
            >
              <ul className="divide-y divide-line" data-vendor-import>
                {importable.map((o, i) => (
                  <li
                    key={o.id}
                    className="flex animate-[rise_0.25s_ease-out_both] items-center justify-between gap-2 py-2.5 motion-reduce:animate-none"
                    style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}
                    data-vendor-import-row={o.id}
                    data-find={[o.name, o.category].filter(Boolean).join(' ')} // ✏️ 정기 개선 2026-12-28 12:35: 새로 추가 (업체 찾기가 거르는 글자: 상호·분야)
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {o.name}
                        {o.category && <span className="ml-1.5 text-xs font-medium text-mute">{o.category}</span>}
                      </p>
                      <p className="truncate text-xs text-mute">🏢 {coName.get(o.company_id) ?? '내 다른 회사'}</p>
                    </div>
                    <form action={importVendorFromCompany.bind(null, o.id)} className="shrink-0">
                      <SubmitButton className="chip h-8 px-3 text-xs" pendingText="가져오는 중…" track="다른 회사 업체 가져오기">
                        가져오기
                      </SubmitButton>
                    </form>
                  </li>
                ))}
              </ul>
            </Fold>
          )}
          {vendors.length > 0 &&
            vendors.map((v) => {
              const vq = quotes.filter((q) => q.vendor_id === v.id)
              const vp = payments.filter((p) => p.vendor_id === v.id)
              const due = vp.filter((p) => !p.paid_at).reduce((s, p) => s + p.amount, 0)
              return (
                // ✏️ 정기 개선 2026-12-28 12:35: data-vendor-card · data-find 더함 (업체 찾기가 거르는 글자: 상호·분야·담당자 — 번호·계좌는 안 넣음)
                <div key={v.id} className={`card space-y-2 p-4 ${v.active ? '' : 'opacity-60'}`} data-vendor-card={v.id} data-find={[v.name, v.category, v.contact_name].filter(Boolean).join(' ')}>
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/admin/vendors/${v.id}`} className="min-w-0">
                      <p className="font-bold">
                        {v.name} {!v.active && <span className="badge bg-gray-100 text-mute">거래 중지</span>}
                        {v.user_id && <span className="badge bg-violet-50 text-violet-700">📱 앱 연결</span>}
                      </p>
                      <p className="text-sm text-sub">
                        {[v.category, v.contact_name].filter(Boolean).join(' · ') || '분야·담당자 없음'}
                      </p>
                    </Link>
                    <Link href={`/admin/vendors/${v.id}`} className="shrink-0 text-sm font-semibold text-brand-600">
                      정보 →
                    </Link>
                  </div>
                  {/* ✏️ 정기 개선 2026-12-28 12:35: 0인 숫자(견적 0건·선정 0건·지급 0원)는 흐리게 — 글자는 그대로, 색만 (예전: 한 줄 모두 같은 색)
                      (예전: 견적 {vq.filter((q) => q.amount != null).length}건 · 선정 {vq.filter((q) => q.status === 'selected').length}건 · 지급 {won(vp.filter((p) => p.paid_at).reduce((s, p) => s + p.amount, 0))}) */}
                  <p className="text-xs text-mute">
                    <VendorStat k="quotes" n={vq.filter((q) => q.amount != null).length}>견적 {vq.filter((q) => q.amount != null).length}건</VendorStat> ·{' '}
                    <VendorStat k="picked" n={vq.filter((q) => q.status === 'selected').length}>선정 {vq.filter((q) => q.status === 'selected').length}건</VendorStat> ·{' '}
                    <VendorStat k="paid" n={vp.filter((p) => p.paid_at).reduce((s, p) => s + p.amount, 0)}>지급 {won(vp.filter((p) => p.paid_at).reduce((s, p) => s + p.amount, 0))}</VendorStat>
                    {due > 0 && <b className="text-amber-700"> · 미지급 {won(due)}</b>}
                  </p>
                  {v.phone && <ContactButtons phone={v.phone} name={v.contact_name ? `${v.name} ${v.contact_name}` : v.name} />}
                </div>
              )
            })
          }
        </div>
      )}
    </div>
  )
}

/** ✏️ 정기 개선 2026-12-28 12:35 — 새로 추가: 업체 카드 아래 줄의 숫자 한 칸 (0이면 흐리게 · 글자는 그대로 · 색만 0.2초에 걸쳐 바뀜) */
function VendorStat({ k, n, children }: { k: string; n: number; children: React.ReactNode }) {
  return (
    <span className={`transition-colors duration-200 motion-reduce:transition-none ${n === 0 ? 'text-mute/60' : ''}`} data-vendor-stat={k} data-zero={n === 0 ? '' : undefined}>
      {children}
    </span>
  )
}

/** ✏️ 정기 개선 2026-12-20 00:35 — 새로 추가: 지급 전 대금 카드의 지급일까지 남은 날 (업체 화면 DueLeft와 같은 꼴 · 지급 완료·예정일 없음·4일 넘게 남음·오늘(배지가 '오늘 지급')은 안 씀 · 날짜 계산만) */
function DueLeft({ p, today }: { p: Pick<VendorPayment, 'paid_at' | 'due_date'>; today: string }) {
  if (p.paid_at || !p.due_date) return null
  const d = Math.round((Date.parse(`${p.due_date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
  if (d > 3 || d === 0) return null
  return (
    <>
      {' · '}
      <b className={`whitespace-nowrap font-semibold tabular-nums ${d < 0 ? 'text-rose-600' : 'text-amber-700'}`} data-vendor-due-left>
        {d < 0 ? `D+${-d}` : `D-${d}`}
      </b>
    </>
  )
}
