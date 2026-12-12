// ✏️ 새 파일 · 묶음 549 (사용자 요청 2026-12-12 "근무변경 답 기다림 실질적으로 3명인데 두번하니까 6명으로 떠 · 연동 되게해줘")
// 하루짜리 공고에 '전체 일정' 요청과 '그날만' 요청이 같은 사람에게 둘 다 답 기다림이면 같은 질문으로 봄
// ① 관리자 홈 '근무시간 변경 답 기다림'은 요청 수가 아니라 사람 수 (예전: 3명에게 두 번 → 6명)
// ② 근무자 '내 근무'는 새 요청 카드 하나만 · 아래 탭 배지도 1 · 한 번 답하면 예전 요청도 정리 (근무자·현장 담당자 답 모두)
// ③ 하루짜리 공고에 '그날만' 요청을 새로 보내면 답 기다리던 '전체 일정' 요청은 대체 · 여러 날 공고는 예전처럼 둘 다 남음
// ④ 다른 회사 요청은 세지도 않고 고치지도 못함
// node scripts/qa/batch549.cjs <default 앱> <default 가짜> <shots>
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
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5490000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const U = (n) => id('bbbbbbbb', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args, form) =>
  p.evaluate(
    async ({ id, args, form }) => {
      const headers = { 'Next-Action': id, Accept: 'text/x-component' }
      let body
      if (form) {
        body = new FormData()
        for (const [k, v] of Object.entries(form)) for (const x of [].concat(v)) body.append(`_1_${k}`, x)
        body.append('0', JSON.stringify([...args, '$K1']))
      } else {
        body = JSON.stringify(args)
        headers['Content-Type'] = 'text/plain;charset=UTF-8'
      }
      const r = await fetch(location.pathname, { method: 'POST', headers, body })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text: await r.text() }
    },
    { id: idOf(file, name), args, form },
  )

