// 묶음 601 (정기 개선 2026-12-19 11:35 KST)
// 기능 · 정산 화면 '내 다른 회사 · 지급 전' (여러 회사를 맡은 관리자가 회사를 바꾸지 않고도 다른 회사의 지급 전 근무를 한눈에)
//   - 내가 대표·관리자로 있는 다른 회사만 · 지금 회사 · 최고 관리자 권한으로만 보이는 회사 · 쉬는(비활성) 회사 · 지급 끝난 회사는 안 나옴
//   - 회사마다 행사 n개 · 지급 전 n명 · 정산일 지남(빨강) / M/D 지급 예정 / 정산일 안 정함 · 정산일 지남이 많은 회사부터
//   - 끝나지 않은 행사 · 취소된 행사 · 지급한 근무는 안 셈 · 줄을 누르면 그 회사 정산 화면으로 · 회사가 하나뿐이면 칸 없음
// 디자인 · 지급총액 아래 '실지급 · 공제' 두 칸 막대 (실지급 + 공제 = 지급총액 · 0원인 달은 없음 · 0.25초 차오름 · 움직임 줄이기면 없음)
//   - 360px 옆 밀림 없음 · 회사 줄은 이름 한 줄 + 설명 한 줄
// node scripts/qa/batch601.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6010000 + n).toString(16).padStart(12, '0')}`
// C2: N이 대표(지금 보는 회사) · C3: N 관리자·K 대표 · C4: 소속 아님(N은 최고 관리자라 보이기만) · C5·C6: N 관리자 · C7: N 대표(모두 지급) · C8: N 관리자지만 쉬는 회사 · C9: N 대표(퇴근 기록 없는 근무만)
const [C2, C3, C4, C5, C6, C7, C8, C9] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const [P, Q, R, S] = [1, 2, 3, 4].map((n) => id('bbbbbbbb', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const num = (s) => Number(String(s ?? '').replace(/[^0-9]/g, '') || 0)

;(async () => {
  // 자정 2분 전후엔 '오늘'이 바뀌므로 잠깐 기다림
  for (;;) { const m = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const today = kday(0)
  const at = new Date(Date.now() - 20 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [att0] = await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName = { [C2]: '주식회사 둘째601', [C3]: '셋째601', [C4]: '넷째601', [C5]: '다섯째601', [C6]: '(주)여섯째601', [C7]: '일곱째601', [C8]: '여덟째601', [C9]: '아홉째601' }
  for (const [k, co] of [C2, C3, C4, C5, C6, C7, C8, C9].entries())
    await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, active: co !== C8, seal_image: null, business_no: null, join_code: `ZZZZ601${k}`, created_at: new Date(Date.parse(at) + k * 60e3).toISOString() })
  await rest('users', 'POST', { ...ua, id: N, name: '여러회사601', phone: '01060100001', is_super: true })
  await rest('users', 'POST', { ...ua, id: K, name: '한회사601', phone: '01060100002', is_super: false })
  for (const [co, uid, role] of [[C2, N, 'owner'], [C3, N, 'admin'], [C3, K, 'owner'], [C5, N, 'admin'], [C6, N, 'admin'], [C7, N, 'owner'], [C8, N, 'admin'], [C9, N, 'owner']])
    await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const people = { [P]: '육공일가', [Q]: '육공일나', [R]: '육공일다', [S]: '육공일라' }
  for (const [k, u] of [P, Q, R, S].entries())
    await rest('users', 'POST', { ...uw, id: u, name: people[u], phone: `0106010001${k}`, nickname: null, photo_at: null, careers: [], bank_account_enc: null, created_at: '2026-09-01T00:00:00Z' })
  const jobs = [], atts = []
  const job = async (n, co, title, off, extra = {}) => {
    const jid = id('cccccccc', n)
    const j = { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'closed', start_date: kday(off), end_date: kday(off), start_time: '09:00:00', end_time: '18:00:00', pay_day: null, tax_type: 'business', hidden_fields: [], applications: [], attendance: [], created_at: at, ...extra }
    await rest('jobs', 'POST', j)
    jobs.push(jid)
    return j
  }
  let an = 0
  const att = async (j, u, paid = false, out = true) => {
    const off = Math.round((Date.parse(`${j.start_date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 864e5)
    const d = kday(off)
    const aid = id('dddddddd', ++an)
    await rest('attendance', 'POST', { ...att0, id: aid, job_id: j.id, user_id: u, company_id: j.company_id, work_date: d, clock_in: new Date(`${d}T09:00:00+09:00`).toISOString(), clock_out: out ? new Date(`${d}T18:00:00+09:00`).toISOString() : null, adj_in: null, adj_out: null, sched_start: null, sched_end: null, ot_minutes: null, ot_status: null, extra_pay: 0, deduction: 0, paid, paid_at: paid ? at : null, job: j, user: { id: u, name: people[u], phone: '01000000000', birth_date: null, address: null, bank_name: null, bank_account_enc: null, account_holder: null, photo_at: null, rrn_enc: null, is_foreigner: false } })
    atts.push(aid)
  }
  // C2 (지금 보는 회사): 끝난 행사 지급 전 1명 → 위 '지금 정산할 일'에만 (다른 회사 칸엔 안 나옴)
  const J21 = await job(1, C2, '둘째 행사601', -3, { pay_day: '종료 후 1일' })
  await att(J21, P)
  // C3: 사흘 전 끝남(정산일 지남 2명 + 지급 끝 1명) · 어제 끝남(7일 뒤 지급 1명) · 오늘 행사(아직 안 끝남) · 취소 행사
  const J31 = await job(2, C3, '셋째 지난 행사601', -3, { pay_day: '종료 후 1일' })
  await att(J31, P); await att(J31, Q); await att(J31, R, true)
  const J32 = await job(3, C3, '셋째 어제 행사601', -1, { pay_day: '종료 후 7일' })
  await att(J32, S)
  const J33 = await job(4, C3, '셋째 오늘 행사601', 0, { status: 'open' })
  await att(J33, P)
  const J34 = await job(5, C3, '셋째 취소 행사601', -2, { status: 'cancelled' })
  await att(J34, Q)
  // C4: 소속 아님 (최고 관리자라 보이기만) · C8: 쉬는 회사 → 둘 다 안 나와야 함
  const J41 = await job(6, C4, '넷째 행사601', -3, { pay_day: '종료 후 1일' })
  await att(J41, P); await att(J41, Q); await att(J41, R)
  const J81 = await job(7, C8, '여덟째 행사601', -3, { pay_day: '종료 후 1일' })
  await att(J81, P)
  // C5: 정산일 모름 1명 · C6: 열흘 뒤 지급 2명 · C7: 모두 지급 → 안 나옴
  const J51 = await job(8, C5, '다섯째 행사601', -2)
  await att(J51, P)
  const J61 = await job(9, C6, '여섯째 행사601', -2, { pay_day: '종료 후 10일' })
  await att(J61, Q); await att(J61, R)
  const J71 = await job(10, C7, '일곱째 행사601', -2, { pay_day: '종료 후 1일' })
  await att(J71, P, true)
  // C9: 퇴근 기록 없는 근무만 → 다른 회사 칸에 안 나오고, 그 회사 정산은 지급총액 0원 (막대 없음)
  const J91 = await job(11, C9, '아홉째 행사601', -2, { pay_day: '종료 후 1일' })
  await att(J91, P, false, false)
  const due61 = kday(-2 + 10)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const card = (p) =>
    p.$$eval('[data-other-unpaid-row]', (els) =>
      els.map((el) => ({
        core: el.getAttribute('data-other-unpaid-row'),
        sub: (el.querySelector('[data-other-unpaid-sub]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
        n: (el.querySelector('[data-other-unpaid-n]')?.textContent ?? '').trim(),
        late: !!el.querySelector('[data-other-unpaid-late]'),
        h: Math.round(el.getBoundingClientRect().height),
        subH: Math.round(el.querySelector('[data-other-unpaid-sub]')?.getBoundingClientRect().height ?? 0),
        nameH: Math.round(el.querySelector('.font-bold')?.getBoundingClientRect().height ?? 0),
      })),
    )
  try {
    // ── N: 둘째(C2)를 보는 중 ──
    const p = await mk(N, { company: C2 })
    await p.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
    await p.waitForSelector('[data-other-unpaid]', { timeout: 15000 }).catch(() => {})
    const rows = await card(p)
    ok('다른 회사 칸이 보임', rows.length > 0, JSON.stringify(rows.map((r) => r.core)))
    ok('지급 전이 있는 내 다른 회사 3곳만 (셋째 · 여섯째 · 다섯째 순)', JSON.stringify(rows.map((r) => r.core)) === JSON.stringify(['셋째601', '여섯째601', '다섯째601']), JSON.stringify(rows.map((r) => r.core)))
    ok('지금 회사(둘째) · 소속 아닌 회사(넷째) · 쉬는 회사(여덟째) · 모두 지급한 회사(일곱째) · 퇴근 기록 없는 회사(아홉째)는 없음', !rows.some((r) => /둘째|넷째|여덟째|일곱째|아홉째/.test(r.core)))
    const r3 = rows.find((r) => r.core === '셋째601'), r6 = rows.find((r) => r.core === '여섯째601'), r5 = rows.find((r) => r.core === '다섯째601')
    ok('셋째: 행사 2개 · 정산일 지남 2명 · 3명 (오늘 행사·취소 행사·지급한 근무는 안 셈)', r3 && r3.sub === '행사 2개 · 정산일 지남 2명' && r3.n === '3명' && r3.late, JSON.stringify(r3))
    ok(`여섯째: 행사 1개 · ${md(due61)} 지급 예정 · 2명`, r6 && r6.sub === `행사 1개 · ${md(due61)} 지급 예정` && r6.n === '2명' && !r6.late, JSON.stringify(r6))
    ok('다섯째: 행사 1개 · 정산일 안 정함 · 1명', r5 && r5.sub === '행사 1개 · 정산일 안 정함' && r5.n === '1명', JSON.stringify(r5))
    const sum = one(await p.textContent('[data-other-unpaid-sum]').catch(() => ''))
    ok('제목 옆 합계 · 회사 3곳 · 6명', sum === '회사 3곳 · 6명', sum)
    ok('법인 표시는 화면에서 1px 안쪽 · 전체 이름은 title로', await p.$eval('[data-other-unpaid-row="여섯째601"] [title]', (el) => el.getAttribute('title') === '(주)여섯째601' && el.textContent === '(주)여섯째601' && el.firstElementChild?.textContent === '(주)' && el.firstElementChild.getBoundingClientRect().width <= 1).catch(() => false))
    ok('셋째 지남 인원 숫자 빨강', await p.$eval('[data-other-unpaid-row="셋째601"] [data-other-unpaid-n]', (el) => /rose/.test(el.className)).catch(() => false))
    ok('회사 줄은 이름 한 줄 + 설명 한 줄 (두 줄로 꺾이지 않음)', rows.every((r) => r.subH > 0 && r.subH <= 18 && r.nameH <= 26), JSON.stringify(rows.map((r) => [r.nameH, r.subH])))
    ok('360px 옆 밀림 없음 (정산 화면)', await noSide(p))
    const anim = await p.$eval('[data-other-unpaid]', (el) => getComputedStyle(el).animationName).catch(() => '')
    ok('칸이 올라오며 나타남 (rise)', /rise/.test(anim), anim)
    // 위 '지금 정산할 일'에는 지금 회사 행사만
    const settle = one(await p.textContent('main').catch(() => ''))
    ok("'지금 정산할 일'엔 둘째 행사만 (다른 회사 행사 이름 없음)", settle.includes('둘째 행사601') && !/셋째 지난 행사601|여섯째 행사601|넷째 행사601/.test(settle))

    // 디자인: 실지급 · 공제 막대
    const month = J21.start_date.slice(0, 7)
    await p.goto(`${D}/admin/reports?month=${month}`, { waitUntil: 'networkidle' })
    const split = await p.$eval('[data-report-split]', (el) => {
      const t = (s) => el.querySelector(s)?.textContent ?? ''
      const net = el.querySelector('[data-split-net]').getBoundingClientRect().width
      const cut = el.querySelector('[data-split-cut]')?.getBoundingClientRect().width ?? 0
      const bar = el.querySelector('[data-split-net]').parentElement.getBoundingClientRect().width
      return { netT: t('[data-report-net]'), cutT: t('[data-report-cut]'), net, cut, bar, anim: getComputedStyle(el.querySelector('[data-split-net]')).animationName }
    }).catch(() => null)
    const gross = num(await p.textContent('[data-report-gross]').catch(() => ''))
    ok('지급총액 아래 실지급 · 공제 막대', !!split, JSON.stringify(split))
    if (split) {
      ok('실지급 + 공제 = 지급총액', gross > 0 && num(split.netT) + num(split.cutT) === gross, `${split.netT} + ${split.cutT} vs ${gross}`)
      ok('공제가 있으면 공제 칸도 보임 (사업소득 3.3%)', num(split.cutT) > 0 && split.cut > 0)
      const ratio = split.net / split.bar, want = num(split.netT) / gross
      ok('막대 길이가 실지급 비율과 맞음', Math.abs(ratio - want) < 0.05, `${ratio.toFixed(3)} vs ${want.toFixed(3)}`)
      ok('막대가 차오름 (grow)', /grow/.test(split.anim), split.anim)
    }
    ok('360px 옆 밀림 없음 (막대)', await noSide(p))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/601-reports.png`, fullPage: true })
    // 지급총액 0원이면 막대 없음 (아홉째: 퇴근 기록 없는 근무만)
    const p9 = await mk(N, { company: C9 })
    await p9.goto(`${D}/admin/reports?month=${J91.start_date.slice(0, 7)}`, { waitUntil: 'networkidle' })
    ok('지급총액 0원이면 막대 없음 (합계 칸은 그대로)', (await p9.$('[data-report-split]')) === null && (await p9.$('[data-report-summary]')) !== null && num(await p9.textContent('[data-report-gross]').catch(() => '')) === 0)
    await p9.context().close()

    // 줄을 누르면 그 회사 정산으로
    await p.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
    await p.waitForSelector('[data-other-unpaid-row="여섯째601"] button')
    await Promise.all([p.waitForURL((u) => u.pathname === '/admin/reports' && u.search.includes('m='), { timeout: 15000 }).catch(() => {}), p.click('[data-other-unpaid-row="여섯째601"] button')])
    await p.waitForLoadState('networkidle')
    const after = one(await p.textContent('main').catch(() => ''))
    ok('여섯째 정산 화면으로 바뀜 (지금 정산할 일에 여섯째 행사)', after.includes('여섯째 행사601') && !after.includes('둘째 행사601'), p.url().replace(D, ''))
    const rows2 = await card(p)
    ok('바꾼 뒤엔 여섯째가 빠지고 둘째가 들어옴', JSON.stringify(rows2.map((r) => r.core).sort()) === JSON.stringify(['다섯째601', '둘째601', '셋째601'].sort()), JSON.stringify(rows2.map((r) => r.core)))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/601-switched.png`, fullPage: false })
    await p.context().close()

    // 최고 관리자 권한으로 넷째(소속 아님)를 볼 때도: 내가 대표·관리자인 회사만
    const p4 = await mk(N, { company: C4 })
    await p4.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
    const rows4 = await card(p4)
    ok('넷째를 볼 때: 둘째·셋째·다섯째·여섯째만 (쉬는·지급 끝 회사 없음)', JSON.stringify(rows4.map((r) => r.core).sort()) === JSON.stringify(['다섯째601', '둘째601', '셋째601', '여섯째601'].sort()), JSON.stringify(rows4.map((r) => r.core)))
    await p4.context().close()

    // 회사가 하나뿐인 관리자(K · 셋째 대표): 칸 없음
    const pk = await mk(K, { company: C3 })
    await pk.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
    ok('회사 하나뿐이면 다른 회사 칸 없음', (await pk.$('[data-other-unpaid]')) === null)
    ok('K 화면 정산할 일엔 셋째 행사 (자기 회사 자료는 그대로)', one(await pk.textContent('main').catch(() => '')).includes('셋째 지난 행사601'))
    await pk.context().close()

    // 기존 테스트 관리자(A · 최고 관리자): 소속이 아닌 이 묶음 회사들은 안 나옴
    const pa = await mk(A, { company: C1 })
    await pa.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
    const rowsA = await card(pa)
    ok('A 화면엔 이 묶음 회사가 없음 (최고 관리자로만 보이는 회사)', !rowsA.some((r) => /601$/.test(r.core)), JSON.stringify(rowsA.map((r) => r.core)))
    await pa.context().close()

    // 움직임 줄이기: 칸·막대 움직임 없음
    const pr = await mk(N, { company: C2, reduce: true })
    await pr.goto(`${D}/admin/reports?month=${month}`, { waitUntil: 'networkidle' })
    const red = await pr.evaluate(() => ({
      card: getComputedStyle(document.querySelector('[data-other-unpaid]')).animationName,
      late: getComputedStyle(document.querySelector('[data-other-unpaid-late]')).animationName,
      bar: getComputedStyle(document.querySelector('[data-split-net]')).animationName,
    })).catch((e) => ({ err: String(e).slice(0, 80) }))
    ok('움직임 줄이기면 칸·글자·막대 움직임 없음', red.card === 'none' && red.late === 'none' && red.bar === 'none', JSON.stringify(red))
    await pr.context().close()
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of atts) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [N, K]) await rest(`company_members?user_id=eq.${u}`, 'DELETE')
    for (const u of [P, Q, R, S, N, K]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    for (const c of [C2, C3, C4, C5, C6, C7, C8, C9]) { await rest(`audit_logs?company_id=eq.${c}`, 'DELETE'); await rest(`companies?id=eq.${c}`, 'DELETE') }
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
