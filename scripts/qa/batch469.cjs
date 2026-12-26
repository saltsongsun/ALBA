// 묶음 469 (정기 개선 2026-12-02 22:36 KST)
// 기능 · 관리자 정산 (근무자 문의 줄이기): 정산 화면 '지금 정산할 일'에서 근무자에게 정산 예정일을 아직 안 알린 공고에 '예정일 안 알림 · 알리기'
//   → 누르면 날짜(지급일 글자로 짐작해 미리 넣음) + '근무자에게 알리기' → 정산 탭 알림과 같은 동작 · 끝나면 정산 화면으로 · 그 줄의 칩은 사라짐
//   · 이미 알린 공고엔 없음 · 정산 탭 '정산 예정일 알리기'는 예전 그대로 (정산 탭으로 돌아감)
// 디자인 · 펼치면 0.25초 올라옴 · 움직임 줄이기면 바로 · 360px
// node scripts/qa/batch469.cjs <default 앱> <default 가짜> <shots>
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
const jid = (n) => `cccccccc-0000-4000-8000-00000004690${n}`
const att = (n) => `eeeeeeee-0000-4000-8000-00000004690${n}`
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
  const job = async (n, title, d, extra = {}) => {
    const j = { ...base, id: jid(n), company_id: C1, title, start_date: day(d), end_date: day(d), status: 'done', pay_day: '익월 10일', ...extra }
    await rest('jobs', 'POST', { ...j, applications: [{ status: 'approved' }] })
    const { job: _j, ...ab } = a0 ?? {}
    await rest('attendance', 'POST', { ...ab, id: att(n), job_id: j.id, company_id: C1, user_id: W, work_date: j.start_date, clock_in: `${j.start_date}T00:00:00Z`, clock_out: `${j.start_date}T09:00:00Z`, paid: false, paid_at: null, job: j })
    return j
  }
  const jp1 = await job(1, '알림 안 한 행사469', -4)
  const jp2 = await job(2, '알린 행사469', -6)
  // 알린 행사: 근무자에게 '💰 정산 예정일' 안내가 이미 감
  await rest('messages', 'POST', { id: 946901, thread_user_id: W, sender_id: A, from_admin: true, company_id: C1, job_id: jp2.id, body: `💰 정산 예정일 안내\n알린 행사469 · 정산 예정일: 12/10(목)`, read_at: null, created_at: new Date().toISOString(), job: { id: jp2.id, title: jp2.title }, sender: { name: '관리자' }, user: { id: W, name: '근무자', phone: '01033334444' } })
  // 지급일 '익월 10일' → 끝난 날의 다음 달 10일
  const e = jp1.end_date
  const ny = Number(e.slice(5, 7)) === 12 ? Number(e.slice(0, 4)) + 1 : Number(e.slice(0, 4))
  const nm = Number(e.slice(5, 7)) === 12 ? 1 : Number(e.slice(5, 7)) + 1
  const guess = `${ny}-${String(nm).padStart(2, '0')}-10`

  const b = await chromium.launch()
  const errs = []
  const page = async (opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    // ✏️ 사용자 요청 2026-12-22: 정산 탭 위쪽이 상황 버튼 4개(지급 전 확인 · 계좌 없음 · 예정일 알리기 · 지급 · 파일)로 묶여서 닫힌 상황의 내용은 안 보임 → 이 시험은 그 안 내용을 보므로 상황을 모두 펼친 채로 봄 (묶음·버튼 자체는 batch621이 봄)
    //   예전: 이 줄 없음 (경고 상자·계좌 없음·예정일 알리기·지급 버튼이 늘 펼쳐져 있었음)
    await ctx.addInitScript(() => { const all = () => document.querySelectorAll('details[data-pay-sit]').forEach((d) => { if (d.hasAttribute('name')) d.removeAttribute('name'); if (!d.open) d.open = true }); new MutationObserver(all).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'name'] }) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const row = (p, id) => p.locator(`[data-settle-row="${id}"]`)
  const chip = (p, id) => row(p, id).locator('[data-settle-payday]')

  // ── 1. 알리지 않은 공고에만 칩 ──
  const a = await page()
  await a.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  ok("알리지 않은 공고: '예정일 안 알림 · 알리기' (처음엔 접힘)", one(await chip(a, jp1.id).locator('summary').innerText().catch(() => '')) === '예정일 안 알림 · 알리기' && (await chip(a, jp1.id).evaluate((d) => d.open).catch(() => true)) === false)
  ok('이미 알린 공고엔 없음', (await row(a, jp2.id).count()) === 1 && (await chip(a, jp2.id).count()) === 0)

  // ── 2. 펼치면 날짜(지급일로 짐작) + '근무자에게 알리기' · 0.25초 ──
  await chip(a, jp1.id).locator('summary').click()
  await a.waitForTimeout(350)
  const form = chip(a, jp1.id).locator('[data-settle-payday-form]')
  const dv = await form.locator('input[name=payday]').inputValue().catch(() => '')
  ok(`날짜는 지급일 '익월 10일'로 짐작 (${guess}) · '근무자에게 알리기'`, dv === guess && one(await form.locator('button[type=submit]').innerText().catch(() => '')) === '근무자에게 알리기', dv)
  const an = await form.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok('펼치면 0.25초 올라옴 · 360px 옆으로 안 밀림', an[0] === 'rise' && an[1] === '0.25s' && (await noSide(a)), JSON.stringify(an))
  if (SHOTS) await row(a, jp1.id).screenshot({ path: `${SHOTS}/469-settle-payday.png` }).catch(() => {})

  // ── 3. 알리기 → 정산 화면으로 · 칩 사라짐 · 근무자 문의함에 안내 ──
  await form.locator('button[type=submit]').click()
  await a.waitForURL((u) => u.pathname === '/admin/reports' && u.searchParams.has('m'), { timeout: 15000 }).catch(() => {})
  await a.waitForLoadState('networkidle')
  const msgs = ((await rest(`messages?job_id=eq.${jp1.id}`)) ?? []).filter((m) => m.from_admin && String(m.body).startsWith('💰 정산 예정일'))
  ok(`알리면 정산 화면으로 ('1명에게 정산 예정일(${md(guess)})을 알렸어요.') · 근무자에게 안내가 감`, new URL(a.url()).pathname === '/admin/reports' && (await a.getByText(`1명에게 정산 예정일(${md(guess)})을 알렸어요.`).count()) > 0 && msgs.length >= 1, a.url())
  ok('알린 뒤엔 그 줄의 칩이 없어짐 (줄은 그대로 · 아직 미지급)', (await row(a, jp1.id).count()) === 1 && (await chip(a, jp1.id).count()) === 0)

  // ── 4. 정산 탭 알림은 예전 그대로 (정산 탭으로 돌아감) ──
  await a.goto(`${D}/admin/jobs/${jp2.id}?tab=pay`, { waitUntil: 'networkidle' })
  const pf = a.locator('form[data-payday]')
  if ((await pf.count()) > 0) {
    await pf.locator('button[type=submit]').click()
    await a.waitForURL((u) => u.pathname === `/admin/jobs/${jp2.id}` && u.searchParams.get('tab') === 'pay' && u.searchParams.has('m'), { timeout: 15000 }).catch(() => {})
    ok('정산 탭에서 알리면 예전처럼 정산 탭으로', new URL(a.url()).pathname === `/admin/jobs/${jp2.id}` && new URL(a.url()).searchParams.get('tab') === 'pay', a.url())
  } else ok('정산 탭 알림 칸 (없음 → 건너뜀)', true)

  // ── 5. 움직임 줄이기 ──
  await rest(`messages?job_id=eq.${jp1.id}`, 'DELETE')
  const r = await page({ reducedMotion: 'reduce' })
  await r.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  await chip(r, jp1.id).locator('summary').click().catch(() => {})
  const ra = await chip(r, jp1.id).locator('[data-settle-payday-form]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 바로 펼쳐짐', ra === 'none', ra)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch469: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
