// ✏️ 정기 개선 2027-01-02 12:35 새 파일
// 기능(관리자 현장 운영) · 관리자 문의함 단체방 목록에서 오늘 행사 방 카드에 '미출근 n' (시작했는데 출퇴근 기록 없는 확정자 · 이 회사만)
//   누르면 카드 대신 그 행사 출퇴근 탭에서 미출근만 (?st=absent · 관리자 홈 숫자와 같은 주소) · 시작 전 방·안 온 사람 없는 방은 칩 없음
//   검색할 때도 오늘 행사 방이 끝난 방보다 위
// 디자인 · 오늘 방 카드 왼쪽 초록 띠 + 초록 아이콘 칸 + 이름 옆 '● 오늘' (0.25초 톡 · 움직임 줄이기면 그냥 보임) · 360px 옆으로 넘침 없음 · 한 줄
//   가짜 DB 자료만 (전화번호 없는 근무자) · 끝나면 만든 자료 지움
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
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
const id764 = (p, n) => `${p}-0000-4000-8000-${(0x7640000 + n).toString(16).padStart(12, '0')}`
const U1 = id764('bbbbbbbb', 1), U2 = id764('bbbbbbbb', 2)
const JA = id764('cccccccc', 1), JF = id764('cccccccc', 2), JB = id764('cccccccc', 3), JD = id764('cccccccc', 4)
const T1 = id764('eeeeeeee', 1)
const C2 = id764('99999999', 2), K = id764('aaaaaaaa', 9) // 다른 회사(둘째764)와 그 회사만 맡은 관리자
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const still = (a) => a.startsWith('none') || /0\.01ms|1e-05s|\b0s/.test(a)

