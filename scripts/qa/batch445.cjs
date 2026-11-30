// 묶음 445 (정기 개선 2026-11-30 08:36 KST)
// 기능 · 견적 비교: 최저가가 아닌 견적 카드에 '최저가보다 +n원 (+n%)' (부가세 포함 금액 기준 — 최저가 고르기와 같은 기준)
//   · 최저가 카드 · 아직 금액이 안 온 카드 · 견줄 견적이 하나뿐이면 없음 · 기존 '최저가' 배지 · '최저 n원'은 그대로
// 디자인 · 견적 비교를 여는 동안 그 화면 모양(요청 카드 · 견적 비교 줄 · 견적 카드 둘) — 예전: 관리자 공통 카드 · 360px
// node scripts/qa/batch445.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003', C1 = '99999999-0000-4000-8000-000000000099'
const V = (n) => `eeeeeeee-0000-4000-8000-00000004450${n}`
const R = 'ffffffff-0000-4000-8000-000000044501', R2 = 'ffffffff-0000-4000-8000-000000044502'
const Q = (n) => `ffffffff-0000-4000-8000-00000004451${n}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const now = new Date().toISOString()
  const vb = { company_id: C1, user_id: null, category: '음향', contact_name: '담당', email: null, business_no: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, created_at: now }
  const names = ['', '한빛음향445', '소리공방445', '별도음향445', '늦는음향445']
  for (let n = 1; n <= 4; n++) await rest('vendors', 'POST', { ...vb, id: V(n), name: names[n], phone: `0104450000${n}` })
  for (const [id, title] of [[R, '메인 무대 음향 445'], [R2, '조명 한 곳 445']]) await rest('quote_requests', 'POST', { id, company_id: C1, title, details: '내용', due_date: kday(2), job_id: J, status: 'open', created_by: A, created_at: now })
  const qb = { request_id: R, status: 'submitted', submitted_at: now, created_at: now, note: '설치·철수 포함', vat_included: true }
  await rest('quotes', 'POST', { ...qb, id: Q(1), vendor_id: V(1), token: 'tok445a1aaaaaaaaaaaaaaaaaaaaaaa', amount: 1500000 })
  await rest('quotes', 'POST', { ...qb, id: Q(2), vendor_id: V(2), token: 'tok445a2aaaaaaaaaaaaaaaaaaaaaaa', amount: 1400000 })
  await rest('quotes', 'POST', { ...qb, id: Q(3), vendor_id: V(3), token: 'tok445a3aaaaaaaaaaaaaaaaaaaaaaa', amount: 1300000, vat_included: false })
  await rest('quotes', 'POST', { ...qb, id: Q(4), vendor_id: V(4), token: 'tok445a4aaaaaaaaaaaaaaaaaaaaaaa', amount: null, status: 'requested', submitted_at: null, note: null })
  await rest('quotes', 'POST', { ...qb, request_id: R2, id: Q(5), vendor_id: V(1), token: 'tok445a5aaaaaaaaaaaaaaaaaaaaaaa', amount: 900000 })

  const b = await chromium.launch()
  const errs = []
  const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
  await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
  await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }])
  const a = await ctx.newPage()
  a.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
  const card = (name) => a.locator('.card', { has: a.getByRole('link', { name, exact: true }) })

  // ── 1. 최저가와의 차이 ──
  await a.goto(`${D}/admin/vendors/requests/${R}`, { waitUntil: 'networkidle' })
  const diff = async (name) => one(await card(name).locator('[data-quote-diff]').innerText().catch(() => ''))
  ok("기존 '최저 1,400,000원' · 소리공방에 '최저가' 배지 그대로", one(await a.locator('[data-quote-low]').innerText()) === '최저 1,400,000원' && (await card('소리공방445').locator('[data-quote-lowest]').count()) === 1)
  ok("최저가(소리공방) 카드에는 차이 줄 없음", (await card('소리공방445').locator('[data-quote-diff]').count()) === 0)
  const d1 = await diff('한빛음향445')
  ok("한빛음향 1,500,000원: '최저가보다 +100,000원 (+7%)'", d1 === '최저가보다 +100,000원 (+7%)', d1)
  const d3 = await diff('별도음향445')
  ok("부가세 별도 1,300,000원(더하면 1,430,000원): '최저가보다 +30,000원 (+2%)' (부가세 포함 기준)", d3 === '최저가보다 +30,000원 (+2%)', d3)
  ok('아직 금액이 안 온 카드에는 없음', (await card('늦는음향445').locator('[data-quote-diff]').count()) === 0)
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await card('한빛음향445').screenshot({ path: `${SHOTS}/445-quote-diff.png` }).catch(() => {})
  await a.goto(`${D}/admin/vendors/requests/${R2}`, { waitUntil: 'networkidle' })
  ok('견줄 견적이 하나뿐이면 차이 줄 없음', (await a.locator('[data-quote-diff]').count()) === 0)

  // ── 2. 디자인: 여는 동안 견적 비교 모양 ──
  await a.goto(`${D}/admin/vendors?tab=quotes`, { waitUntil: 'networkidle' })
  await a.evaluate((r) => window.next?.router?.prefetch(`/admin/vendors/requests/${r}`), R)
  await a.waitForTimeout(800)
  await a.route(`**/admin/vendors/requests/${R}**`, async (route) => {
    const h = route.request().headers()
    if (h['rsc'] === '1' && !h['next-router-prefetch']) await new Promise((res) => setTimeout(res, 1500))
    await route.continue().catch(() => {})
  })
  await a.evaluate((r) => window.next?.router?.push(`/admin/vendors/requests/${r}`), R)
  const sk = a.locator('[data-skeleton="quote-compare"]')
  const shown = await sk.waitFor({ timeout: 1400 }).then(() => true, () => false)
  ok('여는 동안 견적 비교 모양 (요청 카드 + 견적 카드 둘 = 카드 셋)', shown && (await sk.locator('.card').count()) === 3, `shown=${shown}`)
  ok('360px 옆으로 안 밀림 (불러오는 중)', await noSide(a))
  if (SHOTS && shown) await a.screenshot({ path: `${SHOTS}/445-quote-skeleton.png` })
  await a.getByRole('heading', { name: '메인 무대 음향 445' }).waitFor({ timeout: 15000 }).catch(() => {})
  ok('다 열리면 실제 화면 (불러오기 모양은 사라짐)', (await a.getByRole('heading', { name: '메인 무대 음향 445' }).count()) === 1 && (await sk.count()) === 0)
  await a.unroute(`**/admin/vendors/requests/${R}**`)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch445: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
