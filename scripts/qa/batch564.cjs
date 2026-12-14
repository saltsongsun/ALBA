// ✏️ 새 파일 · 묶음 564 (정기 개선 2026-12-14 10:35)
// ① 지원하고 확정을 기다리는 여러 날 근무 — '근무 가능한 날 바꾸기'에도 날마다 남은 자리
//    · 공고 화면 인원 줄 '자리 남은 날 · …'을 누르면 '근무 가능한 날 바꾸기' 칸으로 (#change-dates · 펼치고 테두리) — 예전: 지원했으면 링크 없음
//    · 칸 제목 끝 '고른 날 다 참' (고른 남은 날이 모두 다 참) / 'M/D(요일) 다 참' (일부) · 안 찬 날만 골랐으면 없음
//    · 칸 안 날짜 칩 'n자리'(파랑) / '다 참'(흐리게) · 다 찬 날을 골라 두었으면 'M/D 자리가 다 찼어요' + '자리 남은 날만'
//    · '자리 남은 날만' → 빼는 날·더하는 날 보이고 저장하면 지원서 날이 바뀜 → 다시 보면 '다 참' 표시 없음
//    · 안 보이는 경우: 확정된 근무(날을 더할 수 없음) · 인원을 안 보이게 한 공고 · 덜 찬 공고
// ② 회사 간 자료 분리 점검 31
//    · 남은 자리는 이 공고의 확정만 셈 (다른 회사 공고에 같은 날 확정이 있어도 그대로)
//    · 공고 화면에 다른 지원자 이름·id가 실리지 않음 (숫자만)
//    · 다른 회사 관리자는 이 공고 지원자 탭 그날 보기를 못 봄 (내 회사로 바꾼 쿠키를 꾸며도) · 이 회사 관리자는 '· 1명 부족' (대조)
// ③ 톡 0.25초 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림 · 화면 오류 없음
// node scripts/qa/batch564.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5640000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2)
const N = id('aaaaaaaa', 1), N2 = id('aaaaaaaa', 2)
const WK = id('bbbbbbbb', 90), WK2 = id('bbbbbbbb', 91), WK4 = id('bbbbbbbb', 94), WK5 = id('bbbbbbbb', 95)
const U = (n) => id('bbbbbbbb', n)
const JD = (n) => id('cccccccc', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kMin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }
const label = (d) => { const t = new Date(d + 'T00:00:00Z'); return `${t.getUTCMonth() + 1}/${t.getUTCDate()}(${'일월화수목금토'[t.getUTCDay()]})` }
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  // 자정 근처면 '오늘·내일'이 바뀌어 기록이 엇갈림 → 잠깐 기다림 (공고는 23:55에 끝남)
  while (kMin() < 20 || kMin() > 23 * 60 + 40) await new Promise((r) => setTimeout(r, 30000))
  const T1 = kday(1), T2 = kday(2), T3 = kday(3)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const nowIso = new Date().toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [], users = [], apps = []

  // 근무자 넷 (새 계정 · 다른 근무가 없어 겹침 거르기에 안 걸림) · 관리자 N (C1) · 다른 회사 관리자 N2 (C2만)
  for (const [uid, name, ph] of [[WK, '다참대기564', '01056400090'], [WK2, '일부대기564', '01056400091'], [WK4, '빈날대기564', '01056400094'], [WK5, '확정됨564', '01056400095']]) {
    await rest('users', 'POST', { ...ub, id: uid, name, phone: ph, photo_at: nowIso, careers: [], created_at: '2026-09-01T00:00:00Z' })
    users.push(uid)
  }
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자564', phone: '01056400001', is_super: false })
  await rest('users', 'POST', { ...ua, id: N2, name: '남의관리자564', phone: '01056400002', is_super: false })
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '남의회사564', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N2, role: 'admin', created_at: '2026-10-01T00:00:00Z' })

  let un = 0
  const addApp = async (jobRow, co, uid, status, days, name) => {
    const aid = id('eeeeeeee', 100 + apps.length)
    await rest('applications', 'POST', { id: aid, job_id: jobRow.id, user_id: uid, company_id: co, status, available_dates: days, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: status === 'applied' ? null : at, created_at: at, job: jobRow, user: { id: uid, name, phone: '01000000000', photo_at: null, member_type: 'worker' } })
    apps.push(aid)
    return aid
  }
  const job = async (n, title, { start, end, headcount = 2, co = C1, coName = '주식회사 테스트', hidden = ['headcount_shown'], list = [] }) => {
    const jid = JD(n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName }, title, audience: 'worker', created_by: A, status: 'open', start_date: start, end_date: end, start_time: '00:10:00', end_time: '23:55:00', headcount, hidden_fields: hidden, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
    jobs.push(jid)
    const [row] = await rest(`jobs?id=eq.${jid}`)
    for (const [s, days] of list) {
      const uid = U(++un)
      const name = `확정자${un}번564`
      await rest('users', 'POST', { ...ub, id: uid, name, phone: `010564001${String(un).padStart(2, '0')}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
      users.push(uid)
      await addApp(row, co, uid, s, days, name)
    }
    return row
  }
  // 사흘 하루참: T1 다 참 · T2·T3 1자리
  const J1 = await job(1, '사흘 하루참564', { start: T1, end: T3, list: [['approved', null], ['approved', [T1]]] })
  // 이틀 (확정된 사람이 보는 칸): T2 1자리
  const J2 = await job(2, '이틀 확정564', { start: T1, end: T2, list: [['approved', null]] })
  const JH = await job(3, '인원숨김564', { start: T1, end: T3, hidden: [], list: [['approved', null], ['approved', [T1]]] })
  const JNF = await job(4, '덜참564', { start: T1, end: T3, headcount: 3, list: [['approved', null], ['approved', [T1]]] })
  // 다른 회사(C2) 공고: 같은 날 확정 둘 (J1 남은 자리에 안 섞여야 함)
  const JX = await job(5, '남의 사흘564', { start: T1, end: T3, co: C2, coName: '남의회사564', list: [['approved', [T2]], ['approved', [T2, T3]]] })
  const ap1 = await addApp(J1, C1, WK, 'applied', [T1], '다참대기564') // 고른 날 모두 다 참
  await addApp(J1, C1, WK2, 'applied', [T1, T2], '일부대기564') // 일부 다 참
  await addApp(J1, C1, WK4, 'applied', [T2, T3], '빈날대기564') // 다 찬 날 안 고름
  await addApp(J2, C1, WK5, 'approved', [T1], '확정됨564') // 확정 (T1만) → J2 T2 1자리
  await addApp(JH, C1, WK, 'applied', [T1], '다참대기564')
  await addApp(JNF, C1, WK, 'applied', [T1], '다참대기564')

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
  const seatLine = (p) => p.locator('[data-seat-open]')
  const fold = (p) => p.locator('details#change-dates')
  const waitFull = (p) => p.locator('[data-wait-full]')
  const dcSeat = (p, d) => p.locator(`[data-dc-day="${d}"] [data-dc-seats]`)
  const dcPicked = (p) => p.locator('[data-date-change] input[name=dates]').evaluateAll((els) => els.filter((e) => e.checked).map((e) => e.value))

  try {
    // ── 1. 고른 날이 모두 다 찬 지원자 (WK · T1만) ──
    const p = await mk(WK)
    await p.goto(`${D}/jobs/${J1.id}`, { waitUntil: 'networkidle' })
    await seatLine(p).waitFor({ timeout: 15000 }).catch(() => {})
    ok("인원 줄 '자리 남은 날'은 그대로 · 지원했으면 '근무 가능한 날 바꾸기'로 (#change-dates)", (await seatLine(p).getAttribute('href')) === '#change-dates' && one(await seatLine(p).innerText().catch(() => '')) === `자리 남은 날 · ${label(T2)} 1자리 · 외 1일`)
    const wf = waitFull(p)
    ok("칸 제목 끝 '고른 날 다 참' (주황)", one(await wf.innerText().catch(() => '')) === '고른 날 다 참' && (await wf.getAttribute('data-wait-full')) === '1' && (await p.locator('[data-wait-full].text-amber-800.whitespace-nowrap').count()) === 1, one(await wf.innerText().catch(() => '')))
    ok("칸 제목 '📅 근무 가능한 날 바꾸기'는 그대로", one(await fold(p).locator('summary').innerText().catch(() => '')).startsWith('📅 근무 가능한 날 바꾸기'))
    ok('제목 표시 톡 0.25초', (await anim(wf)) === 'pop 0.25s', await anim(wf))
    const sumBox = await fold(p).locator('summary').evaluate((e) => e.getBoundingClientRect().height).catch(() => 99)
    ok('360px: 칸 제목이 한 줄 (높이 < 40px)', sumBox < 40, String(sumBox))
    ok('처음엔 접혀 있음', !(await fold(p).evaluate((e) => e.open)))
    // 인원 줄 누르면 칸이 펼쳐지고 테두리
    await seatLine(p).scrollIntoViewIfNeeded()
    await seatLine(p).click()
    await p.waitForTimeout(700)
    ok('인원 줄 누르면 칸이 펼쳐지고 테두리 (data-hash-focus)', (await fold(p).evaluate((e) => e.open)) && (await fold(p).getAttribute('data-hash-focus')) !== null && (await p.evaluate(() => location.hash)) === '#change-dates')
    const chips = [one(await dcSeat(p, T1).innerText().catch(() => '')), one(await dcSeat(p, T2).innerText().catch(() => '')), one(await dcSeat(p, T3).innerText().catch(() => ''))]
    ok("날짜 칩: '다 참' · '1자리' · '1자리' (다른 회사 공고의 같은 날 확정은 안 섞임)", chips.join('/') === '다 참/1자리/1자리', chips.join('/'))
    ok("'1자리' 파랑 굵게 · '다 참' 흐리게", (await p.locator(`[data-dc-day="${T2}"] [data-dc-seats="1"].text-brand-600.font-bold`).count()) === 1 && (await p.locator(`[data-dc-day="${T1}"] [data-dc-seats="0"].text-mute`).count()) === 1)
    ok('처음 고른 날은 지원서 그대로 (T1)', same(await dcPicked(p), [T1]), JSON.stringify(await dcPicked(p)))
    const full = p.locator('[data-dc-seat-full]')
    ok(`'${label(T1)} 자리가 다 찼어요' + '자리 남은 날만'`, one(await full.innerText().catch(() => '')) === `${label(T1)} 자리가 다 찼어요 자리 남은 날만` && (await full.getAttribute('data-dc-seat-full')) === '1', one(await full.innerText().catch(() => '')))
    ok('안내 줄 톡 0.25초 · 한 줄', (await anim(full)) === 'pop 0.25s' && (await full.evaluate((e) => e.getBoundingClientRect().height < 40)), await anim(full))
    ok('360px: 옆으로 밀리지 않음 (칸 펼침)', await noSide(p))
    if (SHOTS) {
      await p.waitForTimeout(300)
      await fold(p).screenshot({ path: `${SHOTS}/564-wait-seats.png` }).catch(() => {})
    }
    await p.locator('[data-dc-seat-pick]').click()
    await p.waitForTimeout(250)
    ok("'자리 남은 날만' → T2·T3 골라짐 · 안내 줄 사라짐", same(await dcPicked(p), [T2, T3]) && (await full.count()) === 0, JSON.stringify(await dcPicked(p)))
    const rem = one(await p.locator('[data-dc-removed]').innerText().catch(() => ''))
    const add = one(await p.locator('[data-dc-added]').innerText().catch(() => ''))
    ok(`빼는 날 1일 ${label(T1)} · 더하는 날 2일`, rem === `빼는 날 1일 ${label(T1)}` && add === `더하는 날 2일 ${label(T2)}, ${label(T3)}`, `${rem} / ${add}`)
    if (SHOTS) await fold(p).screenshot({ path: `${SHOTS}/564-wait-picked.png` }).catch(() => {})
    await p.locator(`[data-dc-day="${T1}"]`).click()
    await p.waitForTimeout(200)
    ok('다 찬 날을 다시 고르면 안내 줄 다시 (막지는 않음)', (await full.count()) === 1)
    await p.locator(`[data-dc-day="${T1}"]`).click()
    await p.waitForTimeout(200)
    // 저장 → 지원서 날이 바뀜
    await Promise.all([p.waitForLoadState('networkidle'), p.locator('[data-date-change] button[type=submit]').click()])
    await p.waitForTimeout(800)
    const [saved] = await rest(`applications?id=eq.${ap1}`)
    ok('저장하면 지원서 날이 T2·T3 (확정 기다림 그대로)', same(saved?.available_dates ?? [], [T2, T3]) && saved?.status === 'applied', JSON.stringify(saved?.available_dates))
    await p.goto(`${D}/jobs/${J1.id}`, { waitUntil: 'networkidle' })
    ok("다시 보면 칸 제목 '다 참' 표시 없음 · 인원 줄은 그대로", (await waitFull(p).count()) === 0 && (await seatLine(p).count()) === 1)
    // 다른 지원자 이름·id가 화면에 실리지 않음 (숫자만)
    const html = await p.content()
    const leaks = ['확정자1번564', '확정자2번564', '일부대기564', '빈날대기564', U(1), U(2), WK2, WK4].filter((s) => html.includes(s))
    ok('공고 화면에 다른 지원자 이름·id 없음 (남은 자리는 숫자만)', leaks.length === 0, leaks.join(','))
    await p.context().close()

    // ── 2. 일부만 다 찬 지원자 (WK2 · T1·T2) / 다 찬 날을 안 고른 지원자 (WK4 · T2·T3) ──
    const q = await mk(WK2)
    await q.goto(`${D}/jobs/${J1.id}`, { waitUntil: 'networkidle' })
    ok(`일부 다 참: 칸 제목 끝 '${label(T1)} 다 참'`, one(await waitFull(q).innerText().catch(() => '')) === `${label(T1)} 다 참`, one(await waitFull(q).innerText().catch(() => '')))
    await fold(q).locator('summary').click()
    await q.waitForTimeout(400)
    ok(`일부 다 참: '${label(T1)} 자리가 다 찼어요'`, one(await q.locator('[data-dc-seat-full]').innerText().catch(() => '')).startsWith(`${label(T1)} 자리가 다 찼어요`))
    ok('360px: 옆으로 밀리지 않음 (일부 다 참)', await noSide(q))
    await q.context().close()
    const r4 = await mk(WK4)
    await r4.goto(`${D}/jobs/${J1.id}`, { waitUntil: 'networkidle' })
    await fold(r4).locator('summary').click()
    await r4.waitForTimeout(400)
    ok("다 찬 날을 안 골랐으면 제목 표시·안내 줄 없음 (칩 숫자는 보임)", (await waitFull(r4).count()) === 0 && (await r4.locator('[data-dc-seat-full]').count()) === 0 && (await r4.locator('[data-dc-seats]').count()) === 3)
    await r4.context().close()

    // ── 3. 안 보이는 경우 ──
    const c5 = await mk(WK5)
    await c5.goto(`${D}/jobs/${J2.id}`, { waitUntil: 'networkidle' })
    await fold(c5).locator('summary').click().catch(() => {})
    await c5.waitForTimeout(400)
    ok("확정된 근무: '이날은 못 가요' 칸에는 남은 자리 숫자·제목 표시 없음 · 인원 줄 링크 없음", (await fold(c5).count()) === 1 && (await c5.locator('[data-dc-seats]').count()) === 0 && (await waitFull(c5).count()) === 0 && (await seatLine(c5).getAttribute('href').catch(() => 'x')) === null)
    await c5.context().close()
    const h = await mk(WK)
    for (const [row, why] of [[JH, '인원을 안 보이게 한 공고'], [JNF, '덜 찬 공고']]) {
      await h.goto(`${D}/jobs/${row.id}`, { waitUntil: 'networkidle' })
      await fold(h).locator('summary').click().catch(() => {})
      await h.waitForTimeout(400)
      ok(`${why}: 인원 줄·칩 숫자·제목 표시·안내 줄 모두 없음`, (await fold(h).count()) === 1 && (await seatLine(h).count()) === 0 && (await h.locator('[data-dc-seats], [data-dc-seat-full], [data-wait-full]').count()) === 0)
    }
    await h.context().close()

    // ── 4. 회사 간 자료 분리: 지원자 탭 그날 보기 ──
    const a = await mk(N, { company: C1 })
    await a.goto(`${D}/admin/jobs/${J1.id}?tab=apps&day=${T2}`, { waitUntil: 'networkidle' })
    ok("이 회사 관리자: 그날 보기 '· 1명 부족' (대조)", (await a.locator('[data-day-short="1"]').count()) === 1)
    await a.context().close()
    for (const [co, why] of [[C2, '다른 회사 관리자 (내 회사 쿠키)'], [C1, '다른 회사 관리자 (이 회사 쿠키로 꾸밈)']]) {
      const x = await mk(N2, { company: co })
      const res = await x.goto(`${D}/admin/jobs/${J1.id}?tab=apps&day=${T2}`, { waitUntil: 'networkidle' })
      const body = await x.content()
      ok(`${why}: 이 공고 그날 보기·지원자 이름 안 보임`, (await x.locator('[data-day-short]').count()) === 0 && !body.includes('사흘 하루참564') && !body.includes('다참대기564') && !body.includes('확정자1번564'), `${res?.status()} ${x.url().replace(D, '')}`)
      await x.context().close()
    }

    // ── 5. 움직임 줄이기 ──
    const r = await mk(WK2, { reducedMotion: 'reduce' })
    await r.goto(`${D}/jobs/${J1.id}`, { waitUntil: 'networkidle' })
    await fold(r).locator('summary').click()
    await r.waitForTimeout(400)
    const rm = [await waitFull(r).evaluate((e) => getComputedStyle(e).animationName).catch(() => '?'), await r.locator('[data-dc-seat-full]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')]
    await r.context().close()
    ok('움직임 줄이기: 제목 표시·안내 줄 톡 없음', rm.every((x) => x === 'none'), rm.join(' '))
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [...users, N, N2]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, N2]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch564: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
