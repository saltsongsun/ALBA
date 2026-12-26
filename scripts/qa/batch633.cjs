// 묶음 633 (정기 개선 2026-12-24 08:35 UTC · 12/24 17:35 KST)
// 기능 · 관리자 홈 '오늘 진행 행사' 미출근 전화 칩: 연락이 없는데 지금 다른 곳에서 근무 중이면 칩에 짧게
//   이 회사 다른 공고 → '· 다른 공고 근무 중' · 내가 소속된 다른 회사 → '· 둘째633 근무 중' (짧은 이름 · title에 시작 시각)
//   맡지 않은 회사 · 늦어요 연락이 있는 사람(예전 '도착' 글 그대로) · 다른 곳 기록이 없는 사람은 안 보임 · 전화 링크 그대로
// 자료 분리(점검 49): 이 회사만 맡은 관리자(다른 회사 쿠키를 넣어도) · 최고 관리자(둘러보는 회사)에겐 다른 회사 표시 없음
// 디자인: 카드 '출석 체크' 버튼에서 '· 근무 중 n명'을 뺌 (바로 위 '근무 중 n명'과 같은 숫자 두 번 안 보이게) · 숫자는 카드에 한 번
// 움직임 0.25초 톡 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림 · 칩이 줄 밖으로 안 나감
// node scripts/qa/batch633.cjs <default 앱> <default 가짜> <shots>
// (도움 줄 4개는 다른 묶음과 같음)
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6330000 + n).toString(16).padStart(12, '0')}`
// C2: 둘째(N이 함께 맡음) · C3: 셋째(O만 맡음) · N: C1·C2 관리자 · K: C1만 · O: C3 대표
// JA: C1 오늘 행사(P·Q·R 미출근) · JE: C1 오늘 행사(L 늦어요 · V 미출근) · JB: C1 다른 공고(P·L 근무 중) · JC: C2 공고(Q 근무 중) · JD: C3 공고(R 근무 중)
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const [N, K, O] = [1, 2, 3].map((n) => id('aaaaaaaa', n))
const PEOPLE = Array.from({ length: 5 }, (_, i) => id('bbbbbbbb', i + 1))
const [P, Q, R, L, V] = PEOPLE
const [JA, JB, JC, JD, JE] = [1, 2, 3, 4, 5].map((n) => id('cccccccc', n))
const APPS = Array.from({ length: 12 }, (_, i) => id('11111111', i + 1))
const ATT = Array.from({ length: 5 }, (_, i) => id('eeeeeeee', i + 1))
const MSG = 6330001
const NAMES = Object.fromEntries(PEOPLE.map((u, i) => [u, `육삼삼${'가나다라마'[i]}`]))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kstDay = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10)
const hm = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(11, 16)
const today = kstDay(Date.now())
const iso = (ms) => new Date(ms).toISOString()
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  for (const [co, name, code] of [[C2, '주식회사 둘째633', 'ZZZZ6331'], [C3, '셋째633', 'ZZZZ6332']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  let pn = 10
  for (const [uid, name] of [[N, '두회사633'], [K, '한회사633'], [O, '셋째대표633']]) await rest('users', 'POST', { ...ua, id: uid, name, phone: `010633100${pn++}`, is_super: false })
  for (const [co, uid, role] of [[C1, N, 'admin'], [C2, N, 'owner'], [C1, K, 'admin'], [C3, O, 'owner']]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const userRow = {}
  for (const uid of PEOPLE) {
    userRow[uid] = { ...uw, id: uid, name: NAMES[uid], phone: `010633000${pn++}`, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], birth_date: '1999-05-05', member_type: 'worker', photo_at: null, created_at: new Date(Date.now() - 60e3).toISOString() }
    await rest('users', 'POST', userRow[uid])
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const yday = kstDay(Date.now() - 864e5)
  for (const [jid, co, cname, title, start] of [
    [JA, C1, c1.company_name, '미출근633 행사', today],
    [JB, C1, c1.company_name, '같은회사 다른행사633', yday],
    [JC, C2, '주식회사 둘째633', '둘째회사 행사633', yday],
    [JD, C3, '셋째633', '셋째회사 행사633', yday],
    [JE, C1, c1.company_name, '두번째633 행사', today],
  ]) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: cname }, title, event_name: null, conditions: [], status: 'open', start_date: start, end_date: today, start_time: '00:00:00', end_time: '23:59:00', headcount: 12, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
  }
  const full = {}
  for (const jid of [JA, JB, JC, JD, JE]) full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
  const app = (i, jid, co, uid) => rest('applications', 'POST', { id: APPS[i], company_id: co, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, held_at: null, created_at: at, job: full[jid], user: userRow[uid] })
  // JA: P·Q·R 확정 (셋 다 출근 기록 없음) · JE: L·V 확정
  for (const [i, [jid, co, uid]] of [[JA, C1, P], [JA, C1, Q], [JA, C1, R], [JE, C1, L], [JE, C1, V], [JB, C1, P], [JB, C1, L], [JC, C2, Q], [JD, C3, R]].entries()) await app(i, jid, co, uid)
  // 지금 근무 중: P(C1 다른 공고 · 1시간 전) · Q(둘째 · 40분 전) · R(셋째 · 맡지 않은 회사) · L(C1 다른 공고 · 그런데 JE엔 '늦어요'를 보냄)
  const now = Date.now()
  const rows = [
    [JB, C1, P, now - 60 * 60e3],
    [JC, C2, Q, now - 40 * 60e3],
    [JD, C3, R, now - 30 * 60e3],
    [JB, C1, L, now - 50 * 60e3],
  ]
  for (const [i, [jid, co, uid, s]] of rows.entries()) {
    await rest('attendance', 'POST', {
      job: { title: full[jid].title },
      id: ATT[i], company_id: co, job_id: jid, user_id: uid, work_date: kstDay(s), clock_in: iso(s), clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
  }
  const eta = hm(now + 20 * 60e3)
  await rest('messages', 'POST', { id: MSG, thread_user_id: L, sender_id: L, from_admin: false, company_id: C1, job_id: JE, body: `🕒 지각 알림\n두번째633 행사 · 약 20분 늦어요 (도착 예정 ${eta})`, created_at: new Date(now - 120e3).toISOString(), read_at: null })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, wide = false } = {}) => {
    const ctx = await b.newContext(wide ? { viewport: { width: 1280, height: 900 }, locale: 'ko-KR' } : { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = (p, name, sel) => (SHOTS ? (sel ? p.locator(sel).first().screenshot({ path: `${SHOTS}/${name}.png` }) : p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false })).catch(() => {}) : null)
  const home = async (p) => { await p.goto(`${D}/admin`, { waitUntil: 'networkidle' }); await p.locator(`#today-${JA}`).waitFor({ timeout: 15000 }).catch(() => {}) }
  const chip = (p, job, uid) => p.locator(`#today-${job} [data-absent-call] a`).filter({ hasText: NAMES[uid] })
  const chipOf = async (p, job, uid) => {
    const c = chip(p, job, uid)
    const n = await c.count()
    if (!n) return { n }
    return {
      n,
      live: await c.first().getAttribute('data-absent-live'),
      told: await c.first().getAttribute('data-absent-told'),
      text: one(await c.first().innerText().catch(() => '')),
      aria: await c.first().getAttribute('aria-label'),
      title: await c.first().getAttribute('title'),
      tel: ((await c.first().getAttribute('href')) ?? '').startsWith('tel:'),
    }
  }

  try {
    // ── 1. 두 회사를 맡은 관리자 N · 지금 C1 ──
    const n1 = await mk(N, { company: C1 })
    await home(n1)
    ok('오늘 진행 행사 카드: 미출근633 행사 · 미출근 칩 줄 있음', (await n1.locator(`#today-${JA} [data-absent-call]`).count()) === 1)
    const cp = await chipOf(n1, JA, P)
    ok(`P(이 회사 다른 공고 근무 중): '${NAMES[P]} · 다른 공고 근무 중'`, cp.n === 1 && cp.live === 'same' && cp.text === `${NAMES[P]} · 다른 공고 근무 중`, cp.text)
    ok("P 칩 읽어 주는 글: '… 에게 전화 · 지금 ‘같은회사 다른행사633’에서 근무 중'", cp.aria === `${NAMES[P]}에게 전화 · 지금 ‘같은회사 다른행사633’에서 근무 중`, cp.aria)
    ok(`P 칩 설명(title): '지금 ‘같은회사 다른행사633’에서 근무 중 · ${hm(rows[0][3])}부터'`, cp.title === `지금 ‘같은회사 다른행사633’에서 근무 중 · ${hm(rows[0][3])}부터`, cp.title)
    ok('P 칩은 그대로 전화 링크', cp.tel)
    const cq = await chipOf(n1, JA, Q)
    ok(`Q(내 다른 회사 둘째 근무 중): '${NAMES[Q]} · 둘째633 근무 중' (짧은 이름)`, cq.n === 1 && cq.live === 'sib' && cq.text === `${NAMES[Q]} · 둘째633 근무 중`, cq.text)
    ok(`Q 칩 설명(title): '지금 둘째633에서 근무 중 · ${hm(rows[1][3])}부터'`, cq.title === `지금 둘째633에서 근무 중 · ${hm(rows[1][3])}부터`, cq.title)
    const cr = await chipOf(n1, JA, R)
    ok('R(맡지 않은 셋째 회사에서 근무 중): 칩은 그대로 이름만 · 표시 없음 · 셋째 이름 안 보임', cr.n === 1 && cr.live === null && cr.text === NAMES[R] && !(await n1.content()).includes('셋째633'), cr.text)
    // JE: L은 늦어요를 보냄 → 예전 '도착' 글 그대로 (다른 곳 근무 중이어도 안 덧붙임) · V는 다른 곳 기록 없음
    const cl = await chipOf(n1, JE, L)
    ok(`L(늦어요 알림 + 다른 공고 근무 중): '${NAMES[L]} · ${eta} 도착' 그대로 · 근무 중 표시 없음`, cl.n === 1 && cl.told === 'late' && cl.live === null && cl.text === `${NAMES[L]} · ${eta} 도착`, cl.text)
    const cv = await chipOf(n1, JE, V)
    ok('V(다른 곳 기록 없음): 이름만 (예전 그대로)', cv.n === 1 && cv.live === null && cv.told === null && cv.text === NAMES[V], cv.text)
    // 모양: 칩이 줄 밖으로 안 나감 · 회사 이름과 '근무 중'이 잘리지 않음 · 0.25초 톡
    const geo = await n1.locator(`#today-${JA}`).evaluate((card) => {
      const c = card.getBoundingClientRect()
      const chips = [...card.querySelectorAll('[data-absent-call] a')].map((a) => a.getBoundingClientRect())
      const lt = card.querySelector('[data-absent-live="sib"] [data-absent-live-text]')
      const nm = lt?.querySelector('span')
      // 한 줄 = 이름만 있는 칩(R)과 같은 높이 (글이 두 줄로 꺾이지 않음)
      const hs = chips.map((r) => Math.round(r.height))
      return { inCard: chips.every((r) => r.left >= c.left - 0.5 && r.right <= c.right + 0.5), nameFull: !!nm && nm.scrollWidth <= nm.clientWidth + 1, oneLine: hs.every((h) => h === hs[hs.length - 1]), hs }
    })
    ok('360px: 칩이 카드 안 · 한 줄 · 둘째633 이름이 잘리지 않음', geo.inCard && geo.oneLine && geo.nameFull, JSON.stringify(geo))
    const anim = await n1.locator(`#today-${JA} [data-absent-live="sib"] [data-absent-live-text]`).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok("'근무 중' 글 0.25초 톡", anim[0] === 'pop' && anim[1] === '0.25s', anim.join(' '))
    ok('360px: 옆으로 안 밀림 (관리자 홈)', await noSide(n1))
    await n1.locator(`#today-${JA}`).scrollIntoViewIfNeeded()
    await n1.waitForTimeout(400)
    await shot(n1, '633-1-absent-live', `#today-${JA}`)
    await shot(n1, '633-1b-home')

    // ── 2. 디자인: 카드 '출석 체크' 버튼에서 같은 숫자 빼기 ──
    const cb = n1.locator(`#today-${JB}`)
    const btn = one(await cb.locator('[data-job-actions=live]').innerText().catch(() => ''))
    ok("JB(근무 중 2명) 카드 버튼: '출석 체크'만", btn === '출석 체크', btn)
    const cardText = one(await cb.innerText().catch(() => ''))
    ok("JB 카드: '근무 중 2명'은 카드에 한 번만 (예전엔 버튼에도 한 번 더)", cardText.split('근무 중 2명').length === 2, cardText.slice(0, 160))
    // 사진: 카드를 화면 위쪽으로 올려 아래 메뉴에 버튼이 가리지 않게
    await cb.evaluate((e) => { e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -72) })
    await n1.waitForTimeout(350)
    await shot(n1, '633-2-live-card', `#today-${JB}`)

    // ── 3. 움직임 줄이기 ──
    const nr = await mk(N, { company: C1, reduce: true })
    await home(nr)
    const animR = await nr.locator(`#today-${JA} [data-absent-live="sib"] [data-absent-live-text]`).evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    ok("움직임 줄이기: '근무 중' 글 톡 없음", animR === 'none', animR)

    // ── 4. 자료 분리 (점검 49) ──
    const k = await mk(K, { company: C1 })
    await home(k)
    const kp = await chipOf(k, JA, P)
    ok('K(C1만): P(같은 회사 다른 공고)는 보임', kp.live === 'same', kp.text)
    const kq = await chipOf(k, JA, Q)
    ok('K(C1만): Q 칩 이름만 · 둘째633 이름 안 보임', kq.n === 1 && kq.live === null && kq.text === NAMES[Q] && !(await k.content()).includes('둘째633'), kq.text)
    const k2 = await mk(K, { company: C2 })
    await home(k2)
    ok('K + 다른 회사(둘째) 쿠키: Q 칩 표시 없음 · 둘째633 이름 없음', (await k2.locator('[data-absent-live="sib"]').count()) === 0 && !(await k2.content()).includes('둘째633'))
    const a = await mk(A, { company: C1 })
    await home(a)
    // (최고 관리자는 위쪽 회사 바꾸기 목록에 모든 회사 이름이 원래 보임 → 칩만 확인)
    const chipsA = (await a.locator('[data-absent-call]').allInnerTexts()).join(' ')
    ok('최고 관리자(C1 둘러보기): 다른 회사 근무 표시 없음 · 칩에 둘째 이름 없음', (await a.locator('[data-absent-live="sib"]').count()) === 0 && !chipsA.includes('둘째633'), `sib=${await a.locator('[data-absent-live="sib"]').count()}`)
    const o = await mk(O, { company: C3 })
    await o.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const oc = await o.content()
    ok('셋째 대표 O: 우리(C1) 행사·근무자 이름이 안 보임 · 근무 중 표시 없음', !PEOPLE.some((u) => oc.includes(NAMES[u])) && !oc.includes('미출근633') && (await o.locator('[data-absent-live]').count()) === 0)
    const o2 = await mk(O, { company: C1 })
    await o2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const oc2 = await o2.content()
    ok('셋째 대표 O + C1 쿠키 위조: 그래도 C1 칩·이름 안 보임', !PEOPLE.some((u) => oc2.includes(NAMES[u])) && (await o2.locator(`#today-${JA}`).count()) === 0)

    // ── 5. 넓은 화면도 같은 글 ──
    const nw = await mk(N, { company: C1, wide: true })
    await home(nw)
    const wq = await chipOf(nw, JA, Q)
    ok('넓은 화면: Q 칩 같은 글', wq.text === `${NAMES[Q]} · 둘째633 근무 중`, wq.text)

    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
    await b.close()
  } catch (e) {
    fails++
    console.log('FAIL  예외', e && e.message)
    await b.close().catch(() => {})
  } finally {
    // ── 정리 ──
    await rest(`messages?id=eq.${MSG}`, 'DELETE').catch(() => {})
    for (const x of ATT) await rest(`attendance?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of APPS) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of [JA, JB, JC, JD, JE]) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [N, K, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, K, O, ...PEOPLE]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const co of [C2, C3]) await rest(`audit_logs?company_id=eq.${co}`, 'DELETE').catch(() => {})
    for (const co of [C2, C3]) await rest(`companies?id=eq.${co}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
