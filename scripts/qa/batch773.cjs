// ✏️ 정기 개선 2027-01-02 21:35 새 파일
// 기능(근무자 휴대폰) · 내 정보 › 비밀번호 변경: 누르기 전 미리 확인 (현재 6자리 안 됨·새 6자리 안 됨·확인 다름은 보내지 않음 → 틀린 횟수 안 씀)
//   쉬운 번호·지금과 같은 번호는 한 줄로 알려 주되 막지 않음 (서버가 판단 · security.cjs 그대로) · 틀린 현재 비밀번호는 그 칸만 비우고 커서
//   바꾸면 세 칸 모두 비움 · 접힌 줄 '✓ 방금 바꿨어요' · 👁 세 칸 보기
// 디자인 · 확인 같으면 칸 안 ✓ (0.25초 톡) · 다르면 0.25초 흔들림 + 주황 · 틀린 현재 비밀번호 빨간 테두리 · 360px 한 줄 · 움직임 줄이기면 색만
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 4줄은 batch714와 같은 로그인 도우미
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)

const { scryptSync: pinScrypt, randomBytes: pinRand } = require('node:crypto')
const pinHash = (pin) => { const salt = pinRand(16); return `s1:${salt.toString('base64')}:${pinScrypt(pin, salt, 32).toString('base64')}` }
// 테스트용 숫자 (실제 비밀번호 아님) — 시험이 끝나면 원래 값으로 되돌림
const T_CUR = '482915'
const T_NEW = '739264'

