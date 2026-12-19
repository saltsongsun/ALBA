// 묶음 598 (정기 개선 2026-12-19 01:35 KST)
// 기능 · 전문가·외주 업체 홈 '받을 대금' 맨 위 '회사별 받을 대금' (두 회사 이상일 때만)
//   회사마다 한 줄: 첫 글자 표시 + 부르는 이름 · n건 · 지급 상태 (지급일 지남 n건 / 지급 예정 M/D / 지급일 협의 중) · 금액
//   늦은 대금이 있는 회사 먼저 · 누르면 '견적·대금'에서 그 회사만 (#pay) · 내 대금만 (다른 업체·받은 대금은 안 들어감)
//   4건이 넘으면 '대금 전체 보기 · 외 n건 →' · 한 회사뿐이면 요약 없음 (예전 그대로)
// 디자인·인터랙션 · 회사별 비율 막대 0.25초 차오름 (0.06초씩 늦게) · '지급일 지남 n곳' 톡 0.25초 · 움직임 줄이기면 없음
//   홈 견적·대금 줄 회사 이름 → 첫 글자 표시 + 부르는 이름 ('주식회사'는 1px 안쪽) · '견적·대금' 회사 칩도 부르는 이름만 · 360px 옆으로 안 밀림
// node scripts/qa/batch598.cjs <default 앱> <default 가짜> <shots>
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
const C2 = '99999999-0000-4000-8000-0000005980c2'
const U1 = 'cccccccc-0000-4000-8000-0000005980e1', U2 = 'cccccccc-0000-4000-8000-0000005980e2'
const V1 = '77777777-0000-4000-8000-000000059801', V2 = '77777777-0000-4000-8000-000000059802', V3 = '77777777-0000-4000-8000-000000059803'
// a C1 지급일 3일 지남 · b C1 D-5 · e C1 D-10 · f C1 D-12 · c C2 지급일 없음 · d C2 받음 · g 다른 업체(U2) C1 대금
const K = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
const PID = Object.fromEntries(K.map((k, i) => [k, `dddddddd-0000-4000-8000-00000059873${i}`]))
const TITLE = Object.fromEntries(K.map((k) => [k, `음향598${k}`]))
const AMT = { a: 300000, b: 200000, c: 550000, d: 900000, e: 100000, f: 50000, g: 7770000 }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const won = (n) => `${n.toLocaleString('ko-KR')}원`

