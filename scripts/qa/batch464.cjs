// 묶음 464 (정기 개선 2026-12-02 10:36 KST)
// 기능 · 관리자 현장 운영 (문의 줄이기): 확정된 사람이 있는 다가오는 공고인데 집결 장소가 비어 있으면 공고 화면에 한 줄
//   '집결 장소가 아직 없어요 · 적기 →' (공고 고치기의 집결 칸으로) — 적어 두면 근무자 문의 화면·관리자 답장 제안에 바로 쓰임 (batch460·462)
//   · 집결이 있으면 · 확정된 사람이 없으면 · 끝난 공고면 없음
// 디자인 · 줄 0.25초 톡 · '적기'로 오면 집결 칸이 화면에 보이고 테두리가 진해짐 (접힌 묶음은 펼침 · 기존 HashFocus) · 움직임 줄이기면 톡 없음 · 360px
// 함께: 대시보드 '공지 안 읽음'(#announce)으로 오면 공지 칸을 화면 가운데로 (기존 HashFocus) — 위 줄이 늘어 칸이 화면 밖으로 밀리던 것 (batch261이 확인)
// node scripts/qa/batch464.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
const JX = 'cccccccc-0000-4000-8000-000000046401', JE = 'cccccccc-0000-4000-8000-000000046402'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  await rest(`jobs?id=eq.${J}`, 'PATCH', { meeting_point: null })
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, ...base } = j1
  // 확정된 사람이 없는 공고 · 끝난 공고(확정 1명)
  await rest('jobs', 'POST', { ...base, id: JX, title: '확정 없음464', start_date: day(2), end_date: day(2), meeting_point: null, applications: [] })
  await rest('jobs', 'POST', { ...base, id: JE, title: '끝난 공고464', start_date: day(-3), end_date: day(-3), status: 'closed', meeting_point: null, applications: [{ status: 'approved' }] })
  const [wa] = await rest(`applications?job_id=eq.${J}&status=eq.approved`)
  await rest('applications', 'POST', { ...wa, id: '11111111-0000-4000-8000-000000046402', job_id: JE, job: { ...base, id: JE, title: '끝난 공고464', start_date: day(-3), end_date: day(-3), status: 'closed' } })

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
  const nudge = (p) => p.locator('[data-meeting-empty]')

  // ── 1. 확정 1명 · 오늘 공고 · 집결 없음 → 한 줄 ──
  const a = await page()
  await a.goto(`${D}/admin/jobs/${J}`, { waitUntil: 'networkidle' })
  ok("'집결 장소가 아직 없어요 · 적기 →' → 공고 고치기 #meeting_point", one(await nudge(a).innerText().catch(() => '')) === '집결 장소가 아직 없어요 적기 →' && (await nudge(a).getAttribute('href')) === `/admin/jobs/${J}/edit#meeting_point`)
  const an = await nudge(a).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration, Math.round(e.getBoundingClientRect().height)]).catch(() => [])
  ok('0.25초 톡 · 한 줄 · 360px 옆으로 안 밀림', an[0] === 'pop' && an[1] === '0.25s' && an[2] < 48 && (await noSide(a)), JSON.stringify(an))
  if (SHOTS) {
    await nudge(a).scrollIntoViewIfNeeded().catch(() => {})
    await a.screenshot({ path: `${SHOTS}/464-meeting-empty.png` }).catch(() => {})
  }

  // ── 2. 누르면 집결 칸으로 · 테두리 진하게 ──
  await nudge(a).click()
  await a.waitForURL((u) => u.pathname === `/admin/jobs/${J}/edit` && u.hash === '#meeting_point', { timeout: 15000 }).catch(() => {})
  await a.waitForTimeout(1200)
  const fieldState = (p) => p.locator('#meeting_point').evaluate((e) => {
    const r = e.getBoundingClientRect()
    const ring = getComputedStyle(e).boxShadow.split(/,(?![^(]*\))/).some((s) => / 0px 0px 0px 2px/.test(s) && !/rgba\(0, 0, 0, 0\)/.test(s))
    return [e.hasAttribute('data-hash-focus'), ring, r.top >= 0 && r.bottom <= innerHeight, e.getAttribute('name')]
  }).catch(() => [])
  const st = await fieldState(a)
  ok('공고 고치기의 집결 칸이 화면에 보이고 테두리 진하게 (name은 그대로 meeting_point)', st[0] === true && st[1] === true && st[2] === true && st[3] === 'meeting_point', JSON.stringify(st))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/464-meeting-target.png` }).catch(() => {})
  // 주소로 바로 열어도 같음 · 그냥 공고 고치기로 오면 진하게 안 함
  await a.goto('about:blank')
  await a.goto(`${D}/admin/jobs/${J}/edit#meeting_point`, { waitUntil: 'networkidle' })
  await a.waitForTimeout(1200)
  const st2 = await fieldState(a)
  ok('주소로 바로 열어도 집결 칸으로 · 진하게', st2[0] === true && st2[1] === true && st2[2] === true, JSON.stringify(st2))
  await a.goto(`${D}/admin/jobs/${J}/edit`, { waitUntil: 'networkidle' })
  await a.waitForTimeout(600)
  const st3 = await fieldState(a)
  ok('그냥 공고 고치기는 예전 그대로 (맨 위 · 진하게 안 함)', st3[0] === false && st3[1] === false && (await a.evaluate(() => scrollY)) === 0, JSON.stringify(st3))

  // ── 3. 집결이 생기면 사라짐 ──
  await rest(`jobs?id=eq.${J}`, 'PATCH', { meeting_point: '08:40 촉석문 앞 운영본부 천막' })
  await a.goto(`${D}/admin/jobs/${J}`, { waitUntil: 'networkidle' })
  ok('집결 장소를 적으면 줄 없음', (await a.locator('h1').count()) === 1 && (await nudge(a).count()) === 0)

  // ── 4. 확정 없음 · 끝난 공고 → 없음 ──
  await a.goto(`${D}/admin/jobs/${JX}`, { waitUntil: 'networkidle' })
  ok('확정된 사람이 없으면 없음', (await a.locator('h1').count()) === 1 && (await nudge(a).count()) === 0)
  await a.goto(`${D}/admin/jobs/${JE}`, { waitUntil: 'networkidle' })
  ok('끝난 공고면 없음', (await a.locator('h1').count()) === 1 && (await nudge(a).count()) === 0)

  // ── 5. 움직임 줄이기 ──
  await rest(`jobs?id=eq.${J}`, 'PATCH', { meeting_point: null })
  const r = await page({ reducedMotion: 'reduce' })
  await r.goto(`${D}/admin/jobs/${J}`, { waitUntil: 'networkidle' })
  const ra = await nudge(r).evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 톡 없음 (줄은 그대로)', ra === 'none', ra)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch464: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
