// 묶음 533 (✏️ 정기 개선 2026-12-11 00:35 KST)
// 기능 A · 여러 회사를 맡은 관리자 홈: 다른 회사 칩에 '변경 안 읽음 n' (회사 이름이 안 잘리게 짧게 · 같은 뜻인 '내일 행사'·'오늘 행사'는 줄임) (그 회사 오늘·내일 근무 공고에서 보낸 마지막 '🔔 일정 변경'을 안 읽은 확정자)
//   · 오늘 근무면 빨강(data-other-change-today) · 내일이면 주황 · 한 명 읽으면 숫자 줄고 모두 읽으면 칩 없음
//   · 내가 속한 회사만 (속하지 않은 회사의 이름·숫자·근무자는 안 보임) · 칩을 누르면 그 회사로 → '일정 변경 안 읽음' 할 일 (대조)
//   · 칩 톡(pop 0.25s) · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 기능 B · 근무자 홈 '지원 가능만': 남은 날이 모두 내 '확정' 근무와 시간이 겹치는 공고는 뺌 + '내 확정 근무와 겹치는 n개는 뺐어요 · 전체 보기 ›'
//   · 여러 날 공고는 비는 날이 하루라도 있으면 그대로 · 지원만 한(확정 전) 근무와 겹치는 공고는 그대로
//   · 거르기를 끄면 겹치는 공고도 보임 ('시간 겹침' 표시 그대로) · 줄은 스르륵(slide-down 0.2s) · 움직임 줄이기면 없음 · 360px
// node scripts/qa/batch533.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-000000533002', C3 = '99999999-0000-4000-8000-000000533003'
const N = 'aaaaaaaa-0000-4000-8000-000000533001'
// A부분: C2 공고(J2) · 확정자 Z1·Z2 / C3 공고(J3) · 확정자 Y (N이 속하지 않은 회사)
const J2 = 'cccccccc-0000-4000-8000-000000533002', J3 = 'cccccccc-0000-4000-8000-000000533003'
const Z1 = 'bbbbbbbb-0000-4000-8000-000000533011', Z2 = 'bbbbbbbb-0000-4000-8000-000000533012', Y = 'bbbbbbbb-0000-4000-8000-000000533013'
// B부분: 근무자 W의 확정 근무(JA) · 지원만 한 근무(JQ) · 목록 공고 JX(완전히 겹침) · JM(여러 날, 하루 빔) · JY(지원만 한 근무와 겹침)
const JA = 'cccccccc-0000-4000-8000-0000005330a1', JQ = 'cccccccc-0000-4000-8000-0000005330a2'
const JX = 'cccccccc-0000-4000-8000-0000005330b1', JM = 'cccccccc-0000-4000-8000-0000005330b2', JY = 'cccccccc-0000-4000-8000-0000005330b3'
const APA = 'dddddddd-0000-4000-8000-0000005330a1', APQ = 'dddddddd-0000-4000-8000-0000005330a2'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)

