// ✏️ 정기 개선 2026-12-31 22:35 새 파일
// 기능(근무자 휴대폰 · 로그인): 비밀번호 6자리를 한 글자씩 다 치거나 붙여 넣으면 0.6초 뒤 저절로 로그인 (번호 칸이 휴대폰 번호 모양일 때만)
//   0.6초 안에 지우면 멈춤 · 버튼으로 먼저 보내면 한 번만 · 한꺼번에 채워지는 자동 입력은 저절로 안 보냄 · 서버 로그인·잠금 규칙은 그대로
// 디자인·인터랙션: '6자리를 다 쳤어요 · 바로 로그인해요' 0.2초 톡 + 0.6초 줄어드는 밑줄 (움직임 줄이기면 글자만)
//   가입 비밀번호 확인 칸: 같으면 칸 안 ✓ 초록 (쓸 수 있는 번호일 때만) · 다르면 0.25초 흔들림 + 주황 테두리 (움직임 줄이기면 색만)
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

// 가짜 번호 (seed에 없는 번호 · 단계마다 달리 해서 번호별 잠금에 안 걸리게) — 화면·로그에 찍지 않음
const ph = (n) => `0107270${String(1000 + n)}`
const PIN = '135792'
const posts = (p) => { const a = []; p.on('request', (r) => { if (r.method() === 'POST' && r.headers()['next-action']) a.push(r.url()) }); return a }

async function login(b, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: SHOTS ? 2 : 1, ...opts })
  const p = await ctx.newPage()
  const sent = posts(p)
  await p.goto(`${D}/login`, { waitUntil: 'networkidle' })
  return { ctx, p, sent }
}

