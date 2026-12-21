// ✏️ 묶음 612 (사용자 요청 2026-12-21 · 급여 수정 1) — 새 파일
// 기능 · 정산 탭 '기록보다 짧게 계산된 근무 n건' (app/admin/jobs/[id]/PayTab.tsx)
//   계약 종료 뒤는 서로 확인한 연장만큼만 들어감 → 확인된 연장이 기록보다 10분 넘게 짧거나 불인정이면 이유 한 줄
//   '이름 · M/D 종료 15:40 · 계산은 14:30까지 · 확인된 연장 30분 (외 n건)' + '보기 ›' → 출퇴근 탭 그날 · 그 사람 연장 칸(#ot-사람)
//   빼는 것: 아직 확인 전(위 '연장 확인 전' 줄) · 차이 10분 미만 · 지급 끝남 · 다 확인됨
// 디자인 · 위 상자들과 같은 두 줄 모양 · 올라옴 0.25초 · 막대 자람 0.25초 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 자료 분리: 다른 회사 관리자는 우리 공고 정산 탭에서 이 줄을 못 봄 · 계산 규칙·금액은 그대로
// node scripts/qa/batch612.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6120000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const M = id('aaaaaaaa', 1)
const KEYS = ['X', 'Y', 'Z', 'V', 'U', 'P', 'Q', 'R']
const U = Object.fromEntries(KEYS.map((k, i) => [k, id('bbbbbbbb', i + 1)]))
const NAME = { X: '육일이고침', Y: '육일이불인정', Z: '육일이다확인', V: '육일이대기', U: '육일이조금', P: '육일이지급', Q: '육일이제시간', R: '육일이변경' }
const [JP, JQ, JR, JS] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const D1 = addDays(today, -3), D2 = addDays(today, -2)
const short = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}` }
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째612', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6121', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표612', phone: '01061200003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  for (const [i, k] of KEYS.entries()) {
    await rest('users', 'POST', { ...uw, id: U[k], name: NAME[k], phone: `010612000${String(11 + i)}`, nickname: null, attendance: [], ratings: [], bank_account_enc: 'x', careers: [], created_at: '2026-09-01T00:00:00Z' })
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const fulls = {}
  for (const [jid, title] of [[JP, '짧게 계산612'], [JQ, '제시간612'], [JR, '변경 기준612'], [JS, '다 확인612']]) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C1, company: { company_name: c1.company_name }, title, status: 'closed', start_date: D1, end_date: D2, start_time: '10:00:00', end_time: '14:00:00', created_at: at })
    ;[fulls[jid]] = await rest(`jobs?id=eq.${jid}`)
  }
  // [공고, 사람, 날짜, 퇴근, 고친 퇴근, ot_status, ot_by, ot_minutes, 지급, 예정 종료(동의한 변경)]
  const rows = [
    [JP, 'X', D2, '14:05', '15:40', 'agreed', 'worker', 30, false, null], // 고친 종료 15:40 · 확인 30분 → 14:30까지 (차이 70분)
    [JP, 'Y', D2, '15:00', null, 'rejected', 'admin', 60, false, null], // 불인정 → 14:00까지 (차이 60분)
    [JP, 'Z', D2, '15:00', null, 'agreed', 'admin', 60, false, null], // 다 확인 → 안 보임
    [JP, 'V', D2, '15:00', null, 'pending', 'admin', 60, false, null], // 확인 전 → 위 '연장 확인 전' 줄
    [JP, 'U', D1, '15:00', null, 'agreed', 'admin', 55, false, null], // 차이 5분 → 안 보임
    [JP, 'P', D1, '16:00', null, 'agreed', 'admin', 0, true, null], // 지급 끝남 → 안 보임
    [JQ, 'Q', D1, '15:00', null, 'rejected', 'worker', 0, false, null], // 근무자가 제시간 종료로 답함
    [JR, 'R', D1, '16:00', null, 'agreed', 'admin', 30, false, '15:00:00'], // 동의한 변경 15:00 기준 → 15:30까지
    [JS, 'Z', D1, '15:00', null, 'agreed', 'admin', 60, false, null],
  ]
  for (const [n, [jid, k, date, out, adj, ot_status, ot_by, ot_minutes, paid, schedEnd]] of rows.entries()) {
    const uid = U[k]
    const app = id('11111111', 100 + n)
    await rest('applications', 'POST', { id: app, company_id: C1, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: fulls[jid], user: { id: uid, name: NAME[k] } })
    await rest('attendance', 'POST', {
      id: id('eeeeeeee', n + 1), company_id: C1, job_id: jid, user_id: uid, work_date: date, clock_in: kst(date, '10:00'), clock_out: kst(date, out), adj_in: null, adj_out: adj ? kst(date, adj) : null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid, paid_at: paid ? at : null, ot_minutes, ot_status, ot_by, sched_start: schedEnd ? '10:00:00' : null, sched_end: schedEnd, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: fulls[jid], // 가짜 DB는 join(job:jobs)을 안 해서 줄에 같이 넣어 둠 (다른 점검과 같음)
    })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const payTab = async (p, jid) => {
    await p.goto(`${D}/admin/jobs/${jid}?tab=pay`, { waitUntil: 'networkidle' })
    await p.locator('[data-pay-table], [data-pay-capped]').first().waitFor({ timeout: 10000 }).catch(() => {})
    await p.waitForTimeout(400)
  }
  try {
    const a = await mk(A)
    // ── 1. 정산 탭: 기록보다 짧게 계산된 근무 ──
    await payTab(a, JP)
    const box = a.locator('[data-pay-capped]')
    ok('상자 하나 · 2건 (불인정 + 확인된 연장이 짧음 · 다 확인/차이 5분/지급 끝남/확인 전은 뺌)', (await box.count()) === 1 && (await box.getAttribute('data-pay-capped')) === '2', String(await box.getAttribute('data-pay-capped').catch(() => '')))
    const head = one(await box.locator('b').first().innerText().catch(() => ''))
    ok("윗줄: '기록보다 짧게 계산된 근무 2건'", head === '기록보다 짧게 계산된 근무 2건', head)
    ok("오른쪽 '보기 ›'", one(await box.locator('[data-pay-capped-go]').innerText().catch(() => '')) === '보기 ›')
    const top = one(await box.locator('[data-pay-capped-top]').innerText().catch(() => ''))
    const want = `${NAME.X} · ${short(D2)} 종료 15:40 · 계산은 14:30까지 · 확인된 연장 30분 (외 1건)`
    ok(`아랫줄(차이가 큰 사람 먼저 · 고친 종료 기준): '${want}'`, top === want, top)
    ok('차이 70분 표시용 값', (await box.locator('[data-pay-capped-top]').getAttribute('data-pay-capped-top')) === '70')
    ok('막대: 계약 종료 뒤 기록 중 들어간 몫 30%', (await box.locator('[data-pay-capped-bar]').getAttribute('data-pay-capped-bar')) === '30')
    const href = (await box.getAttribute('href')) || ''
    ok('→ 출퇴근 탭 그날 · 그 사람 연장 칸', href === `/admin/jobs/${JP}?tab=att&date=${D2}#ot-${U.X}`, href)
    const anim = await box.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('상자 올라옴 0.25초', anim[0].includes('rise') && anim[1] === '0.25s', anim.join(' '))
    const barAnim = await box.locator('[data-pay-capped-bar] > span').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('막대 자람 0.25초', barAnim[0].includes('grow') && barAnim[1] === '0.25s', barAnim.join(' '))
    const warnText = one(await a.locator('[data-pay-warn]').innerText().catch(() => ''))
    ok("확인 전(V)은 원래 '연장 확인 전' 줄에 그대로", warnText.includes('연장 확인 전 1건') && warnText.includes(NAME.V), warnText)
    const boxText = one(await box.innerText())
    ok('다 확인(Z) · 차이 5분(U) · 지급 끝남(P) 이름은 이 상자에 없음', ![NAME.Z, NAME.U, NAME.P, NAME.V].some((n) => boxText.includes(n)), boxText)
    ok('360px: 옆으로 안 밀림', await noSide(a))
    const bb = await box.boundingBox()
    ok('상자 두세 줄 높이 (90px 이하)', bb && bb.height <= 90, String(bb?.height))
    if (SHOTS) {
      await box.scrollIntoViewIfNeeded()
      await a.waitForTimeout(400)
      await a.screenshot({ path: path.join(SHOTS, '612-capped.png') })
    }
    // ── 2. 누르면 출퇴근 탭 그 사람 연장 칸 ──
    await box.click()
    await a.waitForURL((u) => u.hash === `#ot-${U.X}`, { timeout: 10000 }).catch(() => {})
    await a.waitForLoadState('networkidle').catch(() => {})
    const ot = a.locator(`#ot-${U.X}`)
    await ot.waitFor({ timeout: 10000 }).catch(() => {})
    ok('도착: 그 사람 연장 칸 (확정 30분이 보임)', one(await ot.innerText().catch(() => '')).includes('연장 30분 확정'), one(await ot.innerText().catch(() => '')))
    // ── 3. 근무자가 제시간 종료로 답한 근무 ──
    await payTab(a, JQ)
    const qTop = one(await a.locator('[data-pay-capped-top]').innerText().catch(() => ''))
    ok(`근무자 답: '${NAME.Q} · ${short(D1)} 종료 15:00 · 계산은 14:00까지 · 근무자가 제시간에 끝났다고 답함'`, qTop === `${NAME.Q} · ${short(D1)} 종료 15:00 · 계산은 14:00까지 · 근무자가 제시간에 끝났다고 답함`, qTop)
    // ── 4. 동의한 근무시간 변경(예정 종료 15:00)이 기준 ──
    await payTab(a, JR)
    const rTop = one(await a.locator('[data-pay-capped-top]').innerText().catch(() => ''))
    ok(`변경 기준: '${NAME.R} · ${short(D1)} 종료 16:00 · 계산은 15:30까지 · 확인된 연장 30분'`, rTop === `${NAME.R} · ${short(D1)} 종료 16:00 · 계산은 15:30까지 · 확인된 연장 30분`, rTop)
    // ── 5. 다 확인된 공고는 상자 없음 ──
    await payTab(a, JS)
    ok('다 확인된 공고: 상자 없음', (await a.locator('[data-pay-capped]').count()) === 0)
    // ── 6. 움직임 줄이기 ──
    const r = await mk(A, { reducedMotion: 'reduce' })
    await payTab(r, JP)
    const rm = await r.locator('[data-pay-capped]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e.querySelector('[data-pay-capped-bar] > span')).animationName]).catch(() => ['?', '?'])
    ok('움직임 줄이기: 올라옴·자람 없음', rm[0] === 'none' && rm[1] === 'none', rm.join(' '))
    // ── 7. 자료 분리: 다른 회사 관리자 ──
    const m = await mk(M)
    await m.goto(`${D}/admin/jobs/${JP}?tab=pay`, { waitUntil: 'networkidle' })
    await m.waitForTimeout(400)
    const mText = await m.locator('body').innerText().catch(() => '')
    ok('다른 회사 관리자: 우리 공고 정산 탭에 이 상자·이름 없음', (await m.locator('[data-pay-capped]').count()) === 0 && !mText.includes(NAME.X) && !mText.includes(NAME.Y))
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message)
  } finally {
    await b.close()
  }
  console.log(fails ? `== batch612: ${fails} FAILED` : '== batch612: ALL PASS')
  process.exit(fails ? 1 : 0)
})()
