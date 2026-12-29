// 묶음 672 (✏️ 정기 개선 2026-12-29 15:35 KST)
// ① 기능(근무자 휴대폰) · '지난 근무' 오늘 근무 중 카드: '끝나면 계산돼요'(맨 위 합계 칸 '오늘 근무는 끝나면 더해져요'와 같은 말) 대신 'n시간 n분째'
//   · 첫날 근무 중(오른쪽 칸) · 여러 날 근무 중 오늘 몫(초록 줄) 둘 다 · 시작 시각은 담당자가 고친 시각이 있으면 그 시각
//   · 가짜 시계로 31분 앞당기면 숫자가 바뀜 + 0.25초 톡 · 움직임 줄이기면 톡 없음 · 종료 시각 지난 '근무 종료 전' 문구는 예전 그대로
//   · 맨 위 합계 칸 '오늘 근무는 끝나면 더해져요'는 그대로 · 360px 옆으로 안 밀림
// ② 회사별·사람별 자료 분리 점검 50: 다른 근무자의 '지난 근무'에는 남의 근무 중 시간이 안 보임 · 다른 회사 관리자 쿠키로 열어도 근무자 화면엔 자기 기록만
// 가짜 DB 자료만 씀 (실제 DB 안 건드림 · 전화번호 없는 사람) · 끝나면 만든 자료 지움
// node scripts/qa/batch672.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const RUN = Math.floor(Math.random() * 0xffff)
const id = (p, n) => `${p}-0000-4000-8000-${(0x672000000000 + RUN * 0x100 + n).toString(16).padStart(12, '0')}`
const PS = [1, 2, 3, 4].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P4] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['첫날가672', '여러날나672', '종료전다672', '남이라672'][i]]))
const [J1, J2, J3] = [1, 2, 3].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  // 시작 시각 계산이 하루를 넘지 않게: 새벽 1시 30분 ~ 밤 10시 30분 사이에만
  for (;;) { const m = kmin(); if (m >= 90 && m <= 1350) break; await wait(20e3) }
  const T = kday(0), D1 = kday(-1)
  const now = kmin()
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], jobs = [], atts = []
  for (const uid of PS)
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: null, emergency_phone: null, nickname: null, photo_at: null, bank_account_enc: null, careers: [], is_super: false, created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 10, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300, day_times: null, event_name: null, address: null }
  const full = {}
  const mkJob = async (jid, title, start, end, st, et) => {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C1, company: { company_name: c1.company_name }, title, status: 'open', start_date: start, end_date: end, start_time: `${st}:00`, end_time: `${et}:00`, contract_method: 'paper' })
    jobs.push(jid)
    full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
  }
  let an = 0
  const mkApp = async (uid, jid) => {
    const aid = id('ffffffff', ++an)
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[jid], user: { id: uid, name: NAME[uid], phone: null, photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } })
    apps.push(aid)
  }
  let tn = 0
  const mkAtt = async (uid, jid, date, inAt, outAt, adjIn = null) => {
    const aid = id('dddddddd', ++tn)
    atts.push(aid)
    await rest('attendance', 'POST', {
      id: aid, company_id: C1, job_id: jid, user_id: uid, work_date: date, clock_in: inAt, clock_out: outAt, adj_in: adjIn, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[jid],
    })
  }
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  // J1: 오늘 하루 (지금 1시간 남짓 전 시작 · 종료는 3시간 뒤) — P1 첫날 근무 중 · 시작 1시간 25분 전, 담당자가 1시간 10분 전으로 고침
  await mkJob(J1, '근무시간672 하루', T, T, hm(now - 90), hm(Math.min(1439, now + 180)))
  await mkApp(P1, J1)
  await mkAtt(P1, J1, T, ago(85), null, ago(70))
  // J2: 어제~오늘 (어제 기록 끝남 · 오늘 40분 전 시작) — P2 여러 날 근무 중
  await mkJob(J2, '근무시간672 이틀', D1, T, hm(now - 60), hm(Math.min(1439, now + 180)))
  await mkApp(P2, J2)
  await mkAtt(P2, J2, D1, kst(D1, hm(now - 60)), kst(D1, hm(Math.min(1439, now + 120))))
  await mkAtt(P2, J2, T, ago(40), null)
  // J3: 오늘 (종료 시각이 이미 지남) — P3 '근무 종료 전' (예전 문구 그대로여야 함)
  await mkJob(J3, '근무시간672 지남', T, T, hm(now - 80), hm(now - 20))
  await mkApp(P3, J3)
  await mkAtt(P3, J3, T, ago(75), null)

  const b = await chromium.launch()
  const errs = []
  const hyd = []
  const mk = async (uid, { company, reduce = false, clock = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    if (clock) await p.clock.install({ time: Date.now() })
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    p.on('console', (m) => { if (m.type() === 'error' && /hydrat/i.test(m.text())) hyd.push(m.text().slice(0, 160)) })
    return { p, ctx }
  }
  const shot = async (p, name, loc, pad = 16) => {
    if (!SHOTS) return
    try {
      if (loc) await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(450)
      const bx = loc ? await loc.boundingBox() : null
      await p.screenshot({ path: path.join(SHOTS, `${name}.png`), ...(bx ? { clip: { x: 0, y: Math.max(0, bx.y - pad), width: 360, height: Math.min(740, bx.height + pad * 2) } } : {}) })
    } catch {}
  }
  const cardOf = (p, jid) => p.locator(`[data-history-job="${jid}"]`)

  try {
    // ══ ① 첫날 근무 중: 오른쪽 칸 '오늘 근무 중' + 'n시간 n분째' (고친 시작 시각 기준) ══
    {
      const { p } = await mk(P1, { clock: true })
      await p.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
      const card = cardOf(p, J1)
      await card.waitFor({ timeout: 15000 }).catch(() => {})
      const sub = card.locator('[data-live-sub]')
      const t0 = one(await sub.textContent().catch(() => ''))
      ok("첫날 근무 중: '끝나면 계산돼요' 대신 '1시간 10분째' (담당자가 고친 시작 시각 기준)", /^1시간 1[01]분째$/.test(t0), t0)
      ok("오른쪽 큰 글씨 '오늘 근무 중'은 그대로", /오늘 근무 중/.test(one(await card.locator('[data-live-shift]').first().textContent().catch(() => ''))))
      ok("카드 안에 '끝나면 계산돼요'는 이제 없음 (같은 말 두 번 안 함)", !/끝나면 계산돼요/.test(one(await card.textContent().catch(() => ''))))
      const top = one(await p.locator('main').textContent().catch(() => ''))
      ok("맨 위 합계 칸 '오늘 근무는 끝나면 더해져요'는 그대로", /오늘 근무는 끝나면 더해져요/.test(top))
      ok('처음 나타날 때 0.25초 톡', /pop 0\.25s/.test(await anim(card.locator('[data-live-for]'))), await anim(card.locator('[data-live-for]')))
      ok('360px 옆으로 안 밀림', await noSide(p))
      await shot(p, 'h672-first', card)
      // 31분 앞당기면 숫자가 바뀜 (30초마다 다시 셈)
      await p.clock.fastForward(31 * 60e3)
      await p.waitForTimeout(600)
      const t1 = one(await sub.textContent().catch(() => ''))
      ok("31분 뒤: '1시간 41분째' 쯤으로 바뀜", /^1시간 4[12]분째$/.test(t1), t1)
      ok('바뀐 숫자도 0.25초 톡', /pop 0\.25s/.test(await anim(card.locator('[data-live-for]'))))
      // 다른 근무자(P4)는 P1의 근무 중 시간·공고를 못 봄 (사람별 자료 분리)
      const { p: q } = await mk(P4)
      await q.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
      const qt = one(await q.locator('main').textContent().catch(() => ''))
      ok('분리 점검 50: 다른 근무자 지난 근무엔 남의 공고·근무 중 시간이 없음', !qt.includes('근무시간672') && (await q.locator('[data-live-for]').count()) === 0)
      // 다른 회사 쿠키(hw_company)를 억지로 붙여도 근무자 화면은 자기 기록만
      const { p: r } = await mk(P4, { company: C1 })
      await r.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
      ok('분리 점검 50: 회사 쿠키를 붙여도 근무자 지난 근무엔 자기 기록만', !one(await r.locator('main').textContent().catch(() => '')).includes('근무시간672'))
    }
    // ══ 움직임 줄이기: 톡 없음 · 글자는 그대로 ══
    {
      const { p } = await mk(P1, { reduce: true })
      await p.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
      const lf = cardOf(p, J1).locator('[data-live-for]')
      await lf.waitFor({ timeout: 15000 }).catch(() => {})
      const a = await anim(lf)
      ok('움직임 줄이기: 톡 없음', /^none /.test(a) || /1e-05s|0s/.test(a), a)
      ok('움직임 줄이기: 글자는 그대로', /분째$/.test(one(await lf.textContent().catch(() => ''))))
    }
    // ══ 여러 날 근무 중: 초록 줄 '오늘 근무 중 · 40분째' ══
    {
      const { p } = await mk(P2)
      await p.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
      const card = cardOf(p, J2)
      await card.waitFor({ timeout: 15000 }).catch(() => {})
      const line = one(await card.locator('p[data-live-shift]').textContent().catch(() => ''))
      ok("여러 날 근무 중: '오늘 근무 중 · 40분째'", /^오늘 근무 중 · 4[01]분째$/.test(line), line)
      ok('여러 날: 어제 몫 금액은 그대로 보임 (1일)', /1일/.test(one(await card.textContent().catch(() => ''))))
      ok('360px 옆으로 안 밀림 (여러 날)', await noSide(p))
      await shot(p, 'h672-multi', card)
    }
    // ══ 종료 시각 지남: 예전 문구 그대로 (타이머 없음) ══
    {
      const { p } = await mk(P3)
      await p.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
      const card = cardOf(p, J3)
      await card.waitFor({ timeout: 15000 }).catch(() => {})
      const t = one(await card.textContent().catch(() => ''))
      ok("종료 시각 지남: '근무 종료 전 · 종료를 눌러야 계산돼요' 그대로", /근무 종료 전/.test(t) && /종료를 눌러야 계산돼요/.test(t))
      ok('종료 시각 지남: 시간 세기 없음', (await card.locator('[data-live-for]').count()) === 0)
    }
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 2).join(' | '))
    ok('하이드레이션 오류 없음', hyd.length === 0, hyd.slice(0, 1).join(' | '))
  } finally {
    await b.close().catch(() => {})
    for (const y of atts) await rest(`attendance?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of apps) await rest(`applications?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const u of PS) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
