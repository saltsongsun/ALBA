// 묶음 443 (정기 개선 2026-11-30 03:36 KST)
// 기능 · 외주 업체가 문자 링크로 여는 견적 요청 화면: 선정된 견적이면 '견적이 선정됐어요' 아래에 대금 한 줄
//   · 지급일 전: '대금 1,500,000원 · 지급일이 정해지면 여기에 보여요' → 지급일을 정하면 '지급 예정 M/D(요일)' → 지급하면 '✓ M/D(요일) 지급 완료'(초록)
//   · 이 업체 · 요청한 회사의 대금만 (같은 견적 id를 단 다른 업체 대금은 안 보임) · 선정 전(견적 보내기)에는 없음 · 기존 문구 그대로
// 디자인 · 대금 줄 톡 0.25초(움직임 줄이기면 없음) · 지급 완료는 초록 · 360px
//   (불러오는 모양(loading)은 넣지 않음 — 넣으면 없는/잘린 링크가 404 대신 200으로 나가서 · batch194)
// node scripts/qa/batch443.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003', C1 = '99999999-0000-4000-8000-000000000099'
const V1 = 'eeeeeeee-0000-4000-8000-000000044301', V2 = 'eeeeeeee-0000-4000-8000-000000044302'
const R = 'ffffffff-0000-4000-8000-000000044301', Q1 = 'ffffffff-0000-4000-8000-000000044311', Q2 = 'ffffffff-0000-4000-8000-000000044312'
const T1 = 'tok443aaaaaaaaaaaaaaaaaaaaaaaa1', T2 = 'tok443bbbbbbbbbbbbbbbbbbbbbbbb2'
const P1 = 'ffffffff-0000-4000-8000-000000044321', PX = 'ffffffff-0000-4000-8000-000000044329'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`

;(async () => {
  const now = new Date().toISOString()
  const vbase = { company_id: C1, user_id: null, category: '음향', contact_name: '담당', email: null, business_no: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, created_at: now }
  await rest('vendors', 'POST', { ...vbase, id: V1, name: '한빛음향443', phone: '01044300001' })
  await rest('vendors', 'POST', { ...vbase, id: V2, name: '다른음향443', phone: '01044300002' })
  await rest('quote_requests', 'POST', { id: R, company_id: C1, title: '메인 무대 음향 443', details: '메인 스피커 4조', due_date: kday(3), job_id: J, status: 'open', created_by: A, created_at: now })
  const qbase = { request_id: R, status: 'submitted', submitted_at: now, created_at: now, note: null, vat_included: true }
  await rest('quotes', 'POST', { ...qbase, id: Q1, vendor_id: V1, token: T1, amount: 1500000 })
  await rest('quotes', 'POST', { ...qbase, id: Q2, vendor_id: V2, token: T2, amount: 1400000 })

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const g = await mk()
  const open = async (t = T1) => { await g.goto(`${D}/quote/${t}`, { waitUntil: 'networkidle' }); await g.waitForTimeout(250) }
  const pay = () => g.locator('[data-quote-pay]')

  // ── 1. 선정 전: 대금 줄 없음 ──
  await open()
  ok('선정 전(견적 고치기 칸)에는 대금 줄 없음', (await pay().count()) === 0 && (await g.getByRole('heading', { name: '견적 고치기' }).count()) === 1)

  // ── 2. 선정 · 지급일 전 ──
  await rest(`quotes?id=eq.${Q1}`, 'PATCH', { status: 'selected' })
  await rest(`quotes?id=eq.${Q2}`, 'PATCH', { status: 'rejected' })
  await rest(`quote_requests?id=eq.${R}`, 'PATCH', { status: 'closed' })
  // 같은 견적 id를 단 다른 업체 대금(먼저 만들어진 것) — 보이면 안 됨
  await rest('vendor_payments', 'POST', { id: PX, company_id: C1, vendor_id: V2, job_id: J, quote_id: Q1, title: '엉뚱한 대금', amount: 9999999, vat_included: true, due_date: kday(1), paid_at: null, invoice_at: null, memo: null, created_at: new Date(Date.now() - 60e3).toISOString() })
  await rest('vendor_payments', 'POST', { id: P1, company_id: C1, vendor_id: V1, job_id: J, quote_id: Q1, title: '메인 무대 음향 443', amount: 1500000, vat_included: true, due_date: null, paid_at: null, invoice_at: null, memo: null, created_at: now })
  await open()
  const t2 = one(await pay().innerText().catch(() => ''))
  ok("선정 · 지급일 전: '대금 1,500,000원 · 지급일이 정해지면 여기에 보여요'", (await pay().getAttribute('data-quote-pay')) === 'none' && t2 === '대금 1,500,000원 · 지급일이 정해지면 여기에 보여요', t2)
  ok('다른 업체 대금(9,999,999원)은 안 보임', !(await g.content()).includes('9,999,999'))
  ok("기존 '견적이 선정됐어요 · 담당자가 곧 연락드릴게요' 그대로", one(await g.locator('main, body').first().innerText()).includes('견적이 선정됐어요') && one(await g.locator('body').innerText()).includes('담당자가 곧 연락드릴게요.'))
  const anim = await pay().evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
  ok('대금 줄 톡 0.25초 (pop)', anim[0] === 'pop' && anim[1] === '0.25s', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림', await noSide(g))

  // ── 3. 지급일을 정함 → 지급 예정 ──
  const due = kday(5)
  await rest(`vendor_payments?id=eq.${P1}`, 'PATCH', { due_date: due })
  await open()
  const t3 = one(await pay().innerText().catch(() => ''))
  ok(`지급 예정 ${md(due)}`, (await pay().getAttribute('data-quote-pay')) === 'due' && t3.startsWith(`대금 1,500,000원 · 지급 예정 ${md(due)}(`), t3)
  if (SHOTS) await g.locator('section', { hasText: '견적이 선정됐어요' }).screenshot({ path: `${SHOTS}/443-quote-due.png` }).catch(() => {})

  // ── 4. 지급 완료 ──
  await rest(`vendor_payments?id=eq.${P1}`, 'PATCH', { paid_at: new Date().toISOString() })
  await open()
  const t4 = one(await pay().innerText().catch(() => ''))
  ok(`지급하면 '✓ ${md(kday(0))} 지급 완료' (초록)`, (await pay().getAttribute('data-quote-pay')) === 'paid' && t4.startsWith(`대금 1,500,000원 · ✓ ${md(kday(0))}(`) && t4.endsWith('지급 완료') && (await pay().evaluate((e) => e.className.includes('bg-emerald-50'))), t4)
  await open(T2)
  ok('선정 안 된 견적(다른 업체) 화면에는 대금 줄 없음', (await pay().count()) === 0 && one(await g.locator('body').innerText()).includes('이번에는 다른 업체와 진행하게 됐어요'))

  // ── 5. 움직임 줄이기 ──
  const rm = await mk({ reducedMotion: 'reduce' })
  await rm.goto(`${D}/quote/${T1}`, { waitUntil: 'networkidle' })
  const anim2 = await rm.locator('[data-quote-pay]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 애니메이션 없음', anim2 === 'none', anim2)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch443: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
