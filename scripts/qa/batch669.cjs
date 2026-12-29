// 묶음 669 (✏️ 정기 개선 2026-12-29 12:35 KST)
// ① 출석 체크 처리 칸 '체크한 사람' 이름 칩 (관리자 · 현장에서 여러 명을 한 번에 근무 시작/종료할 때)
//   · 카드를 체크하면 아래 처리 칸 위에 이름 칩이 고른 순서대로 (근무 시작할 사람 파란 칩 · 근무 종료할 사람 진한 칩)
//   · 6명까지 + '외 n명' · 칩을 누르면 그 사람만 풀림 (카드 다시 누른 것과 같음) · 이름 찾기로 카드가 가려져도 칩은 그대로
//   · 새로 고른 칩만 0.2초 톡 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림 · 근무 시작·종료 처리는 그대로
// ② 인사이트(최고 관리자) 여는 동안 그 화면 모양 회색 자리 (예전: 일반 카드 네 개) · 다 불러오면 사라짐 · 움직임 줄이기면 반짝임 멈춤
// node scripts/qa/batch669.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const id = (p, n) => `${p}-0000-4000-8000-${(0x6690000 + n).toString(16).padStart(12, '0')}`
const J3 = id('cccccccc', 1), ATT = id('abababab', 1)
const NAMES = ['김하나', '이두리', '박세나', '최네오', '정다섯', '강여섯', '조일곱', '윤여덟']
const U = NAMES.map((_, i) => id('22222222', i + 1))
const made = { attendance: [], applications: [], users: [], jobs: [] }
const cleanup = async () => { for (const t of ['attendance', 'applications', 'users', 'jobs']) for (const x of made[t]) await rest(`${t}?id=eq.${x}`, 'DELETE').catch(() => {}) }

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  // 오늘 하루짜리 공고 + 확정 8명 (전화번호 없음 · 테스트용 가짜 자료)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [ua] = await rest(`users?id=eq.bbbbbbbb-0000-4000-8000-000000000002`)
  const { applications: _a, attendance: _t, ...jb } = base
  await rest('jobs', 'POST', { ...jb, id: J3, title: '출석칩669', status: 'open', start_date: kday(0), end_date: kday(0), day_times: null, applications: [], attendance: [], created_at: at })
  made.jobs.push(J3)
  const [job3] = await rest(`jobs?id=eq.${J3}`)
  for (let i = 0; i < U.length; i++) {
    await rest('users', 'POST', { ...ua, id: U[i], name: NAMES[i], phone: null, emergency_phone: null, bank_account_enc: null, photo_at: null, created_at: at })
    made.users.push(U[i])
    const ap = id('eeeeeeee', i + 1)
    await rest('applications', 'POST', { id: ap, job_id: J3, user_id: U[i], status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: job3, user: { id: U[i], name: NAMES[i], phone: null } })
    made.applications.push(ap)
  }

  const b = await chromium.launch()
  const errs = []
  const pg = async ({ reducedMotion = 'no-preference' } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const check = async (p) => {
    await p.goto(`${D}/admin/jobs/${J3}?tab=att&view=check&date=${kday(0)}`)
    await p.locator('[data-roll-call]').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(300)
  }
  const card = (p, i) => p.locator(`[data-roll="${U[i]}"]`).first()
  const chips = async (p) => p.locator('[data-roll-picked] [data-roll-picked-name]').allInnerTexts().then((a) => a.map((s) => one(s).replace(/✕$/, '').trim()))
  const pressed = (p, i) => card(p, i).getAttribute('aria-pressed')

  // ── 1. 처음: 아무도 안 골랐으면 칩 줄 없음 ──
  const a = await pg()
  await check(a)
  ok('확정 8명 카드 (미출근)', (await a.locator('[data-roll-grid] [data-roll]').count()) === 8, String(await a.locator('[data-roll-grid] [data-roll]').count()))
  ok('처음엔 처리 칸·칩 줄 없음', (await a.locator('[data-roll-bar]').count()) === 0 && (await a.locator('[data-roll-picked]').count()) === 0)

  // ── 2. 세 명 체크 → 고른 순서대로 칩 3개 (파란 칩 · 근무 시작) ──
  for (const i of [2, 0, 5]) await card(a, i).click()
  await a.waitForTimeout(250)
  ok('칩 3개 · 고른 순서 (박세나·김하나·강여섯)', JSON.stringify(await chips(a)) === JSON.stringify(['박세나', '김하나', '강여섯']), JSON.stringify(await chips(a)))
  ok("모두 '근무 시작' 칩 · '외 n명' 없음", (await a.locator('[data-roll-picked-name="start"]').count()) === 3 && (await a.locator('[data-roll-picked-more]').count()) === 0)
  ok("처리 버튼 '체크한 3명 근무 시작' 그대로", one(await a.locator('[data-roll-start]').innerText()) === '체크한 3명 근무 시작')
  ok('칩 이름표: "체크한 사람 3명" · 칩마다 "이름 체크 풀기"', (await a.locator('[data-roll-picked]').getAttribute('aria-label')) === '체크한 사람 3명' && (await a.locator('[data-roll-picked-name]').first().getAttribute('aria-label')) === '박세나 체크 풀기')
  const anim = await a.locator('[data-roll-picked-name]').last().evaluate((e) => getComputedStyle(e).animationName)
  ok('새 칩 톡 (pop 애니메이션)', /pop/.test(anim), anim)
  ok('칩은 처리 칸 안 · 버튼 위', await a.evaluate(() => { const bar = document.querySelector('[data-roll-bar]'); const c = bar?.querySelector('[data-roll-picked]'); const f = bar?.querySelector('form'); return !!c && !!f && c.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING }))
  ok('360px 옆으로 안 밀림 (3명)', await noSide(a))
  if (SHOTS) await a.locator('[data-roll-bar]').screenshot({ path: `${SHOTS}/1-chips.png` })

  // ── 3. 칩 ✕ → 그 사람만 풀림 (카드도 풀림) ──
  await a.locator('[data-roll-picked-name]').first().evaluate((e) => { e.dataset.t669 = 'keep' })
  await a.locator('[data-roll-picked-name]').nth(1).click()
  await a.waitForTimeout(250)
  ok('김하나 칩 누르면 그 사람만 풀림 (칩 2개)', JSON.stringify(await chips(a)) === JSON.stringify(['박세나', '강여섯']), JSON.stringify(await chips(a)))
  ok('카드도 체크 풀림 · 다른 사람은 그대로', (await pressed(a, 0)) === 'false' && (await pressed(a, 2)) === 'true' && (await pressed(a, 5)) === 'true')
  ok("버튼 '체크한 2명 근무 시작'", one(await a.locator('[data-roll-start]').innerText()) === '체크한 2명 근무 시작')
  const anim2 = await a.locator('[data-roll-picked-name]').first().evaluate((e) => `${e.dataset.t669}|${e.getAnimations().map((x) => x.playState).join(',')}`)
  ok('이미 있던 칩은 그대로 (같은 칩 · 다시 안 톡)', /^keep\|(finished)?$/.test(anim2), anim2)

  // ── 4. 8명 모두 → 6개 + '외 2명' · 줄바꿈 · 옆으로 안 밀림 ──
  for (const i of [0, 1, 3, 4, 6, 7]) await card(a, i).click()
  await a.waitForTimeout(300)
  ok("8명: 칩 6개 + '외 2명'", (await a.locator('[data-roll-picked-name]').count()) === 6 && one(await a.locator('[data-roll-picked-more]').innerText()) === '외 2명')
  ok("버튼 '체크한 8명 근무 시작'", one(await a.locator('[data-roll-start]').innerText()) === '체크한 8명 근무 시작')
  ok('360px 옆으로 안 밀림 (8명 · 칩 줄바꿈)', await noSide(a) && (await a.locator('[data-roll-picked]').evaluate((e) => e.scrollWidth <= e.clientWidth + 1)))
  if (SHOTS) await a.locator('[data-roll-bar]').screenshot({ path: `${SHOTS}/2-more.png` })

  // ── 5. 이름 찾기로 카드가 가려져도 칩은 그대로 ──
  if (await a.locator('[data-roll-search]').count()) {
    await a.locator('[data-roll-search]').fill('윤여덟')
    await a.waitForTimeout(300)
    ok('찾는 중: 카드 1장만 · 칩은 그대로 6개 + 외 2명', (await a.locator('[data-roll-grid] [data-roll]').count()) === 1 && (await a.locator('[data-roll-picked-name]').count()) === 6 && (await a.locator('[data-roll-picked-more]').count()) === 1)
    await a.locator('[data-roll-picked-name]').first().click()
    await a.waitForTimeout(250)
    ok('가려진 사람(박세나)도 칩으로 풀림 → 7명', one(await a.locator('[data-roll-start]').innerText()) === '체크한 7명 근무 시작' && !(await chips(a)).includes('박세나'))
    await a.locator('[data-roll-search]').fill('')
  } else ok('이름 찾기 칸 (8명 이상)', false)

  // ── 6. 근무 중인 사람은 진한 칩 (근무 종료) ──
  const [c1] = await rest(`companies?id=eq.${base.company_id}`)
  await rest('attendance', 'POST', { id: ATT, job_id: J3, user_id: U[0], company_id: base.company_id, work_date: kday(0), clock_in: at, clock_out: null, created_at: at, user: { id: U[0], name: NAMES[0], phone: null } })
  made.attendance.push(ATT)
  await check(a)
  await card(a, 0).click()
  await card(a, 1).click()
  await a.waitForTimeout(250)
  ok("근무 중(김하나)은 '근무 종료' 진한 칩 · 미출근(이두리)은 '근무 시작' 칩", (await a.locator(`[data-roll-picked-name="end"]`).count()) === 1 && one(await a.locator(`[data-roll-picked-name="end"]`).innerText()).startsWith('김하나') && (await a.locator(`[data-roll-picked-name="start"]`).count()) === 1)
  ok('처리 버튼 둘 다 그대로 (시작 1명 · 종료 1명)', one(await a.locator('[data-roll-start]').innerText()) === '체크한 1명 근무 시작' && one(await a.locator('[data-roll-end]').innerText()) === '근무 중 1명 근무 종료')
  if (SHOTS) await a.locator('[data-roll-bar]').screenshot({ path: `${SHOTS}/3-mixed.png` })
  void c1

  // ── 7. 움직임 줄이기: 칩 톡 없음 ──
  const r = await pg({ reducedMotion: 'reduce' })
  await check(r)
  await card(r, 1).click()
  await r.waitForTimeout(200)
  const ra = await r.locator('[data-roll-picked-name]').first().evaluate((e) => getComputedStyle(e).animationName)
  ok('움직임 줄이기: 칩 애니메이션 없음', ra === 'none', ra)

  // ── 8. 인사이트 회색 자리 ──
  const sk = await pg()
  await sk.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  const delay = (p, path) => p.route('**/admin**', async (route) => {
    const q = route.request()
    if (q.headers()['next-router-prefetch'] || new URL(q.url()).pathname !== path) return route.continue()
    await new Promise((res) => setTimeout(res, 1500))
    route.continue().catch(() => {})
  })
  await delay(sk, '/admin/insights')
  await sk.locator('nav[data-admin-tabbar] button').last().click().catch(() => {})
  await sk.locator('[data-admin-more] a[href="/admin/insights"]').click({ timeout: 5000 }).catch(() => {})
  const S1 = sk.locator('[data-skeleton="insights"]')
  const seen = await S1.waitFor({ timeout: 3000 }).then(() => true, () => false)
  ok('인사이트로 갈 때: 인사이트 모양 회색 자리 (insights)', seen)
  if (seen) {
    ok('회색 자리: 나눠 보기 카드 3장 · 요일 막대 7칸', (await S1.locator('[data-skeleton-segs] > div').count()) === 3 && (await S1.locator('.grid-cols-7 > div').count()) === 7)
    ok('예전 일반 카드 모양(불러오는 중) 아님', (await sk.locator('[aria-busy="true"][aria-label="불러오는 중"]').count()) === 0 && (await S1.getAttribute('aria-label')) === '인사이트 불러오는 중')
    ok('회색 자리: 360px 옆으로 안 밀림', await noSide(sk))
    const an = await S1.evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
    ok('회색 자리: 숨 쉬듯 밝아짐 (skeleton-pulse)', /skeleton-pulse/.test(an), an)
    if (SHOTS) await sk.screenshot({ path: `${SHOTS}/4-insights-skeleton.png`, clip: { x: 0, y: 0, width: 360, height: 600 } }).catch(() => {})
  }
  await sk.unroute('**/admin**')
  await S1.waitFor({ state: 'detached', timeout: 20000 }).catch(() => {})
  ok('다 불러오면 회색 자리 사라지고 인사이트 화면', (await S1.count()) === 0 && (await sk.locator('[data-insight-dims]').count()) === 1)
  // 따로 로딩 모양이 없는 다른 관리자 화면(커뮤니티 관리)은 예전 일반 모양 그대로
  await delay(sk, '/admin/community')
  await sk.locator('nav[data-admin-tabbar] button').last().click().catch(() => {})
  await sk.locator('[data-admin-more] a[href="/admin/community"]').click({ timeout: 5000 }).catch(() => {})
  // ✏️ 정기 개선 2026-12-30 00:35: 커뮤니티 관리도 이제 그 화면 모양 회색 자리(batch681) → 일반 모양 또는 커뮤니티 모양이면 통과 · 인사이트 모양이 새지 않는지는 그대로 확인
  //    (예전: const gen = await sk.locator('[aria-busy="true"][aria-label="불러오는 중"]').waitFor(…) · ok('… 예전 일반 회색 자리 · 인사이트 모양 아님', gen && …))
  const gen = await sk.locator('[aria-busy="true"][aria-label="불러오는 중"], [data-skeleton="admin-community"]').first().waitFor({ timeout: 3000 }).then(() => true, () => false)
  ok('다른 관리자 화면(커뮤니티 관리): 일반·커뮤니티 회색 자리 · 인사이트 모양 아님', gen && (await sk.locator('[data-skeleton="insights"]').count()) === 0)
  await sk.unroute('**/admin**')
  const st = await fetch(`${D}/admin/insights`, { headers: { cookie: `alba_session=${cookie(A)}` }, redirect: 'manual' }).then((x) => x.status).catch(() => 0)
  ok('최고 관리자: 인사이트 주소 200 그대로', st === 200, String(st))

  // ── 9. 움직임 줄이기: 회색 자리 반짝임 멈춤 ──
  const sr = await pg({ reducedMotion: 'reduce' })
  await sr.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  await delay(sr, '/admin/insights')
  await sr.locator('nav[data-admin-tabbar] button').last().click().catch(() => {})
  await sr.locator('[data-admin-more] a[href="/admin/insights"]').click({ timeout: 5000 }).catch(() => {})
  // ✏️ 정기 개선 2026-12-30 00:35: 회색 자리가 잠깐만 보여도 그 화면 그대로 읽게 매 화면마다 확인 (시험만 고침 · 가끔 사라진 뒤 읽어서 빈 값)
  //    (예전: const S2 = sr.locator('[data-skeleton="insights"]') → waitFor(3초) 뒤 S2.evaluate(getComputedStyle …) 한 번)
  const an = await sr.waitForFunction(() => { const el = document.querySelector('[data-skeleton="insights"]'); if (!el) return false; const cs = getComputedStyle(el); return `${cs.animationName}|${cs.animationPlayState}|${cs.animationDuration}` }, null, { timeout: 3000, polling: 'raf' }).then((h) => h.jsonValue(), () => '')
  if (an) {
    ok('움직임 줄이기: 반짝임 멈춤', /^none|paused|1e-05s|0s/.test(an), an)
  } else ok('움직임 줄이기: 회색 자리 보임', false)
  await sr.unroute('**/admin**')

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  await cleanup()
  console.log(fails ? `FAILS ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch(async (e) => {
  console.log('FAIL  crash', e.message.slice(0, 300))
  await cleanup()
  process.exit(1)
})
