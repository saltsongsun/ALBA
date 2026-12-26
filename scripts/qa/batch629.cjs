// 묶음 629 (정기 개선 2026-12-23 16:35 UTC · 12/24 01:35 KST)
// 기능 · 관리자 문의 대화 머리: 내가 함께 맡은 다른 회사에서 이 사람이 일한 날 배지
//   '다른 회사 둘째629 2일' / '내 다른 회사 2곳 · 4일' (출근한 날만 · 오늘까지 · 안 온 날·앞날은 안 셈) · 누르면 근무자 정보
// 자료 분리 점검:
//   이 회사만 맡은 관리자(다른 회사 쿠키를 넣어도) · 최고 관리자(소속 아닌 회사)에겐 배지·회사 이름이 안 보임
//   두 회사만 함께 맡은 관리자는 그 회사만 (같은 사람이 일한 셋째 회사는 안 보임)
// 인터랙션 · 전화·문자 버튼 옆 번호를 누르면 복사 + '✓ 번호를 복사했어요' (0.2초 톡 · 번호 1.6초 초록 · 화면 안 넘어감 · 크기 그대로)
//   키보드(Enter)도 됨 · 움직임 줄이기면 톡 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch629.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6290000 + n).toString(16).padStart(12, '0')}`
// C2·C3: 둘째·셋째 회사 · N: C1·C2·C3 관리자 · M: C1·C2 관리자 · K: C1만 · P·Q·R: 근무자 (모두 C1 공고 J에 지원)
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const [N, M, K] = [1, 2, 3].map((n) => id('aaaaaaaa', n))
const [P, Q, R] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const [JB, JC] = [1, 2].map((n) => id('cccccccc', n))
const APPS = [1, 2, 3, 4, 5, 6].map((n) => id('11111111', n))
const ATT = Array.from({ length: 9 }, (_, i) => id('eeeeeeee', i + 1))
const NAMES = { [P]: '육이구가', [Q]: '육이구나', [R]: '육이구다' }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  for (const [co, name, code] of [[C2, '주식회사 둘째629', 'ZZZZ6291'], [C3, '셋째629', 'ZZZZ6292']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  let pn = 10
  for (const [uid, name] of [[N, '세회사629'], [M, '두회사629'], [K, '한회사629']]) {
    await rest('users', 'POST', { ...ua, id: uid, name, phone: `010629100${pn++}`, is_super: false })
  }
  const members = [[C1, N, 'admin'], [C2, N, 'admin'], [C3, N, 'owner'], [C1, M, 'admin'], [C2, M, 'owner'], [C1, K, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const userRow = {}
  for (const uid of [P, Q, R]) {
    userRow[uid] = { ...uw, id: uid, name: NAMES[uid], phone: `010629000${pn++}`, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], birth_date: '1999-05-05', member_type: 'worker', photo_at: null, created_at: new Date(Date.now() - 60e3).toISOString() }
    await rest('users', 'POST', userRow[uid])
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  for (const [jid, co, cname, title, start, end] of [
    [JB, C2, '주식회사 둘째629', '둘째회사 행사629', addDays(today, -20), addDays(today, 3)],
    [JC, C3, '셋째629', '셋째회사 행사629', addDays(today, -12), addDays(today, -12)],
  ]) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: cname }, title, status: 'open', start_date: start, end_date: end, start_time: '10:00:00', end_time: '14:00:00', headcount: 3, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
  }
  const [fb] = await rest(`jobs?id=eq.${JB}`)
  const [fc] = await rest(`jobs?id=eq.${JC}`)
  // 다른 회사 확정 (지난 근무)
  for (const [aid, jid, co, uid, full] of [[APPS[0], JB, C2, P, fb], [APPS[1], JC, C3, P, fc], [APPS[2], JB, C2, Q, fb]]) {
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: uid, status: 'approved', available_dates: ['2000-01-01'], position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: userRow[uid] })
  }
  // C1 공고 J에 세 사람 지원 (대기) → 이 회사 문의 대화를 열 수 있음
  for (const [i, uid] of [P, Q, R].entries()) {
    await rest('applications', 'POST', { id: APPS[3 + i], company_id: C1, job_id: J, user_id: uid, status: 'applied', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: null, held_at: null, created_at: new Date(Date.now() - (10 - i) * 60e3).toISOString(), job: base, user: userRow[uid] })
  }
  // P: 둘째 3일(출근) + 1일(안 옴) + 앞날 1일(출근 시각이 있어도 안 셈) · 셋째 1일 → '내 다른 회사 2곳 · 4일'
  // Q: 둘째 2일 → '다른 회사 둘째629 2일' · R: 없음
  const rows = [
    [JB, C2, P, addDays(today, -20), true], [JB, C2, P, addDays(today, -19), true], [JB, C2, P, addDays(today, -6), true], [JB, C2, P, addDays(today, -5), false], [JB, C2, P, addDays(today, 2), true],
    [JC, C3, P, addDays(today, -12), true],
    [JB, C2, Q, addDays(today, -19), true], [JB, C2, Q, addDays(today, -18), true],
  ]
  for (const [i, [jid, co, uid, date, came]] of rows.entries()) {
    await rest('attendance', 'POST', {
      id: ATT[i], company_id: co, job_id: jid, user_id: uid, work_date: date, clock_in: came ? kst(date, '10:00') : null, clock_out: came ? kst(date, '14:00') : null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, wide = false } = {}) => {
    const ctx = await b.newContext(wide ? { viewport: { width: 1280, height: 900 }, locale: 'ko-KR' } : { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(D).origin }).catch(() => {})
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = (p, name) => (SHOTS ? p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false }).catch(() => {}) : null)
  // 대화 머리 배지 글 (없으면 '')
  const seeChat = async (p, uid) => {
    await p.goto(`${D}/admin/chat/${uid}`, { waitUntil: 'networkidle' })
    const line = p.locator('[data-chat-sib]')
    const n = await line.count()
    const text = n ? (await line.locator('[data-app-sib]').first().textContent()).replace(/\s+/g, ' ').trim() : ''
    const title = n ? await line.locator('[data-app-sib]').first().getAttribute('title') : ''
    return { n, text, title, html: await p.content() }
  }
  const isGreen = (c) => { const m = (c.match(/\d+(\.\d+)?/g) ?? []).map(Number); return m.length >= 3 && m[1] > m[0] && m[1] > m[2] }
  const rgbOf = (loc, prop = 'color') => loc.first().evaluate((e, pr) => { const x = document.createElement('canvas').getContext('2d'); x.fillStyle = getComputedStyle(e)[pr]; x.fillRect(0, 0, 1, 1); const d = x.getImageData(0, 0, 1, 1).data; return `rgb(${d[0]}, ${d[1]}, ${d[2]})` }, prop)

  try {
    // ── 1. 세 회사를 맡은 관리자 N · 지금 C1 ──
    const n1 = await mk(N, { company: C1 })
    const rp = await seeChat(n1, P)
    ok("N(C1) P 대화: 머리에 '내 다른 회사 2곳 · 4일' (안 온 날·앞날 빼고)", rp.text === '내 다른 회사 2곳 · 4일', rp.text)
    ok('N(C1) P 대화: 배지 설명(title)에 회사 전체 이름 · 날 수', /주식회사 둘째629 3일/.test(rp.title ?? '') && /셋째629 1일/.test(rp.title ?? ''), rp.title)
    const anim = await n1.locator('[data-chat-sib] [data-app-sib]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('배지 0.25초 톡', anim[0] === 'pop' && anim[1] === '0.25s', anim.join(' '))
    // 이름 아래 (이름 줄보다 아래 · 카드 안 · 한 줄)
    const geo = await n1.evaluate(() => {
      const s = document.querySelector('[data-chat-sib]').getBoundingClientRect()
      const name = document.querySelector('.card a[href^="/admin/workers/"].text-lg').getBoundingClientRect()
      const card = document.querySelector('[data-chat-sib]').closest('.card').getBoundingClientRect()
      return { below: s.top >= name.bottom - 1, inCard: s.right <= card.right + 0.5 && s.left >= card.left, oneLine: s.height <= 26 }
    })
    ok('360px: 배지가 이름 아래 · 카드 안 · 한 줄', geo.below && geo.inCard && geo.oneLine, JSON.stringify(geo))
    ok('360px: 옆으로 안 밀림 (대화 화면)', await noSide(n1))
    const href = await n1.locator('[data-chat-sib] a').getAttribute('href')
    ok('배지를 누르면 갈 곳: 그 사람 근무자 정보', href === `/admin/workers/${P}`, href)
    const srText = (await n1.locator('[data-chat-sib] a').textContent()).replace(/\s+/g, ' ').trim()
    ok('링크 글(화면 읽기): 배지 글 + 근무자 정보에서 보기', srText.startsWith('내 다른 회사 2곳 · 4일') && srText.includes('근무자 정보'), srText)
    await shot(n1, 'chat-sib')
    const rq = await seeChat(n1, Q)
    ok("N(C1) Q 대화: '다른 회사 둘째629 2일' (짧은 이름)", rq.text === '다른 회사 둘째629 2일', rq.text)
    const rr = await seeChat(n1, R)
    ok('N(C1) R 대화(다른 회사 근무 없음): 배지 줄 없음', rr.n === 0 && !rr.html.includes('data-app-sib'))
    // 배지를 눌러 근무자 정보로
    await seeChat(n1, P)
    await Promise.all([n1.waitForURL(`**/admin/workers/${P}`), n1.locator('[data-chat-sib] a').click()])
    ok('배지 누름 → 근무자 정보 화면', n1.url().endsWith(`/admin/workers/${P}`), n1.url().replace(D, ''))

    // 움직임 줄이기: 톡 없음
    const n1r = await mk(N, { company: C1, reduce: true })
    await seeChat(n1r, P)
    const animR = await n1r.locator('[data-chat-sib] [data-app-sib]').evaluate((e) => getComputedStyle(e).animationName)
    ok('움직임 줄이기: 배지 톡 없음', animR === 'none', animR)

    // ── 2. 회사를 둘째(C2)로 바꿔 보면: 지금 회사(C2)는 빠지고 셋째만 ──
    const n2 = await mk(N, { company: C2 })
    const r2 = await seeChat(n2, P)
    ok("N(C2) P 대화: '다른 회사 셋째629 1일' (지금 회사 빼고)", r2.text === '다른 회사 셋째629 1일', r2.text)

    // ── 3. 자료 분리 ──
    const k = await mk(K, { company: C1 })
    const rk = await seeChat(k, P)
    ok('K(C1만) P 대화: 화면은 열림 · 배지 없음', rk.html.includes(NAMES[P]) && rk.n === 0 && !rk.html.includes('data-app-sib'))
    ok('K(C1만): 다른 회사 이름(둘째629·셋째629) 안 보임', !rk.html.includes('둘째629') && !rk.html.includes('셋째629'))
    const k2 = await mk(K, { company: C2 })
    const rk2 = await seeChat(k2, P)
    ok('K + 다른 회사 쿠키: 배지·이름 없음', rk2.n === 0 && !rk2.html.includes('둘째629') && !rk2.html.includes('셋째629'))
    const m = await mk(M, { company: C1 })
    const rm = await seeChat(m, P)
    ok("M(C1·C2) P 대화: '다른 회사 둘째629 3일' (셋째 빼고)", rm.text === '다른 회사 둘째629 3일', rm.text)
    ok('M(C1·C2): 셋째629 이름 어디에도 없음', !rm.html.includes('셋째629'))
    const a = await mk(A, { company: C1 })
    const ra = await seeChat(a, P)
    // (최고 관리자는 위쪽 회사 바꾸기 목록에 모든 회사 이름이 원래 보임 → 대화 머리 카드만 확인)
    const headA = await a.locator('.card').filter({ has: a.locator('a.text-lg[href^="/admin/workers/"]') }).first().textContent()
    ok('최고 관리자(C1): 둘러보기 회사(둘째·셋째) 근무 배지 없음 · 대화 머리에 그 회사 이름 없음', ra.n === 0 && !ra.html.includes('data-app-sib') && !headA.includes('둘째629') && !headA.includes('셋째629'), `n=${ra.n}`)

    // ── 4. 번호 누르면 복사 ──
    const c = await mk(N, { company: C1 })
    await c.goto(`${D}/admin/chat/${P}`, { waitUntil: 'networkidle' })
    const num = c.locator('.card [data-copy-phone]').first()
    ok('대화 머리: 번호가 보이고 누를 수 있음 (role=button · 설명)', (await num.count()) === 1 && (await num.getAttribute('role')) === 'button' && /번호 복사/.test((await num.getAttribute('aria-label')) ?? ''))
    const before = await num.evaluate((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { w: Math.round(r.width), h: Math.round(r.height), fs: s.fontSize, fw: s.fontWeight } })
    const colorBefore = await rgbOf(num)
    const url0 = c.url()
    await num.click()
    await c.waitForSelector('[data-copy-phone-toast]', { timeout: 3000 }).catch(() => {})
    const toast = c.locator('[data-copy-phone-toast]')
    ok("누르면 '✓ 번호를 복사했어요' 알림", (await toast.count()) === 1 && (await toast.textContent()).trim() === '✓ 번호를 복사했어요')
    const clip = await c.evaluate(() => navigator.clipboard.readText()).catch(() => '')
    ok('복사된 것: 그 사람 번호 숫자만 (하이픈 없이)', clip === userRow[P].phone, clip ? `${clip.length}자리` : '읽기 실패')
    ok('누른 뒤 화면 그대로 (전화·다른 화면으로 안 넘어감)', c.url() === url0)
    ok("번호 표시: data-copy-phone='done'", (await num.getAttribute('data-copy-phone')) === 'done')
    await c.waitForTimeout(260)
    const colorDone = await rgbOf(num)
    ok('복사한 동안 번호 초록 (예전 회색에서)', isGreen(colorDone) && !isGreen(colorBefore), `${colorBefore} → ${colorDone}`)
    const after = await num.evaluate((e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return { w: Math.round(r.width), h: Math.round(r.height), fs: s.fontSize, fw: s.fontWeight } })
    ok('번호 글자 크기·굵기·칸 크기 그대로', JSON.stringify(before) === JSON.stringify(after), `${JSON.stringify(before)} / ${JSON.stringify(after)}`)
    const tAnim = await toast.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => ['?', '?'])
    ok('알림 0.2초 톡', tAnim[0] === 'pop' && tAnim[1] === '0.2s', tAnim.join(' '))
    const tBox = await toast.evaluate((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, pe: getComputedStyle(e).pointerEvents } })
    ok('알림: 화면 위쪽 · 가로 안 · 눌림 막지 않음', tBox.l >= 0 && tBox.r <= 360 && tBox.t < 200 && tBox.pe === 'none', JSON.stringify(tBox))
    ok('360px: 알림 떠도 옆으로 안 밀림', await noSide(c))
    await shot(c, 'copy-phone')
    await c.waitForTimeout(1800)
    ok('1.6초 뒤 알림 사라지고 번호 원래 색', (await toast.count()) === 0 && (await num.getAttribute('data-copy-phone')) === '')
    // 키보드: Tab으로 와서 Enter
    await num.focus()
    await c.keyboard.press('Enter')
    await c.waitForSelector('[data-copy-phone-toast]', { timeout: 3000 }).catch(() => {})
    ok('키보드 Enter로도 복사 알림', (await c.locator('[data-copy-phone-toast]').count()) === 1)
    // 움직임 줄이기: 알림 톡 없음
    const cr = await mk(N, { company: C1, reduce: true })
    await cr.goto(`${D}/admin/chat/${P}`, { waitUntil: 'networkidle' })
    await cr.locator('.card [data-copy-phone]').first().click()
    await cr.waitForSelector('[data-copy-phone-toast]', { timeout: 3000 }).catch(() => {})
    const rAnim = await cr.locator('[data-copy-phone-toast]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    ok('움직임 줄이기: 알림 톡 없음 (글만)', rAnim === 'none', rAnim)
    // 근무자 명단(카드 안 번호): 눌러도 화면 그대로 + 알림
    const rosterPage = await mk(N, { company: C1 })
    await rosterPage.goto(`${D}/admin/workers`, { waitUntil: 'networkidle' })
    const rn = rosterPage.locator('[data-copy-phone]').first()
    if (await rn.count()) {
      const u0 = rosterPage.url()
      await rn.scrollIntoViewIfNeeded()
      await rn.click()
      await rosterPage.waitForSelector('[data-copy-phone-toast]', { timeout: 3000 }).catch(() => {})
      ok('근무자 명단 번호: 누르면 복사 알림 · 화면 그대로', (await rosterPage.locator('[data-copy-phone-toast]').count()) === 1 && rosterPage.url() === u0)
      ok('360px: 근무자 명단 옆으로 안 밀림', await noSide(rosterPage))
    } else ok('근무자 명단에 번호가 보임', false, '번호 없음')
    // 번호를 숨긴 곳(showNumber=false)은 그대로: 근무자 공고 화면엔 복사 번호 없음
    const w = await mk(P)
    await w.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
    const wHtml = await w.content()
    ok('근무자 P 공고 화면: 다른 회사 근무 배지 없음', !wHtml.includes('data-app-sib') && !wHtml.includes('내 다른 회사'))
    // 넓은 화면: 대화 머리 배지 그대로
    const nw = await mk(N, { company: C1, wide: true })
    const rw = await seeChat(nw, P)
    ok("넓은 화면: P 대화 '내 다른 회사 2곳 · 4일'", rw.text === '내 다른 회사 2곳 · 4일', rw.text)
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const x of ATT) await rest(`attendance?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of APPS) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of [JB, JC]) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [N, M, K]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, M, K, P, Q, R]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const co of [C2, C3]) { await rest(`audit_logs?company_id=eq.${co}`, 'DELETE').catch(() => {}); await rest(`companies?id=eq.${co}`, 'DELETE').catch(() => {}) }
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
