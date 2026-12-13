// ✏️ 새 파일 · 묶음 561 (정기 개선 2026-12-14 01:35)
// 기능 · 오늘 아파서·다쳐서·사정으로 쉬거나 먼저 귀가했으면 내일 근무를 미리 알리게
// ① W1: 하루짜리 A(우리 회사)를 아파서 뺌(취소) · 내일 둘째 회사 근무가 '다음 근무' 큰 카드 → 그 카드 '내일 올 수 있나요?' 위에
//    '🤒 아파서 오늘 쉬는 날이에요. 내일도 어려우면 오늘 미리 ‘못 가요’를 눌러 주세요.' · 아래 '내일 근무도 있어요' 칸은 없음 (같은 말 두 번 안 함)
// ② W2: 여러 날 B의 오늘을 다쳐서 뺌 · 오늘 둘째 회사 C 근무 남음 · 내일 B와 D(우리 회사 07:30) → 오늘 근무 카드 아래 '🗓 내일 근무도 있어요 · 2건'
//    · 시작 순 (B 00:10 → D 07:30) · '시작 · 회사 짧은 이름 · 제목' · '못 가요'는 B '근무일 빼기(내일)' / D '근무를 못 하게 됐어요' · 큰 카드 줄 없음
// ③ W3: 오늘 E를 아파서 먼저 귀가 · 내일 둘째 회사 F(10:00) → 칸에 F만 (취소된 공고 G · 확정 전 H는 뺌)
// ④ W4: 아프다고 알린 적 없음 → 칸·줄·쉼 없음
// 디자인 · 이번 주 칸: 아파서 빠진 날(그날 근무·대기 없음)은 하늘색 칸 + 점 대신 '쉼' + 머리 '· 쉼 n일' · 근무가 남은 날은 그대로 · 칸 톡(움직임 줄이기면 없음)
// 기능 · 회사 간 자료 분리 점검 30 (아픈 날 기능):
//   · W5: 다른 회사 이름으로 남은 기록(우리 공고 id) · 내가 지원 안 한 공고 기록 → 쉼 칸·내일 칸 없음
//   · 둘째 회사 대표 M 문의함: W3이 우리 회사에서 아파서 귀가해도 M 문의함 W3 줄엔 오늘 근무 줄·'아파서' 없음 (대조: 우리 회사 문의함엔 '🤒 아파서 귀가')
// ⑤ 움직임 줄이기 · 360px 옆으로 안 밀림 · 화면 오류 없음
// node scripts/qa/batch561.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5610000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), M = id('aaaaaaaa', 1)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
// 칸 사이는 flex gap으로 띄우므로 글자 비교는 공백을 빼고 함
const nows = (s) => (s ?? '').replace(/\s+/g, '')
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kMin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }

