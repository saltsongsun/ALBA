// 묶음 635 (정기 개선 2026-12-24 17:35 UTC · 12/25 02:35 KST)
// 기능(근무자 휴대폰) · '예정된 근무' 목록의 내일 근무 카드에 '내일 챙길 것' — 집결 줄 + 복장·준비물 체크 (큰 '다음 근무' 카드와 같은 칩 · 같은 저장 칸)
//   · 오늘 근무가 있어 큰 카드가 안 나올 때도 전날 밤 미리 챙김 · 모레부터는 안 보임 · 다른 회사 근무도 카드마다
//   · 복장·준비물이 하나뿐이거나 20자 넘게 길면 칩 대신 적힌 그대로 한 줄씩 (빠지는 말 없음)
//   · '다음 근무' 큰 카드도 칩이 안 나올 때 복장·준비물을 한 줄씩 (예전엔 안 보였음) · 칩이 나오면 그대로
// 디자인·움직임 · 챙길 것을 다 체크하면 칸이 연한 초록(0.2초) + '✅ 준비 끝!' 0.25초 톡 (방금 눌렀을 때만 · 다시 열면 톡 없이 초록) · 움직임 줄이기면 톡 없음
// 자료 분리 · 내 확정 근무만 · 다른 근무자 화면에 안 보임 · 360px 옆으로 안 밀림
// node scripts/qa/batch635.cjs <default 앱> <default 가짜> <shots>
// (도움 줄 4개는 다른 묶음과 같음)
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6350000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const [Y, Z] = [1, 2].map((n) => id('bbbbbbbb', n))
// JT1: 내일 · 테스트 · 집결 + 칩 3개 / JT2: 내일 · 둘째635 · 복장이 길게 (칩 대신 한 줄) / JD: 3일 뒤 (내일 아님)
const [JT1, JT2, JD] = [1, 2, 3].map((n) => id('cccccccc', n))
const APPS = Array.from({ length: 6 }, (_, i) => id('11111111', i + 1))
const LONG = '행사 측에서 나눠 주는 유니폼 상의를 꼭 입어 주세요635'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kstDay = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [wApp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const tomorrow = kstDay(Date.now() + 864e5)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째635', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6351', created_at: at })
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const day = (n) => kstDay(Date.now() + n * 864e5)
  for (const [jid, co, cname, title, s, mp, dress, sup] of [
    [JT1, C1, c1.company_name, '내일 첫째635', day(1), '정문 앞635', '검은 바지, 흰 셔츠', '신분증'],
    [JT2, C2, '주식회사 둘째635', '내일 둘째635', day(1), null, LONG, null],
    [JD, C1, c1.company_name, '사흘 뒤635', day(3), '후문635', '운동화, 모자', '물병'],
  ]) {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: cname }, title, event_name: null, status: 'open', start_date: s, end_date: s, start_time: '09:00:00', end_time: '18:00:00', meeting_point: mp, dress_code: dress, supplies: sup, conditions: null, audience: 'worker', created_at: at })
  }
  const full = {}
  for (const jid of [JT1, JT2, JD]) full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
  const users = {}
  for (const [uid, name, ph] of [[Y, '와이635', '01063500001'], [Z, '제트635', '01063500002']]) {
    users[uid] = { ...uw, id: uid, name, phone: ph, nickname: null, created_at: at }
    await rest('users', 'POST', users[uid])
  }
  const app = (i, jid, co, uid) => rest('applications', 'POST', { ...wApp, id: APPS[i], company_id: co, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, decided_at: at, created_at: at, user: users[uid] ?? wApp.user, job: full[jid] })
  await app(0, JT1, C1, W)
  await app(1, JT2, C2, W)
  await app(2, JD, C1, W)
  await app(3, JT2, C2, Y) // Y: 오늘 근무 없음 · 다음 근무(큰 카드)가 복장 긴 근무
  await app(4, JT1, C1, Z) // Z: 오늘 근무 없음 · 다음 근무(큰 카드)가 칩 3개 근무

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = (p, name, sel) => (SHOTS ? (sel ? p.locator(sel).first().screenshot({ path: `${SHOTS}/${name}.png` }) : p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false })).catch(() => {}) : null)
  const goMe = async (p) => { await p.goto(`${D}/me`, { waitUntil: 'networkidle' }); await p.waitForTimeout(600) }
  const prep = (p, jid) => p.locator(`[data-tomorrow-prep="${jid}"]`)

  try {
    // ── 1. 오늘 근무가 있는 W: 큰 '다음 근무' 카드 없음 → 목록 카드에 내일 챙길 것 ──
    const w = await mk(W)
    await goMe(w)
    ok('W: 오늘 근무가 있어 큰 다음 근무 카드 없음', (await w.locator('[data-next-work]').count()) === 0)
    const p1 = prep(w, JT1)
    ok('내일 근무(테스트) 목록 카드에 내일 챙길 것 칸', (await p1.count()) === 1)
    const meet = one(await p1.locator('[data-tomorrow-meet]').innerText().catch(() => ''))
    ok("집결 줄 '집결 정문 앞635'", meet.includes('집결') && meet.includes('정문 앞635'), meet)
    const box1 = p1.locator('[data-prep-checklist]')
    const btns = box1.locator('button')
    ok('복장·준비물 체크 칩 3개 · 0/3', (await btns.count()) === 3 && one(await box1.locator('[data-prep-count]').innerText()) === '0/3', one(await box1.innerText().catch(() => '')))
    const chipText = one(await box1.innerText().catch(() => ''))
    ok('칩: 검은 바지 · 흰 셔츠 · 신분증', ['검은 바지', '흰 셔츠', '신분증'].every((x) => chipText.includes(x)), chipText)
    ok('칩이 나오면 복장·준비물 줄은 따로 안 그림 (같은 말 두 번 없음)', (await p1.locator('[data-tomorrow-dress], [data-tomorrow-supplies]').count()) === 0)
    const card1 = w.locator(`[id="work-${APPS[0]}"]`)
    ok('칸은 그 근무 카드 안 · 내일 올 수 있나요 줄 위', await card1.evaluate((c, jid) => {
      const p = c.querySelector(`[data-tomorrow-prep="${jid}"]`)
      const f = c.querySelector('[data-coming]')
      return !!p && (!f || !!(p.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING))
    }, JT1).catch(() => false))
    const anim = await p1.evaluate((e) => getComputedStyle(e).animationDuration).catch(() => '')
    ok('칸이 0.25초 올라오며 나타남', anim === '0.25s', anim)
    // 다른 회사 내일 근무: 복장이 길게 적힘 → 칩 대신 한 줄 그대로
    const p2 = prep(w, JT2)
    ok('다른 회사(둘째635) 내일 근무 카드에도 칸', (await p2.count()) === 1)
    const dr = one(await p2.locator('[data-tomorrow-dress]').innerText().catch(() => ''))
    ok('긴 복장은 칩 대신 적힌 그대로 한 줄 (빠지는 말 없음)', dr.includes('복장') && dr.includes(LONG) && (await p2.locator('[data-prep-checklist]').count()) === 0, dr)
    ok('집결이 없으면 집결 줄 없음', (await p2.locator('[data-tomorrow-meet]').count()) === 0)
    ok('사흘 뒤 근무 카드에는 칸 없음 (내일만)', (await prep(w, JD).count()) === 0 && (await w.locator(`[id="work-${APPS[2]}"]`).count()) === 1)
    ok('360px: 옆으로 안 밀림', await noSide(w))
    const inside = await card1.evaluate((c) => {
      const r = c.getBoundingClientRect()
      return [...c.querySelectorAll('[data-tomorrow-prep] *')].every((e) => { const q = e.getBoundingClientRect(); return q.width === 0 || (q.left >= r.left - 0.5 && q.right <= r.right + 0.5) })
    }).catch(() => false)
    ok('360px: 칸 글·칩이 카드 밖으로 안 나감', inside)
    await card1.scrollIntoViewIfNeeded()
    await shot(w, '635-1-tomorrow-list')
    const dw = await p2.evaluate((e) => e.scrollWidth <= e.clientWidth + 1).catch(() => false)
    ok('360px: 긴 복장 줄이 칸 안에서 줄바꿈', dw)
    await w.locator(`[id="work-${APPS[1]}"]`).scrollIntoViewIfNeeded()
    await shot(w, '635-2-long-dress')

    // ── 2. 다 체크하면 초록 + '준비 끝!' 톡 ──
    ok('처음엔 초록 아님 (data-prep-all 없음)', (await box1.getAttribute('data-prep-all')) === null)
    await btns.nth(0).click()
    await btns.nth(1).click()
    ok('두 개 체크 2/3 · 아직 초록 아님', one(await box1.locator('[data-prep-count]').innerText()) === '2/3' && (await box1.getAttribute('data-prep-all')) === null)
    await btns.nth(2).click()
    await w.waitForTimeout(60)
    const doneT = one(await box1.innerText().catch(() => ''))
    ok("마지막 하나를 누르면 '✅ 준비 끝!' · 3/3", doneT.includes('준비 끝') && one(await box1.locator('[data-prep-count]').innerText()) === '3/3', doneT.slice(0, 60))
    ok('칸이 초록 (data-prep-all)', (await box1.getAttribute('data-prep-all')) === '')
    const pop = box1.locator('[data-prep-done-pop]')
    const popD = await pop.evaluate((e) => getComputedStyle(e).animationDuration).catch(() => '')
    ok("방금 다 챙기면 '준비 끝!'이 0.25초 톡", (await pop.count()) === 1 && popD === '0.25s', popD)
    const tr = await box1.evaluate((e) => getComputedStyle(e).transitionDuration).catch(() => '')
    ok('칸 색이 0.2초에 바뀜', tr.split(',').map((x) => x.trim()).includes('0.2s'), tr)
    const bg = await box1.evaluate((e) => new Promise((r) => setTimeout(() => r(getComputedStyle(e).backgroundColor), 350))).catch(() => '')
    ok('바뀐 뒤 칸 바탕이 연한 초록', /^(rgb|oklch|lab|color)/.test(bg) && bg !== 'rgba(0, 0, 0, 0)', bg)
    await shot(w, '635-3-done', `[id="work-${APPS[0]}"]`)
    // 같은 저장 칸 → 내일 오늘 근무 카드·큰 카드에 이어짐
    const saved = await w.evaluate((k) => localStorage.getItem(k), `prep-${JT1}-${tomorrow}`)
    ok('체크는 큰 카드·오늘 근무 카드와 같은 저장 칸 (prep-공고-그날)', !!saved && JSON.parse(saved).length === 3, String(saved))
    // 다시 열면 톡 없이 초록
    await goMe(w)
    const box1b = prep(w, JT1).locator('[data-prep-checklist]')
    ok('다시 열어도 3/3 · 초록 그대로', one(await box1b.locator('[data-prep-count]').innerText().catch(() => '')) === '3/3' && (await box1b.getAttribute('data-prep-all')) === '')
    ok('다시 열면 톡 없음 (방금 누른 때만)', (await box1b.locator('[data-prep-done-pop]').count()) === 0)
    await box1b.locator('button').nth(0).click()
    ok('하나 풀면 2/3 · 초록 풀림', one(await box1b.locator('[data-prep-count]').innerText()) === '2/3' && (await box1b.getAttribute('data-prep-all')) === null)

    // ── 3. 움직임 줄이기: 톡 없음 ──
    const wr = await mk(W, { reduce: true })
    await goMe(wr)
    const br = prep(wr, JT1).locator('[data-prep-checklist]')
    const ar = await prep(wr, JT1).evaluate((e) => getComputedStyle(e).animationName).catch(() => '')
    ok('움직임 줄이기: 칸 올라오는 움직임 없음', ar === 'none', ar)
    // 이 창은 저장 칸이 비어 있음 → 셋 다 눌러 끝냄
    for (let i = 0; i < 3; i++) await br.locator('button').nth(i).click()
    const an = await br.locator('[data-prep-done-pop]').evaluate((e) => getComputedStyle(e).animationName).catch(() => 'x')
    ok("움직임 줄이기: '준비 끝!' 톡 없음 (글자·초록만)", an === 'none' && (await br.getAttribute('data-prep-all')) === '', an)
    const trR = await br.evaluate((e) => getComputedStyle(e).transitionDuration).catch(() => '')
    ok('움직임 줄이기: 색 바뀜도 바로 (0 또는 앱 전체 규칙 0.01ms)', trR.split(',').every((x) => parseFloat(x) < 0.01), trR)
    await wr.context().close()

    // ── 4. 큰 '다음 근무' 카드: 칩이 안 나오면 복장·준비물을 한 줄씩 ──
    const y = await mk(Y)
    await goMe(y)
    const nw = y.locator('[data-next-work]')
    ok('Y: 오늘 근무 없음 → 큰 다음 근무 카드 (내일 둘째635)', (await nw.count()) === 1 && one(await nw.innerText().catch(() => '')).includes('내일 둘째635'))
    const ndr = one(await nw.locator('[data-next-dress]').innerText().catch(() => ''))
    ok('큰 카드: 칩이 안 나오면 복장을 적힌 그대로 (예전엔 안 보였음)', ndr.includes('복장') && ndr.includes(LONG) && (await nw.locator('[data-prep-checklist]').count()) === 0, ndr)
    ok('큰 카드: 준비물이 없으면 준비물 줄 없음', (await nw.locator('[data-next-supplies]').count()) === 0)
    ok('큰 카드에 나온 근무는 목록에 칸이 따로 안 나옴 (같은 근무 두 번 없음)', (await prep(y, JT2).count()) === 0)
    ok('Y 화면에 W·Z의 다른 근무 집결이 안 보임', !one(await y.locator('main').innerText().catch(() => '')).includes('정문 앞635'))
    ok('360px: 옆으로 안 밀림 (큰 카드)', await noSide(y))
    await shot(y, '635-4-next-long', '[data-next-work]')
    const z = await mk(Z)
    await goMe(z)
    const nz = z.locator('[data-next-work]')
    ok('Z: 큰 카드에 칩 3개 그대로 · 복장·준비물 줄은 안 더함', (await nz.locator('[data-prep-checklist] button').count()) === 3 && (await nz.locator('[data-next-dress], [data-next-supplies]').count()) === 0)
    ok('Z: 큰 카드 집결 줄 그대로', one(await nz.innerText().catch(() => '')).includes('집결 정문 앞635'))
    ok('Z 화면에 W의 다른 회사 근무(둘째635)가 안 보임', !one(await z.locator('main').innerText().catch(() => '')).includes('내일 둘째635'))

    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e?.message ?? e).slice(0, 200))
  } finally {
    await b.close()
    // 정리: 이 묶음이 만든 자료만 지움
    for (const a of APPS) await rest(`applications?id=eq.${a}`, 'DELETE')
    for (const j of [JT1, JT2, JD]) await rest(`jobs?id=eq.${j}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    for (const u of [Y, Z]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})()
