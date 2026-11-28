// 묶음 432 (정기 개선 2026-11-29 04:36 KST)
// 기능 · 최고 관리자 회사 관리: 확인 전 회사의 사업자등록번호를 미리 점검 (회사 설정 칸과 같은 국세청 계산법)
//   · 맞으면 '✓ 번호 형식 맞음'(초록) · 다르면 '번호 형식이 달라요 · 사업자등록증과 맞춰 보세요'(빨강) · 없으면 '사업자등록번호 없음 · 연락해서 받아 주세요'(노랑)
//   · '확인 완료'를 한 번 누르면: 맞으면 예전 문구 그대로 · 다르면 '번호 형식이 달라요 · 그래도 확인할까요?' · 없으면 '번호가 없어요 · 그래도 확인할까요?'
//   · 이미 확인한 회사에는 점검 줄 없음 · 최고 관리자가 아닌 관리자는 회사 관리 화면을 못 봄 (대조)
// 디자인 · 회사 카드 숫자 칸: 0건·0명·'-'은 흐리게 (숫자가 있으면 그대로) · 점검 줄 톡(움직임 줄이기면 없음) · 360px 옆으로 안 밀림
// node scripts/qa/batch432.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const OK = '99999999-0000-4000-8000-000000043201', BAD = '99999999-0000-4000-8000-000000043202', NONE = '99999999-0000-4000-8000-000000043203'
const N = 'aaaaaaaa-0000-4000-8000-000000043201'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const at = new Date(Date.now() - 3600e3).toISOString()
  await rest('companies', 'POST', { ...c1, id: OK, company_name: '맞는번호432', business_no: '220-81-62517', verified: false, active: true, seal_image: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: BAD, company_name: '틀린번호432', business_no: '222-33-44444', verified: false, active: true, seal_image: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: NONE, company_name: '번호없음432', business_no: null, verified: false, active: true, seal_image: null, created_at: at })
  const [ua] = await rest(`users?id=eq.${A}`)
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자432', phone: '01043200001', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const a = await mk(A)
  await a.goto(`${D}/admin/companies`, { waitUntil: 'networkidle' })
  const card = (id) => a.locator(`#company-${id}`)
  const line = (id) => card(id).locator('[data-company-bizno]')

  // ── 1. 점검 줄 ──
  ok("맞는 번호: '✓ 번호 형식 맞음' (초록)", one(await line(OK).innerText().catch(() => '')) === '✓ 번호 형식 맞음' && (await line(OK).getAttribute('data-company-bizno')) === 'ok')
  ok("틀린 번호: '번호 형식이 달라요 · 사업자등록증과 맞춰 보세요' (빨강)", one(await line(BAD).innerText().catch(() => '')) === '번호 형식이 달라요 · 사업자등록증과 맞춰 보세요' && (await line(BAD).evaluate((el) => el.className.includes('text-rose-600'))))
  ok("번호 없음: '사업자등록번호 없음 · 연락해서 받아 주세요' (노랑)", one(await line(NONE).innerText().catch(() => '')) === '사업자등록번호 없음 · 연락해서 받아 주세요' && (await line(NONE).getAttribute('data-company-bizno')) === 'none')
  ok('이미 확인한 회사(기본 회사)에는 점검 줄 없음', (await line(C1).count()) === 0)
  ok('기존 회사 정보 줄(대표 · 번호)은 그대로', one(await card(BAD).locator('h2 + p').innerText().catch(() => '')).includes('222-33-44444'))
  const anim = await line(BAD).evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  ok('점검 줄 톡 (pop)', anim === 'pop', anim)

  // ── 2. '확인 완료' 한 번 누르면 묻는 말 ──
  const ask = async (id) => {
    const btn = card(id).locator('form', { hasText: '확인 완료' }).locator('button')
    await btn.click()
    await a.waitForTimeout(250)
    const t = one(await card(id).locator('form').filter({ has: a.locator('button') }).nth(1).innerText().catch(() => ''))
    return t
  }
  const tBad = await ask(BAD)
  ok("틀린 번호: '번호 형식이 달라요 · 그래도 확인할까요?'", tBad.includes('번호 형식이 달라요 · 그래도 확인할까요?'), tBad)
  ok('한 번 눌러서는 아직 확인 안 됨', (await rest(`companies?id=eq.${BAD}`))[0].verified === false)
  await a.goto(`${D}/admin/companies`, { waitUntil: 'networkidle' })
  const tOk = await ask(OK)
  ok("맞는 번호: 예전 문구 '확인할까요? 전체 회원 명단이 열려요' 그대로", tOk.includes('확인할까요? 전체 회원 명단이 열려요'), tOk)
  await a.goto(`${D}/admin/companies`, { waitUntil: 'networkidle' })
  const tNone = await ask(NONE)
  ok("번호 없음: '번호가 없어요 · 그래도 확인할까요?'", tNone.includes('번호가 없어요 · 그래도 확인할까요?'), tNone)
  // 두 번 누르면 확인 완료 (틀린 번호여도 최고 관리자가 판단해 확인할 수 있음)
  await a.goto(`${D}/admin/companies`, { waitUntil: 'networkidle' })
  const btn = await card(BAD).locator('form', { hasText: '확인 완료' }).locator('button').elementHandle()
  await btn.click()
  await a.waitForTimeout(300)
  await btn.click()
  await a.getByText('회사를 확인했어요').first().waitFor({ timeout: 10000 }).catch(() => {})
  ok('두 번 누르면 확인 완료 (판단은 최고 관리자) · 그 뒤엔 점검 줄 없음', (await rest(`companies?id=eq.${BAD}`))[0].verified === true && (await line(BAD).count()) === 0)

  // ── 3. 디자인: 0건·0명·'-' 흐리게 ──
  const zero = await card(OK).locator('[data-company-stats] dd').evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.hasAttribute('data-company-stat-zero'), e.className.includes('text-mute')]))
  ok("새 회사 카드: '0건'·'0명'·'-' 모두 흐리게", zero.length === 3 && zero.every(([, z, m]) => z && m), JSON.stringify(zero))
  const base = await card(C1).locator('[data-company-stats] dd').evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.hasAttribute('data-company-stat-zero')]))
  ok("숫자가 있는 칸(기본 회사 '모집 중 1건')은 그대로", base.some(([t, z]) => /^[1-9]\d*건$/.test(t) && !z), JSON.stringify(base))
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await card(OK).screenshot({ path: `${SHOTS}/432-company-bizno.png` }).catch(() => {})
  if (SHOTS) await card(NONE).screenshot({ path: `${SHOTS}/432-company-none.png` }).catch(() => {})

  // ── 4. 움직임 줄이기 · 보통 관리자 ──
  const rm = await mk(A, { reducedMotion: 'reduce' })
  await rm.goto(`${D}/admin/companies`, { waitUntil: 'networkidle' })
  const anim2 = await rm.locator(`#company-${NONE} [data-company-bizno]`).evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 애니메이션 없음', anim2 === 'none', anim2)
  const n = await mk(N)
  await n.goto(`${D}/admin/companies`, { waitUntil: 'networkidle' })
  ok('보통 관리자는 회사 관리 화면에서 다른 회사 번호를 못 봄 (대조)', !(await n.content()).includes('222-33-44444') && !(await n.content()).includes('맞는번호432'))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch432: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
