// 묶음 682 (정기 개선 2026-12-30 01:35 KST)
// 기능 · 근무자 정보(관리자): '내 다른 회사 · 앞으로 14일 근무' 상자 — 내가 함께 맡은 다른 회사에서 이 사람이 확정된 앞으로 14일 근무
//   회사 짧은 이름 · 오늘/내일/M/D(요일) · 시간 (끝날 때까지 공고는 '~끝날 때까지') · 3줄 + '외 n건'
//   이 회사 확정 근무와 시간이 겹치면 '시간 겹침'(빨강) · 같은 날이지만 안 겹치면 '같은 날'(노랑) · 머리에 '겹침 n'
//   빼는 것: 지원만 한 것 · 14일 넘는 날 · 임시 저장 공고 · 고른 날(available_dates) 아닌 날 · 지금 보는 회사
//   밤샘 근무(오늘 22:00~06:00)는 오늘로
// 자료 분리 점검 51: 이 회사만 맡은 관리자 · 다른 회사 쿠키를 넣은 경우 · 최고 관리자 둘러보기 · 근무자 본인 → 상자 없음 · 다른 회사 이름 없음
//   대조: 세 회사를 맡은 관리자가 둘째 회사로 바꿔 보면 둘째는 빠지고 우리 회사·셋째가 보임
// 인터랙션 · '내 다른 회사' 펼친 목록(최근 순 그대로): 회사별 근무 일수 막대 (가장 많은 회사 100% · 비례) · 0.25초 자라남 · 움직임 줄이기면 없음
//   상자 0.25초 떠오름 · 표시 칩 0.25초 톡 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch682.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6820000 + n).toString(16).padStart(12, '0')}`
// C2·C3: 둘째·셋째 회사 · N: C1·C2·C3을 함께 맡은 관리자 · K: C1만 맡은 관리자 · P: 근무자 (전화번호 없음)
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const P = id('bbbbbbbb', 1)
const JOBS = Array.from({ length: 13 }, (_, i) => id('cccccccc', i + 1))
const APPS = Array.from({ length: 13 }, (_, i) => id('11111111', i + 1))
const ATT = [1, 2, 3].map((n) => id('eeeeeeee', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const day = (n) => addDays(today, n)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const WK = ['일', '월', '화', '수', '목', '금', '토']
const fmt = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}(${WK[new Date(`${d}T00:00:00Z`).getUTCDay()]})`

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const core1 = c1.company_name.replace(/^(주식회사|\(주\)|㈜)\s*/, '').replace(/\s*(주식회사|\(주\)|㈜)$/, '')
  for (const [co, name, code] of [[C2, '둘째682', 'ZZZZ6821'], [C3, '셋째682', 'ZZZZ6822']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  for (const [uid, name] of [[N, '세회사682'], [K, '한회사682']]) await rest('users', 'POST', { ...ua, id: uid, name, phone: null, is_super: false })
  const members = [[C1, N, 'admin'], [C2, N, 'admin'], [C3, N, 'owner'], [C1, K, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  await rest('users', 'POST', { ...uw, id: P, name: '육팔이', phone: null, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const endOpen = [{ label: '종료 시각', value: '행사 끝날 때까지' }]
  // [회사, 이름, 제목, 상태, 시작, 끝, 시작 시각, 끝 시각, 지원 상태, 고른 날, 날짜별 시간, 추가 조건]
  const spec = [
    [C1, c1.company_name, '우리 확정682', 'open', day(2), day(2), '10:00', '14:00', 'approved'], // 0 JA: 둘째 t+2와 시간 겹침
    [C1, c1.company_name, '우리 아침682', 'closed', day(1), day(1), '08:00', '09:00', 'approved'], // 1 JD: 셋째 t+1과 같은 날
    [C2, '둘째682', '둘째 밤샘682', 'open', day(0), day(0), '22:00', '06:00', 'approved'], // 2 JT: 오늘 밤샘
    [C2, '둘째682', '둘째 확정682', 'open', day(2), day(2), '12:00', '16:00', 'approved'], // 3 JB: 시간 겹침
    [C3, '셋째682', '셋째 끝날때682', 'open', day(1), day(1), '18:00', '22:00', 'approved', null, null, endOpen], // 4 JC: 같은 날 · 끝날 때까지
    [C2, '둘째682', '둘째 고른날682', 'open', day(7), day(9), '10:00', '14:00', 'approved', [day(8)], { [day(8)]: { start: '15:00', end: '19:00' } }], // 5 JH: 고른 날 t+8만 · 15~19시
    [C3, '셋째682', '셋째 열흘682', 'closed', day(10), day(10), '09:00', '13:00', 'approved'], // 6 JI
    [C2, '둘째682', '둘째 지원만682', 'open', day(4), day(4), '10:00', '14:00', 'applied'], // 7 JE: 빼기 (지원만)
    [C2, '둘째682', '둘째 먼날682', 'open', day(20), day(20), '10:00', '14:00', 'approved'], // 8 JF: 빼기 (14일 넘음)
    [C3, '셋째682', '셋째 임시682', 'draft', day(6), day(6), '10:00', '14:00', 'approved'], // 9 JG: 빼기 (임시 저장)
    [C2, '둘째682', '둘째 취소682', 'open', day(3), day(3), '10:00', '14:00', 'cancelled'], // 10: 빼기 (취소)
    [C2, '둘째682', '둘째 지난682', 'closed', day(-20), day(-19), '10:00', '14:00', 'approved'], // 11: 지난 근무 2일 (막대)
    [C3, '셋째682', '셋째 지난682', 'closed', day(-12), day(-12), '10:00', '14:00', 'approved'], // 12: 지난 근무 1일 (막대)
  ]
  for (const [i, [co, cname, title, status, start, end, st, et, ast, avail, dt, cond]] of spec.entries()) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: JOBS[i], company_id: co, company: { company_name: cname }, title, status, start_date: start, end_date: end, start_time: `${st}:00`, end_time: `${et}:00`, day_times: dt ?? null, conditions: cond ?? [], headcount: 3, pay_day: null, required_docs: [], applications: [], attendance: [], meeting_point: '정문682', created_at: at })
    const [full] = await rest(`jobs?id=eq.${JOBS[i]}`)
    await rest('applications', 'POST', { id: APPS[i], company_id: co, job_id: JOBS[i], user_id: P, status: ast, available_dates: avail ?? null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: P, name: '육팔이', phone: null } })
  }
  for (const [i, [jix, co, date]] of [[11, C2, day(-20)], [11, C2, day(-19)], [12, C3, day(-12)]].entries()) {
    await rest('attendance', 'POST', {
      id: ATT[i], company_id: co, job_id: JOBS[jix], user_id: P, work_date: date, clock_in: kst(date, '10:00'), clock_out: kst(date, '14:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null,
      confirmed: true, paid: true, paid_at: at, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, admin = true } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }]
    if (admin) cks.push({ name: 'alba_roster', value: roster(uid), url: D })
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p) => {
    await p.goto(`${D}/admin/workers/${P}`, { waitUntil: 'networkidle' })
    await p.locator('[data-worker-rel]').first().waitFor({ timeout: 15000 }).catch(() => {})
  }
  const anim = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return [s.animationName, s.animationDuration] }).catch(() => ['?', '?'])
  try {
    // ── 1. 세 회사를 맡은 N이 우리 회사(C1)에서
    const n = await mk(N, { company: C1 })
    await open(n)
    const box = n.locator('[data-worker-other-next]')
    ok('N(C1): 상자 하나 · 5건 (지원만·14일 넘음·임시 저장·취소·고른 날 아닌 날·지난 근무 빼고)', (await box.count()) === 1 && (await box.getAttribute('data-worker-other-next')) === '5', String(await box.getAttribute('data-worker-other-next').catch(() => null)))
    const head = one(await box.locator('p').first().innerText().catch(() => ''))
    ok("N(C1): 머리 '내 다른 회사 · 앞으로 14일 근무 5 겹침 1'", head === '내 다른 회사 · 앞으로 14일 근무 5 겹침 1', head)
    const rows = (await n.locator('[data-worker-other-next-row]').allInnerTexts()).map(one)
    ok('N(C1): 3줄 · 시작 순 (오늘 밤샘 → 내일 셋째 → 모레 둘째)', rows.length === 3
      && rows[0] === '둘째682 오늘 22:00~06:00'
      && rows[1] === '셋째682 내일 18:00~끝날 때까지 같은 날'
      && rows[2] === `둘째682 ${fmt(day(2))} 12:00~16:00 시간 겹침`, JSON.stringify(rows))
    ok("N(C1): '외 2건'", one(await box.innerText()).endsWith('외 2건'))
    const marks = await n.locator('[data-worker-other-next-mark]').evaluateAll((els) => els.map((e) => e.getAttribute('data-worker-other-next-mark')))
    ok("N(C1): 표시 칩 '같은 날'(day) · '시간 겹침'(time)", JSON.stringify(marks) === '["day","time"]', JSON.stringify(marks))
    const boxText = await box.innerText()
    ok('N(C1): 공고 제목·우리 회사 이름은 상자에 없음', !/682(확정|아침|밤샘|끝날때|고른날|열흘)/.test(boxText) && !boxText.includes('확정682') && !boxText.includes(core1), boxText.replace(/\s+/g, ' ').slice(0, 120))
    const ba = await anim(box)
    ok('N(C1): 상자 0.25초 떠오름 (rise)', ba[0] === 'rise' && ba[1] === '0.25s', ba.join(' '))
    const ma = await anim(n.locator('[data-worker-other-next-mark]').first())
    ok('N(C1): 표시 칩 0.25초 톡 (pop)', ma[0] === 'pop' && ma[1] === '0.25s', ma.join(' '))
    const tall = await n.locator('[data-worker-other-next-row]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
    ok('N(C1): 줄마다 한 줄 · 360px 옆으로 안 밀림', tall.every((h) => h < 26) && (await noSide(n)), JSON.stringify(tall))
    const inBox = await box.evaluate((el) => { const r = el.getBoundingClientRect(); return [...el.querySelectorAll('[data-worker-other-next-row] > *')].every((x) => x.getBoundingClientRect().right <= r.right + 0.5) })
    ok('N(C1): 줄 글자가 상자 밖으로 안 나감', inBox)
    // 위 칩(지난 근무)은 그대로: '내 다른 회사 2곳 · 3일'
    const chip = n.locator('[data-worker-other]')
    ok("N(C1): 위 칩 그대로 '내 다른 회사 2곳 · 3일'", one(await chip.innerText().catch(() => '')) === '내 다른 회사 2곳 · 3일', one(await chip.innerText().catch(() => '')))
    // 펼친 목록 막대: 둘째 2일 = 100% · 셋째 1일 = 50%
    await chip.click()
    await n.locator('[data-worker-other-list]').waitFor({ timeout: 3000 }).catch(() => {})
    const lrows = (await n.locator('[data-worker-other-row]').allInnerTexts()).map(one)
    // 목록은 최근 순 (셋째 마지막 근무가 더 최근) — 글자·순서는 예전 그대로
    ok('N(C1): 펼친 목록 글자 그대로 (최근 순: 셋째 1일 → 둘째 2일)', lrows.length === 2 && lrows[0].startsWith('셋째682 근무 1일 · 마지막') && lrows[1].startsWith('둘째682 근무 2일 · 마지막'), JSON.stringify(lrows))
    const bars = await n.locator('[data-worker-other-bar]').evaluateAll((els) => els.map((e) => [e.style.width, getComputedStyle(e).animationName, getComputedStyle(e).animationDuration, e.style.animationDelay]))
    ok('N(C1): 줄마다 막대 · 셋째(1일) 50% · 둘째(2일) 100%', bars.length === 2 && bars[0][0] === '50%' && bars[1][0] === '100%', JSON.stringify(bars))
    ok('N(C1): 막대 0.25초 자라남 (grow) · 차례로 (0ms · 40ms)', bars.every((x) => x[1] === 'grow' && x[2] === '0.25s') && bars[0][3] === '0ms' && bars[1][3] === '40ms', JSON.stringify(bars))
    const lfit = await n.locator('[data-worker-other-list]').evaluate((el) => {
      const r = el.getBoundingClientRect()
      return { h: [...el.querySelectorAll('[data-worker-other-row]')].map((x) => Math.round(x.getBoundingClientRect().height)), inside: [...el.querySelectorAll('[data-worker-other-bar]')].every((x) => x.getBoundingClientRect().right <= r.right + 0.5) }
    })
    ok('N(C1): 막대 있는 줄도 낮음 (< 26px) · 막대는 목록 안', lfit.h.every((h) => h < 26) && lfit.inside && (await noSide(n)), JSON.stringify(lfit))
    if (SHOTS) {
      await n.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      await n.waitForTimeout(400)
      const r = await n.locator('[data-worker-other-list]').evaluate((el) => { const s = el.closest('section').getBoundingClientRect(); return { top: s.top + scrollY } })
      const bb = await box.evaluate((el) => { const x = el.getBoundingClientRect(); return { bottom: x.bottom + scrollY } })
      await n.screenshot({ path: `${SHOTS}/682-worker-next.png`, clip: { x: 0, y: Math.max(0, r.top - 4), width: 360, height: Math.min(560, bb.bottom - r.top + 12) }, fullPage: true }).catch(() => {})
    }

    // ── 2. N이 둘째 회사(C2)로 바꿔 보면: 둘째는 빠지고 우리 회사 · 셋째
    const n2 = await mk(N, { company: C2 })
    await open(n2)
    const box2 = n2.locator('[data-worker-other-next]')
    const rows2 = (await n2.locator('[data-worker-other-next-row]').allInnerTexts()).map(one)
    ok('N(C2): 4건 · 둘째682는 없음', (await box2.getAttribute('data-worker-other-next').catch(() => null)) === '4' && !(await box2.innerText()).includes('둘째682'), String(await box2.getAttribute('data-worker-other-next').catch(() => null)))
    ok(`N(C2): '${core1} 내일 08:00~09:00' → 셋째 내일 → '${core1} 모레 시간 겹침' (둘째 확정과)`, rows2.length === 3
      && rows2[0] === `${core1} 내일 08:00~09:00`
      && rows2[1] === '셋째682 내일 18:00~끝날 때까지'
      && rows2[2] === `${core1} ${fmt(day(2))} 10:00~14:00 시간 겹침`, JSON.stringify(rows2))
    ok("N(C2): '외 1건'", one(await box2.innerText()).endsWith('외 1건'))

    // 고른 날: N이 셋째(C3)에서 보면 둘째 '고른날' 공고는 고른 t+8만 (t+7·t+9 빼고)
    const n3 = await mk(N, { company: C3 })
    await open(n3)
    const n3c = await n3.locator('[data-worker-other-next]').getAttribute('data-worker-other-next').catch(() => null)
    // C3에서 보면: C1 2건(t+1, t+2) + C2 3건(오늘, t+2, t+8) = 5건
    ok('N(C3): 5건 (우리 회사 2 + 둘째 3 · 고른 날 아닌 t+7·t+9 빼고)', n3c === '5', String(n3c))

    // ── 3. 자료 분리 점검 51
    const k = await mk(K, { company: C1 })
    await open(k)
    const kHtml = await k.content()
    ok('K(C1만): 화면은 열림 (대조)', (await k.locator('[data-worker-record]').count()) === 1)
    ok('K(C1만): 상자 없음 · 둘째682·셋째682 이름 없음', (await k.locator('[data-worker-other-next]').count()) === 0 && !kHtml.includes('둘째682') && !kHtml.includes('셋째682'))
    const kf = await mk(K, { company: C2 })
    await open(kf)
    const kfHtml = await kf.content()
    ok('K + 둘째 회사 쿠키(hw_company 바꿔 넣기): 상자 없음 · 이름 없음', (await kf.locator('[data-worker-other-next]').count()) === 0 && !kfHtml.includes('둘째682') && !kfHtml.includes('셋째682'))
    const sa = await mk(A, { company: C1 })
    await open(sa)
    const saCard = await sa.locator('section.card').first().innerText().catch(() => '')
    ok('최고 관리자 A(소속 아닌 회사는 둘러보기만): 상자 없음 · 근무자 칸에 둘째682·셋째682 없음', (await sa.locator('[data-worker-other-next]').count()) === 0 && !saCard.includes('둘째682') && !saCard.includes('셋째682'))
    const pw = await mk(P, { admin: false })
    await pw.goto(`${D}/admin/workers/${P}`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('근무자 P: 관리자 화면 못 엶 · 상자 없음', !new URL(pw.url()).pathname.startsWith('/admin/workers') && (await pw.locator('[data-worker-other-next]').count()) === 0, pw.url())

    // ── 4. 움직임 줄이기: 상자·표시 칩·막대 움직임 없음 (글자는 그대로)
    const nr = await mk(N, { company: C1, reduce: true })
    await open(nr)
    const rb = await anim(nr.locator('[data-worker-other-next]'))
    const rm = await anim(nr.locator('[data-worker-other-next-mark]').first())
    await nr.locator('[data-worker-other]').click()
    await nr.locator('[data-worker-other-list]').waitFor({ timeout: 3000 }).catch(() => {})
    const rbar = await nr.locator('[data-worker-other-bar]').evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName))
    ok('움직임 줄이기: 상자·표시 칩·막대 움직임 없음', rb[0] === 'none' && rm[0] === 'none' && rbar.length === 2 && rbar.every((x) => x === 'none'), `${rb[0]} ${rm[0]} ${rbar.join(',')}`)
    ok('움직임 줄이기: 줄은 그대로 3줄', (await nr.locator('[data-worker-other-next-row]').count()) === 3)
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of ATT) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of APPS) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of JOBS) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    for (const u of [N, K, P]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const co of [C2, C3]) await rest(`companies?id=eq.${co}`, 'DELETE')
    const left = [
      ...((await rest(`jobs?id=in.(${JOBS.join(',')})`)) ?? []),
      ...((await rest(`applications?id=in.(${APPS.join(',')})`)) ?? []),
      ...((await rest(`users?id=in.(${N},${K},${P})`)) ?? []),
      ...((await rest(`companies?id=in.(${C2},${C3})`)) ?? []),
      ...((await rest(`attendance?id=in.(${ATT.join(',')})`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