;(async () => {
  // 자정 근처는 피함 (오늘 근무 00:10 시작 · 23:58 시작 방이 '시작 전'이어야 함)
  for (;;) { const m = kmin(); if (m >= 15 && m <= 1420) break; await wait(20e3) }
  const at = new Date(Date.now() - 3 * 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const CO = base.company_id
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const cleanup = async () => {
    await rest(`attendance?id=eq.${T1}`, 'DELETE').catch(() => {})
    for (const j of [JA, JF, JB, JD]) {
      await rest(`job_chat_reads?job_id=eq.${j}`, 'DELETE').catch(() => {})
      await rest(`applications?job_id=eq.${j}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${j}`, 'DELETE').catch(() => {})
    }
    for (const u of [U1, U2]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`company_members?company_id=eq.${C2}&user_id=eq.${K}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${K}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  await cleanup()
  const [c1] = await rest(`companies?id=eq.${CO}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째764', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ7641', created_at: at })
  await rest('users', 'POST', { ...ua, id: K, name: '둘째관리764', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: K, role: 'owner', created_at: at })
  for (const [u, name] of [[U1, '근무자7641'], [U2, '근무자7642']]) await rest('users', 'POST', { ...uw, id: u, name, phone: null, emergency_phone: null, is_super: false, attendance: [], ratings: [] })
  let an = 0
  const jobs = {}
  const mk = async (jid, uids, title, d0, d1, t0, t1) => {
    const job = { ...base, id: jid, title, start_date: d0, end_date: d1, start_time: t0, end_time: t1, status: 'open', audience: 'worker', event_name: null, day_times: null, meeting_point: null, dress_code: null, supplies: null }
    jobs[jid] = job
    await rest('jobs', 'POST', { ...job, applications: uids.map(() => ({ status: 'approved' })) })
    for (const uid of uids) await rest('applications', 'POST', { ...wa, id: id764('11111111', 100 + ++an), user_id: uid, job_id: jid, status: 'approved', available_dates: null, position: null, decided_at: at, created_at: at, job })
  }
  await mk(JD, [U1], '단체방764 지난', day(-3), day(-3), '09:00:00', '18:00:00')
  await mk(JA, [U1, U2], '단체방764 오늘', day(-1), day(1), '00:10:00', '23:55:00')
  await mk(JF, [U1], '단체방764 저녁', day(0), day(0), '23:58:00', '23:59:00')
  await mk(JB, [U1], '단체방764 모레', day(2), day(2), '09:00:00', '18:00:00')
  // U2만 오늘 출근 → 오늘 방(JA) 미출근은 U1 한 명
  await rest('attendance', 'POST', { id: T1, job_id: JA, user_id: U2, company_id: CO, work_date: day(0), clock_in: new Date(Date.now() - 20 * 60e3).toISOString(), clock_out: null, adj_in: null, adj_out: null, sched_start: null, sched_end: null, paid: false, paid_at: null, note: null, created_at: at, job: jobs[JA] })
  // 관리자는 모든 방에 참여한 걸로 (진행 중인 방이 위 목록에 보이게)
  for (const j of [JA, JF, JB, JD]) await rest('job_chat_reads', 'POST', { job_id: j, user_id: A, read_at: new Date().toISOString() })

  const b = await chromium.launch()
  const page = async (u, { reduce = false, co } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    const cs = [{ name: 'alba_session', value: cookie(u), url: D }, { name: 'alba_roster', value: roster(u), url: D }]
    if (co) cs.push({ name: 'hw_company', value: co, url: D })
    await ctx.addCookies(cs)
    return { ctx, p: await ctx.newPage() }
  }
  const cardOf = (p, j) => p.locator(`[data-room-row][href="/admin/chat/room/${j}"]`)
  try {
    // 1~8. 관리자 · 단체방 목록
    const c1p = await page(A, { co: CO })
    const p = c1p.p
    const r = await p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    ok('1. 관리자 문의함 열림', r && r.status() === 200, r && r.status())
    const ca = cardOf(p, JA), cf = cardOf(p, JF), cb = cardOf(p, JB)
    ok('1. 오늘 방(여러 날 · 어제 시작) 카드 있음', (await ca.count()) === 1)
    const tA = ca.locator('[data-room-today]')
    ok("1. 오늘 방에 '오늘' 표시", (await tA.count()) === 1 && sp(await tA.innerText().catch(() => '')) === '오늘', await tA.innerText().catch(() => ''))
    ok("1. 시작 전 오늘 방(JF)도 '오늘' 표시", (await cf.locator('[data-room-today]').count()) === 1)
    ok("2. 모레 방(JB)은 '오늘' 없음", (await cb.count()) === 1 && (await cb.locator('[data-room-today]').count()) === 0)
    ok("2. 끝난 방(JD)은 '오늘' 없음", (await cardOf(p, JD).locator('[data-room-today]').count()) === 0)
    const shA = await ca.evaluate((e) => getComputedStyle(e).boxShadow)
    const shB = await cb.evaluate((e) => getComputedStyle(e).boxShadow)
    ok('3. 오늘 방 카드 왼쪽 초록 띠', /inset/.test(shA) && shA !== shB, `${shA} | ${shB}`)
    const icA = ((await ca.locator('[data-room-icon]').getAttribute('class')) || '')
    const icB = ((await cb.locator('[data-room-icon]').getAttribute('class')) || '')
    ok('3. 오늘 방 아이콘 칸은 초록 · 다른 방은 그대로', icA.includes('emerald') && icB.includes('brand-50') && !icB.includes('emerald'))
    // 미출근 칩
    const ab = ca.locator('[data-room-absent]')
    ok("4. 오늘 방에 '미출근 1명'", (await ab.count()) === 1 && sp(await ab.innerText().catch(() => '')) === '미출근 1명' && (await ab.getAttribute('data-room-absent')) === '1', await ab.innerText().catch(() => ''))
    ok('4. 시작 전 방(JF)은 미출근 칩 없음', (await cf.locator('[data-room-absent]').count()) === 0)
    ok('4. 모레 방(JB)은 미출근 칩 없음', (await cb.locator('[data-room-absent]').count()) === 0)
    ok('4. 날짜·확정 줄 글자 그대로', sp(await ca.innerText()).includes('확정 2명'))
    const link = ab.locator('[data-home-count="absent"]')
    ok('4. 칩은 링크 역할 (role=link)', (await link.getAttribute('role')) === 'link')
    const a1 = await anim(tA)
    ok("5. '오늘' 0.25초 톡", a1.includes('pop') && a1.includes('0.25s'), a1)
    const a2 = await anim(ab)
    ok("5. '미출근' 0.25초 톡", a2.includes('pop') && a2.includes('0.25s'), a2)
    ok('6. 360px 옆으로 넘침 없음', await noSide(p))
    const one = await ca.evaluate((card) => {
      const t = card.querySelector('[data-room-today]').getBoundingClientRect()
      const n = card.querySelector('.truncate.font-bold').getBoundingClientRect()
      const a = card.querySelector('[data-room-absent]').getBoundingClientRect()
      const c = card.getBoundingClientRect()
      return { same: Math.abs(t.top - n.top) < 6, inT: t.right <= c.right && t.left >= c.left, inA: a.right <= c.right && a.left >= c.left && a.height <= 22 }
    })
    ok("6. '오늘'은 이름과 한 줄", one.same, JSON.stringify(one))
    ok('6. 표시·칩이 카드 안에서 잘리지 않음', one.inT && one.inA, JSON.stringify(one))
    if (SHOTS) { await ca.evaluate((e) => e.scrollIntoView({ block: 'center' })); await wait(400); await p.screenshot({ path: `${SHOTS}/764-admin.png` }) }
    // 7. 칩 누르면 출퇴근 탭 미출근만 (카드는 방으로)
    await link.click()
    await p.waitForURL(new RegExp(`/admin/jobs/${JA}\\?tab=att&date=${day(0)}&st=absent`), { timeout: 15000 }).catch(() => {})
    ok('7. 칩 누르면 그 행사 출퇴근 탭 미출근만', p.url().includes(`/admin/jobs/${JA}?tab=att&date=${day(0)}&st=absent`), p.url())
    await p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    ok('7. 카드 주소는 그대로 방으로', (await cardOf(p, JA).getAttribute('href')) === `/admin/chat/room/${JA}`)
    // 8. 검색할 때도 오늘 방이 끝난 방보다 위
    await p.goto(`${D}/admin/chat?q=${encodeURIComponent('단체방764')}`, { waitUntil: 'networkidle' })
    const order = await p.locator('[data-room-row]').evaluateAll((es) => es.map((e) => e.getAttribute('href')))
    const iA = order.indexOf(`/admin/chat/room/${JA}`), iD = order.indexOf(`/admin/chat/room/${JD}`), iB = order.indexOf(`/admin/chat/room/${JB}`), iF = order.indexOf(`/admin/chat/room/${JF}`)
    ok('8. 검색 결과에 4개 방', iA >= 0 && iD >= 0 && iB >= 0 && iF >= 0, JSON.stringify(order))
    ok('8. 오늘 방 둘이 끝난 방·모레 방보다 위', iA < iD && iF < iD && iA < iB && iF < iB, `${iA} ${iF} ${iD} ${iB}`)
    ok('8. 오늘 방끼리는 원래 순서 (시작일 순)', iA < iF, `${iA} ${iF}`)
    await c1p.ctx.close()

    // 9. U1도 출근 → 칩 사라짐
    await rest(`attendance?id=eq.${T1}`, 'PATCH', { user_id: U1 })
    const c2p = await page(A, { co: CO })
    await c2p.p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    ok('9. 다른 사람이 안 왔으면 칩 다시 1명 (U2)', (await cardOf(c2p.p, JA).locator('[data-room-absent]').getAttribute('data-room-absent').catch(() => '')) === '1')
    await c2p.ctx.close()
    await rest('attendance', 'POST', { id: id764('eeeeeeee', 2), job_id: JA, user_id: U2, company_id: CO, work_date: day(0), clock_in: new Date(Date.now() - 10 * 60e3).toISOString(), clock_out: null, adj_in: null, adj_out: null, sched_start: null, sched_end: null, paid: false, paid_at: null, note: null, created_at: at, job: jobs[JA] })
    const c3p = await page(A, { co: CO })
    await c3p.p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    ok("9. 둘 다 출근하면 '미출근' 칩 없음 · '오늘'은 그대로", (await cardOf(c3p.p, JA).locator('[data-room-absent]').count()) === 0 && (await cardOf(c3p.p, JA).locator('[data-room-today]').count()) === 1)
    await c3p.ctx.close()
    await rest(`attendance?id=eq.${id764('eeeeeeee', 2)}`, 'DELETE').catch(() => {})
    await rest(`attendance?id=eq.${T1}`, 'PATCH', { user_id: U2 })

    // 10. 다른 회사 화면에는 이 방·표시 없음 (억지 쿠키 포함)
    const c6 = await page(K, { co: C2 })
    const r6 = await c6.p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    ok('10. 다른 회사 관리자 문의함 열림', r6 && r6.status() === 200, r6 && r6.status())
    ok('10. 다른 회사 화면엔 764 방·표시·칩 없음', (await c6.p.locator(`[href^="/admin/chat/room/${JA}"]`).count()) === 0 && (await c6.p.locator('[data-room-absent]').count()) === 0)
    await c6.ctx.addCookies([{ name: 'hw_company', value: CO, url: D }])
    await c6.p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    ok('10. 억지 회사 쿠키로도 본사 방 칩 없음', (await c6.p.locator(`[data-room-row][href="/admin/chat/room/${JA}"]`).count()) === 0 && (await c6.p.locator('[data-room-absent]').count()) === 0)
    await c6.ctx.close()

    // 11. 움직임 줄이기
    const c8 = await page(A, { co: CO, reduce: true })
    await c8.p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    const t8 = cardOf(c8.p, JA).locator('[data-room-today]'), k8 = cardOf(c8.p, JA).locator('[data-room-absent]')
    ok("11. (움직임 줄이기) '오늘'·칩 그대로 보임", (await t8.isVisible().catch(() => false)) && (await k8.isVisible().catch(() => false)))
    const a8 = await anim(t8), b8 = await anim(k8)
    ok('11. (움직임 줄이기) 움직임 없음', still(a8) && still(b8), `${a8} | ${b8}`)
    await c8.ctx.close()
  } catch (e) {
    ok('예외 없음', false, e && e.message)
  } finally {
    await b.close()
    await cleanup()
    await rest(`attendance?id=eq.${id764('eeeeeeee', 2)}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
