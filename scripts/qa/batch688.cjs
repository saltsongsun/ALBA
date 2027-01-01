// 기능 · 새해 최저임금(2027-01-01부터 시급 10,700원) 따라가기 — 안내만 (저장 막는 기준·급여 계산은 그대로)
//   관리자 홈 다른 회사 칩 '새해 시급 n' (그 회사 진행·예정 공고 중 1/1부터 최저보다 낮은 공고 수 · 회사를 바꾸지 않아도 보이게)
//   공고 목록(진행·예정): 카드·표에 '새해 시급 낮음' 배지 + '시급 맞추기' 버튼(→ 공고 수정 #wage-2027)
//   관리자 홈 할 일 '2027년 최저임금보다 낮은 공고'가 여러 개면 → 공고 목록 #w27-첫 공고 (그 카드로 내려와 주황 테두리 · 반짝)
// 자료 분리 점검: C2만 맡은 관리자 M(쿠키를 C1로 바꿔 넣어도 C2만) · 다른 회사 칩은 그 회사 공고만 셈 (취소·넉넉한 공고는 안 셈)
// 정기 개선 2026-12-30 07:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6880000 + n).toString(16).padStart(12, '0')}`
// C2: 둘째 회사 · N: C1·C2를 함께 맡은 관리자 · M: C2만 맡은 관리자
const C2 = id('99999999', 1)
const [N, M] = [1, 2].map((n) => id('aaaaaaaa', n))
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const JOBS = Array.from({ length: 6 }, (_, i) => id('cccccccc', i + 1))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
// 2027년 근무일 (오늘이 이미 2027년이면 모레)
const d27 = addDays(today, 2) >= '2027-01-01' ? addDays(today, 2) : '2027-01-04'

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째688', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6881', default_hourly_wage: 10800, created_at: at })
  for (const [uid, name] of [[N, '두회사688'], [M, '둘째만688']]) await rest('users', 'POST', { ...ua, id: uid, name, phone: null, is_super: false })
  const members = [[C1, N, 'admin'], [C2, N, 'admin'], [C2, M, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, daily_wage: 0, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', day_times: null, meeting_point: '정문 앞' }
  // [회사, 회사 이름, 제목, 상태, 급여]
  const jobs = [
    [C1, c1.company_name, '새해 시급688', 'open', { hourly_wage: 10500 }], // 0: 낮음 (시급)
    [C1, c1.company_name, '새해 일급688', 'open', { pay_type: 'daily', daily_wage: 84000 }], // 1: 낮음 (일급 9~18시 쉬는 1시간 → 85,600보다 낮음)
    [C1, c1.company_name, '새해 넉넉688', 'open', { hourly_wage: 10800 }], // 2: 넉넉 → 표시 없음
    [C2, '주식회사 둘째688', '둘째 새해688', 'open', { hourly_wage: 10400 }], // 3: C2 낮음
    [C2, '주식회사 둘째688', '둘째 넉넉688', 'closed', { hourly_wage: 10900 }], // 4: C2 넉넉
    [C2, '주식회사 둘째688', '둘째 취소688', 'cancelled', { hourly_wage: 10000 }], // 5: C2 취소 → 안 셈
  ]
  for (const [i, [co, cname, title, status, p]] of jobs.entries()) {
    await rest('jobs', 'POST', { ...jb, ...pay, ...p, id: JOBS[i], company_id: co, company: { company_name: cname }, title, status, start_date: d27, end_date: d27, start_time: '09:00:00', end_time: '18:00:00', break_minutes: 60, event_name: null, created_at: at })
  }
  // ✏️ 정기 개선 2027-01-01 14:35: 기본 공고(오늘 하루 · 시급 10,320원)가 1/1부터 2027년 공고가 돼서 같이 세어짐 → 이 테스트 동안만 10,700원 (끝나면 되돌림 · 테스트 자료만)
  const seedWage = base.hourly_wage
  await rest(`jobs?id=eq.${J}`, 'PATCH', { hourly_wage: 10700 })
  const before = JSON.stringify((await Promise.all(JOBS.map((x) => rest(`jobs?id=eq.${x}`)))).map(([j]) => [j?.hourly_wage, j?.daily_wage, j?.status]))

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, wide = false } = {}) => {
    const vp = wide ? { viewport: { width: 1280, height: 900 } } : { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 } }
    const ctx = await b.newContext({ ...vp, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const home = async (p) => {
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await p.locator('[data-todo-sit], [data-todo-sit-empty]').first().waitFor({ timeout: 15000 }).catch(() => {})
  }
  const list = async (p, hash = '') => {
    await p.goto(`${D}/admin/jobs${hash}`, { waitUntil: 'networkidle' })
    await p.locator('[data-job-status]').first().waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(400)
  }
  // 휴대폰 카드 (보이는 것만) — 제목으로 찾기
  const card = (p, title) => p.locator('a.card-link:visible').filter({ hasText: title })
  const look = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { an: s.animationName, du: s.animationDuration } }).catch(() => ({ an: '?', du: '?' }))
  const shot = async (p, name, loc) => { if (!SHOTS) return; try { await (loc ?? p).screenshot({ path: `${SHOTS}/${name}.png` }) } catch {} }
  try {
    // ── 1. 자료 분리 (아무것도 바꾸지 않음): C2만 맡은 M · M + C1 쿠키 → C2 공고만 · C1 공고 제목 없음 · 다른 회사 칩 없음
    for (const [label, co] of [['M(C2만)', C2], ['M + C1 쿠키(hw_company 바꿔 넣기)', C1]]) {
      const p = await mk(M, { company: co })
      await list(p)
      const body = one(await p.locator('main').textContent().catch(() => ''))
      const badges = await p.locator('[data-job-wage27]:visible').count()
      ok(`${label}: 공고 목록은 C2 것만 (C1 공고 제목 없음) · '새해 시급 낮음' 1개 (둘째 새해688)`, !/새해 시급688|새해 일급688|새해 넉넉688/.test(body) && badges === 1 && (await card(p, '둘째 새해688').locator('[data-job-wage27]').count()) === 1, `badges=${badges}`)
      await home(p)
      ok(`${label}: 다른 회사 칩 '새해 시급' 없음 (맡은 회사가 C2 하나)`, (await p.locator('[data-other-w27]').count()) === 0)
      await p.context().close()
    }

    // ── 2. N이 C1을 보는 중: 다른 회사(C2) 칩 '새해 시급 1' (취소·넉넉한 공고는 안 셈) · 주황 · 톡 0.25초
    const h = await mk(N, { company: C1 })
    await home(h)
    const chip = h.locator('[data-other-w27]')
    const chipTxt = one(await chip.first().textContent().catch(() => ''))
    ok("N(C1 보는 중): C2 칩 '새해 시급 1' 하나 (C2 공고만 · 취소·넉넉 빼고)", (await chip.count()) === 1 && (await chip.getAttribute('data-other-w27')) === '1' && chipTxt === '새해 시급 1', chipTxt)
    ok('칩 숫자 주황', (await chip.locator('b.text-amber-600').count()) === 1)
    ok("칩 길게 누르면 '1/1부터 최저 시급 10,700원보다 낮은 진행·예정 공고 1개'", (await chip.getAttribute('title')) === '1/1부터 최저 시급 10,700원보다 낮은 진행·예정 공고 1개', await chip.getAttribute('title'))
    const ca = await look(chip)
    ok('칩이 톡 나타남 (pop 0.25초)', ca.an.includes('pop') && ca.du === '0.25s', `${ca.an} ${ca.du}`)
    const chipRow = chip.locator('xpath=ancestor::*[self::a or self::button or self::li][1]')
    ok('칩이 C2 이름 줄에 있음 (C1 이름 아님)', /둘째688/.test(one(await chipRow.textContent().catch(() => ''))), one(await chipRow.textContent().catch(() => '')).slice(0, 60))
    ok('N 홈: 360px 옆으로 안 넘침', await noSide(h))
    await shot(h, 'home-chip', chipRow)
    // 할 일 '2027년 최저임금보다 낮은 공고' 2개 → 공고 목록 #w27-첫 공고
    const r = h.locator('[data-todo="wage27"]')
    const sit = await r.evaluate((el) => el.closest('details')?.dataset.todoSit ?? '').catch(() => '')
    if (sit && !(await h.locator(`details[data-todo-sit="${sit}"]`).evaluate((e) => e.open))) await h.locator(`[data-todo-sit-btn="${sit}"]`).click()
    await h.waitForTimeout(400)
    const href = await r.locator('a').first().getAttribute('href').catch(() => '')
    const first = [JOBS[0], JOBS[1]].find((x) => href === `/admin/jobs#w27-${x}`)
    ok('할 일(2개) → 공고 목록의 첫 공고 카드 #w27-', !!first, href)

    // ── 3. 할 일을 눌러 공고 목록으로 → 그 카드로 내려와 주황 테두리 (화면 안)
    await r.locator('a').first().click()
    await h.waitForURL(/\/admin\/jobs#w27-/, { timeout: 15000 }).catch(() => {})
    await h.waitForTimeout(900)
    const target = h.locator(`[id="w27-${first}"]`)
    const land = await target.evaluate((el) => { const rc = el.getBoundingClientRect(); return { focus: el.hasAttribute('data-hash-focus'), inView: rc.top >= 0 && rc.bottom <= innerHeight, ring: getComputedStyle(el).boxShadow } }).catch(() => ({}))
    ok('목록에 오면 그 카드가 화면 안 + 주황 테두리(data-hash-focus)', land.focus && land.inView && /(lab|oklch|rgb)\([^)]*\) 0px 0px 0px 2px/.test(land.ring ?? '') && !/^(rgba\(0, 0, 0, 0\)[^,]*,?\s*)+$/.test(land.ring ?? ''), JSON.stringify(land).slice(-140))
    await shot(h, 'list-land', target)
    await h.context().close()

    // ── 4. 공고 목록 (N · C1 · 360px): 낮은 두 공고에만 '새해 시급 낮음' · 톡 0.25초 · '시급 맞추기' → 수정 화면 #wage-2027
    const l = await mk(N, { company: C1 })
    await list(l)
    const b0 = card(l, '새해 시급688').locator('[data-job-wage27]')
    const b1 = card(l, '새해 일급688').locator('[data-job-wage27]')
    ok("시급 공고·일급 공고에 '새해 시급 낮음' (hourly·daily)", (await b0.getAttribute('data-job-wage27').catch(() => '')) === 'hourly' && (await b1.getAttribute('data-job-wage27').catch(() => '')) === 'daily' && one(await b0.textContent()) === '새해 시급 낮음')
    ok("넉넉한 공고엔 없음 · 이 회사 목록에 C2 공고 없음", (await card(l, '새해 넉넉688').locator('[data-job-wage27]').count()) === 0 && (await card(l, '둘째 새해688').count()) === 0)
    ok('배지 길게 누르면 지금 시급과 새 최저', (await b0.getAttribute('title')) === '지금 시급 10,500원 · 1/1부터 최저 시급 10,700원', await b0.getAttribute('title'))
    const ba = await look(b0)
    ok('배지 톡 (pop 0.25초)', ba.an.includes('pop') && ba.du === '0.25s', `${ba.an} ${ba.du}`)
    ok('카드 id는 낮은 공고에만 (넉넉한 공고 카드엔 id 없음)', (await card(l, '새해 시급688').getAttribute('id')) === `w27-${JOBS[0]}` && (await card(l, '새해 넉넉688').getAttribute('id')) === null)
    const act = l.locator(`[data-job-act="wage27"][href="/admin/jobs/${JOBS[0]}/edit#wage-2027"]:visible`)
    ok("'시급 맞추기' 버튼 → /admin/jobs/…/edit#wage-2027", (await act.count()) === 1 && one((await act.textContent()).replace('›', '')) === '시급 맞추기', one(await act.first().textContent().catch(() => '')))
    ok("넉넉한 공고엔 '시급 맞추기' 없음", (await l.locator(`[data-job-act="wage27"][href^="/admin/jobs/${JOBS[2]}/"]`).count()) === 0)
    ok('공고 목록: 360px 옆으로 안 넘침', await noSide(l))
    await shot(l, 'list-card', card(l, '새해 시급688').locator('xpath=..'))
    await act.click()
    await l.waitForURL(/\/edit#wage-2027/, { timeout: 15000 }).catch(() => {})
    await l.locator('#wage-2027[data-wage27="low"]').waitFor({ timeout: 15000 }).catch(() => {})
    await l.waitForTimeout(500)
    ok("'시급 맞추기' → 수정 화면의 2027 주황 줄이 보임", await l.locator('#wage-2027[data-wage27="low"]').isVisible().catch(() => false))
    await l.context().close()

    // ── 5. 바로 #w27- 주소로 열기 → 카드 반짝(flash-ring · :target) / 움직임 줄이기면 반짝·톡 없음
    const d = await mk(N, { company: C1 })
    await list(d, `#w27-${JOBS[0]}`)
    const t0 = d.locator(`[id="w27-${JOBS[0]}"]`)
    const fa = await look(t0)
    ok('바로 열면 카드 반짝 (flash-ring)', fa.an.includes('flash-ring'), fa.an)
    await d.context().close()
    const rm = await mk(N, { company: C1, reduce: true })
    await list(rm, `#w27-${JOBS[0]}`)
    const rt = await look(rm.locator(`[id="w27-${JOBS[0]}"]`))
    const rb = await look(card(rm, '새해 시급688').locator('[data-job-wage27]'))
    ok('움직임 줄이기: 카드 반짝 없음 · 배지 톡 없음', !rt.an.includes('flash-ring') && (rb.an === 'none' || rb.du === '0s'), `${rt.an} | ${rb.an} ${rb.du}`)
    ok('움직임 줄이기: 그래도 카드로 내려옴 (테두리)', await rm.locator(`[id="w27-${JOBS[0]}"]`).evaluate((el) => el.hasAttribute('data-hash-focus')).catch(() => false))
    await home(rm)
    const rc = await look(rm.locator('[data-other-w27]'))
    ok('움직임 줄이기: 다른 회사 칩 톡 없음', rc.an === 'none' || rc.du === '0s', `${rc.an} ${rc.du}`)
    await rm.context().close()

    // ── 6. N이 C2를 보는 중: 다른 회사(C1) 칩 '새해 시급 2' · 넓은 화면 표에도 배지
    const w = await mk(N, { company: C2, wide: true })
    await home(w)
    const c2chip = w.locator('[data-other-w27]')
    ok("N(C2 보는 중): C1 칩 '새해 시급 2'", (await c2chip.count()) === 1 && (await c2chip.getAttribute('data-other-w27')) === '2', String(await c2chip.getAttribute('data-other-w27').catch(() => '')))
    await list(w)
    const row = w.locator('tr').filter({ hasText: '둘째 새해688' })
    ok("넓은 화면 표: '둘째 새해688' 줄에 '새해 시급 낮음' · '둘째 넉넉688' 줄엔 없음", (await row.locator('[data-job-wage27]:visible').count()) === 1 && (await w.locator('tr').filter({ hasText: '둘째 넉넉688' }).locator('[data-job-wage27]').count()) === 0)
    await w.context().close()

    // ── 7. 공고는 그대로 (세기만 · 저장 안 함)
    const after = JSON.stringify((await Promise.all(JOBS.map((x) => rest(`jobs?id=eq.${x}`)))).map(([j]) => [j?.hourly_wage, j?.daily_wage, j?.status]))
    ok('공고 급여·상태 그대로 (DB 안 바뀜)', before === after, after)
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e?.message ?? e).slice(0, 200))
  } finally {
    await b.close().catch(() => {})
    for (const x of JOBS) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    for (const u of [N, M]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    await rest(`jobs?id=eq.${J}`, 'PATCH', { hourly_wage: seedWage }) // ✏️ 정기 개선 2027-01-01 14:35: 기본 공고 시급 되돌림
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})().catch((e) => {
  console.log('FAIL  crash', String(e?.message ?? e).slice(0, 200))
  process.exit(1)
})
