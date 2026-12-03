// 묶음 474 (정기 개선 2026-12-03 13:36 KST)
// 기능 · 여러 회사 (새 회사 시작): 공고를 한 번도 안 올린 새 회사의 '🚀 해피워크 시작하기'에
//   내가 대표·관리자로 있는 다른 회사에 공고가 있으면 '첫 공고 올리기' 바로 아래 '또는 내 다른 회사 공고로 시작 · 테스트 공고 n개 · 날짜만 바꿔 올려요 ›'
//   → 새 공고 화면 '내 다른 회사 공고로 시작'이 펼쳐진 채로(테두리 한 번) · 공고 제목은 홈에 안 보임(회사 이름·개수만)
//   · 최고 관리자가 들러 본 새 회사 · 다른 회사가 없는 관리자 · 공고가 있는 회사에선 안 보임
//   · 0.25초 올라옴 (움직임 줄이기면 없음)
// 디자인 · 관리자 홈 '다른 회사' 칩: 360px에서 '주식회사 테...'로 정작 이름이 잘리던 것 → 화면엔 '테스트'만 (주식회사는 읽어 주기·검색엔 그대로 · 길게 누르면 전체 이름)
// node scripts/qa/batch474.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
// 새 회사 NC (공고 없음) · 대표 ADM3 (C1 관리자이기도 함 · 최고 관리자 아님) · NC에만 있는 관리자 ADM4
const NC = '99999999-0000-4000-8000-0000004740c1'
const ADM3 = 'aaaaaaaa-0000-4000-8000-000000047403'
const ADM4 = 'aaaaaaaa-0000-4000-8000-000000047404'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: NC, company_name: '봄날기획', verified: true, created_at: new Date(Date.now() - 2 * 3600e3).toISOString() })
  await rest('users', 'POST', { id: ADM3, role: 'admin', is_super: false, name: '박봄날', phone: '01066664444', pin_hash: 'x', member_type: 'worker' })
  await rest('users', 'POST', { id: ADM4, role: 'admin', is_super: false, name: '이혼자', phone: '01066665555', pin_hash: 'x', member_type: 'worker' })
  await rest('company_members', 'POST', { company_id: NC, user_id: ADM3, role: 'owner' })
  await rest('company_members', 'POST', { company_id: C1, user_id: ADM3, role: 'admin', created_at: new Date(Date.now() - 30 * 864e5).toISOString() })
  await rest('company_members', 'POST', { company_id: NC, user_id: ADM4, role: 'owner' })
  // C1에 새 문의 하나 (홈 '다른 회사' 줄에 C1 칩이 나오게)
  await rest('messages', 'POST', { thread_user_id: W, sender_id: W, from_admin: false, company_id: C1, body: '내일 몇 시까지 가면 될까요?', read_at: null, created_at: new Date().toISOString(), user: { id: W, name: '근무자', phone: '01033334444', photo_at: null } })
  // 기대값: C1의 취소 안 한 공고 (최근 6개까지)
  const c1Jobs = ((await rest(`jobs?company_id=eq.${C1}`)) ?? []).filter((j) => j.status !== 'cancelled')
  const N = Math.min(6, c1Jobs.length)

  const b = await chromium.launch()
  const errs = []
  const open = async (uid, company, path = '/admin', reduce = false) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    return p
  }

  // ── 1. 새 회사 NC 대표 ADM3 (C1 관리자이기도 함): 시작하기에 '내 다른 회사 공고로 시작'
  const p = await open(ADM3, NC)
  ok('새 회사 시작하기 카드 보임', (await p.locator('[data-start-steps]').count()) === 1)
  const box = p.locator('[data-start-import]')
  ok("'또는 내 다른 회사 공고로 시작' 보임 ('첫 공고 올리기' 바로 아래)", (await box.count()) === 1 && N > 0, `N=${N}`)
  const boxText = one(await box.textContent().catch(() => ''))
  ok(`'테스트 공고 ${N}개 · 날짜만 바꿔 올려요' (주식회사 없이 부르는 이름)`, boxText === `테또는 내 다른 회사 공고로 시작테스트 공고 ${N}개 · 날짜만 바꿔 올려요›`, boxText)
  ok("'첫 공고 올리기' 단계 안에 붙어 있음", (await p.locator('[data-start-steps] li:has([data-next-step]) [data-start-import]').count()) === 1)
  ok('개수 표시가 실제 C1 공고 수와 같음', (await box.getAttribute('data-start-import')) === String(N))
  ok('공고 제목은 홈에 안 보임 (회사 이름·개수만)', c1Jobs.every((j) => !boxText.includes(j.title)))
  ok('길게 누르면 전체 회사 이름 (title)', (await box.locator('[title]').getAttribute('title').catch(() => '')) === '주식회사 테스트')
  const anim = await box.evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration].join())
  ok('0.25초 올라옴', anim === 'rise,0.25s', anim)
  const fit = await box.evaluate((el) => {
    const r = el.getBoundingClientRect()
    const parts = [...el.querySelectorAll('[data-start-import-from] > span')].map((s) => s.getClientRects().length)
    return { inBox: [...el.querySelectorAll('b, span')].every((s) => s.getBoundingClientRect().right <= r.right + 1), parts, cut: [...el.querySelectorAll('b, span')].some((s) => s.scrollWidth > s.clientWidth + 1 && getComputedStyle(s).overflow === 'hidden') }
  })
  ok('잘린 글 없음 · 두 덩어리는 각각 한 줄 (360px)', fit.inBox && !fit.cut && fit.parts.length === 2 && fit.parts.every((n) => n === 1), JSON.stringify(fit))
  ok('360px 옆으로 안 밀림', await noSide(p))
  if (SHOTS) {
    await p.locator('[data-start-steps]').scrollIntoViewIfNeeded().catch(() => {})
    await p.waitForTimeout(400)
    await p.locator('[data-start-steps]').screenshot({ path: `${SHOTS}/474-start-import.png` }).catch(() => {})
  }

  // ── 2. 디자인: '다른 회사' 줄 C1 칩 — 화면엔 '테스트' · 읽어 주기·검색엔 '주식회사 테스트'
  const chip = p.locator('[data-other-companies] [data-other-name]').first()
  ok("'다른 회사' 줄에 C1 칩", (await chip.count()) === 1)
  const ci = await chip.evaluate((el) => {
    const vis = [...el.childNodes].filter((n) => n.nodeType === 3 || !n.hasAttribute('data-legal')).map((n) => n.textContent).join('')
    const legal = [...el.querySelectorAll('[data-legal]')].map((n) => n.getBoundingClientRect().width)
    return { vis, legal, all: el.textContent.replace(/\s+/g, ' ').trim(), title: el.getAttribute('title'), cut: el.scrollWidth > el.clientWidth + 1, raw: el.closest('button').innerText, inner: el.closest('button').innerText.replace(/\s+/g, ' ') }
  })
  ok("화면에 보이는 이름 '테스트' (잘리지 않음 · 주식회사는 1px 안쪽)", ci.vis === '테스트' && !ci.cut && ci.legal.length === 1 && ci.legal[0] <= 1, JSON.stringify(ci))
  ok("복사·읽기 글은 한 줄 '주식회사 테스트' (줄바꿈으로 안 끊김)", ci.raw.startsWith('주식회사 테스트'), JSON.stringify(ci.raw))
  ok("읽어 주기·검색엔 '주식회사 테스트' 그대로 · title도", ci.all === '주식회사 테스트' && ci.title === '주식회사 테스트' && /주식회사 테스트/.test(ci.inner), JSON.stringify(ci))
  ok("hasText '주식회사 테스트'로 찾아짐 (예전 검사 그대로)", (await p.locator('[data-other-companies] button', { hasText: '주식회사 테스트' }).count()) === 1)
  ok("문의 수 표시 (새 문의 포함)", /문의\s*[1-9]/.test(ci.inner), ci.inner)
  if (SHOTS) {
    await p.locator('[data-other-companies]').scrollIntoViewIfNeeded().catch(() => {})
    await p.waitForTimeout(300)
    await p.locator('[data-other-companies]').screenshot({ path: `${SHOTS}/474-other-chip.png` }).catch(() => {})
  }

  // ── 3. 누르면 새 공고 화면 '내 다른 회사 공고로 시작'이 펼쳐진 채로 + 테두리 한 번
  await Promise.all([p.waitForURL(/\/admin\/jobs\/new\?import=1/, { timeout: 20000 }).catch(() => {}), box.click()])
  await p.locator('details#import').waitFor({ timeout: 20000 }).catch(() => {})
  ok('새 공고 화면으로 (?import=1)', /\/admin\/jobs\/new\?import=1$/.test(p.url()), p.url())
  ok("'내 다른 회사 공고로 시작' 펼쳐짐 + 테두리 한 번", (await p.locator('details#import').evaluate((el) => el.open && el.hasAttribute('data-ring-once')).catch(() => false)) === true)
  ok(`가져올 공고 ${N}개가 바로 보임`, (await p.locator('[data-import-job]').count()) === N && (await p.locator('[data-import-job]').first().isVisible()))
  ok('360px 옆으로 안 밀림 (새 공고)', await noSide(p))
  if (SHOTS) {
    await p.waitForTimeout(400)
    await p.screenshot({ path: `${SHOTS}/474-import-open.png` }).catch(() => {})
  }
  // 그냥 들어오면 예전처럼 접힘
  await p.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
  ok('그냥 들어오면 예전처럼 접혀 있음', (await p.locator('details#import').evaluate((el) => !el.open && !el.hasAttribute('data-ring-once')).catch(() => false)) === true)

  // ── 4. 안 보이는 경우
  const q1 = await open(A, NC)
  ok('최고 관리자가 들러 본 새 회사: 시작하기는 보여도 가져오기 안내 없음', (await q1.locator('[data-start-steps]').count()) === 1 && (await q1.locator('[data-start-import]').count()) === 0)
  const q2 = await open(ADM4, NC)
  ok('다른 회사가 없는 관리자: 안내 없음', (await q2.locator('[data-start-steps]').count()) === 1 && (await q2.locator('[data-start-import]').count()) === 0)
  const q3 = await open(ADM3, C1)
  ok('공고가 있는 회사(C1): 안내 없음', (await q3.locator('[data-start-import]').count()) === 0)
  ok("C1에서 본 '다른 회사' 줄의 새 회사 칩 이름은 그대로 (법인 표시 없는 이름)", (await q3.locator('[data-other-companies] [data-other-name]').evaluateAll((els) => els.every((e) => e.textContent.trim() === e.getAttribute('data-other-name')))) === true)

  // ── 5. 움직임 줄이기: 올라오는 움직임 없음
  const r = await open(ADM3, NC, '/admin', true)
  ok('움직임 줄이기: 안내는 그대로 · 움직임 없음', (await r.locator('[data-start-import]').evaluate((el) => getComputedStyle(el).animationName).catch(() => 'x')) === 'none')

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
