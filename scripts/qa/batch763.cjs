// ✏️ 정기 개선 2027-01-02 11:35 새 파일
// 기능(근무자 휴대폰 사용성) · '문의' 대화 목록 단체방 줄에 안 본 고정 공지 '📌 공지 · 첫 줄' (예전 마지막 말 미리보기 대신) + 누르면 그 방 ?pin=1
//   이 회사 글만 · 내가 쓴 글 빼고 · 끝난 방은 안 봄 · 방을 열면 사라지고 예전 미리보기로 돌아옴
// 기능(관리자 현장 운영) · 관리자 문의함 단체방 목록 진행 중인 방 카드에 '📌 읽음 n/m' (다 읽으면 초록 '📌 다 읽음') — 방 안 'n/m명'과 같은 숫자
//   이 회사 고정 글만 · 끝난 방·고정 없는 방은 칩 없음 · 날짜·확정 줄 글자는 그대로
// 디자인 · 📌 0.25초 톡 · 움직임 줄이기면 움직임 없음 · 360px 옆으로 넘침 없음 · 한 줄 · 가짜 DB 자료만 (전화번호 없는 근무자) · 끝나면 만든 자료 지움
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
const id763 = (p, n) => `${p}-0000-4000-8000-${(0x7630000 + n).toString(16).padStart(12, '0')}`
const U1 = id763('bbbbbbbb', 1), U2 = id763('bbbbbbbb', 2)
const JA = id763('cccccccc', 1), JB = id763('cccccccc', 2), JC = id763('cccccccc', 3), JD = id763('cccccccc', 4), JE = id763('cccccccc', 5)
const M1 = id763('eeeeeeee', 1), M3 = id763('eeeeeeee', 3), M4 = id763('eeeeeeee', 4), M5 = id763('eeeeeeee', 5)
const C2 = id763('99999999', 2), K = id763('aaaaaaaa', 9) // 다른 회사(둘째763)와 그 회사만 맡은 관리자
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const still = (a) => a.startsWith('none') || /0\.01ms|1e-05s|\b0s/.test(a)

