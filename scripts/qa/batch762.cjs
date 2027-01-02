// ✏️ 정기 개선 2027-01-02 10:35 새 파일
// 기능(근무자 휴대폰 사용성) · '내 근무' 오늘 근무 카드·다음 근무(크게 보이는) 카드에 '📌 단체방 공지 · 첫 줄 ›' 한 줄
//   내 확정 공고의 가장 최근 고정 공지를 아직 안 봤을 때만 (방을 연 적 없음 / 마지막으로 읽은 때가 고정보다 앞) · 메시지 회사 = 공고 회사일 때만
//   누르면 그 단체방 ?pin=1 → 방을 열면 읽은 때가 바뀌어 다음부터 안 보임 · 다른 근무자 화면엔 없음
// 디자인 · 📌 0.25초 톡 · 방에 들어오면 위 고정 공지 📌 톡 + 둘레 한 번 반짝 (data-filled) · 움직임 줄이기면 움직임 없음 · 관리자 방은 그대로
// 360px 옆으로 넘침 없음 · 한 줄 · 가짜 DB 자료만 (전화번호 없는 근무자) · 끝나면 만든 자료 지움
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
const id762 = (p, n) => `${p}-0000-4000-8000-${(0x7620000 + n).toString(16).padStart(12, '0')}`
const U1 = id762('bbbbbbbb', 1), U2 = id762('bbbbbbbb', 2)
const JA = id762('cccccccc', 1), JC = id762('cccccccc', 3), JB = id762('cccccccc', 2)
const M1 = id762('eeeeeeee', 1), M2 = id762('eeeeeeee', 2), M3 = id762('eeeeeeee', 3)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  // 자정 근처는 피함 (오늘 근무 00:10 ~ 23:55)
  for (;;) { const m = kmin(); if (m >= 15 && m <= 1420) break; await wait(20e3) }
  const at = new Date(Date.now() - 3 * 3600e3).toISOString()
  const pinAt = new Date(Date.now() - 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const CO = base.company_id
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const cleanup = async () => {
    for (const m of [M1, M2, M3]) await rest(`job_chat?id=eq.${m}`, 'DELETE').catch(() => {})
    for (const j of [JA, JB, JC]) {
      await rest(`job_chat_reads?job_id=eq.${j}`, 'DELETE').catch(() => {})
      await rest(`applications?job_id=eq.${j}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${j}`, 'DELETE').catch(() => {})
    }
    for (const u of [U1, U2]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
  }
  await cleanup()
  for (const [u, name] of [[U1, '근무자7621'], [U2, '근무자7622']]) await rest('users', 'POST', { ...uw, id: u, name, phone: null, emergency_phone: null, is_super: false, attendance: [], ratings: [] })
  const mk = async (jid, uid, title, d0, t0, t1) => {
    const job = { ...base, id: jid, title, start_date: d0, end_date: d0, start_time: t0, end_time: t1, status: 'open', audience: 'worker', event_name: null, day_times: null, meeting_point: null, dress_code: null, supplies: null }
    await rest('jobs', 'POST', { ...job, applications: [{ status: 'approved' }] })
    await rest('applications', 'POST', { ...wa, id: id762('11111111', parseInt(jid.slice(-2), 16) * 10 + parseInt(uid.slice(-1), 16)), user_id: uid, job_id: jid, status: 'approved', available_dates: null, position: null, decided_at: at, created_at: at, job })
  }
  await mk(JA, U1, '단체방762 오늘', day(0), '00:10:00', '23:55:00')
  await mk(JC, U1, '단체방762 오늘 둘째', day(0), '00:10:00', '23:50:00')
  await mk(JB, U2, '단체방762 다음', day(3), '09:00:00', '18:00:00')
  const chat = (id, job, body) => rest('job_chat', 'POST', { id, job_id: job, company_id: CO, sender_id: A, from_admin: true, body, pinned_at: pinAt, created_at: pinAt })
  await chat(M1, JA, '내일 집결은 정문 앞 9시예요762\n둘째 줄은 안 보여야 해요')
  await chat(M3, JC, '다른 회사 글762')
  await rest(`job_chat?id=eq.${M3}`, 'PATCH', { company_id: '99999999-0000-4000-8000-000000762999' }) // 공고 회사와 다른 회사 글 (보이면 안 됨)
  await chat(M2, JB, '다음 근무 공지762 · 주차는 지하 2층')
  // U2는 고정 전에 한 번 읽음 (안 본 걸로 쳐야 함)
  await rest('job_chat_reads', 'POST', { job_id: JB, user_id: U2, read_at: new Date(Date.now() - 2 * 3600e3).toISOString() })

  const b = await chromium.launch()
  const page = async (u, { reduce = false, co } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    const cs = [{ name: 'alba_session', value: cookie(u), url: D }, { name: 'alba_roster', value: roster(u), url: D }]
    if (co) cs.push({ name: 'hw_company', value: co, url: D })
    await ctx.addCookies(cs)
    return { ctx, p: await ctx.newPage() }
  }
  try {
    // 1~4. U1 · 오늘 근무 카드
    const { ctx, p } = await page(U1)
    const r = await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('1. /me 열림', r && r.status() === 200, r && r.status())
    const line = p.locator(`[data-room-pin-unseen="${JA}"]`)
    ok('1. 오늘 근무 카드에 단체방 공지 줄', await line.isVisible().catch(() => false))
    const txt = sp(await line.innerText().catch(() => ''))
    ok("1. '📌 단체방 공지 첫 줄 ›'", txt.includes('단체방 공지') && txt.includes('내일 집결은 정문 앞 9시예요762') && txt.endsWith('›'), txt)
    ok('1. 둘째 줄은 안 보임', !txt.includes('둘째 줄'), txt)
    ok('1. 그 단체방 ?pin=1 로', (await line.getAttribute('href')) === `/me/chat/room/${JA}?pin=1`, await line.getAttribute('href'))
    const h = await line.evaluate((e) => e.getBoundingClientRect().height)
    ok('1. 한 줄 (높이 48px 이하)', h > 0 && h <= 48, h)
    const inCard = await line.evaluate((e) => !!e.closest('[id^="work-"], #today-work'))
    ok('1. 오늘 근무 칸 안', inCard)
    ok('2. 다른 회사 글인 공고(JC)엔 줄 없음', (await p.locator(`[data-room-pin-unseen="${JC}"]`).count()) === 0)
    ok('2. 줄은 하나뿐', (await p.locator('[data-room-pin-unseen]').count()) === 1)
    const a1 = await anim(line.locator('span').first())
    ok('3. 📌 0.25초 톡', a1.includes('pop') && a1.includes('0.25s'), a1)
    ok('4. 360px 옆으로 넘침 없음', await noSide(p))
    if (SHOTS) { await line.evaluate((e) => e.scrollIntoView({ block: 'center' })); await wait(400); await p.screenshot({ path: `${SHOTS}/762-me-line.png` }) }

    // 5~7. 눌러서 방으로
    await line.click()
    await p.waitForURL(new RegExp(`/me/chat/room/${JA}\\?pin=1`), { timeout: 15000 })
    await p.waitForLoadState('networkidle')
    const pinned = p.locator('[data-room-pinned]')
    ok('5. 방 위 고정 공지 보임', await pinned.waitFor({ state: 'visible', timeout: 10000 }).then(() => true).catch(() => false))
    ok('5. data-pin-fresh', (await pinned.getAttribute('data-pin-fresh')) !== null)
    const head = sp(await pinned.locator('p').first().innerText().catch(() => ''))
    ok("5. 제목 글자 그대로 '📌 공지'", head === '📌 공지', head)
    const a2 = await anim(pinned.locator('p span').first())
    ok('6. 방 📌 0.25초 톡', a2.includes('pop') && a2.includes('0.25s'), a2)
    let flashed = false
    for (let t = 0; t < 30 && !flashed; t++) { flashed = (await pinned.getAttribute('data-filled')) !== null; if (!flashed) await wait(50) }
    ok('6. 둘레 한 번 반짝 (data-filled)', flashed)
    await wait(900)
    ok('6. 반짝임은 사라짐', (await pinned.getAttribute('data-filled')) === null)
    ok('7. 방 360px 옆으로 넘침 없음', await noSide(p))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/762-room.png` })

    // 8. 방을 열었으니 다음부터 안 보임
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('8. 방을 연 뒤 /me 줄 사라짐', (await p.locator(`[data-room-pin-unseen="${JA}"]`).count()) === 0)
    const [rd] = await rest(`job_chat_reads?job_id=eq.${JA}&user_id=eq.${U1}`)
    ok('8. 읽은 때가 고정 뒤로 바뀜', !!rd && rd.read_at >= pinAt, rd && rd.read_at)
    // 9. ?pin 없이 열면 반짝임 없음
    await p.goto(`${D}/me/chat/room/${JA}`, { waitUntil: 'networkidle' })
    ok('9. ?pin 없으면 data-pin-fresh 없음', (await p.locator('[data-room-pinned]').getAttribute('data-pin-fresh')) === null)
    await ctx.close()

    // 10~12. U2 · 다음 근무(크게 보이는) 카드 · 고정 전에 읽은 사람
    const c2 = await page(U2)
    await c2.p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const l2 = c2.p.locator(`[data-room-pin-unseen="${JB}"]`)
    ok('10. 다음 근무 카드에 줄 (고정 전에 읽음 = 안 봄)', await l2.isVisible().catch(() => false))
    const t2 = sp(await l2.innerText().catch(() => ''))
    ok('10. 첫 줄 그대로', t2.includes('다음 근무 공지762 · 주차는 지하 2층'), t2)
    ok('10. 360px 옆으로 넘침 없음', await noSide(c2.p))
    if (SHOTS) { await l2.scrollIntoViewIfNeeded(); await wait(400); await c2.p.screenshot({ path: `${SHOTS}/762-me-next.png` }) }
    await rest(`job_chat_reads?job_id=eq.${JB}&user_id=eq.${U2}`, 'PATCH', { read_at: new Date().toISOString() })
    await c2.p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('11. 고정 뒤에 읽었으면 줄 없음', (await c2.p.locator(`[data-room-pin-unseen="${JB}"]`).count()) === 0)
    await c2.ctx.close()

    // 12. 움직임 줄이기
    await rest(`job_chat_reads?job_id=eq.${JA}&user_id=eq.${U1}`, 'DELETE')
    const c3 = await page(U1, { reduce: true })
    await c3.p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const l3 = c3.p.locator(`[data-room-pin-unseen="${JA}"]`)
    ok('12. (움직임 줄이기) 줄은 그대로 보임', await l3.isVisible().catch(() => false))
    const a3 = await anim(l3.locator('span').first())
    ok('12. (움직임 줄이기) 📌 움직임 없음', a3.startsWith('none') || /0\.01ms|1e-05s|0s/.test(a3), a3)
    await c3.p.goto(`${D}/me/chat/room/${JA}?pin=1`, { waitUntil: 'networkidle' })
    const pr = c3.p.locator('[data-room-pinned]')
    let fl3 = false
    for (let t = 0; t < 20 && !fl3; t++) { fl3 = (await pr.getAttribute('data-filled')) !== null; if (!fl3) await wait(50) }
    ok('12. (움직임 줄이기) 반짝임 없음', !fl3)
    await c3.ctx.close()

    // 13~14. 다른 사람 · 관리자
    const c4 = await page(W)
    await c4.p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('13. 다른 근무자 화면엔 762 줄 없음', (await c4.p.locator(`[data-room-pin-unseen="${JA}"], [data-room-pin-unseen="${JB}"]`).count()) === 0)
    await c4.ctx.close()
    const c5 = await page(A, { co: CO })
    const r5 = await c5.p.goto(`${D}/admin/chat/room/${JA}?pin=1`, { waitUntil: 'networkidle' })
    ok('14. 관리자 단체방 열림', r5 && r5.status() === 200, r5 && r5.status())
    ok('14. 관리자 방은 그대로 (data-pin-fresh 없음)', (await c5.p.locator('[data-room-pinned][data-pin-fresh]').count()) === 0 && (await c5.p.locator('[data-room-pinned]').count()) === 1)
    await c5.ctx.close()
  } catch (e) {
    ok('예외 없음', false, e && e.message)
  } finally {
    await b.close()
    await cleanup()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
