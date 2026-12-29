// 묶음 677 (정기 개선 2026-12-29 20:35) — '행사 끝날 때까지' 공고: 대화함·대화 화면·근무자 상세도 관리자 홈과 같은 기준
//  ① 대화함 '오늘 근무'로 거르기: 예정 종료 3시간 안 · 근무 종료 버튼 안 받은 사람은 '종료 안 누름' 대신 '행사 진행 중 · 예정 HH:MM 지남'
//     → 막대·범례에서도 '종료 안 누름'이 아니라 '근무 중' 칸 · 주황 한 줄 '종료 시각이 지난 n명…'에도 안 셈
//  ② 범례를 누르면 그 칸 맨 위 사람 줄로 내려가 테두리가 한 번 반짝 (0.3초 · 움직임 줄이기면 반짝임 없음)
//  ③ 대화 화면: 머리 줄 '행사 진행 중' · '지금 보낼 버튼'은 파란 '끝나면 근무 종료 버튼' · 버튼 고르기 모서리 '끝나면'
//  ④ 근무자 상세: 오늘 근무 줄·근무 이력 줄 '행사 진행 중 · 예정 HH:MM 지남' · '종료 넣기 →' 없음
//  ⑤ 대조: 보통 공고 · 버튼 받음 · 예정 종료 4시간 지남 → 예전 그대로 '종료 안 누름' · 남의 회사 대표·꾸민 쿠키 → 안 보임
// 가짜 DB 자료만 씀 (실제 DB 안 건드림 · 새로 만든 사람은 전화번호 없음) · 끝나면 만든 자료 지움
// node scripts/qa/batch677.cjs <default 앱> <default 가짜> <shots>   ✏️ 정기 개선 2026-12-29 20:35 (새 파일)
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x677000000000 + RUN * 0x100 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 5].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P5] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['열림가677', '보통나677', '오래다677', '버튼마677'][i]]))
const [JP, JQ, JL, JS] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
const TITLE = { [JP]: '오늘 열림677', [JQ]: '오늘 보통677', [JL]: '오늘 열림 오래677', [JS]: '오늘 버튼677' }
const CO2 = '둘째상사677'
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

  // 둘째상사677 (N이 대표 · 공고는 모두 여기) · 남의회사677 (O가 대표)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: CO2, verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사677', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '둘째대표677', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표677', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const uid of PS)
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: null, emergency_phone: null, nickname: null, photo_at: null, bank_account_enc: null, careers: [], is_super: false, created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, daily_wage: null, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300, day_times: null, manager_name: null, manager_phone: null, contract_method: 'paper', meeting_point: '정문 앞' }
  const full = {}
  const mkJob = async (jid, n, o) => {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C2, company: { company_name: CO2, verified: true }, title: TITLE[jid], created_by: N, status: 'open', start_date: T, end_date: T, round_unit: 1, conditions: [], applications: Array.from({ length: n }, () => ({ status: 'approved', available_dates: null })), ...o })
    jobs.push(jid)
    full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
  }
  // 예정 종료 1시간 지난 근무 (끝날 때까지 · 보통 · 버튼 받음) + 예정 종료 4시간 지난 근무 (끝날 때까지 · 3시간 넘음)
  const past = { start_time: `${hm(now - 300)}:00`, end_time: `${hm(now - 60)}:00` }
  const long = { start_time: `${hm(now - 420)}:00`, end_time: `${hm(now - 240)}:00` }
  await mkJob(JP, 1, { ...past, conditions: [OPEN] })
  await mkJob(JQ, 1, { ...past })
  await mkJob(JL, 1, { ...long, conditions: [OPEN] })
  await mkJob(JS, 1, { ...past, conditions: [OPEN] })
  let an = 0, tn = 0, mn = 0
  const mkLive = async (uid, jid, inMin) => {
    const aid = id('ffffffff', ++an)
    await rest('applications', 'POST', { id: aid, company_id: C2, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[jid], user: { id: uid, name: NAME[uid], phone: null, photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } })
    apps.push(aid)
    const tid = id('dddddddd', ++tn)
    atts.push(tid)
    await rest('attendance', 'POST', {
      id: tid, company_id: C2, job_id: jid, user_id: uid, work_date: T, clock_in: ago(inMin), clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[jid],
    })
  }
  const msg = async (uid, body, mins, admin = false, job = null) => {
    const mid = id('abababab', ++mn)
    await rest('messages', 'POST', { id: mid, thread_user_id: uid, sender_id: admin ? N : uid, from_admin: admin, job_id: job, company_id: C2, body, read_at: admin ? null : ago(mins - 1), created_at: ago(mins), user: { id: uid, name: NAME[uid], phone: null, photo_at: null, member_type: 'worker' } })
    msgs.push(mid)
  }
  await mkLive(P1, JP, 295)
  await mkLive(P2, JQ, 295)
  await mkLive(P3, JL, 415)
  await mkLive(P5, JS, 295)
  // 대화함에 보이도록 근무자가 먼저 보낸 글 (사람마다 한 줄)
  await msg(P1, '물 어디서 받아요? 677', 30)
  await msg(P2, '쉬는 시간 언제예요? 677', 31)
  await msg(P3, '주차 되나요? 677', 32)
  await msg(P5, '오늘 고생하셨어요 677', 33)
  // 버튼 받음: 출근 뒤 '🏁 근무 종료 확인'
  await msg(P5, `🏁 근무 종료 확인\n${TITLE[JS]} · 일이 끝났으면 근무 종료를 눌러 주세요\n::b:clock-out::`, 10, true, JS)
  const due = hm(now - 60)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = async (p, name, loc, pad = 12) => {
    if (!SHOTS) return
    try {
      await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(450)
      const bx = await loc.boundingBox()
      await p.screenshot({ path: path.join(SHOTS, `${name}.png`), clip: { x: 0, y: Math.max(0, bx.y - pad), width: 360, height: Math.min(740, bx.height + pad * 2) } })
    } catch {}
  }
  const row = (p, uid) => p.locator(`[data-inbox-row="${uid}"]`)
  const todayLine = (p, uid) => row(p, uid).locator('[data-inbox-today]')

  try {
    // ══ ① 대화함 '오늘 근무' ══
    {
      const p = await mk(N, { company: C2 })
      await p.goto(`${D}/admin/chat?today=1`, { waitUntil: 'networkidle' })
      await row(p, P1).waitFor({ timeout: 10000 }).catch(() => {})
      const l1 = todayLine(p, P1)
      const t1 = one(await l1.textContent().catch(() => ''))
      ok(`대화함 · 끝날 때까지 공고: '행사 진행 중 · 예정 ${due} 지남'`, (await l1.getAttribute('data-inbox-today-over').catch(() => '')) === 'calm' && t1.includes(`행사 진행 중 · 예정 ${due} 지남`) && !t1.includes('종료 안 누름'), t1)
      for (const [uid, label] of [[P2, '보통 공고'], [P3, '예정 종료 4시간 지남'], [P5, '버튼 받음']]) {
        const t = one(await todayLine(p, uid).textContent().catch(() => ''))
        ok(`대조 · ${label}: '종료 안 누름' 그대로`, (await todayLine(p, uid).getAttribute('data-inbox-today-over').catch(() => '')) === 'noEnd' && t.includes('종료 안 누름'), t)
      }
      const seg = (k) => p.locator(`[data-inbox-today-jump="${k}"]`)
      const ne = one(await seg('noEnd').textContent().catch(() => ''))
      const wk = one(await seg('working').textContent().catch(() => ''))
      ok("범례 '종료 안 누름 3' · '근무 중 1' (행사 진행 중인 사람은 근무 중 칸)", /종료 안 누름 3/.test(ne) && /근무 중 1/.test(wk), `${ne} | ${wk}`)
      const nl = one(await p.locator('[data-inbox-today-noend]').textContent().catch(() => ''))
      ok("주황 한 줄 '종료 시각이 지난 3명…' (행사 진행 중 1명은 안 셈)", nl.startsWith('종료 시각이 지난 3명'), nl)
      const ta = await anim(row(p, P1).locator('[data-inbox-today-told]'))
      ok("'행사 진행 중' 덧말 0.25초 톡", /^pop 0\.25s/.test(ta), ta)
      ok('360px 옆으로 안 밀림 (대화함)', await noSide(p))
      // ② 범례 → 그 칸 맨 위 줄
      ok("범례는 링크 (#today-seg-…) · 칸마다 맨 위 줄 하나만 id", (await seg('working').getAttribute('href')) === '#today-seg-working' && (await p.locator('[id^="today-seg-"]').count()) === 2)
      ok("'근무 중' 칸 맨 위 줄 = 행사 진행 중인 사람", (await p.locator('#today-seg-working').getAttribute('data-inbox-row').catch(() => '')) === P1)
      const firstNoEnd = await p.locator('#today-seg-noEnd').getAttribute('data-inbox-row').catch(() => '')
      ok("'종료 안 누름' 칸 맨 위 줄 = 목록에서 첫 '종료 안 누름' 사람", firstNoEnd === (await p.locator('[data-inbox-row]').first().getAttribute('data-inbox-row').catch(() => 'x')) && [P2, P3, P5].includes(firstNoEnd))
      await shot(p, 'c677-bar', p.locator('[data-inbox-today-sum]'))
      await seg('working').click()
      await p.waitForTimeout(320)
      const land = await anim(p.locator('#today-seg-working'))
      const isT = await p.locator('#today-seg-working').evaluate((e) => e.matches(':target')).catch(() => false)
      ok('범례 누르면 그 줄이 :target · 0.3초 테두리 반짝', isT && /^flash-ring 0\.3s/.test(land) && p.url().endsWith('#today-seg-working'), `${isT} ${land}`)
      await p.waitForTimeout(500)
      const bx = await p.locator('#today-seg-working').boundingBox().catch(() => null)
      ok('그 줄이 화면 안에 보임', !!bx && bx.y >= 0 && bx.y + bx.height <= 740, bx ? `${Math.round(bx.y)}` : '')
      await shot(p, 'c677-row', row(p, P1))
      await p.context().close()
      const r = await mk(N, { company: C2, reduce: true })
      await r.goto(`${D}/admin/chat?today=1`, { waitUntil: 'networkidle' })
      const ra = await anim(row(r, P1).locator('[data-inbox-today-told]'))
      ok('움직임 줄이기: 덧말 톡 없음', /^none /.test(ra), ra)
      await r.locator('[data-inbox-today-jump="working"]').click()
      await r.waitForTimeout(400)
      const rl = await anim(r.locator('#today-seg-working'))
      ok('움직임 줄이기: 범례로 내려와도 반짝임 없음', /^none /.test(rl), rl)
      await r.context().close()
    }

    // ══ ③ 대화 화면 ══
    {
      const p = await mk(N, { company: C2 })
      await p.goto(`${D}/admin/chat/${P1}`, { waitUntil: 'networkidle' })
      const wl = p.locator('[data-chat-work]')
      const wt = one(await wl.textContent().catch(() => ''))
      ok(`대화 머리 줄 '행사 진행 중 · 예정 ${due} 지남'`, (await wl.getAttribute('data-work-over').catch(() => '')) === 'calm' && wt.includes(`행사 진행 중 · 예정 ${due} 지남`), wt)
      const chip = p.locator('[data-suggest-button]')
      const ct = one(await chip.innerText().catch(() => ''))
      ok("지금 보낼 버튼: 파란 '끝나면 근무 종료 버튼' (clock-out)", (await chip.getAttribute('data-suggest-button').catch(() => '')) === 'clock-out' && (await chip.getAttribute('data-suggest-calm').catch(() => null)) === '' && ct === '끝나면 근무 종료 버튼' && /bg-brand-50/.test((await chip.getAttribute('class').catch(() => '')) ?? ''), ct)
      const cba = await anim(chip)
      ok('칩 0.25초 톡', /^pop 0\.25s/.test(cba), cba)
      await p.locator('[data-button-toggle]').click()
      const word = p.locator('[data-button-option="clock-out"][data-button-now] [data-button-now-word]')
      await word.waitFor({ timeout: 5000 }).catch(() => {})
      ok("버튼 고르기: 근무 종료 모서리 '끝나면'", one(await word.textContent().catch(() => '')) === '끝나면')
      ok('360px 옆으로 안 밀림 (대화 화면)', await noSide(p))
      await p.locator('[data-button-toggle]').click()
      await shot(p, 'c677-chip', p.locator('[data-quick-replies]'), 40)
      await p.context().close()
      for (const [uid, label] of [[P2, '보통 공고'], [P5, '버튼 받음']]) {
        const q = await mk(N, { company: C2 })
        await q.goto(`${D}/admin/chat/${uid}`, { waitUntil: 'networkidle' })
        const ov = await q.locator('[data-chat-work]').getAttribute('data-work-over').catch(() => '')
        const qc = q.locator('[data-suggest-button]')
        ok(`대조 · ${label}: 머리 줄 '종료 안 누름' · 칩에 calm 없음`, ov === 'noEnd' && (await qc.count()) === 1 && (await qc.getAttribute('data-suggest-calm').catch(() => null)) === null, `${ov} ${one(await qc.innerText().catch(() => ''))}`)
        await q.context().close()
      }
    }

    // ══ ④ 근무자 상세 ══
    {
      const p = await mk(N, { company: C2 })
      await p.goto(`${D}/admin/workers/${P1}`, { waitUntil: 'networkidle' })
      const wl = p.locator('[data-worker-today]')
      const wt = one(await wl.textContent().catch(() => ''))
      ok(`근무자 상세 오늘 근무 줄 '행사 진행 중 · 예정 ${due} 지남'`, (await wl.getAttribute('data-work-over').catch(() => '')) === 'calm' && wt.includes('행사 진행 중'), wt)
      const lc = one(await p.locator('[data-live-calm]').textContent().catch(() => ''))
      ok(`근무 이력 줄 '· 행사 진행 중 · 예정 ${due} 지남' · '종료 넣기 →' 없음`, lc === `· 행사 진행 중 · 예정 ${due} 지남` && (await p.locator('[data-live-over]').count()) === 0, lc)
      ok('360px 옆으로 안 밀림 (근무자 상세)', await noSide(p))
      await shot(p, 'w677-today', wl, 16)
      await p.context().close()
      for (const [uid, label] of [[P2, '보통 공고'], [P3, '4시간 지남'], [P5, '버튼 받음 (관리자 글을 따로 읽어 셈)']]) {
        const q = await mk(N, { company: C2 })
        await q.goto(`${D}/admin/workers/${uid}`, { waitUntil: 'networkidle' })
        const ov = await q.locator('[data-worker-today]').getAttribute('data-work-over').catch(() => '')
        ok(`대조 · ${label}: '종료 안 누름' · '종료 넣기 →' 그대로`, ov === 'noEnd' && (await q.locator('[data-live-over]').count()) === 1 && (await q.locator('[data-live-calm]').count()) === 0, ov)
        await q.context().close()
      }
    }

    // ══ ⑤ 회사별 자료 분리 ══
    {
      const o = await mk(O, { company: C2 })
      for (const path2 of ['/admin/chat?today=1', `/admin/chat/${P1}`, `/admin/workers/${P1}`]) {
        await o.goto(`${D}${path2}`, { waitUntil: 'networkidle' })
        const t = one(await o.locator('body').textContent().catch(() => ''))
        ok(`남의 회사 대표 · 꾸민 회사 쿠키 (${path2.split('?')[0].replace(P1, 'P1')}): 우리 근무자·'행사 진행 중' 안 보임`, !t.includes(TITLE[JP]) && !t.includes('물 어디서 받아요? 677') && !t.includes('행사 진행 중') && (await o.locator('[data-inbox-row]').count()) === 0)
      }
      await o.context().close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e?.message ?? e).slice(0, 200))
  } finally {
    await b.close().catch(() => {})
    const left = ((await rest(`messages?company_id=eq.${C2}`)) ?? []).map((m) => m.id)
    for (const m of [...new Set([...msgs, ...left])]) await rest(`messages?id=eq.${m}`, 'DELETE')
    for (const t of atts) await rest(`attendance?id=eq.${t}`, 'DELETE')
    for (const a of apps) await rest(`applications?id=eq.${a}`, 'DELETE')
    for (const j of jobs) await rest(`jobs?id=eq.${j}`, 'DELETE')
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE')
    for (const u of [N, O, ...PS]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE')
  }
  console.log(`\nfails=${fails}`)
  process.exit(fails ? 1 : 0)
})()
