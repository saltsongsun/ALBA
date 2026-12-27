// 묶음 650 (정기 개선 2026-12-27 12:35 UTC · KST 12/27 21:35)
// 기능(근무자 휴대폰 사용성) · 날짜마다 시간이 다른 공고 — 내 근무의 실제 시간을 카드에서 바로
//   - '예정된 근무' 목록 카드: 모든 날 일하는데 첫날 시간이 기본과 다르면 '⏰ 첫날 M/D(요) 10:00 ~ 15:00' (0.25초 톡 · 움직임 줄이기면 그냥 보임)
//   - 근무 가능한 날을 골랐으면 '내 근무일' 날짜 칩 안에 그날 시간 '19~22시' (title엔 전체 시간) · 기본 시간인 날 칩은 그대로
//   - 첫날이 기본 시간이거나 날짜별 시간이 없는 공고는 예전 그대로
// 디자인 · 날짜별 시간 목록(DayTimesRows): 일부 날만 일하면 내 근무일 줄만 펼치고 나머지는 '내 근무일 아닌 날 n일' 접기 (앱 공통 접기 화살표 0.2초)
//   - 내 근무일이 모두 기본 시간이면 '내 근무일은 모두 기본 시간이에요' · '다음 근무' 큰 카드 · 공고 화면(내 지원만) 둘 다
//   - 지원 안 한 사람·모든 날 일하는 사람은 예전 목록 그대로
// 회사별 자료 분리: 다른 근무자 화면엔 안 보임 · 관리자 A가 안 맡은 회사(둘째650) 공고는 안 열림 · 360px 옆으로 안 밀림
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 끝나면 만든 자료 지움
// node scripts/qa/batch650.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const fmt = (d) => `${md(d)}(${'일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()]})`
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const N = 'bbbbbbbb-0000-4000-8000-000000065001' // 근무자650 (오늘 근무 없음 → 가장 이른 근무가 '다음 근무' 큰 카드)
const CO2 = '99999999-0000-4000-8000-000000065002' // 둘째650 (관리자 A가 안 맡은 회사)
const jid = (n) => `cccccccc-0000-4000-8000-00000006500${n}`
const aid = (n) => `11111111-0000-4000-8000-00000006500${n}`
const trans = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e, '::before'); return `${s.transitionProperty} ${s.transitionDuration}` }).catch(() => '?') // 접기 화살표 (앱 공통 summary::before)

