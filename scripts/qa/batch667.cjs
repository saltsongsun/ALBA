// 묶음 667 (정기 개선 2026-12-29 10:35 KST)
// 기능 · 견적 링크 화면 '다음 답할 견적' (NextQuotes)
//   · 이 견적의 업체와 이어진 계정으로 로그인해 열었을 때만 · 아직 안 낸 · 받는 중인 요청만 (보낸 것·마감된 요청·다른 업체 것·이 견적은 빠짐)
//   · 이 회사 요청 먼저 → 마감 가까운 순 · 3건까지 + '외 n건 · 전체 보기' · '이 회사 n건 · 다른 회사 n건'
//   · 로그인 안 함 / 다른 계정 / 남의 링크면 안 보임
// 디자인 · 업체가 링크에서 방금(3분 안) 보낸 견적이면 '✓ 방금 보냈어요' (0.25초 톡 + 체크 0.3초) · 다음 카드 제목 '다음 견적도 볼까요?' + 첫 줄 테두리
//   · 담당자가 대신 적은 견적·오래전 견적은 없음 · 움직임 줄이기면 없음 · 360px 옆 스크롤 없음
// node scripts/qa/batch667.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000000667'
const id = (k) => `66700000-0000-4000-8000-0000000000${k}`
const P = id('e1'), P2 = id('e2')
const V1 = id('a1'), V2 = id('a2'), V3 = id('a3')
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const made = { quotes: [], quote_requests: [], vendors: [], users: [], companies: [] }
const post = async (t, row) => { made[t].push(row.id); return rest(t, 'POST', row) }
const tok = (k) => `tok667${k}aaaaaaaaaaaaaaaa`

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await post('companies', { ...c1, id: C2, company_name: '주식회사 둘째상사667', join_code: 'TWO667', seal_image: null, created_at: ago(5) })
  const vendorUser = (uid, name) => post('users', { id: uid, name, phone: null, role: 'worker', member_type: 'vendor', active: true, careers: [], photo_at: null, created_at: ago(300) })
  await vendorUser(P, '빛소리667')
  await vendorUser(P2, '남업체667')
  const vb = { category: '조명', contact_name: '대표', business_no: null, email: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, phone: null, created_at: ago(200) }
  await post('vendors', { ...vb, id: V1, company_id: C1, name: '빛소리667', user_id: P })
  await post('vendors', { ...vb, id: V2, company_id: C2, name: '빛소리667', user_id: P })
  await post('vendors', { ...vb, id: V3, company_id: C1, name: '남업체667', user_id: P2 })
  // [키, 회사, 업체, 마감, 견적 상태, 요청 상태, 몇 시간 전, 보낸 사람]
  const reqs = [
    ['x', C1, V1, kday(5), 'requested', 'open', 3, null],
    ['a', C1, V1, kday(1), 'requested', 'open', 1, null],
    ['b', C1, V1, null, 'requested', 'open', 2, null],
    ['d', C1, V1, kday(2), 'submitted', 'open', 2, 'vendor'],
    ['c', C2, V2, kday(0), 'requested', 'open', 4, null],
    ['f', C2, V2, kday(9), 'requested', 'open', 5, null],
    ['z', C1, V1, kday(1), 'requested', 'closed', 6, null],
    ['y', C1, V1, kday(3), 'submitted', 'open', 0.01, 'admin'],
    ['o', C1, V3, kday(1), 'requested', 'open', 1, null],
  ]
  const n = { x: 1, a: 2, b: 3, d: 4, c: 5, f: 6, z: 7, y: 8, o: 9 }
  for (const [k, co, v, due, st, rs, h, by] of reqs) {
    await post('quote_requests', { id: id(`b${n[k]}`), company_id: co, title: `요청${k}667`, details: null, due_date: due, job_id: null, status: rs, created_by: A, created_at: ago(h) })
    await post('quotes', { id: id(`c${n[k]}`), request_id: id(`b${n[k]}`), vendor_id: v, token: tok(k), status: st, amount: st === 'submitted' ? 500000 : null, vat_included: true, note: null, submitted_at: st === 'submitted' ? ago(h) : null, submitted_by: by, created_at: ago(h) })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, reduce = false) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, k) => {
    const r = await p.goto(`${D}/quote/${tok(k)}`, { waitUntil: 'networkidle' })
    await p.locator('h1').first().waitFor({ timeout: 15000 }).catch(() => {})
    return r
  }
  const NQ = 'section[data-next-quotes]'

  // ── 1. 내 업체 계정으로 내 견적 링크
  const p = await mk(P)
  await open(p, 'x')
  ok('내 계정: 다음 답할 견적 카드 보임', (await p.locator(NQ).count()) === 1)
  ok("제목 '답할 견적 요청 4건 더' (보낸 것·마감된 요청·다른 업체·이 견적 빠짐)", one(await p.locator(`${NQ} h2`).innerText()) === '답할 견적 요청 4건 더', one(await p.locator(`${NQ} h2`).innerText().catch(() => '')))
  ok("'이 회사 2건 · 다른 회사 2건'", one(await p.locator('[data-next-quotes-split]').innerText()) === '이 회사 2건 · 다른 회사 2건')
  const hrefs = await p.locator(`${NQ} a[data-next-quote]`).evaluateAll((els) => els.map((e) => e.getAttribute('href')))
  ok('순서: 이 회사 먼저(마감 가까운 순, 마감 없음 뒤) → 다른 회사 · 3건까지', JSON.stringify(hrefs) === JSON.stringify([`/quote/${tok('a')}`, `/quote/${tok('b')}`, `/quote/${tok('c')}`]), JSON.stringify(hrefs))
  const kinds = await p.locator(`${NQ} a[data-next-quote]`).evaluateAll((els) => els.map((e) => e.dataset.nextQuote))
  ok('이 회사 / 다른 회사 표시', JSON.stringify(kinds) === '["same","same","other"]')
  const main = await p.locator(NQ).innerText()
  ok('빠진 요청은 안 보임 (d 보냄 · z 마감 · o 남의 업체 · y 보냄 · x 이 견적)', !/요청[dzoyx]667/.test(main))
  ok("첫 줄 '다음 →' · 나머지 '견적 내기 →'", (await p.locator(`${NQ} a[data-next-quote]`).first().innerText()).includes('다음 →') && (await p.locator(`${NQ} a[data-next-quote]`).nth(1).innerText()).includes('견적 내기 →'))
  const dues = await p.locator(`${NQ} a[data-next-quote]`).evaluateAll((els) => els.map((e) => e.querySelector('[data-next-quote-due]')?.textContent ?? ''))
  ok("마감 배지: '내일까지' · 없음 · '오늘까지'", JSON.stringify(dues) === JSON.stringify(['내일까지', '', '오늘까지']), JSON.stringify(dues))
  const co3 = await p.locator(`${NQ} a[data-next-quote]`).nth(2).locator('[data-company-label]').getAttribute('data-company-label')
  ok("다른 회사 줄은 짧은 이름 ('주식회사'는 1px 안쪽)", co3 === '둘째상사667', co3)
  const more = p.locator('[data-next-quotes-more]')
  ok("'외 1건 · 전체 보기 ›' → /pro", (await more.count()) === 1 && one(await more.innerText()) === '외 1건 · 전체 보기 ›' && (await more.getAttribute('href')) === '/pro')
  ok('보내기 전에는 방금 보냈어요 없음 · 카드 data idle', (await p.locator('[data-quote-just-sent]').count()) === 0 && (await p.locator(NQ).getAttribute('data-next-quotes')) === 'idle')
  ok('360px 옆 스크롤 없음', await noSide(p))
  const fit = await p.locator(`${NQ} a[data-next-quote]`).evaluateAll((els) => els.every((e) => e.scrollWidth <= e.clientWidth + 1))
  ok('줄 안에서 넘치지 않음', fit)
  if (SHOTS) { await p.locator(NQ).scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await p.screenshot({ path: `${SHOTS}/667-next.png` }) }

  // ── 2. 견적 보내기 → '방금 보냈어요' + '다음 견적도 볼까요?'
  await p.locator('input[name="amount"]').fill('1200000')
  await p.locator('form button[type="submit"]').last().click()
  await p.locator('[data-quote-just-sent]').waitFor({ timeout: 15000 }).catch(() => {})
  const chip = p.locator('[data-quote-just-sent]')
  ok("보낸 뒤 '✓ 방금 보냈어요'", (await chip.count()) === 1 && one(await chip.innerText()) === '방금 보냈어요')
  const chipAnim = await chip.evaluate((e) => getComputedStyle(e).animationName).catch(() => '')
  const drawAnim = await chip.locator('path').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok('톡 0.25초 · 체크 그림 0.3초', chipAnim === 'pop' && drawAnim[0] === 'draw' && drawAnim[1] === '0.3s', `${chipAnim} ${JSON.stringify(drawAnim)}`)
  await p.waitForTimeout(300)
  ok("다음 카드 제목 '다음 견적도 볼까요?' · data sent", one(await p.locator(`${NQ} h2`).innerText().catch(() => '')) === '다음 견적도 볼까요?' && (await p.locator(NQ).getAttribute('data-next-quotes')) === 'sent')
  const ring = await p.locator(`${NQ} a[data-next-quote]`).evaluateAll((els) => els.map((e) => e.className.includes('ring-2')))
  ok('첫 줄만 테두리', JSON.stringify(ring) === '[true,false,false]', JSON.stringify(ring))
  const secAnim = await p.locator(NQ).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDelay])
  ok('카드 0.15초 늦게 올라옴', secAnim[0] === 'rise' && secAnim[1] === '0.15s', JSON.stringify(secAnim))
  ok('보낸 뒤에도 4건 그대로 (이 견적은 원래 빠짐)', (await p.locator(`${NQ} a[data-next-quote]`).count()) === 3 && one(await p.locator('[data-next-quotes-split]').innerText()) === '이 회사 2건 · 다른 회사 2건')
  const [qx] = await rest(`quotes?id=eq.${id('c1')}`)
  ok('견적은 그대로 저장됨 (submitted · vendor · 1,200,000)', qx?.status === 'submitted' && qx?.submitted_by === 'vendor' && Number(qx?.amount) === 1200000)
  ok('보낸 뒤 360px 옆 스크롤 없음', await noSide(p))
  if (SHOTS) {
    await p.locator('[data-quote-just-sent]').scrollIntoViewIfNeeded(); await p.waitForTimeout(500)
    await p.screenshot({ path: `${SHOTS}/667-sent.png` })
    await p.locator(NQ).scrollIntoViewIfNeeded(); await p.waitForTimeout(300)
    await p.screenshot({ path: `${SHOTS}/667-sent-next.png` })
  }
  // 첫 줄 누르면 그 견적 링크로
  await p.locator(`${NQ} a[data-next-quote]`).first().click()
  await p.waitForURL(`**/quote/${tok('a')}`, { timeout: 15000 }).catch(() => {})
  ok('첫 줄 → 다음 견적 링크로 이동', p.url().endsWith(`/quote/${tok('a')}`))
  await p.locator('h1').first().waitFor({ timeout: 15000 }).catch(() => {})
  ok("다음 화면에서도 카드 (방금 보낸 x는 빠짐 · '3건 더')", one(await p.locator(`${NQ} h2`).innerText().catch(() => '')) === '답할 견적 요청 3건 더', one(await p.locator(`${NQ} h2`).innerText().catch(() => '')))

  // ── 3. 움직임 줄이기
  const r = await mk(P, true)
  await open(r, 'x')
  const rc = r.locator('[data-quote-just-sent]')
  const rr = await rc.evaluate((e) => getComputedStyle(e).animationName).catch(() => 'x')
  const rd = await rc.locator('path').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).strokeDashoffset]).catch(() => [])
  const rs = await r.locator(NQ).evaluate((e) => getComputedStyle(e).animationName).catch(() => 'x')
  ok('움직임 줄이기: 톡·체크 그림·올라옴 없음 (체크는 다 그려진 채)', (await rc.count()) === 1 && rr === 'none' && rd[0] === 'none' && /^0(px)?$/.test(rd[1]) && rs === 'none', `${rr} ${JSON.stringify(rd)} ${rs}`)
  const rt = await r.locator(`${NQ} a[data-next-quote]`).first().evaluate((e) => getComputedStyle(e).transitionDuration)
  ok('움직임 줄이기: 줄 누름 효과 없음 (0초 · 전역 0.01ms 포함)', parseFloat(rt) < 0.01, rt)

  // ── 4. 안 보이는 경우
  const g = await mk(null)
  const gr = await open(g, 'x')
  ok('로그인 안 함: 카드 없음 (화면은 그대로)', gr?.status() === 200 && (await g.locator(NQ).count()) === 0 && (await g.locator('h1').innerText()) === '요청x667')
  ok('로그인 안 함: 방금 보냈어요는 견적 기준이라 보임', (await g.locator('[data-quote-just-sent]').count()) === 1)
  const q2 = await mk(P2)
  await open(q2, 'x')
  ok('다른 업체 계정이 남의 링크: 카드 없음', (await q2.locator(NQ).count()) === 0)
  await open(p, 'o')
  ok('내 계정이 남의 업체 링크: 카드 없음', (await p.locator(NQ).count()) === 0)
  await open(q2, 'o')
  ok('남업체 계정은 자기 링크라도 답할 다른 요청이 없으면 카드 없음', (await q2.locator(NQ).count()) === 0)
  await open(p, 'y')
  ok('담당자가 대신 적은 견적(방금): 방금 보냈어요 없음', (await p.locator('[data-quote-just-sent]').count()) === 0 && (await p.locator('text=보내 주신 견적').count()) === 1)
  await open(p, 'd')
  ok('오래전(2시간) 보낸 견적: 방금 보냈어요 없음', (await p.locator('[data-quote-just-sent]').count()) === 0)
  await open(p, 'z')
  ok('마감된 요청 화면에서도 다음 답할 견적은 보임 (내 것 · a b c f 4건)', (await p.locator(NQ).count()) === 1 && one(await p.locator(`${NQ} h2`).innerText()) === '답할 견적 요청 4건 더', one(await p.locator(`${NQ} h2`).innerText().catch(() => '')))

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()

  // 정리
  for (const t of ['quotes', 'quote_requests', 'vendors', 'users', 'companies']) for (const x of made[t]) await rest(`${t}?id=eq.${x}`, 'DELETE')
  console.log(fails ? `== batch667: ${fails} FAIL` : '== batch667: ALL PASS')
  process.exitCode = fails ? 1 : 0
})().catch(async (e) => {
  console.error(e)
  // 실패해도 만든 줄은 지우고 끝냄 (브라우저가 남아 멈추지 않게)
  for (const t of ['quotes', 'quote_requests', 'vendors', 'users', 'companies']) for (const x of made[t]) await rest(`${t}?id=eq.${x}`, 'DELETE').catch(() => {})
  process.exit(1)
})
