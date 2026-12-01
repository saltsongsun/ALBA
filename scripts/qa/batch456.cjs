// 묶음 456 (정기 개선 2026-12-01 12:36 KST)
// 기능 · 여러 회사 · 근무자 휴대폰: 회사 후기 화면(커뮤니티 → 회사)에서도 이 회사에 지원한 근무자에게
//   '내 지원 · 확정 n건 · 대기 n건 → 내 근무' + 이 회사 '문의'(안 읽은 답장 수) — 공고 모음 화면 회사 카드와 같은 줄
//   · 회사마다 따로 셈 (다른 회사 지원은 안 섞임) · 지원이 없는 회사·사람에게는 없음 · 기존 칩(모집 중 n개 등)은 그대로
// 디자인 · 회사 후기 화면 맨 위 🏢 그림 대신 회사 이름 첫 글자 (문의함·공고 모음과 같은 표시) · 0.25초 톡 · 움직임 줄이기면 없음 · 360px
// node scripts/qa/batch456.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', APPLICANT = '33333333-0000-4000-8000-000000000011', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000045602', J2 = 'cccccccc-0000-4000-8000-000000045602'
const LONE = '44444444-0000-4000-8000-000000045601'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  // 둘째 회사 + 그 회사 공고 (근무자 W가 지원만 해 둠)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째행사456', verified: true, seal_image: null, created_at: new Date(Date.now() - 864e5).toISOString() })
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const end = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10)
  const job2 = { ...j1, id: J2, company_id: C2, company: { company_name: '둘째행사456' }, title: '둘째행사 주차 안내456', start_date: end, end_date: end, applications: [] }
  await rest('jobs', 'POST', job2)
  const { applications: _a, ...job2Lite } = job2
  await rest('applications', 'POST', { id: '11111111-0000-4000-8000-000000045602', job_id: J2, company_id: C2, user_id: W, status: 'applied', available_dates: null, position: null, message: null, created_at: new Date().toISOString(), job: job2Lite })
  // 주식회사 테스트 담당자가 W에게 보낸 안 읽은 답장 1개 (이 회사 것)
  await rest('messages', 'POST', { id: 45601, thread_user_id: W, sender_id: 'aaaaaaaa-0000-4000-8000-000000000001', from_admin: true, company_id: C1, job_id: null, body: '내일 8시 반까지 와 주세요456', read_at: null, created_at: new Date().toISOString() })
  const unread = ((await rest(`messages?thread_user_id=eq.${W}`)) ?? []).filter((m) => m.company_id === C1 && m.from_admin && !m.read_at).length

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.setItem('photo-prompt-later', '1') } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const head = (p) => p.locator('[data-company-rating]')

  // ── 1. 확정된 근무자: 주식회사 테스트 화면 ──
  const w = await page(W)
  await w.goto(`${D}/community/company/${C1}`, { waitUntil: 'networkidle' })
  const mine = w.locator('[data-company-mine]'), ask = w.locator('[data-company-ask]')
  ok("'내 지원 · 확정 1건' + '내 근무 →' (/me) — 둘째행사 지원(대기)은 안 섞임", one(await mine.innerText().catch(() => '')) === '내 지원 · 확정 1건 내 근무 →' && (await mine.getAttribute('href')) === '/me', one(await mine.innerText().catch(() => '')))
  ok(`'문의' → 이 회사 문의함 (/me/chat?co=…) · 안 읽은 답장 ${unread}개 톡`, (await ask.getAttribute('href')) === `/me/chat?co=${C1}` && (await ask.getAttribute('data-company-ask')) === String(unread) && unread >= 1 && one(await ask.innerText()) === `문의 ${unread}`, one(await ask.innerText().catch(() => '')))
  ok("읽는 사람용 이름 '주식회사 테스트에 문의 · 안 읽은 답장 n개'", (await ask.getAttribute('aria-label')) === `주식회사 테스트에 문의 · 안 읽은 답장 ${unread}개`)
  // 디자인: 첫 글자 표시
  const mark = await head(w).locator('[data-company-mark]').first().evaluate((e) => [e.textContent.trim(), getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok("맨 위 '🏢' 대신 '테' · 0.25초 톡", mark[0] === '테' && mark[1] === 'pop' && mark[2] === '0.25s' && !(await head(w).innerText()).includes('🏢'), JSON.stringify(mark))
  ok('360px 옆으로 안 밀림 · 줄 한 줄', (await noSide(w)) && (await w.locator('[data-company-here]').evaluate((e) => e.getBoundingClientRect().height < 56)))
  if (SHOTS) await head(w).screenshot({ path: `${SHOTS}/456-company-here.png` }).catch(() => {})

  // ── 2. 같은 사람 · 둘째 회사 화면: 그 회사 지원만 ──
  await w.goto(`${D}/community/company/${C2}`, { waitUntil: 'networkidle' })
  ok("둘째행사456 화면: '내 지원 · 대기 1건' (주식회사 테스트 확정은 안 섞임) · 문의 숫자 없음", one(await mine.innerText().catch(() => '')) === '내 지원 · 대기 1건 내 근무 →' && (await ask.getAttribute('data-company-ask')) === '0' && (await ask.getAttribute('href')) === `/me/chat?co=${C2}`, one(await mine.innerText().catch(() => '')))
  ok("둘째행사456 첫 글자 '둘'", one(await head(w).locator('[data-company-mark]').first().textContent().catch(() => '')) === '둘')

  // ── 3. 확정 대기 지원자 (김지원) ──
  const a = await page(APPLICANT)
  await a.goto(`${D}/community/company/${C1}`, { waitUntil: 'networkidle' })
  ok("확정을 기다리는 지원자: '내 지원 · 대기 1건'", one(await a.locator('[data-company-mine]').innerText().catch(() => '')) === '내 지원 · 대기 1건 내 근무 →')

  // ── 4. 지원이 없는 사람: 줄 없음 (기존 칩은 그대로) ──
  const [uw] = await rest(`users?id=eq.${W}`)
  await rest('users', 'POST', { ...uw, id: LONE, name: '혼자456', phone: '01045600001', attendance: [], ratings: [], created_at: new Date(Date.now() - 864e5).toISOString() })
  const l = await page(LONE)
  await l.goto(`${D}/community/company/${C1}`, { waitUntil: 'networkidle' })
  ok('지원이 없으면 내 지원·문의 줄 없음 · 회사 이름과 첫 글자는 그대로', (await l.locator('[data-company-here]').count()) === 0 && (await head(l).locator('h1').innerText().catch(() => '')) === '주식회사 테스트' && (await head(l).locator('[data-company-mark]').count()) === 1)
  ok("기존 칩 '모집 중 1개' 그대로", one(await l.locator('[data-company-open]').innerText().catch(() => '')) === '모집 중 1개')

  // ── 5. 움직임 줄이기 (답장을 읽기 전) ──
  const rm = await page(W, { reducedMotion: 'reduce' })
  await rm.goto(`${D}/community/company/${C1}`, { waitUntil: 'networkidle' })
  const ra = await rm.locator('[data-company-rating] [data-company-mark]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  const rb = await rm.locator('[data-company-ask] span[aria-hidden]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 첫 글자·숫자 톡 없음', ra === 'none' && rb === 'none', JSON.stringify([ra, rb]))

  // ── 6. '문의'를 누르면 이 회사 문의함 ──
  await w.goto(`${D}/community/company/${C1}`, { waitUntil: 'networkidle' })
  await ask.click()
  await w.waitForURL((u) => u.pathname === '/me/chat', { timeout: 15000 }).catch(() => {})
  ok("누르면 문의 화면 (co=주식회사 테스트)", new URL(w.url()).pathname === '/me/chat' && new URL(w.url()).searchParams.get('co') === C1, w.url())

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch456: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
