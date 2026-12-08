// 묶음 516 (정기 개선 2026-12-08 20:35 KST)
// 기능 · 근무자 '내 근무' > 오늘 근무 완료 칸: 오늘 남은 근무가 없으면 '다음 근무 · 내일 09:30' + '회사(부르는 이름) · 공고' 한 줄
//   내 확정 근무만 (취소된 공고·지원만 한 공고·남의 근무 빼고) · 그날 서로 동의한 시간 변경이 있으면 그 시작 시각 · 여러 날 행사의 다음 날은 '이어서 · 공고'
//   아래 '예정된 근무' 카드가 있으면 누르면 그 카드로 (#work-…) · 다음 근무도 기다리는 지원도 없으면 '다음 근무는 아직 없어요 · 알바 보기 →'
//   오늘 아직 할 근무(근무 중 포함)가 남았으면 줄 없음 · 0.25초 올라옴 (움직임 줄이기면 없음)
// 디자인 · 오늘 근무 완료 칸: 예정 시간(옅은 파란 칸) 위에 실제 일한 시간(초록 막대) — 0.25초 자라남 · '일한 시간 · 예정 09:00~18:00' 범례
// node scripts/qa/batch516.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5160000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2)
const P = id('bbbbbbbb', 1), Q = id('bbbbbbbb', 2), R = id('bbbbbbbb', 3), S = id('bbbbbbbb', 4)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const fmt = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}(${'일월화수목금토'[new Date(`${d}T12:00:00Z`).getUTCDay()]})` }
const kt = (d, hm) => new Date(`${d}T${hm}:00+09:00`).toISOString()

;(async () => {
  const today = kday(0), tm = kday(1), d3 = kday(3), d5 = kday(5)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [att0] = await rest(`attendance?job_id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째516', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5161', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째516', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5162', created_at: at })
  for (const [u, n] of [[P, '오일육'], [Q, '오일육둘'], [R, '오일육셋'], [S, '오일육넷']]) await rest('users', 'POST', { ...uw, id: u, name: n, phone: `0105160000${[P, Q, R, S].indexOf(u) + 1}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const coName = { [C1]: '주식회사 테스트', [C2]: '주식회사 둘째516', [C3]: '셋째516' }
  const jobs = [], apps = [], atts = [], chgs = []
  const job = async (n, co, title, start, end, st, et, status = 'open') => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status, start_date: start, end_date: end, start_time: `${st}:00`, end_time: `${et}:00`, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
    jobs.push(jid)
    return jid
  }
  const app = async (n, jid, u, status = 'approved', dates = null) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jid, company_id: full.company_id, user_id: u, status, available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: u, name: 'x', phone: '0' } })
    apps.push(aid)
    return aid
  }
  const att = async (n, jid, u, co, inAt, outAt) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const tid = id('dddddddd', n)
    await rest('attendance', 'POST', { ...att0, id: tid, job_id: jid, user_id: u, company_id: co, work_date: today, clock_in: inAt, clock_out: outAt, adj_in: null, adj_out: null, sched_start: null, sched_end: null, paid: false, paid_at: null, job: full })
    atts.push(tid)
  }
  // P: 오늘 우리 회사 근무(09:00~16:00 하고 끝냄, 예정 09:00~18:00) · 내일 둘째 회사(10:00 → 서로 동의해 09:30) · D+3 우리 회사
  //    · 내일 07:00 취소된 공고(확정) · 내일 06:00 셋째(지원만) · 남(W)의 내일 05:00 → 다음 근무는 둘째 09:30
  const JA = await job(1, C1, '오늘 행사516', today, today, '09:00', '18:00')
  const JB = await job(2, C2, '둘째 내일 행사516', tm, tm, '10:00', '15:00')
  const JC = await job(3, C1, '테스트 나중 행사516', d3, d3, '09:00', '18:00')
  const JD = await job(4, C1, '취소된 내일516', tm, tm, '07:00', '12:00', 'cancelled')
  const JE = await job(5, C3, '셋째 지원만516', tm, tm, '06:00', '12:00')
  const JF = await job(6, C3, '남의 내일516', tm, tm, '05:00', '12:00')
  await app(1, JA, P)
  const AB = await app(2, JB, P)
  await app(3, JC, P)
  await app(4, JD, P)
  await app(5, JE, P, 'applied')
  await app(6, JF, W)
  await att(1, JA, P, C1, kt(today, '09:00'), kt(today, '16:00'))
  const chg = id('ffffffff', 1)
  await rest('shift_changes', 'POST', { id: chg, job_id: JB, company_id: C2, user_id: P, work_date: tm, status: 'agreed', start_time: '09:30:00', end_time: '15:00:00', prev_start: '10:00:00', prev_end: '15:00:00', reason: null, requested_by: P, answered_at: at, created_at: at })
  chgs.push(chg)
  // Q: 사흘 행사(오늘~모레) 오늘 08:30~18:00 하고 끝냄 → '이어서 · 사흘 행사516' (아래 카드 없음 → 누르는 줄 아님)
  const JM = await job(7, C1, '사흘 행사516', today, kday(2), '09:00', '18:00')
  await app(7, JM, Q)
  await att(2, JM, Q, C1, kt(today, '08:30'), kt(today, '18:00'))
  // R: 오늘 근무만 → '다음 근무는 아직 없어요' · 나중에 지원(대기) 추가 → 줄 없음 · 그다음 D+3 셋째 확정 → 날짜로
  const JR = await job(8, C1, '혼자 행사516', today, today, '09:00', '18:00')
  await app(8, JR, R)
  await att(3, JR, R, C1, kt(today, '09:00'), kt(today, '18:00'))
  // S: 오늘 두 근무 — 하나 끝냄, 다른 하나는 근무 중 → 끝낸 칸에 '다음 근무' 줄 없음 (내일 근무가 있어도)
  const JS1 = await job(9, C1, '넷 낮 행사516', today, today, '09:00', '18:00')
  const JS2 = await job(10, C2, '넷 밤 행사516', today, today, '18:30', '23:00')
  const JS3 = await job(11, C1, '넷 내일 행사516', tm, tm, '09:00', '18:00')
  await app(9, JS1, S)
  await app(10, JS2, S)
  await app(11, JS3, S)
  await att(4, JS1, S, C1, kt(today, '09:00'), kt(today, '18:00'))
  await att(5, JS2, S, C2, new Date(Date.now() - 5 * 60e3).toISOString(), null)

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
  const nextRow = (p) =>
    p.$$eval('[data-done-next]', (els, seen) =>
      els.map((e) => {
        const r = e.getBoundingClientRect()
        const when = e.querySelector('[data-done-next-when]'), what = e.querySelector('[data-done-next-what]')
        return {
          id: e.getAttribute('data-done-next'), tag: e.tagName, href: e.getAttribute('href'),
          when: when?.textContent.replace(/\s+/g, ' ').trim(), what: eval(seen)(what), whatFull: what?.textContent.replace(/\s+/g, ' ').trim(),
          co: e.querySelector('[data-done-next-co]')?.getAttribute('data-done-next-co') ?? null,
          legal: [...e.querySelectorAll('.size-px')].map((x) => Math.round(x.getBoundingClientRect().width)),
          text: e.textContent.replace(/\s+/g, ' ').trim(), arrow: e.textContent.includes('›'),
          anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration,
          right: Math.round(r.right), h: Math.round(r.height),
          lines: [when, what].filter(Boolean).map((x) => ({ h: Math.round(x.getBoundingClientRect().height), sw: x.scrollWidth, cw: x.clientWidth })),
        }
      }),
    SEEN)
  const bar = (p) =>
    p.$$eval('[data-done-bar]', (els) =>
      els.map((e) => {
        const plan = e.querySelector('[data-done-bar-plan]'), work = e.querySelector('[data-done-bar-work]')
        return { plan: [plan?.style.left, plan?.style.width], work: [work?.style.left, work?.style.width], anim: work && getComputedStyle(work).animationName, dur: work && getComputedStyle(work).animationDuration, legend: e.querySelector('[data-done-bar-planned]')?.textContent.replace(/\s+/g, ' ').trim(), text: e.textContent.replace(/\s+/g, ' ').trim(), right: Math.round(e.getBoundingClientRect().right) }
      }),
    )

  try {
    // ── 1. P: 내일 다른 회사 → '다음 근무 · 내일 09:30' + '둘째516 · 공고' ──
    const p = await mk(P)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.locator('[data-done-next]').first().scrollIntoViewIfNeeded().catch(() => {})
    await p.waitForTimeout(400)
    const n1 = await nextRow(p)
    const r1 = n1[0]
    ok('끝낸 칸에 다음 근무 줄 하나 (내일 둘째 회사)', n1.length === 1 && r1.id === AB, JSON.stringify(n1.map((x) => [x.id, x.text])))
    ok("'다음 근무 · 내일 09:30' (서로 동의한 시간 변경 반영 · 취소 07:00·지원만 06:00·남의 05:00 빼고)", r1?.when === '다음 근무 · 내일 09:30', r1?.when)
    ok("'둘째516 · 둘째 내일 행사516' (회사는 부르는 이름 · 법인 표시 1px)", r1?.what === '둘째516 · 둘째 내일 행사516' && r1?.whatFull.includes('주식회사 둘째516') && r1?.co === '둘째516' && r1?.legal.length === 1 && r1.legal.every((w) => w <= 1), JSON.stringify([r1?.what, r1?.whatFull, r1?.legal]))
    ok('아래 예정된 근무 카드로 가는 줄 (#work-… · ›)', r1?.tag === 'A' && r1?.href === `#work-${AB}` && r1?.arrow, JSON.stringify([r1?.tag, r1?.href]))
    ok('0.25초 올라옴 (rise)', r1?.anim === 'rise' && r1?.dur === '0.25s', JSON.stringify([r1?.anim, r1?.dur]))
    ok('360px: 두 줄 모두 한 줄씩 (넘침 없음) · 칸 안', r1?.lines.length === 2 && r1.lines.every((l) => l.h <= 22 && l.sw <= l.cw + 1) && r1.right <= 360 - 16, JSON.stringify(r1?.lines) + ' right=' + r1?.right)
    ok('화면 옆 밀림 없음 (360px)', await noSide(p))
    // 막대: 예정 09:00~18:00 전체 · 일한 09:00~16:00 = 7/9
    const b1 = (await bar(p))[0]
    ok('막대: 예정 칸 0%~100% · 일한 막대 0%~77.78%', b1 && b1.plan[0] === '0%' && b1.plan[1] === '100%' && b1.work[0] === '0%' && b1.work[1] === '77.78%', JSON.stringify(b1))
    ok('막대 0.25초 자라남 (grow)', b1?.anim === 'grow' && b1?.dur === '0.25s', JSON.stringify([b1?.anim, b1?.dur]))
    ok("범례 '일한 시간 · 예정 09:00~18:00'", b1?.legend === '예정 09:00~18:00' && b1?.text.includes('일한 시간'), b1?.text)
    ok('막대 칸 안 (360px)', b1 && b1.right <= 360 - 16, String(b1?.right))
    const others = await p.$eval('[data-done-next]', (e) => e.textContent)
    ok('남의 근무·지원만 한 공고·취소된 공고 이름 안 보임', !/셋째|남의 내일|취소된 내일/.test(others), others)
    if (SHOTS) await p.locator('[data-today-card]').filter({ has: p.locator('[data-done-next]') }).screenshot({ path: `${SHOTS}/516-done-next.png` })
    // 누르면 아래 예정된 근무 카드로
    await p.locator('[data-done-next]').click()
    await p.waitForTimeout(900)
    const land = await p.evaluate((aid) => { const e = document.getElementById(`work-${aid}`); const r = e?.getBoundingClientRect(); return { hash: location.hash, top: r && Math.round(r.top), bottom: r && Math.round(r.bottom), vh: innerHeight } }, AB)
    ok('누르면 그 근무 카드가 화면에 (#work-…)', land.hash === `#work-${AB}` && land.top >= 0 && land.top < land.vh - 40, JSON.stringify(land))
    await p.context().close()

    // ── 2. 움직임 줄이기: 줄·막대 움직임 없음 ──
    const pr = await mk(P, { reducedMotion: 'reduce' })
    await pr.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const nr = (await nextRow(pr))[0], br = (await bar(pr))[0]
    ok('움직임 줄이기: 줄 올라옴·막대 자라남 없음', nr?.anim === 'none' && br?.anim === 'none', JSON.stringify([nr?.anim, br?.anim]))
    await pr.context().close()

    // ── 3. Q: 사흘 행사 첫날 끝 → '이어서 · 사흘 행사516' (누르는 줄 아님) · 막대 08:30 시작 ──
    const q = await mk(Q)
    await q.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const n3 = await nextRow(q)
    ok("여러 날 행사: '다음 근무 · 내일 09:00' + '이어서 · 사흘 행사516'", n3.length === 1 && n3[0].when === '다음 근무 · 내일 09:00' && n3[0].what === '이어서 · 사흘 행사516', JSON.stringify(n3.map((x) => [x.when, x.what])))
    ok('아래 카드가 없으니 링크 아님 (› 없음)', n3[0]?.tag === 'DIV' && !n3[0]?.arrow && !n3[0]?.href, JSON.stringify([n3[0]?.tag, n3[0]?.href]))
    const b3 = (await bar(q))[0]
    ok('막대: 일찍 시작 → 예정 칸 5.26%부터 · 일한 막대 0~100%', b3?.plan[0] === '5.26%' && b3?.plan[1] === '94.74%' && b3?.work[0] === '0%' && b3?.work[1] === '100%', JSON.stringify(b3))
    if (SHOTS) await q.locator('[data-today-card]').filter({ has: q.locator('[data-done-next]') }).screenshot({ path: `${SHOTS}/516-done-continue.png` })
    await q.context().close()

    // ── 4. R: 다음 근무 없음 → '다음 근무는 아직 없어요 · 알바 보기 →' ──
    const r = await mk(R)
    await r.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const n4 = await nextRow(r)
    ok("다음 근무 없음: '다음 근무는 아직 없어요 · 알바 보기 →' (홈으로)", n4.length === 1 && n4[0].id === 'none' && n4[0].text === '다음 근무는 아직 없어요알바 보기 →' && n4[0].href === '/', JSON.stringify(n4.map((x) => [x.id, x.text, x.href])))
    ok('한 줄 · 칸 안 (360px)', n4[0] && n4[0].h <= 36 && n4[0].right <= 360 - 16, JSON.stringify([n4[0]?.h, n4[0]?.right]))
    if (SHOTS) await r.locator('[data-today-card]').filter({ has: r.locator('[data-done-next]') }).screenshot({ path: `${SHOTS}/516-done-none.png` })
    // 지원하고 기다리는 공고가 있으면 줄 없음 (아래 확정 대기 칸이 보임)
    const JR2 = await job(12, C1, '기다리는 행사516', d5, d5, '09:00', '18:00')
    await app(12, JR2, R, 'applied')
    await r.reload({ waitUntil: 'networkidle' })
    ok('지원 결과를 기다리는 공고가 있으면 줄 없음', (await nextRow(r)).length === 0)
    // D+3 셋째 확정 → 날짜로
    const JR3 = await job(13, C3, '셋째 나중 행사516', d3, d3, '13:00', '18:00')
    const AR3 = await app(13, JR3, R)
    await r.reload({ waitUntil: 'networkidle' })
    const n5 = (await nextRow(r))[0]
    ok(`며칠 뒤면 날짜로: '다음 근무 · ${fmt(d3)} 13:00' + '셋째516 · 셋째 나중 행사516' (법인 표시 없는 이름은 그대로)`, n5?.id === AR3 && n5?.when === `다음 근무 · ${fmt(d3)} 13:00` && n5?.what === '셋째516 · 셋째 나중 행사516' && n5?.legal.length === 0, JSON.stringify([n5?.when, n5?.what, n5?.legal]))
    await r.context().close()

    // ── 5. S: 오늘 다른 근무가 아직 진행 중 → 끝낸 칸에 다음 근무 줄 없음 ──
    const s = await mk(S)
    await s.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const done5 = await s.$$eval('[data-today-card]', (els) => els.filter((e) => e.textContent.includes('오늘 근무 완료')).length)
    ok('끝낸 근무 칸은 있음 (오늘 근무 완료)', done5 === 1, String(done5))
    ok('오늘 근무가 아직 남았으면(근무 중) 다음 근무 줄 없음', (await nextRow(s)).length === 0)
    await s.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of chgs) await rest(`shift_changes?id=eq.${x}`, 'DELETE')
    for (const x of atts) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [P, Q, R, S]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
