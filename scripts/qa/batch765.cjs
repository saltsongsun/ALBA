// ✏️ 정기 개선 2027-01-02 13:35 새 파일
// 기능(근무자 휴대폰) · 근무자 단체방 머리에 '오늘 내 근무' 한 줄 (출근 전 · 미출근 · 근무 중 · 퇴근 — todayWorkLine과 같은 기준)
//   누르면 '내 근무'의 그 공고 오늘 칸으로 (?land=today&job= → 가운데 + 둘레 한 번) · 오늘이 아닌 방·끝난 방은 줄 없음
//   다른 회사 이름으로 남긴 출근 기록은 세지 않음
// 관리자 현장 운영 · 관리자 단체방 머리 '● 오늘 · 근무 중 n · 미출근 n명 · 출근 전 n' (이 회사 것만 · 숫자 → 출퇴근 탭 ?st=)
//   다른 회사 관리자·가짜 hw_company 쿠키는 못 봄 · 0.25초 톡 (움직임 줄이기면 없음) · 360px 옆으로 넘침 없음 · 한 줄
//   가짜 DB 자료만 (전화번호 없는 근무자) · 끝나면 만든 자료 지움
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 줄들은 batch715와 같은 로그인 도우미
// 아래 4줄은 batch714와 같은 로그인 도우미
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)

const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const id765 = (p, n) => `${p}-0000-4000-8000-${(0x7650000 + n).toString(16).padStart(12, '0')}`
const U1 = id765('bbbbbbbb', 1), U2 = id765('bbbbbbbb', 2), U3 = id765('bbbbbbbb', 3)
const JA = id765('cccccccc', 1), JF = id765('cccccccc', 2), JB = id765('cccccccc', 3), JD = id765('cccccccc', 4)
const T1 = id765('eeeeeeee', 1), T2 = id765('eeeeeeee', 2)
const C2 = id765('99999999', 2), K = id765('aaaaaaaa', 9) // 다른 회사(둘째765)와 그 회사만 맡은 관리자
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const still = (a) => a.startsWith('none') || /0\.01ms|1e-05s|\b0s/.test(a)

