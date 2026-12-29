// 묶음 503 (정기 개선 2026-12-07 05:35 KST)
// 기능 · 근무자 '내 근무' 맨 위 '서명할 서류가 n건 있어요': 두 곳 이상 회사 서류면 제목 옆 '· 회사 n곳' + 줄마다 회사 이름을 짧게 굵게
//   (법인 표시는 1px 안쪽에 숨김 — 읽어 주기·복사는 '주식회사 둘째오공삼' 그대로) · 한 회사면 예전 그대로 (전체 이름 · 표시 없음)
// 디자인 · 관리자 홈(/admin)으로 갈 때 그 화면 모양 회색 자리 (제목·새 공고 버튼·확인할 일 세 줄·숫자 칸 2×2) — 다른 관리자 화면은 예전 일반 모양
// 자료 분리 점검 24 · 다른 근무자의 서류는 내 목록·개수에 안 섞임 · 다른 회사 관리자는 이 회사 서류를 못 엶 · 다른 근무자는 cc=1을 붙여도 남의 서류를 못 엶
// node scripts/qa/batch503.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', DOC = 'dddddddd-0000-4000-8000-000000000004'
const APPLICANT = '33333333-0000-4000-8000-000000000011'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5030000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), J2 = id('cccccccc', 1), J3 = id('cccccccc', 2), TPL2 = id('77777777', 1)
const DC2 = id('dddddddd', 1), D3 = id('dddddddd', 2), DX = id('dddddddd', 3), M2 = id('aaaaaaaa', 1)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [d1] = await rest(`signed_docs?id=eq.${DOC}`)
  const [tpl] = await rest(`doc_templates?id=eq.${d1.template_id}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const job = async (jid, co, coName, title, day) => {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName }, title, status: 'open', start_date: kday(day), end_date: kday(day), pay_day: null, applications: [], attendance: [], created_at: at })
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const app = (n, jobRow, uid, name) => rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: jobRow.id, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: jobRow, user: { id: uid, name, phone: '01000000000' } })
  // 둘째 회사(법인 표시 붙은 이름) 공고 · 우리 회사 다음 공고 — 둘 다 W 확정 · 서명할 서류 각 1건 (오늘 근무 서류 DOC는 오늘의 근무 카드에 있어 위 목록에서 빠짐)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째오공삼', verified: true, join_code: 'ZZZZ5031', created_at: at })
  const j2 = await job(J2, C2, '주식회사 둘째오공삼', '둘째회사 행사503', 2)
  const j3 = await job(J3, C1, c1.company_name, '우리회사 다음행사503', 3)
  await app(1, j2, W, '근무자')
  await app(2, j3, W, '근무자')
  await rest('doc_templates', 'POST', { ...tpl, id: TPL2, company_id: C2 })
  await rest('signed_docs', 'POST', { ...d1, id: DC2, job_id: J2, company_id: C2, template_id: TPL2, status: 'pending', created_at: '2026-10-02T00:00:00Z' })
  await rest('signed_docs', 'POST', { ...d1, id: D3, job_id: J3, company_id: C1, status: 'pending', created_at: '2026-10-03T00:00:00Z' })
  // 다른 근무자(APPLICANT)의 둘째 회사 서류 — W 화면에 섞이면 안 됨
  await app(3, j2, APPLICANT, '지원자')
  await rest('signed_docs', 'POST', { ...d1, id: DX, job_id: J2, user_id: APPLICANT, company_id: C2, template_id: TPL2, status: 'pending', created_at: '2026-10-04T00:00:00Z' })
  // 둘째 회사만 맡은 관리자
  await rest('users', 'POST', { ...ua, id: M2, name: '둘째대표503', phone: '01050300001', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M2, role: 'owner', created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false, co } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cs = [{ name: 'alba_session', value: cookie(uid), url: D }]
    if (co) cs.push({ name: 'hw_company', value: co, url: D })
    await ctx.addCookies(cs)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }

  // ── 1. 두 회사 서류: '· 회사 2곳' + 짧은 회사 이름 ──
  const w = await mk(W)
  await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
  const card = w.locator('[data-sign-card]')
  await card.waitFor({ timeout: 15000 }).catch(() => {})
  ok("제목: '서명할 서류가 2건 있어요 · 회사 2곳'", one(await card.locator('h2').innerText().catch(() => '')) === '서명할 서류가 2건 있어요 · 회사 2곳', one(await card.locator('h2').innerText().catch(() => '')))
  ok('다른 근무자 서류는 개수에 안 섞임 (2건)', (await card.locator('[data-sign-doc]').count()) === 2)
  // 법인 표시(1px 칸)는 innerText 에도 섞이므로, 바로 아래 글자(텍스트 노드)만 = 화면에 보이는 짧은 이름
  const names = await card.locator('[data-sign-company]').evaluateAll((els) => els.map((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim())).catch(() => [])
  ok("줄마다 짧은 회사 이름 (둘째오공삼 · 테스트)", names.length === 2 && names.includes('둘째오공삼') && names.includes('테스트'), names.join('|'))
  const full = await card.locator('[data-sign-company]').evaluateAll((els) => els.map((e) => e.textContent.trim()))
  ok('읽어 주기·복사는 전체 이름 (주식회사 둘째오공삼)', full.includes('주식회사 둘째오공삼') && full.includes('주식회사 테스트'), full.join('|'))
  const legalW = await card.locator('[data-sign-company] span').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().width)))
  ok('법인 표시는 화면에 안 보임 (1px)', legalW.length >= 2 && legalW.every((x) => x <= 1), legalW.join(','))
  const rowLine = card.locator('[data-sign-doc]').first().locator('span.truncate')
  const rowTxt = one(await rowLine.innerText().catch(() => ''))
  ok('줄 둘째 줄: 날짜 · 회사 · 공고 (공고 이름이 보임)', /근무 전 · (주식회사 )?둘째오공삼 · 둘째회사 행사503/.test(rowTxt), rowTxt)
  ok('제목 한 줄 (360px)', await card.locator('h2').evaluate((el) => el.getBoundingClientRect().height <= 30).catch(() => false), String(await card.locator('h2').evaluate((el) => Math.round(el.getBoundingClientRect().height)).catch(() => '?')))
  ok('360px 옆으로 안 밀림 (내 근무)', await noSide(w))
  if (SHOTS) await card.screenshot({ path: `${SHOTS}/503-sign-card.png` }).catch(() => {})

  // ── 2. 한 회사 서류만: 예전 그대로 (전체 이름 · '회사 n곳' 없음) ──
  await rest(`signed_docs?id=eq.${DC2}`, 'PATCH', { status: 'void' })
  await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
  await card.waitFor({ timeout: 15000 }).catch(() => {})
  ok("한 회사: 제목에 '회사 n곳' 없음", one(await card.locator('h2').innerText().catch(() => '')) === '서명할 서류가 1건 있어요' && (await card.locator('[data-sign-companies]').count()) === 0)
  ok('한 회사: 예전처럼 전체 회사 이름 (굵은 짧은 이름 없음)', (await card.locator('[data-sign-company]').count()) === 0 && one(await card.locator('[data-sign-doc] span.truncate').first().innerText().catch(() => '')).includes('주식회사 테스트 · 우리회사 다음행사503'))
  await rest(`signed_docs?id=eq.${DC2}`, 'PATCH', { status: 'pending' })

  // ── 3. 자료 분리 점검 24 ──
  // 다른 근무자(APPLICANT): 자기 서류 1건만 · W의 회사(테스트) 이름 없음
  const x = await mk(APPLICANT)
  await x.goto(`${D}/me`, { waitUntil: 'networkidle' })
  const xc = x.locator('[data-sign-card]')
  ok('다른 근무자: 자기 서류만 (1건 · 회사 n곳 없음)', (await xc.locator('[data-sign-doc]').count()) === 1 && (await xc.locator('[data-sign-companies]').count()) === 0)
  // 다른 근무자가 W 서류 주소에 cc=1을 붙여 열어도 못 봄
  const r1 = await x.goto(`${D}/docs/${DC2}?cc=1`, { waitUntil: 'networkidle' })
  const body1 = await x.locator('body').innerText().catch(() => '')
  ok('다른 근무자: 남의 서류(cc=1)는 안 열림', (r1?.status() === 404 || /찾는 화면이 없어요|서류를 찾을 수 없|볼 수 없/.test(body1)) && (await x.locator('[data-doc-other-company]').count()) === 0 && !body1.includes('근무자님'), String(r1?.status()))
  // 둘째 회사만 맡은 관리자: 우리 회사(테스트) 서류 D3는 못 엶 · 자기 회사 서류 DC2는 열림(대조)
  const m = await mk(M2, { co: C2 })
  const r2 = await m.goto(`${D}/docs/${D3}`, { waitUntil: 'networkidle' })
  const body2 = await m.locator('body').innerText().catch(() => '')
  ok('다른 회사 관리자: 이 회사 서류는 안 열림', r2?.status() === 404 || /찾는 화면이 없어요|서류를 찾을 수 없|볼 수 없/.test(body2), String(r2?.status()))
  const r3 = await m.goto(`${D}/docs/${DC2}`, { waitUntil: 'networkidle' })
  ok('대조: 자기 회사 서류는 열림 (관리자 화면 · 다른 회사 표시 없음)', r3?.status() === 200 && (await m.locator('[data-doc-other-company]').count()) === 0, String(r3?.status()))

  // ── 4. 관리자 홈 회색 자리 ──
  const a = await mk(A, { co: C1 })
  await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  const delay = async (path) => a.route('**/admin**', async (route) => {
    const r = route.request()
    if (r.headers()['next-router-prefetch'] || new URL(r.url()).pathname !== path) return route.continue()
    await new Promise((res) => setTimeout(res, 1500))
    route.continue().catch(() => {})
  })
  await delay('/admin')
  await a.locator('nav[data-admin-tabbar] a[href="/admin"]').first().click()
  const sk = a.locator('[data-skeleton="admin-home"]')
  const seen = await sk.waitFor({ timeout: 3000 }).then(() => true, () => false)
  ok('홈으로 갈 때: 홈 모양 회색 자리 (admin-home)', seen)
  if (seen) {
    ok('회색 자리: 숫자 칸 2×2 · 확인할 일 세 줄', (await sk.locator('[data-skeleton-stats] > div').count()) === 4 && (await sk.locator('.card').first().locator('.size-8').count()) === 3)
    ok('회색 자리: 360px 옆으로 안 밀림', await noSide(a))
    const anim = await sk.evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
    ok('회색 자리: 숨 쉬듯 밝아짐 (skeleton-pulse)', /skeleton-pulse/.test(anim), anim)
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/503-admin-skeleton.png`, clip: { x: 0, y: 0, width: 360, height: 640 } }).catch(() => {})
  }
  await a.unroute('**/admin**')
  await sk.waitFor({ state: 'detached', timeout: 15000 }).catch(() => {})
  ok('다 불러오면 회색 자리 사라지고 홈 · 옆으로 안 밀림', (await sk.count()) === 0 && (await a.locator('[data-dash-stats]').count()) === 1 && (await noSide(a)))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/503-admin-home.png`, clip: { x: 0, y: 0, width: 360, height: 640 } }).catch(() => {})
  // 다른 관리자 화면(커뮤니티 관리): 예전 일반 모양 그대로
  // ✏️ 정기 개선 2026-12-29 12:35: 인사이트는 이제 인사이트 모양 회색 자리(batch669) → 일반 모양 확인은 따로 로딩 모양이 없는 '커뮤니티 관리'로 (예전: 인사이트로 확인)
  await delay('/admin/community')
  await a.locator('nav[data-admin-tabbar] button').last().click().catch(() => {})
  await a.locator('[data-admin-more] a[href="/admin/community"]').click({ timeout: 5000 }).catch(() => {})
  // ✏️ 정기 개선 2026-12-30 00:35: 커뮤니티 관리도 이제 그 화면 모양 회색 자리(batch681) → 일반 모양 또는 커뮤니티 모양이면 통과 · 홈 모양이 새지 않는지는 그대로 확인
  //    (예전: const gen = await a.locator('[aria-busy="true"][aria-label="불러오는 중"]').waitFor(…) · ok("… 예전 일반 회색 자리 · 홈 모양 아님", gen && …))
  const gen = await a.locator('[aria-busy="true"][aria-label="불러오는 중"], [data-skeleton="admin-community"]').first().waitFor({ timeout: 3000 }).then(() => true, () => false)
  ok("다른 관리자 화면(커뮤니티 관리): 일반·커뮤니티 회색 자리 · 홈 모양 아님", gen && (await a.locator('[data-skeleton="admin-home"]').count()) === 0)
  await a.unroute('**/admin**')

  // ── 5. 움직임 줄이기: 회색 자리 숨쉬기 멈춤 ──
  const ar = await mk(A, { reduce: true, co: C1 })
  await ar.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  await ar.route('**/admin**', async (route) => {
    const r = route.request()
    if (r.headers()['next-router-prefetch'] || new URL(r.url()).pathname !== '/admin') return route.continue()
    await new Promise((res) => setTimeout(res, 1500))
    route.continue().catch(() => {})
  })
  await ar.locator('nav[data-admin-tabbar] a[href="/admin"]').first().click()
  const skr = ar.locator('[data-skeleton="admin-home"]')
  if (await skr.waitFor({ timeout: 3000 }).then(() => true, () => false)) {
    const an = await skr.evaluate((el) => `${getComputedStyle(el).animationName}|${getComputedStyle(el).animationPlayState}|${getComputedStyle(el).animationDuration}`).catch(() => '?')
    ok('움직임 줄이기: 숨쉬기 멈춤', /^none|paused|1e-05s|0s/.test(an), an)
  } else ok('움직임 줄이기: 회색 자리 보임', false)
  await ar.unroute('**/admin**')

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `FAILS ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
