// 묶음 463 (정기 개선 2026-12-02 08:36 KST)
// 기능 · 관리자 현장 운영 (전문가 의뢰 지원자 고르기): 지원자 정렬에 '분야 맞는 순' — '✓ 분야 맞음'(batch458) 지원자를 맨 위로
//   · 전문가 의뢰에만 (아르바이트 공고 정렬 칩은 그대로) · 같으면 지원순 그대로 · 기본 정렬(지원순)은 그대로
// 디자인 · '분야 맞는 순'인데 맞는 사람이 없으면 '분야가 맞는 지원자가 아직 없어요 · 지원순으로 보여요' 한 줄 (0.25초 톡 · 움직임 줄이기면 없음) · 360px
// node scripts/qa/batch463.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const ex = (n) => `55555555-0000-4000-8000-00000004630${n}`
const ap = (n) => `11111111-0000-4000-8000-00000004630${n}`
const JE = 'cccccccc-0000-4000-8000-000000046301', JN = 'cccccccc-0000-4000-8000-000000046302'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const [uw] = await rest(`users?id=eq.${W}`)
  const people = [
    [1, '박진행463', 'MC·진행'],
    [2, '김음향463', '음향,조명'],
    [3, '이영상463', '영상·LED'],
  ]
  for (const [n, name, specialty] of people) await rest('users', 'POST', { ...uw, id: ex(n), name, phone: `0104630000${n}`, member_type: 'expert', specialty, photo_at: null, attendance: [], ratings: [] })
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, ...base } = j1
  const mk = (id, title, task) => ({ ...base, id, audience: 'expert', title, task, event_name: '가을 음악제463', start_date: day(3), end_date: day(3), status: 'open', applications: [{ status: 'applied' }, { status: 'applied' }, { status: 'applied' }] })
  const je = mk(JE, '야외 공연 오퍼레이터463', '음향 믹싱'), jn = mk(JN, '무대 설치463', '설치')
  await rest('jobs', 'POST', je)
  await rest('jobs', 'POST', jn)
  const lite = (n) => ({ id: ex(n), name: people[n - 1][1], phone: `0104630000${n}`, birth_date: '1990-01-01', member_type: 'expert', specialty: people[n - 1][2], photo_at: null, careers: [] })
  const app = (id, job, n, min) => {
    const { applications: _x, ...jl } = job
    return rest('applications', 'POST', { id, job_id: job.id, company_id: job.company_id, user_id: ex(n), status: 'applied', available_dates: null, position: null, message: null, held_at: null, created_at: new Date(Date.now() - min * 60e3).toISOString(), job: jl, user: lite(n) })
  }
  await app(ap(1), je, 1, 30)
  await app(ap(2), je, 2, 20)
  await app(ap(3), je, 3, 10)
  await app(ap(4), jn, 1, 30)
  await app(ap(5), jn, 2, 20)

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
  const order = (p) => p.locator('[data-app-list] [id^="app-"]').evaluateAll((els) => els.map((e) => e.id.slice(-1)))
  const chips = (p) => p.locator('[aria-label="지원자 정렬"] a, [aria-label="지원자 정렬"] button').evaluateAll((els) => els.map((e) => e.textContent.trim()))

  // ── 1. 전문가 의뢰: 정렬 칩 · 기본 순서 그대로 ──
  const a = await page()
  await a.goto(`${D}/admin/jobs/${JE}?tab=apps`, { waitUntil: 'networkidle' })
  const c1 = await chips(a)
  ok("정렬 칩에 '분야 맞는 순' (지원순 다음)", c1[0] === '지원순' && c1[1] === '분야 맞는 순', JSON.stringify(c1))
  const base0 = await order(a)
  ok('기본(지원순)은 예전 그대로 · 세 명', base0.length === 3, JSON.stringify(base0))

  // ── 2. '분야 맞는 순': 음향 전문가가 맨 위 · 나머지는 지원순 그대로 ──
  await a.goto(`${D}/admin/jobs/${JE}?tab=apps&sort=field`, { waitUntil: 'networkidle' })
  const o2 = await order(a)
  ok("음향 전문가(✓ 분야 맞음)가 맨 위 · 나머지는 원래 순서", JSON.stringify(o2) === JSON.stringify(['2', ...base0.filter((x) => x !== '2')]) && (await a.locator(`#app-${ap(2)} [data-app-field-match]`).count()) === 1, JSON.stringify([base0, o2]))
  ok('맞는 사람이 있으면 빈 줄 안내 없음', (await a.locator('[data-field-none]').count()) === 0)
  ok("'분야 맞는 순' 칩이 켜짐", (await a.locator('[aria-label="지원자 정렬"] [aria-current]').first().textContent().catch(() => '')).trim() === '분야 맞는 순')
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/463-field-sort.png` }).catch(() => {})

  // ── 3. 맞는 사람이 없는 의뢰: 한 줄 안내 ──
  await a.goto(`${D}/admin/jobs/${JN}?tab=apps&sort=field`, { waitUntil: 'networkidle' })
  const note = a.locator('[data-field-none]')
  ok("'분야가 맞는 지원자가 아직 없어요 · 지원순으로 보여요'", one(await note.innerText().catch(() => '')) === '분야가 맞는 지원자가 아직 없어요 · 지원순으로 보여요')
  const an = await note.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok('안내 0.25초 톡', an[0] === 'pop' && an[1] === '0.25s', JSON.stringify(an))

  // ── 4. 아르바이트 공고는 그대로 ──
  await a.goto(`${D}/admin/jobs/${J}?tab=apps`, { waitUntil: 'networkidle' })
  const c4 = await chips(a)
  ok("아르바이트 공고 정렬 칩에는 없음 (예전 그대로)", c4.length > 0 && !c4.includes('분야 맞는 순') && c4[0] === '지원순', JSON.stringify(c4))
  await a.goto(`${D}/admin/jobs/${J}?tab=apps&sort=field`, { waitUntil: 'networkidle' })
  ok('아르바이트 공고에 sort=field를 넣어도 안내 없음 · 지원순', (await a.locator('[data-field-none]').count()) === 0 && (await chips(a)).length > 0)

  // ── 5. 움직임 줄이기 ──
  const r = await page({ reducedMotion: 'reduce' })
  await r.goto(`${D}/admin/jobs/${JN}?tab=apps&sort=field`, { waitUntil: 'networkidle' })
  const ra = await r.locator('[data-field-none]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 톡 없음', ra === 'none', ra)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch463: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
