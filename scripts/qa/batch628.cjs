// 묶음 628 (정기 개선 2026-12-23 11:35): 관리자 지원자 탭 '역할 바꾼 사람' 표시 + 역할 칩 확정 비율 채움·합계
// 관리자 지원자 탭 (360px · 1280px)
//   - 역할 제안을 받아 이 역할로 옮겨 온 사람 카드에 '🔁 ‘설치’에서 옮겨 옴 · 오늘 HH:MM' (누르면 예전 역할 공고 지원자 탭)
//   - 이 역할에서 다른 역할로 옮긴 사람 한 줄 '🔁 다른 역할로 옮긴 사람 n명 · 이름 → 운영' (누르면 그 공고의 그 사람 카드 · 도착 표시)
//   - 회사 확인: 다른 회사 이름으로 적힌 글 · 관리자가 쓴 글 · 다른 회사 공고 글은 안 셈 / 다시 돌아간 사람 · 취소된 지원서는 안 셈
//   - 다른 회사 대표는 이 지원자 탭을 못 봄
// 역할 칩: 확정 비율만큼 바탕이 차오름 (다 차면 초록 · 0.25초) + 제목 줄 '· 확정 n/m명' (모두 차면 초록 ✓) · 움직임 줄이기면 바로
// node scripts/qa/batch628.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6280000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const [P1, P2, P3, P4, P5, P6, P7] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('bbbbbbbb', n))
const [JS, JO, JP, JX] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
const EVENT = '겨울 축제628'
const TAKE = '✅ 역할 바꿈'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const role = (r) => [{ label: '역할', value: r }]
const ago = (m) => new Date(Date.now() - m * 60e3).toISOString()
// 한국 시각 자정 바로 뒤에 돌리면 n분 전 글은 '어제' — 그날 기준으로 기대값을 고름
const kd = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10)
const dayWord = (m) => (kd(Date.now() - m * 60e3) === kd(Date.now()) ? '오늘' : '어제')