;(async () => {
  // 자정 근처는 피함 (오늘 근무 00:10 ~ 23:55)
  for (;;) { const m = kmin(); if (m >= 15 && m <= 1420) break; await wait(20e3) }
  const at = new Date(Date.now() - 3 * 3600e3).toISOString()
  const pinAt = new Date(Date.now() - 3600e3).toISOString()
  const before = new Date(Date.now() - 2 * 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const CO = base.company_id
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const cleanup = async () => {
    for (const m of [M1, M3, M4, M5]) await rest(`job_chat?id=eq.${m}`, 'DELETE').catch(() => {})
    for (const j of [JA, JB, JC, JD, JE]) {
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
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째763', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ7631', created_at: at })
  await rest('users', 'POST', { ...ua, id: K, name: '둘째관리763', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: K, role: 'owner', created_at: at })
  for (const [u, name] of [[U1, '근무자7631'], [U2, '근무자7632']]) await rest('users', 'POST', { ...uw, id: u, name, phone: null, emergency_phone: null, is_super: false, attendance: [], ratings: [] })
  let an = 0
  const mk = async (jid, uids, title, d0, t0, t1) => {
    const job = { ...base, id: jid, title, start_date: d0, end_date: d0, start_time: t0, end_time: t1, status: 'open', audience: 'worker', event_name: null, day_times: null, meeting_point: null, dress_code: null, supplies: null }
    await rest('jobs', 'POST', { ...job, applications: uids.map(() => ({ status: 'approved' })) })
    for (const uid of uids) await rest('applications', 'POST', { ...wa, id: id763('11111111', 100 + ++an), user_id: uid, job_id: jid, status: 'approved', available_dates: null, position: null, decided_at: at, created_at: at, job })
  }
  await mk(JA, [U1, U2], '단체방763 오늘', day(0), '00:10:00', '23:55:00')
  await mk(JB, [U1], '단체방763 내일', day(1), '09:00:00', '18:00:00')
  await mk(JC, [U1], '단체방763 다른글', day(2), '09:00:00', '18:00:00')
  await mk(JD, [U1], '단체방763 지난', day(-3), '09:00:00', '18:00:00')
  await mk(JE, [U1], '단체방763 내글', day(4), '09:00:00', '18:00:00')
  const chat = (id, job, body, sender = A, fromAdmin = true, when = pinAt) => rest('job_chat', 'POST', { id, job_id: job, company_id: CO, sender_id: sender, from_admin: fromAdmin, body, pinned_at: when, created_at: when })
  await chat(M1, JA, '내일 집결은 정문 앞 9시예요763\n둘째 줄은 안 보여야 해요')
  await chat(M3, JC, '다른 회사 글763')
  await rest(`job_chat?id=eq.${M3}`, 'PATCH', { company_id: '99999999-0000-4000-8000-000000763999' }) // 공고 회사와 다른 회사 글 (보이면 안 됨)
  await chat(M4, JD, '끝난 행사 공지763')
  await chat(M5, JE, '내가 고정한 글763', U1, false)
  // 관리자는 모든 방에 참여한 걸로 (진행 중인 방이 위 목록에 보이게 · 관리자 읽음은 숫자에 안 셈)
  for (const j of [JA, JB, JC, JD, JE]) await rest('job_chat_reads', 'POST', { job_id: j, user_id: A, read_at: new Date().toISOString() })

  const b = await chromium.launch()
  const page = async (u, { reduce = false, co } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    const cs = [{ name: 'alba_session', value: cookie(u), url: D }, { name: 'alba_roster', value: roster(u), url: D }]
    if (co) cs.push({ name: 'hw_company', value: co, url: D })
    await ctx.addCookies(cs)
    return { ctx, p: await ctx.newPage() }
  }
  const rowOf = (p, j) => p.locator(`[data-chat-row="room"][href^="/me/chat/room/${j}"]`)
  const cardOf = (p, j) => p.locator(`[data-room-row][href="/admin/chat/room/${j}"]`)
  try {
    // 1~7. 근무자 U1 · 문의 대화 목록
    const { ctx, p } = await page(U1)
    const r = await p.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    ok('1. /me/chat 열림', r && r.status() === 200, r && r.status())
    ok('1. 대화 목록이 보임', (await p.locator('[data-chat-list]').count()) === 1)
    const ra = rowOf(p, JA)
    ok('1. 오늘 방 줄 있음', (await ra.count()) === 1)
    const lab = ra.locator('[data-chat-room-pin]')
    ok("1. '📌 공지' 표시", sp(await lab.innerText().catch(() => '')) === '📌 공지', await lab.innerText().catch(() => ''))
    const body = sp(await ra.locator('[data-chat-room-pin-body]').innerText().catch(() => ''))
    ok('1. 공지 첫 줄만', body === '내일 집결은 정문 앞 9시예요763', body)
    ok('1. 둘째 줄은 안 보임', !sp(await ra.innerText()).includes('둘째 줄'))
    ok('1. 누르면 그 방 ?pin=1', (await ra.getAttribute('href')) === `/me/chat/room/${JA}?pin=1`, await ra.getAttribute('href'))
    const lt = await lab.evaluate((e) => e.getBoundingClientRect().top)
    const bt = await ra.locator('[data-chat-room-pin-body]').evaluate((e) => e.getBoundingClientRect().top)
    ok('1. 표시와 공지 글이 한 줄', Math.abs(lt - bt) < 6, `${lt} ${bt}`)
    ok('2. 고정 없는 방(JB)은 표시 없음 · 주소 그대로', (await rowOf(p, JB).locator('[data-chat-room-pin]').count()) === 0 && (await rowOf(p, JB).getAttribute('href')) === `/me/chat/room/${JB}`)
    ok('3. 다른 회사 글 방(JC)은 표시 없음', (await rowOf(p, JC).count()) === 1 && (await rowOf(p, JC).locator('[data-chat-room-pin]').count()) === 0)
    ok('4. 내가 고정한 글 방(JE)은 표시 없음', (await rowOf(p, JE).count()) === 1 && (await rowOf(p, JE).locator('[data-chat-room-pin]').count()) === 0)
    ok('5. 끝난 방(JD)은 표시 없음', (await rowOf(p, JD).locator('[data-chat-room-pin]').count()) === 0)
    ok('5. 표시는 하나뿐', (await p.locator('[data-chat-room-pin]').count()) === 1)
    const a1 = await anim(lab)
    ok('6. 📌 0.25초 톡', a1.includes('pop') && a1.includes('0.25s'), a1)
    ok('7. 360px 옆으로 넘침 없음', await noSide(p))
    const lr = await lab.evaluate((e) => { const r = e.getBoundingClientRect(); return r.right <= window.innerWidth && r.width > 20 })
    ok('7. 표시가 잘리지 않음', lr)
    if (SHOTS) { await ra.evaluate((e) => e.scrollIntoView({ block: 'center' })); await wait(400); await p.screenshot({ path: `${SHOTS}/763-list.png` }) }

    // 8~9. 눌러서 방 → 돌아오면 예전 미리보기
    await ra.click()
    await p.waitForURL(new RegExp(`/me/chat/room/${JA}\\?pin=1`), { timeout: 15000 })
    await p.waitForLoadState('networkidle')
    ok('8. 방 위 고정 공지 보임', await p.locator('[data-room-pinned]').waitFor({ state: 'visible', timeout: 10000 }).then(() => true).catch(() => false))
    await p.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    const ra2 = rowOf(p, JA)
    ok('9. 방을 연 뒤 표시 사라짐', (await ra2.locator('[data-chat-room-pin]').count()) === 0)
    ok('9. 주소도 예전 그대로', (await ra2.getAttribute('href')) === `/me/chat/room/${JA}`, await ra2.getAttribute('href'))
    ok('9. 예전 마지막 말 미리보기로 돌아옴', sp(await ra2.innerText()).includes('내일 집결은 정문 앞 9시예요763'))
    await ctx.close()

    // 10~15. 관리자 · 단체방 목록 (U1 읽음 · U2 안 읽음)
    const c5 = await page(A, { co: CO })
    const r5 = await c5.p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    ok('10. 관리자 문의함 열림', r5 && r5.status() === 200, r5 && r5.status())
    const ca = cardOf(c5.p, JA)
    const chip = ca.locator('[data-room-pin-reads]')
    ok('10. 오늘 방 카드에 읽음 칩', await chip.isVisible().catch(() => false))
    ok("10. '📌 읽음 1/2'", sp(await chip.innerText().catch(() => '')) === '📌 읽음 1/2' && (await chip.getAttribute('data-room-pin-reads')) === '1/2', await chip.innerText().catch(() => ''))
    ok('10. 날짜·확정 줄 글자 그대로', sp(await ca.innerText()).includes('확정 2명'))
    ok('11. 고정 없는 방(JB) 칩 없음', (await cardOf(c5.p, JB).count()) === 1 && (await cardOf(c5.p, JB).locator('[data-room-pin-reads]').count()) === 0)
    ok('11. 다른 회사 글 방(JC) 칩 없음', (await cardOf(c5.p, JC).count()) === 1 && (await cardOf(c5.p, JC).locator('[data-room-pin-reads]').count()) === 0)
    ok('11. 끝난 방(JD) 칩 없음', (await cardOf(c5.p, JD).locator('[data-room-pin-reads]').count()) === 0)
    const a5 = await anim(chip)
    ok('12. 칩 0.25초 톡', a5.includes('pop') && a5.includes('0.25s'), a5)
    const cls = (await chip.getAttribute('class')) || ''
    ok('12. 다 안 읽었으면 주황', cls.includes('amber'))
    ok('13. 360px 옆으로 넘침 없음', await noSide(c5.p))
    const fit = await chip.evaluate((e) => { const c = e.getBoundingClientRect(); const card = e.closest('[data-room-row]').getBoundingClientRect(); return c.right <= card.right && c.left >= card.left && c.height <= 22 })
    ok('13. 칩이 카드 안에서 잘리지 않음 · 한 줄', fit)
    if (SHOTS) { await ca.evaluate((e) => e.scrollIntoView({ block: 'center' })); await wait(400); await c5.p.screenshot({ path: `${SHOTS}/763-admin.png` }) }
    // 방 안 숫자와 같은지
    await c5.p.goto(`${D}/admin/chat/room/${JA}`, { waitUntil: 'networkidle' })
    const inRoom = sp(await c5.p.locator('[data-pinned-count]').innerText().catch(() => ''))
    ok("14. 방 안 '1/2명'과 같은 숫자", inRoom === '1/2명', inRoom)
    // U2도 읽음 → 다 읽음
    await rest('job_chat_reads', 'POST', { job_id: JA, user_id: U2, read_at: new Date().toISOString() })
    await c5.p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    const chip2 = cardOf(c5.p, JA).locator('[data-room-pin-reads]')
    ok("15. 다 읽으면 '📌 다 읽음' 초록", sp(await chip2.innerText().catch(() => '')) === '📌 다 읽음' && ((await chip2.getAttribute('class')) || '').includes('emerald') && (await chip2.getAttribute('data-room-pin-reads')) === 'all', await chip2.innerText().catch(() => ''))
    if (SHOTS) { await cardOf(c5.p, JA).evaluate((e) => e.scrollIntoView({ block: 'center' })); await wait(400); await c5.p.screenshot({ path: `${SHOTS}/763-admin-all.png` }) }
    // U2가 고정 전에 읽은 거면 안 읽은 걸로
    await rest(`job_chat_reads?job_id=eq.${JA}&user_id=eq.${U2}`, 'PATCH', { read_at: before })
    await c5.p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    ok("15. 고정 전에 읽었으면 다시 '1/2'", (await cardOf(c5.p, JA).locator('[data-room-pin-reads]').getAttribute('data-room-pin-reads').catch(() => '')) === '1/2')
    await c5.ctx.close()

    // 16. 다른 회사 화면에는 이 방·칩 없음
    const c6 = await page(K, { co: C2 })
    const r6 = await c6.p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    ok('16. 다른 회사 관리자 문의함 열림', r6 && r6.status() === 200, r6 && r6.status())
    ok('16. 다른 회사 화면엔 763 방·칩 없음', (await c6.p.locator(`[href^="/admin/chat/room/${JA}"]`).count()) === 0 && (await c6.p.locator('[data-room-pin-reads]').count()) === 0)
    // 억지 쿠키: 다른 회사 관리자가 본사 쿠키를 넣어도 본사 방 칩 안 보임
    await c6.ctx.addCookies([{ name: 'hw_company', value: CO, url: D }])
    await c6.p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    ok('16. 억지 회사 쿠키로도 본사 방 칩 없음', (await c6.p.locator(`[data-room-row][href="/admin/chat/room/${JA}"] [data-room-pin-reads]`).count()) === 0)
    await c6.ctx.close()

    // 17~18. 움직임 줄이기
    await rest(`job_chat_reads?job_id=eq.${JA}&user_id=eq.${U1}`, 'DELETE')
    const c7 = await page(U1, { reduce: true })
    await c7.p.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    const l7 = rowOf(c7.p, JA).locator('[data-chat-room-pin]')
    ok('17. (움직임 줄이기) 표시는 그대로 보임', await l7.isVisible().catch(() => false))
    const a7 = await anim(l7)
    ok('17. (움직임 줄이기) 움직임 없음', still(a7), a7)
    await c7.ctx.close()
    const c8 = await page(A, { co: CO, reduce: true })
    await c8.p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    const k8 = cardOf(c8.p, JA).locator('[data-room-pin-reads]')
    ok("18. (움직임 줄이기) 관리자 칩 '0/2'", (await k8.getAttribute('data-room-pin-reads').catch(() => '')) === '0/2')
    const a8 = await anim(k8)
    ok('18. (움직임 줄이기) 칩 움직임 없음', still(a8), a8)
    await c8.ctx.close()

    // 19. 다른 근무자(W) 목록엔 763 표시 없음
    const c9 = await page(W)
    await c9.p.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    ok('19. 다른 근무자 화면엔 763 방 없음', (await c9.p.locator(`[href^="/me/chat/room/${JA}"]`).count()) === 0)
    await c9.ctx.close()
  } catch (e) {
    ok('예외 없음', false, e && e.message)
  } finally {
    await b.close()
    await cleanup()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
