// 묶음 430 (정기 개선 2026-11-29 00:36 KST)
// 기능 · 여러 회사를 맡은 관리자 홈: 다른 회사 칩에 '종료 안 누름 n' (그 회사 오늘 종료 시각이 지났는데 근무 종료를 안 누른 사람)
//   · 내가 속한 회사만 (속하지 않은 회사의 이름·숫자는 안 보임) · 그 회사 자료만 셈 (company_id)
//   · 안 보이는 때: 종료 시각 전 · 이미 종료 누름 · 그 사람만 근무 시간을 늦게 바꿨으면 그 시각 전
//   · 칩을 누르면 그 회사로 → '근무 종료 안 누름 · 공고 오늘' 할 일 (대조)
//   · 칩이 길어지지 않게 '오늘 행사'는 줄임 · 360px 옆으로 안 밀림 · 칩 톡(움직임 줄이기면 없음)
// 디자인 · 주간 근무: 0원인 금액은 흐리게 (주휴 0원은 초록 대신 · 인건비 0원도) — 금액이 있으면 그대로
// node scripts/qa/batch430.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-000000043002', C3 = '99999999-0000-4000-8000-000000043003'
const J2 = 'cccccccc-0000-4000-8000-000000043002', J3 = 'cccccccc-0000-4000-8000-000000043003'
const Z = 'bbbbbbbb-0000-4000-8000-000000043009', Y = 'bbbbbbbb-0000-4000-8000-000000043008'
// N: 최상위 관리자가 아닌 보통 관리자 (C1·C2에만 속함 — 최상위 관리자 A는 모든 회사를 맡으므로 분리 점검은 N으로)
const N = 'aaaaaaaa-0000-4000-8000-000000043001'
const ATT2 = 'dddddddd-0000-4000-8000-000000043002', ATT3 = 'dddddddd-0000-4000-8000-000000043003'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  // 자정 바로 뒤(00:00~00:01)면 '00:01 종료'가 아직 안 지남 → 잠깐 기다림
  const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
  while (kHM() < '00:02') await new Promise((r) => setTimeout(r, 15000))
  const today = kday(0)
  const [job] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _b, ...jl } = job
  // 우리 회사(C1) 공고는 하루 종일 → C1 쪽 '종료 안 누름'은 없음 (다른 회사 칩만 봄)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00' })
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  // C2: A가 관리자로 속한 회사 · 오늘 00:00~00:01 공고 · 종료 안 누른 근무자 Z
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째상사430', verified: true, seal_image: null, created_at: new Date().toISOString() })
  const [ua] = await rest(`users?id=eq.${A}`)
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자430', phone: '01043000001', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  // C3: A가 속하지 않은 회사 · 같은 상황 (이름·숫자가 A 홈에 보이면 안 됨)
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사430', verified: true, seal_image: null, created_at: new Date().toISOString() })
  for (const [cid, jid, uid, aid, nm, ph, co] of [
    [C2, J2, Z, ATT2, '둘째근무자430', '01043000009', '둘째상사430'],
    [C3, J3, Y, ATT3, '남의근무자430', '01043000008', '남의회사430'],
  ]) {
    await rest('users', 'POST', { ...uw, id: uid, name: nm, phone: ph, attendance: [], ratings: [] })
    await rest('jobs', 'POST', { ...jl, id: jid, company_id: cid, company: { company_name: co }, title: `${co} 행사`, start_date: today, end_date: today, start_time: '00:00:00', end_time: '00:01:00', status: 'open', applications: [{ status: 'approved' }], created_at: new Date().toISOString() })
    await rest('applications', 'POST', { id: crypto.randomUUID(), job_id: jid, user_id: uid, company_id: cid, status: 'approved', available_dates: null, created_at: new Date().toISOString(), job: { ...jl, id: jid, title: `${co} 행사` }, user: { id: uid, name: nm, phone: ph } })
    await rest('attendance', 'POST', { ...att, id: aid, job_id: jid, user_id: uid, company_id: cid, clock_out: null, sched_start: null, sched_end: null, job: { ...jl, id: jid, title: `${co} 행사` }, user: { id: uid, name: nm, phone: ph } })
  }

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
  const chip = (p) => p.locator('[data-other-companies] form').filter({ hasText: '둘째상사430' })

  // ── 1. 우리 회사(C1) 홈: 다른 회사 칩 ──
  const a = await mk(N, { company: C1 })
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const c2 = chip(a)
  const t = one(await c2.innerText().catch(() => ''))
  ok("다른 회사 칩: '둘째상사430 · 종료 안 누름 1'", (await c2.locator('[data-other-overend]').count()) === 1 && /종료 안 누름 1/.test(t), t)
  ok("칩이 길어지지 않게 '오늘 행사'는 줄임", (await c2.locator('[data-other-today]').count()) === 0)
  ok("머리말 '다른 회사에 확인할 일'", one(await a.locator('[data-other-companies]').innerText().catch(() => '')).includes('다른 회사에 확인할 일'))
  const html = await a.content()
  ok('속하지 않은 회사(남의회사430)의 이름·근무자·번호는 안 보임', !html.includes('남의회사430') && !html.includes('남의근무자430') && !html.includes('01043000008'))
  ok('다른 회사 근무자 이름·번호도 홈에 안 보임 (숫자만)', !html.includes('둘째근무자430') && !html.includes('01043000009'))
  ok('우리 회사 카드에는 종료 안 누름 줄 없음 (아직 근무 시간)', (await a.locator('[data-over-end]').count()) === 0)
  const anim = await c2.locator('[data-other-overend]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  ok('칩 숫자가 톡 나타남 (pop)', anim === 'pop', anim)
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await a.locator('[data-other-companies]').screenshot({ path: `${SHOTS}/430-other-overend.png` }).catch(() => {})

  // ── 2. 안 보이는 때 ──
  const gone = async (label) => {
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    ok(label, (await chip(a).locator('[data-other-overend]').count()) === 0, one(await chip(a).innerText().catch(() => '(칩 없음)')))
  }
  await rest(`attendance?id=eq.${ATT2}`, 'PATCH', { sched_start: '00:00:00', sched_end: '23:59:00' })
  if (kHM() < '23:59') await gone('그 사람만 근무 시간을 23:59까지로 바꿨으면 안 보임')
  await rest(`attendance?id=eq.${ATT2}`, 'PATCH', { sched_start: null, sched_end: null })
  await rest(`jobs?id=eq.${J2}`, 'PATCH', { end_time: '23:59:00' })
  if (kHM() < '23:59') await gone('그 회사 종료 시각 전이면 안 보임')
  await rest(`jobs?id=eq.${J2}`, 'PATCH', { end_time: '00:01:00' })
  await rest(`attendance?id=eq.${ATT2}`, 'PATCH', { clock_out: new Date().toISOString() })
  await gone('근무 종료를 눌렀으면 안 보임')
  await rest(`attendance?id=eq.${ATT2}`, 'PATCH', { clock_out: null })

  // ── 3. 칩을 누르면 그 회사로 → 할 일 (대조) ──
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await chip(a).locator('button').click()
  await a.waitForLoadState('networkidle').catch(() => {})
  await a.waitForTimeout(500)
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const todo = a.locator(`a[href="#today-${J2}"]`).filter({ hasText: '근무 종료 안 누름' })
  ok("그 회사로 바꾸면 '근무 종료 안 누름 · 둘째상사430 행사 오늘' 할 일 (대조)", (await todo.count()) === 1, one(await todo.first().innerText().catch(() => '')))
  ok('그 회사 홈에도 남의회사430 자료는 안 보임', !(await a.content()).includes('남의근무자430'))

  // ── 4. 움직임 줄이기 ──
  const rm = await mk(N, { company: C1, reducedMotion: 'reduce' })
  await rm.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const anim2 = await chip(rm).locator('[data-other-overend]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 칩 애니메이션 없음', anim2 === 'none', anim2)

  // ── 5. 디자인: 주간 근무 0원은 흐리게 ──
  const k = new Date(Date.now() + 9 * 3600e3)
  const mon = new Date(k.getTime() - ((k.getUTCDay() + 6) % 7) * 864e5)
  const far = new Date(mon.getTime() + 56 * 864e5).toISOString().slice(0, 10)
  const wk = await mk(N, { company: C1 })
  await wk.goto(`${D}/admin/weekly`, { waitUntil: 'networkidle' })
  const labor = wk.locator('[data-weekly-tile="labor"] p').nth(1)
  const mute = await wk.evaluate(() => { const s = document.createElement('span'); s.className = 'text-mute'; document.body.append(s); const c = getComputedStyle(s).color; s.remove(); return c })
  ok('이번 주 인건비가 있으면 그대로 (흐리지 않음)', (await labor.getAttribute('data-weekly-zero')) === null && (await labor.evaluate((el) => getComputedStyle(el).color)) !== mute)
  const hol = wk.locator('[data-weekly-tile="holiday"] p').nth(1)
  ok('주휴 0원은 흐리게 (초록 대신)', (await hol.getAttribute('data-weekly-zero')) !== null && (await hol.evaluate((el) => getComputedStyle(el).color)) === mute)
  await wk.goto(`${D}/admin/weekly?w=${far}`, { waitUntil: 'networkidle' })
  const l2 = wk.locator('[data-weekly-tile="labor"] p').nth(1)
  ok('일 없는 주: 인건비 0원도 흐리게', (await l2.getAttribute('data-weekly-zero')) !== null && (await l2.evaluate((el) => getComputedStyle(el).color)) === mute, far)
  ok('주간 근무 360px 옆으로 안 밀림', await noSide(wk))
  if (SHOTS) await wk.locator('[data-weekly-tiles]').screenshot({ path: `${SHOTS}/430-weekly-zero.png` }).catch(() => {})

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch430: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
