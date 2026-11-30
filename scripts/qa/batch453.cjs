// 묶음 453 (정기 개선 2026-12-01 05:36 KST)
// 기능 · 새 회사 시작 · 운영센터 '확인 기다리는 회사': 줄마다 사업자등록번호 형식 한 줄 (회사 관리 화면과 같은 검사 · batch432)
//   '✓ 번호 형식 맞음'(초록) · '번호 형식이 달라요'(빨강) · '사업자등록번호 없음'(주황)
//   · '확인'을 처음 누르면: 맞으면 예전 '한 번 더 누르면 확인' · 다르면 '번호 다름 · 한 번 더' · 없으면 '번호 없음 · 한 번 더'
//   · 두 번 누르면 그대로 확인됨 (막지는 않음) · 기존 '번호 · 대표 · n 전 가입' 줄은 그대로
// 디자인 · 형식 한 줄 0.25초 톡 · 움직임 줄이기면 없음 · 누른 버튼도 360px 안에
// node scripts/qa/batch453.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', C1 = '99999999-0000-4000-8000-000000000099'
const OK = '99999999-0000-4000-8000-000000045301', BAD = '99999999-0000-4000-8000-000000045302', NONE = '99999999-0000-4000-8000-000000045303'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const at = new Date(Date.now() - 2 * 864e5).toISOString()
  await rest('companies', 'POST', { ...c1, id: OK, company_name: '맞는번호453', ceo_name: '김맞음', business_no: '220-81-62517', verified: false, seal_image: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: BAD, company_name: '틀린번호453', ceo_name: '박틀림', business_no: '222-33-44444', verified: false, seal_image: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: NONE, company_name: '번호없음453', ceo_name: null, business_no: null, verified: false, seal_image: null, created_at: at })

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
  const check = async (name) => row(name).locator('[data-ops-bizno]').evaluate((e) => [e.dataset.opsBizno, e.textContent.trim(), e.className.match(/text-(emerald|rose|amber)-\d+/)?.[1]]).catch(() => [])

  // ── 1. 번호 형식 한 줄 ──
  const k1 = await check('맞는번호453'), k2 = await check('틀린번호453'), k3 = await check('번호없음453')
  ok("맞는 번호: '✓ 번호 형식 맞음' (초록)", JSON.stringify(k1) === JSON.stringify(['ok', '✓ 번호 형식 맞음', 'emerald']), JSON.stringify(k1))
  ok("다른 번호: '번호 형식이 달라요' (빨강)", JSON.stringify(k2) === JSON.stringify(['bad', '번호 형식이 달라요', 'rose']), JSON.stringify(k2))
  ok("번호 없음: '사업자등록번호 없음' (주황)", JSON.stringify(k3) === JSON.stringify(['none', '사업자등록번호 없음', 'amber']), JSON.stringify(k3))
  ok("기존 줄 그대로: '220-81-62517 · 대표 김맞음 · 2일 전 가입'", one(await row('맞는번호453').innerText()).includes('220-81-62517 · 대표 김맞음 · 2일 전 가입'), one(await row('맞는번호453').innerText()))
  const anim = await row('맞는번호453').locator('[data-ops-bizno]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
  ok('형식 한 줄 0.25초 톡', anim[0] === 'pop' && anim[1] === '0.25s', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림', await noSide(o))
  if (SHOTS) await o.locator('[data-ops-waiting]').screenshot({ path: `${SHOTS}/453-ops-bizno.png` }).catch(() => {})

  // ── 2. '확인' 처음 누름: 번호에 따라 다른 말 ──
  for (const [name, want] of [['맞는번호453', '한 번 더 누르면 확인'], ['틀린번호453', '번호 다름 · 한 번 더'], ['번호없음453', '번호 없음 · 한 번 더']]) {
    await row(name).getByRole('button', { name: '확인' }).click()
    await o.waitForTimeout(250)
    const t = one(await row(name).locator('button').innerText())
    ok(`${name}: 첫 누름 '${want}' · 아직 확인 안 됨`, t === want, t)
  }
  ok('누른 상태도 360px 안에 · 버튼 한 줄', (await noSide(o)) && (await row('번호없음453').locator('button').evaluate((e) => e.getBoundingClientRect().height < 40)))
  ok('아직 아무 회사도 확인 안 됨', ((await rest('companies?verified=eq.false')) ?? []).filter((c) => [OK, BAD, NONE].includes(c.id)).length === 3)
  if (SHOTS) await o.locator('[data-ops-waiting]').screenshot({ path: `${SHOTS}/453-ops-armed.png` }).catch(() => {})

  // ── 3. 두 번 누르면 그대로 확인 (막지는 않음) ──
  await o.reload({ waitUntil: 'networkidle' })
  await row('틀린번호453').getByRole('button', { name: '확인' }).click()
  await o.waitForTimeout(250)
  await row('틀린번호453').locator('button').click()
  for (let i = 0; i < 20 && !((await rest(`companies?id=eq.${BAD}`))[0].verified); i++) await o.waitForTimeout(300)
  ok('형식이 달라도 두 번 누르면 확인됨', (await rest(`companies?id=eq.${BAD}`))[0].verified === true)

  // ── 4. 움직임 줄이기 ──
  const rm = await page({ reducedMotion: 'reduce' })
  await rm.goto(`${D}/ops`, { waitUntil: 'networkidle' })
  const ra = await rm.locator('[data-ops-bizno]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 톡 없음', ra === 'none', ra)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch453: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
