// 묶음 644 (정기 개선 2026-12-26 08:35 UTC · KST 12/26 17:35)
// 기능(관리자 현장) · 홈 '집결 장소 없음 · 오늘 근무'는 오늘 시작 시각 전까지만 (이미 시작했으면 급한 줄로 안 남음)
//   - 오늘 시작 전: '오늘 근무'(빨강) · 이미 시작한 하루짜리: 줄 없음 · 이미 시작했는데 내일도 이어짐: '내일 근무'(주황)
// 기능(여러 회사) · 다른 회사 칩 '집결 없음 n' (그 회사 오늘 시작 전·내일 근무에 확정자가 있는데 집결 장소가 빈 공고 · 오늘이면 빨강, 내일만이면 주황)
//   - 집결을 적으면 줄어듦 · 같은 뜻인 '내일 행사'/'오늘 행사' 칩은 줄임 · 내가 안 맡은 회사는 안 보임
// 디자인·인터랙션 · 공고 수정에서 집결 장소가 비어 있으면 이 회사 지난 공고의 집결 장소 '최근' 칩 (누르면 칸에 들어가고 ✓ 0.2초 톡 · 이미 적혀 있으면 없음)
//   움직임 줄이기면 ✓ 톡 없음 · 360px 옆으로 안 밀림
// 회사별 자료 분리: 다른 회사 공고의 집결 장소는 칩에 안 나옴 · 다른 회사 공고 줄은 우리 할 일에 안 섞임
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch644.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const crypto = require('node:crypto')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-000000064401'
const jid = (n) => `cccccccc-0000-4000-8000-00000006440${n}`
const aid = (n) => `11111111-0000-4000-8000-00000006440${n}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00`
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  // 자정 근처는 피함 (오늘·내일 계산)
  for (;;) { const m = kmin(); if (m >= 10 && m <= 1430) break; await wait(20e3) }
  // 오늘 시작 전 공고를 만들 수 있는 시각인지 (시작을 지금부터 40분 뒤로 · 23:20 넘으면 오늘 시작 전 확인은 건너뜀)
  const early = kmin() + 40 <= 23 * 60 + 58 - 30
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const keepJ = { meeting_point: j0.meeting_point, start_time: j0.start_time, end_time: j0.end_time, start_date: j0.start_date, end_date: j0.end_date }
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째644', seal_image: null, business_no: null, join_code: 'ZZZZ6441', created_at: at })
  // 관리자 A가 둘째644도 맡음 (오래전에 합류 — '새로 합류' 꼬리표가 붙지 않게)
  await rest('company_members', 'POST', { company_id: C2, user_id: A, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  const mkJob = async (n, title, extra = {}, approved = true, co = C1) => {
    const job = { ...base, id: jid(n), company_id: co, title, start_date: day(0), end_date: day(0), status: 'open', meeting_point: null, created_at: at, ...extra }
    await rest('jobs', 'POST', { ...job, applications: approved ? [{ status: 'approved' }] : [] })
    if (approved) await rest('applications', 'POST', { ...wa, id: aid(n), job_id: job.id, company_id: co, status: 'approved', available_dates: null, position: null, job })
  }
  // 우리 회사(C1): J = 오늘 시작 전 · 1 = 오늘 이미 시작한 하루짜리 · 2 = 오늘 시작해서 내일까지 · 3·4 = 끝난 공고(집결 적힘 · 최근 칩)
  const startAhead = hm(Math.min(kmin() + 40, 23 * 60 + 58))
  await rest(`jobs?id=eq.${J}`, 'PATCH', { meeting_point: null, start_date: day(0), end_date: day(0), start_time: startAhead, end_time: '23:59:00' })
  await mkJob(1, '오늘 시작함644', { start_time: '00:00:00', end_time: '23:59:00' })
  await mkJob(2, '이틀 행사644', { start_time: '00:00:00', end_time: '23:59:00', end_date: day(1) })
  await mkJob(3, '지난 행사A644', { start_date: day(-5), end_date: day(-5), status: 'closed', meeting_point: '정문 앞 시계탑644', created_at: new Date(Date.now() - 10e3).toISOString() }, false)
  await mkJob(4, '지난 행사B644', { start_date: day(-6), end_date: day(-6), status: 'closed', meeting_point: '후문 주차장644', created_at: new Date(Date.now() - 20e3).toISOString() }, false)
  // 둘째644(C2): 5 = 내일 · 집결 없음 · 확정 1 / 6 = 오늘 시작 전 (뒤에서 추가) / 7 = 끝난 공고(집결 적힘 · 우리 칩에 섞이면 안 됨)
  await mkJob(5, '둘째 내일644', { start_date: day(1), end_date: day(1) }, true, C2)
  await mkJob(7, '둘째 지난644', { start_date: day(-3), end_date: day(-3), status: 'closed', meeting_point: '둘째 집결644', created_at: new Date().toISOString() }, false, C2)

  const b = await chromium.launch()
  const errs = []
  const page = async (opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const row = (p, id) => p.locator(`[data-todo="meeting-${id}"]`)
  const chip = (p) => p.locator('[data-other-companies] form').filter({ has: p.locator('[data-other-name="둘째644"]') })

  try {
    // ── 1. 우리 회사 할 일 ──
    const a = await page()
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    if (early) {
      const t0 = one(await row(a, J).textContent().catch(() => '')) // 상황 칸이 접혀 있어도 읽게 (가장 급한 칸만 펼쳐짐)
      ok("오늘 시작 전 공고: '집결 장소 없음 · 오늘 근무' (빨강) — 예전 그대로", t0.startsWith('집결 장소 없음 · 오늘 근무') && (await row(a, J).locator('b.text-rose-600').count()) === 1, t0)
    } else ok('(23:20 넘어서 오늘 시작 전 확인은 건너뜀)', true)
    ok('오늘 이미 시작한 하루짜리 공고는 집결 줄 없음 (공고 화면·목록 배지는 그대로)', (await row(a, jid(1)).count()) === 0)
    const t2 = one(await row(a, jid(2)).textContent().catch(() => ''))
    ok("이미 시작했는데 내일도 이어지면 '집결 장소 없음 · 내일 근무' (주황) · 공고 이름", t2.startsWith('집결 장소 없음 · 내일 근무') && t2.includes('이틀 행사644') && (await row(a, jid(2)).locator('b.text-amber-700').count()) === 1, t2)
    ok('누르면 공고 고치기의 집결 칸으로', (await row(a, jid(2)).locator('a').first().getAttribute('href').catch(() => '')) === `/admin/jobs/${jid(2)}/edit#meeting_point`)
    ok('다른 회사 공고 줄은 우리 할 일에 안 섞임', (await row(a, jid(5)).count()) === 0 && !(await a.locator('[data-todo]').allInnerTexts()).join(' ').includes('둘째 내일644'))

    // ── 2. 다른 회사 칩 '집결 없음' ──
    const c = chip(a)
    const m1 = c.locator('[data-other-meet]')
    const ct1 = one(await c.innerText().catch(() => ''))
    ok("다른 회사 칩: '둘째644 집결 없음 1' (내일만 → 주황) · 제목 '다른 회사에 확인할 일'", (await m1.count()) === 1 && (await m1.getAttribute('data-other-meet')) === '1' && (await m1.locator('b.text-amber-600').count()) === 1 && (await m1.getAttribute('data-other-meet-today')) === null && one(await a.locator('[data-other-companies] > span').first().innerText()).includes('다른 회사에 확인할 일'), ct1)
    ok("같은 뜻인 '내일 행사' 칩은 줄임", !ct1.includes('내일 행사'), ct1)
    ok('길게 누르면 뜻 (title)', ((await m1.getAttribute('title')) ?? '').includes('내일 근무 확정자가 있는데 집결 장소가 비어 있는 공고 1개'), await m1.getAttribute('title'))
    ok('칩은 처음 보일 때 0.25초 톡 · 360px 옆으로 안 밀림', (await anim(m1)).startsWith('pop 0.25s') && (await noSide(a)), await anim(m1))
    if (SHOTS) {
      await a.locator('[data-other-companies]').screenshot({ path: `${SHOTS}/644-other-meet.png` }).catch(() => {})
      // 할 일 '출근 전' 칸을 펼친 화면 (오늘 시작 전 · 내일 근무 줄)
      if (!(await a.locator('details[data-todo-sit="before"]').evaluate((d) => d.open).catch(() => true))) await a.locator('[data-todo-sit-btn="before"]').click().catch(() => {})
      await a.waitForTimeout(400)
      await a.locator('[data-todo-panel="before"]').evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {})
      await a.waitForTimeout(300)
      await a.screenshot({ path: `${SHOTS}/644-todo-before.png` }).catch(() => {})
    }

    if (early) {
      await mkJob(6, '둘째 오늘644', { start_time: startAhead, end_time: '23:59:00' }, true, C2)
      await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const m2 = chip(a).locator('[data-other-meet]')
      const ct2 = one(await chip(a).innerText().catch(() => ''))
      ok("오늘 시작 전 공고가 생기면 '집결 없음 2' (빨강) · '오늘 행사' 칩은 줄임", (await m2.getAttribute('data-other-meet').catch(() => '')) === '2' && (await m2.locator('b.text-rose-600').count()) === 1 && (await m2.getAttribute('data-other-meet-today')) === '' && !ct2.includes('오늘 행사'), ct2)
      await rest(`jobs?id=eq.${jid(6)}`, 'PATCH', { start_time: '00:00:00' })
      await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      ok('그 오늘 공고가 이미 시작했으면 안 셈 (다시 1 · 주황)', (await chip(a).locator('[data-other-meet]').getAttribute('data-other-meet').catch(() => '')) === '1' && (await chip(a).locator('[data-other-meet] b.text-amber-600').count()) === 1)
    } else ok('(23:20 넘어서 오늘 시작 전 칩 확인은 건너뜀)', true)
    await rest(`jobs?id=eq.${jid(5)}`, 'PATCH', { meeting_point: '08:30 둘째 정문' })
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    ok("집결을 적으면 '집결 없음' 칩 없음", (await chip(a).locator('[data-other-meet]').count()) === 0)

    // ── 3. 공고 수정 '최근' 칩 ──
    await a.goto(`${D}/admin/jobs/${jid(2)}/edit`, { waitUntil: 'networkidle' })
    const fold = a.locator('#meeting_point').locator('xpath=ancestor::details[1]')
    if (!(await fold.evaluate((d) => d.open).catch(() => true))) await fold.locator('summary').click()
    const rc = a.locator('[data-recent="meeting_point"]')
    const items = (await rc.locator('button').allTextContents().catch(() => [])).map(one)
    ok("집결이 비었으면 '최근' 칩: 이 회사 지난 공고 집결 2개 (최근 것부터)", (await rc.count()) === 1 && items.length === 2 && items[0] === '정문 앞 시계탑644' && items[1] === '후문 주차장644', JSON.stringify(items))
    ok('다른 회사 공고의 집결 장소는 안 나옴', !items.some((t) => t.includes('둘째')), JSON.stringify(items))
    await rc.locator('button').first().click()
    await a.waitForTimeout(60)
    const v = await a.locator('#meeting_point').inputValue()
    const ck = rc.locator('[data-recent-check]')
    ok('누르면 칸에 들어가고 고른 칩에 ✓ (0.2초 톡)', v === '정문 앞 시계탑644' && (await ck.count()) === 1 && (await anim(ck)).includes('0.2s') && !(await anim(ck)).startsWith('none') && (await rc.locator('button').first().getAttribute('aria-pressed')) === 'true', `${v} ${await anim(ck)}`)
    ok('공고 수정 360px 옆으로 안 밀림', await noSide(a))
    if (SHOTS) {
      // 아래 저장 줄에 가리지 않게 화면 가운데로
      await rc.evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {})
      await a.waitForTimeout(400)
      await a.screenshot({ path: `${SHOTS}/644-edit-recent.png` }).catch(() => {})
    }

    // 움직임 줄이기: ✓는 그냥 나타남
    const r = await page({ reducedMotion: 'reduce' })
    await r.goto(`${D}/admin/jobs/${jid(2)}/edit`, { waitUntil: 'networkidle' })
    const rf = r.locator('#meeting_point').locator('xpath=ancestor::details[1]')
    if (!(await rf.evaluate((d) => d.open).catch(() => true))) await rf.locator('summary').click()
    await r.locator('[data-recent="meeting_point"] button').nth(1).click()
    ok('움직임 줄이기: 칸에 들어가고 ✓는 톡 없이', (await r.locator('#meeting_point').inputValue()) === '후문 주차장644' && (await anim(r.locator('[data-recent-check]'))).startsWith('none'))

    // 집결이 적혀 있으면 칩 없음
    await rest(`jobs?id=eq.${jid(2)}`, 'PATCH', { meeting_point: '09:00 이틀 정문' })
    await a.goto(`${D}/admin/jobs/${jid(2)}/edit`, { waitUntil: 'networkidle' })
    ok("집결 장소가 이미 적혀 있으면 '최근' 칩 없음", (await a.locator('[data-recent="meeting_point"]').count()) === 0 && (await a.locator('#meeting_point').inputValue()) === '09:00 이틀 정문')
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    ok('집결을 적은 공고의 할 일 줄도 없음', (await row(a, jid(2)).count()) === 0)
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (let n = 1; n <= 7; n++) {
      await rest(`applications?id=eq.${aid(n)}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${jid(n)}`, 'DELETE').catch(() => {})
    }
    await rest(`jobs?id=eq.${J}`, 'PATCH', keepJ).catch(() => {})
    await rest(`company_members?company_id=eq.${C2}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch644: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
