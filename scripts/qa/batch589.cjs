// 묶음 589 (정기 개선 2026-12-18 02:35 KST) — 회사 분리 점검 39
// · '보통 답 시간'은 회사마다 따로 (우리 회사 C1: 30분씩 3건 → 1시간 · 둘째 C2: 10시간씩 3건 → 10시간)
//   - 근무자 '확정 대기' 카드: 같은 사람의 C1·C2 지원이 각 회사 값으로 (3시간 기다림 → C1은 '늦어지는 중' · C2는 그대로)
//   - 관리자 홈: C2 관리자는 C2 값으로 (3시간 기다림은 주황 아님 · 12시간은 주황) · C1 관리자는 C1 값 (3시간은 주황)
//   - 홈 '보통 n 내 답변'도 각 회사 값 · 다른 회사 지원자는 안 보임
// · 다른 회사 관리자가 C1 공고 지원자 탭(?tab=apps&day=)을 열면 없는 화면 · C1 지원자 이름 없음
// · '지금 보낼 버튼' 반대 방향: C1이 오늘 같은 사람에게 보낸 근무 시작 버튼 · 그 사람이 C1에 보낸 '근무 시작을 못 눌렀어요'는
//   C2 칩을 '보냄'으로 바꾸거나 없애지 않음 · C2가 보내면 C2 대화(company_id C2)에만 · C1 화면엔 칩·안내 없음
//   - 대조: 그 사람이 C2에 '근무 시작을 못 눌렀어요'를 보내면 C2 칩이 사라짐
// · 360px 옆으로 안 밀림 · 자바스크립트 오류 없음
// node scripts/qa/batch589.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5890000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), A2 = id('aaaaaaaa', 1)
const X = id('bbbbbbbb', 1), P = id('bbbbbbbb', 2), Q = id('bbbbbbbb', 3), R = id('bbbbbbbb', 4)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(11, 16)
const minAgo = (n) => new Date(Date.now() - n * 60e3).toISOString()
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  // 시작 '20분 전' · 나중 공고 '1시간 반 뒤'로 잡으므로 01:00 전·22:00 뒤면 기다림
  while (kHM() >= '22:00' || kHM() < '01:00') await sleep(15000)
  const today = kday(0)
  const at = new Date(Date.now() - 20 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const coName = { [C1]: c1.company_name, [C2]: '둘째회사오팔구' }
  await rest('companies', 'POST', { ...c1, id: C2, company_name: coName[C2], verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5891', created_at: at })
  await rest('users', 'POST', { ...ua, id: A2, name: '둘째관리자589', phone: '01058900099', is_super: false, created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: A2, role: 'owner', created_at: at })
  const people = [[X, '지난결과오팔구'], [P, '대기오팔구'], [Q, '미출근오팔구'], [R, '늦은대기오팔구']]
  for (const [k, [u, n]] of people.entries()) await rest('users', 'POST', { ...ub, id: u, name: n, phone: `0105890000${k + 1}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const user = (u) => ({ id: u, name: people.find((x) => x[0] === u)?.[1] ?? 'x', phone: '0', photo_at: null, member_type: 'worker' })
  const jobs = new Map()
  const job = async (n, co, title, s, e, extra = {}) => {
    const jid = id('cccccccc', n)
    const row = { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: s, end_date: e, start_time: '10:00:00', end_time: '18:00:00', lat: null, lng: null, gps_required: false, pay_day: null, required_docs: [], created_at: at, ...extra }
    await rest('jobs', 'POST', { ...row, applications: [], attendance: [] })
    jobs.set(jid, row)
    return jid
  }
  const app = async (n, jid, u, status, created, decided = null) => {
    const full = jobs.get(jid)
    await rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: jid, company_id: full.company_id, user_id: u, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: decided, held_at: null, created_at: created, job: full, user: user(u) })
    return id('eeeeeeee', n)
  }
  // 회사별 '보통 답 시간' (X의 지난 지원 결과) — C1: 30분씩 3건 · C2: 600분씩 3건
  const decided = async (n, co, mins, k) => {
    const jid = await job(n, co, `지난589 ${n}`, kday(-5), kday(-5))
    const made = Date.now() - (6 + k) * 864e5
    await app(n, jid, X, k % 2 ? 'rejected' : 'approved', new Date(made).toISOString(), new Date(made + mins * 60e3).toISOString())
  }
  for (const k of [0, 1, 2]) await decided(100 + k, C1, 30, k)
  for (const k of [0, 1, 2]) await decided(110 + k, C2, 600, k)
  // P: C1·C2에 3시간 전 지원 (확정 대기) · R: C2에 12시간 전 지원
  const PA1 = await app(1, await job(1, C1, '대기589 첫째', kday(4), kday(4)), P, 'applied', minAgo(180))
  const PA2 = await app(2, await job(2, C2, '대기589 둘째', kday(5), kday(5)), P, 'applied', minAgo(180))
  const RA2 = await app(3, await job(3, C2, '대기589 둘째오래', kday(6), kday(6)), R, 'applied', minAgo(720))
  // Q: C2 오늘 공고(20분 전 시작) 확정 · 미출근 / C1 오늘 공고(1시간 반 뒤 시작) 확정
  const START = kHM(Date.now() - 20 * 60e3)
  const LATER = kHM(Date.now() + 90 * 60e3)
  const JQ2 = await job(20, C2, '시작지남589 둘째', today, today, { start_time: `${START}:00`, end_time: '23:59:00' })
  const JQ1 = await job(21, C1, '나중589 첫째', today, today, { start_time: `${LATER}:00`, end_time: '23:59:00' })
  await app(20, JQ2, Q, 'approved', minAgo(2 * 1440), minAgo(2 * 1440))
  await app(21, JQ1, Q, 'approved', minAgo(2 * 1440), minAgo(2 * 1440))
  let mid = 5890000
  const msg = (u, body, { co, job = null, mins = 5, admin = null }) => ({ id: ++mid, thread_user_id: u, sender_id: admin ?? u, from_admin: !!admin, job_id: job, company_id: co, body, read_at: null, created_at: minAgo(mins), user: user(u), job: job ? jobs.get(job) : null })
  // C1 관리자가 오늘 Q에게 근무 시작 버튼을 보냄 · Q가 C1에 '근무 시작을 못 눌렀어요'를 보냄 (C2 칩에는 안 셈)
  await rest('messages', 'POST', msg(Q, '현장에 도착했으면 눌러 주세요\n::b:clock-in::', { co: C1, mins: 6, admin: A }))
  await rest('messages', 'POST', msg(Q, '오늘 출근했는데 근무 시작을 못 눌렀어요. 기록 부탁드려요.', { co: C1, job: JQ1, mins: 4 }))
  const IN_LEAD = `시작 시각(${START})이 지났어요. 현장에 도착했으면 아래 버튼을 눌러 근무 시작을 해 주세요.`
  const T0 = new Date().toISOString()

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.removeItem('me-wait-co') } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, path) => { const r = await p.goto(D + path); await p.waitForLoadState('networkidle').catch(() => {}); return r }
  const rep = (p, aid) =>
    p.evaluate((aid) => {
      const card = document.getElementById(`wait-${aid}`)
      if (!card) return 'nocard'
      const e = card.querySelector('[data-wait-reply]')
      if (!e) return null
      return { kind: e.getAttribute('data-wait-reply'), text: e.querySelector('[data-wait-reply-text]')?.textContent.replace(/\s+/g, ' ').trim(), late: e.querySelector('[data-wait-reply-late]')?.textContent.trim() ?? null }
    }, aid)
  const slowOf = (p, uid) =>
    p.evaluate((uid) => {
      const n = document.querySelector(`a[href="/admin/workers/${uid}"]`)
      const t = n?.closest('.card')?.querySelector('[title^="지원한 때"]')
      return t ? { slow: t.hasAttribute('data-pending-slow'), title: t.getAttribute('title') } : null
    }, uid)
  const chip = (p) => p.locator('[data-suggest-button]')

  try {
    // ── 1. 근무자 P: 같은 사람의 두 회사 지원이 각 회사 값으로 ──
    const p = await mk(P)
    await open(p, '/me')
    const r1 = await rep(p, PA1), r2 = await rep(p, PA2)
    ok("C1 지원(보통 1시간 · 3시간 기다림): '이 회사는 보통 1시간 안에 답해요' + '늦어지는 중'", r1?.kind === 'late' && r1.text === '이 회사는 보통 1시간 안에 답해요' && r1.late === '늦어지는 중', JSON.stringify(r1))
    ok("C2 지원(보통 10시간): '이 회사는 보통 10시간 안에 답해요' · 늦음 아님 (C1 값이 안 섞임)", r2?.kind === 'ok' && r2.text === '이 회사는 보통 10시간 안에 답해요' && !r2.late, JSON.stringify(r2))
    ok('근무자 360px 옆 밀림 없음', await noSide(p))
    if (SHOTS) {
      await p.locator(`#wait-${PA1}`).evaluate((x) => x.scrollIntoView({ block: 'start' })).catch(() => {})
      await p.evaluate(() => scrollBy(0, -70))
      await sleep(400)
      await p.screenshot({ path: `${SHOTS}/589-worker-two.png` })
    }
    await p.context().close()

    // ── 2. 관리자 홈: 회사마다 자기 값 ──
    const a2 = await mk(A2)
    await open(a2, '/admin')
    const line2 = one(await a2.locator('text=/보통 \\S+ 내 답변/').first().textContent().catch(() => ''))
    const sP2 = await slowOf(a2, P), sR2 = await slowOf(a2, R)
    ok("C2 홈 '보통 10시간 내 답변' (C1 값 아님)", line2.includes('보통 10시간 내 답변'), line2)
    ok('C2 홈: 3시간 기다린 P는 주황 아님 (C1 값이면 주황)', sP2 && !sP2.slow && sP2.title === '지원한 때', JSON.stringify(sP2))
    ok('C2 홈: 12시간 기다린 R은 주황 · 보통 10시간 (대조)', sR2?.slow === true && sR2.title.includes('보통 10시간 안에'), JSON.stringify(sR2))
    const body2 = await a2.locator('body').innerText()
    ok('C2 홈에 C1 공고(대기589 첫째)·C1 지원 없음', !body2.includes('대기589 첫째'))
    ok('C2 관리자 360px 옆 밀림 없음', await noSide(a2))
    // ── 3. C2 관리자가 C1 공고 지원자 탭 (?tab=apps&day=) → 없는 화면 ──
    const res = await open(a2, `/admin/jobs/${id('cccccccc', 1)}?tab=apps&day=${kday(4)}`)
    const bodyX = await a2.locator('body').innerText()
    // 불러오는 화면(loading.tsx)이 먼저 나가서 상태 코드는 200일 수 있음 → 화면 글로 확인
    const gone = (t, st) => (st === 404 || t.includes('찾는 화면이 없어요'))
    ok('C2 관리자 → C1 공고 지원자 탭: 없는 화면 · C1 지원자 이름·공고 이름 없음', gone(bodyX, res?.status()) && !bodyX.includes('대기오팔구') && !bodyX.includes('대기589 첫째'), String(res?.status()))
    const resJ = await open(a2, `/admin/jobs/${JQ1}?tab=att`)
    const bodyJ = await a2.locator('body').innerText()
    ok('C2 관리자 → C1 오늘 공고 출근 탭: 없는 화면 · Q 이름·공고 이름 없음', gone(bodyJ, resJ?.status()) && !bodyJ.includes('나중589') && !bodyJ.includes('미출근오팔구'), String(resJ?.status()))
    await a2.context().close()

    const a1 = await mk(A)
    await open(a1, '/admin')
    const line1 = one(await a1.locator('text=/보통 \\S+ 내 답변/').first().textContent().catch(() => ''))
    const sP1 = await slowOf(a1, P), sR1 = await slowOf(a1, R)
    ok("C1 홈 '보통 1시간 내 답변'", line1.includes('보통 1시간 내 답변'), line1)
    ok('C1 홈: 3시간 기다린 P(C1 지원)는 주황 (C1 값)', sP1?.slow === true && sP1.title.includes('보통 1시간 안에'), JSON.stringify(sP1))
    ok('C1 홈에 C2 지원자 R 없음 · C2 공고 없음', sR1 === null && !(await a1.locator('body').innerText()).includes('둘째오래'), JSON.stringify(sR1))
    await a1.context().close()

    // ── 4. '지금 보낼 버튼' 반대 방향 ──
    const b2 = await mk(A2)
    await open(b2, `/admin/chat/${Q}`)
    await chip(b2).waitFor({ timeout: 15000 }).catch(() => {})
    const k2 = await chip(b2).getAttribute('data-suggest-button').catch(() => null)
    ok("C2 대화: '근무 시작 버튼 보내기' 칩 (C1이 보낸 버튼·C1에 보낸 '못 눌렀어요'는 안 셈)", k2 === 'clock-in' && one(await chip(b2).innerText().catch(() => '')) === '근무 시작 버튼 보내기', String(k2))
    ok('C2 칩: 보냄 표시 없음', (await chip(b2).getAttribute('data-suggest-sent').catch(() => 'x')) === null)
    const t2 = await b2.locator('body').innerText()
    ok('C2 대화에 C1 메시지(현장에 도착했으면…·못 눌렀어요) 안 보임', !t2.includes('현장에 도착했으면 눌러 주세요') && !t2.includes('근무 시작을 못 눌렀어요'))
    ok('C2 대화 360px 옆 밀림 없음', await noSide(b2))
    if (SHOTS) await b2.screenshot({ path: `${SHOTS}/589-c2-chip.png` }).catch(() => {})
    await chip(b2).click()
    await b2.locator('[data-suggest-sent]').waitFor({ timeout: 15000 }).catch(() => {})
    const sent = ((await rest(`messages?thread_user_id=eq.${Q}`)) ?? []).filter((m) => m.from_admin && m.created_at >= T0)
    ok('C2 칩 누르면 C2 대화로만 보냄 (company_id C2 · 보낸 사람 C2 관리자)', sent.length === 1 && sent[0].company_id === C2 && sent[0].sender_id === A2 && sent[0].body === `${IN_LEAD}\n::b:clock-in::`, JSON.stringify(sent.map((m) => [m.company_id === C2, m.sender_id === A2, m.body.slice(0, 30)])))
    ok("C2 칩: '✓ HH:MM 보냄'", /^✓ \d\d:\d\d 보냄/.test(one(await chip(b2).innerText().catch(() => ''))), one(await chip(b2).innerText().catch(() => '')))

    const b1 = await mk(A)
    await open(b1, `/admin/chat/${Q}`)
    const t1 = await b1.locator('body').innerText()
    ok('C1 대화: 칩 없음 (C1 근무는 아직 시작 전) · C2가 보낸 안내 안 보임', (await chip(b1).count()) === 0 && !t1.includes(IN_LEAD.slice(0, 18)), String(await chip(b1).count()))
    await b1.context().close()

    // 대조: Q가 C2에 '근무 시작을 못 눌렀어요'를 보내면 C2 칩이 사라짐
    await rest('messages', 'POST', msg(Q, '오늘 출근했는데 근무 시작을 못 눌렀어요. 기록 부탁드려요.', { co: C2, job: JQ2, mins: 0 }))
    await open(b2, `/admin/chat/${Q}`)
    ok("대조: Q가 C2에 '못 눌렀어요'를 보내면 C2 칩 없음", (await chip(b2).count()) === 0)
    await b2.context().close()

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
