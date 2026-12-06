// 묶음 497 (정기 개선 2026-12-06 11:35 KST)
// 기능 · 근무자 정보(관리자): 내가 함께 맡은 다른 회사에서 이 사람이 일한 날 — 칩 하나 ('다른 회사 둘째497 3일' / '내 다른 회사 2곳 · 4일')
//   누르면 회사별로 펼침 (회사 · 근무 n일 · 마지막 M/D · 0.2초 아래로) · 안 온 날(출근 기록 없음)은 안 셈 · 지금 보는 회사는 빼고
// 자료 분리 점검 23:
//   이 회사만 맡은 관리자 · 최고 관리자(소속이 아닌 회사를 둘러보는 것)에겐 칩도 회사 이름도 안 보임 · 다른 회사 쿠키(hw_company)를 넣어도 같음
//   대조: 두 회사를 함께 맡은 관리자는 보임 · 그 사람이 다른 회사로 바꿔 보면 그 회사는 빠지고 나머지 회사가 보임
// 인터랙션 · 근무자 서명: '다시 쓰기'를 잘못 눌러도 6초 안에 '↩ 되돌리기' (같은 서명·같은 값으로 · 그대로 제출됨)
//   지울 때 흰 막이 0.2초에 덮이며 흐려짐 · 새로 쓰기 시작하면 '되돌리기'는 사라지고 새 글씨는 그대로 · 빈 칸에서 누르면 '되돌리기' 없음
//   움직임 줄이기: 막·줄어드는 막대 없이 바로 지우고 '되돌리기'만
// node scripts/qa/batch497.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const DOC = 'dddddddd-0000-4000-8000-000000000004'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x4970000 + n).toString(16).padStart(12, '0')}`
// C2·C3: 둘째·셋째 회사 · N: C1·C2·C3을 함께 맡은 관리자 · M: C1·C2 관리자(둘째 대표) · K: C1만 맡은 관리자 · P: 근무자
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const [N, M, K] = [1, 2, 3].map((n) => id('aaaaaaaa', n))
const P = id('bbbbbbbb', 1)
const [JA, JB, JC] = [1, 2, 3].map((n) => id('cccccccc', n))
const [PA, PB, PC] = [1, 2, 3].map((n) => id('11111111', n))
const ATT = [1, 2, 3, 4, 5, 6].map((n) => id('eeeeeeee', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
// 근무한 날 (모두 지난 날): C1 1일 · C2 3일(공고 마지막 날은 안 옴 = 출근 기록 없음) · C3 1일
const D1 = addDays(today, -30)
const C2D = [addDays(today, -20), addDays(today, -19), addDays(today, -6)]
const C2ABS = addDays(today, -5)
const C3D = addDays(today, -12)

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [doc0] = await rest(`signed_docs?id=eq.${DOC}`)
  for (const [co, name, code] of [[C2, '둘째497', 'ZZZZ4971'], [C3, '셋째497', 'ZZZZ4972']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  for (const [uid, name, phone] of [[N, '세회사497', '01049700001'], [M, '두회사497', '01049700002'], [K, '한회사497', '01049700003']]) {
    await rest('users', 'POST', { ...ua, id: uid, name, phone, is_super: false })
  }
  const members = [[C1, N, 'admin'], [C2, N, 'admin'], [C3, N, 'owner'], [C1, M, 'admin'], [C2, M, 'owner'], [C1, K, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  await rest('users', 'POST', { ...uw, id: P, name: '사구칠', phone: '01049700009', nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const jobs = [
    [JA, PA, C1, c1.company_name, '우리회사 행사497', D1, D1],
    [JB, PB, C2, '둘째497', '둘째회사 행사497', C2D[0], C2ABS],
    [JC, PC, C3, '셋째497', '셋째회사 행사497', C3D, C3D],
  ]
  for (const [jid, aid, co, cname, title, start, end] of jobs) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: cname }, title, status: 'closed', start_date: start, end_date: end, start_time: '10:00:00', end_time: '14:00:00', headcount: 3, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
    const [full] = await rest(`jobs?id=eq.${jid}`)
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: P, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: P, name: '사구칠', phone: '01049700009' } })
  }
  const days = [[JA, C1, D1], ...C2D.map((d) => [JB, C2, d]), [JC, C3, C3D]]
  for (const [i, [jid, co, date]] of days.entries()) {
    await rest('attendance', 'POST', {
      id: ATT[i], company_id: co, job_id: jid, user_id: P, work_date: date, clock_in: kst(date, '10:00'), clock_out: kst(date, '14:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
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
  try {
    // ── 1. 세 회사를 함께 맡은 N이 우리 회사(C1)에서: '내 다른 회사 2곳 · 4일' (출근 안 한 날은 안 셈)
    const n = await mk(N, { company: C1 })
    await open(n)
    const chip = n.locator('[data-worker-other]')
    ok('N(C1): 칩 하나 · 회사 2곳', (await chip.count()) === 1 && (await chip.getAttribute('data-worker-other')) === '2')
    ok("N(C1): '내 다른 회사 2곳 · 4일' (둘째 3일 + 셋째 1일 · 안 온 날 빼고)", one(await chip.innerText().catch(() => '')) === '내 다른 회사 2곳 · 4일', one(await chip.innerText().catch(() => '')))
    ok('N(C1): 칩은 한 줄 · 우리 회사 근무 1일은 따로', (await chip.evaluate((el) => el.getBoundingClientRect().height < 28)) && one(await n.locator('[data-worker-record]').innerText()).startsWith('근무 1일'))
    ok('N(C1): 처음엔 접힘 (aria-expanded=false · 목록 없음)', (await chip.getAttribute('aria-expanded')) === 'false' && (await n.locator('[data-worker-other-list]').count()) === 0)
    const pop = await chip.evaluate((el) => { const s = getComputedStyle(el); return [s.animationName, s.animationDuration] })
    ok('N(C1): 칩이 톡 (pop 0.25초)', pop[0] === 'pop' && pop[1] === '0.25s', pop.join(' '))
    await chip.click()
    const list = n.locator('[data-worker-other-list]')
    await list.waitFor({ timeout: 3000 }).catch(() => {})
    const rows = (await n.locator('[data-worker-other-row]').allInnerTexts()).map(one)
    ok('N(C1): 펼치면 최근 순 회사별 (둘째 → 셋째)', rows.length === 2 && rows[0] === `둘째497 근무 3일 · 마지막 ${md(C2D[2])}` && rows[1] === `셋째497 근무 1일 · 마지막 ${md(C3D)}`, JSON.stringify(rows))
    const sl = await list.evaluate((el) => { const s = getComputedStyle(el); return [s.animationName, s.animationDuration] })
    ok('N(C1): 0.2초 아래로 펼침 · aria-expanded=true', sl[0] === 'slide-down' && sl[1] === '0.2s' && (await chip.getAttribute('aria-expanded')) === 'true', sl.join(' '))
    ok("N(C1): 안내 '내가 함께 맡은 회사 기록만 보여요'", (await list.innerText()).includes('내가 함께 맡은 회사 기록만 보여요'))
    ok('N(C1): 줄마다 한 줄 · 360px 옆으로 안 밀림', (await n.locator('[data-worker-other-row]').evaluateAll((els) => els.every((e) => e.getBoundingClientRect().height < 26))) && (await noSide(n)))
    // 목록은 사진 옆 좁은 칸이 아니라 카드 전체 너비 (사진 아래) · 카드 밖으로 안 나감 · 글자가 안 잘림
    const fit = await list.evaluate((el) => {
      const card = el.closest('section').getBoundingClientRect()
      const r = el.getBoundingClientRect()
      const img = el.closest('section').querySelector('img, [data-avatar], canvas, .rounded-full')
      const rows = [...el.querySelectorAll('[data-worker-other-row] > span')].every((x) => x.getBoundingClientRect().right <= r.right + 0.5)
      return { inCard: r.left >= card.left && r.right <= card.right, wide: r.width >= card.width - 40, rows, below: img ? r.top >= img.getBoundingClientRect().bottom - 1 : true }
    })
    ok('N(C1): 목록은 카드 전체 너비 · 카드 안 · 글자 안 잘림', fit.inCard && fit.wide && fit.rows, JSON.stringify(fit))
    if (SHOTS) {
      await n.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      await n.waitForTimeout(300)
      await n.screenshot({ path: `${SHOTS}/497-worker-other.png`, clip: { x: 0, y: 120, width: 360, height: 440 } }).catch(() => {})
    }
    await chip.click()
    await n.waitForTimeout(100)
    ok('N(C1): 다시 누르면 접힘', (await n.locator('[data-worker-other-list]').count()) === 0 && (await chip.getAttribute('aria-expanded')) === 'false')

    // ── 2. N이 둘째 회사(C2)로 바꿔 보면: 둘째는 빠지고 우리 회사 1일 + 셋째 1일
    const n2 = await mk(N, { company: C2 })
    await open(n2)
    ok("N(C2): '내 다른 회사 2곳 · 2일' (지금 보는 둘째는 빼고)", one(await n2.locator('[data-worker-other]').innerText().catch(() => '')) === '내 다른 회사 2곳 · 2일', one(await n2.locator('[data-worker-other]').innerText().catch(() => '')))
    ok('N(C2): 이 회사 근무는 3일 (안 온 날은 안 셈)', one(await n2.locator('[data-worker-record]').innerText()).startsWith('근무 3일 '), one(await n2.locator('[data-worker-record]').innerText()))

    // ── 3. 두 회사를 맡은 M이 우리 회사에서: '다른 회사 둘째497 3일' (셋째는 M이 안 맡아서 없음)
    const m = await mk(M, { company: C1 })
    await open(m)
    const mc = m.locator('[data-worker-other]')
    ok("M(C1): '다른 회사 둘째497 3일' (회사 한 곳)", one(await mc.innerText().catch(() => '')) === '다른 회사 둘째497 3일' && (await mc.getAttribute('data-worker-other')) === '1', one(await mc.innerText().catch(() => '')))
    await mc.click()
    const mrows = (await m.locator('[data-worker-other-row]').allInnerTexts()).map(one)
    ok('M(C1): 펼쳐도 둘째만 (셋째497 없음)', mrows.length === 1 && mrows[0].startsWith('둘째497') && !(await m.content()).includes('셋째497'), JSON.stringify(mrows))
    // M이 둘째에서 보면 우리 회사 이름(짧게)
    const m2 = await mk(M, { company: C2 })
    await open(m2)
    const core = c1.company_name.replace(/^(주식회사|\(주\)|㈜)\s*/, '').replace(/\s*(주식회사|\(주\)|㈜)$/, '')
    ok(`M(C2): '다른 회사 ${core} 1일' (법인 글자 빼고 짧게)`, one(await m2.locator('[data-worker-other]').innerText().catch(() => '')) === `다른 회사 ${core} 1일`, one(await m2.locator('[data-worker-other]').innerText().catch(() => '')))

    // ── 4. 자료 분리 점검 23: 이 회사만 맡은 K · 최고 관리자 A · 다른 회사 쿠키
    const k = await mk(K, { company: C1 })
    await open(k)
    const kHtml = await k.content()
    ok('K(C1만): 화면은 열림 (대조)', (await k.locator('[data-worker-record]').count()) === 1)
    ok('K(C1만): 다른 회사 칩 없음 · 둘째497·셋째497 이름도 없음', (await k.locator('[data-worker-other]').count()) === 0 && !kHtml.includes('둘째497') && !kHtml.includes('셋째497'))
    const kf = await mk(K, { company: C2 })
    await open(kf)
    const kfHtml = await kf.content()
    ok('K + 둘째 회사 쿠키(hw_company 바꿔 넣기): 그대로 우리 회사 · 칩·이름 없음', (await kf.locator('[data-worker-other]').count()) === 0 && !kfHtml.includes('둘째497') && !kfHtml.includes('셋째497') && one(await kf.locator('[data-worker-record]').innerText()).startsWith('근무 1일'))
    const sa = await mk(A, { company: C1 })
    await open(sa)
    // (최고 관리자는 위 회사 고르기에 모든 회사 이름이 있으므로 근무자 칸만 봄)
    const saCard = await sa.locator('section.card').first().innerText()
    ok('최고 관리자 A(소속 아닌 회사는 둘러보기만): 칩 없음 · 근무자 칸에 둘째497·셋째497 이름 없음', (await sa.locator('[data-worker-other]').count()) === 0 && !saCard.includes('둘째497') && !saCard.includes('셋째497') && one(await sa.locator('[data-worker-record]').innerText()).startsWith('근무 1일'))
    // 근무자 본인 화면에도 관리자용 칩은 없음
    const pw = await mk(P, { admin: false })
    await pw.goto(`${D}/admin/workers/${P}`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('근무자 P: 관리자 화면 못 엶 · 칩 없음', !new URL(pw.url()).pathname.startsWith('/admin/workers') && (await pw.locator('[data-worker-other]').count()) === 0, pw.url())
    // 움직임 줄이기: 칩·목록 움직임 없음
    const nr = await mk(N, { company: C1, reduce: true })
    await open(nr)
    const rc = nr.locator('[data-worker-other]')
    const rcAnim = await rc.evaluate((el) => getComputedStyle(el).animationName)
    await rc.click()
    const rl = await nr.locator('[data-worker-other-list]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
    const rs = await rc.locator('svg').evaluate((el) => getComputedStyle(el).transitionDuration)
    ok('움직임 줄이기: 칩·목록·화살표 움직임 없음', rcAnim === 'none' && rl === 'none' && parseFloat(rs) < 0.001, `${rcAnim} ${rl} ${rs}`)

    // ── 5. 서명 '다시 쓰기' → '되돌리기'
    const w = await mk(W, { admin: false })
    await w.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
    const pad = w.locator('[data-sign-pad]')
    await pad.waitFor({ timeout: 15000 }).catch(() => {})
    await pad.scrollIntoViewIfNeeded()
    await w.waitForTimeout(400)
    const canvas = pad.locator('canvas')
    const draw = async (pg, n = 10, y = 90) => {
      const box = await pg.locator('[data-sign-pad] canvas').boundingBox()
      await pg.mouse.move(box.x + 30, box.y + y)
      await pg.mouse.down()
      for (let i = 1; i <= n; i++) await pg.mouse.move(box.x + 30 + i * 18, box.y + y + (i % 2 ? -25 : 25))
      await pg.mouse.up()
    }
    const inkPx = (pg) => pg.locator('[data-sign-pad] canvas').evaluate((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++; return n })
    const val = (pg) => pg.locator('[data-sign-pad] input[type=hidden]').inputValue()
    const reBtn = pad.getByRole('button', { name: '다시 쓰기' })
    const undo = pad.locator('[data-sign-undo]')
    const badge = pad.getByText('서명됨 ✓')
    ok('준비: 다시 쓰기만 · 되돌리기 없음', (await reBtn.count()) === 1 && (await undo.count()) === 0)
    await reBtn.click()
    ok('빈 칸에서 다시 쓰기: 되돌리기 안 나옴', (await undo.count()) === 0 && (await pad.locator('[data-sign-wipe]').count()) === 0)
    await draw(w)
    const v1 = await val(w)
    const ink1 = await inkPx(w)
    ok('서명함: 서명됨 ✓ · 값 있음', (await badge.count()) === 1 && v1.startsWith('data:image/png') && ink1 > 200, String(ink1))
    await reBtn.click()
    const wipe = await pad.locator('[data-sign-wipe]').evaluate((el) => { const s = getComputedStyle(el); return [s.animationName, s.animationDuration] }).catch(() => ['없음', ''])
    ok('다시 쓰기: 흰 막이 0.2초에 덮임 (sign-wipe)', wipe[0] === 'sign-wipe' && wipe[1] === '0.2s', wipe.join(' '))
    ok('다시 쓰기: 값은 바로 비움 · 서명됨 ✓ 사라짐', (await val(w)) === '' && (await badge.count()) === 0)
    await w.waitForTimeout(350)
    ok('0.2초 뒤: 막 사라지고 글씨 지워짐', (await pad.locator('[data-sign-wipe]').count()) === 0 && (await inkPx(w)) === 0)
    ok("'↩ 되돌리기' 나옴 (톡 0.2초 · 줄어드는 막대 6초)", (await undo.count()) === 1 && one(await undo.innerText()) === '↩ 되돌리기' && (await undo.locator('span').evaluate((el) => getComputedStyle(el).animationDuration)) === '6s')
    ok('되돌리기 단추 한 줄 · 360px 옆으로 안 밀림', (await undo.evaluate((el) => el.getBoundingClientRect().height < 40)) && (await noSide(w)))
    if (SHOTS) {
      await w.addStyleTag({ content: '[data-bottom-nav]{visibility:hidden!important}' })
      const box = await pad.boundingBox()
      await w.screenshot({ path: `${SHOTS}/497-sign-undo.png`, clip: { x: 0, y: Math.max(0, box.y - 60), width: 360, height: Math.min(320, box.height + 120) } }).catch(() => {})
    }
    await undo.click()
    await w.waitForTimeout(150)
    ok('되돌리기: 같은 그림 · 같은 값 · 서명됨 ✓ · 단추 사라짐', (await inkPx(w)) === ink1 && (await val(w)) === v1 && (await badge.count()) === 1 && (await undo.count()) === 0, `${await inkPx(w)}/${ink1}`)
    // 6초가 지나면 되돌리기 사라짐
    await reBtn.click()
    ok('또 다시 쓰기: 되돌리기 나옴', await undo.waitFor({ timeout: 1000 }).then(() => true, () => false))
    await w.waitForTimeout(6300)
    ok('6초 지나면 되돌리기 사라짐 · 칸은 빈 채로', (await undo.count()) === 0 && (await inkPx(w)) === 0 && (await val(w)) === '')
    // 지우자마자(0.2초 안) 새로 쓰기 시작: 되돌리기 사라지고 새 글씨는 남음
    await draw(w)
    const v2 = await val(w)
    await reBtn.click()
    await draw(w, 8, 60)
    await w.waitForTimeout(400)
    const ink3 = await inkPx(w)
    ok('지우자마자 새로 씀: 되돌리기 사라짐 · 새 글씨는 그대로 남음', (await undo.count()) === 0 && ink3 > 100 && (await val(w)).startsWith('data:image/png') && (await val(w)) !== v2, String(ink3))
    // 되돌린 서명으로 그대로 제출됨
    await reBtn.click()
    await undo.click()
    await w.waitForTimeout(150)
    const v3 = await val(w)
    await w.locator('input[name=agree]').check()
    await w.getByRole('button', { name: '서명하고 제출하기' }).click()
    await w.waitForURL((u) => !u.pathname.startsWith('/docs/'), { timeout: 15000 }).catch(() => {})
    const [doc1] = await rest(`signed_docs?id=eq.${DOC}`)
    ok('되돌린 서명으로 제출됨 (서명 완료)', doc1?.status === 'signed' && !!v3, `${doc1?.status} ${w.url()}`)
    // 서류는 원래대로 (서명 대기)
    await rest(`signed_docs?id=eq.${DOC}`, 'PATCH', { status: doc0.status, signature: doc0.signature ?? null, signed_at: doc0.signed_at ?? null, signed_ip: doc0.signed_ip ?? null, signed_ua: doc0.signed_ua ?? null })
    // 움직임 줄이기: 막 없이 바로 지움 · 막대 없음 · 되돌리기는 그대로
    const wr = await mk(W, { admin: false, reduce: true })
    await wr.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
    const rpad = wr.locator('[data-sign-pad]')
    await rpad.waitFor({ timeout: 15000 }).catch(() => {})
    await rpad.scrollIntoViewIfNeeded()
    await wr.waitForTimeout(300)
    await draw(wr)
    const rink = await inkPx(wr)
    await rpad.getByRole('button', { name: '다시 쓰기' }).click()
    ok('움직임 줄이기: 막 없이 바로 지움', (await rpad.locator('[data-sign-wipe]').count()) === 0 && (await inkPx(wr)) === 0)
    const ru = rpad.locator('[data-sign-undo]')
    ok('움직임 줄이기: 되돌리기는 나옴 · 막대·톡 없음', (await ru.count()) === 1 && (await ru.locator('span').evaluate((el) => getComputedStyle(el).display)) === 'none' && (await ru.evaluate((el) => getComputedStyle(el).animationName)) === 'none')
    await ru.click()
    ok('움직임 줄이기: 되돌리기로 같은 그림', (await inkPx(wr)) === rink)
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    // 치우기
    const [d] = await rest(`signed_docs?id=eq.${DOC}`)
    if (d && d.status !== doc0.status) await rest(`signed_docs?id=eq.${DOC}`, 'PATCH', { status: doc0.status, signature: doc0.signature ?? null, signed_at: doc0.signed_at ?? null, signed_ip: doc0.signed_ip ?? null, signed_ua: doc0.signed_ua ?? null })
    for (const x of ATT) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of [PA, PB, PC]) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of [JA, JB, JC]) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    for (const u of [N, M, K, P]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const co of [C2, C3]) await rest(`companies?id=eq.${co}`, 'DELETE')
    const [d2] = await rest(`signed_docs?id=eq.${DOC}`)
    const left = [
      ...((await rest(`jobs?id=in.(${JA},${JB},${JC})`)) ?? []),
      ...((await rest(`users?id=in.(${N},${M},${K},${P})`)) ?? []),
      ...((await rest(`companies?id=in.(${C2},${C3})`)) ?? []),
      ...((await rest(`attendance?id=in.(${ATT.join(',')})`)) ?? []),
      ...((await rest(`applications?id=in.(${PA},${PB},${PC})`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음 · 서류는 원래 상태', left.length === 0 && d2?.status === doc0.status, `${left.length} ${d2?.status}`)
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
