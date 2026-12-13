// ✏️ 새 파일 · 묶음 559 (정기 개선 2026-12-13 18:35)
// 관리자 홈 '오늘 진행 행사' 카드에 오늘 아파서·다쳐서·개인 사정으로 쉬는 사람과 먼저 귀가한 사람 줄
// ① 줄 '오늘 쉼 n · 먼저 귀가 n' + 이름·사유 칩 3명까지 ('🤒 아파서' · '🙏 사정으로' · '🩹 다쳐서 귀가') + '외 n명 · 출퇴근 보기 →' (출퇴근 탭 #sick-rest)
//    · 다시 오늘을 근무일로 넣은 사람 · 오늘 출근한 사람 · 다른 날 쉰 사람 · 보통 퇴근은 안 보임 · 미출근에 안 셈
// ② 회사 간 자료 분리: 다른 회사 활동 기록(우리 공고 id를 적어도)은 안 보임 · 다른 회사 관리자 홈엔 우리 사람 안 보임 (그 회사 사람만)
// ③ '출퇴근 보기 →'를 누르면(앱 안 이동) 출퇴근 탭 '이날 쉼' 상자로 내려가 테두리 (data-hash-focus) · 주소로 바로 오면 :target 퍼짐(flash-ring)
// ④ 칩 톡 0.25초 · 움직임 줄이기면 칩·퍼짐 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch559.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5590000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), M = id('aaaaaaaa', 1)
const U = (n) => id('bbbbbbbb', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kMin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }

