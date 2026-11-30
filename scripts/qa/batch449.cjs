// 묶음 449 (정기 개선 2026-11-30 17:36 KST)
// 기능 · 회사 간 자료 분리 점검 4 (창이 둘일 때 · 폼이 아닌 버튼): 다른 창에서 회사를 바꾼 뒤 옛 회사 화면에서 누르는 공고 버튼
//   (인원 보이기 켜기 · 이체 목록) 은 서버가 막음 → 공고가 안 바뀜 · 반대쪽 창도 같음
//   (대조: '계속'으로 그 회사로 다시 고르면 같은 버튼이 됨) — 폼 저장은 batch447(막대가 막음)
// 디자인 · 관리자 위 회사 고르기: 🏢 그림 글자 대신 지금 회사의 첫 글자 동그라미 · 바꾸면 그 글자로 0.25초 톡 · 움직임 줄이기면 없음
//        · 정산 탭 '행사 비용 · 외주 없음'이 0원이면 흐리게 (값은 그대로 · 일한 뒤에는 진하게) · 360px
// node scripts/qa/batch449.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000044902', J2 = 'cccccccc-0000-4000-8000-000000044902'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const inShift = () => { const d = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); return { clock_in: `${d}T01:00:00.000Z`, clock_out: `${d}T05:00:00.000Z` } }
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return r.text()
    },
    { id: idOf('admin', name), args },
  )
const hidden = async (j) => JSON.stringify((((await rest(`jobs?id=eq.${j}`)) ?? [])[0] ?? {}).hidden_fields ?? [])

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [job] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _b, ...jl } = job
  const at = new Date(Date.now() - 3600e3).toISOString()
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째449', verified: true, seal_image: null, created_at: at })
  await rest('jobs', 'POST', { ...jl, id: J2, company_id: C2, company: { company_name: '둘째449' }, title: '둘째행사449', hidden_fields: [], created_at: at })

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
  const mark = (p) => p.locator('header [data-switcher-mark] [data-company-mark]')

  // ── 1. 창 둘: 창2에서 둘째449로 바꿈 → 창1(주식회사 테스트 공고 화면)의 버튼은 서버가 막음 ──
  const ctx = await mkCtx()
  const p1 = await page(ctx)
  const p2 = await page(ctx)
  await p1.goto(`${D}/admin/jobs/${J}`, { waitUntil: 'networkidle' })
  await p2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('준비: 서버 동작 id', !!idOf('admin', 'setHeadcountShown') && !!idOf('admin', 'transferList'))
  const h0 = await hidden(J)
  await sel(p2).selectOption(C2)
  await waitCo(p2, C2)
  const stale = await p1.locator('[data-tab-guard]').waitFor({ timeout: 8000 }).then(() => true, () => false)
  ok('창1에 다른 창에서 바꿨다는 막대 (batch447)', stale)
  const r1 = await call(p1, 'setHeadcountShown', [J, true])
  ok("창1(옛 회사 화면)에서 '인원 보이기 켜기' → '공고를 찾을 수 없어요' · 공고 그대로", r1.includes('공고를 찾을 수 없어요') && (await hidden(J)) === h0, r1.slice(-80))
  const r2 = await call(p1, 'transferList', [J])
  ok("창1에서 '이체 목록' → '공고를 찾을 수 없습니다' (계좌 목록 안 나옴)", r2.includes('공고를 찾을 수 없습니다') && !r2.includes('"ok"'), r2.slice(-80))

  // ── 2. 대조: '계속'으로 다시 고르면 같은 버튼이 됨 · 이번엔 창2(둘째449 화면) 버튼이 막힘 ──
  await p1.locator('[data-tab-guard-keep]').click()
  await waitCo(p1, C1)
  await p1.waitForTimeout(500)
  const r3 = await call(p1, 'setHeadcountShown', [J, true])
  const h1 = await hidden(J)
  ok("대조: '계속' 뒤 창1에서 '인원 보이기 켜기'가 됨", r3.includes('"ok":true') && h1 !== h0, `${r3.slice(-40)} ${h1}`)
  await call(p1, 'setHeadcountShown', [J, false])
  await p2.locator('[data-tab-guard]').waitFor({ timeout: 8000 }).catch(() => {})
  const j2before = await hidden(J2)
  const r4 = await call(p2, 'setHeadcountShown', [J2, true])
  ok('반대쪽: 창2(둘째449 화면)에서 둘째449 공고 버튼 → 막힘 · 그대로', r4.includes('공고를 찾을 수 없어요') && (await hidden(J2)) === j2before, r4.slice(-60))

  // ── 3. 디자인: 회사 고르기 옆 첫 글자 동그라미 ──
  const p3 = await page(ctx)
  await p3.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const htxt = await p3.locator('header').innerText()
  ok("회사 고르기 옆: 🏢 대신 지금 회사 첫 글자 '테'", (await mark(p3).count()) === 1 && one(await mark(p3).innerText()) === '테' && !htxt.includes('🏢'), one(await mark(p3).innerText().catch(() => '')))
  if (SHOTS) await p3.locator('header').screenshot({ path: `${SHOTS}/449-switcher-mark.png` }).catch(() => {})
  await sel(p3).selectOption(C2)
  await waitCo(p3, C2)
  await p3.waitForTimeout(300)
  const anim = await mark(p3).evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
  ok("둘째449로 바꾸면 '둘' · 0.25초 톡", one(await mark(p3).innerText()) === '둘' && anim[0] === 'pop' && anim[1] === '0.25s', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림 (머리글)', await noSide(p3))
  if (SHOTS) await p3.locator('header').screenshot({ path: `${SHOTS}/449-switcher-mark-2.png` }).catch(() => {})
  const rctx = await mkCtx({ reducedMotion: 'reduce' })
  const rp = await page(rctx)
  await rp.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const ranim = await mark(rp).evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 톡 없음', ranim === 'none', ranim)

  // ── 4. 디자인: 정산 탭 행사 비용 0원 흐리게 ──
  await sel(rp).selectOption(C1)
  await waitCo(rp, C1)
  await rp.goto(`${D}/admin/jobs/${J}?tab=pay`, { waitUntil: 'networkidle' })
  const cost = rp.locator('[data-cost-compact] b')
  const c0 = await cost.evaluate((e) => [e.textContent.trim(), e.hasAttribute('data-cost-zero'), e.className.includes('text-mute')]).catch(() => [])
  ok("아직 퇴근 전(0원): '행사 비용 · 외주 없음 0원' 흐리게", c0[0] === '0원' && c0[1] && c0[2], JSON.stringify(c0))
  if (SHOTS) await rp.locator('[data-cost-compact]').screenshot({ path: `${SHOTS}/449-cost-zero.png` }).catch(() => {})
  await rest(`attendance?user_id=eq.${W}`, 'PATCH', inShift())
  await rp.goto(`${D}/admin/jobs/${J}?tab=pay`, { waitUntil: 'networkidle' })
  const c1v = await cost.evaluate((e) => [e.textContent.trim(), e.hasAttribute('data-cost-zero'), e.className.includes('text-mute')]).catch(() => [])
  ok('일한 뒤(0원보다 큼): 진하게', c1v[0] !== '0원' && /원$/.test(c1v[0] ?? '') && !c1v[1] && !c1v[2], JSON.stringify(c1v))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch449: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
