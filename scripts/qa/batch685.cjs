// 기능 · 관리자 홈 '확정 대기' 카드: 내가 함께 맡은 다른 회사에서 같은 시간에 확정된 근무가 있는 지원자
//   '⚠ 둘째685 확정과 겹침 · M/D(요일) 12:00~16:00' 줄 (지원자 탭과 같은 줄 · 누르면 근무자 정보 #other-next)
//   + 확정은 두 번 누르기 '겹쳐도 확정?' (막지 않음 · 서버 규칙 그대로) + 한 번 누르면 그 카드 겹침 줄에 진한 테두리·짧게 흔들림
//   + 여러 명 골라 '선택 n명 확정' → '다른 회사 겹침 n명 · 확정?' + 고른 카드 겹침 줄 강조 (움직임 줄이기면 테두리만)
//   + 지원자 탭 고르기 칸도 '다른 회사 겹침' (같은 확인 문구)
// 자료 분리 점검: C1만 맡은 관리자 K · K + 둘째 회사 쿠키 · 최고 관리자 A(둘러보기) → 줄·두 번 누르기·회사 이름 없음 · 근무자는 관리자 화면 못 엶
// 정기 개선 2026-12-30 04:35 새 파일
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6850000 + n).toString(16).padStart(12, '0')}`
// C2: 둘째 회사 · N: C1·C2를 함께 맡은 관리자 · K: C1만 맡은 관리자 · P1~P4: 근무자 (전화번호 없음)
const C2 = id('99999999', 1)
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const [P1, P2, P3, P4] = [1, 2, 3, 4].map((n) => id('bbbbbbbb', n))
const JOBS = Array.from({ length: 3 }, (_, i) => id('cccccccc', i + 1))
const APPS = Array.from({ length: 8 }, (_, i) => id('11111111', i + 1))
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
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째685', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6851', created_at: at })
  for (const [uid, name] of [[N, '두회사685'], [K, '한회사685']]) await rest('users', 'POST', { ...ua, id: uid, name, phone: null, is_super: false })
  const members = [[C1, N, 'admin'], [C2, N, 'admin'], [C1, K, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const userRow = {}
  for (const [uid, name] of [[P1, '육팔오가'], [P2, '육팔오나'], [P3, '육팔오다'], [P4, '육팔오라']]) {
    userRow[uid] = { ...uw, id: uid, name, phone: null, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], birth_date: '1999-05-05', member_type: 'worker', photo_at: null, created_at: '2026-09-01T00:00:00Z' }
    await rest('users', 'POST', userRow[uid])
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  // [회사, 이름, 제목, 날짜, 시작, 끝]
  const jobs = [
    [C1, c1.company_name, '우리 행사685', day(2), '10:00', '14:00'], // 0 J0: 지원자 탭을 볼 공고
    [C2, '주식회사 둘째685', '둘째 확정685', day(2), '12:00', '16:00'], // 1: P1·P2·P3 확정 → 다른 회사 겹침
    [C1, c1.company_name, '우리 다른685', day(2), '11:00', '13:00'], // 2: P3 확정 → 이 회사 겹침 (확정 불가 · 서버가 뺌)
  ]
  const full = []
  for (const [i, [co, cname, title, date, s, e]] of jobs.entries()) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: JOBS[i], company_id: co, company: { company_name: cname }, title, status: 'open', start_date: date, end_date: date, start_time: `${s}:00`, end_time: `${e}:00`, day_times: null, conditions: [], headcount: 5, pay_day: null, required_docs: [], applications: [], attendance: [], meeting_point: '정문685', created_at: at })
    full[i] = (await rest(`jobs?id=eq.${JOBS[i]}`))[0]
  }
  // [지원 번호, 공고 번호, 사람, 지원 상태]
  const apps = [
    [0, 0, P1, 'applied'], [1, 0, P2, 'applied'], [2, 0, P3, 'applied'], [3, 0, P4, 'applied'],
    [4, 1, P1, 'approved'], [5, 1, P2, 'approved'], [6, 1, P3, 'approved'], [7, 2, P3, 'approved'],
  ]
  for (const [ai, ji, uid, s] of apps) {
    await rest('applications', 'POST', { id: APPS[ai], company_id: jobs[ji][0], job_id: JOBS[ji], user_id: uid, status: s, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: s === 'applied' ? null : at, held_at: null, created_at: new Date(Date.now() - (20 - ai) * 60e3).toISOString(), job: full[ji], user: userRow[uid] })
  }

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
    await p.locator('[data-pending-card], table').first().waitFor({ timeout: 15000 }).catch(() => {})
  }
  const pcard = (p, uid) => p.locator('[data-pending-card]').filter({ has: p.locator(`a[href="/admin/workers/${uid}"]`) })
  const sibLine = (p, uid) => pcard(p, uid).locator('[data-dash-sib-clash]')
  const homeSib = (p, uid) => pcard(p, uid).locator('form[data-sib-confirm] button')
  const homeOk = (p, uid) => pcard(p, uid).locator('[data-dash-decide] button', { hasText: /^확정$/ })
  const pick = (p, uid) => pcard(p, uid).locator('input[form="bulk-approve"]')
  const bulkOk = (p) => p.locator('[data-bulk-bar] .btn-primary')
  const want = `⚠ 둘째685 확정과 겹침 · ${fmt(day(2))} 12:00~16:00`
  try {
    // ── 1. 자료 분리 점검 (먼저 · 아무것도 바꾸지 않음)
    for (const [label, uid, co] of [['K(C1만)', K, C1], ['K + 둘째 회사 쿠키(hw_company 바꿔 넣기)', K, C2], ['최고 관리자 A(둘러보기)', A, C1]]) {
      const p = await mk(uid, { company: co })
      await home(p)
      const has = (await pcard(p, P1).count()) === 1
      // 최고 관리자는 회사 고르기 목록에 모든 회사가 보이므로 확정 대기 카드 안에서만 이름을 봄
      const text = uid === A ? await p.locator('[data-pending-card]').evaluateAll((els) => els.map((e) => e.innerText).join(' ')).catch(() => '') : await p.content()
      const lines = await p.locator('[data-dash-sib-clash]').count()
      const sibN = await p.locator('[data-sib-confirm]').count()
      const plain = (await homeOk(p, P1).count()) === 1 && (await homeOk(p, P1).getAttribute('data-confirm')) === null
      const warn = await pick(p, P1).getAttribute('data-warn').catch(() => 'x')
      ok(`${label}: 확정 대기 P1 카드는 보임 · 겹침 줄 없음 · 확정은 한 번 · 둘째685 이름 없음`, has && lines === 0 && sibN === 0 && plain && !text.includes('둘째685'), `has=${has} lines=${lines} sib=${sibN} plain=${plain} name=${text.includes('둘째685')}`)
      ok(`${label}: 고르기 칸에 '다른 회사 겹침' 없음`, warn !== '다른 회사 겹침', String(warn))
      await p.context().close()
    }
    const pw = await mk(P1, { admin: false })
    await pw.goto(`${D}/admin`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('근무자 P1: 관리자 홈 못 엶', !new URL(pw.url()).pathname.startsWith('/admin') && (await pw.locator('[data-dash-sib-clash]').count()) === 0, pw.url())
    await pw.context().close()

    // ── 2. 두 회사를 맡은 N이 C1 관리자 홈에서 (휴대폰 360px)
    const n = await mk(N, { company: C1 })
    await home(n)
    const t1 = one(await sibLine(n, P1).innerText().catch(() => ''))
    ok(`N(C1): P1 카드 '${want}'`, t1 === want, t1)
    ok('N(C1): P1 줄은 근무자 정보 #other-next 로 (14일 안)', (await sibLine(n, P1).getAttribute('href')) === `/admin/workers/${P1}#other-next`)
    ok('N(C1): P2 카드도 같은 줄', one(await sibLine(n, P2).innerText().catch(() => '')) === want)
    ok('N(C1): P4(겹침 없음) 카드는 줄 없음 · 확정은 예전 그대로 한 번', (await sibLine(n, P4).count()) === 0 && (await homeOk(n, P4).count()) === 1 && (await homeOk(n, P4).getAttribute('data-confirm')) === null && (await pcard(n, P4).locator('[data-sib-confirm]').count()) === 0)
    ok("N(C1): P3(이 회사 같은 시간 확정)은 예전 그대로 '확정 불가' · 두 번 누르기 없음", (await pcard(n, P3).locator('[data-approve-blocked]').count()) === 1 && (await pcard(n, P3).locator('[data-sib-confirm]').count()) === 0)
    const lineFit = await sibLine(n, P1).evaluate((el) => { const r = el.getBoundingClientRect(), c = el.closest('[data-pending-card]').getBoundingClientRect(); return r.right <= c.right + 0.5 && r.height < 34 })
    ok('N(C1): 겹침 줄은 한 줄 · 카드 안 · 360px 옆으로 안 밀림', lineFit && (await noSide(n)))
    const warns = await Promise.all([P1, P2, P3, P4].map((u) => pick(n, u).getAttribute('data-warn').catch(() => 'x')))
    ok("N(C1): 고르기 칸 P1·P2 '다른 회사 겹침' · P3 '근무 겹침' · P4 아님", warns[0] === '다른 회사 겹침' && warns[1] === '다른 회사 겹침' && warns[2] === '근무 겹침' && warns[3] !== '다른 회사 겹침', warns.join('|'))

    // P1 확정 한 번 누르기 → 확인 문구 + 그 카드 겹침 줄 진한 테두리·흔들림
    const b1 = homeSib(n, P1)
    ok("N(C1): P1 확정은 두 번 누르기 (data-sib-confirm · 처음 글자 '확정')", (await b1.count()) === 1 && (await b1.getAttribute('data-confirm')) === 'idle' && one(await b1.innerText()) === '확정')
    const before = await look(sibLine(n, P1))
    ok('N(C1): 누르기 전 겹침 줄은 옅은 테두리 (진한 테두리 없음)', !before.sh.includes(AMBER), before.sh)
    await b1.scrollIntoViewIfNeeded()
    await b1.click()
    await n.waitForTimeout(120)
    const bt = one(await b1.innerText().catch(() => ''))
    ok("N(C1) P1 처음 누름: '겹쳐도 확정?' (armed)", bt === '겹쳐도 확정?' && (await b1.getAttribute('data-confirm')) === 'armed', bt)
    const armed = await look(sibLine(n, P1))
    ok('N(C1) P1 처음 누름: 그 카드 겹침 줄에 진한 테두리 + 0.25초 흔들림', armed.sh.includes(AMBER) && armed.an.split(',').map((x) => x.trim()).includes('shake') && armed.du.split(',').every((x) => x.trim() === '0.25s'), JSON.stringify(armed))
    const other = await look(sibLine(n, P2))
    ok('N(C1) P1 처음 누름: 다른 사람(P2) 줄은 그대로', !other.sh.includes(AMBER), other.sh)
    const fit = await b1.evaluate((el) => ({ fit: el.scrollWidth <= el.clientWidth + 1, h: Math.round(el.getBoundingClientRect().height), right: el.getBoundingClientRect().right <= el.closest('[data-pending-card]').getBoundingClientRect().right + 0.5 }))
    ok('N(C1) P1 확인 문구: 한 줄로 버튼 안에 (< 50px) · 카드 안 · 360px 옆으로 안 밀림', !!fit && fit.fit && fit.h < 50 && fit.right && (await noSide(n)), JSON.stringify(fit))
    if (SHOTS) {
      await n.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      await n.waitForTimeout(150)
      const r = await pcard(n, P1).evaluate((el) => { const x = el.getBoundingClientRect(); return { top: x.top + scrollY, h: x.height } })
      await n.screenshot({ path: `${SHOTS}/685-home-armed.png`, clip: { x: 0, y: Math.max(0, r.top - 6), width: 360, height: Math.min(460, r.h + 12) }, fullPage: true }).catch(() => {})
    }
    await n.waitForTimeout(300)
    ok('N(C1) P1 처음 누름: 확정 안 됨 (대기 그대로)', (await st(0)) === 'applied')
    await n.waitForTimeout(4000)
    const after = await look(sibLine(n, P1))
    ok('N(C1) P1: 4초 뒤 원래 글자 · 진한 테두리 사라짐', one(await b1.innerText().catch(() => '')) === '확정' && !after.sh.includes(AMBER), after.sh)

    // 여러 명 고르기: P2(다른 회사 겹침) + P4 → '선택 2명 확정' 한 번 누르면 확인 문구 + P2 줄 강조
    await pick(n, P2).check()
    await pick(n, P4).check()
    const bo = bulkOk(n)
    await bo.waitFor({ timeout: 5000 }).catch(() => {})
    ok("N(C1) 2명 고름: '선택 2명 확정'", one(await bo.innerText().catch(() => '')) === '선택 2명 확정')
    ok('N(C1) 고르기만 해도 겹침 줄은 그대로 (누르기 전)', !(await look(sibLine(n, P2))).sh.includes(AMBER))
    await bo.click()
    await n.waitForTimeout(150)
    const bot = one(await bo.innerText().catch(() => ''))
    ok("N(C1) 선택 확정 처음 누름: '다른 회사 겹침 1명 · 확정?'", bot === '다른 회사 겹침 1명 · 확정?', bot)
    const g2 = await look(sibLine(n, P2))
    const g1 = await look(sibLine(n, P1))
    ok('N(C1) 선택 확정 처음 누름: 고른 P2 줄 진한 테두리 + 흔들림 · 안 고른 P1 줄은 그대로', g2.sh.includes(AMBER) && g2.an.includes('shake') && !g1.sh.includes(AMBER), `${g2.sh} ${g2.an} / ${g1.sh}`)
    const bfit = await bo.evaluate((el) => el.scrollWidth <= el.clientWidth + 1).catch(() => false)
    ok('N(C1) 선택 확정 문구: 버튼 안에 다 보임 · 360px 옆으로 안 밀림', bfit && (await noSide(n)))
    if (SHOTS) {
      const r = await n.locator('[data-bulk-bar]').evaluate((el) => { const x = el.getBoundingClientRect(); return { x: x.left, y: x.top, w: x.width, h: x.height } })
      await n.screenshot({ path: `${SHOTS}/685-bulk-armed.png`, clip: { x: 0, y: Math.max(0, r.y - 8), width: 360, height: r.h + 16 } }).catch(() => {})
      const r2 = await pcard(n, P2).evaluate((el) => { const x = el.getBoundingClientRect(); return { top: x.top + scrollY, h: x.height } })
      await n.screenshot({ path: `${SHOTS}/685-bulk-card.png`, clip: { x: 0, y: Math.max(0, r2.top - 6), width: 360, height: Math.min(460, r2.h + 12) }, fullPage: true }).catch(() => {})
    }
    ok('N(C1) 선택 확정 처음 누름: 아무도 확정 안 됨', (await st(1)) === 'applied' && (await st(3)) === 'applied')
    await n.waitForTimeout(4300)
    ok('N(C1) 선택 확정: 4초 뒤 원래 글자 · 테두리 사라짐', one(await bo.innerText().catch(() => '')) === '선택 2명 확정' && !(await look(sibLine(n, P2))).sh.includes(AMBER))
    await pick(n, P2).uncheck()
    await pick(n, P4).uncheck()

    // P1 두 번 누르면 확정 (막지 않음)
    await b1.click()
    await n.waitForTimeout(200)
    await b1.click()
    ok('N(C1) P1 두 번 누름: 확정됨 (서버 규칙 그대로)', await waitSt(0, 'approved'))

    // ── 3. 움직임 줄이기: 테두리만
    const nr = await mk(N, { company: C1, reduce: true })
    await home(nr)
    await homeSib(nr, P2).scrollIntoViewIfNeeded()
    await homeSib(nr, P2).click()
    await nr.waitForTimeout(120)
    const rl = await look(sibLine(nr, P2))
    ok('움직임 줄이기: 처음 누름 → 진한 테두리만 · 움직임 없음 · 글자는 같음', rl.sh.includes(AMBER) && rl.an === 'none' && one(await homeSib(nr, P2).innerText()) === '겹쳐도 확정?', JSON.stringify(rl))
    await nr.context().close()

    // ── 4. 넓은 화면 표
    const nw = await mk(N, { company: C1, wide: true })
    await home(nw)
    const row2 = nw.locator('tr', { has: nw.locator(`[data-app-sib-clash="${P2}"]`) })
    const wl0 = one(await row2.locator('[data-dash-sib-clash]').innerText().catch(() => ''))
    ok('넓은 화면(1280px): P2 줄에도 겹침 표시 · 확정은 두 번 누르기', wl0 === want && (await row2.locator('form[data-sib-confirm] button').count()) === 1, wl0)
    const wb = row2.locator('form[data-sib-confirm] button')
    await wb.click()
    await nw.waitForTimeout(120)
    const wt = one(await wb.innerText().catch(() => ''))
    const wl = await look(row2.locator('[data-app-sib-clash]'))
    ok("넓은 화면 처음 누름: '겹쳐도 확정?' · 그 줄 겹침 표시에 진한 테두리", wt === '겹쳐도 확정?' && wl.sh.includes(AMBER), `${wt} ${wl.sh}`)
    ok('넓은 화면: 옆으로 안 밀림 · 확정 안 됨', (await noSide(nw)) && (await st(1)) === 'applied')
    await nw.context().close()

    // ── 5. 지원자 탭 고르기 칸도 '다른 회사 겹침' → 같은 확인 문구
    await openApps(n, JOBS[0])
    const aw = await card(n, 1).locator('input[form="bulk-approve"]').getAttribute('data-warn').catch(() => 'x')
    ok("지원자 탭: P2 고르기 칸 '다른 회사 겹침'", aw === '다른 회사 겹침', String(aw))
    await card(n, 1).locator('input[form="bulk-approve"]').check()
    await card(n, 3).locator('input[form="bulk-approve"]').check()
    await bulkOk(n).click()
    await n.waitForTimeout(150)
    const at2 = one(await bulkOk(n).innerText().catch(() => ''))
    const al = await look(card(n, 1).locator('[data-app-sib-clash]'))
    ok("지원자 탭 선택 확정 처음 누름: '다른 회사 겹침 1명 · 확정?' · P2 카드 겹침 줄 강조", at2 === '다른 회사 겹침 1명 · 확정?' && al.sh.includes(AMBER), `${at2} ${al.sh}`)
    await n.waitForTimeout(4300)

    // ── 6. 홈에서 P2·P4 골라 두 번 누르면 확정 (P3는 그대로)
    await home(n)
    await pick(n, P2).check()
    await pick(n, P4).check()
    await bulkOk(n).click()
    await n.waitForTimeout(200)
    await bulkOk(n).click()
    const okP2 = await waitSt(1, 'approved')
    const okP4 = await waitSt(3, 'approved', 5000)
    ok('홈 선택 확정 두 번 누름: P2·P4 확정 · P3 대기 그대로', okP2 && okP4 && (await st(2)) === 'applied')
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
