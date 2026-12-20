// 묶음 607 (정기 개선 2026-12-20 12:35 KST)
// 기능 · 출퇴근 탭 '일찍 끝남 n' 배지 (예정 종료보다 10분 넘게 일찍 끝난 기록 · 정산 탭 '일찍 끝난 근무'와 같은 기준)
//   - 1시간 넘게 일찍 · 아직 안 고침 · 지급 전 → '일찍 끝남 4시간 · 보기 ›' (누르면 그 사람 기록 칸이 열림)
//   - 그 밖(30분·고친 종료 기준·지급 끝남)은 그냥 배지 · 5분은 없음 · 먼저 귀가(아파서 등)·고쳐서 제때면 없음
//   - 기록 칸 안내: '예정보다 4시간 일찍 끝났어요' + '지금은 일한 시간만 계산돼요 · …' + 막대(예정 시간 중 한 만큼 %)
//   - 근무자가 '시간 인정 요청'을 보냈으면 안내는 안 보임 (요청 칸이 같은 일) · 정산 탭에서 오면 톡 (0.25초)
// 디자인 · 정정 요청 칸 / 시간 인정 요청 칸에 '근무 +4시간' · '근무 −30분' 칩 (요청대로 고치면 바뀌는 근무 · 늘면 초록 · 줄면 주황 · 0.2초 톡)
//   - 출근 정정(09:30 ← 10:00)은 '근무 +30분'
//   - 움직임 줄이기면 칩·안내·막대 움직임 없음 · 360px 옆 밀림 없음
// 회사별 자료 분리 점검 42: 다른 회사 대표 · 같은 관리자가 다른 회사를 보는 중 · 회원이 아닌 회사 쿠키를 꾸민 경우
//   → 배지·안내·칩·이름이 안 보임 (대조: 그 회사 대표에게는 보임)
// node scripts/qa/batch607.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6070000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P4, P5, P6, P7, P8, P9, P10] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['일찍가607', '조금가607', '거의다607', '아파라607', '고친마607', '지급바607', '고친사607', '인정요607', '늦게끝607', '일찍와607'][i]]))
const [JS, JF, JX] = [1, 2, 3].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const D1 = kday(-2)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const wd = (d) => '일월화수목금토'[new Date(`${d}T12:00:00+09:00`).getUTCDay()]
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)

