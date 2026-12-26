// 묶음 470 (정기 개선 2026-12-03 01:36 KST)
// 기능 · 관리자 정산: 정산 화면 '지금 정산할 일'의 '계좌 미등록 n명'을 누르면 그 사람들에게 계좌 등록 요청 ('계좌 미등록 n명 · 요청')
//   → 두 번 눌러야 보냄 · 정산 탭 '앱 알림'과 같은 동작(문의함 + 휴대폰 알림) · 끝나면 정산 화면으로 · 옆에 '방금 요청' (톡)
//   · 금방 또 누르면 '방금 보냈어요 · 또 보낼까요?' · 정산 탭 '앱 알림'은 예전 그대로 (정산 탭으로)
// 기능 · 새 회사 시작: 근무 기록이 한 번도 없는 회사의 정산 화면 — 공고가 없으면 '+ 첫 공고 올리기' (톡) · 있으면 '다음에 끝나는 행사' 한 줄 + 공고 보기
//   · 이 회사 공고만 (다른 회사 공고 안 보임)
// 디자인 · 0.25초 톡/올라옴 · 움직임 줄이기면 바로 · 360px
// node scripts/qa/batch470.cjs <default 앱> <default 가짜> <shots>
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
const C2 = '99999999-0000-4000-8000-0000004700c2', A2 = 'aaaaaaaa-0000-4000-8000-0000004700a2'
const jid = (n) => `cccccccc-0000-4000-8000-00000004700${n}`
const att = (n) => `eeeeeeee-0000-4000-8000-00000004700${n}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const DOW = ['일', '월', '화', '수', '목', '금', '토']
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}(${DOW[new Date(`${d}T00:00:00Z`).getUTCDay()]})`

