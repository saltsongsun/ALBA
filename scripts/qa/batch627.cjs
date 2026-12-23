// 묶음 627 (정기 개선 2026-12-23 07:35): 홈 인사 줄 '역할 제안 n건' + 제안 카드 '이 역할로 바꾸기' 두 번 누르기 + 넓은 화면 지원자 표 제안 상태 칩
// 근무자 홈 (360px)
//   - 아직 답 안 한 역할 제안이 있으면 인사 줄에 '역할 제안 n건' (파란 점 · 확정 대기보다 앞) · 오늘 할 일이 없으면 눌러서 /me#role-offer
//   - '내 근무' 제안 카드와 같은 기준: 답한 제안(괜찮아요·바꿈) · 다른 회사 이름으로 온 글 · 내 지원서가 없는 회사 제안은 안 셈
// 근무자 /me (360px): '이 역할로 바꾸기' 첫 누름 → '한 번 더 누르면 바꿔요' + 4초 막대 (지원서 그대로) · 4초 지나면 처음 글자 · 두 번 누르면 바뀜
// 움직임 줄이기: 인사 줄 점 · 4초 막대 움직임 없음
// 관리자 넓은 화면(1280px) 지원자 표: 보낸 제안 '답 기다림' 칩 (보기만 · 제안 보내기 칸 없음)
// node scripts/qa/batch627.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6270000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const [P1, P2, P3] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const [JS, JO, JP, JX] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
const EVENT = '가을 축제627'
const OFFER = '🔁 역할 제안', PASS = '🙅 역할 제안 괜찮아요'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const role = (r) => [{ label: '역할', value: r }]
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString()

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
  const users = [P1, P2, P3]
  const apps = {}

  // ── 준비: 보통 관리자 N (C1) · 다른 회사 대표 O (C3) · 지원자 3명
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사627', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자627', phone: '01062700001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표627', phone: '01062700002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [u, nm, ph] of [[P1, '지원자627가', '01062700010'], [P2, '지원자627나', '01062700011'], [P3, '지원자627다', '01062700012']])
    await rest('users', 'POST', { ...ub, id: u, name: nm, phone: ph, nickname: null, photo_at: '2026-10-01T00:00:00Z', bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const coName = { [C1]: c1.company_name, [C3]: '남의회사627' }
  const mkJob = (jid, co, o) =>
    rest('jobs', 'POST', {
      ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, created_by: co === C3 ? O : N, event_name: EVENT, title: `${EVENT} 스태프`,
      status: 'open', pay_type: 'hourly', daily_wage: null, hourly_wage: 11000, headcount: 5, hidden_fields: [], required_docs: [], auto_approve: false,
      applications: [], attendance: [], created_at: at, gps_required: false, audience: 'worker', start_date: T3, end_date: T3, ...o,
    })
  // 같은 행사(C1 · 사흘 뒤): 설치(지원한 공고) · 운영 · 주차 / 다른 회사 같은 이름 행사의 조명
  await mkJob(JS, C1, { conditions: role('설치'), start_time: '08:00:00', end_time: '12:00:00' })
  await mkJob(JO, C1, { conditions: role('운영'), start_time: '12:00:00', end_time: '20:00:00', hourly_wage: 12000 })
  await mkJob(JP, C1, { conditions: role('주차'), start_time: '07:00:00', end_time: '10:00:00' })
  await mkJob(JX, C3, { title: `${EVENT} 조명팀`, conditions: role('조명'), start_time: '12:00:00', end_time: '20:00:00' })
  const full = {}
  for (const j of jobs) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  const uRow = {}
  for (const u of users) { const { attendance: _x, ratings: _y, ...r } = (await rest(`users?id=eq.${u}`))[0]; uRow[u] = r }
  let an = 0
  for (const [uid, status] of [[P1, 'applied'], [P2, 'approved'], [P3, 'applied']]) {
    const aid = id('eeeeeeee', ++an)
    apps[uid] = aid
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: JS, user_id: uid, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: status === 'approved' ? at : null, created_at: at, job: full[JS], user: uRow[uid] })
  }
  let mn = 0
  const msg = (uid, job, fromAdmin, body, created_at, co = full[job].company_id) =>
    rest('messages', 'POST', { id: 6270000 + ++mn, thread_user_id: uid, sender_id: fromAdmin ? N : uid, from_admin: fromAdmin, company_id: co, job_id: job, body, read_at: null, created_at })
  const offerBody = (r) => `${OFFER}\n‘설치’ 대신 ‘${r}’ 역할은 어떠세요?`
  // P1: 운영 제안 (답 기다림 → 셈) · 다른 회사 이름으로 온 주차 제안 글 (안 셈) · 다른 회사 조명 제안 (내 지원서 없는 회사 → 안 셈)
  await msg(P1, JO, true, offerBody('운영'), ago(1))
  await msg(P1, JP, true, offerBody('주차'), ago(1), C3)
  await rest(`messages?id=eq.${6270000 + mn}`, 'PATCH', { company_id: C3 }) // 가짜 DB는 넣을 때 공고 회사로 바꿔서 → 다른 회사 이름으로 다시 씀
  await msg(P1, JX, true, `${OFFER}\n‘설치’ 대신 ‘조명’ 역할은 어떠세요?`, ago(1))
  // P2: 운영 제안 → 괜찮아요 (안 셈)
  await msg(P2, JO, true, offerBody('운영'), ago(5))
  await msg(P2, JO, false, `${PASS}\n‘설치’ 역할 그대로 할게요.`, ago(4))
  // P3: 주차 제안 (답 기다림) — 움직임 줄이기 · 관리자 넓은 화면 표
  await msg(P3, JP, true, offerBody('주차'), ago(2))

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
  const appRow = async (aid) => (await rest(`applications?id=eq.${aid}`))?.[0]
  const parts = (p) => p.locator('[data-hello-part]').evaluateAll((els) => els.map((e) => e.getAttribute('data-hello-part'))).catch(() => [])

  try {
    // ── 1. P1 홈: 인사 줄 '역할 제안 1건' (파란 점 · 확정 대기보다 앞) · 눌러서 /me#role-offer
    const w1 = await mk(P1)
    await w1.goto(`${D}/`, { waitUntil: 'networkidle' })
    const rp = w1.locator('[data-hello-part="role"]')
    ok("P1 홈: 인사 줄에 '역할 제안 1건' (다른 회사 이름 글 · 다른 회사 제안은 안 셈)", one(await rp.innerText().catch(() => '')).replace(/^·\s*/, '') === '역할 제안 1건', one(await rp.innerText().catch(() => '')))
    const ord = await parts(w1)
    ok("P1 홈: '역할 제안'이 '확정 대기'보다 앞", ord.indexOf('role') >= 0 && ord.indexOf('waiting') > ord.indexOf('role'), JSON.stringify(ord))
    const href = await w1.locator('[data-hello-card]').getAttribute('href').catch(() => '')
    ok('P1 홈: 오늘 할 일이 없으면 인사 카드 → /me#role-offer', href === '/me#role-offer', href)
    const dot = rp.locator('span[aria-hidden] > span').last()
    const dc = await dot.evaluate((e) => getComputedStyle(e).backgroundColor).catch(() => '')
    ok('P1 홈: 파란 점', /rgb\(\s*\d+,\s*\d+,\s*\d+\)/.test(dc) && (() => { const [r, g, bl] = dc.match(/\d+/g).map(Number); return bl > r && bl > g })(), dc)
    const da = await anim(dot)
    ok('P1 홈: 점이 톡 (0.25초)', /^pop 0\.25s$/.test(da), da)
    ok('360px 옆으로 안 밀림 (홈)', await noSide(w1))
    await w1.waitForTimeout(350)
    await shot(w1, '627-1-home-role')

    // ── 2. 인사 카드 누르면 '내 근무' 제안 카드로
    await w1.locator('[data-hello-card]').click()
    await w1.waitForURL('**/me#role-offer', { timeout: 15000 }).catch(() => {})
    const card = w1.locator('[data-role-offer-item="운영"]')
    const cardOn = await card.waitFor({ state: 'visible', timeout: 15000 }).then(() => true).catch(() => false)
    ok("인사 카드 → /me#role-offer · '운영' 제안 카드 보임", w1.url().endsWith('/me#role-offer') && cardOn, w1.url())
    ok("'내 근무' 제안 카드도 1건만 (다른 회사 이름 글 · 다른 회사 제안 없음)", (await w1.locator('[data-role-offer-item]').count()) === 1)

    // ── 3. '이 역할로 바꾸기' 첫 누름 → 확인 문구 + 4초 막대 · 지원서 그대로
    const btn = card.locator('button[data-confirm]').first()
    ok("바꾸기 버튼은 두 번 누르는 버튼 (처음 글자 '이 역할로 바꾸기')", one(await btn.innerText().catch(() => '')) === '이 역할로 바꾸기' && (await btn.getAttribute('data-confirm').catch(() => '')) === 'idle')
    await btn.scrollIntoViewIfNeeded().catch(() => {})
    await btn.click()
    await w1.waitForTimeout(150)
    ok("첫 누름 → '한 번 더 누르면 바꿔요'", one(await btn.innerText().catch(() => '')) === '한 번 더 누르면 바꿔요' && (await btn.getAttribute('data-confirm').catch(() => '')) === 'armed', one(await btn.innerText().catch(() => '')))
    const drain = btn.locator('[data-confirm-drain]')
    const dr = await anim(drain)
    ok('첫 누름 → 버튼 아래 4초 막대', (await drain.count()) === 1 && /^grow 4s$/.test(dr), dr)
    const fitB = await btn.evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().height < 60).catch(() => false)
    ok('확인 문구가 버튼 한 줄 안에 (360px)', fitB)
    ok('첫 누름만으로는 안 바뀜 (지원서 그대로 설치)', (await appRow(apps[P1]))?.job_id === JS)
    await shot(w1, '627-2-me-confirm')
    await w1.waitForTimeout(4300)
    ok("4초 지나면 처음 글자로 ('이 역할로 바꾸기')", one(await btn.innerText().catch(() => '')) === '이 역할로 바꾸기' && (await btn.getAttribute('data-confirm').catch(() => '')) === 'idle' && (await drain.count()) === 0)
    ok('4초 지나도 지원서 그대로', (await appRow(apps[P1]))?.job_id === JS)

    // ── 4. 두 번 누르면 바뀜 → 운영 공고 화면
    await btn.click()
    await card.getByRole('button', { name: '한 번 더 누르면 바꿔요' }).click()
    await w1.waitForURL(`**/jobs/${JO}**`, { timeout: 15000 }).catch(() => {})
    const ap1 = await appRow(apps[P1])
    ok('두 번 누르면 지원서가 운영 공고로 (상태 그대로 · 대기)', ap1?.job_id === JO && ap1?.status === 'applied', JSON.stringify({ job: ap1?.job_id, st: ap1?.status }))
    await rest(`applications?id=eq.${apps[P1]}`, 'PATCH', { job: full[JO] }) // 가짜 DB는 join 대신 이 줄을 씀
    await w1.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok("바꾼 뒤 홈: '역할 제안' 줄 없음 · 인사 카드 → /me", (await w1.locator('[data-hello-part="role"]').count()) === 0 && (await w1.locator('[data-hello-card]').getAttribute('href').catch(() => '')) === '/me')
    await w1.context().close()

    // ── 5. P2 (괜찮다고 답함): '역할 제안' 줄 없음
    const w2 = await mk(P2)
    await w2.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok("P2 홈: 답한 제안은 '역할 제안' 줄 없음 · 인사 카드 → /me", (await w2.locator('[data-hello-part="role"]').count()) === 0 && (await w2.locator('[data-hello-card]').getAttribute('href').catch(() => '')) === '/me')
    await w2.context().close()

    // ── 6. 움직임 줄이기 (P3): 인사 줄 점 · 4초 막대 움직임 없음
    const w3 = await mk(P3, { reducedMotion: 'reduce' })
    await w3.goto(`${D}/`, { waitUntil: 'networkidle' })
    const rd = await anim(w3.locator('[data-hello-part="role"] span[aria-hidden] > span').last())
    ok("움직임 줄이기: '역할 제안 1건' 보이고 점 움직임 없음", (await w3.locator('[data-hello-part="role"]').count()) === 1 && (rd.startsWith('none') || /\b0s\b|0\.0+1s/.test(rd)), rd)
    await w3.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const b3 = w3.locator('[data-role-offer-item="주차"] button[data-confirm]').first()
    await b3.scrollIntoViewIfNeeded().catch(() => {})
    await b3.click()
    await w3.waitForTimeout(150)
    const dd = await b3.locator('[data-confirm-drain]').evaluate((e) => getComputedStyle(e).display).catch(() => 'missing')
    ok("움직임 줄이기: 확인 문구는 나오고 막대는 숨김", one(await b3.innerText().catch(() => '')) === '한 번 더 누르면 바꿔요' && (dd === 'none' || dd === 'missing'), dd)
    ok('움직임 줄이기: 첫 누름만으로는 안 바뀜', (await appRow(apps[P3]))?.job_id === JS)
    await w3.context().close()

    // ── 7. 관리자 넓은 화면(1280px) 지원자 표: P3 '주차 제안 · 답 기다림' 칩 (보기만)
    const ad = await mk(N, { width: 1280, height: 900 })
    await ad.goto(`${D}/admin/jobs/${JS}?tab=apps`, { waitUntil: 'networkidle' })
    const row3 = ad.locator('table tr', { hasText: '지원자627다' })
    const chip = row3.locator('[data-role-sent-wait]')
    ok("넓은 화면 표: P3 줄에 '🔁 주차 제안 · 답 기다림' 칩", (await chip.getAttribute('data-role-sent-wait').catch(() => '')) === '주차' && one(await chip.innerText().catch(() => '')) === '🔁 주차 제안 · 답 기다림', one(await chip.innerText().catch(() => '')))
    await chip.scrollIntoViewIfNeeded().catch(() => {})
    await ad.waitForTimeout(300)
    await shot(ad, '627-3-admin-wide-chip')
    ok('넓은 화면 표: 제안 보내기 칸은 없음 (카드 화면에서만)', (await row3.locator('[data-role-offer]').count()) === 0)
    ok('넓은 화면 표: 괜찮다고 한 P2 줄엔 답 기다림 칩 없음', (await ad.locator('table tr', { hasText: '지원자627나' }).locator('[data-role-sent-wait]').count()) === 0)
    await ad.context().close()

    // ── 8. 다른 회사 대표는 이 지원자 표를 못 봄
    const ot = await mk(O, { width: 1280, height: 900 })
    await ot.goto(`${D}/admin/jobs/${JS}?tab=apps`, { waitUntil: 'networkidle' })
    ok('다른 회사 대표: 지원자 표·칩 안 보임', (await ot.locator('[data-role-sent]').count()) === 0 && (await ot.locator('table tr', { hasText: '지원자627다' }).count()) === 0)
    await ot.context().close()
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
  console.log(fails ? `\n${fails} FAILED` : '\n== batch627: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
