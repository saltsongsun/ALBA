// 묶음 678 (정기 개선 2026-12-29 21:35) — 공고 목록 '내 다른 회사 · 행사' 카드도 '행사 끝날 때까지' 공고를 관리자 홈과 같은 기준으로 + 운영센터 회색 자리
//  ① 다른 회사 '행사 끝날 때까지' 공고 · 예정 끝 지남(3시간 안) · 버튼 안 받음 → 주황 'HH:MM 끝 · 근무 중 n명' 대신 초록 '근무 중 n명' (근무 중 줄과 같이 맨 위)
//     · 막대는 좁은 모양(글자는 화면 읽기용) '예정 HH:MM 지남' · 같은 사람이 남의 회사 공고로 받은 버튼은 안 셈
//  ② 대조: 보통 공고 · 버튼 받음 · 여러 명 중 한 명만 버튼 받음 → 주황 줄 그대로 (끝날 때까지 공고는 글만 '예정 HH:MM 지남') · 남의 회사 공고·대표는 안 보임
//  ③ 운영센터(/ops)로 갈 때 그 화면 모양 회색 자리 (숫자 칸 4 · 막대 7 · 움직임 줄이기면 멈춤) · 주인 아닌 관리자는 404 그대로
// 가짜 DB 자료만 씀 (실제 DB 안 건드림 · 새로 만든 사람은 전화번호 없음) · 끝나면 만든 자료 지움
// node scripts/qa/batch678.cjs <default 앱> <default 가짜> <shots>   ✏️ 정기 개선 2026-12-29 21:35 (새 파일)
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x678000000000 + RUN * 0x100 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3), C4 = id('99999999', 4)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4, 5, 6].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P4, P5, P6] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['열림가678', '보통나678', '버튼다678', '섞임라678', '섞임마678', '남의바678'][i]]))
const [JP, JX, JQ, JS, JM, JO] = [1, 2, 3, 4, 5, 6].map((n) => id('cccccccc', n))
const TITLE = { [JP]: '넷째 열림678', [JX]: '넷째 열림 남의버튼678', [JQ]: '넷째 보통678', [JS]: '넷째 버튼678', [JM]: '넷째 섞임678', [JO]: '남의 열림678' }
const CO2 = '둘째상사678', CO4 = '넷째상사678', CO3 = '남의회사678'
const OPEN = { label: '종료 시각', value: '행사 끝날 때까지' }
const ASK = (t) => `🏁 근무 종료 확인\n${t} · 일이 끝났으면 근무 종료를 눌러 주세요\n::b:clock-out::`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