;(async () => {
  const T3 = kday(3)
  const at = new Date(Date.now() - 20 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [JS, JO, JP, JX]
  const users = [P1, P2, P3, P4, P5, P6, P7]
  const apps = {}

  // ── 준비: 보통 관리자 N (C1) · 다른 회사 대표 O (C3) · 근무자 7명
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사628', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자628', phone: '01062800001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표628', phone: '01062800002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  const names = { [P1]: '옮긴이628가', [P2]: '그대로628나', [P3]: '돌아감628다', [P4]: '취소됨628라', [P5]: '가짜글628마', [P6]: '남의공고628바', [P7]: '운영확정628사' }
  let pn = 10
  for (const u of users)
    await rest('users', 'POST', { ...ub, id: u, name: names[u], phone: `010628000${pn++}`, nickname: null, photo_at: '2026-10-01T00:00:00Z', bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const coName = { [C1]: c1.company_name, [C3]: '남의회사628' }
  const mkJob = (jid, co, o) =>
    rest('jobs', 'POST', {
      ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, created_by: co === C3 ? O : N, event_name: EVENT, title: `${EVENT} 스태프`,
      status: 'open', pay_type: 'hourly', daily_wage: null, hourly_wage: 11000, hidden_fields: [], required_docs: [], auto_approve: false,
      applications: [], attendance: [], created_at: at, gps_required: false, audience: 'worker', start_date: T3, end_date: T3, ...o,
    })
  // 같은 행사(C1 · 사흘 뒤): 설치 2명 · 운영 1명 · 주차 3명 / 다른 회사 같은 이름 행사의 조명
  await mkJob(JS, C1, { conditions: role('설치'), start_time: '08:00:00', end_time: '12:00:00', headcount: 2 })
  await mkJob(JO, C1, { conditions: role('운영'), start_time: '12:00:00', end_time: '20:00:00', hourly_wage: 12000, headcount: 1 })
  await mkJob(JP, C1, { conditions: role('주차'), start_time: '07:00:00', end_time: '10:00:00', headcount: 3 })
  await mkJob(JX, C3, { title: `${EVENT} 조명팀`, conditions: role('조명'), start_time: '12:00:00', end_time: '20:00:00', headcount: 2 })
  const full = {}
  for (const j of jobs) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  const uRow = {}
  for (const u of users) { const { attendance: _x, ratings: _y, ...r } = (await rest(`users?id=eq.${u}`))[0]; uRow[u] = r }
  let an = 0
  const mkApp = async (uid, job, status) => {
    const aid = id('eeeeeeee', ++an)
    apps[uid] = aid
    await rest('applications', 'POST', { id: aid, company_id: full[job].company_id, job_id: job, user_id: uid, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: status === 'approved' ? at : null, created_at: at, job: full[job], user: uRow[uid] })
  }
  // P1: 설치 → 운영으로 옮김 (지금 운영 · 대기) / P2: 설치 확정 그대로 / P3: 설치 → 운영 → 다시 설치 (지금 설치 · 대기)
  // P4: 설치 → 운영으로 옮긴 뒤 취소 / P5: 운영 지원 + 다른 회사 이름으로 적힌 '역할 바꿈' 글 + 관리자가 쓴 '역할 바꿈' 글
  // P6: 다른 회사 조명 공고로 옮긴 글 (다른 회사) / P7: 운영 확정 (칩 채움용)
  await mkApp(P1, JO, 'applied')
  await mkApp(P2, JS, 'approved')
  await mkApp(P3, JS, 'applied')
  await mkApp(P4, JO, 'cancelled')
  await mkApp(P5, JO, 'applied')
  await mkApp(P6, JX, 'applied')
  await mkApp(P7, JO, 'approved')
  let mn = 0
  const msg = (uid, job, body, created_at, o = {}) =>
    rest('messages', 'POST', { id: 6280000 + ++mn, thread_user_id: uid, sender_id: uid, from_admin: false, company_id: full[job].company_id, job_id: job, body, read_at: null, created_at, ...o })
  const take = (a, b) => `${TAKE}\n‘${a}’ → ‘${b}’ 역할로 바꿨어요.`
  await msg(P1, JO, take('설치', '운영'), ago(30))
  await msg(P3, JO, take('설치', '운영'), ago(120))
  await msg(P3, JS, take('운영', '설치'), ago(60))
  await msg(P4, JO, take('설치', '운영'), ago(90))
  await msg(P5, JO, take('설치', '운영'), ago(20))
  await rest(`messages?id=eq.${6280000 + mn}`, 'PATCH', { company_id: C3 }) // 가짜 DB는 넣을 때 공고 회사로 바꿔서 → 다른 회사 이름으로 다시 씀
  await msg(P5, JO, take('주차', '운영'), ago(10), { from_admin: true, sender_id: N })
  await msg(P6, JX, take('설치', '조명'), ago(15))

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion, width = 360, height = 740 } = {}) => {
    const ctx = await b.newContext({ ...(width < 800 ? devices['Galaxy S9+'] : {}), viewport: { width, height }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = (p, name) => (SHOTS ? p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false }).catch(() => {}) : null)
  const anim = (loc) => loc.first().evaluate((e) => getComputedStyle(e).animationName + ' ' + getComputedStyle(e).animationDuration).catch(() => '?')
  const rgbOf = (loc, prop = 'backgroundColor') => loc.first().evaluate((e, pr) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = getComputedStyle(e)[pr]; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]}, ${d[1]}, ${d[2]})` }, prop).catch(() => '') // lab()·oklch() → rgb
  const bg = (loc) => rgbOf(loc)
  const isGreen = (c) => { const m = (c.match(/\d+(\.\d+)?/g) ?? []).map(Number); return m.length >= 3 && m[1] > m[0] && m[1] > m[2] }
  const isBlue = (c) => { const m = (c.match(/\d+(\.\d+)?/g) ?? []).map(Number); return m.length >= 3 && m[2] > m[0] && m[2] >= m[1] }

  try {
    // ── 1. 운영 공고 지원자 탭 (360px): P1 카드에 '‘설치’에서 옮겨 옴 · 오늘'
    const ad = await mk(N)
    await ad.goto(`${D}/admin/jobs/${JO}?tab=apps`, { waitUntil: 'networkidle' })
    const inP1 = ad.locator(`#app-${apps[P1]} [data-role-moved-in]`)
    const inTxt = one(await inP1.innerText().catch(() => ''))
    ok("운영 탭: 옮겨 온 P1 카드에 '🔁 ‘설치’에서 옮겨 옴 · 오늘 HH:MM'", (await inP1.getAttribute('data-role-moved-in').catch(() => '')) === '설치' && new RegExp('^🔁 ‘설치’에서 옮겨 옴 · ' + dayWord(30) + ' \\d{2}:\\d{2}$').test(inTxt), inTxt)
    ok('운영 탭: 칩을 누르면 설치 공고 지원자 탭', (await inP1.getAttribute('href').catch(() => '')) === `/admin/jobs/${JS}?tab=apps`, await inP1.getAttribute('href').catch(() => ''))
    const ia = await anim(inP1)
    ok('운영 탭: 칩이 톡 (0.25초)', /^pop 0\.25s$/.test(ia), ia)
    ok('운영 탭: 다른 회사 이름 글 · 관리자가 쓴 글은 안 셈 (P5 칩 없음)', (await ad.locator(`#app-${apps[P5]}`).count()) === 1 && (await ad.locator(`#app-${apps[P5]} [data-role-moved-in]`).count()) === 0)
    ok('운영 탭: 확정된 P7 (옮긴 적 없음) 칩 없음', (await ad.locator(`#app-${apps[P7]} [data-role-moved-in]`).count()) === 0)
    ok('운영 탭: 취소된 P4 카드엔 칩 없음', (await ad.locator(`#app-${apps[P4]} [data-role-moved-in]`).count()) === 0)
    // 운영에서 다른 역할로 옮긴 사람: P3 (운영 → 설치 · 지금 설치 대기)
    const outO = ad.locator('[data-role-moved-out]')
    ok("운영 탭: '다른 역할로 옮긴 사람 1명' (다시 설치로 간 P3)", (await outO.getAttribute('data-role-moved-out').catch(() => '')) === '1' && one(await outO.innerText().catch(() => '')).includes('다른 역할로 옮긴 사람 1명'), one(await outO.innerText().catch(() => '')))
    const toO = outO.locator('[data-role-moved-to]')
    ok("운영 탭: '돌아감628다 → 설치'", (await toO.getAttribute('data-role-moved-to').catch(() => '')) === '설치' && one(await toO.innerText().catch(() => '')) === '돌아감628다 → 설치', one(await toO.innerText().catch(() => '')))
    ok('360px 옆으로 안 밀림 (운영 지원자 탭)', await noSide(ad))
    await inP1.scrollIntoViewIfNeeded().catch(() => {})
    await ad.waitForTimeout(350)
    await shot(ad, '628-1-in')

    // ── 2. 설치 공고 지원자 탭: '다른 역할로 옮긴 사람 1명 · 옮긴이628가 → 운영' (돌아간 P3 · 취소한 P4 · 다른 회사 P6 안 셈)
    await ad.goto(`${D}/admin/jobs/${JS}?tab=apps`, { waitUntil: 'networkidle' })
    const outS = ad.locator('[data-role-moved-out]')
    const oTxt = one(await outS.innerText().catch(() => ''))
    ok("설치 탭: '🔁 다른 역할로 옮긴 사람 1명'", (await outS.getAttribute('data-role-moved-out').catch(() => '')) === '1' && oTxt.startsWith('🔁 다른 역할로 옮긴 사람 1명'), oTxt)
    const toS = outS.locator('[data-role-moved-to]')
    ok("설치 탭: '옮긴이628가 → 운영' (돌아간 사람 · 취소한 사람 · 다른 회사 공고 글 없음)", (await toS.count()) === 1 && (await toS.getAttribute('data-role-moved-to').catch(() => '')) === '운영' && one(await toS.innerText().catch(() => '')) === '옮긴이628가 → 운영', one(await toS.innerText().catch(() => '')))
    ok('설치 탭: 이름을 누르면 운영 공고의 그 사람 카드', (await toS.getAttribute('href').catch(() => '')) === `/admin/jobs/${JO}?tab=apps#app-${apps[P1]}`, await toS.getAttribute('href').catch(() => ''))
    const oa = await anim(outS)
    ok('설치 탭: 줄이 올라옴 (0.25초)', /^rise 0\.25s$/.test(oa), oa)
    // P3은 운영에서 다시 설치로 옮겨 옴
    const inP3 = ad.locator(`#app-${apps[P3]} [data-role-moved-in]`)
    ok("설치 탭: 다시 돌아온 P3 카드에 '‘운영’에서 옮겨 옴'", (await inP3.getAttribute('data-role-moved-in').catch(() => '')) === '운영' && (await inP3.getAttribute('href').catch(() => '')) === `/admin/jobs/${JO}?tab=apps`, one(await inP3.innerText().catch(() => '')))
    ok('설치 탭: 확정된 P2 (옮긴 적 없음) 칩 없음', (await ad.locator(`#app-${apps[P2]} [data-role-moved-in]`).count()) === 0)
    ok('360px 옆으로 안 밀림 (설치 지원자 탭)', await noSide(ad))
    await outS.scrollIntoViewIfNeeded().catch(() => {})
    await ad.waitForTimeout(400)
    await shot(ad, '628-2-out')

    // ── 3. 역할 칩: 확정 비율 채움 + 합계 (설치 1/2 · 운영 1/1 · 주차 0/3 → 2/6)
    await ad.evaluate(() => scrollTo(0, 0))
    const fillS = ad.locator('[data-role-chip="설치"] [data-role-fill]')
    const fillO = ad.locator('[data-role-chip="운영"] [data-role-fill]')
    ok('역할 칩: 설치 50% · 운영 100% · 주차 채움 없음', (await fillS.getAttribute('data-role-fill').catch(() => '')) === '50' && (await fillO.getAttribute('data-role-fill').catch(() => '')) === '100' && (await ad.locator('[data-role-chip="주차"] [data-role-fill]').count()) === 0)
    const wS = await fillS.evaluate((e) => Math.round((e.getBoundingClientRect().width / e.parentElement.getBoundingClientRect().width) * 100)).catch(() => -1)
    ok('역할 칩: 설치 채움 폭이 칩의 절반쯤', wS >= 45 && wS <= 55, String(wS))
    const cO = await bg(fillO)
    ok('역할 칩: 다 찬 운영 칩은 초록 바탕', isGreen(cO), cO)
    const cP = await bg(ad.locator('[data-role-chip="운영"]'))
    ok('역할 칩: 채움 아래 칩 글자 그대로 보임 (칩 안쪽에 깔림)', await ad.locator('[data-role-chip="운영"] b').first().evaluate((e) => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t && (t === e || e.contains(t)) }).catch(() => false), cP)
    const fa = await anim(fillO)
    ok('역할 칩: 채움이 왼쪽부터 차오름 (0.25초)', /^grow 0\.25s$/.test(fa), fa)
    const tot = ad.locator('[data-role-total]')
    ok("역할 칩 제목 줄: '· 확정 2/6명' (모자라면 초록 아님)", (await tot.getAttribute('data-role-total').catch(() => '')) === '2/6' && one(await tot.innerText().catch(() => '')) === '· 확정 2/6명' && !((await tot.getAttribute('class').catch(() => '')) ?? '').includes('emerald'), one(await tot.innerText().catch(() => '')))
    const head = ad.locator('[data-role-strip] > p').first()
    ok('역할 칩 제목 줄: 예전 글 그대로 (이 행사 역할 3개 · 역할마다 …)', one(await head.innerText().catch(() => '')).startsWith('이 행사 역할 3개 · 역할마다 시간·급여·인원이 따로예요'), one(await head.innerText().catch(() => '')))
    ok('360px 옆으로 안 밀림 (역할 칩)', await noSide(ad))
    await ad.locator('[data-role-strip]').scrollIntoViewIfNeeded().catch(() => {})
    await ad.waitForTimeout(500)
    await shot(ad, '628-3-strip')

    // ── 4. '옮긴이628가 → 운영' 누르면 운영 공고의 P1 카드로 (도착 표시)
    await toS.scrollIntoViewIfNeeded().catch(() => {})
    await toS.click()
    await ad.waitForURL(`**/admin/jobs/${JO}?tab=apps#app-${apps[P1]}`, { timeout: 15000 }).catch(() => {})
    const land = await ad.locator(`#app-${apps[P1]}[data-hash-focus]`).waitFor({ state: 'attached', timeout: 8000 }).then(() => true).catch(() => false)
    ok('이름을 누르면 운영 공고 P1 카드에 도착 (표시됨)', ad.url().includes(`/admin/jobs/${JO}`) && land, ad.url())
    await ad.waitForTimeout(400)
    await shot(ad, '628-4-land')
    await ad.context().close()

    // ── 5. 넓은 화면(1280px) 표: 운영 탭 P1 줄에도 '옮겨 옴' 칩
    const wd = await mk(N, { width: 1280, height: 900 })
    await wd.goto(`${D}/admin/jobs/${JO}?tab=apps`, { waitUntil: 'networkidle' })
    const row1 = wd.locator('table tr', { hasText: '옮긴이628가' })
    const wchip = row1.locator('[data-role-moved-in]')
    ok("넓은 화면 표: P1 줄에 '‘설치’에서 옮겨 옴' 칩", (await wchip.getAttribute('data-role-moved-in').catch(() => '')) === '설치' && (await wchip.isVisible().catch(() => false)), one(await wchip.innerText().catch(() => '')))
    ok('넓은 화면 표: P5 · P7 줄엔 칩 없음', (await wd.locator('table tr', { hasText: '가짜글628마' }).locator('[data-role-moved-in]').count()) === 0 && (await wd.locator('table tr', { hasText: '운영확정628사' }).locator('[data-role-moved-in]').count()) === 0)
    await wchip.scrollIntoViewIfNeeded().catch(() => {})
    await wd.waitForTimeout(300)
    await shot(wd, '628-5-wide')
    await wd.context().close()

    // ── 6. 움직임 줄이기: 칩 · 줄 · 채움 움직임 없음 (채움 폭은 그대로)
    const rm = await mk(N, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/admin/jobs/${JS}?tab=apps`, { waitUntil: 'networkidle' })
    const still = (a) => a.startsWith('none') || /\b0s\b|0\.0+1s/.test(a)
    const r1 = await anim(rm.locator('[data-role-moved-out]'))
    const r2 = await anim(rm.locator(`#app-${apps[P3]} [data-role-moved-in]`))
    const r3 = await anim(rm.locator('[data-role-chip="운영"] [data-role-fill]'))
    ok('움직임 줄이기: 옮긴 사람 줄 · 옮겨 옴 칩 · 채움 움직임 없음', still(r1) && still(r2) && still(r3), [r1, r2, r3].join(' | '))
    const w2 = await rm.locator('[data-role-chip="설치"] [data-role-fill]').evaluate((e) => Math.round((e.getBoundingClientRect().width / e.parentElement.getBoundingClientRect().width) * 100)).catch(() => -1)
    ok('움직임 줄이기: 채움 폭은 바로 그대로 (절반쯤)', w2 >= 45 && w2 <= 55, String(w2))
    await rm.context().close()

    // ── 7. 다른 회사 대표는 이 지원자 탭을 못 봄
    const ot = await mk(O)
    for (const j of [JS, JO]) {
      await ot.goto(`${D}/admin/jobs/${j}?tab=apps`, { waitUntil: 'networkidle' })
      ok(`다른 회사 대표: ${j === JS ? '설치' : '운영'} 탭 옮긴 사람 · 칩 안 보임`, (await ot.locator('[data-role-moved-out], [data-role-moved-in], [data-role-fill], [data-role-total]').count()) === 0 && !(await ot.content()).includes('옮긴이628가'))
    }
    // 다른 회사 대표 자기 조명 공고: 우리 회사 역할 글 · 사람 안 섞임 (역할 1개라 칩 줄도 없음)
    await ot.goto(`${D}/admin/jobs/${JX}?tab=apps`, { waitUntil: 'networkidle' })
    ok('다른 회사 대표 조명 탭: 우리 회사 사람 · 역할 바꿈 표시 없음', (await ot.locator('[data-role-moved-out], [data-role-moved-in]').count()) === 0 && !(await ot.content()).includes('옮긴이628가'))
    await ot.context().close()

    // ── 8. 모두 차면 제목 줄 초록 ✓ (주차는 임시 저장으로 · 설치 인원 1명으로)
    await rest(`jobs?id=eq.${JP}`, 'PATCH', { status: 'draft' })
    await rest(`jobs?id=eq.${JS}`, 'PATCH', { headcount: 1 })
    const ad2 = await mk(N)
    await ad2.goto(`${D}/admin/jobs/${JO}?tab=apps`, { waitUntil: 'networkidle' })
    const tot2 = ad2.locator('[data-role-total]')
    const t2 = one(await tot2.innerText().catch(() => ''))
    ok("모두 차면 '· 확정 2/2명 ✓' 초록 (임시 저장 역할은 뺌)", (await tot2.getAttribute('data-role-total').catch(() => '')) === '2/2' && t2 === '· 확정 2/2명 ✓' && isGreen(await rgbOf(tot2, 'color')), t2)
    const fillHere = ad2.locator('[data-role-chip="운영"] [data-role-fill]')
    ok('지금 보는 운영 칩: 채움은 흰빛 (진한 칩 위)', (await fillHere.count()) === 1 && !isGreen(await bg(fillHere)) && !isBlue(await bg(fillHere)), await bg(fillHere))
    ok('360px 옆으로 안 밀림 (모두 참)', await noSide(ad2))
    await ad2.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const y of ((await rest('messages')) ?? []).filter((m) => jobs.includes(m.job_id) || users.includes(m.thread_user_id))) await rest(`messages?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('applications')) ?? []).filter((a) => jobs.includes(a.job_id) || users.includes(a.user_id))) await rest(`applications?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('jobs')) ?? []).filter((j) => jobs.includes(j.id) || j.event_name === EVENT)) await rest(`jobs?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const u of [...users, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`audit_logs?company_id=eq.${C3}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch628: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
