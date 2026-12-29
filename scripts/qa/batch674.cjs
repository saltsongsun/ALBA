// 묶음 674 (정기 개선 2026-12-29 17:35) — '행사 끝날 때까지' 공고의 근무 중 화면
//  ① 근무자 내 근무: 예정 종료가 지나면 노란 '지났어요' 상자 대신 '⏳ 예정 HH:MM 지남 · n 더 일하는 중' + '일한 시간은 기록대로 급여에 들어가요'
//     · 흐른 시간 0.25초 톡 (움직임 줄이기면 없음) · 예정 전엔 근무 막대 글 '예정 종료(HH:MM)까지' · 담당자 버튼 받으면 같은 상자에 기다림 줄
//     · 맨 위 안내 '⏰ 예정 종료(HH:MM)가 지났어요' · '행사가 끝났으면…' / 대조: 보통 공고는 예전 글 그대로
//  ② 관리자 근무 시간 막대 (홈 · 공고 화면): '예정 종료까지 …' · 지나면 '⏳ 예정 HH:MM 지남 · +n' (회색으로 안 바뀜) / 대조: 보통 공고 'HH:MM 끝' 회색
//  ③ 회사별 자료 분리: 다른 회사 대표 · 꾸민 회사 쿠키 → 우리 공고 안 보임
// 가짜 DB 자료만 씀 (실제 DB 안 건드림 · 새로 만든 사람은 전화번호 없음) · 끝나면 만든 자료 지움
// node scripts/qa/batch674.cjs <default 앱> <default 가짜> <shots>
// ✏️ 정기 개선 2026-12-29 17:35 (새 파일)
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const os = require('node:os')
const { execSync } = require('node:child_process')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const RUN = Math.floor(Math.random() * 0xffff)
const id = (p, n) => `${p}-0000-4000-8000-${(0x674000000000 + RUN * 0x100 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P5] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['열림가674', '보통나674', '전다674', '버튼마674'][i]]))
const [JP, JQ, JB, JS] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
const TITLE = { [JP]: '오늘 열림674', [JQ]: '오늘 보통674', [JB]: '오늘 열림 전674', [JS]: '오늘 버튼674' }
const OPEN = { label: '종료 시각', value: '행사 끝날 때까지' }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  const now = kmin()
  if (now < 320 || now > 1290) {
    console.log('SKIP  KST 05:20 전 · 21:30 뒤라 오늘 안에 예정 종료 지난/전 근무를 함께 못 만듦')
    console.log(`\nfails=0`)
    process.exit(0)
  }
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const T = kday(0)
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [], apps = [], atts = [], msgs = []

  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사674', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자674', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표674', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const uid of PS)
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: null, emergency_phone: null, nickname: null, photo_at: null, bank_account_enc: null, careers: [], is_super: false, created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, daily_wage: null, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300, day_times: null, manager_name: null, manager_phone: null, contract_method: 'paper' }
  const full = {}
  const mkJob = async (jid, o) => {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C1, company: { company_name: c1.company_name, verified: true }, title: TITLE[jid], created_by: N, status: 'open', start_date: T, end_date: T, round_unit: 1, conditions: [], ...o })
    jobs.push(jid)
    full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
  }
  // 예정 종료 1시간 지난 근무 (끝날 때까지 · 보통 · 버튼 받음) + 예정 종료 2시간 전 근무 (끝날 때까지)
  const past = { start_time: `${hm(now - 300)}:00`, end_time: `${hm(now - 60)}:00` }
  const END = hm(now - 60)
  const soon = { start_time: `${hm(now - 60)}:00`, end_time: `${hm(now + 120)}:00` }
  const END2 = hm(now + 120)
  await mkJob(JP, { ...past, conditions: [OPEN] })
  await mkJob(JQ, { ...past, round_unit: 30 })
  await mkJob(JB, { ...soon, conditions: [OPEN] })
  await mkJob(JS, { ...past, conditions: [OPEN] })
  let an = 0, tn = 0
  const mkLive = async (uid, jid, inMin) => {
    const aid = id('ffffffff', ++an)
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[jid], user: { id: uid, name: NAME[uid], phone: null, photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } })
    apps.push(aid)
    const tid = id('dddddddd', ++tn)
    atts.push(tid)
    await rest('attendance', 'POST', {
      id: tid, company_id: C1, job_id: jid, user_id: uid, work_date: T, clock_in: ago(inMin), clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[jid],
    })
  }
  await mkLive(P1, JP, 295)
  await mkLive(P2, JQ, 295)
  await mkLive(P3, JB, 55)
  await mkLive(P5, JS, 295)
  const MID = id('abababab', 1)
  await rest('messages', 'POST', { id: MID, thread_user_id: P5, sender_id: N, from_admin: true, job_id: JS, company_id: C1, body: `🏁 근무 종료 확인\n${TITLE[JS]} · 일이 끝났으면 근무 종료를 눌러 주세요`, read_at: null, created_at: ago(10) })
  msgs.push(MID)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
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
    // ══ ① 근무자 내 근무 화면 (근무 중 · 예정 종료 지남) ══
    {
      const p = await mk(P1)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const box = p.locator('[data-end-open-over]')
      await box.first().waitFor({ timeout: 8000 }).catch(() => {})
      const t = one(await box.first().textContent().catch(() => ''))
      ok(`끝날 때까지 공고 · 예정 종료 지남: '예정 ${END} 지남 · 1시간 … 더 일하는 중'`, (await box.count()) === 1 && t.includes(`예정 ${END} 지남`) && /1시간( \d+분)? 더 일하는 중/.test(t), t)
      ok("안내: '행사가 끝나면 근무 종료를 눌러 주세요' · '일한 시간은 기록대로 급여에 들어가요'", /행사가 끝나면 근무 종료를 눌러 주세요/.test(t) && /일한 시간은 기록대로 급여에 들어가요/.test(t), t)
      ok("예전 노란 상자('넘은 시간은 확인 뒤 급여에 들어가요')는 안 뜸", (await p.locator('[data-end-over]').count()) === 0 && !/넘은 시간은 확인 뒤/.test(one(await p.locator('main').textContent().catch(() => ''))))
      ok('흐른 시간 0.25초 톡', /pop 0\.25s/.test(await anim(p.locator('[data-end-open-more]').first())), await anim(p.locator('[data-end-open-more]').first()))
      ok('담당자 버튼 안 받았으면 기다림 줄 없음', (await box.locator('[data-out-asked]').count()) === 0)
      ok('360px 옆으로 안 밀림 (내 근무)', await noSide(p))
      await shot(p, 'e674-over', box.first(), 14)
      await p.context().close()
      const r = await mk(P1, { reduce: true })
      await r.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const ra = await anim(r.locator('[data-end-open-more]').first())
      ok('움직임 줄이기: 톡 없음', /^none /.test(ra), ra)
      await r.context().close()
    }
    {
      const p = await mk(P2)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      await p.locator('[data-end-over]').first().waitFor({ timeout: 8000 }).catch(() => {})
      const t = one(await p.locator('[data-end-over]').first().textContent().catch(() => ''))
      ok('대조 · 보통 공고: 예전 노란 상자 그대로 (넘은 시간은 확인 뒤 급여에 들어가요)', (await p.locator('[data-end-over]').count()) === 1 && /넘은 시간은 확인 뒤 급여에 들어가요/.test(t) && (await p.locator('[data-end-open-over]').count()) === 0, t)
      await p.context().close()
    }
    {
      const p = await mk(P3)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const lf = p.locator('[data-end-open-left]')
      await lf.first().waitFor({ timeout: 8000 }).catch(() => {})
      const line = one(await lf.first().evaluate((e) => e.parentElement?.textContent ?? '').catch(() => ''))
      ok(`예정 종료 전: 근무 막대 글 '예정 종료(${END2})까지 …'`, (await lf.count()) === 1 && line.includes(`예정 종료(${END2})까지`), line)
      ok('예정 종료 전엔 지남 상자 없음', (await p.locator('[data-end-open-over]').count()) === 0 && (await p.locator('[data-end-over]').count()) === 0)
      await p.context().close()
    }
    {
      const p = await mk(P5)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const box = p.locator('[data-end-open-over]')
      await box.first().waitFor({ timeout: 8000 }).catch(() => {})
      const asked = one(await box.locator('[data-out-asked]').first().textContent().catch(() => ''))
      ok("담당자가 근무 종료 버튼을 보냈으면 같은 상자 안에 '담당자가 근무 종료를 기다려요 · HH:MM'", /담당자가 근무 종료를 기다려요 · \d{2}:\d{2}/.test(asked), asked)
      await p.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
      const pr = p.locator('[data-clockout-prompt]')
      await pr.first().waitFor({ timeout: 8000 }).catch(() => {})
      const t = one(await pr.first().textContent().catch(() => ''))
      ok(`맨 위 안내: '⏰ 예정 종료(${END})가 지났어요' · '행사가 끝났으면 근무 종료를 눌러 주세요'`, (await p.locator('[data-clockout-end-open]').count()) === 1 && t.includes(`예정 종료(${END})가 지났어요`) && /행사가 끝났으면 근무 종료를 눌러 주세요/.test(t), t)
      ok('360px 옆으로 안 밀림 (맨 위 안내)', await noSide(p))
      await shot(p, 'p674-top', pr.first(), 12)
      await p.context().close()
    }
    {
      const p = await mk(P2)
      await p.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
      const pr = p.locator('[data-clockout-prompt]')
      await pr.first().waitFor({ timeout: 8000 }).catch(() => {})
      const t = one(await pr.first().textContent().catch(() => ''))
      ok(`대조 · 보통 공고 맨 위 안내 그대로 '종료 시각(${END})이 지났어요' · '일이 끝났으면'`, (await pr.count()) === 1 && (await p.locator('[data-clockout-end-open]').count()) === 0 && t.includes(`종료 시각(${END})이 지났어요`) && /일이 끝났으면/.test(t), t)
      await p.context().close()
    }

    // ══ ② 관리자 근무 시간 막대 ══
    {
      const p = await mk(N, { company: C1 })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const tr = p.locator(`#today-${JP} [data-day-track]`)
      await tr.first().waitFor({ timeout: 8000 }).catch(() => {})
      const t = one(await tr.first().locator('[data-day-track-left]').textContent().catch(() => ''))
      ok(`관리자 홈 · 끝날 때까지 공고: '⏳ 예정 ${END} 지남 · +1시간 …'`, (await tr.first().getAttribute('data-day-track').catch(() => '')) === 'over' && (await tr.first().getAttribute('data-day-track-end-open').catch(() => null)) === '' && t.startsWith(`⏳ 예정 ${END} 지남 · +1시간`), t)
      const fill = await tr.first().locator('span[aria-hidden] > span').first().getAttribute('class').catch(() => '')
      ok('채운 막대는 회색으로 안 바뀜 (brand 그대로)', /bg-brand-300/.test(fill) && !/bg-gray-300/.test(fill), fill.match(/bg-\S+/g)?.join(','))
      const pa = await anim(tr.first().locator('[data-day-track-end-open-over] b').first())
      ok('+n분 0.25초 톡', /pop 0\.25s/.test(pa), pa)
      const q = p.locator(`#today-${JQ} [data-day-track]`)
      const qt = one(await q.first().locator('[data-day-track-left]').textContent().catch(() => ''))
      const qf = await q.first().locator('span[aria-hidden] > span').first().getAttribute('class').catch(() => '')
      ok(`대조 · 보통 공고: '${END} 끝' 회색 그대로`, qt === `${END} 끝` && /bg-gray-300/.test(qf) && (await q.first().getAttribute('data-day-track-end-open').catch(() => 'x')) === null, qt)
      const bt = p.locator(`#today-${JB} [data-day-track]`)
      const btt = one(await bt.first().locator('[data-day-track-left]').textContent().catch(() => ''))
      ok(`예정 종료 전: '예정 종료까지 … · ${END2}'`, (await bt.first().getAttribute('data-day-track').catch(() => '')) === 'live' && /^예정 종료까지 .+ · /.test(btt) && btt.endsWith(END2), btt)
      ok('360px 옆으로 안 밀림 (관리자 홈)', await noSide(p))
      await shot(p, 'a674-home', p.locator(`#today-${JP}`).first(), 10)
      await p.goto(`${D}/admin/jobs/${JP}`, { waitUntil: 'networkidle' })
      const ht = one(await p.locator('[data-day-track-end-open-over]').first().textContent().catch(() => ''))
      ok(`공고 화면 위 막대도 '⏳ 예정 ${END} 지남'`, ht.startsWith(`⏳ 예정 ${END} 지남`), ht)
      ok('360px 옆으로 안 밀림 (공고 화면)', await noSide(p))
      await p.context().close()
      const r = await mk(N, { company: C1, reduce: true })
      await r.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const ra = await anim(r.locator(`#today-${JP} [data-day-track-end-open-over] b`).first())
      ok('움직임 줄이기: +n분 톡 없음', /^none /.test(ra), ra)
      await r.context().close()
    }

    // ══ ③ 회사별 자료 분리: 다른 회사 대표 · 꾸민 회사 쿠키 ══
    {
      const p = await mk(O, { company: C1 })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const t1 = one(await p.locator('body').textContent().catch(() => ''))
      await p.goto(`${D}/admin/jobs/${JP}`, { waitUntil: 'networkidle' })
      const t2 = one(await p.locator('body').textContent().catch(() => ''))
      ok('다른 회사 대표: 우리 공고 제목·막대 안 보임 (홈 · 공고 화면)', !t1.includes(TITLE[JP]) && !t2.includes(TITLE[JP]) && (await p.locator('[data-day-track-end-open]').count()) === 0)
      await p.context().close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e?.message ?? e).slice(0, 200))
  } finally {
    await b.close().catch(() => {})
    for (const m of msgs) await rest(`messages?id=eq.${m}`, 'DELETE')
    for (const t of atts) await rest(`attendance?id=eq.${t}`, 'DELETE')
    for (const a of apps) await rest(`applications?id=eq.${a}`, 'DELETE')
    for (const j of jobs) await rest(`jobs?id=eq.${j}`, 'DELETE')
    await rest(`company_members?user_id=eq.${N}`, 'DELETE')
    await rest(`company_members?user_id=eq.${O}`, 'DELETE')
    for (const u of [N, O, ...PS]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${C3}`, 'DELETE')
  }
  console.log(`\nfails=${fails}`)
  process.exit(fails ? 1 : 0)
})()
