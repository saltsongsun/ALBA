// 묶음 606 (정기 개선 2026-12-20 08:35 KST)
// 기능 · 정산 탭 '일찍 끝난 근무 n건' (예정 종료보다 1시간 넘게 일찍 누른 퇴근을 지급 전에 한 번 보게 · 알리기만 · 금액 계산은 그대로)
//   - 기준: 그 기록의 예정 종료 (동의한 근무시간 변경 = 출근 기록 sched_end · 밤샘은 다음 날 종료) · 60분 이하는 안 셈
//   - 빼는 것: 이미 고친 퇴근(보정) · 지급 끝남 · 아직 근무 중 · 아파서/다쳐서/개인 사정으로 먼저 귀가 · 귀가 조치
//   - 많이 일찍 끝난 순 · 윗줄 '일찍 끝난 근무 n건 · 확인 ›' / 아랫줄 '이름 · M/D 종료 HH:MM보다 n시간 일찍 (외 n건) · 일한 만큼만 들어가요'
//   - 얇은 막대: 그 사람 예정 시간 중 한 만큼 (%) · 누르면 출퇴근 탭 그날 · 그 사람 기록 칸 (&from=pay)
//   - 다른 회사 대표 · 같은 관리자가 다른 회사를 보는 중이면 안 보임 · 모두 지급 완료 버튼 조건은 그대로
// 디자인 · 공고 화면 머리 칸에 오늘 근무 시간 막대 (DayTrack · 오늘이 근무 날이고 시작한 뒤에만 · 끝나면 'HH:MM 끝')
//   - 시작 전·내일 공고·취소 공고엔 없음 · 0.25초 차오름 · 움직임 줄이기면 없음 · 360px 옆 밀림 없음
//   - 03:25~20:55(KST) 밖에서는 '오늘' 시간 기준 항목은 건너뜀 (오늘 안에 시작·끝 시각을 만들 수 없어서)
//   - 정산 탭 상자·막대 움직임: 올라옴 0.25초 · 막대 차오름 0.25초 · 움직임 줄이기면 없음
// node scripts/qa/batch606.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6060000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P4, P5, P6, P7, P8] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['일찍가606', '일찍나606', '조금다606', '아파라606', '고친마606', '지급바606', '바뀐사606', '귀가아606'][i]]))
const [JS, J0, JN, JT, JB, JO, JC, JF] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('cccccccc', n))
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
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

