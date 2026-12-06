// 묶음 496 (정기 개선 2026-12-06 08:35 KST)
// 인터랙션 · 주간 근무 · 정산·신고 화면의 주·달 칸을 손가락으로 옆으로 밀면 지난/다음으로 (components/SwipePeriod.tsx)
//   오른쪽으로 밀면 지난(‹) · 왼쪽으로 밀면 다음(›) · 밀 때 가운데 날짜가 살짝 따라오고 넘어갈 만큼 밀면 그쪽 화살표 칸이 파랗게
//   덜 밀면 제자리 · 위아래로 움직이면 그대로 · 한 번에 한 칸만 (손 뗀 자리 버튼이 또 눌리지 않음) · ← → 키 · 움직임 줄이기면 날짜는 안 따라오고 넘기기만
// 자료 분리 점검 22:
//   주휴 계산은 회사마다 따로: 같은 근무자가 같은 주 우리 회사 8시간 + 다른 회사 8시간 → 두 회사 모두 '8시간 · 15시간 미만' (합쳐 16시간으로 보지 않음) ·
//     서로의 공고 이름 안 보임
//   조회 현황 숫자(/api/jobs/[id]/viewers): 다른 회사 관리자 404 · 근무자 403 · 잘못된 주소 404 · 대조: 그 회사 관리자·최고 관리자 200
//   조회 신호(/api/jobs/[id]/view): 관리자가 열면 세지 않음 · 대조: 근무자는 셈
//   새 소식 신호(/api/pulse): 다른 회사 쿠키(hw_company)를 넣어도 내 회사 값만 · 다른 회사 단체방 404 · 대조: 그 회사 관리자는 그 회사 값
// node scripts/qa/batch496.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x4960000 + n).toString(16).padStart(12, '0')}`
// C2: 확인된 둘째 회사(대표 M) · N: 우리 회사(C1) 보통 관리자 · P: 두 회사에서 같은 주에 일한 근무자 · Q: 공고만 보는 근무자
const C2 = id('99999999', 1)
const [M, N] = [1, 2].map((n) => id('aaaaaaaa', n))
const [P, Q] = [1, 2].map((n) => id('bbbbbbbb', n))
const [JA, JM] = [1, 2].map((n) => id('cccccccc', n))
const [PA, PM] = [1, 2].map((n) => id('11111111', n))
const ATT = [1, 2, 3, 4].map((n) => id('eeeeeeee', n))
const MSG_AT = new Date(Date.now() - 4960).toISOString() // 둘째 회사 문의 시각 (새 소식 신호에 이 값이 보이면 둘째 회사 값)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const weekStart = (d) => addDays(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7))
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const W0 = addDays(weekStart(today), -7) // 다 지난 주
const MONTH = W0.slice(0, 7)
const shiftMonth = (m, n) => { const [y, mm] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mm - 1 + n, 1)); return d.toISOString().slice(0, 7) }
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
// 주소를 직접 부름 (로그인한 사람으로 · 넘겨주기는 따라가지 않음)
const call = async (uid, path, { method = 'GET', company } = {}) => {
  const ck = [uid ? `alba_session=${cookie(uid)}` : '', company ? `hw_company=${company}` : ''].filter(Boolean).join('; ')
  const r = await fetch(`${D}${path}`, { method, headers: { cookie: ck }, redirect: 'manual' })
  return { status: r.status, body: await r.text() }
}

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째496', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4961', created_at: at })
  for (const [uid, name, phone, co, role] of [[M, '둘째대표496', '01049600003', C2, 'owner'], [N, '우리관리자496', '01049600004', C1, 'admin']]) {
    await rest('users', 'POST', { ...ua, id: uid, name, phone, is_super: false })
    await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  }
  for (const [uid, name, phone] of [[P, '사구육', '01049600001'], [Q, '사구큐육', '01049600002']]) {
    await rest('users', 'POST', { ...uw, id: uid, name, phone, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  // P의 지난 주: 우리 회사 월·화 10~14시(4시간×2) + 둘째 회사 수·목 10~14시(4시간×2) — 합치면 16시간이지만 회사마다 8시간
  const jobs = [
    [JA, PA, C1, '우리회사 주간496', W0],
    [JM, PM, C2, '둘째회사 주간496', addDays(W0, 2)],
  ]
  for (const [jid, aid, co, title, start] of jobs) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: co === C2 ? '둘째496' : c1.company_name }, title, status: 'closed', start_date: start, end_date: addDays(start, 1), start_time: '10:00:00', end_time: '14:00:00', headcount: 3, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
    const [full] = await rest(`jobs?id=eq.${jid}`)
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: P, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: P, name: '사구육', phone: '01049600001' } })
  }
  const days = [[JA, C1, W0], [JA, C1, addDays(W0, 1)], [JM, C2, addDays(W0, 2)], [JM, C2, addDays(W0, 3)]]
  for (const [i, [jid, co, date]] of days.entries()) {
    await rest('attendance', 'POST', {
      id: ATT[i], company_id: co, job_id: jid, user_id: P, work_date: date, clock_in: kst(date, '10:00'), clock_out: kst(date, '14:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
  }
  // 둘째 회사 문의 하나 (새 소식 신호 확인용)
  await rest('messages', 'POST', { thread_user_id: P, sender_id: P, from_admin: false, company_id: C2, body: '둘째 회사 문의496', read_at: null, created_at: MSG_AT, user: { id: P, name: '사구육', phone: '01049600001', photo_at: null } })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  // 손가락으로 밀기 (Chrome 터치 신호 · release=false면 손을 떼지 않고 멈춤)
  const touch = async (p) => {
    const cdp = await p.context().newCDPSession(p)
    return {
      async drag(sel, dx, dy = 0, { steps = 8, release = true } = {}) {
        const box = await p.locator(sel).first().boundingBox()
        const x0 = box.x + box.width / 2, y0 = box.y + box.height / 2
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] })
        for (let i = 1; i <= steps; i++) {
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (dx * i) / steps, y: y0 + (dy * i) / steps }] })
          await p.waitForTimeout(16)
        }
        if (release) await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      },
      end: () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
    }
  }
  const param = (p, k) => new URL(p.url()).searchParams.get(k)
  const settle = (p) => p.waitForLoadState('networkidle').catch(() => {}).then(() => p.waitForTimeout(400))
  try {
    // ── 1. 주간 근무: 옆으로 밀기 ──
    const n = await mk(N)
    await n.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
    ok('주 칸이 밀기 칸 안에 (화살표·날짜 버튼은 그대로)', (await n.locator('[data-swipe-period] [data-week-nav] [data-week-prev]').count()) === 1 && (await n.locator('[data-swipe-period] [data-week-next]').count()) === 1)
    const r0 = one(await n.locator('[data-week-range]').innerText())
    const t = await touch(n)
    // 넘어갈 만큼 밀고 멈춤: 날짜가 따라오고 '지난 주' 칸이 파랗게
    await t.drag('[data-week-nav]', 110, 0, { release: false })
    const mid = await n.evaluate(() => {
      const l = document.querySelector('[data-week-range]')
      const prev = document.querySelector('[data-week-prev]')
      return { tr: l.style.translate, op: l.style.opacity, armed: prev.hasAttribute('data-swipe-armed'), bg: getComputedStyle(prev).backgroundColor, nextArmed: document.querySelector('[data-week-next]').hasAttribute('data-swipe-armed') }
    })
    ok("오른쪽으로 밀면 날짜가 따라옴 (최대 48px) · '지난 주' 칸 파랗게", /^4[0-8](\.\d+)?px/.test(mid.tr) && Number(mid.op) < 1 && mid.armed && !mid.nextArmed && mid.bg !== 'rgba(0, 0, 0, 0)', JSON.stringify(mid))
    ok('밀고 있는 동안 360px 옆으로 안 밀림', await noSide(n))
    await t.end()
    await n.waitForURL((u) => u.searchParams.get('w') === addDays(W0, -7), { timeout: 10000 }).catch(() => {})
    await settle(n)
    ok(`손을 떼면 지난 주로 한 칸만 (w=${addDays(W0, -7)})`, param(n, 'w') === addDays(W0, -7), n.url())
    const r1 = one(await n.locator('[data-week-range]').innerText())
    ok('가운데 날짜가 새 주로 바뀌고 제자리 (밀던 흔적 없음)', r1 !== r0 && (await n.locator('[data-week-range]').evaluate((el) => el.style.translate === '' && el.style.opacity === '')), `${r0} → ${r1}`)
    ok("파란 표시는 지워짐", (await n.locator('[data-swipe-armed]').count()) === 0)
    // 왼쪽으로 밀면 다음 주
    await t.drag('[data-week-nav]', -110)
    await n.waitForURL((u) => u.searchParams.get('w') === W0, { timeout: 10000 }).catch(() => {})
    await settle(n)
    ok(`왼쪽으로 밀면 다음 주 (w=${W0})`, param(n, 'w') === W0, n.url())
    // 덜 밀면 제자리
    await t.drag('[data-week-nav]', 40)
    await n.waitForTimeout(700)
    ok('덜 밀면(40px) 그대로 · 날짜는 0.2초에 제자리로', param(n, 'w') === W0 && (await n.locator('[data-week-range]').evaluate((el) => el.style.translate === '')), n.url())
    // 위아래로 움직이면 주가 바뀌지 않음
    await t.drag('[data-week-nav]', 30, -140)
    await n.waitForTimeout(700)
    ok('위아래로 움직이면(비스듬히 30px) 주가 바뀌지 않음', param(n, 'w') === W0, n.url())
    // 화면 가장자리에서 시작하면 무시 (뒤로 가기 손짓)
    await n.evaluate(() => scrollTo(0, 0))
    const navBox = await n.locator('[data-week-nav]').boundingBox()
    const cdp = await n.context().newCDPSession(n)
    const y = navBox.y + navBox.height / 2
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 8, y }] })
    for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 8 + i * 15, y }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await n.waitForTimeout(700)
    ok('화면 왼쪽 끝(8px)에서 시작한 밀기는 무시', param(n, 'w') === W0, n.url())
    // 화살표 버튼은 예전처럼 한 번에 한 주
    await n.locator('[data-week-next]').click()
    await n.waitForURL((u) => u.searchParams.get('w') === addDays(W0, 7), { timeout: 10000 }).catch(() => {})
    ok('화살표 › 버튼은 그대로 다음 주', param(n, 'w') === addDays(W0, 7), n.url())
    // ← → 키
    await settle(n)
    await n.locator('[data-week-prev]').focus()
    await n.keyboard.press('ArrowLeft')
    await n.waitForURL((u) => u.searchParams.get('w') === W0, { timeout: 10000 }).catch(() => {})
    ok('화살표 칸에 초점 → ← 키로 지난 주', param(n, 'w') === W0, n.url())
    // 두 손가락이 되면(확대) 밀기는 멈춤 — 다른 화면에서 (확대가 남아도 다른 검사에 영향 없게)
    {
      const pz = await mk(N)
      await pz.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
      const bx = await pz.locator('[data-week-nav]').boundingBox()
      const c2 = await pz.context().newCDPSession(pz)
      const x0 = bx.x + bx.width / 2, y0 = bx.y + bx.height / 2
      await c2.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] })
      for (let i = 1; i <= 6; i++) { await c2.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + i * 18, y: y0, id: 1 }] }); await pz.waitForTimeout(16) }
      const armed1 = await pz.locator('[data-week-prev][data-swipe-armed]').count()
      await c2.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0 + 108, y: y0, id: 1 }, { x: x0 - 60, y: y0 + 10, id: 2 }] })
      await c2.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + 112, y: y0, id: 1 }, { x: x0 - 70, y: y0 + 10, id: 2 }] })
      await pz.waitForTimeout(50)
      const mid2 = await pz.evaluate(() => ({ tr: document.querySelector('[data-week-range]').style.translate, armed: document.querySelectorAll('[data-swipe-armed]').length }))
      await c2.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await pz.waitForTimeout(700)
      ok('두 손가락이 되면 밀기 멈춤 (날짜 제자리 · 파란 표시 지움 · 주 그대로)', armed1 === 1 && mid2.tr === '' && mid2.armed === 0 && param(pz, 'w') === W0, `${armed1} ${JSON.stringify(mid2)} ${pz.url()}`)
      await pz.context().close()
    }

    // ── 2. 주휴 계산은 회사마다 따로 (자료 분리 점검 22) ──
    await n.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
    const nMain = one(await n.locator('main').innerText())
    const nRow = one(await n.locator('li', { hasText: '사구육' }).first().innerText().catch(() => ''))
    ok("우리 회사: 사구육 '8시간 · 15시간까지 7시간' (다른 회사 8시간을 더하지 않음)", nRow.includes('8시간 · 15시간까지 7시간') && !nRow.includes('16시간'), nRow)
    ok("우리 회사: '15시간 미만' · 주휴 대상 아님", nRow.includes('15시간 미만'), nRow)
    ok('우리 회사 화면에 둘째 회사 공고 이름 없음', nMain.includes('우리회사 주간496') && !nMain.includes('둘째회사 주간496') && !nMain.includes('둘째496'))
    const m = await mk(M)
    await m.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
    const mMain = one(await m.locator('main').innerText())
    const mRow = one(await m.locator('li', { hasText: '사구육' }).first().innerText().catch(() => ''))
    ok("둘째 회사: 사구육 '8시간 · 15시간까지 7시간' · '15시간 미만'", mRow.includes('8시간 · 15시간까지 7시간') && mRow.includes('15시간 미만'), mRow)
    ok('둘째 회사 화면에 우리 회사 공고 이름 없음', mMain.includes('둘째회사 주간496') && !mMain.includes('우리회사 주간496'))
    // 다른 회사 쿠키를 넣어도 내 회사만
    const nf = await mk(N)
    await nf.context().addCookies([{ name: 'hw_company', value: C2, url: D }])
    await nf.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
    const nfMain = one(await nf.locator('main').innerText())
    ok('다른 회사 쿠키(hw_company=둘째)를 넣어도 우리 회사 주간만', nfMain.includes('우리회사 주간496') && !nfMain.includes('둘째회사 주간496'))
    await nf.context().close()
    await m.context().close()

    // ── 3. 정산·신고: 옆으로 밀면 달이 바뀜 ──
    await n.goto(`${D}/admin/reports?month=${MONTH}`, { waitUntil: 'networkidle' })
    const hasNav = (await n.locator('[data-swipe-period] [data-month-nav]').count()) === 1
    ok('정산·신고: 달 칸이 밀기 칸 안에', hasNav)
    if (hasNav) {
      const t2 = await touch(n)
      await t2.drag('[data-month-nav]', -110, 0, { release: false })
      const armed = await n.locator('[data-month-next][data-swipe-armed]').count()
      await t2.end()
      await n.waitForURL((u) => u.searchParams.get('month') === shiftMonth(MONTH, 1), { timeout: 10000 }).catch(() => {})
      await settle(n)
      ok(`왼쪽으로 밀면 다음 달 (${shiftMonth(MONTH, 1)}) · 밀 때 '다음 달' 칸 파랗게`, param(n, 'month') === shiftMonth(MONTH, 1) && armed === 1, n.url())
      await t2.drag('[data-month-nav]', 110)
      await n.waitForURL((u) => u.searchParams.get('month') === MONTH, { timeout: 10000 }).catch(() => {})
      await settle(n)
      ok(`오른쪽으로 밀면 지난 달 (${MONTH})`, param(n, 'month') === MONTH, n.url())
      ok('정산·신고 360px 옆으로 안 밀림', await noSide(n))
    }

    // ── 4. 움직임 줄이기: 날짜는 안 따라오고 넘기기만 ──
    const rm = await mk(N, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
    const t3 = await touch(rm)
    await t3.drag('[data-week-nav]', 110, 0, { release: false })
    const rmMid = await rm.evaluate(() => ({ tr: document.querySelector('[data-week-range]').style.translate, armed: document.querySelector('[data-week-prev]').hasAttribute('data-swipe-armed') }))
    ok('움직임 줄이기: 날짜는 그대로 · 파란 표시만', rmMid.tr === '' && rmMid.armed, JSON.stringify(rmMid))
    await t3.end()
    await rm.waitForURL((u) => u.searchParams.get('w') === addDays(W0, -7), { timeout: 10000 }).catch(() => {})
    ok('움직임 줄이기: 손을 떼면 지난 주로', param(rm, 'w') === addDays(W0, -7), rm.url())
    await rm.context().close()

    // ── 5. 조회 현황 숫자 /api/jobs/[id]/viewers (자료 분리 점검 22) ──
    const v = async (uid, jid) => call(uid, `/api/jobs/${jid}/viewers`)
    const vN = await v(N, JA), vM = await v(M, JA), vP = await v(P, JA), vA = await v(A, JA), vBad = await v(N, 'not-a-uuid'), vMM = await v(M, JM), vNM = await v(N, JM)
    ok('조회 현황: 다른 회사 관리자 404 (우리 공고 · 둘째 공고 양쪽)', vM.status === 404 && vNM.status === 404, `${vM.status}/${vNM.status}`)
    ok('조회 현황: 근무자 403 · 로그인 안 함 403 · 잘못된 주소 404', vP.status === 403 && (await v(null, JA)).status === 403 && vBad.status === 404, `${vP.status}/${vBad.status}`)
    ok('대조: 그 회사 관리자 · 최고 관리자 200 (숫자)', vN.status === 200 && vA.status === 200 && vMM.status === 200 && /"total":\d+/.test(vN.body), `${vN.status}/${vA.status}/${vMM.status} ${vN.body}`)

    // ── 6. 조회 신호 /api/jobs/[id]/view: 관리자는 세지 않음 ──
    const before = (await rest(`job_views?job_id=eq.${JA}`)) ?? []
    const sN = await call(N, `/api/jobs/${JA}/view`, { method: 'POST' })
    const afterN = (await rest(`job_views?job_id=eq.${JA}`)) ?? []
    ok('관리자가 공고를 열어도 조회로 세지 않음 (204 · 기록 없음)', sN.status === 204 && afterN.length === before.length, `${sN.status} ${before.length}→${afterN.length}`)
    const sQ = await call(Q, `/api/jobs/${JA}/view`, { method: 'POST' })
    const afterQ = (await rest(`job_views?job_id=eq.${JA}`)) ?? []
    ok('대조: 근무자가 열면 셈 (한 줄 생김)', sQ.status === 204 && afterQ.some((r) => r.viewer === `u:${Q}`), `${sQ.status} ${afterQ.length}`)

    // ── 7. 새 소식 신호 /api/pulse (자료 분리 점검 22) ──
    const pN = await call(N, '/api/pulse?s=admin-chat')
    const pNf = await call(N, '/api/pulse?s=admin-chat', { company: C2 })
    const pM = await call(M, '/api/pulse?s=admin-chat')
    ok('대조: 둘째 회사 관리자는 둘째 회사 문의 시각이 보임', pM.status === 200 && pM.body.includes(MSG_AT), pM.body)
    ok('우리 회사 관리자: 둘째 회사 문의 시각 안 보임', pN.status === 200 && !pN.body.includes(MSG_AT), pN.body)
    ok('다른 회사 쿠키(hw_company=둘째)를 넣어도 내 회사 값 그대로', pNf.status === 200 && pNf.body === pN.body && !pNf.body.includes(MSG_AT), pNf.body)
    const rN = await call(N, `/api/pulse?s=room&id=${JM}`), rM = await call(M, `/api/pulse?s=room&id=${JM}`), rQ = await call(Q, `/api/pulse?s=room&id=${JM}`), rP = await call(P, `/api/pulse?s=room&id=${JM}`)
    ok('다른 회사 단체방 신호: 다른 회사 관리자 404 · 확정 안 된 근무자 404', rN.status === 404 && rQ.status === 404, `${rN.status}/${rQ.status}`)
    ok('대조: 그 회사 관리자 · 확정된 근무자 200', rM.status === 200 && rP.status === 200, `${rM.status}/${rP.status}`)

    if (SHOTS) {
      const s = await mk(N, { deviceScaleFactor: 2 })
      await s.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
      await s.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      const ts = await touch(s)
      await ts.drag('[data-week-nav]', 110, 0, { release: false })
      await s.screenshot({ path: `${SHOTS}/496-weekly-swipe.png`, clip: { x: 0, y: 0, width: 360, height: 520 } }).catch(() => {})
      await ts.end()
      await s.waitForTimeout(300)
      await s.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
      await s.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      await s.locator('li', { hasText: '사구육' }).first().scrollIntoViewIfNeeded().catch(() => {})
      await s.screenshot({ path: `${SHOTS}/496-weekly-company.png` }).catch(() => {})
      await s.goto(`${D}/admin/reports?month=${MONTH}`, { waitUntil: 'networkidle' })
      await s.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      const tr = await touch(s)
      await tr.drag('[data-month-nav]', -110, 0, { release: false })
      await s.screenshot({ path: `${SHOTS}/496-reports-swipe.png`, clip: { x: 0, y: 0, width: 360, height: 520 } }).catch(() => {})
      await tr.end()
      await s.waitForTimeout(300)
    }
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    // 치우기
    for (const x of ATT) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of [PA, PM]) await rest(`applications?id=eq.${x}`, 'DELETE')
    await rest(`job_views?job_id=eq.${JA}`, 'DELETE')
    await rest(`job_views?job_id=eq.${JM}`, 'DELETE')
    for (const x of [JA, JM]) await rest(`jobs?id=eq.${x}`, 'DELETE')
    await rest(`messages?thread_user_id=eq.${P}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C2}&user_id=eq.${M}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C1}&user_id=eq.${N}`, 'DELETE')
    for (const u of [M, N, P, Q]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    const left = [
      ...((await rest(`jobs?id=in.(${JA},${JM})`)) ?? []),
      ...((await rest(`users?id=in.(${M},${N},${P},${Q})`)) ?? []),
      ...((await rest(`companies?id=eq.${C2}`)) ?? []),
      ...((await rest(`attendance?id=in.(${ATT.join(',')})`)) ?? []),
      ...((await rest(`messages?thread_user_id=eq.${P}`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