;(async () => {
  for (;;) { const m = kmin(); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], jobs = []

  // ── 준비: 보통 관리자 N (C1·C2) · 다른 회사 대표 O (C3만) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째607', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사607', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자607', phone: '01060700001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표607', phone: '01060700002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of PS.entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `010607001${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300 }
  const coName = { [C1]: c1.company_name, [C3]: '남의회사607' }
  const mkJob = async (jid, title, co, by) => {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: coName[co] }, title, created_by: by, status: 'closed', start_date: D1, end_date: D1, start_time: '10:00:00', end_time: '18:00:00' })
    jobs.push(jid)
  }
  await mkJob(JS, '일찍 끝난 기록607', C1, N)
  await mkJob(JF, '정정 요청607', C1, N)
  await mkJob(JX, '남의 회사 기록607', C3, O)
  const fullJob = {}
  for (const j of jobs) fullJob[j] = (await rest(`jobs?id=eq.${j}`))[0]
  const coOf = { [JS]: C1, [JF]: C1, [JX]: C3 }
  let an = 0
  for (const [uid, job] of [[P1, JS], [P2, JS], [P3, JS], [P4, JS], [P5, JS], [P6, JS], [P7, JS], [P8, JF], [P9, JF], [P10, JF], [P1, JX]]) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: coOf[job], job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: fullJob[job], user: { id: uid, name: NAME[uid], phone: '0106070000', photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } }) // 가짜 DB는 join 대신 이 줄을 씀
    apps.push(aid)
  }
  // 출퇴근 기록: [사람, 공고, 출근, 퇴근, 보정 퇴근, 지급, 메모]
  const rows = [
    [P1, JS, '10:00', '14:00', null, false, null], // 4시간 일찍 · 그대로 · 지급 전 → '보기 ›' 링크 + 안내
    [P2, JS, '10:00', '17:30', null, false, null], // 30분 → 그냥 배지
    [P3, JS, '10:00', '17:55', null, false, null], // 5분 → 없음
    [P4, JS, '10:00', '13:00', null, false, '아파서 먼저 귀가 · 본인'], // 먼저 귀가 → 없음
    [P5, JS, '10:00', '12:00', '18:00', false, null], // 고쳐서 제때 → 없음
    [P6, JS, '10:00', '12:00', null, true, null], // 지급 끝남 → 그냥 배지 '6시간'
    [P7, JS, '10:00', '12:00', '15:00', false, null], // 고친 종료 15:00 기준 → 그냥 배지 '3시간'
    [P8, JF, '10:00', '14:00', null, false, null], // 시간 인정 요청 → 칩 '+4시간' · 안내 없음
    [P9, JF, '10:00', '18:30', null, false, null], // 종료 정정 18:00 → 칩 '−30분'
    [P10, JF, '10:00', '18:00', null, false, null], // 출근 정정 09:30 → 칩 '+30분'
    [P1, JX, '10:00', '14:00', null, false, null], // 남의 회사 (C3)
  ]
  let tn = 0
  for (const [uid, job, inT, outT, adjOut, paid, note] of rows) {
    await rest('attendance', 'POST', {
      id: id('dddddddd', ++tn), company_id: coOf[job], job_id: job, user_id: uid, work_date: D1, clock_in: kst(D1, inT), clock_out: kst(D1, outT), adj_in: null, adj_out: adjOut ? kst(D1, adjOut) : null, break_override: null, extra_pay: 0, deduction: 0, note, source: 'app',
      confirmed: true, paid, paid_at: paid ? at : null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: fullJob[job],
    })
  }
  // 근무자의 정정 요청 (근무자 앱이 보내는 글과 같은 모양)
  const ask = async (uid, rec, word, time, reason, sent) =>
    rest('messages', 'POST', { thread_user_id: uid, sender_id: uid, from_admin: false, company_id: C1, job_id: JF, body: ['✏️ 기록 정정 요청', `정정 요청607 · ${md(D1)}(${wd(D1)}) 근무`, `기록 ${rec} → 실제 ${word} ${time}`, `사유: ${reason}`].join('\n'), read_at: null, created_at: kst(D1, sent) })
  await ask(P8, '10:00~14:00', '종료', '18:00', '일찍 끝났지만 근로조건대로 시간 인정 요청 · 손님이 없어 일찍 보냈어요', '14:05')
  await ask(P9, '10:00~18:30', '종료', '18:00', '18시에 끝났는데 늦게 눌렀어요', '18:35')
  await ask(P10, '10:00~18:00', '출근', '09:30', '일찍 와서 준비했어요', '18:10')

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const ATT = (jid, extra = '') => `${D}/admin/jobs/${jid}?tab=att&date=${D1}${extra}`
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
  const leak = async (p) => ({
    short: await p.locator('[data-att-short]').count(),
    note: await p.locator('[data-att-short-note]').count(),
    diff: await p.locator('[data-fix-diff-admin]').count(),
    body: one(await p.locator('body').innerText().catch(() => '')),
  })

  try {
    // ── 1. 회사별 자료 분리 점검 42 ──
    const x = await mk(O, { company: C3 })
    for (const jid of [JS, JF]) {
      await x.goto(ATT(jid), { waitUntil: 'networkidle' }).catch(() => {})
      const l = await leak(x)
      ok(`다른 회사 대표: C1 ${jid === JS ? '기록' : '정정'} 공고 출퇴근 탭에 배지·안내·칩·이름 없음`, l.short + l.note + l.diff === 0 && !/일찍가607|조금가607|인정요607|늦게끝607|일찍와607/.test(l.body), JSON.stringify({ ...l, body: undefined }))
    }
    // 대조: 그 회사(C3) 대표에게는 자기 회사 공고 배지가 보임
    await x.goto(ATT(JX), { waitUntil: 'networkidle' }).catch(() => {})
    ok("대조: C3 대표는 C3 공고에서 '일찍 끝남 4시간 · 보기 ›'를 봄", one(await x.locator(`#att-${P1} [data-att-short]`).innerText().catch(() => '')) === '일찍 끝남 4시간 · 보기 ›')
    await x.context().close()
    const n2 = await mk(N, { company: C2 })
    for (const jid of [JS, JF]) {
      await n2.goto(ATT(jid), { waitUntil: 'networkidle' }).catch(() => {})
      const l = await leak(n2)
      ok(`같은 관리자가 C2를 보는 중: C1 ${jid === JS ? '기록' : '정정'} 공고에 배지·안내·칩·이름 없음`, l.short + l.note + l.diff === 0 && !/일찍가607|조금가607|인정요607|늦게끝607|일찍와607/.test(l.body), JSON.stringify({ ...l, body: undefined }))
    }
    await n2.context().close()
    const n3 = await mk(N, { company: C3 })
    await n3.goto(ATT(JX), { waitUntil: 'networkidle' }).catch(() => {})
    const l3 = await leak(n3)
    ok('회원이 아닌 회사(C3) 쿠키를 꾸밈: C3 공고 배지·이름 없음', l3.short + l3.note + l3.diff === 0 && !l3.body.includes('일찍가607'), JSON.stringify({ ...l3, body: undefined }))
    await n3.context().close()

    // ── 2. 출퇴근 탭 '일찍 끝남' 배지 ──
    const a = await mk(N, { company: C1 })
    await a.goto(ATT(JS), { waitUntil: 'networkidle' })
    await a.locator(`#att-${P1}`).waitFor({ timeout: 15000 }).catch(() => {})
    const badge = async (uid) => {
      const loc = a.locator(`#att-${uid} [data-att-short]`)
      if (!(await loc.count())) return null
      return loc.evaluate((e) => ({ tag: e.tagName, text: (e.textContent ?? '').replace(/\s+/g, ' ').trim(), v: e.getAttribute('data-att-short'), href: e.getAttribute('href') }))
    }
    const b1 = await badge(P1)
    ok("1시간 넘게 일찍 · 그대로 · 지급 전: '일찍 끝남 4시간 · 보기 ›' 링크 (그 사람 기록 칸)", b1?.tag === 'A' && b1.text === '일찍 끝남 4시간 · 보기 ›' && b1.v === '240' && b1.href === `/admin/jobs/${JS}?tab=att&date=${D1}&fix=${P1}#att-${P1}`, JSON.stringify(b1))
    const b2 = await badge(P2)
    ok("30분 일찍: 그냥 배지 '일찍 끝남 30분'", b2?.tag === 'SPAN' && b2.text === '일찍 끝남 30분' && b2.v === '30', JSON.stringify(b2))
    ok('5분 일찍: 배지 없음', (await badge(P3)) === null)
    ok('아파서 먼저 귀가: 배지 없음', (await badge(P4)) === null)
    ok('퇴근을 18:00로 고침: 배지 없음', (await badge(P5)) === null)
    const b6 = await badge(P6)
    ok("지급 끝남: 그냥 배지 '일찍 끝남 6시간' (링크 아님)", b6?.tag === 'SPAN' && b6.text === '일찍 끝남 6시간', JSON.stringify(b6))
    const b7 = await badge(P7)
    ok("고친 종료 15:00 기준: 그냥 배지 '일찍 끝남 3시간'", b7?.tag === 'SPAN' && b7.text === '일찍 끝남 3시간', JSON.stringify(b7))
    ok('기록 칸 안내는 1시간 넘게·그대로·지급 전인 사람만 (1명) · 접혀 있으면 안 보임', (await a.locator('[data-att-short-note]').count()) === 1 && (await a.locator(`#att-${P1} [data-att-short-note]`).count()) === 1 && !(await a.locator(`#att-${P1} [data-att-short-note]`).isVisible()))
    const bb = await a.locator(`#att-${P1} [data-att-short]`).evaluate((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, h: r.height } }).catch(() => ({}))
    ok('360px: 배지가 화면 안 · 한 줄 · 옆으로 안 밀림', bb.l >= 0 && bb.r <= 360 && bb.h > 0 && bb.h <= 26 && (await noSide(a)), JSON.stringify(bb))
    if (SHOTS) {
      await a.locator(`#att-${P1}`).scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(350)
      await a.locator(`#att-${P1}`).screenshot({ path: `${SHOTS}/607-att-badge.png` }).catch(() => {})
    }
    // 배지를 누르면 그 사람 기록 칸이 열리고 안내 + 막대
    await a.locator(`#att-${P1} [data-att-short]`).click()
    await a.waitForURL((u) => u.searchParams.get('fix') === P1, { timeout: 15000 }).catch(() => {})
    const note = a.locator(`#att-${P1} [data-att-short-note]`)
    await note.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    const noteText = one(await note.innerText().catch(() => ''))
    ok("누르면: 기록 칸이 열리고 '예정보다 4시간 일찍 끝났어요' · '지금은 일한 시간만 계산돼요 · 실제와 다르면 아래 퇴근 칸을 고쳐 주세요'", (await note.isVisible().catch(() => false)) && noteText.startsWith('예정보다 4시간 일찍 끝났어요 지금은 일한 시간만 계산돼요 · 실제와 다르면 아래 퇴근 칸을 고쳐 주세요'), noteText)
    ok("막대 끝 글자: '14:00 끝 · 예정 18:00' · 시작 '10:00'", one(await note.locator('[data-att-short-ends]').innerText().catch(() => '')) === '14:00 끝 · 예정 18:00' && one(await note.locator('[data-att-short-bar] > span').first().innerText().catch(() => '')) === '10:00')
    const bar = note.locator('[data-att-short-bar]')
    const barInfo = await bar.evaluate((e) => { const t = e.querySelector('[aria-hidden]'); const f = t?.firstElementChild; return { v: e.getAttribute('data-att-short-bar'), w: t && f ? Math.round((f.getBoundingClientRect().width / t.getBoundingClientRect().width) * 100) : -1, hidden: t?.getAttribute('aria-hidden') } }).catch(() => ({}))
    ok('막대: 예정 8시간 중 4시간 = 50% (화면에서도 약 절반)', barInfo.v === '50' && barInfo.w >= 45 && barInfo.w <= 55 && barInfo.hidden === 'true', JSON.stringify(barInfo))
    ok('막대 차오름 0.25초 · 출퇴근 탭에서 직접 열면 안내 칸은 톡 없음', (await anim(bar.locator('[aria-hidden] > span'))) === 'grow 0.25s' && (await anim(note)).startsWith('none'), `${await anim(bar.locator('[aria-hidden] > span'))} / ${await anim(note)}`)
    const b1o = await badge(P1)
    ok("열린 뒤: 배지는 그냥 '일찍 끝남 4시간' (보기 › 없음)", b1o?.tag === 'SPAN' && b1o.text === '일찍 끝남 4시간', JSON.stringify(b1o))
    const nb = await note.evaluate((e) => { const r = e.getBoundingClientRect(); const s = e.querySelector('[data-att-short-ends]').getBoundingClientRect(); return { l: r.left, r: r.right, endsH: s.height } }).catch(() => ({}))
    ok('360px: 안내 칸 화면 안 · 막대 끝 글자 한 줄 · 옆으로 안 밀림', nb.l >= 0 && nb.r <= 360 && nb.endsH > 0 && nb.endsH <= 20 && (await noSide(a)), JSON.stringify(nb))
    if (SHOTS) {
      await note.scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(400)
      await a.screenshot({ path: `${SHOTS}/607-att-note.png` }).catch(() => {})
    }

    // ── 3. 정산 탭에서 왔을 때 ──
    await a.goto(ATT(JS, `&fix=${P1}&from=pay#att-${P1}`), { waitUntil: 'networkidle' })
    const pn = a.locator(`#att-${P1} [data-att-short-note]`)
    await pn.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    ok('정산 탭에서 오면: 안내 칸 톡 0.25초 · 저장하면 정산 탭으로 (back=pay 그대로)', (await anim(pn)) === 'pop 0.25s' && (await a.locator(`#att-${P1} input[name="back"][value="pay"]`).count()) === 1, await anim(pn))

    // ── 4. 정정 요청 칸 '근무 ±n' 칩 ──
    await a.goto(ATT(JF), { waitUntil: 'networkidle' })
    await a.locator(`#att-${P8}`).waitFor({ timeout: 15000 }).catch(() => {})
    const chip = async (sel) => {
      const loc = a.locator(sel)
      if (!(await loc.count())) return null
      return loc.first().evaluate((e) => { const s = getComputedStyle(e); return { v: e.getAttribute('data-fix-diff-admin'), text: (e.textContent ?? '').replace(/\s+/g, ' ').trim(), anim: `${s.animationName} ${s.animationDuration}`, h: e.getBoundingClientRect().height, r: e.getBoundingClientRect().right } })
    }
    const c8 = await chip(`#att-${P8} [data-full-time-ask] [data-fix-diff-admin]`)
    ok("시간 인정 요청 칸: '근무 +4시간' (초록 · 톡 0.2초)", c8?.v === 'longer' && c8.text === '근무 +4시간' && c8.anim === 'pop 0.2s', JSON.stringify(c8))
    const askText = one(await a.locator(`#att-${P8} [data-full-time-ask] p`).first().innerText().catch(() => ''))
    ok('시간 인정 요청 글은 그대로 + 칩 + 덧붙인 말', /시간 인정 요청 · 14:00에 끝났지만 근로조건대로 18:00까지 ?근무 \+4시간 · 손님이 없어 일찍 보냈어요$/.test(askText), askText)
    const c9 = await chip(`#att-${P9} [data-fix-diff-admin]`)
    ok("종료 정정 18:30 → 18:00: '근무 −30분' (주황)", c9?.v === 'shorter' && c9.text === '근무 −30분', JSON.stringify(c9))
    const c10 = await chip(`#att-${P10} [data-fix-diff-admin]`)
    ok("출근 정정 10:00 → 09:30: '근무 +30분' (초록)", c10?.v === 'longer' && c10.text === '근무 +30분', JSON.stringify(c10))
    ok('칩은 한 줄 · 화면 안', [c8, c9, c10].every((c) => c && c.h > 0 && c.h <= 20 && c.r <= 360), JSON.stringify([c8?.h, c9?.h, c10?.h]))
    const b8 = await badge(P8)
    ok("시간 인정 요청한 사람도 배지는 '일찍 끝남 4시간 · 보기 ›'", b8?.tag === 'A' && b8.text === '일찍 끝남 4시간 · 보기 ›', JSON.stringify(b8))
    ok('늦게 끝난 사람(18:30)·출근 정정 사람(18:00 끝)은 일찍 끝남 배지 없음', (await badge(P9)) === null && (await badge(P10)) === null)
    ok('360px 옆 밀림 없음 (정정 공고)', await noSide(a))
    if (SHOTS) {
      await a.locator(`#att-${P8} [data-full-time-ask]`).scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(350)
      await a.locator(`#att-${P8}`).screenshot({ path: `${SHOTS}/607-full-ask.png` }).catch(() => {})
      await a.locator(`#att-${P9}`).screenshot({ path: `${SHOTS}/607-fix-ask.png` }).catch(() => {})
    }
    // 시간 인정 요청한 사람 기록 칸을 열어도 안내는 안 보임 (요청 칸이 같은 일)
    await a.goto(ATT(JF, `&fix=${P8}#att-${P8}`), { waitUntil: 'networkidle' })
    await a.locator(`#att-${P8} [data-att-edit="open"]`).waitFor({ timeout: 15000 }).catch(() => {})
    ok('시간 인정 요청이 있으면: 기록 칸을 열어도 안내 없음', (await a.locator(`#att-${P8} [data-att-edit="open"]`).count()) === 1 && (await a.locator(`#att-${P8} [data-att-short-note]`).count()) === 0)
    await a.context().close()

    // ── 5. 움직임 줄이기 ──
    const r = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await r.goto(ATT(JS, `&fix=${P1}&from=pay#att-${P1}`), { waitUntil: 'networkidle' })
    const rn = r.locator(`#att-${P1} [data-att-short-note]`)
    await rn.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    ok('움직임 줄이기: 안내 보임 · 안내 톡·막대 차오름 없음', (await rn.isVisible().catch(() => false)) && (await anim(rn)).startsWith('none') && (await anim(rn.locator('[data-att-short-bar] [aria-hidden] > span'))).startsWith('none'))
    await r.goto(ATT(JF), { waitUntil: 'networkidle' })
    const rc = r.locator(`#att-${P9} [data-fix-diff-admin]`)
    await rc.waitFor({ timeout: 15000 }).catch(() => {})
    ok('움직임 줄이기: 칩 보임 · 톡 없음', (await rc.count()) === 1 && (await anim(rc)).startsWith('none'))
    await r.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const jid of jobs) for (const y of ((await rest(`attendance?job_id=eq.${jid}`)) ?? [])) await rest(`attendance?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of apps) await rest(`applications?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('messages')) ?? []).filter((m) => jobs.includes(m.job_id) || PS.includes(m.thread_user_id))) await rest(`messages?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const u of [...PS, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const y of [C2, C3]) { await rest(`audit_logs?company_id=eq.${y}`, 'DELETE').catch(() => {}); await rest(`companies?id=eq.${y}`, 'DELETE').catch(() => {}) }
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch607: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
