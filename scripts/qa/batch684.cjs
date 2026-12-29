// 묶음 684 (정기 개선 2026-12-30 03:35 KST)
// 기능 · 지원자 탭: 내가 함께 맡은 다른 회사에서 같은 시간에 확정된 사람('⚠ … 확정과 겹침' 줄이 있는 사람)의 확정은 한 번 더 눌러야 확정
//   버튼 '겹쳐도 확정?' (휴대폰·넓은 표 같음 · 왜인지는 진해지는 겹침 줄이 보여 줌) · 처음 누름엔 확정 안 됨 · 두 번째 누름에 확정 (막지는 않음 · 서버 규칙 그대로)
//   '대기 n명 모두 확정'도 '다른 회사와 겹치는 n명 포함 · 확정?' (이 회사 겹침으로 서버가 빼는 사람·보류는 세지 않음)
// 인터랙션 · 한 번 누르면 그 카드(표 줄)의 '⚠ … 확정과 겹침' 줄에 진한 테두리 + 0.25초 흔들림 · 4초 뒤 원래대로 · 움직임 줄이기면 테두리만 · 360px 옆으로 안 밀림
// 자료 분리 점검 53: 이 회사만 맡은 관리자 · 다른 회사 쿠키 · 최고 관리자 둘러보기 → 예전 그대로 한 번 누르기 · 다른 회사 이름 없음
// node scripts/qa/batch684.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6840000 + n).toString(16).padStart(12, '0')}`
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
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째684', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6841', created_at: at })
  for (const [uid, name] of [[N, '두회사684'], [K, '한회사684']]) await rest('users', 'POST', { ...ua, id: uid, name, phone: null, is_super: false })
  const members = [[C1, N, 'admin'], [C2, N, 'admin'], [C1, K, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const userRow = {}
  for (const [uid, name] of [[P1, '육팔사가'], [P2, '육팔사나'], [P3, '육팔사다'], [P4, '육팔사라']]) {
    userRow[uid] = { ...uw, id: uid, name, phone: null, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], birth_date: '1999-05-05', member_type: 'worker', photo_at: null, created_at: '2026-09-01T00:00:00Z' }
    await rest('users', 'POST', userRow[uid])
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  // [회사, 이름, 제목, 날짜, 시작, 끝]
  const jobs = [
    [C1, c1.company_name, '우리 행사684', day(2), '10:00', '14:00'], // 0 J0: 지원자 탭을 볼 공고
    [C2, '주식회사 둘째684', '둘째 확정684', day(2), '12:00', '16:00'], // 1: P1·P2·P3 확정 → 다른 회사 겹침
    [C1, c1.company_name, '우리 다른684', day(2), '11:00', '13:00'], // 2: P3 확정 → 이 회사 겹침 (확정 불가 · 서버가 뺌)
  ]
  const full = []
  for (const [i, [co, cname, title, date, s, e]] of jobs.entries()) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: JOBS[i], company_id: co, company: { company_name: cname }, title, status: 'open', start_date: date, end_date: date, start_time: `${s}:00`, end_time: `${e}:00`, day_times: null, conditions: [], headcount: 5, pay_day: null, required_docs: [], applications: [], attendance: [], meeting_point: '정문684', created_at: at })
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
  try {
    // ── 1. 자료 분리 점검 53 (먼저 · 아무것도 바꾸지 않음)
    for (const [label, uid, co] of [['K(C1만)', K, C1], ['K + 둘째 회사 쿠키(hw_company 바꿔 넣기)', K, C2], ['최고 관리자 A(둘러보기)', A, C1]]) {
      const p = await mk(uid, { company: co })
      await openApps(p, JOBS[0])
      // 최고 관리자는 회사 고르기 목록에 모든 회사가 보이므로 지원자 목록 안에서만 이름을 봄
      const listText = uid === A ? await p.locator('[data-app-list]').first().innerText().catch(() => '') : await p.content()
      const plain = (await okBtn(p, 0).count()) === 1 && (await okBtn(p, 0).getAttribute('data-confirm')) === null
      const sibN = await p.locator('[data-sib-confirm]').count()
      ok(`${label}: P1 확정은 한 번 누르면 확정(예전 그대로) · 두 번 누르기 없음 · 둘째684 이름 없음`, plain && sibN === 0 && !listText.includes('둘째684'), `plain=${plain} sib=${sibN} name=${listText.includes('둘째684')}`)
      ok(`${label}: '대기 4명 모두 확정'도 예전 그대로 (한 번 누르기)`, one(await allBtn(p).innerText().catch(() => '')) === '대기 4명 모두 확정' && (await allBtn(p).getAttribute('data-confirm').catch(() => 'x')) === null)
      await p.context().close()
    }
    const pw = await mk(P1, { admin: false })
    await pw.goto(`${D}/admin/jobs/${JOBS[0]}?tab=apps`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('근무자 P1: 관리자 화면 못 엶', !new URL(pw.url()).pathname.startsWith('/admin/jobs') && (await pw.locator('[data-sib-confirm]').count()) === 0, pw.url())
    await pw.context().close()

    // ── 2. 두 회사를 맡은 N이 C1 공고 지원자 탭에서 (휴대폰 360px)
    const n = await mk(N, { company: C1 })
    await openApps(n, JOBS[0])
    ok('N(C1): P1(다른 회사 겹침) 확정은 두 번 누르기 (data-sib-confirm · 처음 글자 ‘확정’)', (await sibBtn(n, 0).count()) === 1 && (await sibBtn(n, 0).getAttribute('data-confirm')) === 'idle' && one(await sibBtn(n, 0).innerText()) === '확정')
    ok('N(C1): P4(겹침 없음) 확정은 예전 그대로 한 번', (await okBtn(n, 3).count()) === 1 && (await okBtn(n, 3).getAttribute('data-confirm')) === null && (await card(n, 3).locator('[data-sib-confirm]').count()) === 0)
    ok('N(C1): P3(이 회사 같은 시간 확정) 은 예전 그대로 ‘겹쳐서 확정 못 해요’ · 두 번 누르기 버튼 없음', (await card(n, 2).locator('[data-approve-blocked]').count()) === 1 && (await card(n, 2).locator('[data-sib-confirm]').count()) === 0)
    // 모두 확정: 처음 누름은 확인 문구만
    const ab = allBtn(n)
    ok("N(C1): '대기 4명 모두 확정' 은 두 번 누르기", one(await ab.innerText().catch(() => '')) === '대기 4명 모두 확정' && (await ab.getAttribute('data-confirm')) === 'idle')
    await ab.scrollIntoViewIfNeeded()
    await ab.click()
    await n.waitForTimeout(250)
    const abt = one(await ab.innerText().catch(() => ''))
    ok("N(C1) 모두 확정 처음 누름: '다른 회사와 겹치는 2명 포함 · 확정?' (P3는 서버가 빼므로 안 셈)", abt === '다른 회사와 겹치는 2명 포함 · 확정?', abt)
    const abFit = await ab.evaluate((el) => el.scrollWidth <= el.clientWidth + 1).catch(() => false)
    ok('N(C1) 모두 확정 문구: 버튼 안에 다 보임 · 360px 옆으로 안 밀림', abFit && (await noSide(n)))
    if (SHOTS) {
      await n.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      const r = await ab.evaluate((el) => { const f = el.closest('form').parentElement.getBoundingClientRect(); return { top: f.top + scrollY, h: f.height } })
      await n.screenshot({ path: `${SHOTS}/684-bulk-armed.png`, clip: { x: 0, y: Math.max(0, r.top - 8), width: 360, height: Math.min(160, r.h + 16) }, fullPage: true }).catch(() => {})
    }
    ok('N(C1) 모두 확정 처음 누름: 아무도 확정 안 됨', (await st(0)) === 'applied' && (await st(1)) === 'applied' && (await st(3)) === 'applied')
    await n.waitForTimeout(4300)
    ok('N(C1) 모두 확정: 4초 뒤 원래 글자로', one(await ab.innerText().catch(() => '')) === '대기 4명 모두 확정')

    // P1 확정 한 번 누르기 → 확인 문구 + 겹침 줄 진한 테두리·흔들림
    const b1 = sibBtn(n, 0)
    const line1 = card(n, 0).locator('[data-app-sib-clash]')
    const before = await look(line1)
    ok('N(C1): 누르기 전 겹침 줄은 옅은 테두리 (진한 테두리 없음)', !before.sh.includes(AMBER), before.sh)
    await b1.scrollIntoViewIfNeeded()
    await b1.click()
    await n.waitForTimeout(120)
    const t1 = one(await b1.innerText().catch(() => ''))
    ok("N(C1) P1 처음 누름: '겹쳐도 확정?' (armed)", t1 === '겹쳐도 확정?' && (await b1.getAttribute('data-confirm')) === 'armed', t1)
    const armed = await look(line1)
    ok('N(C1) P1 처음 누름: 그 카드 겹침 줄에 진한 테두리 + 0.25초 흔들림', armed.sh.includes(AMBER) && armed.an.split(',').map((x) => x.trim()).includes('shake') && armed.du.split(',').every((x) => x.trim() === '0.25s'), JSON.stringify(armed))
    const other = await look(card(n, 1).locator('[data-app-sib-clash]'))
    ok('N(C1) P1 처음 누름: 다른 사람(P2) 줄은 그대로', !other.sh.includes(AMBER), other.sh)
    const fit = await b1.evaluate((el) => ({ fit: el.scrollWidth <= el.clientWidth + 1, h: Math.round(el.getBoundingClientRect().height), right: el.getBoundingClientRect().right <= el.closest('.card').getBoundingClientRect().right + 0.5 })).catch(() => null)
    ok('N(C1) P1 확인 문구: 한 줄로 버튼 안에 (< 50px) · 카드 안 · 360px 옆으로 안 밀림', !!fit && fit.fit && fit.h < 50 && fit.right && (await noSide(n)), JSON.stringify(fit))
    if (SHOTS) {
      await n.waitForTimeout(150)
      const r = await card(n, 0).evaluate((el) => { const x = el.getBoundingClientRect(); return { top: x.top + scrollY, h: x.height } })
      await n.screenshot({ path: `${SHOTS}/684-card-armed.png`, clip: { x: 0, y: Math.max(0, r.top - 6), width: 360, height: Math.min(420, r.h + 12) }, fullPage: true }).catch(() => {})
    }
    await n.waitForTimeout(300)
    ok('N(C1) P1 처음 누름: 확정 안 됨 (대기 그대로)', (await st(0)) === 'applied')
    await n.waitForTimeout(4000)
    const after = await look(line1)
    ok('N(C1) P1: 4초 뒤 원래 글자 · 진한 테두리 사라짐', one(await b1.innerText().catch(() => '')) === '확정' && !after.sh.includes(AMBER), after.sh)
    // 두 번 누르면 확정
    await b1.click()
    await n.waitForTimeout(200)
    await b1.click()
    ok('N(C1) P1 두 번 누름: 확정됨 (막지 않음 · 서버 규칙 그대로)', await waitSt(0, 'approved'))

    // ── 3. 넓은 화면 표: '겹쳐도 확정?' + 그 줄 테두리
    const nw = await mk(N, { company: C1, wide: true })
    await openApps(nw, JOBS[0])
    const row2 = nw.locator('tr', { has: nw.locator(`[data-app-sib-clash="${P2}"]`) })
    const wb = row2.locator('form[data-sib-confirm] button')
    ok('넓은 화면(1280px): P2 줄 확정도 두 번 누르기', (await wb.count()) === 1)
    await wb.click()
    await nw.waitForTimeout(120)
    const wt = one(await wb.innerText().catch(() => ''))
    const wl = await look(row2.locator('[data-app-sib-clash]'))
    ok("넓은 화면 처음 누름: '겹쳐도 확정?' · 그 줄 겹침 표시에 진한 테두리", wt === '겹쳐도 확정?' && wl.sh.includes(AMBER), `${wt} ${wl.sh}`)
    ok('넓은 화면: 옆으로 안 밀림 · 확정 안 됨', (await noSide(nw)) && (await st(1)) === 'applied')
    await nw.context().close()

    // ── 4. 움직임 줄이기: 테두리만 (흔들림 없음)
    const nr = await mk(N, { company: C1, reduce: true })
    await openApps(nr, JOBS[0])
    await sibBtn(nr, 1).scrollIntoViewIfNeeded()
    await sibBtn(nr, 1).click()
    await nr.waitForTimeout(120)
    const rl = await look(card(nr, 1).locator('[data-app-sib-clash]'))
    ok('움직임 줄이기: 처음 누름 → 진한 테두리만 · 움직임 없음 · 글자는 같음', rl.sh.includes(AMBER) && rl.an === 'none' && one(await sibBtn(nr, 1).innerText()) === '겹쳐도 확정?', JSON.stringify(rl))
    await nr.context().close()

    // ── 5. P1 확정 뒤 모두 확정: 남은 겹침 1명 · 두 번 누르면 P2·P4 확정 (P3는 서버가 뺌)
    await openApps(n, JOBS[0])
    const ab2 = allBtn(n)
    ok("P1 확정 뒤: '대기 3명 모두 확정'", one(await ab2.innerText().catch(() => '')) === '대기 3명 모두 확정')
    await ab2.scrollIntoViewIfNeeded()
    await ab2.click()
    await n.waitForTimeout(200)
    const ab2t = one(await ab2.innerText().catch(() => ''))
    ok("처음 누름: '다른 회사와 겹치는 1명 포함 · 확정?'", ab2t === '다른 회사와 겹치는 1명 포함 · 확정?', ab2t)
    await ab2.click()
    const okP2 = await waitSt(1, 'approved')
    const okP4 = await waitSt(3, 'approved', 5000)
    ok('두 번 누름: P2·P4 확정 · P3(이 회사 같은 시간 확정)는 서버가 빼서 대기 그대로', okP2 && okP4 && (await st(2)) === 'applied')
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
