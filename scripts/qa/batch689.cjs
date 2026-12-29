// 기능 · 근무자 휴대폰: 로그인·가입 번호 칸에 '+82 10-…'(자동 완성·붙여넣기)이 들어오면 010-…으로 바꿈 + 바꿨다는 한 줄
//   (서버 번호 확인 규칙은 그대로 · 화면 칸 값만) · 비상연락처 칸(onPhoneInput)도 같은 변환
// 디자인 · 서명 화면 제출 버튼 위 '남은 것 n개' 칩 (✍️ 서명 · ☑️ 동의 체크) → 끝나면 초록 ✓ · 둘 다 끝나면 '✓ 서명·동의 끝 · 제출만 남았어요'
//   처음 서명하면 동의 칸 테두리 잠깐 (0.6초) · 다시 쓰기면 '서명' 칩이 다시 남음 · 되돌리기면 다시 끝
//   움직임 줄이기: 톡 효과 없음 · 360px 옆으로 안 밀림 · 서류는 제출하지 않음 (다른 테스트가 쓰는 대기 서류 그대로)
// 정기 개선 2026-12-30 08:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const DOC = 'dddddddd-0000-4000-8000-000000000004'
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

;(async () => {
  const [w0] = await rest(`users?id=eq.${W}&select=emergency_phone`)
  const keepEm = w0?.emergency_phone ?? null
  const [d0] = await rest(`signed_docs?id=eq.${DOC}`)
  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    if (uid) {
      const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
      if (company) cks.push({ name: 'hw_company', value: company, url: D })
      await ctx.addCookies(cks)
    }
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  try {
    // ── 1. 로그인 번호 칸
    const lg = await mk(null)
    await lg.goto(`${D}/login`, { waitUntil: 'networkidle' })
    const ph = lg.locator('#phone')
    await ph.waitFor({ timeout: 15000 })
    const intl = lg.locator('[data-phone-intl]')
    ok('처음: 바꿨다는 줄 없음 · 칸 길이 20 (+82 번호가 잘리지 않게)', (await intl.count()) === 0 && (await ph.evaluate((el) => el.maxLength)) === 20)
    await ph.fill('+82 10-0000-0000')
    await intl.waitFor({ timeout: 3000 }).catch(() => {})
    ok("'+82 10-0000-0000' → '010-0000-0000'", (await ph.inputValue()) === '010-0000-0000', await ph.inputValue())
    ok('✓ 표시 · 휴대폰 번호로 인정 (data-phone-ok)', (await ph.getAttribute('data-phone-ok')) !== null && (await lg.locator('[data-phone-check]').count()) === 1)
    ok("한 줄 '✓ +82 번호를 010으로 바꿨어요'", one(await intl.innerText().catch(() => '')) === '✓ +82 번호를 010으로 바꿨어요')
    const ia = await intl.evaluate((el) => { const s = getComputedStyle(el); return [s.animationName, s.animationDuration] }).catch(() => ['?', ''])
    ok('바꾼 줄: 톡 0.2초 (pop)', ia[0] === 'pop' && ia[1] === '0.2s', ia.join(' '))
    ok('번호가 다 차면 PIN 칸으로 넘어감 (예전 그대로)', (await lg.evaluate(() => document.activeElement?.getAttribute('name'))) === 'pin')
    ok('360px: 옆으로 안 밀림', await noSide(lg))
    if (SHOTS) await lg.locator('form').first().screenshot({ path: `${SHOTS}/689-login-intl.png` }).catch(() => {})
    await ph.focus()
    await lg.keyboard.press('Backspace')
    await lg.waitForTimeout(150)
    ok('다시 고치면 바꾼 줄 사라짐', (await intl.count()) === 0)
    for (const [raw, want] of [['0082 10 0000 0000', '010-0000-0000'], ['+82 (0)10-0000-0000', '010-0000-0000'], ['+821000000000', '010-0000-0000']]) {
      await ph.fill('')
      await ph.fill(raw)
      await lg.waitForTimeout(100)
      ok(`'${raw}' → '${want}'`, (await ph.inputValue()) === want && (await intl.count()) === 1, await ph.inputValue())
    }
    await ph.fill('')
    await ph.pressSequentially('01000000000', { delay: 15 })
    await lg.waitForTimeout(100)
    ok("보통 번호 '01000000000' 입력: 예전처럼 '010-0000-0000' · 바꾼 줄 없음", (await ph.inputValue()) === '010-0000-0000' && (await intl.count()) === 0, await ph.inputValue())
    await ph.fill('')
    await ph.fill('+1 415 000 0000')
    await lg.waitForTimeout(100)
    ok('다른 나라 번호(+1)는 바꾸지 않음 (예전처럼 숫자만)', (await intl.count()) === 0 && !(await ph.inputValue()).startsWith('010'), await ph.inputValue())

    // ── 2. 가입 화면 번호 칸도 같게
    await lg.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
    const sp = lg.locator('#phone').first()
    if (await sp.count()) {
      await sp.fill('+82 10-0000-0000')
      await lg.waitForTimeout(150)
      ok("가입 화면: '+82 …' → '010-0000-0000' + 바꾼 줄", (await sp.inputValue()) === '010-0000-0000' && (await lg.locator('[data-phone-intl]').count()) === 1, await sp.inputValue())
    } else ok('가입 화면 번호 칸 찾음', false)

    // ── 3. 비상연락처 칸 (onPhoneInput)
    const wk = await mk(W)
    await wk.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
    const em = wk.locator('#emergency_phone')
    await em.waitFor({ timeout: 15000 }).catch(() => {})
    await em.fill('+82 10-0000-0000')
    await wk.waitForTimeout(150)
    ok("비상연락처: '+82 10-0000-0000' → '010-0000-0000'", (await em.inputValue()) === '010-0000-0000', await em.inputValue())
    await em.fill('')
    await em.pressSequentially('01000000000', { delay: 15 })
    ok('비상연락처 보통 입력은 예전 그대로', (await em.inputValue()) === '010-0000-0000', await em.inputValue())

    // ── 4. 서명 화면 '남은 것' 칩
    const w = await mk(W)
    await w.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
    const pad = w.locator('[data-sign-pad]')
    await pad.waitFor({ timeout: 15000 }).catch(() => {})
    const ready = w.locator('[data-sign-ready]')
    const left = () => ready.getAttribute('data-sign-ready').catch(() => '?')
    const chip = (k) => ready.locator(`[data-step="${k}"]`)
    ok("처음: '남은 것 2개' · ✍️ 서명 · ☑️ 동의 체크 (둘 다 누를 수 있는 칩)", (await left()) === '2' && one(await ready.innerText()) === '남은 것 2개 ✍️ 서명 ☑️ 동의 체크' && (await chip('sign').evaluate((el) => el.tagName)) === 'BUTTON' && (await chip('agree').evaluate((el) => el.tagName)) === 'BUTTON', one(await ready.innerText().catch(() => '')))
    const order = await w.evaluate(() => { const r = document.querySelector('[data-sign-ready]'), s = document.querySelector('#sign button[type=submit]'); return !!(r && s && r.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING) })
    ok('칩 줄은 제출 버튼 바로 위', order)
    const rb = await ready.boundingBox()
    ok('360px: 칩 한 줄 (옆으로 안 밀림)', (await noSide(w)) && rb && rb.height <= 34, rb ? `${Math.round(rb.height)}px` : '')
    await w.evaluate(() => window.scrollTo(0, 0))
    await chip('sign').click()
    await w.waitForTimeout(700)
    const pb = await pad.boundingBox()
    ok("'✍️ 서명' 누르면 서명란으로 내려감", pb && pb.y >= 0 && pb.y + pb.height <= 740 + 40, pb ? `${Math.round(pb.y)}` : '')
    const draw = async (n = 10, y = 90) => {
      const box = await w.locator('[data-sign-pad] canvas').boundingBox()
      await w.mouse.move(box.x + 30, box.y + y)
      await w.mouse.down()
      for (let i = 1; i <= n; i++) await w.mouse.move(box.x + 30 + i * 18, box.y + y + (i % 2 ? -25 : 25))
      await w.mouse.up()
    }
    await draw()
    await w.waitForTimeout(60)
    const nudge = w.locator('[data-agree-nudge]')
    ok('처음 서명하면 동의 칸에 테두리 (다음 할 일)', (await nudge.count()) === 1)
    const nb = await w.locator('[data-sign-agree]').evaluate((el) => [getComputedStyle(el).outlineStyle, getComputedStyle(el).transitionDuration])
    ok('테두리: 바깥선(자리 안 밀림) · 색 0.2초', nb[0] !== 'none' && nb[1].split(',')[0].trim() === '0.2s', nb.join(' '))
    ok("서명하면 '남은 것 1개' · 서명 칩 초록 ✓", (await left()) === '1' && (await chip('sign').getAttribute('data-done')) !== null && one(await chip('sign').innerText()) === '✓ 서명', one(await ready.innerText().catch(() => '')))
    const ca = await chip('sign').evaluate((el) => { const s = getComputedStyle(el); return [s.animationName, s.animationDuration] })
    ok('끝난 칩: 톡 0.25초 (pop)', ca[0] === 'pop' && ca[1] === '0.25s', ca.join(' '))
    await w.waitForTimeout(800)
    ok('테두리는 0.6초 뒤 사라짐', (await nudge.count()) === 0)
    await chip('agree').click()
    await w.waitForTimeout(500)
    ok("'☑️ 동의 체크' 누르면 체크 칸으로 (커서)", (await w.evaluate(() => document.activeElement?.getAttribute('name'))) === 'agree')
    if (SHOTS) await w.locator('#sign').screenshot({ path: `${SHOTS}/689-sign-1left.png` }).catch(() => {})
    await w.locator('#sign input[name=agree]').check()
    await w.waitForTimeout(100)
    ok("둘 다 끝: '✓ 서명·동의 끝 · 제출만 남았어요' (칩 대신)", (await left()) === '0' && one(await ready.innerText()) === '✓ 서명·동의 끝 · 제출만 남았어요' && (await ready.locator('[data-step]').count()) === 0)
    if (SHOTS) await w.locator('#sign').screenshot({ path: `${SHOTS}/689-sign-done.png` }).catch(() => {})
    await pad.getByRole('button', { name: '다시 쓰기' }).click()
    await w.waitForTimeout(150)
    ok("다시 쓰기: '남은 것 1개' · 서명 칩 다시 누를 수 있게 · 동의는 ✓", (await left()) === '1' && (await chip('sign').evaluate((el) => el.tagName)) === 'BUTTON' && (await chip('agree').getAttribute('data-done')) !== null, one(await ready.innerText().catch(() => '')))
    ok('다시 쓰기 뒤에는 동의 칸 테두리 없음 (이미 체크)', (await nudge.count()) === 0)
    const undo = pad.locator('[data-sign-undo]')
    if (await undo.count()) {
      await undo.click()
      await w.waitForTimeout(150)
      ok("되돌리기: 다시 '제출만 남았어요'", (await left()) === '0')
    } else ok('되돌리기 버튼 보임', false)
    await w.locator('#sign input[name=agree]').uncheck()
    await w.waitForTimeout(100)
    ok("동의 체크 풀면 '남은 것 1개' · 동의 칩 다시 누를 수 있게", (await left()) === '1' && (await chip('agree').evaluate((el) => el.tagName)) === 'BUTTON')
    ok('360px: 옆으로 안 밀림 (끝까지)', await noSide(w))

    // ── 5. 움직임 줄이기
    const r = await mk(W, { reduce: true })
    await r.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
    await r.locator('[data-sign-pad]').waitFor({ timeout: 15000 }).catch(() => {})
    await r.locator('#sign input[name=agree]').check()
    await r.waitForTimeout(100)
    const ra = await r.locator('[data-sign-ready] [data-step="agree"]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
    ok('움직임 줄이기: 끝난 칩 톡 없음', ra === 'none', ra)
    const rl = await mk(null, { reduce: true })
    await rl.goto(`${D}/login`, { waitUntil: 'networkidle' })
    await rl.locator('#phone').fill('+82 10-0000-0000')
    await rl.waitForTimeout(100)
    const rla = await rl.locator('[data-phone-intl]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
    ok('움직임 줄이기: 바꾼 줄 톡 없음 (글은 그대로)', rla === 'none' && (await rl.locator('[data-phone-intl]').count()) === 1, rla)

    // 서류는 그대로 (제출 안 함)
    const [d1] = await rest(`signed_docs?id=eq.${DOC}`)
    ok('서류 상태 그대로 (제출 안 함)', JSON.stringify(d0?.status) === JSON.stringify(d1?.status) && !d1?.signature === !d0?.signature)
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 2).join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e?.message ?? e).slice(0, 200))
  } finally {
    await b.close().catch(() => {})
    await rest(`users?id=eq.${W}`, 'PATCH', { emergency_phone: keepEm })
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})().catch((e) => {
  console.log('FAIL  crash', String(e?.message ?? e).slice(0, 200))
  process.exit(1)
})
