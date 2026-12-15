// ✏️ 묶음 573 (정기 개선 2026-12-15 18:35) — 새 파일
// ① 주간 근무 · 주휴: 고칠 날이 없는 '짧은 계약 · 주휴 없음' 줄이 2명 이상이면 목록 아래에 접어 둠
//    · 접힌 줄 '짧은 계약 3명 · 주휴 없음' + 이름 한 줄 · 처음엔 닫힘 · 누르면 같은 모양 줄이 펼쳐짐 · 화살표 0.2초 (움직임 줄이기면 없음)
//    · 고칠 날(종료 안 찍힘)이 있는 짧은 계약 줄은 위 목록에 그대로 · '근무자 n명'은 전체 수 · 주휴수당 칸 금액 그대로
//    · 짧은 계약(고칠 날 없음)이 1명뿐인 주는 접지 않음 · 360px 옆으로 안 밀림
// ② 공고 작성 '급여' 칸 아래 주휴 안내 한 줄 (근로소득 알바 공고 · 날짜가 있을 때만)
//    · 하루 / 3일 → '이 공고만으론 주휴수당 없음 (7일 미만)' · 월~일 7일 하루 8시간 → '주 15시간 넘게 일하고 그 주를 개근하면 주휴수당이 붙어요'
//    · 월~일 7일인데 하루 2시간 → '한 주 최대 14시간이라 주휴수당 없음 (15시간 미만)' · 토요일 시작 7일 하루 3시간 → 일요일까지 이어지는 주는 토·일 2일 → '6시간'
//    · 사업소득 / 전문가 공고 → 줄 없음 · 공고 수정 화면에도 (처음부터) · 움직임 줄이기면 톡 없음
// ③ 명세서 주휴수당 근거 글에 '계약 7일 이상'
// node scripts/qa/batch573.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5730000 + n).toString(16).padStart(12, '0')}`
const U = Array.from({ length: 8 }, (_, i) => id('bbbbbbbb', i + 1))
const NAME = { [U[1]]: '짧은가573', [U[2]]: '짧은나573', [U[3]]: '짧은다573', [U[4]]: '고칠날573', [U[5]]: '주휴대상573', [U[6]]: '혼자짧은573', [U[7]]: '혼자고칠573' }
const JID = Object.fromEntries(['S1', 'F1', 'L1', 'T1', 'T2', 'Q1'].map((k, i) => [k, id('cccccccc', i + 1)]))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const weekStart = (d) => addDays(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7))
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const thisWeek = weekStart(today)
const W0 = addDays(thisWeek, -7) // 지난 주 (월) — 짧은 계약 3명 + 고칠 날 1명 + 대상 1명
const W1 = addDays(thisWeek, -14) // 지지난 주 (월) — 짧은 계약 1명 + 고칠 날 1명 (접지 않음)
const NEXT = addDays(thisWeek, 7)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()

