// ✏️ 묶음 565 (정기 개선 2026-12-14 14:35 KST) — 새 파일
// 기능 · 주간 근무·주휴 화면 '고칠 날 바로가기' (app/admin/weekly/page.tsx)
//   지난 날인데 근무 시작만 찍히고 종료가 없음 → 'M/D(요일) 근무 종료 안 찍힘 · 고치기 ›' (주황)
//   '결근' 줄: 기록 없이 지난 날 → '일했다면 M/D(요일) 외 n일 기록 고치기 ›' (빨강)
//   누르면 그 공고 출퇴근 탭 그날 · 그 사람 고치기 칸이 열린 채로 (기록 있으면 수정 칸 · 없으면 수기 등록 칸)
//   개근이면 줄 없음
//   출퇴근 탭: '#att-사람'으로 오면 그 사람 카드 머리까지 내려감 (HashFocus block 'start' · 예전: 앱 안 이동이면 공고 맨 위에 멈춤)
// 디자인 · 근무자 줄 월~일 7칸 (일함 초록 · 예정 연파랑 · 종료 없음 주황 · 결근 빨강 · 오늘 테두리) + 제목 옆 색 안내
//   칸이 왼쪽부터 0.2초 톡 (움직임 줄이기면 없음) · 360px 옆으로 안 밀림
// 자료 분리 점검 32:
//   같은 근무자가 다른 회사 공고에서 결근해도 우리 회사 7칸·고칠 날에는 안 나옴 (그 회사 공고 이름도 안 보임)
//   다른 회사 관리자가 우리 회사 쿠키(hw_company)를 넣어도 자기 회사 주간 화면만 · 우리 회사 공고 출퇴근 고치기 주소는 우리 근무자 안 보임
//   근무자는 주간 화면 못 봄 · 대조: 그 회사 관리자는 자기 회사 결근 칸이 보임
// node scripts/qa/batch565.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5650000 + n).toString(16).padStart(12, '0')}`
// C2: 둘째 회사(대표 M) · N: 우리 회사(C1) 보통 관리자
// P: 지난 주 수·목 결근 (+ 둘째 회사에서 금·토 결근) · Q: 목요일 근무 시작만 찍고 종료 없음 · R: 개근 (+ 이번 주 오늘 근무)
const C2 = id('99999999', 1)
const [M, N] = [1, 2].map((n) => id('aaaaaaaa', n))
const [P, Q, R] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const [JA, JM, JT] = [1, 2, 3].map((n) => id('cccccccc', n))
const APPS = [1, 2, 3, 4, 5].map((n) => id('11111111', n))
const ATT = Array.from({ length: 12 }, (_, i) => id('eeeeeeee', i + 1))
const NAME = { P: '오육오결근', Q: '오육오종료없음', R: '오육오개근' }
const TITLE = { A: '우리회사 주간565', M: '둘째회사 주간565', T: '이번주 주간565' }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const weekStart = (d) => addDays(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7))
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const W0 = addDays(weekStart(today), -7) // 다 지난 주 (월)
const WD = '일월화수목금토'
const md = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}(${WD[new Date(`${d}T00:00:00Z`).getUTCDay()]})` }
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const call = async (uid, path, { company } = {}) => {
  const ck = [uid ? `alba_session=${cookie(uid)}` : '', company ? `hw_company=${company}` : ''].filter(Boolean).join('; ')
  const r = await fetch(`${D}${path}`, { headers: { cookie: ck }, redirect: 'manual' })
  return { status: r.status, body: await r.text() }
}

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째565', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5651', created_at: at })
  for (const [uid, name, phone, co, role] of [[M, '둘째대표565', '01056500003', C2, 'owner'], [N, '우리관리자565', '01056500004', C1, 'admin']]) {
    await rest('users', 'POST', { ...ua, id: uid, name, phone, is_super: false })
    await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  }
  for (const [uid, name, phone] of [[P, NAME.P, '01056500011'], [Q, NAME.Q, '01056500012'], [R, NAME.R, '01056500013']]) {
    await rest('users', 'POST', { ...uw, id: uid, name, phone, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  // 우리 회사: 지난 주 월~목 10~14시 (4시간 × 4일 = 16시간 → 15시간 넘음) · 둘째 회사: 지난 주 금·토 · 이번 주: 오늘 하루
  const jobs = [
    // ✏️ (사용자 요청 2026-12-15 주휴 요건 ③ 계약 7일 이상 · 그 주 일요일까지) 우리 회사 공고 계약을 월~일로 · 근무는 월~목만 (available_dates)
    //    예전: [JA, C1, TITLE.A, W0, addDays(W0, 3), 'closed'] (월~목 4일 계약 → 새 규칙에선 '짧은 계약')
    [JA, C1, TITLE.A, W0, addDays(W0, 6), 'closed'],
    [JM, C2, TITLE.M, addDays(W0, 4), addDays(W0, 5), 'closed'],
    [JT, C1, TITLE.T, today, today, 'open'],
  ]
  for (const [jid, co, title, start, end, status] of jobs) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: co === C2 ? '둘째565' : c1.company_name }, title, status, start_date: start, end_date: end, start_time: '10:00:00', end_time: '14:00:00', headcount: 5, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
  }
  const full = {}
  for (const jid of [JA, JM, JT]) full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
  const appRows = [[APPS[0], JA, C1, P, NAME.P], [APPS[1], JA, C1, Q, NAME.Q], [APPS[2], JA, C1, R, NAME.R], [APPS[3], JM, C2, P, NAME.P], [APPS[4], JT, C1, R, NAME.R]]
  for (const [aid, jid, co, uid, name] of appRows) { // ✏️ 우리 회사 공고(JA)는 월~목만 근무 (예전: available_dates 늘 null)
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: uid, status: 'approved', available_dates: jid === JA ? [0, 1, 2, 3].map((n) => addDays(W0, n)) : null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full[jid], user: { id: uid, name, phone: '0105650000' } })
  }
  // 출퇴근: P 월·화 (수·목 없음) · Q 월·화·수 + 목은 시작만 · R 월~목
  const d = (n) => addDays(W0, n)
  const atts = [
    [P, d(0), true], [P, d(1), true],
    [Q, d(0), true], [Q, d(1), true], [Q, d(2), true], [Q, d(3), false],
    [R, d(0), true], [R, d(1), true], [R, d(2), true], [R, d(3), true],
  ]
  for (const [i, [uid, date, out]] of atts.entries()) {
    await rest('attendance', 'POST', {
      id: ATT[i], company_id: C1, job_id: JA, user_id: uid, work_date: date, clock_in: kst(date, '10:00'), clock_out: out ? kst(date, '14:00') : null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: out, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}, company) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const row = (p, name) => p.locator('[data-weekly-person]', { hasText: name })
  const states = (p, name) => row(p, name).locator('[data-day]').evaluateAll((els) => els.map((e) => `${e.getAttribute('data-day')}:${e.getAttribute('data-day-state')}`))
  const want = (pairs) => Array.from({ length: 7 }, (_, i) => `${d(i)}:${pairs[i] ?? 'none'}`)
  try {
    // ── 1. 지난 주: 결근 · 종료 없음 · 개근 ──
    const n = await mk(N)
    await n.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
    await n.waitForTimeout(500)
    ok('세 사람 줄이 보임', (await row(n, NAME.P).count()) === 1 && (await row(n, NAME.Q).count()) === 1 && (await row(n, NAME.R).count()) === 1)
    ok("P '결근' · Q '개근하면 대상' · R '주휴 대상'", (await row(n, NAME.P).getAttribute('data-status')) === 'absent' && (await row(n, NAME.Q).getAttribute('data-status')) === 'pending' && (await row(n, NAME.R).getAttribute('data-status')) === 'eligible')

    // 7칸
    const sp = await states(n, NAME.P)
    ok('P 7칸: 월·화 일함 · 수·목 결근 · 금~일 없음 (둘째 회사 금·토 결근은 안 나옴)', JSON.stringify(sp) === JSON.stringify(want(['done', 'done', 'missed', 'missed'])), sp.join(' '))
    const sq = await states(n, NAME.Q)
    ok('Q 7칸: 월~수 일함 · 목 종료 없음', JSON.stringify(sq) === JSON.stringify(want(['done', 'done', 'done', 'open'])), sq.join(' '))
    const sr = await states(n, NAME.R)
    ok('R 7칸: 월~목 일함', JSON.stringify(sr) === JSON.stringify(want(['done', 'done', 'done', 'done'])), sr.join(' '))
    ok('칸 글자는 월~일', one(await row(n, NAME.P).locator('[data-weekly-days]').innerText()).replace(/\s/g, '') === '월화수목금토일')
    const label = await row(n, NAME.P).locator('[data-weekly-days]').getAttribute('aria-label')
    ok("읽어 주기: '월 일함 · 화 일함 · 수 결근 · 목 결근' (없는 날 빼고)", label === '월 일함 · 화 일함 · 수 결근 · 목 결근', label)
    const colors = await row(n, NAME.Q).locator('[data-day]').evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundColor))
    ok('칸 색: 일함·종료 없음·없는 날이 서로 다름', colors[0] !== colors[3] && colors[3] !== colors[4] && colors[0] !== colors[4], colors.join(' | '))
    const pc = await row(n, NAME.P).locator('[data-day]').evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundColor))
    ok('결근 칸 색은 일함·종료 없음과 다름', pc[2] !== pc[0] && pc[2] !== colors[3], pc[2])
    ok('지난 주에는 오늘 테두리 없음', (await n.locator('[data-day][data-today]').count()) === 0)
    const anim = await row(n, NAME.P).locator('[data-day]').evaluateAll((els) => els.map((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration, e.style.animationDelay]))
    ok('칸이 톡 (pop 0.2초 · 왼쪽부터 0.03초씩)', anim[0][0].includes('pop') && anim[0][1] === '0.2s' && anim[6][2] === '180ms', JSON.stringify(anim[6]))

    // 색 안내
    const legend = one(await n.locator('[data-weekly-legend]').innerText())
    ok("제목 옆 색 안내: 일함 · 예정 · 종료 없음 · 결근", /일함.*예정.*종료 없음.*결근/.test(legend), legend)
    ok("제목 '근무자 n명'은 그대로", /^근무자 \d+명$/.test(one(await n.locator('[data-weekly-people] h2').innerText())))

    // 고칠 날
    const pf = row(n, NAME.P).locator('[data-weekly-fix]')
    ok("P: 빨간 '일했다면 수 외 1일 기록 고치기 ›'", (await pf.getAttribute('data-weekly-fix')) === 'missed' && one(await pf.innerText()) === `일했다면 ${md(d(2))} 외 1일 기록 고치기 ›`, one(await pf.innerText()))
    ok('P 링크: 우리 공고 출퇴근 탭 수요일 · P 고치기', (await pf.getAttribute('href')) === `/admin/jobs/${JA}?tab=att&date=${d(2)}&fix=${P}#att-${P}`, await pf.getAttribute('href'))
    const qf = row(n, NAME.Q).locator('[data-weekly-fix]')
    ok("Q: 주황 '목 근무 종료 안 찍힘 · 고치기 ›'", (await qf.getAttribute('data-weekly-fix')) === 'open' && one(await qf.innerText()) === `${md(d(3))} 근무 종료 안 찍힘 · 고치기 ›`, one(await qf.innerText()))
    ok('Q 링크: 목요일 · Q 고치기', (await qf.getAttribute('href')) === `/admin/jobs/${JA}?tab=att&date=${d(3)}&fix=${Q}#att-${Q}`)
    const fc = await Promise.all([pf, qf].map((l) => l.evaluate((e) => getComputedStyle(e).color)))
    ok('빨강·주황 글자색이 다름', fc[0] !== fc[1], fc.join(' | '))
    ok('R(개근)은 고칠 날 줄 없음', (await row(n, NAME.R).locator('[data-weekly-fix]').count()) === 0)
    ok('둘째 회사 공고 이름 안 보임 (자료 분리)', !(await n.content()).includes(TITLE.M))
    const fixAnim = await pf.evaluate((e) => getComputedStyle(e).animationName)
    ok('고칠 날 줄이 톡 (pop)', fixAnim.includes('pop'), fixAnim)
    ok('360px 옆으로 안 밀림', await noSide(n))
    const wide = await n.evaluate(() => [...document.querySelectorAll('[data-weekly-person] [data-weekly-days], [data-weekly-fix], [data-weekly-legend]')].every((e) => e.getBoundingClientRect().right <= innerWidth + 0.5))
    ok('7칸·고칠 날·색 안내가 화면 안에', wide)
    if (SHOTS) {
      await n.locator('[data-weekly-people]').scrollIntoViewIfNeeded()
      await n.screenshot({ path: `${SHOTS}/565-weekly-strip.png` })
    }

    // 결근 → 수기 등록 칸이 열린 채로
    await pf.click()
    await n.waitForURL((u) => u.searchParams.get('fix') === P, { timeout: 15000 }).catch(() => {})
    await n.waitForLoadState('networkidle').catch(() => {})
    await n.waitForTimeout(600)
    ok('P 누르면 출퇴근 탭 그날로', n.url().includes(`tab=att`) && n.url().includes(`date=${d(2)}`), n.url())
    ok('P 카드에 수기 등록 칸이 열린 채로', (await n.locator(`#att-${P} [data-att-add="open"]`).count()) === 1 && (await n.locator(`#att-${P} [data-att-add="open"]`).evaluate((e) => e.open)))
    const inView = (uid) => n.locator(`#att-${uid}`).evaluate((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), h: innerHeight, focus: e.hasAttribute('data-hash-focus') } })
    const pv = await inView(P)
    ok('P 카드 머리까지 내려감 (화면 위쪽 절반 안 · 표시 data-hash-focus)', pv.top >= 0 && pv.top < pv.h / 2 && pv.focus, JSON.stringify(pv))
    ok('출퇴근 탭도 360px 옆으로 안 밀림', await noSide(n))

    // 종료 없음 → 수정 칸이 열린 채로
    await n.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
    await row(n, NAME.Q).locator('[data-weekly-fix]').click()
    await n.waitForURL((u) => u.searchParams.get('fix') === Q, { timeout: 15000 }).catch(() => {})
    await n.waitForLoadState('networkidle').catch(() => {})
    await n.waitForTimeout(600)
    ok('Q 누르면 목요일 · Q 카드에 수정 칸이 열린 채로', n.url().includes(`date=${d(3)}`) && (await n.locator(`#att-${Q} [data-att-edit="open"]`).count()) === 1 && (await n.locator(`#att-${Q} [data-att-edit="open"]`).isVisible()))
    const qv = await inView(Q)
    ok('Q 카드 머리까지 내려감', qv.top >= 0 && qv.top < qv.h / 2 && qv.focus, JSON.stringify(qv))
    if (SHOTS) await n.screenshot({ path: `${SHOTS}/565-fix-open.png` })
    // 주소로 바로 열어도 (새로 고침 · 알림 링크) 그 카드로
    await n.goto(`${D}/admin/jobs/${JA}?tab=att&date=${d(2)}&fix=${P}#att-${P}`, { waitUntil: 'networkidle' })
    await n.waitForTimeout(600)
    const pv2 = await inView(P)
    ok('주소로 바로 열어도 P 카드 머리가 보임', pv2.top >= 0 && pv2.top < pv2.h / 2, JSON.stringify(pv2))

    // ── 2. 이번 주: 오늘 테두리 ──
    await n.goto(`${D}/admin/weekly`, { waitUntil: 'networkidle' })
    const tc = row(n, NAME.R).locator('[data-day][data-today]')
    ok('이번 주: R 줄 오늘 칸에 테두리', (await tc.count()) === 1 && (await tc.getAttribute('data-day')) === today && (await tc.evaluate((e) => getComputedStyle(e).outlineStyle)) === 'solid')
    ok('이번 주 칸마다 오늘은 한 칸만', (await n.locator('[data-weekly-person]').evaluateAll((rs) => rs.every((r) => r.querySelectorAll('[data-day][data-today]').length === 1))))
    ok('이번 주: 종료 없음 날이 없으면 색 안내에 종료 없음 없음', !(await n.locator('[data-weekly-legend]').innerText()).includes('종료 없음') || (await n.locator('[data-day-state="open"]').count()) > 0)

    // ── 3. 움직임 줄이기 ──
    const rm = await mk(N, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
    const rmA = await rm.evaluate(() => [...document.querySelectorAll('[data-weekly-days] [data-day], [data-weekly-fix]')].map((e) => getComputedStyle(e).animationName))
    ok('움직임 줄이기: 7칸·고칠 날 줄 움직임 없음', rmA.length > 0 && rmA.every((x) => x === 'none'), rmA.slice(0, 3).join(','))
    ok('움직임 줄이기에서도 7칸·고칠 날은 그대로 보임', (await rm.locator(`[data-weekly-person]:has-text("${NAME.P}") [data-weekly-fix="missed"]`).isVisible()))
    await rm.context().close()

    // ── 4. 자료 분리 점검 32 ──
    // 둘째 회사 대표 M + 우리 회사 쿠키 → 자기 회사 화면
    const m = await mk(M, {}, C1)
    await m.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
    const mHtml = await m.content()
    ok('둘째 회사 대표가 우리 회사 쿠키를 넣어도 우리 근무자·공고 안 보임', !mHtml.includes(NAME.Q) && !mHtml.includes(NAME.R) && !mHtml.includes(TITLE.A) && !mHtml.includes(JA))
    const mp = await states(m, NAME.P)
    ok('대조: 둘째 회사 화면에는 자기 공고 금·토 결근 칸 (월~목은 비어 있음)', JSON.stringify(mp) === JSON.stringify(want([null, null, null, null, 'missed', 'missed'])), mp.join(' '))
    ok('둘째 회사 화면 색 안내엔 종료 없음 없음 (우리 회사 Q 기록이 안 섞임)', !(await m.locator('[data-weekly-legend]').innerText()).includes('종료 없음'))
    ok('둘째 회사 화면 고칠 날 링크엔 우리 공고 없음', (await m.locator(`[data-weekly-fix][href*="${JA}"]`).count()) === 0)
    await m.context().close()
    // 주소 직접 부르기
    const mAtt = await call(M, `/admin/jobs/${JA}?tab=att&date=${d(2)}&fix=${P}`, { company: C1 })
    ok('둘째 회사 대표가 우리 공고 출퇴근 고치기 주소를 열어도 우리 근무자 안 보임', !mAtt.body.includes(NAME.P) && !mAtt.body.includes(NAME.Q) && !mAtt.body.includes(TITLE.A), String(mAtt.status))
    const pW = await call(P, `/admin/weekly?w=${W0}`)
    ok('근무자는 주간 화면 못 봄', !pW.body.includes('data-weekly-person') && !pW.body.includes(NAME.Q), String(pW.status))
    const nW = await call(N, `/admin/weekly?w=${W0}`, { company: C2 })
    ok('우리 회사 관리자가 둘째 회사 쿠키를 넣어도 둘째 회사 공고 안 보임', !nW.body.includes(TITLE.M) && !nW.body.includes(`/admin/jobs/${JM}`) && nW.body.includes(NAME.Q), String(nW.status))
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of ATT) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of APPS) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of [JA, JM, JT]) {
      await rest(`job_views?job_id=eq.${x}`, 'DELETE')
      await rest(`jobs?id=eq.${x}`, 'DELETE')
    }
    await rest(`company_members?company_id=eq.${C2}&user_id=eq.${M}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C1}&user_id=eq.${N}`, 'DELETE')
    for (const u of [M, N, P, Q, R]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    const left = [
      ...((await rest(`jobs?id=in.(${JA},${JM},${JT})`)) ?? []),
      ...((await rest(`users?id=in.(${M},${N},${P},${Q},${R})`)) ?? []),
      ...((await rest(`companies?id=eq.${C2}`)) ?? []),
      ...((await rest(`attendance?id=in.(${ATT.join(',')})`)) ?? []),
      ...((await rest(`applications?id=in.(${APPS.join(',')})`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
