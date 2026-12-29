// 묶음 666 (정기 개선 2026-12-29 09:35 KST)
// 기능 · 전문가·외주 업체 홈 '답할 견적 요청'을 회사별로 골라 보기 (ProQuoteCoFilter)
//   · 답할 견적 3건 이상 · 요청 회사 두 곳 이상일 때만 칩 줄 ('전체 n' + 회사 짧은 이름 n · 요청 많은 순)
//   · 고르면 그 회사 줄만 (접힌 칸 안의 줄도 펼쳐서 이어 보임 · 접기 제목은 잠깐 숨김) + '다른 회사 견적 요청 n건은 숨겨 뒀어요 · 전체 보기'
//   · 이 창에서 기억 (다시 열어도 그대로) · '전체'면 예전 그대로 (처음 5개 + 접힘)
//   · 한 회사뿐이거나 2건 이하면 칩 없음 (예전 그대로)
// 디자인 · 하루 안에 온 안 낸 요청에 '새 요청' (0.25초 톡) · 고른 칩 0.2초 톡 · 다시 나타난 줄 0.25초 올라옴 · 움직임 줄이기면 없음 · 360px 옆 스크롤 없음
// node scripts/qa/batch666.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000000666'
const id = (k) => `66600000-0000-4000-8000-0000000000${k}`
const P = id('e1'), P2 = id('e2'), P3 = id('e3')
const V1 = id('a1'), V2 = id('a2'), V3 = id('a3'), V4 = id('a4'), V5 = id('a5')
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const made = { quotes: [], quote_requests: [], vendors: [], users: [], companies: [] }
const post = async (t, row) => { made[t].push(row.id); return rest(t, 'POST', row) }

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await post('companies', { ...c1, id: C2, company_name: '주식회사 둘째상사666', join_code: 'TWO666', seal_image: null, created_at: ago(5) })
  const vendorUser = (uid, name) => post('users', { id: uid, name, phone: null, role: 'worker', member_type: 'vendor', active: true, careers: [], photo_at: null, created_at: ago(300) })
  await vendorUser(P, '빛소리666')
  await vendorUser(P2, '한곳666')
  await vendorUser(P3, '두건666')
  const vb = { category: '조명', contact_name: '대표', business_no: null, email: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, phone: null, created_at: ago(200) }
  await post('vendors', { ...vb, id: V1, company_id: C1, name: '빛소리666', user_id: P })
  await post('vendors', { ...vb, id: V2, company_id: C2, name: '빛소리666', user_id: P })
  await post('vendors', { ...vb, id: V3, company_id: C1, name: '한곳666', user_id: P2 })
  await post('vendors', { ...vb, id: V4, company_id: C1, name: '두건666', user_id: P3 })
  await post('vendors', { ...vb, id: V5, company_id: C2, name: '두건666', user_id: P3 })
  // [키, 회사, 업체, 마감, 상태, 몇 시간 전]
  const reqs = [
    ['a', C1, V1, kday(1), 'requested', 1],
    ['b', C1, V1, kday(3), 'requested', 30],
    ['d', C1, V1, null, 'submitted', 2],
    ['e', C1, V1, null, 'requested', 26],
    ['c', C2, V2, kday(0), 'requested', 0.5],
    ['f', C2, V2, kday(9), 'requested', 50],
    ['g', C2, V2, null, 'requested', 4],
    // 한 회사뿐인 업체 3건 · 두 회사지만 2건뿐인 업체
    ['h', C1, V3, kday(2), 'requested', 1],
    ['i', C1, V3, kday(4), 'requested', 1],
    ['j', C1, V3, null, 'requested', 1],
    ['k', C1, V4, kday(2), 'requested', 1],
    ['l', C2, V5, kday(4), 'requested', 1],
  ]
  const n = { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7, h: 8, i: 9, j: 'a', k: 'b', l: 'c' }
  for (const [k, co, v, due, st, h] of reqs) {
    await post('quote_requests', { id: id(`b${n[k]}`), company_id: co, title: `요청${k}666`, details: null, due_date: due, job_id: null, status: 'open', created_by: A, created_at: ago(h) })
    await post('quotes', { id: id(`c${n[k]}`), request_id: id(`b${n[k]}`), vendor_id: v, token: `tok666${k}aaaaaaaaaaaaaaaa`, status: st, amount: st === 'submitted' ? 500000 : null, vat_included: true, note: null, submitted_at: st === 'submitted' ? ago(h) : null, submitted_by: null, created_at: ago(h) })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, reduce = false) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p) => {
    await p.goto(`${D}/pro`, { waitUntil: 'networkidle' })
    await p.locator('[data-mode="pro"] h1').first().waitFor({ timeout: 15000 }).catch(() => {})
  }
  const SEC = 'section:has(h2:text("답할 견적 요청"))'
  const vis = (p) => p.locator(`${SEC} a[href^="/quote/tok666"]`).evaluateAll((els) => els.filter((e) => e.checkVisibility()).map((e) => (e.getAttribute('href').match(/tok666([a-z])/) ?? [])[1]).join(''))
  const chip = (p, k) => p.locator(`[data-pq-chip="${k}"]`)

  // ── 1. 칩 줄
  const p = await mk(P)
  await open(p)
  ok('칩 줄이 이 칸 안에 (data-pq-list) · 회사 2곳', (await p.locator(`section[data-pq-list] [data-pq-cos="2"]`).count()) === 1)
  const chips = await p.locator('[data-pq-chip]').evaluateAll((els) => els.map((e) => e.getAttribute('data-pq-chip') + ':' + e.textContent.replace(/\s+/g, ' ').trim()))
  ok("칩: '전체 7' → 요청 많은 회사(4) → 둘째상사(3)", chips.length === 3 && chips[0] === 'all:전체7' && chips[1].startsWith(C1 + ':') && chips[1].endsWith('4') && chips[2].startsWith(C2 + ':') && chips[2].endsWith('3'), chips.join(' | '))
  const legal = await chip(p, C2).evaluate((e) => { const px = [...e.querySelectorAll('span')].find((s) => s.className.includes('size-px') && s.textContent.includes('주식회사')); return { t: e.title, w: px ? px.getBoundingClientRect().width : -1, txt: e.textContent } })
  ok("회사 칩은 짧은 이름 ('주식회사'는 1px 안쪽 · 전체 이름은 title)", legal.t === '주식회사 둘째상사666' && legal.w >= 0 && legal.w <= 1 && legal.txt.includes('둘째상사666'), JSON.stringify(legal))
  ok("처음엔 '전체' 눌림 · 예전 그대로 처음 5개 (c a b f g) · 접힌 2개", (await chip(p, 'all').getAttribute('aria-pressed')) === 'true' && (await vis(p)) === 'cabfg', await vis(p))
  ok('예전 목록 구조 그대로 (칸 > div.stagger > 줄 5개)', (await p.locator(`${SEC} > div.stagger > a`).count()) === 5)
  ok("접기 제목 그대로 '견적 요청 2개 더 보기'", one(await p.locator('[data-pro-quote-more] summary').innerText()) === '견적 요청 2개 더 보기')
  ok('숨김 안내 없음 (전체)', (await p.locator('[data-pq-hidden]').count()) === 0)

  // ── 2. '새 요청'
  const newOf = async (k) => p.locator(`a[href="/quote/tok666${k}aaaaaaaaaaaaaaaa"] [data-pro-quote-new]`).evaluate((e) => ({ t: e.textContent.trim(), a: getComputedStyle(e).animationName, d: getComputedStyle(e).animationDuration })).catch(() => null)
  const na = await newOf('a'), nc = await newOf('c'), ng = await newOf('g')
  ok("하루 안에 온 안 낸 요청에 '새 요청' (a · c · g) · 0.25초 톡", [na, nc, ng].every((x) => x?.t === '새 요청' && x.a === 'pop' && parseFloat(x.d) === 0.25), JSON.stringify([na, nc, ng]))
  const none = { b: await newOf('b'), f: await newOf('f'), e: await newOf('e'), d: await newOf('d') }
  ok("하루 넘은 요청(b·f·e)·이미 낸 견적(d)에는 없음", Object.values(none).every((x) => x === null), JSON.stringify(none))
  const rowA = one(await p.locator('a[href="/quote/tok666aaaaaaaaaaaaaaaaa"]').innerText())
  ok("줄 글자는 그대로 ('마감 M/D(요일)' · '견적 내기 →') + 마감 배지 그대로", /마감 \d+\/\d+\(.\)/.test(rowA) && rowA.includes('견적 내기 →') && rowA.includes('내일까지'), rowA)
  ok('360px 옆 스크롤 없음', await noSide(p))
  if (SHOTS) { await p.locator(SEC).scrollIntoViewIfNeeded(); await p.waitForTimeout(350); await p.locator(SEC).screenshot({ path: `${SHOTS}/666-all.png` }) }

  // ── 3. 회사 고르기 (접힌 줄이 있는 회사)
  await chip(p, C1).click()
  await p.waitForTimeout(60)
  const popC = await chip(p, C1).evaluate((e) => ({ a: getComputedStyle(e).animationName, d: getComputedStyle(e).animationDuration }))
  const anims = await p.locator(`${SEC} a[href^="/quote/tok666"]`).evaluateAll((els) => els.filter((e) => e.checkVisibility()).map((e) => e.getAnimations().filter((a) => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).length).reduce((s, x) => s + x, 0))
  await p.waitForTimeout(400)
  ok('고른 칩 눌림 · 0.2초 톡', (await chip(p, C1).getAttribute('aria-pressed')) === 'true' && popC.a === 'pop' && parseFloat(popC.d) === 0.2, JSON.stringify(popC))
  ok('다시 나타난 줄 0.25초 올라옴 (움직임 있음)', anims > 0, String(anims))
  ok('그 회사 줄만: a b + 접힌 칸의 e d도 이어서 (다른 회사 c f g 숨김)', (await vis(p)) === 'abed', await vis(p))
  ok('접힌 칸 펼쳐짐 · 접기 제목은 숨김', (await p.locator('[data-pro-quote-more]').evaluate((e) => e.open)) && !(await p.locator('[data-pro-quote-more] summary').isVisible()))
  const hid = one(await p.locator('[data-pq-hidden]').innerText().catch(() => ''))
  ok("'다른 회사 견적 요청 3건은 숨겨 뒀어요 · 전체 보기'", hid === '다른 회사 견적 요청 3건은 숨겨 뒀어요 · 전체 보기', hid)
  ok('360px 옆 스크롤 없음 (고른 뒤)', await noSide(p))
  if (SHOTS) { await p.locator(SEC).screenshot({ path: `${SHOTS}/666-picked.png` }) }

  // ── 4. 다른 회사 (모두 처음 5개 안) → 접힌 칸은 다시 닫히고 숨음
  await chip(p, C2).click()
  await p.waitForTimeout(400)
  ok('둘째상사: c f g만 · 접힌 칸(그 회사 줄 없음) 숨김', (await vis(p)) === 'cfg' && !(await p.locator('[data-pro-quote-more]').isVisible()), await vis(p))
  ok("숨김 안내 '… 4건 …'", (await p.locator('[data-pq-hidden]').getAttribute('data-pq-hidden')) === '4')

  // ── 5. 기억 (다시 열어도 그대로)
  await open(p)
  await p.waitForTimeout(300)
  ok('다시 열어도 둘째상사 그대로', (await chip(p, C2).getAttribute('aria-pressed')) === 'true' && (await vis(p)) === 'cfg', await vis(p))

  // ── 6. 숨김 안내 '전체 보기' → 예전 그대로
  await p.locator('[data-pq-hidden]').click()
  await p.waitForTimeout(400)
  ok("'전체 보기' → 처음 5개 + 접힘 닫힘 + 접기 제목 다시 보임", (await vis(p)) === 'cabfg' && !(await p.locator('[data-pro-quote-more]').evaluate((e) => e.open)) && (await p.locator('[data-pro-quote-more] summary').isVisible()), await vis(p))
  await chip(p, C1).click()
  await p.waitForTimeout(300)
  await chip(p, 'all').click()
  await p.waitForTimeout(400)
  ok("회사 → '전체': 내가 연 접힘이 아니면 다시 닫힘", (await vis(p)) === 'cabfg' && !(await p.locator('[data-pro-quote-more]').evaluate((e) => e.open)))
  await open(p)
  ok("'전체'로 돌아가면 기억도 지움", (await chip(p, 'all').getAttribute('aria-pressed')) === 'true')

  // ── 7. 움직임 줄이기
  const r = await mk(P, true)
  await open(r)
  await r.locator(`[data-pq-chip="${C1}"]`).click()
  await r.waitForTimeout(60)
  const rr = await r.locator(`[data-pq-chip="${C1}"]`).evaluate((e) => getComputedStyle(e).animationName)
  const ra = await r.locator(`${SEC} a[href^="/quote/tok666"]`).evaluateAll((els) => els.map((e) => e.getAnimations().filter((a) => !(a instanceof CSSAnimation) && !(a instanceof CSSTransition)).length).reduce((s, x) => s + x, 0))
  const rn = await r.locator('[data-pro-quote-new]').first().evaluate((e) => getComputedStyle(e).animationName)
  ok('움직임 줄이기: 칩 톡·줄 올라옴·새 요청 톡 없음 (거르기는 그대로)', rr === 'none' && ra === 0 && rn === 'none' && (await r.locator(`${SEC} a[href^="/quote/tok666"]`).evaluateAll((els) => els.filter((e) => e.checkVisibility()).length)) === 4, `${rr} ${ra} ${rn}`)

  // ── 8. 칩이 없는 경우 (예전 그대로)
  const q2 = await mk(P2)
  await open(q2)
  ok('한 회사뿐(3건): 칩 없음 · data-pq-list 없음', (await q2.locator('[data-pq-chip]').count()) === 0 && (await q2.locator('section[data-pq-list]').count()) === 0 && (await q2.locator(`${SEC} a[href^="/quote/tok666"]`).count()) === 3)
  const q3 = await mk(P3)
  await open(q3)
  ok('두 회사지만 2건: 칩 없음', (await q3.locator('[data-pq-chip]').count()) === 0 && (await q3.locator(`${SEC} a[href^="/quote/tok666"]`).count()) === 2)
  ok('다른 업체 요청은 안 보임 (내 견적만)', !(await q3.locator('main').innerText()).includes('요청a666'))

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()

  // 정리
  for (const t of ['quotes', 'quote_requests', 'vendors', 'users', 'companies']) for (const x of made[t]) await rest(`${t}?id=eq.${x}`, 'DELETE')
  console.log(fails ? `== batch666: ${fails} FAIL` : '== batch666: ALL PASS')
  process.exitCode = fails ? 1 : 0
})().catch(async (e) => {
  console.error(e)
  // 실패해도 만든 줄은 지우고 끝냄 (브라우저가 남아 멈추지 않게)
  for (const t of ['quotes', 'quote_requests', 'vendors', 'users', 'companies']) for (const x of made[t]) await rest(`${t}?id=eq.${x}`, 'DELETE').catch(() => {})
  process.exit(1)
})
