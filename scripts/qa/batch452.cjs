// 묶음 452 (정기 개선 2026-12-01 02:36 KST)
// 기능 · 여러 회사 · 창이 둘일 때 '다른 창에서 회사를 바꿨어요' 막대 (batch447·450):
//   저장하지 않고 고치던 내용이 있으면 '○○ 보기'는 한 번 멈춤 → '고친 내용은 사라져요 · 남기려면 ‘계속’' · 버튼 '한 번 더 누르면 열어요'
//   · 4초 안에 한 번 더 누르면 그 회사로 열림 · 4초가 지나면 처음 버튼으로 · 고친 게 없으면 예전처럼 바로 열림
//   (예전: 바로 열려 고친 내용이 말없이 사라짐 — '계속'을 누르면 내용을 그대로 옮겨 오는 것(batch450)과 달리)
// 디자인 · 한 번 더 누를 수 있는 4초가 버튼 아래에서 줄어듦 (근무 종료 버튼과 같은 모양) · 안내 0.25초 톡 · 움직임 줄이기면 없음
//        · 관리자 공고 화면 '확인 0명'이면 숫자 흐리게 (값은 그대로 · 본 사람이 생기면 진하게) · 360px
// node scripts/qa/batch452.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000045202'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째452', contact_name: '둘째담당', verified: true, seal_image: null, created_at: new Date(Date.now() - 3600e3).toISOString() })

  const b = await chromium.launch()
  const errs = []
  const mkCtx = async (opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }])
    return ctx
  }
  const page = async (ctx) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message.slice(0, 160))); return p }
  const sel = (p) => p.locator('header select[name=company]')
  const waitCo = (p, co) => p.waitForFunction((c) => document.querySelector('header select[name=company]')?.value === c, co, { timeout: 15000 }).catch(() => {})
  const openBtn = (p) => p.locator('[data-tab-guard-open]')
  const staleBy = async (p1, p2, co) => {
    await p2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await sel(p2).selectOption(co)
    await waitCo(p2, co)
    return p1.locator('[data-tab-guard]').waitFor({ timeout: 8000 }).then(() => true, () => false)
  }
  const ctx = await mkCtx()
  const p1 = await page(ctx)
  const p2 = await page(ctx)

  // ── 1. 회사 설정을 고치던 중 → '둘째452 보기' 한 번: 멈춤 ──
  await p1.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  await p1.locator('input[name=contact_name]').fill('고치던담당452')
  await p1.waitForTimeout(200)
  ok('준비: 막대가 뜸', await staleBy(p1, p2, C2))
  await openBtn(p1).click()
  await p1.waitForTimeout(400)
  const lose = one(await p1.locator('[data-tab-guard-lose]').innerText().catch(() => ''))
  ok("한 번 누르면 멈춤: '고친 내용은 사라져요 · 남기려면 ‘계속’' · 버튼 '한 번 더 누르면 열어요' · 그대로 이 화면", lose === '고친 내용은 사라져요 · 남기려면 ‘계속’' && one(await openBtn(p1).innerText()) === '한 번 더 누르면 열어요' && (await openBtn(p1).getAttribute('data-tab-guard-open')) === 'armed' && new URL(p1.url()).pathname === '/admin/settings' && (await p1.locator('input[name=contact_name]').inputValue()) === '고치던담당452', lose)
  const drain = await p1.locator('[data-tab-guard-drain]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDirection, getComputedStyle(e).animationDuration]).catch(() => [])
  const pop = await p1.locator('[data-tab-guard-lose]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok('버튼 아래 4초 막대가 줄어듦 · 안내 0.25초 톡', drain[0] === 'grow' && drain[1] === 'reverse' && drain[2] === '4s' && pop[0] === 'pop' && pop[1] === '0.25s', JSON.stringify([drain, pop]))
  ok('360px 옆으로 안 밀림', await noSide(p1))
  if (SHOTS) await p1.locator('[data-tab-guard]').screenshot({ path: `${SHOTS}/452-armed.png` }).catch(() => {})

  // ── 2. 4초가 지나면 처음 버튼으로 ──
  await p1.waitForTimeout(4300)
  ok("4초 뒤: 다시 '둘째452 보기'", (await openBtn(p1).innerText()).replace(/\s/g, '') === '둘째452보기' && (await openBtn(p1).getAttribute('data-tab-guard-open')) === '', one(await openBtn(p1).innerText()))
  ok('안내 줄은 원래 문구로', (await p1.locator('[data-tab-guard-lose]').count()) === 0 && (await p1.locator('[data-tab-guard]').innerText()).includes('섞이지 않게 이 화면의 저장은 막아 뒀어요'))

  // ── 3. 두 번 누르면 그 회사로 열림 (고친 내용은 옮기지 않음) ──
  await openBtn(p1).click()
  await p1.waitForTimeout(250)
  await openBtn(p1).click()
  await waitCo(p1, C2)
  await p1.waitForTimeout(800)
  ok('두 번 누르면 둘째452 회사 설정으로 · 고치던 값은 안 옮겨짐', (await sel(p1).inputValue()) === C2 && (await p1.locator('input[name=contact_name]').inputValue()) === '둘째담당' && (await p1.locator('[data-tab-guard]').count()) === 0)

  // ── 4. 고친 게 없으면 예전처럼 한 번에 ──
  await p1.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await waitCo(p1, C2)
  ok('준비: 반대로 창2에서 주식회사 테스트로', await staleBy(p1, p2, C1))
  await openBtn(p1).click()
  await waitCo(p1, C1)
  ok('고친 게 없으면 한 번에 열림 (예전 그대로)', (await sel(p1).inputValue()) === C1 && (await p1.locator('[data-tab-guard]').count()) === 0)

  // ── 5. 디자인: 공고 화면 '확인 0명' 흐리게 ──
  await p1.goto(`${D}/admin/jobs/${J}`, { waitUntil: 'networkidle' })
  const v0 = await p1.locator('b[data-view-zero], p:has(> span [data-view-live]) b').first().evaluate((e) => [e.textContent.trim(), e.hasAttribute('data-view-zero'), e.className.includes('text-mute')]).catch(() => [])
  ok("아무도 안 봤으면 '확인 0명'의 0이 흐림", v0[0] === '0' && v0[1] && v0[2], JSON.stringify(v0))
  const now = new Date().toISOString()
  await rest('job_views', 'POST', { job_id: J, viewer: 'v452a', user_id: W, first_seen: now, last_seen: now, visits: 1 })
  await p1.reload({ waitUntil: 'networkidle' })
  const stat = p1.locator('p:has(> span [data-view-live])').first()
  const v1 = await stat.locator('span').first().locator('b').evaluate((e) => [e.textContent.trim(), e.hasAttribute('data-view-zero'), e.className.includes('text-mute')]).catch(() => [])
  ok("본 사람이 생기면(1명) 진하게 · 문구 '확인 1명' 그대로", v1[0] === '1' && !v1[1] && !v1[2] && one(await stat.innerText()).startsWith('확인 1명'), JSON.stringify(v1) + ' ' + one(await stat.innerText().catch(() => '')))

  // ── 6. 움직임 줄이기 ──
  const rctx = await mkCtx({ reducedMotion: 'reduce' })
  const r1 = await page(rctx)
  const r2 = await page(rctx)
  await r2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await sel(r2).selectOption(C1)
  await waitCo(r2, C1)
  await r1.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  await r1.locator('input[name=contact_name]').fill('줄이기452')
  await r1.waitForTimeout(200)
  await staleBy(r1, r2, C2)
  await openBtn(r1).click()
  await r1.waitForTimeout(300)
  const rd = await r1.locator('[data-tab-guard-drain]').evaluate((e) => getComputedStyle(e).display).catch(() => '?')
  const rp = await r1.locator('[data-tab-guard-lose]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 막대 숨김 · 톡 없음 (멈춤은 그대로)', rd === 'none' && rp === 'none' && (await openBtn(r1).getAttribute('data-tab-guard-open')) === 'armed', JSON.stringify([rd, rp]))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch452: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
