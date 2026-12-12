// ✏️ 새 파일 · 묶음 550 (사용자 요청 2026-12-12 "근무중이 3명인데 종료를 안누른건 두명? · 관리자가 일정변경이 된거면 종료를 안누름이 아니라 변경동의가 나와야지")
// 관리자가 근무시간을 늦게 바꿨는데(더 늦게 끝나는 변경 요청) 근무자가 아직 답을 안 했으면
//   예전 시간으로 끝난 것처럼 '종료 안 누름'에 넣지 않고 '변경 동의 기다림 · HH:MM까지로'로 따로 보여 줌
// ① 관리자 홈 오늘 행사 카드: 파란 줄 '변경 동의 기다림 · HH:MM까지로' + 이름(전화) + '동의 확인 →'(출퇴근 탭 시간 변경)
//    · 그 사람은 '종료 안 누름' 줄·할 일 숫자에서 빠짐 · 바뀐 시간도 지났으면 예전처럼 '종료 안 누름'
// ② 여러 회사 관리자: 다른 회사 칩 '종료 안 누름 n'도 같은 기준 (그 회사 요청만)
// ③ 근무자 상세: '· HH:MM까지로 변경 동의 기다림' (종료 안 누름 대신)
// ④ 회사 간 자료 분리: 같은 사람이라도 다른 회사 공고의 변경 요청은 셈하지 않음 (양쪽 모두)
// ⑤ 칩 톡 0.25초 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch550.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5500000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), N = id('aaaaaaaa', 1), J2 = id('cccccccc', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kMin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