;(async () => {
  // 자정 바로 앞이면 '오늘·내일'이 테스트 중에 바뀜 → 넘어갈 때까지 기다림
  while (kHM() >= '23:55') await new Promise((r) => setTimeout(r, 15000))
  const today = kday(0), tomorrow = kday(1)
  const [job] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _b, ...jl } = job
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { attendance: _c, ratings: _d, ...ub } = uw

  // ── A 준비: 보통 관리자 N (C1·C2에만 속함) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째상사533', verified: true, seal_image: null, created_at: new Date().toISOString() })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사533', verified: true, seal_image: null, created_at: new Date().toISOString() })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자533', phone: '01053300001', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  const at = new Date(Date.now() - 5 * 60e3).toISOString()
  const BODY = '🔔 일정 변경\n시작 시간이 10:00으로 바뀌었어요'
  for (const [cid, jid, co, ws] of [
    [C2, J2, '둘째상사533', [[Z1, '둘째근무자533', '01053300011'], [Z2, '둘째근무자533b', '01053300012']]],
    [C3, J3, '남의회사533', [[Y, '남의근무자533', '01053300013']]],
  ]) {
    // ✏️ 정기 개선 2026-12-26 08:35: 집결 장소를 채움 — 이 테스트는 '변경 안 읽음' 칩만 보는데, 빈 집결 장소면 이번 회차 새 칩 '집결 없음 1'이 붙어 '내일 행사'를 숨기고 360px 이름 칸을 좁힘 (예전: meeting_point 없이 { ...jl, id: jid, … })
    // ✏️ 정기 개선 2026-12-31 12:35: 시급을 10,700원으로 — 오늘(12/31)은 '내일'이 2027-01-01이라, 시드 시급(10,320원)이면 이전 회차 칩 '새해 시급 1'이 붙어 360px에서 회사 이름이 잘림 (batch363과 같은 테스트 자료 고침 · 예전: ...jl 그대로)
    await rest('jobs', 'POST', { ...jl, hourly_wage: 10700, meeting_point: '정문 앞533', id: jid, company_id: cid, company: { company_name: co }, title: `${co} 행사`, start_date: tomorrow, end_date: tomorrow, start_time: '09:00:00', end_time: '18:00:00', status: 'open', applications: ws.map(() => ({ status: 'approved' })), created_at: new Date().toISOString() })
    for (const [uid, nm, ph] of ws) {
      await rest('users', 'POST', { ...ub, id: uid, name: nm, phone: ph })
      await rest('applications', 'POST', { id: crypto.randomUUID(), job_id: jid, user_id: uid, company_id: cid, status: 'approved', available_dates: null, created_at: new Date().toISOString(), job: { ...jl, id: jid, company_id: cid, title: `${co} 행사` }, user: { id: uid, name: nm, phone: ph } })
      await rest('messages', 'POST', { id: crypto.randomUUID(), thread_user_id: uid, sender_id: N, from_admin: true, job_id: jid, company_id: cid, body: BODY, read_at: null, created_at: at })
    }
  }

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
  const chip = (p) => p.locator('[data-other-companies] form').filter({ hasText: '둘째상사533' })
  const chg = (p) => chip(p).locator('[data-other-change]')

  // ── A1. 우리 회사(C1) 홈: 다른 회사 칩 '변경 안 읽음 2' (내일 → 주황) ──
  const a = await mk(N, { company: C1 })
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const t1 = one(await chg(a).innerText().catch(() => ''))
  ok("다른 회사 칩: '변경 안 읽음 2' (내일 근무 확정자 둘 다 안 읽음)", t1 === '변경 안 읽음 2', t1)
  ok("길게 누르면 전체 뜻 (title)", (await chg(a).getAttribute('title').catch(() => '')) === '내일 근무 확정자 중 일정 변경 알림을 안 읽은 사람 2명')
  ok("같은 뜻인 '내일 행사'는 줄임", (await chip(a).locator('[data-other-tomorrow]').count()) === 0, one(await chip(a).innerText().catch(() => '')))
  const cut = await chip(a).locator('[data-other-name]').evaluate((el) => el.scrollWidth > el.clientWidth + 1).catch(() => true)
  ok('360px에서 회사 이름이 잘리지 않음', !cut)
  ok('내일 근무면 주황 (빨강 아님)', (await chg(a).getAttribute('data-other-change-today').catch(() => 'x')) === null && (await chg(a).locator('b.text-amber-600').count()) === 1)
  ok("머리말 '다른 회사에 확인할 일'", one(await a.locator('[data-other-companies]').innerText().catch(() => '')).includes('다른 회사에 확인할 일'))
  const html = await a.content()
  ok('속하지 않은 회사(남의회사533)의 이름·근무자·번호는 안 보임', !html.includes('남의회사533') && !html.includes('남의근무자533') && !html.includes('01053300013'))
  ok('다른 회사 근무자 이름·번호도 홈에 안 보임 (숫자만)', !html.includes('둘째근무자533') && !html.includes('01053300011'))
  const anim = await chg(a).evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName} ${s.animationDuration}` }).catch(() => '')
  ok('칩이 톡 나타남 (pop 0.25s)', anim === 'pop 0.25s', anim)
  const box = await chip(a).evaluate((el) => { const r = el.getBoundingClientRect(); return { w: r.width, right: r.right, vw: innerWidth } }).catch(() => null)
  ok('칩이 화면 안에 들어감', !!box && box.right <= box.vw + 1, JSON.stringify(box))
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await a.locator('[data-other-companies]').screenshot({ path: `${SHOTS}/533-other-change.png` }).catch(() => {})

  // ── A2. 한 명 읽으면 1 · 모두 읽으면 칩 없음 ──
  await rest(`messages?job_id=eq.${J2}&thread_user_id=eq.${Z1}`, 'PATCH', { read_at: new Date().toISOString() })
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const t2 = one(await chg(a).innerText().catch(() => ''))
  ok("한 명이 읽으면 '변경 안 읽음 1'", t2 === '변경 안 읽음 1', t2)
  await rest(`messages?job_id=eq.${J2}&thread_user_id=eq.${Z2}`, 'PATCH', { read_at: new Date().toISOString() })
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok("모두 읽으면 변경 칩 없음 · '내일 행사'가 다시 보임", (await chg(a).count()) === 0 && (await chip(a).locator('[data-other-tomorrow]').count()) === 1, one(await chip(a).innerText().catch(() => '(칩 없음)')))
  await rest(`messages?job_id=eq.${J2}`, 'PATCH', { read_at: null })

  // ── A3. 확정이 아니면 셈하지 않음 (지원만 한 사람) ──
  await rest(`applications?job_id=eq.${J2}&user_id=eq.${Z2}`, 'PATCH', { status: 'applied' })
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const t3 = one(await chg(a).innerText().catch(() => ''))
  ok("확정이 풀린 사람은 셈하지 않음 → '변경 안 읽음 1'", t3 === '변경 안 읽음 1', t3)
  await rest(`applications?job_id=eq.${J2}&user_id=eq.${Z2}`, 'PATCH', { status: 'approved' })

  // ── A4. 오늘 근무면 빨강 ──
  if (kHM() < '23:00') {
    await rest(`jobs?id=eq.${J2}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00' })
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const t4 = one(await chg(a).innerText().catch(() => ''))
    ok("오늘 근무: '변경 안 읽음 2' 빨강", t4 === '변경 안 읽음 2' && (await chg(a).getAttribute('data-other-change-today').catch(() => null)) === '' && (await chg(a).locator('b.text-rose-600').count()) === 1, t4)
    ok("오늘 근무면 같은 뜻인 '오늘 행사'도 줄임", (await chip(a).locator('[data-other-today]').count()) === 0, one(await chip(a).innerText().catch(() => '')))
    if (SHOTS) await a.locator('[data-other-companies]').screenshot({ path: `${SHOTS}/533-other-change-today.png` }).catch(() => {})
    // 근무가 다 끝난 공고는 셈하지 않음 (오늘 00:00~00:01)
    if (kHM() >= '00:02') {
      await rest(`jobs?id=eq.${J2}`, 'PATCH', { end_time: '00:01:00' })
      await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      ok('오늘 근무가 이미 끝났으면 칩 없음', (await chg(a).count()) === 0, one(await chip(a).innerText().catch(() => '(칩 없음)')))
    }
    await rest(`jobs?id=eq.${J2}`, 'PATCH', { start_date: tomorrow, end_date: tomorrow, start_time: '09:00:00', end_time: '18:00:00' })
  }

  // ── A5. 사흘 뒤 근무면 칩 없음 (오늘·내일만) ──
  await rest(`jobs?id=eq.${J2}`, 'PATCH', { start_date: kday(3), end_date: kday(3) })
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('사흘 뒤 근무 공고는 셈하지 않음 (오늘·내일만)', (await chg(a).count()) === 0, one(await chip(a).innerText().catch(() => '(칩 없음)')))
  await rest(`jobs?id=eq.${J2}`, 'PATCH', { start_date: tomorrow, end_date: tomorrow })

  // ── A6. 움직임 줄이기 ──
  const rm = await mk(N, { company: C1, reducedMotion: 'reduce' })
  await rm.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const anim2 = await chg(rm).evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 칩 애니메이션 없음', anim2 === 'none', anim2)
  await rm.context().close()

  // ── A7. 칩을 누르면 그 회사로 → '일정 변경 안 읽음 · 내일 근무' 할 일 (대조) ──
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await chip(a).locator('button').click()
  await a.waitForLoadState('networkidle').catch(() => {})
  await a.waitForTimeout(500)
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const todo = a.locator(`[data-todo="change-${J2}"]`)
  ok("그 회사로 바꾸면 '일정 변경 안 읽음 · 내일 근무' 할 일 2 (대조)", (await todo.count()) === 1 && /일정 변경 안 읽음/.test(await todo.innerText().catch(() => '')), one(await todo.first().innerText().catch(() => '')))
  ok('그 회사 홈에도 남의회사533 자료는 안 보임', !(await a.content()).includes('남의근무자533'))
  await a.context().close()

  // ── B 준비: 근무자 W의 확정 근무 JA(20일 뒤 09~18) · 지원만 한 근무 JQ(23일 뒤 09~18) ──
  const d20 = kday(20), d21 = kday(21), d23 = kday(23)
  const jw = (id, title, s, e, st, et, extra = {}) => ({ ...jl, id, company_id: C1, company: { company_name: c1.company_name }, title, event_name: title, start_date: s, end_date: e, start_time: st, end_time: et, status: 'open', headcount: 5, applications: [], created_at: '2026-11-01T00:00:00Z', ...extra })
  await rest('jobs', 'POST', jw(JA, '확정근무533 행사', d20, d20, '09:00:00', '18:00:00'))
  await rest('jobs', 'POST', jw(JQ, '지원근무533 행사', d23, d23, '09:00:00', '18:00:00'))
  await rest('jobs', 'POST', { ...jw(JX, '겹침533 하루 행사', d20, d20, '10:00:00', '15:00:00'), company_id: C2, company: { company_name: '둘째상사533' } })
  await rest('jobs', 'POST', jw(JM, '여러날533 행사', d20, d21, '10:00:00', '15:00:00'))
  await rest('jobs', 'POST', jw(JY, '지원겹침533 행사', d23, d23, '10:00:00', '12:00:00'))
  const shift = (id, s, e) => ({ id, start_date: s, end_date: e, start_time: '09:00:00', end_time: '18:00:00', status: 'open', company_id: C1, audience: 'worker', title: id === JA ? '확정근무533 행사' : '지원근무533 행사' })
  await rest('applications', 'POST', { id: APA, job_id: JA, user_id: W, company_id: C1, status: 'approved', available_dates: null, job: shift(JA, d20, d20), created_at: '2026-11-10T00:00:00Z' })
  await rest('applications', 'POST', { id: APQ, job_id: JQ, user_id: W, company_id: C1, status: 'applied', available_dates: null, job: shift(JQ, d23, d23), created_at: '2026-11-10T00:00:00Z' })

  const w = await mk(W)
  const cards = (p) => p.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="/jobs/"]')].map((x) => x.getAttribute('href').slice(6).split(/[?#]/)[0]))])
  const go = async (p, q) => { await p.goto(D + q, { waitUntil: 'networkidle' }); await p.waitForTimeout(400) }

  // B1. 거르기 없이: 겹치는 공고도 보이고 '시간 겹침' 표시
  await go(w, '/?n=500')
  const all = await cards(w)
  ok('거르기 없이는 겹치는 공고(JX)도 보임', all.includes(JX) && all.includes(JM) && all.includes(JY), all.length + '개')
  ok("JX 카드에 '시간 겹침' 표시 그대로", (await w.locator(`a[href^="/jobs/${JX}"] [data-clash]`).count()) >= 1)
  ok('거르기 없이는 겹침 안내 줄 없음', (await w.locator('[data-filter-clash]').count()) === 0)

  // B2. '지원 가능만': 완전히 겹치는 JX만 빠짐
  await go(w, '/?avail=1&n=500')
  const av = await cards(w)
  ok("'지원 가능만': 내 확정 근무와 모두 겹치는 하루 공고(JX)는 빠짐", !av.includes(JX))
  ok('여러 날 공고(JM)는 비는 날이 있어서 그대로', av.includes(JM))
  ok('지원만 한 근무와 겹치는 공고(JY)는 그대로 (확정 전)', av.includes(JY))
  const note = w.locator('[data-filter-clash]')
  const nt = one(await note.innerText().catch(() => ''))
  ok("안내 줄 '내 확정 근무와 겹치는 1개는 뺐어요 · 전체 보기 ›'", (await note.getAttribute('data-filter-clash').catch(() => '')) === '1' && /내 확정 근무와 겹치는 1개는 뺐어요/.test(nt) && /전체 보기 ›/.test(nt), nt)
  const na = await note.evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName} ${s.animationDuration}` }).catch(() => '')
  ok('안내 줄이 스르륵 (slide-down 0.2s)', na === 'slide-down 0.2s', na)
  const nb = await note.evaluate((el) => { const r = el.getBoundingClientRect(), l = el.querySelector('a').getBoundingClientRect(); return { h: r.height, right: l.right, vw: innerWidth, oneLine: r.height < 30 } }).catch(() => null)
  ok('안내 줄 한 줄 · 링크가 화면 안', !!nb && nb.oneLine && nb.right <= nb.vw + 1, JSON.stringify(nb))
  ok('360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) {
    await note.scrollIntoViewIfNeeded().catch(() => {})
    await w.waitForTimeout(300)
    await w.screenshot({ path: `${SHOTS}/533-home-clash.png` }).catch(() => {})
  }

  // B3. '전체 보기 ›' → 거르기 풀림, JX가 다시 보임
  await note.locator('a').click()
  await w.waitForURL((u) => !u.search.includes('avail=1'), { timeout: 8000 }).catch(() => {})
  await w.waitForLoadState('networkidle').catch(() => {})
  await w.waitForTimeout(400)
  ok("'전체 보기 ›'를 누르면 거르기가 풀림", !w.url().includes('avail=1'), w.url())

  // B4. 여러 날 공고가 남은 날 모두 겹치면 빠짐 (내 확정 근무를 이틀로 늘림)
  await rest(`applications?id=eq.${APA}`, 'PATCH', { job: shift(JA, d20, d21) })
  await rest(`jobs?id=eq.${JA}`, 'PATCH', { end_date: d21 })
  await go(w, '/?avail=1&n=500')
  const av2 = await cards(w)
  ok('여러 날 공고도 모든 날이 확정 근무와 겹치면 빠짐 (2개)', !av2.includes(JM) && !av2.includes(JX), one(await note.innerText().catch(() => '')))
  ok("안내 줄 숫자 2", (await w.locator('[data-filter-clash]').getAttribute('data-filter-clash').catch(() => '')) === '2')
  // 근무자가 그 공고에서 하루만 고른 경우 (available_dates) → 고르지 않은 날은 비어 있음
  await rest(`applications?id=eq.${APA}`, 'PATCH', { available_dates: [d20] })
  await go(w, '/?avail=1&n=500')
  const av3 = await cards(w)
  ok('확정 근무에서 고른 날만 셈 (하루만 골랐으면 여러 날 공고는 그대로)', av3.includes(JM) && !av3.includes(JX))
  await rest(`applications?id=eq.${APA}`, 'PATCH', { available_dates: null, job: shift(JA, d20, d20) })
  await rest(`jobs?id=eq.${JA}`, 'PATCH', { end_date: d20 })

  // B5. 확정이 취소되면 (cancelled) 다시 보임
  await rest(`applications?id=eq.${APA}`, 'PATCH', { status: 'cancelled' })
  await go(w, '/?avail=1&n=500')
  ok('확정을 취소하면 겹치는 공고가 다시 보이고 안내 줄 없음', (await cards(w)).includes(JX) && (await w.locator('[data-filter-clash]').count()) === 0)
  await rest(`applications?id=eq.${APA}`, 'PATCH', { status: 'approved' })

  // B6. 움직임 줄이기
  const wr = await mk(W, { reducedMotion: 'reduce' })
  await go(wr, '/?avail=1&n=500')
  const na2 = await wr.locator('[data-filter-clash]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 안내 줄 애니메이션 없음', na2 === 'none', na2)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()

  // ── 정리 ──
  for (const id of [J2, J3, JA, JQ, JX, JM, JY]) {
    for (const t of ['messages', 'applications', 'audit_log', 'audit_logs']) await rest(`${t}?job_id=eq.${id}`, 'DELETE').catch(() => {})
    await rest(`jobs?id=eq.${id}`, 'DELETE').catch(() => {})
  }
  for (const id of [Z1, Z2, Y, N]) await rest(`users?id=eq.${id}`, 'DELETE').catch(() => {})
  await rest(`company_members?user_id=eq.${N}`, 'DELETE').catch(() => {})
  for (const id of [C2, C3]) await rest(`companies?id=eq.${id}`, 'DELETE').catch(() => {})

  console.log(fails ? `\n${fails} FAILED` : '\n== batch533: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
