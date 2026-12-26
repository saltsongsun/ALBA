// ✏️ 새 파일 · 묶음 548 (사용자 요청 2026-12-12 "조수민 박서건 왜 근무종료로 뜨는지 확인해줘 · 둘은 출근 버튼을 몰라서 출근도 안눌렀어")
// 원인: 담당자가 아침에 '수기로 출퇴근 등록'으로 출근을 넣을 때 퇴근 칸에 공고 종료 시각(18:00)이 미리 채워져 있어 바로 '근무 종료' 기록이 됨
// ① 수기 등록: 이날 근무가 아직 안 끝났으면 퇴근 칸을 비워 둠 + '퇴근은 비워 두면 근무 중으로 기록돼요' (끝난 날은 예전처럼 종료 시각)
// ② 서버: 아직 오지 않은 퇴근 시각은 넣지 않고 '근무 중'으로 (수기 등록 · 기록 고치기 · 여러 명 시간 고치기) — 지난 시각은 예전 그대로
// ③ 이미 미래 퇴근이 적힌 기록: 관리자 줄 '퇴근 HH:MM이 미리 적혀 있어요 · ↩ 근무 중으로' (호박색 · 톡) · 근무자 '되돌리기'는 안 보이고 서버도 막음
// node scripts/qa/batch548.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5480000 + n).toString(16).padStart(12, '0')}`
const U = (n) => id('bbbbbbbb', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kmin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }
const khm = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(11, 16)
const klocal = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 16)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (batch547과 같은 방식)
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
  // 하루 끝·처음에는 '한 시간 뒤'가 다음 날로 넘어가 이 묶음이 뜻이 없음 → 건너뜀
  if (kmin() < 40 || kmin() > 22 * 60 + 30) {
    console.log('SKIP  (KST 00:40 전이나 22:30 뒤에는 건너뜀)\n\nALL PASS')
    process.exit(0)
  }
  const today = kday(0), yday = kday(-1)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  const soon = Date.now() + 60 * 60e3
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const jobs = [], users = []
  const job = async (n, title, date, st, et, extra = {}) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: C1, company: { company_name: '주식회사 테스트' }, title, status: 'open', start_date: date, end_date: date, start_time: `${st}:00`, end_time: `${et}:00`, headcount: 10, auto_approve: false, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at, ...extra })
    jobs.push(jid)
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const JT = await job(1, '오늘 행사548', today, '00:10', '23:50')
  const JY = await job(2, '어제 행사548', yday, '09:00', '10:00', { status: 'closed' })
  const person = async (n, name) => {
    const uid = U(n)
    await rest('users', 'POST', { ...uw, id: uid, name, phone: `010548000${String(n).padStart(2, '0')}`, nickname: null, photo_at: uw.photo_at ?? at, careers: [], created_at: '2026-09-01T00:00:00Z' })
    users.push(uid)
    return uid
  }
  let an = 0
  const app = async (jobRow, uid) => {
    await rest('applications', 'POST', { id: id('eeeeeeee', ++an), job_id: jobRow.id, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: jobRow, user: { id: uid, name: 'x', phone: '0' } })
  }
  let tn = 0
  const att = async (jobRow, uid, clockIn, clockOut, extra = {}) => {
    const tid = id('dddddddd', ++tn)
    await rest('attendance', 'POST', { id: tid, job_id: jobRow.id, company_id: C1, user_id: uid, work_date: today, clock_in: clockIn, clock_out: clockOut, adj_in: null, adj_out: null, source: 'app', note: null, confirmed: false, paid: false, job: { status: jobRow.status, title: jobRow.title }, ...extra })
    return tid
  }
  const attOf = async (uid, jid = JT.id) => ((await rest(`attendance?job_id=eq.${jid}&user_id=eq.${uid}`)) ?? [])[0]
  const P1 = await person(1, '아침등록548') // 기록 없음 → 수기 등록 (미래 퇴근)
  const P2 = await person(2, '지난퇴근548') // 기록 없음 → 수기 등록 (지난 퇴근 · 대조)
  const P3 = await person(3, '어제548') // 어제 끝난 공고 → 퇴근 칸 예전처럼 채움
  const P4 = await person(4, '근무중548') // 근무 중 → 기록 고치기·여러 명 고치기에 미래 퇴근
  const P5 = await person(5, '미리퇴근548') // 미래 퇴근이 이미 적힌 기록 (예전 수기 등록)
  const P6 = await person(6, '출근만548') // 근무 중 → 여러 명 고치기 (출근 + 미래 종료)
  for (const u of [P1, P2, P4, P5, P6]) await app(JT, u)
  await app(JY, P3)
  const att4 = await att(JT, P4, ago(60), null)
  const att5 = await att(JT, P5, ago(30), new Date(soon).toISOString(), { source: 'admin', note: '관리자 등록' })
  await att(JT, P6, ago(20), null)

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
    // ── 1. 수기 등록 칸: 근무가 아직 안 끝난 날은 퇴근 칸이 비어 있음 ──
    const ad = await mk(A)
    await ad.goto(`${D}/admin/jobs/${JT.id}?tab=att&date=${today}`, { waitUntil: 'networkidle' })
    const r1 = ad.locator(`[data-att-row="${P1}"]`)
    await r1.locator('[data-att-add-btn]').click() // ✏️ 사용자 요청 2026-12-22 (관리자 버튼 위주): '출퇴근 등록' 버튼 (펼친 칸 제목도 같은 글이라 버튼으로) — 예전: r1.getByText('수기로 출퇴근 등록').click()
    await ad.waitForTimeout(400)
    const out1 = r1.locator('[data-att-add-out]')
    const hint = one(await r1.locator('[data-att-add-hint]').textContent().catch(() => ''))
    ok("오늘(근무 중인 시간): 퇴근 칸이 비어 있음 (예전: 공고 종료 시각 23:50이 미리 채워짐)", (await out1.inputValue().catch(() => 'x')) === '', await out1.inputValue().catch(() => 'x'))
    ok("'퇴근은 비워 두면 근무 중으로 기록돼요'", hint === '퇴근은 비워 두면 근무 중으로 기록돼요', hint)
    ok('출근 칸은 예전처럼 공고 시작 시각', (await r1.locator('input[name="in"]').inputValue()) === '00:10')
    ok('360px: 옆으로 밀리지 않음', await noSide(ad))
    if (SHOTS) {
      await r1.locator('[data-att-add-hint]').scrollIntoViewIfNeeded()
      await ad.waitForTimeout(300)
      await ad.screenshot({ path: `${SHOTS}/548-add-empty-out.png` })
    }

    // ── 2. 서버: 미래 퇴근은 넣지 않고 근무 중 ──
    const a1 = await call(ad, 'admin', 'addAttendance', [JT.id], { user_id: P1, work_date: today, in: '00:10', out: khm(soon) })
    const t1 = await attOf(P1)
    ok(`퇴근 ${khm(soon)}(한 시간 뒤)을 넣어도 '근무 중'으로 기록 · 출근은 그대로`, !!t1 && t1.clock_out === null && !!t1.clock_in && t1.note === '관리자 등록', JSON.stringify({ out: t1?.clock_out, note: t1?.note }))
    ok(`안내 '근무 기록을 추가했어요. 퇴근 ${khm(soon)}은 아직 오지 않아 ‘근무 중’으로 넣었어요.'`, a1.redirect.includes(`근무 기록을 추가했어요. 퇴근 ${khm(soon)}은 아직 오지 않아 ‘근무 중’으로 넣었어요.`), a1.redirect.slice(-120))
    const past = Date.now() - 5 * 60e3
    const a2 = await call(ad, 'admin', 'addAttendance', [JT.id], { user_id: P2, work_date: today, in: '00:10', out: khm(past) })
    const t2 = await attOf(P2)
    ok('대조: 지난 퇴근 시각은 예전처럼 종료 기록 + 예전 안내', !!t2?.clock_out && a2.redirect.includes('근무 기록을 추가했습니다.'), JSON.stringify({ out: t2?.clock_out, m: a2.redirect.slice(-40) }))
    // 가짜 DB엔 회사 칸을 채우는 장치가 없어서 넣어 둠 (실제 DB는 공고 회사로 채워짐)
    for (const t of [t1, t2]) if (t) await rest(`attendance?id=eq.${t.id}`, 'PATCH', { company_id: C1, job: { status: JT.status, title: JT.title } })

    // 기록 고치기: 근무 중인 사람에게 미래 퇴근 → 그대로 근무 중
    const t4 = await attOf(P4)
    const s4 = await call(ad, 'admin', 'saveAttendance', [att4], { adj_in: klocal(Date.parse(t4.clock_in)), adj_out: klocal(soon), note: '', extra_pay: '0', deduction: '0', break_override: '' })
    const t4b = await attOf(P4)
    ok("기록 고치기에 미래 퇴근: 근무 중 그대로 · '퇴근 HH:MM은 아직 오지 않아 ‘근무 중’ 그대로 뒀어요.'", t4b.clock_out === null && t4b.adj_out === null && s4.redirect.includes(`퇴근 ${khm(soon)}은 아직 오지 않아 ‘근무 중’ 그대로 뒀어요.`), s4.redirect.slice(-120))

    // 여러 명 시간 고치기: 종료만 미래 → 안 고침 · 출근 + 미래 종료 → 출근만 고침
    const b1 = await call(ad, 'admin', 'bulkAdjustTimes', [JT.id, today, null], { uid: [P4], in_time: '', out_time: khm(soon) })
    ok("여러 명 고치기 (종료만 미래): '종료 시각이 아직 오지 않았어요. 근무 중인 사람은 끝난 뒤에 넣어 주세요.'", b1.text.includes('종료 시각이 아직 오지 않았어요. 근무 중인 사람은 끝난 뒤에 넣어 주세요.') && (await attOf(P4)).clock_out === null, b1.text.slice(-160))
    const b2 = await call(ad, 'admin', 'bulkAdjustTimes', [JT.id, today, null], { uid: [P6], in_time: '00:15', out_time: khm(soon) })
    const t6 = await attOf(P6)
    ok("출근 + 미래 종료: 출근만 고치고 근무 중 그대로 · '(아직 안 끝난 1명의 종료 시각은 그대로)'", t6.clock_out === null && t6.adj_out === null && !!t6.adj_in && khm(Date.parse(t6.adj_in)) === '00:15' && b2.text.includes('1명 시간을 고쳤어요.') && b2.text.includes('(아직 안 끝난 1명의 종료 시각은 그대로)'), JSON.stringify({ in: t6.adj_in, out: t6.clock_out, t: b2.text.slice(-120) }))

    // ── 3. 끝난 날: 퇴근 칸은 예전처럼 공고 종료 시각 ──
    await ad.goto(`${D}/admin/jobs/${JY.id}?tab=att&date=${yday}`, { waitUntil: 'networkidle' })
    const r3 = ad.locator(`[data-att-row="${P3}"]`)
    await r3.locator('[data-att-add-btn]').click() // ✏️ 사용자 요청 2026-12-22 (관리자 버튼 위주): 예전: r3.getByText('수기로 출퇴근 등록').click()
    await ad.waitForTimeout(300)
    ok("대조: 끝난 날은 퇴근 칸에 '10:00' (예전 그대로) · 안내 없음", (await r3.locator('[data-att-add-out]').inputValue().catch(() => '')) === '10:00' && (await r3.locator('[data-att-add-hint]').count()) === 0)

    // ── 4. 이미 미래 퇴근이 적힌 기록 ──
    await ad.goto(`${D}/admin/jobs/${JT.id}?tab=att&date=${today}`, { waitUntil: 'networkidle' })
    const rr = ad.locator(`[data-att-reopen="${P5}"]`)
    const rrT = one(await rr.textContent().catch(() => ''))
    ok(`관리자 줄: '퇴근 ${khm(soon)}이 미리 적혀 있어요 · ↩ 근무 중으로' (호박색)`, (await rr.getAttribute('data-att-reopen-ahead')) === 'true' && rrT.startsWith(`퇴근 ${khm(soon)}이 미리 적혀 있어요`) && rrT.includes('↩ 근무 중으로') && /amber/.test((await rr.getAttribute('class')) ?? ''), rrT)
    const an1 = await rr.evaluate((e) => getComputedStyle(e).animationName).catch(() => '')
    ok('미리 적힌 줄이 톡 하고 나타남', an1 === 'pop', an1)
    ok('보통 종료 기록(지난퇴근548)은 예전 글 그대로', (await ad.locator(`[data-att-reopen="${P2}"]`).getAttribute('data-att-reopen-ahead').catch(() => 'x')) === null && one(await ad.locator(`[data-att-reopen="${P2}"]`).textContent().catch(() => '')).includes('종료 · 잘못 눌렀나요?'))
    ok('360px: 옆으로 밀리지 않음', await noSide(ad))
    if (SHOTS) {
      await rr.scrollIntoViewIfNeeded()
      await ad.waitForTimeout(350)
      await ad.screenshot({ path: `${SHOTS}/548-ahead-row.png` })
    }

    // 근무자: '되돌리기'는 안 보이고 억지로 보내도 담당자에게
    const w5 = await mk(P5)
    await w5.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok("근무자 화면엔 '잘못 눌렀어요 · 다시 근무 중으로'가 없음 (본인이 누른 종료가 아님)", (await w5.locator('[data-undo-out]').count()) === 0)
    const u5 = await call(w5, 'worker', 'undoClockOut', [att5])
    ok("억지로 보내도 '담당자가 미리 넣은 퇴근 시각이에요. 담당자에게 알려 주세요.' · 기록 그대로", u5.text.includes('담당자가 미리 넣은 퇴근 시각이에요. 담당자에게 알려 주세요.') && !!(await attOf(P5)).clock_out, u5.text.slice(-120))
    await w5.context().close()

    // 움직임 줄이기: 톡 없음
    const rm = await mk(A, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/admin/jobs/${JT.id}?tab=att&date=${today}`, { waitUntil: 'networkidle' })
    const an2 = await rm.locator(`[data-att-reopen="${P5}"]`).evaluate((e) => getComputedStyle(e).animationName).catch(() => 'x')
    ok('움직임 줄이기: 톡 없이 바로', an2 === 'none', an2)
    await rm.context().close()

    // 두 번 눌러 근무 중으로
    const rb = rr.locator('button')
    await rb.click()
    await ad.waitForTimeout(250)
    ok("한 번 누르면 '한 번 더 누르면 근무 중' (아직 그대로)", one(await rb.textContent()).includes('한 번 더 누르면 근무 중') && !!(await attOf(P5)).clock_out)
    await Promise.all([ad.waitForURL(/reopened=/, { timeout: 20000 }).catch(() => {}), rb.click()])
    await ad.waitForLoadState('networkidle').catch(() => {})
    const t5 = await attOf(P5)
    ok("두 번째 누름: 근무 중으로 · 메모 '관리자 등록 · 종료 취소 (HH:MM 종료)'", t5.clock_out === null && (t5.note ?? '').startsWith('관리자 등록 · ') && (t5.note ?? '').includes(`종료 취소 (${khm(soon)} 종료)`), JSON.stringify({ out: t5.clock_out, note: t5.note }))
    ok('되돌린 뒤 미리 적힌 줄은 사라짐', (await ad.locator(`[data-att-reopen="${P5}"]`).count()) === 0)
    await ad.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const u of users) {
      for (const x of (await rest(`attendance?user_id=eq.${u}`)) ?? []) await rest(`attendance?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`applications?user_id=eq.${u}`)) ?? []) await rest(`applications?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`messages?thread_user_id=eq.${u}`)) ?? []) await rest(`messages?id=eq.${x.id}`, 'DELETE')
      await rest(`users?id=eq.${u}`, 'DELETE')
    }
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