;(async () => {
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j1
  const [a0] = await rest(`attendance?job_id=eq.${J}`)
  const [w0] = await rest(`users?id=eq.${W}`)
  // 근무자는 계좌 없음 (정산 '계좌 미등록 1명')
  await rest(`users?id=eq.${W}`, 'PATCH', { bank_account_enc: null })
  const job = async (n, title, d, extra = {}, co = C1) => {
    const j = { ...base, id: jid(n), company_id: co, title, start_date: day(d), end_date: day(d), status: 'done', pay_day: '익월 10일', ...extra }
    await rest('jobs', 'POST', { ...j, applications: [{ status: 'approved' }] })
    return j
  }
  const jp1 = await job(1, '계좌 요청 행사470', -3)
  const { job: _j, ...ab } = a0 ?? {}
  await rest('attendance', 'POST', { ...ab, id: att(1), job_id: jp1.id, company_id: C1, user_id: W, work_date: jp1.start_date, clock_in: `${jp1.start_date}T00:00:00Z`, clock_out: `${jp1.start_date}T09:00:00Z`, paid: false, paid_at: null, job: jp1 })

  // 방금 만든 회사 (근무 기록 · 공고 없음) · 대표 한 명
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '새출발470', seal_image: null, verified: true, created_at: new Date().toISOString() })
  const [a1] = await rest(`users?id=eq.${A}`)
  await rest('users', 'POST', { ...a1, id: A2, name: '새대표', phone: '01047004700', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: A2, role: 'owner', created_at: new Date().toISOString() })

  const b = await chromium.launch()
  const errs = []
  const page = async (uid = A, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    // ✏️ 사용자 요청 2026-12-22: 정산 탭 위쪽이 상황 버튼 4개(지급 전 확인 · 계좌 없음 · 예정일 알리기 · 지급 · 파일)로 묶여서 닫힌 상황의 내용은 안 보임 → 이 시험은 그 안 내용을 보므로 상황을 모두 펼친 채로 봄 (묶음·버튼 자체는 batch621이 봄)
    //   예전: 이 줄 없음 (경고 상자·계좌 없음·예정일 알리기·지급 버튼이 늘 펼쳐져 있었음)
    await ctx.addInitScript(() => { const all = () => document.querySelectorAll('details[data-pay-sit]').forEach((d) => { if (d.hasAttribute('name')) d.removeAttribute('name'); if (!d.open) d.open = true }); new MutationObserver(all).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'name'] }) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const row = (p, id) => p.locator(`[data-settle-row="${id}"]`)
  const btn = (p, id) => row(p, id).locator('[data-settle-noacc-form] button')
  const asks = async () => ((await rest(`messages?job_id=eq.${jp1.id}`)) ?? []).filter((m) => m.from_admin && String(m.body).startsWith('💳 계좌 등록 요청'))

  // ── 1. '계좌 미등록 1명 · 요청' · 처음엔 보낸 적 없음 ──
  const a = await page()
  await a.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  ok("'계좌 미등록 1명 · 요청' (칸 글자 그대로 · 보낸 적 없음)", one(await btn(a, jp1.id).innerText().catch(() => '')) === '계좌 미등록 1명 · 요청' && one(await row(a, jp1.id).locator('[data-settle-noacc]').innerText().catch(() => '')) === '계좌 미등록 1명' && (await row(a, jp1.id).locator('[data-settle-noacc-sent]').count()) === 0)
  const tr = await btn(a, jp1.id).evaluate((e) => getComputedStyle(e).transitionDuration).catch(() => '')
  ok('누르면 살짝 눌림 (0.15초)', tr.split(',').some((t) => t.trim() === '0.15s'), tr)

  // ── 2. 한 번 누르면 묻기만 · 두 번째에 보냄 → 정산 화면으로 ──
  await btn(a, jp1.id).click()
  await a.waitForTimeout(200)
  ok("첫 누름: '1명에게 계좌 등록 요청?' (아직 안 보냄)", one(await btn(a, jp1.id).innerText().catch(() => '')) === '1명에게 계좌 등록 요청?' && (await asks()).length === 0)
  if (SHOTS) await row(a, jp1.id).screenshot({ path: `${SHOTS}/470-settle-account-ask.png` }).catch(() => {})
  await btn(a, jp1.id).click()
  await a.waitForURL((u) => u.pathname === '/admin/reports' && u.searchParams.has('m'), { timeout: 15000 }).catch(() => {})
  await a.waitForLoadState('networkidle')
  const sent = await asks()
  ok("보내면 정산 화면으로 ('1명에게 앱 알림을 보냈어요.') · 근무자 문의함에 계좌 등록 요청", new URL(a.url()).pathname === '/admin/reports' && (await a.getByText('1명에게 앱 알림을 보냈어요.').count()) > 0 && sent.length === 1 && sent[0].thread_user_id === W && sent[0].company_id === C1, a.url())
  const sl = row(a, jp1.id).locator('[data-settle-noacc-sent]')
  const pop = await sl.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok("옆에 '방금 요청' (톡 0.25초)", one(await sl.innerText().catch(() => '')) === '방금 요청' && (await sl.getAttribute('data-settle-noacc-sent')) === 'recent' && pop[0] === 'pop' && pop[1] === '0.25s', JSON.stringify(pop))
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await row(a, jp1.id).screenshot({ path: `${SHOTS}/470-settle-account.png` }).catch(() => {})
  await btn(a, jp1.id).click()
  await a.waitForTimeout(200)
  ok("금방 또 누르면 '방금 보냈어요 · 또 보낼까요?'", one(await btn(a, jp1.id).innerText().catch(() => '')) === '방금 보냈어요 · 또 보낼까요?')

  // ── 3. 정산 탭 '앱 알림'은 예전 그대로 (정산 탭으로) ──
  await a.goto(`${D}/admin/jobs/${jp1.id}?tab=pay`, { waitUntil: 'networkidle' })
  const pb = a.locator('form button', { hasText: '앱 알림' }).first()
  if ((await pb.count()) > 0) {
    await pb.click()
    await a.waitForTimeout(200)
    await pb.click()
    await a.waitForURL((u) => u.pathname === `/admin/jobs/${jp1.id}` && u.searchParams.has('m'), { timeout: 15000 }).catch(() => {})
    ok('정산 탭에서 보내면 예전처럼 정산 탭으로', new URL(a.url()).pathname === `/admin/jobs/${jp1.id}` && new URL(a.url()).searchParams.get('tab') === 'pay', a.url())
  } else ok('정산 탭 앱 알림 (없음 → 건너뜀)', true)

  // ── 4. 새 회사 정산 화면: 공고가 없으면 '+ 첫 공고 올리기' ──
  const n = await page(A2)
  await n.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  const nw = n.locator('[data-report-first-new]')
  const np = await nw.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok("새 회사 (공고 없음): '+ 첫 공고 올리기' → 새 공고 · 톡 0.25초", one(await nw.innerText().catch(() => '')) === '+ 첫 공고 올리기' && (await nw.getAttribute('href')) === '/admin/jobs/new' && np[0] === 'pop' && np[1] === '0.25s' && (await n.locator('[data-report-first-jobs]').count()) === 0, JSON.stringify(np))
  ok('다른 회사 공고는 안 보임 (다음에 끝나는 행사 없음)', (await n.locator('[data-report-first-next]').count()) === 0 && !(await n.locator('main').innerText()).includes('계좌 요청 행사470'))
  if (SHOTS) await n.locator('[data-report-first]').screenshot({ path: `${SHOTS}/470-report-first-new.png` }).catch(() => {})

  // ── 5. 공고를 올리면: 다음에 끝나는 행사 한 줄 + 공고 보기 ──
  await job(5, '나중 행사470', 9, { status: 'open' }, C2)
  const soon = await job(6, '먼저 끝나는 행사470', 4, { status: 'open' }, C2)
  await job(7, '취소된 행사470', 1, { status: 'cancelled' }, C2)
  await n.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  const nx = n.locator('[data-report-first-next]')
  const nt = one(await nx.innerText().catch(() => ''))
  ok(`다음에 끝나는 행사: '${md(soon.end_date)} 끝 · 먼저 끝나는 행사470' (취소는 빼고) → 그 공고`, nt === `${md(soon.end_date)} 끝 먼저 끝나는 행사470 ›` && (await nx.getAttribute('href')) === `/admin/jobs/${soon.id}`, nt)
  const xa = await nx.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok("'공고 보기 →'는 그대로 · '+ 첫 공고'는 없음 · 0.25초 올라옴 · 360px", (await n.locator('[data-report-first-jobs]').getAttribute('href')) === '/admin/jobs' && (await n.locator('[data-report-first-new]').count()) === 0 && xa[0] === 'rise' && xa[1] === '0.25s' && (await noSide(n)), JSON.stringify(xa))
  if (SHOTS) await n.locator('[data-report-first]').screenshot({ path: `${SHOTS}/470-report-first-next.png` }).catch(() => {})

  // ── 6. 움직임 줄이기 ──
  const r = await page(A, { reducedMotion: 'reduce' })
  await r.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  const ra = await row(r, jp1.id).locator('[data-settle-noacc-sent]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  const rt = await btn(r, jp1.id).evaluate((e) => getComputedStyle(e).transitionProperty).catch(() => '?')
  const rn = await page(A2, { reducedMotion: 'reduce' })
  await rn.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  const rx = await rn.locator('[data-report-first-next]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 톡·올라옴·눌림 없음', ra === 'none' && rx === 'none' && rt === 'none', JSON.stringify([ra, rx, rt]))

  await rest(`users?id=eq.${W}`, 'PATCH', { bank_account_enc: w0?.bank_account_enc ?? null })
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch470: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