;(async () => {
  // 오늘 근무가 00:10~23:55라 자정 근처는 피함 ('내일'이 테스트 중에 바뀌지 않게)
  while (kMin() < 20 || kMin() > 23 * 60 + 40) await new Promise((r) => setTimeout(r, 30000))
  const T = kday(0), N = kday(1), N2 = kday(2)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const made = { jobs: [], users: [], apps: [], atts: [], logs: [] }

  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째561', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표561', phone: '01056100099', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })

  const job = async (n, co, title, from = T, to = T, start = '00:10:00', status = 'open') => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: co === C1 ? '주식회사 테스트' : '주식회사 둘째561' }, title, status, start_date: from, end_date: to, start_time: start, end_time: '23:55:00', pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
    made.jobs.push(jid)
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const person = async (n, name) => {
    const uid = id('bbbbbbbb', n)
    await rest('users', 'POST', { ...ub, id: uid, name, phone: `010561000${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
    made.users.push(uid)
    return uid
  }
  const apply = async (n, uid, jobRow, dates = null, status = 'approved') => {
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jobRow.id, user_id: uid, company_id: jobRow.company_id, status, available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: jobRow, user: { id: uid, name: 'x', phone: '010', photo_at: null, member_type: 'worker' } })
    made.apps.push(aid)
    return aid
  }
  const log = async (n, actor, target, co, detail, created = ago(5)) => {
    const lid = 5610000 + n
    await rest('audit_logs', 'POST', { id: lid, actor_id: actor, action: 'attendance.sickday', target_user_id: target, detail, ip: null, company_id: co, created_at: created })
    made.logs.push(lid)
  }

  // W1: A(우리 회사 · 오늘 하루 · 아파서 뺌 → 취소) · N1(둘째 회사 · 내일 09:00)
  const W1 = await person(1, '쉼하나561')
  const JA = await job(1, C1, '오늘 행사A561'), JN1 = await job(2, C2, '내일 행사N561', N, N, '09:00:00')
  await apply(1, W1, JA, null, 'cancelled')
  await apply(2, W1, JN1)
  await log(1, W1, W1, C1, `${JA.id} ${T} 아파서`)
  // W2: B(우리 회사 · 오늘~모레 · 오늘을 다쳐서 뺌) · C(둘째 회사 · 오늘) · D(우리 회사 · 내일 07:30)
  const W2 = await person(2, '쉼둘561')
  const JB = await job(3, C1, '사흘 행사B561', T, N2), JC = await job(4, C2, '오늘 행사C561'), JD = await job(5, C1, '내일 아침D561', N, N, '07:30:00')
  await apply(3, W2, JB, [N, N2])
  await apply(4, W2, JC)
  await apply(5, W2, JD)
  await log(2, W2, W2, C1, `${JB.id} ${T} 다쳐서`)
  // W3: E(우리 회사 · 오늘 · 아파서 먼저 귀가) · F(둘째 회사 · 내일 10:00) · G(둘째 회사 · 내일 · 취소된 공고) · H(우리 회사 · 내일 · 확정 전)
  const W3 = await person(3, '귀가셋561')
  const JE = await job(6, C1, '오늘 행사E561'), JF = await job(7, C2, '내일 행사F561', N, N, '10:00:00')
  const JG = await job(8, C2, '취소된 행사G561', N, N, '08:00:00', 'cancelled'), JH = await job(9, C1, '대기 행사H561', N, N, '06:00:00')
  await apply(6, W3, JE)
  await apply(7, W3, JF)
  await apply(8, W3, JG)
  await apply(9, W3, JH, null, 'applied')
  const attE = id('dddddddd', 6)
  await rest('attendance', 'POST', { id: attE, job_id: JE.id, user_id: W3, company_id: C1, work_date: T, clock_in: ago(60), clock_out: ago(5), adj_in: null, adj_out: null, source: 'app', note: '아파서 먼저 귀가 · 본인', confirmed: false, paid: false, job: JE })
  made.atts.push(attE)
  // W3 문의함: 우리 회사·둘째 회사 모두 대화가 있음 (분리 점검용)
  await rest('messages', 'POST', { id: 5610101, thread_user_id: W3, sender_id: W3, from_admin: false, company_id: C1, job_id: JE.id, body: '오늘 먼저 들어갈게요561', read_at: null, created_at: ago(4), user: { id: W3, name: '귀가셋561', phone: '01056100003', photo_at: null, member_type: 'worker' } })
  await rest('messages', 'POST', { id: 5610102, thread_user_id: W3, sender_id: W3, from_admin: false, company_id: C2, job_id: JF.id, body: '내일 주차 되나요561', read_at: null, created_at: ago(3), user: { id: W3, name: '귀가셋561', phone: '01056100003', photo_at: null, member_type: 'worker' } })
  // W4: 아프다고 알린 적 없음 · K(오늘) · L(내일)
  const W4 = await person(4, '평소넷561')
  const JK = await job(10, C1, '오늘 행사K561'), JL = await job(11, C1, '내일 행사L561', N, N, '09:00:00')
  await apply(10, W4, JK)
  await apply(11, W4, JL)
  // W5: M2(우리 회사 · 오늘~내일 · 고른 날 내일만) — 다른 회사 이름 기록 · 지원 안 한 공고 기록만 → 무시
  const W5 = await person(5, '남의다섯561')
  const JM = await job(12, C1, '이틀 행사M561', T, N)
  await apply(12, W5, JM, [N])
  await log(3, M, W5, C2, `${JM.id} ${T} 아파서`) // 우리 공고인데 기록은 둘째 회사 → 무시
  await log(4, A, W5, C1, `${JA.id} ${T} 다쳐서`) // 지원 안 한 공고 → 무시

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }

  try {
    // ── 1. W1: 내일 근무가 '다음 근무' 큰 카드 ──
    const w1 = await mk(W1)
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const big = w1.locator('[data-next-work]')
    const cs = big.locator('[data-coming-sick]')
    ok("W1: 큰 카드(내일 둘째 회사)에 '🤒 아파서 오늘 쉬는 날이에요. 내일도 어려우면 …' 한 줄", (await big.count()) === 1 && (await big.textContent()).includes(JN1.title) && (await cs.count()) === 1 && one(await cs.textContent()) === '🤒 아파서 오늘 쉬는 날이에요. 내일도 어려우면 오늘 미리 ‘못 가요’를 눌러 주세요.', one(await cs.textContent().catch(() => '')))
    ok("W1: 그 줄은 '내일 올 수 있나요?' 바로 위", await cs.evaluate((e) => e.nextElementSibling?.getAttribute('data-coming') === 'ask').catch(() => false))
    ok("W1: 아래 '내일 근무도 있어요' 칸은 없음 (같은 말 두 번 안 함)", (await w1.locator('[data-sick-tomorrow]').count()) === 0)
    const csAnim = await cs.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('W1: 줄 0.25초 톡', csAnim[0] !== 'none' && csAnim[1] === '0.25s', csAnim.join(' '))
    // 이번 주 칸: 오늘은 '쉼' (하늘색) · 내일은 근무 칸
    const rest0 = w1.locator(`[data-week-rest-day="${T}"]`)
    ok("W1 이번 주: 오늘 칸 '쉼' · data-week-rest='아파서'", (await rest0.count()) === 1 && one(await rest0.textContent()) === '오늘' + Number(T.slice(8)) + '쉼' && (await rest0.locator('[data-week-rest]').getAttribute('data-week-rest')) === '아파서', one(await rest0.textContent().catch(() => '')))
    const rest0Look = await rest0.evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('W1 이번 주: 쉼 칸 하늘색 배경 + 0.25초 톡', rest0Look[0] !== 'rgba(0, 0, 0, 0)' && rest0Look[0] !== 'rgb(255, 255, 255)' && rest0Look[1] === 'pop' && rest0Look[2] === '0.25s', rest0Look.join(' '))
    ok("W1 이번 주 머리: '1일 · 쉼 1일'", one(await w1.locator('[data-week-count]').textContent()) === '1일 · 쉼 1일' && (await w1.locator('[data-week-rest-count]').getAttribute('data-week-rest-count')) === '1', one(await w1.locator('[data-week-count]').textContent().catch(() => '')))
    const dots = await w1.locator('[data-week] ol > li').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))
    ok('W1 이번 주: 쉼 칸 높이가 다른 칸과 같음', dots.length === 7 && dots.every((h) => Math.abs(h - dots[0]) < 1), dots.join(','))
    ok('W1: 360px 옆으로 안 밀림', await noSide(w1))
    if (SHOTS) {
      await w1.locator('[data-week]').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 70))
      await w1.waitForTimeout(500)
      await w1.screenshot({ path: `${SHOTS}/561-rest-week.png` })
    }
    await w1.context().close()

    // ── 2. W2: 오늘 근무 카드 아래 '내일 근무도 있어요 · 2건' ──
    const w2 = await mk(W2)
    await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const card = w2.locator('[data-sick-tomorrow]')
    ok("W2: '🗓 내일 근무도 있어요 · 2건'", (await card.count()) === 1 && (await card.getAttribute('data-sick-tomorrow')) === '2' && nows(await card.locator('p').first().textContent()) === nows('🗓 내일 근무도 있어요 · 2건'), one(await card.locator('p').first().textContent().catch(() => '')))
    const rows = await card.locator('[data-sick-tomorrow-job]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-sick-tomorrow-job'), e.querySelector('a').textContent.replace(/\s+/g, ' ').trim()]))
    ok("W2: 시작 순 '00:10 · 테스트 · 사흘 행사B561' → '07:30 · 테스트 · 내일 아침D561'", JSON.stringify(rows) === JSON.stringify([[JB.id, `00:10 · 테스트 · ${JB.title}`], [JD.id, `07:30 · 테스트 · ${JD.title}`]]), JSON.stringify(rows))
    const hrefs = await card.locator('[data-sick-tomorrow-cant]').evaluateAll((els) => els.map((e) => e.getAttribute('href')))
    ok("W2: '못 가요' — B는 내일만 빼는 칸, D는 '근무를 못 하게 됐어요'", JSON.stringify(hrefs) === JSON.stringify([`/jobs/${JB.id}?skip=${N}#change-dates`, `/jobs/${JD.id}?cant=1#cant`]), JSON.stringify(hrefs))
    ok("W2: 안내 '내일도 어려우면 오늘 미리 알려 주세요. 담당자가 대신할 사람을 구할 수 있어요.'", one(await card.locator('p').last().textContent()) === '내일도 어려우면 오늘 미리 알려 주세요. 담당자가 대신할 사람을 구할 수 있어요.')
    const after = await card.evaluate((e) => { const cards = [...document.querySelectorAll('[data-today-card]')]; return cards.length > 0 && cards.every((c) => c.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING) && !!e.closest('#today-work') })
    ok('W2: 칸은 오늘 근무 카드들 아래 (오늘의 근무 안 · 출퇴근 버튼을 밀어내지 않음)', after)
    ok("W2: 오늘 다른 근무 C 카드는 그대로 ('오늘 못 가요' 칸 · 다쳐서 골라 둠)", (await w2.locator('[data-today-card]').filter({ hasText: JC.title }).locator('[data-sick-day-hint="다쳐서"]').count()) === 1)
    ok("W2: 큰 카드 줄 없음 · 아래 목록 카드에도 '오늘 쉬는 날' 줄 없음", (await w2.locator('[data-coming-sick]').count()) === 0)
    ok("W2 이번 주: 오늘은 C 근무가 남아 '쉼' 아님", (await w2.locator('[data-week-rest]').count()) === 0 && (await w2.locator('[data-week-rest-count]').count()) === 0)
    const cardAnim = await card.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('W2: 칸 0.25초 올라옴', cardAnim[0] !== 'none' && cardAnim[1] === '0.25s', cardAnim.join(' '))
    const rowFit = await card.locator('[data-sick-tomorrow-job]').evaluateAll((els) => els.every((e) => { const r = e.getBoundingClientRect(); const btn = e.querySelector('[data-sick-tomorrow-cant]').getBoundingClientRect(); return btn.right <= r.right + 0.5 && btn.height >= 40 }))
    ok("W2: 360px — 줄마다 '못 가요' 버튼이 칸 안 · 누르기 쉬운 높이", rowFit)
    ok('W2: 360px 옆으로 안 밀림', await noSide(w2))
    if (SHOTS) {
      await card.scrollIntoViewIfNeeded()
      await w2.waitForTimeout(400)
      await card.screenshot({ path: `${SHOTS}/561-tomorrow-card.png` })
      await w2.locator('#today-work').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().bottom + window.scrollY - 700))
      await w2.waitForTimeout(400)
      await w2.screenshot({ path: `${SHOTS}/561-today-bottom.png` })
    }
    // 누르면 공고의 내일만 빼는 칸으로
    await card.locator('[data-sick-tomorrow-cant]').first().click()
    await w2.waitForURL((u) => u.pathname === `/jobs/${JB.id}`, { timeout: 15000 }).catch(() => {})
    ok("W2: B '못 가요' → 공고 '근무일 빼기' (?skip=내일)", new URL(w2.url()).pathname === `/jobs/${JB.id}` && new URL(w2.url()).searchParams.get('skip') === N, w2.url())
    await w2.context().close()

    // ── 3. W3: 먼저 귀가 · 내일 F만 ──
    const w3 = await mk(W3)
    await w3.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const c3 = w3.locator('[data-sick-tomorrow]')
    const r3 = await c3.locator('[data-sick-tomorrow-job]').evaluateAll((els) => els.map((e) => e.querySelector('a').textContent.replace(/\s+/g, ' ').trim()))
    ok("W3: 먼저 귀가 뒤 '내일 근무도 있어요' (건수 없음) · '10:00 · 둘째561 · 내일 행사F561'만", (await c3.count()) === 1 && nows(await c3.locator('p').first().textContent()) === nows('🗓 내일 근무도 있어요') && JSON.stringify(r3) === JSON.stringify([`10:00 · 둘째561 · ${JF.title}`]), JSON.stringify(r3))
    ok('W3: 취소된 공고 G · 확정 전 H는 뺌', !r3.some((x) => x.includes(JG.title) || x.includes(JH.title)))
    await w3.context().close()

    // ── 4. W4: 알린 적 없음 ──
    const w4 = await mk(W4)
    await w4.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok("W4: 아프다고 알린 적 없으면 칸·줄·쉼 없음 (내일 근무는 예전처럼 '내일 올 수 있나요?')", (await w4.locator('[data-sick-tomorrow]').count()) === 0 && (await w4.locator('[data-coming-sick]').count()) === 0 && (await w4.locator('[data-week-rest]').count()) === 0 && (await w4.locator('[data-coming="ask"]').count()) >= 1)
    await w4.context().close()

    // ── 5. 분리 점검 30 ──
    const w5 = await mk(W5)
    await w5.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('W5: 다른 회사 이름 기록 · 지원 안 한 공고 기록 → 쉼 칸·내일 칸·큰 카드 줄 없음', (await w5.locator('[data-week-rest]').count()) === 0 && (await w5.locator('[data-sick-tomorrow]').count()) === 0 && (await w5.locator('[data-coming-sick]').count()) === 0 && (await w5.locator('[data-sick-gone]').count()) === 0)
    await w5.context().close()
    // 둘째 회사 대표 M 문의함: W3 줄은 있으나 우리 회사 '아파서 귀가'는 없음
    const m = await mk(M)
    await m.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    const mRow = m.locator(`[data-inbox-row="${W3}"]`)
    await mRow.waitFor({ timeout: 15000 }).catch(() => {})
    const mText = one(await mRow.textContent().catch(() => ''))
    ok("둘째 회사 문의함: W3 줄은 보이지만 오늘 근무 줄·'아파서'·우리 회사 글 없음", (await mRow.count()) === 1 && (await mRow.locator('[data-inbox-today]').count()) === 0 && !mText.includes('아파서') && !mText.includes('먼저 들어갈게요561'), mText)
    await m.context().close()
    const ad = await mk(A)
    await ad.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    const aRow = ad.locator(`[data-inbox-row="${W3}"]`)
    await aRow.waitFor({ timeout: 15000 }).catch(() => {})
    ok("대조: 우리 회사 문의함 W3 줄 '오늘 🤒 아파서 귀가'", one(await aRow.locator('[data-inbox-today]').textContent().catch(() => '')).startsWith('오늘 🤒 아파서 귀가'), one(await aRow.textContent().catch(() => '')))
    await ad.context().close()

    // ── 6. 움직임 줄이기 ──
    const r1 = await mk(W1, { reducedMotion: 'reduce' })
    await r1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const rm1 = await r1.locator('[data-coming-sick]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    const rm2 = await r1.locator(`[data-week-rest-day="${T}"]`).evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    await r1.context().close()
    const r2 = await mk(W2, { reducedMotion: 'reduce' })
    await r2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const rm3 = await r2.locator('[data-sick-tomorrow]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    await r2.context().close()
    ok('움직임 줄이기: 큰 카드 줄 · 쉼 칸 · 내일 칸 움직임 없음', rm1 === 'none' && rm2 === 'none' && rm3 === 'none', `${rm1} ${rm2} ${rm3}`)

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message.slice(0, 300))
  } finally {
    for (const u of [id('bbbbbbbb', 3)]) await rest(`messages?thread_user_id=eq.${u}`, 'DELETE')
    for (const x of made.logs) await rest(`audit_logs?id=eq.${x}`, 'DELETE')
    for (const x of made.atts) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of made.apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of made.jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const x of made.users) await rest(`users?id=eq.${x}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C2}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    await rest(`users?id=eq.${M}`, 'DELETE')
    await b.close()
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
