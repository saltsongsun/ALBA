// 묶음 510 (정기 개선 2026-12-08 02:35 KST)
// 기능 · 관리자 현장 운영: 긴급 투입 QR '크게 띄우기 · 여러 명에게 보여 주기'
//   누르면 화면 가득 흰 바탕 QR (아래 메뉴보다 위) · 공고 제목 · '휴대폰 카메라로 찍어 주세요' · '오늘 합류 n명'(10초마다 새 숫자)
//   · 되는 휴대폰이면 화면이 꺼지지 않게 켜 둠 ('화면이 꺼지지 않게 켜 뒀어요') · 다른 앱에 갔다 오면 다시 켬 · 안 되는 휴대폰은 아무 말 없음
//   · '닫기'·Esc로 닫으면 켜 둔 것 풀고 뒤 화면 스크롤 되돌림 · QR 0.25초 커지며 · 바탕 0.15초 (움직임 줄이기면 바로)
// 기능 · 여러 회사 (근무자 휴대폰): 근무자 단체방 제목 위에 어느 회사 방인지 '[테] 테스트 · 단체방'
//   (부르는 이름만 · '주식회사'는 1px 안쪽 · 글자·길게 누르기는 전체 이름 · 끝난 행사 방도 · 회사 첫 글자 0.25초 톡)
// 자료 분리: 다른 회사만 맡은 관리자는 이 공고 QR 화면을 못 엶 · 그 회사 QR의 합류 수에 우리 회사 합류가 안 섞임
//   · 그 방에 확정 안 된 근무자는 방(회사 줄 포함)을 못 봄
// node scripts/qa/batch510.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const APPLICANT = '33333333-0000-4000-8000-000000000011'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5100000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2)
const M2 = id('aaaaaaaa', 1), NEWBIE = id('bbbbbbbb', 1)
const [K2, K3, K4] = [1, 2, 3].map((n) => id('cccccccc', n))
const appId = (n) => id('eeeeeeee', n)
const MEMO = '긴급 투입(QR)'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

