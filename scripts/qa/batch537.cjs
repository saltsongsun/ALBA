// 묶음 537 (정기 개선 2026-12-11 12:35 KST)
// 기능 · 업체 '견적·대금'에서 계산서를 아직 안 보낸 대금 줄에 '🧾 발행 정보' → 그 견적 링크의 '세금계산서 발행 정보' 카드로 바로
//   (여러 회사와 거래하는 업체가 회사마다 상호·사업자번호를 따로 묻지 않게) — 선정된 내 견적으로 만든 대금만 · 받음/알림/견적 없음/선정 전은 안 보임
// 기능 · 견적 링크 발행 정보 카드: 이 업체와 이어진 계정으로 로그인해 열면 맨 아래 '📨 발행했으면 담당자에게 알리기 ›'
//   → 그 회사 문의함에 '세금계산서를 보냈어요. 제목 · 금액' 빠른 답장 · 이미 알렸으면 '✓ 담당자에게 알렸어요 · 확인 전 · 문의함 ›'
//   로그인 안 함 · 다른 업체 계정 · 관리자 계정이면 예전 그대로 (안내 글만) · 회사 간 자료 분리 (그 회사 정보만 · 다른 업체/회사 대금 번호로는 글이 안 채워짐)
// 디자인·인터랙션 · '🧾 발행 정보' 칩 톡 0.2초 · 카드로 내려오면 테두리 한 번 (0.3초 뒤 0.3초) · 알리기 버튼 눌림 0.15초 · 움직임 줄이기면 모두 없음 · 360px 한 줄
// node scripts/qa/batch537.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000005370c2'
const U1 = 'cccccccc-0000-4000-8000-0000005370e1', U2 = 'cccccccc-0000-4000-8000-0000005370e2'
const V1 = '77777777-0000-4000-8000-000000053701', V2 = '77777777-0000-4000-8000-000000053702', V3 = '77777777-0000-4000-8000-000000053703'
const R1 = 'dddddddd-0000-4000-8000-000000053711', R2 = 'dddddddd-0000-4000-8000-000000053712'
// a C1 받을 대금(계산서 전) · b C2 받은 대금(계산서 전) · c C1 계산서 받음 · d C1 계산서 '알렸어요' · e 선정 안 된 견적의 대금 · f 견적 없이 만든 대금 · g 다른 업체(U2) 대금
const K = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
const QID = Object.fromEntries(K.map((k, i) => [k, `dddddddd-0000-4000-8000-00000053772${i}`]))
const PID = Object.fromEntries(K.map((k, i) => [k, `dddddddd-0000-4000-8000-00000053773${i}`]))
const TOK = Object.fromEntries(K.map((k) => [k, `tok537${k}bbbbbbbbbbbbbbbbbbbb`]))
const TITLE = Object.fromEntries(K.map((k) => [k, `음향537${k}`]))
const MSG = 5370001
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const won = (n) => `${n.toLocaleString('ko-KR')}원`
const AMT = 1100000

