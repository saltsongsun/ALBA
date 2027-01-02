// ✏️ 정기 개선 2027-01-02 08:35 새 파일
// 기능(관리자 현장 운영) · 회사 홈 '오늘 진행 행사' 카드의 '근무 중 n명 · 미출근 n명' 숫자를 누르면 카드 대신 출퇴근 탭에서 그 상태인 사람만 (?tab=att&date=오늘&st=…#att-stats)
//   카드 다른 곳을 누르면 예전처럼 출퇴근 탭 전체 · 글자 그대로 · 1명 이상일 때만 누름 · 시작 전 카드는 그대로
// 디자인 · 누를 수 있는 숫자는 점선 밑줄 + 누를 때 살짝 눌림 0.15초 · 0명 칸은 흐리게 (opacity 0.45) · 움직임 줄이기면 전환 없음
// 회사 간 자료 분리 점검 · 다른 회사 관리자는 이 회사 공고의 ?st= 화면·이름을 못 봄 · 다른 회사 홈 카드에 이 공고가 안 나옴
// 360px 옆으로 넘침 없음 · 만든 자료는 끝에 모두 지움
const { chromium, devices } = require('playwright')
const [D, MD, SHOTS] = process.argv.slice(2)
let fails = 0
const ok = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${cond ? '' : ` :: ${String(extra).slice(0, 240)}`}`); if (!cond) fails++ }
// 아래 줄은 batch714와 같은 로그인 도우미
// 아래 4줄은 batch714와 같은 로그인 도우미
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)
const id760 = (p, n) => `${p}-0000-4000-8000-${(0x7600000 + n).toString(16).padStart(12, '0')}`
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const today = kday(0)
const U1 = id760('bbbbbbbb', 1), U2 = id760('bbbbbbbb', 2), U3 = id760('bbbbbbbb', 3), U4 = id760('bbbbbbbb', 4)
const JT = id760('cccccccc', 1), JZ = id760('cccccccc', 2), JB = id760('cccccccc', 3)
const A1 = id760('eeeeeeee', 1), A2 = id760('eeeeeeee', 2), A3 = id760('eeeeeeee', 3), A4 = id760('eeeeeeee', 4), A5 = id760('eeeeeeee', 5)
const T1 = id760('dddddddd', 1), T2 = id760('dddddddd', 2), T4 = id760('dddddddd', 4)
const C2 = id760('99999999', 2), K = id760('aaaaaaaa', 9) // 다른 회사(둘째760)와 그 회사만 맡은 관리자
const TITLE = { [JT]: '숫자760', [JZ]: '영760', [JB]: '시작전760' }
const NAME760 = { [U1]: '근무760', [U2]: '퇴근760', [U3]: '미출760', [U4]: '혼자760' }
const until760 = async (fn, ms = 10000) => { for (let t = 0; t < ms; t += 200) { const v = await fn(); if (v) return v; await new Promise((r) => setTimeout(r, 200)) } return null }

;(async () => {
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const cleanup = async () => {
    const atts = (await rest('attendance')) || []
    for (const t of atts.filter((x) => [U1, U2, U3, U4].includes(x.user_id))) await rest(`attendance?id=eq.${t.id}`, 'DELETE').catch(() => {})
    for (const a of [A1, A2, A3, A4, A5]) await rest(`applications?id=eq.${a}`, 'DELETE').catch(() => {})
    for (const j of [JT, JZ, JB]) await rest(`jobs?id=eq.${j}`, 'DELETE').catch(() => {})
    for (const u of [U1, U2, U3, U4]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`company_members?company_id=eq.${C2}&user_id=eq.${K}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${K}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  await cleanup()
  const [ua] = await rest(`users?id=eq.${A}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째760', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ7601', created_at: at })
  await rest('users', 'POST', { ...ua, id: K, name: '둘째관리760', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: K, role: 'owner', created_at: at })
  let n = 0
  for (const uid of [U1, U2, U3, U4]) await rest('users', 'POST', { ...ub, id: uid, name: NAME760[uid], phone: `0107600000${++n}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10700, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 12, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at }
  const mkJob = (jid, day, st, et) =>
    rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C1, company: { company_name: c1.company_name }, title: TITLE[jid], created_by: A, status: 'open', start_date: day, end_date: day, start_time: st, end_time: et, day_times: null, lat: null, lng: null, gps_required: false, location_name: '행사장760', address: '서울 어딘가 760', manager_name: null, manager_phone: null })
  await mkJob(JT, today, '00:00:00', '23:59:00')
  await mkJob(JZ, today, '00:00:00', '23:59:00')
  await mkJob(JB, today, '23:58:00', '23:59:00')
  const full = {}
  for (const j of [JT, JZ, JB]) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  const appOf = [[A1, U1, JT], [A2, U2, JT], [A3, U3, JT], [A4, U4, JZ], [A5, U4, JB]]
  for (const [aid, uid, jid] of appOf)
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[jid], user: { id: uid, name: NAME760[uid], photo_at: null, member_type: 'worker' } })
  const mkAtt = (id, jid, uid, inMin, outMin) =>
    rest('attendance', 'POST', {
      id, company_id: C1, job_id: jid, user_id: uid, work_date: today, clock_in: new Date(Date.now() - inMin * 60e3).toISOString(), clock_out: outMin == null ? null : new Date(Date.now() - outMin * 60e3).toISOString(), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[jid],
    })
  const kh = new Date(Date.now() + 9 * 3600e3).getUTCHours() * 60 + new Date(Date.now() + 9 * 3600e3).getUTCMinutes()
  const back = Math.max(2, Math.min(120, kh - 1))
  await mkAtt(T1, JT, U1, Math.ceil(back / 2), null) // 근무 중
  await mkAtt(T2, JT, U2, back, 1) // 퇴근 → JT: 근무 중 1 · 미출근 1 (U3)
  await mkAtt(T4, JZ, U4, back, 1) // JZ: 퇴근만 → 근무 중 0

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }, { name: 'hw_company', value: C1, url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim()
  const card = (p, jid) => p.locator(`#today-${jid}`)
  try {
    const p = await mk()
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const c = card(p, JT)
    await c.waitFor({ timeout: 15000 })
    // 1. 글자 그대로 + 두 칸 모두 누름
    const line = norm(await c.locator('.font-bold.text-emerald-600').first().innerText())
    ok('1. 숫자 글자 그대로 (근무 중 1명 미출근 1명)', /^근무 중 1명\s*미출근 1명$/.test(line), line)
    const w = c.locator('[data-home-count=working]'), a = c.locator('[data-home-count=absent]')
    ok('1. 근무 중 칸 누름 (role=link)', (await w.count()) === 1 && (await w.getAttribute('role')) === 'link' && (await w.getAttribute('tabindex')) === '0')
    ok('1. 미출근 칸 누름', (await a.count()) === 1 && (await a.getAttribute('aria-label')) === '미출근 1명만 보기', await a.getAttribute('aria-label').catch(() => null))
    ok('1. 0명 흐림 없음', (await c.locator('[data-home-count-zero]').count()) === 0)
    const deco = await w.evaluate((e) => { const s = getComputedStyle(e); return `${s.textDecorationLine}|${s.textDecorationStyle}|${s.transitionDuration}` })
    ok('1. 점선 밑줄 + 전환 0.15초', /underline\|dotted\|0\.15s/.test(deco), deco)
    const numDeco = await w.locator('[data-value]').evaluate((e) => `${getComputedStyle(e).textDecorationLine}|${getComputedStyle(e).textDecorationStyle}`).catch(() => '?')
    ok('1. 가운데 숫자에도 점선 밑줄 (끊기지 않게)', /underline\|dotted/.test(numDeco), numDeco)
    const box = await c.evaluate((e) => ({ sw: e.scrollWidth, cw: e.clientWidth, doc: document.documentElement.scrollWidth }))
    ok('1. 360px 옆으로 넘침 없음', box.sw <= box.cw + 1 && box.doc <= 360, JSON.stringify(box))
    const cardHref = await c.locator('a').first().getAttribute('href')
    ok('1. 카드 링크는 예전 그대로 (출퇴근 탭 전체)', cardHref === `/admin/jobs/${JT}?tab=att&date=${today}`, cardHref)
    if (SHOTS) {
      await c.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(400)
      await c.screenshot({ path: `${SHOTS}/760-card.png` }).catch(() => {})
    }

    // 2. 미출근 누르면 출퇴근 탭 그 사람만
    await a.click()
    const landed = await until760(async () => p.url().includes('st=absent') && p.url().includes('tab=att') && (await p.locator('#att-stats').count()) > 0)
    ok('2. 미출근 → 출퇴근 탭 (st=absent · 오늘 날짜)', !!landed && p.url().includes(`date=${today}`) && p.url().includes(`/admin/jobs/${JT}`), p.url())
    await p.waitForTimeout(900)
    ok('2. 거름 켜짐 (data-att-stat-on=absent)', (await p.locator('[data-att-stat-on=absent]').count()) > 0)
    const v3 = await p.locator(`#att-${U3}`).isVisible().catch(() => false)
    const v1 = await p.locator(`#att-${U1}`).isVisible().catch(() => false)
    ok('2. 미출근한 사람만 보임', v3 && !v1, `U3 ${v3} U1 ${v1}`)
    const top = await p.locator('#att-stats').evaluate((e) => e.getBoundingClientRect().top)
    ok('2. 이날 현황 칸이 화면 안으로', top >= 0 && top < 420, top)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/760-land.png` }).catch(() => {})

    // 3. 근무 중 누르면 근무 중만
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await card(p, JT).locator('[data-home-count=working]').click()
    const l2 = await until760(async () => p.url().includes('st=working') && (await p.locator('[data-att-stat-on=working]').count()) > 0)
    ok('3. 근무 중 → 출퇴근 탭 근무 중만', !!l2, p.url())
    await p.waitForTimeout(600)
    const w1 = await p.locator(`#att-${U1}`).isVisible().catch(() => false)
    const w2 = await p.locator(`#att-${U2}`).isVisible().catch(() => false)
    ok('3. 근무 중인 사람만 보임', w1 && !w2, `U1 ${w1} U2 ${w2}`)

    // 4. 카드 다른 곳(제목)은 예전처럼 출퇴근 탭 전체 (거름 없음)
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await card(p, JT).locator('p.font-bold').first().click()
    const l3 = await until760(async () => p.url().includes('tab=att') && !p.url().includes('st=') && (await p.locator('#att-stats').count()) > 0)
    ok('4. 제목 누르면 예전처럼 전체 (st 없음)', !!l3, p.url())

    // 5. 키보드 Enter로도 열림
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await card(p, JT).locator('[data-home-count=absent]').focus()
    await p.keyboard.press('Enter')
    const l4 = await until760(async () => p.url().includes('st=absent'))
    ok('5. Enter로 열림', !!l4, p.url())

    // 6. 근무 중 0명 → 흐리게 · 누르지 않음
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const z = card(p, JZ)
    await z.waitFor({ timeout: 15000 })
    const zt = norm(await z.locator('.font-bold.text-emerald-600').first().innerText())
    ok('6. 글자 그대로 (근무 중 0명)', /^근무 중 0명$/.test(zt), zt)
    const zop = await z.locator('[data-home-count-zero=working]').evaluate((e) => getComputedStyle(e).opacity).catch(() => null)
    ok('6. 근무 중 0 흐리게 (0.45)', zop === '0.45', zop)
    ok('6. 0명은 누르지 않음', (await z.locator('[data-home-count]').count()) === 0 && (await z.locator('[data-home-count-zero=working]').getAttribute('role')) === null)
    // 7. 시작 전 카드: 시작 시각 줄 그대로 · 숫자 칸 없음
    const bc = card(p, JB)
    if (await bc.count()) {
      ok('7. 시작 전 카드 그대로 (시작 시각)', (await bc.locator('[data-today-before]').count()) > 0)
      ok('7. 시작 전 카드엔 숫자 칸 없음', (await bc.locator('[data-home-count], [data-home-count-zero]').count()) === 0)
    } else ok('7. 시작 전 카드 (홈에 안 나옴 — 건너뜀)', true)
    if (SHOTS) await z.screenshot({ path: `${SHOTS}/760-zero.png` }).catch(() => {})
    await p.context().close()

    // 8. 움직임 줄이기: 전환 없음
    const q = await mk({ reducedMotion: 'reduce' })
    await q.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const rm = await card(q, JT).locator('[data-home-count=working]').evaluate((e) => { const s = getComputedStyle(e); return `${s.transitionProperty}|${s.transitionDuration}` }).catch(() => 'none')
    ok('8. 움직임 줄이기면 전환 없음', /^none\|/.test(rm) || /0\.00001s|1e-05s|0s/.test(rm.split('|')[1] || ''), rm)
    await q.context().close()

    // 9. 회사 간 자료 분리: 다른 회사 관리자
    {
      const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
      await ctx.addCookies([{ name: 'alba_session', value: cookie(K), url: D }, { name: 'alba_roster', value: roster(K), url: D }, { name: 'hw_company', value: C2, url: D }])
      const o = await ctx.newPage()
      const r = await o.goto(`${D}/admin/jobs/${JT}?tab=att&date=${today}&st=absent#att-stats`, { waitUntil: 'networkidle' }).catch(() => null)
      const html = await o.content()
      // 대조: 자기 회사 홈은 열림
      ok('9. (대조) 다른 회사 관리자 주소 열림', !!r, r && r.status())
      ok('9. 다른 회사 관리자: ?st= 화면에서 이름 안 보임', !html.includes(NAME760[U3]) && !html.includes(NAME760[U1]) && (await o.locator('[data-att-stat-on]').count()) === 0, r && r.status())
      await o.goto(`${D}/admin`, { waitUntil: 'networkidle' }).catch(() => null)
      const home2 = await o.content()
      ok('9. (대조) 다른 회사 홈은 자기 회사 화면', home2.includes('둘째760'), o.url())
      ok('9. 다른 회사 홈: 이 회사 공고 카드·숫자 칸 없음', (await o.locator(`#today-${JT}`).count()) === 0 && !home2.includes(TITLE[JT]) && (await o.locator('[data-home-count]').count()) === 0)
      // 남의 회사 쿠키를 붙여도 안 보임
      await ctx.addCookies([{ name: 'hw_company', value: C1, url: D }])
      await o.goto(`${D}/admin`, { waitUntil: 'networkidle' }).catch(() => null)
      ok('9. 회사 쿠키를 바꿔 붙여도 카드 없음', (await o.locator(`#today-${JT}`).count()) === 0 && !(await o.content()).includes(TITLE[JT]))
      await ctx.close()
    }
    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    await cleanup()
    const left = ((await rest('attendance')) || []).filter((x) => [U1, U2, U3, U4].includes(x.user_id)).length + ((await rest(`jobs?id=eq.${JT}`)) || []).length + ((await rest(`companies?id=eq.${C2}`)) || []).length + ((await rest(`users?id=eq.${K}`)) || []).length
    console.log(left === 0 ? 'cleanup ok' : `cleanup left ${left}`)
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1) })
