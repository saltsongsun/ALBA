// 묶음 433 (정기 개선 2026-11-29 06:36 KST)
// 기능 · 확인 전 회사 관리자 홈 '🔒 회사 확인 중이에요': 빨리 확인받는 데 필요한 두 가지 (운영자가 보는 것)
//   · 접힌 한 줄 오른쪽 배지: '준비 n/2' · 둘 다 맞으면 '✓ 준비 끝'(초록)
//   · 펼치면 '빨리 확인받으려면' — 사업자등록번호(국세청 계산법: ✓ 형식 맞음 / 형식이 달라요 · 고치기 › / 비어 있어요 · 채우기 ›) · 문의 연락처(✓ 있음 / 비어 있어요 · 채우기 ›)
//   · 고치기·채우기를 누르면 회사 설정 그 칸으로 (#business_no · #contact_phone)
//   · 확인된 회사에는 안내 자체가 없음 (대조) · 기존 문구(되는 것 · 확인 뒤 열리는 것 · 알림)는 그대로
// 디자인 · 펼칠 때 내용이 0.25초 내려옴 · 배지 톡 (움직임 줄이기면 없음) · 접혀 있을 때 두 줄 높이 · 360px 옆으로 안 밀림
// node scripts/qa/batch433.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const C9 = '99999999-0000-4000-8000-000000043309'
const U9 = 'aaaaaaaa-0000-4000-8000-000000043309'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  // 직접 가입해 확인 전인 새 회사: 번호 형식이 다름 · 문의 연락처 없음
  await rest('companies', 'POST', { ...c1, id: C9, company_name: '확인전433', business_no: '222-33-44444', contact_phone: null, contact_name: null, company_address: null, seal_image: null, verified: false, active: true, created_at: new Date().toISOString() })
  await rest('users', 'POST', { ...ua, id: U9, name: '새대표433', phone: '01043300009', is_super: false })
  await rest('company_members', 'POST', { company_id: C9, user_id: U9, role: 'owner', created_at: new Date().toISOString() })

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
  const m = await mk(U9)
  const note = m.locator('[data-unverified]')
  const badge = () => note.locator('[data-verify-ready]')
  const check = (k) => note.locator(`[data-verify-check="${k}"]`)

  // ── 1. 번호 다름 · 연락처 없음 → 준비 0/2 ──
  await m.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok("접힌 한 줄 배지 '준비 0/2'", one(await badge().innerText().catch(() => '')) === '준비 0/2', one(await badge().innerText().catch(() => '')))
  const head = one(await note.locator('summary').innerText().catch(() => ''))
  ok('기존 한 줄 문구는 그대로', head.startsWith('🔒 회사 확인 중이에요') && head.endsWith('공고·확정·서류·출퇴근·정산은 지금 바로 돼요'), head)
  ok('접혀 있을 때 두 줄 높이 · 360px 옆으로 안 밀림', (await note.evaluate((el) => !el.open && el.getBoundingClientRect().height < 76).catch(() => false)) && (await noSide(m)))
  const anim = await badge().evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  ok('배지 톡 (pop)', anim === 'pop', anim)
  await note.locator('summary').click()
  await m.waitForTimeout(80)
  const slide = await note.locator('[data-verify-checks]').evaluate((el) => getComputedStyle(el.parentElement).animationName).catch(() => '')
  ok('펼치면 내용이 내려옴 (slide-down)', slide === 'slide-down', slide)
  await m.waitForTimeout(400)
  const body = one(await note.innerText().catch(() => ''))
  ok('기존 펼친 문구 그대로 (확인 뒤 열리는 것 · 알림)', body.includes('해피워크 전체 회원 명단') && body.includes('확인이 끝나면 휴대폰 알림으로 알려 드려요'))
  ok("'빨리 확인받으려면 · 운영자가 이 정보로 확인해요'", body.includes('빨리 확인받으려면 · 운영자가 이 정보로 확인해요'))
  ok("사업자등록번호: '형식이 달라요 · 고치기 ›' (빨강) → 회사 설정 #business_no", one(await check('business_no').innerText()) === '사업자등록번호 형식이 달라요 · 고치기 ›' && (await check('business_no').locator('a').getAttribute('href')) === '/admin/settings#business_no')
  ok("문의 연락처: '비어 있어요 · 채우기 ›' → 회사 설정 #contact_phone", one(await check('contact_phone').innerText()) === '문의 연락처 비어 있어요 · 채우기 ›' && (await check('contact_phone').locator('a').getAttribute('href')) === '/admin/settings#contact_phone')
  ok('펼친 뒤에도 360px 옆으로 안 밀림', await noSide(m))
  if (SHOTS) await note.screenshot({ path: `${SHOTS}/433-verify-checks.png` }).catch(() => {})
  await check('contact_phone').locator('a').click()
  await m.waitForURL((u) => u.pathname === '/admin/settings' && u.hash === '#contact_phone', { timeout: 10000 }).catch(() => {})
  ok('채우기를 누르면 회사 설정 그 칸으로', new URL(m.url()).pathname === '/admin/settings' && new URL(m.url()).hash === '#contact_phone', m.url())

  // ── 2. 번호 없음 ──
  await rest(`companies?id=eq.${C9}`, 'PATCH', { business_no: null })
  await m.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await note.locator('summary').click()
  await m.waitForTimeout(400)
  ok("번호 없음: '비어 있어요 · 채우기 ›'", one(await check('business_no').innerText()) === '사업자등록번호 비어 있어요 · 채우기 ›')

  // ── 3. 둘 다 맞음 → '✓ 준비 끝' ──
  await rest(`companies?id=eq.${C9}`, 'PATCH', { business_no: '220-81-62517', contact_phone: '01043300001' })
  await m.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const done = badge()
  ok("둘 다 맞으면 '✓ 준비 끝' (초록)", one(await done.innerText().catch(() => '')) === '✓ 준비 끝' && (await done.evaluate((el) => el.className.includes('text-emerald-700'))))
  await note.locator('summary').click()
  await m.waitForTimeout(400)
  ok("펼치면 '✓ 형식 맞음' · '✓ 있음' (채우기 링크 없음)", one(await check('business_no').innerText()) === '사업자등록번호 ✓ 형식 맞음' && one(await check('contact_phone').innerText()) === '문의 연락처 ✓ 있음' && (await note.locator('[data-verify-checks] a').count()) === 0)
  if (SHOTS) await note.screenshot({ path: `${SHOTS}/433-verify-ready.png` }).catch(() => {})

  // ── 4. 확인된 회사 (대조) · 움직임 줄이기 ──
  const a = await mk(A)
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('확인된 회사 홈에는 안내 없음 (대조)', (await a.locator('[data-unverified]').count()) === 0)
  await rest(`companies?id=eq.${C9}`, 'PATCH', { business_no: '222-33-44444' })
  const rm = await mk(U9, { reducedMotion: 'reduce' })
  await rm.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const anim2 = await rm.locator('[data-unverified] [data-verify-ready]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  await rm.locator('[data-unverified] summary').click()
  await rm.waitForTimeout(80)
  const slide2 = await rm.locator('[data-unverified] [data-verify-checks]').evaluate((el) => getComputedStyle(el.parentElement).animationName).catch(() => '?')
  ok('움직임 줄이기: 배지·펼침 애니메이션 없음', anim2 === 'none' && slide2 === 'none', `${anim2} ${slide2}`)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch433: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