;(async () => {
  const now = kmin()
  if (now < 330 || now > 1430) {
    console.log('SKIP  KST 05:30 전 · 23:50 뒤라 오늘 안에 예정 종료 1시간 지난 근무를 만들 수 없음')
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
  const cos = [C2, C3, C4], users = [N, O, ...PS], members = [], jobs = [], apps = [], atts = [], msgs = []

  // 둘째상사678 (N이 지금 보는 회사) · 넷째상사678 (N의 다른 회사 · 공고는 여기) · 남의회사678 (O만 · N은 아님)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: CO2, verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C4, company_name: CO4, verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: CO3, verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '둘째대표678', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표678', phone: null, is_super: false })
  for (const [co, uid] of [[C2, N], [C4, N], [C3, O]]) {
    const r = await rest('company_members', 'POST', { company_id: co, user_id: uid, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
    members.push([co, uid]); void r
  }
  for (const uid of PS)
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: null, emergency_phone: null, nickname: null, photo_at: null, bank_account_enc: null, careers: [], is_super: false, created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, daily_wage: null, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', early_clamp: false, audience: 'worker', headcount: 3 }
  const full = {}
  const past = { start_time: `${hm(now - 300)}:00`, end_time: `${hm(now - 60)}:00` }
  const mkJob = async (jid, co, o) => {
    const coName = co === C4 ? CO4 : CO3
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: coName, verified: true }, title: TITLE[jid], created_by: co === C4 ? N : O, status: 'open', start_date: T, end_date: T, round_unit: 1, conditions: [], day_times: null, hidden_fields: [], ...past, ...o })
    jobs.push(jid)
    full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
  }
  await mkJob(JP, C4, { conditions: [OPEN] })
  await mkJob(JX, C4, { conditions: [OPEN] })
  await mkJob(JQ, C4, {})
  await mkJob(JS, C4, { conditions: [OPEN] })
  await mkJob(JM, C4, { conditions: [OPEN] })
  await mkJob(JO, C3, { conditions: [OPEN] })
  // 지금 보는 회사(둘째상사678)에 지난 공고 하나 (처음 시작한 회사면 이 카드를 안 보여 줌 — 예전 그대로)
  const JD = id('cccccccc', 9)
  TITLE[JD] = '둘째 지난678'
  await rest('jobs', 'POST', { ...jb, ...pay, id: JD, company_id: C2, company: { company_name: CO2, verified: true }, title: TITLE[JD], created_by: N, status: 'closed', start_date: kday(-3), end_date: kday(-3), round_unit: 1, conditions: [], day_times: null, hidden_fields: [], start_time: '10:00:00', end_time: '15:00:00' })
  jobs.push(JD)
  let an = 0, tn = 0, mn = 0
  const mkLive = async (uid, jid, co, inMin) => {
    const aid = id('ffffffff', ++an)
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[jid] })
    apps.push(aid)
    const tid = id('dddddddd', ++tn)
    atts.push(tid)
    await rest('attendance', 'POST', {
      id: tid, company_id: co, job_id: jid, user_id: uid, work_date: T, clock_in: ago(inMin), clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[jid],
    })
  }
  const ask = async (uid, jid, co, mins) => {
    const mid = id('abababab', ++mn)
    await rest('messages', 'POST', { id: mid, thread_user_id: uid, sender_id: co === C4 ? N : O, from_admin: true, job_id: jid, company_id: co, body: ASK(TITLE[jid]), read_at: null, created_at: ago(mins), user: { id: uid, name: NAME[uid], phone: null, photo_at: null, member_type: 'worker' } })
    msgs.push(mid)
  }
  await mkLive(P1, JP, C4, 295)
  await mkLive(P6, JX, C4, 295)
  await mkLive(P2, JQ, C4, 295)
  await mkLive(P3, JS, C4, 295)
  await mkLive(P4, JM, C4, 295)
  await mkLive(P5, JM, C4, 295)
  await mkLive(P6, JO, C3, 295)
  // 버튼 받음 (그 회사 문의함 · 출근 뒤): JS의 다다678 · JM의 섞임마678 (섞임라678은 아직)
  await ask(P3, JS, C4, 10)
  await ask(P5, JM, C4, 10)
  // 같은 사람(P6)이 남의 회사(C3) 공고 JO로 받은 버튼 → 넷째상사 JX 기록에는 안 셈 (JX는 계속 조용)
  //   (공고가 달린 글은 실제 DB에서도 그 공고 회사 글이 되므로, 다른 회사 공고로 보냄)
  await ask(P6, JO, C3, 10)
  const due = hm(now - 60)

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
  const rowOf = (p, jid) => p.locator(`[data-other-jobs-row]:has([title="${TITLE[jid]}"])`)
  const rowsOf = (p) =>
    p.$$eval('[data-other-jobs-row]', (els) =>
      els.map((el) => ({
        t: el.querySelector('span.font-bold[title]')?.getAttribute('title'),
        state: el.getAttribute('data-other-jobs-row'),
        calm: el.hasAttribute('data-other-jobs-calm'),
        st: (el.querySelector('[data-other-jobs-state]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
        green: !!el.querySelector('[data-other-jobs-state] .text-emerald-700'),
        amber: !!el.querySelector('[data-other-jobs-state] .text-amber-700'),
        ping: !!el.querySelector('[data-other-jobs-state] .animate-ping'),
        track: el.querySelector('[data-day-track]')?.getAttribute('data-day-track') ?? null,
        eo: !!el.querySelector('[data-day-track-end-open]'),
        eoOver: (el.querySelector('[data-day-track] .sr-only')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
      })),
    )

  try {
    // ══ ① 다른 회사 '행사 끝날 때까지' 공고 · 예정 끝 1시간 지남 · 버튼 안 받음 → 근무 중 줄 ══
    {
      const p = await mk(N, { company: C2 })
      await p.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
      await p.waitForSelector('[data-other-jobs]', { timeout: 15000 }).catch(() => {})
      const rows = await rowsOf(p)
      const by = Object.fromEntries(rows.map((r) => [r.t, r]))
      const rp = by[TITLE[JP]], rx = by[TITLE[JX]], rq = by[TITLE[JQ]], rs = by[TITLE[JS]], rm = by[TITLE[JM]]
      ok("카드 '내 다른 회사 · 행사'에 넷째상사 공고 5개", rows.length === 5 && [rp, rx, rq, rs, rm].every(Boolean), JSON.stringify(rows.map((r) => r.t)))
      ok('남의 회사(내가 관리자 아님) 공고는 없음', !by[TITLE[JO]] && !one(await p.textContent('[data-other-jobs]').catch(() => '')).includes('남의 열림678'))
      if (rp) {
        ok("끝날 때까지 · 버튼 안 받음: 줄 상태 '근무 중' (calm 표시)", rp.state === 'live' && rp.calm, `${rp.state} calm=${rp.calm}`)
        ok("글: 초록 '근무 중 1명' + 점 깜빡임 (주황 'HH:MM 끝' 아님)", rp.green && rp.ping && !rp.amber && /근무 중 1명/.test(rp.st) && !/끝/.test(rp.st), rp.st)
        ok("막대: 끝날 때까지 모양 · 화면 읽기 글 '예정 HH:MM 지남'", rp.eo && rp.track === 'over' && rp.eoOver === `예정 ${due} 지남`, `${rp.track} ${rp.eoOver}`)
      }
      if (rx) ok('같은 사람이 남의 회사 공고로 받은 버튼은 안 셈 → 여전히 근무 중 줄', rx.state === 'live' && rx.calm && rx.green, `${rx.state} ${rx.st}`)
      if (rq) ok("대조 · 보통 공고: 예전 그대로 주황 'HH:MM 끝 · 근무 중 1명' · 막대 없음", rq.state === 'over' && !rq.calm && rq.amber && one(rq.st) === `${due} 끝 · 근무 중 1명` && rq.track === null, rq.st)
      if (rs) ok("대조 · 버튼 받음: 주황 줄 · 글 '예정 HH:MM 지남 · 근무 중 1명'", rs.state === 'over' && !rs.calm && rs.amber && one(rs.st) === `예정 ${due} 지남 · 근무 중 1명`, rs.st)
      if (rm) ok('대조 · 두 명 중 한 명만 버튼 받음: 주황 줄 (모두 조용할 때만 근무 중)', rm.state === 'over' && !rm.calm && /근무 중 2명/.test(rm.st), rm.st)
      // 순서: 근무 중 줄(조용한 두 줄)이 맨 위
      const order = rows.map((r) => r.state)
      ok('근무 중 줄이 맨 위 (live → over)', order[0] === 'live' && order[1] === 'live' && order.slice(2).every((s) => s === 'over'), order.join(','))
      const sum = one(await p.textContent('[data-other-jobs-sum]').catch(() => ''))
      ok("머리 숫자 '오늘 5 · 내일 0' 그대로", /오늘 5/.test(sum) && /내일 0/.test(sum), sum)
      ok('360px: 옆으로 안 밀림', await noSide(p))
      const subH = await rowOf(p, JP).locator('[data-other-jobs-sub]').evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 99)
      ok('근무 중 줄 둘째 줄이 한 줄', subH <= 20, String(subH))
      await shot(p, '1-other-jobs-calm', p.locator('[data-other-jobs]'))
      // 누르면 그 회사로 바꾸고 그 공고 출퇴근 탭 (예전 그대로)
      await Promise.all([
        p.waitForURL((u) => u.pathname === `/admin/jobs/${JP}`, { timeout: 15000 }).catch(() => {}),
        rowOf(p, JP).locator('button').click(),
      ])
      const u = new URL(p.url())
      ok('줄을 누르면 넷째상사로 바꾸고 그 공고 출퇴근 탭', u.pathname === `/admin/jobs/${JP}` && u.searchParams.get('tab') === 'att', p.url().replace(D, ''))
      await p.context().close()
    }

    // ══ ② 남의 회사 대표: 이 카드 자체가 없음 (넷째상사 회원 아님) ══
    {
      const p = await mk(O, { company: C3 })
      await p.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
      ok('남의 회사 대표: 넷째상사 공고 안 보임', (await p.locator(`[data-other-jobs-row]:has([title="${TITLE[JP]}"])`).count()) === 0)
      await p.context().close()
    }

    // ══ ③ 움직임 줄이기: 조용한 줄의 깜빡이는 점·막대 자라기 멈춤 ══
    {
      const p = await mk(N, { company: C2, reduce: true })
      await p.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
      await p.waitForSelector('[data-other-jobs]', { timeout: 15000 }).catch(() => {})
      const an2 = await rowOf(p, JP)
        .evaluate((el) => [el.querySelector('[data-other-jobs-state] .animate-ping'), el.querySelector('[data-day-track] > span > span')].map((e) => (e ? getComputedStyle(e).animationName : '?')).join(','))
        .catch(() => '?')
      ok('움직임 줄이기: 점 깜빡임·막대 자라기 없음', an2 === 'none,none', an2)
      await p.context().close()
    }

    // ══ ④ 운영센터 회색 자리 ══
    {
      const p = await mk(A)
      await p.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
      await p.route('**/ops**', async (route) => {
        const q = route.request()
        if (q.headers()['next-router-prefetch'] || new URL(q.url()).pathname !== '/ops') return route.continue()
        await new Promise((res) => setTimeout(res, 1500))
        route.continue().catch(() => {})
      })
      await p.locator('nav[data-admin-tabbar] button').last().click().catch(() => {})
      await p.locator('[data-admin-more] a[href="/ops"]').click({ timeout: 5000 }).catch(() => {})
      const S = p.locator('[data-skeleton="ops"]')
      const seen = await S.waitFor({ timeout: 4000 }).then(() => true, () => false)
      ok('운영센터로 갈 때: 운영센터 모양 회색 자리 (ops)', seen)
      if (seen) {
        ok('회색 자리: 숫자 칸 4개 · 방문 막대 7칸 · 지금 할 일 두 줄', (await S.locator('[data-skeleton-ops-tiles] > div').count()) === 4 && (await S.locator('[data-skeleton-ops-bars] > div').count()) === 7 && (await S.locator('[data-skeleton-ops-todo] > div').count()) === 2)
        ok('이름표: 운영센터 불러오는 중', (await S.getAttribute('aria-label')) === '운영센터 불러오는 중' && (await S.getAttribute('aria-busy')) === 'true')
        ok('머리줄(운영센터)은 그대로 보임', (await p.locator('[data-ops-header]').count()) === 1)
        ok('회색 자리: 360px 옆으로 안 밀림', await noSide(p))
        const an = await S.evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
        ok('회색 자리: 숨 쉬듯 밝아짐 (skeleton-pulse)', /skeleton-pulse/.test(an), an)
        if (SHOTS) await p.screenshot({ path: `${SHOTS}/2-ops-skeleton.png`, clip: { x: 0, y: 0, width: 360, height: 640 } }).catch(() => {})
      }
      await p.unroute('**/ops**')
      await S.waitFor({ state: 'detached', timeout: 20000 }).catch(() => {})
      ok('다 불러오면 회색 자리 사라지고 운영센터 화면', (await S.count()) === 0 && (await p.locator('[data-ops]').count()) === 1 && (await p.locator('[data-ops-tile]').count()) === 4)
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/3-ops-loaded.png`, clip: { x: 0, y: 0, width: 360, height: 640 } }).catch(() => {})
      await p.context().close()
      const stA = await fetch(`${D}/ops`, { headers: { cookie: `alba_session=${cookie(A)}` }, redirect: 'manual' }).then((x) => x.status).catch(() => 0)
      const stN = await fetch(`${D}/ops`, { headers: { cookie: `alba_session=${cookie(N)}` }, redirect: 'manual' }).then((x) => x.status).catch(() => 0)
      ok('주인: /ops 200 그대로', stA === 200, String(stA))
      ok('주인 아닌 관리자: /ops 404 그대로 (회색 자리가 생겨도)', stN === 404, String(stN))
    }

    // ══ ⑤ 움직임 줄이기: 회색 자리 반짝임 멈춤 ══
    {
      const p = await mk(A, { reduce: true })
      await p.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
      await p.route('**/ops**', async (route) => {
        const q = route.request()
        if (q.headers()['next-router-prefetch'] || new URL(q.url()).pathname !== '/ops') return route.continue()
        await new Promise((res) => setTimeout(res, 1500))
        route.continue().catch(() => {})
      })
      await p.locator('nav[data-admin-tabbar] button').last().click().catch(() => {})
      await p.locator('[data-admin-more] a[href="/ops"]').click({ timeout: 5000 }).catch(() => {})
      const S = p.locator('[data-skeleton="ops"]')
      //   회색 자리가 아주 잠깐만 보일 수 있어 — 보이면 그걸, 못 잡으면 같은 .skeleton 칸을 잠깐 그려서 확인
      let seen = await S.waitFor({ timeout: 4000 }).then(() => true, () => false)
      let an = seen ? await S.evaluate((el) => `${getComputedStyle(el).animationName}|${getComputedStyle(el).animationDuration}`).catch(() => '?') : ''
      //   ✏️ 정기 개선 2026-12-29 22:35: 읽는 순간 회색 자리가 사라지면 빈 값('|')이 나와서 — 그때도 아래 같은 .skeleton 칸 확인으로 (예전: seen이면 그 값 그대로 비교)
      if (an === '|' || an === '?') seen = false
      if (!seen)
        an = await p.evaluate(() => {
            const d = document.createElement('div')
            d.className = 'skeleton'
            document.body.appendChild(d)
            const v = `${getComputedStyle(d).animationName}|${getComputedStyle(d).animationDuration}`
            d.remove()
            return v
          })
      ok('움직임 줄이기: 회색 자리 반짝임 멈춤', /^none|\|1e-05s|\|0s/.test(an), `${seen ? 'ops' : 'class'} ${an}`)
      await p.unroute('**/ops**')
      await p.context().close()
    }

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const m of msgs) await rest(`messages?id=eq.${m}`, 'DELETE')
    for (const t of atts) await rest(`attendance?id=eq.${t}`, 'DELETE')
    for (const a of apps) await rest(`applications?id=eq.${a}`, 'DELETE')
    for (const j of jobs) await rest(`jobs?id=eq.${j}`, 'DELETE')
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    for (const u of users) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of cos) await rest(`companies?id=eq.${c}`, 'DELETE')
  }
  console.log(`\nfails=${fails}`)
  process.exit(fails ? 1 : 0)
})()
