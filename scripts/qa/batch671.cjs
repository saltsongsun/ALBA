// 묶음 671 (✏️ 정기 개선 2026-12-29 14:35 KST)
// ① 기능(근무자 휴대폰 사용성) · '내 근무' 오늘 근무 카드에 '시작까지 1시간 20분' 칩 (아직 시작 안 한 오늘 근무가 3시간 안에 시작하면)
//   · 15분 안이면 주황 + 작은 점(퍼지는 고리) · 시작 시각이 되면 사라짐 · 30초마다 다시 셈 (가짜 시계로 70분·81분 앞당겨 확인)
//   · 3시간보다 많이 남음 / 이미 근무 시작 / 시작 시각 지남 → 없음 · 나타날 때 0.25초 톡 · 움직임 줄이기면 톡·고리 없음 · 360px 옆으로 안 밀림
// ② 회사별 자료 분리 점검 49 (최근 기능을 억지로 부르기)
//   · '근무 시간 한 번에 고치기'(saveTimeSheet): 다른 회사 대표가 자기 공고 표에 우리 회사 기록 id를 끼워 보내도 우리 기록은 그대로 (자기 기록만 바뀜)
//     같은 관리자가 다른 탭에서 회사를 바꾼 뒤 저장 → '공고를 찾을 수 없습니다.' · 그대로 / 다시 우리 회사로 → 저장됨 (대조)
//     다른 회사 대표가 우리 공고 표 주소를 열면 이름이 안 보임
//   · '✓ 받았어요'(ackPaid): 그 공고 기록 없는 근무자 · 다른 회사가 보낸 지급 알림 → 안 남음 / 본인·그 회사 알림 → 한 번만 (대조)
//   · 서명 한 사람 알림(remindSignOne): 다른 회사 대표 · 다른 회사를 보는 중인 관리자 → 안 감 / 우리 회사 관리자 → 감 (대조)
// 가짜 DB 자료만 씀 (실제 DB 안 건드림 · 전화번호 없는 사람) · 끝나면 만든 자료 지움
// node scripts/qa/batch671.cjs <default 앱> <default 가짜> <shots>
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
// 실행마다 다른 id (서명 알림 10분 제한이 앞 실행에 걸리지 않게)
const RUN = Math.floor(Math.random() * 0xffff)
const id = (p, n) => `${p}-0000-4000-8000-${(0x671000000000 + RUN * 0x100 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4, 5, 6, 7].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P4, P5, P6, P7] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['받음가671', '기록없나671', '남의알림다671', '시작라671', '곧시작마671', '먼시작바671', '지남사671'][i]]))
const [J1, JX, S1, S2, S3, S4] = [1, 2, 3, 4, 5, 6].map((n) => id('cccccccc', n))
const [A1, AP, AX] = [1, 2, 3].map((n) => id('dddddddd', n))
const DOC = id('eeeeeeee', 99)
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
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (화면에 버튼이 없는 대상으로 억지로 보내 보기)
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status }
    },
    { id: idOf(file, name), args },
  )
const PAID = '💸 급여 지급', ACK = '💸 급여 받음', SIGN = '✍️ 서류 서명 요청'
const thread = async (u) => (await rest(`messages?thread_user_id=eq.${u}`)) ?? []
const acks = async (u) => (await thread(u)).filter((m) => String(m.body).startsWith(ACK))
const signs = async (u) => (await thread(u)).filter((m) => String(m.body).startsWith(`${SIGN}\n`))
const att = async (x) => ((await rest(`attendance?id=eq.${x}`)) ?? [])[0] ?? {}

;(async () => {
  // 자정 바로 앞뒤는 '오늘·어제'가 바뀔 수 있어 잠깐 기다림
  for (;;) { const m = kmin(); if (m >= 3 && m <= 1436) break; await wait(20e3) }
  const T = kday(0), D1 = kday(-1), D2 = kday(-2)
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const [doc0] = ((await rest(`signed_docs?job_id=eq.${J}`)) ?? []).filter((d) => d.status === 'pending')
  const apps = [], jobs = [], msgIds = []

  // ── 준비: 보통 관리자 N (C1·C2) · 다른 회사 대표 O (C3만) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째671', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사671', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자671', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표671', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const uid of PS)
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: null, emergency_phone: null, nickname: null, photo_at: null, bank_account_enc: null, careers: [], is_super: false, created_at: '2026-09-01T00:00:00Z' })

  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 10, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300, day_times: null, event_name: null, address: null }
  const full = {}
  const mkJob = async (jid, title, cid, start, end, st, et, status = 'closed') => {
    const job = { ...jb, ...pay, id: jid, company_id: cid, company: { company_name: cid === C1 ? c1.company_name : '남의회사671' }, title, created_by: cid === C1 ? N : O, status, start_date: start, end_date: end, start_time: `${st}:00`, end_time: `${et}:00`, contract_method: 'app' }
    await rest('jobs', 'POST', job)
    jobs.push(jid)
    full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
  }
  let an = 0
  const mkApp = async (uid, jid) => {
    const aid = id('ffffffff', ++an)
    await rest('applications', 'POST', { id: aid, company_id: full[jid].company_id, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[jid], user: { id: uid, name: NAME[uid], phone: null, photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } })
    apps.push(aid)
    return aid
  }
  const mkAtt = async (aid, uid, jid, date, inT, outT, paid) =>
    rest('attendance', 'POST', {
      id: aid, company_id: full[jid].company_id, job_id: jid, user_id: uid, work_date: date, clock_in: kst(date, inT), clock_out: outT ? kst(date, outT) : null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid, paid_at: paid ? at : null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[jid],
    })

  // 점검용 공고: J1 (C1 · 그제~어제) · JX (C3 · 어제)
  await mkJob(J1, '분리점검671', C1, D2, D1, '10:00', '18:00')
  await mkJob(JX, '남의회사 행사671', C3, D1, D1, '10:00', '18:00')
  for (const u of [P1, P2]) await mkApp(u, J1)
  await mkApp(P3, JX)
  await mkAtt(A1, P2, J1, D1, '10:00', '18:00', false) // 우리 회사(C1) 기록 · 지급 전
  await mkAtt(AP, P1, J1, D2, '10:00', '18:00', true) // 받았어요 대조용 (지급 끝남)
  await mkAtt(AX, P3, JX, D1, '10:00', '18:00', false) // 남의 회사(C3) 기록
  // 지급 알림: P1 ← C1 (진짜) · P3 ← C3 (다른 회사 알림 · P3는 J1 지급 기록도 있음)
  const msg = async (n, u, co, jid, body) => { const mid = 6710000 + n; msgIds.push(mid); await rest('messages', 'POST', { id: mid, thread_user_id: u, sender_id: co === C1 ? N : O, from_admin: true, company_id: co, job_id: jid, job: { id: jid, title: full[jid].title }, body, read_at: null, created_at: new Date(Date.now() - 3600e3).toISOString() }) }
  await msg(1, P1, C1, J1, `${PAID}\n분리점검671 급여를 보냈어요.`)
  await msg(2, P3, C3, JX, `${PAID}\n남의회사 행사671 급여를 보냈어요.`) // 다른 회사(C3)가 자기 공고로 보낸 지급 알림
  // 서명 대기 서류: P1 · J1 (C1)
  if (doc0) await rest('signed_docs', 'POST', { ...doc0, id: DOC, user_id: P1, job_id: J1, company_id: C1, status: 'pending', signed_at: null, created_at: at })

  // 시작까지 칩용 오늘 공고 (지금 시각 기준)
  const now = kmin()
  const plan = {
    s1: now + 80 <= 1437 ? now + 80 : null, // 1시간 20분 뒤
    s2: now + 10 <= 1437 ? now + 10 : null, // 10분 뒤 (곧)
    s3: now + 300 <= 1437 ? now + 300 : null, // 5시간 뒤 (칩 없음)
    s4: now >= 40 ? now - 30 : null, // 30분 전 시작 (칩 없음)
  }
  const endOf = (m) => hm(Math.min(1439, m + 120))
  const sApp = {}
  for (const [k, jid, u] of [['s1', S1, P4], ['s2', S2, P5], ['s3', S3, P6], ['s4', S4, P7]]) {
    if (plan[k] == null) continue
    await mkJob(jid, `시작칩671 ${k}`, C1, T, T, hm(plan[k]), endOf(plan[k]), 'open')
    sApp[k] = await mkApp(u, jid)
  }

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

  try {
    // ══ ① 시작까지 칩 ══
    if (sApp.s1) {
      const { p } = await mk(P4)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const card = p.locator(`#today-${sApp.s1}`)
      await card.waitFor({ timeout: 15000 }).catch(() => {})
      const chip = card.locator('[data-start-in-chip]')
      await chip.waitFor({ timeout: 5000 }).catch(() => {})
      ok("1시간 20분 뒤 시작: '시작까지 1시간 20분' 칩", /^시작까지 ?1시간 (19|20)분$/.test(one(await chip.textContent().catch(() => ''))), one(await chip.textContent().catch(() => '')))
      ok('칩은 brand 색 (곧 아님)', (await card.locator('[data-start-in]').getAttribute('data-start-in').catch(() => '?')) === '' && /brand/.test((await chip.getAttribute('class')) ?? ''))
      ok('시계 아이콘 · 점 없음', (await chip.locator('svg').count()) === 1 && (await chip.locator('[data-start-in-dot]').count()) === 0)
      ok('나타날 때 0.25초 톡', /^pop 0\.25s/.test(await anim(chip)), await anim(chip))
      ok('시간 줄은 그대로 (시작 ~ 종료)', one(await card.textContent()).includes(`${hm(plan.s1)} ~ ${endOf(plan.s1)}`))
      ok('칩 한 줄 (360px)', await chip.evaluate((e) => e.getBoundingClientRect().height <= 30).catch(() => false))
      ok('360px 옆으로 안 밀림', await noSide(p))
      await shot(p, 'c671-startin', card, 8)
      // 근무를 시작하면 칩 없음
      await rest('attendance', 'POST', { id: id('dddddddd', 9), company_id: C1, job_id: S1, user_id: P4, work_date: T, clock_in: new Date(Date.now() - 60e3).toISOString(), clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app', confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[S1] })
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      await card.waitFor({ timeout: 15000 }).catch(() => {})
      ok('근무를 시작하면 칩 없음', (await card.count()) === 1 && (await card.locator('[data-start-in]').count()) === 0)
      await rest(`attendance?id=eq.${id('dddddddd', 9)}`, 'DELETE')
      // 가짜 시계로 시간 흐름: 70분 뒤 → 주황 '곧' · 81분 뒤 → 사라짐
      const { p: pc } = await mk(P4, { clock: true })
      await pc.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const cc = pc.locator(`#today-${sApp.s1} [data-start-in-chip]`)
      await cc.waitFor({ timeout: 8000 }).catch(() => {})
      ok('가짜 시계: 처음엔 1시간대', /1시간/.test(one(await cc.textContent().catch(() => ''))))
      await pc.clock.fastForward(70 * 60e3)
      await pc.waitForTimeout(300)
      const soonWrap = pc.locator(`#today-${sApp.s1} [data-start-in]`)
      ok("70분 뒤: 주황 '곧' · '시작까지 10분' 안팎", (await soonWrap.getAttribute('data-start-in').catch(() => '?')) === 'soon' && /^시작까지 ?(9|10|11)분$/.test(one(await cc.textContent().catch(() => ''))), one(await cc.textContent().catch(() => '')))
      ok('곧: 퍼지는 고리 점 · 다시 톡 0.25초', (await cc.locator('[data-start-in-dot] .animate-ping').count()) === 1 && /^pop 0\.25s/.test(await anim(cc)))
      await pc.clock.fastForward(11.5 * 60e3)
      await pc.waitForTimeout(300)
      ok('시작 시각이 지나면 칩 사라짐', (await pc.locator(`#today-${sApp.s1} [data-start-in]`).count()) === 0)
    } else ok('(밤 늦게라 1시간 20분 뒤 공고는 건너뜀)', true)

    if (sApp.s2) {
      const { p } = await mk(P5)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const card = p.locator(`#today-${sApp.s2}`)
      await card.waitFor({ timeout: 15000 }).catch(() => {})
      const chip = card.locator('[data-start-in-chip]')
      await chip.waitFor({ timeout: 5000 }).catch(() => {})
      ok("10분 뒤 시작: 주황 '시작까지 10분'", (await card.locator('[data-start-in]').getAttribute('data-start-in').catch(() => '?')) === 'soon' && /^시작까지 ?(9|10)분$/.test(one(await chip.textContent().catch(() => ''))), one(await chip.textContent().catch(() => '')))
      ok('주황 색 · 작은 점', /amber/.test((await chip.getAttribute('class')) ?? '') && (await chip.locator('[data-start-in-dot]').count()) === 1)
      await shot(p, 'c671-soon', card, 8)
      const { p: r } = await mk(P5, { reduce: true })
      await r.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const rc = r.locator(`#today-${sApp.s2} [data-start-in-chip]`)
      await rc.waitFor({ timeout: 8000 }).catch(() => {})
      ok('움직임 줄이기: 칩은 보이고 톡 없음', (await rc.count()) === 1 && /^none/.test(await anim(rc)), await anim(rc))
      ok('움직임 줄이기: 고리 숨김', await rc.locator('.animate-ping').evaluate((e) => getComputedStyle(e).display === 'none').catch(() => false))
    } else ok('(밤 늦게라 10분 뒤 공고는 건너뜀)', true)

    if (sApp.s3) {
      const { p } = await mk(P6)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      await p.locator(`#today-${sApp.s3}`).waitFor({ timeout: 15000 }).catch(() => {})
      ok('5시간 뒤 시작: 칩 없음 (3시간보다 많이 남음)', (await p.locator(`#today-${sApp.s3}`).count()) === 1 && (await p.locator('[data-start-in]').count()) === 0)
    } else ok('(밤 늦게라 5시간 뒤 공고는 건너뜀)', true)
    if (sApp.s4) {
      const { p } = await mk(P7)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      await p.locator(`#today-${sApp.s4}`).waitFor({ timeout: 15000 }).catch(() => {})
      ok('시작 시각 지남(기록 없음): 칩 없음', (await p.locator(`#today-${sApp.s4}`).count()) === 1 && (await p.locator('[data-start-in]').count()) === 0)
    } else ok('(새벽이라 시작 지난 공고는 건너뜀)', true)

    // ══ ② 회사별 자료 분리 점검 49 ══
    // (가) 근무 시간 한 번에 고치기 — 다른 회사 대표가 자기 표에 우리 기록 id를 끼워 보냄
    {
      const { p } = await mk(O, { company: C3 })
      await p.goto(`${D}/admin/jobs/${J1}?tab=att&view=sheet&date=${D1}`, { waitUntil: 'networkidle' })
      const html = await p.content()
      ok('남의 대표: 우리 공고 표 주소 → 이름 안 보임', !html.includes(NAME[P2]) && !html.includes(NAME[P1]))
      await p.goto(`${D}/admin/jobs/${JX}?tab=att&view=sheet&date=${D1}`, { waitUntil: 'networkidle' })
      await p.locator('[data-ts]').waitFor({ timeout: 15000 }).catch(() => {})
      const inp = p.locator(`[data-ts-row="${AX}"] [data-ts-in]`)
      await inp.fill('09:00')
      await inp.press('Tab')
      await p.locator('[data-ts-bar]').waitFor({ timeout: 5000 }).catch(() => {})
      await p.locator('[data-ts-bar] input[name="rows"]').evaluate((e, v) => { e.value = v }, JSON.stringify([{ id: AX, in: '09:00' }, { id: A1, in: '06:00', out: '23:00' }]))
      await p.locator('[data-ts-bar] button[type="submit"]').click()
      await p.locator('[data-ts-ok]').waitFor({ timeout: 10000 }).catch(() => {})
      await wait(500)
      const a1 = await att(A1), ax = await att(AX)
      ok('끼워 넣은 우리 회사 기록은 그대로', !a1.adj_in && !a1.adj_out && a1.clock_in === kst(D1, '10:00'))
      ok('대조: 남의 대표 자기 기록은 바뀜 (09:00)', ax.adj_in === kst(D1, '09:00'))
    }
    // (나) 같은 관리자가 다른 탭에서 회사를 바꾼 뒤 저장
    {
      const { p, ctx } = await mk(N, { company: C1 })
      await p.goto(`${D}/admin/jobs/${J1}?tab=att&view=sheet&date=${D1}`, { waitUntil: 'networkidle' })
      await p.locator('[data-ts]').waitFor({ timeout: 15000 }).catch(() => {})
      const inp = p.locator(`[data-ts-row="${A1}"] [data-ts-in]`)
      await inp.fill('09:30')
      await inp.press('Tab')
      await p.locator('[data-ts-bar]').waitFor({ timeout: 5000 }).catch(() => {})
      await ctx.addCookies([{ name: 'hw_company', value: C2, url: D }])
      await p.locator('[data-ts-bar] button[type="submit"]').click()
      await p.waitForFunction(() => /공고를 찾을 수 없습니다/.test(document.querySelector('[data-ts-bar]')?.textContent ?? ''), null, { timeout: 10000 }).catch(() => {})
      ok("회사를 바꾼 뒤 저장 → '공고를 찾을 수 없습니다.'", /공고를 찾을 수 없습니다/.test(one(await p.locator('[data-ts-bar]').textContent().catch(() => ''))))
      ok('우리 회사 기록 그대로', !(await att(A1)).adj_in)
      await ctx.addCookies([{ name: 'hw_company', value: C1, url: D }])
      await p.locator('[data-ts-bar] button[type="submit"]').click()
      await p.locator('[data-ts-ok]').waitFor({ timeout: 10000 }).catch(() => {})
      await wait(500)
      ok('대조: 우리 회사로 돌아와 저장 → 09:30', (await att(A1)).adj_in === kst(D1, '09:30'))
    }
    // (다) 받았어요 (ackPaid)
    {
      const { p: p2 } = await mk(P2)
      await p2.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
      await call(p2, 'worker', 'ackPaid', [J1])
      await wait(400)
      ok('받았어요: 그 공고 지급 기록 없는 근무자 → 안 남음', (await acks(P2)).length === 0)
      const { p: p3 } = await mk(P3)
      await p3.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
      await rest('attendance', 'POST', { ...(await att(AX)), id: id('dddddddd', 8), job_id: J1, company_id: C1, work_date: D2, paid: true, paid_at: at, adj_in: null, job: full[J1] })
      await call(p3, 'worker', 'ackPaid', [J1])
      await wait(400)
      ok('받았어요: 다른 회사가 보낸 지급 알림으로는 안 남음', (await acks(P3)).length === 0)
      await rest(`attendance?id=eq.${id('dddddddd', 8)}`, 'DELETE')
      const { p: p1 } = await mk(P1)
      await p1.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
      await call(p1, 'worker', 'ackPaid', [J1])
      await wait(400)
      await call(p1, 'worker', 'ackPaid', [J1])
      await wait(400)
      const a = await acks(P1)
      ok('대조: 본인·그 회사 알림 → 한 번만 남음', a.length === 1 && a[0].company_id === C1 && a[0].job_id === J1, String(a.length))
    }
    // (라) 서명 한 사람 알림 (remindSignOne)
    if (doc0) {
      const { p: po } = await mk(O, { company: C3 })
      await po.goto(`${D}/admin/jobs/${JX}?tab=att&date=${D1}`, { waitUntil: 'networkidle' })
      await call(po, 'admin', 'remindSignOne', [J1, P1, D1])
      const { p: pn, ctx: cn } = await mk(N, { company: C1 })
      await pn.goto(`${D}/admin/jobs/${J1}?tab=att&date=${D1}`, { waitUntil: 'networkidle' })
      await cn.addCookies([{ name: 'hw_company', value: C2, url: D }])
      await call(pn, 'admin', 'remindSignOne', [J1, P1, D1])
      await wait(400)
      ok('서명 알림: 다른 회사 대표 · 다른 회사를 보는 중 → 안 감', (await signs(P1)).length === 0)
      await cn.addCookies([{ name: 'hw_company', value: C1, url: D }])
      await call(pn, 'admin', 'remindSignOne', [J1, P1, D1])
      await wait(400)
      const s = await signs(P1)
      ok('대조: 우리 회사 관리자 → 감 (C1 · 그 공고)', s.length === 1 && s[0].company_id === C1, String(s.length))
    } else ok('(서명 서류 견본이 없어 서명 알림 점검은 건너뜀)', true)
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
    ok('하이드레이션 경고 없음', hyd.length === 0, hyd.slice(0, 2).join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message.slice(0, 300))
  } finally {
    await b.close()
    // ── 정리 ──
    for (const jid of jobs) for (const y of ((await rest(`attendance?job_id=eq.${jid}`)) ?? [])) await rest(`attendance?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of apps) await rest(`applications?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('messages')) ?? []).filter((m) => jobs.includes(m.job_id) || PS.includes(m.thread_user_id) || msgIds.includes(m.id))) await rest(`messages?id=eq.${y.id}`, 'DELETE').catch(() => {})
    await rest(`signed_docs?id=eq.${DOC}`, 'DELETE').catch(() => {})
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const u of [...PS, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const y of [C1, C2, C3]) for (const l of ((await rest(`audit_logs?company_id=eq.${y}`)) ?? []).filter((l) => [N, O].includes(l.actor_id) || PS.includes(l.target_id))) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE').catch(() => {})
    for (const y of [C2, C3]) await rest(`companies?id=eq.${y}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch671: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
