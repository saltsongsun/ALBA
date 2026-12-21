// 묶음 602 (정기 개선 2026-12-19 16:35 KST)
// 기능 · 주간 근무·주휴 화면 '내 다른 회사 · 주휴' (여러 회사를 맡은 관리자가 회사를 바꾸지 않고도 보고 있는 주의 다른 회사 주휴를 한눈에)
//   - 내가 대표·관리자로 있는 다른 회사만 · 지금 회사 · 최고 관리자 권한으로만 보이는 회사 · 쉬는(비활성) 회사 · 주휴 대상이 없는 회사(짧은 계약만)는 안 나옴
//   - 회사마다 '대상 n명' · '개근하면 n명' · '종료 안 찍힘 n명'(주황) · 주휴수당 합계 · 종료 안 찍힘이 있는 회사 먼저 → 금액 많은 순 → 짧은 이름
//   - 줄을 누르면 그 회사로 바꾸고 같은 주 주휴 화면으로 (그 회사 '주휴수당' 칸과 같은 금액) · 근무자 이름은 안 나옴 · 회사가 하나뿐이면 칸 없음
//   - 위쪽 회사 고르기로 바꿔도 주휴 화면에 그대로 (예전: 관리자 첫 화면으로 감) · 이상한 돌아갈 주소는 정해진 화면으로만
// 디자인 · 공고 줄 월~일 7칸 (지난 날·오늘 진한 칸 · 남은 날 연한 칸 · 취소 회색 · 오늘 테두리 · 0.2초 톡 · 움직임 줄이기면 없음)
//   - 360px 옆 밀림 없음 · 회사 줄은 이름 한 줄 + 설명 한 줄
// node scripts/qa/batch602.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6020000 + n).toString(16).padStart(12, '0')}`
// C2: N 대표(지금 보는 회사) · C3: N 관리자·K 대표 · C4: 소속 아님(N은 최고 관리자라 보이기만) · C5·C6: N 관리자 · C7: N 대표(짧은 계약만) · C8: N 관리자지만 쉬는 회사
const [C2, C3, C4, C5, C6, C7, C8] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const [P, Q, R, S] = [1, 2, 3, 4].map((n) => id('bbbbbbbb', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const monday = (d) => addDays(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const num = (s) => Number(String(s ?? '').replace(/[^0-9]/g, '') || 0)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()

;(async () => {
  // 자정 2분 전후엔 '오늘'이 바뀌므로 잠깐 기다림
  for (;;) { const m = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const today = kday(0)
  const WC = monday(today), W0 = addDays(WC, -7), W1 = addDays(WC, 7)
  const at = new Date(Date.now() - 30 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName = { [C2]: '주식회사 둘째602', [C3]: '셋째602', [C4]: '넷째602', [C5]: '다섯째602', [C6]: '(주)여섯째602', [C7]: '일곱째602', [C8]: '여덟째602' }
  for (const [k, co] of [C2, C3, C4, C5, C6, C7, C8].entries())
    await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, active: co !== C8, seal_image: null, business_no: null, join_code: `ZZZZ602${k}`, created_at: new Date(Date.parse(at) + k * 60e3).toISOString() })
  await rest('users', 'POST', { ...ua, id: N, name: '여러회사602', phone: '01060200001', is_super: true })
  await rest('users', 'POST', { ...ua, id: K, name: '한회사602', phone: '01060200002', is_super: false })
  for (const [co, uid, role] of [[C2, N, 'owner'], [C3, N, 'admin'], [C3, K, 'owner'], [C5, N, 'admin'], [C6, N, 'admin'], [C7, N, 'owner'], [C8, N, 'admin']])
    await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const people = { [P]: '육공이가', [Q]: '육공이나', [R]: '육공이다', [S]: '육공이라' }
  for (const [k, u] of [P, Q, R, S].entries())
    await rest('users', 'POST', { ...uw, id: u, name: people[u], phone: `0106020001${k}`, nickname: null, photo_at: null, careers: [], attendance: [], ratings: [], bank_account_enc: null, created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const jobs = [], atts = [], apps = []
  const job = async (n, co, title, start, end, extra = {}) => {
    const jid = id('cccccccc', n)
    const j = { ...jb, ...pay, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'closed', start_date: start, end_date: end, start_time: '09:00:00', end_time: '18:00:00', headcount: 5, pay_day: null, required_docs: [], hidden_fields: [], applications: [], attendance: [], created_at: at, ...extra }
    await rest('jobs', 'POST', j)
    jobs.push(jid)
    return j
  }
  let an = 0
  const att = async (j, u, date, out = true) => {
    const aid = id('dddddddd', ++an)
    await rest('attendance', 'POST', {
      id: aid, company_id: j.company_id, job_id: j.id, user_id: u, work_date: date, clock_in: kst(date, '09:00'), clock_out: out ? kst(date, '18:00') : null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
    atts.push(aid)
  }
  const three = (j, u) => Promise.all([0, 1, 2].map((k) => att(j, u, addDays(W0, k))))
  let pn = 0
  const app = async (j, u, dates) => {
    const aid = id('eeeeeeee', ++pn)
    const [full] = await rest(`jobs?id=eq.${j.id}`)
    await rest('applications', 'POST', { id: aid, company_id: j.company_id, job_id: j.id, user_id: u, status: 'approved', available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: u, name: people[u], phone: '01060200099' } })
    apps.push(aid)
  }
  // 지난 주(W0) 월~일 7일 계약 · 월·화·수 9~18시(8시간×3 = 24시간) 일하고 종료까지 → 주휴 대상
  const W0end = addDays(W0, 6)
  const J2a = await job(1, C2, '둘째 한 주 행사602', W0, W0end)
  await three(J2a, P)
  const J2b = await job(2, C2, '둘째 취소 행사602', addDays(W0, 2), addDays(W0, 3), { status: 'cancelled' })
  const cs = today > WC ? addDays(today, -1) : today, ce = today < addDays(WC, 6) ? addDays(today, 1) : today
  const J2c = await job(3, C2, '둘째 이번 주 행사602', cs, ce, { status: 'open' })
  const J2d = await job(4, C2, '둘째 다음 주 행사602', W1, addDays(W1, 2), { status: 'open' })
  // C3: P 대상 + Q 목요일 근무 시작만 (종료 안 찍힘 · 8시간이라 대상은 아님)
  const J3 = await job(5, C3, '셋째 한 주 행사602', W0, W0end)
  await three(J3, P)
  await att(J3, Q, addDays(W0, 3), false)
  // C4: 소속 아님 · C8: 쉬는 회사 → 대상이 있어도 안 나와야 함
  const J4 = await job(6, C4, '넷째 한 주 행사602', W0, W0end)
  await three(J4, P)
  const J8 = await job(7, C8, '여덟째 한 주 행사602', W0, W0end)
  await three(J8, P)
  // C5: 시급 2만 원 R 대상 (금액이 더 큼) + 다음 주 월~일 계약 · 월·화·수 확정 (개근하면 대상)
  const J5 = await job(8, C5, '다섯째 한 주 행사602', W0, W0end, { hourly_wage: 20000 })
  await three(J5, R)
  const J5b = await job(9, C5, '다섯째 다음 주 행사602', W1, addDays(W1, 6), { hourly_wage: 20000, status: 'open' })
  await app(J5b, R, [W1, addDays(W1, 1), addDays(W1, 2)])
  // C6: S 대상 (셋째와 같은 시급·시간 → 같은 금액)
  const J6 = await job(10, C6, '여섯째 한 주 행사602', W0, W0end)
  await three(J6, S)
  // C7: 3일짜리 계약 (24시간 일해도 짧은 계약 → 주휴 없음) → 안 나옴
  const J7 = await job(11, C7, '일곱째 짧은 행사602', W0, addDays(W0, 2))
  await three(J7, P)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const card = (p) =>
    p.$$eval('[data-other-weekly-row]', (els) =>
      els.map((el) => ({
        core: el.getAttribute('data-other-weekly-row'),
        sub: (el.querySelector('[data-other-weekly-sub]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
        amt: Number((el.querySelector('[data-other-weekly-amount]')?.textContent ?? '').replace(/[^0-9]/g, '') || 0),
        open: !!el.querySelector('[data-other-weekly-open]'),
        green: /emerald/.test(el.querySelector('[data-other-weekly-amount]')?.className ?? ''),
        subH: Math.round(el.querySelector('[data-other-weekly-sub]')?.getBoundingClientRect().height ?? 0),
        nameH: Math.round(el.querySelector('.font-bold')?.getBoundingClientRect().height ?? 0),
      })),
    )
  const loadCard = async (p, path) => {
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    await p.waitForSelector('[data-other-weekly]', { timeout: 15000 }).catch(() => {})
    return card(p)
  }
  const strip = (p, title) =>
    p.$$eval('[data-weekly-job]', (els, t) => {
      const el = els.find((e) => e.textContent.includes(t))
      if (!el) return null
      const cells = [...el.querySelectorAll('[data-weekly-job-days] [data-day]')]
      return {
        states: cells.map((c) => c.getAttribute('data-day-state')),
        days: cells.map((c) => c.getAttribute('data-day')),
        today: cells.filter((c) => c.hasAttribute('data-today')).map((c) => c.getAttribute('data-day')),
        tops: [...new Set(cells.map((c) => Math.round(c.getBoundingClientRect().top)))].length,
        w: Math.round(cells[0]?.getBoundingClientRect().width ?? 0),
        label: el.querySelector('[data-weekly-job-days]')?.getAttribute('aria-label') ?? '',
        anim: cells[0] ? getComputedStyle(cells[0]).animationName : '',
      }
    }, title)
  const holidayTile = async (p) => { await p.waitForTimeout(1500); return num(await p.locator('[data-weekly-tile="holiday"] p').nth(1).textContent().catch(() => '')) }
  try {
    // ── N: 둘째(C2)를 보며 지난 주 ──
    const p = await mk(N, { company: C2 })
    const rows = await loadCard(p, `/admin/weekly?w=${W0}`)
    ok('다른 회사 칸이 보임', rows.length > 0, JSON.stringify(rows.map((r) => r.core)))
    ok('주휴가 있는 내 다른 회사 3곳만 (셋째 · 다섯째 · 여섯째 순)', JSON.stringify(rows.map((r) => r.core)) === JSON.stringify(['셋째602', '다섯째602', '여섯째602']), JSON.stringify(rows.map((r) => r.core)))
    ok('지금 회사(둘째) · 소속 아닌 회사(넷째) · 쉬는 회사(여덟째) · 짧은 계약만 있는 회사(일곱째)는 없음', !rows.some((r) => /둘째|넷째|여덟째|일곱째/.test(r.core)))
    const r3 = rows.find((r) => r.core === '셋째602'), r5 = rows.find((r) => r.core === '다섯째602'), r6 = rows.find((r) => r.core === '여섯째602')
    ok("셋째: '대상 1명 · 종료 안 찍힘 1명' (종료 안 찍힘 주황 글자)", r3 && r3.sub === '대상 1명 · 종료 안 찍힘 1명' && r3.open, JSON.stringify(r3))
    ok("다섯째·여섯째: '대상 1명'", r5 && r5.sub === '대상 1명' && !r5.open && r6 && r6.sub === '대상 1명', JSON.stringify([r5, r6]))
    ok('시급 2만 원 다섯째가 여섯째보다 많음 · 같은 시급·시간인 셋째와 여섯째는 같은 금액', r5 && r6 && r3 && r5.amt > r6.amt && r3.amt === r6.amt && r6.amt > 0, JSON.stringify(rows.map((r) => r.amt)))
    ok('금액은 초록 (대상이 있을 때)', rows.every((r) => r.green))
    const sum = one(await p.textContent('[data-other-weekly-sum]').catch(() => ''))
    const total = rows.reduce((t, r) => t + r.amt, 0)
    ok(`제목 옆 합계 · 회사 3곳 · ${total.toLocaleString('ko-KR')}원`, sum === `회사 3곳 · ${total.toLocaleString('ko-KR')}원`, sum)
    const cardText = one(await p.textContent('[data-other-weekly]').catch(() => ''))
    ok('근무자 이름은 칸에 안 나옴', !Object.values(people).some((n) => cardText.includes(n)), cardText)
    ok('법인 표시는 화면에서 1px 안쪽 · 전체 이름은 title로', await p.$eval('[data-other-weekly-row="여섯째602"] [title]', (el) => el.getAttribute('title') === '(주)여섯째602' && el.textContent === '(주)여섯째602' && el.firstElementChild.getBoundingClientRect().width <= 1).catch(() => false))
    ok('회사 줄은 이름 한 줄 + 설명 한 줄 (두 줄로 꺾이지 않음)', rows.every((r) => r.subH > 0 && r.subH <= 18 && r.nameH <= 26), JSON.stringify(rows.map((r) => [r.nameH, r.subH])))
    ok('360px 옆 밀림 없음 (주휴 화면)', await noSide(p))
    const anim = await p.$eval('[data-other-weekly]', (el) => getComputedStyle(el).animationName).catch(() => '')
    ok('칸이 올라오며 나타남 (rise)', /rise/.test(anim), anim)
    // 돌아갈 주소: 같은 주
    ok('줄마다 돌아갈 주소는 같은 주 주휴 화면', await p.$$eval('[data-other-weekly-row] input[name=back]', (els, w) => els.length === 3 && els.every((e) => e.value === `/admin/weekly?w=${w}`), W0))
    // 디자인: 공고 줄 7칸
    const s1 = await strip(p, '둘째 한 주 행사602')
    ok('공고 줄에 월~일 7칸 (한 줄 · 칸 16px)', s1 && s1.states.length === 7 && s1.tops === 1 && s1.w === 16, JSON.stringify(s1))
    ok('지난 주 7일 공고: 7칸 모두 진한 칸(진행)', s1 && s1.states.every((x) => x === 'run'), JSON.stringify(s1?.states))
    ok("7칸 설명에 '월 진행'", s1 && s1.label.startsWith('월 진행'), s1?.label)
    ok('7칸이 톡 나타남 (pop)', s1 && /pop/.test(s1.anim), s1?.anim)
    const s2 = await strip(p, '둘째 취소 행사602')
    ok('취소된 공고: 수·목만 회색(취소) · 나머지는 빈 칸', s2 && JSON.stringify(s2.states) === JSON.stringify(['none', 'none', 'off', 'off', 'none', 'none', 'none']), JSON.stringify(s2?.states))
    ok('공고 줄 금액·날짜 글자는 그대로', one(await p.locator('[data-weekly-job]', { hasText: '둘째 취소 행사602' }).textContent()).includes('취소'))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/602-weekly-card.png`, fullPage: true })

    // 이번 주: 오늘 칸 테두리 · 지난 날 진한 칸 · 남은 날 연한 칸
    await p.goto(`${D}/admin/weekly`, { waitUntil: 'networkidle' })
    const s3 = await strip(p, '둘째 이번 주 행사602')
    const want3 = s3 && s3.days.map((d) => (d < J2c.start_date || d > J2c.end_date ? 'none' : d <= today ? 'run' : 'plan'))
    ok('이번 주 공고: 오늘까지 진한 칸 · 내일부터 연한 칸 · 기간 밖 빈 칸', s3 && JSON.stringify(s3.states) === JSON.stringify(want3), JSON.stringify([s3?.states, want3]))
    ok('오늘 칸 하나에만 테두리 표시', s3 && s3.today.length === 1 && s3.today[0] === today, JSON.stringify(s3?.today))
    ok('360px 옆 밀림 없음 (이번 주)', await noSide(p))

    // 다음 주: 개근하면 대상 · 공고 줄 연한 칸
    const rowsN = await loadCard(p, `/admin/weekly?w=${W1}`)
    ok("다음 주: 다섯째만 · '개근하면 1명'", JSON.stringify(rowsN.map((r) => [r.core, r.sub])) === JSON.stringify([['다섯째602', '개근하면 1명']]), JSON.stringify(rowsN))
    ok('다음 주 개근하면 금액도 셈 (지난 주 다섯째와 같은 시간·시급 → 같은 금액)', rowsN[0] && r5 && rowsN[0].amt === r5.amt, JSON.stringify([rowsN[0]?.amt, r5?.amt]))
    const s4 = await strip(p, '둘째 다음 주 행사602')
    ok('다음 주 공고: 월·화·수 연한 칸(예정)', s4 && JSON.stringify(s4.states) === JSON.stringify(['plan', 'plan', 'plan', 'none', 'none', 'none', 'none']), JSON.stringify(s4?.states))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/602-weekly-next.png`, fullPage: true })

    // 줄을 누르면 그 회사 같은 주 주휴 화면으로
    await loadCard(p, `/admin/weekly?w=${W0}`)
    const range0 = one(await p.textContent('[data-week-range]'))
    await p.waitForSelector('[data-other-weekly-row="다섯째602"] button')
    await Promise.all([p.waitForURL((u) => u.pathname === '/admin/weekly' && u.search.includes('m='), { timeout: 15000 }).catch(() => {}), p.click('[data-other-weekly-row="다섯째602"] button')])
    await p.waitForLoadState('networkidle')
    const u1 = new URL(p.url())
    ok(`다섯째 주휴 화면 · 같은 주로 (w=${W0})`, u1.pathname === '/admin/weekly' && u1.searchParams.get('w') === W0, p.url().replace(D, ''))
    ok('주 칸 날짜도 그대로', one(await p.textContent('[data-week-range]').catch(() => '')) === range0)
    const main5 = one(await p.textContent('main').catch(() => ''))
    ok('다섯째 공고가 보임 (둘째 공고 없음)', main5.includes('다섯째 한 주 행사602') && !main5.includes('둘째 한 주 행사602'))
    const tile5 = await holidayTile(p)
    ok("그 회사 '주휴수당' 칸 = 칸에 보였던 금액", r5 && tile5 === r5.amt, `${tile5} vs ${r5?.amt}`)
    await p.waitForSelector('[data-other-weekly]', { timeout: 15000 }).catch(() => {})
    const rows2 = await card(p)
    ok('바꾼 뒤엔 다섯째가 빠지고 둘째가 들어옴 (셋째 · 둘째 · 여섯째)', JSON.stringify(rows2.map((r) => r.core)) === JSON.stringify(['셋째602', '둘째602', '여섯째602']), JSON.stringify(rows2.map((r) => r.core)))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/602-weekly-switched.png`, fullPage: false })

    // 위쪽 회사 고르기로 바꿔도 주휴 화면에 그대로 (예전: 관리자 첫 화면)
    const before2 = p.url()
    await Promise.all([p.waitForURL((u) => u.href !== before2 && u.search.includes('m='), { timeout: 15000 }).catch(() => {}), p.selectOption('select[name=company]', C3)])
    await p.waitForLoadState('networkidle')
    const u2 = new URL(p.url())
    // ✏️ 정기 개선 2026-12-21 06:35: 회사 고르기도 보던 주(?w=)를 그대로 가져감 — 예전 기대: 이번 주(!u2.searchParams.has('w'))
    ok('위쪽 회사 고르기로 셋째로 → 주휴 화면 그대로 (보던 주 그대로)', u2.pathname === '/admin/weekly' && u2.searchParams.get('w') === W0 && (u2.searchParams.get('m') ?? '').includes('셋째602'), decodeURIComponent(p.url().replace(D, '')))
    ok('고르기 칸이 셋째', (await p.$eval('select[name=company]', (el) => el.value).catch(() => '')) === C3)

    // 돌아갈 주소를 바꿔 보내도 정해진 화면으로만
    await loadCard(p, `/admin/weekly?w=${W0}`)
    await p.$eval('[data-other-weekly-row="다섯째602"] input[name=back]', (el, w) => { el.value = `/admin/weekly?w=${w}&x=//evil.example` }, W0)
    const before3 = p.url()
    await Promise.all([p.waitForURL((u) => u.href !== before3 && u.search.includes('m='), { timeout: 15000 }).catch(() => {}), p.click('[data-other-weekly-row="다섯째602"] button')])
    const u3 = new URL(p.url())
    ok('뒤에 다른 것이 붙은 주소 → 주휴 화면(이번 주)으로만', u3.pathname === '/admin/weekly' && !u3.searchParams.has('w') && !u3.searchParams.has('x') && u3.host === new URL(D).host, p.url().replace(D, ''))
    await loadCard(p, `/admin/weekly?w=${W0}`)
    await p.$eval('[data-other-weekly-row="셋째602"] input[name=back]', (el) => { el.value = '//evil.example/admin/weekly?w=2026-12-07' })
    const before4 = p.url()
    await Promise.all([p.waitForURL((u) => u.href !== before4 && u.search.includes('m='), { timeout: 15000 }).catch(() => {}), p.click('[data-other-weekly-row="셋째602"] button')])
    const u4 = new URL(p.url())
    ok('다른 사이트 주소 → 관리자 첫 화면', u4.pathname === '/admin' && u4.host === new URL(D).host, p.url().replace(D, ''))
    await p.context().close()

    // 최고 관리자 권한으로 넷째(소속 아님)를 볼 때도: 내가 대표·관리자인 회사만
    const p4 = await mk(N, { company: C4 })
    const rows4 = await loadCard(p4, `/admin/weekly?w=${W0}`)
    ok('넷째를 볼 때: 둘째·셋째·다섯째·여섯째만 (쉬는·짧은 계약 회사 없음)', JSON.stringify(rows4.map((r) => r.core).sort()) === JSON.stringify(['다섯째602', '둘째602', '셋째602', '여섯째602'].sort()), JSON.stringify(rows4.map((r) => r.core)))
    ok("넷째 화면 위 '주휴수당' 칸은 넷째 자료 그대로", (await holidayTile(p4)) > 0)
    await p4.context().close()

    // 회사가 하나뿐인 관리자(K · 셋째 대표): 칸 없음
    const pk = await mk(K, { company: C3 })
    await pk.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
    ok('회사 하나뿐이면 다른 회사 칸 없음', (await pk.$('[data-other-weekly]')) === null)
    ok('K 화면엔 셋째 공고 (자기 회사 자료는 그대로)', one(await pk.textContent('main').catch(() => '')).includes('셋째 한 주 행사602'))
    await pk.context().close()

    // 기존 테스트 관리자(A · 최고 관리자): 소속이 아닌 이 묶음 회사들은 안 나옴
    const pa = await mk(A, { company: C1 })
    const rowsA = await loadCard(pa, `/admin/weekly?w=${W0}`)
    ok('A 화면엔 이 묶음 회사가 없음 (최고 관리자로만 보이는 회사)', !rowsA.some((r) => /602$/.test(r.core)), JSON.stringify(rowsA.map((r) => r.core)))
    await pa.context().close()

    // 움직임 줄이기: 칸·글자·7칸 움직임 없음
    const pr = await mk(N, { company: C2, reduce: true })
    await loadCard(pr, `/admin/weekly?w=${W0}`)
    const red = await pr.evaluate(() => ({
      card: getComputedStyle(document.querySelector('[data-other-weekly]')).animationName,
      open: getComputedStyle(document.querySelector('[data-other-weekly-open]')).animationName,
      cell: getComputedStyle(document.querySelector('[data-weekly-job-days] [data-day]')).animationName,
    })).catch((e) => ({ err: String(e).slice(0, 80) }))
    ok('움직임 줄이기면 칸·글자·7칸 움직임 없음', red.card === 'none' && red.open === 'none' && red.cell === 'none', JSON.stringify(red))
    await pr.context().close()
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of atts) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [N, K]) await rest(`company_members?user_id=eq.${u}`, 'DELETE')
    for (const u of [P, Q, R, S, N, K]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    for (const c of [C2, C3, C4, C5, C6, C7, C8]) { await rest(`audit_logs?company_id=eq.${c}`, 'DELETE'); await rest(`companies?id=eq.${c}`, 'DELETE') }
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