;(async () => {
  const nowIso = new Date().toISOString(), at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '(주)둘째598상사', business_no: null })
  const vendorUser = (id, name, phone) => rest('users', 'POST', { id, name, phone, role: 'worker', member_type: 'vendor', active: true, careers: [], photo_at: null, created_at: at })
  await vendorUser(U1, '한빛음향598', '01059800001')
  await vendorUser(U2, '남의업체598', '01059800009')
  const vbase = { category: '음향·조명', contact_name: '김대표', business_no: null, email: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, created_at: nowIso }
  await rest('vendors', 'POST', { ...vbase, id: V1, company_id: C1, name: '한빛음향598', phone: '01059800001', user_id: U1 })
  await rest('vendors', 'POST', { ...vbase, id: V2, company_id: C2, name: '한빛음향598', phone: '01059800001', user_id: U1 })
  await rest('vendors', 'POST', { ...vbase, id: V3, company_id: C1, name: '남의업체598', phone: '01059800009', user_id: U2 })
  const pay = { job_id: null, vat_included: true, paid_at: null, invoice_at: null, memo: null, created_at: nowIso, quote_id: null, due_date: null }
  const put = (k, company_id, vendor_id, extra = {}) => rest('vendor_payments', 'POST', { ...pay, id: PID[k], company_id, vendor_id, title: TITLE[k], amount: AMT[k], ...extra })
  await put('a', C1, V1, { due_date: kday(-3) })
  await put('b', C1, V1, { due_date: kday(5) })
  await put('e', C1, V1, { due_date: kday(10) })
  await put('f', C1, V1, { due_date: kday(12) })
  await put('c', C2, V2)
  await put('d', C2, V2, { paid_at: nowIso })
  await put('g', C1, V3, { due_date: kday(-1) })

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ uid, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const BOX = '[data-pro-owed]'
  try {
    // ── 1. 두 회사와 거래하는 업체 홈: 회사별 받을 대금 ──
    const u = await mk({ uid: U1 })
    await u.goto(`${D}/pro`, { waitUntil: 'networkidle' })
    const box = u.locator(BOX)
    ok('회사별 받을 대금 상자 (회사 2곳)', (await box.count()) === 1 && (await box.getAttribute('data-pro-owed')) === '2')
    const rows = await box.locator('[data-pro-owed-row]').evaluateAll((els) =>
      els.map((e) => ({ id: e.getAttribute('data-pro-owed-row'), st: e.getAttribute('data-pro-owed-state'), sum: e.querySelector('[data-pro-owed-sum]')?.textContent.trim(), when: e.querySelector('[data-pro-owed-when]')?.textContent.trim(), name: e.querySelector('[data-company-label]')?.getAttribute('data-company-label'), href: e.querySelector('a')?.getAttribute('href') })),
    )
    const c1Sum = AMT.a + AMT.b + AMT.e + AMT.f
    ok('늦은 대금이 있는 회사(C1) 먼저 · 그다음 C2', rows.length === 2 && rows[0].id === C1 && rows[1].id === C2, JSON.stringify(rows))
    ok("C1: 지급일 지남 · '지급일 지남 1건' · 내 대금 4건 합계 (다른 업체 대금 없음)", rows[0]?.st === 'late' && rows[0]?.when === '지급일 지남 1건' && rows[0]?.sum === won(c1Sum), JSON.stringify(rows[0]))
    ok("C2: 받은 대금 빼고 · '지급일 협의 중'", rows[1]?.st === 'none' && rows[1]?.when === '지급일 협의 중' && rows[1]?.sum === won(AMT.c), JSON.stringify(rows[1]))
    ok('회사 이름은 부르는 이름 (테스트 · 둘째598상사)', rows[0]?.name === '테스트' && rows[1]?.name === '둘째598상사', JSON.stringify(rows.map((r) => r.name)))
    ok("C1 줄 'n건' (4건)", one(await box.locator(`[data-pro-owed-row="${C1}"] a > span > span`).first().innerText()).includes('4건'))
    ok('누르면 견적·대금에서 그 회사만 (#pay)', rows[0]?.href === `/pro/money?co=${C1}#pay` && rows[1]?.href === `/pro/money?co=${C2}#pay`)
    ok("머리줄 '회사 2곳 · 5건 · 지급일 지남 1곳'", /^회사 2곳 5건 지급일 지남 1곳$/.test(one(await box.locator('p').first().innerText())), one(await box.locator('p').first().innerText()))
    const bar = await box.locator('[data-pro-owed-seg]').evaluateAll((els) => els.map((e) => { const s = getComputedStyle(e); return { st: e.getAttribute('data-pro-owed-seg'), a: s.animationName, d: s.animationDuration, dl: s.animationDelay, w: e.getBoundingClientRect().width } }))
    ok('막대 2칸 (빨강·회색) · 0.25초 차오름 · 0.06초씩 늦게', bar.length === 2 && bar[0].st === 'late' && bar[1].st === 'none' && bar.every((x) => x.a === 'grow' && x.d === '0.25s') && bar[1].dl === '0.06s', JSON.stringify(bar))
    ok('막대 길이는 금액 비율 (C1 65만 > C2 55만)', bar[0].w > bar[1].w, JSON.stringify(bar.map((x) => x.w)))
    const late = await box.locator('[data-pro-owed-late]').evaluate((e) => ({ t: e.textContent.trim(), a: getComputedStyle(e).animationName, d: getComputedStyle(e).animationDuration })).catch(() => null)
    ok("'지급일 지남 1곳' 톡 0.25초", late?.t === '지급일 지남 1곳' && late.a === 'pop' && late.d === '0.25s', JSON.stringify(late))
    // 대금 줄은 예전처럼 4건 (늦은 것부터) + '외 1건'
    const home = await u.locator('[data-pay-row]').evaluateAll((els) => els.map((el) => el.getAttribute('data-pay-row')))
    ok('대금 줄은 예전처럼 4건 · 늦은 것부터', JSON.stringify(home) === JSON.stringify([TITLE.a, TITLE.b, TITLE.e, TITLE.f]), JSON.stringify(home))
    ok("'대금 전체 보기 · 외 1건 →'", one(await u.locator('[data-pro-pay-all]').innerText()) === '대금 전체 보기 · 외 1건 →')
    // 대금 줄 회사 이름: 첫 글자 표시 + 부르는 이름 ('주식회사'는 1px 안쪽 · 읽어 주기엔 그대로)
    const lab = await u.locator(`[data-pay-row="${TITLE.a}"] [data-company-label]`).evaluate((e) => ({
      core: e.getAttribute('data-company-label'), title: e.getAttribute('title'), mark: e.querySelector('[data-company-mark]')?.textContent.trim(),
      legalW: e.querySelector('[data-legal]')?.getBoundingClientRect().width ?? -1, full: e.textContent.replace(/\s+/g, ' ').trim(), fit: e.scrollWidth <= e.clientWidth + 1,
    })).catch(() => null)
    ok("대금 줄 회사: '테' 표시 + '테스트' (주식회사 1px · 전체 이름은 title)", lab?.core === '테스트' && lab.mark === '테' && lab.title === '주식회사 테스트' && lab.legalW <= 1 && lab.full.includes('주식회사'), JSON.stringify(lab))
    ok('360px 옆으로 안 밀림 (홈)', await noSide(u))
    const boxFit = await box.evaluate((e) => [...e.querySelectorAll('[data-pro-owed-row] a')].every((a) => a.scrollWidth <= a.clientWidth + 1))
    ok('회사 줄이 상자 안에 한 줄로', boxFit)
    if (SHOTS) {
      const sec = u.locator('section', { has: u.locator('h2', { hasText: '받을 대금' }) })
      await sec.evaluate((el) => el.scrollIntoView({ block: 'start' })).catch(() => {})
      await u.waitForTimeout(500)
      await sec.screenshot({ path: `${SHOTS}/598-pro-owed.png` }).catch(() => {})
    }

    // ── 2. 회사 줄을 누르면 '견적·대금'에서 그 회사만 ──
    await box.locator(`[data-pro-owed-row="${C2}"] a`).click()
    await u.waitForURL((x) => x.pathname === '/pro/money' && x.searchParams.get('co') === C2, { timeout: 15000 }).catch(() => {})
    await u.waitForLoadState('networkidle')
    const chip = u.locator(`[data-pro-firm="${C2}"]`)
    ok('견적·대금: 그 회사 칩이 켜짐', (await chip.getAttribute('aria-current').catch(() => null)) === 'true')
    const shown = await u.locator('[data-pay-row]').evaluateAll((els) => [...new Set(els.map((el) => el.getAttribute('data-pay-row')))])
    ok('그 회사 대금만 보임', shown.length >= 1 && shown.every((t) => t === TITLE.c || t === TITLE.d), JSON.stringify(shown))
    const names = await u.locator('[data-pro-firm-name]').evaluateAll((els) => els.map((e) => ({ n: e.getAttribute('data-pro-firm-name'), t: e.textContent.replace(/\s+/g, ' ').trim(), legal: [...e.querySelectorAll('span')].map((s) => s.getBoundingClientRect().width) })))
    ok("견적·대금 회사 칩: 부르는 이름만 ('테스트' · '둘째598상사', 법인 표시 1px)", names.length === 2 && names.some((x) => x.n === '테스트' && x.t.includes('주식회사')) && names.some((x) => x.n === '둘째598상사' && x.t.includes('(주)')) && names.every((x) => x.legal.every((w) => w <= 1)), JSON.stringify(names))
    ok('360px 옆으로 안 밀림 (견적·대금)', await noSide(u))
    if (SHOTS) await u.locator('[data-pro-firms]').screenshot({ path: `${SHOTS}/598-money-chips.png` }).catch(() => {})
    await u.context().close()

    // ── 3. 한 회사만 거래하는 업체(U2): 요약 없음 · '외 n건' 없음 ──
    const o = await mk({ uid: U2 })
    await o.goto(`${D}/pro`, { waitUntil: 'networkidle' })
    ok('한 회사뿐이면 회사별 요약 없음 (예전 그대로)', (await o.locator(BOX).count()) === 0 && (await o.locator(`[data-pay-row="${TITLE.g}"]`).count()) === 1)
    ok("4건 이하면 '대금 전체 보기 →' 그대로", one(await o.locator('[data-pro-pay-all]').innerText()) === '대금 전체 보기 →')
    ok('남의 업체 대금은 U2 화면에 없음 (U1 대금 제목 안 보임)', !(await o.content()).includes(TITLE.a))
    await o.context().close()

    // ── 4. 움직임 줄이기 ──
    const r = await mk({ uid: U1, reducedMotion: 'reduce' })
    await r.goto(`${D}/pro`, { waitUntil: 'networkidle' })
    const ra = await r.locator(`${BOX} [data-pro-owed-seg]`).evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName))
    const rl = await r.locator(`${BOX} [data-pro-owed-late]`).evaluate((e) => getComputedStyle(e).animationName).catch(() => 'missing')
    ok('움직임 줄이기: 막대·배지 움직임 없음', ra.length === 2 && ra.every((x) => x === 'none') && rl === 'none', JSON.stringify([ra, rl]))
    await r.context().close()

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    // 정리 (이 묶음이 만든 것만)
    for (const k of K) await rest(`vendor_payments?id=eq.${PID[k]}`, 'DELETE').catch(() => {})
    for (const v of [V1, V2, V3]) await rest(`vendors?id=eq.${v}`, 'DELETE').catch(() => {})
    for (const x of [U1, U2]) await rest(`users?id=eq.${x}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch598: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