;(async () => {
  const b = await chromium.launch()
  try {
    // 1) 한 글자씩 6자리 → 줄 보임 → 버튼 안 눌러도 0.6초 뒤 보내짐 (가짜 번호라 '맞지 않아요'로 돌아옴)
    {
      const { ctx, p, sent } = await login(b)
      await p.fill('#phone', ph(1))
      await p.locator('#pin').pressSequentially(PIN.slice(0, 5), { delay: 20 })
      ok('5자리까지는 줄 없음', (await p.locator('[data-pin-auto]').count()) === 0)
      await p.keyboard.type(PIN.slice(5))
      const line = p.locator('[data-pin-auto]')
      ok('6자리 치면 바로 줄 보임', await line.isVisible().catch(() => false))
      ok("글: '6자리를 다 쳤어요 · 바로 로그인해요' (role=status)", sp(await line.textContent().catch(() => '')) === '6자리를 다 쳤어요 · 바로 로그인해요' && (await line.getAttribute('role')) === 'status')
      const st = await p.evaluate(() => {
        const l = document.querySelector('[data-pin-auto]'), bar = document.querySelector('[data-pin-auto-bar]')
        const a = getComputedStyle(l), c = getComputedStyle(bar)
        return { n: a.animationName, d: a.animationDuration, bn: c.animationName, bd: c.animationDuration, dir: c.animationDirection, disp: c.display, h: l.getBoundingClientRect().height }
      })
      ok('줄 0.2초 톡 (pop)', st.n === 'pop' && st.d === '0.2s', `${st.n} ${st.d}`)
      ok('밑줄 0.6초 줄어듦 (grow reverse)', st.bn === 'grow' && st.bd === '0.6s' && st.dir === 'reverse' && st.disp !== 'none', `${st.bn} ${st.bd} ${st.dir}`)
      ok('한 줄 (높이 ≤ 26px)', st.h <= 26, String(Math.round(st.h)))
      ok('360px 옆으로 안 밀림 (줄 보일 때)', await noSide(p))
      if (SHOTS) {
        const pb = await p.locator('#pin').boundingBox()
        const lb = await line.boundingBox()
        if (pb && lb) await p.screenshot({ path: `${SHOTS}/login-auto.png`, clip: { x: 0, y: pb.y - 36, width: 360, height: lb.y + lb.height + 10 - (pb.y - 36) } })
      }
      const wrong = await p.locator('#pin[data-pin-wrong="1"]').waitFor({ timeout: 8000 }).then(() => true, () => false)
      ok('버튼 안 눌러도 저절로 보내짐 → 틀림 안내 (예전 흐름 그대로)', wrong && (await p.locator('main').innerText()).includes('맞지 않습니다'))
      ok('한 번만 보냄', sent.length === 1, String(sent.length))
      ok('보낸 뒤 줄 사라짐 · 비밀번호 칸 비움 (예전 그대로)', (await p.locator('[data-pin-auto]').count()) === 0 && (await p.locator('#pin').inputValue()) === '')
      await ctx.close()
    }

    // 2) 0.6초 안에 지우면 멈춤
    {
      const { ctx, p, sent } = await login(b)
      await p.fill('#phone', ph(2))
      await p.locator('#pin').pressSequentially(PIN, { delay: 20 })
      ok('6자리 → 줄 보임', await p.locator('[data-pin-auto]').isVisible().catch(() => false))
      await p.keyboard.press('Backspace')
      ok('지우면 줄 바로 사라짐', (await p.locator('[data-pin-auto]').count()) === 0)
      await p.waitForTimeout(1200)
      ok('지우면 안 보냄', sent.length === 0 && (await p.locator('#pin').inputValue()).length === 5, String(sent.length))
      // 다시 마지막 자리 → 다시 줄 → 버튼 바로 누름 → 한 번만 보냄
      await p.keyboard.type('2')
      ok('다시 6자리 → 줄 다시 보임', await p.locator('[data-pin-auto]').isVisible().catch(() => false))
      await p.getByRole('button', { name: '로그인' }).click()
      await p.locator('#pin[data-pin-wrong="1"]').waitFor({ timeout: 8000 }).catch(() => {})
      await p.waitForTimeout(900)
      ok('버튼을 먼저 누르면 한 번만 보냄 (두 번 안 감)', sent.length === 1, String(sent.length))
      await ctx.close()
    }

    // 3) 번호 칸이 휴대폰 번호 모양이 아니면 저절로 안 보냄 · 한꺼번에 채우면(자동 입력) 안 보냄
    {
      const { ctx, p, sent } = await login(b)
      await p.fill('#phone', '0212345')
      await p.locator('#pin').pressSequentially(PIN, { delay: 20 })
      await p.waitForTimeout(1000)
      ok('번호가 덜 찼으면 줄 없음 · 안 보냄', (await p.locator('[data-pin-auto]').count()) === 0 && sent.length === 0)
      await p.fill('#phone', ph(3))
      await p.fill('#pin', PIN)
      await p.waitForTimeout(1000)
      ok('한꺼번에 채워지면(자동 입력) 줄 없음 · 안 보냄', (await p.locator('[data-pin-auto]').count()) === 0 && sent.length === 0)
      // 붙여 넣기는 바로
      await p.fill('#pin', '')
      await p.locator('#pin').evaluate((el, v) => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, v)
        el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data: v }))
      }, PIN)
      ok('붙여 넣기 6자리 → 줄 보임', await p.locator('[data-pin-auto]').isVisible().catch(() => false))
      const wrong = await p.locator('#pin[data-pin-wrong="1"]').waitFor({ timeout: 8000 }).then(() => true, () => false)
      ok('붙여 넣기 → 저절로 보내짐 (한 번)', wrong && sent.length === 1, String(sent.length))
      await ctx.close()
    }

    // 4) 움직임 줄이기: 글자만 (톡·밑줄 없음)
    {
      const { ctx, p, sent } = await login(b, { reducedMotion: 'reduce' })
      await p.fill('#phone', ph(4))
      await p.locator('#pin').pressSequentially(PIN, { delay: 20 })
      const st = await p.evaluate(() => {
        const l = document.querySelector('[data-pin-auto]'), bar = document.querySelector('[data-pin-auto-bar]')
        return l ? { n: getComputedStyle(l).animationName, bd: bar ? getComputedStyle(bar).display : 'x' } : null
      })
      ok('움직임 줄이기: 줄은 보이고 톡 없음 · 밑줄 숨김', st && st.n === 'none' && st.bd === 'none', JSON.stringify(st))
      await p.keyboard.press('Backspace')
      await p.waitForTimeout(800)
      ok('움직임 줄이기에서도 지우면 안 보냄', sent.length === 0)
      await ctx.close()
    }

    // 5) 가입: 비밀번호 확인 칸 ✓ / 흔들림
    {
      const ctx = await b.newContext({ viewport: { width: 360, height: 760 }, deviceScaleFactor: SHOTS ? 2 : 1 })
      const p = await ctx.newPage()
      await p.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
      await p.fill('#pin', '482913')
      await p.locator('#pin2').pressSequentially('48291', { delay: 20 })
      ok('5자리까지는 ✓·흔들림 없음', (await p.locator('[data-pin2-ok]').count()) === 0 && (await p.locator('#pin2').getAttribute('data-pin2-match')) === null)
      await p.keyboard.type('3')
      await p.waitForTimeout(300)
      const okBox = await p.evaluate(() => {
        const i = document.getElementById('pin2'), m = document.querySelector('[data-pin2-ok]')
        if (!m) return null
        const a = i.getBoundingClientRect(), c = m.getBoundingClientRect()
        return { inside: c.left >= a.left && c.right <= a.right && c.top >= a.top && c.bottom <= a.bottom, color: getComputedStyle(i).borderColor, m: i.dataset.pin2Match, focus: document.activeElement === i }
      })
      ok('같으면 칸 안 오른쪽 ✓ (칸 안에 들어감)', okBox && okBox.inside && okBox.m === 'ok', JSON.stringify(okBox))
      const ref = (cls) => p.evaluate((c) => { const d = document.createElement('div'); d.className = `border ${c}`; document.body.appendChild(d); const v = getComputedStyle(d).borderTopColor; d.remove(); return v }, cls)
      const green = await ref('border-emerald-400')
      ok('치는 중(커서 있음)에도 초록 테두리', okBox && okBox.focus && okBox.color === green, `${okBox && okBox.color} / ${green}`)
      ok("예전 안내 글 그대로 ('쓸 수 있는 비밀번호예요 · 확인도 같아요')", (await p.locator('main').innerText()).includes('쓸 수 있는 비밀번호예요 · 확인도 같아요'))
      const g = await p.evaluate(() => { const a = document.getElementById('pin').getBoundingClientRect(), c = document.getElementById('pin2').getBoundingClientRect(); return { y: Math.abs(a.top - c.top) < 1, h: Math.abs(a.height - c.height) < 1, w: Math.abs(a.width - c.width) < 2 } })
      ok('두 칸 크기·줄 맞춤 그대로', g.y && g.h && g.w, JSON.stringify(g))
      ok('360px 옆으로 안 밀림', await noSide(p))
      const crop = async (name) => {
        if (!SHOTS) return
        const a = await p.locator('#pin').boundingBox()
        const hint = await p.evaluate(() => { const r = (document.getElementById('pin-hint') || document.getElementById('pin2')).getBoundingClientRect(); return r.bottom + scrollY })
        if (a) await p.screenshot({ path: `${SHOTS}/${name}.png`, clip: { x: 0, y: a.y - 30, width: 360, height: Math.max(hint, a.y + a.height) + 10 - (a.y - 30) } })
      }
      await crop('signup-ok')
      // 다르게
      await p.keyboard.press('Backspace')
      await p.keyboard.type('4')
      await p.waitForTimeout(80)
      const bad = await p.evaluate(() => { const i = document.getElementById('pin2'); const s = getComputedStyle(i); return { m: i.dataset.pin2Match, n: s.animationName, d: s.animationDuration, inv: i.getAttribute('aria-invalid'), ok: !!document.querySelector('[data-pin2-ok]'), color: s.borderColor } })
      ok('다르면 0.25초 흔들림 · aria-invalid · ✓ 없음', bad.m === 'bad' && bad.n === 'shake' && bad.d === '0.25s' && bad.inv === 'true' && !bad.ok, JSON.stringify(bad))
      ok("예전 안내 글 그대로 ('비밀번호 확인이 달라요')", (await p.locator('main').innerText()).includes('비밀번호 확인이 달라요'))
      await p.waitForTimeout(300)
      // 색 바뀜(transition)이 끝난 뒤 확인
      const amber = await ref('border-amber-400')
      const badColor = await p.evaluate(() => ({ c: getComputedStyle(document.getElementById('pin2')).borderTopColor, f: document.activeElement?.id }))
      ok('치는 중(커서 있음)에도 주황 테두리', badColor.f === 'pin2' && badColor.c === amber, `${badColor.c} / ${amber}`)
      await crop('signup-bad')
      await p.keyboard.press('Backspace')
      ok('지우는 중에는 흔들림·✓ 없음', (await p.locator('#pin2').getAttribute('data-pin2-match')) === null && (await p.locator('[data-pin2-ok]').count()) === 0)
      await p.keyboard.type('3')
      ok('다시 맞추면 ✓', await p.locator('[data-pin2-ok]').isVisible().catch(() => false))
      // 쓸 수 없는 번호면 같아도 ✓ 없음
      await p.fill('#pin', '123456')
      await p.fill('#pin2', '123456')
      await p.waitForTimeout(100)
      ok('쓸 수 없는 번호(123456)는 같아도 ✓ 없음', (await p.locator('[data-pin2-ok]').count()) === 0 && (await p.locator('#pin2').getAttribute('data-pin2-match')) === 'ok')
      await ctx.close()
      const c2 = await b.newContext({ viewport: { width: 360, height: 760 }, reducedMotion: 'reduce' })
      const q = await c2.newPage()
      await q.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
      await q.fill('#pin', '482913')
      await q.locator('#pin2').pressSequentially('482914', { delay: 20 })
      const r = await q.evaluate(() => { const i = document.getElementById('pin2'); return { m: i.dataset.pin2Match, n: getComputedStyle(i).animationName } })
      ok('움직임 줄이기: 다르면 흔들림 없이 색만', r.m === 'bad' && r.n === 'none', JSON.stringify(r))
      await c2.close()
    }
  } catch (e) {
    fails++
    console.log('FAIL  예외', String(e && e.message).slice(0, 200))
  } finally {
    await b.close()
  }
  console.log(fails ? `\n${fails} failed` : '\nall passed')
  process.exit(fails ? 1 : 0)
})()