;(async () => {
  // 자정 근처면 '00:01 끝'이 아직 안 지났거나 '40분 뒤 끝'이 다음 날로 넘어감 → 잠깐 기다림
  while (kMin() < 5 || kMin() > 23 * 60 + 15) await new Promise((r) => setTimeout(r, 30000))
  const today = kday(0)
  const endNew = hm(kMin() + 40) // 바뀐 종료 시각 (아직 안 옴)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [att0] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  const { applications: _a, attendance: _t, ...jb } = base
  // 우리 회사 공고: 오늘 00:00~(40분 뒤) · 관리자가 늦게 바꾼 모양 (근무자 기록은 예전 시간 00:00~00:01로 굳어 있음)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: `${endNew}:00`, status: 'open' })
  if (att0) await rest(`attendance?id=eq.${att0.id}`, 'PATCH', { clock_out: ago(1) }) // 기본 근무자는 끝남 (방해 안 되게)
  const [jobC1] = await rest(`jobs?id=eq.${J}`)
  // 다른 회사 C2 + 두 회사를 맡은 관리자 N
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째상사550', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '두회사관리자550', phone: '01055000001', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('jobs', 'POST', { ...jb, id: J2, company_id: C2, company: { company_name: '둘째상사550' }, title: '둘째행사550', created_by: N, start_date: today, end_date: today, start_time: '00:00:00', end_time: `${endNew}:00`, status: 'open', applications: [{ status: 'approved' }], attendance: [], created_at: at })
  const [jobC2] = await rest(`jobs?id=eq.${J2}`)

  let un = 0, sn = 0
  const person = async (jobRow, co, name) => {
    const uid = id('bbbbbbbb', ++un)
    const phone = `0105500${String(un).padStart(4, '0')}`
    await rest('users', 'POST', { ...uw, id: uid, name, phone, nickname: null, attendance: [], ratings: [], created_at: '2026-09-01T00:00:00Z' })
    await rest('applications', 'POST', { id: id('eeeeeeee', un), job_id: jobRow.id, user_id: uid, company_id: co, status: 'approved', available_dates: null, position: null, held_at: null, decided_at: at, created_at: at, job: jobRow, user: { id: uid, name, phone } })
    // 근무 중 · 기록은 예전 시간(00:00~00:01)으로 굳어 있음 → 지금 시간으로는 끝남
    await rest('attendance', 'POST', { ...att0, id: id('dddddddd', un), job_id: jobRow.id, user_id: uid, company_id: co, work_date: today, clock_in: ago(30), clock_out: null, adj_in: null, adj_out: null, paid: false, note: null, sched_start: '00:00:00', sched_end: '00:01:00', job: jobRow, user: { id: uid, name, phone } })
    return uid
  }
  const ask = async (jobRow, uid, co, end) => {
    await rest('shift_changes', 'POST', { id: id('ffffffff', ++sn), job_id: jobRow.id, company_id: co, user_id: uid, work_date: today, status: 'pending', start_time: '00:00:00', end_time: `${end}:00`, prev_start: '00:00:00', prev_end: '00:01:00', reason: null, requested_by: N, answered_at: null, answered_by: null, answer_ip: null, created_at: ago(10), job: { start_date: today, end_date: today } })
  }
  // 우리 회사: 하나 = 늦게 끝나는 변경 답 기다림 · 둘 = 변경 요청은 있지만 바뀐 시간(00:02)도 지남 · 셋 = 요청 없음
  //   (셋에게는 다른 회사 공고의 변경 요청이 하나 있음 → 우리 카드에선 셈하지 않아야 함 · 요청의 회사는 DB가 공고에서 채움)
  const U1 = await person(jobC1, C1, '하나550'), U2 = await person(jobC1, C1, '둘550'), U3 = await person(jobC1, C1, '셋550')
  await ask(jobC1, U1, C1, endNew)
  await ask(jobC1, U2, C1, '00:02')
  await ask(jobC2, U3, C2, endNew)
  // 다른 회사: 넷 = 그 회사 요청 답 기다림 · 다섯 = 그 회사 요청 없음 (우리 회사 공고 요청 하나 → 그 회사에선 셈하지 않아야 함)
  const Z1 = await person(jobC2, C2, '넷550'), Z2 = await person(jobC2, C2, '다섯550')
  await ask(jobC2, Z1, C2, endNew)
  await ask(jobC1, Z2, C1, endNew)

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
  const card = (p, jid) => p.locator(`#today-${jid}`)

  try {
    // ── 1. 우리 회사 홈 ──
    const a = await mk(N, { company: C1 })
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const c = card(a, J)
    const wait = c.locator('[data-shift-wait-row]')
    const label = one(await wait.locator('[data-shift-wait-label]').innerText().catch(() => ''))
    ok(`오늘 행사 카드: '변경 동의 기다림 · ${endNew}까지로'`, label === `변경 동의 기다림 · ${endNew}까지로`, label)
    const waitNames = one(await wait.locator('[data-shift-wait-call]').allInnerTexts().then((x) => x.join(',')).catch(() => ''))
    ok('기다리는 사람만 이름(전화) · 하나550', waitNames === '하나550', waitNames)
    ok('이름을 누르면 전화', (await wait.locator('[data-shift-wait-call]').first().getAttribute('href').catch(() => '')) === 'tel:01055000001')
    const href = await wait.locator('[data-shift-wait-link]').getAttribute('href').catch(() => '')
    ok("'동의 확인 →' → 출퇴근 탭 시간 변경", href === `/admin/jobs/${J}?tab=att&date=${today}&shift=1#shift` && one(await wait.locator('[data-shift-wait-link]').innerText()) === '동의 확인 →', href)
    const overT = one(await c.locator('[data-over-call]').innerText().catch(() => ''))
    ok("'종료 안 누름'에는 바뀐 시간도 지난 둘550 · 요청 없는 셋550만 (하나550 빠짐)", /종료 안 누름/.test(overT) && overT.includes('둘550') && overT.includes('셋550') && !overT.includes('하나550'), overT)
    ok("종료 시각은 굳은 예전 시간 '00:01 지남'", overT.includes('00:01 지남'), overT)
    ok('다른 회사 공고의 요청은 셈하지 않음 (셋550은 종료 안 누름 그대로)', overT.includes('셋550') && !waitNames.includes('셋550'))
    const todo = one(await a.locator(`[data-todo="over-${J}"]`).innerText().catch(() => ''))
    ok("할 일 '근무 종료 안 누름 · 공고 오늘 2명' (예전 3명)", todo.includes('근무 종료 안 누름') && /2명/.test(todo), todo)
    ok('기존 버튼(앱으로 근무 종료 버튼 보내기)은 그대로', (await c.locator('[data-over-nudge]').count()) === 1)
    ok('다른 회사 근무자 이름이 우리 카드에 없음', !(await c.innerText()).includes('넷550') && !(await c.innerText()).includes('다섯550'))
    const anim = await wait.locator('[data-shift-wait-call]').first().evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
    ok('이름 칩 톡 0.25초', anim[0] === 'pop' && anim[1] === '0.25s', anim.join(' '))
    ok('360px: 옆으로 안 밀림', await noSide(a))
    ok('줄이 카드 밖으로 안 넘침', await wait.evaluate((el) => el.scrollWidth <= el.clientWidth + 1).catch(() => false))
    if (SHOTS) {
      await c.scrollIntoViewIfNeeded().catch(() => {})
      await wait.scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(400)
      await a.screenshot({ path: `${SHOTS}/550-home-wait.png` })
    }

    // ── 2. 다른 회사 칩: 같은 기준 · 그 회사 요청만 ──
    const chip = a.locator('[data-other-companies] form').filter({ hasText: '둘째상사550' })
    const ct = one(await chip.innerText().catch(() => ''))
    ok("다른 회사 칩 '종료 안 누름 1' (넷550은 그 회사 변경 동의 기다림 → 빠짐 · 다섯550은 우리 회사 공고 요청뿐이라 셈)", (await chip.locator('[data-other-overend]').count()) === 1 && /종료 안 누름 1/.test(ct), ct)

    // ── 3. 그 회사로 바꾸면 같은 모양 (대조) ──
    const a2 = await mk(N, { company: C2 })
    await a2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const c2 = card(a2, J2)
    const w2 = one(await c2.locator('[data-shift-wait-row]').innerText().catch(() => ''))
    const o2 = one(await c2.locator('[data-over-call]').innerText().catch(() => ''))
    ok('둘째 회사 카드: 넷550은 변경 동의 기다림 · 다섯550은 종료 안 누름', w2.includes('넷550') && !w2.includes('다섯550') && o2.includes('다섯550') && !o2.includes('넷550'), `${w2} | ${o2}`)
    ok('둘째 회사 홈에 우리 회사 근무자 없음', !(await a2.content()).includes('하나550') && !(await a2.content()).includes('셋550'))

    // ── 4. 근무자 상세 ──
    await a.goto(`${D}/admin/workers/${U1}`, { waitUntil: 'networkidle' })
    const lw = one(await a.locator('[data-live-wait]').first().innerText().catch(() => ''))
    ok(`근무자 상세(하나550): '· ${endNew}까지로 변경 동의 기다림'`, lw === `· ${endNew}까지로 변경 동의 기다림`, lw)
    ok("근무자 상세(하나550): '종료 안 누름' 없음", !(await a.locator('main').innerText()).includes('종료 안 누름'))
    ok('근무자 상세 360px 옆으로 안 밀림', await noSide(a))
    if (SHOTS) {
      await a.locator('[data-live-wait]').first().scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(300)
      await a.screenshot({ path: `${SHOTS}/550-worker-wait.png` })
    }
    await a.goto(`${D}/admin/workers/${U3}`, { waitUntil: 'networkidle' })
    ok("근무자 상세(셋550 · 다른 회사 공고 요청뿐): 예전처럼 '00:01 끝 · 종료 안 누름'", (await a.locator('main').innerText()).includes('00:01 끝 · 종료 안 누름') && (await a.locator('[data-live-wait]').count()) === 0)

    // ── 5. 바뀐 시간도 지나면 예전처럼 '종료 안 누름' ──
    await rest(`shift_changes?user_id=eq.${U1}&job_id=eq.${J}`, 'PATCH', { end_time: '00:02:00' })
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const o3 = one(await card(a, J).locator('[data-over-call]').innerText().catch(() => ''))
    ok('바뀐 시간(00:02)도 지나면 하나550도 종료 안 누름 · 파란 줄 없음', o3.includes('하나550') && (await card(a, J).locator('[data-shift-wait-row]').count()) === 0, o3)
    const todo3 = one(await a.locator(`[data-todo="over-${J}"]`).innerText().catch(() => ''))
    ok("할 일도 '3명'", /3명/.test(todo3), todo3)
    await rest(`shift_changes?user_id=eq.${U1}&job_id=eq.${J}`, 'PATCH', { end_time: `${endNew}:00` })

    // ── 6. 답하면(동의) 기다림 줄 사라짐 · 기록 시간이 바뀐 시간으로 → 아직 근무 시간 ──
    await rest(`shift_changes?user_id=eq.${U1}&job_id=eq.${J}`, 'PATCH', { status: 'accepted' })
    await rest(`attendance?user_id=eq.${U1}&job_id=eq.${J}`, 'PATCH', { sched_end: `${endNew}:00` })
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const o4 = one(await card(a, J).locator('[data-over-call]').innerText().catch(() => ''))
    ok('동의 뒤: 하나550은 기다림도 종료 안 누름도 아님 (아직 근무 시간)', (await card(a, J).locator('[data-shift-wait-row]').count()) === 0 && !o4.includes('하나550'), o4)
    await rest(`shift_changes?user_id=eq.${U1}&job_id=eq.${J}`, 'PATCH', { status: 'pending' })
    await rest(`attendance?user_id=eq.${U1}&job_id=eq.${J}`, 'PATCH', { sched_end: '00:01:00' })

    // ── 7. 움직임 줄이기 ──
    const r = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await r.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const ra = await card(r, J).locator('[data-shift-wait-call]').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
    ok('움직임 줄이기: 칩 움직임 없음', ra === 'none', ra)

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
