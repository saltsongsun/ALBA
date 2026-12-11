// 묶음 536 (정기 개선 2026-12-11 09:35 KST)
// 기능 · 견적 링크(업체 화면) '🧾 세금계산서 발행 정보' 카드: 선정된 견적의 대금 건이 있고 아직 계산서를 못 받았을 때만
//   상호 · 사업자등록번호(000-00-00000, 복사는 숫자만) · 대표자 · 사업장 주소 — 있는 값만 줄로
//   사업자번호가 없으면 '사업자등록번호는 ○○ 담당자에게 받아 주세요' · 계산서를 받았으면 카드 대신 '✓ 세금계산서 받았어요 · M/D'
//   대금을 이미 보냈으면 '곧 연락드릴게요' 대신 '대금을 보냈어요. 입금을 확인해 주세요.'
//   회사 간 자료 분리: 견적을 요청한 회사의 정보만 · 다른 회사 이름의 대금·다른 업체 대금으로는 카드가 안 뜸
// 기능 · 관리자 대금 지급 탭 '문자로 계산서 요청' 문구에 대표·주소 줄 (우리 회사 설정만 · 다른 회사 대표 화면엔 안 섞임)
// 디자인·인터랙션 · 줄을 누르면 그 값만 복사 + 초록 바탕 0.2초 + '✓ 복사' 톡 0.2초 → 1.6초 뒤 원래대로 · '전체 복사'
//   카드 떠오르기 0.25초 · 움직임 줄이기면 애니메이션·바탕 전환 없음 · 360px 옆으로 안 밀림 · 어두운 화면
// node scripts/qa/batch536.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000005360c2', M = 'aaaaaaaa-0000-4000-8000-0000005360a2'
const V1 = '77777777-0000-4000-8000-000000053601', V3 = '77777777-0000-4000-8000-000000053603', V2 = '77777777-0000-4000-8000-000000053602'
const R1 = 'dddddddd-0000-4000-8000-000000053611', R2 = 'dddddddd-0000-4000-8000-000000053612'
const K = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const QID = Object.fromEntries(K.map((k, i) => [k, `dddddddd-0000-4000-8000-00000053662${i}`]))
const PID = Object.fromEntries(K.map((k, i) => [k, `dddddddd-0000-4000-8000-00000053663${i}`]))
const TOK = Object.fromEntries(K.map((k) => [k, `tok536${k}aaaaaaaaaaaaaaaaaaaa`]))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kst = (d = new Date()) => new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10)
const WD = ['일', '월', '화', '수', '목', '금', '토']
const md = (s) => { const [y, m, d] = s.split('-').map(Number); return `${m}/${d}(${WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]})` }

