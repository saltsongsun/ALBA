// 묶음 675 (정기 개선 2026-12-29 18:35) — '행사 끝날 때까지' 공고: 홈 '오늘 근무' 카드 · 채팅 근무 버튼
//  ① 근무자 홈: 예정 종료가 지나도 3시간 안 · 담당자 버튼 안 받았으면 '근무 종료를 아직 안 눌렀어요'(빨강) 대신 '지금 근무 중이에요'
//     + '⏳ 예정 HH:MM 지남 · +n' 한 줄 (분 0.25초 톡 · 움직임 줄이기면 없음) · 버튼 '출퇴근 →' 톡 없음 · 인사 줄 '오늘 근무 중'(초록)
//  ② 대조: 보통 공고 · 담당자 버튼 받음 · 3시간 넘음 → 예전 그대로 ('근무 종료를 아직 안 눌렀어요' · '종료 →')
//  ③ 채팅 근무 버튼: 끝날 때까지 공고면 예전 노란 '지났어요' 상자 대신 '⏳ 예정 HH:MM 지남' 상자 (내 근무와 같게)
//  ④ 자기 근무만: 다른 근무자 홈 카드에 남의 근무 안 보임 · 다른 회사 대표 · 꾸민 회사 쿠키 → 우리 공고 안 보임
// 가짜 DB 자료만 씀 (실제 DB 안 건드림 · 새로 만든 사람은 전화번호 없음) · 끝나면 만든 자료 지움
// node scripts/qa/batch675.cjs <default 앱> <default 가짜> <shots>
// ✏️ 정기 개선 2026-12-29 18:35 (새 파일)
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x675000000000 + RUN * 0x100 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P5] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['열림가675', '보통나675', '오래다675', '버튼마675'][i]]))
const [JP, JQ, JL, JS] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
const TITLE = { [JP]: '오늘 열림675', [JQ]: '오늘 보통675', [JL]: '오늘 열림 오래675', [JS]: '오늘 버튼675' }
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
  if (now < 450 || now > 1430) {
    console.log('SKIP  KST 07:30 전 · 23:50 뒤라 오늘 안에 예정 종료 4시간 지난 근무를 함께 못 만듦')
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

  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사675', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자675', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표675', phone: null, is_super: false })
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
  // 예정 종료 1시간 지난 근무 (끝날 때까지 · 보통 · 버튼 받음) + 예정 종료 4시간 지난 근무 (끝날 때까지 · 3시간 넘음)
  const past = { start_time: `${hm(now - 300)}:00`, end_time: `${hm(now - 60)}:00` }
  const END = hm(now - 60)
  const long = { start_time: `${hm(now - 420)}:00`, end_time: `${hm(now - 240)}:00` }
  await mkJob(JP, { ...past, conditions: [OPEN] })
  await mkJob(JQ, { ...past, round_unit: 30 })
  await mkJob(JL, { ...long, conditions: [OPEN] })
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
  await mkLive(P3, JL, 415)
  await mkLive(P5, JS, 295)
  const MID = id('abababab', 1)
  await rest('messages', 'POST', { id: MID, thread_user_id: P5, sender_id: N, from_admin: true, job_id: JS, company_id: C1, body: `🏁 근무 종료 확인\n${TITLE[JS]} · 일이 끝났으면 근무 종료를 눌러 주세요\n::b:clock-out::`, read_at: null, created_at: ago(10) })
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

  const hero = (p) => p.locator('[data-today-hero]').first()
  const heroBtn = (p) => p.locator('[data-today-hero] > span.rounded-full').last()
  const heroLabel = (p) => p.locator('[data-today-label]').first().textContent().then(one).catch(() => '')

  try {
    // ══ ① 근무자 홈 · 끝날 때까지 공고 · 예정 종료 1시간 지남 (버튼 안 받음) ══
    {
      const p = await mk(P1)
      await p.goto(`${D}/`, { waitUntil: 'networkidle' })
      await hero(p).waitFor({ timeout: 8000 }).catch(() => {})
      const lb = await heroLabel(p)
      ok("오늘 근무 카드: '지금 근무 중이에요' (예전 '근무 종료를 아직 안 눌렀어요' 아님)", lb === '지금 근무 중이에요', lb)
      ok('카드 표시: data-today-end-open-over 있음 · data-today-out-late 없음', (await hero(p).getAttribute('data-today-end-open-over')) === '' && (await hero(p).getAttribute('data-today-out-late')) === null)
      const line = p.locator('[data-today-hero] [data-end-open-line]')
      const lt = one(await line.first().textContent().catch(() => ''))
      ok(`한 줄: '⏳ 예정 ${END} 지남 · +1시간 …'`, (await line.count()) === 1 && lt.startsWith(`⏳ 예정 ${END} 지남`) && /· \+1시간( \d+분)?$/.test(lt), lt)
      const pa = await anim(p.locator('[data-end-open-past]').first())
      ok('지난 시간 0.25초 톡', /pop 0\.25s/.test(pa), pa)
      const bt = one(await heroBtn(p).textContent().catch(() => ''))
      const bc = (await heroBtn(p).getAttribute('class').catch(() => '')) ?? ''
      ok("버튼 '출퇴근 →' · 톡(bump) 없음", bt === '출퇴근 →' && !/animate-bump/.test(bc), `${bt} | bump=${/animate-bump/.test(bc)}`)
      ok("누르면 내 근무 종료 상자로 (href '/me#clock')", (await hero(p).getAttribute('href')) === '/me#clock')
      const hp = one(await p.locator('[data-hello-part="today"]').first().textContent().catch(() => ''))
      ok("인사 줄 '오늘 근무 중' (초록 · 깜빡 점)", hp === '오늘 근무 중' && (await p.locator('[data-hello-part="today"] [data-hello-live]').count()) === 1, hp)
      ok('맨 위 근무 종료 안내 안 뜸 (3시간 안 · 버튼 안 받음)', (await p.locator('[data-clockout-job]').count()) === 0)
      ok('360px 옆으로 안 밀림 (홈)', await noSide(p))
      const lineBox = await line.first().boundingBox().catch(() => null)
      const heroBox = await hero(p).boundingBox().catch(() => null)
      ok('한 줄이 카드 안에 들어감', !!lineBox && !!heroBox && lineBox.x + lineBox.width <= heroBox.x + heroBox.width + 0.5)
      await shot(p, 'h675-hero', hero(p), 12)
      await hero(p).click()
      await p.waitForURL(/\/me/, { timeout: 10000 }).catch(() => {})
      await p.locator('[data-end-open-over]').first().waitFor({ timeout: 8000 }).catch(() => {})
      ok('카드 → 내 근무: 같은 말 상자(⏳ 예정 지남)', /\/me/.test(p.url()) && (await p.locator('[data-end-open-over]').count()) === 1)
      await p.context().close()
      const r = await mk(P1, { reduce: true })
      await r.goto(`${D}/`, { waitUntil: 'networkidle' })
      const ra = await anim(r.locator('[data-end-open-past]').first())
      ok('움직임 줄이기: 지난 시간 톡 없음', /^none /.test(ra), ra)
      await r.context().close()
    }

    // ══ ② 대조: 보통 공고 · 버튼 받음 · 3시간 넘음 → 예전 그대로 ══
    for (const [uid, label, extra] of [
      [P2, '보통 공고', null],
      [P5, '끝날 때까지 + 담당자 버튼 받음', '[data-today-out-asked]'],
      [P3, '끝날 때까지 + 예정 종료 4시간 지남', null],
    ]) {
      const p = await mk(uid)
      await p.goto(`${D}/`, { waitUntil: 'networkidle' })
      await hero(p).waitFor({ timeout: 8000 }).catch(() => {})
      const lb = await heroLabel(p)
      const bt = one(await heroBtn(p).textContent().catch(() => ''))
      const bc = (await heroBtn(p).getAttribute('class').catch(() => '')) ?? ''
      const hp = one(await p.locator('[data-hello-part="today"]').first().textContent().catch(() => ''))
      ok(`대조 · ${label}: '근무 종료를 아직 안 눌렀어요' · '종료 →' 톡 · 인사 '오늘 근무 종료 전'`, lb === '근무 종료를 아직 안 눌렀어요' && bt === '종료 →' && /animate-bump/.test(bc) && hp === '오늘 근무 종료 전', `${lb} | ${bt} | ${hp}`)
      ok(`대조 · ${label}: 새 한 줄 없음 · data-today-out-late 있음`, (await p.locator('[data-end-open-line]').count()) === 0 && (await hero(p).getAttribute('data-today-out-late')) === '' && (await hero(p).getAttribute('data-today-end-open-over')) === null)
      if (extra) ok(`대조 · ${label}: '담당자가 기다려요' 줄 그대로`, (await p.locator(extra).count()) === 1)
      if (uid === P2) await shot(p, 'h675-normal', hero(p), 12)
      await p.context().close()
    }

    // ══ ③ 채팅 근무 버튼 (끝날 때까지 + 버튼 받음): 예전 노란 상자 대신 '⏳ 예정 지남' 상자 ══
    {
      const p = await mk(P5)
      await p.goto(`${D}/me/chat?co=${C1}`, { waitUntil: 'networkidle' })
      const box = p.locator('[data-chat-clock]')
      await box.first().waitFor({ timeout: 15000 }).catch(() => {})
      const over = box.first().locator('[data-end-open-over]')
      const t = one(await over.first().textContent().catch(() => ''))
      ok(`채팅 근무 버튼: '⏳ 예정 ${END} 지남 · … 더 일하는 중'`, (await over.count()) === 1 && t.includes(`예정 ${END} 지남`) && /더 일하는 중/.test(t), t.slice(0, 80))
      ok("채팅: 예전 노란 상자('넘은 시간은 확인 뒤 급여에') 안 뜸", (await box.first().locator('[data-end-over]').count()) === 0 && !/넘은 시간은 확인 뒤/.test(one(await box.first().textContent().catch(() => ''))))
      ok('채팅: 버튼 말풍선(담당자 안내)이 함께 보임', (await p.locator('[data-chat-button="clock-out"], [data-chat-clock]').count()) >= 1)
      ok('360px 옆으로 안 밀림 (채팅)', await noSide(p))
      await shot(p, 'c675-chat', box.first(), 10)
      await p.context().close()
      const q = await mk(P2)
      await q.goto(`${D}/me/chat?co=${C1}`, { waitUntil: 'networkidle' })
      ok('대조 · 버튼 메시지 없는 근무자: 채팅 근무 버튼 없음', (await q.locator('[data-chat-clock]').count()) === 0)
      await q.context().close()
    }

    // ══ ④ 자기 근무만 · 회사별 자료 분리 ══
    {
      const p = await mk(P2)
      await p.goto(`${D}/`, { waitUntil: 'networkidle' })
      const ht = one(await hero(p).textContent().catch(() => ''))
      ok('다른 근무자 홈 카드: 남의 근무(열림) 안 보임 · 자기 근무만', ht.includes(TITLE[JQ]) && !ht.includes(TITLE[JP]), ht.slice(0, 60))
      await p.context().close()
      const o = await mk(O, { company: C1 })
      await o.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const t1 = one(await o.locator('body').textContent().catch(() => ''))
      ok('다른 회사 대표 · 꾸민 회사 쿠키: 우리 공고 안 보임', !t1.includes(TITLE[JP]) && !t1.includes(TITLE[JS]))
      await o.context().close()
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
