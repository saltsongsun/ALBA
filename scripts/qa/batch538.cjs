// 묶음 538 (✏️ 정기 개선 2026-12-11 15:35 KST)
// 기능 · 관리자 공고 목록(진행·예정) 카드·넓은 화면 표에 '서명 안 함 n명'
//   · 서류를 받고 아직 서명 안 한 사람 수 (같은 사람 서류 여러 장은 1명 · 서명 끝난 서류는 안 셈)
//   · 오늘·내일 근무 공고는 빨강 · 그 밖엔 회색 · 종이·외부 계약 공고는 없음 · 지난 공고 탭엔 없음
//   · 이 회사 서류만 · 다른 회사 관리자는 제 공고 배지만 (우리 회사 공고·배지는 안 보임)
//   · 서명하면 숫자가 줄고, 다 서명하면 배지가 사라짐
// 디자인 · 공고 목록 카드·관리자 홈 '진행·예정 공고' 칸 막대에 대기 칸 (관리자 홈 '인원이 모자라요'와 같은 모양)
//   · 확정(진한 칸) · 대기(연한 칸 + 안쪽 테두리, 남은 자리까지만) · 빈 칸 · 읽어 주는 글 '5명 중 1명 · 대기 2명'
//   · 다 찬 공고는 대기 칸 없음 · 예전 글·배지('대기 n명' · '확정 1/5명')는 그대로
//   · 배지·대기 칸 0.25초 톡 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch538.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const AP = '33333333-0000-4000-8000-000000000011'
const BASE_DOC = 'dddddddd-0000-4000-8000-000000000004'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5380000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), M2 = id('aaaaaaaa', 1), U2 = id('bbbbbbbb', 1)
const J2 = id('cccccccc', 1), J4 = id('cccccccc', 2), J5 = id('cccccccc', 3), J6 = id('cccccccc', 4), JX = id('cccccccc', 5)
const DOCS = Array.from({ length: 9 }, (_, i) => id('dddddddd', i + 1))
const [DA, DB, DC, DD, DE, , DG, DH] = DOCS
const T2 = '내일 서명538', T4 = '다음주 서명538', T5 = '종이계약538', T6 = '다 참538', TX = '둘째회사 공고538'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)

