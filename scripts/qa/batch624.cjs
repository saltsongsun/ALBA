// 묶음 624 (정기 개선 2026-12-22 19:35): 한 행사 역할 공고의 '역할' 칩 + '같은 행사 다른 역할'
// 근무자 홈 공고 카드
//   - 역할 공고면 행사 이름 앞에 역할 칩 ('설치') · 역할 줄이 없는 예전 공고는 칩 없음
//   - '같은 행사 다른 역할 [운영]' — 같은 회사 · 같은 행사명 · 모집 중인 역할만 (마감·임시 저장·다른 행사·다른 회사 역할은 안 나옴)
//   - 360px 옆으로 안 밀림 · 움직임 줄이기면 칩 움직임 없음
// 관리자 공고 목록 (휴대폰 카드 · 넓은 화면 표)
//   - 역할 칩 + 마우스를 올리면 '이 행사 역할 n개' (이 회사 공고만 셈)
// 회사별 자료 분리: 다른 회사의 같은 행사 이름 역할은 묶이지 않음 · 다른 회사 대표 목록엔 우리 공고·칩 없음
// node scripts/qa/batch624.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6240000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const P1 = id('bbbbbbbb', 1)
const [JS, JO, JD, JE, JX, JC, JN] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('cccccccc', n))
const EVENT = '여름 축제624'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const role = (r) => [{ label: '역할', value: r }]

