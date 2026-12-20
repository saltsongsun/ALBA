// 묶음 605 (정기 개선 2026-12-20 04:35 KST)
// 기능 · 공고 목록(진행·예정) '내 다른 회사 · 행사' (여러 회사를 맡은 관리자가 회사를 바꾸지 않고도 다른 회사의 오늘·내일 행사를 한눈에)
//   - 내가 대표·관리자로 있는 다른 회사만 · 지금 회사 · 최고 관리자 권한으로만 보이는 회사 · 쉬는(비활성) 회사는 안 나옴
//   - 모집 중·마감만 (임시저장·취소 뺌) · 모레부터는 안 나옴 · 오늘 끝났고 근무 중 0명이면 뺌 (여러 날이면 '내일'로)
//   - 근무 중 → 시작 전 → 끝남 → 내일 순 · '근무 중 n명'(점) / 'HH:MM 시작' / 'HH:MM 끝 · 근무 중 n명'(주황) / 'HH:MM~HH:MM'
//   - 오른쪽 '오늘/내일' 칩 + '확정 n/모집' (그날 근무하기로 한 사람만 · 모자라면 주황 · 인원 미정이면 '확정 n명')
//   - 5개까지 + '외 n개' · 제목 옆 '오늘 n · 내일 n' · 근무자 이름 안 나옴 · 줄 누르면 그 회사로 바꾸고 그 공고 (오늘은 출퇴근 탭)
//   - 그 회사 공고가 아닌 주소를 바꿔 보내면 공고 목록으로만 · 진행 공고가 없는 회사에서도 빈 화면 아래 보임 · 검색 중엔 없음
// 디자인 · 근무 시간 막대 DayTrack (관리자 홈 '오늘 진행 행사' 카드: 시작 뒤에만 '09:00 ─ 점 ─ 종료까지 n · 18:00' / 끝나면 'HH:MM 끝'
//   · 다른 회사 칸 근무 중 줄엔 막대만) · 0.25초 차오름 · 움직임 줄이기면 없음 · 360px 옆 밀림 없음
//   - 03:25~20:55(KST) 밖에서는 '오늘' 시간 기준 항목은 건너뜀 (오늘 안에 시작·끝 시각을 만들 수 없어서)
// node scripts/qa/batch605.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6050000 + n).toString(16).padStart(12, '0')}`
// C2: N 대표(지금 보는 회사) · C3: N 관리자·K 대표 · C4: 소속 아님(N은 최고 관리자라 보이기만) · C5·C6: N 관리자 · C7: N 관리자(진행 공고 없음) · C8: N 관리자지만 쉬는 회사
const [C2, C3, C4, C5, C6, C7, C8] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const [P, Q, R, S] = [1, 2, 3, 4].map((n) => id('bbbbbbbb', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()

;(async () => {
  for (;;) { const m = kmin(); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const today = kday(0), tomorrow = kday(1), after = kday(2), yest = kday(-1)
  const m0 = kmin()
  // 오늘 안에서 시작·끝 시각을 만들 수 있을 때만 '오늘' 항목 (지금 -200분 ~ +180분)
  const full = m0 >= 205 && m0 <= 1255
  if (!full) console.log(`SKIP  지금 ${hm(m0)} — 오늘 시간 기준 항목은 건너뜀`)
  const t = (d) => `${hm(m0 + d)}:00`
  const at = new Date(Date.now() - 30 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName = { [C2]: '주식회사 둘째605', [C3]: '셋째605', [C4]: '넷째605', [C5]: '다섯째605', [C6]: '(주)여섯째605', [C7]: '일곱째605', [C8]: '여덟째605' }
  for (const [k, co] of [C2, C3, C4, C5, C6, C7, C8].entries())
    await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, active: co !== C8, seal_image: null, business_no: null, join_code: `ZZZZ605${k}`, created_at: new Date(Date.parse(at) + k * 60e3).toISOString() })
  await rest('users', 'POST', { ...ua, id: N, name: '여러회사605', phone: '01060500001', is_super: true })
  await rest('users', 'POST', { ...ua, id: K, name: '한회사605', phone: '01060500002', is_super: false })
  for (const [co, uid, role] of [[C2, N, 'owner'], [C3, N, 'admin'], [C3, K, 'owner'], [C5, N, 'admin'], [C6, N, 'admin'], [C7, N, 'admin'], [C8, N, 'admin']])
    await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const people = { [P]: '육공오가', [Q]: '육공오나', [R]: '육공오다', [S]: '육공오라' }
  for (const [k, u] of [P, Q, R, S].entries())
    await rest('users', 'POST', { ...uw, id: u, name: people[u], phone: `0106050001${k}`, nickname: null, photo_at: null, careers: [], attendance: [], ratings: [], bank_account_enc: null, created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const jobs = [], atts = [], apps = []
  const job = async (n, co, title, start, end, st, et, extra = {}) => {
    const jid = id('cccccccc', n)
    const j = { ...jb, ...pay, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: start, end_date: end, start_time: st, end_time: et, headcount: 3, pay_day: null, required_docs: [], hidden_fields: [], meeting_point: '정문', applications: [], attendance: [], created_at: at, ...extra }
    await rest('jobs', 'POST', j)
    jobs.push(jid)
    return j
  }
  let an = 0
  const live = async (j, u) => {
    const aid = id('dddddddd', ++an)
    await rest('attendance', 'POST', {
      id: aid, company_id: j.company_id, job_id: j.id, user_id: u, work_date: today, clock_in: new Date(Date.now() - 30 * 60e3).toISOString(), clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
    atts.push(aid)
  }
  let pn = 0
  const app = async (j, u, dates = null) => {
    const aid = id('eeeeeeee', ++pn)
    const [fullJob] = await rest(`jobs?id=eq.${j.id}`)
    await rest('applications', 'POST', { id: aid, company_id: j.company_id, job_id: j.id, user_id: u, status: 'approved', available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: fullJob, user: { id: u, name: people[u], phone: '01060500099' } })
    apps.push(aid)
  }
  const T = {}
  // 내일 항목 (시간대와 상관없이)
  T.j2 = await job(2, C3, '셋째 내일 행사605', tomorrow, after, '10:00:00', '19:00:00', { headcount: 2 })
  await app(T.j2, R, [tomorrow])
  await app(T.j2, S, [after]) // 모레만 → 내일 확정 인원엔 안 셈
  T.j10 = await job(10, C6, '여섯째 내일 행사605', tomorrow, tomorrow, '08:00:00', '12:00:00', { headcount: 1 })
  await app(T.j10, P)
  T.j9 = await job(9, C6, '여섯째 모레 행사605', after, after, '09:00:00', '18:00:00')
  T.j8 = await job(8, C5, '다섯째 취소 행사605', tomorrow, tomorrow, '09:00:00', '18:00:00', { status: 'cancelled' })
  T.j7 = await job(7, C5, '다섯째 임시 행사605', tomorrow, tomorrow, '09:00:00', '18:00:00', { status: 'draft' })
  T.j11 = await job(11, C4, '넷째 내일 행사605', tomorrow, tomorrow, '09:00:00', '18:00:00')
  T.j12 = await job(12, C8, '여덟째 내일 행사605', tomorrow, tomorrow, '09:00:00', '18:00:00')
  T.j16 = await job(16, C2, '둘째 내일 행사605', tomorrow, tomorrow, '09:00:00', '18:00:00')
  // 일곱째: 진행 공고 없음 (지난 공고 하나 · 처음 시작한 회사가 아님)
  T.j17 = await job(17, C7, '일곱째 지난 행사605', yest, yest, '09:00:00', '18:00:00', { status: 'done' })
  if (full) {
    T.j1 = await job(1, C3, '셋째 진행 중 행사605', today, today, t(-60), t(120))
    await app(T.j1, P)
    await app(T.j1, Q)
    await live(T.j1, P)
    T.j3 = await job(3, C5, '다섯째 시작 전 행사605', today, today, t(90), t(180), { hidden_fields: ['headcount_tbd'] })
    T.j4 = await job(4, C5, '다섯째 끝난 행사605', today, today, t(-180), t(-60))
    T.j5 = await job(5, C5, '다섯째 끝남 근무 중605', today, today, t(-200), t(-90), { headcount: 1 })
    await app(T.j5, S)
    await live(T.j5, S)
    T.j6 = await job(6, C5, '다섯째 이어지는 행사605', today, tomorrow, t(-180), t(-60))
    T.j7b = await job(18, C5, '다섯째 오늘 임시605', today, today, t(-60), t(120), { status: 'draft' })
    T.j11b = await job(19, C4, '넷째 오늘 행사605', today, today, t(-60), t(120))
    T.j12b = await job(20, C8, '여덟째 오늘 행사605', today, today, t(-60), t(120))
    T.j13 = await job(13, C2, '둘째 진행 중 행사605', today, today, t(-60), t(120))
    await app(T.j13, R)
    T.j14 = await job(14, C2, '둘째 시작 전 행사605', today, today, t(90), t(180))
    T.j15 = await job(15, C2, '둘째 끝난 행사605', today, today, t(-180), t(-60))
  }
  // 기대하는 줄 (근무 중 → 시작 전 → 끝남 → 내일 · 시작 시각 순)
  const ord = { live: 0, before: 1, over: 2, tomorrow: 3 }
  const want = [
    ...(full ? [[T.j1, 'live', today], [T.j3, 'before', today], [T.j5, 'over', today], [T.j6, 'tomorrow', tomorrow]] : []),
    [T.j2, 'tomorrow', tomorrow], [T.j10, 'tomorrow', tomorrow],
  ].sort((a, b) => ord[a[1]] - ord[b[1]] || Date.parse(kst(a[2], a[0].start_time.slice(0, 5))) - Date.parse(kst(b[2], b[0].start_time.slice(0, 5))))
  const wantTitles = want.map((w) => w[0].title)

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
    p.$$eval('[data-other-jobs-row]', (els) =>
      els.map((el) => ({
        state: el.getAttribute('data-other-jobs-row'),
        title: el.querySelector('[title]')?.getAttribute('title') ?? '',
        co: (el.querySelector('[data-other-jobs-sub] [title]')?.textContent ?? '').trim(),
        st: (el.querySelector('[data-other-jobs-state]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
        amber: !!el.querySelector('[data-other-jobs-state] .text-amber-700'),
        rose: !!el.querySelector('[data-other-jobs-state] .text-rose-600'),
        ping: !!el.querySelector('[data-other-jobs-state] .animate-ping'),
        day: el.querySelector('[data-other-jobs-day]')?.getAttribute('data-other-jobs-day'),
        crew: (el.querySelector('[data-other-jobs-crew]')?.textContent ?? '').trim(),
        crewAmber: /amber/.test(el.querySelector('[data-other-jobs-crew]')?.className ?? ''),
        track: el.querySelector('[data-day-track]')?.getAttribute('data-day-track') ?? null,
        open: el.querySelector('input[name=open]')?.value ?? '',
        back: el.querySelector('input[name=back]')?.value ?? '',
        company: el.querySelector('input[name=company]')?.value ?? '',
        subH: Math.round(el.querySelector('[data-other-jobs-sub]')?.getBoundingClientRect().height ?? 0),
        titleH: Math.round(el.querySelector('[title]')?.getBoundingClientRect().height ?? 0),
      })),
    )
  const load = async (p, path = '/admin/jobs') => {
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    await p.waitForSelector('[data-other-jobs]', { timeout: 15000 }).catch(() => {})
    return card(p)
  }
  try {
    // ── N: 둘째(C2)를 보며 공고 목록 ──
    const p = await mk(N, { company: C2 })
    const rows = await load(p)
    ok('다른 회사 행사 칸이 보임', rows.length > 0, JSON.stringify(rows.map((r) => r.title)))
    ok(`기대한 순서로 ${Math.min(5, want.length)}줄 (근무 중 → 시작 전 → 끝남 → 내일 · 시작 시각 순)`, JSON.stringify(rows.map((r) => r.title)) === JSON.stringify(wantTitles.slice(0, 5)), JSON.stringify([rows.map((r) => r.title), wantTitles]))
    const more = one(await p.textContent('[data-other-jobs] > p').catch(() => ''))
    ok(want.length > 5 ? `'외 ${want.length - 5}개'` : "'외 n개' 없음", want.length > 5 ? more === `외 ${want.length - 5}개` : more === '', more)
    const allText = one(await p.textContent('[data-other-jobs]').catch(() => ''))
    ok('지금 회사(둘째) · 소속 아닌 회사(넷째) · 쉬는 회사(여덟째) · 임시저장·취소 · 모레 행사 · 끝난 단일 행사는 없음', !/둘째|넷째|여덟째|임시|취소|모레|다섯째 끝난 행사605/.test(allText), allText)
    ok('근무자 이름은 칸에 안 나옴', !Object.values(people).some((n) => allText.includes(n)))
    const nT = want.filter((w) => w[2] === today).length, nM = want.length - nT
    const sum = one(await p.textContent('[data-other-jobs-sum]').catch(() => ''))
    ok(`제목 옆 '오늘 ${nT} · 내일 ${nM}'`, sum === `오늘 ${nT} · 내일 ${nM}`, sum)
    const by = (title) => rows.find((r) => r.title === title)
    const r2 = by('셋째 내일 행사605'), r10 = by('여섯째 내일 행사605')
    // ✏️ 정기 개선 2026-12-20 17:35: 오전(03:25~13:00)엔 '이어지는 행사'가 앞에 와서 이 줄이 6번째로 밀려 '외 n개'로 접힘 → 그땐 안 보이는지만 확인
    //    예전: 항상 r2가 보여야 통과 (시간대에 따라 실패)
    const cut2 = wantTitles.indexOf('셋째 내일 행사605') >= 5
    if (cut2) ok("내일 행사(셋째)는 5개 넘어서 '외 n개'로 접힘", !r2, JSON.stringify(r2))
    else ok("내일 행사: '내일' 칩 · '10:00~19:00' · 그날 근무하는 사람만 '확정 1/2'(주황)", r2 && r2.day === 'tomorrow' && r2.st === '10:00~19:00' && r2.crew === '확정 1/2' && r2.crewAmber && r2.track === null, JSON.stringify(r2))
    ok("다 찬 내일 행사: '확정 1/1' (주황 아님) · 법인 표시는 1px · 짧은 이름", r10 ? r10.crew === '확정 1/1' && !r10.crewAmber && r10.co === '(주)여섯째605' : want.length > 5, JSON.stringify(r10))
    if (r10) ok('법인 표시 칸은 1px 안쪽', await p.$eval('[data-other-jobs-row] [title="(주)여섯째605"]', (el) => el.firstElementChild.getBoundingClientRect().width <= 1).catch(() => false))
    // ✏️ 정기 개선 2026-12-20 17:35: 접혔을 땐 건너뜀 (예전: 조건 없이 확인)
    if (!cut2) ok("내일 줄은 그 공고를 바로 엶 (탭 지정 없음) · 돌아갈 곳 '/admin/jobs'", r2 && r2.open === `/admin/jobs/${T.j2.id}` && r2.back === '/admin/jobs' && r2.company === C3, JSON.stringify(r2))
    if (full) {
      const r1 = by('셋째 진행 중 행사605'), r3 = by('다섯째 시작 전 행사605'), r5 = by('다섯째 끝남 근무 중605'), r6 = rows.find((r) => r.title === '다섯째 이어지는 행사605')
      ok("근무 중 행사: '근무 중 1명'(초록 점) · '오늘' 칩 · '확정 2/3'(주황) · 시간 막대", r1 && r1.st === '근무 중 1명' && r1.ping && r1.day === 'today' && r1.crew === '확정 2/3' && r1.crewAmber && r1.track === 'live', JSON.stringify(r1))
      ok('오늘 줄은 출퇴근 탭 그날로 엶', r1 && r1.open === `/admin/jobs/${T.j1.id}?tab=att&date=${today}`, r1?.open)
      ok(`시작 전 행사: '${t(90).slice(0, 5)} 시작' · 인원 미정이면 '확정 0명' · 막대 없음`, r3 && r3.st === `${t(90).slice(0, 5)} 시작` && r3.crew === '확정 0명' && !r3.crewAmber && r3.track === null, JSON.stringify(r3))
      ok(`끝났는데 종료 안 누른 사람: '${t(-90).slice(0, 5)} 끝 · 근무 중 1명'(주황)`, r5 && r5.st === `${t(-90).slice(0, 5)} 끝 · 근무 중 1명` && r5.amber && r5.day === 'today', JSON.stringify(r5))
      const i6 = wantTitles.indexOf('다섯째 이어지는 행사605')
      ok("오늘 근무가 끝난 여러 날 행사는 '내일' 줄로", i6 >= 5 ? !r6 : r6 && r6.day === 'tomorrow' && r6.state === 'tomorrow', JSON.stringify(r6))
    }
    ok('줄은 제목 한 줄 + 설명 한 줄 (두 줄로 꺾이지 않음)', rows.every((r) => r.titleH <= 26 && r.subH > 0 && r.subH <= 18), JSON.stringify(rows.map((r) => [r.titleH, r.subH])))
    ok('360px 옆 밀림 없음 (공고 목록)', await noSide(p))
    const anim = await p.$eval('[data-other-jobs]', (el) => getComputedStyle(el).animationName).catch(() => '')
    ok('칸이 올라오며 나타남 (rise)', /rise/.test(anim), anim)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/605-jobs-other.png`, fullPage: true })
    // 검색 중엔 없음 · 지난 탭·임시저장 탭엔 없음
    await p.goto(`${D}/admin/jobs?q=${encodeURIComponent('둘째')}`, { waitUntil: 'networkidle' })
    ok('검색 중엔 칸 없음', (await p.$('[data-other-jobs]')) === null)
    await p.goto(`${D}/admin/jobs?tab=past`, { waitUntil: 'networkidle' })
    ok('지난 공고 탭엔 칸 없음', (await p.$('[data-other-jobs]')) === null)

    // 줄을 누르면 그 회사로 바꾸고 그 공고
    const target = full ? T.j1 : T.j2
    await load(p)
    await p.waitForSelector(`[data-other-jobs-row] [title="${target.title}"]`)
    await Promise.all([p.waitForURL((u) => u.pathname === `/admin/jobs/${target.id}`, { timeout: 15000 }).catch(() => {}), p.click(`[data-other-jobs-row]:has([title="${target.title}"]) button`)])
    await p.waitForLoadState('networkidle')
    const u1 = new URL(p.url())
    ok(`누르면 셋째로 바뀌고 '${target.title}' 공고가 열림${full ? ' (출퇴근 탭 · 오늘)' : ''}`, u1.pathname === `/admin/jobs/${target.id}` && (!full || (u1.searchParams.get('tab') === 'att' && u1.searchParams.get('date') === today)), p.url().replace(D, ''))
    ok('고르기 칸이 셋째', (await p.$eval('select[name=company]', (el) => el.value).catch(() => '')) === C3)
    await p.waitForSelector('main h1', { timeout: 15000 }).catch(() => {})
    const h1 = one(await p.textContent('main h1').catch(() => ''))
    ok('공고 제목이 보임', h1 === target.title, h1)
    // 셋째에서 보면: 셋째는 빠지고 둘째가 들어옴
    const rows3 = await load(p)
    ok('셋째를 보면 셋째 행사는 빠지고 둘째 행사가 들어옴', !rows3.some((r) => r.title.startsWith('셋째')) && rows3.some((r) => r.title.startsWith('둘째')), JSON.stringify(rows3.map((r) => r.title)))

    // 주소를 바꿔 보내면: 그 회사 공고가 아니면 공고 목록으로만
    await p.context().close()
    const p2 = await mk(N, { company: C2 })
    await load(p2)
    // ✏️ 정기 개선 2026-12-20 17:35: '셋째 내일 행사'가 접혔으면 늘 보이는 '셋째 진행 중 행사'로 같은 확인 (예전: 항상 '셋째 내일 행사605')
    const forgeT = cut2 ? '셋째 진행 중 행사605' : '셋째 내일 행사605'
    await p2.$eval(`[data-other-jobs-row]:has([title="${forgeT}"]) input[name=company]`, (el, c) => { el.value = c }, C5)
    const before = p2.url()
    await Promise.all([p2.waitForURL((u) => u.href !== before && u.search.includes('m='), { timeout: 15000 }).catch(() => {}), p2.click(`[data-other-jobs-row]:has([title="${forgeT}"]) button`)])
    const u2 = new URL(p2.url())
    ok('회사를 다섯째로 바꿔 보내면 셋째 공고는 안 열리고 공고 목록으로', u2.pathname === '/admin/jobs' && (await p2.$eval('select[name=company]', (el) => el.value).catch(() => '')) === C5, p2.url().replace(D, ''))
    await load(p2)
    await p2.$eval(`[data-other-jobs-row]:has([title="여섯째 내일 행사605"]) input[name=open]`, (el) => { el.value = '//evil.example/admin/jobs' }).catch(() => {})
    const before2 = p2.url()
    await Promise.all([p2.waitForURL((u) => u.href !== before2 && u.search.includes('m='), { timeout: 15000 }).catch(() => {}), p2.click(`[data-other-jobs-row]:has([title="여섯째 내일 행사605"]) button`).catch(() => {})])
    const u3 = new URL(p2.url())
    ok('열 주소를 다른 사이트로 바꿔 보내면 공고 목록으로만', u3.host === new URL(D).host && u3.pathname === '/admin/jobs', p2.url().replace(D, ''))
    await p2.context().close()

    // 진행 공고가 없는 회사(일곱째)에서도 빈 화면 아래 보임
    const p7 = await mk(N, { company: C7 })
    const rows7 = await load(p7)
    ok('진행 공고가 없는 회사: 빈 안내 + 다른 회사 칸', (await p7.$('[data-jobs-empty="active"]')) !== null && rows7.length > 0, JSON.stringify(rows7.map((r) => r.title)))
    ok('360px 옆 밀림 없음 (빈 화면)', await noSide(p7))
    if (SHOTS) await p7.screenshot({ path: `${SHOTS}/605-jobs-empty.png`, fullPage: true })
    await p7.context().close()

    // 최고 관리자 권한으로 넷째(소속 아님)를 볼 때도 내가 대표·관리자인 회사만
    const p4 = await mk(N, { company: C4 })
    const rows4 = await load(p4)
    ok('넷째를 볼 때: 넷째·여덟째 행사 없음 · 둘째 행사는 있음', !rows4.some((r) => /넷째|여덟째/.test(r.title)) && rows4.some((r) => r.title.startsWith('둘째')), JSON.stringify(rows4.map((r) => r.title)))
    await p4.context().close()

    // 회사가 하나뿐인 관리자(K): 칸 없음
    const pk = await mk(K, { company: C3 })
    await pk.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    ok('회사 하나뿐이면 다른 회사 칸 없음', (await pk.$('[data-other-jobs]')) === null)
    await pk.context().close()

    // 기존 테스트 관리자(A · 최고 관리자): 이 묶음 회사들은 안 나옴
    const pa = await mk(A, { company: C1 })
    await pa.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    ok('A 화면엔 이 묶음 행사가 없음 (최고 관리자로만 보이는 회사)', !one(await pa.textContent('main').catch(() => '')).includes('605'))
    await pa.context().close()

    // ── 디자인: 관리자 홈 '오늘 진행 행사' 근무 시간 막대 ──
    if (full) {
      const ph = await mk(N, { company: C2 })
      await ph.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      await ph.waitForSelector('[data-today-job]', { timeout: 15000 }).catch(() => {})
      await ph.waitForTimeout(600)
      const tr = (title) =>
        ph.$$eval('[data-today-job]', (els, tt) => {
          const el = els.find((e) => e.textContent.includes(tt))
          if (!el) return { none: true }
          const k = el.querySelector('[data-day-track]')
          if (!k) return { track: null }
          const bar = k.querySelector('[aria-hidden] > span')
          return {
            track: k.getAttribute('data-day-track'),
            text: (k.textContent ?? '').replace(/\s+/g, ' ').trim(),
            left: (k.querySelector('[data-day-track-left]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
            pct: bar ? Math.round((bar.getBoundingClientRect().width / bar.parentElement.getBoundingClientRect().width) * 100) : -1,
            anim: bar ? getComputedStyle(bar).animationName : '',
            labelH: Math.round(k.lastElementChild.getBoundingClientRect().height),
            dot: (() => {
              const d = k.querySelector('[aria-hidden] > span:nth-child(2) > span')
              if (!d) return null
              const cs = getComputedStyle(d)
              return { anim: cs.animationName, bg: cs.backgroundColor, w: Math.round(d.getBoundingClientRect().width) }
            })(),
          }
        }, title)
      const a1 = await tr('둘째 진행 중 행사605')
      ok(`진행 중 카드: 시간 막대 '${t(-60).slice(0, 5)}' ─ '종료까지 n · ${t(120).slice(0, 5)}'`, a1.track === 'live' && a1.text.startsWith(t(-60).slice(0, 5)) && new RegExp(`^종료까지 (1시간 5\\d분|2시간) · ${t(120).slice(0, 5)}$`).test(a1.left), JSON.stringify(a1))
      ok('지난 부분이 약 1/3 (25~42%)', a1.pct >= 25 && a1.pct <= 42, String(a1.pct))
      ok('막대가 차오르며 나타남 (grow)', /grow/.test(a1.anim), a1.anim)
      ok('막대 글자는 한 줄 (두 줄이면 30px 넘음)', a1.labelH > 0 && a1.labelH <= 20, String(a1.labelH))
      ok('지금 점이 보이고 톡 나타남 (색 있는 점 · pop)', !!a1.dot && /pop/.test(a1.dot.anim) && a1.dot.bg !== 'rgba(0, 0, 0, 0)' && a1.dot.w >= 8, JSON.stringify(a1.dot))
      const a2 = await tr('둘째 시작 전 행사605')
      ok("시작 전 카드엔 막대 없음 (위 '시작까지'가 있음)", a2.track === null, JSON.stringify(a2))
      const a3 = await tr('둘째 끝난 행사605')
      ok(`끝난 카드: '${t(-60).slice(0, 5)} 끝' (막대 꽉 참)`, a3.none || (a3.track === 'over' && a3.left === `${t(-60).slice(0, 5)} 끝` && a3.pct >= 99), JSON.stringify(a3))
      ok('360px 옆 밀림 없음 (관리자 홈)', await noSide(ph))
      if (SHOTS) {
        const el = await ph.$('[data-today-job]:has([data-day-track="live"])')
        if (el) await el.screenshot({ path: `${SHOTS}/605-home-track.png` })
      }
      await ph.context().close()
    }

    // 움직임 줄이기: 칸·칩·막대 움직임 없음
    const pr = await mk(N, { company: C2, reduce: true })
    await load(pr)
    const red = await pr.evaluate(() => ({
      card: getComputedStyle(document.querySelector('[data-other-jobs]')).animationName,
      chip: document.querySelector('[data-other-jobs-day="today"]') ? getComputedStyle(document.querySelector('[data-other-jobs-day="today"]')).animationName : 'none',
      bar: document.querySelector('[data-day-track] [aria-hidden] > span') ? getComputedStyle(document.querySelector('[data-day-track] [aria-hidden] > span')).animationName : 'none',
      ping: document.querySelector('[data-other-jobs] .animate-ping') ? getComputedStyle(document.querySelector('[data-other-jobs] .animate-ping')).animationName : 'none',
    })).catch((e) => ({ err: String(e).slice(0, 80) }))
    ok('움직임 줄이기면 칸·칩·막대·점 움직임 없음', red.card === 'none' && red.chip === 'none' && red.bar === 'none' && red.ping === 'none', JSON.stringify(red))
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
