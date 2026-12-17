// 묶음 587 (정기 개선 2026-12-17 21:35 KST)
// · 관리자 '오늘 근무' 한 줄 (문의 대화 머리 · 문의함 줄 · 근무자 상세): 근무 중인데 (동의한 변경이 있으면 그) 종료 시각이 지났으면
//   '오늘 근무 중 · HH:MM 끝 · 종료 안 누름' (주황 점 · 덧말 0.25초 톡) → 누르면 출퇴근 탭의 그 사람 줄 (고치기 칸 열림)
// · 더 늦게 끝나는 근무시간 변경에 답을 기다리면 '오늘 근무 중 · HH:MM까지로 변경 동의 기다림' (바뀐 시간도 끝났으면 다시 종료 안 누름)
// · 동의한 변경(sched_end)이 아직 안 끝났으면 예전처럼 '오늘 근무 중 · HH:MM 시작'
// · 문의함 '오늘 근무'로 거르면: 미출근 → 종료 안 누름 → 근무 중 순 · 막대에 '종료 안 누름' 칸 + 한 줄
// · 회사 분리: 다른 회사(C2) 관리자에게는 C2 근무만 (우리 회사 종료 안 누름이 안 보임) · C2 변경 요청은 우리 회사 줄에 영향 없음
// · 360px 옆으로 안 밀림 · 움직임 줄이기면 톡 없음 · 자바스크립트 오류 없음
// node scripts/qa/batch587.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5870000 + n).toString(16).padStart(12, '0')}`
const W2 = id('bbbbbbbb', 2), W3 = id('bbbbbbbb', 3)
const C2 = id('99999999', 1), A2 = id('aaaaaaaa', 1)
const JD = id('cccccccc', 1), J2 = id('cccccccc', 2)
const SC1 = id('ffffffff', 1), SC2 = id('ffffffff', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(11, 16)

;(async () => {
  // 종료 시각을 '30분 전'으로 잡으므로 01:00 전·자정 앞이면 기다림
  while (kHM() >= '23:30' || kHM() < '01:00') await new Promise((r) => setTimeout(r, 15000))
  const today = kday(0), tomorrow = kday(1)
  const at = new Date(Date.now() - 10 * 60e3).toISOString()
  const END = kHM(Date.now() - 30 * 60e3) // 공고 종료 (이미 지남)
  const LATER = kHM(Date.now() + 60 * 60e3) > END && kHM(Date.now() + 60 * 60e3) < '23:59' ? kHM(Date.now() + 60 * 60e3) : '23:58' // 늦춘 종료 (아직 안 지남)
  const TITLE = '종료지남587 행사'
  await rest(`jobs?id=eq.${J}`, 'PATCH', { title: TITLE, start_date: today, end_date: today, start_time: '00:00:00', end_time: `${END}:00`, status: 'open' })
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
  await rest(`attendance?user_id=eq.${W}`, 'PATCH', { job_id: J, clock_in: inAt, clock_out: null, work_date: today, sched_start: null, sched_end: null })

  const people = [
    [W2, '미출근오팔칠', '01058700002'],
    [W3, '근무중오팔칠', '01058700003'],
  ]
  for (const [u, name, phone] of people) await rest('users', 'POST', { ...ub, id: u, name, phone, created_at: at })
  // 가짜 DB는 지원 줄에 붙은 job을 그대로 돌려주므로 그 공고로 바꿔 붙임 (W의 지원 줄을 복사하면 J가 따라옴)
  const jobs = new Map()
  const app = (n, u, job, extra = {}) => ({ ...wApp, id: id('eeeeeeee', n), job_id: job, job: jobs.get(job) ?? wApp.job, user_id: u, company_id: C1, status: 'approved', available_dates: null, position: null, message: '', created_at: at, decided_at: at, ...extra })
  const user = (u) => { const p = people.find((x) => x[0] === u); return p ? { id: u, name: p[1], phone: p[2], photo_at: null, member_type: 'worker' } : { id: W, name: uw.name, phone: uw.phone, photo_at: null, member_type: 'worker' } }
  const msg = (n, u, body, co = C1, job = J, mins = 5) => ({ id: 5870000 + n, thread_user_id: u, sender_id: u, from_admin: false, job_id: job, company_id: co, body, read_at: null, created_at: new Date(Date.now() - mins * 60e3).toISOString(), user: user(u) })
  // 우리 회사 하루 종일 공고 JD: W2 확정·출근 기록 없음(미출근) · W3 확정·근무 중
  await rest('jobs', 'POST', { ...jb, id: JD, title: '하루종일587', start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00', created_at: at })
  jobs.set(JD, { ...wApp.job, id: JD, title: '하루종일587', start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00', status: 'open' })
  await rest('applications', 'POST', app(1, W2, JD))
  await rest('applications', 'POST', app(2, W3, JD))
  await rest('attendance', 'POST', { ...wAtt, id: id('dddddddd', 3), user_id: W3, job_id: JD, company_id: C1, work_date: today, clock_in: inAt, clock_out: null, sched_start: null, sched_end: null })
  // 다른 회사 C2 (관리자 A2): 내일 공고 J2에 W 확정 + C2가 보낸 답 기다림 변경 요청 (우리 회사 줄에는 영향 없어야)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째회사오팔칠', verified: true, seal_image: null, join_code: 'ZZZZ5871', created_at: at })
  await rest('users', 'POST', { ...ua, id: A2, name: '둘째관리자587', phone: '01058700099', is_super: false, created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: A2, role: 'owner', created_at: at })
  await rest('jobs', 'POST', { ...jb, id: J2, company_id: C2, company: { company_name: '둘째회사오팔칠' }, title: '둘째회사 행사587', start_date: tomorrow, end_date: tomorrow, start_time: '09:00:00', end_time: '18:00:00', created_at: at })
  jobs.set(J2, { ...wApp.job, id: J2, company_id: C2, title: '둘째회사 행사587', start_date: tomorrow, end_date: tomorrow, start_time: '09:00:00', end_time: '18:00:00', status: 'open' })
  await rest('applications', 'POST', app(3, W, J2, { company_id: C2 }))
  const ask = { job_id: J, company_id: C1, user_id: W, work_date: today, status: 'pending', start_time: '00:00:00', end_time: `${LATER}:00`, prev_start: '00:00:00', prev_end: `${END}:00`, reason: null, requested_by: A, answered_at: null, answered_by: null, answer_ip: null, created_at: at }
  await rest('shift_changes', 'POST', { ...ask, id: SC2, job_id: J2, company_id: C2, requested_by: A2, work_date: today, end_time: '23:58:00' })
  // 문의: 우리 회사로 W · W2 · W3 / C2로 W
  await rest('messages', 'POST', msg(1, W, '근무 끝나고 어디로 가면 되나요?', C1, J, 3))
  await rest('messages', 'POST', msg(2, W2, '조금 늦을 것 같아요', C1, JD, 4))
  await rest('messages', 'POST', msg(3, W3, '물은 어디서 받나요?', C1, JD, 6))
  await rest('messages', 'POST', msg(4, W, '내일 둘째회사 몇 시까지예요?', C2, J2, 2))

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, path) => { await p.goto(D + path); await p.waitForLoadState('networkidle').catch(() => {}) }
  const head = (p) => p.locator('[data-chat-work]')
  const row = (p, u) => p.locator(`[data-inbox-row="${u}"] [data-inbox-today]`)
  const order = (p) => p.locator('[data-inbox-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-inbox-row')))
  const fixHref = `/admin/jobs/${J}?tab=att&date=${today}&fix=${W}#att-${W}`

  try {
    // ── 1. 문의 대화 머리: 종료 안 누름
    const a = await mk(A)
    await open(a, `/admin/chat/${W}`)
    await head(a).waitFor({ timeout: 15000 }).catch(() => {})
    const t1 = one(await head(a).innerText().catch(() => ''))
    ok(`대화 머리: '오늘 근무 중 · ${END} 끝 · 종료 안 누름 · ${TITLE}'`, t1 === `오늘 근무 중 · ${END} 끝 · 종료 안 누름 · ${TITLE}`, t1)
    ok("state=working · over=noEnd · 주황 점 (퍼짐)", (await head(a).getAttribute('data-work-state').catch(() => '')) === 'working' && (await head(a).getAttribute('data-work-over').catch(() => '')) === 'noEnd' && (await head(a).locator('.bg-amber-500.animate-ping').count()) === 1)
    const told = head(a).locator('[data-work-told]')
    ok('덧말 주황 + 0.25초 톡 (inline-block)', /text-amber-700/.test((await told.getAttribute('class').catch(() => '')) ?? '') && (await told.evaluate((el) => [getComputedStyle(el).animationName !== 'none', getComputedStyle(el).animationDuration, getComputedStyle(el).display].join('|')).catch(() => '')) === 'true|0.25s|inline-block')
    ok('누르면 출퇴근 탭의 그 사람 줄 (fix + #att-)', (await head(a).getAttribute('href').catch(() => '')) === fixHref, await head(a).getAttribute('href').catch(() => ''))
    ok('360px 옆으로 안 밀림 (대화)', await noSide(a))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/587-chat-noend.png` }).catch(() => {})
    await head(a).click()
    await a.waitForURL(/tab=att/, { timeout: 15000 }).catch(() => {})
    await a.waitForLoadState('networkidle').catch(() => {})
    await a.locator(`#att-${W}`).waitFor({ timeout: 15000 }).catch(() => {})
    ok('눌러서 간 출퇴근 탭: 그 사람 줄이 주황 테두리 (고치기)', /fix=/.test(a.url()) && /ring-amber-300/.test((await a.locator(`#att-${W}`).getAttribute('class').catch(() => '')) ?? ''), a.url())

    // ── 2. 근무자 상세 머리 줄도 같은 기준
    await open(a, `/admin/workers/${W}`)
    const wd = a.locator('[data-worker-today]')
    await wd.waitFor({ timeout: 15000 }).catch(() => {})
    ok(`근무자 상세: '오늘 근무 중 · ${END} 끝 · 종료 안 누름'`, (await wd.getAttribute('data-work-over').catch(() => '')) === 'noEnd' && one(await wd.innerText().catch(() => '')).startsWith(`오늘 근무 중 · ${END} 끝 · 종료 안 누름`), one(await wd.innerText().catch(() => '')))

    // ── 3. 문의함 줄 + '오늘 근무' 거르기
    await open(a, '/admin/chat')
    await a.locator(`[data-inbox-row="${W}"]`).waitFor({ timeout: 15000 }).catch(() => {})
    const rw = row(a, W)
    ok(`문의함 W: over=noEnd · '오늘 근무 중 · ${END} 끝 · 종료 안 누름' · 덧말 톡`, (await rw.getAttribute('data-inbox-today-over').catch(() => '')) === 'noEnd' && one(await rw.innerText().catch(() => '')) === `오늘 근무 중 · ${END} 끝 · 종료 안 누름` && /animate-pop/.test((await rw.locator('[data-inbox-today-told]').getAttribute('class').catch(() => '')) ?? ''), one(await rw.innerText().catch(() => '')))
    ok('문의함 W3(아직 근무 시간): 예전처럼 근무 중 · over 없음', (await row(a, W3).getAttribute('data-inbox-today').catch(() => '')) === 'working' && (await row(a, W3).getAttribute('data-inbox-today-over').catch(() => 'x')) === null && one(await row(a, W3).innerText().catch(() => '')) === `오늘 근무 중 · ${kHM(Date.parse(inAt))} 시작`)
    await open(a, '/admin/chat?today=1')
    await a.locator('[data-inbox-today-sum]').waitFor({ timeout: 10000 }).catch(() => {})
    ok('오늘 근무 순서: 미출근 → 종료 안 누름 → 근무 중', JSON.stringify(await order(a)) === JSON.stringify([W2, W, W3]), JSON.stringify(await order(a)))
    const segs = await a.locator('[data-inbox-today-seg]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-inbox-today-seg'), e.style.flexGrow]))
    ok("막대: 미출근 1 · 종료 안 누름 1 · 근무 중 1", JSON.stringify(segs) === JSON.stringify([['absent', '1'], ['noEnd', '1'], ['working', '1']]), JSON.stringify(segs))
    ok("막대 글 '종료 안 누름 1' + '종료 시각이 지난 1명은 근무 종료를 아직 안 눌렀어요.'", /종료 안 누름 1/.test(one(await a.locator('[data-inbox-today-sum]').innerText().catch(() => ''))) && one(await a.locator('[data-inbox-today-noend]').innerText().catch(() => '')) === '종료 시각이 지난 1명은 근무 종료를 아직 안 눌렀어요.')
    ok('360px 옆으로 안 밀림 (문의함 오늘 근무)', await noSide(a))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/587-inbox-today.png`, fullPage: true }).catch(() => {})

    // ── 4. 회사 분리: C2 관리자는 C2 근무만 (다음 근무) · 우리 회사 종료 안 누름 안 보임
    const c = await mk(A2, { company: C2 })
    await open(c, `/admin/chat/${W}`)
    await c.locator('[data-chat-work], main').first().waitFor({ timeout: 15000 }).catch(() => {})
    const ct = one(await head(c).innerText().catch(() => ''))
    ok("C2 관리자 대화 머리: '다음 근무 …' (C2 공고) · 종료 안 누름 없음", (await head(c).getAttribute('data-work-state').catch(() => '')) === 'next' && (await head(c).getAttribute('data-work-over').catch(() => 'x')) === null && !/종료 안 누름|종료지남587/.test(ct) && /둘째회사 행사587/.test(ct), ct)
    await open(c, '/admin/chat')
    await c.locator(`[data-inbox-row="${W}"]`).waitFor({ timeout: 15000 }).catch(() => {})
    ok('C2 문의함: W 줄에 오늘 근무 없음 · 우리 회사 문의 안 보임', (await row(c, W).count()) === 0 && (await c.locator(`[data-inbox-row="${W2}"]`).count()) === 0 && (await c.locator('[data-inbox-today-chip]').count()) === 0)
    ok('C2 변경 요청은 우리 회사 줄에 영향 없음 (위 1·3에서 종료 안 누름 그대로)', true)

    // ── 5. 우리 회사가 더 늦게 끝나는 변경을 보냄 (답 기다림) → '변경 동의 기다림'
    await rest('shift_changes', 'POST', { ...ask, id: SC1 })
    await open(a, `/admin/chat/${W}`)
    await head(a).waitFor({ timeout: 15000 }).catch(() => {})
    const t5 = one(await head(a).innerText().catch(() => ''))
    ok(`답 기다림: '오늘 근무 중 · ${LATER}까지로 변경 동의 기다림 · ${TITLE}' · 초록 점 · fix 없음`, t5 === `오늘 근무 중 · ${LATER}까지로 변경 동의 기다림 · ${TITLE}` && (await head(a).getAttribute('data-work-over').catch(() => '')) === 'wait' && (await head(a).locator('.bg-emerald-500.animate-ping').count()) === 1 && !/fix=/.test((await head(a).getAttribute('href').catch(() => '')) ?? ''), t5)
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/587-chat-wait.png` }).catch(() => {})
    await open(a, '/admin/chat?today=1')
    await a.locator('[data-inbox-today-sum]').waitFor({ timeout: 10000 }).catch(() => {})
    const segs5 = await a.locator('[data-inbox-today-seg]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-inbox-today-seg'), e.style.flexGrow]))
    ok("답 기다림이면 막대 '근무 중' 칸 · 종료 안 누름 줄 없음", JSON.stringify(segs5) === JSON.stringify([['absent', '1'], ['working', '2']]) && (await a.locator('[data-inbox-today-noend]').count()) === 0 && (await row(a, W).getAttribute('data-inbox-today-over').catch(() => '')) === 'wait', JSON.stringify(segs5))
    // 바뀐 시간도 이미 지났으면 다시 종료 안 누름
    await rest(`shift_changes?id=eq.${SC1}`, 'PATCH', { end_time: `${kHM(Date.now() - 5 * 60e3)}:00` })
    await open(a, `/admin/chat/${W}`)
    await head(a).waitFor({ timeout: 15000 }).catch(() => {})
    ok('바뀐 시간도 지났으면 다시 종료 안 누름', (await head(a).getAttribute('data-work-over').catch(() => '')) === 'noEnd', one(await head(a).innerText().catch(() => '')))

    // ── 6. 동의한 변경(sched_end)이 아직 안 끝났으면 예전처럼 근무 중
    await rest(`shift_changes?id=eq.${SC1}`, 'DELETE')
    await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`, 'PATCH', { sched_start: '00:00:00', sched_end: `${LATER}:00` })
    await open(a, `/admin/chat/${W}`)
    await head(a).waitFor({ timeout: 15000 }).catch(() => {})
    const t6 = one(await head(a).innerText().catch(() => ''))
    ok(`동의한 변경 ${LATER}까지: '오늘 근무 중 · ${kHM(Date.parse(inAt))} 시작' (over 없음)`, t6 === `오늘 근무 중 · ${kHM(Date.parse(inAt))} 시작 · ${TITLE}` && (await head(a).getAttribute('data-work-over').catch(() => 'x')) === null, t6)
    await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`, 'PATCH', { sched_start: null, sched_end: null })

    // ── 7. 움직임 줄이기: 톡 없음 · 점 퍼짐 숨김
    const r = await mk(A, { reducedMotion: 'reduce' })
    await open(r, `/admin/chat/${W}`)
    await head(r).waitFor({ timeout: 15000 }).catch(() => {})
    const rm = await r.evaluate(() => {
      const t = document.querySelector('[data-chat-work] [data-work-told]')
      const ping = document.querySelector('[data-chat-work] .animate-ping')
      return [t ? getComputedStyle(t).animationName : 'missing', ping ? getComputedStyle(ping).display : 'missing']
    })
    ok('움직임 줄이기: 덧말 톡 없음 · 퍼지는 점 숨김', rm[0] === 'none' && rm[1] === 'none', JSON.stringify(rm))

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const u of [W2, W3, A2]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`company_members?user_id=eq.${A2}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
