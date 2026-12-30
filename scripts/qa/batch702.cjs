// 기능 · 2027년 최저임금으로 저장이 막혔을 때 바로 고치기 (화면만 · 서버 확인·저장 규칙은 그대로)
//   공고 수정: 저장 거부 → 오류 상자 아래 '시급 10,700원으로 맞추기 · 급여 칸 보기 ›' → 맞추기(접힌 칸에도 값만) → '✓ … 다시 저장해 주세요' → 저장됨
//   일급: '일급 86,000원으로 맞추기' · '급여 칸 보기 ›' → 접힌 급여 칸이 열리고 2027 줄로 (주소에 이미 #wage-2027이어도 다시)
//   2026년 최저 오류에는 이 줄 없음
//   역할 추가: 2027년 근무일이 있으면 적은 시급·일급을 바로 확인 (서버와 같은 low2027) → '…원으로 맞추기' → 맞춘 값으로 서버도 만들어 줌 · 2026년만 공고엔 줄 없음
// ✏️ 정기 개선 2026-12-30 21:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x7020000 + n).toString(16).padStart(12, '0')}`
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
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  await rest('users', 'POST', { ...ua, id: N, name: '관리702', phone: null, is_super: false })
  const members = [[C1, N, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, daily_wage: 0, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  // [제목, 시작, 끝, 급여·그 밖]
  const jobs = [
    ['새해 시급702', d27, d27, { hourly_wage: 10500 }], // 0: 2027 · 시급 10,500 → 저장 거부 → 오류 아래 '시급 10,700원으로 맞추기'
    ['새해 일급702', d27, d27, { pay_type: 'daily', daily_wage: 84000 }], // 1: 2027 · 9~18시(쉬는 1시간) 일급 84,000 → 8시간 × 10,700 = 85,600 → 맞추기 86,000
    ['올해만702', d26 ?? d27, d26 ?? d27, { hourly_wage: d26 ? 10000 : 10500 }], // 2: 2026년만 · 10,000 → 2026년 최저 거부 (2027 고치기 줄 없음)
    ['역할702', d27, d27, { hourly_wage: 10700 }], // 3: 역할 추가 (시급)
    ['일급역할702', d27, d27, { pay_type: 'daily', daily_wage: 90000 }], // 4: 역할 추가 (일급) · 기본 9~18시면 85,600 넘음
    ['올해역할702', d26 ?? d27, d26 ?? d27, { hourly_wage: d26 ? 10320 : 10700 }], // 5: 2026년만 역할 추가 → 2027 줄 안 나옴
  ]
  for (const j of ((await rest(`jobs?company_id=eq.${C1}`)) ?? []).filter((j) => /702/.test(j.title ?? ''))) await rest(`jobs?id=eq.${j.id}`, 'DELETE')
  for (const [i, [title, s, e, p]] of jobs.entries()) {
    await rest('jobs', 'POST', { ...jb, ...pay, day_times: null, ...p, id: JOBS[i], company_id: C1, company: { company_name: c1.company_name }, title, status: 'open', start_date: s, end_date: e, start_time: '09:00:00', end_time: '18:00:00', conditions: [], headcount: 5, pay_day: null, required_docs: [], applications: [], attendance: [], meeting_point: '정문702', created_at: at })
  }
  const made = []

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const edit = async (p, ji) => {
    await p.goto(`${D}/admin/jobs/${JOBS[ji]}/edit`, { waitUntil: 'networkidle' })
    await p.locator('#job-form').waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(500)
  }
  const save = async (p, ji) => {
    await p.locator('#job-form button[type="submit"]').click()
    await Promise.race([
      p.waitForURL((u) => u.pathname === `/admin/jobs/${JOBS[ji]}`, { timeout: 20000 }),
      p.locator('#job-form p[role="status"]').first().waitFor({ timeout: 20000 }),
    ]).catch(() => {})
    await p.waitForTimeout(400)
    return { saved: new URL(p.url()).pathname === `/admin/jobs/${JOBS[ji]}`, msg: one(await p.locator('#job-form p[role="status"]').first().textContent().catch(() => '')) }
  }
  const dbJob = async (ji) => (await rest(`jobs?id=eq.${JOBS[ji]}`))?.[0]
  const shot = async (p, name, loc) => { if (!SHOTS) return; try { await (loc ?? p).screenshot({ path: `${SHOTS}/${name}.png` }) } catch {} }
  const inView = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top >= 0 && r.bottom <= innerHeight }).catch(() => false)
  try {
    // ── 1. 시급 공고 (2027 · 10,500): 저장 거부 → 오류 아래 '시급 10,700원으로 맞추기 · 급여 칸 보기 ›'
    const e = await mk(N, { company: C1 })
    await edit(e, 0)
    ok('처음엔 오류 아래 고치기 줄 없음', (await e.locator('[data-save-fix27]').count()) === 0)
    let r = await save(e, 0)
    ok('저장 → 2027년 최저임금으로 거부', !r.saved && r.msg.startsWith('2027년 근무일이 있어요'), r.msg)
    const fixRow = e.locator('[data-job-submit] [data-save-fix27]')
    ok('고치기 줄이 저장 버튼 바로 위(오류 상자 아래)에 보임', await fixRow.isVisible().catch(() => false))
    const btnText = one(await fixRow.locator('[data-save-fix27-btn]').textContent().catch(() => ''))
    const goText = one(await fixRow.locator('[data-save-fix27-go]').textContent().catch(() => ''))
    ok("버튼 '시급 10,700원으로 맞추기' · 링크 '급여 칸 보기 ›'", btnText === '시급 10,700원으로 맞추기' && goText === '급여 칸 보기 ›', `${btnText} / ${goText}`)
    const cls = (await fixRow.getAttribute('class')) ?? ''
    ok('나타날 때 pop 0.2초 · 움직임 줄이기면 없음', cls.includes('animate-[pop_0.2s') && cls.includes('motion-reduce:animate-none'), cls.slice(0, 120))
    ok('오류 글·저장 버튼은 그대로', r.msg === '2027년 근무일이 있어요. 시급이 2027년 최저임금(10,700원)보다 낮습니다.' && (await e.locator('#job-form button[type="submit"]').count()) === 1)
    ok('막힌 뒤: 360px 옆으로 안 넘침', await noSide(e))
    // 저장 막대(오류+고치기+버튼)가 화면 안에 다 들어옴
    const bar = e.locator('[data-job-submit]')
    const barH = await bar.evaluate((el) => el.getBoundingClientRect().height).catch(() => 999)
    ok('저장 막대 높이 260px 아래 (360×740 화면을 덮지 않음)', barH < 260, String(Math.round(barH)))
    await shot(e, 'save-fix', bar)
    // 급여 칸이 접혀 있어도 버튼은 값만 넣음
    const foldOpen0 = await e.locator('input[name="hourly_wage"]').evaluate((el) => el.closest('details')?.open ?? true)
    await fixRow.locator('[data-save-fix27-btn]').click()
    await e.waitForTimeout(400)
    const v = await e.locator('input[name="hourly_wage"]').inputValue()
    const okPill = one(await e.locator('[data-save-fix27="ok"]').textContent().catch(() => ''))
    ok(`접힌 급여 칸(${foldOpen0 ? '열림' : '접힘'})에도 10700이 들어감 + '✓ 시급 10,700원으로 맞췄어요 · 다시 저장해 주세요'`, v === '10700' && okPill === '✓ 시급 10,700원으로 맞췄어요 · 다시 저장해 주세요', `${v} / ${okPill}`)
    ok('맞추기 전에는 DB 그대로 10500', (await dbJob(0))?.hourly_wage === 10500)
    await shot(e, 'save-fix-ok', bar)
    r = await save(e, 0)
    ok('다시 저장 → 저장됨 · 시급 10700', r.saved && (await dbJob(0))?.hourly_wage === 10700, `${r.saved} ${(await dbJob(0))?.hourly_wage}`)
    await e.context().close()

    // ── 2. 일급 공고 (2027 · 84,000): '일급 86,000원으로 맞추기' + '급여 칸 보기 ›' → 접힌 칸이 열리고 그 줄로
    const f = await mk(N, { company: C1 })
    await edit(f, 1)
    r = await save(f, 1)
    const row2 = f.locator('[data-save-fix27]')
    const b2 = one(await row2.locator('[data-save-fix27-btn]').textContent().catch(() => ''))
    ok("일급: 거부 + '일급 86,000원으로 맞추기'", !r.saved && b2 === '일급 86,000원으로 맞추기', `${r.msg} / ${b2}`)
    const line = f.locator('#wage-2027')
    const openOf = () => line.evaluate((el) => el.closest('details')?.open ?? true).catch(() => null)
    ok('수정 화면: 급여 칸은 처음에 접혀 있음', (await openOf()) === false)
    await row2.locator('[data-save-fix27-go]').click()
    await f.waitForTimeout(1200)
    ok("'급여 칸 보기 ›' → 급여 칸이 열리고 2027 줄이 화면 안에", (await openOf()) === true && (await inView(line)), `${await openOf()} ${await inView(line)}`)
    // 주소가 이미 #wage-2027인 채로 다시 눌러도 다시 열림
    await line.evaluate((el) => { el.closest('details').open = false })
    await f.evaluate(() => window.scrollTo(0, 0))
    await f.waitForTimeout(500)
    await row2.locator('[data-save-fix27-go]').click()
    await f.waitForTimeout(1200)
    ok('한 번 더 (주소에 이미 #wage-2027) → 다시 열림 · 화면 안에', (await openOf()) === true && (await inView(line)), `${await openOf()} ${await inView(line)} ${new URL(f.url()).hash}`)
    ok('그 사이 화면 이동 없음 (수정 화면 그대로)', new URL(f.url()).pathname === `/admin/jobs/${JOBS[1]}/edit`)
    ok('일급 공고 DB 그대로 84000', (await dbJob(1))?.daily_wage === 84000)
    await f.context().close()

    // ── 3. 2026년 최저임금 오류 → 2027 고치기 줄 안 나옴
    if (d26) {
      const h = await mk(N, { company: C1 })
      await edit(h, 2)
      r = await save(h, 2)
      ok('2026년만 공고 · 10,000 → 2026년 최저 거부 · 2027 고치기 줄 없음', !r.saved && !r.msg.startsWith('2027년') && (await h.locator('[data-save-fix27]').count()) === 0, r.msg)
      await h.context().close()
    } else ok('2026년만 공고 점검 건너뜀 (오늘이 이미 2027년)', true)

    // ── 4. 역할 추가 (시급): 10,500을 적으면 바로 노란 줄 → 맞추기 → 만들기
    const g = await mk(N, { company: C1 })
    const seen = []
    g.on('framenavigated', (fr) => { if (fr === g.mainFrame()) seen.push(fr.url()) })
    const openAdd = async () => {
      await g.locator('[data-add-role]').first().waitFor({ timeout: 15000 }).catch(() => {})
      if (!(await g.locator('details#add-role').evaluate((d) => d.open).catch(() => false))) await g.locator('[data-add-role] summary').click()
      await g.waitForTimeout(400)
    }
    const submitRole = async () => {
      const n0 = seen.length
      await g.locator('#add-role button[type="submit"]').click()
      for (let t = 0; t < 80 && !seen.slice(n0).some((u) => u.includes('m=')); t++) await g.waitForTimeout(250)
      await g.waitForTimeout(800)
      return seen.slice(n0).find((u) => u.includes('m=')) ?? g.url()
    }
    await g.goto(`${D}/admin/jobs/${JOBS[3]}`, { waitUntil: 'networkidle' })
    await openAdd()
    const hint = g.locator('#add-role [data-role-wage27]')
    ok('역할 칸 처음(시급 10,700): 2027 줄 숨김', (await hint.count()) === 1 && !(await hint.isVisible()))
    if (await g.locator('[data-base-role]').isVisible().catch(() => false)) await g.locator('[data-base-role]').fill('설치')
    await g.locator('[data-new-role]').fill('운영')
    const wageIn = g.locator('#add-role input[name="role_wage"]')
    await wageIn.fill('10500')
    await g.waitForTimeout(400)
    const low = g.locator('#add-role [data-role-wage27="low"]')
    const lowText = one(await low.textContent().catch(() => ''))
    ok("10,500 적자마자: '📅 2027년 근무일이 있어요 · 1/1부터 최저 시급 10,700원 · 맞춰야 만들어져요'", (await low.isVisible()) && lowText.includes('2027년 근무일이 있어요') && lowText.includes('최저 시급 10,700원') && lowText.includes('맞춰야 만들어져요'), lowText)
    const fb = one(await low.locator('[data-role-wage27-fix]').textContent().catch(() => ''))
    ok("버튼 '시급 10,700원으로 맞추기'", fb === '시급 10,700원으로 맞추기', fb)
    ok('역할 칸: 360px 옆으로 안 넘침', await noSide(g))
    await shot(g, 'role-hint', g.locator('#add-role form'))
    await low.locator('[data-role-wage27-fix]').click()
    await g.waitForTimeout(400)
    const okT = one(await g.locator('#add-role [data-role-wage27="ok"]').textContent().catch(() => ''))
    ok("맞추기 → 칸 10700 + '✓ 2027년 최저임금에 맞췄어요'", (await wageIn.inputValue()) === '10700' && okT === '✓ 2027년 최저임금에 맞췄어요', `${await wageIn.inputValue()} / ${okT}`)
    await wageIn.fill('10690')
    await g.waitForTimeout(300)
    ok('다시 낮추면(10,690) 노란 줄이 다시', await low.isVisible().catch(() => false))
    await wageIn.fill('10800')
    await g.waitForTimeout(300)
    ok('직접 10,800으로 고치면 줄 숨김 (✓ 줄도 없음)', !(await hint.isVisible()))
    await wageIn.fill('10500')
    await g.waitForTimeout(300)
    await low.locator('[data-role-wage27-fix]').click()
    await g.waitForTimeout(300)
    const u1 = await submitRole()
    const newId = (u1.match(/\/admin\/jobs\/([0-9a-f-]{36})\?m=/) ?? [])[1]
    if (newId && newId !== JOBS[3]) made.push(newId)
    const [nj] = newId ? await rest(`jobs?id=eq.${newId}`) : []
    ok('맞춘 값으로 역할 공고 만들어짐 (같은 회사 · 시급 10700)', nj?.company_id === C1 && nj?.hourly_wage === 10700, `${newId} ${nj?.hourly_wage}`)
    await g.context().close()

    // ── 5. 역할 추가 (일급): 끝 시간을 늘리면 그 시간 기준으로 바로 계산 → 맞춘 값은 서버도 받아 줌
    const k = await mk(N, { company: C1 })
    k.on('framenavigated', (fr) => { if (fr === k.mainFrame()) seen.push(fr.url()) })
    await k.goto(`${D}/admin/jobs/${JOBS[4]}`, { waitUntil: 'networkidle' })
    await k.locator('[data-add-role]').first().waitFor({ timeout: 15000 }).catch(() => {})
    await k.locator('[data-add-role] summary').click()
    await k.waitForTimeout(400)
    const hint5 = k.locator('#add-role [data-role-wage27]')
    ok('일급 90,000 · 9~18시: 줄 숨김', !(await hint5.isVisible()))
    if (await k.locator('[data-base-role]').isVisible().catch(() => false)) await k.locator('[data-base-role]').fill('설치')
    await k.locator('[data-new-role]').fill('철수')
    await k.locator('#add-role input[name="role_end"]').fill('21:00')
    await k.waitForTimeout(400)
    const low5 = k.locator('#add-role [data-role-wage27="low"]')
    const t5 = one(await low5.textContent().catch(() => ''))
    const b5 = one(await low5.locator('[data-role-wage27-fix]').textContent().catch(() => ''))
    const m5 = Number((t5.match(/일급 ([\d,]+)원 이상/) ?? [])[1]?.replace(/,/g, '') ?? 0)
    const to5 = Number((b5.match(/일급 ([\d,]+)원으로/) ?? [])[1]?.replace(/,/g, '') ?? 0)
    ok(`끝 21:00으로 → '이 시간이면 일급 N원 이상' + '일급 M원으로 맞추기' (M = N 천 원 올림)`, (await low5.isVisible()) && m5 > 90000 && to5 === Math.ceil(m5 / 1000) * 1000, `${t5} / ${b5}`)
    await low5.locator('[data-role-wage27-fix]').click()
    await k.waitForTimeout(300)
    const n1 = seen.length
    await k.locator('#add-role button[type="submit"]').click()
    for (let t = 0; t < 80 && !seen.slice(n1).some((u) => u.includes('m=')); t++) await k.waitForTimeout(250)
    await k.waitForTimeout(800)
    const u5 = seen.slice(n1).find((u) => u.includes('m=')) ?? k.url()
    const id5 = (u5.match(/\/admin\/jobs\/([0-9a-f-]{36})\?m=/) ?? [])[1]
    if (id5 && id5 !== JOBS[4]) made.push(id5)
    const [nj5] = id5 ? await rest(`jobs?id=eq.${id5}`) : []
    ok('맞춘 일급으로 서버도 만들어 줌 (같은 셈법)', nj5?.company_id === C1 && nj5?.daily_wage === to5, `${decodeURIComponent(new URL(u5).searchParams.get('m') ?? '')} ${nj5?.daily_wage}`)
    await k.context().close()

    // ── 6. 2026년만 공고 역할 추가: 2027 줄 안 그림
    if (d26) {
      const q = await mk(N, { company: C1 })
      await q.goto(`${D}/admin/jobs/${JOBS[5]}`, { waitUntil: 'networkidle' })
      await q.locator('[data-add-role]').first().waitFor({ timeout: 15000 }).catch(() => {})
      await q.locator('[data-add-role] summary').click()
      await q.waitForTimeout(300)
      await q.locator('#add-role input[name="role_wage"]').fill('10400')
      await q.waitForTimeout(300)
      ok('2026년만 공고: 역할 칸에 2027 줄 없음', (await q.locator('#add-role [data-role-wage27]').count()) === 0)
      await q.context().close()
    } else ok('2026년만 역할 점검 건너뜀 (오늘이 이미 2027년)', true)

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없이 끝까지', false, String(e?.stack ?? e).slice(0, 1500))
  } finally {
    await b.close()
    const extra = ((await rest(`jobs?company_id=eq.${C1}`)) ?? []).filter((j) => /702/.test(j.title ?? '') && !JOBS.includes(j.id)).map((j) => j.id)
    for (const x of [...JOBS, ...made, ...extra]) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    await rest(`users?id=eq.${N}`, 'DELETE')
    const left = [
      ...((await rest(`jobs?id=in.(${[...JOBS, ...made].join(',')})`)) ?? []),
      ...((await rest(`users?id=eq.${N}`)) ?? []),
      ...((await rest(`company_members?user_id=eq.${N}`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