;(async () => {
  const today = kday(0)
  const nowIso = new Date().toISOString(), at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  // 둘째 회사 C2 (U1이 두 회사와 거래): 사업자번호·대표·주소가 C1과 다름
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째537상사', ceo_name: '이대표537', business_no: '2208162517', company_address: '부산537', contact_name: '박담당537', contact_phone: null, verified: true, seal_image: null, join_code: null, created_at: at })
  const vendorUser = (id, name, phone) => rest('users', 'POST', { id, name, phone, role: 'worker', member_type: 'vendor', active: true, careers: [], photo_at: null, created_at: at })
  await vendorUser(U1, '한빛음향537', '01053700001')
  await vendorUser(U2, '남의업체537', '01053700009')
  const vbase = { category: '음향·조명', contact_name: '김대표', business_no: null, email: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, created_at: nowIso }
  await rest('vendors', 'POST', { ...vbase, id: V1, company_id: C1, name: '한빛음향537', phone: '01053700001', user_id: U1 })
  await rest('vendors', 'POST', { ...vbase, id: V2, company_id: C2, name: '한빛음향537', phone: '01053700001', user_id: U1 })
  await rest('vendors', 'POST', { ...vbase, id: V3, company_id: C1, name: '남의업체537', phone: '01053700009', user_id: U2 })
  await rest('quote_requests', 'POST', { id: R1, company_id: C1, title: '무대 음향 537', details: null, due_date: null, job_id: null, status: 'closed', created_by: A, created_at: nowIso })
  await rest('quote_requests', 'POST', { id: R2, company_id: C2, title: '조명 537', details: null, due_date: null, job_id: null, status: 'closed', created_by: A, created_at: nowIso })
  const qbase = { status: 'selected', submitted_at: nowIso, submitted_by: 'vendor', vat_included: true, note: null, created_at: nowIso, amount: AMT }
  for (const k of K.filter((k) => k !== 'f')) {
    await rest('quotes', 'POST', { ...qbase, id: QID[k], request_id: k === 'b' ? R2 : R1, vendor_id: k === 'b' ? V2 : k === 'g' ? V3 : V1, token: TOK[k], status: k === 'e' ? 'rejected' : 'selected' })
  }
  const pay = { job_id: null, vat_included: true, paid_at: null, invoice_at: null, memo: null, created_at: nowIso, amount: AMT, due_date: null }
  await rest('vendor_payments', 'POST', { ...pay, id: PID.a, company_id: C1, vendor_id: V1, quote_id: QID.a, title: TITLE.a, due_date: kday(1) })
  await rest('vendor_payments', 'POST', { ...pay, id: PID.b, company_id: C2, vendor_id: V2, quote_id: QID.b, title: TITLE.b, paid_at: nowIso })
  await rest('vendor_payments', 'POST', { ...pay, id: PID.c, company_id: C1, vendor_id: V1, quote_id: QID.c, title: TITLE.c, paid_at: nowIso, invoice_at: today })
  await rest('vendor_payments', 'POST', { ...pay, id: PID.d, company_id: C1, vendor_id: V1, quote_id: QID.d, title: TITLE.d, paid_at: nowIso })
  await rest('vendor_payments', 'POST', { ...pay, id: PID.e, company_id: C1, vendor_id: V1, quote_id: QID.e, title: TITLE.e, paid_at: nowIso })
  await rest('vendor_payments', 'POST', { ...pay, id: PID.f, company_id: C1, vendor_id: V1, quote_id: null, title: TITLE.f, paid_at: nowIso })
  await rest('vendor_payments', 'POST', { ...pay, id: PID.g, company_id: C1, vendor_id: V3, quote_id: QID.g, title: TITLE.g })
  // U1이 C1에 d 계산서를 보냈다고 이미 알림 (회사가 아직 '받음'을 안 누름)
  await rest('messages', 'POST', { id: MSG, thread_user_id: U1, sender_id: U1, from_admin: false, company_id: C1, job_id: null, body: `세금계산서를 보냈어요. ${TITLE.d} · ${won(AMT)}`, read_at: null, created_at: at })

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
  const CARD = '[data-invoice-info]'
  const LINK = '[data-invoice-info-link]'
  const NOTE = '[data-invoice-notify]'
  try {
    // ── 1. 업체 '견적·대금': 대금 줄의 '🧾 발행 정보' ──
    const u = await mk({ uid: U1 })
    await u.goto(`${D}/pro/money`, { waitUntil: 'networkidle' })
    const row = (k) => u.locator(`[data-pay-row="${TITLE[k]}"]`)
    const href = (k) => row(k).locator(LINK).getAttribute('href').catch(() => null)
    ok("받을 대금(C1 · 계산서 전): '🧾 발행 정보' → 그 견적 링크의 발행 정보 카드", (await href('a')) === `/quote/${TOK.a}#invoice-info` && one(await row('a').locator(LINK).innerText().catch(() => '')) === '🧾 발행 정보', String(await href('a')))
    ok('받은 대금(다른 회사 C2 · 계산서 전): 그 회사 견적 링크로 (회사마다 따로)', (await href('b')) === `/quote/${TOK.b}#invoice-info`, String(await href('b')))
    ok("계산서 받은 대금 · 이미 '알렸어요' 대금에는 없음", (await row('c').locator(LINK).count()) === 0 && (await row('d').locator(LINK).count()) === 0)
    ok('선정 안 된 견적의 대금 · 견적 없이 만든 대금에는 없음', (await row('e').count()) === 1 && (await row('e').locator(LINK).count()) === 0 && (await row('f').count()) === 1 && (await row('f').locator(LINK).count()) === 0)
    ok('다른 업체(U2) 대금·견적 링크는 안 보임', (await row('g').count()) === 0 && !(await u.content()).includes(TOK.g))
    ok('칩은 모두 2개 (계산서 전 + 내 선정 견적만)', (await u.locator(LINK).count()) === 2)
    ok("왼쪽 줄은 예전 그대로 ('세금계산서 발행 필요 · 알리기 ›' / '✓ 계산서 보냈다고 알렸어요 · 확인 전')",
      one(await row('a').locator('[data-invoice]').innerText().catch(() => '')) === '세금계산서 발행 필요 · 알리기 ›' && one(await row('d').locator('[data-invoice]').innerText().catch(() => '')) === '✓ 계산서 보냈다고 알렸어요 · 확인 전')
    const chipA = await row('a').locator(LINK).evaluate((e) => {
      const s = getComputedStyle(e), r = e.getBoundingClientRect(), rowR = e.closest('[data-pay-row]').getBoundingClientRect()
      const rowEl = e.closest('[data-pay-row]')
      return { a: s.animationName, d: s.animationDuration, h: r.height, inRow: r.right <= rowR.right + 1 && r.left >= rowR.left - 1, rowFit: rowEl.scrollWidth <= rowEl.clientWidth + 1, sw: rowEl.scrollWidth, cw: rowEl.clientWidth }
    })
    ok('칩 톡 0.2초 · 한 줄 · 줄 안에 들어감', chipA.a === 'pop' && chipA.d === '0.2s' && chipA.h < 24 && chipA.inRow && chipA.rowFit, JSON.stringify(chipA))
    ok('360px 옆으로 안 밀림', await noSide(u))
    if (SHOTS) {
      await row('a').evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await u.waitForTimeout(300)
      await row('a').locator('xpath=..').screenshot({ path: `${SHOTS}/537-money-chip.png` }).catch(() => {})
    }

    // ── 2. 칩을 누르면 견적 링크 카드로 내려와 테두리 한 번 ──
    await row('a').locator(LINK).click()
    await u.waitForURL((x) => x.pathname === `/quote/${TOK.a}`, { timeout: 15000 }).catch(() => {})
    await u.waitForLoadState('networkidle')
    await u.locator(`${CARD}[data-hash-focus]`).waitFor({ timeout: 5000 }).catch(() => {})
    const land = await u.locator(CARD).evaluate((e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return { f: e.hasAttribute('data-hash-focus'), a: s.animationName, d: s.animationDuration, dl: s.animationDelay, top: r.top, bottom: r.bottom, vh: innerHeight, id: e.id } }).catch((e) => ({ err: e.message }))
    ok("카드로 내려옴 (id='invoice-info' · 화면 안)", land.id === 'invoice-info' && land.f && land.top >= 0 && land.top < land.vh, JSON.stringify(land))
    ok('도착한 카드 테두리 한 번 (flash-ring 0.3초 · 0.3초 뒤)', land.a === 'flash-ring' && land.d === '0.3s' && land.dl === '0.3s', JSON.stringify(land))

    // ── 3. 이 업체 계정: '발행했으면 담당자에게 알리기' ──
    const nA = u.locator(`${CARD} ${NOTE}`)
    ok("카드 맨 아래 '📨 발행했으면 담당자에게 알리기 ›' → 그 회사 문의함 (이 대금)",
      (await nA.getAttribute('data-invoice-notify').catch(() => '')) === 'new' && one(await nA.innerText().catch(() => '')) === '📨 발행했으면 담당자에게 알리기 ›' && (await nA.getAttribute('href').catch(() => '')) === `/me/chat?co=${C1}&ask=invoice&pay=${PID.a}`,
      String(await nA.getAttribute('href').catch(() => '')))
    ok("이 업체 계정이면 '발행한 뒤 담당자에게 알려 주시면…' 글 대신 버튼 (줄은 그대로 4개)", !one(await u.locator(CARD).innerText()).includes('발행한 뒤 담당자에게 알려 주시면') && (await u.locator(`${CARD} [data-invoice-row]`).count()) === 4)
    const nFit = await nA.evaluate((e) => { const s = getComputedStyle(e), t = e.querySelector('span'); return { h: e.getBoundingClientRect().height, fit: t.scrollWidth <= t.clientWidth + 1, tr: s.transitionProperty, td: s.transitionDuration } })
    ok('알리기 버튼 한 줄 · 글이 안 잘림 · 눌림 0.15초', nFit.h < 48 && nFit.fit && nFit.tr.includes('transform') && nFit.td.startsWith('0.15s'), JSON.stringify(nFit))
    ok('견적 링크 360px 옆으로 안 밀림', await noSide(u))
    if (SHOTS) await u.locator(CARD).screenshot({ path: `${SHOTS}/537-notify-new.png` }).catch(() => {})
    await nA.click()
    await u.waitForURL((x) => x.pathname === '/me/chat', { timeout: 15000 }).catch(() => {})
    await u.waitForLoadState('networkidle')
    const ASK_A = `세금계산서를 보냈어요. ${TITLE.a} · ${won(AMT)}`
    const chip = u.locator('[data-quick-lead], [data-quick-replies] button', { hasText: '세금계산서를 보냈어요.' })
    await chip.first().waitFor({ timeout: 15000 }).catch(() => {})
    ok(`누르면 그 회사 문의함 + 빠른 답장 '${ASK_A}'`, one(await chip.first().textContent().catch(() => '')).endsWith(ASK_A) && (await chip.count()) === 1, one(await chip.first().textContent().catch(() => '')))

    // ── 4. 이미 알린 대금 · 다른 회사 견적 ──
    await u.goto(`${D}/quote/${TOK.d}`, { waitUntil: 'networkidle' })
    const nD = u.locator(`${CARD} ${NOTE}`)
    ok("이미 알린 대금: '✓ 담당자에게 알렸어요 · 확인 전 · 문의함 ›' → 그 회사 문의함",
      (await nD.getAttribute('data-invoice-notify').catch(() => '')) === 'told' && one(await nD.innerText().catch(() => '')) === '✓ 담당자에게 알렸어요 · 확인 전 문의함 ›' && (await nD.getAttribute('href').catch(() => '')) === `/me/chat?co=${C1}`,
      one(await nD.innerText().catch(() => '')))
    if (SHOTS) await u.locator(CARD).screenshot({ path: `${SHOTS}/537-notify-told.png` }).catch(() => {})
    await u.goto(`${D}/quote/${TOK.b}`, { waitUntil: 'networkidle' })
    const rowsB = await u.$$eval(`${CARD} [data-invoice-row]`, (els) => els.map((e) => e.querySelector('.font-semibold')?.textContent.trim()))
    ok('다른 회사(C2) 견적: 그 회사 정보 + 그 회사 문의함으로 알리기', JSON.stringify(rowsB) === JSON.stringify(['둘째537상사', '220-81-62517', '이대표537', '부산537']) && (await u.locator(`${CARD} ${NOTE}`).getAttribute('href').catch(() => '')) === `/me/chat?co=${C2}&ask=invoice&pay=${PID.b}`, JSON.stringify(rowsB))
    const htmlB = await u.content()
    ok('C2 견적 화면에 C1 정보는 안 섞임', !htmlB.includes('123-45-67890') && !htmlB.includes('주식회사 테스트') && !htmlB.includes(PID.a))
    // 대화가 한 번도 없던 거래 회사(C2)여도 그 회사 문의함으로 열림 (예전엔 회사 번호를 이름 목록과 견줘서 다른 회사 문의함이 열렸음)
    await u.locator(`${CARD} ${NOTE}`).click()
    await u.waitForURL((x) => x.pathname === '/me/chat', { timeout: 15000 }).catch(() => {})
    await u.waitForLoadState('networkidle')
    const ASK_B = `세금계산서를 보냈어요. ${TITLE.b} · ${won(AMT)}`
    const chipB = u.locator('[data-quick-lead], [data-quick-replies] button', { hasText: '세금계산서를 보냈어요.' })
    await chipB.first().waitFor({ timeout: 15000 }).catch(() => {})
    const bodyChatB = one(await u.locator('main').innerText().catch(() => ''))
    ok(`대화가 없던 거래 회사(C2)도 그 회사 문의함 + '${ASK_B}'`, one(await chipB.first().textContent().catch(() => '')).endsWith(ASK_B) && bodyChatB.includes('둘째537'), one(await chipB.first().textContent().catch(() => '')))
    await u.goto(`${D}/quote/${TOK.c}`, { waitUntil: 'networkidle' })
    ok('계산서를 받은 견적: 카드·알리기 없음 (예전처럼 한 줄)', (await u.locator(CARD).count()) === 0 && (await u.locator(NOTE).count()) === 0 && (await u.locator('[data-quote-invoice-done]').count()) === 1)

    // 회사 간 자료 분리: 다른 업체·다른 회사 대금 번호로는 글이 안 채워짐 (예전 기준 그대로)
    await u.goto(`${D}/me/chat?co=${C1}&ask=invoice&pay=${PID.g}`, { waitUntil: 'networkidle' })
    ok('다른 업체(U2) 대금 번호로는 빠른 답장이 안 채워짐', (await u.locator('[data-quick-lead], [data-quick-replies] button', { hasText: '세금계산서를 보냈어요.' }).count()) === 0)
    await u.goto(`${D}/me/chat?co=${C2}&ask=invoice&pay=${PID.a}`, { waitUntil: 'networkidle' })
    ok('다른 회사(C1) 대금 번호를 C2 문의함으로 바꿔도 안 채워짐', (await u.locator('[data-quick-lead], [data-quick-replies] button', { hasText: '세금계산서를 보냈어요.' }).count()) === 0)
    await u.context().close()

    // ── 5. 로그인 안 함 · 다른 업체 계정 · 관리자 계정: 예전 그대로 ──
    const OLD = '발행한 뒤 담당자에게 알려 주시면 빨리 확인할 수 있어요.'
    const g = await mk()
    await g.goto(`${D}/quote/${TOK.a}`, { waitUntil: 'networkidle' })
    ok('로그인 안 함: 알리기 없음 · 안내 글 그대로', (await g.locator(NOTE).count()) === 0 && one(await g.locator(CARD).innerText()).includes(OLD))
    await g.goto(`${D}/quote/${TOK.a}#invoice-info`, { waitUntil: 'networkidle' })
    await g.locator(`${CARD}[data-hash-focus]`).waitFor({ timeout: 5000 }).catch(() => {})
    ok('주소에 #invoice-info로 바로 열어도 카드에 테두리', (await g.locator(`${CARD}[data-hash-focus]`).count()) === 1)
    await g.context().close()
    const o = await mk({ uid: U2 })
    await o.goto(`${D}/quote/${TOK.a}`, { waitUntil: 'networkidle' })
    ok('다른 업체 계정(U2)으로 남의 견적 링크: 알리기 없음 · 안내 글 그대로', (await o.locator(NOTE).count()) === 0 && one(await o.locator(CARD).innerText()).includes(OLD))
    await o.goto(`${D}/quote/${TOK.g}`, { waitUntil: 'networkidle' })
    ok('U2 자기 견적 링크: 자기 대금으로 알리기', (await o.locator(`${CARD} ${NOTE}`).getAttribute('href').catch(() => '')) === `/me/chat?co=${C1}&ask=invoice&pay=${PID.g}`)
    await o.context().close()
    const a = await mk({ uid: A })
    await a.goto(`${D}/quote/${TOK.a}`, { waitUntil: 'networkidle' })
    ok('관리자 계정으로 열어도 알리기 없음 · 안내 글 그대로', (await a.locator(NOTE).count()) === 0 && one(await a.locator(CARD).innerText()).includes(OLD))
    await a.context().close()

    // ── 6. 움직임 줄이기 ──
    const rm = await mk({ uid: U1, reducedMotion: 'reduce' })
    await rm.goto(`${D}/pro/money`, { waitUntil: 'networkidle' })
    const rmChip = await rm.locator(`[data-pay-row="${TITLE.a}"] ${LINK}`).evaluate((e) => getComputedStyle(e).animationName).catch(() => 'ERR')
    await rm.goto(`${D}/quote/${TOK.a}#invoice-info`, { waitUntil: 'networkidle' })
    await rm.locator(`${CARD}[data-hash-focus]`).waitFor({ timeout: 5000 }).catch(() => {})
    const rmCard = await rm.locator(CARD).evaluate((e) => ({ f: e.hasAttribute('data-hash-focus'), a: getComputedStyle(e).animationName })).catch(() => ({}))
    const rmNote = await rm.locator(NOTE).evaluate((e) => getComputedStyle(e).transitionProperty).catch(() => 'ERR')
    ok('움직임 줄이기: 칩 톡·카드 테두리·버튼 눌림 없음 (칩·카드·버튼은 그대로)', rmChip === 'none' && rmCard.f && rmCard.a === 'none' && rmNote === 'none', JSON.stringify({ rmChip, rmCard, rmNote }))
    await rm.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    // 정리 (이 묶음이 만든 것만)
    await rest(`messages?thread_user_id=eq.${U1}`, 'DELETE').catch(() => {})
    await rest(`messages?thread_user_id=eq.${U2}`, 'DELETE').catch(() => {})
    for (const k of K) await rest(`vendor_payments?id=eq.${PID[k]}`, 'DELETE').catch(() => {})
    for (const k of K) await rest(`quotes?id=eq.${QID[k]}`, 'DELETE').catch(() => {})
    for (const r of [R1, R2]) await rest(`quote_requests?id=eq.${r}`, 'DELETE').catch(() => {})
    for (const v of [V1, V2, V3]) await rest(`vendors?id=eq.${v}`, 'DELETE').catch(() => {})
    for (const x of [U1, U2]) await rest(`users?id=eq.${x}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch537: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
