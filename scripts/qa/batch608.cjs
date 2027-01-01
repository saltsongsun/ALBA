// 묶음 608 (정기 개선 2026-12-20 17:35 KST)
// 기능 · 근무자 '지난 근무' 날짜별 기록에 '일찍 끝남' 줄 (예정 종료보다 10분 넘게 일찍 끝난 날 · 계산은 그대로 · 보여 주기만)
//   - '일찍 끝남' + '예정 18:00 · 4시간 일찍' + 예정 시간 중 일한 만큼 막대 (4/8시간 = 50%) · 바로 아래 '이날 기록 정정 요청'
//   - 5분 일찍·아파서 먼저 귀가·귀가 조치·담당자가 고친 종료(18:00)는 없음 · 동의한 종료(15:00)·밤샘(22~06) 기준
//   - 지급 끝난 날·정정 요청을 이미 보낸 날은 줄은 보이지만 접힌 줄 '· 일찍 끝남 n일'에는 안 셈
// 디자인 · 접힌 줄에 '· 일찍 끝남 n일' (남색) · 펼치면 막대가 0.25초 차오름 · 움직임 줄이기면 바로
//   - 360px: 줄이 한 줄 · 화면 안 · 옆으로 안 밀림 · '고친 날'과 같이 있어도 접힌 줄 한 줄
// 회사별 자료 분리 점검 43: 다른 근무자 · 다른 회사 대표 · 꾸민 ?co= → 남의 기록·이름·'일찍 끝남'이 안 보임
//   대조: 본인은 보임 · ?co=다른 회사(C3)면 그 회사 공고만 · ?co=C1이면 C3 공고 없음
// (출퇴근·정산 계산, 정정 요청 보내기는 그대로 — 이 묶음은 화면 표시만 확인)
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch608.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6080000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const P1 = id('bbbbbbbb', 1), P2 = id('bbbbbbbb', 2)
const PS = [P1, P2]
const NAME = { [P1]: '일찍끝608', [P2]: '제때끝608' }
const [JA, JB, JC, JD, JE, JF, JX] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('cccccccc', n))
const TITLE = { [JA]: '일찍 끝남608', [JB]: '조금 일찍608', [JC]: '먼저 귀가608', [JD]: '지급 요청608', [JE]: '밤샘 근무608', [JF]: '시간 바꿈608', [JX]: '남의 회사608' }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const wd = (d) => '일월화수목금토'[new Date(`${d}T12:00:00+09:00`).getUTCDay()]
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)

