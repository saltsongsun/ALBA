// 묶음 625 (정기 개선 2026-12-22 23:35): 역할 공고의 '역할' 칩 — 근무자 '내 근무' 카드 · 지난 근무 · 관리자 첫 화면
// 근무자 /me (360px)
//   - 오늘 근무 카드 · 예정된 근무 카드 · 확정 대기 카드 제목 뒤에 역할 칩 ('설치' · '운영' · '주차' · '안내')
//   - 역할 줄이 없는 예전 공고는 칩 없음 · 칩이 카드 밖으로 안 나감 · 360px 옆으로 안 밀림
//   - 오늘 근무가 없으면 크게 보이는 '다음 근무' 카드에도 역할 칩
//   - 움직임 줄이기면 칩 움직임 없음
// 근무자 지난 근무 (/me/history): 그 공고 카드 제목 뒤에 역할 칩 ('철수')
// 관리자 첫 화면: 오늘 근무 · 진행 공고 카드 · 인원이 모자라요 줄에 역할 칩 + 설명 '이 행사 역할 n개' (이 회사 공고만 셈)
// 회사별 자료 분리: 다른 회사 대표 첫 화면엔 자기 공고 칩만 · 같은 행사 이름이라도 우리 역할을 세지 않음
// node scripts/qa/batch625.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6250000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const P1 = id('bbbbbbbb', 1), P2 = id('bbbbbbbb', 2)
const [JT, JA, JB, JW, JN, JH, JX, JF] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('cccccccc', n))
const EVENT = '겨울 축제625'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const role = (r) => [{ label: '역할', value: r }]
const TIP2 = '이 행사 역할 2개 · 역할마다 시간·급여·인원이 따로예요'
const TIP1 = '역할마다 시간·급여·인원이 따로예요'

