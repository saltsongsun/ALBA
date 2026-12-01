// 묶음 457 (정기 개선 2026-12-01 15:36 KST)
// 기능 · 전문가 휴대폰 사용성 (의뢰 찾기·지원): 전문가 의뢰 홈(/pro)에서 내 전문 분야 말이 들어 있는 모집 중 의뢰를 맨 위로
//   + 카드에 '내 분야 · 음향' 칩 (제목·업무·행사 이름에서 찾음 · '영상·LED'는 둘 중 하나만 있어도) · 마감된 의뢰는 올리지 않고 칩도 없음
//   · 분야를 아직 안 고른 전문가: 목록 위 한 줄 '분야를 고르면 맞는 의뢰가 위로 · 고르기 →' (내 정보 전문가 칸) · 순서는 예전 그대로
//   · 아르바이트 공고 카드(홈)에는 칩 없음 (예전 그대로)
// 디자인 · 맞는 의뢰 카드 둘레를 연한 보라로 · 칩·안내 0.25초 톡 · 움직임 줄이기면 없음 · 360px
// node scripts/qa/batch457.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const EX1 = '55555555-0000-4000-8000-000000045701', EX2 = '55555555-0000-4000-8000-000000045702', EX3 = '55555555-0000-4000-8000-000000045703'
const jid = (n) => `cccccccc-0000-4000-8000-00000004570${n}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const [uw] = await rest(`users?id=eq.${W}`)
  const ex = (id, name, specialty, phone) => rest('users', 'POST', { ...uw, id, name, phone, member_type: 'expert', specialty, intro: null, photo_at: '2026-10-29T00:00:00Z', attendance: [], ratings: [] })
  await ex(EX1, '김음향457', '음향,조명', '01045700001')
  await ex(EX2, '박미정457', null, '01045700002')
  await ex(EX3, '이영상457', '영상·LED', '01045700003')
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const job = (n, title, task, start, status = 'open') =>
    rest('jobs', 'POST', { ...j1, id: jid(n), audience: 'expert', title, task, event_name: '가을 음악제457', start_date: start, end_date: start, status, applications: [], created_at: new Date().toISOString() })
  await job(1, 'MC 진행 전문가 모집457', '진행', day(1))
  await job(2, '야외 공연 오퍼레이터457', '음향 믹싱', day(3))
  await job(3, '무대 전광판 운영457', 'LED 전광판', day(2))
  await job(4, '조명 감독457', '조명 디자인', day(4), 'closed')

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.setItem('photo-prompt-later', '1') } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const cards = (p) => p.locator('.stagger > a[href^="/jobs/"]')
  const order = (p) => cards(p).evaluateAll((els) => els.map((e) => [e.getAttribute('href').slice(-2), e.querySelector('[data-card-myfield]')?.textContent.trim() ?? '', e.hasAttribute('data-card-mine'), e.className.includes('ring-brand-200')]))

  // 기준: 분야를 안 고른 전문가가 보는 원래 순서 (서버가 주는 순서 그대로)
  const p0 = await page(EX2)
  await p0.goto(`${D}/pro`, { waitUntil: 'networkidle' })
  const base = (await order(p0)).map((r) => r[0])
  const moved = (id) => JSON.stringify([id, ...base.filter((x) => x !== id)])

  // ── 1. 음향·조명 전문가 ──
  const p1 = await page(EX1)
  await p1.goto(`${D}/pro`, { waitUntil: 'networkidle' })
  const o1 = await order(p1)
  ok("'야외 공연 오퍼레이터'(업무: 음향 믹싱)가 맨 위 · '내 분야 · 음향' · 둘레 보라", o1[0]?.[0] === '02' && o1[0][1] === '내 분야 · 음향' && o1[0][2] && o1[0][3], JSON.stringify(o1))
  ok('나머지는 원래 순서 그대로 (그 의뢰만 위로) · 칩 없음', base.length === 4 && JSON.stringify(o1.map((r) => r[0])) === moved('02') && o1.slice(1).every((r) => !r[1] && !r[2] && !r[3]), JSON.stringify([base, o1.map((r) => r[0])]))
  ok('마감된 조명 감독 의뢰는 분야가 맞아도 위로 안 올리고 칩도 없음', o1.find((r) => r[0] === '04')?.[1] === '')
  ok('분야를 고른 전문가에게는 고르기 안내 없음', (await p1.locator('[data-pro-spec-empty]').count()) === 0)
  const anim = await p1.locator('[data-card-myfield]').first().evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
  ok('칩 0.25초 톡', anim[0] === 'pop' && anim[1] === '0.25s', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림 · 칩 한 줄', (await noSide(p1)) && (await p1.locator('[data-card-myfield]').first().evaluate((e) => e.getBoundingClientRect().height < 30)))
  if (SHOTS) await p1.screenshot({ path: `${SHOTS}/457-pro-myfield.png` }).catch(() => {})

  // ── 2. 영상·LED 전문가: 'LED'만 있어도 ──
  const p3 = await page(EX3)
  await p3.goto(`${D}/pro`, { waitUntil: 'networkidle' })
  const o3 = await order(p3)
  ok("'무대 전광판 운영'(업무: LED 전광판)이 맨 위 · '내 분야 · 영상·LED' · 음향 의뢰엔 칩 없음", JSON.stringify(o3.map((r) => r[0])) === moved('03') && o3[0][1] === '내 분야 · 영상·LED' && o3.filter((r) => r[1]).length === 1, JSON.stringify(o3))

  // ── 3. 분야를 안 고른 전문가 ──
  const p2 = await page(EX2)
  await p2.goto(`${D}/pro`, { waitUntil: 'networkidle' })
  const hint = p2.locator('[data-pro-spec-empty]')
  ok("목록 위 '분야를 고르면 맞는 의뢰가 위로 · 고르기 →' → 내 정보 전문가 칸", one(await hint.innerText().catch(() => '')) === '분야를 고르면 맞는 의뢰가 위로 고르기 →' && (await hint.getAttribute('href')) === '/me/profile#pro')
  const o2 = await order(p2)
  ok('순서는 예전 그대로 · 칩 없음', JSON.stringify(o2.map((r) => r[0])) === JSON.stringify(base) && o2.every((r) => !r[1] && !r[2]), JSON.stringify(o2))
  ok('안내 한 줄 (360px)', (await noSide(p2)) && (await hint.evaluate((e) => e.getBoundingClientRect().height < 52)))
  await hint.click()
  await p2.waitForURL((u) => u.pathname === '/me/profile', { timeout: 15000 }).catch(() => {})
  ok('누르면 내 정보 (#pro)', new URL(p2.url()).pathname === '/me/profile' && new URL(p2.url()).hash === '#pro', p2.url())

  // ── 4. 아르바이트 홈 공고 카드는 그대로 ──
  const w = await page(W)
  await w.goto(`${D}/`, { waitUntil: 'networkidle' })
  ok('아르바이트 홈 공고 카드: 칩·둘레 없음 (예전 그대로)', (await w.locator('a[href^="/jobs/"]').count()) > 0 && (await w.locator('[data-card-myfield], [data-card-mine]').count()) === 0)

  // ── 5. 움직임 줄이기 ──
  const r1 = await page(EX1, { reducedMotion: 'reduce' })
  await r1.goto(`${D}/pro`, { waitUntil: 'networkidle' })
  const r2 = await page(EX2, { reducedMotion: 'reduce' })
  await r2.goto(`${D}/pro`, { waitUntil: 'networkidle' })
  const ra = await r1.locator('[data-card-myfield]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  const rb = await r2.locator('[data-pro-spec-empty]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 칩·안내 톡 없음', ra === 'none' && rb === 'none', JSON.stringify([ra, rb]))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch457: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
