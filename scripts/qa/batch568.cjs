// ✏️ 묶음 568 (정기 개선 2026-12-15 02:35 KST) — 새 파일
// 기능 · 다른 회사 칩 '연장 확인 n' (lib/data.ts otAskNow · otherCompaniesTodo · app/admin/page.tsx)
//   그 회사 근무자가 '계약 시간 이후 근무를 확인해 주세요'라고 보냈는데 아직 답하지 않은 근무 수 (정산 끝난 것 · 담당자가 먼저 인정한 것은 빼고)
//   회사별로 셈 (company_id · 출퇴근 기록의 회사는 DB가 공고에서 정함) · 내가 속하지 않은 회사 칩은 없음
// 기능 · 관리자 홈 '연장 근무 확인 요청' 줄
//   아래 줄 '이름 (외 n명) · (최대) +n분' (가장 긴 사람 먼저 · 360px에서 분이 잘리지 않게 이름 쪽이 먼저 줄어듦) · 한 사람이면 출퇴근 탭 그 사람 연장 칸(#ot-사람)으로 바로
// 기능 · 근무자가 연장 확인을 요청하면 담당자 알림도 그 사람 연장 칸으로 (app/actions/worker.ts answerOvertime · 소스 확인)
// 디자인 · 칩 톡 0.25초 · 이름 줄 톡 0.25초 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 자료 분리 점검 35: 다른 회사 홈에서는 이 회사 연장 줄·이름이 안 보임 · 내가 속하지 않은 회사 쿠키를 넣어도 그 회사 줄이 안 보임
// node scripts/qa/batch568.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5680000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const [P1, P2, P3, P4, P5] = [1, 2, 3, 4, 5].map((n) => id('bbbbbbbb', n))
const NAME = { [P1]: '연장하나568', [P2]: '연장둘568', [P3]: '연장셋568', [P4]: '연장넷568', [P5]: '연장오568' }
const [J1, J2, JO, JX] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const Y = addDays(today, -1), Y2 = addDays(today, -2)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`

;(async () => {
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], atts = []

  // ── 준비: 보통 관리자 N (C1·C2) · 다른 회사 대표 O (C3만) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째568', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사568', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자568', phone: '01056800001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표568', phone: '01056800002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of [P1, P2, P3, P4, P5].entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `0105680001${n}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 5, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at }
  const mkJob = (jid, co, coName, title, start, end, st, et) =>
    rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: coName }, title, created_by: co === C3 ? O : N, status: 'closed', start_date: start, end_date: end, start_time: st, end_time: et })
  await mkJob(J1, C1, c1.company_name, '연장 묶음568', Y2, Y, '09:00:00', '18:00:00')
  await mkJob(J2, C1, c1.company_name, '연장 하나568', Y, Y, '10:00:00', '14:00:00')
  await mkJob(JO, C2, '주식회사 둘째568', '둘째 연장568', Y2, Y, '09:00:00', '13:00:00')
  await mkJob(JX, C3, '남의회사568', '남의 연장568', Y, Y, '09:00:00', '13:00:00')
  const full = {}
  for (const j of [J1, J2, JO, JX]) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  // 확정 지원 (출퇴근 탭에 사람 줄이 보이게)
  let an = 0
  for (const [uid, job, co] of [[P1, J1, C1], [P2, J1, C1], [P3, J1, C1], [P3, J2, C1], [P4, JO, C2], [P5, JO, C2], [P5, JX, C3]]) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[job], user: { id: uid, name: NAME[uid], phone: '0105680000', photo_at: null, member_type: 'worker' } })
    apps.push(aid)
  }
  // 출퇴근 기록: [사람, 공고, 회사, 날, 출근, 퇴근, ot_status, ot_by, ot_minutes, paid, job 넣기]
  const rows = [
    [P1, J1, C1, Y, '09:00', '18:40', 'pending', 'worker', 40, false], // 묶음: 40분
    [P2, J1, C1, Y, '09:00', '19:10', 'pending', 'worker', 70, false], // 묶음: 70분 (가장 긺 → 이름 먼저)
    [P3, J1, C1, Y2, '09:00', '18:30', 'pending', 'worker', 30, true], // 정산 끝 → 줄·칩에서 빠짐
    [P3, J2, C1, Y, '10:00', '14:25', 'pending', 'worker', 25, false], // 한 사람 → #ot-P3
    [P4, JO, C2, Y, '09:00', '13:30', 'pending', 'worker', 30, false], // C2: 셈
    [P5, JO, C2, Y, '09:00', '13:50', 'pending', 'worker', 50, false], // C2: 셈 (가장 긺)
    [P4, JO, C2, Y2, '09:00', '13:30', 'pending', 'admin', 30, false], // C2: 담당자가 먼저 인정 → 안 셈
    [P5, JO, C2, Y2, '09:00', '13:40', 'pending', 'worker', 40, true], // C2: 정산 끝 → 안 셈
    [P5, JX, C3, Y, '09:00', '13:20', 'pending', 'worker', 20, false], // C3 (내가 속하지 않은 회사) → C2 숫자에 안 섞임 · C3 칩 없음
  ]
  let tn = 0
  for (const [uid, job, co, date, inT, out, ot_status, ot_by, ot_minutes, paid] of rows) {
    const tid = id('dddddddd', ++tn)
    await rest('attendance', 'POST', {
      id: tid, company_id: co, job_id: job, user_id: uid, work_date: date, clock_in: kst(date, inT), clock_out: kst(date, out), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid, paid_at: paid ? at : null, ot_minutes, ot_status, ot_by, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: full[job], // 가짜 DB는 join(job:jobs)을 안 해서 줄에 같이 넣어 둠
    })
    atts.push(tid)
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    // ✏️ 사용자 요청 2026-12-22: 대시보드 '확인할 일'이 상황 버튼 4개로 묶여서 닫힌 상황의 줄은 안 보임 → 이 시험은 줄 내용을 보므로 상황을 모두 펼친 채로 봄 (묶음·버튼 자체는 batch620이 봄)
    //   예전: 이 줄 없음 (모든 줄이 한 목록으로 늘 보였음)
    await ctx.addInitScript(() => { const all = () => document.querySelectorAll('details[data-todo-sit]').forEach((d) => { if (d.hasAttribute('name')) d.removeAttribute('name'); if (!d.open) d.open = true }); new MutationObserver(all).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'name'] }) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); localStorage.setItem('install-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const todo = (p, jid, date) => p.locator(`[data-todo="ot-${jid}-${date}"]`)
  const chip = (p, name) => p.locator('[data-other-companies] form').filter({ hasText: name })
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

  try {
    // ── 1. C1 관리자 홈 ──
    const a = await mk(N, { company: C1 })
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const t1 = todo(a, J1, Y)
    await t1.waitFor({ timeout: 15000 }).catch(() => {})
    const t1Text = one(await t1.innerText().catch(() => ''))
    ok("묶음 줄: '연장 근무 확인 요청 · 연장 묶음568 M/D' · 2명", t1Text.startsWith(`연장 근무 확인 요청 · 연장 묶음568 ${md(Y)}`) && / 2명( ›)?$/.test(t1Text), t1Text)
    const who1 = t1.locator('[data-todo-ot-who]')
    ok("묶음 이름 줄: '연장둘568 외 1명 · 최대 +1시간 10분' (가장 긴 사람 먼저)", one(await who1.innerText().catch(() => '')) === '연장둘568 외 1명 · 최대 +1시간 10분', one(await who1.innerText().catch(() => '')))
    // 360px: 분 쪽은 잘리지 않음 (scrollWidth ≤ clientWidth) · 길게 누르면 전체 뜻
    const minFits = await who1.locator('span.shrink-0').evaluate((e) => e.scrollWidth <= e.clientWidth + 1 && e.getBoundingClientRect().right <= e.parentElement.getBoundingClientRect().right + 1).catch(() => false)
    ok('360px: 분은 잘리지 않음 (이름 쪽이 먼저 줄어듦)', minFits)
    ok('길게 누르면 전체 뜻', /가장 길게 1시간 10분 더 일했다고/.test((await who1.getAttribute('title').catch(() => '')) ?? ''))
    ok('분은 주황 굵게 · data-todo-ot-min=70', (await who1.locator('b.text-amber-700[data-todo-ot-min="70"]').count()) === 1)
    ok('여럿이면 그날 출퇴근 탭으로 (사람 # 없음)', (await t1.locator('a').first().getAttribute('href')) === `/admin/jobs/${J1}?tab=att&date=${Y}`, await t1.locator('a').first().getAttribute('href').catch(() => ''))
    ok('정산 끝난 근무는 줄이 없음 (그 전날)', (await todo(a, J1, Y2).count()) === 0)
    const t2 = todo(a, J2, Y)
    const who2 = one(await t2.locator('[data-todo-ot-who]').innerText().catch(() => ''))
    ok("한 사람 줄: '연장셋568 · +25분' · 1명", who2 === '연장셋568 · +25분' && / 1명( ›)?$/.test(one(await t2.innerText().catch(() => ''))), who2)
    const href2 = await t2.locator('a').first().getAttribute('href').catch(() => '')
    ok('한 사람이면 그 사람 연장 칸으로 (#ot-사람)', href2 === `/admin/jobs/${J2}?tab=att&date=${Y}#ot-${P3}`, href2)
    ok('이름 줄 톡 0.25초', (await anim(t2.locator('[data-todo-ot-who]'))) === 'pop 0.25s', await anim(t2.locator('[data-todo-ot-who]')))
    ok('다른 회사 공고 줄은 안 보임 (C2·C3)', (await todo(a, JO, Y).count()) === 0 && (await todo(a, JX, Y).count()) === 0)
    // 다른 회사 칩
    const ch = chip(a, '둘째568')
    const ot = ch.locator('[data-other-ot]')
    ok("C2 칩 '연장 확인 2' (먼저 인정한 것 · 정산 끝 · 남의 회사 기록은 안 셈)", one(await ot.innerText().catch(() => '')) === '연장 확인 2' && (await ot.getAttribute('data-other-ot').catch(() => '')) === '2', one(await ch.innerText().catch(() => '')))
    ok('숫자 주황 · 길게 누르면 뜻', (await ot.locator('b.text-amber-600').count()) === 1 && /확인해 달라고 한 근무 2건/.test((await ot.getAttribute('title').catch(() => '')) ?? ''))
    ok('칩 톡 0.25초', (await anim(ot)) === 'pop 0.25s', await anim(ot))
    ok("머리말 '다른 회사에 확인할 일'", one(await a.locator('[data-other-companies] > span').first().innerText().catch(() => '')).endsWith('다른 회사에 확인할 일'))
    ok('내가 속하지 않은 회사 칩은 없음', (await chip(a, '남의회사568').count()) === 0)
    ok('360px: 옆으로 밀리지 않음 (홈)', await noSide(a))
    if (SHOTS) {
      await t1.scrollIntoViewIfNeeded()
      await a.waitForTimeout(400)
      await a.locator('section.card').filter({ has: t1 }).screenshot({ path: `${SHOTS}/568-todo-ot.png` }).catch(() => {})
      await a.locator('[data-other-companies]').scrollIntoViewIfNeeded()
      await a.locator('[data-other-companies]').screenshot({ path: `${SHOTS}/568-other-ot.png` }).catch(() => {})
    }

    // ── 2. 한 사람 줄 누르면 → 출퇴근 탭 그 사람 연장 칸 ──
    await Promise.all([a.waitForURL((u) => u.pathname === `/admin/jobs/${J2}` && u.hash === `#ot-${P3}`, { timeout: 20000 }).catch(() => {}), t2.locator('a').first().click()])
    await a.waitForLoadState('networkidle').catch(() => {})
    const box = a.locator(`#ot-${P3}`)
    await box.waitFor({ timeout: 10000 }).catch(() => {})
    await a.waitForTimeout(900)
    const inView = await box.evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.height > 0 }).catch(() => false)
    ok('도착: 그 사람 연장 칸이 화면 안', inView)
    ok('도착: 연장 칸 테두리 (data-hash-focus)', (await box.getAttribute('data-hash-focus').catch(() => null)) !== null)
    ok('연장 칸에 계약 후 25분', one(await box.innerText().catch(() => '')).includes('25분'), one(await box.innerText().catch(() => '')).slice(0, 80))
    ok('360px: 옆으로 밀리지 않음 (출퇴근 탭)', await noSide(a))
    if (SHOTS) await box.screenshot({ path: `${SHOTS}/568-land.png` }).catch(() => {})
    await a.context().close()

    // ── 3. C2 관리자 홈: 그 회사 줄만 · C1 칩 '연장 확인 3' ──
    const c = await mk(N, { company: C2 })
    await c.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const to = todo(c, JO, Y)
    await to.waitFor({ timeout: 15000 }).catch(() => {})
    ok("C2 줄: '연장오568 외 1명 · 최대 +50분'", one(await to.locator('[data-todo-ot-who]').innerText().catch(() => '')) === '연장오568 외 1명 · 최대 +50분', one(await to.innerText().catch(() => '')))
    ok('C2 홈: C1 연장 줄은 안 보임 · C1 사람 이름도 안 보임', (await todo(c, J1, Y).count()) === 0 && (await todo(c, J2, Y).count()) === 0 && !(await c.locator('body').innerText()).includes('연장둘568') && !(await c.locator('body').innerText()).includes('연장셋568'))
    const c1chip = c.locator('[data-other-companies] form').filter({ has: c.locator('[data-other-ot]') })
    ok("C1 칩 '연장 확인 3' (정산 끝 1건 빼고)", (await c1chip.count()) === 1 && one(await c1chip.locator('[data-other-ot]').innerText().catch(() => '')) === '연장 확인 3', one(await c.locator('[data-other-companies]').innerText().catch(() => '')))
    await c.context().close()

    // ── 4. 자료 분리 점검 35: 다른 회사 대표가 C1 쿠키를 넣어도 C1 줄·이름이 안 보임 ──
    const x = await mk(O, { company: C1 })
    await x.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const xBody = await x.locator('body').innerText().catch(() => '')
    ok('남의 대표: C1 연장 줄 없음', (await todo(x, J1, Y).count()) === 0 && (await todo(x, J2, Y).count()) === 0)
    ok('남의 대표: C1 근무자 이름·공고 이름 안 보임', !xBody.includes('연장둘568') && !xBody.includes('연장셋568') && !xBody.includes('연장 묶음568') && !xBody.includes('연장 하나568'))
    ok('남의 대표: 다른 회사 칩 없음 (속한 회사 1곳)', (await x.locator('[data-other-companies]').count()) === 0)
    ok('남의 대표: 자기 회사 줄은 보임 (대조)', (await todo(x, JX, Y).count()) === 1 && one(await todo(x, JX, Y).locator('[data-todo-ot-who]').innerText().catch(() => '')).startsWith('연장오568'))
    await x.context().close()

    // ── 5. 답하면 줄어듦: C2 한 건을 인정 → C1 홈 칩 '연장 확인 1' ──
    await rest(`attendance?id=eq.${id('dddddddd', 6)}`, 'PATCH', { ot_status: 'agreed' })
    const d = await mk(N, { company: C1 })
    await d.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    ok("C2 한 건 정리 → '연장 확인 1'", one(await chip(d, '둘째568').locator('[data-other-ot]').innerText().catch(() => '')) === '연장 확인 1')
    await rest(`attendance?id=eq.${id('dddddddd', 5)}`, 'PATCH', { ot_status: 'rejected' })
    await d.reload({ waitUntil: 'networkidle' })
    ok("다 정리되면 칩에서 '연장 확인'이 빠짐", (await chip(d, '둘째568').locator('[data-other-ot]').count()) === 0)
    await d.context().close()

    // ── 6. 움직임 줄이기 ──
    await rest(`attendance?id=eq.${id('dddddddd', 5)}`, 'PATCH', { ot_status: 'pending' })
    const r = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await r.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await todo(r, J1, Y).waitFor({ timeout: 15000 }).catch(() => {})
    const rm = [await anim(chip(r, '둘째568').locator('[data-other-ot]')), await anim(todo(r, J1, Y).locator('[data-todo-ot-who]'))]
    ok('움직임 줄이기: 칩·이름 줄 톡 없음', rm.every((v) => v.startsWith('none')), rm.join(' | '))
    await r.context().close()

    // ── 7. 근무자 요청 알림 주소 (소스 확인) ──
    const src = fs.readFileSync(path.join(__dirname, '../../src/app/actions/worker.ts'), 'utf8')
    const fn = src.slice(src.indexOf('export async function answerOvertime'), src.indexOf('export async function answerOvertime') + 3000)
    ok("연장 확인 요청 알림 → '…&date=그날#ot-사람'", fn.includes('url: `/admin/jobs/${job.id}?tab=att&date=${att.work_date}#ot-${user.id}`'))
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const x of atts) await rest(`attendance?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of [J1, J2, JO, JX]) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [P1, P2, P3, P4, P5, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const x of [C2, C3]) await rest(`companies?id=eq.${x}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch568: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