;(async () => {
  const tm = kday(1)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째549', verified: true, seal_image: null, join_code: null, created_at: at })
  const jobs = [], users = []
  const job = async (n, co, title, s, e) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: co === C1 ? '주식회사 테스트' : '둘째549' }, title, status: 'open', start_date: s, end_date: e, start_time: '09:00:00', end_time: '18:00:00', headcount: 10, auto_approve: false, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
    jobs.push(jid)
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const JS = await job(1, C1, '하루 행사549', tm, tm)
  const JM = await job(2, C1, '여러 날549', tm, kday(3))
  const JZ = await job(3, C2, '남의 회사549', tm, tm)
  const person = async (n, name) => {
    const uid = U(n)
    await rest('users', 'POST', { ...uw, id: uid, name, phone: `010549000${String(n).padStart(2, '0')}`, nickname: null, photo_at: uw.photo_at ?? at, careers: [], created_at: '2026-09-01T00:00:00Z' })
    users.push(uid)
    return uid
  }
  let an = 0
  const app = async (jobRow, uid) => {
    await rest('applications', 'POST', { id: id('eeeeeeee', ++an), job_id: jobRow.id, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: jobRow, user: { id: uid, name: 'x', phone: '0' } })
  }
  let sn = 0
  const ask = async (jobRow, uid, workDate, min, extra = {}) => {
    const sid = id('ffffffff', ++sn)
    await rest('shift_changes', 'POST', { id: sid, job_id: jobRow.id, company_id: jobRow.company_id, user_id: uid, work_date: workDate, status: 'pending', start_time: '09:00:00', end_time: '19:00:00', prev_start: '09:00:00', prev_end: '18:00:00', reason: null, requested_by: A, answered_at: null, answered_by: null, answer_ip: null, created_at: ago(min), job: { start_date: jobRow.start_date, end_date: jobRow.end_date }, ...extra })
    return sid
  }
  const rowsOf = async (uid, jid) => ((await rest(`shift_changes?user_id=eq.${uid}&job_id=eq.${jid}`)) ?? []).sort((x, y) => x.created_at.localeCompare(y.created_at))
  // 가짜 DB엔 회사·공고 칸을 채우는 장치가 없어서 새로 생긴 요청에 넣어 둠 (실제 DB는 채워져 있음)
  const fill = async (jobRow) => {
    for (const r of (await rest(`shift_changes?job_id=eq.${jobRow.id}`)) ?? []) if (!r.company_id) await rest(`shift_changes?id=eq.${r.id}`, 'PATCH', { company_id: jobRow.company_id, job: { start_date: jobRow.start_date, end_date: jobRow.end_date } })
  }
  // 하루 행사: 세 사람에게 '전체 일정'(30분 전) + '그날만'(10분 전) 두 번 — 사용자 화면과 같은 모양
  const X1 = await person(1, '하나549'), X2 = await person(2, '둘549'), X3 = await person(3, '셋549')
  const X4 = await person(4, '넷549') // '전체 일정' 하나만 → 관리자가 '그날만' 요청을 새로 보냄
  const Y1 = await person(5, '여럿549') // 여러 날 공고: 두 요청 모두 남음
  const Y2 = await person(6, '여럿둘549') // 여러 날 공고: '그날만' 새 요청이 '전체 일정'을 대체하지 않음
  const Z = await person(7, '남회사549')
  const old = {}, neu = {}
  for (const u of [X1, X2, X3]) {
    await app(JS, u)
    old[u] = await ask(JS, u, null, 30)
    neu[u] = await ask(JS, u, tm, 10)
  }
  await app(JS, X4)
  const oldX4 = await ask(JS, X4, null, 20)
  await app(JM, Y1)
  await ask(JM, Y1, null, 30)
  await ask(JM, Y1, tm, 10)
  await app(JM, Y2)
  const oldY2 = await ask(JM, Y2, null, 20)
  await app(JZ, Z)
  const zAsk = await ask(JZ, Z, tm, 5, { requested_by: null })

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
  const todoN = async (p, jid) => one(await p.locator(`[data-todo="shift-${jid}"] b`).last().textContent().catch(() => ''))
  const home = async (p) => { await p.goto(`${D}/admin`, { waitUntil: 'networkidle' }) }

  try {
    // ── 1. 관리자 홈: 사람 수로 셈 ──
    const ad = await mk(A)
    await home(ad)
    const rowT = one(await ad.locator(`[data-todo="shift-${JS.id}"]`).textContent().catch(() => ''))
    ok("하루 행사: 세 사람에게 두 번 보낸 요청 → '근무시간 변경 답 기다림 · 하루 행사549 4명' (예전: 7명 · 넷549 포함)", rowT.includes('근무시간 변경 답 기다림 · 하루 행사549') && (await todoN(ad, JS.id)) === '4명', `${rowT} | ${await todoN(ad, JS.id)}`)
    ok('여러 날 공고도 사람 수 (두 사람 · 요청 3개 → 2명)', (await todoN(ad, JM.id)) === '2명', await todoN(ad, JM.id))
    ok('다른 회사 요청은 세지 않음', !(await ad.content()).includes('남의 회사549'))
    ok('360px: 옆으로 밀리지 않음', await noSide(ad))
    if (SHOTS) {
      await ad.locator(`[data-todo="shift-${JS.id}"]`).scrollIntoViewIfNeeded().catch(() => {})
      await ad.waitForTimeout(350)
      await ad.screenshot({ path: `${SHOTS}/549-home-people.png` })
    }

    // ── 2. 근무자: 카드 하나 · 배지 1 ──
    const w1 = await mk(X1)
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const cards = w1.locator('#shift-ask [data-shift-answer-btns]')
    const secT = one(await w1.locator('#shift-ask').textContent().catch(() => ''))
    ok("하나549 '내 근무': 같은 질문 두 요청 → 새 요청 카드 하나만 (그날 날짜로)", (await cards.count()) === 1 && !secT.includes('전체 일정'), `${await cards.count()} | ${secT.slice(0, 120)}`)
    ok("아래 탭 '내 근무' 배지 1 (예전: 2)", one(await w1.locator('[data-nav-badge="todo"]').textContent().catch(() => '')) === '1', one(await w1.locator('[data-nav-badge="todo"]').textContent().catch(() => '')))
    ok('360px: 옆으로 밀리지 않음', await noSide(w1))
    if (SHOTS) {
      await w1.locator('#shift-ask').scrollIntoViewIfNeeded().catch(() => {})
      await w1.waitForTimeout(350)
      await w1.screenshot({ path: `${SHOTS}/549-me-one-card.png` })
    }
    // 한 번 답하면 두 요청 모두 끝
    await Promise.all([w1.waitForURL(/[?&]m=/, { timeout: 20000 }).catch(() => {}), w1.locator('#shift-ask button', { hasText: '네, 계속할게요' }).first().click()])
    await w1.waitForLoadState('networkidle').catch(() => {})
    const r1 = await rowsOf(X1, JS.id)
    ok("'네, 계속할게요' 한 번: 새 요청은 동의 · 예전 '전체 일정' 요청은 정리됨 (답 기다림 0)", r1.find((x) => x.id === neu[X1])?.status === 'agreed' && r1.find((x) => x.id === old[X1])?.status === 'superseded' && r1.every((x) => x.status !== 'pending'), JSON.stringify(r1.map((x) => x.status)))
    ok("답한 뒤 '근무시간이 바뀌었어요' 칸과 배지가 사라짐", (await w1.locator('#shift-ask').count()) === 0 && (await w1.locator('[data-nav-badge="todo"]').count()) === 0)
    await w1.context().close()

    // 여러 날 공고: 예전처럼 두 카드
    const wy = await mk(Y1)
    await wy.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('대조: 여러 날 공고의 전체 일정 + 그날만 요청은 둘 다 보임 (다른 질문)', (await wy.locator('#shift-ask [data-shift-answer-btns]').count()) === 2 && one(await wy.locator('[data-nav-badge="todo"]').textContent().catch(() => '')) === '2')
    await wy.context().close()

    // ── 3. 현장 담당자가 대신 동의해도 예전 요청 정리 ──
    await ad.goto(`${D}/admin/jobs/${JS.id}?tab=att&date=${tm}`, { waitUntil: 'networkidle' })
    await call(ad, 'admin', 'answerShiftByAdmin', [neu[X2]])
    const r2 = await rowsOf(X2, JS.id)
    ok("현장에서 받은 동의 기록: 새 요청 동의 · 예전 요청 정리", r2.find((x) => x.id === neu[X2])?.status === 'agreed' && r2.find((x) => x.id === old[X2])?.status === 'superseded', JSON.stringify(r2.map((x) => x.status)))
    // 다른 회사 요청은 대신 동의할 수 없음
    await call(ad, 'admin', 'answerShiftByAdmin', [zAsk])
    ok('다른 회사 요청을 억지로 동의: 그대로 답 기다림', ((await rest(`shift_changes?id=eq.${zAsk}`)) ?? [])[0]?.status === 'pending')

    // ── 4. 하루짜리 공고에 '그날만' 요청을 새로 보내면 '전체 일정' 요청은 대체 ──
    const c4 = await call(ad, 'admin', 'changeShift', [JS.id, null], { scope: tm, start_time: '10:00', end_time: '19:00', reason: '', uid: [X4] })
    await fill(JS)
    const r4 = await rowsOf(X4, JS.id)
    ok("'그날만' 새 요청: 넷549의 '전체 일정' 요청은 대체 · 새 요청 하나만 답 기다림", r4.find((x) => x.id === oldX4)?.status === 'superseded' && r4.filter((x) => x.status === 'pending').length === 1 && r4.find((x) => x.status === 'pending')?.work_date === tm, `${JSON.stringify(r4.map((x) => [x.work_date, x.status]))} ${c4.redirect.slice(-60)}`)
    ok('고르지 않은 사람(셋549) 요청은 그대로', (await rowsOf(X3, JS.id)).filter((x) => x.status === 'pending').length === 2)
    const c5 = await call(ad, 'admin', 'changeShift', [JM.id, null], { scope: tm, start_time: '10:00', end_time: '19:00', reason: '', uid: [Y2] })
    await fill(JM)
    const r5 = await rowsOf(Y2, JM.id)
    ok("대조: 여러 날 공고는 '그날만' 새 요청이 '전체 일정'을 대체하지 않음", r5.find((x) => x.id === oldY2)?.status === 'pending' && r5.filter((x) => x.status === 'pending').length === 2, `${JSON.stringify(r5.map((x) => [x.work_date, x.status]))} ${c5.redirect.slice(-60)}`)

    // ── 5. 홈 숫자도 따라감: 하나·둘 답함 → 셋549·넷549 = 2명 ──
    await home(ad)
    ok("답한 사람은 빠짐: '하루 행사549 2명'", (await todoN(ad, JS.id)) === '2명', await todoN(ad, JS.id))
    await ad.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const u of users) {
      for (const x of (await rest(`shift_changes?user_id=eq.${u}`)) ?? []) await rest(`shift_changes?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`attendance?user_id=eq.${u}`)) ?? []) await rest(`attendance?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`applications?user_id=eq.${u}`)) ?? []) await rest(`applications?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`messages?thread_user_id=eq.${u}`)) ?? []) await rest(`messages?id=eq.${x.id}`, 'DELETE')
      await rest(`users?id=eq.${u}`, 'DELETE')
    }
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
