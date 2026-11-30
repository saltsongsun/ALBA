// 묶음 450 (정기 개선 2026-11-30 20:36 KST)
// 기능 · 여러 회사 · 창이 둘일 때 '다른 창에서 회사를 바꿨어요' 막대의 '○○ 계속' (batch447):
//   · 보던 화면 그대로 돌아옴 (공고 고치기 · 공고 화면 등 그 회사 것이면 · 예전: 메뉴 목록으로)
//   · 저장하지 않고 고치던 칸은 그대로 다시 채워짐 → 저장하지 않은 변경 안내도 그대로 (예전: 화면이 새로 열려 고친 내용이 사라짐)
//   · 다시 채운 뒤 저장하면 그 회사에만 저장 · 고친 게 없으면 알림 없음 · '보기'(다른 회사)로는 채우지 않음
// 디자인 · '고친 내용을 그대로 옮겨 왔어요 · 저장을 눌러 주세요' 0.25초 톡 (저장 바 위 · 잠깐 · 위쪽 '화면으로 바꿨어요' 안내와 안 겹침) · 다시 채운 칸 둘레가 0.3초 진해짐
//        · 움직임 줄이기면 없음 · 360px
// node scripts/qa/batch450.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000045002'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째450', contact_name: '둘째담당', verified: true, seal_image: null, created_at: new Date(Date.now() - 3600e3).toISOString() })
  const title0 = (await rest(`jobs?id=eq.${J}`))[0].title
  const contact = async (co) => ((await rest(`companies?id=eq.${co}`)) ?? [])[0]?.contact_name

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
  const guard = (p) => p.locator('[data-tab-guard]')
  const toast = (p) => p.locator('[data-tab-guard-restored]')
  const dirty = (p) => p.evaluate(() => document.documentElement.dataset.unsavedForm === '1')
  // 창2에서 회사를 바꿔 창1에 막대를 띄움
  const staleBy = async (p1, p2, co) => {
    await p2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await sel(p2).selectOption(co)
    await waitCo(p2, co)
    return p1.locator('[data-tab-guard]').waitFor({ timeout: 8000 }).then(() => true, () => false)
  }

  const ctx = await mkCtx()
  const p1 = await page(ctx)
  const p2 = await page(ctx)

  // ── 1. 공고 고치기에서 제목을 고치던 중 → 다른 창에서 회사를 바꿈 → '계속' ──
  await p1.goto(`${D}/admin/jobs/${J}/edit`, { waitUntil: 'networkidle' })
  await p1.locator('input[name=title]').fill('고친제목450')
  await p1.waitForTimeout(200)
  ok('준비: 공고 고치기에서 제목을 고침 (저장 안 함)', await dirty(p1))
  ok('창2에서 둘째450으로 바꾸면 창1에 막대', await staleBy(p1, p2, C2))
  await p1.locator('[data-tab-guard-keep]').click()
  await waitCo(p1, C1)
  const shown = await toast(p1).waitFor({ timeout: 8000 }).then(() => true, () => false)
  ok("'계속': 보던 공고 고치기 화면 그대로 (예전: 공고 목록)", new URL(p1.url()).pathname === `/admin/jobs/${J}/edit` && (await guard(p1).count()) === 0, p1.url())
  ok("고친 제목 '고친제목450'이 그대로 · 저장하지 않은 변경으로 남음 · 공고는 아직 그대로", shown && (await p1.locator('input[name=title]').inputValue()) === '고친제목450' && (await dirty(p1)) && (await rest(`jobs?id=eq.${J}`))[0].title === title0)
  const anim = await toast(p1).evaluate((el) => [el.textContent.trim(), getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
  ok("'고친 내용을 그대로 옮겨 왔어요 · 저장을 눌러 주세요' 0.25초 톡", anim[0] === '고친 내용을 그대로 옮겨 왔어요 · 저장을 눌러 주세요' && anim[1] === 'pop' && anim[2] === '0.25s', JSON.stringify(anim))
  if (SHOTS) await p1.screenshot({ path: `${SHOTS}/450-restored.png` })
  // 두 안내가 함께 떠 있을 때 위아래로 겹치지 않음 (없으면 기다리지 않음)
  const apart = async (sel2) => {
    const a = await toast(p1).boundingBox({ timeout: 1000 }).catch(() => null), o = await p1.locator(sel2).first().boundingBox({ timeout: 1000 }).catch(() => null)
    return !!a && (!o || a.y >= o.y + o.height || a.y + a.height <= o.y)
  }
  const flash = 'main [role=status]:has-text("화면으로 바꿨어요"), [data-flash-floating] [role=status]'
  ok("위쪽 '○○ 화면으로 바꿨어요' 안내와 안 겹침", (await p1.locator(flash).count()) >= 1 && (await apart(flash)))
  ok('360px 옆으로 안 밀림', await noSide(p1))
  await p1.waitForTimeout(3800)
  ok('알림은 잠깐 뒤 사라짐', (await toast(p1).count()) === 0)

  // ── 2. 회사 설정: 다시 채운 뒤 저장하면 그 회사에만 ──
  await p2.goto(`${D}/admin`, { waitUntil: 'networkidle' }) // 창2도 지금 회사(주식회사 테스트)로
  await p1.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  const c2before = await contact(C2)
  await p1.locator('input[name=contact_name]').fill('새담당450')
  await p1.waitForTimeout(200)
  ok('창2에서 다시 둘째450으로 → 창1(회사 설정)에 막대', await staleBy(p1, p2, C2))
  await p1.locator('[data-tab-guard-keep]').click()
  await waitCo(p1, C1)
  await toast(p1).waitFor({ timeout: 8000 }).catch(() => {})
  ok('저장 바와 안 겹침', await apart('[data-unsaved]'))
  ok("회사 설정 그대로 · '새담당450' 다시 채움 · 아래 '저장하지 않은 변경이 있어요'", new URL(p1.url()).pathname === '/admin/settings' && (await p1.locator('input[name=contact_name]').inputValue()) === '새담당450' && (await p1.locator('[data-unsaved]').count()) === 1)
  await p1.locator('[data-unsaved] button[type=submit]').click()
  for (let i = 0; i < 20 && (await contact(C1)) !== '새담당450'; i++) await p1.waitForTimeout(300)
  ok('저장하면 주식회사 테스트에만 저장 · 둘째450은 그대로', (await contact(C1)) === '새담당450' && (await contact(C2)) === c2before, `${await contact(C1)} / ${await contact(C2)}`)

  // ── 3. 고친 게 없으면: 보던 화면으로만 돌아오고 알림 없음 ──
  await p2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await p1.goto(`${D}/admin/jobs/${J}?tab=pay`, { waitUntil: 'networkidle' })
  await staleBy(p1, p2, C2)
  await p1.locator('[data-tab-guard-keep]').click()
  await waitCo(p1, C1)
  await p1.waitForTimeout(1500)
  const u3 = new URL(p1.url())
  ok("고친 게 없으면: 그 공고 정산 탭 그대로 · 알림 없음", u3.pathname === `/admin/jobs/${J}` && u3.searchParams.get('tab') === 'pay' && (await toast(p1).count()) === 0, p1.url())

  // ── 4. '보기'(다른 회사)로는 채우지 않음 ──
  await p2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await p1.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  await p1.locator('input[name=contact_name]').fill('섞이면안됨450')
  await staleBy(p1, p2, C2)
  // ✏️ 정기 개선 2026-12-01 02:36: 고치던 내용이 있으면 '보기'는 한 번 멈춤 (batch452) → 두 번 누름
  await p1.locator('[data-tab-guard-open]').click()
  await p1.waitForTimeout(200)
  await p1.locator('[data-tab-guard-open]').click()
  await waitCo(p1, C2)
  await p1.waitForTimeout(1500)
  ok("'둘째450 보기': 둘째450 설정은 그 회사 값 그대로 (주식회사 테스트에서 고치던 값이 안 들어감)", (await p1.locator('input[name=contact_name]').inputValue()) === c2before && (await toast(p1).count()) === 0 && !(await dirty(p1)), await p1.locator('input[name=contact_name]').inputValue())

  // ── 5. 움직임 줄이기 ──
  const rctx = await mkCtx({ reducedMotion: 'reduce' })
  const r1 = await page(rctx)
  const r2 = await page(rctx)
  await r2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await sel(r2).selectOption(C1)
  await waitCo(r2, C1)
  await r1.goto(`${D}/admin/jobs/${J}/edit`, { waitUntil: 'networkidle' })
  await r1.locator('input[name=title]').fill('줄이기450')
  await staleBy(r1, r2, C2)
  await r1.locator('[data-tab-guard-keep]').click()
  await toast(r1).waitFor({ timeout: 8000 }).catch(() => {})
  const ra = await toast(r1).evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 알림 톡 없음 (내용은 그대로 채움)', ra === 'none' && (await r1.locator('input[name=title]').inputValue()) === '줄이기450', ra)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch450: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
