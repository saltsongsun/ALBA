// 묶음 455 (정기 개선 2026-12-01 10:36 KST)
// 기능 · 새 회사 시작 · 운영센터 '공고를 아직 안 올린 회사'(batch451): 줄 끝에 그 회사 문의 연락처로 바로 전화 (아이콘 · tel: · 연락처가 있을 때만)
//   — 운영자가 첫 공고 올리기를 바로 도와주게 · 기존 줄 글자(이름 · 확인 전 · n일 전 가입)는 그대로
// 디자인 · 가입하고 일주일이 넘은 회사는 'n일 전 가입'을 주황으로 (예전: 늘 흐린 회색) · 전화 아이콘 0.25초 톡 · 움직임 줄이기면 없음 · 360px
// node scripts/qa/batch455.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', C1 = '99999999-0000-4000-8000-000000000099'
const id = (n) => `99999999-0000-4000-8000-00000004550${n}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const daysAgo = (n) => new Date(Date.now() - n * 864e5 - 3600e3).toISOString()

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: id(1), company_name: '열흘째455', verified: false, contact_phone: '010-4550-0001', seal_image: null, created_at: daysAgo(10) })
  await rest('companies', 'POST', { ...c1, id: id(2), company_name: '사흘째455', verified: true, contact_phone: null, seal_image: null, created_at: daysAgo(3) })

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
  const row = (name) => o.locator('[data-ops-unstarted-row]', { hasText: name })
  const call = (name) => row(name).locator('[data-ops-unstarted-call]')
  const age = (name) => row(name).locator('[data-ops-unstarted-age]')

  // ── 1. 바로 전화 ──
  ok("연락처가 있으면 전화 아이콘 → tel:01045500001 · '열흘째455에 전화'", (await call('열흘째455').count()) === 1 && (await call('열흘째455').getAttribute('href')) === 'tel:01045500001' && (await call('열흘째455').getAttribute('aria-label')) === '열흘째455에 전화')
  ok('연락처가 없으면 없음', (await call('사흘째455').count()) === 0)
  const t1 = (await row('열흘째455').textContent()).replace(/\s+/g, ' ').trim()
  ok("기존 줄 글자 그대로 ('열흘째455확인 전10일 전 가입' — 아이콘은 글자 없음)", t1 === '열흘째455확인 전10일 전 가입', t1)

  // ── 2. 디자인: 일주일 넘으면 주황 ──
  const a1 = await age('열흘째455').evaluate((e) => [e.dataset.opsUnstartedAge, e.className.includes('text-amber-700')])
  const a2 = await age('사흘째455').evaluate((e) => [e.dataset.opsUnstartedAge, e.className.includes('text-amber-700'), e.className.includes('text-mute')])
  ok("10일: '10일 전 가입' 주황 · 3일: 흐린 회색 그대로", a1[0] === '10' && a1[1] === true && a2[0] === '3' && a2[1] === false && a2[2] === true, JSON.stringify([a1, a2]))
  const anim = await call('열흘째455').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
  ok('전화 아이콘 0.25초 톡', anim[0] === 'pop' && anim[1] === '0.25s', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림 · 줄 한 줄', (await noSide(o)) && (await row('열흘째455').evaluate((e) => e.getBoundingClientRect().height < 40)))
  if (SHOTS) await o.locator('[data-ops-unstarted]').screenshot({ path: `${SHOTS}/455-unstarted-call.png` }).catch(() => {})

  // ── 3. 움직임 줄이기 ──
  const rm = await page({ reducedMotion: 'reduce' })
  await rm.goto(`${D}/ops`, { waitUntil: 'networkidle' })
  const ra = await rm.locator('[data-ops-unstarted-call]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 톡 없음', ra === 'none', ra)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch455: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
