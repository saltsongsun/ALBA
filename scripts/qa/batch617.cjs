// 묶음 617 (정기 개선 2026-12-22 00:35 KST)
// 기능 · 정산 탭 '늦게 시작한 근무 n건' (예정 시작보다 1시간 넘게 늦게 누른 근무 시작을 지급 전에 한 번 보게 · 알리기만 · 금액 계산은 그대로)
//   - 기준: 그 기록의 예정 시작 (동의한 근무시간 변경 = 출근 기록 sched_start) · 60분 이하는 안 셈
//   - 빼는 것: 이미 고친 출근(보정) · 지급 끝남 · 긴급 QR로 그날 중간에 합류한 사람
//   - 많이 늦은 순 · 윗줄 '늦게 시작한 근무 n건 · 확인 ›' / 아랫줄 '이름 · M/D 시작 HH:MM보다 n시간 늦게(HH:MM) (외 n건) · 시작 뒤만 들어가요'
//   - 얇은 막대: 예정 시간 중 시작을 누른 뒤 몫 (%) · 누르면 출퇴근 탭 그날 · 그 사람 기록 칸 (&from=pay)
// 디자인 · 출퇴근 탭 '지각 n' 배지 → 1시간 넘고 그대로·지급 전·긴급 합류 아님이면 '지각 n · 보기 ›' 링크 + 기록 칸 안내 '예정보다 n 늦게 시작했어요' + 막대
//   - 정산 탭에서 오면 안내 톡 0.25초 · 막대 0.25초 차오름 · 움직임 줄이기면 없음 · 360px 옆 밀림 없음
// 근무자 · '지난 근무' 날짜별 기록에 '늦게 시작' 줄 (10분 넘게 · 담당자가 고친 출근 기준 · 긴급 QR 합류 공고는 뺌) + 접힌 줄 '· 늦게 시작 n일'
// 회사별 자료 분리 점검 48: 다른 회사 대표 · 같은 관리자가 다른 회사를 보는 중 · 다른 근무자 → 상자·배지·이름·'늦게 시작'이 안 보임 (대조: 본인·그 회사는 보임)
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch617.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6170000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P4, P5, P6, P7, P8] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['늦게가617', '늦게나617', '조금다617', '고친라617', '지급마617', '바뀐바617', '긴급사617', '변경아617'][i]]))
const [JS, J0, JX] = [1, 2, 3].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const D1 = kday(-2), D2 = kday(-1)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)

