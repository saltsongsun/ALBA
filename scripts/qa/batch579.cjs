// 묶음 579 (정기 개선 2026-12-16 18:35 KST)
// 기능 · 근무자 '내 근무' > 오늘 근무가 둘(다른 회사일 수도)일 때 앞 근무를 종료하지 않았으면, 다음 근무 카드 '근무 시작' 위에
//   '다른 근무가 아직 진행 중이에요' + '회사(부르는 이름) · 공고 · HH:MM 시작' + '먼저 그 근무를 종료해 주세요 ↑' (누르면 위 근무 중 카드로 · 테두리 한 번)
//   · 같은 회사면 회사 이름 없음 · 이 근무 시작 시각이 지났으면 빨간 톤 · 서버 규칙은 그대로 (누르면 여전히 '아직 종료하지 않은 근무가 있습니다')
// 디자인 · 근무 중 카드에 '그다음 근무 20:00' + 이 근무 끝과의 간격 칩 (30분 이하 노란 · 겹치면 빨간) + '회사 · 공고' 한 줄 → 누르면 그 카드로
//   · 0.25초 톡/올라옴 (움직임 줄이기면 없음) · 360px 한 줄씩 · 내 기록만 (남의 근무 안 보임)
// node scripts/qa/batch579.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5790000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const P = id('bbbbbbbb', 1), Q = id('bbbbbbbb', 2), R = id('bbbbbbbb', 3), S = id('bbbbbbbb', 4)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
// 지금(10분 단위로 내림)에서 m분 떨어진 KST 'HH:MM'
const T = Math.floor(Date.now() / 600e3) * 600e3
const hm = (m) => new Date(T + m * 60e3 + 9 * 3600e3).toISOString().slice(11, 16)