;(async () => {
  const T0 = kday(0), T3 = kday(3), T4 = kday(4), T5 = kday(5), TP = kday(-3)
  const at = new Date(Date.now() - 6 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [JT, JA, JB, JW, JN, JH, JX, JF]
  const apps = {}

  // ── 준비: 보통 관리자 N (C1) · 다른 회사 대표 O (C3) · 근무자 P1 (여러 역할) · 근무자 P2 (오늘 근무 없음)
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사625', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자625', phone: '01062500001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표625', phone: '01062500002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [u, nm, ph] of [[P1, '근무자625', '01062500010'], [P2, '근무자625둘', '01062500011']])
    await rest('users', 'POST', { ...ub, id: u, name: nm, phone: ph, nickname: null, photo_at: '2026-10-01T00:00:00Z', bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const coName = { [C1]: c1.company_name, [C3]: '남의회사625' }
  const mkJob = (jid, co, o) =>
    rest('jobs', 'POST', {
      ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, created_by: co === C3 ? O : N, event_name: EVENT, title: `${EVENT} 스태프`,
      status: 'open', pay_type: 'hourly', daily_wage: null, hourly_wage: 11000, headcount: 5, hidden_fields: [], required_docs: [], auto_approve: false,
      applications: [], attendance: [], created_at: at, gps_required: false, audience: 'worker', ...o,
    })
  // 같은 행사(C1): 오늘 설치 · T3 운영·주차 (같은 날 → 역할 2개) · T4 안내 (지원만) · T5 역할 없는 예전 공고 · 지난 철수 / 다른 회사 같은 이름 행사의 조명 (T3)
  await mkJob(JT, C1, { conditions: role('설치'), start_date: T0, end_date: T0, start_time: '00:00:00', end_time: '23:59:00' })
  await mkJob(JA, C1, { conditions: role('운영'), start_date: T3, end_date: T3, start_time: '12:00:00', end_time: '20:00:00' })
  await mkJob(JB, C1, { conditions: role('주차'), start_date: T3, end_date: T3, start_time: '07:00:00', end_time: '10:00:00' })
  await mkJob(JW, C1, { conditions: role('안내'), start_date: T4, end_date: T4, start_time: '10:00:00', end_time: '14:00:00' })
  await mkJob(JN, C1, { title: `${EVENT} 예전 공고`, conditions: [], start_date: T5, end_date: T5, start_time: '09:00:00', end_time: '18:00:00' })
  await mkJob(JH, C1, { conditions: role('철수'), start_date: TP, end_date: TP, start_time: '18:00:00', end_time: '22:00:00', status: 'closed' })
  await mkJob(JX, C3, { title: `${EVENT} 조명팀`, conditions: role('조명'), start_date: T3, end_date: T3, start_time: '12:00:00', end_time: '20:00:00' })
  await mkJob(JF, C1, { conditions: role('물품'), start_date: T4, end_date: T4, start_time: '08:00:00', end_time: '12:00:00' })
  const full = {}
  for (const j of jobs) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  const uRow = {}
  for (const u of [P1, P2]) { const { attendance: _x, ratings: _y, ...r } = (await rest(`users?id=eq.${u}`))[0]; uRow[u] = r }
  let an = 0
  for (const [uid, job, status] of [[P1, JT, 'approved'], [P1, JA, 'approved'], [P1, JB, 'approved'], [P1, JW, 'applied'], [P1, JN, 'approved'], [P1, JH, 'approved'], [P2, JF, 'approved']]) {
    const aid = id('eeeeeeee', ++an)
    apps[`${uid}|${job}`] = aid
    await rest('applications', 'POST', { id: aid, company_id: full[job].company_id, job_id: job, user_id: uid, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: status === 'approved' ? at : null, created_at: at, job: full[job], user: uRow[uid] })
  }
  await rest('attendance', 'POST', {
    id: id('dddddddd', 1), company_id: C1, job_id: JH, user_id: P1, work_date: TP, clock_in: kst(TP, '18:00'), clock_out: kst(TP, '22:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
    confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    job: full[JH], user: uRow[P1],
  })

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
  const attr = (loc, a) => loc.first().getAttribute(a).catch(() => null)
  const tags = (loc) => loc.locator('[data-role-tag]').evaluateAll((els) => els.map((e) => e.getAttribute('data-role-tag'))).catch(() => [])
  const inside = async (chip, box) => {
    const c = await chip.first().boundingBox().catch(() => null), k = await box.boundingBox().catch(() => null)
    return !!c && !!k && c.x >= k.x - 0.5 && c.x + c.width <= k.x + k.width + 0.5
  }
  const center = (loc) => loc.first().evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' })).catch(() => {})

  try {
    // ── 1. 근무자 /me (오늘 근무 있음)
    const w = await mk(P1)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const today = w.locator('[data-today-card]').filter({ has: w.locator(`a[data-today-title][href="/jobs/${JT}"]`) })
    ok('내 근무: 오늘 근무 카드 보임', (await today.count()) === 1)
    ok("오늘 근무 카드: 제목 뒤 역할 칩 '설치'", (await tags(today)).join(',') === '설치', JSON.stringify(await tags(today)))
    const h3 = one(await today.locator('h3').first().innerText().catch(() => ''))
    ok("오늘 근무 카드: 제목 줄 '… 스태프 › 설치'", h3.endsWith('설치') && h3.includes(`${EVENT} 스태프`), h3)
    ok('오늘 근무 카드: 칩이 카드 안에', await inside(today.locator('[data-role-tag]'), today.first()))
    const wa = w.locator(`#work-${apps[`${P1}|${JA}`]}`), wb = w.locator(`#work-${apps[`${P1}|${JB}`]}`), wn = w.locator(`#work-${apps[`${P1}|${JN}`]}`)
    ok("예정된 근무: 운영 카드 칩 '운영'", (await tags(wa)).join(',') === '운영', JSON.stringify(await tags(wa)))
    ok("예정된 근무: 주차 카드 칩 '주차'", (await tags(wb)).join(',') === '주차', JSON.stringify(await tags(wb)))
    ok('예정된 근무: 역할 없는 예전 공고 카드엔 칩 없음', (await wn.count()) === 1 && (await wn.locator('[data-role-tag]').count()) === 0)
    ok('예정된 근무: 칩이 카드 안에', await inside(wa.locator('[data-role-tag]'), wa))
    const ww = w.locator(`#wait-${apps[`${P1}|${JW}`]}`)
    ok("확정 대기 카드: 칩 '안내'", (await tags(ww)).join(',') === '안내', JSON.stringify(await tags(ww)))
    ok('확정 대기 카드: 칩 설명 (시간·급여가 따로)', (await attr(ww.locator('[data-role-tag]'), 'title')) === '역할마다 시간·급여가 따로예요')
    const anim = await today.locator('[data-role-tag]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    const animDur = await today.locator('[data-role-tag]').first().evaluate((e) => getComputedStyle(e).animationDuration).catch(() => '?')
    ok('역할 칩 톡 움직임 (0.25초)', anim !== 'none' && anim !== '?' && animDur === '0.25s', `${anim} ${animDur}`)
    ok('내 근무: 다른 사람 근무(물품) 칩 안 보임', !(await tags(w.locator('main'))).includes('물품'))
    ok('360px 옆으로 안 밀림 (내 근무)', await noSide(w))
    await center(today)
    await w.waitForTimeout(450)
    await shot(w, '625-1-me-today-role')
    await center(wa)
    await w.waitForTimeout(450)
    await shot(w, '625-2-me-upcoming-role')

    // ── 2. 움직임 줄이기: 칩 움직임 없음
    const rm = await mk(P1, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const durs = await rm.locator('[data-role-tag]').evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName + ' ' + getComputedStyle(e).animationDuration)).catch(() => ['?'])
    ok('움직임 줄이기: 역할 칩 움직임 없음', durs.length >= 3 && durs.every((d) => d.startsWith('none') || /\b0s\b|0\.0+1s/.test(d)), JSON.stringify(durs))
    await rm.context().close()

    // ── 3. 지난 근무 (/me/history): 철수
    await w.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    const hj = w.locator(`[data-history-job="${JH}"]`)
    ok("지난 근무: 철수 공고 카드 칩 '철수'", (await tags(hj)).join(',') === '철수', JSON.stringify(await tags(hj)))
    ok('지난 근무: 제목 링크는 그대로 (공고 주소)', (await attr(hj.locator('a[data-history-title]'), 'href')) === `/jobs/${JH}`)
    ok('360px 옆으로 안 밀림 (지난 근무)', await noSide(w))
    await center(hj)
    await w.waitForTimeout(450)
    await shot(w, '625-3-history-role')
    await w.context().close()

    // ── 4. 근무자 P2 (오늘 근무 없음) → 크게 보이는 '다음 근무' 카드에 칩
    const w2 = await mk(P2)
    await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const nx = w2.locator('[data-next-work]')
    ok("다음 근무 카드: 칩 '물품'", (await tags(nx)).join(',') === '물품', JSON.stringify(await tags(nx)))
    ok('다음 근무 카드: 칩이 카드 안에 · 360px 옆으로 안 밀림', (await inside(nx.locator('[data-role-tag]'), nx)) && (await noSide(w2)))
    await w2.context().close()

    // ── 5. 관리자 첫 화면 (C1)
    const ad = await mk(N)
    await ad.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const dash = ad.locator('[data-dash-active]')
    const card = (jid) => dash.locator(`a[href="/admin/jobs/${jid}"]`)
    ok("진행 공고: 운영 칩 + 설명 '이 행사 역할 2개' (같은 날 운영·주차)", (await attr(card(JA).locator('[data-role-tag]'), 'data-role-tag')) === '운영' && (await attr(card(JA).locator('[data-role-tag]'), 'title')) === TIP2, await attr(card(JA).locator('[data-role-tag]'), 'title'))
    ok("진행 공고: 주차 칩도 '이 행사 역할 2개'", (await attr(card(JB).locator('[data-role-tag]'), 'title')) === TIP2)
    ok('진행 공고: 날짜가 안 겹치는 설치(오늘)는 개수 없이', (await attr(card(JT).locator('[data-role-tag]'), 'title')) === TIP1, await attr(card(JT).locator('[data-role-tag]'), 'title'))
    ok('진행 공고: 역할 없는 예전 공고엔 칩 없음', (await card(JN).count()) === 1 && (await card(JN).locator('[data-role-tag]').count()) === 0)
    ok('진행 공고: 다른 회사 공고(조명) 안 보임', (await ad.locator(`a[href^="/admin/jobs/${JX}"]`).count()) === 0 && !(await tags(ad.locator('main'))).includes('조명'))
    const tj = ad.locator(`[data-today-job]#today-${JT}`)
    ok("오늘 근무 카드: 칩 '설치'", (await tags(tj)).join(',') === '설치', JSON.stringify(await tags(tj)))
    const sh = ad.locator('li').filter({ has: ad.locator(`a[href="/admin/jobs/${JT}?tab=apps"]`) }).filter({ has: ad.locator('[data-short-gap]') })
    ok("인원이 모자라요 줄: 설치 칩 (이름이 줄어도 칩은 그대로)", (await sh.count()) === 0 || ((await tags(sh.first())).join(',') === '설치' && (await inside(sh.first().locator('[data-role-tag]'), sh.first()))), `${await sh.count()}`)
    ok('360px 옆으로 안 밀림 (관리자 첫 화면)', await noSide(ad))
    await center(card(JA))
    await ad.waitForTimeout(500)
    await shot(ad, '625-4-admin-dash-role')
    await ad.context().close()

    // ── 6. 다른 회사 대표 (C3): 자기 공고(조명)만 · 같은 이름 행사라도 우리 역할을 세지 않음
    const ot = await mk(O)
    await ot.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const otTags = await tags(ot.locator('main'))
    ok("다른 회사 대표 첫 화면: 역할 칩은 자기 공고 '조명'만", otTags.length >= 1 && otTags.every((r) => r === '조명'), JSON.stringify(otTags))
    ok('다른 회사 대표: 우리 공고(운영·주차·설치) 안 보임', (await ot.locator(`a[href^="/admin/jobs/${JA}"], a[href^="/admin/jobs/${JB}"], a[href^="/admin/jobs/${JT}"]`).count()) === 0)
    ok('다른 회사 대표: 조명 설명에 개수 없음 (우리 운영·주차를 세지 않음)', (await attr(ot.locator(`[data-dash-active] a[href="/admin/jobs/${JX}"] [data-role-tag]`), 'title')) === TIP1)
    await ot.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const y of ((await rest('attendance')) ?? []).filter((a) => jobs.includes(a.job_id))) await rest(`attendance?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('applications')) ?? []).filter((a) => jobs.includes(a.job_id) || a.user_id === P1 || a.user_id === P2)) await rest(`applications?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('jobs')) ?? []).filter((j) => jobs.includes(j.id) || j.event_name === EVENT)) await rest(`jobs?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const u of [P1, P2, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`audit_logs?company_id=eq.${C3}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch625: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
