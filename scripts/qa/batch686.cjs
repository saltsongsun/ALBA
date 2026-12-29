// 기능 · 관리자 홈 '확인할 일' — 앞으로 7일 안 이 회사 확정자가 내가 함께 맡은 다른 회사에서도 같은 시간에 확정됐으면
//   '다른 회사 확정과 겹침 · 내일/M/D(요일) 근무' 줄 (공고마다 사람 수만 · 오늘·내일 빨강, 그 뒤 주황 · 출근 전 묶음)
//   + 한 명이면 지원자 탭 그 사람 카드(#app-…)로 → 카드의 '⚠ 둘째686 확정과 겹침' 줄에 진한 테두리 + 둘레가 한 번 퍼짐 (움직임 줄이기면 테두리만)
//   + 여러 명이면 지원자 탭으로 · 7일 뒤 겹침·다른 회사 '지원'만 한 사람은 셈에서 빠짐 · 둘째 회사에서 보면 반대쪽 공고에 같은 줄
// 자료 분리 점검: C1만 맡은 관리자 K · K + 둘째 회사 쿠키 · 최고 관리자 A(둘러보기) → 줄 없음 · 근무자는 관리자 화면 못 엶 · 줄에 다른 회사 이름·근무자 이름 없음
// 정기 개선 2026-12-30 05:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6860000 + n).toString(16).padStart(12, '0')}`
// C2: 둘째 회사 · N: C1·C2를 함께 맡은 관리자 · K: C1만 맡은 관리자 · P1~P4: 근무자 (전화번호 없음)
const C2 = id('99999999', 1)
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const [P1, P2, P3, P4] = [1, 2, 3, 4].map((n) => id('bbbbbbbb', n))
const JOBS = Array.from({ length: 6 }, (_, i) => id('cccccccc', i + 1))
const APPS = Array.from({ length: 10 }, (_, i) => id('11111111', i + 1))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const day = (n) => addDays(today, n)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const st = async (ai) => ((await rest(`applications?id=eq.${APPS[ai]}`)) ?? [])[0]?.status
const waitSt = async (ai, want, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if ((await st(ai)) === want) return true; await sleep(300) } return false }

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째686', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6861', created_at: at })
  for (const [uid, name] of [[N, '두회사686'], [K, '한회사686']]) await rest('users', 'POST', { ...ua, id: uid, name, phone: null, is_super: false })
  const members = [[C1, N, 'admin'], [C2, N, 'admin'], [C1, K, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const userRow = {}
  for (const [uid, name] of [[P1, '육팔육가'], [P2, '육팔육나'], [P3, '육팔육다'], [P4, '육팔육라']]) {
    userRow[uid] = { ...uw, id: uid, name, phone: null, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], birth_date: '1999-05-05', member_type: 'worker', photo_at: null, created_at: '2026-09-01T00:00:00Z' }
    await rest('users', 'POST', userRow[uid])
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  // [회사, 이름, 제목, 날짜, 시작, 끝]
  const jobs = [
    [C1, c1.company_name, '우리 행사686', day(2), '10:00', '14:00'], // 0: P1·P2·P4 확정 (이 회사)
    [C2, '주식회사 둘째686', '둘째 확정686', day(2), '12:00', '16:00'], // 1: P1·P2 확정 → 겹침 2명 · P4는 지원만 (셈에서 빠짐)
    [C1, c1.company_name, '우리 내일686', day(1), '09:00', '12:00'], // 2: P3 확정 (이 회사)
    [C2, '주식회사 둘째686', '둘째 내일686', day(1), '11:00', '15:00'], // 3: P3 확정 → 내일 겹침 1명
    [C1, c1.company_name, '우리 먼날686', day(9), '10:00', '14:00'], // 4: P4 확정 (이 회사)
    [C2, '주식회사 둘째686', '둘째 먼날686', day(9), '12:00', '16:00'], // 5: P4 확정 → 7일 뒤라 줄 없음
  ]
  const full = []
  for (const [i, [co, cname, title, date, s, e]] of jobs.entries()) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: JOBS[i], company_id: co, company: { company_name: cname }, title, status: 'open', start_date: date, end_date: date, start_time: `${s}:00`, end_time: `${e}:00`, day_times: null, conditions: [], headcount: 5, pay_day: null, required_docs: [], applications: [], attendance: [], meeting_point: '정문686', created_at: at })
    full[i] = (await rest(`jobs?id=eq.${JOBS[i]}`))[0]
  }
  // [지원 번호, 공고 번호, 사람, 지원 상태]
  const apps = [
    [0, 0, P1, 'approved'], [1, 0, P2, 'approved'], [2, 0, P4, 'approved'],
    [3, 1, P1, 'approved'], [4, 1, P2, 'approved'], [5, 1, P4, 'applied'],
    [6, 2, P3, 'approved'], [7, 3, P3, 'approved'],
    [8, 4, P4, 'approved'], [9, 5, P4, 'approved'],
  ]
  for (const [ai, ji, uid, s] of apps) {
    await rest('applications', 'POST', { id: APPS[ai], company_id: jobs[ji][0], job_id: JOBS[ji], user_id: uid, status: s, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: s === 'applied' ? null : at, held_at: null, created_at: new Date(Date.now() - (20 - ai) * 60e3).toISOString(), job: full[ji], user: userRow[uid] })
  }
  // 실제 DB처럼 공고에 지원 목록을 함께 실어 둠 (홈 '확정 n명' 셈이 이걸 읽음)
  for (let ji = 0; ji < JOBS.length; ji++) await rest(`jobs?id=eq.${JOBS[ji]}`, 'PATCH', { applications: apps.filter((x) => x[1] === ji).map((x) => ({ status: x[3], available_dates: null })) })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, wide = false, admin = true } = {}) => {
    const ctx = await b.newContext(wide ? { viewport: { width: 1280, height: 900 }, locale: 'ko-KR' } : { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }]
    if (admin) cks.push({ name: 'alba_roster', value: roster(uid), url: D })
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const openApps = async (p, jid) => {
    await p.goto(`${D}/admin/jobs/${jid}?tab=apps`, { waitUntil: 'networkidle' })
    await p.locator('[data-app-list], table').first().waitFor({ timeout: 15000 }).catch(() => {})
  }
  const card = (p, ai) => p.locator(`#app-${APPS[ai]}`)
  const sibBtn = (p, ai) => card(p, ai).locator('form[data-sib-confirm] button')
  const okBtn = (p, ai) => card(p, ai).locator('button', { hasText: /^확정$/ })
  const allBtn = (p) => p.locator('[data-approve-all] button').first()
  const look = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { sh: s.boxShadow, an: s.animationName, du: s.animationDuration } }).catch(() => ({ sh: '?', an: '?', du: '?' }))
  const AMBER = '251, 191, 36'
  const fmt = (d) => { const x = new Date(`${d}T00:00:00Z`); return `${x.getUTCMonth() + 1}/${x.getUTCDate()}(${'일월화수목금토'[x.getUTCDay()]})` }
  const home = async (p) => {
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await p.locator('[data-todo-sit], [data-todo-sit-empty]').first().waitFor({ timeout: 15000 }).catch(() => {})
  }
  const row = (p, ji) => p.locator(`[data-todo="sibdbl-${JOBS[ji]}"]`)
  const rows = (p) => p.locator('[data-todo^="sibdbl-"]')
  const openBefore = async (p) => {
    const d = p.locator('details[data-todo-sit="before"]')
    if ((await d.count()) && !(await d.evaluate((e) => e.open))) await p.locator('[data-todo-sit-btn="before"]').click()
    await p.waitForTimeout(400)
  }
  try {
    // ── 1. 자료 분리 점검 (먼저 · 아무것도 바꾸지 않음)
    for (const [label, uid, co] of [['K(C1만)', K, C1], ['K + 둘째 회사 쿠키(hw_company 바꿔 넣기)', K, C2], ['최고 관리자 A(둘러보기)', A, C1]]) {
      const p = await mk(uid, { company: co })
      await home(p)
      const nRows = await rows(p).count()
      const todoText = await p.locator('[data-todo]').evaluateAll((els) => els.map((e) => e.innerText).join(' ')).catch(() => '')
      ok(`${label}: '다른 회사 확정과 겹침' 줄 없음 · 확인할 일에 둘째686 이름 없음`, nRows === 0 && !todoText.includes('다른 회사 확정과 겹침') && !todoText.includes('둘째'), `rows=${nRows}`)
      await p.context().close()
    }
    const pw = await mk(P1, { admin: false })
    await pw.goto(`${D}/admin`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('근무자 P1: 관리자 홈 못 엶', !new URL(pw.url()).pathname.startsWith('/admin') && (await rows(pw).count()) === 0, pw.url())
    await pw.context().close()

    // ── 2. 두 회사를 맡은 N이 C1 관리자 홈에서 (휴대폰 360px)
    const n = await mk(N, { company: C1 })
    await home(n)
    await openBefore(n)
    const r0 = one(await row(n, 0).innerText().catch(() => ''))
    const r2 = one(await row(n, 2).innerText().catch(() => ''))
    ok(`N(C1): '우리 행사686' 줄 '다른 회사 확정과 겹침 · ${fmt(day(2))} 근무' · 2명 (다른 회사 지원만 한 P4는 빠짐)`, r0.includes(`다른 회사 확정과 겹침 · ${fmt(day(2))} 근무`) && r0.includes('우리 행사686') && /2명\s*›?$/.test(r0), r0)
    ok("N(C1): '우리 내일686' 줄 '다른 회사 확정과 겹침 · 내일 근무' · 1명", r2.includes('다른 회사 확정과 겹침 · 내일 근무') && r2.includes('우리 내일686') && /1명\s*›?$/.test(r2), r2)
    ok('N(C1): 7일 뒤 겹침(우리 먼날686)은 줄 없음 · 줄은 2개뿐', (await row(n, 4).count()) === 0 && (await rows(n).count()) === 2, String(await rows(n).count()))
    const tone0 = await row(n, 0).locator('b').last().getAttribute('class').catch(() => '')
    const tone2 = await row(n, 2).locator('b').last().getAttribute('class').catch(() => '')
    ok('N(C1): 내일은 빨강 · 모레는 주황', /text-rose-600/.test(tone2) && /text-amber-700/.test(tone0), `${tone2} | ${tone0}`)
    const href0 = await row(n, 0).locator('a').first().getAttribute('href')
    const href2 = await row(n, 2).locator('a').first().getAttribute('href')
    ok('N(C1): 여러 명은 지원자 탭으로 · 한 명은 그 사람 카드(#app-)로', href0 === `/admin/jobs/${JOBS[0]}?tab=apps` && href2 === `/admin/jobs/${JOBS[2]}?tab=apps#app-${APPS[6]}`, `${href0} | ${href2}`)
    ok("N(C1): 두 줄 모두 '출근 전' 묶음 안", (await n.locator(`[data-todo-panel="before"] [data-todo^="sibdbl-"]`).count()) === 2)
    ok('N(C1): 줄에 다른 회사 이름·근무자 이름 없음', ![r0, r2].some((t) => t.includes('둘째') || t.includes('육팔육')), `${r0} | ${r2}`)
    ok('N(C1): 360px 옆으로 안 밀림', await noSide(n))
    if (SHOTS) await n.locator('details[data-todo-sit="before"]').screenshot({ path: `${SHOTS}/686-home-todo.png` }).catch(() => {})

    // ── 3. 한 명 줄을 누르면 지원자 탭 그 사람 카드로 · 겹침 줄 강조
    await row(n, 2).locator('a').first().click()
    await n.waitForURL(/tab=apps/, { timeout: 15000 }).catch(() => {})
    const landed = await n.locator(`#app-${APPS[6]}[data-hash-focus]`).waitFor({ timeout: 8000 }).then(() => true, () => false)
    const clash = n.locator(`#app-${APPS[6]} [data-app-sib-clash]`)
    const ct = one(await clash.innerText().catch(() => ''))
    const lk = await clash.evaluate((el) => { const s = getComputedStyle(el); return { sh: s.boxShadow, an: s.animationName, du: s.animationDuration, de: s.animationDelay } }).catch(() => ({ sh: '?', an: '?', du: '?', de: '?' }))
    ok('줄 누름: 지원자 탭 P3 카드에 도착(테두리)', landed, n.url())
    ok("도착 카드 겹침 줄 '⚠ 둘째686 확정과 겹침 · 내일 11:00~15:00'", ct === '⚠ 둘째686 확정과 겹침 · 내일 11:00~15:00', ct)
    ok('도착 카드 겹침 줄: 진한 테두리 + 둘레 퍼짐 0.3초 (pop 다시 안 함)', lk.sh.includes(AMBER) && lk.an.includes('flash-ring') && lk.du.includes('0.3s'), `${lk.sh} ${lk.an} ${lk.du} ${lk.de}`)
    ok('도착 화면 360px 옆으로 안 밀림', await noSide(n))
    await n.waitForTimeout(700)
    if (SHOTS) await n.locator(`#app-${APPS[6]}`).screenshot({ path: `${SHOTS}/686-landed.png` }).catch(() => {})
    const other = await look(clash)
    ok('도착 뒤에도 겹침 줄 테두리 남음', other.sh.includes(AMBER), other.sh)

    // ── 4. 여러 명 줄은 지원자 탭으로 (주소에 # 없음)
    await home(n)
    await openBefore(n)
    await row(n, 0).locator('a').first().click()
    await n.waitForURL(/tab=apps/, { timeout: 15000 }).catch(() => {})
    const u = new URL(n.url())
    ok('여러 명 줄 누름: 그 공고 지원자 탭 (# 없음)', u.pathname === `/admin/jobs/${JOBS[0]}` && u.searchParams.get('tab') === 'apps' && !u.hash, n.url())
    await n.context().close()

    // ── 5. 움직임 줄이기: 같은 도착에서 테두리만 (퍼지는 움직임 없음)
    const rm = await mk(N, { company: C1, reduce: true })
    await rm.goto(`${D}/admin/jobs/${JOBS[2]}?tab=apps#app-${APPS[6]}`, { waitUntil: 'networkidle' })
    await rm.locator(`#app-${APPS[6]}[data-hash-focus]`).waitFor({ timeout: 8000 }).catch(() => {})
    const lr = await look(rm.locator(`#app-${APPS[6]} [data-app-sib-clash]`))
    ok('움직임 줄이기: 겹침 줄 테두리만 · 움직임 없음', lr.sh.includes(AMBER) && lr.an === 'none', `${lr.sh} ${lr.an}`)
    await rm.context().close()

    // ── 6. 둘째 회사로 보면 반대쪽 공고에 같은 줄 (C1 공고는 안 보임)
    const n2 = await mk(N, { company: C2 })
    await home(n2)
    const s1 = one(await row(n2, 1).innerText().catch(() => ''))
    const s3 = one(await row(n2, 3).innerText().catch(() => ''))
    ok("N(C2): '둘째 확정686' 2명 · '둘째 내일686' 1명 · C1 공고 줄 없음", /2명\s*›?$/.test(s1) && s1.includes('둘째 확정686') && /1명\s*›?$/.test(s3) && s3.includes('내일 근무') && (await row(n2, 0).count()) === 0 && (await row(n2, 2).count()) === 0, `${s1} | ${s3}`)
    ok('N(C2): 줄에 C1 이름·근무자 이름 없음', ![s1, s3].some((t) => t.includes(c1.company_name) || t.includes('육팔육')), `${s1} | ${s3}`)
    await n2.context().close()
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없이 끝까지', false, String(e?.stack ?? e).slice(0, 400))
  } finally {
    await b.close()
    for (const x of APPS) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of JOBS) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    for (const u of [N, K, P1, P2, P3, P4]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    const left = [
      ...((await rest(`jobs?id=in.(${JOBS.join(',')})`)) ?? []),
      ...((await rest(`applications?id=in.(${APPS.join(',')})`)) ?? []),
      ...((await rest(`users?id=in.(${[N, K, P1, P2, P3, P4].join(',')})`)) ?? []),
      ...((await rest(`companies?id=eq.${C2}`)) ?? []),
      ...((await rest(`company_members?user_id=in.(${N},${K})`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
