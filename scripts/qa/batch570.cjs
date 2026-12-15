// ✏️ 묶음 570 (정기 개선 2026-12-15 09:35 KST) — 새 파일
// 기능 · 출퇴근 탭 '📍 출근 요청 n명 모두 처리' (app/actions/admin.ts approveArrivalAll · AttTab)
//   그날 기록 없이 출근 확인을 요청한 사람이 2명 이상이면 할 일 줄 맨 앞에 칩 · 두 번 눌러 처리 · 각자 요청한 시각으로 출근 기록
//   한 사람씩 처리와 같은 규칙: 이 회사·이 공고 글만 · 그날 확정자만 · 이미 기록 있으면 건너뜀 · 그 시각 다른 공고 기록이 있으면 건너뜀
//   근무자마다 '✅ 출근 처리됐어요' (자기 요청 시각) · 사람마다 활동 기록 attendance.arrive_ok
// 기능 · 관리자 홈 '출근 확인 요청' 줄(여러 명) → 출퇴근 탭 그 칩으로 (#arrive-all · 테두리)
// 디자인 · 사람 카드 '현장 도착' 상자에 'n분째 기다려요' (오늘만 · 10분 넘으면 주황) · 칩 톡 0.25초 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 자료 분리 점검 37: 다른 회사 대표 · 같은 사람이 다른 회사를 보고 있을 때 가짜로 불러도 기록이 안 생김 · 남의 회사 공고로 보낸 요청은 처리 안 함
// node scripts/qa/batch570.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5700000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const [P1, P2, P3, P4, P5, P6] = [1, 2, 3, 4, 5, 6].map((n) => id('bbbbbbbb', n))
const NAME = { [P1]: '요청하나570', [P2]: '요청둘570', [P3]: '요청셋570', [P4]: '요청넷570', [P5]: '요청오570', [P6]: '요청육570' }
const [J1, J2, JX] = [1, 2, 3].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const Y = addDays(today, -1)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const midnight = Date.parse(kst(today, '00:00'))
// 오늘 0시 직후에 돌려도 '오늘' 글이 되게 (자정 바로 뒤면 0시 넘어서부터 차례로)
const ago = (min) => new Date(Math.max(Date.now() - min * 60e3, midnight + (60 - min) * 1000 + 60e3)).toISOString()
const hm = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(11, 16)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || '') }
    },
    { id: idOf(file, name), args },
  )

