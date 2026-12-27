// 묶음 649 (정기 개선 2026-12-27 08:35 UTC · KST 12/27 17:35)
// 기능(관리자 현장 운영) · 출석 체크 탭: 날짜마다 시간이 다른 공고는 고른 날의 공고 시간(이날 시간)으로 '근무시간 변경'·'출퇴근 등록' 칸을 채움
//   - 출근 기록이 아직 없는 날도 시간 변경 시작 칸 = 그날 시작 (예전: 공고 기본 시작) · 출퇴근 등록 출근 칸도 그날 시작
//   - 그날 동의받은 시간 변경이 있으면 그 시간이 먼저 (예전 그대로)
// 디자인 · 날짜 칩 안에 그날 시간 '19~22시' (출석 체크 탭 · 지원자 탭) + 칩 아래 '이날 시간' 줄 (날짜를 바꾸면 0.25초 톡 · 움직임 줄이기면 그냥 보임)
//   - 그날만 다르면 '⏰ M/D(요) 19:00 ~ 22:00 · 기본 09:00 ~ 18:00' · 기본 시간인 날은 '기본 시간 … · 시간 다른 날 n일' · 동의받은 변경이 있으면 '· 지금 … 적용 중'
//   - 날짜별 시간이 없는 공고는 예전 그대로 (칩 시간·줄 없음)
//   - 시간 막대(DayTrack) 점: 끝나기 직전·막 시작했을 때도 막대 안에 머묾 (예전: 반쪽이 360px 화면 밖으로 · audit-fresh SPILL)
// 회사별 자료 분리: 관리자 A가 안 맡은 회사 공고는 안 열림 · 360px 옆으로 안 밀림
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 끝나면 만든 자료 지움
// node scripts/qa/batch649.cjs <default 앱> <default 가짜> <shots>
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
const CO2 = '99999999-0000-4000-8000-000000064902' // 둘째649 (관리자 A가 안 맡은 회사)
const jid = (n) => `cccccccc-0000-4000-8000-00000006490${n}`
const aid = (n) => `11111111-0000-4000-8000-00000006490${n}`
const SC = '12121212-0000-4000-8000-000000064901'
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