;(async () => {
  // 자정 근처는 피함 (날짜 계산)
  for (;;) { const m = kmin(); if (m >= 10 && m <= 1430) break; await wait(20e3) }
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  await rest('users', 'POST', { ...uw, id: N, name: '근무자650', phone: '01065000001', is_super: false, attendance: [], ratings: [] })
  await rest('companies', 'POST', { ...c1, id: CO2, company_name: '둘째650', seal_image: null, business_no: null, join_code: 'ZZZZ6502', created_at: at })
  const R = (a, n) => Array.from({ length: n }, (_, i) => day(a + i))
  const X = R(40, 5), Y = R(46, 3), Z = R(50, 4), Q = R(55, 2), P = R(58, 2), V = R(61, 2), S2 = R(64, 2)
  const mkJob = async (n, title, dates, extra = {}, avail = null, cid = C1, appStatus = 'approved') => {
    const job = { ...base, id: jid(n), company_id: cid, title, start_time: '09:00:00', end_time: '18:00:00', status: 'open', audience: 'worker', event_name: null, conditions: [], day_times: null, start_date: dates[0], end_date: dates[dates.length - 1], created_at: at, ...extra }
    await rest('jobs', 'POST', { ...job, applications: appStatus === 'approved' ? [{ status: 'approved' }] : [] })
    if (appStatus) await rest('applications', 'POST', { ...wa, id: aid(n), user_id: N, job_id: job.id, company_id: cid, status: appStatus, available_dates: avail, position: null, decided_at: at, created_at: at, job })
  }
  // 1 = '행사650 무대' X0~X4 09~18 · X1 19~22 · X2 9:30~18 · X3 22~다음날 06 · 내 근무일 X0·X1·X3 → '다음 근무' 큰 카드
  await mkJob(1, '행사650 무대', X, { day_times: { [X[1]]: { start: '19:00', end: '22:00' }, [X[2]]: { start: '09:30', end: '18:00' }, [X[3]]: { start: '22:00', end: '06:00' } } }, [X[0], X[1], X[3]])
  // 2 = '행사650 음향' Y0~Y2 모든 날 · 첫날 10~15 → 목록 카드 '⏰ 첫날 … 10:00 ~ 15:00'
  await mkJob(2, '행사650 음향', Y, { day_times: { [Y[0]]: { start: '10:00', end: '15:00' }, [Y[2]]: { start: '19:00', end: '22:00' } } })
  // 3 = '행사650 조명' Z0~Z3 · Z1 19~22 · Z3 13~17 · 내 근무일 Z0·Z1·Z2 → 칩 Z1 '19~22시'만
  await mkJob(3, '행사650 조명', Z, { day_times: { [Z[1]]: { start: '19:00', end: '22:00' }, [Z[3]]: { start: '13:00', end: '17:00' } } }, [Z[0], Z[1], Z[2]])
  // 4 = '행사650 안내' Q0~Q1 모든 날 · Q1만 19~22 (첫날은 기본 시간 → 줄 없음)
  await mkJob(4, '행사650 안내', Q, { day_times: { [Q[1]]: { start: '19:00', end: '22:00' } } })
  // 5 = '행사650 주차' P0~P1 날짜별 시간 없음 (예전 그대로)
  await mkJob(5, '행사650 주차', P)
  // 6 = 둘째650 공고 S0~S1 모든 날 · 첫날 08~12 (N은 확정 · 다른 회사 근무도 같은 줄 · A는 못 엶)
  await mkJob(6, '둘째650 무대', S2, { day_times: { [S2[0]]: { start: '08:00', end: '12:00' } } }, null, CO2)
  // 7 = '행사650 매표' V0~V1 · V1만 19~22 · 내 근무일 V0 (모두 기본 시간)
  await mkJob(7, '행사650 매표', V, { day_times: { [V[1]]: { start: '19:00', end: '22:00' } } }, [V[0]])

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = async (p, name, loc) => {
    if (!SHOTS) return
    try {
      if (loc) await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(450)
      const bx = loc ? await loc.boundingBox() : null
      await p.screenshot({ path: path.join(SHOTS, `${name}.png`), ...(bx ? { clip: { x: 0, y: Math.max(0, bx.y - 16), width: 360, height: Math.min(740, bx.height + 32) } } : {}) })
    } catch {}
  }
  const card = (p, n) => p.locator(`#work-${aid(n)}`)
  const h = (loc) => loc.evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 0)
  try {
    const n = await page(N)
    await n.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await card(n, 1).waitFor({ timeout: 15000 }).catch(() => {})
    // ── '다음 근무' 큰 카드 (공고 1 · 내 근무일 X0·X1·X3) ──
    const hl = card(n, 1).locator('[data-day-times-list]')
    ok("큰 카드: 날짜별 목록이 내 근무일로 나뉨 (data-day-times-mine=2)", (await hl.getAttribute('data-day-times-mine').catch(() => null)) === '2', await hl.getAttribute('data-day-times-mine').catch(() => 'none'))
    ok("큰 카드: 머리말 '날짜마다 시간이 달라요 · 3일' 그대로", one(await hl.locator('b').first().textContent().catch(() => '')) === '날짜마다 시간이 달라요 · 3일', one(await hl.locator('b').first().textContent().catch(() => '')))
    const oth = hl.locator('details[data-day-times-others]')
    ok("큰 카드: '내 근무일 아닌 날 1일' 접기 (닫혀 있음)", (await oth.getAttribute('data-day-times-others').catch(() => null)) === '1' && one(await oth.locator('summary').textContent().catch(() => '')).startsWith('내 근무일 아닌 날 1일') && !(await oth.evaluate((e) => e.open).catch(() => true)))
    ok('큰 카드: X1·X3 줄은 펼쳐져 보임', (await hl.locator(`[data-day-time="${X[1]}"]`).first().isVisible().catch(() => false)) && (await hl.locator(`[data-day-time="${X[3]}"]`).first().isVisible().catch(() => false)))
    ok("큰 카드: X3 줄 '22:00 ~ 다음날 06:00'", one(await hl.locator(`[data-day-time="${X[3]}"]`).first().innerText().catch(() => '')).includes('22:00 ~ 다음날 06:00'), one(await hl.locator(`[data-day-time="${X[3]}"]`).first().innerText().catch(() => '')))
    ok('큰 카드: X2(내 근무일 아님) 줄은 접힌 곳 안 · 안 보임', (await oth.locator(`[data-day-time="${X[2]}"]`).count()) === 1 && !(await oth.locator(`[data-day-time="${X[2]}"]`).isVisible().catch(() => true)))
    const chev = oth.locator('summary')
    ok('접기 화살표 하나 (앱 공통 · 0.2초 돌기)', /transform.* 0\.2s/.test(await trans(chev)) && !one(await chev.textContent().catch(() => '')).includes('›'), await trans(chev))
    await oth.locator('summary').click()
    await n.waitForTimeout(400)
    ok('접기 누르면 X2 줄 보임', await oth.locator(`[data-day-time="${X[2]}"]`).isVisible().catch(() => false))
    ok('큰 카드 내 근무일 칩엔 시간 없음 (위 목록이 있으니 그대로)', (await card(n, 1).locator('[data-my-day-time]').count()) === 0)
    await shot(n, '650-hero-mine', hl)
    // ── 목록 카드 2 (모든 날 · 첫날 10~15) ──
    const ft = card(n, 2).locator(`[data-up-first-time="${Y[0]}"]`)
    const ftx = one(await ft.textContent().catch(() => ''))
    ok("목록 카드: '⏰ 첫날 Y0 10:00 ~ 15:00'", ftx === `⏰ 첫날 ${fmt(Y[0])} 10:00 ~ 15:00`, ftx)
    ok('첫날 줄 0.25초 톡', /^pop 0.25s/.test(await anim(ft)), await anim(ft))
    const fh = await h(ft)
    ok('첫날 줄 한 줄 (360px · 높이 ≤ 20px)', fh > 0 && fh <= 20, `${fh}px`)
    ok('공고 2 카드엔 날짜 칩 없음 (모든 날 일함 · 그대로)', (await card(n, 2).locator('[data-my-days]').count()) === 0)
    await shot(n, '650-first-time', card(n, 2))
    // ── 목록 카드 3 (고른 날 Z0·Z1·Z2) ──
    const z1 = card(n, 3).locator(`[data-my-day-time="${Z[1]}"]`)
    ok("칩 Z1 안에 '19~22시'", one(await z1.textContent().catch(() => '')) === '19~22시', one(await z1.textContent().catch(() => '')))
    ok('칩 Z0·Z2(기본 시간)엔 시간 없음', (await card(n, 3).locator(`[data-my-day-time="${Z[0]}"], [data-my-day-time="${Z[2]}"]`).count()) === 0)
    ok('Z3(내 근무일 아님) 칩 없음', (await card(n, 3).locator(`[data-my-day="${Z[3]}"]`).count()) === 0)
    const zc = card(n, 3).locator(`[data-my-day="${Z[1]}"]`)
    ok("칩 title에 전체 시간 '19:00 ~ 22:00'", ((await zc.getAttribute('title').catch(() => '')) ?? '').includes(`${fmt(Z[1])} 19:00 ~ 22:00`), await zc.getAttribute('title').catch(() => ''))
    const zh = await h(zc)
    ok('시간 든 칩도 한 줄 (높이 ≤ 26px)', zh > 0 && zh <= 26, `${zh}px`)
    ok('고른 날 카드엔 첫날 줄 없음 (칩에 시간이 보이니)', (await card(n, 3).locator('[data-up-first-time]').count()) === 0)
    await shot(n, '650-chip-time', card(n, 3).locator('[data-my-days]'))
    // ── 4 (첫날 기본) · 5 (날짜별 시간 없음) · 6 (다른 회사) · 7 (고른 날 모두 기본) ──
    ok('공고 4 (첫날 기본 시간): 첫날 줄 없음', (await card(n, 4).count()) === 1 && (await card(n, 4).locator('[data-up-first-time]').count()) === 0)
    ok('공고 5 (날짜별 시간 없음): 첫날 줄·칩 시간 없음', (await card(n, 5).count()) === 1 && (await card(n, 5).locator('[data-up-first-time], [data-my-day-time]').count()) === 0)
    ok("둘째650 공고 카드: '⏰ 첫날 … 08:00 ~ 12:00'", one(await card(n, 6).locator('[data-up-first-time]').textContent().catch(() => '')) === `⏰ 첫날 ${fmt(S2[0])} 08:00 ~ 12:00`, one(await card(n, 6).locator('[data-up-first-time]').textContent().catch(() => '')))
    ok('공고 7 (고른 날 모두 기본): 칩 시간 없음', (await card(n, 7).locator('[data-my-day]').count()) === 1 && (await card(n, 7).locator('[data-my-day-time]').count()) === 0)
    ok('/me 360px 옆으로 안 밀림', await noSide(n))
    // ── 공고 화면 (N · 내 지원) ──
    await n.goto(`${D}/jobs/${jid(1)}`, { waitUntil: 'networkidle' })
    const jl = n.locator('[data-day-times-list]').first()
    await jl.waitFor({ timeout: 10000 }).catch(() => {})
    ok('공고 화면(내 지원 X0·X1·X3): 내 근무일 2줄 + 접기 1일', (await jl.getAttribute('data-day-times-mine').catch(() => null)) === '2' && (await jl.locator('details[data-day-times-others="1"]').count()) === 1)
    ok('공고 화면 360px 옆으로 안 밀림', await noSide(n))
    await n.goto(`${D}/jobs/${jid(7)}`, { waitUntil: 'networkidle' })
    const jl7 = n.locator('[data-day-times-list]').first()
    await jl7.waitFor({ timeout: 10000 }).catch(() => {})
    ok("공고 7: '내 근무일은 모두 기본 시간이에요' + 접기 1일", one(await jl7.locator('[data-day-times-mine-none]').textContent().catch(() => '')) === '내 근무일은 모두 기본 시간이에요' && (await jl7.locator('details[data-day-times-others="1"]').count()) === 1)
    await shot(n, '650-job-none', jl7)
    await n.goto(`${D}/jobs/${jid(2)}`, { waitUntil: 'networkidle' })
    const jl2 = n.locator('[data-day-times-list]').first()
    await jl2.waitFor({ timeout: 10000 }).catch(() => {})
    ok('공고 2 (모든 날 일함): 예전 목록 그대로 (나누지 않음)', (await jl2.count()) === 1 && (await jl2.getAttribute('data-day-times-mine').catch(() => 'x')) === null && (await jl2.locator('details[data-day-times-others]').count()) === 0)
    // ── 다른 근무자 W: 지원 안 한 공고 → 예전 목록 · /me에 N 자료 없음 ──
    const w = await page(W)
    await w.goto(`${D}/jobs/${jid(1)}`, { waitUntil: 'networkidle' })
    const wl = w.locator('[data-day-times-list]').first()
    await wl.waitFor({ timeout: 10000 }).catch(() => {})
    ok('W(지원 안 함): 3일 모두 펼친 예전 목록', (await wl.getAttribute('data-day-times-mine').catch(() => 'x')) === null && (await wl.locator('details[data-day-times-others]').count()) === 0 && (await wl.locator('[data-day-time]').count()) === 3)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const wt = one(await w.locator('main').innerText().catch(() => ''))
    ok('W /me: 근무자650의 공고·첫날 줄 없음', !wt.includes('행사650') && !wt.includes('둘째650') && (await w.locator(`[data-up-first-time="${Y[0]}"], [data-my-day-time="${Z[1]}"]`).count()) === 0)
    // ── 관리자 A: 안 맡은 회사(둘째650) 공고 ──
    const a = await page(A, { company: C1 })
    const r = await a.goto(`${D}/admin/jobs/${jid(6)}`, { waitUntil: 'networkidle' })
    const at6 = one(await a.locator('body').innerText().catch(() => ''))
    ok('A: 둘째650 공고 안 열림', r?.status() === 404 || !at6.includes('둘째650 무대'), String(r?.status()))
    // ── 움직임 줄이기 ──
    const nr = await page(N, { reduce: true })
    await nr.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const ftr = card(nr, 2).locator('[data-up-first-time]')
    await ftr.waitFor({ timeout: 10000 }).catch(() => {})
    ok('움직임 줄이기: 첫날 줄 그냥 보임', (await ftr.count()) === 1 && /^none/.test(await anim(ftr)), await anim(ftr))
    const chr = card(nr, 1).locator('details[data-day-times-others] summary')
    ok('움직임 줄이기: 화살표 안 돎', /none|0s|1e-05s/.test(await trans(chr)), await trans(chr))
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message.slice(0, 300))
  } finally {
    await b.close()
    // ── 정리 ──
    for (let k = 1; k <= 7; k++) {
      await rest(`applications?id=eq.${aid(k)}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${jid(k)}`, 'DELETE').catch(() => {})
    }
    await rest(`users?id=eq.${N}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${CO2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch650: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