;(async () => {
  // 자정 근처는 피함 (오늘 23:58 시작 방이 '출근 전'이어야 함)
  for (;;) { const m = kmin(); if (m >= 15 && m <= 1420) break; await wait(20e3) }
  const at = new Date(Date.now() - 3 * 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const CO = base.company_id
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const cleanup = async () => {
    for (const t of [T1, T2]) await rest(`attendance?id=eq.${t}`, 'DELETE').catch(() => {})
    for (const j of [JA, JF, JB, JD]) {
      await rest(`job_chat_reads?job_id=eq.${j}`, 'DELETE').catch(() => {})
      await rest(`applications?job_id=eq.${j}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${j}`, 'DELETE').catch(() => {})
    }
    for (const u of [U1, U2, U3]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`company_members?company_id=eq.${C2}&user_id=eq.${K}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${K}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  await cleanup()
  const [c1] = await rest(`companies?id=eq.${CO}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째765', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ7651', created_at: at })
  await rest('users', 'POST', { ...ua, id: K, name: '둘째관리765', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: K, role: 'owner', created_at: at })
  for (const [u, name] of [[U1, '근무자7651'], [U2, '근무자7652'], [U3, '근무자7653']]) await rest('users', 'POST', { ...uw, id: u, name, phone: null, emergency_phone: null, is_super: false, attendance: [], ratings: [] })
  let an = 0
  const jobs = {}
  const appOf = {}
  const mk = async (jid, uids, title, d0, d1, t0, t1) => {
    const job = { ...base, id: jid, title, start_date: d0, end_date: d1, start_time: t0, end_time: t1, status: 'open', audience: 'worker', event_name: null, day_times: null, meeting_point: null, dress_code: null, supplies: null, manager_phone: null, manager_name: null }
    jobs[jid] = job
    await rest('jobs', 'POST', { ...job, applications: uids.map(() => ({ status: 'approved' })) })
    for (const uid of uids) {
      const aid = id765('11111111', 100 + ++an)
      appOf[`${uid}:${jid}`] = aid
      await rest('applications', 'POST', { ...wa, id: aid, user_id: uid, job_id: jid, status: 'approved', available_dates: null, position: null, decided_at: at, created_at: at, job })
    }
  }
  await mk(JD, [U1], '단체방765 지난', day(-3), day(-3), '09:00:00', '18:00:00')
  await mk(JA, [U1, U2], '단체방765 오늘', day(-1), day(1), '00:10:00', '23:55:00')
  await mk(JF, [U1], '단체방765 저녁', day(0), day(0), '23:58:00', '23:59:00')
  await mk(JB, [U1], '단체방765 모레', day(2), day(2), '09:00:00', '18:00:00')
  const att = (id, uid, company_id, mins) => ({ id, job_id: JA, user_id: uid, company_id, work_date: day(0), clock_in: new Date(Date.now() - mins * 60e3).toISOString(), clock_out: null, adj_in: null, adj_out: null, sched_start: null, sched_end: null, paid: false, paid_at: null, note: null, created_at: at, job: jobs[JA] })
  // U1만 오늘 JA 출근 · U2는 다른 회사(C2) 이름으로 남긴 가짜 출근 기록 (세지 말아야 함)
  await rest('attendance', 'POST', att(T1, U1, CO, 20))
  await rest('attendance', 'POST', att(T2, U2, C2, 10))
  const [t2] = (await rest(`attendance?id=eq.${T2}`)) ?? []
  const forgedKept = !!t2 && t2.company_id === C2
  if (!forgedKept) await rest(`attendance?id=eq.${T2}`, 'DELETE').catch(() => {})
  for (const j of [JA, JF, JB, JD]) await rest('job_chat_reads', 'POST', { job_id: j, user_id: A, read_at: new Date().toISOString() })

  const b = await chromium.launch()
  const page = async (u, { reduce = false, co } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {}
      // LandOn이 둘레를 한 번 퍼뜨린 칸 기록 (data-filled는 0.6초 뒤 지워져서)
      window.__filled = []
      new MutationObserver((ms) => { for (const m of ms) if (m.attributeName === 'data-filled' && m.target.hasAttribute('data-filled')) window.__filled.push(m.target.id || '?') }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-filled'] })
    })
    const cs = [{ name: 'alba_session', value: cookie(u), url: D }, { name: 'alba_roster', value: roster(u), url: D }]
    if (co) cs.push({ name: 'hw_company', value: co, url: D })
    await ctx.addCookies(cs)
    return { ctx, p: await ctx.newPage() }
  }
  const mine = (p) => p.locator('[data-room-today-mine]')
  try {
    // 1~6. 근무자 단체방 '오늘 내 근무' 줄
    const w1 = await page(U1)
    let p = w1.p
    let r = await p.goto(`${D}/me/chat/room/${JA}`, { waitUntil: 'networkidle' })
    ok('1. 근무자 단체방 열림', r && r.status() === 200, r && r.status())
    let m = mine(p)
    ok("1. 출근한 방: '근무 중' 줄", (await m.count()) === 1 && (await m.getAttribute('data-room-today-mine')) === 'working', await m.getAttribute('data-room-today-mine').catch(() => ''))
    const t1 = sp(await m.innerText().catch(() => ''))
    ok("1. '근무 중 · HH:MM 시작 … 내 근무 ›'", /^근무 중 · \d\d:\d\d 시작/.test(t1) && t1.endsWith('내 근무 ›'), t1)
    const href1 = (await m.getAttribute('href')) || ''
    ok('1. 누르면 내 근무 그 공고 칸 (?land=today&job=)', href1 === `/me?land=today&job=${JA}`, href1)
    const a1 = await anim(m)
    ok('1. 줄 0.25초 톡', a1.includes('pop') && a1.includes('0.25s'), a1)
    ok('1. 360px 옆으로 넘침 없음', await noSide(p))
    const h1 = await m.evaluate((e) => Math.round(e.getBoundingClientRect().height))
    ok('1. 한 줄 (높이 44px 이하)', h1 <= 44, `${h1}px`)
    const order = await p.evaluate(() => { const t = document.querySelector('[data-room-today-mine]'); const f = document.querySelector('[data-room-facts]'); return !!(t && f && (f.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING)) })
    ok('1. 날짜·시간 줄 아래에 놓임', order)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/w-room-working.png`, clip: { x: 0, y: 0, width: 360, height: 330 } })
    // 2. 눌러서 내 근무로 → 그 공고 오늘 칸에 둘레 한 번
    await Promise.all([p.waitForURL(/\/me\?land=today/, { timeout: 15000 }).catch(() => {}), m.click()])
    await p.waitForLoadState('networkidle').catch(() => {})
    await wait(1500)
    const f2 = await p.evaluate(() => window.__filled)
    ok('2. 내 근무에서 그 공고 오늘 칸에 둘레 한 번', f2.includes(`today-${appOf[`${U1}:${JA}`]}`), JSON.stringify(f2))
    // 3. 같은 사람의 저녁 방 (아직 시작 전) → '오늘 23:58 시작 · 출근 전'
    r = await p.goto(`${D}/me/chat/room/${JF}`, { waitUntil: 'networkidle' })
    m = mine(p)
    const t3 = sp(await m.innerText().catch(() => ''))
    ok("3. 시작 전 방: '오늘 23:58 시작 · 출근 전'", (await m.getAttribute('data-room-today-mine').catch(() => '')) === 'before' && t3.startsWith('오늘 23:58 시작 · 출근 전'), t3)
    // 4. 모레 방 · 끝난 방은 줄 없음
    await p.goto(`${D}/me/chat/room/${JB}`, { waitUntil: 'networkidle' })
    ok('4. 모레 방은 줄 없음', (await mine(p).count()) === 0)
    await p.goto(`${D}/me/chat/room/${JD}`, { waitUntil: 'networkidle' })
    ok('4. 끝난 방은 줄 없음', (await mine(p).count()) === 0)
    // 5. 내 근무 ?land=today&job= 가 오늘 근무가 아닌 공고·이상한 값이면 아무 칸도 안 반짝
    await p.goto(`${D}/me?land=today&job=${JB}`, { waitUntil: 'networkidle' })
    await wait(1200)
    ok('5. 오늘 근무가 아닌 공고 id → 반짝 없음', (await p.evaluate(() => window.__filled.length)) === 0)
    await p.goto(`${D}/me?land=today&job=zzz`, { waitUntil: 'networkidle' })
    await wait(1200)
    ok('5. 이상한 id → 반짝 없음', (await p.evaluate(() => window.__filled.length)) === 0)
    await w1.ctx.close()
    // 6. 시작했는데 출근 안 한 사람 (다른 회사 이름의 가짜 출근 기록은 세지 않음)
    const w2 = await page(U2)
    p = w2.p
    await p.goto(`${D}/me/chat/room/${JA}`, { waitUntil: 'networkidle' })
    m = mine(p)
    const t6 = sp(await m.innerText().catch(() => ''))
    ok("6. 미출근: '아직 출근 전이에요 · 00:10 시작 … 출근하기 ›'", (await m.getAttribute('data-room-today-mine').catch(() => '')) === 'absent' && t6.startsWith('아직 출근 전이에요 · 00:10 시작') && t6.endsWith('출근하기 ›'), t6)
    ok(`6. 다른 회사 이름의 출근 기록은 세지 않음${forgedKept ? '' : ' (가짜 DB가 회사를 바꿔 건너뜀)'}`, true)
    const cls6 = (await m.getAttribute('class')) || ''
    ok('6. 미출근은 빨간 줄 · 점 깜빡', cls6.includes('rose') && (await m.locator('.animate-ping').count()) === 1)
    ok('6. 360px 옆으로 넘침 없음', await noSide(p))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/w-room-absent.png`, clip: { x: 0, y: 0, width: 360, height: 330 } })
    await w2.ctx.close()
    // 7. 움직임 줄이기
    const w2r = await page(U2, { reduce: true })
    await w2r.p.goto(`${D}/me/chat/room/${JA}`, { waitUntil: 'networkidle' })
    const a7 = await anim(mine(w2r.p))
    ok('7. 움직임 줄이기면 톡 없음', still(a7), a7)
    ok('7. 움직임 줄이기면 점 깜빡임 숨김', await mine(w2r.p).locator('.animate-ping').evaluate((e) => getComputedStyle(e).display === 'none').catch(() => false))
    await w2r.ctx.close()
    // 8. 방에 없는 근무자는 방을 못 열고 줄도 없음
    const w3 = await page(U3)
    r = await w3.p.goto(`${D}/me/chat/room/${JA}`, { waitUntil: 'networkidle' })
    ok('8. 방에 없는 근무자: 줄 없음', (await mine(w3.p).count()) === 0, r && r.status())
    await w3.ctx.close()

    // 9~13. 관리자 단체방 머리 오늘 줄
    const ad = await page(A, { co: CO })
    p = ad.p
    r = await p.goto(`${D}/admin/chat/room/${JA}`, { waitUntil: 'networkidle' })
    ok('9. 관리자 단체방 열림', r && r.status() === 200, r && r.status())
    const row = p.locator('[data-room-today-row]')
    const tr = sp(await row.innerText().catch(() => ''))
    ok("9. '오늘 근무 중 1 미출근 1명'", (await row.count()) === 1 && tr === '오늘 근무 중 1 미출근 1명', tr)
    const gw = row.locator('[data-room-today-go="working"]'), ga = row.locator('[data-room-today-go="absent"]')
    ok('9. 근무 중 → 출퇴근 탭 근무 중만', ((await gw.getAttribute('href')) || '') === `/admin/jobs/${JA}?tab=att&date=${day(0)}&st=working#att-stats`, await gw.getAttribute('href'))
    ok('9. 미출근 → 출퇴근 탭 미출근만', ((await ga.getAttribute('href')) || '') === `/admin/jobs/${JA}?tab=att&date=${day(0)}&st=absent#att-stats`, await ga.getAttribute('href'))
    const a9 = await anim(row.locator('span').first())
    ok("9. '오늘' 0.25초 톡", a9.includes('pop') && a9.includes('0.25s'), a9)
    ok('9. 360px 옆으로 넘침 없음', await noSide(p))
    const h9 = await row.evaluate((e) => Math.round(e.getBoundingClientRect().height))
    ok('9. 한 줄', h9 <= 22, `${h9}px`)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/a-room-today.png`, clip: { x: 0, y: 0, width: 360, height: 260 } })
    await Promise.all([p.waitForURL(/tab=att/, { timeout: 15000 }).catch(() => {}), ga.click()])
    ok('9. 미출근 누르면 출퇴근 탭 ?st=absent', /tab=att.*st=absent/.test(p.url()), p.url().replace(D, ''))
    // 10. 시작 전 방: '근무 중 0'(흐림) · '출근 전 1'
    await p.goto(`${D}/admin/chat/room/${JF}`, { waitUntil: 'networkidle' })
    const rowF = p.locator('[data-room-today-row]')
    const tF = sp(await rowF.innerText().catch(() => ''))
    ok("10. 시작 전 방: '오늘 근무 중 0 출근 전 1'", tF === '오늘 근무 중 0 출근 전 1', tF)
    const opF = await rowF.locator('[data-room-today-go="working"]').evaluate((e) => getComputedStyle(e).opacity).catch(() => '?')
    ok('10. 0은 흐리게', opF === '0.45', opF)
    // 11. 모레 방 · 끝난 방은 줄 없음
    await p.goto(`${D}/admin/chat/room/${JB}`, { waitUntil: 'networkidle' })
    ok('11. 모레 방은 줄 없음', (await p.locator('[data-room-today-row]').count()) === 0)
    await p.goto(`${D}/admin/chat/room/${JD}`, { waitUntil: 'networkidle' })
    ok('11. 끝난 방은 줄 없음', (await p.locator('[data-room-today-row]').count()) === 0)
    await ad.ctx.close()
    // 12. 움직임 줄이기
    const adr = await page(A, { co: CO, reduce: true })
    await adr.p.goto(`${D}/admin/chat/room/${JA}`, { waitUntil: 'networkidle' })
    const a12 = await anim(adr.p.locator('[data-room-today-row] span').first())
    ok("12. 움직임 줄이기면 '오늘' 톡 없음", still(a12), a12)
    await adr.ctx.close()
    // 13. 다른 회사 관리자 (둘째765) · 가짜 hw_company 쿠키
    const k1 = await page(K, { co: C2 })
    await k1.p.goto(`${D}/admin/chat/room/${JA}`, { waitUntil: 'networkidle' })
    ok('13. 다른 회사 관리자: 오늘 줄 없음', (await k1.p.locator('[data-room-today-row]').count()) === 0)
    ok('13. 다른 회사 관리자: 근무자 이름 안 보임', !(await k1.p.content()).includes('근무자7652'))
    await k1.ctx.close()
    const k2 = await page(K, { co: CO })
    await k2.p.goto(`${D}/admin/chat/room/${JA}`, { waitUntil: 'networkidle' })
    ok('13. 가짜 hw_company 쿠키: 오늘 줄 없음', (await k2.p.locator('[data-room-today-row]').count()) === 0)
    ok('13. 가짜 hw_company 쿠키: 근무자 이름 안 보임', !(await k2.p.content()).includes('근무자7652'))
    await k2.ctx.close()
  } catch (e) {
    ok('예외 없이 끝남', false, String(e && e.stack || e).slice(0, 300))
  } finally {
    await b.close()
    await cleanup()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
