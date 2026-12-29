// 묶음 683 (정기 개선 2026-12-30 02:35 KST)
// 기능 · 공고 지원자 탭: '⚠ 둘째683 확정과 겹침 · M/D(요일) 12:00~16:00 외 1건' — 대기·확정 지원자가 내가 함께 맡은 다른 회사에서 같은 시간에 확정된 근무
//   알려 주기만 (확정 버튼은 그대로 · 서버 규칙은 이 회사 안에서만) · 회사 짧은 이름 · 날짜 · 시간만 (공고 제목 없음) · 끝날 때까지 공고는 'HH:MM부터'
//   빼는 것: 지원만 한 것 · 취소된 지원 · 임시 저장/취소된 공고 · 시간이 안 겹치는 것 · 지금 보는 회사(그 회사 공고에서는 그 회사 근무를 다시 안 셈)
// 인터랙션 · 줄을 누르면 근무자 정보의 '내 다른 회사 · 앞으로 14일 근무' 상자로 내려가 테두리 (HashFocus · 0.2초) · 주소로 바로 오면 한 번 퍼짐 (flash-ring 0.3초)
//   14일 넘는 근무면 근무자 정보 맨 위로 (#other-next 없음) · 줄 0.25초 톡 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 자료 분리 점검 52: 이 회사만 맡은 관리자 · 다른 회사 쿠키를 넣은 경우 · 최고 관리자 둘러보기 · 근무자 본인 → 줄 없음 · 다른 회사 이름 없음
// node scripts/qa/batch683.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6830000 + n).toString(16).padStart(12, '0')}`
// C2·C3: 둘째·셋째 회사 · N: C1·C2·C3을 함께 맡은 관리자 · K: C1만 맡은 관리자 · P1~P5: 근무자 (전화번호 없음)
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const [P1, P2, P3, P4, P5] = [1, 2, 3, 4, 5].map((n) => id('bbbbbbbb', n))
const JOBS = Array.from({ length: 11 }, (_, i) => id('cccccccc', i + 1))
const APPS = Array.from({ length: 16 }, (_, i) => id('11111111', i + 1))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const day = (n) => addDays(today, n)
const WK = ['일', '월', '화', '수', '목', '금', '토']
const fmt = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}(${WK[new Date(`${d}T00:00:00Z`).getUTCDay()]})`
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` // '외 n건'이 붙으면 요일 없이

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const core1 = c1.company_name.replace(/^(주식회사|\(주\)|㈜)\s*/, '').replace(/\s*(주식회사|\(주\)|㈜)$/, '')
  for (const [co, name, code] of [[C2, '주식회사 둘째683', 'ZZZZ6831'], [C3, '셋째683', 'ZZZZ6832']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  for (const [uid, name] of [[N, '세회사683'], [K, '한회사683']]) await rest('users', 'POST', { ...ua, id: uid, name, phone: null, is_super: false })
  const members = [[C1, N, 'admin'], [C2, N, 'admin'], [C3, N, 'owner'], [C1, K, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const userRow = {}
  for (const [uid, name] of [[P1, '육팔삼가'], [P2, '육팔삼나'], [P3, '육팔삼다'], [P4, '육팔삼라'], [P5, '육팔삼마']]) {
    userRow[uid] = { ...uw, id: uid, name, phone: null, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], birth_date: '1999-05-05', member_type: 'worker', photo_at: null, created_at: '2026-09-01T00:00:00Z' }
    await rest('users', 'POST', userRow[uid])
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const endOpen = [{ label: '종료 시각', value: '행사 끝날 때까지' }]
  // [회사, 이름, 제목, 공고 상태, 날짜, 시작, 끝, 추가 조건]
  const jobs = [
    [C1, c1.company_name, '우리 행사683', 'open', day(2), '10:00', '14:00'], // 0 J0: 지원자 탭을 볼 공고
    [C2, '주식회사 둘째683', '둘째 확정683', 'open', day(2), '12:00', '16:00'], // 1: P1 확정 → 겹침
    [C3, '셋째683', '셋째 확정683', 'closed', day(2), '13:00', '15:00'], // 2: P1 확정 → 겹침 (둘째)
    [C3, '셋째683', '셋째 끝날때683', 'open', day(2), '09:00', '11:00', endOpen], // 3: P2 확정 → 'HH:MM부터'
    [C2, '주식회사 둘째683', '둘째 안겹침683', 'open', day(2), '15:00', '18:00'], // 4: P3 확정 · 시간 안 겹침
    [C2, '주식회사 둘째683', '둘째 지원만683', 'open', day(2), '10:00', '14:00'], // 5: P4 지원만
    [C3, '셋째683', '셋째 임시683', 'draft', day(2), '10:00', '14:00'], // 6: P4 확정 · 임시 저장
    [C2, '주식회사 둘째683', '둘째 취소공고683', 'cancelled', day(2), '10:00', '14:00'], // 7: P4 확정 · 공고 취소
    [C2, '주식회사 둘째683', '둘째 지원취소683', 'open', day(2), '10:00', '14:00'], // 8: P4 지원 취소
    [C1, c1.company_name, '우리 먼날683', 'open', day(20), '10:00', '14:00'], // 9 J9: 14일 넘는 공고
    [C2, '주식회사 둘째683', '둘째 먼날683', 'open', day(20), '11:00', '13:00'], // 10: P5 확정 → 겹침 (14일 넘음)
  ]
  const full = []
  for (const [i, [co, cname, title, status, date, st, et, cond]] of jobs.entries()) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: JOBS[i], company_id: co, company: { company_name: cname }, title, status, start_date: date, end_date: date, start_time: `${st}:00`, end_time: `${et}:00`, day_times: null, conditions: cond ?? [], headcount: 5, pay_day: null, required_docs: [], applications: [], attendance: [], meeting_point: '정문683', created_at: at })
    full[i] = (await rest(`jobs?id=eq.${JOBS[i]}`))[0]
  }
  // [지원 번호, 공고 번호, 사람, 지원 상태]
  const apps = [
    [0, 0, P1, 'applied'], [1, 0, P2, 'approved'], [2, 0, P3, 'applied'], [3, 0, P4, 'applied'],
    [4, 1, P1, 'approved'], [5, 2, P1, 'approved'], [6, 3, P2, 'approved'], [7, 4, P3, 'approved'],
    [8, 5, P4, 'applied'], [9, 6, P4, 'approved'], [10, 7, P4, 'approved'], [11, 8, P4, 'cancelled'],
    [12, 9, P5, 'applied'], [13, 10, P5, 'approved'],
  ]
  for (const [ai, ji, uid, st] of apps) {
    await rest('applications', 'POST', { id: APPS[ai], company_id: jobs[ji][0], job_id: JOBS[ji], user_id: uid, status: st, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: st === 'applied' ? null : at, held_at: null, created_at: new Date(Date.now() - (20 - ai) * 60e3).toISOString(), job: full[ji], user: userRow[uid] })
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
  // 접힌 '확정' 칸을 펼침 (펼칠 때 그림)
  const openDone = async (p, appId) => {
    const sum = p.locator('details[data-app-group="확정"] > summary').first()
    if (await sum.count()) {
      const open = await p.locator('details[data-app-group="확정"]').first().evaluate((d) => d.open)
      if (!open) await sum.click()
    }
    await p.locator(`#app-${appId}`).waitFor({ timeout: 10000 }).catch(() => {})
  }
  const line = (p, appId) => p.locator(`#app-${appId} [data-app-sib-clash]`)
  const anim = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return [s.animationName, s.animationDuration] }).catch(() => ['?', '?'])
  try {
    // ── 1. 세 회사를 맡은 N이 우리 회사(C1) 공고 지원자 탭에서
    const n = await mk(N, { company: C1 })
    await openApps(n, JOBS[0])
    const l1 = line(n, APPS[0])
    const t1 = one(await l1.innerText().catch(() => ''))
    ok(`N(C1): 대기 P1 '⚠ 둘째683 확정과 겹침 · ${md(day(2))} 12:00~16:00 외 1건' (가장 이른 겹침 · 셋째는 '외 1건' · 요일 뺌)`, t1 === `⚠ 둘째683 확정과 겹침 · ${md(day(2))} 12:00~16:00 외 1건`, t1)
    ok('N(C1): 줄은 하나 · 짧은 이름 굵게 · 공고 제목 없음', (await l1.count()) === 1 && one(await l1.locator('b').innerText().catch(() => '')) === '둘째683' && !/둘째 확정683|셋째 확정683/.test(t1))
    const title1 = (await l1.getAttribute('title').catch(() => '')) ?? ''
    ok("N(C1): 설명에 전체 이름 '주식회사 둘째683' · 요일 있는 날짜 · '외 1건' · '확정은 막지 않아요'", title1.includes('주식회사 둘째683') && title1.includes(`${fmt(day(2))} 12:00~16:00`) && title1.includes('외 1건') && title1.includes('확정은 막지 않아요'), title1)
    const href1 = await l1.getAttribute('href').catch(() => '')
    ok('N(C1): 누르면 근무자 정보 #other-next (14일 안)', href1 === `/admin/workers/${P1}#other-next`, String(href1))
    const a1 = await anim(l1)
    ok('N(C1): 줄 0.25초 톡 (pop)', a1[0] === 'pop' && a1[1] === '0.25s', a1.join(' '))
    const fit1 = await l1.evaluate((el) => { const r = el.getBoundingClientRect(); const c = el.closest('.card').getBoundingClientRect(); const b = el.querySelector('b'); return { h: Math.round(r.height), inside: r.right <= c.right + 0.5, nameCut: b.scrollWidth > b.clientWidth + 1 } })
    ok('N(C1): 한 줄 (< 30px) · 카드 안 · 회사 이름 안 잘림 · 360px 옆으로 안 밀림', fit1.h < 30 && fit1.inside && !fit1.nameCut && (await noSide(n)), JSON.stringify(fit1))
    ok('N(C1): 막지 않음 — P1 카드에 ⛔ 같은 시간 확정 줄 없음', (await n.locator(`#app-${APPS[0]} [data-app-busy]`).count()) === 0)
    ok('N(C1): P3(시간 안 겹침) · P4(지원만·임시·취소 공고·취소 지원) 줄 없음', (await line(n, APPS[2]).count()) === 0 && (await line(n, APPS[3]).count()) === 0)
    await openDone(n, APPS[1])
    const t2 = one(await line(n, APPS[1]).innerText().catch(() => ''))
    ok(`N(C1): 확정 P2 '⚠ 셋째683 확정과 겹침 · ${fmt(day(2))} 09:00부터' (끝날 때까지 공고)`, t2 === `⚠ 셋째683 확정과 겹침 · ${fmt(day(2))} 09:00부터`, t2)
    if (SHOTS) {
      await n.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      await n.locator(`#app-${APPS[0]}`).scrollIntoViewIfNeeded()
      await n.waitForTimeout(400)
      const r = await n.locator(`#app-${APPS[0]}`).evaluate((el) => { const x = el.getBoundingClientRect(); const l = el.querySelector('[data-app-sib-clash]').getBoundingClientRect(); return { top: x.top + scrollY, bottom: l.bottom + scrollY } })
      await n.screenshot({ path: `${SHOTS}/683-apps-line.png`, clip: { x: 0, y: Math.max(0, r.top - 6), width: 360, height: Math.min(400, r.bottom - r.top + 14) }, fullPage: true }).catch(() => {})
    }

    // 14일 넘는 공고: 줄은 있고 근무자 정보 맨 위로 (#other-next 없음)
    await openApps(n, JOBS[9])
    const l5 = line(n, APPS[12])
    ok(`N(C1) 먼 공고: P5 '⚠ 둘째683 확정과 겹침 · ${fmt(day(20))} 11:00~13:00' · 링크에 #other-next 없음`, one(await l5.innerText().catch(() => '')) === `⚠ 둘째683 확정과 겹침 · ${fmt(day(20))} 11:00~13:00` && (await l5.getAttribute('href').catch(() => '')) === `/admin/workers/${P5}`, one(await l5.innerText().catch(() => '')))

    // ── 2. 줄을 누르면 근무자 정보 '앞으로 14일 근무' 상자로 + 테두리
    await openApps(n, JOBS[0])
    await line(n, APPS[0]).click()
    await n.waitForURL((u) => u.pathname === `/admin/workers/${P1}`, { timeout: 15000 }).catch(() => {})
    const boxSel = '#other-next'
    await n.locator(`${boxSel}[data-hash-focus]`).waitFor({ timeout: 8000 }).catch(() => {})
    await n.waitForTimeout(450)
    const land = await n.locator(boxSel).evaluate((el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el); return { focus: el.hasAttribute('data-hash-focus'), ring: s.boxShadow, tr: s.transitionDuration, inView: r.top >= 0 && r.top < innerHeight, rows: el.querySelectorAll('[data-worker-other-next-row]').length } }).catch(() => null)
    ok('누르면: 근무자 정보로 · 주소 #other-next', new URL(n.url()).hash === '#other-next', n.url())
    ok('누르면: 상자에 테두리 (data-hash-focus · ring) · 화면 안 · 0.2초', !!land && land.focus && land.ring !== 'none' && land.inView && land.tr.split(',').some((x) => x.trim() === '0.2s'), JSON.stringify(land))
    ok('상자: 둘째·셋째 근무 2줄 (같은 날 겹치는 두 건)', land?.rows === 2, String(land?.rows))
    if (SHOTS) {
      await n.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      await n.waitForTimeout(100)
      const r = await n.locator(boxSel).evaluate((el) => { const x = el.getBoundingClientRect(); return { top: x.top + scrollY, h: x.height } })
      await n.screenshot({ path: `${SHOTS}/683-worker-land.png`, clip: { x: 0, y: Math.max(0, r.top - 10), width: 360, height: r.h + 20 }, fullPage: true }).catch(() => {})
    }
    // 주소로 바로 오면: 한 번 퍼짐 (flash-ring 0.3초)
    const nd = await mk(N, { company: C1 })
    await nd.goto(`${D}/admin/workers/${P1}#other-next`, { waitUntil: 'domcontentloaded' })
    await nd.locator(boxSel).waitFor({ timeout: 15000 }).catch(() => {})
    const da = await anim(nd.locator(boxSel))
    ok('주소로 바로: :target 퍼짐 (flash-ring 0.3초)', da[0] === 'flash-ring' && da[1] === '0.3s', da.join(' '))

    // ── 3. 넓은 화면 표에도 같은 줄
    const nw = await mk(N, { company: C1, wide: true })
    await openApps(nw, JOBS[0])
    const wl = nw.locator(`table [data-app-sib-clash="${P1}"]`)
    ok('넓은 화면(1280px) 표: P1 줄 있음 · 같은 글', (await wl.count()) === 1 && one(await wl.innerText().catch(() => '')) === t1, one(await wl.innerText().catch(() => '')))

    // ── 4. 대조: N이 둘째(C2) 공고에서 보면 둘째 근무는 빼고 셋째만 · C1은 지원만이라 안 셈
    const n2 = await mk(N, { company: C2 })
    await openApps(n2, JOBS[1])
    await openDone(n2, APPS[4])
    const t4 = one(await line(n2, APPS[4]).innerText().catch(() => ''))
    ok(`N(C2) 둘째 공고: P1 '⚠ 셋째683 확정과 겹침 · ${fmt(day(2))} 13:00~15:00' (둘째·우리 회사 지원은 안 셈)`, t4 === `⚠ 셋째683 확정과 겹침 · ${fmt(day(2))} 13:00~15:00` && !t4.includes(core1), t4)

    // ── 5. 자료 분리 점검 52
    const k = await mk(K, { company: C1 })
    await openApps(k, JOBS[0])
    const kHtml = await k.content()
    ok('K(C1만): 지원자 카드는 보임 (대조)', (await k.locator(`#app-${APPS[0]}`).count()) === 1)
    ok('K(C1만): 줄 없음 · 둘째683·셋째683 이름 없음', !kHtml.includes('data-app-sib-clash') && !kHtml.includes('둘째683') && !kHtml.includes('셋째683'))
    const kf = await mk(K, { company: C2 })
    await openApps(kf, JOBS[0])
    const kfHtml = await kf.content()
    ok('K + 둘째 회사 쿠키(hw_company 바꿔 넣기): 줄 없음 · 이름 없음', !kfHtml.includes('data-app-sib-clash') && !kfHtml.includes('둘째683') && !kfHtml.includes('셋째683'))
    const sa = await mk(A, { company: C1 })
    await openApps(sa, JOBS[0])
    const saList = await sa.locator('[data-app-list]').first().innerText().catch(() => '')
    ok('최고 관리자 A(소속 아닌 회사는 둘러보기만): 줄 없음 · 지원자 목록에 둘째683·셋째683 없음', (await sa.locator('[data-app-sib-clash]').count()) === 0 && !saList.includes('둘째683') && !saList.includes('셋째683'))
    const pw = await mk(P1, { admin: false })
    await pw.goto(`${D}/admin/jobs/${JOBS[0]}?tab=apps`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('근무자 P1: 관리자 화면 못 엶 · 줄 없음', !new URL(pw.url()).pathname.startsWith('/admin/jobs') && (await pw.locator('[data-app-sib-clash]').count()) === 0, pw.url())

    // ── 6. 움직임 줄이기: 줄 톡 없음 · 주소로 와도 퍼짐 없음 (글은 그대로)
    const nr = await mk(N, { company: C1, reduce: true })
    await openApps(nr, JOBS[0])
    const ra = await anim(line(nr, APPS[0]))
    ok('움직임 줄이기: 줄 움직임 없음 · 글 그대로', ra[0] === 'none' && one(await line(nr, APPS[0]).innerText().catch(() => '')) === t1, ra.join(' '))
    await nr.goto(`${D}/admin/workers/${P1}#other-next`, { waitUntil: 'domcontentloaded' })
    await nr.locator(boxSel).waitFor({ timeout: 15000 }).catch(() => {})
    const rda = await anim(nr.locator(boxSel))
    ok('움직임 줄이기: 상자 퍼짐 없음', rda[0] === 'none', rda.join(' '))
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없이 끝까지', false, String(e?.stack ?? e).slice(0, 400))
  } finally {
    await b.close()
    for (const x of APPS) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of JOBS) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    for (const u of [N, K, P1, P2, P3, P4, P5]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const co of [C2, C3]) await rest(`companies?id=eq.${co}`, 'DELETE')
    const left = [
      ...((await rest(`jobs?id=in.(${JOBS.join(',')})`)) ?? []),
      ...((await rest(`applications?id=in.(${APPS.join(',')})`)) ?? []),
      ...((await rest(`users?id=in.(${[N, K, P1, P2, P3, P4, P5].join(',')})`)) ?? []),
      ...((await rest(`companies?id=in.(${C2},${C3})`)) ?? []),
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