;(async () => {
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], atts = [], msgs = []
  const msgsBefore = new Set(((await rest('messages')) ?? []).map((m) => m.id))
  const logsBefore = new Set(((await rest('audit_logs')) ?? []).map((l) => l.id))

  // ── 준비: 보통 관리자 N (C1·C2) · 다른 회사 대표 O (C3만) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째570', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사570', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자570', phone: '01057000001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표570', phone: '01057000002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of [P1, P2, P3, P4, P5, P6].entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `0105700001${n}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at }
  const mkJob = (jid, co, coName, title, start = today) =>
    rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: coName }, title, created_by: co === C3 ? O : N, status: 'open', start_date: start, end_date: today, start_time: '00:00:00', end_time: '23:59:00' })
  await mkJob(J1, C1, c1.company_name, '출근 모두570', Y) // 어제~오늘 (지난 날 화면 확인용)
  await mkJob(J2, C1, c1.company_name, '다른 현장570')
  await mkJob(JX, C3, '남의회사570', '남의 현장570')
  const full = {}
  for (const j of [J1, J2, JX]) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0
  // P1·P2·P3·P4·P6: J1 확정 · P5: J1 지원만 (확정 아님) · P4: J2도 확정 (거기서 근무 중) · P5: 남의 회사 JX 확정
  for (const [uid, job, co, status] of [[P1, J1, C1, 'approved'], [P2, J1, C1, 'approved'], [P3, J1, C1, 'approved'], [P4, J1, C1, 'approved'], [P5, J1, C1, 'applied'], [P6, J1, C1, 'approved'], [P4, J2, C1, 'approved'], [P5, JX, C3, 'approved']]) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: job, user_id: uid, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[job], user: { id: uid, name: NAME[uid], phone: '0105700000', photo_at: null, member_type: 'worker' } })
    apps.push(aid)
  }
  const clockIn = async (uid, job, co, clock_in, note = null) => {
    const tid = id('dddddddd', atts.length + 1)
    await rest('attendance', 'POST', {
      id: tid, company_id: co, job_id: job, user_id: uid, work_date: today, clock_in, clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note, source: 'gps',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: full[job],
    })
    atts.push(tid)
  }
  // 출근 확인 요청 글 (근무자가 보낸 것 · requestClockIn과 같은 모양)
  let mn = 0
  const sent = {}
  const say = async (uid, job, co, created_at, distance) => {
    const mid = id('ffffffff', ++mn)
    const body = `📍 출근 확인 요청\n${full[job].title} · ${hm(created_at)}에 현장에 도착했는데 위치 확인이 안 돼요${distance != null ? ` (행사장에서 약 ${distance.toLocaleString()}m로 잡힘)` : ' (위치를 못 읽음)'}`
    await rest('messages', 'POST', { id: mid, thread_user_id: uid, sender_id: uid, from_admin: false, company_id: co, job_id: job, body, read_at: null, created_at, job: null, sender: { name: NAME[uid] }, user: { id: uid, name: NAME[uid], phone: '01057000099' } })
    msgs.push(mid)
    return created_at
  }
  sent.p1 = await say(P1, J1, C1, ago(20), 350) // 처리 · 20분째 (주황)
  sent.p2 = await say(P2, J1, C1, ago(5), null) // 처리 · 5분째
  sent.p3 = await say(P3, J1, C1, ago(15), 200) // 이미 출근 기록 있음 → 건너뜀
  sent.p4 = await say(P4, J1, C1, ago(8), 400) // 그 시각 J2에서 근무 중 → 건너뜀 (이름으로 알림)
  sent.p5 = await say(P5, J1, C1, ago(7), 100) // 확정 아님 → 건너뜀
  await say(P6, JX, C3, ago(9), 120) // 남의 회사 공고(JX)로 보낸 요청 → J1에서는 안 셈 (P6은 J1 확정자지만 J1 요청은 없음)
  await say(P1, J1, C1, kst(Y, '09:00'), 300) // 어제 글 → 오늘 처리엔 안 셈 · 어제 화면엔 한 사람 상자
  await clockIn(P3, J1, C1, ago(2))
  await clockIn(P4, J2, C1, ago(60))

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
  const ATT = `${D}/admin/jobs/${J1}?tab=att&date=${today}`
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
  const myAtts = async () => ((await rest(`attendance?job_id=eq.${J1}`)) ?? []).filter((x) => x.work_date === today)
  const newLogs = async () => ((await rest('audit_logs')) ?? []).filter((l) => !logsBefore.has(l.id) && l.action === 'attendance.arrive_ok')

  try {
    ok('점검 준비: 서버 주소를 찾음', !!idOf('admin', 'approveArrivalAll'))

    // ── 1. 자료 분리 점검 37 (먼저): 가짜로 불러도 기록이 안 생김 ──
    // (a) 다른 회사 대표가 C1 쿠키를 넣고 C1 공고로
    const x = await mk(O, { company: C1 })
    await x.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await call(x, 'admin', 'approveArrivalAll', [J1, today])
    // (b) 같은 관리자 N이 지금 C2를 보고 있을 때 C1 공고로 (지난 탭)
    const n2 = await mk(N, { company: C2 })
    await n2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await call(n2, 'admin', 'approveArrivalAll', [J1, today])
    // (c) 날짜 모양이 틀림
    const n1 = await mk(N, { company: C1 })
    await n1.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await call(n1, 'admin', 'approveArrivalAll', [J1, '2026-13-99'])
    const after1 = await myAtts()
    ok('남의 대표·다른 회사를 보는 중·틀린 날짜: J1 기록이 하나도 안 생김 (P3 것만)', after1.length === 1 && after1[0].user_id === P3, after1.map((a) => NAME[a.user_id]).join(','))
    ok('가짜 호출: 근무자에게 알림 안 감 · 활동 기록 없음', ((await rest('messages')) ?? []).filter((m) => !msgsBefore.has(m.id) && m.from_admin && String(m.body).includes('출근 처리됐어요')).length === 0 && (await newLogs()).length === 0)
    const xBody = one(await x.locator('body').innerText().catch(() => ''))
    ok('남의 대표 홈: C1 요청 이름 안 보임', !xBody.includes('요청하나570') && !xBody.includes('출근 모두570'))
    await x.context().close()
    await n2.context().close()
    await n1.context().close()

    // ── 2. 관리자 홈 → 출퇴근 탭 칩으로 (#arrive-all) ──
    const a = await mk(N, { company: C1 })
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const todo = a.locator(`[data-todo="arrive-${J1}"]`)
    await todo.waitFor({ timeout: 15000 }).catch(() => {})
    const href = await todo.locator('a').first().getAttribute('href').catch(() => '')
    ok('홈 줄(여러 명) → …&date=오늘#arrive-all', href === `/admin/jobs/${J1}?tab=att&date=${today}#arrive-all`, href)
    await Promise.all([a.waitForURL((u) => u.pathname === `/admin/jobs/${J1}` && u.hash === '#arrive-all', { timeout: 20000 }).catch(() => {}), todo.locator('a').first().click()])
    await a.waitForLoadState('networkidle').catch(() => {})
    const form = a.locator('#arrive-all')
    await form.waitFor({ timeout: 10000 }).catch(() => {})
    await a.waitForTimeout(900)
    ok('도착: 칩이 화면 안 · 테두리 (data-hash-focus)', (await form.evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0 }).catch(() => false)) && (await form.getAttribute('data-hash-focus').catch(() => null)) !== null)

    // ── 3. 칩 모양 ──
    const btn = form.locator('button')
    ok("칩: '📍 출근 요청 3명 모두 처리' (기록 있는 사람·확정 아닌 사람·남의 회사 공고 요청은 안 셈)", one(await btn.innerText().catch(() => '')) === '📍 출근 요청 3명 모두 처리' && (await form.getAttribute('data-arrive-all').catch(() => '')) === '3', one(await btn.innerText().catch(() => '')))
    const row = form.locator('xpath=..')
    ok('칩은 할 일 줄 맨 앞 · 진한 색 (chip-primary)', (await row.locator('> *').first().getAttribute('id').catch(() => '')) === 'arrive-all' && /chip-primary/.test((await btn.getAttribute('class').catch(() => '')) ?? ''))
    ok('칩 톡 0.25초', (await anim(form)) === 'pop 0.25s', await anim(form))
    ok('360px: 옆으로 밀리지 않음 (출퇴근 탭)', await noSide(a))
    // 'n분째 기다려요'
    const wait = async (uid) => {
      const el = a.locator(`#att-${uid} [data-arrive-wait-min]`)
      return { n: Number(await el.getAttribute('data-arrive-wait-min').catch(() => -1)), text: one(await el.innerText().catch(() => '')), cls: (await el.getAttribute('class').catch(() => '')) ?? '' }
    }
    const minsOf = (iso) => Math.floor((Date.now() - Date.parse(iso)) / 60e3)
    const w1 = await wait(P1)
    ok(`P1 '${minsOf(sent.p1)}분째 기다려요' · 10분 넘어 주황`, Math.abs(w1.n - minsOf(sent.p1)) <= 1 && w1.text === `${w1.n}분째 기다려요` && (w1.n >= 10 ? /bg-amber-100/.test(w1.cls) : !/amber/.test(w1.cls)), `${w1.text} ${w1.cls}`)
    const w2 = await wait(P2)
    ok(`P2 '${minsOf(sent.p2)}분째 기다려요' · 10분 안이면 주황 아님`, Math.abs(w2.n - minsOf(sent.p2)) <= 1 && (w2.n < 1 ? w2.text === '방금 요청' : w2.text === `${w2.n}분째 기다려요`) && (w2.n >= 10 ? /amber/.test(w2.cls) : !/amber/.test(w2.cls)), `${w2.text} ${w2.cls}`)
    ok('기존 줄 그대로: P1 상자 \'현장 도착 · 위치 확인 실패 (약 350m로 잡힘)\' + 한 사람 \'출근 처리\' 버튼', /현장 도착 · 위치 확인 실패 \(약 350m로 잡힘\)/.test(one(await a.locator(`#att-${P1}`).innerText().catch(() => ''))) && (await a.locator(`#att-${P1} button`).filter({ hasText: `${hm(sent.p1)} 출근 처리` }).count()) === 1)
    ok('기록 있는 P3 줄엔 기다림 표시 없음', (await a.locator(`#att-${P3} [data-arrive-wait-min]`).count()) === 0)
    if (SHOTS) {
      await a.evaluate(() => scrollTo(0, 0))
      await form.scrollIntoViewIfNeeded()
      await a.waitForTimeout(400)
      await a.screenshot({ path: `${SHOTS}/570-chip.png` }).catch(() => {})
      await a.locator(`#att-${P1}`).scrollIntoViewIfNeeded()
      await a.locator(`#att-${P1}`).screenshot({ path: `${SHOTS}/570-wait.png` }).catch(() => {})
      await form.scrollIntoViewIfNeeded()
    }

    // ── 4. 두 번 눌러 처리 ──
    await btn.click()
    ok("첫 누름: '3명 모두 각자 요청한 시각으로 출근 처리할까요?' (아직 안 함)", one(await btn.innerText().catch(() => '')).includes('3명 모두 각자 요청한 시각으로 출근 처리할까요?') && (await myAtts()).length === 1, one(await btn.innerText().catch(() => '')))
    await Promise.all([a.waitForURL((u) => u.searchParams.has('m'), { timeout: 20000 }).catch(() => {}), btn.click()])
    await a.waitForLoadState('networkidle').catch(() => {})
    const m = new URL(a.url()).searchParams.get('m') ?? ''
    ok("안내: '2명을 각자 요청한 시각으로 출근 처리했어요. (… 2명은 건너뜀) 다른 공고에 근무 기록이 있는 요청넷570님은 넣지 않았어요.'", m === '2명을 각자 요청한 시각으로 출근 처리했어요. (이미 기록이 있거나 이날 근무가 아닌 2명은 건너뜀) 다른 공고에 근무 기록이 있는 요청넷570님은 넣지 않았어요.', m)
    const after = await myAtts()
    const of = (uid) => after.find((r) => r.user_id === uid)
    ok('P1·P2만 새로 출근 (P3는 원래 것 하나 · P4·P5·P6 없음)', !!of(P1) && !!of(P2) && after.filter((r) => r.user_id === P3).length === 1 && !of(P4) && !of(P5) && !of(P6), after.map((r) => NAME[r.user_id]).join(','))
    ok('출근 시각 = 각자 요청한 시각', of(P1)?.clock_in === sent.p1 && of(P2)?.clock_in === sent.p2, `${of(P1)?.clock_in} ${of(P2)?.clock_in}`)
    ok("기록 메모·출처: '위치 확인 실패 · HH:MM 출근 확인 요청 승인' · admin", of(P1)?.note === `위치 확인 실패 · ${hm(sent.p1)} 출근 확인 요청 승인` && of(P2)?.source === 'admin' && of(P1)?.company_id === C1, of(P1)?.note)
    const tells = ((await rest('messages')) ?? []).filter((x) => !msgsBefore.has(x.id) && x.from_admin && String(x.body).includes('출근 처리됐어요'))
    const tellOf = (uid) => tells.find((t) => t.thread_user_id === uid)
    ok("근무자마다 '✅ 출근 처리됐어요 · 출근 모두570 · 자기 시각' (이 회사 이름으로 · 둘만)", tells.length === 2 && String(tellOf(P1)?.body).includes(`출근 모두570 · ${hm(sent.p1)} 출근으로 기록했어요`) && String(tellOf(P2)?.body).includes(`${hm(sent.p2)} 출근으로`) && tells.every((t) => t.company_id === C1 && t.job_id === J1), tells.map((t) => one(t.body).slice(0, 60)).join(' | '))
    const logs = await newLogs()
    ok('활동 기록 attendance.arrive_ok 사람마다 (P1·P2 · 회사 C1)', logs.length === 2 && logs.every((l) => l.company_id === C1) && new Set(logs.map((l) => l.target_user_id)).size === 2 && logs.some((l) => l.target_user_id === P1 && l.detail === `${today} ${hm(sent.p1)}`), logs.map((l) => `${l.target_user_id?.slice(-2)} ${l.detail}`).join(' | '))
    ok('남의 회사 공고로 요청한 P6·확정 아닌 P5에겐 알림 없음', !tellOf(P5) && !tellOf(P6))
    // 처리 뒤: 남은 요청 1명(P4) → 칩 없음 (한 명은 카드 버튼으로)
    ok('처리 뒤 남은 요청 1명 → 칩 없음', (await a.locator('#arrive-all').count()) === 0)
    ok("P4 카드엔 한 사람 '출근 처리' 그대로", (await a.locator(`#att-${P4} button`).filter({ hasText: `${hm(sent.p4)} 출근 처리` }).count()) === 1)
    ok('360px: 옆으로 밀리지 않음 (처리 뒤)', await noSide(a))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/570-done.png` }).catch(() => {})

    // ── 5. 다시 불러도 같은 사람이 두 번 들어가지 않음 ──
    await call(a, 'admin', 'approveArrivalAll', [J1, today])
    const again = await myAtts()
    ok('다시 불러도 겹쳐 들어가지 않음 (P1·P2 하나씩)', again.filter((r) => r.user_id === P1).length === 1 && again.filter((r) => r.user_id === P2).length === 1 && again.length === after.length)
    await a.context().close()

    // ── 6. 움직임 줄이기 · 칩 다시 보이게 (P1·P2 기록 지움) ──
    for (const r of again.filter((r) => r.user_id === P1 || r.user_id === P2)) await rest(`attendance?id=eq.${r.id}`, 'DELETE').catch(() => {})
    const r = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await r.goto(ATT, { waitUntil: 'networkidle' })
    await r.locator('#arrive-all').waitFor({ timeout: 15000 }).catch(() => {})
    ok("움직임 줄이기: 칩은 보임 ('3명') · 톡 없음", one(await r.locator('#arrive-all button').innerText().catch(() => '')) === '📍 출근 요청 3명 모두 처리' && (await anim(r.locator('#arrive-all'))).startsWith('none'), await anim(r.locator('#arrive-all')))
    await r.context().close()

    // ── 7. 지난 날 화면엔 기다림 표시 없음 (오늘만) ──
    const y = await mk(N, { company: C1 })
    await y.goto(`${D}/admin/jobs/${J1}?tab=att&date=${Y}`, { waitUntil: 'networkidle' })
    await y.locator(`#att-${P1}`).waitFor({ timeout: 15000 }).catch(() => {})
    ok("어제 화면: P1 '09:00 현장 도착' 상자는 있음 · 기다림 표시 없음 · 1명이라 칩 없음", /09:00 현장 도착/.test(one(await y.locator(`#att-${P1}`).innerText().catch(() => ''))) && (await y.locator('[data-arrive-wait-min]').count()) === 0 && (await y.locator('#arrive-all').count()) === 0, one(await y.locator(`#att-${P1}`).innerText().catch(() => '')).slice(0, 100))
    await y.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const x of ((await rest(`attendance?job_id=eq.${J1}`)) ?? [])) await rest(`attendance?id=eq.${x.id}`, 'DELETE').catch(() => {})
    for (const x of atts) await rest(`attendance?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of ((await rest('messages')) ?? []).filter((m) => !msgsBefore.has(m.id))) await rest(`messages?id=eq.${x.id}`, 'DELETE').catch(() => {})
    for (const x of msgs) await rest(`messages?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of [J1, J2, JX]) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [P1, P2, P3, P4, P5, P6, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const x of [C2, C3]) await rest(`companies?id=eq.${x}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch570: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
