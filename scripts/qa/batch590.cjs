// 묶음 590 (정기 개선 2026-12-18 06:35 KST)
// · 대화 버튼 '이미 한 일' 표시 — 담당자가 보낸 계좌 등록·얼굴 사진·서류 서명·근무시간 변경 답 버튼
//   - 근무자: 이미 했으면 흰 버튼 + 초록 ✓ + '계좌 등록했어요 · 바꾸기 ›' / '사진 올렸어요 · 바꾸기 ›' / '서명 다 했어요 · 보기 ›' / '변경에 답했어요 · 보기 ›' (누르면 예전처럼 그 화면)
//   - 담당자: '버튼' 꼬리표 대신 초록 '✓ 등록함 / ✓ 올림 / ✓ 서명 끝 / ✓ 답함'
//   - 아직 안 했으면 예전 버튼 그대로 · 알림 켜기 같은 다른 버튼은 늘 예전 그대로
//   - ✓ 0.25초 톡 (움직임 줄이기면 없음)
// · 회사 분리: 서명·근무시간 답은 그 회사 것만 셈 (다른 회사 서류·변경 요청으로 이 회사 버튼이 '끝'이 되지 않음 · 그 반대도)
//   - 서류·변경 요청이 하나도 없으면 '끝'이 아님
// · 360px 옆으로 안 밀림 · 자바스크립트 오류 없음
// node scripts/qa/batch590.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5900000 + n).toString(16).padStart(12, '0')}`
const W2 = id('bbbbbbbb', 2), C2 = id('99999999', 1), A2 = id('aaaaaaaa', 1), J2 = id('cccccccc', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const today = kday(0), tomorrow = kday(1)
  const at = new Date(Date.now() - 60 * 60e3).toISOString()
  const ago = (m) => new Date(Date.now() - m * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const { applications: _a, attendance: _t, ...jb } = base
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const [wApp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const docs0 = await rest(`signed_docs?user_id=eq.${W}`)
  const docT = docs0[0]
  // 시작: W는 얼굴 사진 있음 · 계좌 없음 / 우리 회사(C1) 서류는 서명 안 한 것이 있음 / C1 근무시간 변경은 답함(agreed)
  await rest(`users?id=eq.${W}`, 'PATCH', { photo_at: at, bank_account_enc: null })
  const shift = (n, co, job, status) => ({ id: id('ffffffff', n), job_id: job, company_id: co, user_id: W, work_date: today, status, start_time: '09:00:00', end_time: '19:00:00', prev_start: '09:00:00', prev_end: '18:00:00', reason: null, requested_by: A, answered_at: status === 'pending' ? null : at, answered_by: status === 'pending' ? null : W, answer_ip: null, created_at: at, job: { start_date: today, end_date: today } })
  await rest('shift_changes', 'POST', shift(1, C1, J, 'agreed'))
  // 다른 회사 C2: W 확정(내일) · C2 서류는 서명 안 함 · C2 근무시간 변경은 답 기다림
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째회사오구공', verified: true, seal_image: null, join_code: 'ZZZZ5901', created_at: at })
  await rest('users', 'POST', { ...ua, id: A2, name: '둘째관리자590', phone: '01059000099', is_super: false, created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: A2, role: 'owner', created_at: at })
  await rest('jobs', 'POST', { ...jb, id: J2, company_id: C2, company: { company_name: '둘째회사오구공' }, title: '둘째회사 행사590', start_date: tomorrow, end_date: tomorrow, start_time: '09:00:00', end_time: '18:00:00', created_at: at })
  await rest('applications', 'POST', { ...wApp, id: id('eeeeeeee', 1), job_id: J2, job: { ...wApp.job, id: J2, company_id: C2, title: '둘째회사 행사590', start_date: tomorrow, end_date: tomorrow }, user_id: W, company_id: C2, status: 'approved', available_dates: null, created_at: at, decided_at: at })
  await rest('signed_docs', 'POST', { ...docT, id: id('dddddddd', 1), job_id: J2, company_id: C2, user_id: W, title: '둘째회사 계약서590', status: 'pending', signed_at: null, created_at: at })
  await rest('shift_changes', 'POST', shift(2, C2, J2, 'pending'))
  // W2: 서류·변경 요청이 하나도 없고 사진·계좌도 없음
  await rest('users', 'POST', { ...ub, id: W2, name: '처음오구공', phone: '01059000002', photo_at: null, bank_account_enc: null, created_at: at })
  await rest('applications', 'POST', { ...wApp, id: id('eeeeeeee', 2), user_id: W2, status: 'approved', available_dates: null, created_at: at, decided_at: at })

  let mid = 5900000
  const msg = (u, body, { co = C1, mins = 5, admin = A, name = '담당자590' } = {}) => ({ id: ++mid, thread_user_id: u, sender_id: admin, from_admin: true, job_id: null, company_id: co, body, read_at: null, created_at: ago(mins), sender: { name } })
  const B1 = '계좌와 사진을 확인해 주세요\n::b:account::\n::b:photo::\n::b:push::'
  const B2 = '서류와 근무시간도 확인해 주세요\n::b:sign::\n::b:shift::'
  await rest('messages', 'POST', msg(W, B1, { mins: 6 }))
  await rest('messages', 'POST', msg(W, B2, { mins: 5 }))
  await rest('messages', 'POST', msg(W, B2, { co: C2, admin: A2, name: '둘째관리자590', mins: 4 }))
  await rest('messages', 'POST', msg(W2, B1, { mins: 6 }))
  await rest('messages', 'POST', msg(W2, B2, { mins: 5 }))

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
  const btn = (p, k) => p.locator(`[data-chat-button="${k}"]`).last()
  const isDone = async (p, k) => (await btn(p, k).getAttribute('data-chat-done').catch(() => null)) !== null
  const txt = async (p, k) => one(await btn(p, k).innerText().catch(() => ''))
  const doneTag = async (p, k) => one(await btn(p, k).locator('[data-chat-done]').innerText().catch(() => ''))

  try {
    // ── 1. 근무자 (C1 대화): 사진·근무시간 답은 '했어요' · 계좌·서명은 예전 버튼 · 알림 켜기는 늘 예전
    const w = await mk(W)
    await open(w, `/me/chat?co=${C1}`)
    await btn(w, 'photo').waitFor({ timeout: 15000 }).catch(() => {})
    ok("사진: '✓ 사진 올렸어요 · 바꾸기 ›' (흰 버튼 · 초록 테두리)", (await isDone(w, 'photo')) && (await txt(w, 'photo')) === '사진 올렸어요 바꾸기 ›' && /bg-white/.test((await btn(w, 'photo').getAttribute('class')) ?? '') && /ring-emerald-200/.test((await btn(w, 'photo').getAttribute('class')) ?? ''), await txt(w, 'photo'))
    ok('사진: 눌러도 예전처럼 프로필 사진 칸으로', (await btn(w, 'photo').getAttribute('href')) === '/me/profile#photo')
    ok("근무시간 답: '변경에 답했어요 · 보기 ›' (다른 회사 C2의 답 기다림은 안 셈)", (await isDone(w, 'shift')) && (await txt(w, 'shift')) === '변경에 답했어요 보기 ›' && (await btn(w, 'shift').getAttribute('href')) === '/me#shift-ask', await txt(w, 'shift'))
    ok('계좌 없음 → 예전 파란 버튼 그대로', !(await isDone(w, 'account')) && /bg-brand-600/.test((await btn(w, 'account').getAttribute('class')) ?? ''), await txt(w, 'account'))
    ok('C1 서류 서명 안 함 → 서명 버튼 예전 그대로', !(await isDone(w, 'sign')) && /bg-brand-600/.test((await btn(w, 'sign').getAttribute('class')) ?? ''))
    ok('알림 켜기 버튼은 늘 예전 그대로', (await w.locator('[data-chat-button="push"]').count()) === 1 && !(await isDone(w, 'push')))
    const icon = btn(w, 'photo').locator('span').first()
    ok('✓ 0.25초 톡 (0.12초 뒤)', (await icon.evaluate((el) => `${getComputedStyle(el).animationName !== 'none'}|${getComputedStyle(el).animationDuration}|${getComputedStyle(el).animationDelay}`).catch(() => '')) === 'true|0.25s|0.12s')
    ok('360px 옆으로 안 밀림 (근무자)', await noSide(w))
    if (SHOTS) { await btn(w, 'shift').scrollIntoViewIfNeeded().catch(() => {}); await w.waitForTimeout(400); await w.screenshot({ path: `${SHOTS}/590-worker-mixed.png` }).catch(() => {}) }

    // ── 2. 담당자 (C1): '✓ 올림' · '✓ 답함' · 나머지는 '버튼'
    const a = await mk(A)
    await open(a, `/admin/chat/${W}`)
    await btn(a, 'photo').waitFor({ timeout: 15000 }).catch(() => {})
    ok("담당자: 사진 '✓ 올림' · 근무시간 '✓ 답함'", (await doneTag(a, 'photo')) === '✓ 올림' && (await doneTag(a, 'shift')) === '✓ 답함', `${await doneTag(a, 'photo')} / ${await doneTag(a, 'shift')}`)
    ok("담당자: 계좌·서명은 '버튼' 그대로", (await btn(a, 'account').locator('[data-chat-done]').count()) === 0 && /버튼$/.test(await txt(a, 'account')) && (await btn(a, 'sign').locator('[data-chat-done]').count()) === 0 && /버튼$/.test(await txt(a, 'sign')))
    ok('담당자: 꼬리표 위 말 (이미 했어요)', /^근무자가 이미 했어요/.test((await btn(a, 'photo').getAttribute('title')) ?? ''))
    ok('360px 옆으로 안 밀림 (담당자)', await noSide(a))
    if (SHOTS) { await btn(a, 'shift').scrollIntoViewIfNeeded().catch(() => {}); await a.waitForTimeout(400); await a.screenshot({ path: `${SHOTS}/590-admin-mixed.png` }).catch(() => {}) }

    // ── 3. 계좌 등록 + C1 서류 모두 서명 → 네 버튼 다 '했어요'
    await rest(`users?id=eq.${W}`, 'PATCH', { bank_account_enc: 'qa-placeholder' })
    await rest(`signed_docs?user_id=eq.${W}&company_id=eq.${C1}&status=eq.pending`, 'PATCH', { status: 'signed', signed_at: at })
    await open(w, `/me/chat?co=${C1}`)
    await btn(w, 'account').waitFor({ timeout: 15000 }).catch(() => {})
    ok("계좌: '계좌 등록했어요 · 바꾸기 ›' → 계좌 칸", (await isDone(w, 'account')) && (await txt(w, 'account')) === '계좌 등록했어요 바꾸기 ›' && (await btn(w, 'account').getAttribute('href')) === '/me/profile#bank_account', await txt(w, 'account'))
    ok("서명: '서명 다 했어요 · 보기 ›' (C2 서명 안 한 서류는 안 셈)", (await isDone(w, 'sign')) && (await txt(w, 'sign')) === '서명 다 했어요 보기 ›', await txt(w, 'sign'))
    ok('알림 켜기는 여전히 예전 그대로', !(await isDone(w, 'push')))
    if (SHOTS) { await btn(w, 'shift').scrollIntoViewIfNeeded().catch(() => {}); await w.waitForTimeout(400); await w.screenshot({ path: `${SHOTS}/590-worker-all.png` }).catch(() => {}) }
    await open(a, `/admin/chat/${W}`)
    await btn(a, 'account').waitFor({ timeout: 15000 }).catch(() => {})
    ok("담당자: '✓ 등록함' · '✓ 올림' · '✓ 서명 끝' · '✓ 답함'", [await doneTag(a, 'account'), await doneTag(a, 'photo'), await doneTag(a, 'sign'), await doneTag(a, 'shift')].join('|') === '✓ 등록함|✓ 올림|✓ 서명 끝|✓ 답함')
    if (SHOTS) { await btn(a, 'shift').scrollIntoViewIfNeeded().catch(() => {}); await a.waitForTimeout(400); await a.screenshot({ path: `${SHOTS}/590-admin-all.png` }).catch(() => {}) }

    // ── 4. 회사 분리: C2 대화는 C2 서류(서명 안 함)·C2 변경(답 기다림)으로만 → '했어요' 아님
    await open(w, `/me/chat?co=${C2}`)
    await btn(w, 'sign').waitFor({ timeout: 15000 }).catch(() => {})
    ok('C2 대화: 서명·근무시간 버튼은 예전 그대로 (C1에서 다 했어도)', !(await isDone(w, 'sign')) && !(await isDone(w, 'shift')) && (await w.locator('[data-chat-done]').count()) === 0)
    const c = await mk(A2, { company: C2 })
    await open(c, `/admin/chat/${W}`)
    await btn(c, 'sign').waitFor({ timeout: 15000 }).catch(() => {})
    ok("C2 담당자: '버튼' 그대로 · ✓ 없음", (await c.locator('[data-chat-done]').count()) === 0 && /버튼$/.test(await txt(c, 'sign')) && /버튼$/.test(await txt(c, 'shift')))
    // 그 반대: C2를 다 하고 C1에 새 서류(서명 안 함) → C2는 '했어요', C1 서명은 예전으로
    await rest(`signed_docs?id=eq.${id('dddddddd', 1)}`, 'PATCH', { status: 'signed', signed_at: at })
    await rest(`shift_changes?id=eq.${id('ffffffff', 2)}`, 'PATCH', { status: 'agreed', answered_at: at, answered_by: W })
    await rest('signed_docs', 'POST', { ...docT, id: id('dddddddd', 2), job_id: J, company_id: C1, user_id: W, title: '새 서류590', status: 'pending', signed_at: null, created_at: at })
    await open(c, `/admin/chat/${W}`)
    await btn(c, 'sign').waitFor({ timeout: 15000 }).catch(() => {})
    ok("C2 담당자: C2를 다 하면 '✓ 서명 끝' · '✓ 답함'", (await doneTag(c, 'sign')) === '✓ 서명 끝' && (await doneTag(c, 'shift')) === '✓ 답함')
    await open(a, `/admin/chat/${W}`)
    await btn(a, 'sign').waitFor({ timeout: 15000 }).catch(() => {})
    ok("C1 담당자: C1에 새 서류가 생기면 서명은 다시 '버튼' (근무시간은 '✓ 답함')", (await btn(a, 'sign').locator('[data-chat-done]').count()) === 0 && (await doneTag(a, 'shift')) === '✓ 답함')
    await open(w, `/me/chat?co=${C1}`)
    await btn(w, 'sign').waitFor({ timeout: 15000 }).catch(() => {})
    ok('근무자 C1: 서명 버튼 다시 예전 그대로', !(await isDone(w, 'sign')) && (await isDone(w, 'account')))

    // ── 5. 서류·변경 요청이 하나도 없고 사진·계좌도 없음 → 다 예전 버튼
    const w2 = await mk(W2)
    await open(w2, `/me/chat?co=${C1}`)
    await btn(w2, 'sign').waitFor({ timeout: 15000 }).catch(() => {})
    ok('W2: 네 버튼 모두 예전 그대로 (없으면 끝이 아님)', (await w2.locator('[data-chat-button]').count()) >= 5 && (await w2.locator('[data-chat-done]').count()) === 0)
    await open(a, `/admin/chat/${W2}`)
    await btn(a, 'sign').waitFor({ timeout: 15000 }).catch(() => {})
    ok("담당자 W2: ✓ 없음 · 모두 '버튼'", (await a.locator('[data-chat-done]').count()) === 0)

    // ── 6. 움직임 줄이기: ✓ 톡 없음
    const r = await mk(W, { reducedMotion: 'reduce' })
    await open(r, `/me/chat?co=${C1}`)
    await btn(r, 'photo').waitFor({ timeout: 15000 }).catch(() => {})
    ok('움직임 줄이기: ✓ 톡 없음', (await btn(r, 'photo').locator('span').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => 'missing')) === 'none')

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
