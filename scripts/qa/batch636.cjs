// 묶음 636 (정기 개선 2026-12-24 21:35 UTC · 12/25 06:35 KST)
// 기능(근무자 휴대폰) · 내 정보 화면 위에 '바로 가기' 칩 — 맨 아래 칸(알림·글자·화면·비밀번호)과 이미 채운 칸(계좌·전문 정보·경력)으로 한 번에
//   · 아직 빈 칸은 '정보 채우기'가 데려가서 칩에서 뺌 (같은 길 두 번 안 보임) · 칩 2개 미만이면 줄 없음
// 디자인·움직임 · 도착한 칸 테두리가 짧게 한 번 퍼짐 (0.3초 · 스크롤이 멈춘 뒤) · 같은 칩 다시 누르면 다시 · 접힌 '비밀번호 변경'은 펼쳐짐
//   · '정보 채우기' 칸을 눌러 '얼굴 사진'으로 와도 같은 반짝임 · 움직임 줄이기면 반짝임 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch636.cjs <default 앱> <default 가짜> <shots>
// (도움 줄 4개는 다른 묶음과 같음)
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6360000 + n).toString(16).padStart(12, '0')}`
// U1: 알바 · 사진·경력 있음 (계좌는 화면에서 저장) / U2: 알바 · 빈 칸 많음 / U3: 전문가 · 분야 있음
const [U1, U2, U3] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [uw] = await rest(`users?id=eq.${W}`)
  const career = { event: '여름 음악 축제636', period: '2026-08', role: '안내' }
  for (const [uid, name, ph, extra] of [
    [U1, '유원636', '01063600001', { photo_at: at, emergency_phone: '01063609991', careers: [career] }],
    [U2, '유투636', '01063600002', { photo_at: null, emergency_phone: null, careers: [] }],
    [U3, '유삼636', '01063600003', { member_type: 'expert', specialty: '음향', intro: null, photo_at: null, emergency_phone: null, careers: [] }],
  ]) await rest('users', 'POST', { ...uw, id: uid, name, phone: ph, nickname: null, bank_account_enc: null, bank_name: null, created_at: at, ...extra })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = (p, name, sel) => (SHOTS ? (sel ? p.locator(sel).first().screenshot({ path: `${SHOTS}/${name}.png` }) : p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false })).catch(() => {}) : null)
  const goProfile = async (p) => { await p.goto(`${D}/me/profile`, { waitUntil: 'networkidle' }); await p.waitForTimeout(500) }
  const nav = (p) => p.locator('[data-profile-jump]')
  const chips = (p) => nav(p).locator('a[data-profile-jump-to]').evaluateAll((as) => as.map((a) => a.getAttribute('data-profile-jump-to'))).catch(() => [])
  const chip = (p, to) => nav(p).locator(`a[data-profile-jump-to="${to}"]`)
  // 그 칸의 반짝임이 돌고 있는지 (끝난 애니메이션은 목록에서 빠짐)
  const ringing = (p, sel) => p.locator(sel).evaluate((el) => el.getAnimations().filter((a) => a.animationName === 'flash-ring').length).catch(() => -1)
  const waitRing = (p, sel) => p.waitForFunction((s) => document.querySelector(s)?.getAnimations().some((a) => a.animationName === 'flash-ring'), sel, { timeout: 4000 }).then(() => true).catch(() => false)
  const inView = (p, sel) => p.locator(sel).evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= -2 && r.top < innerHeight - 40 }).catch(() => false)

  try {
    // ── 1. 빈 칸 많은 알바 (U2): 설정 칩 3개만 · 빈 칸은 '정보 채우기'에 ──
    const u2 = await mk(U2)
    await goProfile(u2)
    ok('U2: 바로 가기 줄이 뒤로 가기 바로 아래', (await nav(u2).count()) === 1 && (await u2.evaluate(() => { const n = document.querySelector('[data-profile-jump]'); const prev = n?.previousElementSibling; return !!prev && prev.tagName === 'A' && prev.textContent.includes('←') })))
    ok("U2: 줄 이름 '바로 가기'", one(await nav(u2).innerText().catch(() => '')).startsWith('바로 가기'))
    const c2 = await chips(u2)
    ok('U2: 칩 = 알림 · 글자·화면 · 비밀번호 (빈 계좌·경력 칩 없음)', JSON.stringify(c2) === JSON.stringify(['push', 'display', 'pin']), JSON.stringify(c2))
    ok('U2: 칩 글자', one(await nav(u2).innerText().catch(() => '')) === '바로 가기 🔔 알림 가 글자·화면 🔒 비밀번호', one(await nav(u2).innerText().catch(() => '')))
    const checkHrefs = await u2.locator('a[href^="#"]').evaluateAll((as) => as.filter((a) => !a.closest('[data-profile-jump]')).map((a) => a.getAttribute('href')))
    ok("U2: '정보 채우기'는 그대로 (계좌·경력 칸 있음)", checkHrefs.includes('#bank_account') && checkHrefs.includes('#careers'), JSON.stringify(checkHrefs.slice(0, 8)))
    ok('U2: 칩과 정보 채우기가 같은 칸으로 겹치지 않음', !c2.some((t) => checkHrefs.includes(`#${t}`)))
    const boxes = await nav(u2).locator('a').evaluateAll((as) => as.map((a) => { const r = a.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.height)] }))
    ok('U2: 칩이 화면 안 · 누르기 좋은 높이(32px)', boxes.every(([l, r, h]) => l >= 0 && r <= 360 && h >= 32), JSON.stringify(boxes))
    ok('U2: 칩 누름 0.15초 줄어듦', await chip(u2, 'pin').evaluate((a) => a.className.includes('active:scale-95') && getComputedStyle(a).transitionDuration.startsWith('0.15')).catch(() => false))
    ok('U2: 360px 옆으로 안 밀림', await noSide(u2))
    await shot(u2, '1-chips-empty', 'main')

    // 비밀번호: 맨 아래 접힌 칸 → 펼쳐지고 · 멈춘 뒤 반짝
    ok('U2: 비밀번호 칸은 처음엔 접혀 있음', (await u2.locator('#pin details').first().evaluate((d) => d.open).catch(() => null)) === false)
    await chip(u2, 'pin').click()
    const r1 = await waitRing(u2, '#pin')
    ok("U2: '🔒 비밀번호' → 주소 #pin", new URL(u2.url()).hash === '#pin', u2.url())
    ok('U2: 비밀번호 변경 칸이 펼쳐짐', (await u2.locator('#pin details').first().evaluate((d) => d.open).catch(() => null)) === true)
    ok('U2: 도착한 칸 테두리가 한 번 퍼짐 (flash-ring 0.3초)', r1 && (await u2.locator('#pin').evaluate((el) => { const a = el.getAnimations().find((x) => x.animationName === 'flash-ring'); return !!a && a.effect.getTiming().duration === 300 && a.effect.getTiming().iterations === 1 }).catch(() => false)))
    const y0 = await u2.evaluate(() => scrollY)
    await u2.waitForTimeout(120)
    ok('U2: 반짝임은 스크롤이 멈춘 뒤 (그 사이 화면 안 움직임)', y0 > 400 && (await u2.evaluate(() => scrollY)) === y0, String(y0))
    ok('U2: 비밀번호 칸이 화면 안', await inView(u2, '#pin'))
    await shot(u2, '2-pin-landed')
    await u2.waitForTimeout(900)
    ok('U2: 반짝임은 한 번으로 끝', (await ringing(u2, '#pin')) === 0)
    // 같은 칩을 다시 (위로 올라가서) → 다시 내려와 다시 반짝
    await u2.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await u2.waitForTimeout(150)
    await u2.locator('#pin details').first().evaluate((d) => { d.open = false })
    await chip(u2, 'pin').click()
    ok('U2: 같은 칩 다시 누르면 다시 내려와 다시 반짝', await waitRing(u2, '#pin'))
    ok('U2: 다시 눌러도 주소 그대로 #pin · 접은 칸 다시 펼침', new URL(u2.url()).hash === '#pin' && (await u2.locator('#pin details').first().evaluate((d) => d.open).catch(() => null)) === true)
    ok('U2: 다시 누른 뒤에도 칸이 화면 안', await inView(u2, '#pin'))

    // 알림 · 글자·화면
    await u2.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await chip(u2, 'push').click()
    ok("U2: '🔔 알림' → 알림 칸 (#push · 반짝)", (await waitRing(u2, '#push')) && new URL(u2.url()).hash === '#push' && (await u2.locator('#push[data-push-settings]').count()) === 1)
    await u2.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await chip(u2, 'display').click()
    ok("U2: '가 글자·화면' → 글자 크기·화면 칸 (#display · 반짝)", (await waitRing(u2, '#display')) && new URL(u2.url()).hash === '#display' && /글자/.test(one(await u2.locator('#display').innerText().catch(() => ''))))
    // '정보 채우기'의 얼굴 사진 → 같은 반짝임 (CSS :target)
    await u2.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await u2.locator('a[href="#photo"]').first().click()
    ok("U2: '정보 채우기 · 얼굴 사진'으로 와도 사진 칸 반짝", await waitRing(u2, '#photo'))
    ok('U2: 화면 오류 없음 (U2)', errs.length === 0, errs.slice(0, 2).join(' | '))
    await u2.context().close()

    // ── 2. 다 채운 알바 (U1): 계좌를 저장하면 '계좌·연락처' 칩 · 경력 칩 ──
    const u1 = await mk(U1)
    await goProfile(u1)
    const c1a = await chips(u1)
    ok('U1(계좌 전): 경력 칩 있음 · 계좌 칩 없음', JSON.stringify(c1a) === JSON.stringify(['careers', 'push', 'display', 'pin']), JSON.stringify(c1a))
    await u1.locator('#bank_name').selectOption({ index: 1 })
    await u1.locator('#bank_account').fill('1234567890123')
    await u1.locator('form:has(#bank_account) button[type="submit"]').first().click()
    await u1.waitForTimeout(1500)
    await goProfile(u1)
    const c1 = await chips(u1)
    ok("U1(계좌 저장 뒤): 칩 = 💳 계좌·연락처 · 📝 경력 · 알림 · 글자·화면 · 비밀번호", JSON.stringify(c1) === JSON.stringify(['account', 'careers', 'push', 'display', 'pin']), JSON.stringify(c1))
    ok('U1: 칩 글자', one(await nav(u1).innerText().catch(() => '')) === '바로 가기 💳 계좌·연락처 📝 경력 🔔 알림 가 글자·화면 🔒 비밀번호', one(await nav(u1).innerText().catch(() => '')))
    const rows = await nav(u1).locator('a').evaluateAll((as) => new Set(as.map((a) => Math.round(a.getBoundingClientRect().top))).size)
    ok('U1: 칩 5개가 360px에서 줄바꿈 (2줄 이하)', rows <= 2, String(rows))
    ok('U1: 360px 옆으로 안 밀림', await noSide(u1))
    await shot(u1, '3-chips-full', 'main')
    await chip(u1, 'account').click()
    ok("U1: '💳 계좌·연락처' → 계좌 칸 (#account · 반짝)", (await waitRing(u1, '#account')) && new URL(u1.url()).hash === '#account' && (await u1.locator('#account #bank_account').count()) === 1)
    ok('U1: 계좌 칸 둥근 모서리대로 테두리 (22px)', (await u1.locator('#account').evaluate((el) => getComputedStyle(el).borderTopLeftRadius).catch(() => '')) === '22px')
    await shot(u1, '4-account-landed')
    await u1.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    await chip(u1, 'careers').click()
    ok("U1: '📝 경력' → 경력 칸 (#careers · 반짝 · 펼쳐짐)", (await waitRing(u1, '#careers')) && (await u1.locator('#careers details').first().evaluate((d) => d.open).catch(() => null)) === true)
    ok('U1: 경력 칸에 내 경력', one(await u1.locator('#careers').innerText().catch(() => '')).includes('여름 음악 축제636') || (await u1.locator('#careers input').evaluateAll((is) => is.some((i) => i.value === '여름 음악 축제636'))))
    await u1.context().close()

    // ── 3. 전문가 (U3): '🎛️ 전문 정보' 칩 · 경력 이름은 '참여한 행사' ──
    const u3 = await mk(U3)
    await goProfile(u3)
    const c3 = await chips(u3)
    ok('U3(전문가 · 분야 있음): 칩 = 전문 정보 · 알림 · 글자·화면 · 비밀번호', JSON.stringify(c3) === JSON.stringify(['pro', 'push', 'display', 'pin']), JSON.stringify(c3))
    ok("U3: '🎛️ 전문 정보'", one(await chip(u3, 'pro').innerText().catch(() => '')) === '🎛️ 전문 정보')
    await chip(u3, 'pro').click()
    ok("U3: '전문 정보' → 전문 정보 칸 (#pro · 반짝)", (await waitRing(u3, '#pro')) && new URL(u3.url()).hash === '#pro')
    await u3.context().close()

    // ── 4. 움직임 줄이기 (U2): 이동·펼침은 그대로 · 반짝임 없음 ──
    const rm = await mk(U2, { reduce: true })
    await goProfile(rm)
    await chip(rm, 'pin').click()
    await rm.waitForTimeout(900)
    ok('움직임 줄이기: 비밀번호 칸으로 이동 · 펼쳐짐', new URL(rm.url()).hash === '#pin' && (await rm.locator('#pin details').first().evaluate((d) => d.open).catch(() => null)) === true && (await inView(rm, '#pin')))
    ok('움직임 줄이기: 반짝임 없음', (await rm.locator('#pin').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')) === 'none' && (await ringing(rm, '#pin')) === 0)
    await rm.context().close()

    // ── 5. 남의 정보 안 보임 ──
    const w = await mk(W)
    await goProfile(w)
    ok('W 화면에 U1 경력이 안 보임', !one(await w.locator('main').innerText().catch(() => '')).includes('여름 음악 축제636'))
    await w.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e?.message ?? e).slice(0, 200))
  } finally {
    await b.close()
    // 정리: 이 묶음이 만든 자료만 지움
    for (const u of [U1, U2, U3]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})()
