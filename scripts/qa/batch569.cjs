// ✏️ 묶음 569 (정기 개선 2026-12-15 06:35 KST) — 새 파일
// 기능 · 다른 회사 칩 '출근 확인 n' (lib/data.ts arriveAskNow · otherCompaniesTodo · app/admin/page.tsx)
//   그 회사 오늘 행사에 현장에 왔는데 위치 확인이 안 돼 '📍 출근 확인 요청'을 보내고 아직 출근 처리 안 된 사람 수
//   회사별로 셈 (메시지·공고·출퇴근 기록 모두 company_id) · 내가 속하지 않은 회사 칩은 없음 · 출근 처리되면 빠짐
// 기능 · 관리자 홈 '출근 확인 요청 · 공고' 줄
//   아래 줄 '이름 (외 n명) · HH:MM 도착' (가장 먼저 온 사람 · 360px에서 시각이 잘리지 않게 이름 쪽이 먼저 줄어듦) · 한 사람이면 출퇴근 탭 그 사람 줄(#att-사람)로 바로
//   길게 누르면 잡힌 거리 · 기다리는 중 작은 파란 점 깜빡 (움직임 줄이기면 숨김)
// 기능 · 근무자가 출근 확인을 요청하면 담당자 알림도 그 사람 줄로 (app/actions/worker.ts requestClockIn · 소스 확인)
// 디자인 · 칩 톡 0.25초 · 이름 줄 톡 0.25초 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 자료 분리 점검 36: 다른 회사 홈에서는 이 회사 출근 확인 줄·이름이 안 보임 · 내가 속하지 않은 회사 쿠키를 넣어도 그 회사 줄이 안 보임
// node scripts/qa/batch569.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5690000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const [P1, P2, P3, P4, P5] = [1, 2, 3, 4, 5].map((n) => id('bbbbbbbb', n))
const NAME = { [P1]: '출근하나569', [P2]: '출근둘569', [P3]: '출근셋569', [P4]: '출근넷569', [P5]: '출근오569' }
const [J1, J2, JO, JX] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const Y = addDays(today, -1)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
// 오늘 0시 직후에 돌려도 '오늘' 메시지가 되게 (자정 바로 뒤면 0:01부터 차례로)
const midnight = Date.parse(kst(today, '00:00'))
const ago = (min) => new Date(Math.max(Date.now() - min * 60e3, midnight + (60 - min) * 1000 + 60e3)).toISOString()
const hm = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(11, 16)

