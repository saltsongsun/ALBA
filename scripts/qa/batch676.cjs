// 묶음 676 (정기 개선 2026-12-29 19:35) — '행사 끝날 때까지' 공고: 관리자 화면도 근무자 화면과 같은 기준
//  ① 관리자 홈 오늘 카드: 예정 종료 3시간 안 · 근무 종료 버튼 안 받은 사람은 빨간 '종료 안 누름' 대신 '행사 진행 중 · n명' 한 줄
//     + '끝나면 종료 버튼' (두 번 눌러 보냄) · 확인할 일 줄 '근무 종료 안 누름 · … 오늘'도 안 뜸 · 0.25초 올라옴 (움직임 줄이기면 없음)
//  ② 대조: 보통 공고 · 버튼 받음 · 예정 종료 4시간 지남 → 예전 그대로 빨간 '종료 안 누름'
//  ③ 버튼을 보내면 그 사람들은 예전 '종료 안 누름 · ✓ HH:MM 근무 종료 버튼 보냄'으로 옮겨 감
//  ④ 공고 목록: 끝날 때까지 공고는 '출퇴근 보기' 그대로 (예전엔 사라짐) · 보통 공고는 '종료 안 누름 1명'
//  ⑤ 내 다른 회사 칩 '종료 안 누름 n'도 같은 기준 · 남의 회사 대표·꾸민 회사 쿠키 → 우리 공고 안 보임
// 가짜 DB 자료만 씀 (실제 DB 안 건드림 · 새로 만든 사람은 전화번호 없음) · 끝나면 만든 자료 지움
// node scripts/qa/batch676.cjs <default 앱> <default 가짜> <shots>   ✏️ 정기 개선 2026-12-29 19:35 (새 파일)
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x676000000000 + RUN * 0x100 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4, 5].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P5, P6] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['열림가676', '보통나676', '오래다676', '버튼마676', '열림바676'][i]]))
const [JP, JQ, JL, JS] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
const TITLE = { [JP]: '오늘 열림676', [JQ]: '오늘 보통676', [JL]: '오늘 열림 오래676', [JS]: '오늘 버튼676' }
const CO2 = '둘째상사676'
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

  // 둘째상사676 (N이 대표 · 공고는 모두 여기) · 남의회사676 (O가 대표) · N은 C1에도 관리자 (다른 회사 칩 보기)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: CO2, verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사676', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '둘째대표676', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표676', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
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
  await mkJob(JP, 2, { ...past, conditions: [OPEN] })
  await mkJob(JQ, 1, { ...past })
  await mkJob(JL, 1, { ...long, conditions: [OPEN] })
  await mkJob(JS, 1, { ...past, conditions: [OPEN] })
  let an = 0, tn = 0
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
  await mkLive(P1, JP, 295)
  await mkLive(P6, JP, 290)
  await mkLive(P2, JQ, 295)
  await mkLive(P3, JL, 415)
  await mkLive(P5, JS, 295)
  const MID = id('abababab', 1)
  await rest('messages', 'POST', { id: MID, thread_user_id: P5, sender_id: N, from_admin: true, job_id: JS, company_id: C2, body: `🏁 근무 종료 확인\n${TITLE[JS]} · 일이 끝났으면 근무 종료를 눌러 주세요\n::b:clock-out::`, read_at: null, created_at: ago(10) })
  msgs.push(MID)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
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
  const card = (p, jid) => p.locator(`[data-today-job]#today-${jid}`)
  const acts = (p, jid) => p.locator(`.lg\\:hidden [data-job-acts]:has(a[href^="/admin/jobs/${jid}"])`)
  const chip = (p) => p.locator('[data-other-companies] form').filter({ hasText: CO2 })

  try {
    // ══ ① 관리자 홈 · 끝날 때까지 공고 · 예정 종료 1시간 지남 · 버튼 안 받은 두 사람 ══
    {
      const p = await mk(N, { company: C2 })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      await card(p, JP).waitFor({ timeout: 10000 }).catch(() => {})
      const calm = card(p, JP).locator('[data-end-open-calm]')
      const ct = one(await calm.first().textContent().catch(() => ''))
      ok("오늘 카드: '행사 진행 중 · 2명' + '끝나면 종료 버튼' 한 줄", (await calm.count()) === 1 && ct.startsWith('행사 진행 중 · 2명') && ct.endsWith('끝나면 종료 버튼'), ct)
      ok("같은 카드에 빨간 '종료 안 누름' 없음", (await card(p, JP).locator('[data-over-end]').count()) === 0)
      ok("예정 시각은 위 막대에만 (한 줄에 '지남' 다시 안 적음)", !ct.includes('지남') && /⏳ 예정 .* 지남/.test(one(await card(p, JP).textContent().catch(() => ''))))
      const body = one(await p.locator('main').textContent().catch(() => ''))
      ok("확인할 일 '근무 종료 안 누름 · 오늘 열림676 오늘' 없음", !body.includes(`근무 종료 안 누름 · ${TITLE[JP]} 오늘`))
      ok("대조 · 보통 공고는 확인할 일 '근무 종료 안 누름 · 오늘 보통676 오늘' 그대로", body.includes(`근무 종료 안 누름 · ${TITLE[JQ]} 오늘`))
      const ca = await anim(calm.first())
      ok('한 줄 0.25초 올라옴', /^rise 0\.25s/.test(ca), ca)
      const cb = await calm.first().boundingBox().catch(() => null)
      const kb = await card(p, JP).boundingBox().catch(() => null)
      ok('한 줄이 카드 안에 들어감 (360px)', !!cb && !!kb && cb.x >= kb.x - 0.5 && cb.x + cb.width <= kb.x + kb.width + 0.5)
      ok('360px 옆으로 안 밀림 (관리자 홈)', await noSide(p))
      // ② 대조: 보통 · 4시간 지남 · 버튼 받음 → 빨간 '종료 안 누름' 그대로
      for (const [jid, label] of [[JQ, '보통 공고'], [JL, '끝날 때까지 + 예정 종료 4시간 지남'], [JS, '끝날 때까지 + 버튼 받음']]) {
        const over = card(p, jid).locator('[data-over-end]')
        ok(`대조 · ${label}: 빨간 '종료 안 누름' 그대로 · 새 한 줄 없음`, (await over.count()) === 1 && /종료 안 누름/.test(one(await over.textContent().catch(() => ''))) && (await card(p, jid).locator('[data-end-open-calm]').count()) === 0)
      }
      ok("대조 · 버튼 받음: '✓ HH:MM 근무 종료 버튼 보냄' 그대로", (await card(p, JS).locator('[data-over-nudged]').count()) === 1)
      await shot(p, 'a676-calm', card(p, JP))
      await p.context().close()
      const r = await mk(N, { company: C2, reduce: true })
      await r.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const ra = await anim(card(r, JP).locator('[data-end-open-calm]').first())
      ok('움직임 줄이기: 올라옴 없음', /^none /.test(ra), ra)
      await r.context().close()
    }

    // ══ ④ 공고 목록: 끝날 때까지 공고 '출퇴근 보기' 그대로 · 보통 공고 '종료 안 누름 1명' ══
    {
      const p = await mk(N, { company: C2 })
      await p.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
      const kp = (await acts(p, JP).first().getAttribute('data-job-acts').catch(() => '')) ?? ''
      const att = acts(p, JP).first().locator('[data-job-act="att"]')
      ok("공고 목록 · 끝날 때까지 공고: '출퇴근 보기' 그대로 · '종료 안 누름' 없음", (await att.count()) === 1 && one(await att.textContent().catch(() => '')).includes('출퇴근 보기') && (await acts(p, JP).first().locator('[data-job-act="over"]').count()) === 0, kp)
      for (const [jid, label] of [[JQ, '보통 공고'], [JL, '4시간 지남'], [JS, '버튼 받음']]) {
        const ov = acts(p, jid).first().locator('[data-job-act="over"]')
        ok(`공고 목록 · ${label}: '종료 안 누름 1명'`, one(await ov.textContent().catch(() => '')).startsWith('종료 안 누름 1명'), one(await ov.textContent().catch(() => '(없음)')))
      }
      ok('360px 옆으로 안 밀림 (공고 목록)', await noSide(p))
      await shot(p, 'j676-acts', acts(p, JP).first(), 40)
      await p.context().close()
    }

    // ══ ⑤ 내 다른 회사 칩: 같은 기준 (조용히 둘 두 사람은 안 셈) ══
    {
      const p = await mk(N, { company: C1 })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const t = one(await chip(p).first().innerText().catch(() => ''))
      ok(`다른 회사 칩 '${CO2} · 종료 안 누름 3' (보통·4시간·버튼 받음만 · 행사 진행 중 2명은 안 셈)`, (await chip(p).first().locator('[data-other-overend]').count()) === 1 && /종료 안 누름 3/.test(t), t)
      await p.context().close()
    }

    // ══ ③ '끝나면 종료 버튼' 두 번 눌러 보내기 → 예전 '종료 안 누름 · ✓ 보냄'으로 옮겨 감 ══
    {
      const p = await mk(N, { company: C2 })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const btn = card(p, JP).locator('[data-end-open-calm] button').first()
      await btn.click()
      await p.waitForTimeout(400)
      const t1 = one(await btn.textContent().catch(() => ''))
      ok('첫 번째 누름: 몇 명에게 보낼지 묻기 (2명)', /2명에게 보낼까요/.test(t1), t1)
      await btn.click()
      await card(p, JP).locator('[data-over-nudged]').waitFor({ timeout: 15000 }).catch(() => {})
      const nt = one(await card(p, JP).locator('[data-over-nudged]').first().textContent().catch(() => ''))
      ok("보낸 뒤: 예전 '종료 안 누름' 칸 · '✓ HH:MM 근무 종료 버튼 보냄'", /^✓ \d{2}:\d{2} 근무 종료 버튼 보냄$/.test(nt) && (await card(p, JP).locator('[data-over-end]').count()) === 1, nt)
      ok("보낸 뒤: '행사 진행 중' 한 줄은 사라짐", (await card(p, JP).locator('[data-end-open-calm]').count()) === 0)
      const sent = ((await rest(`messages?job_id=eq.${JP}`)) ?? []).filter((m) => m.from_admin && String(m.body).startsWith('🏁 근무 종료 확인'))
      for (const m of sent) msgs.push(m.id)
      ok('버튼은 이 공고 두 사람에게만 (우리 회사 · 이 공고)', sent.length === 2 && sent.every((m) => m.company_id === C2 && [P1, P6].includes(m.thread_user_id)), `${sent.length}`)
      await shot(p, 'a676-sent', card(p, JP))
      await p.context().close()
      const q = await mk(N, { company: C1 })
      await q.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const t2 = one(await chip(q).first().innerText().catch(() => ''))
      ok("보낸 뒤 다른 회사 칩 '종료 안 누름 5'", /종료 안 누름 5/.test(t2), t2)
      await q.context().close()
    }

    // ══ 회사별 자료 분리 ══
    {
      const o = await mk(O, { company: C2 })
      for (const path2 of ['/admin', '/admin/jobs']) {
        await o.goto(`${D}${path2}`, { waitUntil: 'networkidle' })
        const t = one(await o.locator('body').textContent().catch(() => ''))
        ok(`남의 회사 대표 · 꾸민 회사 쿠키 (${path2}): 우리 공고·근무자 안 보임`, !t.includes(TITLE[JP]) && !t.includes(TITLE[JQ]) && !t.includes(NAME[P1]) && !t.includes('행사 진행 중 · '))
      }
      await o.context().close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e?.message ?? e).slice(0, 200))
  } finally {
    await b.close().catch(() => {})
    for (const m of [...new Set(msgs)]) await rest(`messages?id=eq.${m}`, 'DELETE')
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
