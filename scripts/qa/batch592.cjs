// 묶음 592 (정기 개선 2026-12-18 10:35 KST)
// · 내 정보 '행사 경력'에 '이 앱에서 일한 행사' — 여러 회사에서 일한 것도 한 번에 (회사 이름은 넣지 않음)
//   - 근무 기록(출근)이 있고 끝난 공고만 · 지원만 하고 안 일한 공고 · 오늘 근무 중인 공고 · 남의 근무는 없음
//   - 행사 이름(없으면 공고 제목) · 기간 '연.월 · n일' / 하루면 '연.월.일' · 역할은 공고 '하는 일'
//   - '+ 넣기' → 경력 줄이 생기고 '✓ 넣음' · 2개 이상 남으면 '모두 넣기' · '경력 저장'을 눌러야 저장
//   - '정보 채우기' 칸 · 접힌 경력 줄에 '일한 행사 n개 넣기'
// · '지우기' 뒤 5초 '되돌리기' · '+ 경력 추가'로 만든 빈 줄은 행사명 칸에 바로 커서
// · 움직임 줄이기면 떠오름 없음 · 360px 옆으로 안 밀림 · 자바스크립트 오류 없음
// · 회사 분리: 다른 근무자는 자기 행사만 봄
// node scripts/qa/batch592.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5920000 + n).toString(16).padStart(12, '0')}`
const W2 = id('bbbbbbbb', 2), C2 = id('99999999', 1), JA = id('cccccccc', 1), JB = id('cccccccc', 2), JC = id('cccccccc', 3), JE = id('cccccccc', 4)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  const at = new Date(Date.now() - 60 * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const { applications: _a, attendance: _t, ...jb } = base
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const [wApp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [att0] = await rest(`attendance?user_id=eq.${W}`)
  // 다른 회사 C2
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '별빛기획오구이', verified: true, seal_image: null, join_code: 'ZZZZ5921', created_at: at })
  const job = (jid, co, coName, f) => ({ ...jb, id: jid, company_id: co, company: { company_name: coName }, status: 'closed', start_time: '09:00:00', end_time: '18:00:00', ...f })
  const A1 = job(JA, C1, c1.company_name, { title: '진주남강유등축제 관람객 안내', event_name: '2026 진주남강유등축제', task: '관람객 안내, 동선 통제', start_date: kday(-20), end_date: kday(-18) })
  const B1 = job(JB, C2, '별빛기획오구이', { title: '별빛 부스 행사592', event_name: null, task: null, start_date: kday(-5), end_date: kday(-5) })
  const C3 = job(JC, C1, c1.company_name, { title: '지원만한 행사592', event_name: null, task: '주차', start_date: kday(-9), end_date: kday(-9) })
  const E1 = job(JE, C2, '별빛기획오구이', { title: '남의행사592', event_name: null, task: '물품', start_date: kday(-3), end_date: kday(-3) })
  for (const j of [A1, B1, C3, E1]) await rest('jobs', 'POST', j)
  let an = 0
  const app = (jid, j, uid, status = 'approved') => rest('applications', 'POST', { ...wApp, id: id('eeeeeeee', ++an), job_id: jid, job: { ...wApp.job, ...j }, user_id: uid, status, available_dates: null, created_at: at, decided_at: at })
  await app(JA, A1, W); await app(JB, B1, W); await app(JC, C3, W)
  // W2: 다른 근무자 (자기 행사 하나)
  await rest('users', 'POST', { ...ub, id: W2, name: '둘째오구이', phone: '01059200002', careers: [], created_at: at })
  await app(JE, E1, W2)
  let tn = 0
  const work = (jid, j, co, uid, d) =>
    rest('attendance', 'POST', { ...att0, id: id('abababab', ++tn), job_id: jid, company_id: co, user_id: uid, work_date: d, clock_in: `${d}T00:00:00.000Z`, clock_out: `${d}T09:00:00.000Z`, adj_in: null, adj_out: null, paid: true, paid_at: at, job: { ...att0.job, ...j } })
  for (const d of [kday(-20), kday(-19), kday(-18)]) await work(JA, A1, C1, W, d)
  await work(JB, B1, C2, W, kday(-5))
  await work(JE, E1, C2, W2, kday(-3))
  await rest(`users?id=eq.${W}`, 'PATCH', { careers: [] })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, path) => { await p.goto(D + path); await p.waitForLoadState('networkidle').catch(() => {}) }
  const box = (p) => p.locator('[data-career-suggest]')
  const picks = (p) => p.locator('[data-career-pick]')
  const careersVal = (p) => p.locator('input[name="careers"]').inputValue().then((v) => JSON.parse(v))
  try {
    const w = await mk(W)
    // ── 1. 정보 채우기 칸 · 접힌 경력 줄
    await open(w, '/me/profile')
    const tile = one(await w.locator('[data-profile-checks] a[href="#careers"]').innerText().catch(() => ''))
    ok("정보 채우기 '행사 경력' 칸: '일한 행사 2개 넣기'", tile.includes('일한 행사 2개 넣기'), tile)
    const left = one(await w.locator('[data-career-left]').innerText().catch(() => ''))
    ok("접힌 경력 줄: '이 앱에서 일한 행사 2개 넣기'", left === '이 앱에서 일한 행사 2개 넣기', left)
    ok('360px 옆으로 안 밀림 (접힌 화면)', await noSide(w))

    // ── 2. 펼치면 일한 행사 목록
    await w.locator('[data-profile-checks] a[href="#careers"]').click()
    await box(w).waitFor({ timeout: 10000 }).catch(() => {})
    ok('칸을 누르면 경력이 펼쳐지고 일한 행사 상자', await box(w).isVisible())
    const head = one(await box(w).locator('p').first().innerText().catch(() => ''))
    ok("머리말 '이 앱에서 일한 행사 2개'", head === '이 앱에서 일한 행사 2개', head)
    const rows = (await picks(w).allInnerTexts()).map(one)
    ok('2개: 최근 것부터 (별빛 부스 → 유등축제)', rows.length === 2 && rows[0].startsWith('별빛 부스 행사592') && rows[1].startsWith('2026 진주남강유등축제'), rows.join(' / '))
    const [y5, m5, d5] = kday(-5).split('-')
    ok(`하루 근무: 기간 '${y5}.${m5}.${d5}' · 하는 일 없으면 기간만`, rows[0].includes(`${y5}.${m5}.${d5}`) && !rows[0].includes(' · '), rows[0])
    ok("여러 날: '연.월 · 3일 · 관람객 안내, 동선 통제' (행사 이름은 공고의 행사 이름)", /^2026 진주남강유등축제 \d{4}\.\d{2}(~\d{1,4}(\.\d{1,2})?)? · 3일 · 관람객 안내, 동선 통제/.test(rows[1]), rows[1])
    const boxText = one(await box(w).innerText())
    ok('회사 이름은 안 보임 (두 회사 다)', !boxText.includes('별빛기획오구이') && !boxText.includes(c1.company_name), boxText.slice(0, 120))
    ok("'회사 이름은 넣지 않아요' 안내", boxText.includes('회사 이름은 넣지 않아요'))
    ok('지원만 한 공고 · 오늘 근무 중인 공고 · 남의 행사는 없음', !boxText.includes('지원만한 행사592') && !boxText.includes(base.title) && !boxText.includes('남의행사592'))
    ok("'모두 넣기' 보임 (2개 남음)", await w.locator('[data-career-add-all]').isVisible())
    ok('360px 옆으로 안 밀림 (펼친 화면)', await noSide(w))
    if (SHOTS) await w.locator('#careers').screenshot({ path: `${SHOTS}/592-suggest.png` }).catch(() => {})

    // ── 3. '+ 넣기' 한 개
    await picks(w).nth(1).locator('button').click()
    await sleep(300)
    const v1 = await careersVal(w)
    ok("'+ 넣기' → 경력 줄이 생김 (행사·기간·역할 그대로)", v1.length === 1 && v1[0].event === '2026 진주남강유등축제' && / · 3일$/.test(v1[0].period) && v1[0].role === '관람객 안내, 동선 통제', JSON.stringify(v1))
    ok("넣은 행사는 '✓ 넣음'", one(await picks(w).nth(1).innerText()).endsWith('✓ 넣음') && (await picks(w).nth(1).getAttribute('data-career-pick')) === 'in')
    ok('넣은 줄 표시 (테두리 한 번)', (await w.locator('[data-career-row][data-fresh="suggest"][data-filled]').count()) === 1)
    ok("1개만 남으면 '모두 넣기' 없음", (await w.locator('[data-career-add-all]').count()) === 0)
    // 저장
    await w.locator('#careers button[type="submit"]').click()
    await w.getByText('경력 1개를 저장했어요.').waitFor({ timeout: 10000 }).catch(() => {})
    const [u1] = await rest(`users?id=eq.${W}&select=careers`)
    ok("'경력 저장' → 저장됨 (회사 이름 없음)", Array.isArray(u1.careers) && u1.careers.length === 1 && u1.careers[0].event === '2026 진주남강유등축제' && !JSON.stringify(u1.careers).includes(c1.company_name), JSON.stringify(u1.careers))
    await open(w, '/me/profile')
    const left2 = one(await w.locator('[data-career-left]').innerText().catch(() => ''))
    ok("다시 열면 접힌 줄 '1개 · 이 앱에서 일한 행사 1개 넣기'", left2 === '1개 · 이 앱에서 일한 행사 1개 넣기', left2)
    ok("경력이 생기면 '정보 채우기'의 경력 칸은 없음", (await w.locator('[data-profile-checks] a[href="#careers"]').count()) === 0)

    // ── 4. 모두 넣기 · 지우기 되돌리기 · 빈 줄 커서
    await open(w, '/me/profile#careers')
    await box(w).waitFor({ timeout: 10000 }).catch(() => {})
    ok("저장한 것은 처음부터 '✓ 넣음'", (await picks(w).nth(1).getAttribute('data-career-pick')) === 'in' && (await picks(w).nth(0).getAttribute('data-career-pick')) === 'out')
    await picks(w).nth(0).locator('button').click()
    await sleep(300)
    const v2 = await careersVal(w)
    ok('새로 넣은 것은 위로 (2개)', v2.length === 2 && v2[0].event === '별빛 부스 행사592' && v2[1].event === '2026 진주남강유등축제', JSON.stringify(v2.map((c) => c.event)))
    await w.locator('[data-career-row]').nth(0).getByRole('button', { name: '지우기' }).click()
    await w.locator('[data-career-undo]').waitFor({ timeout: 3000 }).catch(() => {})
    const undoT = one(await w.locator('[data-career-undo]').innerText().catch(() => ''))
    ok("지우면 '경력 1을 지웠어요 · 되돌리기'", undoT === '경력 1을 지웠어요 되돌리기', undoT)
    ok("지운 행사는 다시 '+ 넣기'", (await picks(w).nth(0).getAttribute('data-career-pick')) === 'out')
    await w.locator('[data-career-undo] button').click()
    await sleep(300)
    const v3 = await careersVal(w)
    ok('되돌리기 → 같은 자리에 그대로', v3.length === 2 && v3[0].event === '별빛 부스 행사592', JSON.stringify(v3.map((c) => c.event)))
    ok('되돌린 뒤 안내는 사라짐', (await w.locator('[data-career-undo]').count()) === 0)
    await w.locator('[data-career-row]').nth(1).getByRole('button', { name: '지우기' }).click()
    const undo2 = one(await w.locator('[data-career-undo]').innerText().catch(() => ''))
    ok("두 번째 줄을 지우면 '경력 2를 지웠어요' (을/를 맞춤)", undo2.startsWith('경력 2를 지웠어요'), undo2)
    await sleep(5600)
    ok('5초 지나면 되돌리기 안내가 사라짐', (await w.locator('[data-career-undo]').count()) === 0)
    await w.getByRole('button', { name: '+ 경력 추가' }).click()
    await sleep(200)
    const focused = await w.evaluate(() => document.activeElement?.getAttribute('placeholder') ?? '')
    ok("'+ 경력 추가' → 새 줄 행사명 칸에 바로 커서", focused.startsWith('행사명'), focused)
    const emptyRow = w.locator('[data-career-row][data-fresh="empty"]')
    await emptyRow.getByRole('button', { name: '지우기' }).click()
    ok('빈 줄을 지우면 되돌리기 안내 없음', (await w.locator('[data-career-undo]').count()) === 0)
    ok('360px 옆으로 안 밀림 (넣은 뒤)', await noSide(w))
    if (SHOTS) await w.locator('#careers').screenshot({ path: `${SHOTS}/592-added.png` }).catch(() => {})

    // ── 5. 다른 근무자는 자기 행사만
    const w2 = await mk(W2)
    await open(w2, '/me/profile#careers')
    await box(w2).waitFor({ timeout: 10000 }).catch(() => {})
    const t2 = one(await box(w2).innerText().catch(() => ''))
    ok('W2: 자기 행사 1개만 (W의 행사 없음)', t2.startsWith('이 앱에서 일한 행사 1개') && t2.includes('남의행사592') && !t2.includes('진주남강유등축제') && !t2.includes('별빛 부스'), t2.slice(0, 80))

    // ── 6. 움직임 줄이기
    const r = await mk(W2, { reducedMotion: 'reduce' })
    await open(r, '/me/profile#careers')
    await box(r).waitFor({ timeout: 10000 }).catch(() => {})
    ok('움직임 줄이기: 일한 행사 상자 떠오름 없음', (await box(r).evaluate((el) => getComputedStyle(el).animationName).catch(() => 'x')) === 'none')
    await picks(r).nth(0).locator('button').click()
    await sleep(200)
    ok('움직임 줄이기: 넣은 줄 테두리 없음', (await r.locator('[data-career-row][data-filled]').evaluate((el) => getComputedStyle(el).animationName).catch(() => 'x')) === 'none')

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