;(async () => {
  // 자정 근처는 피함 (날짜 계산)
  for (;;) { const m = kmin(); if (m >= 10 && m <= 1430) break; await wait(20e3) }
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: CO2, company_name: '둘째649', seal_image: null, business_no: null, join_code: 'ZZZZ6492', created_at: at })
  const X = [day(40), day(41), day(42), day(43), day(44)] // 먼 날 (다른 시험 공고와 안 섞이게)
  const mkJob = async (n, title, extra = {}, appStatus = null, cid = C1) => {
    const job = { ...base, id: jid(n), company_id: cid, title, start_time: '09:00:00', end_time: '18:00:00', status: 'open', audience: 'worker', event_name: null, conditions: [], day_times: null, start_date: X[0], end_date: X[4], created_at: at, ...extra }
    await rest('jobs', 'POST', { ...job, applications: appStatus === 'approved' ? [{ status: 'approved' }] : [] })
    if (appStatus) await rest('applications', 'POST', { ...wa, id: aid(n), job_id: job.id, company_id: cid, status: appStatus, available_dates: null, position: null, job })
  }
  // 1 = '행사649 무대' X0~X4 09~18 · X1 19~22 · X2 9:30~18 · X3 22~다음날 06 (밤샘 · 칩 '22~다음날 6시') · X0·X4는 기본 시간
  await mkJob(1, '행사649 무대', { day_times: { [X[1]]: { start: '19:00', end: '22:00' }, [X[2]]: { start: '09:30', end: '18:00' }, [X[3]]: { start: '22:00', end: '06:00' } } }, 'approved')
  // X4에 동의받은 시간 변경 10:00~18:00 (그날 지금 적용 중)
  await rest('shift_changes', 'POST', { id: SC, job_id: jid(1), company_id: C1, user_id: W, work_date: X[4], status: 'agreed', start_time: '10:00:00', end_time: '18:00:00', prev_start: '09:00:00', prev_end: '18:00:00', reason: null, requested_by: A, answered_at: at, answered_by: W, answer_ip: null, created_at: at })
  // 2 = '행사649 음향' X0~X1 (날짜별 시간 없음 · 예전 그대로인지 비교)
  await mkJob(2, '행사649 음향', { end_date: X[1] }, 'approved')
  // 3 = 둘째649 공고 (날짜별 시간 있음 · A가 열면 안 됨)
  await mkJob(3, '둘째649 무대', { day_times: { [X[1]]: { start: '19:00', end: '22:00' } } }, null, CO2)
  // 4 = '행사649 어제' 그저께~어제 09~18 · 어제만 06:10~06:40 (지난 날 → 출퇴근 등록 칸이 보임)
  await mkJob(4, '행사649 어제', { start_date: day(-2), end_date: day(-1), day_times: { [day(-1)]: { start: '06:10', end: '06:40' } } }, 'approved')
  // 5·6 = 오늘 공고 (시간 막대 점 · 끝나기 2분 전 / 막 시작한 지 1분) — 막대가 4시간 이상 길어야 점이 끝에 바짝 붙음
  const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00`
  const m0 = kmin()
  const nearEnd = m0 >= 245 && m0 <= 1430, nearStart = m0 <= 1195
  if (nearEnd) await mkJob(5, '행사649 막바지', { start_date: day(0), end_date: day(0), start_time: hm(Math.max(0, m0 - 600)), end_time: hm(m0 + 2) })
  if (nearStart) await mkJob(6, '행사649 막 시작', { start_date: day(0), end_date: day(0), start_time: hm(m0 - 1), end_time: hm(Math.min(1439, m0 + 600)) })
  if (!nearEnd || !nearStart) console.log(`SKIP  지금 KST ${hm(m0).slice(0, 5)} — 시간 막대 점 항목 일부는 건너뜀`)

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
  const shot = async (p, name, loc, clip = false) => {
    if (!SHOTS) return
    try {
      if (loc) await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(450)
      const bx = clip && loc ? await loc.boundingBox() : null
      await p.screenshot({ path: path.join(SHOTS, `${name}.png`), ...(bx ? { clip: { x: 0, y: Math.max(0, bx.y - 24), width: 360, height: Math.min(740, bx.height + 40) } } : {}) })
    } catch {}
  }
  const att = (n, d) => `${D}/admin/jobs/${jid(n)}?tab=att&date=${d}`
  const chipTime = (p, d) => p.locator(`[data-att-chip-time="${d}"]`)
  const line = (p) => p.locator('[data-att-day-time]')
  const shiftStart = (p) => p.locator('#shift input[name=start_time]')
  try {
    const a = await page(A, { company: C1 })
    // ── X1 (그날만 19~22) ──
    await a.goto(att(1, X[1]), { waitUntil: 'networkidle' })
    await line(a).waitFor({ timeout: 10000 }).catch(() => {})
    ok("X1 칩: '19~22시'", one(await chipTime(a, X[1]).textContent().catch(() => '')) === '19~22시', one(await chipTime(a, X[1]).textContent().catch(() => '')))
    ok("X2 칩: '9:30~18:00' (분이 있으면 분까지)", one(await chipTime(a, X[2]).textContent().catch(() => '')) === '9:30~18:00', one(await chipTime(a, X[2]).textContent().catch(() => '')))
    ok("X3 칩: '22~다음날 6시' (밤샘)", one(await chipTime(a, X[3]).textContent().catch(() => '')) === '22~다음날 6시', one(await chipTime(a, X[3]).textContent().catch(() => '')))
    ok('X3 칩 title: 다음날 06:00 (전체 시간)', /22:00 ~ 다음날 06:00/.test((await chipTime(a, X[3]).getAttribute('title').catch(() => '')) ?? ''), await chipTime(a, X[3]).getAttribute('title').catch(() => ''))
    ok('기본 시간인 날(X0·X4) 칩엔 시간 없음', (await chipTime(a, X[0]).count()) === 0 && (await chipTime(a, X[4]).count()) === 0)
    const l1 = one(await line(a).innerText().catch(() => ''))
    ok("이날 시간 줄 (own): '⏰ X1 19:00 ~ 22:00 · 기본 09:00 ~ 18:00'", (await line(a).getAttribute('data-att-day-time').catch(() => null)) === 'own' && l1.includes(`⏰ ${fmt(X[1])} 19:00 ~ 22:00`) && l1.includes('기본 09:00 ~ 18:00'), l1)
    ok('이날 시간 줄 0.25초 톡', /^pop 0.25s/.test(await anim(line(a))), await anim(line(a)))
    ok("근무시간 변경 시작 칸 = 19:00 (예전: 09:00)", (await shiftStart(a).inputValue().catch(() => '')) === '19:00', await shiftStart(a).inputValue().catch(() => ''))
    ok('근무시간 변경 종료 칸 = 22:00', (await a.locator('#shift input[name=end_time]').inputValue().catch(() => '')) === '22:00', await a.locator('#shift input[name=end_time]').inputValue().catch(() => ''))
    ok('X1 360px 옆으로 안 밀림', await noSide(a))
    // 이날 시간 줄과 날짜 칩 줄이 한 줄씩 (줄 높이 · 두 줄로 안 꺾임)
    const lh = await line(a).evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 0)
    ok('이날 시간 줄 한 줄 (360px · 높이 ≤ 40px)', lh > 0 && lh <= 40, `${lh}px`)
    await shot(a, '649-att-own', line(a), true)
    // ── X3 (밤샘) ──
    await a.goto(att(1, X[3]), { waitUntil: 'networkidle' })
    const l3 = one(await line(a).innerText().catch(() => ''))
    ok("X3 줄: '22:00 ~ 다음날 06:00'", l3.includes(`⏰ ${fmt(X[3])} 22:00 ~ 다음날 06:00`), l3)
    ok('X3 시간 변경 시작 칸 = 22:00', (await shiftStart(a).inputValue().catch(() => '')) === '22:00', await shiftStart(a).inputValue().catch(() => ''))
    ok('X3 360px 옆으로 안 밀림', await noSide(a))
    // ── X0 (기본 시간) ──
    await a.goto(att(1, X[0]), { waitUntil: 'networkidle' })
    const l0 = one(await line(a).innerText().catch(() => ''))
    ok("X0 줄 (base): '기본 시간 09:00 ~ 18:00 · 시간 다른 날 3일'", (await line(a).getAttribute('data-att-day-time').catch(() => null)) === 'base' && l0.includes(`${fmt(X[0])} 기본 시간 09:00 ~ 18:00`) && l0.includes('시간 다른 날 3일'), l0)
    ok('X0 적용 중 없음', (await a.locator('[data-att-day-time-applied]').count()) === 0)
    ok('X0 시간 변경 시작 칸 = 09:00 (그대로)', (await shiftStart(a).inputValue().catch(() => '')) === '09:00', await shiftStart(a).inputValue().catch(() => ''))
    // 칩 눌러 날짜 바꾸기 → 줄이 새로 톡
    await a.locator(`a[href*="date=${X[1]}"]`).first().click()
    await a.waitForURL((u) => u.toString().includes(`date=${X[1]}`), { timeout: 10000 }).catch(() => {})
    await a.locator('[data-att-day-time="own"]').waitFor({ timeout: 10000 }).catch(() => {})
    ok('칩 누르면 줄이 그날 시간으로 바뀜', (await line(a).getAttribute('data-att-day-time').catch(() => null)) === 'own' && one(await line(a).innerText().catch(() => '')).includes('19:00 ~ 22:00'))
    ok('바뀐 줄 0.25초 톡', /^pop 0.25s/.test(await anim(line(a))), await anim(line(a)))
    // ── X4 (기본 시간 + 동의받은 변경 10:00~18:00) ──
    await a.goto(att(1, X[4]), { waitUntil: 'networkidle' })
    const l4 = one(await line(a).innerText().catch(() => ''))
    ok("X4 줄: '· 지금 10:00 ~ 18:00 적용 중'", (await a.locator('[data-att-day-time-applied]').count()) === 1 && l4.includes('지금 10:00 ~ 18:00 적용 중'), l4)
    ok('X4 시간 변경 시작 칸 = 10:00 (동의받은 변경이 먼저 · 예전 그대로)', (await shiftStart(a).inputValue().catch(() => '')) === '10:00', await shiftStart(a).inputValue().catch(() => ''))
    ok('X4 360px 옆으로 안 밀림', await noSide(a))
    await shot(a, '649-att-applied', line(a), true)
    // ── 어제 (지난 날 · 출퇴근 등록 칸) ──
    await a.goto(att(4, day(-1)), { waitUntil: 'networkidle' })
    await line(a).waitFor({ timeout: 10000 }).catch(() => {})
    ok("어제 줄: '⏰ 06:10 ~ 06:40'", one(await line(a).innerText().catch(() => '')).includes(`⏰ ${fmt(day(-1))} 06:10 ~ 06:40`), one(await line(a).innerText().catch(() => '')))
    const addIn = a.locator('form input[name=in]').first(), addOut = a.locator('form input[name=out]').first()
    ok("출퇴근 등록 출근 칸 = 06:10 (예전: 09:00)", (await addIn.inputValue().catch(() => '')) === '06:10', await addIn.inputValue().catch(() => ''))
    ok("출퇴근 등록 퇴근 칸 = 06:40 (지난 날 · 예전: 18:00)", (await addOut.inputValue().catch(() => '')) === '06:40', await addOut.inputValue().catch(() => ''))
    await a.goto(att(4, day(-2)), { waitUntil: 'networkidle' })
    ok('그저께(기본 시간) 출퇴근 등록 출근 칸 = 09:00 (그대로)', (await a.locator('form input[name=in]').first().inputValue().catch(() => '')) === '09:00', await a.locator('form input[name=in]').first().inputValue().catch(() => ''))
    ok('어제 공고 360px 옆으로 안 밀림', await noSide(a))
    // ── 지원자 탭 날짜 칩 ──
    await a.goto(`${D}/admin/jobs/${jid(1)}?tab=apps`, { waitUntil: 'networkidle' })
    const ac = a.locator(`[data-apps-chip-time="${X[1]}"]`)
    await ac.waitFor({ timeout: 10000 }).catch(() => {})
    ok("지원자 탭 X1 칩: '19~22시'", one(await ac.textContent().catch(() => '')) === '19~22시', one(await ac.textContent().catch(() => '')))
    ok('지원자 탭 X0 칩엔 시간 없음', (await a.locator(`[data-apps-chip-time="${X[0]}"]`).count()) === 0)
    ok('지원자 탭 360px 옆으로 안 밀림', await noSide(a))
    await shot(a, '649-apps-chips', ac.locator('xpath=ancestor::div[contains(@class,"overflow-x-auto")][1]'), true)
    // ── 시간 막대 점: 끝나기 직전·막 시작한 공고에서도 점이 막대 안에 머묾 (예전: 점 반쪽이 막대 밖으로 · audit SPILL) ──
    const dotIn = async (n) => {
      await a.goto(`${D}/admin/jobs/${jid(n)}`, { waitUntil: 'networkidle' })
      await a.locator('[data-day-track="live"]').first().waitFor({ timeout: 10000 }).catch(() => {})
      await a.waitForTimeout(700) // 점 톡·자리 옮김(0.3초)이 끝날 때까지
      return a.evaluate(() => {
        const bar = document.querySelector('h1')?.closest('.card')?.querySelector('[data-day-track="live"] [aria-hidden]')
        const dot = bar?.children[1]
        if (!bar || !dot) return null
        const b = bar.getBoundingClientRect(), d = dot.getBoundingClientRect()
        return { l: Math.round((d.left - b.left) * 10) / 10, r: Math.round((b.right - d.right) * 10) / 10, w: Math.round(d.width) }
      })
    }
    if (nearEnd) {
      const d5 = await dotIn(5)
      ok('끝나기 2분 전: 점 오른쪽이 막대 안 (예전: 반쪽 밖으로)', !!d5 && d5.w >= 8 && d5.r >= -0.5, JSON.stringify(d5))
      ok('끝나기 직전 공고 360px 옆으로 안 밀림', await noSide(a))
    }
    if (nearStart) {
      const d6 = await dotIn(6)
      ok('막 시작: 점 왼쪽이 막대 안', !!d6 && d6.w >= 8 && d6.l >= -0.5, JSON.stringify(d6))
    }
    // ── 날짜별 시간이 없는 공고 (예전 그대로) ──
    await a.goto(att(2, X[1]), { waitUntil: 'networkidle' })
    await a.locator('#shift').waitFor({ timeout: 10000 }).catch(() => {})
    ok('시간 없는 공고: 이날 시간 줄·칩 시간 없음', (await line(a).count()) === 0 && (await a.locator('[data-att-chip-time]').count()) === 0)
    ok('시간 없는 공고: 시간 변경 시작 칸 09:00 (그대로)', (await shiftStart(a).inputValue().catch(() => '')) === '09:00', await shiftStart(a).inputValue().catch(() => ''))
    await a.goto(`${D}/admin/jobs/${jid(2)}?tab=apps`, { waitUntil: 'networkidle' })
    ok('시간 없는 공고: 지원자 탭 칩 시간 없음', (await a.locator('[data-apps-chip-time]').count()) === 0)
    // ── 자료 분리: A가 안 맡은 회사 공고 ──
    const r = await a.goto(att(3, X[1]), { waitUntil: 'networkidle' })
    const txt = one(await a.locator('body').innerText().catch(() => ''))
    ok('다른 회사(둘째649) 공고: 안 열림 (공고 이름·이날 시간 줄·칩 시간 없음)', (r?.status() === 404 || !txt.includes('둘째649 무대')) && (await line(a).count()) === 0 && (await a.locator('[data-att-chip-time]').count()) === 0, `${r?.status()} ${txt.slice(0, 60)}`)
    // ── 움직임 줄이기 ──
    const ar = await page(A, { company: C1, reduce: true })
    await ar.goto(att(1, X[1]), { waitUntil: 'networkidle' })
    await line(ar).waitFor({ timeout: 10000 }).catch(() => {})
    ok('움직임 줄이기: 이날 시간 줄 그냥 보임', (await line(ar).count()) === 1 && /^none/.test(await anim(line(ar))), await anim(line(ar)))
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message.slice(0, 300))
  } finally {
    await b.close()
    // ── 정리 ──
    await rest(`shift_changes?id=eq.${SC}`, 'DELETE').catch(() => {})
    for (let n = 1; n <= 6; n++) {
      await rest(`applications?id=eq.${aid(n)}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${jid(n)}`, 'DELETE').catch(() => {})
    }
    await rest(`companies?id=eq.${CO2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch649: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
