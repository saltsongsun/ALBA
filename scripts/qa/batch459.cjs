// 묶음 459 (정기 개선 2026-12-01 20:36 KST)
// 기능 · 여러 회사 · 근무자 휴대폰: '이번 주 내 근무'에서 이번 주에 두 회사 이상 일하면 칸마다 점 대신 그날 회사 첫 글자 (테 · 둘)
//   · 한 회사만 일하면 예전처럼 점 · 같은 날 두 회사면 글자 둘 (batch268 '근무 둘이면 표시도 둘'은 그대로)
// 점검 · 회사 간 자료 분리 (오늘 더한 전문가 '✓ 분야 맞음' · batch458): 다른 회사만 맡은 관리자가 우리 회사 전문가 의뢰 지원자 탭을 열면
//   지원자 이름·분야·'분야 맞음'이 안 보임 (대조: 자기 회사 공고 지원자 탭은 열림)
// 디자인 · 글자는 칸 색 그대로(흰 글자) · 칸 높이는 점일 때와 같음 · 360px 옆으로 안 밀림
// node scripts/qa/batch459.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000045902'
const J2 = 'cccccccc-0000-4000-8000-000000045902', JE = 'cccccccc-0000-4000-8000-000000045903'
const W2 = 'bbbbbbbb-0000-4000-8000-000000045902', EX = '55555555-0000-4000-8000-000000045901', M = 'aaaaaaaa-0000-4000-8000-000000045902'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const at = new Date(Date.now() - 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째행사459', verified: true, seal_image: null, created_at: at })
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j1
  // 둘째행사: 내일 근무 (W 확정)
  const j2 = { ...base, id: J2, company_id: C2, company: { company_name: '둘째행사459' }, title: '둘째행사 주차 안내459', start_date: day(1), end_date: day(1), status: 'open', applications: [{ status: 'approved' }] }
  await rest('jobs', 'POST', j2)
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const { applications: _b, ...j2Lite } = j2
  await rest('applications', 'POST', { ...wa, id: '11111111-0000-4000-8000-000000045902', job_id: J2, company_id: C2, status: 'approved', position: null, available_dates: null, job: j2Lite })
  // 한 회사만 일하는 근무자 (주식회사 테스트 오늘)
  const [uw] = await rest(`users?id=eq.${W}`)
  await rest('users', 'POST', { ...uw, id: W2, name: '한회사459', phone: '01045900002', attendance: [], ratings: [] })
  await rest('applications', 'POST', { ...wa, id: '11111111-0000-4000-8000-000000045903', user_id: W2, status: 'approved', position: null, available_dates: null })
  // 주식회사 테스트 전문가 의뢰 + 음향 전문가 지원 (batch458과 같은 모양)
  await rest('users', 'POST', { ...uw, id: EX, name: '김음향459', phone: '01045900001', member_type: 'expert', specialty: '음향,조명', photo_at: null, attendance: [], ratings: [] })
  const je = { ...base, id: JE, audience: 'expert', company: { company_name: '주식회사 테스트' }, title: '야외 공연 오퍼레이터459', task: '음향 믹싱', start_date: day(3), end_date: day(3), status: 'open', applications: [{ status: 'applied' }] }
  await rest('jobs', 'POST', je)
  const { applications: _d, ...jeLite } = je
  await rest('applications', 'POST', { id: '11111111-0000-4000-8000-000000045904', job_id: JE, company_id: C1, user_id: EX, status: 'applied', available_dates: null, position: null, message: null, created_at: new Date().toISOString(), job: jeLite, user: { id: EX, name: '김음향459', phone: '01045900001', birth_date: '1990-01-01', member_type: 'expert', specialty: '음향,조명', photo_at: null, careers: [] } })
  // 둘째행사만 맡은 대표 (최고 관리자 아님)
  const [ua] = await rest(`users?id=eq.${A}`)
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표459', phone: '01045900003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.setItem('photo-prompt-later', '1') } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const cells = (p) => p.locator('[data-week] ol > li').evaluateAll((els) => els.map((li) => [li.querySelector('[data-week-co]')?.getAttribute('data-week-co') ?? null, li.querySelector('[data-week-dots]')?.getAttribute('data-week-dots') ?? null, Math.round(li.getBoundingClientRect().height)]))

  // ── 1. 두 회사 근무자 ──
  const w = await page(W)
  await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
  const c = await cells(w)
  ok("오늘 칸 '테'(주식회사 테스트) · 내일 칸 '둘'(둘째행사)", c[0]?.[0] === '테' && c[1]?.[0] === '둘', JSON.stringify(c))
  ok('근무 없는 날은 글자 없음 (예전 빈 점 자리)', c.slice(2).every((x) => x[0] === null && x[1] === '0'), JSON.stringify(c.slice(2)))
  ok("근무 수 표시(data-week-dots)는 그대로 1", c[0]?.[1] === '1' && c[1]?.[1] === '1')
  const col = await w.locator('[data-week-co]').first().evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e.closest('a')).color, e.getAttribute('aria-hidden')])
  ok('글자는 칸 글자색 그대로(흰색) · 읽기 프로그램엔 숨김 (칸 이름에 공고가 있음)', col[0] === col[1] && col[2] === 'true', JSON.stringify(col))
  ok('360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) {
    await w.locator('[data-week]').scrollIntoViewIfNeeded()
    await w.waitForTimeout(400)
    await w.locator('[data-week]').screenshot({ path: `${SHOTS}/459-week-co.png` }).catch(() => {})
  }

  // ── 2. 한 회사 근무자: 예전처럼 점 ──
  const w2 = await page(W2)
  await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
  const c2 = await cells(w2)
  ok('한 회사만이면 글자 없이 점 (예전 그대로)', c2.length === 7 && c2.every((x) => x[0] === null) && c2[0][1] === '1' && (await w2.locator('[data-week] ol > li').first().locator('[data-week-dots] > span.rounded-full').count()) === 1, JSON.stringify(c2))
  ok('칸 높이는 점일 때와 같음', c2.length === 7 && c.length === 7 && c[0][2] === c2[0][2], `${c[0]?.[2]} / ${c2[0]?.[2]}`)

  // ── 3. 회사 간 자료 분리: 둘째행사 대표가 주식회사 테스트 전문가 의뢰 지원자 탭 ──
  const m = await page(M)
  const res = await m.goto(`${D}/admin/jobs/${JE}?tab=apps`, { waitUntil: 'networkidle' })
  const body = await m.locator('body').innerText()
  ok("다른 회사 대표: 우리 전문가 의뢰 지원자 탭에서 이름·분야·'분야 맞음' 안 보임", !body.includes('김음향459') && !body.includes('음향·조명') && (await m.locator('[data-app-field-match]').count()) === 0, `status ${res?.status()}`)
  await m.goto(`${D}/admin/jobs/${J2}?tab=apps`, { waitUntil: 'networkidle' })
  ok('대조: 자기 회사 공고 지원자 탭은 열림 (근무자 카드)', (await m.locator(`[id^="app-"]`).count()) >= 1 && (await m.locator('body').innerText()).includes('근무자'))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch459: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
