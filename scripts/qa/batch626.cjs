// 묶음 626 (정기 개선 2026-12-23 03:35): 역할 제안의 '지금 상태' + 근무자 제안 카드 비교 칩
// 관리자 지원자 탭 (360px · 공고 = 설치)
//   - 제안 보낸 지원자: '🔁 운영 제안 · 답 기다림' 칩 (노란 점) · 그 역할은 '다른 역할 제안' 고르는 칸에서 빠짐
//   - 근무자가 '괜찮아요' 한 제안: '운영 제안 · 안 바꿈' 칩 (흐림) · 고르는 칸엔 '· 전에 괜찮다고 함'으로 남음
//   - 14일 지난 제안 · 바꿈(✅)으로 답한 제안은 칩 없음
//   - 제안할 역할이 모두 답 기다림이면 '다른 역할 제안' 칸 자체를 숨김 · 같은 상태 여러 개는 한 칩 ('운영 외 2개')
//   - 다른 회사 대표는 이 지원자 탭을 못 봄 · 움직임 줄이기면 칩 움직임 없음
// 근무자 /me (360px) 역할 제안 카드: '하루 약 +n원'(초록)/'−n원'(노랑) · '근무 n시간 → m시간' · 'M/D까지 답하기' (이틀 안이면 노랑) · ✏️ 2026-12-24 04:35: 기한은 제안 14일 뒤와 공고 마지막 날 중 이른 날 (예전: 제안 14일 뒤만)
//   - 공고에서 예상 금액을 숨겼으면 금액 칩 없음
// node scripts/qa/batch626.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6260000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const [P1, P2, P3, P4] = [1, 2, 3, 4].map((n) => id('bbbbbbbb', n))
const [JS, JO, JP, JQ, JX] = [1, 2, 3, 4, 5].map((n) => id('cccccccc', n))
const EVENT = '봄 박람회626'
const OFFER = '🔁 역할 제안', TAKE = '✅ 역할 바꿈', PASS = '🙅 역할 제안 괜찮아요'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kdateOf = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10)
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`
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
  const jobs = [JS, JO, JP, JQ, JX]
  const users = [P1, P2, P3, P4]
  const apps = {}

  // ── 준비: 보통 관리자 N (C1) · 다른 회사 대표 O (C3) · 지원자 4명
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사626', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자626', phone: '01062600001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표626', phone: '01062600002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [u, nm, ph] of [[P1, '지원자626가', '01062600010'], [P2, '지원자626나', '01062600011'], [P3, '지원자626다', '01062600012'], [P4, '지원자626라', '01062600013']])
    await rest('users', 'POST', { ...ub, id: u, name: nm, phone: ph, nickname: null, photo_at: '2026-10-01T00:00:00Z', bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const coName = { [C1]: c1.company_name, [C3]: '남의회사626' }
  const mkJob = (jid, co, o) =>
    rest('jobs', 'POST', {
      ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, created_by: co === C3 ? O : N, event_name: EVENT, title: `${EVENT} 스태프`,
      status: 'open', pay_type: 'hourly', daily_wage: null, hourly_wage: 11000, headcount: 5, hidden_fields: [], required_docs: [], auto_approve: false,
      applications: [], attendance: [], created_at: at, gps_required: false, audience: 'worker', start_date: T3, end_date: T3, ...o,
    })
  // 같은 행사(C1, 같은 날): 설치(이 공고) 4시간 · 운영 8시간(시급 더 높음) · 주차 3시간 · 안내(예상 금액 숨김) / 다른 회사 같은 이름 행사의 조명
  await mkJob(JS, C1, { conditions: role('설치'), start_time: '08:00:00', end_time: '12:00:00' })
  await mkJob(JO, C1, { conditions: role('운영'), start_time: '12:00:00', end_time: '20:00:00', hourly_wage: 12000 })
  await mkJob(JP, C1, { conditions: role('주차'), start_time: '07:00:00', end_time: '10:00:00' })
  await mkJob(JQ, C1, { conditions: role('안내'), start_time: '10:00:00', end_time: '14:00:00', hidden_fields: ['estimate'] })
  await mkJob(JX, C3, { title: `${EVENT} 조명팀`, conditions: role('조명'), start_time: '12:00:00', end_time: '20:00:00' })
  const full = {}
  for (const j of jobs) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  const uRow = {}
  for (const u of users) { const { attendance: _x, ratings: _y, ...r } = (await rest(`users?id=eq.${u}`))[0]; uRow[u] = r }
  let an = 0
  for (const [uid, status] of [[P1, 'applied'], [P2, 'approved'], [P3, 'applied'], [P4, 'applied']]) {
    const aid = id('eeeeeeee', ++an)
    apps[uid] = aid
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: JS, user_id: uid, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: status === 'approved' ? at : null, created_at: at, job: full[JS], user: uRow[uid] })
  }
  let mn = 0
  const msg = (uid, job, fromAdmin, body, created_at) =>
    rest('messages', 'POST', { id: 6260000 + ++mn, thread_user_id: uid, sender_id: fromAdmin ? N : uid, from_admin: fromAdmin, company_id: full[job].company_id, job_id: job, body, read_at: null, created_at })
  const offerBody = (r) => `${OFFER}\n‘설치’ 대신 ‘${r}’ 역할은 어떠세요?`
  // P1: 운영 제안 1시간 전 → 답 기다림
  const p1At = ago(1)
  await msg(P1, JO, true, offerBody('운영'), p1At)
  // P2: 운영 제안 → 괜찮아요 (안 바꿈) · 주차 제안 13일 전 → 답 기다림 (기한 하루 남음)
  await msg(P2, JO, true, offerBody('운영'), ago(5))
  await msg(P2, JO, false, `${PASS}\n‘설치’ 역할 그대로 할게요.`, ago(4))
  const p2At = ago(13 * 24)
  await msg(P2, JP, true, offerBody('주차'), p2At)
  // P3: 15일 지난 운영 제안 · 주차 제안 → 바꿈(✅)으로 답함 → 둘 다 칩 없음
  await msg(P3, JO, true, offerBody('운영'), ago(15 * 24))
  await msg(P3, JP, true, offerBody('주차'), ago(3))
  await msg(P3, JP, false, `${TAKE}\n‘설치’ → ‘주차’ 역할로 바꿨어요.`, ago(2))
  // P4: 운영·주차·안내 모두 답 기다림 → 제안 칸 숨김
  for (const [j, r] of [[JO, '운영'], [JP, '주차'], [JQ, '안내']]) await msg(P4, j, true, offerBody(r), ago(2))
  // 다른 회사(C3) 조명 제안 (P1) — 우리 지원자 탭엔 안 셈
  await msg(P1, JX, true, `${OFFER}\n‘설치’ 대신 ‘조명’ 역할은 어떠세요?`, ago(1))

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
  const center = (loc) => loc.first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {})
  const list = (loc, a) => loc.evaluateAll((els, a) => els.map((e) => e.getAttribute(a)), a).catch(() => [])
  const opts = (card) => card.locator('[data-role-offer] select[name="to"] option').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim())).catch(() => [])
  const anim = (loc) => loc.first().evaluate((e) => getComputedStyle(e).animationName + ' ' + getComputedStyle(e).animationDuration).catch(() => '?')

  try {
    // ── 1. 관리자 지원자 탭 (C1 · 설치 공고)
    const ad = await mk(N)
    await ad.goto(`${D}/admin/jobs/${JS}?tab=apps`, { waitUntil: 'networkidle' })
    const card = (u) => ad.locator(`#app-${apps[u]}`)
    const c1c = card(P1)
    ok('지원자 탭: 지원자 카드 보임', (await c1c.count()) === 1)
    ok("P1: '운영 제안 · 답 기다림' 칩", (await list(c1c.locator('[data-role-sent-wait]'), 'data-role-sent-wait')).join(',') === '운영', JSON.stringify(await list(c1c.locator('[data-role-sent-wait]'), 'data-role-sent-wait')))
    ok('P1: 칩 글자', one(await c1c.locator('[data-role-sent-wait]').first().innerText().catch(() => '')) === '🔁 운영 제안 · 답 기다림', one(await c1c.locator('[data-role-sent-wait]').first().innerText().catch(() => '')))
    const tip = (await c1c.locator('[data-role-sent-wait]').first().getAttribute('title').catch(() => '')) ?? ''
    ok('P1: 칩 설명에 보낸 시각', /보냄 · 지원자가/.test(tip), tip)
    ok('P1: 다른 회사 조명 제안은 안 셈', (await c1c.locator('[data-role-sent-pass], [data-role-sent-wait]').count()) === 1)
    const o1 = await opts(c1c)
    ok("P1: 고르는 칸에서 '운영' 빠짐 · 주차·안내는 남음", o1.length === 2 && !o1.some((t) => t.startsWith('운영')) && o1.some((t) => t.startsWith('주차')) && o1.some((t) => t.startsWith('안내')), JSON.stringify(o1))
    const dot = c1c.locator('[data-role-sent-wait] > span[aria-hidden]')
    ok('P1: 노란 점 깜빡임', (await anim(dot)).startsWith('pulse'), await anim(dot))
    const ca = await anim(c1c.locator('[data-role-sent-wait]'))
    ok('P1: 칩 톡 움직임 (0.25초)', /^pop 0\.25s$/.test(ca), ca)

    // P2는 확정 → 접힌 '확정' 묶음을 펼친 뒤 확인
    const grp = ad.locator('details[data-app-group="확정"]')
    if (!(await grp.first().evaluate((e) => e.open).catch(() => false))) await grp.locator('> summary').first().click().catch(() => {})
    await ad.waitForTimeout(600)
    const c2c = card(P2)
    await c2c.first().waitFor({ state: 'attached', timeout: 8000 }).catch(() => {})
    ok("P2: '운영 제안 · 안 바꿈' 칩", (await list(c2c.locator('[data-role-sent-pass]'), 'data-role-sent-pass')).join(',') === '운영')
    ok('P2: 안 바꿈 칩 글자', one(await c2c.locator('[data-role-sent-pass]').first().innerText().catch(() => '')) === '운영 제안 · 안 바꿈')
    ok("P2: 13일 전 주차 제안은 아직 '답 기다림'", (await list(c2c.locator('[data-role-sent-wait]'), 'data-role-sent-wait')).join(',') === '주차')
    const order = await c2c.locator('[data-role-sent] > span').evaluateAll((els) => els.map((e) => e.getAttribute('data-role-sent-wait') ? 'wait' : 'pass')).catch(() => [])
    ok('P2: 답 기다림 칩이 먼저', order.join(',') === 'wait,pass', order.join(','))
    const o2 = await opts(c2c)
    ok("P2: 고르는 칸 운영 '· 전에 괜찮다고 함' · 주차 빠짐", o2.some((t) => t.startsWith('운영') && t.endsWith('· 전에 괜찮다고 함')) && !o2.some((t) => t.startsWith('주차')), JSON.stringify(o2))

    const c3c = card(P3)
    ok('P3: 14일 지난 제안 · 바꿈으로 답한 제안은 칩 없음', (await c3c.count()) === 1 && (await c3c.locator('[data-role-sent]').count()) === 0)
    ok('P3: 고르는 칸은 그대로 3개', (await opts(c3c)).length === 3, JSON.stringify(await opts(c3c)))

    const c4c = card(P4)
    const w4r = (await list(c4c.locator('[data-role-sent-wait]'), 'data-role-sent-wait')).join(',').split(',').sort().join(',')
    const w4t = one(await c4c.locator('[data-role-sent-wait]').first().innerText().catch(() => ''))
    ok("P4: 답 기다림 3개는 한 칩으로 '… 외 2개 제안 · 답 기다림'", (await c4c.locator('[data-role-sent-wait]').count()) === 1 && w4r === '안내,운영,주차' && /^🔁 (안내|운영|주차) 외 2개 제안 · 답 기다림$/.test(w4t), `${w4r} / ${w4t}`)
    const w4tip = (await c4c.locator('[data-role-sent-wait]').first().getAttribute('title').catch(() => '')) ?? ''
    ok('P4: 칩 설명에 역할 3개 모두', ['운영', '주차', '안내'].every((r) => w4tip.includes(r)), w4tip)
    ok("P4: 모두 답 기다림이면 '다른 역할 제안' 칸 숨김", (await c4c.locator('[data-role-offer]').count()) === 0)
    const fits = await c4c.locator('[data-role-sent]').evaluate((e) => { const r = e.getBoundingClientRect(), p = e.closest('.card').getBoundingClientRect(); return r.right <= p.right + 0.5 && [...e.children].every((c) => c.getBoundingClientRect().right <= p.right + 0.5) }).catch(() => false)
    ok('P4: 칩이 카드 안에', fits)
    ok('360px 옆으로 안 밀림 (지원자 탭)', await noSide(ad))
    await center(c2c.locator('[data-role-sent]'))
    await ad.waitForTimeout(450)
    await shot(ad, '626-1-admin-offer-state')
    await ad.context().close()

    // ── 2. 움직임 줄이기: 칩·점 움직임 없음
    const rm = await mk(N, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/admin/jobs/${JS}?tab=apps`, { waitUntil: 'networkidle' })
    const durs = await rm.locator('[data-role-sent] > span, [data-role-sent-wait] > span[aria-hidden]').evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName + ' ' + getComputedStyle(e).animationDuration)).catch(() => ['?'])
    ok('움직임 줄이기: 칩·점 움직임 없음', durs.length >= 4 && durs.every((d) => d.startsWith('none') || /\b0s\b|0\.0+1s/.test(d)), JSON.stringify(durs))
    await rm.context().close()

    // ── 3. 다른 회사 대표는 이 지원자 탭을 못 봄
    const ot = await mk(O)
    const res = await ot.goto(`${D}/admin/jobs/${JS}?tab=apps`, { waitUntil: 'networkidle' })
    ok('다른 회사 대표: 지원자 탭 안 보임 (칩 없음)', (await ot.locator('[data-role-sent]').count()) === 0 && (await ot.locator(`#app-${apps[P1]}`).count()) === 0, `${res?.status()}`)
    await ot.context().close()

    // ── 4. 근무자 P1 /me: 운영 제안 카드 비교 칩
    const w1 = await mk(P1)
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const it1 = w1.locator('[data-role-offer-item="운영"]')
    ok('P1 내 근무: 운영 제안 카드 보임', (await it1.count()) === 1)
    ok('P1 내 근무: 다른 회사 조명 제안 카드 없음 (내 지원서 없는 회사)', (await w1.locator('[data-role-offer-item="조명"]').count()) === 0)
    const money = one(await it1.locator('[data-role-diff-money]').first().innerText().catch(() => ''))
    ok("P1: '하루 약 +n원' 초록 칩 (운영이 더 많음)", (await it1.locator('[data-role-diff-money="up"]').count()) === 1 && /^하루 약 \+[\d,]+원$/.test(money), money)
    const tm = one(await it1.locator('[data-role-diff-time]').first().innerText().catch(() => ''))
    ok("P1: '근무 n시간 → m시간' 칩", /^근무 \d+시간( \d+분)? → \d+시간( \d+분)?$/.test(tm), tm)
    // ✏️ 정기 개선 2026-12-24 04:35: 답 기한 = 제안 14일 뒤와 공고 마지막 날(T3) 중 이른 날 (예전: 제안 14일 뒤만 — `md(kdateOf(new Date(p1At).getTime() + 14 * 864e5))`)
    const early = (a, b) => (a < b ? a : b)
    const due1 = md(early(kdateOf(new Date(p1At).getTime() + 14 * 864e5), T3))
    const d1 = one(await it1.locator('[data-role-diff-due]').first().innerText().catch(() => ''))
    ok(`P1: '${due1}까지 답하기' (기한 넉넉 · 흐림)`, d1 === `${due1}까지 답하기` && (await it1.locator('[data-role-diff-due="ok"]').count()) === 1, d1)
    const da = await anim(it1.locator('[data-role-diff] > span'))
    ok('P1: 비교 칩 톡 움직임 (0.25초)', /^pop 0\.25s$/.test(da), da)
    const fit1 = await it1.locator('[data-role-diff]').evaluate((e) => { const p = e.parentElement.getBoundingClientRect(); return [...e.children].every((c) => c.getBoundingClientRect().right <= p.right + 0.5) }).catch(() => false)
    ok('P1: 비교 칩이 카드 안에', fit1)
    ok('360px 옆으로 안 밀림 (내 근무 · 제안 카드)', await noSide(w1))
    await center(it1)
    await w1.waitForTimeout(450)
    await shot(w1, '626-2-me-offer-diff')
    await w1.context().close()

    // ── 5. 근무자 P2 /me: 주차 제안 (돈 적음 · 기한 하루 남음)
    const w2 = await mk(P2)
    await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const it2 = w2.locator('[data-role-offer-item="주차"]')
    ok('P2 내 근무: 주차 제안 카드 보임 · 괜찮다고 한 운영은 없음', (await it2.count()) === 1 && (await w2.locator('[data-role-offer-item="운영"]').count()) === 0)
    const m2 = one(await it2.locator('[data-role-diff-money]').first().innerText().catch(() => ''))
    ok("P2: '하루 약 −n원' 노란 칩 (주차가 적음)", (await it2.locator('[data-role-diff-money="down"]').count()) === 1 && /^하루 약 −[\d,]+원$/.test(m2), m2)
    const due2 = md(early(kdateOf(new Date(p2At).getTime() + 14 * 864e5), T3)) // ✏️ 정기 개선 2026-12-24 04:35: 공고 마지막 날과 비교 (예전: `md(kdateOf(new Date(p2At).getTime() + 14 * 864e5))`)
    const d2 = one(await it2.locator('[data-role-diff-due]').first().innerText().catch(() => ''))
    ok(`P2: 기한 이틀 안 → 노란 '${due2}까지 답하기'`, (await it2.locator('[data-role-diff-due="soon"]').count()) === 1 && (d2 === `${due2}까지 답하기` || d2 === '오늘까지 답하기'), d2)
    await w2.context().close()

    // ── 6. 근무자 P4 /me: 안내 공고는 예상 금액 숨김 → 금액 칩 없음
    const w4 = await mk(P4)
    await w4.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const it4 = w4.locator('[data-role-offer-item="안내"]')
    ok('P4 내 근무: 제안 카드 3개', (await w4.locator('[data-role-offer-item]').count()) === 3)
    ok('P4: 예상 금액 숨긴 안내 공고엔 금액 칩 없음 · 기한 칩은 있음', (await it4.count()) === 1 && (await it4.locator('[data-role-diff-money]').count()) === 0 && (await it4.locator('[data-role-diff-due]').count()) === 1)
    ok('P4: 운영 제안엔 금액 칩 있음', (await w4.locator('[data-role-offer-item="운영"] [data-role-diff-money]').count()) === 1)
    ok('360px 옆으로 안 밀림 (제안 3개)', await noSide(w4))
    await w4.context().close()

    // ── 7. 움직임 줄이기 (근무자): 비교 칩 움직임 없음
    const rw = await mk(P1, { reducedMotion: 'reduce' })
    await rw.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const wd = await rw.locator('[data-role-diff] > span').evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName + ' ' + getComputedStyle(e).animationDuration)).catch(() => ['?'])
    ok('움직임 줄이기: 비교 칩 움직임 없음', wd.length >= 3 && wd.every((d) => d.startsWith('none') || /\b0s\b|0\.0+1s/.test(d)), JSON.stringify(wd))
    await rw.context().close()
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
  console.log(fails ? `\n${fails} FAILED` : '\n== batch626: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
