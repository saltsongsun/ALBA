// 묶음 750 (✏️ 정기 개선 2027-01-01 21:35 KST)
// ① 관리자 홈 '공지 안 보냄 · 내일 근무' 할 일 (새로 추가)
//   · 내일 첫 근무인데 확정자에게 '📢 공지'를 한 번도 안 보낸 이 회사 공고만 (company_id · job_id 둘 다 맞는 공지만 셈)
//   · 한 줄로 모음: 수 = 확정자 합 · 아래 줄 = 첫 공고 제목 (2개부터 '외 n개') · 주황 · '출근 전' 상황 버튼 아래
//   · 누르면 → 첫 공고 지원자 탭 ?notice=1&fill=1#announce (공지 칸 펼침)
//   · 확정자 없는 공고 · 대기만 있는 공고 · 다른 회사 공고 · 다른 회사 공고로 간 공지는 안 섞임
//   · 공지를 보내면 그 공고는 빠짐
// ② 공지 칸 '📋 공고 내용 넣기' 짚어 주기 (fill=1로 왔을 때만)
//   · 주황 테두리 + 0.4초 뒤 0.3초 두 번 퍼짐 · 누르면 사라짐 · 움직임 줄이기면 테두리만
//   · fill 없이 오면 그대로 · 360px 옆으로 안 밀림
// (가짜 DB는 like 조건을 거르지 않음 → 이 공고들에는 공지 말고 다른 관리자 글을 넣지 않음)
// node scripts/qa/batch750.cjs <default 앱> <default 가짜> <shots>
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 줄들은 batch715와 같은 로그인 도우미
// 아래 4줄은 batch714와 같은 로그인 도우미
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)

const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const TOM = kday(1)
const OC = 'dddddddd-0000-4000-8000-000000007509' // 다른 회사 (A 관리자 아님)
const JA = 'cccccccc-0000-4000-8000-000000007501'
const JB = 'cccccccc-0000-4000-8000-000000007502'
const JC = 'cccccccc-0000-4000-8000-000000007503' // 내일 · 대기만
const JX = 'cccccccc-0000-4000-8000-000000007504' // 다른 회사 · 내일 · 확정
const U = (n) => `bbbbbbbb-0000-4000-8000-0000007500${String(n).padStart(2, '0')}`
const AP = (n) => `11111111-0000-4000-8000-0000007500${String(n).padStart(2, '0')}`
const MX = 'eeeeeeee-0000-4000-8000-000000007509' // 다른 회사 이름으로 적힌 가짜 공지
const NAMES = ['김공지750', '이공지750', '박공지750']

