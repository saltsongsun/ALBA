// 묶음 631 (정기 개선 2026-12-24 00:35 UTC · 12/24 09:35 KST)
// 기능 · 근무 시간 막대에 '쉬는 시간' 칸 (공고에 적힌 휴게 글 그대로 · 근무 시간 안일 때만)
//   관리자 홈 '오늘 진행 행사' 카드 · 공고 머리 막대: 주황 칸 + 가운데 글 (쉬는 중 '☕ 쉬는 중 · HH:MM까지' / 쉬기 전 '☕ 휴게 HH:MM~HH:MM') · 양쪽 '시작'·'종료까지' 글과 막대 순서(채운 막대 → 지금 점)는 예전 그대로
//   공고 목록 '내 다른 회사 · 행사' 줄: 막대에 칸 + 쉬는 중이면 상태 글 '근무 중 n명'(그대로) 옆에 '· ☕ 휴게' (짧게 · 회사 이름 자리 남김)
//   근무자 '근무 중' 막대: 주황 칸 (오른쪽 '종료(…)까지' 그대로) — ✏️ 2026-12-24 04:35: 왼쪽 휴게 글은 뺌 (예전: 왼쪽 '☕ 쉬는 시간 · HH:MM까지' / '☕ 휴게 …')
//   휴게 글이 없거나 근무 시간 밖이면 칸 없음 (예전 그대로)
// 자료 분리: 이 회사만 맡은 관리자에겐 다른 회사 줄 없음
// 디자인 · 출퇴근 탭 접힌 줄 '🏃 둘째631 HH:MM~' (짧게 · 360px에서 안 잘림 · 전체 글은 title)
// 움직임 0.25초 차오름 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch631.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6310000 + n).toString(16).padStart(12, '0')}`
// C2: 둘째631(N이 함께 맡음) · N: C1·C2 관리자 · K: C1만
// JA: 지금 쉬는 중 · JB: 쉬기 전 · JC: 휴게 글 없음 · JD: 근무 시간 밖 휴게 · JF: 9명(접힌 줄) · JS: 둘째 회사 지금 쉬는 중
const C2 = id('99999999', 1)
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const PEOPLE = Array.from({ length: 12 }, (_, i) => id('bbbbbbbb', i + 1))
const [W1, W2, W3] = PEOPLE
const [JA, JB, JC, JD, JF, JS] = [1, 2, 3, 4, 5, 6].map((n) => id('cccccccc', n))
const APPS = Array.from({ length: 20 }, (_, i) => id('11111111', i + 1))
const ATT = Array.from({ length: 6 }, (_, i) => id('eeeeeeee', i + 1))
const NAMES = Object.fromEntries(PEOPLE.map((u, i) => [u, `육삼일${'가나다라마바사아자차카타'[i]}`]))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kstDay = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const now = Date.now()
  const today = kstDay(now)
  const midnight = Date.parse(`${today}T00:00:00+09:00`)
  const m = Math.floor((now - midnight) / 60e3) // 지금 KST 몇 분째
  const mm = (x) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`
  // 근무: 2시간 전 ~ 3시간 뒤 (그날 안으로) · 쉬는 중: 앞뒤 20분 · 쉬기 전: 30~60분 뒤 · 밖: 근무 끝난 뒤
  const st = Math.max(0, m - 120), en = Math.min(1439, m + 180)
  const bNow = [Math.max(st, m - 20), Math.min(en, m + 20)]
  const bSoon = m + 60 <= en ? [m + 30, m + 60] : null
  const bOut = en + 40 <= 1439 ? [en + 10, en + 40] : [Math.max(0, st - 40), Math.max(1, st - 10)]
  const msOf = (x) => midnight + x * 60e3
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째631', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6311', created_at: at })
  let pn = 10
  for (const [uid, name] of [[N, '두회사631'], [K, '한회사631']]) await rest('users', 'POST', { ...ua, id: uid, name, phone: `010631100${pn++}`, is_super: false })
  for (const [co, uid, role] of [[C1, N, 'admin'], [C2, N, 'owner'], [C1, K, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const userRow = {}
  for (const uid of PEOPLE) {
    userRow[uid] = { ...uw, id: uid, name: NAMES[uid], phone: `010631000${pn++}`, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], birth_date: '1999-05-05', member_type: 'worker', photo_at: null, created_at: new Date(Date.now() - 60e3).toISOString() }
    await rest('users', 'POST', userRow[uid])
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const brk = (w) => (w ? [{ label: '휴게', value: `${mm(w[0])}~${mm(w[1])} 점심` }] : [])
  for (const [jid, co, cname, title, conds] of [
    [JA, C1, c1.company_name, '쉬는중631', brk(bNow)],
    [JB, C1, c1.company_name, '휴게전631', brk(bSoon)],
    [JC, C1, c1.company_name, '휴게없음631', []],
    [JD, C1, c1.company_name, '휴게밖631', brk(bOut)],
    [JF, C1, c1.company_name, '아홉명631', []],
    [JS, C2, '주식회사 둘째631', '둘째쉬는631', brk(bNow)],
  ]) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: cname }, title, status: 'open', start_date: today, end_date: today, start_time: `${mm(st)}:00`, end_time: `${mm(en)}:00`, headcount: 12, pay_day: null, required_docs: [], hidden_fields: [], conditions: conds, applications: [], attendance: [], created_at: at })
  }
  const full = {}
  for (const jid of [JA, JB, JC, JD, JF, JS]) full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
  let an = 0
  const app = (jid, co, uid) => rest('applications', 'POST', { id: APPS[an++], company_id: co, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, held_at: null, created_at: at, job: full[jid], user: userRow[uid] })
  const appW1 = APPS[an]; await app(JA, C1, W1)
  const appW2 = APPS[an]; await app(JB, C1, W2)
  await app(JS, C2, W3)
  // JF: W3(지금 둘째에서 근무 중) + 8명 → 9명 (접힌 줄)
  for (const uid of [W3, ...PEOPLE.slice(3, 11)]) await app(JF, C1, uid)
  const clockIn = Math.max(msOf(st), now - 90 * 60e3)
  let tn = 0
  for (const [jid, co, uid] of [[JA, C1, W1], [JB, C1, W2], [JS, C2, W3]]) {
    await rest('attendance', 'POST', {
      job: { title: full[jid].title },
      id: ATT[tn++], company_id: co, job_id: jid, user_id: uid, work_date: today, clock_in: new Date(clockIn).toISOString(), clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
  }
  console.log(`  지금 ${mm(m)} · 근무 ${mm(st)}~${mm(en)} · 쉬는 중 ${mm(bNow[0])}~${mm(bNow[1])} · 쉬기 전 ${bSoon ? `${mm(bSoon[0])}~${mm(bSoon[1])}` : '없음(늦은 시각)'}`)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = async (p, name, sel) => {
    if (!SHOTS) return
    if (sel) await p.locator(sel).first().scrollIntoViewIfNeeded().catch(() => {})
    await p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false }).catch(() => {})
  }
  // 막대 안 주황 칸 자리 (0~1)
  const geo = (p, root) => p.evaluate((r) => {
    const el = document.querySelector(`${r} [data-day-track-break]`)
    const tr = el?.parentElement
    if (!el || !tr) return null
    const a = el.getBoundingClientRect(), t = tr.getBoundingClientRect()
    return { left: (a.left - t.left) / t.width, width: a.width / t.width, anim: getComputedStyle(el).animationName, state: el.getAttribute('data-day-track-break') }
  }, root)
  const near = (a, b, tol = 0.025) => Math.abs(a - b) <= tol
  const span = en - st

  try {
    // ── 1. 관리자 홈 (N · C1) ──
    const n1 = await mk(N, { company: C1 })
    await n1.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await n1.waitForSelector(`#today-${JA} [data-day-track]`, { timeout: 8000 }).catch(() => {})
    await n1.waitForTimeout(600)
    const ga = await geo(n1, `#today-${JA}`)
    ok(`JA 카드: 주황 칸 '지금 쉬는 중' (막대 ${Math.round(((bNow[0] - st) / span) * 100)}%부터 ${Math.round(((bNow[1] - bNow[0]) / span) * 100)}%)`, !!ga && ga.state === 'now' && near(ga.left, (bNow[0] - st) / span) && near(ga.width, (bNow[1] - bNow[0]) / span), JSON.stringify(ga))
    ok('JA 카드: 칸이 0.25초 차오름 (grow)', !!ga && /grow/.test(ga.anim), ga?.anim)
    const midA = one(await n1.locator(`#today-${JA} [data-day-track-break-label="now"]`).textContent().catch(() => ''))
    ok(`JA 카드 가운데 글: '☕ 쉬는 중 · ${mm(bNow[1])}까지'`, midA === `☕ 쉬는 중 · ${mm(bNow[1])}까지`, midA)
    const leftA = one(await n1.locator(`#today-${JA} [data-day-track-left]`).textContent().catch(() => ''))
    ok(`JA 카드 오른쪽 글 그대로 '종료까지 … · ${mm(en)}'`, leftA.startsWith('종료까지 ') && leftA.endsWith(` · ${mm(en)}`), leftA)
    const dotA = await n1.locator(`#today-${JA} [data-day-track] [aria-hidden] > span:nth-child(2) > span`).evaluate((e) => ({ anim: getComputedStyle(e).animationName, w: Math.round(e.getBoundingClientRect().width) })).catch(() => null)
    ok('JA 카드: 지금 점은 예전 자리(막대 안 두 번째) 그대로 · 칸보다 위', !!dotA && /pop/.test(dotA.anim) && dotA.w >= 8 && (await n1.locator(`#today-${JA} [data-day-track] [aria-hidden] > span:nth-child(3)[data-day-track-break]`).count()) === 1, JSON.stringify(dotA))
    const rowA = await n1.locator(`#today-${JA} [data-day-track] > span:last-child`).evaluate((e) => e.getBoundingClientRect().height).catch(() => 99)
    ok('JA 카드: 아래 글 한 줄 그대로', rowA < 20, String(rowA))
    const startA = one(await n1.locator(`#today-${JA} [data-day-track] > span:last-child > span:first-child`).textContent().catch(() => ''))
    ok(`JA 카드 왼쪽 시작 시각 그대로 '${mm(st)}'`, startA === mm(st), startA)
    if (bSoon) {
      const gb = await geo(n1, `#today-${JB}`)
      ok('JB 카드: 주황 칸 \'쉬기 전\' (연한 색)', !!gb && gb.state === 'soon' && near(gb.left, (bSoon[0] - st) / span) && near(gb.width, (bSoon[1] - bSoon[0]) / span), JSON.stringify(gb))
      const midB = one(await n1.locator(`#today-${JB} [data-day-track-break-label]`).textContent().catch(() => ''))
      ok(`JB 카드 가운데 글: '☕ 휴게 ${mm(bSoon[0])}~${mm(bSoon[1])}'`, midB === `☕ 휴게 ${mm(bSoon[0])}~${mm(bSoon[1])}`, midB)
      const rightB = one(await n1.locator(`#today-${JB} [data-day-track-left]`).textContent().catch(() => ''))
      ok(`JB 카드 오른쪽 글 그대로 '종료까지 … · ${mm(en)}'`, rightB.startsWith('종료까지 ') && rightB.endsWith(` · ${mm(en)}`), rightB)
      const rowH = await n1.locator(`#today-${JB} [data-day-track] > span:last-child`).evaluate((e) => e.getBoundingClientRect().height).catch(() => 99)
      ok('JB 카드: 아래 글 한 줄 그대로 (가운데 글이 줄어듦)', rowH < 20, String(rowH))
    } else ok('JB 쉬기 전 확인: 늦은 시각이라 건너뜀', true)
    ok('JC 카드(휴게 글 없음): 칸·글 없음 · 막대는 그대로', (await n1.locator(`#today-${JC} [data-day-track-break], #today-${JC} [data-day-track-break-label], #today-${JC} [data-day-track-break-now]`).count()) === 0 && (await n1.locator(`#today-${JC} [data-day-track="live"]`).count()) === 1)
    ok(`JD 카드(휴게 ${mm(bOut[0])}~${mm(bOut[1])} · 근무 시간 밖): 칸 없음`, (await n1.locator(`#today-${JD} [data-day-track-break]`).count()) === 0 && (await n1.locator(`#today-${JD} [data-day-track="live"]`).count()) === 1)
    ok('관리자 홈 360px: 옆으로 안 밀림', await noSide(n1))
    await shot(n1, 'admin-home-break', `#today-${JA}`)
    if (bSoon) await shot(n1, 'admin-home-soon', `#today-${JB}`)

    // ── 2. 공고 머리 막대 ──
    await n1.goto(`${D}/admin/jobs/${JA}`, { waitUntil: 'networkidle' })
    await n1.waitForTimeout(500)
    const hd = n1.locator('[data-day-track]').first()
    ok('공고 머리: 막대에 쉬는 시간 칸 + 가운데 \'☕ 쉬는 중 · …까지\' · 오른쪽 \'종료까지\' 그대로', (await hd.locator('[data-day-track-break="now"]').count()) === 1 && one(await hd.locator('[data-day-track-break-label="now"]').textContent().catch(() => '')) === `☕ 쉬는 중 · ${mm(bNow[1])}까지` && one(await hd.locator('[data-day-track-left]').textContent().catch(() => '')).startsWith('종료까지 '))
    ok('공고 머리 360px: 옆으로 안 밀림', await noSide(n1))
    await shot(n1, 'job-head-break', '[data-day-track]')

    // ── 3. 공고 목록 '내 다른 회사 · 행사' ──
    await n1.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    const row = n1.locator('[data-other-jobs-row]', { hasText: '둘째쉬는631' })
    await row.first().waitFor({ timeout: 8000 }).catch(() => {})
    ok('다른 회사 줄: 막대에 쉬는 시간 칸 (compact)', (await row.locator('[data-day-track-break="now"]').count()) === 1)
    const stTxt = one(await row.locator('[data-other-jobs-state]').textContent().catch(() => ''))
    const brTxt = one(await row.locator('[data-other-jobs-break]').textContent().catch(() => ''))
    ok("다른 회사 줄 상태: '근무 중 1명'(그대로) 옆에 '· ☕ 휴게' (끝 시각은 title)", stTxt === '근무 중 1명' && brTxt === '· ☕ 휴게' && (await row.locator('[data-other-jobs-break]').getAttribute('title').catch(() => '')) === `쉬는 시간 · ${mm(bNow[1])}까지`, `${stTxt} / ${brTxt}`)
    const coW = await row.locator('[data-other-jobs-sub] > span:first-child').evaluate((e) => ({ w: e.clientWidth, fs: parseFloat(getComputedStyle(e).fontSize) })).catch(() => null)
    ok('다른 회사 줄: 회사 이름이 두 글자 넘게 보임', !!coW && coW.w >= coW.fs * 2.5, JSON.stringify(coW))
    const sr = one(await row.locator('[data-day-track] .sr-only').textContent().catch(() => ''))
    ok("다른 회사 줄 화면 읽기 글: '종료까지 …'(그대로) + ' · 쉬는 시간 · …까지'", sr.startsWith('종료까지 ') && sr.endsWith(` · 쉬는 시간 · ${mm(bNow[1])}까지`), sr)
    ok('공고 목록 360px: 옆으로 안 밀림', await noSide(n1))
    await shot(n1, 'other-co-break', '[data-other-jobs-row]')

    // ── 4. 자료 분리: C1만 맡은 K ──
    const k1 = await mk(K, { company: C2 })
    await k1.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    ok('K(C1만 · 둘째 쿠키 넣어도): 둘째 회사 줄·글 없음', (await k1.locator('[data-other-jobs-row]', { hasText: '둘째쉬는631' }).count()) === 0 && !(await k1.content()).includes('둘째쉬는631'))

    // ── 5. 움직임 줄이기 ──
    const r1 = await mk(N, { company: C1, reduce: true })
    await r1.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await r1.waitForSelector(`#today-${JA} [data-day-track-break]`, { timeout: 8000 }).catch(() => {})
    const gr = await geo(r1, `#today-${JA}`)
    const popAnim = await r1.locator(`#today-${JA} [data-day-track-break-label]`).evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    ok('움직임 줄이기: 칸·글 움직임 없음 (칸 자리는 그대로)', !!gr && gr.anim === 'none' && popAnim === 'none' && near(gr.left, (bNow[0] - st) / span), `${gr?.anim} / ${popAnim}`)

    // ── 6. 근무자 '근무 중' 막대 ──
    const w1 = await mk(W1)
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const card = w1.locator(`#today-${appW1}`)
    await card.locator('[data-clock-break]').first().waitFor({ timeout: 8000 }).catch(() => {})
    await w1.waitForTimeout(500)
    ok('근무자 W1: 근무 중 막대에 쉬는 시간 칸 (지금 쉬는 중)', (await card.locator('[data-clock-break="now"]').count()) === 1)
    // ✏️ 정기 개선 2026-12-24 04:35: 막대 아래 왼쪽 휴게 글은 뺌 (위 '오늘 챙길 것'과 같은 말이라서) — 예전: '☕ 쉬는 시간 · HH:MM까지' 글 확인
    ok('근무자 W1: 막대 아래 휴게 글 없음 (같은 말 두 번 안 나옴)', (await card.locator('[data-clock-break-label]').count()) === 0)
    const endTxt = one(await card.locator('p', { hasText: '종료(' }).first().textContent().catch(() => ''))
    ok(`근무자 W1 오른쪽 '종료(${mm(en)})까지 …' 그대로`, endTxt.startsWith(`종료(${mm(en)})까지`), endTxt)
    const wg = await card.locator('[data-clock-break]').evaluate((el) => {
      const a = el.getBoundingClientRect(), t = el.parentElement.getBoundingClientRect()
      return { left: (a.left - t.left) / t.width, width: a.width / t.width, inside: a.top >= t.top - 0.5 && a.bottom <= t.bottom + 0.5 }
    }).catch(() => null)
    const s0 = (clockIn - midnight) / 60e3, sp = en - s0
    ok('근무자 W1: 칸이 막대 안 · 출근~종료 기준 자리', !!wg && wg.inside && near(wg.left, (bNow[0] - s0) / sp, 0.03) && near(wg.width, (bNow[1] - bNow[0]) / sp, 0.03), JSON.stringify(wg))
    ok("근무자 W1: 오늘 챙길 것 '지금 휴게 시간 · …까지' 그대로", one(await card.locator('[data-break-now]').textContent().catch(() => '')) === `지금 휴게 시간 · ${mm(bNow[1])}까지`)
    ok('근무자 /me 360px: 옆으로 안 밀림', await noSide(w1))
    await shot(w1, 'worker-break-now', `#today-${appW1} [data-clock-break]`)
    if (bSoon) {
      const w2 = await mk(W2)
      await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const c2 = w2.locator(`#today-${appW2}`)
      await c2.locator('[data-clock-break]').first().waitFor({ timeout: 8000 }).catch(() => {})
      ok('근무자 W2: 칸 \'쉬기 전\'', (await c2.locator('[data-clock-break="soon"]').count()) === 1)
      // ✏️ 정기 개선 2026-12-24 04:35: 왼쪽 휴게 글은 뺌 — 예전: '☕ 휴게 HH:MM~HH:MM' 글 확인
      ok('근무자 W2: 막대 아래 휴게 글 없음', (await c2.locator('[data-clock-break-label]').count()) === 0)
      await shot(w2, 'worker-break-soon', `#today-${appW2} [data-clock-break]`)
    }

    // ── 7. 출퇴근 탭 접힌 줄 (9명) ──
    await n1.goto(`${D}/admin/jobs/${JF}?tab=att&date=${today}`, { waitUntil: 'networkidle' })
    ok('9명: 접힌 줄', (await n1.locator('[data-att-fold]').count()) >= 9)
    const fold = n1.locator(`#att-${W3} [data-att-live-else-fold]`)
    const vis = one(await fold.locator('span[aria-hidden]').textContent().catch(() => ''))
    const hhIn = mm(Math.floor((clockIn - midnight) / 60e3))
    ok(`접힌 줄 W3: '🏃 둘째631 ${hhIn}~' (짧게)`, vis === `둘째631 ${hhIn}~` && one(await fold.textContent().catch(() => '')).startsWith('🏃 둘째631'), vis)
    ok('접힌 줄 W3: 전체 글은 title', (await fold.getAttribute('title').catch(() => '')) === `다른 회사 둘째631 근무 중 ${hhIn}~`)
    const cut = await fold.evaluate((e) => { const p = e.parentElement; return { sw: p.scrollWidth, cw: p.clientWidth } }).catch(() => null)
    ok('접힌 줄 W3: 360px에서 안 잘림', !!cut && cut.sw <= cut.cw + 1, JSON.stringify(cut))
    ok('출퇴근 탭 360px: 옆으로 안 밀림', await noSide(n1))
    await shot(n1, 'att-fold-short', `#att-${W3}`)
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const x of ATT) await rest(`attendance?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of APPS) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of [JA, JB, JC, JD, JF, JS]) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [N, K]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, K, ...PEOPLE]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`audit_logs?company_id=eq.${C2}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