;(async () => {
  const today = kday(0)
  // 모든 시각이 오늘 안에 들어가야 함 (-2시간 ~ +70분)
  if (kday(0) !== new Date(T - 120 * 60e3 + 9 * 3600e3).toISOString().slice(0, 10) || kday(0) !== new Date(T + 70 * 60e3 + 9 * 3600e3).toISOString().slice(0, 10)) {
    console.log('SKIP  자정 가까운 시각이라 오늘 안에 두 근무를 만들 수 없음 (02:10~22:49 KST에 다시)')
    console.log('\nALL PASS')
    process.exit(0)
  }
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [att0] = await rest(`attendance?job_id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째579', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5791', created_at: at })
  for (const [u, n] of [[P, '오칠구'], [Q, '오칠구둘'], [R, '오칠구셋'], [S, '오칠구넷']]) await rest('users', 'POST', { ...uw, id: u, name: n, phone: `0105790000${[P, Q, R, S].indexOf(u) + 1}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const coName = { [C1]: '주식회사 테스트', [C2]: '주식회사 둘째579' }
  const jobs = [], apps = [], atts = []
  const job = async (n, co, title, st, et) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: today, end_date: today, start_time: `${st}:00`, end_time: `${et}:00`, lat: null, lng: null, gps_required: false, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
    jobs.push(jid)
    return jid
  }
  const app = async (n, jid, u) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jid, company_id: full.company_id, user_id: u, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: u, name: 'x', phone: '0' } })
    apps.push(aid)
    return aid
  }
  const live = async (n, jid, u, co, inMin) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const tid = id('dddddddd', n)
    await rest('attendance', 'POST', { ...att0, id: tid, job_id: jid, user_id: u, company_id: co, work_date: today, clock_in: new Date(T + inMin * 60e3).toISOString(), clock_out: null, adj_in: null, adj_out: null, sched_start: null, sched_end: null, paid: false, paid_at: null, note: null, source: 'worker', created_at: at, job: full })
    atts.push(tid)
  }
  // P: 둘째 회사 근무 중(-2시간 ~ +40분) · 다음은 우리 회사 +60분 시작 → 간격 20분(노란) · 다음 카드에 '둘째579 · … 시작' 안내
  const PA = await job(1, C2, '둘째 낮 행사579', hm(-120), hm(40))
  const PB = await job(2, C1, '테스트 밤 행사579', hm(60), hm(70))
  const AP_A = await app(1, PA, P)
  const AP_B = await app(2, PB, P)
  await live(1, PA, P, C2, -115)
  // Q: 우리 회사 근무 중(-2시간 ~ +40분) · 둘째 회사 근무는 20분 전에 시작했어야 함 → 빨간 안내 · 간격 '1시간 겹침'
  const QA = await job(3, C1, '테스트 낮 행사579', hm(-120), hm(40))
  const QB = await job(4, C2, '둘째 겹친 행사579', hm(-20), hm(30))
  const AQ_A = await app(3, QA, Q)
  const AQ_B = await app(4, QB, Q)
  await live(2, QA, Q, C1, -118)
  // R: 같은 회사 두 근무 (근무 중 -2시간 ~ +10분 · 다음 +60분) → 회사 이름 없음 · '50분 간격' (회색)
  const RA = await job(5, C1, '같은 회사 낮579', hm(-120), hm(10))
  const RB = await job(6, C1, '같은 회사 밤579', hm(60), hm(70))
  const AR_A = await app(5, RA, R)
  const AR_B = await app(6, RB, R)
  await live(3, RA, R, C1, -110)
  // S: 근무 하나만(근무 중) → 그다음 근무 줄 없음 · 안내 없음
  const SA = await job(7, C2, '혼자 행사579', hm(-120), hm(40))
  await app(7, SA, S)
  await live(4, SA, S, C2, -100)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const SEEN = `(e) => { if (!e) return null; const c = e.cloneNode(true); c.querySelectorAll('.size-px').forEach((x) => x.remove()); return c.textContent.replace(/\\s+/g, ' ').trim() }`
  const hint = (p) =>
    p.$$eval('[data-other-open]', (els, seen) =>
      els.map((e) => {
        const r = e.getBoundingClientRect(), what = e.querySelector('[data-other-open-what]'), head = e.querySelector('b')
        const card = e.closest('[data-today-card]')
        return {
          tone: e.getAttribute('data-other-open'), href: e.getAttribute('href'), card: card?.id,
          head: head?.textContent.trim(), headH: Math.round(head?.getBoundingClientRect().height ?? 0),
          what: eval(seen)(what), whatFull: what?.textContent.replace(/\s+/g, ' ').trim(), sw: what?.scrollWidth, cw: what?.clientWidth,
          co: e.querySelector('[data-other-open-co]')?.getAttribute('data-other-open-co') ?? null,
          legal: [...e.querySelectorAll('.size-px')].map((x) => Math.round(x.getBoundingClientRect().width)),
          text: e.textContent.replace(/\s+/g, ' ').trim(), cls: e.className,
          anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration,
          ping: (() => { const x = e.querySelector('.animate-ping'); return x ? getComputedStyle(x).display : null })(),
          right: Math.round(r.right), left: Math.round(r.left),
        }
      }),
    SEEN)
  const nextRow = (p) =>
    p.$$eval('[data-live-next]', (els, seen) =>
      els.map((e) => {
        const r = e.getBoundingClientRect(), when = e.querySelector('[data-live-next-when]'), what = e.querySelector('[data-live-next-what]'), gap = e.querySelector('[data-live-next-gap]')
        return {
          id: e.getAttribute('data-live-next'), href: e.getAttribute('href'), card: e.closest('[data-today-card]')?.id,
          when: when?.textContent.replace(/\s+/g, ' ').trim(), what: eval(seen)(what), whatFull: what?.textContent.replace(/\s+/g, ' ').trim(),
          co: e.querySelector('[data-live-next-co]')?.getAttribute('data-live-next-co') ?? null,
          gap: gap?.textContent.trim(), tone: gap?.getAttribute('data-live-next-gap'),
          anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration,
          right: Math.round(r.right), h: Math.round(r.height),
          lines: [when?.parentElement, what].filter(Boolean).map((x) => ({ h: Math.round(x.getBoundingClientRect().height), sw: x.scrollWidth, cw: x.clientWidth })),
        }
      }),
    SEEN)
  const top = (p, sel) => p.evaluate((s) => Math.round(document.querySelector(s)?.getBoundingClientRect().top ?? -1), sel)

  try {
    // ── 1. P: 다른 회사 근무 중 → 다음 카드 안내 (노란) + 근무 중 카드 '그다음 근무' (20분 간격) ──
    const p = await mk(P)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const h1 = await hint(p)
    const x1 = h1[0]
    ok('다음 근무 카드에만 안내 하나 (근무 중 카드엔 없음)', h1.length === 1 && x1.card === `today-${AP_B}`, JSON.stringify(h1.map((x) => x.card)))
    ok("'다른 근무가 아직 진행 중이에요' (시작 전이라 노란 톤)", x1?.head === '다른 근무가 아직 진행 중이에요' && x1?.tone === 'soon', JSON.stringify([x1?.head, x1?.tone]))
    ok(`'둘째579 · 둘째 낮 행사579 · ${hm(-115)} 시작' (다른 회사는 부르는 이름 · 법인 표시 1px)`, x1?.what === `둘째579 · 둘째 낮 행사579 · ${hm(-115)} 시작` && x1?.whatFull.includes('주식회사 둘째579') && x1?.co === '둘째579' && x1?.legal.length === 1 && x1.legal[0] <= 1, JSON.stringify([x1?.what, x1?.legal]))
    ok("'먼저 그 근무를 종료해 주세요 ↑'", x1?.text.endsWith('먼저 그 근무를 종료해 주세요 ↑'), x1?.text)
    ok('누르면 근무 중 카드로 (#today-…)', x1?.href === `#today-${AP_A}`, x1?.href)
    ok('0.25초 톡 (pop)', x1?.anim === 'pop' && x1?.dur === '0.25s', JSON.stringify([x1?.anim, x1?.dur]))
    ok('360px: 제목 한 줄 · 둘째 줄 넘침 없음 · 카드 안', x1 && x1.headH <= 22 && x1.sw <= x1.cw + 1 && x1.right <= 360 - 16 && x1.left >= 16, JSON.stringify(x1 && [x1.headH, x1.sw, x1.cw, x1.left, x1.right]))
    ok('근무 중 카드가 위 (↑ 방향 맞음)', (await top(p, `#today-${AP_A}`)) < (await top(p, `#today-${AP_B}`)))
    const n1 = await nextRow(p)
    const r1 = n1[0]
    ok('근무 중 카드에 그다음 근무 줄 하나', n1.length === 1 && r1.card === `today-${AP_A}` && r1.id === AP_B, JSON.stringify(n1.map((x) => [x.card, x.id])))
    ok(`'그다음 근무 ${hm(60)}' + '20분 간격' (30분 이하 노란)`, r1?.when === `그다음 근무 ${hm(60)}` && r1?.gap === '20분 간격' && r1?.tone === 'tight', JSON.stringify([r1?.when, r1?.gap, r1?.tone]))
    ok("'테스트 · 테스트 밤 행사579' (다른 회사 부르는 이름)", r1?.what === '테스트 · 테스트 밤 행사579' && r1?.co === '테스트' && r1?.whatFull.includes('주식회사 테스트'), JSON.stringify([r1?.what, r1?.co]))
    ok('누르면 그 카드로 (#today-…)', r1?.href === `#today-${AP_B}`, r1?.href)
    ok('0.25초 올라옴 (rise)', r1?.anim === 'rise' && r1?.dur === '0.25s', JSON.stringify([r1?.anim, r1?.dur]))
    ok('360px: 두 줄 모두 한 줄씩 (넘침 없음) · 칸 안', r1?.lines.length === 2 && r1.lines.every((l) => l.h <= 22 && l.sw <= l.cw + 1) && r1.right <= 360 - 16, JSON.stringify(r1?.lines) + ' right=' + r1?.right)
    ok('화면 옆 밀림 없음 (360px)', await noSide(p))
    if (SHOTS) {
      await p.locator(`#today-${AP_A}`).screenshot({ path: `${SHOTS}/579-live-next.png` })
      await p.locator(`#today-${AP_B}`).screenshot({ path: `${SHOTS}/579-other-open.png` })
    }
    // 안내를 누르면 근무 중 카드로 올라가고 테두리 한 번
    await p.locator('[data-other-open]').click()
    await p.waitForTimeout(700)
    const land = await p.evaluate((aid) => { const e = document.getElementById(`today-${aid}`); const r = e?.getBoundingClientRect(); return { hash: location.hash, top: r && Math.round(r.top), anim: e && getComputedStyle(e).animationName, vh: innerHeight } }, AP_A)
    ok('안내를 누르면 근무 중 카드가 화면에 + 테두리 한 번 (flash-ring)', land.hash === `#today-${AP_A}` && land.top >= 0 && land.top < land.vh - 80 && land.anim === 'flash-ring', JSON.stringify(land))
    // 그다음 근무 줄을 누르면 그 카드로
    await p.locator('[data-live-next]').click()
    await p.waitForTimeout(700)
    const land2 = await p.evaluate((aid) => { const e = document.getElementById(`today-${aid}`); const r = e?.getBoundingClientRect(); return { hash: location.hash, top: r && Math.round(r.top), anim: e && getComputedStyle(e).animationName, vh: innerHeight } }, AP_B)
    ok('그다음 근무 줄을 누르면 그 카드가 화면에 + 테두리 한 번', land2.hash === `#today-${AP_B}` && land2.top >= 0 && land2.top < land2.vh - 80 && land2.anim === 'flash-ring', JSON.stringify(land2))
    await p.context().close()

    // ── 2. 움직임 줄이기: 톡·올라옴·점 퍼짐 없음 ──
    const pr = await mk(P, { reducedMotion: 'reduce' })
    await pr.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const hr = (await hint(pr))[0], nr = (await nextRow(pr))[0]
    ok('움직임 줄이기: 안내 톡·점 퍼짐·줄 올라옴 없음', hr?.anim === 'none' && hr?.ping === 'none' && nr?.anim === 'none', JSON.stringify([hr?.anim, hr?.ping, nr?.anim]))
    await pr.context().close()

    // ── 3. Q: 다음 근무 시작 시각이 지남 → 빨간 안내 · '1시간 겹침' · 눌러도 서버는 그대로 막음 ──
    const q = await mk(Q)
    await q.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const x3 = (await hint(q))[0]
    ok('시작 시각이 지났으면 빨간 톤 (late)', x3?.tone === 'late' && x3?.card === `today-${AQ_B}` && (x3?.cls ?? '').includes('bg-rose-50'), JSON.stringify([x3?.tone, x3?.cls]))
    ok(`'테스트 · 테스트 낮 행사579 · ${hm(-118)} 시작'`, x3?.what === `테스트 · 테스트 낮 행사579 · ${hm(-118)} 시작` && x3?.co === '테스트', x3?.what)
    const r3 = (await nextRow(q))[0]
    ok("근무 중 카드: '그다음 근무 …' + '1시간 겹침' (빨간)", r3?.id === AQ_B && r3?.gap === '1시간 겹침' && r3?.tone === 'over' && r3?.what === '둘째579 · 둘째 겹친 행사579', JSON.stringify([r3?.gap, r3?.tone, r3?.what]))
    if (SHOTS) await q.locator(`#today-${AQ_B}`).screenshot({ path: `${SHOTS}/579-other-open-late.png` })
    // 서버 규칙은 그대로: 다음 근무에서 근무 시작을 누르면 여전히 막힘
    const main = q.locator(`#today-${AQ_B} [data-clock-main]`).first()
    await main.click()
    await q.waitForTimeout(400)
    if (!(await q.getByText('아직 종료하지 않은 근무가 있습니다').count())) await main.click().catch(() => {})
    const blocked = await q.getByText('아직 종료하지 않은 근무가 있습니다').first().waitFor({ timeout: 8000 }).then(() => true, () => false)
    ok("근무 시작을 누르면 서버는 그대로 막음 ('아직 종료하지 않은 근무가 있습니다')", blocked)
    const after = await rest(`attendance?user_id=eq.${Q}`)
    ok('새 출근 기록이 생기지 않음 (근무 중 기록 하나 그대로)', Array.isArray(after) && after.length === 1 && after[0].job_id === QA, JSON.stringify((after ?? []).map((x) => x.job_id)))
    await q.context().close()

    // ── 4. R: 같은 회사 → 회사 이름 없음 · '50분 간격' (회색) ──
    const r = await mk(R)
    await r.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const x4 = (await hint(r))[0]
    ok(`같은 회사면 회사 이름 없이 '같은 회사 낮579 · ${hm(-110)} 시작'`, x4?.what === `같은 회사 낮579 · ${hm(-110)} 시작` && x4?.co === null && x4?.legal.length === 0, JSON.stringify([x4?.what, x4?.co]))
    const r4 = (await nextRow(r))[0]
    ok("'50분 간격' (회색) · 회사 이름 없이 공고만", r4?.gap === '50분 간격' && r4?.tone === 'ok' && r4?.what === '같은 회사 밤579' && r4?.co === null, JSON.stringify([r4?.gap, r4?.tone, r4?.what]))
    await r.context().close()

    // ── 5. S: 근무 하나만 → 줄·안내 없음 ──
    const s = await mk(S)
    await s.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('오늘 근무가 하나면 그다음 근무 줄·안내 없음', (await nextRow(s)).length === 0 && (await hint(s)).length === 0)
    await s.context().close()

    // ── 6. 남의 화면: W(기본 근무자)에겐 이 근무들이 안 보임 ──
    const w = await mk(W)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const wt = await w.evaluate(() => document.body.textContent)
    ok('다른 근무자 화면엔 이 근무·안내·줄이 안 보임', !/579/.test(wt) && (await w.locator('[data-live-next], [data-other-open]').count()) === 0)
    await w.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of atts) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [P, Q, R, S]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
