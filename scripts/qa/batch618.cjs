// 묶음 618 (사용자 요청 2026-12-22 "버튼위주로 하고 누르면 나오는 식으로해서 심플하게 … 상황별로 버튼을 잘 정리해줘")
// 출퇴근 탭 사람 카드 '상황별 버튼' 줄
//   - 근무 중: 기록 수정 · 🤒 먼저 귀가 · 귀가 조치 (3칸) / 끝남: 기록 보기 · 수정 (1칸) / 출근 전: 출퇴근 등록 · 🤒 못 와요 (2칸)
//   - 앞으로 올 날: 🤒 못 와요 (1칸) + '수기 등록은 그날부터' 글
//   - 한 줄에 같은 너비 (사이 6px) · 글자가 칸 밖으로 안 나감 · 360px 옆 밀림 없음
//   - 누르면 그 칸만 버튼 아래에 펼침 · 한 사람 안에서 하나만 열림 · 다시 누르면 닫힘 · 다른 사람 칸은 그대로
//   - 눌린 버튼은 진한 색 + 흰 글 · 펼친 상자 맨 위에 예전 제목 한 줄
//   - &fix=사람 으로 오면 그 사람 기록 칸(또는 출퇴근 등록 칸)이 펼친 채로
// 공고 목록 '지금 할 일' 버튼 (카드 바로 아래 · 넓은 화면 표 '할 일' 칸)
//   - 오늘 행사: 출퇴근 보기 · 대기 n명 확정 · 서명 n명 알리기 (급한 차례로 3개까지 · 집결 장소 적기는 넷째라 안 보임)
//   - 지난 공고(지급 전): 정산 n명 (→ 정산 탭)
//   - 내일 행사: 서명 n명 알리기 (빨강) · 집결 장소 적기 (→ 수정 화면 #meeting_point)
//   - 다 찬 공고: 대기 n명 결과 알림 · 서명 n명 알리기 (흰 바탕)
//   - 버튼은 카드 링크 밖 (링크 안에 링크 없음) · 누르면 그 탭으로 바로
//   - 움직임 줄이기면 눌림 움직임 없음
// 회사별 자료 분리 점검 49: 다른 회사 대표 · 회원이 아닌 회사 쿠키를 꾸민 경우 · 같은 관리자가 다른 회사를 보는 중
//   → 우리 공고 버튼·이름이 안 보임 (대조: 그 회사 대표에게는 자기 공고 버튼이 보임)
// node scripts/qa/batch618.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const BASE_DOC = 'dddddddd-0000-4000-8000-000000000004'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6180000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P4, P5, P6, P7, P8] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['근무중618', '끝남618', '출근전618', '내일옴618', '대기중618', '다참618', '대기둘618', '남의618'][i]]))
const [JT, JF, JG, JX, JP] = [1, 2, 3, 4, 5].map((n) => id('cccccccc', n))
const TITLE = { [JT]: '오늘 행사618', [JF]: '내일 행사618', [JG]: '다음 주 행사618', [JX]: '남의 행사618', [JP]: '지난 행사618' }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)

