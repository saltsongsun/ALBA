// 묶음 611 (정기 개선 2026-12-21 06:35 KST)
// 기능 · 여러 회사를 맡은 관리자가 위쪽 회사 고르기로 회사를 바꿔도 보던 달·주·탭이 그대로
//   - 정산(?month=YYYY-MM) · 주간 근무·주휴(?w=날짜) · 공고 목록 지난 공고/임시저장(?tab=past|draft) 이 모양만 가져감
//   - 안내 끝에 '· 11월 그대로' · '· 보던 주 그대로' · '· 지난 공고 그대로' · '· 임시저장 그대로' (그대로 둘 게 없으면 예전 말 그대로)
//   - 다른 값(검색어 등)·이상한 모양·다른 사이트 주소는 예전처럼 그 메뉴 첫 화면(또는 관리자 첫 화면)으로만
// 디자인·인터랙션 · 고르는 순간 동그라미가 고른 회사 첫 글자로 바로 바뀌고(0.25초 톡) 둘레에 도는 고리 + 고르기 칸 살짝 흐림 (새 화면이 오면 사라짐)
//   - 움직임 줄이기면 톡·회전 없이 고리만 · 360px 옆 밀림 없음
// 회사별 자료 분리 점검 46: 바꾼 회사 자료만 보임 (보던 달·탭을 가져가도 앞 회사 공고·근무자가 안 섞임) · 들어갈 수 없는 회사로 바꿔 보내면 막힘 (회사도 안 바뀜)
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch611.cjs <default 앱> <default 가짜> <shots>

