// ✏️ 묶음 578 (정기 개선 2026-12-16 14:35 KST) — 새 파일
// 기능 · 근무자 '내 근무' 오늘 근무 완료 카드: 현장에서 많이 먼 곳(반경 밖 mid·far)에서 근무 종료(또는 시작)를 눌렀으면
//   빨간 상자 '현장에서 약 12km 떨어진 곳에서 근무 종료를 눌렀어요' + '기록된 종료 HH:MM · 실제와 다르면 알려 주세요'
//   + '실제 종료 시각 알리기' (그 칸이 골라진 채 정정 요청 칸이 열림) · 아래 '시각이 잘못 찍혔나요?' 링크는 숨김 (같은 버튼 둘 X)
//   반경 근처(near) · 이미 고친 쪽 · 좌표 없는 공고 · 지급 끝남 · 요청 보낸 뒤 → 상자 없음 · 두 쪽 다 멀면 더 먼 쪽
//   지난 근무: 정정 요청할 수 있는 날 줄에 작은 빨간 줄 '현장에서 약 8.0km 먼 곳에서 종료 누름' + 접힌 제목 '· 먼 곳에서 누름 1'
// 인터랙션 · 정정 요청 칸: 고른 시각이 맞으면 '종료 18:00 → 17:30 · 근무 −30분' 줄이 바로 (바꿀 때마다 톡 0.2초)
//   늘어나면 초록 · 줄면 노랑 · 금액은 말하지 않음 · 움직임 줄이기면 움직임 없음 · 360px 옆으로 안 밀림
// 자료 분리: 다른 근무자 화면엔 안 보임 (근무자 본인 기록만)
// node scripts/qa/batch578.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac, createCipheriv, randomBytes } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
// 가짜 DB용 시험 열쇠는 batch484와 같은 것 (그 파일에서 읽음)
const ENC = fs.readFileSync(`${__dirname}/batch484.cjs`, 'utf8').match(/const ENC = '([^']+)'/)[1]
const encrypt = (plain) => { const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', Buffer.from(ENC, 'base64'), iv); const b = Buffer.concat([c.update(plain, 'utf8'), c.final()]); return 'v1:' + Buffer.concat([iv, c.getAuthTag(), b]).toString('base64') }
const ACC = encrypt('110123456789')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5780000 + n).toString(16).padStart(12, '0')}`
const [P1, P2, P3, P4, P5, P6] = [1, 2, 3, 4, 5, 6].map((n) => id('bbbbbbbb', n))
const NAME = { [P1]: '퇴근먼578', [P2]: '근처578', [P3]: '고친578', [P4]: '좌표없음578', [P5]: '지급된578', [P6]: '출근먼578' }
const [JT, J0, JH] = [1, 2, 3].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kstDay = (n) => new Date(Date.now() + 9 * 3600e3 - n * 864e5).toISOString().slice(0, 10)
const hm = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(11, 16)
const TODAY = kstDay(0), YDAY = kstDay(1)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()

;(async () => {
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  // 오늘 근무: 2시간 전 시작 · 1시간 전 종료 (분 단위로 맞춤 — 공고 시간도 같게 해서 '일찍 끝남' 칸이 끼지 않게)
  const inMs = Math.floor((Date.now() - 120 * 60e3) / 60e3) * 60e3
  const outMs = Math.floor((Date.now() - 60 * 60e3) / 60e3) * 60e3
  const IN = hm(inMs), OUT = hm(outMs)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], atts = []
  for (const [n, uid] of [P1, P2, P3, P4, P5, P6].entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `0105780001${n}`, nickname: null, photo_at: null, bank_name: '국민은행', bank_account_enc: ACC, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at }
  const mkJob = (jid, title, date, coords, status) =>
    rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C1, company: { company_name: c1.company_name }, title, status, start_date: date, end_date: date, start_time: `${IN}:00`, end_time: `${OUT}:00`, gps_required: false, gps_radius_m: 300, ...(coords ? { lat: 37.5, lng: 127.0 } : { lat: null, lng: null }) })
  await mkJob(JT, '오늘 먼 곳578', TODAY, true, 'open') // 좌표 있음 · 반경 300m
  await mkJob(J0, '오늘 좌표 없음578', TODAY, false, 'open')
  await mkJob(JH, '어제 먼 곳578', YDAY, true, 'closed')
  const full = {}
  for (const j of [JT, J0, JH]) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0
  for (const [uid, job] of [[P1, JT], [P2, JT], [P3, JT], [P4, J0], [P5, JT], [P6, JT], [P1, JH], [P2, JH]]) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[job] })
    apps.push(aid)
  }
  // 출퇴근 기록: [사람, 공고, 날짜, 출근 거리, 퇴근 거리, 보정 퇴근, 지급]
  const rows = [
    [P1, JT, TODAY, 120, 12345, null, false], // 퇴근 12km → 빨간 상자 (out)
    [P2, JT, TODAY, 450, 500, null, false], // 반경 근처(near) → 상자 없음 · 예전 링크
    [P3, JT, TODAY, 90, 5000, true, false], // 퇴근 5km지만 담당자가 이미 고침 → 상자 없음
    [P4, J0, TODAY, 50000, 50000, null, false], // 좌표 없는 공고 → 상자 없음
    [P5, JT, TODAY, 90, 9000, null, true], // 지급 끝남 → 정정 칸 자체 없음
    [P6, JT, TODAY, 3000, 100, null, false], // 출근만 3km → 상자 (in)
    [P1, JH, YDAY, 100, 8000, null, false], // 어제 퇴근 8km → 지난 근무 작은 줄
    [P2, JH, YDAY, 100, 100, null, false], // 어제 가까움 → 줄 없음
  ]
  let tn = 0
  for (const [uid, job, date, inM, outM, adj, paid] of rows) {
    const aid = id('dddddddd', ++tn)
    const ci = date === TODAY ? new Date(inMs).toISOString() : kst(date, IN), co = date === TODAY ? new Date(outMs).toISOString() : kst(date, OUT)
    await rest('attendance', 'POST', {
      id: aid, company_id: C1, job_id: job, user_id: uid, work_date: date, clock_in: ci, clock_out: co, adj_in: null, adj_out: adj ? new Date(outMs - 30 * 60e3).toISOString() : null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid, paid_at: paid ? at : null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: inM, out_distance_m: outM,
      job: full[job],
    })
    atts.push(aid)
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); localStorage.setItem('install-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000) // 멈추지 않고 실패로 끝나게
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
  const me = async (p) => {
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(800) // 화면이 다 살아난 뒤
    return p.locator('[data-today-card]').first()
  }

  try {
    // ── 1. 퇴근을 12km 떨어진 곳에서 누름: 빨간 상자 ──
    const a = await mk(P1)
    let card = await me(a)
    const far = card.locator('[data-fix-far]')
    await far.waitFor({ timeout: 15000 }).catch(() => {})
    ok("상자: '현장에서 약 12km 떨어진 곳에서 근무 종료를 눌렀어요' (out)", (await far.getAttribute('data-fix-far').catch(() => '')) === 'out' && one(await far.locator('p').first().innerText().catch(() => '')) === '현장에서 약 12km 떨어진 곳에서 근무 종료를 눌렀어요', one(await far.innerText().catch(() => '')))
    ok(`아랫줄: '기록된 종료 ${OUT} · 실제와 다르면 알려 주세요'`, one(await far.locator('p').nth(1).innerText().catch(() => '')) === `기록된 종료 ${OUT} · 실제와 다르면 알려 주세요`)
    ok("버튼: '실제 종료 시각 알리기'", one(await far.locator('[data-fix-far-go]').innerText().catch(() => '')) === '실제 종료 시각 알리기')
    ok("아래 '시각이 잘못 찍혔나요? 정정 요청' 링크는 숨김 (같은 버튼 둘 X)", (await card.locator('[data-fix-open]').count()) === 0)
    ok('움직임: 톡 0.25초', (await anim(far)) === 'pop 0.25s', await anim(far))
    ok('360px: 상자가 화면 안 · 옆으로 안 밀림', (await far.evaluate((e) => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= 360 }).catch(() => false)) && (await noSide(a)))
    const btnH = await far.locator('[data-fix-far-go]').evaluate((e) => e.getBoundingClientRect().height).catch(() => 0)
    ok('버튼 누르기 쉬운 높이 (40px 이상)', btnH >= 40, String(btnH))
    // '근무 종료를'은 한 덩어리로 (줄이 '근무 / 종료를'로 갈리지 않게)
    const nw = await far.locator('p').first().locator('span.whitespace-nowrap').evaluate((e) => e.getClientRects().length).catch(() => 0)
    ok("'근무 종료를'이 두 줄로 갈리지 않음", nw === 1, String(nw))
    if (SHOTS) {
      await far.evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {}) // 아래 메뉴에 가리지 않게
      await a.waitForTimeout(400)
      await a.screenshot({ path: `${SHOTS}/578-me-far.png` }).catch(() => {})
    }

    // ── 2. 누르면: 종료 칸이 골라진 채 열림 · 바뀌는 만큼 바로 보기 ──
    await far.locator('[data-fix-far-go]').click()
    const form = card.locator('form').filter({ hasText: '어느 시각이 틀렸나요?' })
    await form.waitFor({ timeout: 5000 }).catch(() => {})
    ok("열린 칸: '종료' 골라짐 · 시각 칸 = 기록된 종료", (await form.locator('input[name="field"][value="out"]').isChecked().catch(() => false)) && (await form.locator('input[name="time"]').inputValue().catch(() => '')) === OUT)
    ok('열린 동안 빨간 상자 숨김', (await card.locator('[data-fix-far]').count()) === 0)
    ok('그대로면 바뀌는 줄 없음 (안내만)', (await form.locator('[data-fix-diff]').count()) === 0 && (await form.locator('[data-fix-hint="note"]').count()) === 1)
    const early = hm(outMs - 30 * 60e3)
    await form.locator('input[name="time"]').fill(early)
    const diff = form.locator('[data-fix-diff]')
    await diff.waitFor({ timeout: 3000 }).catch(() => {})
    ok(`30분 일찍: '종료 ${OUT} → ${early} 근무 −30분' (노랑 · shorter)`, (await diff.getAttribute('data-fix-diff').catch(() => '')) === 'shorter' && one(await diff.innerText().catch(() => '')) === `종료 ${OUT} → ${early} 근무 −30분` && /bg-amber-50/.test((await diff.locator('span').nth(1).getAttribute('class').catch(() => '')) ?? ''), one(await diff.innerText().catch(() => '')))
    ok('바뀌는 줄: 톡 0.2초', (await anim(diff)) === 'pop 0.2s', await anim(diff))
    ok('보내기 버튼 켜짐', await form.getByRole('button', { name: '정정 요청 보내기' }).isEnabled().catch(() => false))
    const later = hm(outMs + 20 * 60e3)
    await form.locator('input[name="time"]').fill(later)
    await a.waitForTimeout(150)
    ok(`20분 늦게: '종료 ${OUT} → ${later} 근무 +20분' (초록 · longer)`, (await diff.getAttribute('data-fix-diff').catch(() => '')) === 'longer' && one(await diff.innerText().catch(() => '')) === `종료 ${OUT} → ${later} 근무 +20분` && /bg-emerald-50/.test((await diff.locator('span').nth(1).getAttribute('class').catch(() => '')) ?? ''), one(await diff.innerText().catch(() => '')))
    ok('금액은 말하지 않음 (원 글자 없음)', !/원/.test(one(await diff.innerText().catch(() => ''))))
    // 출근으로 바꾸면 그 칸 시각 · 15분 일찍 시작 → 근무 +15분
    await form.locator('label').filter({ hasText: `출근 ${IN}` }).click()
    await a.waitForTimeout(150)
    ok('출근으로 바꾸면: 바뀌는 줄 사라짐 (기록 그대로)', (await form.locator('[data-fix-diff]').count()) === 0 && (await form.locator('input[name="time"]').inputValue().catch(() => '')) === IN)
    const inEarly = hm(inMs - 15 * 60e3)
    await form.locator('input[name="time"]').fill(inEarly)
    await a.waitForTimeout(150)
    ok(`출근 15분 일찍: '출근 ${IN} → ${inEarly} 근무 +15분'`, one(await form.locator('[data-fix-diff]').innerText().catch(() => '')) === `출근 ${IN} → ${inEarly} 근무 +15분` && (await form.locator('[data-fix-diff]').getAttribute('data-fix-diff').catch(() => '')) === 'longer')
    // 미래 시각: 노란 경고만 · 바뀌는 줄 없음
    await form.locator('label').filter({ hasText: `종료 ${OUT}` }).click()
    await form.locator('input[name="time"]').fill(hm(Date.now() + 3 * 3600e3))
    await a.waitForTimeout(150)
    ok('아직 오지 않은 시각: 경고만 · 바뀌는 줄 없음 · 보내기 꺼짐', (await form.locator('[data-fix-hint="warn"]').count()) === 1 && (await form.locator('[data-fix-diff]').count()) === 0 && !(await form.getByRole('button', { name: '정정 요청 보내기' }).isEnabled().catch(() => true)))
    // 360px: 바뀌는 줄 두 줄 안 · 옆으로 안 밀림
    await form.locator('input[name="time"]').fill(early)
    await a.waitForTimeout(150)
    const dh = await form.locator('[data-fix-diff]').evaluate((e) => e.getBoundingClientRect().height).catch(() => 99)
    ok('360px: 바뀌는 줄 한 줄 · 옆으로 안 밀림', dh <= 22 && (await noSide(a)), String(dh))
    if (SHOTS) {
      await form.scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(300)
      await form.screenshot({ path: `${SHOTS}/578-form.png` }).catch(() => {})
    }
    // 취소하면 빨간 상자 다시
    await form.getByRole('button', { name: '취소' }).click()
    await a.waitForTimeout(300)
    ok('취소하면 빨간 상자 다시', (await card.locator('[data-fix-far="out"]').count()) === 1)

    // ── 3. 보내면: 상자 사라지고 '요청했어요' · 다시 와도 상자 없음 ──
    await card.locator('[data-fix-far-go]').click()
    await form.locator('input[name="time"]').fill(early)
    await form.getByRole('button', { name: '정정 요청 보내기' }).click()
    await card.getByText(`종료 ${early}(으)로 정정을 요청했어요`).first().waitFor({ timeout: 15000 }).catch(() => {})
    ok('보낸 뒤: 요청 안내 · 빨간 상자 없음', /정정을 요청했어요/.test(one(await card.innerText().catch(() => ''))) && (await card.locator('[data-fix-far]').count()) === 0, one(await card.innerText().catch(() => '')).slice(-120))
    const req = ((await rest(`messages?thread_user_id=eq.${P1}`)) ?? []).find((m) => (m.body ?? '').startsWith('✏️ 기록 정정 요청'))
    ok('정정 요청이 그 회사 문의로 감 (예전 방식 그대로)', !!req && req.company_id === C1, JSON.stringify(req?.company_id))
    card = await me(a)
    ok("다시 와도: 상자 없음 · '다시 요청하기'", (await card.locator('[data-fix-far]').count()) === 0 && one(await card.locator('[data-fix-open]').innerText().catch(() => '')) === '다시 요청하기')

    // ── 4. 지난 근무: 어제 8km 줄 · 접힌 제목 '· 먼 곳에서 누름 1' ──
    await a.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    await a.waitForTimeout(600)
    const hday = a.locator(`[data-history-day="${YDAY}"]`).filter({ has: a.locator('[data-fix-far]') })
    ok("어제 줄: '현장에서 약 8.0km 먼 곳에서 종료 누름' (out)", one(await hday.locator('[data-fix-far]').textContent().catch(() => '')) === '현장에서 약 8.0km 먼 곳에서 종료 누름' && (await hday.locator('[data-fix-far]').getAttribute('data-fix-far').catch(() => '')) === 'out', one(await hday.textContent().catch(() => '')))
    const fold = a.locator('details[data-history-days]').filter({ has: a.locator('[data-history-far-count]') })
    ok("접힌 제목: '날짜별 기록 1일 · 먼 곳에서 누름 1'", (await fold.count()) === 1 && one(await fold.locator('summary').textContent().catch(() => '')) === '날짜별 기록 1일 · 먼 곳에서 누름 1', one(await fold.locator('summary').textContent().catch(() => '')))
    await fold.locator('summary').click().catch(() => {})
    await a.waitForTimeout(400)
    ok('펼치면: 빨간 줄 아래 예전 링크 그대로', (await hday.locator('[data-fix-far]').isVisible().catch(() => false)) && one(await hday.locator('[data-fix-open]').innerText().catch(() => '')) === '이날 기록 정정 요청')
    // 360px: 열기 전에 재기 (열면 빨간 줄은 숨음)
    const ftxt = one(await hday.locator('[data-fix-far]').textContent().catch(() => ''))
    const fh = await hday.locator('[data-fix-far]').evaluate((e) => e.getBoundingClientRect().height).catch(() => 99)
    ok('360px: 지난 근무 줄 한 줄 · 옆으로 안 밀림', fh <= 20 && (await noSide(a)), `${ftxt} ${fh}`)
    if (SHOTS) {
      await hday.scrollIntoViewIfNeeded().catch(() => {})
      await a.waitForTimeout(300)
      await hday.screenshot({ path: `${SHOTS}/578-history.png` }).catch(() => {})
    }
    const yrow = a.locator(`[data-history-day="${YDAY}"]`) // P1은 어제 근무 하나
    await yrow.locator('[data-fix-open]').click().catch(() => {})
    await a.waitForTimeout(300)
    ok("지난 근무 칸도 '종료' 골라진 채 열림", await yrow.locator('form input[name="field"][value="out"]').isChecked().catch(() => false))
    await a.context().close()

    // ── 5. 상자가 안 나오는 경우 ──
    const p2 = await mk(P2)
    card = await me(p2)
    ok("반경 근처(450m·500m): 상자 없음 · 예전 링크 '시각이 잘못 찍혔나요? 정정 요청'", (await card.locator('[data-fix-far]').count()) === 0 && one(await card.locator('[data-fix-open]').innerText().catch(() => '')) === '시각이 잘못 찍혔나요? 정정 요청')
    await p2.locator('[data-fix-open]').first().click()
    ok('예전 링크로 열면 예전처럼 종료 칸', await card.locator('form input[name="field"][value="out"]').isChecked().catch(() => false))
    // 자료 분리: 다른 근무자의 지난 근무엔 P1의 8km 줄·제목 없음
    await p2.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    ok('다른 근무자 지난 근무: 먼 곳 줄·제목 없음 (자기 기록만)', (await p2.locator('[data-fix-far], [data-history-far-count]').count()) === 0 && !one(await p2.locator('body').textContent().catch(() => '')).includes('8.0km'))
    await p2.context().close()
    for (const [uid, label] of [[P3, '이미 고친 퇴근(5km)'], [P4, '좌표 없는 공고(50km)'], [P5, '지급 끝남(9km)']]) {
      const p = await mk(uid)
      const c = await me(p)
      ok(`${label}: 상자 없음`, (await c.count()) === 1 && (await c.locator('[data-fix-far]').count()) === 0, one(await c.innerText().catch(() => '')).slice(0, 80))
      await p.context().close()
    }

    // ── 6. 출근만 먼 사람: '근무 시작을 눌렀어요' · 시작 칸이 골라진 채 ──
    const p6 = await mk(P6)
    card = await me(p6)
    const far6 = card.locator('[data-fix-far]')
    ok("출근 3km: '현장에서 약 3.0km 떨어진 곳에서 근무 시작을 눌렀어요' (in)", (await far6.getAttribute('data-fix-far').catch(() => '')) === 'in' && one(await far6.locator('p').first().innerText().catch(() => '')) === '현장에서 약 3.0km 떨어진 곳에서 근무 시작을 눌렀어요', one(await far6.innerText().catch(() => '')))
    ok(`아랫줄 '기록된 출근 ${IN} …' · 버튼 '실제 출근 시각 알리기' (아래 칸 '출근'과 같은 말)`, one(await far6.locator('p').nth(1).innerText().catch(() => '')) === `기록된 출근 ${IN} · 실제와 다르면 알려 주세요` && one(await far6.locator('[data-fix-far-go]').innerText().catch(() => '')) === '실제 출근 시각 알리기')
    await far6.locator('[data-fix-far-go]').click()
    ok("누르면 '출근' 골라짐 · 시각 칸 = 기록된 시작", (await card.locator('form input[name="field"][value="in"]').isChecked().catch(() => false)) && (await card.locator('form input[name="time"]').inputValue().catch(() => '')) === IN)
    await p6.context().close()

    // ── 7. 움직임 줄이기 ──
    const r = await mk(P6, { reducedMotion: 'reduce' })
    card = await me(r)
    ok('움직임 줄이기: 상자 보임 · 움직임 없음', (await card.locator('[data-fix-far]').count()) === 1 && (await anim(card.locator('[data-fix-far]'))).startsWith('none'))
    await card.locator('[data-fix-far-go]').click()
    await card.locator('form input[name="time"]').fill(hm(inMs - 10 * 60e3))
    await r.waitForTimeout(150)
    ok('움직임 줄이기: 바뀌는 줄 보임 · 움직임 없음', (await card.locator('[data-fix-diff]').count()) === 1 && (await anim(card.locator('[data-fix-diff]'))).startsWith('none'))
    await r.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const j of [JT, J0, JH]) for (const x of ((await rest(`attendance?job_id=eq.${j}`)) ?? [])) await rest(`attendance?id=eq.${x.id}`, 'DELETE').catch(() => {})
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of ((await rest('messages')) ?? []).filter((m) => [JT, J0, JH].includes(m.job_id) || [P1, P2, P3, P4, P5, P6].includes(m.thread_user_id))) await rest(`messages?id=eq.${x.id}`, 'DELETE').catch(() => {})
    for (const x of [JT, J0, JH]) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [P1, P2, P3, P4, P5, P6]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch578: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