;(async () => {
  // 오늘 행사가 '근무 끝'이 되지 않게 (00:05~23:55 행사) · 출근 기록이 지금보다 앞이게
  for (;;) { const m = kmin(); if (m >= 15 && m <= 1415) break; await wait(20e3) }
  const T0 = kday(0), T1 = kday(1), T5 = kday(5), TP = kday(-2)
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [d1] = await rest(`signed_docs?id=eq.${BASE_DOC}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], jobs = [], docs = [], atts = []

  // ── 준비: 보통 관리자 N (C1·C2) · 다른 회사 대표 O (C3만) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째618', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사618', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자618', phone: '01061800001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표618', phone: '01061800002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of PS.entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `010618001${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const embed = (approved, applied) => [...Array(approved).fill({ status: 'approved' }), ...Array(applied).fill({ status: 'applied' })]
  const coName = { [C1]: c1.company_name, [C3]: '남의회사618' }
  const coOf = { [JT]: C1, [JF]: C1, [JG]: C1, [JX]: C3, [JP]: C1 }
  const mkJob = async (jid, o) => {
    await rest('jobs', 'POST', {
      ...jb, id: jid, company_id: coOf[jid], company: { company_name: coName[coOf[jid]] }, title: TITLE[jid], created_by: coOf[jid] === C3 ? O : N,
      status: 'open', start_time: '00:05:00', end_time: '23:55:00', pay_type: 'hourly', hourly_wage: 10320, headcount: 8, hidden_fields: [], required_docs: [],
      attendance: [], created_at: at, meeting_point: null, lat: null, lng: null, gps_required: false, ...o,
    })
    jobs.push(jid)
  }
  // 오늘 행사: 확정 3 (근무 중 · 끝남 · 출근 전) + 대기 1 · 서명 안 함 1 · 집결 없음
  await mkJob(JT, { start_date: T0, end_date: T0, applications: embed(3, 1) })
  // 내일 행사: 확정 1 · 서명 안 함 1 · 집결 없음
  await mkJob(JF, { start_date: T1, end_date: T1, applications: embed(1, 0) })
  // 5일 뒤 행사: 1명 모집에 확정 1 + 대기 1 (다 참) · 서명 안 함 1 · 집결 있음
  await mkJob(JG, { start_date: T5, end_date: T5, headcount: 1, meeting_point: '정문 앞', applications: embed(1, 1) })
  // 남의 회사 (C3) 오늘 행사: 확정 1
  await mkJob(JX, { start_date: T0, end_date: T0, applications: embed(1, 0) })
  // 지난 행사 (이틀 전 · 끝남): 확정 1 · 지급 전 1 → 지난 공고 탭 '정산 1명'
  await mkJob(JP, { start_date: TP, end_date: TP, status: 'closed', meeting_point: '정문 앞', applications: embed(1, 0) })
  const fullJob = {}
  for (const j of jobs) fullJob[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0
  for (const [uid, job, status] of [[P1, JT, 'approved'], [P2, JT, 'approved'], [P3, JT, 'approved'], [P5, JT, 'applied'], [P4, JF, 'approved'], [P6, JG, 'approved'], [P7, JG, 'applied'], [P8, JX, 'approved'], [P7, JP, 'approved']]) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: coOf[job], job_id: job, user_id: uid, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: status === 'approved' ? at : null, created_at: at, job: fullJob[job], user: { id: uid, name: NAME[uid], phone: '0106180000', photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } }) // 가짜 DB는 join 대신 이 줄을 씀
    apps.push(aid)
  }
  // 출퇴근 기록: P1 근무 중 · P2 끝남 · P8 남의 회사 근무 중 · P7 지난 행사 끝남(지급 전)
  let tn = 0
  for (const [uid, job, inT, outT, day = T0] of [[P1, JT, '00:10', null], [P2, JT, '00:10', '00:12'], [P8, JX, '00:10', null], [P7, JP, '00:10', '08:00', TP]]) {
    const tid = id('dddddddd', ++tn)
    await rest('attendance', 'POST', {
      id: tid, company_id: coOf[job], job_id: job, user_id: uid, work_date: day, clock_in: kst(day, inT), clock_out: outT ? kst(day, outT) : null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: fullJob[job],
    })
    atts.push(tid)
  }
  // 서명 안 한 서류: JT의 P3 · JF의 P4 · JG의 P6
  for (const [uid, job] of [[P3, JT], [P4, JF], [P6, JG]]) {
    const did = id('ffffffff', docs.length + 1)
    await rest('signed_docs', 'POST', { ...d1, id: did, job_id: job, user_id: uid, company_id: C1, status: 'pending', signed_at: null, created_at: at })
    docs.push(did)
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion, width = 360 } = {}) => {
    const ctx = await b.newContext({ ...(width === 360 ? devices['Galaxy S9+'] : {}), viewport: { width, height: width === 360 ? 740 : 900 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const ATT = (jid, date, extra = '') => `${D}/admin/jobs/${jid}?tab=att&date=${date}${extra}`
  const isOpen = (loc) => loc.evaluate((e) => e.open).catch(() => null)
  const css = (loc, k) => loc.evaluate((e, k) => getComputedStyle(e)[k], k).catch(() => '?')
  // 버튼 줄 모양: 같은 줄 · 같은 너비 · 사이 6px · 상자 양끝에 맞음 · 글자가 칸 안에
  const rowShape = async (p, uid) => {
    const box = await p.locator(`#att-${uid} [data-att-acts]`).boundingBox()
    const keys = ((await p.locator(`#att-${uid} [data-att-acts]`).getAttribute('data-att-acts')) ?? '').split(' ').filter(Boolean)
    const sel = { rec: '[data-att-rec]', add: '[data-att-add-btn]', sick: '[data-att-sick]', dismiss: '[data-att-dismiss]', sickday: '[data-att-sickday]' }
    const bs = []
    for (const k of keys) {
      const l = p.locator(`#att-${uid} ${sel[k]}`)
      bs.push({ k, b: await l.boundingBox(), fit: await l.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), text: one(await l.innerText()) })
    }
    const same = bs.every((x) => x.b && Math.abs(x.b.y - bs[0].b.y) < 1.5 && Math.abs(x.b.width - bs[0].b.width) < 1.5 && x.b.height >= 38)
    const gaps = bs.slice(1).every((x, i) => Math.abs(x.b.x - (bs[i].b.x + bs[i].b.width) - 6) < 1.5)
    const ends = !!box && bs.length > 0 && Math.abs(bs[0].b.x - box.x) < 2 && Math.abs(bs[bs.length - 1].b.x + bs[bs.length - 1].b.width - (box.x + box.width)) < 2
    return { keys, same, gaps, ends, fit: bs.every((x) => x.fit), texts: bs.map((x) => x.text), w: bs.map((x) => Math.round(x.b?.width ?? 0)) }
  }

  try {
    // ── 1. 회사별 자료 분리 점검 49 ──
    const leakList = async (p) => ({
      acts: await p.locator([JT, JF, JG, JP].map((j) => `[data-job-acts] a[href*="${j}"]`).join(', ')).count(),
      body: one(await p.locator('body').innerText().catch(() => '')),
    })
    const x = await mk(O, { company: C3 })
    await x.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    let l = await leakList(x)
    ok('다른 회사 대표: 공고 목록에 우리 공고 버튼·이름 없음', l.acts === 0 && !/오늘 행사618|내일 행사618|다음 주 행사618/.test(l.body), JSON.stringify({ acts: l.acts }))
    ok('대조: 그 회사(C3) 대표에게는 자기 오늘 행사 \'출퇴근 보기\' 버튼이 보임', (await x.locator(`[data-job-acts] a[href="/admin/jobs/${JX}?tab=att"]`).count()) >= 1)
    await x.goto(ATT(JT, T0), { waitUntil: 'networkidle' }).catch(() => {})
    ok('다른 회사 대표: 우리 공고 출퇴근 탭에 버튼 줄·이름 없음', (await x.locator('[data-att-acts]').count()) === 0 && !/근무중618|끝남618|출근전618/.test(one(await x.locator('body').innerText().catch(() => ''))))
    await x.context().close()
    const f = await mk(O, { company: C1 }) // 회원이 아닌 회사 쿠키를 꾸밈
    await f.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' }).catch(() => {})
    l = await leakList(f)
    ok('회사 쿠키를 꾸며도: 우리 공고 버튼·이름 없음', l.acts === 0 && !/오늘 행사618|내일 행사618|다음 주 행사618/.test(l.body), JSON.stringify({ acts: l.acts }))
    await f.context().close()
    const s = await mk(N, { company: C2 }) // 같은 관리자가 다른 회사(C2)를 보는 중
    await s.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    l = await leakList(s)
    ok('같은 관리자가 C2를 보는 중: C1 공고 버튼 없음', l.acts === 0 && !/오늘 행사618/.test(l.body))
    await s.context().close()

    // ── 2. 공고 목록 '지금 할 일' 버튼 (360px) ──
    const a = await mk(N, { company: C1 })
    await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    const row = (jid) => a.locator(`.lg\\:hidden [data-job-acts]:has(a[href^="/admin/jobs/${jid}"])`)
    const acts = async (jid) => ({
      keys: await row(jid).getAttribute('data-job-acts').catch(() => null),
      labels: (await row(jid).locator('[data-job-act]').allInnerTexts().catch(() => [])).map((t) => one(t).replace(/\s*›$/, '')),
      hrefs: await row(jid).locator('[data-job-act]').evaluateAll((es) => es.map((e) => e.getAttribute('href'))).catch(() => []),
    })
    const t = await acts(JT)
    ok('오늘 행사: 출퇴근 보기 · 대기 1명 확정 · 서명 1명 알리기 (3개까지 · 집결 적기는 빠짐)', t.keys === 'att apps docs' && t.labels.join('|') === '출퇴근 보기|대기 1명 확정|서명 1명 알리기', JSON.stringify(t))
    ok('오늘 행사: 버튼마다 그 탭으로 바로', t.hrefs.join(' ') === [`/admin/jobs/${JT}?tab=att`, `/admin/jobs/${JT}?tab=apps`, `/admin/jobs/${JT}?tab=docs`].join(' '))
    const fj = await acts(JF)
    ok('내일 행사: 서명 1명 알리기 · 집결 장소 적기 (→ 수정 화면 #meeting_point)', fj.keys === 'docs meet' && fj.labels.join('|') === '서명 1명 알리기|집결 장소 적기' && fj.hrefs[1] === `/admin/jobs/${JF}/edit#meeting_point`, JSON.stringify(fj))
    ok('내일 행사 서명 버튼은 빨강', /bg-rose-50/.test((await row(JF).locator('[data-job-act="docs"]').getAttribute('class')) ?? ''))
    const g = await acts(JG)
    ok('다 찬 공고: 대기 1명 결과 알림 · 서명 1명 알리기 (흰 바탕)', g.keys === 'apps docs' && g.labels.join('|') === '대기 1명 결과 알림|서명 1명 알리기' && /bg-white/.test((await row(JG).locator('[data-job-act="docs"]').getAttribute('class')) ?? ''), JSON.stringify(g))
    // 버튼은 카드 링크 밖 (카드 바로 다음) · 카드·배지는 그대로
    ok('버튼 줄은 카드 링크 밖 (링크 안에 링크 없음)', (await a.locator('a [data-job-acts], a a[data-job-act]').count()) === 0 && (await a.locator(`.lg\\:hidden a.card-link[href="/admin/jobs/${JT}"] + [data-job-acts]`).count()) === 1)
    ok('카드 배지 그대로 (대기 1명)', /대기 1명/.test(one(await a.locator(`.lg\\:hidden a.card-link[href="/admin/jobs/${JT}"]`).innerText())))
    const bh = await row(JT).locator('[data-job-act]').evaluateAll((es) => es.map((e) => Math.round(e.getBoundingClientRect().height)))
    ok('버튼 높이 36px 이상 (누르기 쉬움)', bh.length === 3 && bh.every((h) => h >= 36), JSON.stringify(bh))
    ok('버튼 눌림 움직임 0.15초', /0\.15s/.test(await css(row(JT).locator('[data-job-act]').first(), 'transitionDuration')))
    // 받침이 카드 바로 밑에 붙음 (위 틈 0 · 다음 카드와는 10px 넘게) · 버튼이 줄을 꽉 채움
    const geo = await row(JT).evaluate((el) => {
      const card = el.previousElementSibling.getBoundingClientRect(), tray = el.getBoundingClientRect()
      const next = el.nextElementSibling?.getBoundingClientRect()
      const pad = parseFloat(getComputedStyle(el).paddingRight)
      const bs = [...el.querySelectorAll('[data-job-act]')].map((b) => b.getBoundingClientRect())
      const rows = [...new Set(bs.map((b) => Math.round(b.top)))]
      const full = rows.every((t) => Math.abs(Math.max(...bs.filter((b) => Math.round(b.top) === t).map((b) => b.right)) - (tray.right - pad - 1)) < 2.5)
      return { top: Math.round(tray.top - card.bottom), below: next ? Math.round(next.top - tray.bottom) : 99, inset: Math.round(tray.left - card.left), rows: rows.length, full }
    })
    ok('버튼 받침이 카드 바로 밑에 붙음 (위 틈 0 · 다음 카드와 10px 넘게 · 카드보다 조금 좁게)', Math.abs(geo.top) <= 1 && geo.below >= 10 && geo.inset >= 8, JSON.stringify(geo))
    ok('버튼이 줄마다 꽉 참 (360px에서 3개면 두 줄)', geo.full && geo.rows === 2, JSON.stringify(geo))
    ok('360px: 공고 목록 옆으로 안 밀림', await noSide(a))
    if (SHOTS) await row(JT).scrollIntoViewIfNeeded().then(() => a.screenshot({ path: `${SHOTS}/618-list.png` })).catch(() => {})
    // 지난 공고 탭: 지급 전이면 '정산 n명' (→ 정산 탭)
    await a.goto(`${D}/admin/jobs?tab=past`, { waitUntil: 'networkidle' })
    const pj = await acts(JP)
    ok('지난 공고(지급 전): 정산 1명 (→ 정산 탭 · 빨강)', pj.keys === 'pay' && pj.labels[0] === '정산 1명' && pj.hrefs[0] === `/admin/jobs/${JP}?tab=pay` && /bg-rose-50/.test((await row(JP).locator('[data-job-act="pay"]').getAttribute('class')) ?? ''), JSON.stringify(pj))
    ok('360px: 지난 공고 탭 옆으로 안 밀림', await noSide(a))
    await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    // 누르면 그 탭으로
    await row(JT).locator('[data-job-act="apps"]').click()
    await a.waitForURL((u) => u.pathname === `/admin/jobs/${JT}` && u.searchParams.get('tab') === 'apps', { timeout: 15000 }).catch(() => {})
    ok('\'대기 1명 확정\'을 누르면 그 공고 지원자 탭', new URL(a.url()).searchParams.get('tab') === 'apps')

    // ── 3. 출퇴근 탭 사람 카드 버튼 줄 (360px) ──
    await a.goto(ATT(JT, T0), { waitUntil: 'networkidle' })
    await a.locator(`#att-${P1} [data-att-acts]`).waitFor({ timeout: 15000 }).catch(() => {})
    const r1 = await rowShape(a, P1)
    ok('근무 중: 기록 수정 · 🤒 먼저 귀가 · 귀가 조치', r1.keys.join(' ') === 'rec sick dismiss' && r1.texts.join('|') === '기록 수정|🤒 먼저 귀가|귀가 조치', JSON.stringify(r1))
    ok('근무 중: 한 줄 · 같은 너비 · 사이 6px · 양끝 맞음 · 글자가 칸 안에', r1.same && r1.gaps && r1.ends && r1.fit, JSON.stringify(r1))
    const r2 = await rowShape(a, P2)
    ok('끝남: 기록 보기 · 수정 (한 칸 · 꽉 참)', r2.keys.join(' ') === 'rec' && r2.texts[0] === '기록 보기 · 수정' && r2.ends && r2.fit, JSON.stringify(r2))
    const r3 = await rowShape(a, P3)
    ok('출근 전: 출퇴근 등록 · 🤒 못 와요 (같은 너비)', r3.keys.join(' ') === 'add sickday' && r3.texts.join('|') === '출퇴근 등록|🤒 못 와요' && r3.same && r3.gaps && r3.ends && r3.fit, JSON.stringify(r3))
    ok('처음엔 다 닫혀 있음', !(await isOpen(a.locator(`#att-${P1} [data-att-sick-fold]`))) && !(await isOpen(a.locator(`#att-${P1} [data-att-rec-fold]`))))
    // 누르면 그 칸만 · 한 사람 안에서 하나만
    const sick = a.locator(`#att-${P1} [data-att-sick]`)
    const colorClosed = await css(sick, 'color')
    await sick.click()
    await a.waitForTimeout(350)
    const title = a.locator(`#att-${P1} [data-att-sick-fold] [data-att-act-title]`)
    const sb = await sick.boundingBox(), tb = await title.boundingBox().catch(() => null)
    ok('\'🤒 먼저 귀가\'를 누르면 그 칸이 버튼 아래에 펼침 + 예전 제목 한 줄', (await isOpen(a.locator(`#att-${P1} [data-att-sick-fold]`))) === true && one(await title.innerText().catch(() => '')) === '🤒 아프거나 사정이 있어 먼저 귀가' && !!tb && tb.y >= sb.y + sb.height - 1)
    ok('눌린 버튼은 흰 글 (진한 색)', (await css(sick, 'color')) === 'rgb(255, 255, 255)' && colorClosed !== 'rgb(255, 255, 255)', `${colorClosed} → ${await css(sick, 'color')}`)
    ok('펼쳐도 버튼 줄은 제자리', Math.abs(((await sick.boundingBox())?.y ?? 0) - sb.y) < 1.5)
    if (SHOTS) await a.locator(`#att-${P1}`).screenshot({ path: `${SHOTS}/618-att.png` }).catch(() => {})
    // 다른 사람 칸을 열어 둠 → 이 사람 칸을 바꿔도 그대로
    await a.locator(`#att-${P3} [data-att-add-btn]`).click()
    await a.waitForTimeout(350)
    await a.locator(`#att-${P1} [data-att-dismiss]`).click()
    await a.waitForTimeout(350)
    ok('\'귀가 조치\'를 누르면 먼저 귀가 칸은 닫히고 귀가 조치 칸만', (await isOpen(a.locator(`#att-${P1} [data-att-dismiss-fold]`))) === true && (await isOpen(a.locator(`#att-${P1} [data-att-sick-fold]`))) === false)
    ok('다른 사람(출근 전) 출퇴근 등록 칸은 그대로 열림', (await isOpen(a.locator(`#att-${P3} details:has([data-att-add-btn])`))) === true)
    await a.locator(`#att-${P1} [data-att-dismiss]`).click()
    await a.waitForTimeout(350)
    ok('다시 누르면 닫힘', (await isOpen(a.locator(`#att-${P1} [data-att-dismiss-fold]`))) === false)
    await a.locator(`#att-${P1} [data-att-rec]`).click()
    await a.waitForTimeout(350)
    ok('\'기록 수정\'을 누르면 앱 기록·고치는 칸이 나옴', (await isOpen(a.locator(`#att-${P1} [data-att-rec-fold]`))) === true && /앱 기록/.test(one(await a.locator(`#att-${P1} [data-att-rec-fold]`).innerText())))
    ok('버튼 눌림 움직임 0.15초', /0\.15s/.test(await css(sick, 'transitionDuration')))
    ok('360px: 출퇴근 탭 옆으로 안 밀림 (칸을 펼쳐도)', await noSide(a))
    // &fix=사람 → 펼친 채로
    await a.goto(ATT(JT, T0, `&fix=${P2}#att-${P2}`), { waitUntil: 'networkidle' })
    ok('&fix=끝난 사람 → 그 사람 기록 칸이 펼친 채로', (await isOpen(a.locator(`#att-${P2} [data-att-rec-fold]`))) === true && (await isOpen(a.locator(`#att-${P1} [data-att-rec-fold]`))) === false)
    await a.goto(ATT(JT, T0, `&fix=${P3}#att-${P3}`), { waitUntil: 'networkidle' })
    ok('&fix=출근 전 사람 → 출퇴근 등록 칸이 펼친 채로', (await a.locator(`#att-${P3} [data-att-add="open"]`).count()) === 1 && (await isOpen(a.locator(`#att-${P3} [data-att-add="open"]`))) === true)
    // 앞으로 올 날
    await a.goto(ATT(JF, T1), { waitUntil: 'networkidle' })
    await a.locator(`#att-${P4} [data-att-acts]`).waitFor({ timeout: 15000 }).catch(() => {})
    const r4 = await rowShape(a, P4)
    ok('내일: 🤒 못 와요 (한 칸) + \'수기 등록은 그날부터\'', r4.keys.join(' ') === 'sickday' && r4.texts[0] === '🤒 못 와요' && r4.ends && /수기 등록은 그날부터/.test(one(await a.locator(`#att-${P4} [data-att-add-later]`).innerText().catch(() => ''))), JSON.stringify(r4))
    ok('360px: 내일 출퇴근 탭 옆으로 안 밀림', await noSide(a))
    await a.context().close()

    // ── 4. 넓은 화면: 표 '할 일' 칸 ──
    const w = await mk(N, { company: C1, width: 1280 })
    await w.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    ok('넓은 화면: 표에 \'할 일\' 칸 (날짜 묶음마다)', (await w.locator('table th', { hasText: /^할 일$/ }).count()) >= 1 && (await w.locator('table th', { hasText: /^할 일$/ }).first().isVisible()))
    const tr = w.locator(`table tr:has(a[href="/admin/jobs/${JT}"])`).first()
    ok('넓은 화면: 오늘 행사 줄에 같은 버튼 (출퇴근 보기 · 대기 1명 확정 · 서명 1명 알리기)', (await tr.locator('[data-job-acts]').getAttribute('data-job-acts').catch(() => null)) === 'att apps docs' && (await tr.locator('[data-job-act="att"]').isVisible().catch(() => false)))
    await w.context().close()

    // ── 5. 움직임 줄이기 ──
    const rm = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await rm.goto(ATT(JT, T0), { waitUntil: 'networkidle' })
    const still = async (loc) => { const pr = await css(loc, 'transitionProperty'); const du = parseFloat(await css(loc, 'transitionDuration')); return pr === 'none' || du <= 0.01 }
    ok('움직임 줄이기: 출퇴근 탭 버튼 눌림 움직임 없음', await still(rm.locator(`#att-${P1} [data-att-sick]`)))
    await rm.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    ok('움직임 줄이기: 공고 목록 버튼 눌림 움직임 없음', await still(rm.locator(`.lg\\:hidden [data-job-act]`).first()))
    await rm.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const jid of jobs) for (const y of ((await rest(`attendance?job_id=eq.${jid}`)) ?? [])) await rest(`attendance?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of atts) await rest(`attendance?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of apps) await rest(`applications?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of docs) await rest(`signed_docs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('messages')) ?? []).filter((m) => jobs.includes(m.job_id) || PS.includes(m.thread_user_id))) await rest(`messages?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const u of [...PS, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const y of [C2, C3]) { await rest(`audit_logs?company_id=eq.${y}`, 'DELETE').catch(() => {}); await rest(`companies?id=eq.${y}`, 'DELETE').catch(() => {}) }
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch618: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
