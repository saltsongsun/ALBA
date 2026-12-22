// 묶음 461 (정기 개선 2026-12-02 02:36 KST)
// 기능 · 관리자 현장 운영 (연락): 관리자 홈 '확인할 일 · 새 문의 · 답장해 주세요' 줄 아래 가장 최근에 온 안 읽은 문의 한 줄
//   '근무자 “내일 집결 장소가 어디인가요?”' — 열지 않고도 누가 무엇을 물었는지 · 여러 줄 글은 첫 줄만 · 읽은 문의는 빠짐
//   · 이 회사로 온 문의만 (다른 회사로 온 더 새 문의는 안 보임) · 기존 '새 문의 · 답장해 주세요 n건'은 그대로
// 디자인 · 새 문의가 오면 그 줄만 0.25초 톡 · 이름은 진하게 · 움직임 줄이기면 없음 · 360px
// node scripts/qa/batch461.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', AP = '33333333-0000-4000-8000-000000000011'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000046102'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
let mid = 46100
const msg = (uid, name, co, body, min = 0) =>
  rest('messages', 'POST', { id: ++mid, thread_user_id: uid, sender_id: uid, from_admin: false, company_id: co, job_id: null, body, read_at: null, created_at: new Date(Date.now() - min * 60e3).toISOString(), job: null, sender: { name }, user: { id: uid, name, phone: '01077778888' } })

;(async () => {
  // 기본: 근무자의 안 읽은 문의 '내일 집결 장소가 어디인가요?' (1시간 전) — 이 회사로 온 것으로
  await rest(`messages?id=eq.1`, 'PATCH', { company_id: C1 })
  const b = await chromium.launch()
  const errs = []
  const page = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    // ✏️ 사용자 요청 2026-12-22: 대시보드 '확인할 일'이 상황 버튼 4개로 묶여서 닫힌 상황의 줄은 안 보임 → 이 시험은 줄 내용을 보므로 상황을 모두 펼친 채로 봄 (묶음·버튼 자체는 batch620이 봄)
    //   예전: 이 줄 없음 (모든 줄이 한 목록으로 늘 보였음)
    await ctx.addInitScript(() => { const all = () => document.querySelectorAll('details[data-todo-sit]').forEach((d) => { if (d.hasAttribute('name')) d.removeAttribute('name'); if (!d.open) d.open = true }); new MutationObserver(all).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'name'] }) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const row = (p) => p.locator('[data-todo="chat"]')
  const ask = (p) => p.locator('[data-todo="chat"] [data-todo-ask]')

  // ── 1. 문의 한 줄 ──
  const a = await page(A)
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok("'새 문의 · 답장해 주세요' 줄 아래 '근무자 “내일 집결 장소가 어디인가요?”'", one(await ask(a).innerText().catch(() => '')) === '근무자 “내일 집결 장소가 어디인가요?”' && one(await row(a).innerText()).startsWith('새 문의 · 답장해 주세요'), one(await row(a).innerText().catch(() => '')))
  const an = await ask(a).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration, getComputedStyle(e.querySelector('b')).fontWeight]).catch(() => [])
  ok('0.25초 톡 · 이름은 진하게', an[0] === 'pop' && an[1] === '0.25s' && Number(an[2]) >= 600, JSON.stringify(an))
  ok('360px 옆으로 안 밀림 · 줄이 한 줄로 잘림 (넘치지 않음)', (await noSide(a)) && (await ask(a).evaluate((e) => e.scrollHeight <= e.clientHeight + 2)))
  if (SHOTS) await a.locator('[data-todo="chat"]').screenshot({ path: `${SHOTS}/461-todo-ask.png` }).catch(() => {})

  // ── 2. 더 새 문의가 오면 그 사람 · 첫 줄만 ──
  await msg(AP, '김지원', C1, '몇 시까지 가면 되나요?\n주차는 어디에 하나요?')
  await a.reload({ waitUntil: 'networkidle' })
  ok("새 문의: '김지원 “몇 시까지 가면 되나요?”' (첫 줄만) · 2건", one(await ask(a).innerText().catch(() => '')) === '김지원 “몇 시까지 가면 되나요?”' && one(await row(a).innerText()).includes('2건'), one(await row(a).innerText().catch(() => '')))

  // ── 3. 다른 회사로 온 더 새 문의는 안 보임 ──
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째461', seal_image: null })
  await msg(W, '근무자', C2, '다른 회사에 보낸 질문461')
  await a.reload({ waitUntil: 'networkidle' })
  ok('다른 회사로 온 문의는 이 회사 줄에 안 나옴 (그대로 김지원)', one(await ask(a).innerText().catch(() => '')) === '김지원 “몇 시까지 가면 되나요?”' && !(await row(a).innerText()).includes('다른 회사에 보낸'))

  // ── 4. 읽은 문의는 빠짐 → 다음으로 최근 안 읽은 문의 ──
  await a.goto(`${D}/admin/chat/${AP}`, { waitUntil: 'networkidle' })
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok("김지원 문의를 읽으면 '근무자 “내일 집결 장소가 어디인가요?”'로", one(await ask(a).innerText().catch(() => '')) === '근무자 “내일 집결 장소가 어디인가요?”', one(await ask(a).innerText().catch(() => '')))
  await a.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('다 읽으면 새 문의 줄과 한 줄 모두 없음', (await row(a).count()) === 0 && (await a.locator('[data-todo-ask]').count()) === 0)

  // ── 5. 움직임 줄이기 ──
  await msg(AP, '김지원', C1, '내일 비 와도 하나요?')
  const r = await page(A, { reducedMotion: 'reduce' })
  await r.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const ra = await ask(r).evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 톡 없음 (한 줄은 그대로)', ra === 'none' && one(await ask(r).innerText().catch(() => '')) === '김지원 “내일 비 와도 하나요?”', ra)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch461: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
