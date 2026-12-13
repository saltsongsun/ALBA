// ✏️ 새 파일 · 묶음 562 (정기 개선 2026-12-14 04:35)
// ① 관리자 홈 '이날만 인원이 모자라요' — 여러 날 행사에서 확정 인원은 다 찼지만 그날 근무하는 사람이 모자란 날 (근무일을 뺀 사람 · 아파서 그날만 쉼 포함)
//    · 공고마다 가장 이른 모자란 날 한 줄 ('내일' · '1명 부족' · 그날 칸 막대 · '✓ 그날 대기로 채워요' · '외 n일') · 누르면 지원자 탭 그날만 (&day=)
//    · 다 찬 공고 · 모레 뒤에만 빈 공고 · 지난 날만 빈 공고 · 인원 미정 공고는 안 보임 · 전체로 모자란 공고는 위 '인원이 모자라요'에만 (두 번 안 나옴)
//    · 회사 간 자료 분리: 다른 회사 공고는 안 보임 (그 회사 홈에서만)
// ② 다른 회사 칩 '쉼 n' — 그 회사 오늘 행사에서 아파서·다쳐서·개인 사정으로 쉬거나 먼저 귀가한 사람 (같은 사람은 한 번)
//    · 다른 회사(내가 속하지 않은 곳) 활동 기록이 그 공고 id를 적어도 안 셈 · 어제 쉰 사람 · 다시 출근한 사람은 안 셈
//    · '쉼'이 보이면 같은 뜻인 '오늘 행사'는 줄임 · 다 없어지면 칩에서 '쉼'이 빠지고 '오늘 행사'가 다시 보임
// ③ 카드 톡 0.25초 · 날 표시 0.15초 뒤 톡 · 칩 톡 0.25초 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch562.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5620000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3), N = id('aaaaaaaa', 1)
const U = (n) => id('bbbbbbbb', n)
const JD = (n) => id('cccccccc', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kMin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`

;(async () => {
  // 자정 근처면 '어제·오늘·내일'이 바뀌어 기록이 엇갈림 → 잠깐 기다림 (공고는 23:55에 끝남)
  while (kMin() < 20 || kMin() > 23 * 60 + 40) await new Promise((r) => setTimeout(r, 30000))
  const Y = kday(-1), T = kday(0), T1 = kday(1), T2 = kday(2), T3 = kday(3), T4 = kday(4), T5 = kday(5)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [], users = [], apps = [], atts = []

  // ── 준비: 보통 관리자 N (C1·C2에 속함 · C3에는 안 속함) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째562', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사562', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자562', phone: '01056200001', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })

  // 가짜 DB는 지원을 함께 읽어 오지 않아서 공고에 applications(status, available_dates)를 넣어 둠 (실제 DB에선 applications(…)로 읽힘)
  const ap = (status, days = null) => ({ status, available_dates: days })
  const job = async (n, title, { co = C1, coName = '주식회사 테스트', start, end, headcount = 2, status = 'open', list = [], hidden = [] }) => {
    const jid = JD(n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName }, title, created_by: co === C1 ? A : N, status, start_date: start, end_date: end, start_time: '00:10:00', end_time: '23:55:00', headcount, hidden_fields: hidden, pay_day: null, required_docs: [], applications: list, attendance: [], created_at: at })
    jobs.push(jid)
    const [row] = await rest(`jobs?id=eq.${jid}`)
    return row
  }
  // C1 (지금 보는 회사)
  const J1 = await job(1, '사흘 하루빔562', { start: T, end: T2, list: [ap('approved'), ap('approved', [T, T2]), ap('applied', [T1])] }) // 내일만 1/2 · 그날 대기 1 → '✓ 그날 대기로 채워요'
  await job(2, '사흘 다참562', { start: T, end: T2, headcount: 3, list: [ap('approved'), ap('approved'), ap('approved')] }) // 다 참 → 안 보임
  const J3 = await job(3, '사흘 모자람562', { start: T, end: T2, headcount: 3, list: [ap('approved'), ap('approved')] }) // 전체로 모자람 → 위 카드에만
  await job(4, '먼날 빔562', { start: T, end: T5, list: [ap('approved'), ap('approved', [T, T1, T2, T4, T5])] }) // 모레 뒤(T3)에만 빔 → 안 보임
  const J5 = await job(5, '이틀 빔 마감562', { start: T1, end: T3, status: 'closed', list: [ap('approved'), ap('approved', [T3])] }) // 내일·모레 빔 · 대기 없음 · 마감 → '외 1일' · '예전 근무자에게 알리기' · '모집 다시 열기'
  const J6 = await job(6, '어제부터562', { start: Y, end: T1, list: [ap('approved'), ap('approved', [Y, T1])] }) // 오늘 빔 (어제는 안 셈) → '오늘'
  await job(7, '지난날만 빔562', { start: Y, end: T1, list: [ap('approved'), ap('approved', [T, T1])] }) // 어제만 빔 → 안 보임
  await job(8, '인원미정562', { start: T, end: T2, headcount: 5, hidden: ['headcount_tbd'], list: [ap('approved', [T])] }) // 인원 미정 → 안 보임
  // C2 (내 다른 회사): 오늘 행사 + 이날만 빈 공고
  const JO1 = await job(11, '둘째 오늘562', { co: C2, coName: '주식회사 둘째562', start: T, end: T, headcount: 5, list: [ap('approved'), ap('approved'), ap('approved')] })
  const JO2 = await job(12, '둘째 사흘빔562', { co: C2, coName: '주식회사 둘째562', start: T, end: T2, list: [ap('approved'), ap('approved', [T, T2])] })
  // C3 (내가 속하지 않은 회사)
  const JX = await job(21, '남의 오늘562', { co: C3, coName: '남의회사562', start: T, end: T, headcount: 5, list: [ap('approved')] })

  // 사람 · 지원 (지원자 탭 · 쉼 이름을 위해 실제 지원 기록도 넣어 둠)
  const person = async (n, name, { jobRow, co, status = 'approved', days = null, att = null, sick = [] }) => {
    const uid = U(n)
    const phone = `010562000${String(n).padStart(2, '0')}`
    await rest('users', 'POST', { ...ub, id: uid, name, phone, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
    users.push(uid)
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jobRow.id, user_id: uid, company_id: co, status, available_dates: days, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: jobRow, user: { id: uid, name, phone, photo_at: null, member_type: 'worker' } })
    apps.push(aid)
    if (att) {
      const tid = id('dddddddd', n)
      await rest('attendance', 'POST', { id: tid, job_id: jobRow.id, user_id: uid, company_id: co, work_date: T, clock_in: ago(120), clock_out: att.out ? ago(att.out) : null, adj_in: null, adj_out: null, source: 'app', note: att.note ?? null, confirmed: false, paid: false, job: jobRow })
      atts.push(tid)
    }
    for (const [i, s] of sick.entries())
      await rest('audit_logs', 'POST', { id: 5620000 + n * 10 + i, actor_id: uid, action: 'attendance.sickday', target_user_id: uid, detail: `${s.job ?? jobRow.id} ${s.days.join(',')} ${s.reason}`, company_id: s.co ?? co, created_at: ago(s.min ?? 30) })
    return uid
  }
  await person(1, '하나562', { jobRow: J1, co: C1 })
  await person(2, '둘562', { jobRow: J1, co: C1, days: [T, T2], sick: [{ days: [T1], reason: '아파서', min: 15 }] }) // 내일 아파서 쉼 → 내일 빔
  await person(3, '대기셋562', { jobRow: J1, co: C1, status: 'applied', days: [T1] })
  // C2 오늘 행사: 쉼 1 (아파서) · 먼저 귀가 1 (다쳐서) · 어제 쉰 사람 · 쉰다 했다가 출근한 사람 · 보통 퇴근
  // 하루 행사에서 오늘을 빼면 남은 날이 없어 확정 취소 (실제 흐름과 같게 · 이름은 지원 기록으로 읽힘 · 미출근에 안 셈)
  await person(11, '둘째쉼562', { jobRow: JO1, co: C2, status: 'cancelled', sick: [{ days: [T], reason: '아파서', min: 10 }] })
  await person(12, '둘째귀가562', { jobRow: JO1, co: C2, att: { out: 20, note: '다쳐서 먼저 귀가 · 본인' } })
  await person(13, '둘째어제562', { jobRow: JO1, co: C2, att: { out: null }, sick: [{ days: [Y], reason: '아파서', min: 1500 }] }) // 어제 쉬고 오늘은 출근
  await person(14, '둘째왔음562', { jobRow: JO1, co: C2, att: { out: null }, sick: [{ days: [T], reason: '개인 사정으로', min: 40 }] })
  await person(15, '둘째보통562', { jobRow: JO1, co: C2, att: { out: 5, note: null } })
  // 내가 속하지 않은 회사(C3)가 C2 공고 id를 적은 활동 기록 → C2 '쉼'에 안 셈 · C3 칩도 없음
  await person(21, '남의쉼562', { jobRow: JX, co: C3, status: 'cancelled', sick: [{ days: [T], reason: '아파서', co: C3, min: 5 }, { job: JO1.id, days: [T], reason: '다쳐서', co: C3, min: 6 }] })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const card = (p) => p.locator('[data-day-short]')
  const row = (p, jid) => p.locator(`[data-day-short-job="${jid}"]`)
  const chip = (p) => p.locator('[data-other-companies] form').filter({ hasText: '둘째562' })

  try {
    // ── 1. C1 관리자 홈 ──
    const a = await mk(N, { company: C1 })
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await card(a).waitFor({ timeout: 15000 }).catch(() => {})
    ok("'이날만 인원이 모자라요' 카드", (await card(a).count()) === 1 && one(await card(a).locator('h2').innerText().catch(() => '')) === '이날만 인원이 모자라요')
    // J1: 내일만 1명 부족 · 그날 대기 1명
    const r1 = row(a, J1.id)
    ok('사흘 하루빔: 한 줄 · 날짜 = 내일', (await r1.count()) === 1 && (await r1.getAttribute('data-day-short-date').catch(() => '')) === T1)
    const gap1 = one(await r1.locator('[data-day-short-gap]').innerText().catch(() => ''))
    ok("'내일 1명 부족'", gap1 === '내일1명 부족' || gap1 === '내일 1명 부족', gap1)
    const cover1 = one(await r1.locator('[data-day-short-cover]').innerText().catch(() => ''))
    ok("'✓ 그날 대기로 채워요' (초록)", cover1 === '✓ 그날 대기로 채워요' && (await r1.locator('[data-day-short-cover="full"].text-emerald-700').count()) === 1, cover1)
    const bar1 = r1.locator('[data-day-short-bar] [data-slots]')
    const barAttrs = [await bar1.getAttribute('data-slots').catch(() => ''), await bar1.getAttribute('data-filled').catch(() => ''), await bar1.getAttribute('data-wait').catch(() => '')].join('/')
    ok('그날 칸 막대: 2칸 중 확정 1 · 대기 1', barAttrs === '2/1/1', barAttrs)
    const sub1 = one(await r1.locator('p').innerText().catch(() => ''))
    ok("'M/D 00:10 시작 · 이날 확정 1/2명 · 그날 대기 1명'", sub1.includes(`${md(T1)}`) && sub1.includes('00:10 시작 · 이날 확정 1/2명 · 그날 대기 1명') && !sub1.includes('외'), sub1)
    const go1 = r1.locator('[data-day-short-go]')
    ok("'그날 대기 1명 보기' → 지원자 탭 그날만", one(await go1.innerText().catch(() => '')) === '그날 대기 1명 보기' && (await go1.getAttribute('href')) === `/admin/jobs/${J1.id}?tab=apps&day=${T1}`, await go1.getAttribute('href').catch(() => ''))
    ok("모집 중이면 '모집 글 복사'", (await r1.locator('[data-day-short-copy] button').count()) === 1)
    // J5: 이틀 빔 마감 · 대기 없음
    const r5 = row(a, J5.id)
    const gap5 = one(await r5.locator('[data-day-short-gap]').innerText().catch(() => ''))
    ok("이틀 빔(마감): '내일 1명 부족' · '외 1일'", /^내일 ?1명 부족$/.test(gap5) && (await r5.locator('[data-day-short-more="1"]').count()) === 1, `${gap5} / ${one(await r5.locator('p').innerText().catch(() => ''))}`)
    const sub5 = one(await r5.locator('p').innerText().catch(() => ''))
    ok("대기 없으면 '그날 대기 0명'은 뺌 · '외 1일'은 한 덩어리", sub5.endsWith('이날 확정 1/2명 · 외 1일') && !sub5.includes('대기') && (await r5.locator('[data-day-short-more].whitespace-nowrap').count()) === 1, sub5)
    ok("대기 없으면 '예전 근무자에게 알리기' (그날 필터 없이) · 대기 문구 없음", one(await r5.locator('[data-day-short-go]').innerText().catch(() => '')) === '예전 근무자에게 알리기' && (await r5.locator('[data-day-short-go]').getAttribute('href')) === `/admin/jobs/${J5.id}?tab=apps` && (await r5.locator('[data-day-short-cover]').count()) === 0)
    ok("마감 공고: '모집 다시 열기' · 복사 없음", (await r5.getByRole('button', { name: '모집 다시 열기' }).count()) === 1 && (await r5.locator('[data-day-short-copy]').count()) === 0)
    // J6: 오늘 빔 (어제는 안 셈)
    const gap6 = one(await row(a, J6.id).locator('[data-day-short-gap]').innerText().catch(() => ''))
    ok("어제부터: '오늘 1명 부족' (지난 날은 안 셈)", /^오늘 ?1명 부족$/.test(gap6) && (await row(a, J6.id).getAttribute('data-day-short-date').catch(() => '')) === T, gap6)
    // 안 보이는 공고
    for (const [n, why] of [[2, '다 찬 공고'], [4, '모레 뒤에만 빈 공고'], [7, '지난 날만 빈 공고'], [8, '인원 미정 공고'], [12, '다른 회사(C2) 공고'], [21, '남의 회사 공고']])
      ok(`${why}는 안 보임`, (await row(a, JD(n)).count()) === 0)
    ok('전체로 모자란 공고는 위 카드에만 (두 번 안 나옴)', (await row(a, J3.id).count()) === 0 && (await a.locator('[data-shortage]').getByRole('link', { name: '사흘 모자람562' }).count()) >= 1)
    const cardAnim = await card(a).evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` })
    ok('카드 톡 0.25초', cardAnim === 'pop 0.25s', cardAnim)
    const whenAnim = await r1.locator('[data-day-short-when]').evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration} ${s.animationDelay}` })
    ok('날 표시 0.15초 뒤 톡 (0.25초)', whenAnim === 'pop 0.25s 0.15s', whenAnim)

    // ── 2. 다른 회사 칩 '쉼 2' ──
    const ch = chip(a)
    ok('다른 회사 칩: 둘째562', (await ch.count()) === 1)
    const sick = ch.locator('[data-other-sick]')
    const sickText = one(await sick.innerText().catch(() => ''))
    ok("'쉼 2' (쉼 1 · 먼저 귀가 1 · 어제 쉰 사람·출근한 사람·남의 회사 기록은 안 셈)", sickText === '쉼 2' && (await sick.getAttribute('data-other-sick')) === '2', sickText)
    ok('쉼 숫자 하늘색 · 길게 누르면 뜻', (await sick.locator('b.text-sky-700').count()) === 1 && /쉬거나 먼저 귀가한 사람 2명/.test((await sick.getAttribute('title')) ?? ''))
    ok("'쉼'이 보이면 같은 뜻인 '오늘 행사'는 줄임 · 쉰 사람은 미출근에 안 셈", (await ch.locator('[data-other-today]').count()) === 0 && (await ch.locator('[data-other-absent]').count()) === 0, one(await ch.innerText().catch(() => '')))
    ok("머리말 '다른 회사에 확인할 일'", one(await a.locator('[data-other-companies] > span').first().innerText().catch(() => '')).endsWith('다른 회사에 확인할 일'))
    ok('내가 속하지 않은 회사 칩은 없음', (await a.locator('[data-other-companies] form').filter({ hasText: '남의회사562' }).count()) === 0)
    const chipAnim = await sick.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` })
    ok('칩 톡 0.25초', chipAnim === 'pop 0.25s', chipAnim)
    ok('360px: 옆으로 밀리지 않음', await noSide(a))
    if (SHOTS) {
      await card(a).scrollIntoViewIfNeeded()
      await a.waitForTimeout(500)
      await card(a).screenshot({ path: `${SHOTS}/562-day-short.png` })
      await a.locator('[data-other-companies]').scrollIntoViewIfNeeded()
      await a.locator('[data-other-companies]').screenshot({ path: `${SHOTS}/562-other-sick.png` })
    }

    // ── 3. 그날 대기 보기 → 지원자 탭에서 그날 가능한 사람만 ──
    await Promise.all([a.waitForURL((u) => u.pathname === `/admin/jobs/${J1.id}` && u.searchParams.get('day') === T1, { timeout: 20000 }).catch(() => {}), go1.click()])
    await a.waitForLoadState('networkidle').catch(() => {})
    const banner = one(await a.getByText('에 근무할 수 있는 사람만 보는 중').first().innerText().catch(() => ''))
    ok("지원자 탭: '내일 근무할 수 있는 사람만 보는 중 · 대기 1명'", banner.includes(md(T1)) && banner.includes('대기 1명'), banner)
    ok('360px: 옆으로 밀리지 않음 (지원자 탭)', await noSide(a))
    await a.context().close()

    // ── 4. C2 관리자 홈: 그 회사 공고만 · C1 공고는 안 보임 ──
    const c = await mk(N, { company: C2 })
    await c.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await card(c).waitFor({ timeout: 15000 }).catch(() => {})
    ok('C2 홈: 둘째 사흘빔은 보임 (내일 1명 부족)', (await row(c, JO2.id).count()) === 1 && (await row(c, JO2.id).getAttribute('data-day-short-date').catch(() => '')) === T1)
    ok('C2 홈: C1 공고는 안 보임', (await row(c, J1.id).count()) === 0 && (await row(c, J5.id).count()) === 0 && (await row(c, J6.id).count()) === 0)
    await c.context().close()

    // ── 5. 바뀌면 숫자도 바뀜: 먼저 귀가 기록을 지우면 '쉼 1' · 쉼 기록도 지우면 '쉼' 없이 '오늘 행사' ──
    await rest(`attendance?id=eq.${id('dddddddd', 12)}`, 'PATCH', { note: null })
    const d = await mk(N, { company: C1 })
    await d.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    ok("먼저 귀가가 보통 퇴근이 되면 '쉼 1'", one(await chip(d).locator('[data-other-sick]').innerText().catch(() => '')) === '쉼 1')
    await rest(`audit_logs?id=eq.${5620000 + 11 * 10}`, 'DELETE')
    await d.reload({ waitUntil: 'networkidle' })
    ok("쉼이 없어지면 칩에서 '쉼'이 빠지고 '오늘 행사'가 다시 보임", (await chip(d).locator('[data-other-sick]').count()) === 0 && (await chip(d).locator('[data-other-today]').count()) === 1, one(await chip(d).innerText().catch(() => '')))
    await d.context().close()

    // ── 6. 움직임 줄이기 ──
    await rest('audit_logs', 'POST', { id: 5620000 + 11 * 10, actor_id: U(11), action: 'attendance.sickday', target_user_id: U(11), detail: `${JO1.id} ${T} 아파서`, company_id: C2, created_at: ago(3) })
    const r = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await r.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await card(r).waitFor({ timeout: 15000 }).catch(() => {})
    const rm = [
      await card(r).evaluate((e) => getComputedStyle(e).animationName).catch(() => '?'),
      await row(r, J1.id).locator('[data-day-short-when]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?'),
      await chip(r).locator('[data-other-sick]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?'),
    ]
    ok('움직임 줄이기: 카드·날 표시·칩 톡 없음', rm.every((x) => x === 'none'), rm.join(' '))
    await r.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const x of atts) await rest(`attendance?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of users) await rest(`audit_logs?target_user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [...users, N]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`company_members?user_id=eq.${N}`, 'DELETE').catch(() => {})
    for (const x of [C2, C3]) await rest(`companies?id=eq.${x}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch562: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
