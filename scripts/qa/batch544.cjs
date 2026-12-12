// 묶음 544 (정기 개선 2026-12-12 11:35 KST)
// · 관리자 문의함: 문의한 사람이 오늘 이 회사 근무자면 줄마다 대화 머리와 같은 한 줄
//   (미출근 · HH:MM 시작 [· HH:MM 도착] / 오늘 근무 중 · HH:MM 시작 / 오늘 퇴근 HH:MM) — 근무일을 고른 사람은 그 날만 · 취소 공고 빼고
// · '오늘 근무 n' 칩 (미출근 있으면 빨간 숫자) → ?today=1: 오늘 근무자 문의만 급한 순 (미출근 → … → 퇴근) + 상태별 막대 한 줄
//   '전체' 칩은 꺼지고 '오늘 근무' 칩이 켜짐 · 알림만 보낸 대화는 숨김 · 찾기도 오늘 근무 안에서
// · 오늘 근무자가 없으면 칩 없음 · ?today=1은 빈 칸 + '전체 보기'
// · 회사 분리: 다른 회사(C2)에서 근무 중인 사람은 우리 회사 문의함에 줄 없음 / C2 관리자에게는 C2 근무만 (우리 회사 근무는 안 보임)
// · 360px 옆으로 안 밀림 (칩 줄은 줄바꿈) · 움직임 줄이기면 막대·점 움직임 없음 · 자바스크립트 오류 없음
// node scripts/qa/batch544.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5440000 + n).toString(16).padStart(12, '0')}`
const W2 = id('bbbbbbbb', 2), W3 = id('bbbbbbbb', 3), W4 = id('bbbbbbbb', 4), W5 = id('bbbbbbbb', 5), W6 = id('bbbbbbbb', 6)
const C2 = id('99999999', 1), A2 = id('aaaaaaaa', 1)
const J2 = id('cccccccc', 2), JC = id('cccccccc', 3)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(11, 16)

