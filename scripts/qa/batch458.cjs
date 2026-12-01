// 묶음 458 (정기 개선 2026-12-01 17:36 KST)
// 기능 · 관리자 현장 운영 (전문가 의뢰 지원자 고르기): 지원자 카드에 지원자 전문 분야 말이 의뢰 글(제목·업무·행사 이름)에 들어 있으면 '✓ 분야 맞음'
//   · 분야가 다른 지원자 · 아르바이트 공고 지원자에게는 없음 · 기존 '🎛️ 전문가 · 음향·조명' 배지는 그대로 (분야 이름은 되풀이하지 않음)
// 기능 · 전문가 휴대폰 사용성: 지원 받는 중인 전문가 의뢰 화면 맨 위에 '내 분야 · 음향' (의뢰 홈 카드와 같은 기준 · batch457)
//   · 분야가 다르면 · 마감된 의뢰 · 아르바이트 회원이 보면 없음
// 디자인 · 두 칩 0.25초 톡 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch458.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const EX1 = '55555555-0000-4000-8000-000000045801', EX2 = '55555555-0000-4000-8000-000000045802'
const JE = 'cccccccc-0000-4000-8000-000000045801', JC = 'cccccccc-0000-4000-8000-000000045802'
const AP1 = '11111111-0000-4000-8000-000000045801', AP2 = '11111111-0000-4000-8000-000000045802'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const [uw] = await rest(`users?id=eq.${W}`)
  const exUser = (id, name, specialty, phone) => ({ ...uw, id, name, phone, member_type: 'expert', specialty, intro: null, photo_at: '2026-10-29T00:00:00Z', attendance: [], ratings: [] })
  const u1 = exUser(EX1, '김음향458', '음향,조명', '01045800001'), u2 = exUser(EX2, '박진행458', 'MC·진행', '01045800002')
  await rest('users', 'POST', u1)
  await rest('users', 'POST', u2)
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const mk = (id, title, task, status) => ({ ...j1, id, audience: 'expert', title, task, event_name: '가을 음악제458', start_date: day(3), end_date: day(3), status, applications: [{ status: 'applied' }, { status: 'applied' }], created_at: new Date().toISOString() })
  const je = mk(JE, '야외 공연 오퍼레이터458', '음향 믹싱', 'open'), jc = mk(JC, '조명 감독458', '조명 디자인', 'closed')
  await rest('jobs', 'POST', je)
  await rest('jobs', 'POST', jc)
  const { applications: _x, ...jeLite } = je
  const lite = (u) => ({ id: u.id, name: u.name, phone: u.phone, birth_date: u.birth_date, address: u.address, bank_name: null, bank_account_enc: null, account_holder: null, photo_at: u.photo_at, member_type: 'expert', specialty: u.specialty, careers: [] })
  const app = (id, u) => rest('applications', 'POST', { id, job_id: JE, company_id: j1.company_id, user_id: u.id, status: 'applied', available_dates: null, position: null, contract_received_at: null, message: null, admin_memo: null, decided_at: null, held_at: null, created_at: new Date().toISOString(), job: jeLite, user: lite(u) })
  await app(AP1, u1)
  await app(AP2, u2)

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.setItem('photo-prompt-later', '1') } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }

  // ── 1. 관리자: 전문가 의뢰 지원자 카드 ──
  const a = await page(A)
  await a.goto(`${D}/admin/jobs/${JE}?tab=apps`, { waitUntil: 'networkidle' })
  const c1 = a.locator(`#app-${AP1}`), c2 = a.locator(`#app-${AP2}`)
  ok("음향 전문가 카드: '✓ 분야 맞음' · 기존 '전문가 · 음향·조명' 배지 그대로", one(await c1.locator('[data-app-field-match]').innerText().catch(() => '')) === '✓ 분야 맞음' && one(await c1.innerText()).includes('전문가 · 음향·조명'), one(await c1.innerText().catch(() => '')).slice(0, 90))
  ok('MC 전문가 카드: 없음 (분야 다름) · 배지는 그대로', (await c2.count()) === 1 && (await c2.locator('[data-app-field-match]').count()) === 0 && one(await c2.innerText()).includes('전문가 · MC·진행'))
  const anim = await c1.locator('[data-app-field-match]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok('칩 0.25초 톡', anim[0] === 'pop' && anim[1] === '0.25s', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await c1.screenshot({ path: `${SHOTS}/458-app-field.png` }).catch(() => {})
  await a.goto(`${D}/admin/jobs/${J}?tab=apps`, { waitUntil: 'networkidle' })
  ok('아르바이트 공고 지원자 카드에는 없음 (예전 그대로)', (await a.locator('[id^="app-"]').count()) > 0 && (await a.locator('[data-app-field-match]').count()) === 0)

  // ── 2. 전문가: 의뢰 화면 ──
  const e1 = await page(EX1)
  await e1.goto(`${D}/jobs/${JE}`, { waitUntil: 'networkidle' })
  const chip = e1.locator('[data-job-myfield]')
  ok("음향 전문가: 의뢰 화면 맨 위 '내 분야 · 음향'", one(await chip.innerText().catch(() => '')) === '내 분야 · 음향')
  const an2 = await chip.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok('0.25초 톡 · 360px', an2[0] === 'pop' && an2[1] === '0.25s' && (await noSide(e1)), JSON.stringify(an2))
  if (SHOTS) await e1.screenshot({ path: `${SHOTS}/458-job-myfield.png` }).catch(() => {})
  await e1.goto(`${D}/jobs/${JC}`, { waitUntil: 'networkidle' })
  ok('마감된 조명 감독 의뢰: 분야가 맞아도 없음', (await e1.locator('h1').count()) === 1 && (await e1.locator('[data-job-myfield]').count()) === 0)
  const e2 = await page(EX2)
  await e2.goto(`${D}/jobs/${JE}`, { waitUntil: 'networkidle' })
  ok('MC 전문가: 없음', (await e2.locator('h1').count()) === 1 && (await e2.locator('[data-job-myfield]').count()) === 0)
  const w = await page(W)
  await w.goto(`${D}/jobs/${JE}`, { waitUntil: 'networkidle' })
  ok('아르바이트 회원이 보면 없음', (await w.locator('[data-job-myfield]').count()) === 0)

  // ── 3. 움직임 줄이기 ──
  const ra = await page(A, { reducedMotion: 'reduce' })
  await ra.goto(`${D}/admin/jobs/${JE}?tab=apps`, { waitUntil: 'networkidle' })
  const re = await page(EX1, { reducedMotion: 'reduce' })
  await re.goto(`${D}/jobs/${JE}`, { waitUntil: 'networkidle' })
  const x1 = await ra.locator('[data-app-field-match]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  const x2 = await re.locator('[data-job-myfield]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 두 칩 톡 없음', x1 === 'none' && x2 === 'none', JSON.stringify([x1, x2]))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch458: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