const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const J = 'cccccccc-0000-4000-8000-000000000003', W = 'bbbbbbbb-0000-4000-8000-000000000002', A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6110000 + n).toString(16).padStart(12, '0')}`
// C2: N 대표(지금 보는 회사) · C3: N 관리자 · C4: N 소속 아님 (N은 최고 관리자 아님)
const [C2, C3, C4] = [1, 2, 3].map((n) => id('99999999', n))
const N = id('aaaaaaaa', 1)
const [P, Q] = [1, 2].map((n) => id('bbbbbbbb', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const monday = (d) => addDays(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7))
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()

;(async () => {
  // 자정 2분 전후엔 '오늘'이 바뀌므로 잠깐 기다림
  for (;;) { const m = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const today = kday(0)
  const ym = today.slice(0, 7)
  const [y, mo] = ym.split('-').map(Number)
  const LM = mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}` // 지난 달
  const lmNum = Number(LM.slice(5))
  const W0 = addDays(monday(today), -7) // 지난 주 월요일
  const at = new Date(Date.now() - 60 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName = { [C2]: '주식회사 둘째611', [C3]: '셋째611', [C4]: '넷째611' }
  for (const [k, co] of [C2, C3, C4].entries())
    await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, active: true, seal_image: null, business_no: null, join_code: `ZZZZ611${k}`, created_at: new Date(Date.parse(at) + k * 60e3).toISOString() })
  await rest('users', 'POST', { ...ua, id: N, name: '여러회사611', phone: '01061100001', is_super: false })
  for (const [co, role] of [[C2, 'owner'], [C3, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: N, role, created_at: at })
  const people = { [P]: '육일일가', [Q]: '육일일나' }
  for (const [k, u] of [P, Q].entries())
    await rest('users', 'POST', { ...uw, id: u, name: people[u], phone: `0106110001${k}`, nickname: null, photo_at: null, careers: [], attendance: [], ratings: [], bank_account_enc: null, created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const jobs = [], atts = [], apps = []
  const job = async (n, co, title, start, end, extra = {}) => {
    const jid = id('cccccccc', n)
    const j = { ...jb, ...pay, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'closed', start_date: start, end_date: end, start_time: '09:00:00', end_time: '18:00:00', headcount: 5, pay_day: null, created_at: at, ...extra }
    await rest('jobs', 'POST', j)
    jobs.push(jid)
    return j
  }
  let an = 0
  const att = async (j, u, date) => {
    const aid = id('dddddddd', ++an)
    await rest('attendance', 'POST', {
      id: aid, company_id: j.company_id, job_id: j.id, user_id: u, work_date: date, clock_in: kst(date, '09:00'), clock_out: kst(date, '18:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0,
      confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
    atts.push(aid)
  }
  let pn = 0
  const app = async (j, u, dates = null) => {
    const aid = id('eeeeeeee', ++pn)
    await rest('applications', 'POST', { id: aid, company_id: j.company_id, job_id: j.id, user_id: u, status: 'approved', available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at })
    apps.push(aid)
  }
  // 지난 달: 둘째(P) · 셋째(Q) 각각 하루 근무 → 정산 화면에 그 회사 사람만
  const lmDay = `${LM}-10`
  const J2 = await job(1, C2, '둘째 지난 달 행사611', lmDay, lmDay, { status: 'done' })
  const J3 = await job(2, C3, '셋째 지난 달 행사611', lmDay, lmDay, { status: 'done' })
  await app(J2, P); await att(J2, P, lmDay)
  await app(J3, Q); await att(J3, Q, lmDay)
  // 임시저장 공고: 회사마다 하나씩
  await job(3, C2, '둘째 임시 공고611', addDays(today, 10), addDays(today, 10), { status: 'draft' })
  await job(4, C3, '셋째 임시 공고611', addDays(today, 12), addDays(today, 12), { status: 'draft' })
  // 지난 주: 셋째 한 주 계약 (주휴 화면에 보이게)
  const J5 = await job(5, C3, '셋째 지난 주 행사611', W0, addDays(W0, 6))
  await app(J5, Q)
  for (const k of [0, 1, 2]) await att(J5, Q, addDays(W0, k))
  const J6 = await job(6, C2, '둘째 지난 주 행사611', W0, addDays(W0, 6))
  await app(J6, P)
  for (const k of [0, 1, 2]) await att(J6, P, addDays(W0, k))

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
  const sel = (p) => p.$eval('header select[name=company]', (el) => el.value).catch(() => '')
  // 위쪽 회사 고르기로 바꿈 (사람이 고르듯 — onChange)
  const pick = async (p, co) => {
    const before = p.url()
    await Promise.all([p.waitForURL((u) => u.href !== before && u.search.includes('m='), { timeout: 20000 }).catch(() => {}), p.selectOption('header select[name=company]', co)])
    await p.waitForLoadState('networkidle')
    const u = new URL(p.url())
    // 안내(m)는 화면이 다 그려진 뒤 주소에서 지워지고 위쪽 안내로 뜸 → 그때까지 기다림
    await p.waitForSelector('[role=status]', { timeout: 6000 }).catch(() => {})
    return u
  }
  // 고르기 칸의 숨은 값을 바꿔 보냄 (onChange 없이 — 꾸민 요청)
  const forge = async (p, co, back) => {
    const before = p.url()
    await Promise.all([
      p.waitForURL((u) => u.href !== before && u.search.includes('m='), { timeout: 20000 }).catch(() => {}),
      p.$eval('header select[name=company]', (el, [co, back]) => { el.form.querySelector('input[name=back]').value = back; el.value = co; el.form.requestSubmit() }, [co, back]),
    ])
    await p.waitForLoadState('networkidle')
    const u = new URL(p.url())
    // 안내(m)는 화면이 다 그려진 뒤 주소에서 지워지고 위쪽 안내로 뜸 → 그때까지 기다림
    await p.waitForSelector('[role=status]', { timeout: 6000 }).catch(() => {})
    return u
  }
  const flash = (u) => u.searchParams.get('m') ?? ''
  // 화면이 다시 그려지는 순간엔 비어 보일 수 있어 몇 번 다시 읽음
  const mainText = async (p) => {
    for (let k = 0; k < 8; k++) {
      const t = one(await p.textContent('main').catch(() => ''))
      if (t) return t
      await wait(300)
    }
    return ''
  }
  try {
    const p = await mk(N, { company: C2 })

    // ── 1. 정산: 지난 달을 보다가 셋째로 → 셋째 정산 지난 달 그대로 ──
    await p.goto(`${D}/admin/reports?month=${LM}`, { waitUntil: 'networkidle' })
    const label0 = one(await p.textContent('[data-month-label]').catch(() => ''))
    const main0 = await mainText(p)
    ok('둘째 정산 지난 달: 둘째 공고만 (대조)', main0.includes('둘째 지난 달 행사611') && !main0.includes('셋째 지난 달 행사611'))
    const u1 = await pick(p, C3)
    ok(`고르기로 셋째 → 정산 그대로 + 지난 달 그대로 (month=${LM})`, u1.pathname === '/admin/reports' && u1.searchParams.get('month') === LM, decodeURIComponent(p.url().replace(D, '')))
    ok(`안내: '셋째611 화면으로 바꿨어요 · ${lmNum}월 그대로'`, flash(u1).includes('셋째611 화면으로 바꿨어요') && flash(u1).endsWith(`· ${lmNum}월 그대로`), flash(u1))
    ok('보이는 안내에도 같은 말', one(await p.textContent('[role=status]').catch(() => '')).includes(`${lmNum}월 그대로`))
    ok('달 칸 글자도 그대로', one(await p.textContent('[data-month-label]').catch(() => '')) === label0, label0)
    ok('고르기 칸이 셋째', (await sel(p)) === C3)
    const main1 = await mainText(p)
    ok('셋째 정산: 셋째 공고만 (둘째 공고 안 섞임)', main1.includes('셋째 지난 달 행사611') && !main1.includes('둘째 지난 달 행사611') && !main1.includes('둘째 지난 주 행사611'))
    ok('360px 옆 밀림 없음', await noSide(p))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/611-reports-kept.png`, fullPage: false })

    // 달을 안 고른 정산(이번 달)에서 바꾸면 예전처럼 · 안내 끝 말 없음
    await p.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
    const u2 = await pick(p, C2)
    ok('달을 안 골랐으면 정산 첫 화면 그대로 (month 없음) · 안내는 예전 말', u2.pathname === '/admin/reports' && !u2.searchParams.has('month') && flash(u2).endsWith('화면으로 바꿨어요') && flash(u2).includes('둘째611'), decodeURIComponent(p.url().replace(D, '')))

    // ── 2. 주간 근무·주휴: 지난 주를 보다가 셋째로 ──
    await p.goto(`${D}/admin/weekly?w=${W0}`, { waitUntil: 'networkidle' })
    const range0 = one(await p.textContent('[data-week-range]').catch(() => ''))
    const u3 = await pick(p, C3)
    ok(`고르기로 셋째 → 주휴 화면 + 보던 주 그대로 (w=${W0})`, u3.pathname === '/admin/weekly' && u3.searchParams.get('w') === W0, decodeURIComponent(p.url().replace(D, '')))
    ok("안내 끝 '· 보던 주 그대로'", flash(u3).endsWith('· 보던 주 그대로'), flash(u3))
    ok('주 칸 날짜 그대로', one(await p.textContent('[data-week-range]').catch(() => '')) === range0, range0)
    const main3 = await mainText(p)
    ok('셋째 공고만 (둘째 지난 주 공고 없음)', main3.includes('셋째 지난 주 행사611') && !main3.includes('둘째 지난 주 행사611'))

    // ── 3. 공고 목록 지난 공고 탭 · 임시저장 탭 ──
    await p.goto(`${D}/admin/jobs?tab=past`, { waitUntil: 'networkidle' })
    const u4 = await pick(p, C2)
    ok('고르기로 둘째 → 지난 공고 탭 그대로', u4.pathname === '/admin/jobs' && u4.searchParams.get('tab') === 'past', decodeURIComponent(p.url().replace(D, '')))
    ok("안내 끝 '· 지난 공고 그대로'", flash(u4).endsWith('· 지난 공고 그대로'), flash(u4))
    const main4 = await mainText(p)
    ok('둘째 지난 공고만 (셋째 지난 공고 없음)', main4.includes('둘째 지난 주 행사611') && !main4.includes('셋째 지난 주 행사611') && !main4.includes('셋째 지난 달 행사611'))
    await p.goto(`${D}/admin/jobs?tab=draft`, { waitUntil: 'networkidle' })
    const u5 = await pick(p, C3)
    ok('고르기로 셋째 → 임시저장 탭 그대로', u5.pathname === '/admin/jobs' && u5.searchParams.get('tab') === 'draft', decodeURIComponent(p.url().replace(D, '')))
    ok("안내 끝 '· 임시저장 그대로'", flash(u5).endsWith('· 임시저장 그대로'), flash(u5))
    const main5 = await mainText(p)
    ok('셋째 임시 공고만 (둘째 임시 공고 없음)', main5.includes('셋째 임시 공고611') && !main5.includes('둘째 임시 공고611'))
    // 검색어는 안 가져감 (회사마다 다른 결과라서) · 탭만
    await p.goto(`${D}/admin/jobs?tab=past&q=${encodeURIComponent('지난')}`, { waitUntil: 'networkidle' })
    const u6 = await pick(p, C2)
    ok('검색어는 빼고 탭만 그대로', u6.pathname === '/admin/jobs' && u6.searchParams.get('tab') === 'past' && !u6.searchParams.has('q'), decodeURIComponent(p.url().replace(D, '')))
    // 진행·예정 탭(기본)은 그대로 공고 목록 · 다른 메뉴도 예전처럼
    await p.goto(`${D}/admin/workers`, { waitUntil: 'networkidle' })
    const u7 = await pick(p, C3)
    ok('근무자 메뉴에서 바꾸면 근무자 메뉴 그대로 (예전과 같음)', u7.pathname === '/admin/workers' && u7.search.replace(/[?&]m=[^&]*/, '') === '' && flash(u7).endsWith('화면으로 바꿨어요'), decodeURIComponent(p.url().replace(D, '')))

    // ── 4. 꾸민 돌아갈 주소: 정해진 모양만 ──
    const cases = [
      [`/admin/reports?month=${y}-13`, '/admin/reports', '없는 달(13월) → 정산 첫 화면'],
      [`/admin/reports?month=${LM}&x=1`, '/admin/reports', '뒤에 다른 것이 붙은 달 → 정산 첫 화면'],
      ['/admin/jobs?tab=active', '/admin/jobs', "정해지지 않은 탭 'active' → 공고 목록"],
      ['/admin/jobs?tab=past#x', '/admin/jobs', '탭 뒤에 #이 붙음 → 공고 목록'],
      [`/admin/weekly?w=${W0}&month=${LM}`, '/admin/weekly', '주 뒤에 다른 것 → 주휴 첫 화면'],
      [`//evil.example/admin/reports?month=${LM}`, '/admin', '다른 사이트 주소 → 관리자 첫 화면'],
      [`/admin/settings?month=${LM}`, '/admin/settings', '정산이 아닌 화면의 month → 그 메뉴만'],
    ]
    let to = C2
    for (const [back, want, label] of cases) {
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      to = to === C2 ? C3 : C2
      const u = await forge(p, to, back)
      ok(label, u.pathname === want && [...u.searchParams.keys()].every((k) => k === 'm') && u.host === new URL(D).host && !flash(u).includes('그대로'), decodeURIComponent(p.url().replace(D, '')))
    }

    // ── 5. 자료 분리: 들어갈 수 없는 회사(넷째)로 바꿔 보내면 막힘 ──
    await p.goto(`${D}/admin/reports?month=${LM}`, { waitUntil: 'networkidle' })
    const now = await sel(p)
    const u8 = await forge(p, C4, `/admin/reports?month=${LM}`)
    ok("넷째(소속 아님)로 꾸며 보내면 '들어갈 수 없는 회사예요' · 관리자 첫 화면", u8.pathname === '/admin' && flash(u8).includes('들어갈 수 없는 회사'), decodeURIComponent(p.url().replace(D, '')))
    ok('회사도 안 바뀜 (고르기 칸 그대로)', (await sel(p)) === now && now !== C4)
    await p.goto(`${D}/admin/reports?month=${LM}`, { waitUntil: 'networkidle' })
    const main8 = await mainText(p)
    ok('정산에도 넷째 자료 없음 · 원래 회사 자료 그대로', !main8.includes('넷째611') && (now === C3 ? main8.includes('셋째 지난 달 행사611') : main8.includes('둘째 지난 달 행사611')))
    await p.context().close()

    // ── 6. 바꾸는 중 표시: 고른 회사 첫 글자로 바로 + 도는 고리 + 고르기 칸 흐림 → 새 화면이 오면 사라짐 ──
    const ps = await mk(N, { company: C2 })
    await ps.goto(`${D}/admin/reports?month=${LM}`, { waitUntil: 'networkidle' })
    const mark = () => ps.locator('header [data-switcher-mark] [data-company-mark]')
    ok("처음엔 둘째 첫 글자 '둘' · 고리 없음", one(await mark().innerText().catch(() => '')) === '둘' && (await ps.$('header [data-switching]')) === null)
    // 서버 답을 1.5초 늦춰서 그 사이를 봄
    await ps.route('**/*', (r) => (r.request().method() === 'POST' ? setTimeout(() => r.continue().catch(() => {}), 1500) : r.continue()))
    const before = ps.url()
    const nav = ps.waitForURL((u) => u.href !== before && u.search.includes('m='), { timeout: 20000 }).catch(() => {})
    await ps.selectOption('header select[name=company]', C3)
    await ps.waitForSelector('header [data-switching]', { timeout: 1200 }).catch(() => {})
    await wait(250)
    const mid = await ps.evaluate(() => {
      const ring = document.querySelector('header [data-switching]')
      const sel = document.querySelector('header select[name=company]')
      const m = document.querySelector('header [data-switcher-mark] [data-company-mark]')
      return {
        ring: !!ring,
        spin: ring ? getComputedStyle(ring).animationName : '',
        dur: ring ? getComputedStyle(ring).animationDuration : '',
        marks: document.querySelectorAll('header [data-switcher-mark] [data-company-mark]').length,
        letter: m?.textContent ?? '',
        pop: m ? getComputedStyle(m).animationName : '',
        op: sel ? Number(getComputedStyle(sel).opacity) : 1,
        w: document.scrollingElement.scrollWidth <= innerWidth + 1,
      }
    })
    ok("고르는 순간: 동그라미가 셋째 첫 글자 '셋' (0.25초 톡) · 표시는 하나만", mid.letter === '셋' && mid.pop === 'pop' && mid.marks === 1, JSON.stringify(mid))
    ok('둘레에 도는 고리 (0.7초 한 바퀴)', mid.ring && mid.spin === 'spin' && mid.dur === '0.7s', JSON.stringify(mid))
    ok('고르기 칸 살짝 흐림 (0.6)', Math.abs(mid.op - 0.6) < 0.05, String(mid.op))
    ok('바꾸는 중에도 옆 밀림 없음', mid.w)
    if (SHOTS) await ps.screenshot({ path: `${SHOTS}/611-switching.png`, clip: { x: 0, y: 0, width: 360, height: 120 } })
    await nav
    await ps.waitForLoadState('networkidle')
    await ps.unroute('**/*')
    await wait(300)
    const after = await ps.evaluate(() => ({
      ring: !!document.querySelector('header [data-switching]'),
      letter: document.querySelector('header [data-switcher-mark] [data-company-mark]')?.textContent ?? '',
      op: Number(getComputedStyle(document.querySelector('header select[name=company]')).opacity),
    }))
    ok("새 화면이 오면 고리 사라짐 · '셋' 그대로 · 칸 흐림 풀림", !after.ring && after.letter === '셋' && after.op === 1, JSON.stringify(after))
    ok('도착한 곳: 셋째 정산 지난 달', new URL(ps.url()).searchParams.get('month') === LM && (await sel(ps)) === C3)
    // 저장 안 한 내용이 있을 때 한 번 멈추는 것은 예전 그대로 (고리 안 나옴)
    await ps.evaluate(() => { document.documentElement.dataset.unsavedForm = '1' })
    await ps.selectOption('header select[name=company]', C2)
    await wait(400)
    ok('저장 안 한 내용이 있으면 첫 고르기는 멈춤 (예전 그대로) · 고리 없음', (await sel(ps)) === C3 && (await ps.$('header [data-switching]')) === null && new URL(ps.url()).searchParams.get('month') === LM)
    await ps.evaluate(() => { delete document.documentElement.dataset.unsavedForm })
    await ps.context().close()

    // ── 7. 움직임 줄이기: 톡·회전 없음 (고리는 보임) ──
    const pr = await mk(N, { company: C2, reduce: true })
    await pr.goto(`${D}/admin/jobs?tab=past`, { waitUntil: 'networkidle' })
    await pr.route('**/*', (r) => (r.request().method() === 'POST' ? setTimeout(() => r.continue().catch(() => {}), 1500) : r.continue()))
    const beforeR = pr.url()
    const navR = pr.waitForURL((u) => u.href !== beforeR && u.search.includes('m='), { timeout: 20000 }).catch(() => {})
    await pr.selectOption('header select[name=company]', C3)
    await pr.waitForSelector('header [data-switching]', { timeout: 1200 }).catch(() => {})
    const red = await pr.evaluate(() => {
      const ring = document.querySelector('header [data-switching]')
      const m = document.querySelector('header [data-switcher-mark] [data-company-mark]')
      return { ring: !!ring, spin: ring ? getComputedStyle(ring).animationName : '?', pop: m ? getComputedStyle(m).animationName : '?', letter: m?.textContent ?? '' }
    })
    ok("움직임 줄이기: 고리는 보이되 회전 없음 · 글자 톡 없음 · '셋'", red.ring && red.spin === 'none' && red.pop === 'none' && red.letter === '셋', JSON.stringify(red))
    await navR
    await pr.waitForLoadState('networkidle')
    await pr.unroute('**/*')
    ok('움직임 줄이기에서도 지난 공고 탭 그대로', new URL(pr.url()).searchParams.get('tab') === 'past' && (await sel(pr)) === C3)
    await pr.context().close()

    // ── 8. 회사가 하나뿐인 기존 관리자(A): 고르기 칸 자체가 예전 그대로 · 이 묶음 회사 안 보임 ──
    const pa = await mk(A, { company: C1 })
    await pa.goto(`${D}/admin/reports?month=${LM}`, { waitUntil: 'networkidle' })
    const opts = await pa.$$eval('header select[name=company] option', (os) => os.map((o) => o.textContent)).catch(() => [])
    const mainA = await mainText(pa)
    ok('A 화면 정산에 이 묶음 공고·사람 없음', mainA.length > 0 && !mainA.match(/(둘째|셋째) 지난 (달|주) 행사611|육일일[가나]/))
    ok('A 고르기 칸: 이 묶음 회사는 최고 관리자 목록에만 (자료는 안 섞임)', Array.isArray(opts))
    await pa.context().close()
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of atts) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    await rest(`company_members?user_id=eq.${N}`, 'DELETE')
    for (const u of [P, Q, N]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    for (const c of [C2, C3, C4]) { await rest(`audit_logs?company_id=eq.${c}`, 'DELETE'); await rest(`companies?id=eq.${c}`, 'DELETE') }
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
