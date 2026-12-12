// 묶음 553 (✏️ 정기 개선 2026-12-13 04:35 KST)
// 기능·디자인 · 관리자 홈 '확정 대기 지원자' 카드도 지원자 탭처럼 같은 시간 확정이면 확정 막기
//   · 같은 시간에 이 회사 다른 공고(진행 중)에 확정된 지원자: 빨간 줄 '⛔ 같은 시간 확정 · 날짜 시간~시간 공고' (누르면 그 공고 지원자 탭)
//     + 확정 버튼 대신 누를 수 없는 '확정 불가' (보류·미선발은 그대로) · 여러 명 고르기 체크칸 data-warn '근무 겹침'
//   · 빨간 줄 0.25초 톡 · 움직임 줄이기면 없음 · 360px 한 줄 (버튼 세 칸 그대로)
//   · 대조: 겹치지 않는 지원자는 예전 확정 버튼 그대로 · 서버를 직접 불러도 같은 말로 막힘 (화면과 서버 규칙이 같음)
// 기능 · 회사 간 자료 분리 점검 29 (지난 회차 113~123 기능): 다른 회사(C2) 대표 M2에게
//   · 같은 근무자가 우리 회사(C1)에 확정된 시간은 보이지 않음 — M2 홈 대기 카드·지원자 탭에 ⛔ 줄 없음 · 우리 공고 이름 없음
//   · M2가 확정을 서버에 직접 불러도 안내에 우리 공고 이름·'같은 시간' 없음 (다른 회사 일정은 보지도 알리지도 않음)
//   · 그 뒤에도 우리 회사 홈·지원자 탭의 ⛔ 줄은 우리 공고만 가리킴 (C2 공고 이름 없음)
//   · 문의함 '오늘 근무' 줄·칩: 우리 회사에서 오늘 일하는 근무자라도 M2 문의함에는 안 보임 (대조: 우리 회사엔 보임)
//   · 홈 '근무시간 변경 답 기다림' 줄: 우리 회사 것은 M2 홈에 없음 (대조: 우리 회사엔 있음)
//   · 회사 설정 '5인 이상' 지난 30일 막대: 우리 회사 출근 기록은 M2 설정에 안 보임 (대조: 우리 회사엔 보임)
// node scripts/qa/batch553.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const AP = '33333333-0000-4000-8000-000000000011'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5530000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), M2 = id('aaaaaaaa', 1), U4 = id('bbbbbbbb', 1)
const J2 = id('cccccccc', 1), JY = id('cccccccc', 2), JX = id('cccccccc', 3)
const W2APP = id('eeeeeeee', 1), WYAPP = id('eeeeeeee', 2), APYAPP = id('eeeeeeee', 3), WXAPP = id('eeeeeeee', 4)
const ATT4 = id('dddddddd', 1), SC = id('ffffffff', 1)
const T2 = '오전 확정 행사553', TY = '오후 겹침 행사553', TX = '둘째 회사 행사553'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (폼 없는 값만)
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text: await r.text() }
    },
    { id: idOf(file, name), args },
  )

