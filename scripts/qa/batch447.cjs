// 묶음 447 (정기 개선 2026-11-30 12:36 KST)
// 기능 · 여러 회사를 맡은 관리자가 창(탭)을 둘 띄워 두었을 때: 한 창에서 회사를 바꾸면 다른 창 아래에 '다른 창에서 회사를 바꿨어요'
//   · '이 화면 A → 지금 B' · 그동안 그 창의 저장(폼 보내기)은 막힘 → 옛 회사 화면의 내용이 바꾼 회사에 저장되지 않음
//   · 'B 보기' → 그 회사로 새로 열림 · 'A 계속' → 이 창 회사로 다시 고름 (그러면 다른 창에 막대가 뜸) · 다시 열면 저장 됨
//   · 뒤에 있던 창은 다시 볼 때 한 번 더 확인 · 회사가 하나뿐인 관리자에게는 없음
// 디자인 · 막대는 아래에서 0.25초 올라옴 · 막힌 저장을 누르면 한 번 흔들림 · 움직임 줄이기면 없음 · 360px
//        · 근무자 '지난 근무': 실수령 0원 · 근무 0일이면 흐리게 (값은 그대로 · 일한 뒤에는 진하게)
// node scripts/qa/batch447.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000044702'
const N = 'aaaaaaaa-0000-4000-8000-000000044703'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const inShift = () => { const d = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); return { clock_in: `${d}T01:00:00.000Z`, clock_out: `${d}T05:00:00.000Z` } }

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const at = new Date(Date.now() - 3600e3).toISOString()
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째447', contact_name: '둘째담당', verified: true, seal_image: null, created_at: at })
  // 회사가 하나뿐인 보통 관리자 N (대조)
  await rest('users', 'POST', { ...ua, id: N, name: '한회사관리자447', phone: '01044700003', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mkCtx = async (uid) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    return ctx
  }
  const page = async (ctx) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message.slice(0, 160))); return p }
  const sel = (p) => p.locator('header select[name=company]')
  const waitCo = (p, co) => p.waitForFunction((c) => document.querySelector('header select[name=company]')?.value === c, co, { timeout: 15000 }).catch(() => {})
  const guard = (p) => p.locator('[data-tab-guard]')
  const contact = async (co) => ((await rest(`companies?id=eq.${co}`)) ?? [])[0]?.contact_name

  // ── 1. 창 둘: 한 창에서 회사를 바꾸면 다른 창에 막대 ──
  const ctx = await mkCtx(A)
  const p1 = await page(ctx)
  const p2 = await page(ctx)
  await p1.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  await p2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('준비: 두 창 모두 주식회사 테스트 · 막대 없음', (await sel(p1).inputValue()) === C1 && (await sel(p2).inputValue()) === C1 && (await guard(p1).count()) === 0 && (await guard(p2).count()) === 0)
  await sel(p2).selectOption(C2)
  await waitCo(p2, C2)
  ok('창2: 둘째447로 바꿈', (await sel(p2).inputValue()) === C2)
  const shown = await guard(p1).waitFor({ timeout: 8000 }).then(() => true, () => false)
  const gtext = one(await guard(p1).innerText().catch(() => ''))
  ok("창1 아래에 '다른 창에서 회사를 바꿨어요' · '이 화면 주식회사 테스트 → 지금 둘째447'", shown && (await guard(p1).getAttribute('data-tab-guard')) === C2 && gtext.includes('다른 창에서 회사를 바꿨어요') && one(await p1.locator('[data-tab-guard-names]').innerText()) === '이 화면 주식회사 테스트 → 지금 둘째447', gtext)
  ok('바꾼 창(창2)에는 막대 없음', (await guard(p2).count()) === 0)
  const inner = guard(p1).locator('> div')
  const anim = await inner.evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
  ok('막대가 아래에서 0.25초 올라옴', anim[0] === 'slide-up' && anim[1] === '0.25s', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림 (막대)', await noSide(p1))
  await p1.waitForTimeout(400)
  if (SHOTS) await p1.screenshot({ path: `${SHOTS}/447-tab-guard.png` })

  // ── 2. 옛 회사 화면에서 저장 → 막힘 (둘째447·주식회사 테스트 모두 그대로) ──
  const before1 = await contact(C1), before2 = await contact(C2)
  await p1.locator('input[name=contact_name]').fill('바뀐담당447')
  await p1.evaluate(() => { const f = document.getElementById('settings-form'); f.requestSubmit(f.querySelector('button[type=submit]:not([form])') ?? undefined) })
  await p1.waitForTimeout(1500)
  ok('저장이 막힘: 둘째447 담당자 그대로 · 주식회사 테스트도 그대로', (await contact(C2)) === before2 && (await contact(C1)) === before1, `${await contact(C2)} / ${await contact(C1)}`)
  const anim2 = await guard(p1).locator('> div').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('막힌 저장을 누르면 막대가 한 번 흔들림', (await guard(p1).getAttribute('data-tab-guard-tries')) === '1' && anim2 === 'shake', `${await guard(p1).getAttribute('data-tab-guard-tries')} ${anim2}`)

  // ── 3. '주식회사 테스트 계속' → 창1 회사로 다시 고름 · 이번엔 창2에 막대 ──
  await p1.locator('[data-tab-guard-keep]').click()
  await p1.waitForURL(/\/admin\/settings/, { timeout: 15000 }).catch(() => {})
  await waitCo(p1, C1)
  await p1.waitForTimeout(500)
  ok("'계속': 창1은 주식회사 테스트 그대로 · 막대 사라짐", (await sel(p1).inputValue()) === C1 && (await guard(p1).count()) === 0)
  const shown2 = await guard(p2).waitFor({ timeout: 8000 }).then(() => true, () => false)
  ok('이번엔 창2(둘째447)에 막대 · 지금 주식회사 테스트', shown2 && (await guard(p2).getAttribute('data-tab-guard')) === C1 && one(await p2.locator('[data-tab-guard-names]').innerText()) === '이 화면 둘째447 → 지금 주식회사 테스트')
  // 창1은 이제 맞는 회사 → 저장 됨
  await p1.locator('input[name=contact_name]').fill('바뀐담당447')
  await p1.evaluate(() => { const f = document.getElementById('settings-form'); f.requestSubmit(f.querySelector('button[type=submit]:not([form])') ?? undefined) })
  for (let i = 0; i < 20 && (await contact(C1)) !== '바뀐담당447'; i++) await p1.waitForTimeout(300)
  ok('맞는 회사 창에서는 저장 됨 (주식회사 테스트에만)', (await contact(C1)) === '바뀐담당447' && (await contact(C2)) === before2)

  // ── 4. 창2 '주식회사 테스트 보기' → 그 회사로 새로 열림 ──
  await p2.locator('[data-tab-guard-open]').click()
  await waitCo(p2, C1)
  await p2.waitForTimeout(500)
  ok("'보기': 창2가 주식회사 테스트 화면으로 · 막대 사라짐", (await sel(p2).inputValue()) === C1 && (await guard(p2).count()) === 0 && new URL(p2.url()).pathname === '/admin')

  // ── 5. 뒤에 있던 창: 다시 볼 때 확인 (알림을 못 받았을 때) · 움직임 줄이기 ──
  await p1.emulateMedia({ reducedMotion: 'reduce' })
  await p1.evaluate((c2) => { localStorage.setItem('alba_admin_company', JSON.stringify({ id: c2, name: '둘째447', t: Date.now() })); document.dispatchEvent(new Event('visibilitychange')) }, C2)
  const shown3 = await guard(p1).waitFor({ timeout: 3000 }).then(() => true, () => false)
  ok('다시 볼 때 확인해서 막대', shown3 && (await guard(p1).getAttribute('data-tab-guard')) === C2)
  const anim3 = await guard(p1).locator('> div').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 애니메이션 없음', anim3 === 'none', anim3)
  await p1.evaluate((c1) => { localStorage.setItem('alba_admin_company', JSON.stringify({ id: c1, name: '주식회사 테스트', t: Date.now() })); window.dispatchEvent(new Event('focus')) }, C1)
  await p1.waitForTimeout(300)
  ok('같은 회사로 돌아오면 막대 사라짐', (await guard(p1).count()) === 0)

  // ── 6. 회사가 하나뿐인 관리자: 없음 ──
  const nctx = await mkCtx(N)
  const n = await page(nctx)
  await n.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('회사가 하나면 안 씀 (회사 기록 안 남김)', (await n.evaluate(() => localStorage.getItem('alba_admin_company'))) === null && (await n.locator('header select[name=company]').count()) === 0)

  // ── 7. 디자인: 근무자 '지난 근무' 0원 · 0일 흐리게 ──
  const wctx = await mkCtx(W)
  const w = await page(wctx)
  await w.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
  await w.waitForTimeout(800)
  const hero = w.locator('[data-history-hero]')
  const st = async () => hero.evaluate((h) => {
    const m = h.querySelector('[data-summary=실수령]'), d = h.querySelector('[data-summary=근무] b'), e = h.querySelector('[data-summary=행사] b')
    return { money: m.textContent.trim(), mz: m.hasAttribute('data-history-zero') && m.className.includes('text-mute'), days: d.textContent.trim(), dz: d.hasAttribute('data-history-zero') && d.className.includes('text-mute'), ev: e.className.includes('text-ink') }
  })
  const s0 = await st()
  ok("오늘 근무 중(아직 0원): '0원' · '0일' 흐리게 · '행사 1곳'은 진하게", s0.money === '0원' && s0.mz && s0.days === '0일' && s0.dz && s0.ev, JSON.stringify(s0))
  ok("기존 '오늘 근무는 끝나면 더해져요' 그대로", (await w.locator('[data-hero-live]').count()) === 1)
  ok('360px 옆으로 안 밀림 (지난 근무)', await noSide(w))
  if (SHOTS) await hero.screenshot({ path: `${SHOTS}/447-history-zero.png` }).catch(() => {})
  await rest(`attendance?user_id=eq.${W}`, 'PATCH', inShift())
  await w.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
  await w.waitForTimeout(1500)
  const s1 = await st()
  ok('일한 뒤(실수령 > 0 · 근무 1일): 흐리게 안 함', s1.money !== '0원' && !s1.mz && s1.days === '1일' && !s1.dz, JSON.stringify(s1))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch447: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