;(async () => {
  for (;;) { const m = kmin(); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  // 정정 요청할 수 있는 날 = 어제·그제 (오늘은 '내 근무'에서)
  const D1 = kday(-1), D2 = kday(-2)
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], jobs = []

  // ── 준비: C1 관리자 N · 다른 회사 대표 O (C3) · 근무자 P1 (C1·C3 둘 다 일함) · 다른 근무자 P2 (C1) ──
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사608', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자608', phone: '01060800001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표608', phone: '01060800002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of PS.entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `010608001${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300 }
  const coName = { [C1]: c1.company_name, [C3]: '남의회사608' }
  const coOf = { [JA]: C1, [JB]: C1, [JC]: C1, [JD]: C1, [JE]: C1, [JF]: C1, [JX]: C3 }
  for (const jid of [JA, JB, JC, JD, JE, JF, JX]) {
    const night = jid === JE
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: coOf[jid], company: { company_name: coName[coOf[jid]] }, title: TITLE[jid], created_by: coOf[jid] === C3 ? O : N, status: 'closed', start_date: D2, end_date: night ? D2 : D1, start_time: night ? '22:00:00' : '10:00:00', end_time: night ? '06:00:00' : '18:00:00' })
    jobs.push(jid)
  }
  const fullJob = {}
  for (const j of jobs) fullJob[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0
  for (const [uid, job] of [...jobs.map((j) => [P1, j]), [P2, JA]]) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: coOf[job], job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: fullJob[job], user: { id: uid, name: NAME[uid], phone: '0106080000', photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } }) // 가짜 DB는 join 대신 이 줄을 씀
    apps.push(aid)
  }
  // 출퇴근 기록 (u 사람 · j 공고 · d 날 · i 출근 · o 퇴근 (od 퇴근 날) · adj 고친 퇴근 · paid · note · se 동의한 종료)
  const rows = [
    { u: P1, j: JA, d: D2, i: '10:00', o: '14:00' }, // 4시간 일찍 · 50%
    { u: P1, j: JA, d: D1, i: '10:00', o: '17:00' }, // 1시간 일찍 · 88%
    { u: P1, j: JB, d: D2, i: '10:00', o: '17:30' }, // 30분 · 94%
    { u: P1, j: JB, d: D1, i: '10:00', o: '17:55' }, // 5분 → 없음
    { u: P1, j: JC, d: D2, i: '10:00', o: '13:00', note: '아파서 먼저 귀가 · 본인' }, // 먼저 귀가 → 없음
    { u: P1, j: JC, d: D1, i: '10:00', o: '12:00', note: '귀가 조치(무단 이탈)' }, // 귀가 조치 → 없음
    { u: P1, j: JD, d: D2, i: '10:00', o: '12:00', paid: true }, // 지급 끝남 → 줄은 보임 · 안 셈
    { u: P1, j: JD, d: D1, i: '10:00', o: '14:00' }, // 정정 요청 보냄 → 줄은 보임 · 안 셈
    { u: P1, j: JE, d: D2, i: '22:00', od: D1, o: '04:00' }, // 밤샘 22~06 → 2시간 · 75%
    { u: P1, j: JF, d: D2, i: '10:00', o: '14:00', se: '15:00:00' }, // 동의한 종료 15:00 → 1시간 · 80%
    { u: P1, j: JF, d: D1, i: '10:00', o: '12:00', adj: '18:00' }, // 담당자가 18:00로 고침 → 없음 · '고친 날 1'
    { u: P1, j: JX, d: D2, i: '10:00', o: '14:00' }, // 남의 회사 (C3) · 4시간
    { u: P2, j: JA, d: D2, i: '10:00', o: '18:00' }, // 다른 근무자 · 제때
  ]
  let tn = 0
  for (const r of rows) {
    await rest('attendance', 'POST', {
      id: id('dddddddd', ++tn), company_id: coOf[r.j], job_id: r.j, user_id: r.u, work_date: r.d, clock_in: kst(r.d, r.i), clock_out: kst(r.od ?? r.d, r.o), adj_in: null, adj_out: r.adj ? kst(r.d, r.adj) : null, break_override: null, extra_pay: 0, deduction: 0, note: r.note ?? null, source: 'app',
      confirmed: true, paid: !!r.paid, paid_at: r.paid ? at : null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: r.se ?? null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: fullJob[r.j],
    })
  }
  // 근무자가 이미 보낸 정정 요청 (JD 어제 · 담당자 답 전) — 근무자 앱이 보내는 글과 같은 모양
  await rest('messages', 'POST', { thread_user_id: P1, sender_id: P1, from_admin: false, company_id: C1, job_id: JD, body: ['✏️ 기록 정정 요청', `${TITLE[JD]} · ${md(D1)}(${wd(D1)}) 근무`, '기록 10:00~14:00 → 실제 종료 18:00', '사유: 끝까지 일했어요'].join('\n'), read_at: null, created_at: kst(D1, '14:10') })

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
  const H = (q = '') => `${D}/me/history${q}`
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
  const card = (p, jid) => p.locator(`[data-history-job="${jid}"]`)
  const sumText = async (p, jid) => one(await card(p, jid).locator('[data-history-days] > summary').innerText().catch(() => ''))
  const day = (p, jid, d) => card(p, jid).locator(`[data-history-day="${d}"]`)
  const shortOf = async (p, jid, d) => {
    const loc = day(p, jid, d).locator('[data-history-short]')
    if (!(await loc.count())) return null
    return loc.evaluate((e) => ({
      v: e.getAttribute('data-history-short'),
      text: [e.firstElementChild?.textContent, e.querySelector('[data-history-short-text]')?.textContent].map((t) => (t ?? '').replace(/\s+/g, ' ').trim()).join(' '),
      bar: e.querySelector('[data-history-short-bar]')?.getAttribute('data-history-short-bar') ?? null,
    }))
  }
  const leak = async (p) => ({
    short: await p.locator('[data-history-short]').count(),
    count: await p.locator('[data-history-short-count]').count(),
    body: one(await p.locator('body').innerText().catch(() => '')),
  })
  const mine = /조금 일찍608|먼저 귀가608|지급 요청608|밤샘 근무608|시간 바꿈608|남의 회사608/

  try {
    // ── 1. 회사별 자료 분리 점검 43 ──
    const q = await mk(P2)
    await q.goto(H(), { waitUntil: 'networkidle' }).catch(() => {})
    const l1 = await leak(q)
    ok("다른 근무자: 남의 공고·'일찍 끝남' 줄·접힌 줄 수 없음", l1.short + l1.count === 0 && !mine.test(l1.body), JSON.stringify({ ...l1, body: undefined }))
    ok('대조: 다른 근무자는 자기 기록(같은 공고 JA · 제때 끝남)만 봄', (await card(q, JA).count()) === 1 && (await card(q, JB).count()) === 0 && (await sumText(q, JA)) === '날짜별 기록 1일')
    await q.goto(H(`?co=${C3}`), { waitUntil: 'networkidle' }).catch(() => {})
    const l2 = await leak(q)
    ok('다른 근무자가 ?co=남의 회사(C3)를 꾸밈: 무시 · C3 공고·이름·줄 없음', l2.short + l2.count === 0 && !mine.test(l2.body) && !l2.body.includes('남의회사608') && (await card(q, JA).count()) === 1, JSON.stringify({ ...l2, body: undefined }))
    await q.context().close()
    const x = await mk(O, { company: C3 })
    await x.goto(H(), { waitUntil: 'networkidle' }).catch(() => {})
    const l3 = await leak(x)
    ok("C3 대표(자기 회사에서 P1이 일함)도 /me/history에는 남의 근무 기록·'일찍 끝남' 없음", l3.short + l3.count === 0 && !mine.test(l3.body) && !l3.body.includes(TITLE[JA]), JSON.stringify({ ...l3, body: undefined }))
    await x.context().close()

    // ── 2. 본인 화면 ──
    const p = await mk(P1)
    await p.goto(H(), { waitUntil: 'networkidle' })
    await card(p, JA).waitFor({ timeout: 15000 }).catch(() => {})
    ok('대조: 본인은 공고 7개 모두 봄', (await p.locator('[data-history-job]').count()) === 7, String(await p.locator('[data-history-job]').count()))
    // 접힌 줄
    ok("접힌 줄 (JA): '날짜별 기록 2일 · 일찍 끝남 2일'", (await sumText(p, JA)) === '날짜별 기록 2일 · 일찍 끝남 2일', await sumText(p, JA))
    ok("접힌 줄 (JB): '· 일찍 끝남 1일' (5분 일찍은 안 셈)", (await sumText(p, JB)) === '날짜별 기록 2일 · 일찍 끝남 1일', await sumText(p, JB))
    // ✏️ 정기 개선 2027-01-01 09:35: 접힌 줄에 '· 귀가 조치 n'이 새로 붙음 (예전: === '날짜별 기록 2일') — 일찍 끝남은 여전히 안 셈
    ok('접힌 줄 (JC 먼저 귀가·귀가 조치): 일찍 끝남 없음', (await sumText(p, JC)) === '날짜별 기록 2일 · 귀가 조치 1' && (await card(p, JC).locator('[data-history-short-count]').count()) === 0, await sumText(p, JC))
    ok('접힌 줄 (JD 지급 끝남·요청 보냄): 안 셈', (await sumText(p, JD)) === '날짜별 기록 2일' && (await card(p, JD).locator('[data-history-short-count]').count()) === 0, await sumText(p, JD))
    ok("접힌 줄 (JE 밤샘): '· 일찍 끝남 1일'", (await sumText(p, JE)) === '날짜별 기록 1일 · 일찍 끝남 1일', await sumText(p, JE))
    ok("접힌 줄 (JF): '· 고친 날 1 · 일찍 끝남 1일'", (await sumText(p, JF)) === '날짜별 기록 2일 · 고친 날 1 · 일찍 끝남 1일', await sumText(p, JF))
    const sumColor = await card(p, JA).locator('[data-history-short-count]').evaluate((e) => getComputedStyle(e).color).catch(() => '')
    ok('접힌 줄 수는 남색 (고친 날 주황·먼 곳 빨강과 구별)', /rgb|oklch|lab/.test(sumColor) && sumColor !== (await card(p, JF).locator('[data-history-fixed-count]').evaluate((e) => getComputedStyle(e).color).catch(() => '')), sumColor)
    // 접혀 있으면 줄이 안 보임
    ok('접혀 있으면 줄이 안 보임', !(await day(p, JA, D2).locator('[data-history-short]').isVisible().catch(() => false)))
    // 펼치기 (JA)
    await card(p, JA).locator('[data-history-days] > summary').click()
    const s1 = day(p, JA, D2).locator('[data-history-short]')
    await s1.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
    const fillAnim = await anim(day(p, JA, D2).locator('[data-history-short-fill]'))
    ok("펼치면 막대가 차오름 (grow 0.25s)", fillAnim === 'grow 0.25s', fillAnim)
    await p.waitForTimeout(400) // 막대가 다 찬 뒤에 폭을 잼
    const a1 = await shortOf(p, JA, D2)
    ok("그제 10~14시 (예정 10~18): '일찍 끝남 예정 18:00 · 4시간 일찍' · 막대 50%", a1?.v === '240' && a1.text === '일찍 끝남 예정 18:00 · 4시간 일찍' && a1.bar === '50', JSON.stringify(a1))
    const a2 = await shortOf(p, JA, D1)
    ok("어제 17:00 끝: '예정 18:00 · 1시간 일찍' · 막대 88%", a2?.v === '60' && a2.text === '일찍 끝남 예정 18:00 · 1시간 일찍' && a2.bar === '88', JSON.stringify(a2))
    const geo = await s1.evaluate((e) => {
      const r = e.getBoundingClientRect()
      const t = e.querySelector('[data-history-short-text]').getBoundingClientRect()
      const bar = e.querySelector('[data-history-short-bar]')
      const b = bar.getBoundingClientRect()
      const f = e.querySelector('[data-history-short-fill]').getBoundingClientRect()
      return { l: r.left, r: r.right, h: r.height, th: t.height, bw: Math.round(b.width), fw: Math.round((f.width / b.width) * 100), hidden: bar.getAttribute('aria-hidden') }
    }).catch(() => ({}))
    ok('360px: 줄이 화면 안 · 한 줄 · 막대 폭 32px 이상 · 화면에서도 약 절반 (aria-hidden)', geo.l >= 0 && geo.r <= 360 && geo.h > 0 && geo.h <= 22 && geo.th <= 18 && geo.bw >= 32 && geo.fw >= 45 && geo.fw <= 55 && geo.hidden === 'true' && (await noSide(p)), JSON.stringify(geo))
    // 줄 바로 아래 '이날 기록 정정 요청'
    const order = await day(p, JA, D2).evaluate((li) => {
      const s = li.querySelector('[data-history-short]'), f = li.querySelector('[data-fix-open]')
      return { has: !!f, text: (f?.textContent ?? '').trim(), after: !!(s && f && s.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING) }
    }).catch(() => ({}))
    ok("줄 바로 아래에 '이날 기록 정정 요청' (그대로)", order.has && order.after && order.text === '이날 기록 정정 요청', JSON.stringify(order))
    if (SHOTS) {
      await card(p, JA).scrollIntoViewIfNeeded().catch(() => {})
      await p.waitForTimeout(400)
      await card(p, JA).screenshot({ path: `${SHOTS}/608-history-ja.png` }).catch(() => {})
    }
    // 나머지 공고 펼침
    for (const jid of [JB, JC, JD, JE, JF]) await card(p, jid).locator('[data-history-days] > summary').click().catch(() => {})
    await p.waitForTimeout(400)
    const b1 = await shortOf(p, JB, D2)
    ok("30분 일찍: '예정 18:00 · 30분 일찍' · 막대 94%", b1?.v === '30' && b1.text === '일찍 끝남 예정 18:00 · 30분 일찍' && b1.bar === '94', JSON.stringify(b1))
    ok('5분 일찍(17:55): 줄 없음', (await shortOf(p, JB, D1)) === null)
    ok('아파서 먼저 귀가(13:00): 줄 없음', (await shortOf(p, JC, D2)) === null)
    ok('귀가 조치(12:00): 줄 없음', (await shortOf(p, JC, D1)) === null)
    const d1 = await shortOf(p, JD, D2)
    ok("지급 끝난 날: 줄은 보임 '6시간 일찍' · 정정 요청 링크 없음", d1?.v === '360' && d1.text === '일찍 끝남 예정 18:00 · 6시간 일찍' && (await day(p, JD, D2).locator('[data-fix-open]').count()) === 0, JSON.stringify(d1))
    const d2 = await shortOf(p, JD, D1)
    ok("정정 요청 보낸 날: 줄은 보임 '4시간 일찍' · 링크는 '다시 요청하기'", d2?.v === '240' && one(await day(p, JD, D1).locator('[data-fix-open]').innerText().catch(() => '')) === '다시 요청하기', JSON.stringify(d2))
    const e1 = await shortOf(p, JE, D2)
    ok("밤샘 22~06시를 04:00에 끝냄: '예정 06:00 · 2시간 일찍' · 막대 75%", e1?.v === '120' && e1.text === '일찍 끝남 예정 06:00 · 2시간 일찍' && e1.bar === '75', JSON.stringify(e1))
    const f1 = await shortOf(p, JF, D2)
    ok("동의한 종료 15:00 · 14:00 끝: '예정 15:00 · 1시간 일찍' · 막대 80%", f1?.v === '60' && f1.text === '일찍 끝남 예정 15:00 · 1시간 일찍' && f1.bar === '80', JSON.stringify(f1))
    ok("담당자가 종료를 18:00로 고친 날: 줄 없음 · '담당자가 고침' 줄은 그대로", (await shortOf(p, JF, D1)) === null && /종료 12:00 → 18:00/.test(one(await day(p, JF, D1).locator('[data-history-fixed]').innerText().catch(() => ''))))
    const sumH = await card(p, JF).locator('[data-history-days] > summary').evaluate((e) => {
      const r = document.createRange(); r.selectNodeContents(e)
      return new Set([...r.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size
    }).catch(() => 0)
    ok("360px: '고친 날 1 · 일찍 끝남 1일'이 같이 있어도 접힌 줄은 한 줄", sumH === 1, String(sumH))
    const allRows = await p.locator('[data-history-short]').evaluateAll((es) => es.map((e) => { const r = e.getBoundingClientRect(); return { r: Math.round(r.right), h: Math.round(r.height) } }))
    ok('360px: 보이는 줄 모두 한 줄 · 화면 안 · 옆으로 안 밀림', allRows.length >= 7 && allRows.every((r) => r.r <= 360 && r.h <= 22) && (await noSide(p)), JSON.stringify(allRows))
    if (SHOTS) {
      await card(p, JD).scrollIntoViewIfNeeded().catch(() => {})
      await p.waitForTimeout(300)
      await card(p, JD).screenshot({ path: `${SHOTS}/608-history-jd.png` }).catch(() => {})
      await card(p, JF).screenshot({ path: `${SHOTS}/608-history-jf.png` }).catch(() => {})
      await card(p, JE).screenshot({ path: `${SHOTS}/608-history-je.png` }).catch(() => {})
    }

    // ── 3. 회사별로 골라 보기 ──
    await p.goto(H(`?co=${C3}`), { waitUntil: 'networkidle' })
    await card(p, JX).waitFor({ timeout: 15000 }).catch(() => {})
    ok("?co=C3: C3 공고만 · '· 일찍 끝남 1일'", (await p.locator('[data-history-job]').count()) === 1 && (await sumText(p, JX)) === '날짜별 기록 1일 · 일찍 끝남 1일', `${await p.locator('[data-history-job]').count()} ${await sumText(p, JX)}`)
    await p.goto(H(`?co=${C1}`), { waitUntil: 'networkidle' })
    await card(p, JA).waitFor({ timeout: 15000 }).catch(() => {})
    ok('?co=C1: C3 공고 없음 · C1 공고 6개', (await card(p, JX).count()) === 0 && (await p.locator('[data-history-job]').count()) === 6)
    await p.goto(H(`?co=${id('99999999', 77)}`), { waitUntil: 'networkidle' })
    await card(p, JA).waitFor({ timeout: 15000 }).catch(() => {})
    ok('?co=내 회사가 아닌 아이디(꾸밈): 무시하고 전체 7개', (await p.locator('[data-history-job]').count()) === 7)
    await p.context().close()

    // ── 4. 움직임 줄이기 ──
    const r = await mk(P1, { reducedMotion: 'reduce' })
    await r.goto(H(), { waitUntil: 'networkidle' })
    await card(r, JA).waitFor({ timeout: 15000 }).catch(() => {})
    await card(r, JA).locator('[data-history-days] > summary').click()
    const rs = day(r, JA, D2).locator('[data-history-short]')
    await rs.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
    ok('움직임 줄이기: 줄 보임 · 막대 차오름 없음', (await rs.isVisible().catch(() => false)) && (await anim(day(r, JA, D2).locator('[data-history-short-fill]'))).startsWith('none'), await anim(day(r, JA, D2).locator('[data-history-short-fill]')))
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
    await rest(`audit_logs?company_id=eq.${C3}`, 'DELETE').catch(() => {}); await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch608: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
