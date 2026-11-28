// 묶음 428 (정기 개선 2026-11-28 19:36 KST)
// 점검 · 오늘 만든 외주·견적 기능의 회사 간 자료 분리 (화면 + 서버에 직접 보내기)
//   · 한 회사만 맡은 관리자(N): 업체·견적·대금 세 탭, 업체 화면, 견적 비교 화면, 관리자 홈에 다른 회사 업체·요청·대금·금액이 안 보임 (대조: 내 회사 것은 보임)
//   · 남의 회사 업체·요청 주소를 바로 열어도 안 보임
//   · 남의 회사 자료 id로 서버에 직접: 업체 가져오기 · 다시 알리기 · 견적 기록 · 선정·선정 취소 · 요청 상태 · 업체 더하기 · 지급일 · 계산서 · 지급 · 지우기 — 모두 바뀌지 않음
//   · 두 회사를 맡은 관리자(M): 가져오기·지난 요청 칩에 내 다른 회사 것만 (남의 회사 것 없음) · 남의 회사 업체 가져오기는 안 됨
//   · 외주 업체 계정: 홈·견적·대금에 다른 업체(다른 회사)의 견적·대금이 안 보임
// 디자인 · 외주 관리 탭: '업체' 탭에 거래 중인 업체 수 · 탭 내용이 0.25초 살짝 올라옴 (움직임 줄이기면 없음) · 360px 옆 스크롤 없음
// node scripts/qa/batch428.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000000428', C3 = '99999999-0000-4000-8000-000000000438'
const id = (k) => `42800000-0000-4000-8000-0000000000${k}`
const M = id('01'), N = id('02'), U1 = id('03'), U3 = id('04')
const V1 = id('a1'), V2 = id('a2'), V3 = id('a3')
const R1 = id('b1'), R2 = id('b2'), R3 = id('b3')
const Q1 = id('c1'), Q3 = id('c3'), Q3S = id('c4')
const P1 = id('d1'), P3 = id('d3')
// 다른 회사(C3) 자료에만 있는 글자 — 어디에도 보이면 안 됨
const FOREIGN = ['남의업체428', '남의요청428', '남의대금428', '8,888,888', '7,777,777', '01042800009']
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (name) => Object.entries(MAN).find(([, v]) => v.filename === 'src/app/actions/vendor.ts' && v.exportedName === name)?.[0]
const call = (p, name, list, form = {}) =>
  p.evaluate(
    async ({ id, list, form }) => {
      const body = new FormData()
      for (const [k, v] of Object.entries(form)) body.append(`1_${k}`, v)
      body.append('0', JSON.stringify(list))
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component' }, body }).catch(() => null)
      return r ? r.status : 0
    },
    { id: idOf(name), list, form },
  )
