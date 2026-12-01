// 묶음 454 (정기 개선 2026-12-01 07:36 KST)
// 기능 · 새 회사 시작 · 운영센터 '확인 기다리는 회사': 사업자등록번호가 없거나 형식이 다르면 '전화해서 번호 받기' (그 회사 문의 연락처 · tel:)
//   · 번호 형식이 맞는 회사 · 연락처가 없는 회사에는 없음 · 기존 형식 한 줄(batch453)·'확인' 버튼은 그대로
// 디자인 · 전화 칩 0.25초 톡 (움직임 줄이기면 없음) · '날마다 방문' 막대 위 숫자가 0인 날은 흐리게 (방문이 생기면 진하게) · 360px
// node scripts/qa/batch454.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', C1 = '99999999-0000-4000-8000-000000000099'
const id = (n) => `99999999-0000-4000-8000-00000004540${n}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const at = new Date(Date.now() - 864e5).toISOString()
  const mk = (n, name, business_no, contact_phone) => rest('companies', 'POST', { ...c1, id: id(n), company_name: name, business_no, contact_phone, verified: false, seal_image: null, created_at: at })
  await mk(1, '맞는번호454', '220-81-62517', '01045400001')
  await mk(2, '틀린번호454', '222-33-44444', '010-4540-0002')
  await mk(3, '번호없음454', null, '01045400003')
  await mk(4, '연락처없음454', '222-33-44444', null)

  const b = await chromium.launch()
  const errs = []
  const page = async (opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const o = await page()
  await o.goto(`${D}/ops`, { waitUntil: 'networkidle' })
  const row = (name) => o.locator('[data-ops-waiting-row]', { hasText: name })
  const call = (name) => row(name).locator('[data-ops-call]')

  // ── 1. 전화해서 번호 받기 ──
  ok("형식이 다르면 '전화해서 번호 받기' → tel:01045400002 (하이픈 빼고)", (await call('틀린번호454').count()) === 1 && one(await call('틀린번호454').innerText()) === '전화해서 번호 받기' && (await call('틀린번호454').getAttribute('href')) === 'tel:01045400002')
  ok('번호가 없어도 전화 칩 (tel:01045400003)', (await call('번호없음454').getAttribute('href').catch(() => '')) === 'tel:01045400003')
  ok('번호 형식이 맞으면 없음', (await call('맞는번호454').count()) === 0)
  ok('연락처가 없으면 없음', (await call('연락처없음454').count()) === 0)
  ok("기존 형식 한 줄 · '확인' 버튼 그대로", one(await row('틀린번호454').locator('[data-ops-bizno]').innerText()) === '번호 형식이 달라요' && (await row('틀린번호454').getByRole('button', { name: '확인' }).count()) === 1)
  const anim = await call('틀린번호454').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
  ok('전화 칩 0.25초 톡', anim[0] === 'pop' && anim[1] === '0.25s', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림', await noSide(o))
  if (SHOTS) await o.locator('[data-ops-waiting]').screenshot({ path: `${SHOTS}/454-ops-call.png` }).catch(() => {})

  // ── 2. 날마다 방문: 0인 날 흐리게 ──
  const days = await o.locator('[data-ops-day]').evaluateAll((els) => els.map((e) => [e.dataset.opsDay, e.className.includes('text-mute')]))
  ok('방문이 없는 날(0)은 모두 흐림', days.length === 7 && days.every(([n, m]) => (n === '0') === m), JSON.stringify(days))
  await rest('usage_events', 'POST', { id: crypto.randomUUID(), session: 's454', role: 'worker', path: '/', kind: 'view', label: null, at: new Date().toISOString() })
  await o.reload({ waitUntil: 'networkidle' })
  const days2 = await o.locator('[data-ops-day]').evaluateAll((els) => els.map((e) => [e.dataset.opsDay, e.className.includes('text-mute')]))
  ok("방문이 생긴 날(오늘 1)은 진하게 · 나머지 0은 흐림", days2[6]?.[0] === '1' && days2[6]?.[1] === false && days2.slice(0, 6).every(([n, m]) => n !== '0' || m), JSON.stringify(days2))

  // ── 3. 움직임 줄이기 ──
  const rm = await page({ reducedMotion: 'reduce' })
  await rm.goto(`${D}/ops`, { waitUntil: 'networkidle' })
  const ra = await rm.locator('[data-ops-call]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 톡 없음', ra === 'none', ra)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch454: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