;(async () => {
  // 자정 근처면 '어제·오늘·내일'이 바뀌어 기록이 엇갈림 → 잠깐 기다림
  while (kMin() < 20 || kMin() > 23 * 60 + 40) await new Promise((r) => setTimeout(r, 30000))
  const Y = kday(-1), T = kday(0), N = kday(1)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [], users = []
  const J1 = id('cccccccc', 1), J2 = id('cccccccc', 2)
  await rest('jobs', 'POST', { ...jb, id: J1, company_id: C1, company: { company_name: '주식회사 테스트' }, title: '사흘 행사559', status: 'open', start_date: Y, end_date: N, start_time: '00:10:00', end_time: '23:55:00', pay_day: null, required_docs: [], applications: [{ status: 'approved' }], attendance: [], created_at: at })
  jobs.push(J1)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째559', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표559', phone: '01055900099', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  await rest('jobs', 'POST', { ...jb, id: J2, company_id: C2, company: { company_name: '둘째559' }, title: '둘째행사559', created_by: M, status: 'open', start_date: T, end_date: T, start_time: '00:10:00', end_time: '23:55:00', pay_day: null, required_docs: [], applications: [{ status: 'approved' }], attendance: [], created_at: at })
  jobs.push(J2)
  const [JA] = await rest(`jobs?id=eq.${J1}`)
  const [JB] = await rest(`jobs?id=eq.${J2}`)
  // days: 근무일 (null이면 모든 날) · att: 오늘 출근 기록 ({ out, note }) · sick: 활동 기록 [{ days, reason, co, min }]
  const person = async (n, name, { job = JA, co = C1, days = null, att = null, sick = [] } = {}) => {
    const uid = U(n)
    const phone = `010559000${String(n).padStart(2, '0')}`
    await rest('users', 'POST', { ...ub, id: uid, name, phone, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
    users.push(uid)
    // 가짜 DB는 공고·사람을 함께 읽어 오지 않아서 job·user를 넣어 둠 (실제 DB에선 job:jobs(…)·user:users(…)로 읽힘)
    await rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: job.id, user_id: uid, company_id: co, status: 'approved', available_dates: days, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job, user: { id: uid, name, phone, photo_at: null, member_type: 'worker' } })
    if (att) await rest('attendance', 'POST', { id: id('dddddddd', n), job_id: job.id, user_id: uid, company_id: co, work_date: T, clock_in: ago(120), clock_out: att.out ? ago(att.out) : null, adj_in: null, adj_out: null, source: 'app', note: att.note ?? null, confirmed: false, paid: false, job })
    for (const [i, s] of sick.entries())
      await rest('audit_logs', 'POST', { id: 5590000 + n * 10 + i, actor_id: A, action: 'attendance.sickday', target_user_id: uid, detail: `${s.job ?? job.id} ${s.days.join(',')} ${s.reason}`, company_id: s.co ?? co, created_at: ago(s.min ?? 30) })
    return uid
  }
  // 우리 회사 (사흘 행사)
  await person(1, '쉼하나559', { days: [Y, N], sick: [{ days: [T], reason: '아파서', min: 10 }] })
  await person(2, '쉼둘559', { days: [Y, N], sick: [{ days: [T], reason: '개인 사정으로', min: 20 }] })
  await person(3, '귀가셋559', { att: { out: 15, note: '다쳐서 먼저 귀가 · 관리자 기록' } })
  await person(4, '쉼넷559', { days: [Y, N], sick: [{ days: [T], reason: '아파서', min: 40 }] })
  await person(5, '다시다섯559', { days: null, sick: [{ days: [T], reason: '아파서', min: 50 }] }) // 쉬는 날로 바꿨다가 다시 오늘을 근무일로 넣음 → 안 보임 · 미출근으로 셈
  await person(6, '왔음여섯559', { att: { out: null }, sick: [{ days: [T], reason: '아파서', min: 60 }] }) // 오늘 출근함 → 쉼에 안 보임
  await person(7, '평소일곱559', { att: { out: 5, note: null } }) // 보통 퇴근 → 안 보임
  await person(8, '어제여덟559', { days: [T, N], att: { out: null }, sick: [{ days: [Y], reason: '아파서', min: 70 }] }) // 어제 쉼 → 오늘 줄엔 안 보임
  await person(10, '가짜열559', { days: [Y, N], sick: [{ days: [T], reason: '아파서', co: C2, min: 5 }] }) // 다른 회사 활동 기록이 우리 공고 id를 적음 → 안 보임
  // 다른 회사 (오늘 행사)
  await person(9, '남의아홉559', { job: JB, co: C2, days: null, sick: [{ days: [T], reason: '다쳐서', min: 25 }] })
  await rest(`applications?id=eq.${id('eeeeeeee', 9)}`, 'PATCH', { status: 'cancelled' }) // 하루 행사에서 오늘을 빼면 남은 날이 없어 확정 취소 (이름은 지원 기록으로 읽힘)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const card = (p, jid) => p.locator(`#today-${jid}`)
  const NOT = ['다시다섯559', '왔음여섯559', '평소일곱559', '어제여덟559', '가짜열559', '남의아홉559']

  try {
    // ── 1. 우리 회사 관리자 홈 ──
    const a = await mk(A)
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const c = card(a, J1)
    await c.waitFor({ timeout: 15000 }).catch(() => {})
    const row = c.locator('[data-today-sick]')
    ok('오늘 행사 카드에 쉼 줄 하나', (await row.count()) === 1)
    const label = one(await row.locator('[data-today-sick-label]').innerText().catch(() => ''))
    ok("'오늘 쉼 3 · 먼저 귀가 1'", label === '오늘 쉼 3 · 먼저 귀가 1', label)
    const chips = await row.locator('[data-today-sick-name]').evaluateAll((els) => els.map((e) => `${e.getAttribute('data-today-sick-name')}:${e.textContent.replace(/\s+/g, ' ').trim()}`))
    ok('칩 3명까지 · 쉬는 사람 먼저', chips.length === 3 && chips.every((x) => x.startsWith('rest:')), JSON.stringify(chips))
    // 칩 글자: 이름 + 사유 (사이 띄움은 칩의 gap)
    ok("칩 '이름 🤒 아파서' · '이름 🙏 사정으로'", JSON.stringify([...chips].sort()) === JSON.stringify(['rest:쉼넷559🤒 아파서', 'rest:쉼둘559🙏 사정으로', 'rest:쉼하나559🤒 아파서'].sort()), JSON.stringify(chips))
    const link = row.locator('[data-today-sick-link]')
    ok("'외 1명 · 출퇴근 보기 →' → 출퇴근 탭 이날 쉼 상자", one(await link.innerText().catch(() => '')) === '외 1명 · 출퇴근 보기 →' && (await link.getAttribute('href')) === `/admin/jobs/${J1}?tab=att&date=${T}#sick-rest`, `${one(await link.innerText().catch(() => ''))} ${await link.getAttribute('href').catch(() => '')}`)
    const rowText = one(await row.innerText().catch(() => ''))
    ok('다시 근무일로 넣은 사람 · 출근한 사람 · 보통 퇴근 · 어제 쉰 사람 · 다른 회사 기록은 안 보임', NOT.every((x) => !rowText.includes(x)), rowText)
    const tone = await row.locator('[data-today-sick-name] span').evaluateAll((els) => els.map((e) => e.className))
    ok('사유 색: 아파서 하늘색 · 개인 사정 회색', tone.some((x) => x.includes('text-sky-700')) && tone.some((x) => x.includes('text-slate-600')), JSON.stringify(tone))
    if (kMin() > 15 && kMin() < 23 * 60 + 50) {
      const head = one(await c.locator('a').first().innerText().catch(() => ''))
      ok("쉬는 사람은 미출근에 안 셈 ('미출근 1명' · 다시다섯만)", /미출근\s*1명/.test(head), head)
    }
    const anim = await row.locator('[data-today-sick-name]').first().evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` })
    ok('칩 톡 0.25초', !anim.startsWith('none') && anim.endsWith('0.25s'), anim)
    ok('360px: 옆으로 밀리지 않음', await noSide(a))
    if (SHOTS) { await c.scrollIntoViewIfNeeded(); await a.waitForTimeout(400); await c.screenshot({ path: `${SHOTS}/559-admin-today.png` }) }

    // ── 2. '출퇴근 보기 →' 누르기 (앱 안 이동) → 이날 쉼 상자로 + 테두리 ──
    await Promise.all([a.waitForURL((u) => u.pathname === `/admin/jobs/${J1}`, { timeout: 20000 }).catch(() => {}), link.click()])
    await a.waitForLoadState('networkidle').catch(() => {})
    const box = a.locator('[data-att-sick-rest]')
    await box.waitFor({ timeout: 15000 }).catch(() => {})
    await a.waitForTimeout(700)
    const focused = await box.getAttribute('data-hash-focus').catch(() => null)
    const inView = await box.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight }).catch(() => false)
    ok('출퇴근 탭: 이날 쉼 상자가 화면 안 · 테두리 (data-hash-focus)', focused !== null && inView, `focus=${focused} inView=${inView}`)
    const ring = await box.evaluate((e) => getComputedStyle(e).boxShadow).catch(() => '')
    ok('테두리가 실제로 보임 (2px 하늘색 box-shadow)', /0px 0px 0px 2px/.test(ring), ring)
    const boxNames = await a.locator('[data-att-sick-rest-name]').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()))
    ok('상자: 쉼하나·쉼둘·쉼넷 (가짜열·남의아홉 없음)', boxNames.length === 3 && ['쉼하나559', '쉼둘559', '쉼넷559'].every((x) => boxNames.some((y) => y.startsWith(x))) && !boxNames.some((y) => y.includes('가짜열') || y.includes('남의아홉')), JSON.stringify(boxNames))
    ok('360px: 옆으로 밀리지 않음 (출퇴근 탭)', await noSide(a))
    if (SHOTS) { await a.waitForTimeout(200); await a.screenshot({ path: `${SHOTS}/559-att-landing.png` }) }
    await a.context().close()

    // ── 3. 주소로 바로 오면 :target 퍼짐 (flash-ring) · 움직임 줄이기면 없음 ──
    const d = await mk(A)
    await d.goto(`${D}/admin/jobs/${J1}?tab=att&date=${T}#sick-rest`, { waitUntil: 'networkidle' })
    const dAnim = await d.locator('[data-att-sick-rest]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '')
    ok('주소로 바로 오면 상자 테두리가 한 번 퍼짐 (flash-ring)', dAnim === 'flash-ring', dAnim)
    await d.context().close()
    const r = await mk(A, { reducedMotion: 'reduce' })
    await r.goto(`${D}/admin/jobs/${J1}?tab=att&date=${T}#sick-rest`, { waitUntil: 'networkidle' })
    const rAnim = await r.locator('[data-att-sick-rest]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '')
    ok('움직임 줄이기: 상자 퍼짐 없음', rAnim === 'none', rAnim)
    await r.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const rChip = await card(r, J1).locator('[data-today-sick-name]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '')
    ok('움직임 줄이기: 칩 톡 없음', rChip === 'none', rChip)
    await r.context().close()

    // ── 4. 먼저 귀가만 있으면 칩 '이름 🩹 다쳐서 귀가' · 고리는 출퇴근 탭(#sick-rest 없음) ──
    for (const n of [1, 2, 4]) await rest(`applications?id=eq.${id('eeeeeeee', n)}`, 'PATCH', { available_dates: [Y, T, N] }) // 다시 오늘을 근무일로 → 쉼에서 빠짐
    const e = await mk(A)
    await e.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const row2 = card(e, J1).locator('[data-today-sick]')
    const label2 = one(await row2.locator('[data-today-sick-label]').innerText().catch(() => ''))
    const chip2 = await row2.locator('[data-today-sick-name]').evaluateAll((els) => els.map((x) => `${x.getAttribute('data-today-sick-name')}:${x.textContent.replace(/\s+/g, ' ').trim()}`))
    ok("먼저 귀가만: '먼저 귀가 1' · 칩 '귀가셋559 🩹 다쳐서 귀가'", label2 === '먼저 귀가 1' && chip2.length === 1 && chip2[0] === 'left:귀가셋559🩹 다쳐서 귀가', `${label2} ${JSON.stringify(chip2)}`)
    const tone2 = await row2.locator('[data-today-sick-name] span').first().getAttribute('class').catch(() => '')
    ok('다쳐서는 주황 글씨', (tone2 ?? '').includes('text-amber-700'), tone2)
    const href2 = await row2.locator('[data-today-sick-link]').getAttribute('href').catch(() => '')
    ok("고리 '출퇴근 보기 →' (쉼 상자가 없어서 #sick-rest 없음)", href2 === `/admin/jobs/${J1}?tab=att&date=${T}` && one(await row2.locator('[data-today-sick-link]').innerText().catch(() => '')) === '출퇴근 보기 →', href2)
    await e.context().close()

    // ── 5. 다른 회사 관리자 홈: 그 회사 사람만 ──
    const o = await mk(M)
    await o.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const oc = card(o, J2)
    await oc.waitFor({ timeout: 15000 }).catch(() => {})
    const oRow = one(await oc.locator('[data-today-sick]').innerText().catch(() => ''))
    ok("다른 회사 홈: '오늘 쉼 1' · 남의아홉559 🩹 다쳐서", oRow.startsWith('오늘 쉼 1') && oRow.includes('남의아홉559') && oRow.includes('🩹 다쳐서'), oRow)
    const oAll = one(await o.locator('main').innerText().catch(() => ''))
    ok('다른 회사 홈: 우리 회사 사람·공고 안 보임', !['쉼하나559', '쉼둘559', '쉼넷559', '귀가셋559', '사흘 행사559'].some((x) => oAll.includes(x)) && (await card(o, J1).count()) === 0)
    await o.context().close()
    // 우리 회사 홈엔 남의아홉 안 보임 (위에서 확인) · 다른 회사 공고 카드도 없음
    const a2 = await mk(A)
    await a2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    ok('우리 회사 홈: 다른 회사 공고 카드 없음 · 남의아홉 안 보임', (await card(a2, J2).count()) === 0 && !one(await a2.locator('main').innerText().catch(() => '')).includes('남의아홉559'))
    await a2.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const u of users) {
      for (const x of (await rest(`attendance?user_id=eq.${u}`)) ?? []) await rest(`attendance?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`applications?user_id=eq.${u}`)) ?? []) await rest(`applications?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`audit_logs?target_user_id=eq.${u}`)) ?? []) await rest(`audit_logs?id=eq.${x.id}`, 'DELETE')
      await rest(`users?id=eq.${u}`, 'DELETE')
    }
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    await rest(`company_members?user_id=eq.${M}`, 'DELETE')
    await rest(`users?id=eq.${M}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