// 화면 켜 두기 흉내 (요청·풀기 횟수를 셈) — 진짜 휴대폰처럼 '풀림' 알림도 보냄
const fakeWake = () => {
  window.__wl = { req: 0, rel: 0, last: null }
  const make = () => {
    const t = new EventTarget()
    t.released = false
    t.release = async () => { if (t.released) return; t.released = true; window.__wl.rel++; t.dispatchEvent(new Event('release')) }
    return t
  }
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { window.__wl.req++; const l = make(); window.__wl.last = l; return l } } })
}
const noWake = () => { Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: undefined }) }

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${base.company_id}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName1 = c1?.company_name ?? ''
  const core1 = coName1.replace(/^\s*(주식회사|\(주\)|㈜)\s*/, '').replace(/\s*(주식회사|\(주\)|㈜)\s*$/, '').trim()
  const job = async (jid, co, coName, title, day, last = day) => {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName }, title, status: 'open', start_date: kday(day), end_date: kday(last), applications: [], attendance: [], created_at: at })
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const app = (n, j, uid, name, extra = {}) => rest('applications', 'POST', { id: appId(n), job_id: j.id, company_id: j.company_id, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: j, user: { id: uid, name, phone: '01000000000' }, ...extra })
  // 둘째 회사(법인 표시 붙은 이름) · 셋째 회사(법인 표시 없음) · 둘째 회사만 맡은 관리자 M2
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 오일공', verified: true, join_code: 'ZZZZ5101', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '해피행사오일공', verified: true, join_code: 'ZZZZ5102', created_at: at })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘째대표510', phone: '01051000001', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M2, role: 'owner', created_at: at })
  await rest('users', 'POST', { ...ua, id: NEWBIE, name: '긴급510', phone: '01051000002', role: 'worker', is_super: false })
  // W 확정: 둘째 회사 오늘 공고 K2 · 셋째 회사 모레 K3 · 우리 회사 어제 끝난 K4
  const k2 = await job(K2, C2, '주식회사 오일공', '둘째회사 오늘행사510', 0)
  const k3 = await job(K3, C3, '해피행사오일공', '셋째회사 행사510', 2)
  const k4 = await job(K4, base.company_id, coName1, '어제 끝난 행사510', -1)
  await app(1, k2, W, '근무자')
  await app(2, k3, W, '근무자')
  await app(3, k4, W, '근무자')

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false, wake = 'fake' } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (wake === 'fake') await ctx.addInitScript(fakeWake)
    if (wake === 'none') await ctx.addInitScript(noWake)
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }
  const big = (p) => p.locator('[data-qr-big]')
  const anim = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName} ${s.animationDuration}` }).catch(() => '')

  // ── 1. 관리자: QR 카드 아래 '크게 띄우기' ──
  const a = await mk(A)
  await a.goto(`${D}/admin/jobs/${J}/qr`, { waitUntil: 'networkidle' })
  const openBtn = a.locator('[data-qr-big-open]')
  await openBtn.waitFor({ timeout: 15000 }).catch(() => {})
  ok("QR 아래 '크게 띄우기 · 여러 명에게 보여 주기' 버튼", one(await openBtn.innerText().catch(() => '')) === '크게 띄우기 · 여러 명에게 보여 주기', one(await openBtn.innerText().catch(() => '')))
  ok('닫혀 있을 땐 큰 화면 없음 (인쇄에도 안 섞임)', (await big(a).count()) === 0)
  ok('360px 옆으로 안 밀림 · 버튼 한 줄', (await noSide(a)) && (await openBtn.evaluate((el) => el.getBoundingClientRect().height <= 56).catch(() => false)))
  const joined0 = Number(await a.locator('[data-qr-joined-count]').getAttribute('data-qr-joined-count').catch(() => 'NaN'))
  if (SHOTS) {
    await openBtn.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await a.waitForTimeout(300)
    const r = await a.locator('.print-sheet').evaluate((el) => { const b = el.getBoundingClientRect(); return { y: b.y, h: b.height } })
    await a.screenshot({ path: `${SHOTS}/510-qr-button.png`, clip: { x: 0, y: Math.max(0, r.y + r.h - 420), width: 360, height: 420 } }).catch(() => {})
  }

  // ── 2. 누르면 화면 가득 ──
  await openBtn.click()
  await big(a).waitFor({ timeout: 5000 }).catch(() => {})
  const box = await big(a).evaluate((el) => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) }).catch(() => [])
  ok('화면 가득 (0,0,360,740) · 대화 상자', JSON.stringify(box) === '[0,0,360,740]' && (await big(a).getAttribute('role')) === 'dialog' && (await big(a).getAttribute('aria-modal')) === 'true', JSON.stringify(box))
  const qw = await a.locator('[data-qr-big-code] svg').evaluate((el) => Math.round(el.getBoundingClientRect().width)).catch(() => 0)
  ok('QR이 크게 (폭 300px 이상 · 카드 안 QR보다 큼)', qw >= 300, String(qw))
  ok('아래 메뉴보다 위 (화면 아래쪽을 눌러도 큰 화면)', await a.evaluate(() => !!document.elementFromPoint(180, 715)?.closest('[data-qr-big]')))
  ok('공고 제목 · 회사 · 날짜', one(await a.locator('[data-qr-big-title]').innerText().catch(() => '')) === one(base.title) && one(await big(a).innerText()).includes(coName1), one(await a.locator('[data-qr-big-title]').innerText().catch(() => '')))
  ok("'휴대폰 카메라로 찍어 주세요'", one(await big(a).innerText()).includes('휴대폰 카메라로 찍어 주세요'))
  ok(`'오늘 합류 ${joined0}명' (아래 목록과 같은 수)`, (await a.locator('[data-qr-big-joined]').getAttribute('data-qr-big-joined').catch(() => '')) === String(joined0) && one(await a.locator('[data-qr-big-joined]').innerText().catch(() => '')) === `오늘 합류 ${joined0}명`, one(await a.locator('[data-qr-big-joined]').innerText().catch(() => '')))
  await a.locator('[data-qr-big-awake]').waitFor({ timeout: 3000 }).catch(() => {})
  ok("화면 켜 두기 요청 1번 · '화면이 꺼지지 않게 켜 뒀어요'", (await a.evaluate(() => window.__wl.req)) === 1 && (await big(a).getAttribute('data-qr-awake')) === '1' && one(await a.locator('[data-qr-big-awake]').innerText().catch(() => '')).includes('화면이 꺼지지 않게 켜 뒀어요'))
  ok('뒤 화면은 안 밀림 (스크롤 잠금)', (await a.evaluate(() => document.documentElement.style.overflow)) === 'hidden')
  ok("'닫기'에 손가락이 바로 (초점)", await a.evaluate(() => document.activeElement?.hasAttribute('data-qr-big-close')))
  ok('QR 0.25초 커지며 · 바탕 0.15초', (await anim(a.locator('[data-qr-big-code]'))) === 'pop 0.25s' && (await anim(big(a))) === 'pt-fade 0.15s', `${await anim(a.locator('[data-qr-big-code]'))} / ${await anim(big(a))}`)
  ok('360px 옆으로 안 밀림 (큰 화면)', await noSide(a))
  if (SHOTS) {
    await a.waitForTimeout(400)
    await a.screenshot({ path: `${SHOTS}/510-qr-big.png` }).catch(() => {})
  }

  // ── 3. 휴대폰이 화면 켜 두기를 풀었다가 (다른 앱) 돌아오면 다시 켬 ──
  await a.evaluate(() => window.__wl.last.release())
  await a.waitForFunction(() => document.querySelector('[data-qr-big]')?.getAttribute('data-qr-awake') === '0', null, { timeout: 3000 }).catch(() => {})
  ok("풀리면 '켜 뒀어요' 글자 사라짐", (await a.locator('[data-qr-big-awake]').count()) === 0)
  await a.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await a.waitForFunction(() => document.querySelector('[data-qr-big]')?.getAttribute('data-qr-awake') === '1', null, { timeout: 3000 }).catch(() => {})
  ok('돌아오면 다시 켬 (요청 2번)', (await a.evaluate(() => window.__wl.req)) === 2 && (await a.locator('[data-qr-big-awake]').count()) === 1)

  // ── 4. 띄워 둔 채로 새 사람이 합류하면 숫자가 바뀜 (10초 자동 갱신) · 큰 화면은 그대로 ──
  await app(9, base, NEWBIE, '긴급510', { admin_memo: MEMO, decided_at: new Date().toISOString() })
  await a.waitForFunction((n) => document.querySelector('[data-qr-big-joined]')?.getAttribute('data-qr-big-joined') === String(n), joined0 + 1, { timeout: 16000 }).catch(() => {})
  ok(`새 합류 → '오늘 합류 ${joined0 + 1}명' (큰 화면 그대로 · 숫자 톡)`, (await a.locator('[data-qr-big-joined]').getAttribute('data-qr-big-joined').catch(() => '')) === String(joined0 + 1) && (await big(a).count()) === 1 && (await anim(a.locator('[data-qr-big-joined] b'))) === 'pop 0.25s')

  // ── 5. Esc로 닫기 → 켜 둔 것 풀기 · 스크롤 되돌림 · 버튼으로 초점 ──
  await a.keyboard.press('Escape')
  await big(a).waitFor({ state: 'detached', timeout: 3000 }).catch(() => {})
  ok('Esc로 닫힘 · 켜 둔 것 풀림 · 스크롤 되돌림', (await big(a).count()) === 0 && (await a.evaluate(() => window.__wl.rel)) === 2 && (await a.evaluate(() => document.documentElement.style.overflow)) === '')
  ok('닫으면 크게 띄우기 버튼으로 초점', await a.evaluate(() => document.activeElement?.hasAttribute('data-qr-big-open')))
  // '닫기' 버튼
  await openBtn.click()
  await big(a).waitFor({ timeout: 3000 }).catch(() => {})
  await a.locator('[data-qr-big-close]').click()
  await big(a).waitFor({ state: 'detached', timeout: 3000 }).catch(() => {})
  ok("'닫기'로 닫힘 · 요청 3번/풀기 3번", (await big(a).count()) === 0 && (await a.evaluate(() => `${window.__wl.req}/${window.__wl.rel}`)) === '3/3', await a.evaluate(() => `${window.__wl.req}/${window.__wl.rel}`))

  // ── 6. 화면 켜 두기가 안 되는 휴대폰: 큰 QR은 그대로 · 아무 말 없음 · 오류 없음 ──
  const n = await mk(A, { wake: 'none' })
  await n.goto(`${D}/admin/jobs/${J}/qr`, { waitUntil: 'networkidle' })
  await n.locator('[data-qr-big-open]').click().catch(() => {})
  await big(n).waitFor({ timeout: 5000 }).catch(() => {})
  await n.waitForTimeout(300)
  ok("안 되는 휴대폰: 큰 QR은 나오고 '켜 뒀어요'는 없음", (await big(n).count()) === 1 && (await n.locator('[data-qr-big-awake]').count()) === 0 && (await big(n).getAttribute('data-qr-awake')) === '0')

  // ── 7. 움직임 줄이기 ──
  const r = await mk(A, { reduce: true })
  await r.goto(`${D}/admin/jobs/${J}/qr`, { waitUntil: 'networkidle' })
  await r.locator('[data-qr-big-open]').click().catch(() => {})
  await big(r).waitFor({ timeout: 5000 }).catch(() => {})
  ok('움직임 줄이기: QR·바탕 움직임 없음', (await anim(r.locator('[data-qr-big-code]'))).startsWith('none') && (await anim(big(r))).startsWith('none'), `${await anim(r.locator('[data-qr-big-code]'))} / ${await anim(big(r))}`)

  // ── 8. 자료 분리: 둘째 회사만 맡은 관리자 ──
  const m2 = await mk(M2)
  const res = await m2.goto(`${D}/admin/jobs/${J}/qr`, { waitUntil: 'networkidle' })
  const m2txt = one(await m2.locator('body').innerText().catch(() => ''))
  ok('다른 회사 관리자는 이 공고 QR 화면을 못 엶 (크게 띄우기도 없음)', (await m2.locator('[data-qr-big-open]').count()) === 0 && !m2txt.includes(base.title), String(res?.status()))
  await m2.goto(`${D}/admin/jobs/${K2}/qr`, { waitUntil: 'networkidle' })
  await m2.locator('[data-qr-big-open]').click().catch(() => {})
  await big(m2).waitFor({ timeout: 5000 }).catch(() => {})
  ok("대조: 자기 회사 공고는 크게 띄우기 됨 · 합류 0명 (우리 회사 합류 '긴급510'은 안 섞임)", one(await m2.locator('[data-qr-big-title]').innerText().catch(() => '')) === '둘째회사 오늘행사510' && (await m2.locator('[data-qr-big-joined]').getAttribute('data-qr-big-joined').catch(() => '')) === '0' && !one(await m2.locator('body').innerText()).includes('긴급510'))

  // ── 9. 근무자 단체방: 제목 위 회사 줄 ──
  const w = await mk(W)
  const roomLine = (p) => p.locator('[data-room-company]')
  await w.goto(`${D}/me/chat/room/${J}`, { waitUntil: 'networkidle' })
  await roomLine(w).waitFor({ timeout: 15000 }).catch(() => {})
  const l1 = roomLine(w)
  ok(`우리 회사 방: '${core1} · 단체방' (부르는 이름만)`, (await l1.getAttribute('data-room-company')) === core1 && one(await l1.innerText().catch(() => '')).endsWith('· 단체방'), one(await l1.innerText().catch(() => '')))
  ok('글자·길게 누르기는 전체 이름', one(await l1.textContent()).includes(coName1) && (await l1.locator('[title]').getAttribute('title')) === coName1)
  ok('회사 첫 글자 표시 · 0.25초 톡', (await l1.locator('[data-company-mark]').innerText().catch(() => '')) === Array.from(core1)[0] && (await anim(l1.locator('[data-company-mark]'))) === 'pop 0.25s', `${await l1.locator('[data-company-mark]').innerText().catch(() => '')} ${await anim(l1.locator('[data-company-mark]'))}`)
  ok('제목 위 한 줄 · 360px 옆으로 안 밀림', (await l1.evaluate((el) => el.getBoundingClientRect().height <= 24 && el.getBoundingClientRect().bottom <= (el.nextElementSibling?.getBoundingClientRect().top ?? 0) + 1).catch(() => false)) && (await noSide(w)))
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/510-room-company.png`, clip: { x: 0, y: 60, width: 360, height: 260 } }).catch(() => {})
  await w.goto(`${D}/me/chat/room/${K2}`, { waitUntil: 'networkidle' })
  await roomLine(w).waitFor({ timeout: 15000 }).catch(() => {})
  const l2 = roomLine(w)
  const legal = await l2.locator('[data-legal]').evaluateAll((els) => els.map((e) => `${e.textContent}|${Math.round(e.getBoundingClientRect().width)}`))
  ok("다른 회사 방: '오일공' · '주식회사'는 1px 안쪽", (await l2.getAttribute('data-room-company')) === '오일공' && legal.length === 1 && legal[0].startsWith('주식회사') && legal[0].endsWith('|1') && (await l2.locator('[data-company-mark]').innerText()) === '오', JSON.stringify(legal))
  await w.goto(`${D}/me/chat/room/${K3}`, { waitUntil: 'networkidle' })
  await roomLine(w).waitFor({ timeout: 15000 }).catch(() => {})
  ok("법인 표시 없는 회사: '해피행사오일공' 그대로 (숨김 칸 없음)", (await roomLine(w).getAttribute('data-room-company')) === '해피행사오일공' && (await roomLine(w).locator('[data-legal]').count()) === 0)
  await w.goto(`${D}/me/chat/room/${K4}`, { waitUntil: 'networkidle' })
  await roomLine(w).waitFor({ timeout: 15000 }).catch(() => {})
  ok('끝난 행사 방에도 회사 줄 (근무 정보 대신 \'같은 근무 단체방\' 줄인 방)', (await roomLine(w).getAttribute('data-room-company')) === core1 && one(await w.locator('body').innerText()).includes('같은 근무 단체방'))

  // ── 10. 자료 분리: 그 방에 확정 안 된 근무자 ──
  const x = await mk(APPLICANT)
  await x.goto(`${D}/me/chat/room/${K2}`, { waitUntil: 'networkidle' })
  const xt = one(await x.locator('body').innerText().catch(() => ''))
  ok('확정 안 된 근무자는 다른 회사 방(회사 줄 포함)을 못 봄', (await roomLine(x).count()) === 0 && !xt.includes('오일공') && !xt.includes('둘째회사 오늘행사510'))

  // ── 11. 움직임 줄이기 (방) ──
  const wr = await mk(W, { reduce: true })
  await wr.goto(`${D}/me/chat/room/${J}`, { waitUntil: 'networkidle' })
  await roomLine(wr).waitFor({ timeout: 15000 }).catch(() => {})
  ok('움직임 줄이기: 회사 첫 글자 톡 없음', (await anim(roomLine(wr).locator('[data-company-mark]'))).startsWith('none'))

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()

  // 정리
  for (const n of [1, 2, 3, 9]) await rest(`applications?id=eq.${appId(n)}`, 'DELETE')
  for (const j of [K2, K3, K4]) await rest(`jobs?id=eq.${j}`, 'DELETE')
  await rest(`company_members?user_id=eq.${M2}`, 'DELETE')
  for (const u of [M2, NEWBIE]) await rest(`users?id=eq.${u}`, 'DELETE')
  for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE')
  console.log(fails === 0 ? 'ALL PASSED' : `${fails} FAILED`)
  process.exit(fails === 0 ? 0 : 1)
})().catch((e) => { console.error(e); process.exit(2) })