;(async () => {
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], atts = [], msgs = []

  // ── 준비: 보통 관리자 N (C1·C2) · 다른 회사 대표 O (C3만) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째569', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사569', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자569', phone: '01056900001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표569', phone: '01056900002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of [P1, P2, P3, P4, P5].entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `0105690001${n}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 5, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at }
  const mkJob = (jid, co, coName, title) =>
    rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: coName }, title, created_by: co === C3 ? O : N, status: 'open', start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00' })
  await mkJob(J1, C1, c1.company_name, '출근 묶음569')
  await mkJob(J2, C1, c1.company_name, '출근 하나569')
  await mkJob(JO, C2, '주식회사 둘째569', '둘째 출근569')
  await mkJob(JX, C3, '남의회사569', '남의 출근569')
  const full = {}
  for (const j of [J1, J2, JO, JX]) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  // 확정 지원 (출퇴근 탭에 사람 줄이 보이게)
  let an = 0
  for (const [uid, job, co] of [[P1, J1, C1], [P2, J1, C1], [P3, J2, C1], [P4, JO, C2], [P5, JO, C2], [P5, JX, C3]]) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[job], user: { id: uid, name: NAME[uid], phone: '0105690000', photo_at: null, member_type: 'worker' } })
    apps.push(aid)
  }
  // 출근 확인 요청 메시지 (근무자가 보낸 것 · requestClockIn과 같은 글 모양): [사람, 공고, 회사, 몇 분 전, 거리]
  const sent = {}
  let mn = 0
  const say = async (uid, job, co, created_at, distance, signal = '📍 출근 확인 요청') => {
    const mid = id('ffffffff', ++mn)
    const title = full[job].title
    const body = `${signal}\n${title} · ${hm(created_at)}에 현장에 도착했는데 위치 확인이 안 돼요${distance != null ? ` (행사장에서 약 ${distance.toLocaleString()}m로 잡힘)` : ' (위치를 못 읽음)'}`
    await rest('messages', 'POST', { id: mid, thread_user_id: uid, sender_id: uid, from_admin: false, company_id: co, job_id: job, body, read_at: null, created_at, job: null, sender: { name: NAME[uid] }, user: { id: uid, name: NAME[uid], phone: '01056900099' } })
    msgs.push(mid)
    return created_at
  }
  sent.p1 = await say(P1, J1, C1, ago(20), 350) // 묶음: 가장 먼저 → 이름·시각
  sent.p2 = await say(P2, J1, C1, ago(10), null) // 묶음
  sent.p3 = await say(P3, J2, C1, ago(5), 1200) // 한 사람 → #att-P3
  sent.p4 = await say(P4, JO, C2, ago(8), 400) // C2: 셈
  sent.p5 = await say(P5, JO, C2, ago(6), 500) // C2: 셈
  await say(P5, JX, C3, ago(4), 90) // C3 (내가 속하지 않은 회사) → C2 숫자에 안 섞임 · C3 칩 없음
  await say(P4, JO, C2, kst(Y, '09:00'), 300) // 어제 요청 → 안 셈 (P4는 오늘 것으로 이미 1명)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); localStorage.setItem('install-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const todo = (p, jid) => p.locator(`[data-todo="arrive-${jid}"]`)
  const chip = (p, name) => p.locator('[data-other-companies] form').filter({ hasText: name })
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
  const clockIn = async (uid, job, co) => {
    const tid = id('dddddddd', atts.length + 1)
    await rest('attendance', 'POST', {
      id: tid, company_id: co, job_id: job, user_id: uid, work_date: today, clock_in: ago(1), clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: '위치 확인 실패 · 출근 확인 요청 승인', source: 'admin',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: full[job],
    })
    atts.push(tid)
  }

  try {
    // ── 1. C1 관리자 홈 ──
    const a = await mk(N, { company: C1 })
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const t1 = todo(a, J1)
    await t1.waitFor({ timeout: 15000 }).catch(() => {})
    const t1Text = one(await t1.innerText().catch(() => ''))
    ok("묶음 줄: '출근 확인 요청 · 출근 묶음569' · 2명", t1Text.startsWith('출근 확인 요청 · 출근 묶음569') && / 2명( ›)?$/.test(t1Text), t1Text)
    const who1 = t1.locator('[data-todo-arrive-who]')
    const who1Text = one(await who1.innerText().catch(() => ''))
    ok(`묶음 이름 줄: '출근하나569 외 1명 · ${hm(sent.p1)} 도착' (가장 먼저 온 사람)`, who1Text === `출근하나569 외 1명 · ${hm(sent.p1)} 도착`, who1Text)
    // 360px: 시각 쪽은 잘리지 않음 · 길게 누르면 잡힌 거리
    const atFits = await who1.locator('span.shrink-0.whitespace-nowrap').evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= e.parentElement.getBoundingClientRect().right + 1).catch(() => false)
    ok('360px: 도착 시각은 잘리지 않음 (이름 쪽이 먼저 줄어듦)', atFits)
    ok('길게 누르면 잡힌 거리', ((await who1.getAttribute('title').catch(() => '')) ?? '') === `${hm(sent.p1)}에 현장에 왔다고 했어요 · 행사장에서 약 350m로 잡힘`, await who1.getAttribute('title').catch(() => ''))
    ok('시각은 파랑 굵게 · data-todo-arrive-at', (await who1.locator(`b.text-brand-700[data-todo-arrive-at="${hm(sent.p1)}"]`).count()) === 1)
    const dot = who1.locator('span[aria-hidden]').first()
    ok('기다리는 중 작은 점 깜빡 (ping)', (await dot.isVisible().catch(() => false)) && (await anim(dot.locator('.animate-ping'))).startsWith('ping'), await anim(dot.locator('.animate-ping')))
    // ✏️ 정기 개선 2026-12-15 09:35: 여럿이면 '출근 요청 n명 모두 처리' 칩으로 (#arrive-all) — 예전: '여럿이면 그날 출퇴근 탭으로 (사람 # 없음)' · href === `…?tab=att&date=${today}`
    ok('여럿이면 그날 출퇴근 탭 \'모두 처리\' 칩으로 (#arrive-all)', (await t1.locator('a').first().getAttribute('href')) === `/admin/jobs/${J1}?tab=att&date=${today}#arrive-all`, await t1.locator('a').first().getAttribute('href').catch(() => ''))
    const t2 = todo(a, J2)
    const who2 = t2.locator('[data-todo-arrive-who]')
    ok(`한 사람 줄: '출근셋569 · ${hm(sent.p3)} 도착' · 1명`, one(await who2.innerText().catch(() => '')) === `출근셋569 · ${hm(sent.p3)} 도착` && / 1명( ›)?$/.test(one(await t2.innerText().catch(() => ''))), one(await t2.innerText().catch(() => '')))
    ok("거리에 쉼표 ('약 1,200m')", /약 1,200m로 잡힘/.test((await who2.getAttribute('title').catch(() => '')) ?? ''), await who2.getAttribute('title').catch(() => ''))
    const href2 = await t2.locator('a').first().getAttribute('href').catch(() => '')
    ok('한 사람이면 출퇴근 탭 그 사람 줄로 (#att-사람)', href2 === `/admin/jobs/${J2}?tab=att&date=${today}#att-${P3}`, href2)
    ok('이름 줄 톡 0.25초', (await anim(who2)) === 'pop 0.25s', await anim(who2))
    ok('다른 회사 공고 줄은 안 보임 (C2·C3)', (await todo(a, JO).count()) === 0 && (await todo(a, JX).count()) === 0)
    const aBody = await a.locator('body').innerText().catch(() => '')
    ok('C1 홈: C2·C3 근무자 이름 안 보임', !aBody.includes('출근넷569') && !aBody.includes('출근오569'))
    // 다른 회사 칩
    const ch = chip(a, '둘째569')
    const ar = ch.locator('[data-other-arrive]')
    ok("C2 칩 '출근 확인 2' (어제 요청 · 남의 회사 요청은 안 셈)", one(await ar.innerText().catch(() => '')) === '출근 확인 2' && (await ar.getAttribute('data-other-arrive').catch(() => '')) === '2', one(await ch.innerText().catch(() => '')))
    ok('숫자 파랑 · 길게 누르면 뜻', (await ar.locator('b.text-brand-700').count()) === 1 && /출근 처리를 기다리는 근무자 2명/.test((await ar.getAttribute('title').catch(() => '')) ?? ''))
    ok('칩 톡 0.25초', (await anim(ar)) === 'pop 0.25s', await anim(ar))
    ok("머리말 '다른 회사에 확인할 일'", one(await a.locator('[data-other-companies] > span').first().innerText().catch(() => '')).endsWith('다른 회사에 확인할 일'))
    ok('내가 속하지 않은 회사 칩은 없음', (await chip(a, '남의회사569').count()) === 0)
    ok('360px: 옆으로 밀리지 않음 (홈)', await noSide(a))
    if (SHOTS) {
      await t1.scrollIntoViewIfNeeded()
      await a.waitForTimeout(400)
      await a.locator('section.card').filter({ has: t1 }).screenshot({ path: `${SHOTS}/569-todo-arrive.png` }).catch(() => {})
      await a.locator('[data-other-companies]').scrollIntoViewIfNeeded()
      await a.locator('[data-other-companies]').screenshot({ path: `${SHOTS}/569-other-arrive.png` }).catch(() => {})
    }

    // ── 2. 한 사람 줄 누르면 → 출퇴근 탭 그 사람 줄 ('현장 도착' 상자 · '출근 처리' 버튼) ──
    await Promise.all([a.waitForURL((u) => u.pathname === `/admin/jobs/${J2}` && u.hash === `#att-${P3}`, { timeout: 20000 }).catch(() => {}), t2.locator('a').first().click()])
    await a.waitForLoadState('networkidle').catch(() => {})
    const row = a.locator(`#att-${P3}`)
    await row.waitFor({ timeout: 10000 }).catch(() => {})
    await a.waitForTimeout(900)
    const inView = await row.evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.height > 0 }).catch(() => false)
    ok('도착: 그 사람 줄이 화면 안', inView)
    ok('도착: 줄 테두리 (data-hash-focus)', (await row.getAttribute('data-hash-focus').catch(() => null)) !== null)
    const rowText = one(await row.innerText().catch(() => ''))
    ok(`그 줄에 '${hm(sent.p3)} 현장 도착' · 출근셋569`, rowText.includes(`${hm(sent.p3)} 현장 도착`) && rowText.includes('출근셋569'), rowText.slice(0, 120))
    ok('360px: 옆으로 밀리지 않음 (출퇴근 탭)', await noSide(a))
    if (SHOTS) await row.screenshot({ path: `${SHOTS}/569-land.png` }).catch(() => {})
    await a.context().close()

    // ── 3. C2 관리자 홈: 그 회사 줄만 · C1 칩 '출근 확인 3' ──
    const c = await mk(N, { company: C2 })
    await c.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const to = todo(c, JO)
    await to.waitFor({ timeout: 15000 }).catch(() => {})
    ok(`C2 줄: '출근넷569 외 1명 · ${hm(sent.p4)} 도착'`, one(await to.locator('[data-todo-arrive-who]').innerText().catch(() => '')) === `출근넷569 외 1명 · ${hm(sent.p4)} 도착`, one(await to.innerText().catch(() => '')))
    const cBody = await c.locator('body').innerText().catch(() => '')
    ok('C2 홈: C1 출근 확인 줄 없음 · C1 사람 이름도 안 보임', (await todo(c, J1).count()) === 0 && (await todo(c, J2).count()) === 0 && !cBody.includes('출근하나569') && !cBody.includes('출근셋569'))
    const c1chip = c.locator('[data-other-companies] form').filter({ has: c.locator('[data-other-arrive]') })
    ok("C1 칩 '출근 확인 3' (공고 2개 · 3명)", (await c1chip.count()) === 1 && one(await c1chip.locator('[data-other-arrive]').innerText().catch(() => '')) === '출근 확인 3', one(await c.locator('[data-other-companies]').innerText().catch(() => '')))
    await c.context().close()

    // ── 4. 자료 분리 점검 36: 다른 회사 대표가 C1 쿠키를 넣어도 C1 줄·이름이 안 보임 ──
    const x = await mk(O, { company: C1 })
    await x.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const xBody = await x.locator('body').innerText().catch(() => '')
    ok('남의 대표: C1 출근 확인 줄 없음', (await todo(x, J1).count()) === 0 && (await todo(x, J2).count()) === 0)
    ok('남의 대표: C1 근무자 이름·공고 이름 안 보임', !xBody.includes('출근하나569') && !xBody.includes('출근셋569') && !xBody.includes('출근 묶음569') && !xBody.includes('출근 하나569'))
    ok('남의 대표: 다른 회사 칩 없음 (속한 회사 1곳)', (await x.locator('[data-other-companies]').count()) === 0)
    ok('남의 대표: 자기 회사 줄은 보임 (대조)', (await todo(x, JX).count()) === 1 && one(await todo(x, JX).locator('[data-todo-arrive-who]').innerText().catch(() => '')).startsWith('출근오569 · '))
    await x.context().close()

    // ── 5. 출근 처리되면 줄어듦: C2 한 명 출근 → C1 홈 칩 '출근 확인 1' · 둘 다 → 칩에서 빠짐 · 그 회사 줄도 한 사람으로 ──
    await clockIn(P4, JO, C2)
    const d = await mk(N, { company: C1 })
    await d.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    ok("C2 한 명 출근 → '출근 확인 1'", one(await chip(d, '둘째569').locator('[data-other-arrive]').innerText().catch(() => '')) === '출근 확인 1', one(await chip(d, '둘째569').innerText().catch(() => '')))
    await clockIn(P5, JO, C2)
    await d.reload({ waitUntil: 'networkidle' })
    ok("다 출근하면 칩에서 '출근 확인'이 빠짐", (await chip(d, '둘째569').locator('[data-other-arrive]').count()) === 0)
    // C1 묶음에서 먼저 온 P1이 출근 → 줄은 P2 한 사람 · 시각은 P2 것 · #att-P2
    await clockIn(P1, J1, C1)
    await d.reload({ waitUntil: 'networkidle' })
    const t1b = todo(d, J1)
    ok(`먼저 온 사람이 출근 → '출근둘569 · ${hm(sent.p2)} 도착' · #att-P2`, one(await t1b.locator('[data-todo-arrive-who]').innerText().catch(() => '')) === `출근둘569 · ${hm(sent.p2)} 도착` && (await t1b.locator('a').first().getAttribute('href').catch(() => '')) === `/admin/jobs/${J1}?tab=att&date=${today}#att-${P2}`, one(await t1b.innerText().catch(() => '')))
    ok("위치를 못 읽었으면 '위치를 못 읽음'", ((await t1b.locator('[data-todo-arrive-who]').getAttribute('title').catch(() => '')) ?? '').endsWith('위치를 못 읽음'))
    await d.context().close()

    // ── 6. 움직임 줄이기 ──
    for (const t of atts.splice(0)) await rest(`attendance?id=eq.${t}`, 'DELETE').catch(() => {})
    const r = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await r.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await todo(r, J1).waitFor({ timeout: 15000 }).catch(() => {})
    const rm = [await anim(chip(r, '둘째569').locator('[data-other-arrive]')), await anim(todo(r, J1).locator('[data-todo-arrive-who]'))]
    ok('움직임 줄이기: 칩·이름 줄 톡 없음', rm.every((v) => v.startsWith('none')), rm.join(' | '))
    ok('움직임 줄이기: 깜빡이는 점 숨김', !(await todo(r, J1).locator('[data-todo-arrive-who] span[aria-hidden]').first().isVisible().catch(() => true)))
    await r.context().close()

    // ── 7. 근무자 요청 알림 주소 (소스 확인) ──
    const src = fs.readFileSync(path.join(__dirname, '../../src/app/actions/worker.ts'), 'utf8')
    const fn = src.slice(src.indexOf('export async function requestClockIn'), src.indexOf('export async function requestClockIn') + 3500)
    ok("출근 확인 요청 알림 → '…&date=오늘#att-사람'", fn.includes('url: `/admin/jobs/${jobId}?tab=att&date=${r.today}#att-${user.id}`'))
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const x of atts) await rest(`attendance?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of msgs) await rest(`messages?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of [J1, J2, JO, JX]) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [P1, P2, P3, P4, P5, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const x of [C2, C3]) await rest(`companies?id=eq.${x}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch569: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