;(async () => {
  for (;;) { const m = kmin(); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const today = kday(0), tomorrow = kday(1)
  const m0 = kmin()
  const full = m0 >= 205 && m0 <= 1255
  if (!full) console.log(`SKIP  지금 ${hm(m0)} — 오늘 시간 기준 항목은 건너뜀`)
  const t = (d) => `${hm(m0 + d)}:00`
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], jobs = []

  // ── 준비: 보통 관리자 N (C1·C2) · 다른 회사 대표 O (C3만) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째606', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사606', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자606', phone: '01060600001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표606', phone: '01060600002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of PS.entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `0106060001${n}`, nickname: null, photo_at: null, bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300 }
  const mkJob = async (jid, title, start, end, st, et, extra = {}) => {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C1, company: { company_name: c1.company_name }, title, created_by: N, status: 'closed', start_date: start, end_date: end, start_time: st, end_time: et, ...extra })
    jobs.push(jid)
  }
  await mkJob(JS, '일찍 끝난 정산606', D1, D2, '10:00:00', '18:00:00')
  await mkJob(J0, '제때 끝난 정산606', D1, D2, '10:00:00', '18:00:00')
  await mkJob(JN, '밤샘 정산606', D1, D1, '22:00:00', '06:00:00')
  const fullJob = {}
  for (const j of [JS, J0, JN]) fullJob[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0
  for (const [uid, job] of [...PS.map((p) => [p, JS]), [P1, J0], [P2, J0], [P1, JN], [P2, JN]]) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: fullJob[job], user: { id: uid, name: NAME[uid], phone: '0106060000', photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } }) // 가짜 DB는 join 대신 이 줄을 씀
    apps.push(aid)
  }
  // 출퇴근 기록: [사람, 공고, 날짜, 출근, 퇴근(날짜 다르면 [날짜, 시각]), 보정 퇴근, 지급, 메모, sched_start, sched_end]
  const rows = [
    [P1, JS, D1, '10:00', '14:00', null, false, null], // 4시간 일찍 → 맨 위
    [P2, JS, D1, '10:00', '16:30', null, false, null], // 1시간 30분 일찍 → 목록
    [P3, JS, D1, '10:00', '17:10', null, false, null], // 50분 일찍 → 안 셈 (60분 이하)
    [P4, JS, D1, '10:00', '13:00', null, false, '아파서 먼저 귀가 · 본인'], // 먼저 귀가 → 뺌
    [P5, JS, D1, '10:00', '12:00', '18:00', false, null], // 이미 고침 → 뺌
    [P6, JS, D1, '10:00', '12:00', null, true, null], // 지급 끝남 → 뺌
    [P7, JS, D2, '10:00', '15:00', null, false, null, '10:00:00', '15:00:00'], // 동의한 변경(15:00 끝) → 제때
    [P8, JS, D2, '10:00', '11:00', null, false, '귀가 조치(근무 태만)'], // 귀가 조치 → 뺌
    [P1, JS, D2, '10:00', '18:00', null, false, null], // 제때
    [P2, JS, D2, '08:00', '17:00', null, false, null, '08:00:00', '20:00:00'], // 동의한 변경(20:00 끝) 기준 3시간 일찍 → 목록
    [P3, JS, D2, '10:00', null, null, false, null], // 아직 근무 중(퇴근 없음) → 뺌
    [P1, J0, D1, '10:00', '18:00', null, false, null],
    [P2, J0, D1, '10:00', '17:30', null, false, null], // 30분 → 안 셈
    [P1, JN, D1, '22:00', [D2, '03:00'], null, false, null], // 밤샘: 다음 날 06:00 기준 3시간 일찍 → 목록
    [P2, JN, D1, '22:00', [D2, '05:30'], null, false, null], // 30분 → 안 셈
  ]
  let tn = 0
  const attIds = []
  for (const [uid, job, date, inT, outT, adjOut, paid, note, ss = null, se = null] of rows) {
    const aid = id('dddddddd', ++tn)
    const out = outT == null ? null : Array.isArray(outT) ? kst(outT[0], outT[1]) : kst(date, outT)
    await rest('attendance', 'POST', {
      id: aid, company_id: C1, job_id: job, user_id: uid, work_date: date, clock_in: kst(date, inT), clock_out: out, adj_in: null, adj_out: adjOut ? kst(date, adjOut) : null, break_override: null, extra_pay: 0, deduction: 0, note, source: 'app',
      confirmed: true, paid, paid_at: paid ? at : null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: ss, sched_end: se, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: fullJob[job],
    })
    attIds.push(aid)
  }
  // 오늘 공고 (시간 막대용 · 시간대 안에서만)
  if (full) {
    await mkJob(JT, '오늘 진행 행사606', today, today, t(-60), t(120), { status: 'open' })
    await mkJob(JB, '오늘 시작 전 행사606', today, today, t(60), t(180), { status: 'open' })
    await mkJob(JO, '오늘 끝난 행사606', today, today, t(-180), t(-60), { status: 'open' })
    await mkJob(JC, '오늘 취소 행사606', today, today, t(-60), t(120), { status: 'cancelled' })
  }
  await mkJob(JF, '내일 행사606', tomorrow, tomorrow, '10:00:00', '18:00:00', { status: 'open' })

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
  const PAY = `${D}/admin/jobs/${JS}?tab=pay`
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

  try {
    // ── 1. 자료 분리 ──
    const x = await mk(O, { company: C3 })
    await x.goto(PAY, { waitUntil: 'networkidle' }).catch(() => {})
    ok('다른 회사 대표: C1 정산 탭에 상자·이름 안 보임', (await x.locator('[data-pay-short]').count()) === 0 && !one(await x.locator('body').innerText().catch(() => '')).includes('일찍가606'))
    await x.context().close()
    const n2 = await mk(N, { company: C2 })
    await n2.goto(PAY, { waitUntil: 'networkidle' }).catch(() => {})
    ok('같은 관리자가 C2를 보는 중: C1 정산 탭 상자 안 보임', (await n2.locator('[data-pay-short]').count()) === 0 && !one(await n2.locator('body').innerText().catch(() => '')).includes('일찍가606'))
    await n2.context().close()

    // ── 2. 정산 탭 상자 ──
    const a = await mk(N, { company: C1 })
    await a.goto(PAY, { waitUntil: 'networkidle' })
    const box = a.locator('[data-pay-short]')
    await box.waitFor({ timeout: 15000 }).catch(() => {})
    const boxText = one(await box.innerText().catch(() => ''))
    ok("상자: '일찍 끝난 근무 3건' (4시간 · 동의한 20:00 기준 3시간 · 1시간 30분)", (await box.getAttribute('data-pay-short').catch(() => '')) === '3' && /일찍 끝난 근무 3건/.test(boxText), boxText)
    const top = box.locator('[data-pay-short-top]')
    const want = `일찍가606 · ${md(D1)} 종료 18:00보다 4시간 일찍 (외 2건) · 일한 만큼만 들어가요`
    ok(`아랫줄: '${want}'`, one(await top.innerText().catch(() => '')) === want && (await top.getAttribute('data-pay-short-top').catch(() => '')) === '240', one(await top.innerText().catch(() => '')))
    ok("'확인 ›'", one(await box.locator('[data-pay-short-go]').innerText().catch(() => '')) === '확인 ›')
    ok('60분 이하·먼저 귀가·고친 기록·지급 끝남·귀가 조치·근무 중·동의한 시간대로 끝난 사람은 없음', !/조금다606|아파라606|고친마606|지급바606|바뀐사606|귀가아606/.test(boxText), boxText)
    ok('누르면: 출퇴근 탭 그날 · 그 사람 기록 칸 (정산 탭으로 돌아오게)', (await box.getAttribute('href').catch(() => '')) === `/admin/jobs/${JS}?tab=att&date=${D1}&fix=${P1}&from=pay#att-${P1}`, await box.getAttribute('href').catch(() => ''))
    const bar = box.locator('[data-pay-short-bar]')
    const barInfo = await bar.evaluate((e) => ({ v: e.getAttribute('data-pay-short-bar'), w: Math.round((e.firstElementChild.getBoundingClientRect().width / e.getBoundingClientRect().width) * 100), hidden: e.getAttribute('aria-hidden') })).catch(() => ({}))
    ok('막대: 예정 8시간 중 4시간 = 50% (화면에서도 약 절반)', barInfo.v === '50' && barInfo.w >= 45 && barInfo.w <= 55 && barInfo.hidden === 'true', JSON.stringify(barInfo))
    ok('움직임: 상자 올라옴 0.25초 · 막대 차오름 0.25초', (await anim(box)) === 'rise 0.25s' && (await anim(bar.locator('span').first())) === 'grow 0.25s', `${await anim(box)} / ${await anim(bar.locator('span').first())}`)
    ok('360px: 상자가 화면 안 · 옆으로 안 밀림', (await box.evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= 360 }).catch(() => false)) && (await noSide(a)))
    const topLine = await box.locator('b').first().evaluate((e) => e.getBoundingClientRect().height).catch(() => 99)
    ok('360px: 윗줄 한 줄', topLine <= 22, String(topLine))
    // 금액 계산은 그대로: 4시간 근무 (일찍가606 첫날 · 휴게 없음) — 정산 표 그 사람 줄에 '4시간'이 그대로
    if (SHOTS) {
      await box.scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(450)
      await a.screenshot({ path: `${SHOTS}/606-pay.png` }).catch(() => {})
    }
    // 누르면 출퇴근 탭 그 사람 칸
    await box.click()
    await a.waitForURL((u) => u.searchParams.get('tab') === 'att' && u.searchParams.get('fix') === P1, { timeout: 15000 }).catch(() => {})
    const row1 = a.locator(`#att-${P1}`)
    await row1.waitFor({ timeout: 15000 }).catch(() => {})
    ok('누른 뒤: 출퇴근 탭 그날 · 그 사람 칸이 있음', new URL(a.url()).searchParams.get('date') === D1 && (await row1.count()) === 1, a.url())

    // 일찍 끝난 근무가 없는 공고: 상자 없음
    await a.goto(`${D}/admin/jobs/${J0}?tab=pay`, { waitUntil: 'networkidle' })
    await a.waitForTimeout(400)
    ok('제때 끝난(30분 일찍) 공고: 상자 없음', (await a.locator('[data-pay-short]').count()) === 0)
    // 밤샘: 다음 날 06:00 기준
    await a.goto(`${D}/admin/jobs/${JN}?tab=pay`, { waitUntil: 'networkidle' })
    const nb = a.locator('[data-pay-short]')
    await nb.waitFor({ timeout: 15000 }).catch(() => {})
    ok(`밤샘 공고: 1건 · '일찍가606 · ${md(D1)} 종료 06:00보다 3시간 일찍' (다음 날 끝나는 시각 기준)`, (await nb.getAttribute('data-pay-short').catch(() => '')) === '1' && one(await nb.locator('[data-pay-short-top]').innerText().catch(() => '')) === `일찍가606 · ${md(D1)} 종료 06:00보다 3시간 일찍 · 일한 만큼만 들어가요`, one(await nb.innerText().catch(() => '')))
    ok('밤샘 막대: 8시간 중 5시간 = 63%', (await nb.locator('[data-pay-short-bar]').getAttribute('data-pay-short-bar').catch(() => '')) === '63')
    await a.context().close()

    // ── 3. 공고 화면 머리 칸 시간 막대 ──
    const j = await mk(N, { company: C1 })
    const track = async (jid) => {
      await j.goto(`${D}/admin/jobs/${jid}`, { waitUntil: 'networkidle' })
      await j.waitForTimeout(500)
      return j.evaluate(() => {
        const head = document.querySelector('h1')?.closest('.card')
        const k = head?.querySelector('[data-day-track]')
        if (!k) return { track: null }
        const bar = k.querySelector('[aria-hidden] > span')
        return {
          track: k.getAttribute('data-day-track'),
          text: (k.textContent ?? '').replace(/\s+/g, ' ').trim(),
          left: (k.querySelector('[data-day-track-left]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
          pct: bar ? Math.round((bar.getBoundingClientRect().width / bar.parentElement.getBoundingClientRect().width) * 100) : -1,
          anim: bar ? getComputedStyle(bar).animationName : '',
          labelH: Math.round(k.lastElementChild.getBoundingClientRect().height),
          afterSchedule: !!k.previousElementSibling && /\d{2}:\d{2}/.test(k.previousElementSibling.textContent ?? ''),
        }
      })
    }
    if (full) {
      const a1 = await track(JT)
      ok(`진행 중 공고: 막대 '${t(-60).slice(0, 5)}' ─ '종료까지 n · ${t(120).slice(0, 5)}'`, a1.track === 'live' && a1.text.startsWith(t(-60).slice(0, 5)) && new RegExp(`^종료까지 (1시간 5\\d분|2시간) · ${t(120).slice(0, 5)}$`).test(a1.left), JSON.stringify(a1))
      ok('지난 부분이 약 1/3 (25~42%)', a1.pct >= 25 && a1.pct <= 42, String(a1.pct))
      ok('막대가 차오르며 나타남 (grow) · 날짜·시간 줄 바로 아래', /grow/.test(a1.anim) && a1.afterSchedule, JSON.stringify(a1))
      ok('막대 글자는 한 줄', a1.labelH > 0 && a1.labelH <= 20, String(a1.labelH))
      ok('360px 옆 밀림 없음 (공고 화면)', await noSide(j))
      if (SHOTS) {
        const el = await j.$('h1')
        const card = el && (await el.evaluateHandle((e) => e.closest('.card')))
        if (card) await card.asElement()?.screenshot({ path: `${SHOTS}/606-job-track.png` })
      }
      const a2 = await track(JB)
      ok('시작 전 공고: 막대 없음', a2.track === null, JSON.stringify(a2))
      const a3 = await track(JO)
      ok(`끝난 공고: '${t(-60).slice(0, 5)} 끝' (막대 꽉 참)`, a3.track === 'over' && a3.left === `${t(-60).slice(0, 5)} 끝` && a3.pct >= 99, JSON.stringify(a3))
      const a4 = await track(JC)
      ok('취소한 공고: 막대 없음', a4.track === null, JSON.stringify(a4))
    }
    const a5 = await track(JF)
    ok('내일 공고: 막대 없음', a5.track === null, JSON.stringify(a5))
    const a6 = await track(JS)
    ok('지난 공고: 막대 없음', a6.track === null, JSON.stringify(a6))
    await j.context().close()

    // ── 4. 움직임 줄이기 ──
    const r = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await r.goto(PAY, { waitUntil: 'networkidle' })
    await r.locator('[data-pay-short]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('움직임 줄이기: 상자 보임 · 상자·막대 움직임 없음', (await r.locator('[data-pay-short]').count()) === 1 && (await anim(r.locator('[data-pay-short]'))).startsWith('none') && (await anim(r.locator('[data-pay-short-bar] span').first())).startsWith('none'))
    if (full) {
      await r.goto(`${D}/admin/jobs/${JT}`, { waitUntil: 'networkidle' })
      const ra = await r.evaluate(() => { const k = document.querySelector('h1')?.closest('.card')?.querySelector('[data-day-track] [aria-hidden] > span'); return k ? getComputedStyle(k).animationName : 'missing' })
      ok('움직임 줄이기: 공고 화면 막대 움직임 없음', ra === 'none', ra)
    }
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
  console.log(fails ? `\n${fails} FAILED` : '\n== batch606: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