;(async () => {
  // 자정 바로 앞뒤에는 '어제·그제' 날짜가 바뀔 수 있어 잠깐 기다림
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
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째617', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사617', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자617', phone: '01061700001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표617', phone: '01061700002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of PS.entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `0106170001${n}`, nickname: null, photo_at: null, bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 10, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300 }
  const mkJob = async (jid, title, cid, start, end, st, et) => {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: cid, company: { company_name: cid === C1 ? c1.company_name : '남의회사617' }, title, created_by: cid === C1 ? N : O, status: 'closed', start_date: start, end_date: end, start_time: st, end_time: et })
    jobs.push(jid)
  }
  await mkJob(JS, '늦게 시작 정산617', C1, D1, D2, '10:00:00', '18:00:00')
  await mkJob(J0, '제때 시작 정산617', C1, D1, D1, '10:00:00', '18:00:00')
  await mkJob(JX, '남의회사 행사617', C3, D1, D1, '10:00:00', '18:00:00')
  const fullJob = {}
  for (const j of jobs) fullJob[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0
  for (const [uid, job, memo = null] of [...PS.filter((p) => p !== P7).map((p) => [p, JS]), [P7, JS, '긴급 투입(QR)'], [P1, J0], [P2, J0], [P1, JX]]) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: fullJob[job].company_id, job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: memo, held_at: null, decided_at: at, created_at: at, job: fullJob[job], user: { id: uid, name: NAME[uid], phone: '0106170000', photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } }) // 가짜 DB는 join 대신 이 줄을 씀
    apps.push(aid)
  }
  // 출퇴근 기록: [사람, 공고, 날짜, 출근, 퇴근, 보정 출근, 지급, sched_start, sched_end]
  const rows = [
    [P1, JS, D1, '14:00', '18:00', null, false], // 4시간 늦게 → 맨 위 (예정 8시간 중 4시간 = 50%)
    [P2, JS, D1, '11:30', '18:00', null, false], // 1시간 30분 늦게 → 목록
    [P3, JS, D1, '10:50', '18:00', null, false], // 50분 → 정산 상자엔 안 셈 (근무자 화면엔 '늦게 시작' 보임)
    [P4, JS, D1, '13:00', '18:00', '10:00', false], // 담당자가 10:00로 고침 → 뺌
    [P5, JS, D1, '13:00', '18:00', null, true], // 지급 끝남 → 뺌
    [P6, JS, D2, '13:00', '18:00', null, false, '13:00:00', '18:00:00'], // 동의한 변경(13:00 시작) → 제때
    [P7, JS, D1, '14:00', '18:00', null, false], // 긴급 QR로 합류 → 뺌
    [P8, JS, D2, '12:00', '18:00', null, false, '09:00:00', '18:00:00'], // 동의한 변경(09:00 시작) 기준 3시간 늦게 → 목록
    [P1, J0, D1, '10:00', '18:00', null, false],
    [P2, J0, D1, '10:40', '18:00', null, false], // 40분 → 안 셈
    [P1, JX, D1, '15:00', '18:00', null, false], // 다른 회사(C3) 공고 · 5시간 늦게
  ]
  let tn = 0
  for (const [uid, job, date, inT, outT, adjIn, paid, ss = null, se = null] of rows) {
    await rest('attendance', 'POST', {
      id: id('dddddddd', ++tn), company_id: fullJob[job].company_id, job_id: job, user_id: uid, work_date: date, clock_in: kst(date, inT), clock_out: kst(date, outT), adj_in: adjIn ? kst(date, adjIn) : null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid, paid_at: paid ? at : null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: ss, sched_end: se, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: fullJob[job],
    })
  }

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
  const PAY = (jid) => `${D}/admin/jobs/${jid}?tab=pay`
  const ATT = (jid, q = '') => `${D}/admin/jobs/${jid}?tab=att&date=${D1}${q}`
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
  const names = /늦게가617|늦게나617|변경아617/

  try {
    // ── 1. 회사별 자료 분리 점검 48 ──
    const x = await mk(O, { company: C3 })
    for (const u of [PAY(JS), ATT(JS)]) {
      await x.goto(u, { waitUntil: 'networkidle' }).catch(() => {})
      const body = one(await x.locator('body').innerText().catch(() => ''))
      ok(`다른 회사 대표: C1 ${u.includes('pay') ? '정산' : '출퇴근'} 탭에 상자·배지·이름 안 보임`, (await x.locator('[data-pay-late],[data-att-late],[data-att-late-note]').count()) === 0 && !names.test(body), body.slice(0, 80))
    }
    // 대조: C3 대표는 자기 공고(JX)에서 P1의 5시간 늦은 시작을 봄
    await x.goto(PAY(JX), { waitUntil: 'networkidle' })
    const xb = x.locator('[data-pay-late]')
    await xb.waitFor({ timeout: 15000 }).catch(() => {})
    ok("대조: C3 대표는 자기 공고에서 '늦게 시작한 근무 1건' (늦게가617 5시간)", (await xb.getAttribute('data-pay-late').catch(() => '')) === '1' && /늦게가617 · .* 시작 10:00보다 5시간 늦게\(15:00\)/.test(one(await xb.innerText().catch(() => ''))), one(await xb.innerText().catch(() => '')))
    await x.context().close()
    const n2 = await mk(N, { company: C2 })
    for (const u of [PAY(JS), ATT(JS)]) {
      await n2.goto(u, { waitUntil: 'networkidle' }).catch(() => {})
      ok(`같은 관리자가 C2를 보는 중: C1 ${u.includes('pay') ? '정산' : '출퇴근'} 탭 상자·배지 안 보임`, (await n2.locator('[data-pay-late],[data-att-late],[data-att-late-note]').count()) === 0 && !names.test(one(await n2.locator('body').innerText().catch(() => ''))))
    }
    await n2.context().close()

    // ── 2. 정산 탭 상자 ──
    const a = await mk(N, { company: C1 })
    await a.goto(PAY(JS), { waitUntil: 'networkidle' })
    const box = a.locator('[data-pay-late]')
    await box.waitFor({ timeout: 15000 }).catch(() => {})
    const boxText = one(await box.innerText().catch(() => ''))
    ok("상자: '늦게 시작한 근무 3건' (4시간 · 동의한 09:00 기준 3시간 · 1시간 30분)", (await box.getAttribute('data-pay-late').catch(() => '')) === '3' && /늦게 시작한 근무 3건/.test(boxText), boxText)
    const top = box.locator('[data-pay-late-top]')
    const want = `늦게가617 · ${md(D1)} 시작 10:00보다 4시간 늦게(14:00) (외 2건) · 시작 뒤만 들어가요`
    ok(`아랫줄: '${want}'`, one(await top.innerText().catch(() => '')) === want && (await top.getAttribute('data-pay-late-top').catch(() => '')) === '240', one(await top.innerText().catch(() => '')))
    ok("'확인 ›'", one(await box.locator('[data-pay-late-go]').innerText().catch(() => '')) === '확인 ›')
    ok('60분 이하·고친 출근·지급 끝남·동의한 시간대로 시작·긴급 QR 합류는 없음', !/조금다617|고친라617|지급마617|바뀐바617|긴급사617/.test(boxText), boxText)
    ok('누르면: 출퇴근 탭 그날 · 그 사람 기록 칸 (정산 탭으로 돌아오게)', (await box.getAttribute('href').catch(() => '')) === `/admin/jobs/${JS}?tab=att&date=${D1}&fix=${P1}&from=pay#att-${P1}`, await box.getAttribute('href').catch(() => ''))
    const bar = box.locator('[data-pay-late-bar]')
    const barInfo = await bar.evaluate((e) => { const f = e.firstElementChild.getBoundingClientRect(), t = e.getBoundingClientRect(); return { v: e.getAttribute('data-pay-late-bar'), w: Math.round((f.width / t.width) * 100), right: Math.abs(f.right - t.right) < 2, hidden: e.getAttribute('aria-hidden') } }).catch(() => ({}))
    ok('막대: 예정 8시간 중 시작 뒤 4시간 = 50% · 오른쪽에 붙음', barInfo.v === '50' && barInfo.w >= 45 && barInfo.w <= 55 && barInfo.right && barInfo.hidden === 'true', JSON.stringify(barInfo))
    ok('움직임: 상자 올라옴 0.25초 · 막대 차오름 0.25초', (await anim(box)) === 'rise 0.25s' && (await anim(bar.locator('span').first())) === 'grow 0.25s', `${await anim(box)} / ${await anim(bar.locator('span').first())}`)
    ok('360px: 상자가 화면 안 · 옆으로 안 밀림', (await box.evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= 360 }).catch(() => false)) && (await noSide(a)))
    const topLine = await box.locator('b').first().evaluate((e) => e.getBoundingClientRect().height).catch(() => 99)
    ok('360px: 윗줄 한 줄', topLine <= 22, String(topLine))
    if (SHOTS) {
      await box.scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(450)
      await a.screenshot({ path: `${SHOTS}/617-pay.png` }).catch(() => {})
    }
    await a.goto(PAY(J0), { waitUntil: 'networkidle' })
    await a.waitForTimeout(400)
    ok('제때 시작한(40분 늦게) 공고: 상자 없음', (await a.locator('[data-pay-late]').count()) === 0)

    // ── 3. 출퇴근 탭 배지 · 기록 칸 안내 ──
    await a.goto(ATT(JS), { waitUntil: 'networkidle' })
    await a.locator(`#att-${P1}`).waitFor({ timeout: 15000 }).catch(() => {})
    const badge = async (uid) => {
      const loc = a.locator(`#att-${uid} [data-att-late]`)
      if (!(await loc.count())) return { plain: one(await a.locator(`#att-${uid} .badge`).filter({ hasText: '지각' }).first().innerText().catch(() => '')) }
      return loc.evaluate((e) => ({ tag: e.tagName, text: (e.textContent ?? '').replace(/\s+/g, ' ').trim(), v: e.getAttribute('data-att-late'), href: e.getAttribute('href') }))
    }
    const b1 = await badge(P1)
    ok("1시간 넘게 늦게 · 그대로 · 지급 전: '지각 4시간 · 보기 ›' 링크", b1.tag === 'A' && b1.text === '지각 4시간 · 보기 ›' && b1.v === '240' && b1.href === `/admin/jobs/${JS}?tab=att&date=${D1}&fix=${P1}#att-${P1}`, JSON.stringify(b1))
    const b3 = await badge(P3), b4 = await badge(P4), b7 = await badge(P7)
    ok("50분 늦게: 예전 그대로 '지각 50분' (링크 아님)", b3.plain === '지각 50분', JSON.stringify(b3))
    ok("출근을 고친 사람·긴급 QR 합류: 예전 그대로 '지각 n' (링크 아님)", b4.plain === '지각 3시간' && b7.plain === '지각 4시간', JSON.stringify([b4, b7]))
    const hidNotes = await a.locator('[data-att-late-note]').evaluateAll((es) => es.map((e) => [e.closest('[id^="att-"]')?.id, e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true })]))
    ok('기록 칸 안내는 1시간 넘게·그대로·지급 전·긴급 합류 아닌 사람만 (그날 2명) · 접혀 있으면 안 보임', hidNotes.length === 2 && hidNotes.every(([, v]) => !v) && hidNotes.map(([i]) => i).sort().join() === [`att-${P1}`, `att-${P2}`].sort().join(), JSON.stringify(hidNotes))
    const bb = await a.locator(`#att-${P1} [data-att-late]`).evaluate((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, h: r.height } }).catch(() => ({}))
    ok('360px: 배지가 화면 안 · 한 줄', bb.l >= 0 && bb.r <= 360 && bb.h <= 24, JSON.stringify(bb))
    await a.locator(`#att-${P1} [data-att-late]`).click()
    await a.waitForURL((u) => u.searchParams.get('fix') === P1, { timeout: 15000 }).catch(() => {})
    const note = a.locator(`#att-${P1} [data-att-late-note]`)
    await note.waitFor({ timeout: 15000 }).catch(() => {})
    ok("누르면: 기록 칸 안내 '예정보다 4시간 늦게 시작했어요'", (await note.getAttribute('data-att-late-note').catch(() => '')) === '240' && /예정보다 4시간 늦게 시작했어요/.test(one(await note.innerText().catch(() => ''))) && /아래 출근 칸을 고쳐 주세요/.test(one(await note.innerText().catch(() => ''))), one(await note.innerText().catch(() => '')))
    ok("막대 앞 글자: '예정 10:00 · 14:00 시작' · 끝 '18:00'", one(await note.locator('[data-att-late-starts]').innerText().catch(() => '')) === '예정 10:00 · 14:00 시작' && one(await note.locator('[data-att-late-bar] > span').last().innerText().catch(() => '')) === '18:00')
    const nbar = note.locator('[data-att-late-bar]')
    await a.waitForTimeout(450) // 막대가 다 차오른 뒤 잼
    const nInfo = await nbar.evaluate((e) => { const t = e.querySelector('[aria-hidden]'); const f = t?.firstElementChild; return { v: e.getAttribute('data-att-late-bar'), w: t && f ? Math.round((f.getBoundingClientRect().width / t.getBoundingClientRect().width) * 100) : -1 } }).catch(() => ({}))
    ok('안내 막대: 50%', nInfo.v === '50' && nInfo.w >= 45 && nInfo.w <= 55, JSON.stringify(nInfo))
    ok('막대 차오름 0.25초 · 출퇴근 탭에서 직접 열면 안내 칸은 톡 없음', (await anim(nbar.locator('[aria-hidden] > span'))) === 'grow 0.25s' && (await anim(note)).startsWith('none'), `${await anim(nbar.locator('[aria-hidden] > span'))} / ${await anim(note)}`)
    const b1o = await badge(P1)
    ok("기록 칸이 열려 있으면 배지는 그냥 '지각 4시간'", b1o.plain === '지각 4시간', JSON.stringify(b1o))
    const nb = await note.evaluate((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right } }).catch(() => ({}))
    ok('360px: 안내 칸 화면 안 · 옆 밀림 없음', nb.l >= 0 && nb.r <= 360 && (await noSide(a)), JSON.stringify(nb))
    if (SHOTS) {
      await note.scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(400)
      await a.screenshot({ path: `${SHOTS}/617-att.png` }).catch(() => {})
    }
    // 정산 탭에서 오면 톡
    await a.goto(PAY(JS), { waitUntil: 'networkidle' })
    await a.locator('[data-pay-late]').click()
    await a.waitForURL((u) => u.searchParams.get('from') === 'pay' && u.searchParams.get('fix') === P1, { timeout: 15000 }).catch(() => {})
    const pn = a.locator(`#att-${P1} [data-att-late-note]`)
    await pn.waitFor({ timeout: 15000 }).catch(() => {})
    ok('정산 탭에서 오면: 안내 칸 톡 0.25초 · 저장하면 정산 탭으로 (back=pay 그대로)', (await anim(pn)) === 'pop 0.25s' && (await a.locator(`#att-${P1} input[name="back"][value="pay"]`).count()) === 1, await anim(pn))
    // 고친 사람은 기록 칸을 열어도 안내 없음
    await a.goto(ATT(JS, `&fix=${P4}#att-${P4}`), { waitUntil: 'networkidle' })
    await a.waitForTimeout(400)
    ok('출근을 고친 사람: 기록 칸을 열어도 안내 없음', (await a.locator(`#att-${P4} [data-att-edit="open"]`).count()) === 1 && (await a.locator(`#att-${P4} [data-att-late-note]`).count()) === 0)
    await a.goto(ATT(JS, `&fix=${P7}#att-${P7}`), { waitUntil: 'networkidle' })
    await a.waitForTimeout(400)
    ok('긴급 QR 합류: 기록 칸을 열어도 안내 없음', (await a.locator(`#att-${P7} [data-att-edit="open"]`).count()) === 1 && (await a.locator(`#att-${P7} [data-att-late-note]`).count()) === 0)
    await a.context().close()

    // ── 4. 근무자 '지난 근무' ──
    const card = (p, jid) => p.locator(`[data-history-job="${jid}"]`)
    const sumText = async (p, jid) => one(await card(p, jid).locator('[data-history-days] > summary').innerText().catch(() => ''))
    const w1 = await mk(P1)
    await w1.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    await card(w1, JS).waitFor({ timeout: 15000 }).catch(() => {})
    ok("접힌 줄: '· 늦게 시작 1일' (주황)", /· 늦게 시작 1일$/.test(await sumText(w1, JS)) && (await card(w1, J0).locator('[data-history-late-count]').count()) === 0, await sumText(w1, JS))
    await card(w1, JS).locator('[data-history-days] > summary').click()
    const wl = card(w1, JS).locator(`[data-history-day="${D1}"] [data-history-late]`)
    await wl.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    const wInfo = await wl.evaluate((e) => ({ v: e.getAttribute('data-history-late'), text: [e.firstElementChild?.textContent, e.querySelector('[data-history-late-text]')?.textContent].map((t) => (t ?? '').replace(/\s+/g, ' ').trim()).join(' '), bar: e.querySelector('[data-history-late-bar]')?.getAttribute('data-history-late-bar'), h: Math.round(e.getBoundingClientRect().height), r: Math.round(e.getBoundingClientRect().right) })).catch(() => ({}))
    ok("펼치면: '늦게 시작 예정 10:00 · 4시간 늦게' + 막대 50% · 한 줄 · 화면 안", wInfo.v === '240' && wInfo.text === '늦게 시작 예정 10:00 · 4시간 늦게' && wInfo.bar === '50' && wInfo.h <= 22 && wInfo.r <= 360, JSON.stringify(wInfo))
    ok('펼칠 때 막대 차오름 0.25초', (await anim(card(w1, JS).locator('[data-history-late-fill]').first())) === 'grow 0.25s', await anim(card(w1, JS).locator('[data-history-late-fill]').first()))
    ok('제때 시작한 공고: 줄 없음', (await card(w1, J0).locator('[data-history-late]').count()) === 0)
    ok('360px 옆 밀림 없음 (지난 근무)', await noSide(w1))
    if (SHOTS) { await card(w1, JS).screenshot({ path: `${SHOTS}/617-history.png` }).catch(() => {}) }
    await w1.context().close()
    for (const [uid, label] of [[P4, '담당자가 출근을 고친 날'], [P7, '긴급 QR로 합류한 공고'], [P6, '동의한 시간(13:00)대로 시작']]) {
      const w = await mk(uid)
      await w.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
      await card(w, JS).waitFor({ timeout: 15000 }).catch(() => {})
      ok(`${label}: '늦게 시작' 줄·접힌 줄 수 없음`, (await w.locator('[data-history-late],[data-history-late-count]').count()) === 0 && (await card(w, JS).count()) === 1)
      await w.context().close()
    }
    const w3 = await mk(P3)
    await w3.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    await card(w3, JS).waitFor({ timeout: 15000 }).catch(() => {})
    ok("50분 늦게 (근무자 화면 기준 10분 넘게): '늦게 시작 1일' · 줄 보임", /· 늦게 시작 1일$/.test(await sumText(w3, JS)) && (await w3.locator(`[data-history-late="50"]`).count()) === 1, await sumText(w3, JS))
    // 자료 분리: 다른 근무자(P3) 화면에 P1의 다른 회사 공고·이름 없음
    ok('다른 근무자 화면엔 남의 공고(JX)·이름 없음', (await card(w3, JX).count()) === 0 && !names.test(one(await w3.locator('body').innerText().catch(() => ''))))
    await w3.context().close()
    const xo = await mk(O, { company: C3 })
    await xo.goto(`${D}/me/history`, { waitUntil: 'networkidle' }).catch(() => {})
    ok("다른 회사 대표의 /me/history: 남의 '늦게 시작' 줄·이름 없음", (await xo.locator('[data-history-late],[data-history-late-count]').count()) === 0 && !names.test(one(await xo.locator('body').innerText().catch(() => ''))))
    await xo.context().close()

    // ── 5. 움직임 줄이기 ──
    const r = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await r.goto(PAY(JS), { waitUntil: 'networkidle' })
    await r.locator('[data-pay-late]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('움직임 줄이기: 상자 보임 · 상자·막대 움직임 없음', (await r.locator('[data-pay-late]').count()) === 1 && (await anim(r.locator('[data-pay-late]'))).startsWith('none') && (await anim(r.locator('[data-pay-late-bar] > span'))).startsWith('none'))
    await r.goto(ATT(JS, `&fix=${P1}&from=pay#att-${P1}`), { waitUntil: 'networkidle' })
    const rn = r.locator(`#att-${P1} [data-att-late-note]`)
    await rn.waitFor({ timeout: 15000 }).catch(() => {})
    ok('움직임 줄이기: 안내 보임 · 톡·막대 차오름 없음', (await rn.isVisible().catch(() => false)) && (await anim(rn)).startsWith('none') && (await anim(rn.locator('[data-att-late-bar] [aria-hidden] > span'))).startsWith('none'))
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
  console.log(fails ? `\n${fails} FAILED` : '\n== batch617: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
