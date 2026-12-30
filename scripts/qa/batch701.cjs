// 기능 · 2027년 최저임금 서버 확인 — 근무일이 2027-01-01 뒤로 걸치면 저장할 때 10,700원 기준으로도 확인 (급여 계산은 그대로)
//   공고 저장: 2027년 시급 10,500 → 거부 '2027년 최저임금(10,700원)' · DB 그대로 / 10,700으로 맞추면 저장됨
//   일급: 84,000 → 거부 (85,600원) · 날짜별 시간이 긴 2027년 날 → 'M/D 근무시간 기준' · 2026년에만 있는 공고는 예전대로 저장
//   역할 공고 만들기: 2027년 시급 10,500 → 거부 + 안내 글이 화면에 보임 (?m=이 #add-role 앞으로) / 10,700이면 만들어짐
//   회사 기본 시급: 10,000을 넣어도 저장하는 날 기준 최저(2026년 10,320 · 2027년 10,700)로 저장
//   수정 화면 주황 줄에 '· 맞춰야 저장돼요'
// 자료 분리 점검: C2만 맡은 관리자 M(쿠키를 C1로 바꿔 넣어도) — C1 공고 수정 화면을 못 열고, C2 공고도 같은 기준으로 확인
// ✏️ 사용자 요청 2026-12-30 (2027년 최저임금 서버 확인) 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x7010000 + n).toString(16).padStart(12, '0')}`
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
const day = (n) => addDays(today, n)
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
// 2027년 근무일 (오늘이 이미 2027년이면 모레)
const d27 = day(2) >= '2027-01-01' ? day(2) : '2027-01-04'
const d27b = addDays(d27, 1)
// 2026년에만 있는 근무일 (오늘이 2027년이면 없음 → 그 점검은 건너뜀)
const d26 = day(1) < '2027-01-01' ? day(1) : null
// 회사 기본 시급 바닥: 저장하는 날 기준
const floorNow = today >= '2027-01-01' ? 10700 : 10320

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const c1Wage = c1.default_hourly_wage
  const [ua] = await rest(`users?id=eq.${A}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째701', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ7011', default_hourly_wage: 10800, created_at: at })
  for (const [uid, name] of [[N, '두회사701'], [M, '둘째만701']]) await rest('users', 'POST', { ...ua, id: uid, name, phone: null, is_super: false })
  const members = [[C1, N, 'admin'], [C2, N, 'admin'], [C2, M, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, daily_wage: 0, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  // [회사, 회사 이름, 제목, 시작, 끝, 급여·그 밖]
  const jobs = [
    [C1, c1.company_name, '새해 시급701', d27, d27, { hourly_wage: 10500 }], // 0: 2027 · 시급 10,500 → 거부
    [C1, c1.company_name, '새해 일급701', d27, d27, { pay_type: 'daily', daily_wage: 84000 }], // 1: 2027 · 9~18시(쉬는 1시간) 일급 84,000 → 8시간 × 10,700 = 85,600보다 낮음
    // 2: 2027 이틀 · 둘째 날만 08~20시(쉬는 1시간 → 11시간) · 일급 115,000: 2026년 기준(113,520)은 넘고 2027년 기준(117,700)은 못 넘음
    [C1, c1.company_name, '날짜별701', d27, d27b, { pay_type: 'daily', daily_wage: 115000, day_times: { [d27b]: { start: '08:00', end: '20:00' } } }],
    [C1, c1.company_name, '올해만701', d26 ?? d27, d26 ?? d27, { hourly_wage: d26 ? 10320 : 10700 }], // 3: 2026년만 · 10,320 → 예전대로 저장
    [C1, c1.company_name, '역할701', d27, d27, { hourly_wage: 10700 }], // 4: 역할 공고 만들기 바탕
    [C2, '주식회사 둘째701', '둘째 새해701', d27, d27, { hourly_wage: 10400 }], // 5: C2 · 2027 · 10,400
  ]
  // 지난번에 중간에 멈춘 실행이 남긴 공고가 있으면 먼저 치움 (테스트용 C1 공고 제목에만 '701')
  for (const j of ((await rest(`jobs?company_id=eq.${C1}`)) ?? []).filter((j) => /701/.test(j.title ?? ''))) await rest(`jobs?id=eq.${j.id}`, 'DELETE')
  for (const [i, [co, cname, title, s, e, p]] of jobs.entries()) {
    await rest('jobs', 'POST', { ...jb, ...pay, day_times: null, ...p, id: JOBS[i], company_id: co, company: { company_name: cname }, title, status: 'open', start_date: s, end_date: e, start_time: '09:00:00', end_time: '18:00:00', conditions: [], headcount: 5, pay_day: null, required_docs: [], applications: [], attendance: [], meeting_point: '정문701', created_at: at })
  }
  await rest(`companies?id=eq.${C1}`, 'PATCH', { default_hourly_wage: 10500 })
  const made = [] // 역할 공고 만들기로 생긴 공고 (치우기용)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, admin = true } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }]
    if (admin) cks.push({ name: 'alba_roster', value: roster(uid), url: D })
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const edit = async (p, ji, hash = '') => {
    await p.goto(`${D}/admin/jobs/${JOBS[ji]}/edit${hash}`, { waitUntil: 'networkidle' })
    await p.locator('#job-form').waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(500)
  }
  // 저장 누르기 → 저장되면 공고 화면(?m=)으로, 막히면 폼 아래 안내 글
  const save = async (p, ji) => {
    await p.locator('#job-form button[type="submit"]').click()
    await Promise.race([
      p.waitForURL((u) => u.pathname === `/admin/jobs/${JOBS[ji]}`, { timeout: 20000 }),
      p.locator('#job-form p[role="status"]').first().waitFor({ timeout: 20000 }),
    ]).catch(() => {})
    await p.waitForTimeout(300)
    // Flash가 주소에서 ?m=를 곧바로 지우므로, 수정 화면을 벗어나 공고 화면으로 갔는지로 '저장됨'을 봄
    return { saved: new URL(p.url()).pathname === `/admin/jobs/${JOBS[ji]}`, msg: one(await p.locator('#job-form p[role="status"]').first().textContent().catch(() => '')) }
  }
  const dbJob = async (ji) => (await rest(`jobs?id=eq.${JOBS[ji]}`))?.[0]
  const shot = async (p, name, loc) => { if (!SHOTS) return; try { await (loc ?? p).screenshot({ path: `${SHOTS}/${name}.png` }) } catch {} }
  try {
    // ── 1. 자료 분리 점검 (먼저): C2만 맡은 M + C1 쿠키 → C1 공고 수정 화면 못 엶
    {
      const p = await mk(M, { company: C1 })
      await p.goto(`${D}/admin/jobs/${JOBS[0]}/edit`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(400)
      const form = await p.locator('#job-form').count()
      const body = one(await p.locator('body').innerText().catch(() => ''))
      ok('M + C1 쿠키(hw_company 바꿔 넣기): C1 공고 수정 화면 안 열림 · 제목 안 보임', form === 0 && !body.includes('새해 시급701'), `form ${form}`)
      await p.context().close()
    }

    // ── 2. 시급 공고 (2027 · 10,500): 줄 '· 맞춰야 저장돼요' → 저장 거부 → DB 그대로
    const e = await mk(N, { company: C1 })
    // #wage-2027로 오면 접힌 급여 칸이 펼쳐짐 (관리자 홈 '확인할 일'·공고 목록에서 오는 길과 같음)
    await edit(e, 0, '#wage-2027')
    const low = e.locator('#wage-2027[data-wage27="low"]')
    const must = one(await low.locator('[data-wage27-must]').textContent().catch(() => ''))
    ok("시급 공고 주황 줄에 '· 맞춰야 저장돼요'", must === '· 맞춰야 저장돼요', must)
    ok('수정 화면: 360px 옆으로 안 넘침 (줄 포함)', await noSide(e))
    await shot(e, 'edit-must', low)
    let r = await save(e, 0)
    ok("저장 → 거부 '2027년 근무일이 있어요. 시급이 2027년 최저임금(10,700원)보다 낮습니다.'", !r.saved && r.msg === '2027년 근무일이 있어요. 시급이 2027년 최저임금(10,700원)보다 낮습니다.', r.msg)
    const msgBox = e.locator('#job-form p[role="status"]').first()
    ok('안내 글이 빨간 상자 (rose)', /rose/.test((await msgBox.getAttribute('class').catch(() => '')) ?? ''))
    ok('막혔으니 공고 시급은 그대로 10500', (await dbJob(0))?.hourly_wage === 10500, String((await dbJob(0))?.hourly_wage))
    ok('막힌 뒤: 360px 옆으로 안 넘침', await noSide(e))
    await shot(e, 'save-refused', msgBox)
    // 맞추기 → 저장 → 됨
    await e.locator('[data-wage27-fix]').click()
    await e.waitForTimeout(300)
    r = await save(e, 0)
    ok('10,700으로 맞추고 저장 → 저장됨 (공고 화면 ?m=)', r.saved, e.url().slice(-80))
    ok('저장된 시급 10700', (await dbJob(0))?.hourly_wage === 10700, String((await dbJob(0))?.hourly_wage))

    // ── 3. 일급 공고 (2027 · 84,000) → 거부 (85,600원)
    await edit(e, 1)
    r = await save(e, 1)
    ok("일급 84,000 → 거부 '… 근무시간 기준 2027년 최저임금 85,600원보다 낮습니다.'", !r.saved && r.msg.includes('2027년 근무일이 있어요') && r.msg.includes('2027년 최저임금 85,600원보다 낮습니다'), r.msg)
    ok('일급 그대로 84000', (await dbJob(1))?.daily_wage === 84000, String((await dbJob(1))?.daily_wage))

    // ── 4. 날짜별 시간이 긴 2027년 날 → 'M/D 근무시간 기준' (2026년 기준은 넘음)
    await edit(e, 2)
    r = await save(e, 2)
    ok(`날짜별 시간: 일급 115,000 → 거부 '${md(d27b)} … 근무시간 기준 2027년 최저임금 117,700원'`, !r.saved && r.msg.includes(md(d27b)) && r.msg.includes('근무시간 기준 2027년 최저임금 117,700원') && !r.msg.includes('2026'), r.msg)
    ok('일급 그대로 115000', (await dbJob(2))?.daily_wage === 115000, String((await dbJob(2))?.daily_wage))

    // ── 5. 2026년에만 있는 공고 (10,320) → 예전대로 저장
    if (d26) {
      await edit(e, 3)
      const lines = await e.locator('[data-wage27]').count()
      r = await save(e, 3)
      ok('2026년만인 공고: 2027 줄 없음 · 10,320 그대로 저장됨', lines === 0 && r.saved && (await dbJob(3))?.hourly_wage === 10320, `${lines} ${r.saved} ${r.msg}`)
    } else ok('2026년만인 공고 점검 건너뜀 (오늘이 이미 2027년)', true)
    await e.context().close()

    // ── 6. 역할 공고 만들기 (2027 공고 · 역할 시급 10,500) → 거부 + 안내가 화면에 보임
    const g = await mk(N, { company: C1 })
    const seen = [] // Flash가 ?m=를 지우기 전 주소까지 모음
    g.on('framenavigated', (f) => { if (f === g.mainFrame()) seen.push(f.url()) })
    const openAdd = async () => {
      await g.locator('[data-add-role]').first().waitFor({ timeout: 15000 }).catch(() => {})
      if (!(await g.locator('details#add-role').evaluate((d) => d.open).catch(() => false))) await g.locator('[data-add-role] summary').click()
      await g.waitForTimeout(300)
    }
    const addRole = async (wage) => {
      await openAdd()
      if (await g.locator('[data-base-role]').isVisible().catch(() => false)) await g.locator('[data-base-role]').fill('설치')
      await g.locator('[data-new-role]').fill('운영')
      await g.locator('#add-role input[name="role_wage"]').fill(String(wage))
      const n0 = seen.length
      await g.locator('#add-role button[type="submit"]').click()
      for (let t = 0; t < 80 && !seen.slice(n0).some((u) => u.includes('m=')); t++) await g.waitForTimeout(250)
      await g.waitForTimeout(800)
      return seen.slice(n0).find((u) => u.includes('m=')) ?? g.url()
    }
    await g.goto(`${D}/admin/jobs/${JOBS[4]}`, { waitUntil: 'networkidle' })
    const u1 = await addRole(10500)
    const mAt = u1.indexOf('?m='), hAt = u1.indexOf('#add-role')
    ok('거부 뒤 주소: ?m= 안내가 #add-role 앞에 (화면이 안내를 읽을 수 있음)', mAt > 0 && hAt > mAt, decodeURIComponent(u1.slice(u1.indexOf('/admin'))))
    const said = decodeURIComponent(new URL(u1).searchParams.get('m') ?? '')
    ok("안내: '2027년 근무일이 있어요. 시급이 2027년 최저임금(10,700원)보다 낮아요.'", said === '2027년 근무일이 있어요. 시급이 2027년 최저임금(10,700원)보다 낮아요.', said)
    const flash = g.locator('[role="status"]', { hasText: '2027년 최저임금' }).first()
    ok('그 안내가 화면에 실제로 보임', await flash.isVisible().catch(() => false))
    const roleJobs = ((await rest(`jobs?company_id=eq.${C1}`)) ?? []).filter((j) => j.id !== JOBS[4] && /역할701/.test(j.title ?? ''))
    ok('역할 공고는 안 생김', roleJobs.length === 0, String(roleJobs.length))
    ok('역할 거부 화면: 360px 옆으로 안 넘침', await noSide(g))
    await shot(g, 'role-refused', flash)
    // 10,700이면 만들어짐
    const u2 = await addRole(10700)
    const newId = (u2.match(/\/admin\/jobs\/([0-9a-f-]{36})\?m=/) ?? [])[1]
    if (newId && newId !== JOBS[4]) made.push(newId)
    const said2 = decodeURIComponent(new URL(u2).searchParams.get('m') ?? '')
    ok("역할 시급 10,700 → '‘운영’ 역할 공고를 만들었어요' · 새 공고로", !!newId && newId !== JOBS[4] && said2.includes('‘운영’ 역할 공고를 만들었어요'), said2)
    const [nj] = newId ? await rest(`jobs?id=eq.${newId}`) : []
    ok('새 역할 공고: 같은 회사 · 시급 10700', nj?.company_id === C1 && nj?.hourly_wage === 10700, `${nj?.company_id === C1} ${nj?.hourly_wage}`)
    await g.context().close()

    // ── 7. C2 공고도 같은 기준 (C2만 맡은 M, 제 회사 공고)
    const m2 = await mk(M, { company: C2 })
    await edit(m2, 5)
    r = await save(m2, 5)
    ok("M(C2): C2 공고(10,400)도 저장 거부 '2027년 최저임금(10,700원)'", !r.saved && r.msg.includes('2027년 최저임금(10,700원)'), r.msg)
    ok('C2 공고 시급 그대로 10400', (await dbJob(5))?.hourly_wage === 10400, String((await dbJob(5))?.hourly_wage))
    await m2.context().close()

    // ── 8. 회사 기본 시급: 10,000을 넣고 저장 → 오늘 기준 최저로 저장
    const s = await mk(N, { company: C1 })
    await s.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    await s.locator('input[name="default_hourly_wage"]').waitFor({ timeout: 15000 }).catch(() => {})
    await s.locator('input[name="default_hourly_wage"]').fill('10000')
    await s.locator('form#settings-form button[type="submit"]', { hasText: '설정 저장' }).last().click()
    let wage = null
    for (let i = 0; i < 40; i++) {
      wage = (await rest(`companies?id=eq.${C1}`))?.[0]?.default_hourly_wage
      if (wage !== 10500) break
      await s.waitForTimeout(250)
    }
    ok(`회사 기본 시급 10,000 → ${floorNow.toLocaleString()}원으로 저장 (저장하는 날 기준 최저)`, wage === floorNow, String(wage))
    const [c2After] = await rest(`companies?id=eq.${C2}`)
    ok('C2 기본 시급은 그대로 10800', c2After?.default_hourly_wage === 10800, String(c2After?.default_hourly_wage))
    await s.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없이 끝까지', false, String(e?.stack ?? e).slice(0, 1500))
  } finally {
    await b.close()
    const extra = ((await rest(`jobs?company_id=eq.${C1}`)) ?? []).filter((j) => /701/.test(j.title ?? '') && !JOBS.includes(j.id)).map((j) => j.id)
    for (const x of [...JOBS, ...made, ...extra]) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    for (const u of [N, M]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    await rest(`companies?id=eq.${C1}`, 'PATCH', { default_hourly_wage: c1Wage })
    const left = [
      ...((await rest(`jobs?id=in.(${[...JOBS, ...made].join(',')})`)) ?? []),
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