;(async () => {
  const b = await chromium.launch()
  const failBucket = `pin-check-fail:${W}`
  await rest(`rate_events?bucket=eq.${failBucket}`, 'DELETE')
  const saved = ((await rest(`users?id=eq.${W}`)) ?? [])[0]
  ok('시험 근무자 있음', !!saved?.pin_hash)
  if (!saved?.pin_hash) { await b.close(); process.exit(1) }
  await rest(`users?id=eq.${W}`, 'PATCH', { pin_hash: pinHash(T_CUR) })

  const mk = async (opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {}
    })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(W), url: D }, { name: 'alba_roster', value: roster(W), url: D }])
    const p = await ctx.newPage()
    return { ctx, p }
  }
  const openPin = async (p) => {
    await p.goto(`${D}/me/profile`, { waitUntil: 'domcontentloaded' })
    const det = p.locator('#pin details').first()
    await det.waitFor({ timeout: 15000 })
    if (!(await det.evaluate((d) => d.open))) await det.locator('summary').first().click()
    await p.locator('[data-pin-change] input[name=current]').waitFor({ state: 'visible', timeout: 8000 })
    await p.waitForTimeout(400)
    const f = p.locator('form', { has: p.locator('[data-pin-change]') })
    return {
      f,
      cur: f.locator('input[name=current]'),
      pin: f.locator('input[name=pin]'),
      pin2: f.locator('input[name=pin2]'),
      hint: f.locator('[data-pin-change-hint]'),
      status: f.locator('[role=status]'),
      submit: f.locator('button[type=submit]'),
    }
  }
  const focusedName = (p) => p.evaluate(() => document.activeElement?.getAttribute('name') ?? '')
  const cls = (l) => l.evaluate((e) => e.className)
  const hintH = (h) => h.evaluate((e) => e.getBoundingClientRect().height)
  const noSideways = (p) => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)
  const shot = async (p, name) => {
    if (!SHOTS) return
    await p.waitForTimeout(450)
    await p.locator('#pin').screenshot({ path: `${SHOTS}/${name}.png` }).catch(() => {})
  }

  try {
    const { ctx, p } = await mk()
    const x = await openPin(p)

    // 처음: 규칙 한 줄
    ok('칸 묶음 있음 (data-pin-change)', (await p.locator('[data-pin-change]').count()) === 1)
    ok('처음 안내: 규칙 한 줄', (await x.hint.getAttribute('data-pin-change-hint')) === 'rule' && /123456은 안 돼요/.test(await x.hint.innerText()), await x.hint.innerText())
    ok('규칙 줄 360px 한 줄', (await hintH(x.hint)) <= 20, String(await hintH(x.hint)))
    ok('예전 칸 이름·자리표시 글 그대로', (await x.cur.getAttribute('placeholder')) === '현재 비밀번호' && (await x.pin.getAttribute('placeholder')) === '새 비밀번호 6자리' && (await x.pin2.getAttribute('placeholder')) === '새 비밀번호 확인')
    ok('세 칸 모두 required · 6자리', (await Promise.all([x.cur, x.pin, x.pin2].map((l) => l.evaluate((e) => e.required && e.maxLength === 6)))).every(Boolean))

    // 쓰는 중: 자리 수 → 쉬운 번호
    await x.pin.click()
    await x.pin.pressSequentially('1234')
    ok('새 비밀번호 4자리: 자리 수 안내', (await x.hint.getAttribute('data-pin-change-hint')) === 'count' && /지금 4자리/.test(await x.hint.innerText()), await x.hint.innerText())
    await x.pin.pressSequentially('56')
    ok('6자리 다 쓰면 확인 칸으로 커서', (await focusedName(p)) === 'pin2')
    ok('123456: 쉬운 번호 한 줄 (주황)', (await x.hint.getAttribute('data-pin-change-hint')) === 'warn' && /연속/.test(await x.hint.innerText()), await x.hint.innerText())
    ok('쉬운 번호면 새 비밀번호 칸 주황 테두리', /border-amber-400/.test(await cls(x.pin)))
    ok('쉬운 번호 줄 360px 한 줄', (await hintH(x.hint)) <= 20, String(await hintH(x.hint)))

    // 좋은 번호 + 다른 확인
    await x.pin.fill('')
    await x.pin.pressSequentially(T_NEW)
    ok('좋은 번호: 확인 칸에 한 번 더', (await x.hint.getAttribute('data-pin-change-hint')) === 'ok' && /확인 칸에 한 번 더/.test(await x.hint.innerText()), await x.hint.innerText())
    await x.pin2.pressSequentially('739265')
    ok('확인이 다르면 data-pin-change-match=bad', (await x.pin2.getAttribute('data-pin-change-match')) === 'bad')
    ok('확인이 다르면 aria-invalid', (await x.pin2.getAttribute('aria-invalid')) === 'true')
    ok('확인이 다르면 흔들림 + 주황', /animate-shake/.test(await cls(x.pin2)) && /border-amber-400/.test(await cls(x.pin2)))
    const dur = await x.pin2.evaluate((e) => getComputedStyle(e).animationDuration)
    ok('흔들림 0.25초', dur === '0.25s', dur)
    ok('확인 다름 한 줄', /확인이 달라요/.test(await x.hint.innerText()) && (await hintH(x.hint)) <= 20, await x.hint.innerText())
    await shot(p, '773-mismatch')

    // 보내기 막음: 확인 다름
    await x.cur.fill(T_CUR)
    await x.pin2.click()
    await x.submit.click()
    await p.waitForTimeout(900)
    ok('확인 다르면 보내지 않음 (서버 글 없음)', (await x.status.count()) === 0)
    ok('막은 안내 data=stop', (await x.hint.getAttribute('data-pin-change-hint')) === 'stop')
    ok('막으면 확인 칸으로 커서', (await focusedName(p)) === 'pin2')

    // 확인 같게 → ✓
    await x.pin2.fill('')
    await x.pin2.pressSequentially(T_NEW)
    ok('확인 같으면 칸 안 ✓', await x.f.locator('[data-pin-change-ok]').isVisible())
    ok('확인 같으면 초록 테두리 + match=ok', /border-emerald-400/.test(await cls(x.pin2)) && (await x.pin2.getAttribute('data-pin-change-match')) === 'ok')
    ok('안내: 확인도 같아요', /확인도 같아요/.test(await x.hint.innerText()), await x.hint.innerText())
    const popDur = await x.f.locator('[data-pin-change-ok] span').evaluate((e) => getComputedStyle(e).animationDuration)
    ok('✓ 톡 0.25초', popDur === '0.25s', popDur)
    await shot(p, '773-match')

    // 👁 세 칸 보기·숨기기
    const rev = x.f.locator('[data-pin-change-reveal]')
    await rev.click()
    const types1 = await Promise.all([x.cur, x.pin, x.pin2].map((l) => l.getAttribute('type')))
    ok('👁 누르면 세 칸 모두 보임', types1.every((t) => t === 'text') && (await rev.getAttribute('aria-pressed')) === 'true', types1.join(','))
    await rev.click()
    const types2 = await Promise.all([x.cur, x.pin, x.pin2].map((l) => l.getAttribute('type')))
    ok('한 번 더 누르면 다시 숨김', types2.every((t) => t === 'password') && (await rev.getAttribute('aria-pressed')) === 'false', types2.join(','))

    // 현재 비밀번호 3자리 → 막음
    await x.cur.fill('')
    await x.cur.pressSequentially('123')
    await x.submit.click()
    await p.waitForTimeout(900)
    ok('현재 3자리면 보내지 않음', (await x.status.count()) === 0)
    ok('안내: 현재 비밀번호는 6자리예요 · 지금 3자리', /현재 비밀번호는 6자리예요 · 지금 3자리/.test(await x.hint.innerText()), await x.hint.innerText())
    ok('현재 칸으로 커서 + 주황', (await focusedName(p)) === 'current' && /border-amber-400/.test(await cls(x.cur)))
    ok('막은 안내 360px 한 줄', (await hintH(x.hint)) <= 20, String(await hintH(x.hint)))
    const fails0 = ((await rest(`rate_events?bucket=eq.${failBucket}`)) ?? []).length
    ok('덜 쓴 채 눌러도 틀린 횟수 안 셈', fails0 === 0, String(fails0))
    ok('360px 옆으로 넘침 없음', await noSideways(p))
    await shot(p, '773-short')

    // 틀린 현재 비밀번호 (6자리) → 서버 거절 → 그 칸만 비움
    await x.cur.fill('')
    await x.cur.pressSequentially('000999')
    await x.submit.click()
    await x.status.first().waitFor({ timeout: 10000 }).catch(() => {})
    ok('틀린 현재 비밀번호: 서버 글 그대로', /현재 비밀번호가 맞지 않습니다/.test((await x.status.first().textContent().catch(() => '')) ?? ''))
    await p.waitForTimeout(300)
    ok('현재 칸만 비움 · 새 칸은 그대로', (await x.cur.inputValue()) === '' && (await x.pin.inputValue()) === T_NEW && (await x.pin2.inputValue()) === T_NEW)
    ok('현재 칸 커서 + 빨간 테두리 + data-cur-bad', (await focusedName(p)) === 'current' && /border-rose-400/.test(await cls(x.cur)) && (await x.cur.getAttribute('data-cur-bad')) !== null)
    ok('현재 칸 aria-invalid', (await x.cur.getAttribute('aria-invalid')) === 'true')
    const shakeCur = await x.cur.evaluate((e) => e.classList.contains('animate-shake') && getComputedStyle(e).animationDuration)
    ok('현재 칸 0.25초 흔들림', shakeCur === '0.25s', String(shakeCur))
    await shot(p, '773-wrong')
    await x.cur.pressSequentially('4')
    await p.waitForTimeout(150)
    ok('다시 쓰기 시작하면 빨간 테두리 없어짐', (await x.cur.getAttribute('data-cur-bad')) === null && !/border-rose-400/.test(await cls(x.cur)))

    // 바꾸기 성공 → 세 칸 비움 · 접힌 줄 '✓ 방금 바꿨어요'
    await x.cur.fill('')
    await x.cur.pressSequentially(T_CUR)
    await x.submit.click()
    await p.waitForFunction(() => /비밀번호를 바꿨어요/.test(document.querySelector('[data-pin-change]')?.closest('form')?.querySelector('[role=status]')?.textContent ?? ''), null, { timeout: 10000 }).catch(() => {})
    ok('바꾸기 성공 글', /비밀번호를 바꿨어요/.test((await x.status.first().textContent().catch(() => '')) ?? ''))
    await p.waitForTimeout(300)
    const vals = await Promise.all([x.cur, x.pin, x.pin2].map((l) => l.inputValue()))
    ok('바꾸면 세 칸 모두 비움', vals.every((v) => v === ''), vals.map((v) => v.length).join(','))
    ok('안내 줄은 다시 규칙', (await x.hint.getAttribute('data-pin-change-hint')) === 'rule')
    await p.locator('#pin details summary').first().click()
    await p.waitForTimeout(450)
    const changed = p.locator('#pin [data-pin-changed]')
    ok('접힌 줄 ✓ 방금 바꿨어요', (await changed.count()) === 1 && (await changed.isVisible()) && /✓ 방금 바꿨어요/.test(await changed.innerText()))
    const chDur = await changed.evaluate((e) => getComputedStyle(e).animationDuration)
    ok('접힌 줄 톡 0.25초', chDur === '0.25s', chDur)
    await shot(p, '773-done')
    await p.locator('#pin details summary').first().click()
    await p.waitForTimeout(450)

    // 쉬운 번호는 막지 않고 서버가 거절 → 새 칸 두 개만 비우고 첫 칸으로
    await x.cur.fill(T_NEW)
    await x.pin.fill('123456')
    await x.pin2.fill('123456')
    await x.submit.click()
    await p.waitForFunction(() => /연속된 숫자/.test(document.querySelector('[data-pin-change]')?.closest('form')?.querySelector('[role=status]')?.textContent ?? ''), null, { timeout: 10000 }).catch(() => {})
    ok('쉬운 번호는 서버가 거절 (예전 글 그대로)', /연속된 숫자/.test((await x.status.first().textContent().catch(() => '')) ?? ''))
    await p.waitForTimeout(300)
    ok('새 칸 두 개만 비우고 현재는 그대로', (await x.pin.inputValue()) === '' && (await x.pin2.inputValue()) === '' && (await x.cur.inputValue()) === T_NEW)
    ok('새 비밀번호 칸으로 커서', (await focusedName(p)) === 'pin')
    ok('360px 옆으로 넘침 없음 (끝)', await noSideways(p))
    await ctx.close()

    // 움직임 줄이기: 흔들림·톡 없이 색만
    // (위에서 비밀번호를 바꿔 세션 버전이 올라갔으니, 새 창 로그인이 되도록 처음 값으로 되돌려요)
    await rest(`users?id=eq.${W}`, 'PATCH', { session_version: saved.session_version })
    const r = await mk({ reducedMotion: 'reduce' })
    const y = await openPin(r.p)
    await y.pin.fill(T_NEW)
    await y.pin2.fill('739265')
    await r.p.waitForTimeout(100)
    const rm = await y.pin2.evaluate((e) => { const s = getComputedStyle(e); return { name: s.animationName, dur: s.animationDuration, cls: e.className } })
    ok('움직임 줄이기: 흔들림 없음 · 주황 테두리는 그대로', (rm.name === 'none' || parseFloat(rm.dur) < 0.02) && /border-amber-400/.test(rm.cls), `${rm.name} ${rm.dur}`)
    await r.ctx.close()
  } finally {
    await rest(`users?id=eq.${W}`, 'PATCH', { pin_hash: saved.pin_hash, session_version: saved.session_version })
    await rest(`rate_events?bucket=eq.${failBucket}`, 'DELETE')
    await b.close()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