;(async () => {
  const T3 = kday(3)
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [JS, JO, JD, JE, JX, JC, JN]

  // ── 준비: 보통 관리자 N (C1) · 다른 회사 대표 O (C3) · 근무자 1명
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사624', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자624', phone: '01062400001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표624', phone: '01062400002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  await rest('users', 'POST', { ...ub, id: P1, name: '근무자624', phone: '01062400010', nickname: null, photo_at: '2026-10-01T00:00:00Z', bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const coName = { [C1]: c1.company_name, [C3]: '남의회사624' }
  const mkJob = (jid, co, o) =>
    rest('jobs', 'POST', {
      ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, created_by: co === C3 ? O : N, event_name: EVENT,
      status: 'open', start_date: T3, end_date: T3, pay_type: 'hourly', daily_wage: null, headcount: 5, hidden_fields: [], required_docs: [], auto_approve: false,
      applications: [], attendance: [], created_at: at, gps_required: false, audience: 'worker', ...o,
    })
  // 같은 행사(여름 축제624 · C1): 설치·운영 (모집 중) · 주차 (임시 저장) · 안내 (마감) · 역할 없는 예전 공고 / 다른 행사의 조명 / 다른 회사의 철수 (같은 행사 이름)
  await mkJob(JS, C1, { title: `${EVENT} 스태프`, conditions: role('설치'), start_time: '08:00:00', end_time: '12:00:00', hourly_wage: 12000, headcount: 3 })
  await mkJob(JO, C1, { title: `${EVENT} 스태프`, conditions: role('운영'), start_time: '12:00:00', end_time: '20:00:00', hourly_wage: 11000 })
  await mkJob(JD, C1, { title: `${EVENT} 스태프`, conditions: role('주차'), start_time: '07:00:00', end_time: '09:00:00', hourly_wage: 11000, status: 'draft' })
  await mkJob(JC, C1, { title: `${EVENT} 스태프`, conditions: role('안내'), start_time: '10:00:00', end_time: '14:00:00', hourly_wage: 11000, status: 'closed' })
  await mkJob(JN, C1, { title: `${EVENT} 예전 공고`, conditions: [], start_time: '09:00:00', end_time: '18:00:00', hourly_wage: 11000 })
  await mkJob(JE, C1, { title: '가을 행사624 스태프', event_name: '가을 행사624', conditions: role('조명'), start_time: '12:00:00', end_time: '20:00:00', hourly_wage: 11000 })
  await mkJob(JX, C3, { title: `${EVENT} 철수팀`, conditions: role('철수'), start_time: '20:00:00', end_time: '23:00:00', hourly_wage: 13000 })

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
  const card = (p, jid) => p.locator(`a[href="/jobs/${jid}"]`).first()
  const attr = (loc, a) => loc.getAttribute(a).catch(() => null)

  try {
    // ── 1. 근무자 홈 (360px · 공고 모두 보이게 n=500)
    const w = await mk(P1)
    await w.goto(`${D}/?n=500`, { waitUntil: 'networkidle' })
    const cs = card(w, JS)
    ok('홈: 설치 공고 카드 보임', (await cs.count()) === 1)
    ok("홈 카드: 역할 칩 '설치'", (await attr(cs.locator('[data-card-role]'), 'data-card-role')) === '설치')
    const csText = one(await cs.innerText().catch(() => ''))
    ok("홈 카드: 역할 칩이 행사 이름 바로 앞 ('설치 여름 축제624')", csText.includes(`설치 ${EVENT}`), csText.slice(0, 120))
    ok("홈 카드: '같은 행사 다른 역할' = 운영만 (마감 안내·임시 주차·다른 행사 조명·다른 회사 철수 없음)", (await attr(cs.locator('[data-card-role-mates]'), 'data-card-role-mates')) === '운영', await attr(cs.locator('[data-card-role-mates]'), 'data-card-role-mates'))
    ok("홈 카드: 같은 행사 줄 글 ('같은 행사 다른 역할 운영')", one(await cs.locator('[data-card-role-mates]').innerText().catch(() => '')) === '같은 행사 다른 역할 운영')
    const co = card(w, JO)
    ok("홈 운영 카드: 역할 칩 '운영' + 같은 행사 다른 역할 = 설치", (await attr(co.locator('[data-card-role]'), 'data-card-role')) === '운영' && (await attr(co.locator('[data-card-role-mates]'), 'data-card-role-mates')) === '설치')
    const cn = card(w, JN)
    ok('홈 예전 공고 (역할 줄 없음): 역할 칩·같은 행사 줄 없음', (await cn.count()) === 1 && (await cn.locator('[data-card-role], [data-card-role-mates]').count()) === 0)
    const cx = card(w, JX)
    ok("홈 다른 회사 같은 이름 행사 (철수): 칩 '철수' · 우리 회사 역할과 묶이지 않음 (같은 행사 줄 없음)", (await attr(cx.locator('[data-card-role]'), 'data-card-role')) === '철수' && (await cx.locator('[data-card-role-mates]').count()) === 0)
    const ce = card(w, JE)
    ok("홈 다른 행사 (조명): 칩 '조명' · 같은 행사 줄 없음", (await attr(ce.locator('[data-card-role]'), 'data-card-role')) === '조명' && (await ce.locator('[data-card-role-mates]').count()) === 0)
    const cc = card(w, JC)
    ok("홈 마감 역할 (안내): 칩은 '안내' · 같은 행사 줄엔 모집 중인 설치·운영", (await cc.count()) === 0 || ((await attr(cc.locator('[data-card-role]'), 'data-card-role')) === '안내' && (await attr(cc.locator('[data-card-role-mates]'), 'data-card-role-mates')) === '설치 운영'), await attr(cc.locator('[data-card-role-mates]'), 'data-card-role-mates'))
    ok('홈: 임시 저장(주차) 공고 카드 없음', (await card(w, JD).count()) === 0)
    const chipBox = await cs.locator('[data-card-role]').boundingBox()
    const cardBox = await cs.boundingBox()
    ok('홈 카드: 역할 칩이 카드 안에 (오른쪽으로 안 나감)', !!chipBox && !!cardBox && chipBox.x + chipBox.width <= cardBox.x + cardBox.width + 0.5, JSON.stringify({ chipBox, cardBox }))
    const anim = await cs.locator('[data-card-role]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    ok('홈 카드: 역할 칩 톡 움직임 (pop)', anim !== 'none' && anim !== '?', anim)
    ok('360px 옆으로 안 밀림 (홈)', await noSide(w))
    await cs.scrollIntoViewIfNeeded().catch(() => {})
    await w.evaluate(() => scrollBy(0, -80))
    await w.waitForTimeout(400)
    await shot(w, '624-1-home-role-card')

    // ── 2. 움직임 줄이기: 칩 움직임 없음
    const rm = await mk(P1, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/?n=500`, { waitUntil: 'networkidle' })
    const dur = await card(rm, JS).locator('[data-card-role]').evaluate((e) => getComputedStyle(e).animationDuration).catch(() => '?')
    const dur2 = await card(rm, JS).locator('[data-card-role-mates] span').nth(1).evaluate((e) => getComputedStyle(e).animationDuration).catch(() => '?')
    ok('움직임 줄이기: 역할 칩·같은 행사 칩 움직임 없음', (dur === '0s' || parseFloat(dur) <= 0.001) && (dur2 === '0s' || parseFloat(dur2) <= 0.001), `${dur} ${dur2}`)
    await rm.context().close()

    // ── 3. 관리자 공고 목록 (360px 카드)
    const ad = await mk(N)
    await ad.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    const row = ad.locator(`a.card-link[href="/admin/jobs/${JS}"]`).first()
    ok("관리자 목록 카드: 역할 칩 '설치'", (await attr(row.locator('[data-job-role]'), 'data-job-role')) === '설치')
    const ttl = await attr(row.locator('[data-job-role]'), 'title')
    ok("관리자 목록: 칩 설명 '이 행사 역할 3개' (설치·운영·마감 안내 · 임시 저장·다른 회사 빼고)", (ttl ?? '').startsWith('이 행사 역할 3개'), ttl)
    ok('관리자 목록: 역할 없는 예전 공고엔 칩 없음', (await ad.locator(`a.card-link[href="/admin/jobs/${JN}"] [data-job-role]`).count()) === 0 && (await ad.locator(`a.card-link[href="/admin/jobs/${JN}"]`).count()) === 1)
    ok('관리자 목록: 다른 회사 공고(철수) 안 보임', (await ad.locator(`a[href="/admin/jobs/${JX}"]`).count()) === 0 && !one(await ad.locator('main').innerText().catch(() => '')).includes('철수팀'))
    const ttlE = await attr(ad.locator(`a.card-link[href="/admin/jobs/${JE}"] [data-job-role]`), 'title')
    ok("관리자 목록: 역할 하나뿐인 행사(조명) 설명엔 개수 없음", (ttlE ?? '') === '역할마다 시간·급여·인원이 따로예요', ttlE)
    ok('360px 옆으로 안 밀림 (관리자 목록)', await noSide(ad))
    await row.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {})
    await ad.waitForTimeout(500)
    await shot(ad, '624-2-admin-list-role')

    // ── 4. 관리자 목록 넓은 화면 표
    const wide = await mk(N, { width: 1280, height: 900 })
    await wide.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    const td = wide.locator(`table a[href="/admin/jobs/${JS}"]`).first()
    ok("넓은 화면 표: 제목 앞 역할 칩 '설치'", (await attr(td.locator('[data-job-role]'), 'data-job-role')) === '설치' && one(await td.innerText().catch(() => '')).startsWith('설치'), one(await td.innerText().catch(() => '')))
    await wide.context().close()

    // ── 5. 다른 회사 대표 (C3): 자기 공고(철수)만 칩 · 우리 공고 없음
    const ot = await mk(O)
    await ot.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    const roles = await ot.locator('[data-job-role]').evaluateAll((els) => els.map((e) => e.getAttribute('data-job-role')))
    ok("다른 회사 대표 목록: 역할 칩은 자기 공고 '철수'만", roles.length >= 1 && roles.every((r) => r === '철수'), JSON.stringify(roles))
    ok('다른 회사 대표 목록: 우리 공고(설치·운영) 안 보임', (await ot.locator(`a[href="/admin/jobs/${JS}"], a[href="/admin/jobs/${JO}"]`).count()) === 0)
    const ttlX = await attr(ot.locator(`a.card-link[href="/admin/jobs/${JX}"] [data-job-role]`), 'title')
    ok('다른 회사 대표: 같은 이름 행사라도 우리 역할을 세지 않음 (개수 없음)', (ttlX ?? '') === '역할마다 시간·급여·인원이 따로예요', ttlX)
    await ot.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const y of ((await rest('applications')) ?? []).filter((a) => jobs.includes(a.job_id) || a.user_id === P1)) await rest(`applications?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('jobs')) ?? []).filter((j) => jobs.includes(j.id) || j.event_name === EVENT || j.event_name === '가을 행사624')) await rest(`jobs?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const u of [P1, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`audit_logs?company_id=eq.${C3}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch624: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