;(async () => {
  const today = kst()
  const nowIso = new Date().toISOString(), at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  // 다른 회사 C2: 사업자번호·대표·주소 없음 (담당자 이름만)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째536상사', ceo_name: null, business_no: null, company_address: null, contact_name: '박담당536', contact_phone: null, verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표536', phone: '01053600002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  const vbase = { category: '음향·조명', contact_name: '김대표', business_no: null, email: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, user_id: null, created_at: nowIso }
  await rest('vendors', 'POST', { ...vbase, company_id: C1, id: V1, name: '한빛음향536', phone: '01053600001' })
  await rest('vendors', 'POST', { ...vbase, company_id: C1, id: V3, name: '셋째장비536', phone: '01053600003' })
  await rest('vendors', 'POST', { ...vbase, company_id: C2, id: V2, name: '둘째업체536', phone: '01053600009' })
  await rest('quote_requests', 'POST', { id: R1, company_id: C1, title: '무대 음향 536', details: null, due_date: null, job_id: null, status: 'closed', created_by: A, created_at: nowIso })
  await rest('quote_requests', 'POST', { id: R2, company_id: C2, title: '조명 536', details: null, due_date: null, job_id: null, status: 'closed', created_by: M, created_at: nowIso })
  const qbase = { status: 'selected', submitted_at: nowIso, submitted_by: 'vendor', vat_included: true, note: null, created_at: nowIso, amount: 1100000 }
  // a 대금 전 · b 지급 완료 · c 계산서 받음 · d 선정 전 · e 대금 건 없음 · f 다른 회사 이름의 대금 · g 다른 업체 대금 · h 다른 회사(C2) 요청
  for (const k of K) {
    await rest('quotes', 'POST', { ...qbase, id: QID[k], request_id: k === 'h' ? R2 : R1, vendor_id: k === 'h' ? V2 : V1, token: TOK[k], status: k === 'd' ? 'submitted' : 'selected' })
  }
  const pay = { job_id: null, vat_included: true, paid_at: null, invoice_at: null, memo: null, created_at: nowIso, amount: 1100000, due_date: null }
  await rest('vendor_payments', 'POST', { ...pay, id: PID.a, company_id: C1, vendor_id: V1, quote_id: QID.a, title: '무대 음향 536 a' })
  await rest('vendor_payments', 'POST', { ...pay, id: PID.b, company_id: C1, vendor_id: V1, quote_id: QID.b, title: '무대 음향 536 b', paid_at: nowIso })
  await rest('vendor_payments', 'POST', { ...pay, id: PID.c, company_id: C1, vendor_id: V1, quote_id: QID.c, title: '무대 음향 536 c', paid_at: nowIso, invoice_at: today })
  await rest('vendor_payments', 'POST', { ...pay, id: PID.f, company_id: C2, vendor_id: V1, quote_id: QID.f, title: '무대 음향 536 f' })
  await rest('vendor_payments', 'POST', { ...pay, id: PID.g, company_id: C1, vendor_id: V3, quote_id: QID.g, title: '무대 음향 536 g' })
  await rest('vendor_payments', 'POST', { ...pay, id: PID.h, company_id: C2, vendor_id: V2, quote_id: QID.h, title: '조명 536 h' })

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ uid, reducedMotion, dark, clip } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    if (clip) await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(D).origin })
    await ctx.addInitScript((dk) => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); if (dk) localStorage.setItem('theme', 'dark') } catch {} }, !!dark)
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const CARD = '[data-invoice-info]'
  try {
    const g = await mk({ clip: true })
    const open = async (k, p = g) => { await p.goto(`${D}/quote/${TOK[k]}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(300) }
    const rows = (p = g) => p.$$eval(`${CARD} [data-invoice-row]`, (els) => els.map((e) => [e.getAttribute('data-invoice-row'), e.querySelector('.font-semibold')?.textContent.trim()]))

    // ── 1. 대금 전 · 계산서 안 받음 → 카드 ──
    await open('a')
    ok('선정 + 대금 건 + 계산서 안 받음: 발행 정보 카드가 뜸', (await g.locator(CARD).count()) === 1)
    const ra = await rows()
    ok('줄: 상호 · 사업자등록번호(000-00-00000) · 대표자 · 사업장 주소 (요청한 회사 것)',
      JSON.stringify(ra) === JSON.stringify([['상호', '주식회사 테스트'], ['사업자등록번호', '123-45-67890'], ['대표자', '대표'], ['사업장 주소', '서울']]), JSON.stringify(ra))
    ok("안내: '발행한 뒤 담당자에게 알려 주시면 빨리 확인할 수 있어요.'", one(await g.locator(CARD).innerText()).includes('발행한 뒤 담당자에게 알려 주시면 빨리 확인할 수 있어요.'))
    const bodyA = one(await g.locator('body').innerText())
    ok("대금 전이면 기존 문구 그대로 ('주식회사 테스트 담당자가 곧 연락드릴게요.')", bodyA.includes('주식회사 테스트 담당자가 곧 연락드릴게요.') && (await g.locator('[data-quote-sub="paid"]').count()) === 0)
    ok('카드는 선정 카드 아래 · 문의 줄 위', await g.evaluate(() => {
      const card = document.querySelector('[data-invoice-info]'), sel = [...document.querySelectorAll('section')].find((s) => s.textContent.includes('견적이 선정됐어요')), contact = document.querySelector('[data-quote-contact]')
      return !!card && !!sel && !!contact && sel.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING && card.compareDocumentPosition(contact) & Node.DOCUMENT_POSITION_FOLLOWING
    }))
    const anim = await g.locator(CARD).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('카드 떠오르기 0.25초 (rise)', anim[0] === 'rise' && anim[1] === '0.25s', JSON.stringify(anim))
    ok('360px 옆으로 안 밀림', await noSide(g))
    const fit = await g.evaluate(() => {
      const h = document.querySelector('[data-invoice-info] h2')
      const labels = [...document.querySelectorAll('[data-invoice-row] .text-mute')].filter((e) => !e.hasAttribute('aria-hidden')).map((e) => e.getBoundingClientRect().height)
      return { h2: h.scrollWidth <= h.clientWidth, labels }
    })
    ok("제목이 안 잘리고 줄 이름('사업자등록번호' 포함)은 모두 한 줄", fit.h2 && fit.labels.length === 4 && fit.labels.every((x) => x < 22), JSON.stringify(fit))
    if (SHOTS) await g.locator(CARD).screenshot({ path: `${SHOTS}/536-invoice-card.png` }).catch(() => {})

    // 줄을 누르면 그 값만 복사 (사업자번호는 숫자만) · 초록 바탕 + '✓ 복사' 톡 → 1.6초 뒤 원래대로
    const biz = g.locator(`${CARD} [data-invoice-row="사업자등록번호"]`)
    await biz.click()
    await g.waitForTimeout(80)
    const clip1 = await g.evaluate(() => navigator.clipboard.readText()).catch((e) => 'ERR ' + e.message)
    ok("사업자등록번호 줄을 누르면 숫자만 복사 ('1234567890')", clip1 === '1234567890', clip1)
    const hit = await biz.evaluate((e) => ({ c: e.hasAttribute('data-copied'), bg: e.className.includes('bg-emerald-50'), t: e.textContent.trim(), a: [...e.querySelectorAll('span')].map((s) => getComputedStyle(s).animationName).find((n) => n !== 'none'), d: [...e.querySelectorAll('span')].map((s) => getComputedStyle(s).animationDuration).find((n) => n !== '0s'), tr: getComputedStyle(e).transitionDuration }))
    ok("누른 줄: 초록 바탕 + '✓ 복사' 톡 0.2초 · 바탕 전환 0.2초", hit.c && hit.bg && hit.t.endsWith('✓ 복사') && hit.a === 'pop' && hit.d === '0.2s' && hit.tr.startsWith('0.2s'), JSON.stringify(hit))
    ok('다른 줄은 그대로 (복사 표시 하나만)', (await g.locator(`${CARD} [data-copied]`).count()) === 1)
    if (SHOTS) await g.locator(CARD).screenshot({ path: `${SHOTS}/536-invoice-copied.png` }).catch(() => {})
    await g.locator(`${CARD} [data-invoice-row="사업장 주소"]`).click()
    await g.waitForTimeout(80)
    const clip2 = await g.evaluate(() => navigator.clipboard.readText()).catch(() => '')
    ok("다른 줄을 누르면 그 줄로 옮겨감 ('서울' 복사 · 표시 하나만)", clip2 === '서울' && (await g.locator(`${CARD} [data-copied]`).getAttribute('data-invoice-row')) === '사업장 주소' && (await g.locator(`${CARD} [data-copied]`).count()) === 1, clip2)
    await g.waitForTimeout(1800)
    ok('1.6초 뒤 원래대로 (복사 표시 없음)', (await g.locator(`${CARD} [data-copied]`).count()) === 0)
    await g.locator(CARD).getByRole('button', { name: '전체 복사' }).click()
    await g.waitForTimeout(80)
    const clip3 = await g.evaluate(() => navigator.clipboard.readText()).catch(() => '')
    ok("'전체 복사': 네 줄이 한 번에", clip3 === '상호 주식회사 테스트\n사업자등록번호 123-45-67890\n대표자 대표\n사업장 주소 서울', JSON.stringify(clip3))
    ok("'전체 복사' 버튼은 '복사됨 ✓'로 바뀜", (await g.locator(CARD).getByRole('button', { name: /복사됨/ }).count()) === 1)

    // ── 2. 지급 완료 · 계산서 안 받음 → 카드 + 문구 ──
    await open('b')
    const bodyB = one(await g.locator('body').innerText())
    ok("대금을 보냈으면 '대금을 보냈어요. 입금을 확인해 주세요.' ('곧 연락' 없음)", one(await g.locator('[data-quote-sub="paid"]').innerText().catch(() => '')) === '대금을 보냈어요. 입금을 확인해 주세요.' && !bodyB.includes('곧 연락드릴게요'))
    ok('지급 완료여도 계산서 전이면 카드가 뜸 · 대금 줄은 그대로 (지급 완료)', (await g.locator(CARD).count()) === 1 && (await g.locator('[data-quote-pay="paid"]').count()) === 1)
    if (SHOTS) await g.screenshot({ path: `${SHOTS}/536-quote-paid.png`, fullPage: true }).catch(() => {})

    // ── 3. 계산서 받음 → 카드 없음 + 한 줄 ──
    await open('c')
    ok('계산서를 받았으면 카드 없음', (await g.locator(CARD).count()) === 0)
    const done = one(await g.locator('[data-quote-invoice-done]').innerText().catch(() => ''))
    ok(`'✓ 세금계산서 받았어요 · ${md(today)}'`, done === `✓ 세금계산서 받았어요 · ${md(today)}`, done)

    // ── 4. 카드가 안 뜨는 경우 ──
    await open('d')
    ok('선정 전(견적 보내는 중)에는 카드 없음', (await g.locator(CARD).count()) === 0 && (await g.locator('[data-quote-invoice-done]').count()) === 0)
    await open('e')
    ok('선정됐지만 대금 건이 아직 없으면 카드 없음 (기존 문구 그대로)', (await g.locator(CARD).count()) === 0 && one(await g.locator('body').innerText()).includes('곧 연락드릴게요.'))

    // ── 5. 회사 간 자료 분리 ──
    await open('f')
    ok('같은 견적이어도 다른 회사 이름의 대금으로는 카드·대금 줄이 안 뜸', (await g.locator(CARD).count()) === 0 && (await g.locator('[data-quote-pay]').count()) === 0)
    await open('g')
    ok('같은 견적이어도 다른 업체 대금으로는 카드·대금 줄이 안 뜸', (await g.locator(CARD).count()) === 0 && (await g.locator('[data-quote-pay]').count()) === 0)
    await open('h')
    const rh = await rows()
    const cardH = one(await g.locator(CARD).innerText().catch(() => ''))
    ok("다른 회사(C2) 견적: 그 회사 상호만 ('둘째536상사')", JSON.stringify(rh) === JSON.stringify([['상호', '둘째536상사']]), JSON.stringify(rh))
    ok("사업자번호가 없으면 '사업자등록번호는 박담당536 담당자에게 받아 주세요.'", cardH.includes('사업자등록번호는 박담당536 담당자에게 받아 주세요.'), cardH)
    const htmlH = await g.content()
    ok('우리 회사(C1) 정보는 전혀 안 섞임', !htmlH.includes('123-45-67890') && !htmlH.includes('1234567890') && !htmlH.includes('주식회사 테스트'))
    if (SHOTS) await g.locator(CARD).screenshot({ path: `${SHOTS}/536-invoice-other.png` }).catch(() => {})

    // ── 6. 움직임 줄이기 · 어두운 화면 ──
    const rm = await mk({ reducedMotion: 'reduce', clip: true })
    await open('a', rm)
    const rmA = await rm.locator(CARD).evaluate((e) => getComputedStyle(e).animationName)
    await rm.locator(`${CARD} [data-invoice-row="상호"]`).click()
    await rm.waitForTimeout(80)
    const rmHit = await rm.locator(`${CARD} [data-invoice-row="상호"]`).evaluate((e) => ({ c: e.hasAttribute('data-copied'), t: e.textContent.trim(), a: [...e.querySelectorAll('span')].map((s) => getComputedStyle(s).animationName).filter((n) => n !== 'none'), tr: getComputedStyle(e).transitionProperty }))
    ok("움직임 줄이기: 카드·'✓ 복사' 애니메이션 없음, 바탕 전환 없음 (복사 표시는 그대로)", rmA === 'none' && rmHit.c && rmHit.t.endsWith('✓ 복사') && rmHit.a.length === 0 && rmHit.tr === 'none', JSON.stringify({ rmA, rmHit }))
    await rm.context().close()
    const dk = await mk({ dark: true })
    await open('a', dk)
    const dkBg = await dk.locator(`${CARD} [data-invoice-row="상호"]`).evaluate((e) => getComputedStyle(e).backgroundColor)
    ok('어두운 화면: 줄 바탕이 흰색이 아님', dkBg !== 'rgb(255, 255, 255)', dkBg)
    ok('어두운 화면 360px 옆으로 안 밀림', await noSide(dk))
    if (SHOTS) await dk.locator(CARD).screenshot({ path: `${SHOTS}/536-invoice-dark.png` }).catch(() => {})
    await dk.context().close()

    // ── 7. 관리자 '문자로 계산서 요청' 문구 ──
    const a = await mk({ uid: A })
    await a.goto(`${D}/admin/vendors?tab=pay`, { waitUntil: 'networkidle' })
    const href = decodeURIComponent((await a.locator('[data-invoice-ask] a[href^="sms:"]').getAttribute('href').catch(() => '')) ?? '')
    const smsBody = href.slice(href.indexOf('body=') + 5)
    ok('관리자 문자: 기존 첫 줄 + 사업자등록번호 그대로', smsBody.startsWith('[주식회사 테스트] 대금 건 세금계산서 발행을 부탁드려요.\n사업자등록번호 123-45-67890'), JSON.stringify(smsBody))
    ok('관리자 문자: 대표 · 주소 줄이 더해짐', smsBody.endsWith('\n대표 대표\n주소 서울'), JSON.stringify(smsBody))
    ok('관리자 대금 지급 탭 360px 옆으로 안 밀림', await noSide(a))
    await a.context().close()
    const m = await mk({ uid: M })
    await m.goto(`${D}/admin/vendors?tab=pay`, { waitUntil: 'networkidle' })
    const hrefM = decodeURIComponent((await m.locator('[data-invoice-ask] a[href^="sms:"]').getAttribute('href').catch(() => '')) ?? '')
    const bodyM = hrefM.slice(hrefM.indexOf('body=') + 5)
    ok("다른 회사 대표 문자: 그 회사 이름만 · 없는 줄은 빠짐 (우리 회사 번호·대표·주소 없음)", bodyM === '[둘째536상사] 대금 건 세금계산서 발행을 부탁드려요.', JSON.stringify(bodyM))
    await m.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    // 정리 (이 묶음이 만든 것만)
    for (const k of K) await rest(`vendor_payments?id=eq.${PID[k]}`, 'DELETE').catch(() => {})
    for (const k of K) await rest(`quotes?id=eq.${QID[k]}`, 'DELETE').catch(() => {})
    for (const r of [R1, R2]) await rest(`quote_requests?id=eq.${r}`, 'DELETE').catch(() => {})
    for (const v of [V1, V2, V3]) await rest(`vendors?id=eq.${v}`, 'DELETE').catch(() => {})
    await rest(`company_members?user_id=eq.${M}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${M}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch536: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
