// 기능 · 새해 최저임금 점검 — 2027-01-01부터 최저 시급 10,700원 (안내만 · 저장 막는 기준과 급여 계산은 그대로)
//   공고 수정 화면: 근무일이 2027년에 걸치고 시급(또는 이 시간의 일급)이 2027년 최저보다 낮으면 주황 줄 + 'n원으로 맞추기' → 칸만 바꾸고 '✓ … 저장해야 바뀌어요'
//   회사 설정 기본 시급: '📅 1/1부터 2027년 최저 10,700원 · 맞추기' / '✓ 2027년 최저 10,700원도 넘어요' · 내 회사 n곳 한눈에 칩
//   관리자 홈 '확인할 일': '2027년 최저임금보다 낮은 공고 n개' (이 회사 공고만 · 한 개면 그 공고 수정 화면 #wage-2027로)
// 자료 분리 점검: C2만 맡은 관리자 M(쿠키를 C1로 바꿔 넣어도 C2만) · M 화면에 C1 공고 제목 없음
// 정기 개선 2026-12-30 06:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6870000 + n).toString(16).padStart(12, '0')}`
// C2: 둘째 회사 · N: C1·C2를 함께 맡은 관리자 · M: C2만 맡은 관리자
const C2 = id('99999999', 1)
const [N, M] = [1, 2].map((n) => id('aaaaaaaa', n))
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const JOBS = Array.from({ length: 5 }, (_, i) => id('cccccccc', i + 1))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const day = (n) => addDays(today, n)
// 2027년 근무일 (오늘이 이미 2027년이면 모레)
const d27 = day(2) >= '2027-01-01' ? day(2) : '2027-01-04'
// 2026년에만 있는 근무일 (오늘이 2027년이면 없음 → 그 점검은 건너뜀)
const d26 = day(1) < '2027-01-01' ? day(1) : null

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const c1Wage = c1.default_hourly_wage
  const [ua] = await rest(`users?id=eq.${A}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째687', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6871', default_hourly_wage: 10800, created_at: at })
  for (const [uid, name] of [[N, '두회사687'], [M, '둘째만687']]) await rest('users', 'POST', { ...ua, id: uid, name, phone: null, is_super: false })
  const members = [[C1, N, 'admin'], [C2, N, 'admin'], [C2, M, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, daily_wage: 0, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  // [회사, 회사 이름, 제목, 날짜, 급여]
  const jobs = [
    [C1, c1.company_name, '새해 시급687', d27, { hourly_wage: 10500 }], // 0: 2027 · 시급 10,500 → 낮음
    [C1, c1.company_name, '새해 일급687', d27, { pay_type: 'daily', daily_wage: 84000 }], // 1: 2027 · 9~18시(쉬는 1시간) 일급 84,000 → 8시간 × 10,700 = 85,600보다 낮음
    [C1, c1.company_name, '올해만687', d26 ?? day(-3), { hourly_wage: 10500 }], // 2: 2026년만 → 줄 없음
    [C1, c1.company_name, '새해 넉넉687', d27, { hourly_wage: 10800 }], // 3: 2027 · 10,800 → 줄 없음
    [C2, '주식회사 둘째687', '둘째 새해687', d27, { hourly_wage: 10400 }], // 4: C2 · 2027 · 10,400 → C2에서만
  ]
  for (const [i, [co, cname, title, date, p]] of jobs.entries()) {
    await rest('jobs', 'POST', { ...jb, ...pay, ...p, id: JOBS[i], company_id: co, company: { company_name: cname }, title, status: 'open', start_date: date, end_date: date, start_time: '09:00:00', end_time: '18:00:00', day_times: null, conditions: [], headcount: 5, pay_day: null, required_docs: [], applications: [], attendance: [], meeting_point: '정문687', created_at: at })
  }
  await rest(`companies?id=eq.${C1}`, 'PATCH', { default_hourly_wage: 10500 })
  // ✏️ 정기 개선 2027-01-01 14:35: 기본 공고(오늘 하루 · 시급 10,320원)가 1/1부터 2027년 공고가 돼서 같이 세어짐 → 이 테스트 동안만 10,700원 (끝나면 되돌림 · 테스트 자료만)
  const seedWage = base.hourly_wage
  await rest(`jobs?id=eq.${J}`, 'PATCH', { hourly_wage: 10700 })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, admin = true } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }]
    if (admin) cks.push({ name: 'alba_roster', value: roster(uid), url: D })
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
  const todoRow = (p) => p.locator('[data-todo="wage27"]')
  const edit = async (p, ji, hash = '') => {
    await p.goto(`${D}/admin/jobs/${JOBS[ji]}/edit${hash}`, { waitUntil: 'networkidle' })
    await p.locator('input[name="title"]').first().waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(500)
  }
  const look = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { an: s.animationName, du: s.animationDuration } }).catch(() => ({ an: '?', du: '?' }))
  const shot = async (p, name, loc) => { if (!SHOTS) return; try { await (loc ?? p).screenshot({ path: `${SHOTS}/${name}.png` }) } catch {} }
  try {
    // ── 1. 자료 분리 점검 (먼저 · 아무것도 바꾸지 않음): C2만 맡은 M, M + C1 쿠키
    for (const [label, co] of [['M(C2만)', C2], ['M + C1 쿠키(hw_company 바꿔 넣기)', C1]]) {
      const p = await mk(M, { company: co })
      await home(p)
      const r = todoRow(p)
      const txt = one(await r.textContent().catch(() => ''))
      const href = await r.locator('a').first().getAttribute('href').catch(() => '')
      const all = await p.locator('[data-todo]').evaluateAll((els) => els.map((e) => e.textContent).join(' ')).catch(() => '')
      ok(`${label}: '2027년 최저임금보다 낮은 공고' 1개 · 둘째 공고만 · C1 공고 제목 없음`, txt.includes('2027년 최저임금보다 낮은 공고') && /1\s*개/.test(txt) && txt.includes('둘째 새해687') && !/새해 시급687|새해 일급687|올해만687|새해 넉넉687/.test(all), txt)
      ok(`${label}: 한 개라 그 공고 수정 화면 #wage-2027로`, href === `/admin/jobs/${JOBS[4]}/edit#wage-2027`, href)
      await p.context().close()
    }

    // ── 2. N(C1) 관리자 홈: 2개 (시급·일급) · 2026년만·넉넉한 공고·C2 공고 빠짐 · 주황 · 공고 목록으로
    const h = await mk(N, { company: C1 })
    await home(h)
    const r = todoRow(h)
    // 줄이 든 상황 칸 펼치기
    const sit = await r.evaluate((el) => el.closest('details')?.dataset.todoSit ?? '').catch(() => '')
    if (sit && !(await h.locator(`details[data-todo-sit="${sit}"]`).evaluate((e) => e.open))) await h.locator(`[data-todo-sit-btn="${sit}"]`).click()
    await h.waitForTimeout(400)
    const txt = one(await r.textContent().catch(() => ''))
    const href = await r.locator('a').first().getAttribute('href').catch(() => '')
    ok("N(C1): '2027년 최저임금보다 낮은 공고 2개' · '새해 시급687 외 1개'", txt.includes('2027년 최저임금보다 낮은 공고') && /2\s*개/.test(txt) && txt.includes('외 1개') && !/올해만687|새해 넉넉687|둘째 새해687/.test(txt), `${txt} (칸 ${sit})`)
    // ✏️ 정기 개선 2026-12-30 07:35: 여러 개면 공고 목록의 첫 공고 카드 #w27-로 감 (예전: href === '/admin/jobs')
    ok('N(C1): 여러 개라 공고 목록으로', [JOBS[0], JOBS[1]].some((x) => href === `/admin/jobs#w27-${x}`), href)
    const tone = await r.locator('.text-amber-700').count()
    ok('N(C1): 주황 숫자', tone > 0, String(tone))
    ok('N(C1) 홈: 360px 옆으로 안 넘침', await noSide(h))
    await shot(h, 'home-todo', r)
    await h.context().close()

    // ── 3. 공고 수정 화면 — 시급 공고: 주황 줄 → 맞추기 → 칸 10700 + '✓ … 저장해야 바뀌어요' (저장은 안 함)
    const e = await mk(N, { company: C1 })
    await edit(e, 0, '#wage-2027')
    const low = e.locator('#wage-2027[data-wage27="low"]')
    const lowTxt = one(await low.textContent().catch(() => ''))
    ok("시급 공고: '📅 2027년 근무일이 있어요 · 1/1부터 최저 시급 10,700원' 줄", lowTxt.includes('2027년 근무일이 있어요') && lowTxt.includes('10,700원'), lowTxt)
    const inView = await low.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight }).catch(() => false)
    ok('#wage-2027로 오면 줄이 화면 안에 보임', inView)
    const an = await look(low)
    ok('줄이 톡 나타남 (pop 0.2초)', an.an.includes('pop') && an.du === '0.2s', `${an.an} ${an.du}`)
    const fix = e.locator('[data-wage27-fix]')
    ok("버튼 '시급 10,700원으로 맞추기'", one(await fix.textContent().catch(() => '')) === '시급 10,700원으로 맞추기', one(await fix.textContent().catch(() => '')))
    ok('수정 화면: 360px 옆으로 안 넘침 (맞추기 전)', await noSide(e))
    await shot(e, 'edit-hourly-low', low)
    await fix.click()
    await e.waitForTimeout(300)
    const hv = await e.locator('input[name="hourly_wage"]').inputValue().catch(() => '')
    const okLine = one(await e.locator('[data-wage27="ok"]').textContent().catch(() => ''))
    ok("맞추기 → 시급 칸 10700 · '✓ 2027년 최저임금에 맞췄어요 · 저장해야 바뀌어요'", hv === '10700' && okLine.includes('2027년 최저임금에 맞췄어요') && okLine.includes('저장해야'), `${hv} | ${okLine}`)
    ok('맞춘 뒤 주황 줄 사라짐', (await e.locator('[data-wage27="low"]').count()) === 0)
    await shot(e, 'edit-hourly-ok', e.locator('[data-wage27="ok"]'))
    const [dbJob] = await rest(`jobs?id=eq.${JOBS[0]}`)
    ok('저장 안 했으니 공고 시급은 그대로 10500', dbJob?.hourly_wage === 10500, String(dbJob?.hourly_wage))
    // 시급을 다시 낮추면 줄이 다시 나옴
    await e.locator('input[name="hourly_wage"]').fill('10600')
    await e.waitForTimeout(300)
    ok('다시 10,600으로 낮추면 주황 줄 다시', (await e.locator('[data-wage27="low"]').count()) === 1)
    // 2026년 최저보다도 낮으면 예전 안내만 (2027 줄 없음)
    await e.locator('input[name="hourly_wage"]').fill('10000')
    await e.waitForTimeout(300)
    ok('10,000(2026년 최저보다 낮음)이면 2027 줄 없음 (예전 안내만)', (await e.locator('[data-wage27]').count()) === 0)

    // ── 4. 일급 공고: '일급 86,000원으로 맞추기' (8시간 × 10,700 = 85,600 → 천 원 단위 올림)
    //   #wage-2027 없이 열면 급여 칸이 접혀 있음 → 제목 옆 '📅 2027년 최저보다 낮음' 칩이 보이고, 누르면 펼쳐져 줄이 보임
    await edit(e, 1)
    const badge = e.locator('[data-wage27-badge]')
    const fold = badge.locator('xpath=ancestor::details[1]')
    ok("급여 칸이 접혀 있어도 제목 옆 '📅 2027년 최저보다 낮음' 칩이 보임", (await badge.isVisible().catch(() => false)) && one(await badge.textContent()) === '📅 2027년 최저보다 낮음' && !(await fold.evaluate((d) => d.open).catch(() => true)))
    await shot(e, 'edit-daily-badge', badge.locator('xpath=ancestor::summary[1]'))
    await badge.click()
    await e.waitForTimeout(450)
    ok('칩을 눌러 펼치면 2027 줄이 보임', await e.locator('[data-wage27="low"]').isVisible().catch(() => false))
    const dl = one(await e.locator('[data-wage27="low"]').textContent().catch(() => ''))
    ok("일급 공고: '이 시간이면 일급 85,600원 이상' · '일급 86,000원으로 맞추기'", dl.includes('85,600') && dl.includes('일급 86,000원으로 맞추기'), dl)
    await e.locator('[data-wage27-fix]').click()
    await e.waitForTimeout(300)
    const dv = await e.locator('input[name="daily_wage"]').inputValue().catch(() => '')
    ok('맞추기 → 일급 칸 86000 · ✓ 줄', dv === '86000' && (await e.locator('[data-wage27="ok"]').count()) === 1, dv)
    ok('일급 수정 화면: 360px 옆으로 안 넘침', await noSide(e))

    // ── 5. 줄이 없어야 하는 공고: 2027년 10,800 · 2026년만 10,500
    await edit(e, 3)
    ok('2027년 · 시급 10,800 공고: 줄·칩 없음', (await e.locator('[data-wage27]').count()) === 0 && (await e.locator('[data-wage27-badge]').count()) === 0)
    if (d26) {
      await edit(e, 2)
      ok('2026년에만 일하는 공고(시급 10,500): 줄 없음', (await e.locator('[data-wage27]').count()) === 0)
    } else console.log('SKIP  2026년만 공고 점검 (오늘이 이미 2027년)')
    await e.context().close()

    // ── 6. 움직임 줄이기: 줄은 그대로, 움직임 없음
    const rm = await mk(N, { company: C1, reduce: true })
    await edit(rm, 0)
    const ra = await look(rm.locator('[data-wage27="low"]'))
    ok('움직임 줄이기: 줄 있음 · 움직임 없음', ra.an === 'none', `${ra.an}`)
    await rm.context().close()

    // ── 7. 회사 설정 기본 시급 (C1 = 10,500) + 내 회사 n곳 한눈에 칩
    const s = await mk(N, { company: C1 })
    await s.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    await s.locator('input[name="default_hourly_wage"]').waitFor({ timeout: 15000 }).catch(() => {})
    // ✏️ 정기 개선 2027-01-02 02:35: 날짜가 2027년으로 넘어가 기본 시급 안내가 올해 기준 한 줄로 바뀜 (batch754) — 예전 기대값:
    //   [data-wage27-hint]='low' '📅 1/1부터 2027년 최저 10,700원' + '10,700원으로 맞추기' / [data-wage-hint] '새 공고에 먼저 들어가요 · 2026년 최저 10,320원'
    const hint = s.locator('[data-wage-hint]')
    const ht = one(await hint.textContent().catch(() => ''))
    ok("기본 시급 10,500: '2027년 최저 10,700원보다 적어요' + '지금 맞추기'", (await hint.getAttribute('data-wage-hint').catch(() => '')) === 'low' && ht.includes('2027년 최저 10,700원보다 적어요') && ht.includes('지금 맞추기'), ht)
    ok("지난 '📅 1/1부터' 줄은 안 보임", (await s.locator('[data-wage27-hint]').count()) === 0)
    await shot(s, 'settings-low', s.locator('input[name="default_hourly_wage"]').locator('xpath=..'))
    await s.locator('[data-wage27-fix]').click()
    await s.waitForTimeout(300)
    const wv = await s.locator('input[name="default_hourly_wage"]').inputValue()
    // ✏️ 정기 개선 2027-01-02 02:35: 2027년 안내로 (예전 기대값: [data-wage27-hint] '✓ 2027년 최저 10,700원도 넘어요')
    const ht2 = one(await s.locator('[data-wage-hint]').textContent().catch(() => ''))
    ok("맞추기 → 칸 10700 · '새 공고에 먼저 들어가요 · 2027년 최저 10,700원' + '✓ 맞췄어요'", wv === '10700' && ht2 === '새 공고에 먼저 들어가요 · 2027년 최저 10,700원' && (await s.locator('[data-wage-fixed]').count()) === 1, `${wv} | ${ht2}`)
    await s.locator('input[name="default_hourly_wage"]').fill('10000')
    await s.waitForTimeout(200)
    ok('10,000이면 2027 줄 없음 (예전 2026년 안내만)', (await s.locator('[data-wage27-hint]').count()) === 0 && (await s.locator('[data-wage-hint="low"]').count()) === 1)
    const [dbCo] = await rest(`companies?id=eq.${C1}`)
    ok('저장 안 했으니 회사 기본 시급 그대로 10500', dbCo?.default_hourly_wage === 10500, String(dbCo?.default_hourly_wage))
    const chip1 = one(await s.locator(`[data-my-co="${C1}"] [data-my-co-wage27]`).textContent().catch(() => ''))
    const chip2 = await s.locator(`[data-my-co="${C2}"] [data-my-co-wage27]`).count()
    // ✏️ 정기 개선 2027-01-02 02:35: 2027년엔 '최저 10,700원보다 낮음' (예전 기대값: '📅 1/1부터 10,700원보다 낮음')
    ok("내 회사 한눈에: C1 '최저 10,700원보다 낮음' · C2(10,800) 칩 없음", chip1 === '최저 10,700원보다 낮음' && chip2 === 0, `${chip1} | ${chip2}`)
    const keep = await s.locator(`[data-my-co="${C1}"] [data-my-co-wage]`).textContent().catch(() => '')
    ok("예전 '시급 10,500원' 칩은 그대로", one(keep) === '시급 10,500원', one(keep))
    ok('설정: 360px 옆으로 안 넘침', await noSide(s))
    await s.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없이 끝까지', false, String(e?.stack ?? e).slice(0, 1500))
  } finally {
    await b.close()
    for (const x of JOBS) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    for (const u of [N, M]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    await rest(`companies?id=eq.${C1}`, 'PATCH', { default_hourly_wage: c1Wage })
    await rest(`jobs?id=eq.${J}`, 'PATCH', { hourly_wage: seedWage }) // ✏️ 정기 개선 2027-01-01 14:35: 기본 공고 시급 되돌림
    const left = [
      ...((await rest(`jobs?id=in.(${JOBS.join(',')})`)) ?? []),
      ...((await rest(`users?id=in.(${[N, M].join(',')})`)) ?? []),
      ...((await rest(`companies?id=eq.${C2}`)) ?? []),
      ...((await rest(`company_members?user_id=in.(${N},${M})`)) ?? []),
    ]
    const [c1After] = await rest(`companies?id=eq.${C1}`)
    ok('치우기: 남은 자료 없음 · C1 기본 시급 되돌림', left.length === 0 && c1After?.default_hourly_wage === c1Wage, `${left.length} ${c1After?.default_hourly_wage}`)
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