;(async () => {
  const at = new Date(Date.now() - 40 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  for (const [n, uid] of U.entries()) if (n > 0) await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `010573000${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, careers: [], bank_account_enc: null, created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 10, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], gps_required: false, created_at: at }
  const full = {}
  const mkJob = async (k, title, s, e, status = 'closed') => {
    await rest('jobs', 'POST', { ...jb, ...pay, id: JID[k], company_id: C1, company: { company_name: c1.company_name }, title, created_by: A, status, start_date: s, end_date: e, start_time: '09:00:00', end_time: '18:00:00' })
    full[k] = (await rest(`jobs?id=eq.${JID[k]}`))[0]
  }
  await mkJob('S1', '짧은 행사573', W0, addDays(W0, 2))
  await mkJob('F1', '짧은 행사 고칠573', W0, addDays(W0, 2))
  await mkJob('L1', '한 주 계약573', W0, addDays(W0, 6))
  await mkJob('T1', '지지난 짧은573', W1, addDays(W1, 2))
  await mkJob('T2', '지지난 고칠573', W1, addDays(W1, 2))
  await mkJob('Q1', '다음 주 한 주573', NEXT, addDays(NEXT, 6), 'open')
  let an = 0
  const app = (uid, k, dates = null) =>
    rest('applications', 'POST', {
      id: id('eeeeeeee', ++an), company_id: C1, job_id: JID[k], user_id: uid, status: 'approved', available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null,
      decided_at: at, created_at: new Date(Date.now() - an * 60e3).toISOString(), job: full[k], user: { id: uid, name: NAME[uid], phone: '01057300099', photo_at: null, member_type: 'worker' },
    })
  let tn = 0
  const att = (uid, k, date, out = true) =>
    rest('attendance', 'POST', {
      id: id('dddddddd', ++tn), company_id: C1, job_id: JID[k], user_id: uid, work_date: date,
      clock_in: kst(date, '09:00'), clock_out: out ? kst(date, '18:00') : null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: out, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null,
      in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
  const d = (n) => addDays(W0, n)
  for (const u of [U[1], U[2], U[3]]) { await app(u, 'S1'); for (const n of [0, 1, 2]) await att(u, 'S1', d(n)) }
  // 고칠 날: 월·화 일함 + 수 시작만 찍힘 (16시간 · 짧은 계약 · 종료 안 찍힘)
  await app(U[4], 'F1'); await att(U[4], 'F1', d(0)); await att(U[4], 'F1', d(1)); await att(U[4], 'F1', d(2), false)
  await app(U[5], 'L1', [d(0), d(1), d(2)]); for (const n of [0, 1, 2]) await att(U[5], 'L1', d(n))
  // 지지난 주: 짧은 계약 1명 + 고칠 날 1명
  await app(U[6], 'T1'); for (const n of [0, 1, 2]) await att(U[6], 'T1', addDays(W1, n))
  await app(U[7], 'T2'); await att(U[7], 'T2', W1); await att(U[7], 'T2', addDays(W1, 1)); await att(U[7], 'T2', addDays(W1, 2), false)

  const b = await chromium.launch()
  const errs = []
  const pg = async (uid, opt = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opt })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const wide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
  const ap = await pg(A)

  // ── ① 주간 화면 · 지난 주 ──
  await ap.goto(`${D}/admin/weekly?w=${W0}`)
  await ap.locator('[data-weekly-person]').first().waitFor({ timeout: 20000 }).catch(() => {})
  const fold = ap.locator('[data-weekly-brief-fold]')
  ok('지난 주: 짧은 계약 접힌 칸이 하나 · 처음엔 닫힘', (await fold.count()) === 1 && (await fold.evaluate((el) => !el.open).catch(() => false)))
  const sumT = one(await fold.locator('summary').innerText().catch(() => ''))
  ok("접힌 줄: '짧은 계약 3명 · 주휴 없음'", sumT.startsWith('짧은 계약 3명') && sumT.includes('· 주휴 없음'), sumT)
  const namesT = one(await ap.locator('[data-weekly-brief-names]').innerText().catch(() => ''))
  ok('이름 한 줄: 짧은가 · 짧은나 · 짧은다 (고칠날은 없음)', [U[1], U[2], U[3]].every((u) => namesT.includes(NAME[u])) && !namesT.includes(NAME[U[4]]) && namesT.split(' · ').length === 3, namesT)
  const topNames = await ap.locator('[data-weekly-people] > ul [data-weekly-person]').evaluateAll((els) => els.map((e) => e.textContent))
  ok('위 목록: 주휴대상 · 고칠날만 (짧은 3명은 접힘 안)', topNames.length === 2 && topNames.some((t) => t.includes(NAME[U[5]])) && topNames.some((t) => t.includes(NAME[U[4]])), topNames.map((t) => t.slice(0, 12)).join(' | '))
  const fixRow = ap.locator('[data-weekly-people] > ul [data-weekly-person]', { hasText: NAME[U[4]] })
  ok("고칠날: 짧은 계약인데 '종료 안 찍힘' 바로가기가 있어 위 목록에 그대로", (await fixRow.getAttribute('data-status', { timeout: 500 }).catch(() => '')) === 'brief' && (await fixRow.locator('[data-weekly-fix="open"]').count()) === 1)
  ok("제목 '근무자 5명' (전체 수 그대로)", one(await ap.locator('[data-weekly-people] h2').innerText().catch(() => '')) === '근무자 5명')
  ok('주휴수당 칸 = 49,536원 (대상 1명 · 그대로)', (await ap.locator('[data-weekly-tiles] [data-value]').nth(1).getAttribute('data-value', { timeout: 500 }).catch(() => '')) === '49536')
  ok('360px: 접힌 채로 옆으로 안 밀림', await wide(ap))
  if (SHOTS) await ap.locator('[data-weekly-people]').screenshot({ path: `${SHOTS}/573-weekly-fold.png` }).catch(() => {})
  const chev = fold.locator('summary svg')
  ok('화살표: 0.2초 돌아감 (transition 200ms)', (await chev.evaluate((el) => getComputedStyle(el).transitionDuration).catch(() => '')) === '0.2s')
  await fold.locator('summary').click()
  await ap.waitForTimeout(450)
  // Tailwind 4 rotate-180은 transform이 아니라 rotate 속성으로 돌림
  const turned = await chev.evaluate((el) => `${getComputedStyle(el).rotate}|${getComputedStyle(el).transform}`).catch(() => '')
  ok('누르면 펼쳐짐 · 화살표 뒤집힘', (await fold.evaluate((el) => el.open).catch(() => false)) && /^180deg|matrix\(-1/.test(turned), turned)
  const inner = fold.locator('[data-weekly-person]')
  const innerInfo = await inner.evaluateAll((els) => els.map((e) => ({ st: e.dataset.status, h: e.getBoundingClientRect().height, t: e.innerText.replace(/\s+/g, ' ') })))
  ok("펼친 3줄: 모두 '짧은 계약' · 보임 · '계약 3일' 이유 · 7칸", innerInfo.length === 3 && innerInfo.every((x) => x.st === 'brief' && x.h > 30 && x.t.includes('계약 3일') && x.t.includes('짧은 계약')) && (await fold.locator('[data-weekly-days]').count()) === 3, JSON.stringify(innerInfo.map((x) => [x.st, Math.round(x.h)])))
  ok('펼친 줄도 근무자 화면으로 가는 링크', (await inner.first().locator('a').first().getAttribute('href', { timeout: 500 }).catch(() => '')).startsWith('/admin/workers/'))
  ok('360px: 펼친 채로 옆으로 안 밀림', await wide(ap))
  if (SHOTS) await ap.locator('[data-weekly-people]').screenshot({ path: `${SHOTS}/573-weekly-open.png` }).catch(() => {})

  // ── 지지난 주: 짧은 계약(고칠 날 없음) 1명 → 접지 않음 ──
  await ap.goto(`${D}/admin/weekly?w=${W1}`)
  await ap.locator('[data-weekly-person]').first().waitFor({ timeout: 20000 }).catch(() => {})
  const top1 = await ap.locator('[data-weekly-people] > ul [data-weekly-person]').evaluateAll((els) => els.map((e) => e.dataset.status))
  ok('지지난 주: 짧은 계약 1명 + 고칠 날 1명 → 접힌 칸 없음 · 둘 다 목록 안', (await ap.locator('[data-weekly-brief-fold]').count()) === 0 && top1.length === 2 && top1.every((s) => s === 'brief'), top1.join(','))

  // ── 움직임 줄이기 ──
  const rp = await pg(A, { reducedMotion: 'reduce' })
  await rp.goto(`${D}/admin/weekly?w=${W0}`)
  await rp.locator('[data-weekly-brief-fold]').waitFor({ timeout: 20000 }).catch(() => {})
  ok('움직임 줄이기: 화살표 돌아가는 효과 없음', (await rp.locator('[data-weekly-brief-fold] summary svg').evaluate((el) => getComputedStyle(el).transitionProperty).catch(() => '')) === 'none')

  // ── ② 공고 작성 주휴 안내 ──
  await ap.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
  const hint = ap.locator('[data-weekly-hint]')
  const hintOf = async () => ({ k: await hint.getAttribute('data-weekly-hint', { timeout: 500 }).catch(() => null), t: one(await hint.textContent({ timeout: 500 }).catch(() => '')) })
  ok('날짜가 비어 있으면 안내 없음', (await hint.count()) === 0)
  const setDates = async (s, e) => {
    await ap.fill('input[name=start_date]', s)
    await ap.fill('input[name=end_date]', e)
    await ap.waitForTimeout(250)
  }
  await setDates(NEXT, '')
  let h = await hintOf()
  ok("하루: '하루 공고 · 이 공고만으론 주휴수당 없음 (7일 미만)'", h.k === 'brief' && h.t === '하루 공고 · 이 공고만으론 주휴수당 없음 (7일 미만)', JSON.stringify(h))
  await setDates(NEXT, addDays(NEXT, 2))
  h = await hintOf()
  ok("3일: '계약 3일 · 이 공고만으론 주휴수당 없음 (7일 미만)'", h.k === 'brief' && h.t === '계약 3일 · 이 공고만으론 주휴수당 없음 (7일 미만)', JSON.stringify(h))
  if (SHOTS) {
    await hint.evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {})
    await ap.waitForTimeout(300)
    await ap.screenshot({ path: `${SHOTS}/573-jobform-brief.png` }).catch(() => {})
  }
  ok('안내 줄은 0.2초 톡 (움직임 줄이기면 없음)', await hint.evaluate((el) => /animate-\[pop_0\.2s/.test(el.className) && /motion-reduce:animate-none/.test(el.className)).catch(() => false))
  await setDates(NEXT, addDays(NEXT, 6))
  h = await hintOf()
  ok("월~일 7일 · 하루 8시간: '주 15시간 넘게 일하고 그 주를 개근하면 주휴수당이 붙어요'", h.k === 'maybe' && h.t === '계약 7일 · 주 15시간 넘게 일하고 그 주를 개근하면 주휴수당이 붙어요', JSON.stringify(h))
  ok('360px: 공고 작성 화면 옆으로 안 밀림', await wide(ap))
  if (SHOTS) {
    await hint.evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {})
    await ap.waitForTimeout(300)
    await ap.screenshot({ path: `${SHOTS}/573-jobform-maybe.png` }).catch(() => {})
  }
  await ap.fill('input[name=start_time]', '09:00')
  await ap.fill('input[name=end_time]', '11:00')
  await ap.waitForTimeout(250)
  h = await hintOf()
  ok("월~일 7일 · 하루 2시간: '한 주 최대 14시간이라 주휴수당 없음 (15시간 미만)'", h.k === 'short' && h.t === '계약 7일 · 한 주 최대 14시간이라 주휴수당 없음 (15시간 미만)', JSON.stringify(h))
  await ap.fill('input[name=end_time]', '12:00')
  const sat = addDays(NEXT, 5)
  await setDates(sat, addDays(sat, 6))
  h = await hintOf()
  ok("토요일 시작 7일 · 하루 3시간: 일요일까지 이어지는 주는 토·일 2일 → '한 주 최대 6시간'", h.k === 'short' && h.t.includes('한 주 최대 6시간'), JSON.stringify(h))
  await setDates(NEXT, addDays(NEXT, 6))
  h = await hintOf()
  ok('월요일 시작 7일 · 하루 3시간 = 21시간 → 붙을 수 있음', h.k === 'maybe', JSON.stringify(h))
  await ap.fill('input[name=end_date]', addDays(NEXT, -1))
  await ap.waitForTimeout(250)
  ok('종료일이 시작일보다 빠르면 안내 없음', (await hint.count()) === 0)
  await setDates(NEXT, addDays(NEXT, 2))
  // 세금 칸은 접혀 있음 → 펼치고 고름
  const taxFold = ap.locator('details', { has: ap.locator('input[name=tax_type]') }).first()
  if (!(await taxFold.evaluate((el) => el.open).catch(() => true))) { await taxFold.locator('summary').first().click(); await ap.waitForTimeout(400) }
  await ap.locator('label', { has: ap.locator('input[name=tax_type][value=business]') }).click()
  await ap.waitForTimeout(250)
  ok('사업소득 공고: 안내 없음', (await hint.count()) === 0)
  await ap.locator('label', { has: ap.locator('input[name=tax_type][value=daily]') }).click()
  await ap.waitForTimeout(250)
  ok('근로소득으로 되돌리면 다시 보임', (await hint.count()) === 1)
  await ap.locator('label', { has: ap.locator('input[name=audience][value=expert]') }).click()
  await ap.waitForTimeout(250)
  ok('전문가 공고: 안내 없음', (await hint.count()) === 0)
  // 공고 수정 화면 (다음 주 월~일 공고): 처음부터 '붙을 수 있음'
  await ap.goto(`${D}/admin/jobs/${JID.Q1}/edit`, { waitUntil: 'networkidle' })
  await ap.locator('[data-weekly-hint]').waitFor({ state: 'attached', timeout: 15000 }).catch(() => {})
  h = await hintOf()
  ok("공고 수정 화면: 월~일 공고 → 처음부터 '계약 7일 · … 주휴수당이 붙어요'", h.k === 'maybe' && h.t.startsWith('계약 7일'), JSON.stringify(h))
  const rj = await pg(A, { reducedMotion: 'reduce' })
  await rj.goto(`${D}/admin/jobs/${JID.Q1}/edit`, { waitUntil: 'networkidle' })
  await rj.locator('[data-weekly-hint]').waitFor({ state: 'attached', timeout: 15000 }).catch(() => {})
  ok('움직임 줄이기: 안내 줄 톡 없음', (await rj.locator('[data-weekly-hint]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '')) === 'none')

  // ── ③ 명세서 ──
  const sp = await pg(U[5])
  await sp.goto(`${D}/print/payslip/${JID.L1}/${U[5]}`)
  await sp.locator('.print-sheet').first().waitFor({ timeout: 15000 }).catch(() => {})
  const slip = one(await sp.locator('.print-sheet').first().innerText().catch(() => ''))
  ok("명세서: 주휴수당 49,536원 · 근거 '한 주 15시간 이상 개근 · 계약 7일 이상'", slip.includes('49,536') && slip.includes('한 주 15시간 이상 개근 · 계약 7일 이상'), slip.slice(slip.indexOf('주휴'), slip.indexOf('주휴') + 90))

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