const leaks = (html, marks = FOREIGN) => marks.filter((m) => html.includes(m))

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [a1] = await rest(`users?id=eq.${A}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째상사428', join_code: 'TWO428', seal_image: null, created_at: ago(5) })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사428', join_code: 'OTH428', seal_image: null, created_at: ago(5) })
  await rest('users', 'POST', { ...a1, id: M, name: '두회사관리자428', phone: '01042800091', is_super: false })
  await rest('users', 'POST', { ...a1, id: N, name: '한회사관리자428', phone: '01042800092', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: M, role: 'admin', created_at: ago(5) })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: ago(5) })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: ago(5) })
  const vendorUser = (uid, name, phone) => rest('users', 'POST', { id: uid, name, phone, role: 'worker', member_type: 'vendor', active: true, careers: [], photo_at: null, created_at: ago(300) })
  await vendorUser(U1, '첫업체428', '01042800001')
  await vendorUser(U3, '남의업체428', '01042800009')
  const vb = { category: '음향', contact_name: '대표', email: null, business_no: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, created_at: ago(96) }
  await rest('vendors', 'POST', { ...vb, id: V1, company_id: C1, name: '첫업체428', phone: '01042800001', user_id: U1 })
  await rest('vendors', 'POST', { ...vb, id: V2, company_id: C2, name: '둘째업체428', phone: '01042800002', user_id: null })
  await rest('vendors', 'POST', { ...vb, id: V3, company_id: C3, name: '남의업체428', phone: '01042800009', user_id: U3, memo: '남의메모428' })
  const rb = { details: null, job_id: null, status: 'open', created_by: A }
  await rest('quote_requests', 'POST', { ...rb, id: R1, company_id: C1, title: '첫요청428', due_date: kday(1), created_at: ago(10) })
  await rest('quote_requests', 'POST', { ...rb, id: R2, company_id: C2, title: '둘째요청428', due_date: null, created_at: ago(9) })
  await rest('quote_requests', 'POST', { ...rb, id: R3, company_id: C3, title: '남의요청428', due_date: kday(0), created_at: ago(8) })
  const qb = { vat_included: true, note: null, submitted_by: null, submitted_at: null }
  await rest('quotes', 'POST', { ...qb, id: Q1, request_id: R1, vendor_id: V1, token: 'tok428firstaaaaaaaaaaaa', status: 'requested', amount: null })
  await rest('quotes', 'POST', { ...qb, id: Q3, request_id: R3, vendor_id: V3, token: 'tok428otheraaaaaaaaaaaa', status: 'submitted', amount: 8888888, submitted_by: 'vendor', submitted_at: ago(2) })
  await rest('quote_requests', 'POST', { ...rb, id: id('b4'), company_id: C3, title: '남의요청428 선정', due_date: null, status: 'closed', created_at: ago(7) })
  await rest('quotes', 'POST', { ...qb, id: Q3S, request_id: id('b4'), vendor_id: V3, token: 'tok428selectaaaaaaaaaaa', status: 'selected', amount: 8888888, submitted_by: 'vendor', submitted_at: ago(3) })
  const pb = { job_id: null, quote_id: null, vat_included: true, memo: null, paid_at: null, invoice_at: null, created_at: ago(1) }
  await rest('vendor_payments', 'POST', { ...pb, id: P1, company_id: C1, vendor_id: V1, title: '첫대금428', amount: 1200000, due_date: kday(3) })
  await rest('vendor_payments', 'POST', { ...pb, id: P3, company_id: C3, vendor_id: V3, title: '남의대금428', amount: 7777777, due_date: null })

  const b = await chromium.launch()
  const errs = []
  const ctxOf = async (uid, { company = null, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const html = async (p, url) => {
    await p.goto(`${D}${url}`, { waitUntil: 'networkidle' })
    await p.locator('main').first().waitFor({ timeout: 15000 }).catch(() => {})
    return p.content()
  }

  // ── 1. 한 회사 관리자 N: 화면 자료에 남의 회사 것 없음 (대조: 내 회사 것은 있음)
  const n = await ctxOf(N, { company: C1 })
  const screens = ['/admin/vendors?tab=list&import=1', '/admin/vendors?tab=quotes', '/admin/vendors?tab=pay&show=all', `/admin/vendors/${V1}`, `/admin/vendors/requests/${R1}`, '/admin']
  for (const s of screens) {
    const h = await html(n, s)
    const l = leaks(h, [...FOREIGN, '둘째업체428', '둘째요청428'])
    ok(`N ${s}: 다른 회사 자료 없음`, l.length === 0, l.join(','))
  }
  const listH = await html(n, '/admin/vendors?tab=list')
  ok('대조: N 업체 탭에 내 회사 업체(첫업체428)는 보임', listH.includes('첫업체428'))
  const payH = await html(n, '/admin/vendors?tab=pay&show=all')
  ok('대조: N 대금 탭에 내 회사 대금(첫대금428)은 보임', payH.includes('첫대금428'))
  for (const s of [`/admin/vendors/${V3}`, `/admin/vendors/requests/${R3}`]) {
    const h = await html(n, s)
    ok(`N 남의 회사 주소 바로 열기 ${s.split('/').slice(-2, -1)[0]}: 내용 없음`, leaks(h).length === 0, leaks(h).join(','))
  }

  // ── 2. 서버에 직접 (N, 남의 회사 id)
  await html(n, '/admin/vendors?tab=list')
  const before = { v1: (await rest(`vendors?company_id=eq.${C1}`)).length }
  await call(n, 'importVendorFromCompany', [V3])
  await call(n, 'remindQuoteVendors', [R3, null])
  await call(n, 'recordQuote', [Q3, null, '$K1'], { amount: '1000' })
  await call(n, 'selectQuote', [Q3])
  await call(n, 'unselectQuote', [Q3S])
  await call(n, 'setRequestStatus', [R3, 'cancelled'])
  await call(n, 'addVendorsToRequest', [R3, '$K1'], { vendor: V1 })
  await call(n, 'setPaymentDue', [P3, '$K1'], { due_date: kday(9) })
  await call(n, 'markInvoice', [P3, true])
  await call(n, 'markVendorPaid', [P3, true])
  await call(n, 'deletePayment', [P3])
  await n.waitForTimeout(400)
  const [q3] = await rest(`quotes?id=eq.${Q3}`), [q3s] = await rest(`quotes?id=eq.${Q3S}`), [r3] = await rest(`quote_requests?id=eq.${R3}`)
  const [p3] = await rest(`vendor_payments?id=eq.${P3}`)
  const r3quotes = ((await rest(`quotes?request_id=eq.${R3}`)) ?? []).length
  const c1vendors = (await rest(`vendors?company_id=eq.${C1}`)) ?? []
  const u3msgs = ((await rest(`messages?thread_user_id=eq.${U3}`)) ?? []).length
  ok('업체 가져오기: 남의 회사 업체는 안 들어옴', c1vendors.length === before.v1 && !c1vendors.some((v) => v.name === '남의업체428'), `${before.v1}→${c1vendors.length}`)
  ok('다시 알리기: 남의 회사 업체 계정에 알림 안 감', u3msgs === 0, String(u3msgs))
  ok('견적 기록·선정: 남의 견적 그대로 (8,888,888 · 견적 받음)', q3?.amount === 8888888 && q3?.status === 'submitted', JSON.stringify([q3?.amount, q3?.status]))
  ok('선정 취소: 남의 선정 견적 그대로', q3s?.status === 'selected', q3s?.status)
  ok('요청 상태: 남의 요청 그대로 받는 중', r3?.status === 'open', r3?.status)
  ok('업체 더하기: 남의 요청에 내 업체가 안 붙음', r3quotes === 1, String(r3quotes))
  ok('지급일·계산서·지급·지우기: 남의 대금 그대로', !!p3 && p3.due_date == null && p3.invoice_at == null && p3.paid_at == null, JSON.stringify(p3 && [p3.due_date, p3.invoice_at, p3.paid_at]))
  // 대조: 같은 방법으로 내 회사 대금에 보내면 실제로 바뀜 (보내기 자체는 서버에 닿는다는 뜻)
  await call(n, 'markInvoice', [P1, true])
  await n.waitForTimeout(300)
  const [p1] = await rest(`vendor_payments?id=eq.${P1}`)
  ok('대조: 같은 방법으로 내 회사 대금 계산서 받음은 실제로 바뀜', !!p1?.invoice_at, String(p1?.invoice_at))

  // ── 3. 두 회사 관리자 M (지금 C1): 내 다른 회사(C2) 것만
  const m = await ctxOf(M, { company: C1 })
  const imp = await html(m, '/admin/vendors?tab=list&import=1')
  ok('M 가져오기: 내 다른 회사 업체(둘째업체428)는 보이고 남의 회사 업체는 없음', imp.includes('둘째업체428') && leaks(imp).length === 0, leaks(imp).join(','))
  const qt = await html(m, '/admin/vendors?tab=quotes')
  ok('M 지난 요청 칩: 내 다른 회사 요청(둘째요청428)은 있고 남의 회사 요청은 없음', qt.includes('둘째요청428') && leaks(qt).length === 0, leaks(qt).join(','))
  await call(m, 'importVendorFromCompany', [V3])
  await m.waitForTimeout(300)
  ok('M 서버에 직접: 남의 회사 업체 가져오기 안 됨', !((await rest(`vendors?company_id=eq.${C1}`)) ?? []).some((v) => v.name === '남의업체428'))
  await call(m, 'importVendorFromCompany', [V2])
  await m.waitForTimeout(300)
  ok('대조: M이 내 다른 회사 업체(둘째업체428)는 가져올 수 있음', ((await rest(`vendors?company_id=eq.${C1}`)) ?? []).some((v) => v.name === '둘째업체428'))

  // ── 4. 외주 업체 계정: 다른 업체 것 안 보임
  const u = await ctxOf(U1)
  for (const s of ['/pro', '/pro/money']) {
    const h = await html(u, s)
    ok(`첫업체 계정 ${s}: 남의 회사 견적·대금 없음`, leaks(h, ['남의요청428', '남의대금428', '8,888,888', '7,777,777']).length === 0)
  }
  const uHome = await html(u, '/pro')
  ok('대조: 첫업체 계정 홈에 내 견적 요청(첫요청428)은 보임', uHome.includes('첫요청428'))

  // ── 5. 디자인: 업체 탭 숫자 · 탭 내용 올라옴
  const a = await ctxOf(N, { company: C1 })
  await a.goto(`${D}/admin/vendors?tab=quotes`, { waitUntil: 'networkidle' })
  const cnt = await a.locator('[data-vendor-tab-count]').textContent().catch(() => null)
  ok("'업체' 탭에 거래 중인 업체 수", cnt?.trim() === String(((await rest(`vendors?company_id=eq.${C1}`)) ?? []).filter((v) => v.active).length), cnt)
  await a.locator('a[href="/admin/vendors?tab=list"]').first().click()
  await a.waitForURL(/tab=list/, { timeout: 15000 }).catch(() => {})
  await a.locator('[data-vendor-panel="list"]').waitFor({ timeout: 15000 }).catch(() => {})
  const pa = await a.locator('[data-vendor-panel="list"]').evaluate((e) => ({ a: getComputedStyle(e).animationName, d: getComputedStyle(e).animationDuration })).catch(() => null)
  ok('탭을 바꾸면 내용이 0.25초 올라옴', pa?.a === 'rise' && parseFloat(pa.d) === 0.25, JSON.stringify(pa))
  ok("고른 탭 표시 (aria-current)", (await a.locator('a[href="/admin/vendors?tab=list"][aria-current="page"]').count()) === 1)
  ok('360px 옆 스크롤 없음', await noSide(a))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/428-vendor-tabs.png` })
  const r = await ctxOf(N, { company: C1, reduce: true })
  await r.goto(`${D}/admin/vendors?tab=pay`, { waitUntil: 'networkidle' })
  const ra = await r.locator('[data-vendor-panel="pay"]').evaluate((e) => getComputedStyle(e).animationName).catch(() => 'missing')
  ok('움직임 줄이기: 올라옴 없음', ra === 'none', ra)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `== batch428: ${fails} FAIL` : '== batch428: ALL PASS')
})()