;(async () => {
  // 자정 바로 앞이면 '오늘·내일'이 테스트 중에 바뀜 → 넘어갈 때까지 기다림
  while (kHM() >= '23:55') await new Promise((r) => setTimeout(r, 15000))
  const tomorrow = kday(1), later = kday(5)
  const at = new Date(Date.now() - 5 * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const [d1] = await rest(`signed_docs?id=eq.${BASE_DOC}`)
  const embed = (approved, applied) => [...Array(approved).fill({ status: 'approved' }), ...Array(applied).fill({ status: 'applied' })]
  const job = (o) => ({ ...jb, company_id: C1, start_time: '09:00:00', end_time: '18:00:00', status: 'open', hidden_fields: [], required_docs: [], attendance: [], created_at: at, ...o })
  const doc = (o) => ({ ...d1, status: 'pending', signed_at: null, created_at: at, company_id: C1, ...o })

  // 우리 회사(C1)
  //   J2 내일 · 5명 모집 · 확정 1 · 대기 2 · 서명 안 함: W(1장) + 김지원(2장) = 2명 · 서명 끝난 U2는 안 셈
  //   J4 5일 뒤 · 서명 안 함 W 1명 → 회색
  //   J5 5일 뒤 · 종이 계약 · 서명 대기 서류가 있어도 배지 없음
  //   J6 5일 뒤 · 1명 모집에 확정 1 · 대기 1 → 다 참 (대기 칸 없음)
  await rest('jobs', 'POST', job({ id: J2, title: T2, start_date: tomorrow, end_date: tomorrow, headcount: 5, applications: embed(1, 2) }))
  await rest('jobs', 'POST', job({ id: J4, title: T4, start_date: later, end_date: later, headcount: 3, applications: embed(0, 0) }))
  await rest('jobs', 'POST', job({ id: J5, title: T5, start_date: later, end_date: later, headcount: 3, contract_method: 'paper', applications: embed(0, 0) }))
  await rest('jobs', 'POST', job({ id: J6, title: T6, start_date: later, end_date: later, headcount: 1, applications: embed(1, 1) }))
  await rest('signed_docs', 'POST', doc({ id: DA, job_id: J2, user_id: W }))
  await rest('signed_docs', 'POST', doc({ id: DB, job_id: J2, user_id: AP, title: '근로계약서' }))
  await rest('signed_docs', 'POST', doc({ id: DC, job_id: J2, user_id: AP, title: '서약서' }))
  await rest('signed_docs', 'POST', doc({ id: DD, job_id: J2, user_id: U2, status: 'signed', signed_at: at }))
  await rest('signed_docs', 'POST', doc({ id: DE, job_id: J4, user_id: W }))
  await rest('signed_docs', 'POST', doc({ id: DG, job_id: J5, user_id: W }))

  // 다른 회사 C2 (대표 M2) · 5일 뒤 공고 JX · 서명 안 함 U2 1명
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째오삼팔', verified: true, seal_image: null, join_code: 'ZZZZ5381', created_at: at })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘째대표538', phone: '01053800001', is_super: false })
  await rest('users', 'POST', { ...ub, id: U2, name: '둘째근무자538', phone: '01053800002' })
  await rest('company_members', 'POST', { company_id: C2, user_id: M2, role: 'owner', created_at: at })
  await rest('jobs', 'POST', job({ id: JX, company_id: C2, company: { company_name: '주식회사 둘째오삼팔' }, title: TX, start_date: later, end_date: later, headcount: 2, applications: embed(0, 0) }))
  await rest('signed_docs', 'POST', doc({ id: DH, job_id: JX, user_id: U2, company_id: C2 }))

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion, wide } = {}) => {
    const ctx = await b.newContext({ ...(wide ? { viewport: { width: 1280, height: 900 } } : { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 } }), locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const anim = (l) => l.evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName} ${s.animationDuration}` }).catch(() => '')
  const list = async (p, q = '') => {
    await p.goto(`${D}/admin/jobs${q}`, { waitUntil: 'networkidle' })
    await p.locator('a.card-link, table').first().waitFor({ timeout: 15000 }).catch(() => {})
  }
  const card = (p, jid) => p.locator(`a.card-link[href="/admin/jobs/${jid}"]`).first()

  try {
    // ── 1. 공고 목록 (휴대폰 카드): '서명 안 함 n명' ──
    const a = await mk(A)
    await list(a)
    const u2 = card(a, J2).locator('[data-job-unsigned]')
    ok("내일 공고: '서명 안 함 2명' (한 사람 여러 장은 1명 · 서명 끝난 사람은 안 셈)", one(await u2.textContent().catch(() => '')) === '서명 안 함 2명' && (await u2.getAttribute('data-job-unsigned').catch(() => '')) === '2', one(await u2.textContent().catch(() => '')))
    ok('내일 공고 배지는 빨강', ((await u2.getAttribute('class').catch(() => '')) ?? '').includes('bg-rose-50'))
    const u0 = card(a, J).locator('[data-job-unsigned]')
    ok("오늘 공고: '서명 안 함 1명' 빨강", one(await u0.textContent().catch(() => '')) === '서명 안 함 1명' && ((await u0.getAttribute('class').catch(() => '')) ?? '').includes('bg-rose-50'), one(await u0.textContent().catch(() => '')))
    const u4 = card(a, J4).locator('[data-job-unsigned]')
    ok("5일 뒤 공고: '서명 안 함 1명' 회색", one(await u4.textContent().catch(() => '')) === '서명 안 함 1명' && ((await u4.getAttribute('class').catch(() => '')) ?? '').includes('bg-gray-100'), `${one(await u4.textContent().catch(() => ''))} / ${await u4.getAttribute('class').catch(() => '')}`)
    ok('종이 계약 공고: 배지 없음', (await card(a, J5).count()) === 1 && (await card(a, J5).locator('[data-job-unsigned]').count()) === 0)
    ok('다른 회사 공고는 목록에 없음', (await card(a, JX).count()) === 0 && !(await a.locator('body').innerText()).includes(TX))
    ok("예전 배지 그대로: '대기 2명'", (await card(a, J2).locator('span.badge', { hasText: /^대기 2명$/ }).count()) === 1)
    ok('배지 0.25초 톡', (await anim(u2)) === 'pop 0.25s', await anim(u2))

    // ── 2. 카드 칸 막대: 확정 1 · 대기 2 · 빈 2 ──
    const bar = card(a, J2).locator('[role="img"][aria-label*="명 중"]').first()
    ok('막대 5칸 · 확정 1칸 · 대기 2칸', (await bar.getAttribute('data-slots').catch(() => '')) === '5' && (await bar.getAttribute('data-filled').catch(() => '')) === '1' && (await bar.getAttribute('data-wait').catch(() => '')) === '2' && (await bar.locator('[data-wait-slot]').count()) === 2)
    ok("읽어 주는 글 '5명 중 1명 · 대기 2명'", (await bar.getAttribute('aria-label').catch(() => '')) === '5명 중 1명 · 대기 2명', await bar.getAttribute('aria-label').catch(() => ''))
    ok("막대 옆 글 그대로 '확정 1/5명'", one(await card(a, J2).locator('span.shrink-0.tabular-nums').first().textContent().catch(() => '')) === '확정 1/5명', one(await card(a, J2).locator('span.shrink-0.tabular-nums').first().textContent().catch(() => '')))
    const cs = await bar.locator('> span').evaluateAll((s) => s.map((e) => getComputedStyle(e).backgroundColor))
    ok('확정 · 대기 · 빈 칸 색이 서로 다름', cs.length === 5 && new Set([cs[0], cs[1], cs[4]]).size === 3 && cs[1] === cs[2], JSON.stringify(cs))
    ok('대기 칸 톡 0.25초', (await anim(bar.locator('[data-wait-slot]').first())) === 'pop 0.25s', await anim(bar.locator('[data-wait-slot]').first()))
    const full = card(a, J6).locator('[role="img"][aria-label*="명 중"]').first()
    ok("다 찬 공고: 대기 칸 없음 · '✓ 다 참' 그대로", (await full.getAttribute('data-wait').catch(() => 'x')) === null && (await full.locator('[data-wait-slot]').count()) === 0 && (await card(a, J6).locator('[data-job-full]').count()) === 1)
    const geo = await card(a, J2).evaluate((el) => { const r = el.getBoundingClientRect(); return { right: Math.round(r.right), vw: innerWidth, badgesRight: Math.max(...[...el.querySelectorAll('span.badge')].map((s) => Math.round(s.getBoundingClientRect().right))) } }).catch(() => null)
    ok('배지가 카드 안 · 화면 안', !!geo && geo.badgesRight <= geo.right && geo.right <= geo.vw, JSON.stringify(geo))
    ok('360px 옆으로 안 밀림 (공고 목록)', await noSide(a))
    if (SHOTS) await card(a, J2).screenshot({ path: `${SHOTS}/538-list-card.png` }).catch(() => {})

    // ── 3. 지난 공고 탭엔 배지 없음 ──
    await list(a, '?tab=past')
    ok('지난 공고 탭: 서명 배지 없음', (await a.locator('[data-job-unsigned]').count()) === 0)

    // ── 4. 관리자 홈 '진행·예정 공고' 막대에도 대기 칸 ──
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await a.locator('[data-dash-active]').waitFor({ timeout: 15000 }).catch(() => {})
    const hb = a.locator(`[data-dash-active] a.card-link[href="/admin/jobs/${J2}"] [role="img"][aria-label*="명 중"]`).first()
    ok("관리자 홈 진행·예정 공고: 대기 2칸 · '5명 중 1명 · 대기 2명'", (await hb.getAttribute('data-wait').catch(() => '')) === '2' && (await hb.locator('[data-wait-slot]').count()) === 2 && (await hb.getAttribute('aria-label').catch(() => '')) === '5명 중 1명 · 대기 2명', await hb.getAttribute('aria-label').catch(() => ''))
    const hf = a.locator(`[data-dash-active] a.card-link[href="/admin/jobs/${J6}"] [role="img"][aria-label*="명 중"]`).first()
    ok('관리자 홈: 다 찬 공고는 대기 칸 없음', (await hf.count()) === 1 && (await hf.locator('[data-wait-slot]').count()) === 0)
    ok('360px 옆으로 안 밀림 (관리자 홈)', await noSide(a))
    if (SHOTS) await a.locator(`[data-dash-active] a.card-link[href="/admin/jobs/${J2}"]`).first().screenshot({ path: `${SHOTS}/538-home-card.png` }).catch(() => {})

    // ── 5. 서명하면 숫자가 줄고, 다 서명하면 배지가 사라짐 ──
    await rest(`signed_docs?id=eq.${DA}`, 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
    await list(a)
    ok("W가 서명 → '서명 안 함 1명'", one(await card(a, J2).locator('[data-job-unsigned]').textContent().catch(() => '')) === '서명 안 함 1명', one(await card(a, J2).locator('[data-job-unsigned]').textContent().catch(() => '')))
    await rest(`signed_docs?id=eq.${DB}`, 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
    await list(a)
    ok('김지원 2장 중 1장만 서명 → 아직 1명', one(await card(a, J2).locator('[data-job-unsigned]').textContent().catch(() => '')) === '서명 안 함 1명')
    await rest(`signed_docs?id=eq.${DC}`, 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
    await list(a)
    ok('다 서명 → 배지 사라짐', (await card(a, J2).count()) === 1 && (await card(a, J2).locator('[data-job-unsigned]').count()) === 0)
    await a.context().close()

    // ── 6. 움직임 줄이기: 배지·대기 칸 톡 없음 ──
    const rm = await mk(A, { reducedMotion: 'reduce' })
    await list(rm)
    ok('움직임 줄이기: 배지 톡 없음', (await anim(card(rm, J4).locator('[data-job-unsigned]'))).startsWith('none'), await anim(card(rm, J4).locator('[data-job-unsigned]')))
    const rbar = card(rm, J2).locator('[data-wait-slot]').first()
    ok('움직임 줄이기: 대기 칸 톡 없음', (await rbar.count()) === 1 && (await anim(rbar)).startsWith('none'), await anim(rbar))
    await rm.context().close()

    // ── 7. 넓은 화면 표: 상태 칸에 같은 배지 ──
    const wd = await mk(A, { wide: true })
    await list(wd)
    const row4 = wd.locator('table tbody tr', { hasText: T4 }).first()
    ok("넓은 화면 표: '서명 안 함 1명' (회색)", one(await row4.locator('[data-job-unsigned]').textContent().catch(() => '')) === '서명 안 함 1명' && ((await row4.locator('[data-job-unsigned]').getAttribute('class').catch(() => '')) ?? '').includes('bg-gray-100'), one(await row4.locator('[data-job-unsigned]').textContent().catch(() => '')))
    ok('넓은 화면 표: 종이 계약 공고엔 없음', (await wd.locator('table tbody tr', { hasText: T5 }).locator('[data-job-unsigned]').count()) === 0)
    await wd.context().close()

    // ── 8. 다른 회사 대표(M2): 제 공고 배지만 ──
    const m2 = await mk(M2)
    await list(m2)
    const ux = card(m2, JX).locator('[data-job-unsigned]')
    ok("다른 회사 대표: 제 공고 '서명 안 함 1명'", one(await ux.textContent().catch(() => '')) === '서명 안 함 1명', one(await ux.textContent().catch(() => '')))
    const txt = await m2.locator('body').innerText()
    ok('다른 회사 대표: 우리 회사 공고·배지 안 보임', !txt.includes(T2) && !txt.includes(T4) && (await m2.locator('a.card-link [data-job-unsigned]').count()) === 1 && (await m2.locator('table [data-job-unsigned]').count()) === 1, `${txt.includes(T2)} ${txt.includes(T4)} ${await m2.locator('[data-job-unsigned]').count()}`)
    await m2.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    // 정리 (이 묶음이 만든 것만)
    for (const d of DOCS) await rest(`signed_docs?id=eq.${d}`, 'DELETE').catch(() => {})
    for (const jid of [J2, J4, J5, J6, JX]) await rest(`jobs?id=eq.${jid}`, 'DELETE').catch(() => {})
    await rest(`company_members?user_id=eq.${M2}`, 'DELETE').catch(() => {})
    for (const u of [M2, U2]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
