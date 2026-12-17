// 묶음 588 (정기 개선 2026-12-18 02:35 KST)
// · 관리자 문의 대화 '지금 보낼 버튼' 칩 (입력칸 위 빠른 줄 맨 앞, 0.25초 톡 · 움직임 줄이기면 없음)
//   - 오늘 근무 줄이 '종료 안 누름' → '근무 종료 버튼 보내기' (한 번 누르면 '종료 시각(HH:MM)이 지났어요…' + 근무 종료 버튼을 바로 보냄)
//   - 시작 시각이 지났는데 미출근 (늦어요·현장 확인 요청 없음) → '근무 시작 버튼 보내기'
//   - 근무자가 '근무 시작을 못 눌렀어요'를 보냈거나 · 늦어요를 보냈거나 · 아직 출근 전이면 칩 없음
//   - 보낸 뒤 '✓ HH:MM 보냄 · 다시 보내기' → 읽으면 '✓ HH:MM 읽음' (초록 ✓) · 다시 보내기는 한 번 더 눌러야 (4초 안에, 안 누르면 풀림)
//   - 입력칸에 쓴 글이 있으면 그 글과 함께 · '버튼 보내기' 고르기 칸에서 그 버튼에 주황 테두리 + '지금'
//   - 근무자 대화에 그 안내 + '근무 종료하러 가기' 버튼 (/me#clock)
// · 회사 분리: 다른 회사(C2)가 같은 버튼을 보낸 건 '보냄'으로 안 셈 · C2 관리자에게는 칩 없음 (C2 근무는 내일)
// · 360px 옆으로 안 밀림 · 자바스크립트 오류 없음
// node scripts/qa/batch588.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5880000 + n).toString(16).padStart(12, '0')}`
const W2 = id('bbbbbbbb', 2), W3 = id('bbbbbbbb', 3), W4 = id('bbbbbbbb', 4), W5 = id('bbbbbbbb', 5)
const C2 = id('99999999', 1), A2 = id('aaaaaaaa', 1)
const JS = id('cccccccc', 1), JL = id('cccccccc', 3), J2 = id('cccccccc', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(11, 16)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  // 종료 '30분 전' · 시작 '20분 전' · 나중 공고 '1시간 뒤'로 잡으므로 01:00 전·22:30 뒤면 기다림
  while (kHM() >= '22:30' || kHM() < '01:00') await sleep(15000)
  const today = kday(0), tomorrow = kday(1)
  const at = new Date(Date.now() - 10 * 60e3).toISOString()
  const END = kHM(Date.now() - 30 * 60e3) // W의 공고 종료 (이미 지남)
  const START = kHM(Date.now() - 20 * 60e3) // JS 시작 (이미 지남)
  const LATE = kHM(Date.now() + 60 * 60e3) // JL 시작 (아직)
  const TITLE = '종료지남588 행사'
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
  const inAt = new Date(Date.now() - 50 * 60e3).toISOString()
  await rest(`attendance?user_id=eq.${W}`, 'PATCH', { job_id: J, clock_in: inAt, clock_out: null, work_date: today, sched_start: null, sched_end: null })

  const people = [
    [W2, '미출근오팔팔', '01058800002'],
    [W3, '못눌렀오팔팔', '01058800003'],
    [W4, '늦어요오팔팔', '01058800004'],
    [W5, '출근전오팔팔', '01058800005'],
  ]
  for (const [u, name, phone] of people) await rest('users', 'POST', { ...ub, id: u, name, phone, created_at: at })
  const jobs = new Map()
  const app = (n, u, job, extra = {}) => ({ ...wApp, id: id('eeeeeeee', n), job_id: job, job: jobs.get(job) ?? wApp.job, user_id: u, company_id: C1, status: 'approved', available_dates: null, position: null, message: '', created_at: at, decided_at: at, ...extra })
  const user = (u) => { const p = people.find((x) => x[0] === u); return p ? { id: u, name: p[1], phone: p[2], photo_at: null, member_type: 'worker' } : { id: W, name: uw.name, phone: uw.phone, photo_at: null, member_type: 'worker' } }
  let mid = 5880000
  const msg = (u, body, { co = C1, job = JS, mins = 5, admin = null } = {}) => ({ id: ++mid, thread_user_id: u, sender_id: admin ?? u, from_admin: !!admin, job_id: job, company_id: co, body, read_at: null, created_at: new Date(Date.now() - mins * 60e3).toISOString(), user: user(u), ...(admin ? { sender: { name: '둘째관리자588' } } : {}) })
  const addJob = async (jid, title, s, e, extra = {}) => {
    await rest('jobs', 'POST', { ...jb, id: jid, title, start_date: today, end_date: today, start_time: `${s}:00`, end_time: `${e}:00`, created_at: at, ...extra })
    jobs.set(jid, { ...wApp.job, id: jid, title, start_date: today, end_date: today, start_time: `${s}:00`, end_time: `${e}:00`, status: 'open', ...(extra.company_id ? { company_id: extra.company_id } : {}) })
  }
  // 우리 회사 JS (이미 시작): W2 미출근 · W3 '근무 시작을 못 눌렀어요' · W4 늦어요 / JL (1시간 뒤): W5 출근 전
  await addJob(JS, '시작지남588', START, '23:59')
  await addJob(JL, '나중588', LATE, '23:59')
  await rest('applications', 'POST', app(1, W2, JS))
  await rest('applications', 'POST', app(2, W3, JS))
  await rest('applications', 'POST', app(3, W4, JS))
  await rest('applications', 'POST', app(4, W5, JL))
  await rest('messages', 'POST', msg(W3, '오늘 출근했는데 근무 시작을 못 눌렀어요. 기록 부탁드려요.', { mins: 3 }))
  await rest('messages', 'POST', msg(W4, '🕒 지각 알림\n10분 정도 늦어요', { mins: 4 }))
  // 다른 회사 C2 (관리자 A2): 내일 공고 J2에 W 확정 · C2가 오늘 W에게 근무 종료 버튼을 보냄 (우리 회사 '보냄'으로 세면 안 됨)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째회사오팔팔', verified: true, seal_image: null, join_code: 'ZZZZ5881', created_at: at })
  await rest('users', 'POST', { ...ua, id: A2, name: '둘째관리자588', phone: '01058800099', is_super: false, created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: A2, role: 'owner', created_at: at })
  await rest('jobs', 'POST', { ...jb, id: J2, company_id: C2, company: { company_name: '둘째회사오팔팔' }, title: '둘째회사 행사588', start_date: tomorrow, end_date: tomorrow, start_time: '09:00:00', end_time: '18:00:00', created_at: at })
  jobs.set(J2, { ...wApp.job, id: J2, company_id: C2, title: '둘째회사 행사588', start_date: tomorrow, end_date: tomorrow, start_time: '09:00:00', end_time: '18:00:00', status: 'open' })
  await rest('applications', 'POST', app(5, W, J2, { company_id: C2 }))
  await rest('messages', 'POST', msg(W, '내일 몇 시까지예요?', { co: C2, job: J2, mins: 8 }))
  await rest('messages', 'POST', msg(W, `근무가 끝났으면 눌러 주세요\n::b:clock-out::`, { co: C2, job: null, mins: 2, admin: A2 }))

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
  const chip = (p) => p.locator('[data-suggest-button]')
  // 이 테스트가 보낸 것만 (가짜 DB에 원래 있던 답장은 뺌)
  const T0 = new Date().toISOString()
  const mine = async (u) => ((await rest(`messages?thread_user_id=eq.${u}`)) ?? []).filter((m) => m.from_admin && m.company_id === C1 && m.created_at >= T0).sort((x, y) => x.created_at.localeCompare(y.created_at))
  const OUT_LEAD = `종료 시각(${END})이 지났어요. 일이 끝났으면 아래 버튼을 눌러 근무 종료를 해 주세요.`
  const IN_LEAD = `시작 시각(${START})이 지났어요. 현장에 도착했으면 아래 버튼을 눌러 근무 시작을 해 주세요.`

  try {
    // ── 1. 종료 안 누름 → '근무 종료 버튼 보내기' (C2가 보낸 같은 버튼은 안 셈)
    const a = await mk(A)
    await open(a, `/admin/chat/${W}`)
    await chip(a).waitFor({ timeout: 15000 }).catch(() => {})
    ok("칩 '근무 종료 버튼 보내기' (clock-out)", (await chip(a).getAttribute('data-suggest-button').catch(() => '')) === 'clock-out' && one(await chip(a).innerText().catch(() => '')) === '근무 종료 버튼 보내기', one(await chip(a).innerText().catch(() => '')))
    ok('빠른 줄 맨 앞 · 주황', (await a.locator('[data-quick-replies] > :first-child').getAttribute('data-suggest-button').catch(() => '')) === 'clock-out' && /bg-amber-50/.test((await chip(a).getAttribute('class').catch(() => '')) ?? ''))
    ok('다른 회사(C2)가 오늘 보낸 근무 종료 버튼은 보냄으로 안 셈', (await chip(a).getAttribute('data-suggest-sent').catch(() => 'x')) === null)
    ok('0.25초 톡', (await chip(a).evaluate((el) => `${getComputedStyle(el).animationName !== 'none'}|${getComputedStyle(el).animationDuration}`).catch(() => '')) === 'true|0.25s')
    ok('360px 옆으로 안 밀림 (칩)', await noSide(a))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/588-chip-new.png` }).catch(() => {})
    // 버튼 고르기 칸: 근무 종료 버튼에만 '지금'
    await a.locator('[data-button-toggle]').click()
    await a.locator('[data-button-picker]').waitFor({ timeout: 5000 }).catch(() => {})
    const nowOpt = a.locator('[data-button-option][data-button-now]')
    ok("고르기 칸: '근무 종료하러 가기'에만 주황 테두리 + '지금'", (await nowOpt.count()) === 1 && (await nowOpt.getAttribute('data-button-option').catch(() => '')) === 'clock-out' && /ring-amber-300/.test((await nowOpt.getAttribute('class').catch(() => '')) ?? '') && /지금/.test(await nowOpt.innerText().catch(() => '')))
    ok('360px 옆으로 안 밀림 (고르기 칸)', await noSide(a))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/588-picker.png` }).catch(() => {})
    await a.locator('[data-button-toggle]').click()

    // ── 2. 한 번 누르면 바로 보냄 → '✓ HH:MM 보냄 · 다시 보내기'
    await chip(a).click()
    await a.locator('[data-suggest-button][data-suggest-sent]').waitFor({ timeout: 15000 }).catch(() => {})
    const m1 = await mine(W)
    ok('보낸 글: 종료 시각 안내 + 근무 종료 버튼 (우리 회사)', m1.length === 1 && m1[0].body === `${OUT_LEAD}\n::b:clock-out::`, JSON.stringify(m1.map((m) => m.body)))
    const sentAt = m1[0] ? kHM(Date.parse(m1[0].created_at)) : '?'
    ok(`칩: '✓ ${sentAt} 보냄 · 다시 보내기' (흰색)`, (await chip(a).getAttribute('data-suggest-sent').catch(() => '')) === sentAt && one(await chip(a).innerText().catch(() => '')) === `✓ ${sentAt} 보냄 · 다시 보내기` && /bg-white/.test((await chip(a).getAttribute('class').catch(() => '')) ?? ''), one(await chip(a).innerText().catch(() => '')))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/588-chip-sent.png` }).catch(() => {})

    // ── 3. 다시 보내기: 한 번만 누르면 안 보내고 '한 번 더 누르면 다시 보내요' · 4초 지나면 풀림
    await chip(a).click()
    await sleep(800)
    ok("한 번 누름: '한 번 더 누르면 다시 보내요' (주황) · 안 보냄", (await chip(a).getAttribute('data-suggest-again').catch(() => 'x')) === '' && one(await chip(a).innerText().catch(() => '')) === '한 번 더 누르면 다시 보내요' && /bg-amber-500/.test((await chip(a).getAttribute('class').catch(() => '')) ?? '') && (await mine(W)).length === 1)
    await sleep(4000)
    ok('4초 지나면 다시 보냄 모양으로', (await chip(a).getAttribute('data-suggest-again').catch(() => '')) === null && /보냄 · 다시 보내기$/.test(one(await chip(a).innerText().catch(() => ''))))

    // ── 4. 근무자 화면: 그 안내 + '근무 종료하러 가기' (/me#clock) → 읽음
    const w = await mk(W)
    await open(w, `/me/chat?co=${C1}`)
    await w.locator('a[href="/me#clock"]').first().waitFor({ timeout: 15000 }).catch(() => {})
    ok("근무자 대화: 안내 글 + '근무 종료하러 가기' 버튼", (await w.locator('a[href="/me#clock"]').count()) >= 1 && one(await w.locator('body').innerText().catch(() => '')).includes(OUT_LEAD) && /근무 종료하러 가기/.test(await w.locator('a[href="/me#clock"]').first().innerText().catch(() => '')))
    await rest(`messages?id=eq.${m1[0]?.id}`, 'PATCH', { read_at: new Date().toISOString() })
    await open(a, `/admin/chat/${W}`)
    await a.locator('[data-suggest-button][data-suggest-read]').waitFor({ timeout: 15000 }).catch(() => {})
    ok(`읽으면 '✓ ${sentAt} 읽음 · 다시 보내기' (초록 ✓)`, one(await chip(a).innerText().catch(() => '')) === `✓ ${sentAt} 읽음 · 다시 보내기` && (await chip(a).locator('.text-emerald-600').count()) === 1, one(await chip(a).innerText().catch(() => '')))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/588-chip-read.png` }).catch(() => {})

    // ── 5. 입력칸에 쓴 글이 있으면 그 글과 함께 (두 번 눌러 다시 보냄)
    await a.locator('textarea').first().fill('정리 끝나면 눌러 주세요')
    await chip(a).click()
    await sleep(300)
    await chip(a).click()
    for (let i = 0; i < 30 && (await mine(W)).length < 2; i++) await sleep(500)
    const m2 = await mine(W)
    ok('다시 보냄: 쓴 글 + 근무 종료 버튼', m2.length === 2 && m2[1].body === '정리 끝나면 눌러 주세요\n::b:clock-out::', JSON.stringify(m2.map((m) => m.body)))
    await a.locator('[data-suggest-button]:not([data-suggest-read])').waitFor({ timeout: 15000 }).catch(() => {})
    ok('새로 보낸 건 아직 안 읽음 → 보냄', /보냄 · 다시 보내기$/.test(one(await chip(a).innerText().catch(() => ''))), one(await chip(a).innerText().catch(() => '')))

    // ── 6. 미출근 → '근무 시작 버튼 보내기' (시작 시각 안내)
    await open(a, `/admin/chat/${W2}`)
    await chip(a).waitFor({ timeout: 15000 }).catch(() => {})
    ok("미출근: '근무 시작 버튼 보내기' (clock-in)", (await chip(a).getAttribute('data-suggest-button').catch(() => '')) === 'clock-in' && one(await chip(a).innerText().catch(() => '')) === '근무 시작 버튼 보내기', one(await chip(a).innerText().catch(() => '')))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/588-clockin.png` }).catch(() => {})
    await chip(a).click()
    for (let i = 0; i < 30 && !(await mine(W2)).length; i++) await sleep(500)
    const m3 = await mine(W2)
    ok('보낸 글: 시작 시각 안내 + 근무 시작 버튼', m3.length === 1 && m3[0].body === `${IN_LEAD}\n::b:clock-in::`, JSON.stringify(m3.map((m) => m.body)))

    // ── 7. 칩 없음: 못 눌렀어요를 보냄 · 늦어요 · 출근 전
    for (const [u, label] of [[W3, "'근무 시작을 못 눌렀어요'를 보냄"], [W4, '늦어요를 보냄'], [W5, '아직 출근 전']]) {
      await open(a, `/admin/chat/${u}`)
      await a.locator('[data-quick-replies]').waitFor({ timeout: 15000 }).catch(() => {})
      ok(`칩 없음: ${label}`, (await a.locator('[data-quick-replies]').count()) === 1 && (await chip(a).count()) === 0)
    }
    await a.locator('[data-button-toggle]').click()
    ok("칩이 없으면 고르기 칸에 '지금' 없음", (await a.locator('[data-button-picker]').count()) === 1 && (await a.locator('[data-button-now]').count()) === 0)

    // ── 8. 회사 분리: C2 관리자에게는 칩 없음 (C2 근무는 내일)
    const c = await mk(A2, { company: C2 })
    await open(c, `/admin/chat/${W}`)
    await c.locator('[data-quick-replies]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('C2 관리자: 칩 없음 · 우리 회사 안내 글 안 보임', (await c.locator('[data-quick-replies]').count()) === 1 && (await chip(c).count()) === 0 && !one(await c.locator('body').innerText().catch(() => '')).includes(OUT_LEAD))

    // ── 9. 움직임 줄이기: 톡 없음
    const r = await mk(A, { reducedMotion: 'reduce' })
    await open(r, `/admin/chat/${W2}`)
    await chip(r).waitFor({ timeout: 15000 }).catch(() => {})
    ok('움직임 줄이기: 칩 톡 없음', (await chip(r).evaluate((el) => getComputedStyle(el).animationName).catch(() => 'missing')) === 'none')

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
