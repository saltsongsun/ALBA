// 묶음 621 (✏️ 사용자 요청 2026-12-22 "버튼위주로 하고 누르면 나오는 식으로해서 심플하게 … 상황별로 버튼을 잘 정리해줘" · 2단계 정산 탭)
// 정산 탭 위쪽 상황 버튼 4개: 지급 전 확인 · 계좌 없음 · 예정일 알리기 · 지급 · 파일
//   - 버튼: 건수 · 가장 급한 것 한 줄 (+ 외 n) · 색 = 가장 급한 것 (빨강·주황·파랑) · 할 일 없으면 흐린 칸 ('✓ …')
//   - 처음 펼친 것: 확인할 근무 → (지급 전) 계좌 없음 → 알린 정산일이 오늘·지남 → 지급 · 파일(지급 전 있음) · 모두 없으면 다 닫힘
//   - 한 번에 하나만 펼침 · 다시 누르면 닫힘 · 펼친 칸은 버튼 아래 · 휴대폰 2×2 · 넓은 화면 한 줄 · 360px 옆 밀림 없음
//   - 상자 안 글·버튼은 예전 그대로 (자리만 버튼 아래로) · 요약·규칙 줄·표는 늘 보임
//   - 움직임 줄이기면 색 바뀜·톡 없음
// 회사별 자료 분리 점검 49: 다른 회사 대표 · 같은 관리자가 다른 회사를 보는 중 → 버튼·이름 안 보임 (대조: 그 회사 대표는 자기 공고에서 보임)
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch621.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac, createCipheriv, randomBytes } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const ENC = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const encrypt = (plain) => { const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', Buffer.from(ENC, 'base64'), iv); const b = Buffer.concat([c.update(plain, 'utf8'), c.final()]); return 'v1:' + Buffer.concat([iv, c.getAuthTag(), b]).toString('base64') }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6210000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4, 5].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P4, P5] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['계좌없음가621', '늦게나621', '퇴근없음다621', '보통라621', '보통마621'][i]]))
const [JA, JB, JC, JD, JE, JX] = [1, 2, 3, 4, 5, 6].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const D1 = kday(-2), D2 = kday(-1), D3 = kday(-3), D4 = kday(-4)

;(async () => {
  // 자정 바로 앞뒤에는 '어제·그제'·'오늘이 정산일' 날짜가 바뀔 수 있어 잠깐 기다림
  for (;;) { const m = kmin(); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const at = new Date(Date.now() - 6 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], jobs = []

  // ── 준비: 보통 관리자 N (C1·C2) · 다른 회사 대표 O (C3만) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째621', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사621', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자621', phone: '01062100001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표621', phone: '01062100002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  const ACC = {} // 사람별 계좌 (지원서에 붙이는 user 정보에도 같이 넣음)
  const acct = (no) => ({ bank_name: '하나', bank_account_enc: encrypt(no), account_holder: '근무자', bank_changed_at: '2026-09-01T00:00:00Z' })
  for (const [n, uid] of PS.entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `0106210001${n}`, nickname: null, photo_at: null, bank_name: null, bank_account_enc: null, account_holder: null, careers: [], created_at: '2026-09-01T00:00:00Z', ...(uid === P1 ? {} : (ACC[uid] = acct(`11122233${n}44`))) })

  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 10, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300 }
  const mkJob = async (jid, title, cid, start, end) => {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: cid, company: { company_name: cid === C1 ? c1.company_name : '남의회사621' }, title, created_by: cid === C1 ? N : O, status: 'closed', start_date: start, end_date: end, start_time: '10:00:00', end_time: '18:00:00' })
    jobs.push(jid)
  }
  await mkJob(JA, '할 일 많은 정산621', C1, D1, D2)
  await mkJob(JB, '지급만 남은 정산621', C1, D1, D1)
  await mkJob(JC, '다 끝난 정산621', C1, D4, D4)
  await mkJob(JD, '계좌만 빠진 정산621', C1, D3, D3)
  await mkJob(JE, '오늘 정산일621', C1, D3, D3)
  await mkJob(JX, '남의회사 행사621', C3, D4, D4)
  const fullJob = {}
  for (const j of jobs) fullJob[j] = (await rest(`jobs?id=eq.${j}`))[0]
  // 출퇴근 기록: [사람, 공고, 날짜, 출근, 퇴근(null = 없음), 지급]
  const rows = [
    [P1, JA, D1, '10:00', '18:00', false], // 계좌 없음 · 지급 전
    [P2, JA, D1, '13:00', '18:00', false], // 3시간 늦게 시작 (주황)
    [P3, JA, D2, '10:00', null, false], // 퇴근 기록 없음 (빨강)
    [P4, JB, D1, '10:00', '18:00', false],
    [P5, JB, D1, '10:00', '18:00', false],
    [P4, JC, D4, '10:00', '18:00', true], // 지급 끝남
    [P1, JD, D3, '10:00', '18:00', false], // 계좌 없음만
    [P4, JE, D3, '10:00', '18:00', false],
    [P5, JE, D3, '10:00', '18:00', false],
    [P1, JX, D4, '10:00', '18:00', false], // 다른 회사(C3) 공고 · 계좌 없음
  ]
  let an = 0, tn = 0
  const seen = new Set()
  for (const [uid, job, date, inT, outT, paid] of rows) {
    if (!seen.has(uid + job)) {
      seen.add(uid + job)
      const aid = id('eeeeeeee', ++an)
      await rest('applications', 'POST', { id: aid, company_id: fullJob[job].company_id, job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: fullJob[job], user: { id: uid, name: NAME[uid], phone: '0106210000', photo_at: null, member_type: 'worker', bank_name: ACC[uid]?.bank_name ?? null, bank_account_enc: ACC[uid]?.bank_account_enc ?? null } }) // 가짜 DB는 join 대신 이 줄을 씀 (계좌도 사람 정보와 같게)
      apps.push(aid)
    }
    await rest('attendance', 'POST', {
      id: id('dddddddd', ++tn), company_id: fullJob[job].company_id, job_id: job, user_id: uid, work_date: date, clock_in: kst(date, inT), clock_out: outT ? kst(date, outT) : null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid, paid_at: paid ? at : null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: fullJob[job],
    })
  }
  // 정산 예정일 알림: JA는 그제(D1)로 알림 → 지남 · JE는 오늘로 알림
  const noon = (d) => new Date(`${d}T12:00:00+09:00`).toISOString()
  await rest('messages', 'POST', { id: 962101, thread_user_id: P1, sender_id: N, from_admin: true, company_id: C1, job_id: JA, body: `💰 정산 예정일 안내\n할 일 많은 정산621 · 정산 예정일: ${md(D1)}(월)`, read_at: null, created_at: noon(kday(-5)) })
  await rest('messages', 'POST', { id: 962102, thread_user_id: P4, sender_id: N, from_admin: true, company_id: C1, job_id: JE, body: `💰 정산 예정일 안내\n오늘 정산일621 · 정산 예정일: ${md(kday(0))}(월)`, read_at: null, created_at: noon(D3) })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion, width = 360 } = {}) => {
    const ctx = await b.newContext({ ...(width === 360 ? devices['Galaxy S9+'] : {}), viewport: { width, height: width === 360 ? 740 : 900 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const PAY = (jid) => `${D}/admin/jobs/${jid}?tab=pay`
  const go = async (p, jid) => { await p.goto(PAY(jid), { waitUntil: 'networkidle' }).catch(() => {}); await p.locator('[data-pay-sits]').waitFor({ state: 'attached', timeout: 15000 }).catch(() => {}) }
  const btn = (p, k) => p.locator(`[data-pay-sit-btn="${k}"]`)
  const tile = (p, k) => p.locator(`details[data-pay-sit="${k}"]`)
  const isOpen = (p, k) => tile(p, k).evaluate((e) => e.open).catch(() => null)
  const opened = (p) => p.locator('details[data-pay-sit]').evaluateAll((ds) => ds.filter((d) => d.open).map((d) => d.dataset.paySit))
  const txt = async (l) => one(await l.textContent().catch(() => ''))
  const box = (l) => l.boundingBox().catch(() => null)
  const names = /계좌없음가621|늦게나621|퇴근없음다621/

  try {
    // ── 1. 회사별 자료 분리 점검 49 ──
    const x = await mk(O, { company: C3 })
    await go(x, JA)
    ok('다른 회사 대표: C1 정산 탭에 상황 버튼·이름 안 보임', (await x.locator('[data-pay-sit],[data-pay-sit-empty],[data-pay-sits]').count()) === 0 && !names.test(await x.locator('body').innerText().catch(() => '')))
    // 대조: C3 대표는 자기 공고(JX)에서 계좌 없음(빨강) 버튼을 봄
    await go(x, JX)
    ok("대조: C3 대표는 자기 공고에서 '계좌 없음 1 · 계좌없음가621' (빨강·처음 펼침)", (await btn(x, 'account').getAttribute('data-pay-sit-tone').catch(() => '')) === 'rose' && /계좌없음가621/.test(await txt(x.locator('[data-pay-sit-btn="account"] [data-pay-sit-top]'))) && (await isOpen(x, 'account')) === true, await txt(btn(x, 'account')))
    await x.context().close()
    const n2 = await mk(N, { company: C2 })
    await go(n2, JA)
    ok('같은 관리자가 C2를 보는 중: C1 정산 탭 상황 버튼·이름 안 보임', (await n2.locator('[data-pay-sit],[data-pay-sit-empty],[data-pay-sits]').count()) === 0 && !names.test(await n2.locator('body').innerText().catch(() => '')))
    await n2.context().close()

    // ── 2. 할 일 많은 공고 (JA) · 360px ──
    const p = await mk(N, { company: C1 })
    await go(p, JA)
    ok("처음 펼친 것: '지급 전 확인' (확인할 근무가 있어서)", (await p.locator('[data-pay-sits]').getAttribute('data-pay-sits')) === 'check' && JSON.stringify(await opened(p)) === '["check"]', JSON.stringify(await opened(p)))
    const order = await p.evaluate(() => {
      const q = (s) => document.querySelector(s)
      const els = ['[data-pay-summary]', '[data-pay-rule]', '[data-pay-sits]', '[data-pay-table]'].map(q)
      return els.every(Boolean) && els.every((e, i) => i === 0 || els[i - 1].compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)
    })
    ok('차례: 요약 → 규칙 한 줄 → 상황 버튼 → 표 (요약·규칙·표는 늘 보임)', order && (await p.locator('[data-pay-summary]').isVisible()) && (await p.locator('[data-pay-rule]').isVisible()) && /시급/.test(await txt(p.locator('[data-pay-rule]'))))
    const ids = await p.locator('[data-pay-sit-btn]').evaluateAll((es) => es.map((e) => e.getAttribute('data-pay-sit-btn')))
    ok('버튼 4개: 지급 전 확인 · 계좌 없음 · 예정일 알리기 · 지급 · 파일', JSON.stringify(ids) === '["check","account","notice","tools"]' && /지급 전 확인/.test(await txt(btn(p, 'check'))) && /계좌 없음/.test(await txt(btn(p, 'account'))) && /예정일 알리기/.test(await txt(btn(p, 'notice'))) && /지급 · 파일/.test(await txt(btn(p, 'tools'))), JSON.stringify(ids))
    ok("'지급 전 확인': 빨강 · 2건 · '퇴근 기록 없음 1건 외 1'", (await btn(p, 'check').getAttribute('data-pay-sit-tone')) === 'rose' && (await txt(btn(p, 'check').locator('[data-pay-sit-count]'))) === '2' && (await txt(btn(p, 'check').locator('[data-pay-sit-top]'))) === '퇴근 기록 없음 1건 외 1', await txt(btn(p, 'check')))
    ok("'계좌 없음': 빨강 · 1 · '계좌없음가621'", (await btn(p, 'account').getAttribute('data-pay-sit-tone')) === 'rose' && (await txt(btn(p, 'account').locator('[data-pay-sit-count]'))) === '1' && (await txt(btn(p, 'account').locator('[data-pay-sit-top]'))) === '계좌없음가621', await txt(btn(p, 'account')))
    ok(`'예정일 알리기': 빨강 · '정산일 ${md(D1)}… 지남' · 숫자 없음`, (await btn(p, 'notice').getAttribute('data-pay-sit-tone')) === 'rose' && new RegExp(`^정산일 ${md(D1)}.* 지남$`).test(await txt(btn(p, 'notice').locator('[data-pay-sit-top]'))) && (await btn(p, 'notice').locator('[data-pay-sit-count]').count()) === 0, await txt(btn(p, 'notice')))
    ok("'지급 · 파일': 2 · '남은 지급 n원'", (await txt(btn(p, 'tools').locator('[data-pay-sit-count]'))) === '2' && /^남은 지급 [\d,]+원$/.test(await txt(btn(p, 'tools').locator('[data-pay-sit-top]'))), await txt(btn(p, 'tools')))
    // 펼친 '지급 전 확인' 안: 예전 상자 그대로 (정리할 근무 · 늦게 시작한 근무)
    await wait(400)
    ok("펼친 칸 안: 예전 '정리할 근무'·'늦게 시작한 근무' 상자가 그대로 보임", (await p.locator('[data-pay-panel="check"] [data-pay-warn]').isVisible().catch(() => false)) && (await p.locator('[data-pay-panel="check"] [data-pay-late]').isVisible().catch(() => false)) && /퇴근없음다621|퇴근 기록/.test(await txt(p.locator('[data-pay-panel="check"] [data-pay-warn]'))))
    ok('닫힌 칸 안 상자는 안 보임 (계좌 · 예정일 · 지급 버튼)', !(await p.locator('[data-pay-panel="account"] [data-no-account]').isVisible().catch(() => true)) && !(await p.locator('[data-pay-panel="notice"] [data-payday]').isVisible().catch(() => true)) && (await p.locator('[data-pay-panel="account"] [data-no-account]').count()) === 1 && (await p.locator('[data-pay-panel="notice"] [data-payday]').count()) === 1)
    // 자리: 휴대폰 2×2 · 펼친 칸은 버튼 아래
    const bx = await Promise.all(ids.map((k) => box(btn(p, k))))
    const panel = await box(p.locator('[data-pay-panel="check"]'))
    const two = bx.every(Boolean) && Math.abs(bx[0].y - bx[1].y) < 1 && Math.abs(bx[2].y - bx[3].y) < 1 && bx[2].y >= bx[0].y + bx[0].height && bx[0].x < bx[1].x && Math.abs(bx[0].x - bx[2].x) < 1 && bx.every((r) => Math.abs(r.height - 64) < 1 && r.width > 150)
    ok('360px: 버튼 2×2 (높이 64 · 폭 150 넘음) · 펼친 칸은 버튼 아래', two && panel && panel.y >= bx[3].y + bx[3].height, JSON.stringify(bx.map((r) => r && [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)])) + ' panel ' + (panel && Math.round(panel.y)))
    ok('360px: 옆 밀림 없음', await noSide(p))
    const bg = (k) => btn(p, k).evaluate((e) => getComputedStyle(e).backgroundColor).catch(() => '')
    ok('펼친 버튼은 색으로 채움 · 닫힌 버튼은 흰색', (await bg('check')) !== 'rgb(255, 255, 255)' && (await bg('account')) === 'rgb(255, 255, 255)', `${await bg('check')} / ${await bg('account')}`)
    ok('버튼 색 바뀜 0.15초 · 숫자 톡 0.25초', /0\.15s/.test(await btn(p, 'check').evaluate((e) => getComputedStyle(e).transitionDuration)) && /pop 0\.25s/.test(await btn(p, 'check').locator('[data-pay-sit-count]').evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` })))
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, '621-a-360.png'), fullPage: false })
    // 누르면 그 칸만 (한 번에 하나)
    const url0 = p.url()
    await btn(p, 'account').click()
    await wait(400)
    ok("'계좌 없음' 누르면 그 칸만 펼침 (지급 전 확인은 닫힘) · 계좌 요청 상자 보임", JSON.stringify(await opened(p)) === '["account"]' && (await p.locator('[data-pay-panel="account"] [data-no-account]').isVisible()) && /계좌없음가621/.test(await txt(p.locator('[data-no-account]'))) && !(await p.locator('[data-pay-warn]').isVisible().catch(() => true)) && p.url() === url0, JSON.stringify(await opened(p)))
    if (SHOTS) await p.screenshot({ path: path.join(SHOTS, '621-a-360-account.png'), fullPage: false })
    await btn(p, 'account').click()
    await wait(400)
    ok('다시 누르면 닫힘 (다 닫힘)', JSON.stringify(await opened(p)) === '[]')
    await btn(p, 'tools').click()
    await wait(400)
    ok("'지급 · 파일': 예전 지급 버튼 '미지급 2명 모두 지급 완료' · 급여 설정 그대로", JSON.stringify(await opened(p)) === '["tools"]' && (await p.getByRole('button', { name: /미지급 2명 모두 지급 완료/ }).isVisible().catch(() => false)) && (await p.locator(`[data-pay-panel="tools"] a[href="/admin/jobs/${JA}/edit"]`).count()) >= 1)
    await btn(p, 'notice').focus()
    await p.keyboard.press('Enter')
    await wait(400)
    ok("키보드(Enter)로 '예정일 알리기' 펼침 · 예정일 알림 상자 보임", JSON.stringify(await opened(p)) === '["notice"]' && (await p.locator('[data-pay-panel="notice"] [data-payday]').isVisible().catch(() => false)))
    ok('360px: 칸을 펼쳐도 옆 밀림 없음', await noSide(p))
    await p.context().close()

    // ── 3. 넓은 화면 1280px: 한 줄 4개 ──
    const w = await mk(N, { company: C1, width: 1280 })
    await go(w, JA)
    const wx = await Promise.all(ids.map((k) => box(btn(w, k))))
    const wp = await box(w.locator('[data-pay-panel="check"]'))
    ok('1280px: 버튼 한 줄 4개 (왼쪽부터 차례) · 펼친 칸은 아래', wx.every(Boolean) && wx.every((r) => Math.abs(r.y - wx[0].y) < 1) && wx.every((r, i) => i === 0 || r.x > wx[i - 1].x + wx[i - 1].width) && wp && wp.y >= wx[0].y + wx[0].height, JSON.stringify(wx.map((r) => r && [Math.round(r.x), Math.round(r.y), Math.round(r.width)])))
    if (SHOTS) await w.screenshot({ path: path.join(SHOTS, '621-a-1280.png'), fullPage: false })
    await w.context().close()

    // ── 4. 지급만 남은 공고 (JB): 확인·계좌 없음 → 흐린 칸 · '지급 · 파일' 처음 펼침 ──
    const q = await mk(N, { company: C1 })
    await go(q, JB)
    ok("JB: 처음 펼친 것 '지급 · 파일' · 지급 전 2명", (await q.locator('[data-pay-sits]').getAttribute('data-pay-sits')) === 'tools' && JSON.stringify(await opened(q)) === '["tools"]' && (await txt(btn(q, 'tools').locator('[data-pay-sit-count]'))) === '2')
    ok("JB: '✓ 확인할 것 없음' · '✓ 빠진 계좌 없음' 흐린 칸 (누를 것 없음)", /✓ 확인할 것 없음/.test(await txt(q.locator('[data-pay-sit-empty="check"]'))) && /✓ 빠진 계좌 없음/.test(await txt(q.locator('[data-pay-sit-empty="account"]'))) && (await q.locator('details[data-pay-sit="check"],details[data-pay-sit="account"]').count()) === 0)
    ok("JB: '예정일 알리기' 파랑 · '아직 안 알렸어요'", (await btn(q, 'notice').getAttribute('data-pay-sit-tone')) === 'calm' && (await txt(btn(q, 'notice').locator('[data-pay-sit-top]'))) === '아직 안 알렸어요')
    const qb = await Promise.all(['check', 'account', 'notice', 'tools'].map((k) => box(q.locator(`[data-pay-sit-empty="${k}"],[data-pay-sit-btn="${k}"]`))))
    ok('JB: 흐린 칸도 같은 2×2 자리', qb.every(Boolean) && Math.abs(qb[0].y - qb[1].y) < 1 && Math.abs(qb[2].y - qb[3].y) < 1 && qb[2].y > qb[0].y && qb.every((r) => Math.abs(r.height - 64) < 1))
    if (SHOTS) await q.screenshot({ path: path.join(SHOTS, '621-b-360.png'), fullPage: false })

    // ── 5. 다 끝난 공고 (JC): 모두 닫힘 ──
    await go(q, JC)
    ok('JC(모두 지급): 처음엔 다 닫힘', (await q.locator('[data-pay-sits]').getAttribute('data-pay-sits')) === '' && JSON.stringify(await opened(q)) === '[]')
    ok("JC: '✓ 모두 지급했어요' 흐린 칸 · '지급 · 파일'은 숫자 없이 '급여 설정 · 엑셀 · 인쇄'", /✓ 모두 지급했어요/.test(await txt(q.locator('[data-pay-sit-empty="notice"]'))) && (await btn(q, 'tools').locator('[data-pay-sit-count]').count()) === 0 && (await txt(btn(q, 'tools').locator('[data-pay-sit-top]'))) === '급여 설정 · 엑셀 · 인쇄')

    // ── 6. 계좌만 빠진 공고 (JD) · 7. 오늘 정산일 (JE) ──
    await go(q, JD)
    await wait(400)
    ok("JD: 처음 펼친 것 '계좌 없음' (빨강) · 요청 상자 보임", (await q.locator('[data-pay-sits]').getAttribute('data-pay-sits')) === 'account' && (await btn(q, 'account').getAttribute('data-pay-sit-tone')) === 'rose' && (await q.locator('[data-no-account]').isVisible().catch(() => false)))
    await go(q, JE)
    await wait(400)
    ok("JE: 처음 펼친 것 '예정일 알리기' (주황 · '오늘이 정산일이에요')", (await q.locator('[data-pay-sits]').getAttribute('data-pay-sits')) === 'notice' && (await btn(q, 'notice').getAttribute('data-pay-sit-tone')) === 'amber' && (await txt(btn(q, 'notice').locator('[data-pay-sit-top]'))) === '오늘이 정산일이에요' && (await q.locator('[data-payday]').isVisible().catch(() => false)))
    await q.context().close()

    // ── 8. 움직임 줄이기 ──
    const r = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await go(r, JA)
    const rs = await btn(r, 'check').evaluate((e) => getComputedStyle(e).transitionDuration).catch(() => '?')
    const ra = await btn(r, 'check').locator('[data-pay-sit-count]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    ok('움직임 줄이기: 버튼 보임 · 색 바뀜·톡 없음', (await btn(r, 'check').isVisible()) && parseFloat(rs) <= 0.001 && ra === 'none', `${rs} ${ra}`)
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
  console.log(fails ? `\n${fails} FAILED` : '\n== batch621: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
