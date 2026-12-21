// 묶음 614 (✏️ 사용자 요청 2026-12-21 — 급여 수정 1: 확인된 연장 다시 늘려 인정)
// 기능 · 연장 84분이 확인된 뒤 종료 시각을 20:00으로 고쳐 기록이 120분이 됐을 때
//   · 출퇴근 탭 연장 칸: '2시간으로 다시 인정' → 누르면 '2시간으로 늘림 · 근무자 확인 대기 · 취소' (급여 칸은 84분 그대로)
//   · 근무자 홈 '연장 확인 1건' · 내 근무 #ot-confirm: '1시간 24분에서 2시간으로 늘려 인정했어요' + 막대(계산 ~19:24 · 늘림 ~20:00) + 맞아요/예전대로
//   · '아니요, 예전대로' → 84분 그대로 · '맞아요, 확인' → 그때 120분이 확인된 연장으로 (급여에 들어감)
//   · 취소하면 늘린 값만 지움 · 360px 옆으로 밀림 없음 · 움직임 줄이기면 톡/막대 움직임 없음
// 자료 분리 · 다른 회사 관리자가 raiseOvertime을 직접 불러도 안 바뀜 · 지급 끝난 근무는 안 바뀜 · 다른 근무자가 answerOvertimeRaise를 불러도 안 바뀜
// node scripts/qa/batch614.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6140000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), M2 = id('aaaaaaaa', 1), X = id('bbbbbbbb', 1), U2 = id('bbbbbbbb', 2)
const JR = id('cccccccc', 1), JQ = id('cccccccc', 2)
const APR = id('eeeeeeee', 1), APQ = id('eeeeeeee', 2)
const AR = id('dddddddd', 1), AQ = id('dddddddd', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (인자 그대로 · 폼 없음)
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const body = new FormData()
      body.append('0', JSON.stringify([...args, '$K1']))
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component' }, body })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || '') }
    },
    { id: idOf(file, name), args },
  )