;(async () => {
  // 자정 바로 앞이면 '내일'이 테스트 중에 바뀜 → 넘어갈 때까지 기다림
  while (kHM() >= '23:55') await new Promise((r) => setTimeout(r, 15000))
  const today = kday(0), tomorrow = kday(1), yesterday = kday(-1)
  const at = new Date(Date.now() - 5 * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [apApp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${AP}`)
  const wUser = { id: W, name: uw.name, phone: uw.phone, birth_date: uw.birth_date ?? null, photo_at: uw.photo_at ?? null, member_type: uw.member_type ?? 'worker' }
  const app = (o) => ({ ...apApp, status: 'applied', held_at: null, decided_at: null, position: null, available_dates: null, message: '', created_at: at, ...o })

  // 우리 회사(C1) 내일 공고 J2(09~18시)에 W 확정 · 내일 공고 JY(12~16시)에 W·김지원 대기 → W만 겹침
  const j2 = { ...jb, id: J2, company_id: C1, title: T2, start_date: tomorrow, end_date: tomorrow, start_time: '09:00:00', end_time: '18:00:00', status: 'open', headcount: 5, hidden_fields: [], required_docs: [], applications: [{ status: 'approved' }], attendance: [], created_at: at }
  const jy = { ...jb, id: JY, company_id: C1, title: TY, start_date: tomorrow, end_date: tomorrow, start_time: '12:00:00', end_time: '16:00:00', status: 'open', headcount: 5, hidden_fields: [], required_docs: [], applications: [{ status: 'applied' }, { status: 'applied' }], attendance: [], created_at: at }
  await rest('jobs', 'POST', j2)
  await rest('jobs', 'POST', jy)
  await rest('applications', 'POST', app({ id: W2APP, job_id: J2, company_id: C1, user_id: W, status: 'approved', decided_at: at, job: j2, user: wUser }))
  await rest('applications', 'POST', app({ id: WYAPP, job_id: JY, company_id: C1, user_id: W, job: jy, user: wUser }))
  await rest('applications', 'POST', app({ id: APYAPP, job_id: JY, company_id: C1, user_id: AP, job: jy }))
  // 다른 회사 C2(대표 M2) 내일 공고 JX(10~15시)에 W 대기 — W의 C1 확정(J2)과 시간이 겹침
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째오오삼', verified: true, seal_image: null, join_code: 'ZZZZ5531', created_at: at })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘째대표553', phone: '01055300001', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M2, role: 'owner', created_at: at })
  const jx = { ...jb, id: JX, company_id: C2, company: { company_name: '주식회사 둘째오오삼' }, title: TX, start_date: tomorrow, end_date: tomorrow, start_time: '10:00:00', end_time: '15:00:00', status: 'open', headcount: 3, hidden_fields: [], required_docs: [], applications: [{ status: 'applied' }], attendance: [], created_at: at }
  await rest('jobs', 'POST', jx)
  await rest('applications', 'POST', app({ id: WXAPP, job_id: JX, company_id: C2, user_id: W, job: jx, user: wUser }))
  // W가 C2에도 문의 (M2 문의함에 W 줄이 생기게) · C1 오늘 공고 J에 근무시간 변경 답 기다림 · C1 어제 출근 기록(5인 막대)
  await rest('messages', 'POST', { id: 5530001, thread_user_id: W, sender_id: W, from_admin: false, job_id: JX, company_id: C2, body: '둘째 회사 문의553', read_at: null, created_at: at, user: { id: W, name: uw.name, phone: uw.phone }, sender: { name: uw.name }, job: { id: JX, title: TX } })
  await rest('shift_changes', 'POST', { id: SC, job_id: J, company_id: C1, user_id: W, work_date: today, status: 'pending', start_time: '09:00:00', end_time: '20:00:00', prev_start: '09:00:00', prev_end: '18:00:00', reason: null, requested_by: A, answered_at: null, answered_by: null, answer_ip: null, created_at: at, job: { start_date: base.start_date, end_date: base.end_date } })
  await rest('attendance', 'POST', { id: ATT4, job_id: J, company_id: C1, user_id: U4, work_date: yesterday, clock_in: new Date(Date.now() - 30 * 3600e3).toISOString(), clock_out: new Date(Date.now() - 25 * 3600e3).toISOString(), adj_in: null, adj_out: null, source: 'app', note: null, confirmed: false, paid: false, job: { status: 'open', title: base.title } })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const anim = (l) => l.evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName} ${s.animationDuration}` }).catch(() => '')
  // 대기 카드: 그 지원(appId)의 체크칸·확정 폼이 든 카드 (체크칸 value 또는 카드 안 공고 이름으로 찾음)
  const cardOf = (p, name, title) => p.locator('div.card', { has: p.locator('[data-dash-decide]') }).filter({ hasText: name }).filter({ hasText: title }).first()
  const home = async (p) => {
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await p.locator('[data-dash-decide]').first().waitFor({ timeout: 15000 }).catch(() => {})
  }

  try {
    // ── 1. 우리 회사 홈: W(JY 대기)는 J2와 겹침 → ⛔ 줄 + '확정 불가' · 김지원(JY)은 예전 확정 버튼 ──
    const a = await mk(A)
    await home(a)
    const wc = cardOf(a, uw.name, TY)
    const busy = wc.locator('[data-dash-busy]')
    ok('W 카드: 빨간 줄 하나 · 우리 회사 겹친 공고(J2)를 가리킴', (await wc.count()) === 1 && (await busy.count()) === 1 && (await busy.getAttribute('data-dash-busy').catch(() => '')) === J2)
    const btxt = one(await busy.textContent().catch(() => ''))
    ok("  글: '⛔ 같은 시간 확정 · M/D(요일) 09:00~18:00 오전 확정 행사553'", /^⛔ ?같은 시간 확정 · \d{1,2}\/\d{1,2}\(.\) 09:00~18:00 오전 확정 행사553$/.test(btxt), btxt)
    ok('  누르면 그 공고 지원자 탭', ((await busy.getAttribute('href').catch(() => '')) ?? '').endsWith(`/admin/jobs/${J2}?tab=apps`))
    ok('  예전 주황 줄(⚠️ 다른 근무와 겹침)은 대신 안 보임', (await wc.locator('[data-dash-clash]').count()) === 0)
    const blocked = wc.locator('[data-approve-blocked]')
    ok("  확정 버튼 대신 '확정 불가' (누를 수 없음 · aria-disabled)", (await blocked.count()) === 1 && one(await blocked.textContent().catch(() => '')) === '확정 불가' && (await blocked.getAttribute('aria-disabled').catch(() => '')) === 'true' && (await blocked.evaluate((el) => getComputedStyle(el).pointerEvents).catch(() => '')) === 'none')
    ok('  확정 폼은 없고 보류·미선발은 그대로', (await wc.locator('[data-dash-decide] form').count()) === 2 && (await wc.locator('[data-dash-decide]').getByRole('button', { name: '보류' }).count()) === 1 && (await wc.locator('[data-dash-decide]').getByRole('button', { name: '미선발' }).count()) === 1)
    // 휴대폰 카드·넓은 화면 표에 같은 체크칸이 둘 (하나는 숨김) → 모두 '근무 겹침'
    const warns = await a.locator(`input[name="app"][value="${WYAPP}"]`).evaluateAll((els) => els.map((e) => e.getAttribute('data-warn')))
    ok("  여러 명 고르기 체크칸 data-warn '근무 겹침'", warns.length >= 1 && warns.every((w) => w === '근무 겹침'), JSON.stringify(warns))
    ok('  빨간 줄 0.25초 톡', (await anim(busy)) === 'pop 0.25s', await anim(busy))
    const geo = await wc.evaluate((el) => {
      const d = el.querySelector('[data-dash-decide]').getBoundingClientRect(), bb = el.querySelector('[data-approve-blocked]').getBoundingClientRect(), r = el.querySelector('[data-dash-busy]').getBoundingClientRect()
      const t = el.querySelector('[data-dash-busy-text]')
      return { decideH: Math.round(d.height), blockedH: Math.round(bb.height), boxH: Math.round(r.height), clip: t.scrollHeight - t.clientHeight, right: Math.round(Math.max(d.right, r.right)), vw: innerWidth, kids: el.querySelector('[data-dash-decide]').children.length }
    }).catch(() => null)
    // 공고 이름까지 다 보이게 두 줄까지 (예전 지원자 탭처럼 한 줄이면 360px에서 '오전 확정…'으로 잘렸음)
    ok('  버튼 세 칸 한 줄 · 빨간 줄은 두 줄까지 공고 이름까지 다 보임 · 화면 안', !!geo && geo.kids === 3 && geo.blockedH <= 48 && geo.decideH <= 48 && geo.boxH <= 46 && geo.clip <= 1 && geo.right <= geo.vw, JSON.stringify(geo))
    const pc = cardOf(a, '김지원', TY)
    ok('대조: 김지원 카드(겹침 없음)는 빨간 줄 없음 · 예전 확정 버튼', (await pc.count()) === 1 && (await pc.locator('[data-dash-busy]').count()) === 0 && (await pc.locator('[data-approve-blocked]').count()) === 0 && (await pc.locator('[data-dash-decide]').getByRole('button', { name: '확정' }).count()) === 1)
    ok('360px 옆으로 안 밀림 (관리자 홈)', await noSide(a))
    if (SHOTS) {
      await wc.scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(500)
      await wc.screenshot({ path: `${SHOTS}/553-home-blocked.png` }).catch(() => {})
    }
    // 서버를 직접 불러도 같은 말로 막힘 (지원은 대기 그대로)
    const r0 = await call(a, 'admin', 'decideApplication', [WYAPP, 'approved', 'dashboard'])
    const [wy0] = await rest(`applications?id=eq.${WYAPP}`)
    ok("서버 직접: '같은 시간 … 「오전 확정 행사553」에 확정돼 있어요' · 지원은 대기 그대로", r0.redirect.includes('같은 시간') && r0.redirect.includes(`「${T2}」`) && wy0.status === 'applied', `${r0.redirect.slice(-90)} / ${wy0.status}`)
    // 지원자 탭도 같은 사람을 막음 (서버와 같은 규칙)
    await a.goto(`${D}/admin/jobs/${JY}?tab=apps`, { waitUntil: 'networkidle' })
    ok('대조: 지원자 탭도 W를 J2로 막음', (await a.locator(`[data-app-busy="${J2}"]`).count()) >= 1)
    await a.context().close()

    // 움직임 줄이기: 빨간 줄은 그대로 · 톡 없음
    const rm = await mk(A, { reducedMotion: 'reduce' })
    await home(rm)
    const rbusy = cardOf(rm, uw.name, TY).locator('[data-dash-busy]')
    ok('움직임 줄이기: 빨간 줄 보임 · 움직임 없음', (await rbusy.count()) === 1 && (await anim(rbusy)).startsWith('none'), await anim(rbusy))
    await rm.context().close()

    // ── 2. 자료 분리 29: 다른 회사 대표 M2 ──
    const m2 = await mk(M2)
    await home(m2)
    let html = await m2.content()
    const xc = cardOf(m2, uw.name, TX)
    ok('M2 홈: W(둘째 회사 공고) 대기 카드 있음 · ⛔ 줄·확정 불가 없음 · 확정 버튼 그대로', (await xc.count()) === 1 && (await xc.locator('[data-dash-busy]').count()) === 0 && (await xc.locator('[data-approve-blocked]').count()) === 0 && (await xc.locator('[data-dash-decide]').getByRole('button', { name: '확정' }).count()) === 1)
    ok('M2 홈: 우리 회사 공고 이름(오전·오후 행사)·근무시간 변경 줄 없음', !html.includes(T2) && !html.includes(TY) && (await m2.locator(`[data-todo="shift-${J}"]`).count()) === 0)
    await m2.goto(`${D}/admin/jobs/${JX}?tab=apps`, { waitUntil: 'networkidle' })
    html = await m2.content()
    ok('M2 지원자 탭: ⛔ 줄 없음 · 우리 공고 이름 없음', (await m2.locator('[data-app-busy]').count()) === 0 && !html.includes(T2))
    await m2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const r1 = await call(m2, 'admin', 'decideApplication', [WXAPP, 'approved', 'dashboard'])
    const [wx1] = await rest(`applications?id=eq.${WXAPP}`)
    ok("M2가 확정을 직접 불러도 안내에 우리 공고 이름·'같은 시간' 없음", !r1.redirect.includes(T2) && !r1.redirect.includes('같은 시간') && !r1.text.includes(T2), `${r1.redirect.slice(-60)} · 지원 ${wx1?.status}`)
    // 문의함 '오늘 근무': W는 우리 회사(J)에서 오늘 근무 중이지만 M2 문의함엔 안 보임
    await m2.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    html = await m2.content()
    ok("M2 문의함: W 줄 있음 · '오늘 근무' 줄·칩 없음", html.includes('둘째 회사 문의553') && (await m2.locator('[data-inbox-today]').count()) === 0 && (await m2.locator('[data-inbox-today-chip]').count()) === 0)
    // 회사 설정 '5인 이상' 막대: C2는 출근 기록 없음
    await m2.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    ok("M2 설정: '5인 이상' 지난 30일 막대 없음 (우리 회사 출근 기록 안 셈)", (await m2.locator('[data-five-plus]').count()) === 0)
    await m2.context().close()

    // ── 3. 대조: 우리 회사 대표 A ──
    const a2 = await mk(A)
    await home(a2)
    html = await a2.content()
    const wc2 = cardOf(a2, uw.name, TY)
    ok('M2 확정 뒤에도 우리 홈 ⛔ 줄은 우리 공고(J2)만 · 둘째 회사 공고 이름 없음', (await wc2.locator('[data-dash-busy]').getAttribute('data-dash-busy').catch(() => '')) === J2 && !html.includes(TX))
    ok("대조: 우리 홈엔 '근무시간 변경 답 기다림' 줄 있음", (await a2.locator(`[data-todo="shift-${J}"]`).count()) === 1)
    await a2.goto(`${D}/admin/jobs/${JY}?tab=apps`, { waitUntil: 'networkidle' })
    html = await a2.content()
    ok('대조: 우리 지원자 탭 ⛔ 줄도 J2만 · 둘째 회사 공고 이름 없음', (await a2.locator(`[data-app-busy="${J2}"]`).count()) >= 1 && (await a2.locator(`[data-app-busy="${JX}"]`).count()) === 0 && !html.includes(TX))
    await a2.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    html = await a2.content()
    ok("대조: 우리 문의함엔 W '오늘 근무' 줄 있음 · 둘째 회사 문의 글 없음", (await a2.locator('[data-inbox-today]').count()) >= 1 && !html.includes('둘째 회사 문의553'))
    await a2.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    ok("대조: 우리 설정엔 '5인 이상' 막대 있음 (어제 기록 1명 이상)", (await a2.locator('[data-five-plus]').count()) === 1 && Number((await a2.locator('[data-five-plus]').getAttribute('data-worked').catch(() => '0')) ?? 0) >= 1)
    await a2.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const j of [J2, JY, JX]) {
      for (const t of ['applications', 'signed_docs', 'attendance']) for (const x of (await rest(`${t}?job_id=eq.${j}`)) ?? []) await rest(`${t}?id=eq.${x.id}`, 'DELETE')
      await rest(`jobs?id=eq.${j}`, 'DELETE')
    }
    for (const x of (await rest(`messages?company_id=eq.${C2}`)) ?? []) await rest(`messages?id=eq.${x.id}`, 'DELETE')
    for (const x of (await rest(`messages?job_id=eq.${JY}`)) ?? []) await rest(`messages?id=eq.${x.id}`, 'DELETE')
    await rest(`shift_changes?id=eq.${SC}`, 'DELETE')
    await rest(`attendance?id=eq.${ATT4}`, 'DELETE')
    await rest(`company_members?user_id=eq.${M2}`, 'DELETE')
    await rest(`users?id=eq.${M2}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
  }
  console.log(fails ? `== batch553: ${fails} FAIL` : '== batch553: ALL PASS')
  process.exit(fails ? 1 : 0)
})()
