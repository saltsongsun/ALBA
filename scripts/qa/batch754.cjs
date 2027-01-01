// 묶음 754 (✏️ 정기 개선 2027-01-02 02:35 KST)
// 새해(2027)가 돼도 회사 설정 '기본 시급' 안내가 작년 기준(2026년 최저 10,320원)이던 것 → 올해 기준으로
//   · 회사 설정: '2027년 최저 10,700원보다 적어요 / 저장하면 10,700원으로 맞춰져요 · 지금 맞추기' (서버가 저장할 때 10,700원으로 올림 — 서버 규칙 그대로)
//   · '지금 맞추기' → 칸 10,700 + '✓ 맞췄어요 · 저장해야 바뀌어요' (저장 전엔 DB 그대로) · 다시 고치면 사라짐
//   · 관리자 홈 '회사 기본 시급이 최저보다 낮아요 · 1칸' (이 회사 값만 · 다른 회사 값 안 섞임) → /admin/settings#wage-default (반짝임)
//   · 움직임 줄이기 → 반짝임·톡 없음 · 360px 옆으로 안 밀림 · 안내 두 줄 각 한 줄
// node scripts/qa/batch754.cjs <앱> <가짜 DB> <shots>
const { chromium } = require('playwright')
const fs = require('node:fs')
const D = process.argv[2] || 'http://127.0.0.1:3002'
const MD = process.argv[3] || 'http://127.0.0.1:54321'
const SHOTS = process.argv[4] || '/tmp/shots754'
fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (name, cond, extra = '') => { if (!cond) fails++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name}${extra ? ` — ${String(extra).slice(0, 220)}` : ''}`) }
// 아래 4줄은 batch714와 같은 로그인 도우미
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)

const C3 = '99999999-0000-4000-8000-000000007543' // 셋째754 (다른 회사 · 기본 시급 10,010)

;(async () => {
  const b = await chromium.launch()
  const mk = async (uid, co, opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {}
    })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: co, url: D }])
    const p = await ctx.newPage()
    return { ctx, p }
  }
  const anim = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e); return { name: c.animationName, dur: parseFloat(c.animationDuration) || 0 } }).catch(() => ({ name: '', dur: -1 }))
  const still = (a) => a.name === 'none' || (a.dur >= 0 && a.dur <= 0.011)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const orig = c1.default_hourly_wage
  const LOW = 10320
  await rest(`companies?id=eq.${C1}`, 'PATCH', { default_hourly_wage: LOW })
  await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '주식회사 셋째754', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ7543', default_hourly_wage: 10010, created_at: new Date().toISOString() })
  const todo = (p) => p.locator('[data-todo="wage-default"]')
  const openDesk = async (p) => {
    if (!(await p.locator('details[data-todo-sit="desk"]').evaluate((e) => e.open).catch(() => false))) {
      await p.locator('[data-todo-sit-btn="desk"]').click().catch(() => {})
      await p.waitForTimeout(450)
    }
  }
  try {
    // ── ① 관리자 홈 (이 회사 기본 시급 10,320) ──
    let { ctx, p } = await mk(A, C1)
    await p.goto(`${D}/admin`, { waitUntil: 'domcontentloaded' })
    await p.locator('[data-todo]').first().waitFor({ timeout: 20000 }).catch(() => {})
    const r = todo(p)
    ok("홈: '회사 기본 시급이 최저보다 낮아요' 한 줄", (await r.count()) === 1)
    const txt = sp(await r.textContent().catch(() => ''))
    ok("아래 줄 '지금 10,320원 · 최저 10,700원'", txt.includes('회사 기본 시급이 최저보다 낮아요') && txt.includes('지금 10,320원 · 최저 10,700원'), txt)
    const cut = await r.locator('a').first().evaluate((a) => [...a.querySelectorAll('span, p, div')].some((e) => e.textContent?.startsWith('지금 ') && e.scrollWidth > e.clientWidth + 1)).catch(() => true)
    ok('아래 줄 360px에서 안 잘림', !cut)
    const n = sp(await r.locator('b').last().textContent().catch(() => ''))
    ok("수는 '1칸' (시급 숫자를 할 일 수로 세지 않음)", n === '1칸', n)
    ok('주황 (챙길 일)', ((await r.locator('b').last().getAttribute('class')) ?? '').includes('text-amber-700'))
    ok('누르면 → /admin/settings#wage-default', (await r.locator('a').first().getAttribute('href')) === '/admin/settings#wage-default')
    ok("'문의 · 서류' 상황 버튼 아래", (await p.locator('[data-todo-panel="desk"] [data-todo="wage-default"]').count()) === 1)
    ok('다른 회사(셋째754 10,010원) 값은 안 섞임', !sp(await p.locator('body').textContent().catch(() => '')).includes('10,010원'))
    ok('360px 옆으로 넘침 없음 (홈)', await noSide(p))
    await openDesk(p)
    await r.scrollIntoViewIfNeeded().catch(() => {})
    await r.screenshot({ path: `${SHOTS}/home-todo.png` }).catch(() => {})
    // 누르면 설정 기본 시급 칸으로 + 반짝임
    await r.locator('a').first().click()
    await p.waitForURL(/\/admin\/settings/, { timeout: 20000 }).catch(() => {})
    const land = p.locator('#wage-default')
    await land.waitFor({ timeout: 20000 }).catch(() => {})
    await p.waitForFunction(() => document.getElementById('wage-default')?.hasAttribute('data-hash-focus'), null, { timeout: 8000 }).catch(() => {})
    ok('홈에서 누르면 기본 시급 칸에 도착 표시 (data-hash-focus)', await land.evaluate((e) => e.hasAttribute('data-hash-focus')).catch(() => false))
    const la = await anim(land)
    ok('도착 반짝임 flash-ring 0.3s', la.name.includes('flash-ring') && Math.abs(la.dur - 0.3) < 0.02, JSON.stringify(la))
    const inView = await land.evaluate((e) => { const rc = e.getBoundingClientRect(); return rc.top >= 0 && rc.bottom <= innerHeight }).catch(() => false)
    ok('기본 시급 칸이 화면 안에 보임', inView)
    await ctx.close()

    // ── ② 회사 설정 안내 (2027년 기준) ──
    ;({ ctx, p } = await mk(A, C1))
    await p.goto(`${D}/admin/settings`, { waitUntil: 'domcontentloaded' })
    const wage = p.locator('#wage-default input[name="default_hourly_wage"]')
    await wage.waitFor({ timeout: 20000 }).catch(() => {})
    const wh = p.locator('#wage-default [data-wage-hint]')
    ok("안내는 올해 기준 (data-wage-year='2027')", (await wh.getAttribute('data-wage-year').catch(() => '')) === '2027')
    const t1 = sp(await wh.textContent().catch(() => ''))
    ok("10,320원: '2027년 최저 10,700원보다 적어요'", (await wh.getAttribute('data-wage-hint')) === 'low' && t1.includes('2027년 최저 10,700원보다 적어요'), t1)
    ok("'저장하면 10,700원으로 맞춰져요 · 지금 맞추기'", t1.includes('저장하면 10,700원으로 맞춰져요') && t1.includes('지금 맞추기'), t1)
    ok("작년 '2026년 최저 10,320원' 문구 없음", !t1.includes('2026년') && !t1.includes('10,320원으로'), t1)
    ok("지난 '📅 1/1부터' 줄 없음", (await p.locator('[data-wage27-hint]').count()) === 0)
    ok('칸에 주황 표시 (data-missing)', (await wage.getAttribute('data-missing')) === '')
    const lines = await wh.locator('span.block').evaluateAll((els) => els.map((e) => { const lh = parseFloat(getComputedStyle(e).lineHeight) || 18; return { h: e.getBoundingClientRect().height, lh } }))
    ok('안내 두 줄 · 각 한 줄 (360px)', lines.length === 2 && lines.every((x) => x.h < x.lh * 1.9), JSON.stringify(lines))
    ok('360px 옆으로 넘침 없음 (설정)', await noSide(p))
    await p.locator('#wage-default').scrollIntoViewIfNeeded().catch(() => {})
    await p.locator('#wage-default').screenshot({ path: `${SHOTS}/settings-low.png` }).catch(() => {})
    // 지금 맞추기
    await p.locator('#wage-default [data-wage27-fix]').click()
    await p.waitForTimeout(120)
    const wv = await wage.inputValue()
    const t2 = sp(await wh.textContent().catch(() => ''))
    ok("'지금 맞추기' → 칸 10700 · '새 공고에 먼저 들어가요 · 2027년 최저 10,700원'", wv === '10700' && (await wh.getAttribute('data-wage-hint')) === 'ok' && t2 === '새 공고에 먼저 들어가요 · 2027년 최저 10,700원', `${wv} | ${t2}`)
    const fx = p.locator('#wage-default [data-wage-fixed]')
    ok("'✓ 맞췄어요 · 저장해야 바뀌어요'", sp(await fx.textContent().catch(() => '')) === '✓ 맞췄어요 · 저장해야 바뀌어요')
    const fa = await anim(fx)
    ok('✓ 줄 톡 (pop 0.25s)', fa.name.includes('pop') && Math.abs(fa.dur - 0.25) < 0.02, JSON.stringify(fa))
    ok('주황 표시 사라짐', (await wage.getAttribute('data-missing')) === null)
    await p.waitForTimeout(250)
    await p.locator('#wage-default').screenshot({ path: `${SHOTS}/settings-fixed.png` }).catch(() => {})
    const [db1] = await rest(`companies?id=eq.${C1}`)
    ok('저장 전엔 DB 그대로 (10,320)', db1.default_hourly_wage === LOW, db1.default_hourly_wage)
    // 다시 고치면 ✓ 줄 사라짐
    await wage.fill('10500')
    await wage.dispatchEvent('input')
    await p.waitForTimeout(120)
    ok("다시 10,500 → '✓ 맞췄어요' 사라지고 다시 주황 안내", (await fx.count()) === 0 && (await wh.getAttribute('data-wage-hint')) === 'low')
    await wage.fill('11000')
    await wage.dispatchEvent('input')
    await p.waitForTimeout(120)
    ok("11,000 → 안내만 ('2027년 최저 10,700원')", (await wh.getAttribute('data-wage-hint')) === 'ok' && (await fx.count()) === 0)
    await ctx.close()

    // ── ③ 움직임 줄이기 ──
    ;({ ctx, p } = await mk(A, C1, { reducedMotion: 'reduce' }))
    await p.goto(`${D}/admin/settings#wage-default`, { waitUntil: 'domcontentloaded' })
    await p.locator('#wage-default').waitFor({ timeout: 20000 }).catch(() => {})
    await p.waitForFunction(() => document.getElementById('wage-default')?.hasAttribute('data-hash-focus'), null, { timeout: 8000 }).catch(() => {})
    ok('움직임 줄이기: 도착 표시는 붙음', await p.locator('#wage-default').evaluate((e) => e.hasAttribute('data-hash-focus')).catch(() => false))
    ok('움직임 줄이기: 반짝임 없음', still(await anim(p.locator('#wage-default'))))
    await p.locator('#wage-default [data-wage27-fix]').click()
    await p.waitForTimeout(80)
    ok('움직임 줄이기: ✓ 줄은 보이고 톡 없음', (await p.locator('#wage-default [data-wage-fixed]').count()) === 1 && still(await anim(p.locator('#wage-default [data-wage-fixed]'))))
    await ctx.close()

    // ── ④ 다른 회사 (셋째754 10,010) · 이 회사 값 안 섞임 ──
    ;({ ctx, p } = await mk(A, C3))
    await p.goto(`${D}/admin`, { waitUntil: 'domcontentloaded' })
    await p.locator('[data-todo]').first().waitFor({ timeout: 20000 }).catch(() => {})
    const t3 = sp(await todo(p).textContent().catch(() => ''))
    ok("셋째754 홈: '지금 10,010원' (그 회사 값)", t3.includes('지금 10,010원'), t3)
    ok('셋째754 홈: 본사 10,320원 안 섞임', !t3.includes('10,320원'))
    await ctx.close()

    // ── ⑤ 기본 시급을 10,700으로 → 할 일 없음 ──
    await rest(`companies?id=eq.${C1}`, 'PATCH', { default_hourly_wage: 10700 })
    ;({ ctx, p } = await mk(A, C1))
    await p.goto(`${D}/admin`, { waitUntil: 'domcontentloaded' })
    await p.locator('[data-todo], [data-admin-home]').first().waitFor({ timeout: 20000 }).catch(() => {})
    await p.waitForTimeout(300)
    ok('10,700원이면 홈 할 일 없음', (await todo(p).count()) === 0)
    await p.goto(`${D}/admin/settings`, { waitUntil: 'domcontentloaded' })
    await p.locator('#wage-default [data-wage-hint]').waitFor({ timeout: 20000 }).catch(() => {})
    ok("10,700원이면 설정 안내만 ('새 공고에 먼저 들어가요 · 2027년 최저 10,700원')", sp(await p.locator('#wage-default [data-wage-hint]').textContent().catch(() => '')) === '새 공고에 먼저 들어가요 · 2027년 최저 10,700원')
    await ctx.close()

    // ── ⑥ 근무자에겐 안 보임 ──
    ;({ ctx, p } = await mk(W, C1))
    await p.goto(`${D}/`, { waitUntil: 'domcontentloaded' })
    await p.waitForTimeout(800)
    ok("근무자 홈엔 '회사 기본 시급' 줄 없음", !sp(await p.locator('body').textContent().catch(() => '')).includes('회사 기본 시급'))
    await ctx.close()
  } catch (e) {
    ok('예외 없음', false, e && e.message)
  } finally {
    await rest(`companies?id=eq.${C1}`, 'PATCH', { default_hourly_wage: orig }).catch(() => {})
    await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
    await b.close()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL OK')
  process.exit(fails ? 1 : 0)
})()
