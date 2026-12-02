// 묶음 468 (정기 개선 2026-12-02 19:36 KST)
// 기능 · 회사별 설정과 안내 (대금 시트 연결): '연결 방법' 아래 접어 둔 ‘This app is blocked’가 뜨면 — 해결 세 가지
//   ① 계정이 여러 개면 하나만 로그인한 시크릿 창에서 다시 ② 회사 워크스페이스면 관리자가 '신뢰함' ③ 서비스 계정으로 (Apps Script 없이)
//   · 처음엔 접혀 있음 (연결 방법은 그대로) · 장부 회사의 관리자 연동 화면에만
// 디자인 · 펼치면 0.25초 올라옴 · 공통 화살표가 돌아감 · '지금 정산할 일'을 다 끝내면 체크가 그려지며 톡 (정산 탭 '모두 지급했어요'와 같은 모양)
//   · 움직임 줄이기면 바로 · 360px
// node scripts/qa/batch468.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const b = await chromium.launch()
  const errs = []
  const page = async (opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const help = (p) => p.locator('[data-ledger-blocked]')

  // ── 1. 대금 시트 연동 화면 (연결 전): 연결 방법 + 접어 둔 도움말 ──
  const a = await page()
  await a.goto(`${D}/admin/ledger`, { waitUntil: 'networkidle' })
  ok('연결 방법은 그대로 (연결 코드 복사 · 4단계)', (await a.locator('[data-ledger-howto] > ol > li').count()) === 4)
  ok("‘This app is blocked’가 뜨면 · 처음엔 접혀 있음", one(await help(a).locator('summary').innerText().catch(() => '')) === '‘This app is blocked’가 뜨면' && (await help(a).evaluate((d) => d.open).catch(() => true)) === false)

  // ── 2. 펼치면 해결 세 가지 · 0.25초 올라옴 ──
  const arrow = () => help(a).locator('summary').evaluate((e) => getComputedStyle(e, '::before').transform).catch(() => 'none')
  const rot0 = await arrow()
  await help(a).locator('summary').click()
  await a.waitForTimeout(350)
  const items = await help(a).locator('ol > li').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()))
  ok('① 계정 하나만 로그인한 시크릿 창 ② 관리자 ‘신뢰함’ ③ 서비스 계정', items.length === 3 && items[0].includes('하나만 로그인한 시크릿 창') && items[1].includes('타사 앱 액세스 관리') && items[1].includes('신뢰함') && items[2].includes('서비스 계정') && items[2].includes('편집자'), JSON.stringify(items.map((t) => t.slice(0, 24))))
  ok('서비스 계정에 넣을 환경 변수 이름 세 개', ['GOOGLE_SA_EMAIL', 'GOOGLE_SA_KEY', 'LEDGER_SHEET_ID'].every((k) => items[2]?.includes(k)))
  const an = await help(a).locator('ol').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  const rot = await arrow()
  ok('펼치면 0.25초 올라옴 · 화살표가 돌아감', an[0] === 'rise' && an[1] === '0.25s' && rot !== 'none' && rot !== rot0, JSON.stringify([an, rot0, rot]))
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await help(a).screenshot({ path: `${SHOTS}/468-ledger-blocked.png` }).catch(() => {})

  // ── 3. 정산할 일을 다 끝냈으면 체크가 그려짐 ──
  await a.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  const none = a.locator('[data-settle-none]')
  const ck = await none.locator('path.check-draw').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  const pn = await none.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok("'끝난 행사는 모두 지급했어요' · 체크가 그려지며 톡 0.25초", one(await none.innerText().catch(() => '')) === '끝난 행사는 모두 지급했어요' && ck === 'draw' && pn[0] === 'pop' && pn[1] === '0.25s', JSON.stringify([ck, pn]))

  // ── 4. 움직임 줄이기 ──
  const r = await page({ reducedMotion: 'reduce' })
  await r.goto(`${D}/admin/ledger`, { waitUntil: 'networkidle' })
  await help(r).locator('summary').click()
  const ra = await help(r).locator('ol').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  await r.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  const rn = await r.locator('[data-settle-none]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  const rd = await r.locator('[data-settle-none] path.check-draw').evaluate((e) => parseFloat(getComputedStyle(e).animationDuration) || 0).catch(() => 1)
  ok('움직임 줄이기: 바로 (도움말·체크는 그대로 보임)', ra === 'none' && rn === 'none' && rd < 0.05, JSON.stringify([ra, rn, rd]))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch468: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