;(async () => {
  while (kHM() >= '23:50') await sleep(15000)
  const P1 = kday(-2), P2 = kday(-3)
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const common = { ...jb, ...pay, company_id: C1, company: { company_name: c1.company_name }, status: 'closed', headcount: 3, hidden_fields: [], required_docs: [], meeting_point: null, lat: null, lng: null, gps_required: false, pay_day: null, start_time: '09:00:00', end_time: '18:00:00', day_times: null, applications: [], attendance: [], created_at: at }
  await rest('users', 'POST', { ...ub, id: X, name: '연장늘림614', phone: '01061400009', nickname: null, attendance: [], ratings: [], careers: [], created_at: '2026-09-01T00:00:00Z' })
  await rest('users', 'POST', { ...ub, id: U2, name: '남의근무614', phone: '01061400008', nickname: null, attendance: [], ratings: [], careers: [], created_at: '2026-09-01T00:00:00Z' })
  const seed = async (jid, apid, aid, date, title, paid) => {
    await rest('jobs', 'POST', { ...common, id: jid, title, start_date: date, end_date: date })
    const [full] = await rest(`jobs?id=eq.${jid}`)
    await rest('applications', 'POST', { id: apid, company_id: C1, job_id: jid, user_id: X, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: X, name: '연장늘림614', phone: '01061400009' } })
    // 9~20시 기록 (계약 18시 뒤 120분) · 연장 84분이 이미 확인됨 (담당자 인정 → 근무자 확인)
    await rest('attendance', 'POST', {
      id: aid, company_id: C1, job_id: jid, user_id: X, work_date: date, clock_in: kst(date, '09:00'), clock_out: kst(date, '20:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid, paid_at: paid ? at : null, ot_minutes: 84, ot_status: 'agreed', ot_by: 'admin', ot_raise_minutes: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: full, // 가짜 DB는 join(job:jobs)을 안 해서 줄에 같이 넣어 둠
    })
  }
  await seed(JR, APR, AR, P1, '연장늘림614', false)
  await seed(JQ, APQ, AQ, P2, '지급끝614', true)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째육일사', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6141', created_at: at })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘째대표614', phone: '01061400002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M2, role: 'owner', created_at: at })
  const att = async (aid) => ((await rest(`attendance?id=eq.${aid}`)) ?? [])[0] ?? {}

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); localStorage.setItem('install-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = async (p, name) => SHOTS && p.screenshot({ path: `${SHOTS}/batch614-${name}.png` }).catch(() => {})
  const attTab = async (p) => {
    await p.goto(`${D}/admin/jobs/${JR}?tab=att&date=${P1}`, { waitUntil: 'networkidle' }).catch(() => {})
    return p.locator(`#ot-${X}`)
  }
  const press = async (p, sel) => {
    const before = p.url()
    await p.locator(sel).first().click()
    await p.waitForURL((u) => u.href !== before && u.searchParams.has('m'), { timeout: 20000 }).catch(() => {})
    await p.waitForLoadState('networkidle').catch(() => {})
    return decodeURIComponent(new URL(p.url()).searchParams.get('m') ?? '')
  }
  const toast = (p, text) => p.locator('[role=status]', { hasText: text }).first().waitFor({ timeout: 10000 }).then(() => true, () => false)

  try {
    // ── 1. 출퇴근 탭: '2시간으로 다시 인정' ──
    const a = await mk(A)
    let box = await attTab(a)
    const t0 = one(await box.innerText().catch(() => ''))
    ok("연장 칸: '계약 후 2시간 · 연장 1시간 24분 확정' (data-att-ot=agreed)", t0.includes('계약 후 2시간') && t0.includes('연장 1시간 24분 확정') && (await box.getAttribute('data-att-ot')) === 'agreed', t0)
    ok("'2시간으로 다시 인정' 버튼", one(await box.locator('[data-ot-raise-btn] button').innerText().catch(() => '')) === '2시간으로 다시 인정')
    ok('출퇴근 탭 360px 옆으로 밀림 없음', await noSide(a))
    await box.scrollIntoViewIfNeeded().catch(() => {})
    await shot(a, 'admin-btn')

    // ── 2. 누르면 확인 대기 (급여는 84분 그대로) ──
    let m = await press(a, `#ot-${X} [data-ot-raise-btn] button`)
    ok("안내 '연장 2시간으로 늘려 인정했어요. 근무자가 확인하면 급여에 들어가요.' · #ot-사람으로", m === '연장 2시간으로 늘려 인정했어요. 근무자가 확인하면 급여에 들어가요.' && new URL(a.url()).hash === `#ot-${X}`, m)
    box = a.locator(`#ot-${X}`)
    const wt = one(await box.locator('[data-ot-raise="wait"]').innerText().catch(() => ''))
    ok("'2시간으로 늘림 · 근무자 확인 대기 · 취소' · 다시 인정 버튼 없음", wt === '2시간으로 늘림 · 근무자 확인 대기 취소' && (await box.locator('[data-ot-raise-btn]').count()) === 0, wt)
    let r = await att(AR)
    ok('DB: 확인된 연장 84분 그대로 · 늘린 값 120분 · agreed', r.ot_minutes === 84 && r.ot_raise_minutes === 120 && r.ot_status === 'agreed', JSON.stringify([r.ot_minutes, r.ot_raise_minutes, r.ot_status]))
    ok('출퇴근 탭(대기) 360px 옆으로 밀림 없음', await noSide(a))
    await box.scrollIntoViewIfNeeded().catch(() => {})
    await shot(a, 'admin-wait')

    // ── 3. 취소 → 늘린 값만 지움 · 다시 인정 ──
    m = await press(a, `#ot-${X} [data-ot-raise-cancel] button`)
    r = await att(AR)
    ok("취소: '늘린 연장을 거뒀어요. 연장은 1시간 24분 그대로예요.' · DB 늘린 값 없음 · 84분", m === '늘린 연장을 거뒀어요. 연장은 1시간 24분 그대로예요.' && r.ot_raise_minutes == null && r.ot_minutes === 84, m)
    ok('취소 뒤 다시 인정 버튼', (await a.locator(`#ot-${X} [data-ot-raise-btn]`).count()) === 1)
    await press(a, `#ot-${X} [data-ot-raise-btn] button`)
    ok('다시 인정 → DB 늘린 값 120분', (await att(AR)).ot_raise_minutes === 120)

    // ── 3b. 정산 탭 이유 줄: '확인된 연장 1시간 24분 · 늘린 2시간 확인 기다림' (계산은 19:24까지 그대로) ──
    await a.goto(`${D}/admin/jobs/${JR}?tab=pay`, { waitUntil: 'networkidle' }).catch(() => {})
    const capTop = one(await a.locator('[data-pay-capped-top]').first().innerText().catch(() => ''))
    ok("정산 탭: '계산은 19:24까지 · 확인된 연장 1시간 24분 · 늘린 2시간 확인 기다림'", capTop.includes('계산은 19:24까지') && capTop.includes('확인된 연장 1시간 24분 · 늘린 2시간 확인 기다림'), capTop)
    ok('정산 탭 360px 옆으로 밀림 없음', await noSide(a))
    await a.locator('[data-pay-capped]').first().scrollIntoViewIfNeeded().catch(() => {})
    await shot(a, 'pay-wait')

    // ── 4. 근무자: 홈 '연장 확인 1건' · 내 근무 카드 ──
    const x = await mk(X)
    await x.goto(`${D}/`, { waitUntil: 'networkidle' }).catch(() => {})
    const parts = await x.locator('[data-hello-part]').evaluateAll((els) => els.map((e) => `${e.getAttribute('data-hello-part')}|${e.textContent.replace(/\s+/g, ' ').trim().replace(/^· /, '')}`))
    ok("근무자 홈: '연장 확인 1건' (지급 끝난 근무는 빼고)", parts.includes('ot|연장 확인 1건'), parts.join(' / '))
    await x.goto(`${D}/me#ot-confirm`, { waitUntil: 'networkidle' }).catch(() => {})
    const row = x.locator('[data-ot-item="raise"]')
    const rt = one(await row.innerText().catch(() => ''))
    ok("내 근무: 늘린 연장 줄 1개 (data-ot-item=raise)", (await row.count()) === 1 && (await x.locator('[data-ot-item]').count()) === 1)
    ok("'지금은 확인된 연장 1시간 24분까지 계산돼 있어요'", rt.includes('계약 종료 18:00 이후 2시간이 기록됐어요. 지금은 확인된 연장 1시간 24분까지 계산돼 있어요.'), rt)
    ok("'담당자가 연장을 1시간 24분에서 2시간으로 늘려 인정했어요'", rt.includes('담당자가 연장을 1시간 24분에서 2시간으로 늘려 인정했어요. 맞으면 확인을 눌러 주세요.'), rt)
    const legend = one(await row.locator('[data-ot-raise-bar] p').innerText().catch(() => ''))
    ok("막대 아래: '계산 09:00~19:24' · '늘림 ~20:00 · 내 확인 전'", legend.includes('계산 09:00~19:24') && legend.includes('늘림 ~20:00 · 내 확인 전'), legend)
    ok('예전 막대(OtBar)는 이 줄에 없음', (await row.locator('[data-ot-bar]').count()) === 0)
    const flashed = await x.locator("[data-ot-item='raise'][data-flash]").first().waitFor({ timeout: 5000 }).then(() => true, () => false)
    ok('#ot-confirm으로 오면 늘린 연장 줄 번쩍임', flashed)
    ok('내 근무 360px 옆으로 밀림 없음', await noSide(x))
    await row.scrollIntoViewIfNeeded().catch(() => {})
    await shot(x, 'worker-raise')

    // ── 5. '아니요, 예전대로' → 84분 그대로 ──
    await row.locator('button', { hasText: '아니요, 예전대로' }).click()
    ok("안내 '연장은 예전대로 1시간 24분이에요. 담당자에게 알렸어요.'", await toast(x, '연장은 예전대로 1시간 24분이에요. 담당자에게 알렸어요.'))
    r = await att(AR)
    ok('DB: 늘린 값 지움 · 84분 그대로 · agreed', r.ot_raise_minutes == null && r.ot_minutes === 84 && r.ot_status === 'agreed', JSON.stringify([r.ot_minutes, r.ot_raise_minutes]))
    ok('카드에서 그 줄 빠짐', (await x.locator('[data-ot-item]').count()) === 0)

    // ── 6. 다시 인정 → '맞아요, 확인' → 120분 확정 ──
    box = await attTab(a)
    m = await press(a, `#ot-${X} [data-ot-raise-btn] button`)
    ok('예전대로 뒤 다시 인정 → DB 늘린 값 120분', (await att(AR)).ot_raise_minutes === 120, m)
    // 홈을 거쳐 다시 들어옴 (토스트가 ?m=를 지워 같은 주소면 화면이 새로 안 그려짐)
    await x.goto(`${D}/`, { waitUntil: 'networkidle' }).catch(() => {})
    await x.goto(`${D}/me#ot-confirm`, { waitUntil: 'networkidle' }).catch(() => {})
    await x.locator('[data-ot-item="raise"] button', { hasText: '맞아요, 확인' }).click()
    ok("안내 '연장 2시간을 확인했어요. 급여에 들어가요.'", await toast(x, '연장 2시간을 확인했어요. 급여에 들어가요.'))
    r = await att(AR)
    ok('DB: 확인된 연장 120분 · 늘린 값 없음 · agreed', r.ot_minutes === 120 && r.ot_raise_minutes == null && r.ot_status === 'agreed', JSON.stringify([r.ot_minutes, r.ot_raise_minutes]))
    box = await attTab(a)
    const t2 = one(await box.innerText().catch(() => ''))
    ok("출퇴근 탭: '연장 2시간 확정' · 버튼·대기 없음", t2.includes('연장 2시간 확정') && (await box.locator('[data-ot-raise-btn], [data-ot-raise]').count()) === 0, t2)

    // ── 7. 자료 분리 ──
    await rest(`attendance?id=eq.${AR}`, 'PATCH', { ot_minutes: 84, ot_raise_minutes: null })
    const m2 = await mk(M2)
    await m2.goto(`${D}/admin`, { waitUntil: 'networkidle' }).catch(() => {})
    await call(m2, 'admin', 'raiseOvertime', [AR, 'raise'])
    ok('다른 회사 관리자가 raiseOvertime 직접 불러도 안 바뀜', (await att(AR)).ot_raise_minutes == null)
    await m2.goto(`${D}/admin/jobs/${JR}?tab=att&date=${P1}`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('다른 회사 관리자: 그 공고 연장 칸 안 보임', (await m2.locator(`#ot-${X}`).count()) === 0)
    await call(a, 'admin', 'raiseOvertime', [AQ, 'raise'])
    ok('지급 끝난 근무는 늘려 인정 안 됨', (await att(AQ)).ot_raise_minutes == null)
    await call(a, 'admin', 'raiseOvertime', [AR, 'grow'])
    ok("모르는 방식('grow')은 무시", (await att(AR)).ot_raise_minutes == null)
    await rest(`attendance?id=eq.${AR}`, 'PATCH', { ot_raise_minutes: 120 })
    const u2 = await mk(U2)
    await u2.goto(`${D}/me`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('다른 근무자 내 근무엔 늘린 연장 줄 없음', (await u2.locator('[data-ot-item="raise"]').count()) === 0)
    await call(u2, 'worker', 'answerOvertimeRaise', [AR, 'accept'])
    r = await att(AR)
    ok('다른 근무자가 answerOvertimeRaise 불러도 안 바뀜', r.ot_minutes === 84 && r.ot_raise_minutes === 120, JSON.stringify([r.ot_minutes, r.ot_raise_minutes]))
    await call(m2, 'admin', 'raiseOvertime', [AR, 'cancel'])
    ok('다른 회사 관리자가 취소를 불러도 안 바뀜', (await att(AR)).ot_raise_minutes === 120)

    // ── 8. 움직임 줄이기 ──
    const ar = await mk(A, { reducedMotion: 'reduce' })
    await ar.goto(`${D}/admin/jobs/${JR}?tab=att&date=${P1}`, { waitUntil: 'networkidle' }).catch(() => {})
    const an1 = await ar.locator(`#ot-${X} [data-ot-raise="wait"] span`).first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    const xr = await mk(X, { reducedMotion: 'reduce' })
    await xr.goto(`${D}/me`, { waitUntil: 'networkidle' }).catch(() => {})
    const an2 = await xr.locator('[data-ot-raise-bar-up]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    ok('움직임 줄이기: 대기 글 톡·늘린 막대 자라남 없음', an1 === 'none' && an2 === 'none', `${an1} / ${an2}`)

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const aid of [AR, AQ]) await rest(`attendance?id=eq.${aid}`, 'DELETE')
    for (const apid of [APR, APQ]) await rest(`applications?id=eq.${apid}`, 'DELETE')
    for (const jid of [JR, JQ]) await rest(`jobs?id=eq.${jid}`, 'DELETE')
    await rest(`company_members?user_id=eq.${M2}`, 'DELETE')
    for (const uid of [X, U2, M2]) await rest(`users?id=eq.${uid}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
