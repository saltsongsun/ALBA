// ✏️ 묶음 577 (정기 개선 2026-12-16 10:35 KST) — 새 파일
// 기능 · 정산 탭 '먼 곳에서 누른 출퇴근 n건' 상자 (PayTab farRecs)
//   앱이 잰 거리(출근 in_distance_m · 퇴근 out_distance_m)가 허용 반경보다 많이 먼 기록(arriveFar 'mid'·'far')만
//   반경 근처(near)·반경 안 · 이미 시간을 고친 쪽(보정) · 지급 끝난 기록은 뺌 · 한 기록 두 쪽 다 멀면 더 먼 쪽 하나 · 먼 순서
//   아랫줄 '이름 · M/D 퇴근 약 12km (외 n건) · 시간이 맞는지 보고 지급해요' · 누르면 출퇴근 탭 그날 그 사람 기록 칸(펼침)으로
//   '모두 지급 완료' 첫 누름 문구에 함께 ('정리 안 된 근무·계좌가 있어요') · 현장 좌표가 없는 공고는 상자 없음
// 디자인 · 출퇴근 탭 '위치 벗어남' 배지 뒤 '· 퇴근 약 12km' (많이 먼 쪽만) · 기록 칸 거리 km 표기 + 먼 쪽 빨간 굵은 글자
//   + '현장에서 먼 곳에서 눌렀어요' 안내 줄 (정산 탭에서 오면 톡 0.25초) · 시간을 고치면 상자에서 빠지고 정산 탭으로 돌아옴
//   움직임 줄이기면 움직임 없음 · 360px 옆으로 안 밀림
// 자료 분리: 다른 회사 대표 · 다른 회사를 보는 중인 관리자에겐 상자·이름이 안 보임
// node scripts/qa/batch577.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac, createCipheriv, randomBytes } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
// 가짜 DB용 시험 열쇠는 batch484와 같은 것 (그 파일에서 읽음) → 계좌가 '있음'으로 보이게
const ENC = fs.readFileSync(`${__dirname}/batch484.cjs`, 'utf8').match(/const ENC = '([^']+)'/)[1]
const encrypt = (plain) => { const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', Buffer.from(ENC, 'base64'), iv); const b = Buffer.concat([c.update(plain, 'utf8'), c.final()]); return 'v1:' + Buffer.concat([iv, c.getAuthTag(), b]).toString('base64') }
const ACC = encrypt('110123456789')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5770000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const [P1, P2, P3, P4, P5, P6] = [1, 2, 3, 4, 5, 6].map((n) => id('bbbbbbbb', n))
const NAME = { [P1]: '퇴근먼577', [P2]: '출근먼577', [P3]: '근처577', [P4]: '고친577', [P5]: '지급된577', [P6]: '둘다먼577' }
const [JP, J0] = [1, 2].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kstDay = (n) => new Date(Date.now() + 9 * 3600e3 - n * 864e5).toISOString().slice(0, 10)
const D1 = kstDay(2), D2 = kstDay(1)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`

;(async () => {
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], atts = []

  // ── 준비: 보통 관리자 N (C1·C2) · 다른 회사 대표 O (C3만) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째577', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사577', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자577', phone: '01057700001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표577', phone: '01057700002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of [P1, P2, P3, P4, P5, P6].entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `0105770001${n}`, nickname: null, photo_at: null, bank_account_enc: ACC, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at }
  const mkJob = (jid, title, coords) =>
    rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C1, company: { company_name: c1.company_name }, title, created_by: N, status: 'closed', start_date: D1, end_date: D2, start_time: '10:00:00', end_time: '18:00:00', gps_required: false, gps_radius_m: 300, ...(coords ? { lat: 37.5, lng: 127.0 } : { lat: null, lng: null }) })
  await mkJob(JP, '먼 곳 정산577', true) // 좌표 있음 · 반경 300m
  await mkJob(J0, '좌표 없는 정산577', false)
  const full = {}
  for (const j of [JP, J0]) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0
  for (const [uid, job] of [[P1, JP], [P2, JP], [P3, JP], [P4, JP], [P5, JP], [P6, JP], [P1, J0]]) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[job], user: { id: uid, name: NAME[uid], phone: '0105770000', photo_at: null, member_type: 'worker', bank_name: '국민은행', bank_account_enc: ACC } }) // 가짜 DB는 join 대신 이 줄을 씀 → 계좌 있음(계좌 때문에 묻지 않게)
    apps.push(aid)
  }
  // 출퇴근 기록: [사람, 공고, 날짜, 출근 거리, 퇴근 거리, 보정 퇴근, 지급]
  const rows = [
    [P1, JP, D1, 120, 12345, null, false], // 퇴근 12km → 목록 맨 위 '퇴근 약 12km'
    [P1, JP, D2, 100, 100, null, false], // 둘 다 가까움 → 없음
    [P2, JP, D1, 1500, 80, null, false], // 출근 1.5km (반경 밖 2km 안 = mid) → 목록
    [P3, JP, D1, 450, 500, null, false], // 반경 근처(near) → 목록 아님 · 배지는 '위치 벗어남'만
    [P4, JP, D1, 90, 5000, '17:00', false], // 퇴근 5km지만 이미 고침 → 목록 아님 · 배지엔 거리
    [P5, JP, D1, 90, 9000, null, true], // 지급 끝남 → 목록 아님
    [P6, JP, D2, 3000, 8000, null, false], // 두 쪽 다 멂 → 더 먼 퇴근 8.0km 하나만
    [P1, J0, D1, 50000, 50000, null, false], // 좌표 없는 공고 → 상자 없음
  ]
  let tn = 0
  for (const [uid, job, date, inM, outM, adjOut, paid] of rows) {
    const aid = id('dddddddd', ++tn)
    await rest('attendance', 'POST', {
      id: aid, company_id: C1, job_id: job, user_id: uid, work_date: date, clock_in: kst(date, '10:00'), clock_out: kst(date, '18:00'), adj_in: null, adj_out: adjOut ? kst(date, adjOut) : null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid, paid_at: paid ? at : null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: inM, out_distance_m: outM,
      job: full[job],
    })
    atts.push(aid)
  }
  const P1D1 = atts[0]

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    // ✏️ 사용자 요청 2026-12-22: 정산 탭 위쪽이 상황 버튼 4개(지급 전 확인 · 계좌 없음 · 예정일 알리기 · 지급 · 파일)로 묶여서 닫힌 상황의 내용은 안 보임 → 이 시험은 그 안 내용을 보므로 상황을 모두 펼친 채로 봄 (묶음·버튼 자체는 batch621이 봄)
    //   예전: 이 줄 없음 (경고 상자·계좌 없음·예정일 알리기·지급 버튼이 늘 펼쳐져 있었음)
    await ctx.addInitScript(() => { const all = () => document.querySelectorAll('details[data-pay-sit]').forEach((d) => { if (d.hasAttribute('name')) d.removeAttribute('name'); if (!d.open) d.open = true }); new MutationObserver(all).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'name'] }) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); localStorage.setItem('install-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000) // 멈추지 않고 실패로 끝나게
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const PAY = `${D}/admin/jobs/${JP}?tab=pay`
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

  try {
    // ── 1. 자료 분리: 다른 회사 대표 / 다른 회사를 보는 중 ──
    const x = await mk(O, { company: C1 })
    await x.goto(PAY, { waitUntil: 'networkidle' }).catch(() => {})
    ok('남의 대표: C1 정산 탭에 상자·이름 안 보임', (await x.locator('[data-pay-far]').count()) === 0 && !one(await x.locator('body').innerText().catch(() => '')).includes('퇴근먼577'))
    await x.goto(`${D}/admin/jobs/${JP}?tab=att&date=${D1}`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('남의 대표: C1 출퇴근 탭 거리 표시 안 보임', (await x.locator('[data-att-far]').count()) === 0 && (await x.locator('[data-att-far-note]').count()) === 0)
    await x.context().close()
    const n2 = await mk(N, { company: C2 })
    await n2.goto(PAY, { waitUntil: 'networkidle' }).catch(() => {})
    ok('같은 관리자가 C2를 보는 중: C1 정산 탭 상자 안 보임', (await n2.locator('[data-pay-far]').count()) === 0 && !one(await n2.locator('body').innerText().catch(() => '')).includes('퇴근먼577'))
    await n2.context().close()

    // ── 2. 정산 탭 상자 ──
    const a = await mk(N, { company: C1 })
    await a.goto(PAY, { waitUntil: 'networkidle' })
    const box = a.locator('[data-pay-far]')
    await box.waitFor({ timeout: 15000 }).catch(() => {})
    ok("상자: '먼 곳에서 누른 출퇴근 3건' (퇴근 12km · 둘 다 먼 8km 하나 · 출근 1.5km)", (await box.getAttribute('data-pay-far').catch(() => '')) === '3' && /먼 곳에서 누른 출퇴근 3건/.test(one(await box.innerText().catch(() => ''))), one(await box.innerText().catch(() => '')))
    const top = box.locator('[data-pay-far-top]')
    const want = `퇴근먼577 · ${md(D1)} 퇴근 약 12km (외 2건) · 시간이 맞는지 보고 지급해요`
    ok(`아랫줄: '${want}'`, one(await top.innerText().catch(() => '')) === want && (await top.getAttribute('data-pay-far-top').catch(() => '')) === 'out', one(await top.innerText().catch(() => '')))
    ok("'확인 ›'", one(await box.locator('[data-pay-far-go]').innerText().catch(() => '')) === '확인 ›')
    ok('반경 근처·이미 고친·지급 끝난 사람은 상자에 없음', !/근처577|고친577|지급된577/.test(one(await box.innerText().catch(() => ''))))
    ok('누르면: 출퇴근 탭 그날 · 그 사람 기록 칸 (정산 탭으로 돌아오게)', (await box.getAttribute('href').catch(() => '')) === `/admin/jobs/${JP}?tab=att&date=${D1}&fix=${P1}&from=pay#att-${P1}`, await box.getAttribute('href').catch(() => ''))
    ok('움직임: 올라옴 0.25초', (await anim(box)) === 'rise 0.25s', await anim(box))
    ok('360px: 상자가 화면 안 · 옆으로 안 밀림', (await box.evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= 360 }).catch(() => false)) && (await noSide(a)))
    const topLine = await box.locator('b').first().evaluate((e) => e.getBoundingClientRect().height).catch(() => 99)
    ok('360px: 윗줄 한 줄', topLine <= 22, String(topLine))
    // '모두 지급 완료' 첫 누름: 정리 안 된 근무로 묻기 (첫 누름엔 지급 안 됨)
    const allBtn = a.locator('button').filter({ hasText: /^미지급 \d+명 모두 지급 완료$/ })
    if (await allBtn.count()) {
      await a.waitForTimeout(800) // 화면이 다 살아난 뒤 누름
      await allBtn.first().click()
      const armed = a.locator('form button').filter({ hasText: /^정리 안 된 근무·계좌가 있어요 · 5명 지급 완료\?$/ })
      await armed.waitFor({ timeout: 2500 }).catch(() => {})
      ok("'모두 지급 완료' 첫 누름: '정리 안 된 근무·계좌가 있어요 · 5명 지급 완료?' (먼 곳 기록 때문 · 계좌는 다 있음)", (await armed.count()) === 1, one(await a.locator('form button').filter({ hasText: /지급 완료/ }).first().innerText().catch(() => '')))
      await a.waitForTimeout(500)
      ok('첫 누름엔 지급 안 됨', ((await rest(`attendance?job_id=eq.${JP}`)) ?? []).filter((r) => r.paid).length === 1)
    } else ok("'미지급 n명 모두 지급 완료' 버튼 찾음", false)
    if (SHOTS) {
      await a.goto(PAY, { waitUntil: 'networkidle' })
      await box.scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(450)
      await a.screenshot({ path: `${SHOTS}/577-pay.png` }).catch(() => {})
    }

    // ── 3. 누르면 출퇴근 탭: 그 사람 기록 칸이 펼쳐지고 안내 줄 ──
    await a.goto(PAY, { waitUntil: 'networkidle' })
    await box.click()
    await a.waitForURL((u) => u.searchParams.get('tab') === 'att' && u.searchParams.get('fix') === P1, { timeout: 15000 }).catch(() => {})
    const row1 = a.locator(`#att-${P1}`)
    await row1.waitFor({ timeout: 15000 }).catch(() => {})
    await a.waitForTimeout(500)
    const badge = row1.locator('[data-att-far]')
    ok("배지: '위치 벗어남 · 퇴근 약 12km' (out)", one(await badge.innerText().catch(() => '')) === '위치 벗어남 · 퇴근 약 12km' && (await badge.getAttribute('data-att-far').catch(() => '')) === 'out', one(await badge.innerText().catch(() => '')))
    ok('기록 칸이 펼쳐짐', (await row1.locator('details[open]').filter({ hasText: '기록 보기 · 수정' }).count()) >= 1)
    const note = row1.locator('[data-att-far-note]')
    ok("안내 줄: '현장에서 먼 곳에서 눌렀어요 · 퇴근 약 12km 떨어진 곳 · 실제 시각과 다르면 아래 칸을 고쳐 주세요'", one(await note.innerText().catch(() => '')) === '현장에서 먼 곳에서 눌렀어요 퇴근 약 12km 떨어진 곳 · 실제 시각과 다르면 아래 칸을 고쳐 주세요' && (await note.getAttribute('data-att-far-note').catch(() => '')) === 'out', one(await note.innerText().catch(() => '')))
    ok('정산 탭에서 오면 안내 줄 톡 0.25초', (await anim(note)) === 'pop 0.25s', await anim(note))
    const outD = row1.locator('[data-att-dist="out"]'), inD = row1.locator('[data-att-dist="in"]')
    ok("기록 칸 거리: 퇴근 '(12km)' 빨간 굵은 글자 · 출근 '(현장에서 120m)' 그대로 회색", one(await outD.innerText().catch(() => '')) === '(12km)' && /text-rose-600/.test((await outD.getAttribute('class').catch(() => '')) ?? '') && one(await inD.innerText().catch(() => '')) === '(현장에서 120m)' && !((await inD.getAttribute('class').catch(() => '')) ?? '').includes('rose'))
    ok("기록 칸 글: '앱 기록: 출근 10:00 (현장에서 120m) · 퇴근 18:00 (12km)'", /앱 기록: 출근 10:00 \(현장에서 120m\) · 퇴근 18:00 \(12km\)/.test(one(await row1.innerText().catch(() => ''))), one(await row1.locator('details[open] .rounded-xl').first().innerText().catch(() => '')))
    ok('저장하면 정산 탭으로 돌아오게 (back=pay)', (await row1.locator('input[name="back"][value="pay"]').count()) === 1)
    ok('360px: 출퇴근 탭 옆으로 안 밀림', await noSide(a))
    if (SHOTS) {
      await row1.scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(400)
      await row1.screenshot({ path: `${SHOTS}/577-att.png` }).catch(() => {})
    }
    // 다른 사람: 반경 근처는 '위치 벗어남'만 · 고친/지급된 사람은 배지에 거리 · 안내 줄 없음
    const b3 = one(await a.locator(`#att-${P3}`).textContent().catch(() => '')) // 접힌 기록 칸 글까지
    ok("반경 근처(450m·500m): 배지 '위치 벗어남'만 · 거리 표시·안내 줄 없음", /위치 벗어남/.test(b3) && (await a.locator(`#att-${P3} [data-att-far]`).count()) === 0 && (await a.locator(`#att-${P3} [data-att-far-note]`).count()) === 0 && /\(현장에서 450m\)/.test(b3), b3.slice(0, 120))
    ok("이미 고친 사람: 배지 '위치 벗어남 · 퇴근 약 5.0km' · 안내 줄 없음", one(await a.locator(`#att-${P4} [data-att-far]`).innerText().catch(() => '')) === '위치 벗어남 · 퇴근 약 5.0km' && (await a.locator(`#att-${P4} [data-att-far-note]`).count()) === 0)
    ok('지급 끝난 사람: 안내 줄 없음', (await a.locator(`#att-${P5} [data-att-far-note]`).count()) === 0 && (await a.locator(`#att-${P5} [data-att-far]`).count()) === 1)
    ok("출근만 먼 사람: 배지 '위치 벗어남 · 출근 약 1.5km'", one(await a.locator(`#att-${P2} [data-att-far]`).innerText().catch(() => '')) === '위치 벗어남 · 출근 약 1.5km' && (await a.locator(`#att-${P2} [data-att-far]`).getAttribute('data-att-far').catch(() => '')) === 'in')

    // ── 4. 퇴근 시각을 고치면: 정산 탭으로 돌아오고 상자에서 빠짐 ──
    const outInput = row1.locator('input[name="adj_out"]')
    await outInput.fill(`${D1}T17:30`)
    await row1.locator('button', { hasText: /^저장$/ }).click()
    await a.waitForURL((u) => u.searchParams.get('tab') === 'pay', { timeout: 15000 }).catch(() => {})
    await a.waitForTimeout(600)
    const [fixed] = await rest(`attendance?id=eq.${P1D1}`)
    ok('고친 퇴근 시각 저장 (보정)', !!fixed?.adj_out && Date.parse(fixed.adj_out) === Date.parse(kst(D1, '17:30')))
    ok('정산 탭으로 돌아옴', new URL(a.url()).searchParams.get('tab') === 'pay', a.url())
    const box2 = a.locator('[data-pay-far]')
    const want2 = `둘다먼577 · ${md(D2)} 퇴근 약 8.0km (외 1건) · 시간이 맞는지 보고 지급해요`
    ok(`고친 뒤 상자 2건 · 맨 위 '${want2}'`, (await box2.getAttribute('data-pay-far').catch(() => '')) === '2' && one(await box2.locator('[data-pay-far-top]').innerText().catch(() => '')) === want2, one(await box2.innerText().catch(() => '')))
    if (SHOTS) {
      await box2.scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(450)
      await box2.screenshot({ path: `${SHOTS}/577-after.png` }).catch(() => {})
    }
    // 고친 사람의 출퇴근 탭: 안내 줄 사라짐 · 배지엔 남음 (기록)
    await a.goto(`${D}/admin/jobs/${JP}?tab=att&date=${D1}`, { waitUntil: 'networkidle' })
    await a.locator(`#att-${P1}`).waitFor({ timeout: 15000 }).catch(() => {})
    ok('고친 뒤: 안내 줄 없음 · 배지 거리 남음', (await a.locator(`#att-${P1} [data-att-far-note]`).count()) === 0 && (await a.locator(`#att-${P1} [data-att-far]`).count()) === 1)

    // ── 5. 좌표 없는 공고: 상자 없음 · 첫 누름 문구도 예전 그대로 ──
    await a.goto(`${D}/admin/jobs/${J0}?tab=pay`, { waitUntil: 'networkidle' })
    await a.waitForTimeout(400)
    ok('좌표 없는 공고: 50km여도 상자 없음', (await a.locator('[data-pay-far]').count()) === 0)
    const btn0 = a.locator('button').filter({ hasText: /^미지급 \d+명 모두 지급 완료$/ })
    if (await btn0.count()) {
      await a.waitForTimeout(800)
      await btn0.first().click()
      await a.locator('form button').filter({ hasText: /지급 완료로 바꾸고 알릴까요\?|정리 안 된 근무/ }).first().waitFor({ timeout: 2500 }).catch(() => {})
      ok("좌표 없는 공고 첫 누름: '1명 지급 완료로 바꾸고 알릴까요?' (예전 그대로)", (await a.locator('form button').filter({ hasText: '1명 지급 완료로 바꾸고 알릴까요?' }).count()) === 1, one(await a.locator('form button').filter({ hasText: /지급 완료/ }).first().innerText().catch(() => '')))
      await a.waitForTimeout(500)
      ok('첫 누름엔 지급 안 됨 (좌표 없는 공고)', ((await rest(`attendance?job_id=eq.${J0}`)) ?? []).every((r) => !r.paid))
    } else ok("좌표 없는 공고 '모두 지급 완료' 버튼 찾음", false)
    await a.context().close()

    // ── 6. 움직임 줄이기 ──
    const r = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await r.goto(PAY, { waitUntil: 'networkidle' })
    await r.locator('[data-pay-far]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('움직임 줄이기: 상자 보임 · 움직임 없음', (await r.locator('[data-pay-far]').count()) === 1 && (await anim(r.locator('[data-pay-far]'))).startsWith('none'))
    await r.goto(`${D}/admin/jobs/${JP}?tab=att&date=${D2}&fix=${P6}&from=pay#att-${P6}`, { waitUntil: 'networkidle' })
    const n6 = r.locator(`#att-${P6} [data-att-far-note]`)
    await n6.waitFor({ timeout: 15000 }).catch(() => {})
    ok("움직임 줄이기: 안내 줄 '출근 약 3.0km · 퇴근 약 8.0km'(먼 순서: 퇴근 먼저) · 톡 없음", (await n6.getAttribute('data-att-far-note').catch(() => '')) === 'out,in' && /퇴근 약 8\.0km · 출근 약 3\.0km 떨어진 곳/.test(one(await n6.innerText().catch(() => ''))) && (await anim(n6)).startsWith('none'), one(await n6.innerText().catch(() => '')))
    await r.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const j of [JP, J0]) for (const x of ((await rest(`attendance?job_id=eq.${j}`)) ?? [])) await rest(`attendance?id=eq.${x.id}`, 'DELETE').catch(() => {})
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of ((await rest('messages')) ?? []).filter((m) => [JP, J0].includes(m.job_id) || [P1, P2, P3, P4, P5, P6].includes(m.thread_user_id))) await rest(`messages?id=eq.${x.id}`, 'DELETE').catch(() => {})
    for (const x of [JP, J0]) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [P1, P2, P3, P4, P5, P6, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const x of [C2, C3]) await rest(`companies?id=eq.${x}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch577: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
