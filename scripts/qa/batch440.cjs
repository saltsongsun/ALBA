// 묶음 440 (정기 개선 2026-11-29 20:36 KST)
// 기능 · 관리자 서류 목록: 근무가 시작됐는데 아직 서명 안 한 줄('서명 안 함 · 근무 시작됨 ›')에 바로 '전화' (tel:)
//   · 근무 전 서명 대기 · 서명 끝난 줄에는 없음 · 기존 '서명 안 함 · 근무 시작됨 ›' 링크와 '보기'는 그대로
// 디자인 · 상태 칩(전체 · 서명 완료 · 서명 대기)이 0건이면 흐리게 (고른 칩은 그대로) · '전화' 톡 0.25초(움직임 줄이기면 없음)
//   · 360px 옆으로 안 밀림
// node scripts/qa/batch440.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
const DOC = 'dddddddd-0000-4000-8000-000000000004', DOC_SIGNED = 'dddddddd-0000-4000-8000-000000000005'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const today = kday(0)
  // 오늘 시작한 공고 · 서명 대기 서류 DOC(근무자) · 서명 끝난 서류 DOC_SIGNED
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00' })
  const [doc] = await rest(`signed_docs?id=eq.${DOC}`)
  const [w] = await rest(`users?id=eq.${doc.user_id}`)

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const a = await mk()
  const go = async (q = '') => {
    await a.goto(`${D}/admin/docs${q}`, { waitUntil: 'networkidle' })
    await a.waitForTimeout(200)
    // 공고 묶음이 접혀 있으면 펼침
    await a.locator('details[data-docs-job]:not([open]) > summary, details:not([open]) > summary').first().click().catch(() => {})
    await a.waitForTimeout(300)
  }
  const row = (id) => a.locator(`[data-doc-row="${id}"]`)
  const zeroChips = () => a.locator('[data-docs-status] a').evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.hasAttribute('data-docs-chip-zero') && e.className.includes('opacity-60')]))

  // ── 1. 근무 시작 · 서명 전: '전화' ──
  await go()
  const call = row(DOC).locator('[data-doc-row-call]')
  ok("근무 시작·서명 전 줄: '전화' (그 근무자 번호)", (await call.count()) === 1 && (await call.getAttribute('href')) === `tel:${w.phone}` && one(await call.innerText()) === '전화')
  ok("기존 '서명 안 함 · 근무 시작됨 ›' 링크와 '보기' 그대로", one(await row(DOC).locator('[data-doc-row-late]').innerText().catch(() => '')) === '서명 안 함 · 근무 시작됨 ›' && (await row(DOC).getByRole('link', { name: '보기' }).count()) === 1)
  ok('서명 끝난 줄에는 전화 없음', (await row(DOC_SIGNED).count()) === 1 && (await row(DOC_SIGNED).locator('[data-doc-row-call]').count()) === 0)
  const anim = await call.evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
  ok('전화 톡 0.25초 (pop)', anim[0] === 'pop' && anim[1] === '0.25s', JSON.stringify(anim))
  ok('한 줄에 들어감 · 360px 옆으로 안 밀림', (await row(DOC).evaluate((el) => el.getBoundingClientRect().height < 90)) && (await noSide(a)))
  const z1 = await zeroChips()
  ok('0건 칩 없음 → 흐린 칩 없음', z1.every(([, z]) => !z), JSON.stringify(z1))
  if (SHOTS) await a.locator('[data-docs-job-list]').first().screenshot({ path: `${SHOTS}/440-docs-call.png` }).catch(() => {})

  // ── 2. 근무 전 서명 대기: 전화 없음 ──
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: kday(2), end_date: kday(2) })
  await go()
  ok("근무 전 '서명 대기 · 요청 …' 줄에는 전화 없음", (await row(DOC).locator('[data-doc-row-call]').count()) === 0 && one(await row(DOC).innerText()).includes('서명 대기 · 요청'))

  // ── 3. 서명 대기 0건 → 그 칩만 흐리게 · 고르면 그대로 ──
  await rest(`signed_docs?id=eq.${DOC}`, 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
  await go()
  const z2 = await zeroChips()
  ok("'서명 대기 0' 칩만 흐리게", JSON.stringify(z2.map(([t, z]) => [t.replace(/\s+/g, ' '), z])) === JSON.stringify([['전체 2', false], ['서명 완료 2', false], ['서명 대기 0', true]]), JSON.stringify(z2))
  await go('?status=pending')
  const sel = a.locator('[data-docs-status] a', { hasText: '서명 대기' })
  ok('고른 칩은 0건이어도 흐리지 않음 (주황)', !(await sel.evaluate((e) => e.hasAttribute('data-docs-chip-zero') || e.className.includes('opacity-60'))) && (await sel.evaluate((e) => e.className.includes('bg-amber-500'))))
  if (SHOTS) await a.locator('[data-docs-status]').screenshot({ path: `${SHOTS}/440-docs-chips.png` }).catch(() => {})

  // ── 4. 움직임 줄이기 ──
  await rest(`signed_docs?id=eq.${DOC}`, 'PATCH', { status: 'pending', signed_at: null })
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today })
  const rm = await mk({ reducedMotion: 'reduce' })
  await rm.goto(`${D}/admin/docs`, { waitUntil: 'networkidle' })
  await rm.locator('details:not([open]) > summary').first().click().catch(() => {})
  await rm.waitForTimeout(300)
  const anim2 = await rm.locator('[data-doc-row-call]').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 애니메이션 없음', anim2 === 'none', anim2)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch440: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
