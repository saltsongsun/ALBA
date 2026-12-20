// 묶음 604 (정기 개선 2026-12-20 00:35 UTC · 09:35 KST)
// 기능 · 관리자 홈 '다른 회사' 칩에 '대금 지남 n' (여러 회사를 맡은 관리자가 회사를 바꾸지 않아도 외주 대금이 늦은 회사를 봄)
//   - 내가 대표·관리자로 있는 다른 회사만 · 지급 안 함 + 지급 예정일 < 오늘만 셈 (지급 끝·오늘·앞으로·날짜 없음은 안 셈)
//   - 그것만 있어도 칩이 보이고 머리글은 '다른 회사에 확인할 일' · 길게 누르면 건수·금액 · 회사 하나뿐이면 칩 줄 없음
// 디자인 · 외주 관리 위 칸 '지급할 금액' 아래 막대 — 대금 지급 탭에서만 (첫 화면 위 칸은 예전처럼 낮게) (지남 빨강 · 3일 안 주황 · 예정 회색 · 0.25초 차오름) + 설명 (0원 칸 뺌)
//   + 대금 지급 카드 '지급 예정 M/D · D+n / D-n' (오늘은 배지가 '오늘 지급'이라 없음) · 지남·3일 안이 없으면 막대 없음
//   + 움직임 줄이기면 없음 · 360px 옆 밀림 없음 · 줄마다 한 줄
// node scripts/qa/batch604.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6040000 + n).toString(16).padStart(12, '0')}`
// C2: N 대표(지금 보는 회사) · C3: N 관리자·K 대표 (지급일 지난 대금 2건) · C4: 소속 아님 (지난 대금 있음) · C5: N 관리자 (앞으로 줄 대금·지급 끝만)
// C6: N 관리자 (지급일 지났지만 지급 끝) · C7: N 관리자지만 쉬는 회사
const [C2, C3, C4, C5, C6, C7] = [1, 2, 3, 4, 5, 6].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const [V2, V3, V4, V5, V6, V7] = [1, 2, 3, 4, 5, 6].map((n) => id('77777777', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

;(async () => {
  // 자정 2분 전후엔 '오늘'이 바뀌므로 잠깐 기다림
  for (;;) { const m = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const at = new Date(Date.now() - 30 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const coName = { [C2]: '주식회사 둘째604', [C3]: '셋째604', [C4]: '넷째604', [C5]: '다섯째604', [C6]: '여섯째604', [C7]: '일곱째604' }
  for (const [k, co] of [C2, C3, C4, C5, C6, C7].entries())
    await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, active: co !== C7, seal_image: null, business_no: null, join_code: `ZZZZ604${k}`, created_at: new Date(Date.parse(at) + k * 1000).toISOString() })
  await rest('users', 'POST', { ...ua, id: N, name: '여러회사604', phone: '01060400001', is_super: false })
  await rest('users', 'POST', { ...ua, id: K, name: '한회사604', phone: '01060400002', is_super: false })
  for (const [co, uid, role] of [[C2, N, 'owner'], [C3, N, 'admin'], [C3, K, 'owner'], [C5, N, 'admin'], [C6, N, 'admin'], [C7, N, 'admin']])
    await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const vendor = (vid, co, name) =>
    rest('vendors', 'POST', { id: vid, company_id: co, user_id: null, name, category: '음향', contact_name: null, phone: null, email: null, business_no: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, created_at: at })
  for (const [vid, co] of [[V2, C2], [V3, C3], [V4, C4], [V5, C5], [V6, C6], [V7, C7]]) await vendor(vid, co, `${coName[co].replace('주식회사 ', '')} 음향업체`)
  const pays = []
  let pn = 0
  const pay = async (vid, co, title, amount, due, paidAt = null) => {
    const pid = id('88888888', ++pn)
    await rest('vendor_payments', 'POST', { id: pid, company_id: co, vendor_id: vid, job_id: null, quote_id: null, title, amount, vat_included: true, due_date: due, invoice_at: kday(-1), paid_at: paidAt, memo: null, created_at: at })
    pays.push(pid)
  }
  // C2(지금 회사): 지남 20만 · 내일 10만 · 오늘 8만 · 열흘 뒤 30만 · 날짜 없음 5만 · 지급 끝 100만
  await pay(V2, C2, '둘째 지남604', 200000, kday(-2))
  await pay(V2, C2, '둘째 내일604', 100000, kday(1))
  await pay(V2, C2, '둘째 오늘604', 80000, kday(0))
  await pay(V2, C2, '둘째 열흘 뒤604', 300000, kday(10))
  await pay(V2, C2, '둘째 날짜 없음604', 50000, null)
  await pay(V2, C2, '둘째 지급끝604', 1000000, kday(-20), kday(-18))
  // C3: 지남 35만 + 지남 15만 (2건 · 50만) · 지급 끝(지남) 90만 · 오늘 7만 · 이틀 뒤 6만 → '대금 지남 2'
  await pay(V3, C3, '셋째 지남A604', 350000, kday(-3))
  await pay(V3, C3, '셋째 지남B604', 150000, kday(-1))
  await pay(V3, C3, '셋째 지급끝604', 900000, kday(-9), kday(-8))
  await pay(V3, C3, '셋째 오늘604', 70000, kday(0))
  await pay(V3, C3, '셋째 이틀 뒤604', 60000, kday(2))
  // C4(소속 아님) · C7(쉬는 회사): 지남 있어도 안 나옴 · C5: 열흘 뒤 50만 + 지급 끝 · C6: 지급일 지났지만 지급 끝
  await pay(V4, C4, '넷째 지남604', 900000, kday(-5))
  await pay(V7, C7, '일곱째 지남604', 800000, kday(-5))
  await pay(V5, C5, '다섯째 열흘 뒤604', 500000, kday(10))
  await pay(V5, C5, '다섯째 지급끝604', 400000, kday(-4), kday(-4))
  await pay(V6, C6, '여섯째 지급끝604', 300000, kday(-6), kday(-2))

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const chip = (p, core) => p.locator('[data-other-companies] form').filter({ has: p.locator(`[data-other-name="${core}"]`) })
  const home = async (p) => {
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await p.waitForSelector('[data-other-companies]', { timeout: 15000 }).catch(() => {})
  }
  try {
    // ── N: 둘째(C2)에서 관리자 홈 ──
    const p = await mk(N, { company: C2 })
    await home(p)
    const names = await p.$$eval('[data-other-companies] [data-other-name]', (els) => els.map((e) => e.getAttribute('data-other-name')))
    ok('다른 회사 칩 줄이 보임', names.length > 0, JSON.stringify(names))
    ok('대금이 늦은 내 다른 회사(셋째)만 칩으로 (앞으로 줄 대금뿐인 다섯째 · 지급 끝난 여섯째 · 소속 아닌 넷째 · 쉬는 일곱째 없음)', JSON.stringify(names) === JSON.stringify(['셋째604']), JSON.stringify(names))
    const c3 = chip(p, '셋째604')
    const vp = c3.locator('[data-other-vpay]')
    ok("셋째 칩 '대금 지남 2' (지급 끝·오늘·이틀 뒤는 안 셈)", one(await vp.innerText().catch(() => '')) === '대금 지남 2' && (await vp.getAttribute('data-other-vpay').catch(() => '')) === '2', one(await c3.innerText().catch(() => '')))
    ok('길게 누르면 건수와 금액', (await vp.getAttribute('title').catch(() => '')) === '외주 대금 지급일이 지났는데 아직 지급 안 한 건 2건 · 500,000원', await vp.getAttribute('title').catch(() => ''))
    ok('숫자는 빨강', /rose/.test((await vp.locator('b').getAttribute('class').catch(() => '')) ?? ''))
    const head = one(await p.textContent('[data-other-companies] > span').catch(() => ''))
    ok("머리글 '다른 회사에 확인할 일' (대금만 있어도)", head === '다른 회사에 확인할 일', head)
    const anim = await vp.evaluate((e) => getComputedStyle(e).animationName).catch(() => '')
    ok('칩이 톡 나타남 (pop)', /pop/.test(anim), anim)
    const chipH = await c3.evaluate((f) => Math.round(f.querySelector('button').getBoundingClientRect().height)).catch(() => 0)
    ok('칩은 한 줄 (360px)', chipH > 0 && chipH <= 40, String(chipH))
    // 지금 회사(둘째) 지난 대금은 칩이 아니라 할 일 줄로 (예전 그대로)
    const todoTxt = one(await p.textContent('main').catch(() => ''))
    ok("지금 회사 지난 대금은 '외주 대금 지급일 지남' 할 일 (예전 그대로)", todoTxt.includes('외주 대금 지급일 지남'), '')
    ok('360px 옆 밀림 없음 (관리자 홈)', await noSide(p))
    if (SHOTS) { await p.locator('[data-other-companies]').scrollIntoViewIfNeeded().catch(() => {}); await p.screenshot({ path: `${SHOTS}/604-home-chip.png` }) }

    // 칩을 누르면 셋째로 바뀌고 셋째의 '외주 대금 지급일 지남' 할 일이 보임
    await Promise.all([p.waitForURL((u) => u.search.includes('m='), { timeout: 15000 }).catch(() => {}), c3.locator('button').click()])
    await p.waitForLoadState('networkidle')
    ok('칩을 누르면 셋째로 (고르기 칸이 셋째)', (await p.$eval('select[name=company]', (el) => el.value).catch(() => '')) === C3, decodeURIComponent(p.url().replace(D, '')))
    ok("셋째 홈에 '외주 대금 지급일 지남' 할 일", one(await p.textContent('main').catch(() => '')).includes('외주 대금 지급일 지남'))
    const names3 = await p.$$eval('[data-other-companies] [data-other-name]', (els) => els.map((e) => e.getAttribute('data-other-name'))).catch(() => [])
    ok("셋째에서 보면 둘째 칩 '대금 지남 1'", JSON.stringify(names3).includes('둘째604') && one(await chip(p, '둘째604').locator('[data-other-vpay]').innerText().catch(() => '')) === '대금 지남 1', JSON.stringify(names3))
    await p.context().close()

    // ── 디자인: 둘째 외주 관리 위 칸 막대 ──
    const v = await mk(N, { company: C2 })
    await v.goto(`${D}/admin/vendors?tab=pay`, { waitUntil: 'networkidle' })
    await v.waitForSelector('[data-vendor-summary]', { timeout: 15000 }).catch(() => {})
    const parts = await v.$$eval('[data-vendor-timing-part]', (els) => els.map((e) => ({ k: e.getAttribute('data-vendor-timing-part'), w: Math.round(e.getBoundingClientRect().width), anim: getComputedStyle(e).animationName })))
    ok('막대 세 칸 (지남 · 3일 안 · 예정)', JSON.stringify(parts.map((s) => s.k)) === JSON.stringify(['overdue', 'soon', 'planned']), JSON.stringify(parts))
    ok('예정 칸이 가장 넓음 (35만 / 73만) · 지남 > 3일 안 (20만 > 18만)', parts.length === 3 && parts.every((s) => s.w > 0) && parts[2].w > parts[0].w && parts[0].w >= parts[1].w, JSON.stringify(parts.map((s) => s.w)))
    ok('막대가 차오름 (grow)', parts.length > 0 && parts.every((s) => /grow/.test(s.anim)), JSON.stringify(parts.map((s) => s.anim)))
    const keys = await v.$$eval('[data-vendor-timing-key]', (els) => els.map((e) => ({ k: e.getAttribute('data-vendor-timing-key'), t: e.textContent.replace(/\s+/g, ' ').trim(), h: Math.round(e.getBoundingClientRect().height) })))
    ok("설명 '지남 200,000원 · 3일 안 180,000원 · 예정 350,000원' (오늘 대금은 3일 안 · 날짜 없음은 예정)", JSON.stringify(keys.map((x) => x.t)) === JSON.stringify(['지남 200,000원', '3일 안 180,000원', '예정 350,000원']), JSON.stringify(keys))
    ok('설명은 칸마다 한 줄', keys.length === 3 && keys.every((x) => x.h > 0 && x.h <= 20), JSON.stringify(keys.map((x) => x.h)))
    const total = one(await v.textContent('[data-vendor-summary] a span.text-xl').catch(() => ''))
    ok("'지급할 금액' 숫자는 예전 그대로 730,000원 (막대는 그 금액을 나눈 것)", total === '730,000원', total)
    ok('막대를 누르면 대금 지급 탭', (await v.getAttribute('[data-vendor-timing]', 'href').catch(() => '')) === '/admin/vendors?tab=pay')
    const left = await v.$$eval('[data-vendor-due-left]', (els) => els.map((e) => [e.textContent.trim(), /rose/.test(e.className) ? 'rose' : /amber/.test(e.className) ? 'amber' : '']))
    ok("대금 카드: 'D+2' 빨강 · 'D-1' 주황 (오늘·열흘 뒤·날짜 없음·지급 끝은 없음)", JSON.stringify(left.sort()) === JSON.stringify([['D+2', 'rose'], ['D-1', 'amber']].sort()), JSON.stringify(left))
    const rows = await v.$$eval('[data-vendor-due-left]', (els) => els.map((e) => { const q = e.parentElement; const lh = parseFloat(getComputedStyle(q).lineHeight) || 16; return [q.textContent.replace(/\s+/g, ' ').trim(), q.getBoundingClientRect().height <= lh * 1.4] }))
    ok("'지급 예정 M/D(요일) · D+2' 한 줄", rows.length === 2 && rows.every((x) => x[1] && /^지급 예정 \d+\/\d+\([일월화수목금토]\) · D[+-]\d$/.test(x[0])), JSON.stringify(rows))
    const today = await v.locator('[id^="pay-"]').filter({ hasText: '둘째 오늘604' }).innerText().catch(() => '')
    ok("오늘 대금은 배지 '오늘 지급'만 (D-day 없음)", /오늘 지급/.test(today) && !/D-day|D-0/.test(today), one(today).slice(0, 80))
    ok('360px 옆 밀림 없음 (외주 관리)', await noSide(v))
    if (SHOTS) {
      await v.screenshot({ path: `${SHOTS}/604-vendor-summary.png` })
      await v.locator('[data-vendor-due-left]').first().scrollIntoViewIfNeeded().catch(() => {})
      await v.screenshot({ path: `${SHOTS}/604-vendor-pay.png` })
    }
    // 첫 화면(견적 탭)에는 막대 없음 · 위 칸은 예전처럼 낮게 (batch116 '카드 낮게' 규칙 그대로)
    await v.goto(`${D}/admin/vendors`, { waitUntil: 'networkidle' })
    await v.waitForSelector('[data-vendor-summary]', { timeout: 15000 }).catch(() => {})
    const lowH = await v.$eval('[data-vendor-summary]', (el) => Math.round(el.getBoundingClientRect().height)).catch(() => 999)
    ok('첫 화면(견적 탭)엔 막대 없음 · 위 칸 낮게 (110px 미만)', (await v.$('[data-vendor-timing]')) === null && lowH < 110, String(lowH))
    await v.context().close()

    // 앞으로 줄 대금뿐인 다섯째: 막대 없음 (다 회색이라)
    const v5 = await mk(N, { company: C5 })
    await v5.goto(`${D}/admin/vendors?tab=pay`, { waitUntil: 'networkidle' })
    await v5.waitForSelector('[data-vendor-summary]', { timeout: 15000 }).catch(() => {})
    ok('지남·3일 안이 없으면 막대 없음 (다섯째)', (await v5.$('[data-vendor-summary]')) !== null && (await v5.$('[data-vendor-timing]')) === null)
    await v5.context().close()

    // 회사가 하나뿐인 관리자(K · 셋째 대표): 다른 회사 칩 줄 없음 · 셋째 막대는 지남 50만 · 3일 안 13만
    const pk = await mk(K, { company: C3 })
    await pk.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await pk.waitForTimeout(600)
    ok('회사 하나뿐이면 다른 회사 칩 줄 없음', (await pk.$('[data-other-companies]')) === null)
    await pk.goto(`${D}/admin/vendors?tab=pay`, { waitUntil: 'networkidle' })
    const k3 = await pk.$$eval('[data-vendor-timing-key]', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim())).catch(() => [])
    ok("셋째 막대 설명 '지남 500,000원 · 3일 안 130,000원' (지급 끝 빼고 · 예정 0원 칸은 없음)", JSON.stringify(k3) === JSON.stringify(['지남 500,000원', '3일 안 130,000원']), JSON.stringify(k3))
    await pk.context().close()

    // 기존 테스트 관리자(A · 최고 관리자): 다른 회사 칩은 예전 규칙 그대로 (최고 관리자는 쉬지 않는 모든 회사 · 최대 12곳)
    // → 쉬는 회사(일곱째) 대금은 안 나오고, 셋째 칩이 보이면 숫자는 같은 기준(2)
    const pa = await mk(A, { company: C2 })
    await home(pa)
    const namesA = await pa.$$eval('[data-other-name]', (els) => els.map((e) => e.getAttribute('data-other-name'))).catch(() => [])
    const c3a = namesA.includes('셋째604') ? one(await chip(pa, '셋째604').locator('[data-other-vpay]').innerText().catch(() => '')) : '대금 지남 2'
    ok('A(최고 관리자): 쉬는 회사(일곱째) 칩 없음 · 셋째가 보이면 같은 숫자', !namesA.includes('일곱째604') && c3a === '대금 지남 2', JSON.stringify({ namesA: namesA.filter((n) => /604/.test(n ?? '')), c3a }))
    await pa.context().close()

    // 움직임 줄이기: 칩·막대 움직임 없음
    const pr = await mk(N, { company: C2, reduce: true })
    await home(pr)
    const chipAnim = await chip(pr, '셋째604').locator('[data-other-vpay]').evaluate((e) => getComputedStyle(e).animationName).catch((e) => 'err ' + String(e).slice(0, 60))
    await pr.goto(`${D}/admin/vendors?tab=pay`, { waitUntil: 'networkidle' })
    const barAnim = await pr.$eval('[data-vendor-timing-part]', (e) => getComputedStyle(e).animationName).catch((e) => 'err ' + String(e).slice(0, 60))
    ok('움직임 줄이기면 칩·막대 움직임 없음', chipAnim === 'none' && barAnim === 'none', JSON.stringify({ chipAnim, barAnim }))
    await pr.context().close()
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of pays) await rest(`vendor_payments?id=eq.${x}`, 'DELETE')
    for (const x of [V2, V3, V4, V5, V6, V7]) await rest(`vendors?id=eq.${x}`, 'DELETE')
    for (const u of [N, K]) await rest(`company_members?user_id=eq.${u}`, 'DELETE')
    for (const u of [N, K]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    for (const c of [C2, C3, C4, C5, C6, C7]) { await rest(`audit_logs?company_id=eq.${c}`, 'DELETE'); await rest(`companies?id=eq.${c}`, 'DELETE') }
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
