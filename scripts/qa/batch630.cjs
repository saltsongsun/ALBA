// 묶음 630 (정기 개선 2026-12-23 20:35 UTC · 12/24 05:35 KST)
// 기능 · 출퇴근 탭(오늘 목록): 아직 이 공고에 출근 기록이 없는데 지금 다른 곳에서 근무 중인 사람
//   이 회사 다른 공고 → '🏃 지금 ‘제목’ 근무 중 · HH:MM~' (누르면 그 공고 출퇴근 줄로)
//   내가 함께 맡은 다른 회사 → '🏃 지금 다른 회사 둘째630 근무 중 · HH:MM~' (이름만 · 링크 없음)
//   맡지 않은 회사 · 퇴근한 기록 · 16시간 넘은 옛 기록 · 이미 출근한 사람은 안 보임 · 출석 체크 화면엔 없음 (그대로)
//   사람이 많으면(9명 이상) 접힌 줄 둘째 줄에도 같은 글
// 자료 분리: 이 회사만 맡은 관리자(다른 회사 쿠키를 넣어도) · 최고 관리자(둘러보는 회사)에겐 다른 회사 줄이 없음
// 디자인 · 근무자 공고 화면 '담당자' 번호: 누르면 복사 + '✓ 번호를 복사했어요' (둘레 글자 크기 그대로 · 전화·문자 버튼 그대로)
// 움직임 0.25초 톡 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch630.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6300000 + n).toString(16).padStart(12, '0')}`
// C2: 둘째(N이 함께 맡음) · C3: 셋째(아무도 안 맡음) · N: C1·C2 관리자 · K: C1만
// JA: C1 오늘 공고(보는 곳) · JB: C1 다른 공고 · JC: C2 공고 · JD: C3 공고
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const PEOPLE = Array.from({ length: 10 }, (_, i) => id('bbbbbbbb', i + 1))
const [P, Q, R, S, T, U, X1, X2, X3, X4] = PEOPLE
const [JA, JB, JC, JD] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
const APPS = Array.from({ length: 15 }, (_, i) => id('11111111', i + 1))
const ATT = Array.from({ length: 8 }, (_, i) => id('eeeeeeee', i + 1))
const NAMES = Object.fromEntries(PEOPLE.map((u, i) => [u, `육삼공${'가나다라마바사아자차'[i]}`]))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kstDay = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10)
const today = kstDay(Date.now())
const iso = (ms) => new Date(ms).toISOString()
const one = (s) => (s ?? "").replace(/\s+/g, " ").trim()

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  // 둘째: 회사 문의 담당 김담당 010-7777-0630 (현장 담당 번호가 없는 공고에서 대신 보임)
  for (const [co, name, code] of [[C2, '주식회사 둘째630', 'ZZZZ6301'], [C3, '셋째630', 'ZZZZ6302']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at, ...(co === C2 ? { contact_name: '김담당', contact_phone: '01077770630', company_phone: null } : {}) })
  }
  let pn = 10
  for (const [uid, name] of [[N, '두회사630'], [K, '한회사630']]) await rest('users', 'POST', { ...ua, id: uid, name, phone: `010630100${pn++}`, is_super: false })
  for (const [co, uid, role] of [[C1, N, 'admin'], [C2, N, 'owner'], [C1, K, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const userRow = {}
  for (const uid of PEOPLE) {
    userRow[uid] = { ...uw, id: uid, name: NAMES[uid], phone: `010630000${pn++}`, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], birth_date: '1999-05-05', member_type: 'worker', photo_at: null, created_at: new Date(Date.now() - 60e3).toISOString() }
    await rest('users', 'POST', userRow[uid])
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const yday = kstDay(Date.now() - 864e5)
  for (const [jid, co, cname, title] of [
    [JA, C1, c1.company_name, '출근표630 행사'],
    [JB, C1, c1.company_name, '같은회사 다른행사630'],
    [JC, C2, '주식회사 둘째630', '둘째회사 행사630'],
    [JD, C3, '셋째630', '셋째회사 행사630'],
  ]) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: cname }, title, status: 'open', start_date: jid === JA ? today : yday, end_date: today, start_time: '00:00:00', end_time: '23:30:00', headcount: 12, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
  }
  const full = {}
  for (const jid of [JA, JB, JC, JD]) full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
  // JA(보는 공고)에 P·Q·R·S·T·U 확정
  const app = (i, jid, co, uid) => rest('applications', 'POST', { id: APPS[i], company_id: co, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, held_at: null, created_at: at, job: full[jid], user: userRow[uid] })
  for (const [i, uid] of [P, Q, R, S, T, U].entries()) await app(i, JA, C1, uid)
  // P: C1 다른 공고 근무 중 (1시간 전 시작) · Q: 둘째(C2) 근무 중 (40분 전) · R: 셋째(C3, 안 맡은 회사) 근무 중
  // S: 둘째에서 20시간 전 시작 · 종료 안 누름 (옛 기록 → 안 보임) · T: 둘째에서 오늘 근무 끝(퇴근) · U: JA에 이미 출근 + 둘째에도 열린 기록 (출근한 사람은 안 보임)
  const now = Date.now()
  const rows = [
    [JB, C1, P, now - 60 * 60e3, null],
    [JC, C2, Q, now - 40 * 60e3, null],
    [JD, C3, R, now - 30 * 60e3, null],
    [JC, C2, S, now - 20 * 3600e3, null],
    [JC, C2, T, now - 3 * 3600e3, now - 3600e3],
    [JA, C1, U, now - 50 * 60e3, null],
    [JC, C2, U, now - 45 * 60e3, null],
  ]
  // 각자 근무 중인 공고에도 확정 (실제처럼)
  for (const [i, [jid, co, uid]] of [[JB, C1, P], [JC, C2, Q], [JD, C3, R], [JC, C2, S], [JC, C2, T]].entries()) await app(10 + i, jid, co, uid)
  for (const [i, [jid, co, uid, s, e]] of rows.entries()) {
    await rest('attendance', 'POST', {
      job: { title: full[jid].title },
      id: ATT[i], company_id: co, job_id: jid, user_id: uid, work_date: kstDay(s), clock_in: iso(s), clock_out: e ? iso(e) : null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
  }
  const hm = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(11, 16)
  const whenOf = (ms) => `${kstDay(ms) === today ? '' : '어제 '}${hm(ms)}~`

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, wide = false } = {}) => {
    const ctx = await b.newContext(wide ? { viewport: { width: 1280, height: 900 }, locale: 'ko-KR' } : { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(D).origin }).catch(() => {})
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = (p, name) => (SHOTS ? p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false }).catch(() => {}) : null)
  const att = (p, q = '') => p.goto(`${D}/admin/jobs/${JA}?tab=att&date=${today}${q}`, { waitUntil: 'networkidle' })
  const badgeOf = async (p, uid) => {
    const l = p.locator(`#att-${uid} [data-att-live-else]`)
    const n = await l.count()
    const t = async (sel) => (n ? ((await l.first().locator(sel).textContent().catch(() => '')) ?? '').replace(/\s+/g, ' ').trim() : '')
    return { n, kind: n ? await l.first().getAttribute('data-att-live-else') : '', name: await t('[data-live-name]'), sub: await t('[data-live-sub]'), text: n ? `${await t('[data-live-name]')} / ${await t('[data-live-sub]')}` : '' }
  }

  try {
    // ── 1. 두 회사를 맡은 관리자 N · 지금 C1 · 6명(접지 않은 목록) ──
    const n1 = await mk(N, { company: C1 })
    await att(n1)
    const bp = await badgeOf(n1, P)
    ok(`P(이 회사 다른 공고 근무 중): '‘같은회사 다른행사630’ / 이 회사 다른 공고 · 지금 근무 중 · ${whenOf(rows[0][3])}'`, bp.kind === 'same' && bp.name === '‘같은회사 다른행사630’' && bp.sub === `이 회사 다른 공고 · 지금 근무 중 · ${whenOf(rows[0][3])}`, bp.text)
    const hrefP = await n1.locator(`#att-${P} [data-att-live-else]`).getAttribute('href')
    ok('P 배지를 누르면 갈 곳: 그 공고 출퇴근 탭(그 근무 날)의 P 줄', hrefP === `/admin/jobs/${JB}?tab=att&date=${kstDay(rows[0][3])}#att-${P}`, hrefP)
    const bq = await badgeOf(n1, Q)
    ok(`Q(내 다른 회사 둘째 근무 중): '둘째630 / 다른 회사 · 지금 근무 중 · ${whenOf(rows[1][3])}' (짧은 이름 · 링크 없음)`, bq.kind === 'sib' && bq.name === '둘째630' && bq.sub === `다른 회사 · 지금 근무 중 · ${whenOf(rows[1][3])}` && (await n1.locator(`#att-${Q} a[data-att-live-else]`).count()) === 0, bq.text)
    const tq = await n1.locator(`#att-${Q} [data-att-live-else]`).getAttribute('title')
    ok('Q 배지 설명(title)에 회사 전체 이름', /주식회사 둘째630/.test(tq ?? ''), tq)
    ok('R(맡지 않은 셋째 회사): 배지 없음 · 셋째 이름 안 보임', (await badgeOf(n1, R)).n === 0 && !(await n1.content()).includes('셋째'))
    ok('S(20시간 전 시작한 옛 기록): 배지 없음', (await badgeOf(n1, S)).n === 0)
    ok('T(둘째에서 이미 퇴근): 배지 없음', (await badgeOf(n1, T)).n === 0)
    ok('U(이 공고에 이미 출근): 배지 없음', (await badgeOf(n1, U)).n === 0)
    const anim = await n1.locator(`#att-${Q} [data-att-live-else]`).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('배지 0.25초 톡', anim[0] === 'pop' && anim[1] === '0.25s', anim.join(' '))
    const geo = await n1.evaluate((ids) => ids.map((u) => {
      const el = document.querySelector(`#att-${u} [data-att-live-else]`)
      const e = el.getBoundingClientRect()
      const c = document.getElementById(`att-${u}`).getBoundingClientRect()
      const nm = el.querySelector('[data-live-name]'), sb = el.querySelector('[data-live-sub]')
      // 이름 칸이 0으로 줄어 안 보이던 문제(예전 배지) 다시 안 생기게: 짧은 이름은 다 보이고, 긴 제목도 글 몇 자는 보임
      return { inCard: e.left >= c.left - 0.5 && e.right <= c.right + 0.5, wide: e.width >= c.width * 0.8, h: Math.round(e.height), nameW: Math.round(nm.getBoundingClientRect().width), nameFull: nm.scrollWidth <= nm.clientWidth + 1, subFull: sb.scrollWidth <= sb.clientWidth + 1 }
    }), [P, Q])
    ok('360px: 줄이 카드 안 · 카드 폭 거의 전체 · 두 줄 높이(60px 이하)', geo.every((g) => g.inCard && g.wide && g.h <= 60), JSON.stringify(geo))
    ok('360px: 이름이 잘려 사라지지 않음 (둘째630 전부 · 공고 제목 80px 이상) · 둘째 줄 안 잘림', geo[1].nameFull && geo[1].nameW >= 30 && geo[0].nameW >= 80 && geo.every((g) => g.subFull), JSON.stringify(geo))
    ok('360px: 옆으로 안 밀림 (출퇴근 탭)', await noSide(n1))
    ok("상태 칸은 그대로 '출근 전/미출근'(바꾸지 않음)", /출근 전|미출근|늦음|출근 요청/.test(await n1.locator(`#att-${P}`).textContent()))
    await n1.locator(`#att-${Q}`).scrollIntoViewIfNeeded()
    await shot(n1, 'att-live-else')
    await Promise.all([n1.waitForURL(`**/admin/jobs/${JB}?tab=att**`), n1.locator(`#att-${P} [data-att-live-else]`).click()])
    ok('P 배지 누름 → 같은 회사 다른 공고 출퇴근 탭', n1.url().includes(`/admin/jobs/${JB}?tab=att`), n1.url().replace(D, ''))
    await n1.locator(`#att-${P}`).first().waitFor({ timeout: 15000 }).catch(() => {}) // 화면이 바뀌는 사이 잠깐 비어 있을 수 있어 기다림
    ok('그 공고에서 P는 근무 중 줄로 보임', (await n1.locator(`#att-${P}`).count()) === 1 && /근무 중/.test(await n1.locator(`#att-${P}`).textContent()), (await n1.locator(`#att-${P}`).count()) + ' ' + one(await n1.locator(`#att-${P}`).first().textContent().catch(() => '')).slice(0, 120))

    // 출석 체크 화면엔 이 배지 없음 (예전 busyNow 그대로)
    const n1c = await mk(N, { company: C1 })
    await att(n1c, '&view=check')
    ok('출석 체크 화면: 새 배지 없음 (예전 화면 그대로)', (await n1c.locator('[data-att-live-else]').count()) === 0)
    // 지난 날짜엔 없음
    await n1c.goto(`${D}/admin/jobs/${JB}?tab=att&date=${yday}`, { waitUntil: 'networkidle' })
    ok('오늘이 아닌 날짜: 배지 없음', (await n1c.locator('[data-att-live-else]').count()) === 0)

    // 움직임 줄이기
    const n1r = await mk(N, { company: C1, reduce: true })
    await att(n1r)
    const animR = await n1r.locator(`#att-${Q} [data-att-live-else]`).evaluate((e) => getComputedStyle(e).animationName)
    ok('움직임 줄이기: 배지 톡 없음', animR === 'none', animR)

    // ── 2. 자료 분리 ──
    const k = await mk(K, { company: C1 })
    await att(k)
    ok("K(C1만): P(같은 회사)는 보임", (await badgeOf(k, P)).kind === 'same')
    ok('K(C1만): Q 배지 없음 · 둘째630 이름 안 보임', (await badgeOf(k, Q)).n === 0 && !(await k.content()).includes('둘째630'))
    const k2 = await mk(K, { company: C2 })
    await att(k2)
    ok('K + 다른 회사 쿠키: Q 배지·둘째 이름 없음', (await badgeOf(k2, Q)).n === 0 && !(await k2.content()).includes('둘째630'))
    const a = await mk(A, { company: C1 })
    await att(a)
    // (최고 관리자는 위쪽 회사 바꾸기 목록에 모든 회사 이름이 원래 보임 → 출퇴근 줄만 확인)
    const rowsA = await a.locator('[data-att-row]').allTextContents()
    ok('최고 관리자(C1): 둘러보기 회사(둘째) 근무 배지 없음 · 줄에 그 회사 이름 없음', (await a.locator('[data-att-live-else="sib"]').count()) === 0 && !rowsA.join(' ').includes('둘째630'), `sib=${await a.locator('[data-att-live-else="sib"]').count()}`)

    // ── 3. 9명 이상 → 접힌 줄 ──
    for (const [i, uid] of [X1, X2, X3, X4].entries()) await app(6 + i, JA, C1, uid)
    const n3 = await mk(N, { company: C1 })
    await att(n3)
    ok('9명: 접힌 줄로 바뀜', (await n3.locator('[data-att-fold]').count()) >= 9)
    // ✏️ 정기 개선 2026-12-24 00:35: 접힌 줄 글이 짧아짐 ('🏃 둘째630 05:12~') → 전체 글은 title로 확인 — 예전: textContent가 '🏃 다른 회사 둘째630 근무 중 …'
    const foldQ = ((await n3.locator(`#att-${Q} [data-att-live-else-fold]`).getAttribute('title').catch(() => '')) ?? '').replace(/\s+/g, ' ').trim()
    ok(`접힌 줄 Q: '다른 회사 둘째630 근무 중 ${whenOf(rows[1][3])}' (title)`, foldQ === `다른 회사 둘째630 근무 중 ${whenOf(rows[1][3])}`, foldQ)
    const foldP = ((await n3.locator(`#att-${P} [data-att-live-else-fold]`).getAttribute('title').catch(() => '')) ?? '').replace(/\s+/g, ' ').trim()
    ok(`접힌 줄 P: '다른 공고 근무 중 ${whenOf(rows[0][3])}' (title)`, foldP === `다른 공고 근무 중 ${whenOf(rows[0][3])}`, foldP)
    ok('접힌 줄 R·S·T·U: 글 없음', (await n3.locator(`#att-${R} [data-att-live-else-fold], #att-${S} [data-att-live-else-fold], #att-${T} [data-att-live-else-fold], #att-${U} [data-att-live-else-fold]`).count()) === 0)
    const foldGeo = await n3.locator(`#att-${Q} [data-att-fold] > summary`).evaluate((e) => e.getBoundingClientRect().height)
    ok('접힌 줄 높이 그대로 (둘째 줄 한 줄 · 넘치면 …)', foldGeo < 60, String(foldGeo))
    if (!(await n3.locator(`#att-${Q} [data-att-fold]`).evaluate((e) => e.open))) await n3.locator(`#att-${Q} [data-att-fold] > summary`).click()
    await n3.waitForTimeout(450)
    const inQ = await badgeOf(n3, Q)
    ok('접힌 줄을 펼치면 같은 칸 (이름 다 보임)', inQ.n === 1 && inQ.name === '둘째630' && (await n3.locator(`#att-${Q} [data-att-live-else]`).isVisible()), inQ.text)
    ok('360px: 옆으로 안 밀림 (접힌 목록)', await noSide(n3))
    await n3.locator(`#att-${Q}`).scrollIntoViewIfNeeded()
    await shot(n3, 'att-live-else-fold')
    // 넓은 화면
    const nw = await mk(N, { company: C1, wide: true })
    await att(nw)
    ok('넓은 화면: Q 접힌 줄 글 그대로', ((await nw.locator(`#att-${Q} [data-att-live-else-fold]`).textContent().catch(() => '')) ?? '').includes('둘째630'))

    // ── 4. 근무자 공고 화면 담당자 번호 복사 ──
    const w = await mk(P)
    await w.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
    const mc = w.locator('[data-manager-contact]').first()
    const num = mc.locator('[data-copy-phone]')
    ok('담당자 줄: 번호가 누를 수 있는 칸 (role=button · 설명)', (await num.count()) === 1 && (await num.getAttribute('role')) === 'button' && /번호 복사/.test((await num.getAttribute('aria-label')) ?? ''))
    ok('전화·문자 버튼 그대로 2개', (await mc.locator('a').count()) === 2)
    const fsz = await num.evaluate((e) => [getComputedStyle(e).fontSize, getComputedStyle(e.parentElement).fontSize])
    ok('번호 글자 크기 = 둘레(이름) 글자 크기 (예전과 같음)', fsz[0] === fsz[1], fsz.join(' / '))
    const box0 = await num.evaluate((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)] })
    const url0 = w.url()
    await num.click()
    await w.waitForSelector('[data-copy-phone-toast]', { timeout: 3000 }).catch(() => {})
    ok("누르면 '✓ 번호를 복사했어요'", (await w.locator('[data-copy-phone-toast]').count()) === 1)
    const clip = await w.evaluate(() => navigator.clipboard.readText()).catch(() => '')
    ok('복사된 것: 담당자 번호 숫자만', /^01\d{8,9}$/.test(clip) && clip === (full[JA].manager_phone ?? base.manager_phone ?? '').replace(/\D/g, ''), clip ? `${clip.length}자리` : '읽기 실패')
    ok('누른 뒤 화면 그대로 (전화로 안 넘어감)', w.url() === url0)
    const box1 = await num.evaluate((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)] })
    ok('번호 칸 크기 그대로', JSON.stringify(box0) === JSON.stringify(box1), `${box0} / ${box1}`)
    ok('360px: 옆으로 안 밀림 (공고 화면)', await noSide(w))
    await mc.scrollIntoViewIfNeeded()
    await shot(w, 'job-manager-copy')
    // 회사 문의 번호로 대신 보이는 공고(현장 담당 번호 없음)
    await rest(`jobs?id=eq.${JC}`, 'PATCH', { manager_phone: null, manager_name: null })
    await w.goto(`${D}/jobs/${JC}`, { waitUntil: 'networkidle' })
    const cc = w.locator('[data-manager-contact="company"]')
    ok("회사 담당 줄: '회사 담당 김담당 010-7777-0630' 그대로 + 번호 누르면 복사", (await cc.innerText().catch(() => '')).replace(/\s+/g, ' ').startsWith('회사 담당 김담당 010-7777-0630') && (await cc.locator('[data-copy-phone]').count()) === 1 && (await cc.locator('a[href="tel:01077770630"]').count()) === 1)
    await cc.locator('[data-copy-phone]').click()
    await w.waitForSelector('[data-copy-phone-toast]', { timeout: 3000 }).catch(() => {})
    const clip2 = await w.evaluate(() => navigator.clipboard.readText()).catch(() => '')
    ok('회사 담당 번호 복사: 숫자만', clip2 === '01077770630')
    // 비회원: 번호·복사 칸 없음 (예전 그대로)
    const g = await b.newPage()
    await g.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
    ok('비회원: 담당자 번호·복사 칸 없음', (await g.locator('[data-manager-contact], [data-copy-phone]').count()) === 0)
    await g.close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const x of ATT) await rest(`attendance?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of APPS) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of [JA, JB, JC, JD]) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [N, K]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, K, ...PEOPLE]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const co of [C2, C3]) { await rest(`audit_logs?company_id=eq.${co}`, 'DELETE').catch(() => {}); await rest(`companies?id=eq.${co}`, 'DELETE').catch(() => {}) }
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