;(async () => {
  // 자정 앞뒤면 '오늘'이 테스트 중에 바뀜 → 넘어갈 때까지 기다림
  while (kHM() >= '23:50' || kHM() < '00:05') await new Promise((r) => setTimeout(r, 15000))
  const today = kday(0), tomorrow = kday(1)
  const at = new Date(Date.now() - 10 * 60e3).toISOString()
  // 오늘 공고 J: 하루 종일 (00:00~23:59) → 지금은 늘 '시작 뒤 · 끝 전'
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00', status: 'open' })
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const { applications: _a, attendance: _t, ...jb } = base
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const [wApp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`, 'PATCH', { status: 'approved', available_dates: null })
  const [wAtt] = await rest(`attendance?user_id=eq.${W}`)
  const inAt = new Date(Date.now() - 50 * 60e3).toISOString()
  await rest(`attendance?user_id=eq.${W}`, 'PATCH', { clock_in: inAt, clock_out: null, work_date: today })

  const people = [
    [W2, '미출근오사사', '01054400002'],
    [W3, '퇴근오사사', '01054400003'],
    [W4, '내일만오사사', '01054400004'],
    [W5, '둘째회사근무', '01054400005'],
    [W6, '취소공고오사사', '01054400006'],
  ]
  for (const [u, name, phone] of people) await rest('users', 'POST', { ...ub, id: u, name, phone, created_at: at })
  const app = (n, u, job, extra = {}) => ({ ...wApp, id: id('eeeeeeee', n), job_id: job, user_id: u, company_id: C1, status: 'approved', available_dates: null, position: null, message: '', created_at: at, decided_at: at, ...extra })
  const user = (u) => { const p = people.find((x) => x[0] === u); return p ? { id: u, name: p[1], phone: p[2], photo_at: null, member_type: 'worker' } : { id: W, name: '근무자', phone: '01033334444', photo_at: null } }
  const msg = (n, u, body, co = C1, job = J, mins = 5) => ({ id: 5440000 + n, thread_user_id: u, sender_id: u, from_admin: false, job_id: job, company_id: co, body, read_at: null, created_at: new Date(Date.now() - mins * 60e3).toISOString(), user: user(u) })
  // W2: 오늘 확정 · 출근 기록 없음 · 늦어요(10:20 도착)
  await rest('applications', 'POST', app(1, W2, J))
  // W3: 오늘 확정 · 출근 → 퇴근
  await rest('applications', 'POST', app(2, W3, J))
  const outAt = new Date(Date.now() - 20 * 60e3).toISOString()
  await rest('attendance', 'POST', { ...wAtt, id: id('dddddddd', 3), user_id: W3, job_id: J, company_id: C1, work_date: today, clock_in: new Date(Date.now() - 3 * 3600e3).toISOString(), clock_out: outAt })
  // W4: 확정이지만 근무일로 내일만 고름 → 오늘 줄 없음
  await rest('applications', 'POST', app(3, W4, J, { available_dates: [tomorrow] }))
  // W6: 오늘 취소된 공고 JC에 확정 → 오늘 줄 없음
  await rest('jobs', 'POST', { ...jb, id: JC, title: '취소된 행사544', status: 'cancelled', start_date: today, end_date: today, created_at: at })
  await rest('applications', 'POST', app(4, W6, JC))
  // 다른 회사 C2 (관리자 A2): 오늘 공고 J2에 W5 확정 · 근무 중
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째회사오사사', verified: true, seal_image: null, join_code: 'ZZZZ5441', created_at: at })
  await rest('users', 'POST', { ...ua, id: A2, name: '둘째관리자544', phone: '01054400099', is_super: false, created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: A2, role: 'owner', created_at: at })
  await rest('jobs', 'POST', { ...jb, id: J2, company_id: C2, company: { company_name: '둘째회사오사사' }, title: '둘째회사 행사544', start_date: today, end_date: today, created_at: at })
  await rest('applications', 'POST', app(5, W5, J2, { company_id: C2 }))
  await rest('attendance', 'POST', { ...wAtt, id: id('dddddddd', 5), user_id: W5, job_id: J2, company_id: C2, work_date: today, clock_in: inAt, clock_out: null })
  // 문의 (우리 회사 C1로): W2(늦어요) · W3 · W4 · W5 · W6 / C2로: W5 · W(우리 회사 근무자)
  await rest('messages', 'POST', msg(1, W2, `🕒 지각 알림\n${base.title} · 약 20분 늦어요 (도착 예정 10:20)`, C1, J, 3))
  await rest('messages', 'POST', msg(2, W3, '퇴근했어요. 수고하셨습니다', C1, J, 4))
  await rest('messages', 'POST', msg(3, W4, '내일 몇 시까지 가면 되나요?', C1, J, 6))
  await rest('messages', 'POST', msg(4, W5, '다음 공고도 지원할게요', C1, null, 7))
  await rest('messages', 'POST', msg(5, W6, '취소된 행사 맞나요?', C1, JC, 8))
  await rest('messages', 'POST', msg(6, W5, '둘째회사 집결지가 어디예요?', C2, J2, 2))
  await rest('messages', 'POST', msg(7, W, '둘째회사에도 지원했어요', C2, null, 9))

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, path) => { await p.goto(D + path); await p.waitForLoadState('networkidle').catch(() => {}) }
  const line = (p, u) => p.locator(`[data-inbox-row="${u}"] [data-inbox-today]`)
  const order = (p) => p.locator('[data-inbox-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-inbox-row')))

  try {
    // ── 1. 문의함: 줄마다 오늘 근무 한 줄
    const a = await mk(A)
    await open(a, '/admin/chat')
    await a.locator(`[data-inbox-row="${W2}"]`).waitFor({ timeout: 15000 }).catch(() => {})
    ok("미출근(W2): '미출근 · 00:00 시작 · 10:20 도착' (빨강)", (await line(a, W2).getAttribute('data-inbox-today').catch(() => '')) === 'absent' && one(await line(a, W2).innerText().catch(() => '')) === '미출근 · 00:00 시작 · 10:20 도착', one(await line(a, W2).innerText().catch(() => '')))
    ok(`근무 중(W): '오늘 근무 중 · ${kHM(Date.parse(inAt))} 시작'`, (await line(a, W).getAttribute('data-inbox-today').catch(() => '')) === 'working' && one(await line(a, W).innerText().catch(() => '')) === `오늘 근무 중 · ${kHM(Date.parse(inAt))} 시작`, one(await line(a, W).innerText().catch(() => '')))
    ok(`퇴근(W3): '오늘 퇴근 ${kHM(Date.parse(outAt))}'`, (await line(a, W3).getAttribute('data-inbox-today').catch(() => '')) === 'done' && one(await line(a, W3).innerText().catch(() => '')) === `오늘 퇴근 ${kHM(Date.parse(outAt))}`, one(await line(a, W3).innerText().catch(() => '')))
    ok('내일만 고른 사람(W4) · 취소 공고(W6) · 다른 회사 근무자(W5): 줄 없음', (await line(a, W4).count()) === 0 && (await line(a, W6).count()) === 0 && (await line(a, W5).count()) === 0 && (await a.locator(`[data-inbox-row="${W5}"]`).count()) === 1)
    ok('근무 중·미출근 점은 퍼짐 · 퇴근은 점만', (await a.locator(`[data-inbox-row="${W2}"] [data-inbox-today] .animate-ping`).count()) === 1 && (await a.locator(`[data-inbox-row="${W}"] [data-inbox-today] .animate-ping`).count()) === 1 && (await a.locator(`[data-inbox-row="${W3}"] [data-inbox-today] .animate-ping`).count()) === 0)
    const chip = a.locator('[data-inbox-today-chip]')
    ok("'오늘 근무 3' 칩 + 미출근 빨간 숫자 1", one(await chip.innerText().catch(() => '')) === '오늘 근무 3 1' && one(await a.locator('[data-inbox-today-absent]').innerText().catch(() => '')) === '1' && (await a.locator('[data-inbox-today-absent]').getAttribute('aria-label').catch(() => '')) === '미출근 1명', one(await chip.innerText().catch(() => '')))
    ok('평소엔 상태 막대 없음 · 전체 칩 켜짐', (await a.locator('[data-inbox-today-sum]').count()) === 0 && /bg-ink/.test((await a.getByRole('link', { name: /^전체 \d+$/ }).getAttribute('class').catch(() => '')) ?? ''))
    ok('360px 옆으로 안 밀림 · 칩 줄이 화면 안', (await noSide(a)) && (await chip.evaluate((el) => el.getBoundingClientRect().right <= innerWidth)))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/544-inbox.png`, fullPage: true }).catch(() => {})

    // ── 2. '오늘 근무' 칩 → 오늘 근무자만 급한 순 + 상태 막대
    await chip.click()
    await a.waitForURL(/today=1/, { timeout: 10000 }).catch(() => {})
    await a.waitForLoadState('networkidle').catch(() => {})
    await a.locator('[data-inbox-today-sum]').waitFor({ timeout: 10000 }).catch(() => {})
    ok('오늘 근무자만 급한 순: 미출근 → 근무 중 → 퇴근', JSON.stringify(await order(a)) === JSON.stringify([W2, W, W3]), JSON.stringify(await order(a)))
    const segs = await a.locator('[data-inbox-today-seg]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-inbox-today-seg'), e.style.flexGrow]))
    ok('상태 막대: 미출근 1 · 근무 중 1 · 퇴근 1 (0명 칸 없음)', JSON.stringify(segs) === JSON.stringify([['absent', '1'], ['working', '1'], ['done', '1']]), JSON.stringify(segs))
    const sum = one(await a.locator('[data-inbox-today-sum]').innerText().catch(() => ''))
    ok("막대 글: '오늘 근무하는 사람의 문의 3명 · 미출근 1 근무 중 1 퇴근 1 · 미출근인 사람을 맨 위에'", sum === '오늘 근무하는 사람의 문의 3명 미출근 1 근무 중 1 퇴근 1 미출근인 사람을 맨 위에 두었어요.', sum)
    ok("막대 aria '미출근 1명 · 근무 중 1명 · 퇴근 1명'", (await a.locator('[data-inbox-today-sum] [role="img"]').getAttribute('aria-label').catch(() => '')) === '미출근 1명 · 근무 중 1명 · 퇴근 1명')
    ok("'오늘 근무' 칩 켜짐 (aria-current) · '전체' 칩 꺼짐", (await a.locator('[data-inbox-today-chip]').getAttribute('aria-current').catch(() => '')) === 'true' && /bg-emerald-600/.test((await a.locator('[data-inbox-today-chip]').getAttribute('class')) ?? '') && !/bg-ink/.test((await a.getByRole('link', { name: /^전체 \d+$/ }).getAttribute('class').catch(() => '')) ?? ''))
    ok('알림만 보낸 대화는 숨김', (await a.locator('[data-inbox-auto]').count()) === 0)
    ok('360px 옆으로 안 밀림 (오늘 근무)', await noSide(a))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/544-today.png`, fullPage: true }).catch(() => {})
    // 찾기: 오늘 근무 안에서
    await a.locator('[data-chat-search] input[name="q"]').fill('퇴근')
    await a.locator('[data-chat-search] input[name="q"]').press('Enter')
    await a.waitForURL(/q=/, { timeout: 10000 }).catch(() => {})
    await a.waitForLoadState('networkidle').catch(() => {})
    ok("오늘 근무로 거른 채 찾기 ('퇴근' → W3만 · today=1 유지)", /today=1/.test(a.url()) && JSON.stringify(await order(a)) === JSON.stringify([W3]), `${a.url()} ${JSON.stringify(await order(a))}`)
    // 다른 칩으로 가면 거르기 풀림
    await open(a, '/admin/chat?today=1')
    await a.getByRole('link', { name: /^전체 \d+$/ }).click()
    await a.waitForURL((u) => !/today=1/.test(String(u)), { timeout: 10000 }).catch(() => {})
    await a.waitForLoadState('networkidle').catch(() => {})
    ok("'전체' 누르면 다시 모든 문의 (W4·W5·W6 포함)", (await a.locator(`[data-inbox-row="${W4}"]`).count()) === 1 && (await a.locator(`[data-inbox-row="${W6}"]`).count()) === 1 && (await a.locator('[data-inbox-today-sum]').count()) === 0)

    // ── 3. 회사 분리: C2 관리자 → C2 근무(W5)만 · 우리 회사 근무자 W는 줄 없음
    const c = await mk(A2, { company: C2 })
    await open(c, '/admin/chat')
    await c.locator(`[data-inbox-row="${W5}"]`).waitFor({ timeout: 15000 }).catch(() => {})
    ok('C2 관리자: W5는 C2 근무 중 줄 · W(우리 회사 근무)는 줄 없음', (await line(c, W5).getAttribute('data-inbox-today').catch(() => '')) === 'working' && (await c.locator(`[data-inbox-row="${W}"]`).count()) === 1 && (await line(c, W).count()) === 0)
    ok("C2 칩 '오늘 근무 1' (미출근 숫자 없음) · 우리 회사 문의는 안 보임", one(await c.locator('[data-inbox-today-chip]').innerText().catch(() => '')) === '오늘 근무 1' && (await c.locator(`[data-inbox-row="${W2}"]`).count()) === 0 && (await c.locator(`[data-inbox-row="${W3}"]`).count()) === 0)

    // ── 4. 움직임 줄이기: 막대·점 움직임 없음
    const r = await mk(A, { reducedMotion: 'reduce' })
    await open(r, '/admin/chat?today=1')
    await r.locator('[data-inbox-today-sum]').waitFor({ timeout: 10000 }).catch(() => {})
    const anim = await r.evaluate(() => {
      const seg = document.querySelector('[data-inbox-today-seg]')
      const ping = document.querySelector('[data-inbox-today] .animate-ping')
      return [seg ? parseFloat(getComputedStyle(seg).animationDuration) * 1000 : -1, ping ? getComputedStyle(ping).display : 'missing']
    })
    ok('움직임 줄이기: 막대 바로 (0.01ms) · 퍼지는 점 숨김', anim[0] >= 0 && anim[0] < 1 && anim[1] === 'none', JSON.stringify(anim))

    // ── 5. 오늘 근무자가 없으면: 칩 없음 · ?today=1 빈 칸
    await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: tomorrow, end_date: tomorrow })
    await open(a, '/admin/chat')
    await a.locator(`[data-inbox-row="${W2}"]`).waitFor({ timeout: 15000 }).catch(() => {})
    ok('오늘 근무자가 없으면 칩·줄 없음', (await a.locator('[data-inbox-today-chip]').count()) === 0 && (await a.locator('[data-inbox-today]').count()) === 0)
    await open(a, '/admin/chat?today=1')
    ok("?today=1: '오늘 근무하는 사람의 문의가 없어요' + '전체 보기'", (await a.locator('[data-inbox-today-empty]').count()) === 1 && (await a.locator('[data-inbox-today-empty]').getByRole('link', { name: '전체 보기' }).count()) === 1 && (await a.locator('[data-inbox-today-chip]').count()) === 1)

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const u of [W2, W3, W4, W5, W6, A2]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`company_members?user_id=eq.${A2}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