;(async () => {
  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const row = (p) => p.locator('[data-todo="notice-none"]')
  const home = async (p) => {
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' }).catch(() => {})
    await p.waitForTimeout(400)
  }
  const openSit = async (p) => {
    if (!(await p.locator('details[data-todo-sit="before"]').evaluate((e) => e.open).catch(() => false))) {
      await p.locator('[data-todo-sit-btn="before"]').click().catch(() => {})
      await p.waitForTimeout(450)
    }
  }
  const nOf = async (p) => (await row(p).count()) ? Number(sp(await row(p).locator('b').last().textContent()).replace(/[^0-9]/g, '')) : 0
  const created = []
  try {
    // ── 0. 기준값 (심기 전) ──
    let ad = await mk(A)
    await home(ad)
    const n0 = await nOf(ad)
    const had0 = (await row(ad).count()) > 0
    ok('(기준) 심기 전 줄 수 확인', true, `n0=${n0} 줄=${had0}`)
    await ad.context().close()

    // ── 심기 ──
    const [base] = await rest(`jobs?id=eq.${J}`)
    const [w] = await rest(`users?id=eq.${W}`)
    const job = (id, title, company, extra = {}) => ({ ...base, id, title, company_id: company, status: 'open', start_date: TOM, end_date: TOM, day_times: null,
      meeting_point: '정문 750 앞', dress_code: '검정 바지 750', supplies: null, manager_name: null, manager_phone: null,
      ...(base.pay_type === 'hourly' ? { wage: Math.max(Number(base.wage) || 0, 11000) } : {}), ...extra })
    // 가짜 DB는 공고에 붙은 지원 목록(applications)을 따로 세지 않음 → 아래 지원서와 같게 직접 넣음
    const A_ = (st) => ({ status: st, available_dates: null })
    await rest('jobs', 'POST', job(JA, '공지750가', C1, { applications: [A_('approved'), A_('approved')] })); created.push(`jobs?id=eq.${JA}`)
    await rest('jobs', 'POST', job(JB, '공지750나', C1, { applications: [A_('approved')] })); created.push(`jobs?id=eq.${JB}`)
    await rest('jobs', 'POST', job(JC, '공지750대기', C1, { applications: [A_('applied')] })); created.push(`jobs?id=eq.${JC}`)
    await rest('jobs', 'POST', job(JX, '남의공지750', OC, { applications: [A_('approved')] })); created.push(`jobs?id=eq.${JX}`)
    for (let i = 0; i < NAMES.length; i++) {
      const id = U(i + 1)
      await rest('users', 'POST', { ...w, id, name: NAMES[i], phone: `0107500${String(i + 1).padStart(4, '0')}`, attendance: [], ratings: [] })
      created.push(`users?id=eq.${id}`)
    }
    const app = async (n, jobId, u, status) => {
      await rest('applications', 'POST', { id: AP(n), job_id: jobId, user_id: U(u), status, position: null, available_dates: null, created_at: new Date(Date.now() - n * 1000).toISOString(), user: { id: U(u), name: NAMES[u - 1], phone: `0107500${String(u).padStart(4, '0')}` } })
      created.push(`applications?id=eq.${AP(n)}`)
    }
    await app(1, JA, 1, 'approved')
    await app(2, JA, 2, 'approved')
    await app(3, JB, 3, 'approved')
    await app(4, JC, 1, 'applied')
    await app(5, JX, 2, 'approved')
    // 같은 사람(나 확정자)에게 다른 회사 공고로 간 공지 (섞이면 안 됨 · 가짜 DB도 실제 DB처럼 공고의 회사로 적음)
    await rest('messages', 'POST', { id: MX, company_id: OC, job_id: JX, user_id: U(3), from_admin: true, body: '📢 공지\n다른 회사 글 750', read: false, created_at: new Date().toISOString() })
    created.push(`messages?id=eq.${MX}`)

    // ── 1. 관리자 홈 한 줄 ──
    ad = await mk(A)
    await home(ad)
    const r = row(ad)
    ok("홈: '공지 안 보냄 · 내일 근무' 한 줄", (await r.count()) === 1)
    const txt = sp(await r.textContent().catch(() => ''))
    ok("줄 글 '공지 안 보냄 · 내일 근무'", txt.includes('공지 안 보냄 · 내일 근무'), txt)
    ok('수 = 기준 + 3명 (가 2명 + 나 1명 · 대기만·다른 회사 뺌)', (await nOf(ad)) === n0 + 3, `${await nOf(ad)} vs ${n0}+3`)
    ok("아래 줄 '… 외 n개' (공고 2개 이상)", / 외 \d+개$/.test(sp(await r.locator('.text-xs').first().textContent().catch(() => ''))), txt)
    ok('대기만 있는 공고 · 다른 회사 공고 제목은 안 보임', !txt.includes('공지750대기') && !txt.includes('남의공지750'))
    const href = (await r.locator('a').first().getAttribute('href')) ?? ''
    ok('누르면 → 공고 지원자 탭 · 공지 칸 펼침 · fill=1 · #announce', /^\/admin\/jobs\/[0-9a-f-]{36}\?tab=apps&notice=1&fill=1#announce$/.test(href), href)
    ok("'출근 전' 상황 버튼 아래", (await ad.locator('[data-todo-panel="before"] [data-todo="notice-none"]').count()) === 1)
    ok('주황 (곧 챙길 일)', ((await r.locator('b').last().getAttribute('class')) ?? '').includes('text-amber-700'))
    ok('확성기 아이콘 · 주황 동그라미', (await r.locator('[data-todo-tint="amber"]').count()) === 1)
    ok('360px 옆으로 넘침 없음 (홈)', await noSide(ad))
    if (SHOTS) {
      await openSit(ad)
      await r.scrollIntoViewIfNeeded().catch(() => {})
      await ad.waitForTimeout(400)
      await r.screenshot({ path: `${SHOTS}/n750-todo.png` }).catch(() => {})
    }

    // ── 2. 공고 화면: '📋 공고 내용 넣기' 짚어 주기 ──
    const btn = ad.locator('#announce [data-fill-facts]')
    const body = ad.locator('#announce textarea[name="body"]')
    await openSit(ad)
    await r.locator('a').first().click()
    await ad.waitForURL((u) => /\/admin\/jobs\/[0-9a-f-]{36}$/.test(u.pathname), { timeout: 15000 }).catch(() => {})
    await ad.locator('details#announce').waitFor({ state: 'attached', timeout: 15000 }).catch(() => {})
    await ad.waitForTimeout(700)
    ok('할 일 → 공고 화면 · 공지 칸 펼쳐짐', await ad.locator('details#announce').evaluate((e) => e.open).catch(() => false))
    await ad.goto(`${D}/admin/jobs/${JA}?tab=apps&notice=1&fill=1#announce`, { waitUntil: 'networkidle' }).catch(() => {})
    await btn.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await ad.waitForTimeout(300)
    ok("fill=1: '📋 공고 내용 넣기'에 짚어 주는 표시", (await ad.locator('#announce [data-fill-facts][data-fill-nudge]').count()) === 1)
    const st = await btn.evaluate((e) => { const s = getComputedStyle(e); return { a: s.animationName, d: s.animationDuration, dl: s.animationDelay, n: s.animationIterationCount, sh: s.boxShadow } }).catch(() => ({}))
    ok('0.4초 뒤 0.3초 두 번 퍼짐', st.a === 'fill-nudge' && st.d === '0.3s' && st.dl === '0.4s' && st.n === '2', JSON.stringify(st))
    ok('주황 테두리 (box-shadow)', /rgb\(251, 191, 36\)/.test(st.sh ?? ''), st.sh)
    ok('버튼 글 그대로', sp(await btn.textContent()).includes('공고 내용 넣기'))
    ok('360px 옆으로 넘침 없음 (공고)', await noSide(ad))
    if (SHOTS) {
      await btn.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await ad.waitForTimeout(1300)
      await ad.locator('#announce').screenshot({ path: `${SHOTS}/n750-fill.png` }).catch(() => {})
    }
    await btn.click()
    await ad.waitForTimeout(350)
    ok('누르면 짚어 주는 표시 사라짐', (await ad.locator('#announce [data-fill-nudge]').count()) === 0)
    const filled = await body.inputValue().catch(() => '')
    ok('누르면 공고 내용이 입력칸에 들어감 (집결·복장)', filled.includes('정문 750 앞') && filled.includes('검정 바지 750'), filled.slice(0, 60))

    // fill 없이 오면 그대로
    await body.fill('')
    await ad.goto(`${D}/admin/jobs/${JB}?tab=apps&notice=1#announce`, { waitUntil: 'networkidle' }).catch(() => {})
    await ad.locator('#announce [data-fill-facts]').waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    ok('fill 없이 오면 짚어 주는 표시 없음', (await ad.locator('#announce [data-fill-facts]').count()) === 1 && (await ad.locator('#announce [data-fill-nudge]').count()) === 0)

    // ── 3. 공지를 보내면 그 공고는 빠짐 ──
    await ad.goto(`${D}/admin/jobs/${JA}?tab=apps&notice=1`, { waitUntil: 'networkidle' }).catch(() => {})
    await body.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await body.fill('내일 정문 750 앞에서 만나요. 늦지 않게 와 주세요. (750)')
    const sentBefore = ((await rest(`messages?job_id=eq.${JA}`)) ?? []).length
    await ad.locator('#announce button[type="submit"]').click()
    let sentAfter = sentBefore
    for (let i = 0; i < 40 && sentAfter === sentBefore; i++) { await ad.waitForTimeout(250); sentAfter = ((await rest(`messages?job_id=eq.${JA}`)) ?? []).length }
    ok('공지가 감 (확정자 2명)', sentAfter >= sentBefore + 2, `${sentBefore}→${sentAfter}`)
    for (const m of (await rest(`messages?job_id=eq.${JA}`)) ?? []) created.push(`messages?id=eq.${m.id}`)
    await ad.waitForTimeout(500)
    await home(ad)
    const txt2 = sp(await row(ad).textContent().catch(() => ''))
    ok('보낸 공고는 빠짐 (수 = 기준 + 1명)', (await nOf(ad)) === n0 + 1, `${await nOf(ad)} vs ${n0}+1`)
    if (!had0) ok("남은 건 '공지750나' 하나 · '외' 없음", txt2.includes('공지750나') && !txt2.includes('공지750가') && !/ 외 \d+개/.test(txt2), txt2)
    ok('다른 회사 공고로 간 공지는 안 셈 (나는 그대로 남음)', had0 || txt2.includes('공지750나'), txt2)
    await ad.context().close()

    // ── 4. 움직임 줄이기 ──
    const rm = await mk(A, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/admin/jobs/${JB}?tab=apps&notice=1&fill=1#announce`, { waitUntil: 'networkidle' }).catch(() => {})
    const rb = rm.locator('#announce [data-fill-facts][data-fill-nudge]')
    await rb.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    const rs = await rb.evaluate((e) => { const s = getComputedStyle(e); return { a: s.animationName, sh: s.boxShadow } }).catch(() => ({}))
    ok('움직임 줄이기: 퍼짐 없음 · 테두리만', rs.a === 'none' && /rgb\(251, 191, 36\)/.test(rs.sh ?? ''), JSON.stringify(rs))
    await rm.context().close()

    // ── 5. 다른 회사 관리자 (O) 홈에는 이 회사 공고가 안 나옴 ──
    const op = await mk(O)
    await home(op)
    const otxt = sp(await row(op).textContent().catch(() => ''))
    ok('다른 회사 관리자 홈: 이 회사 공고 제목 안 보임', !otxt.includes('공지750'), otxt)
    await op.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    for (const path of created.reverse()) await rest(path, 'DELETE').catch(() => {})
    await b.close()
  }
  console.log(fails ? `FAILS ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
