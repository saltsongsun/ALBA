// 묶음 475 (정기 개선 2026-12-03 16:36 KST)
// 기능 · 여러 회사 (새 회사 시작): 최고 관리자 '새 회사 만들기'에서 이미 있는 회사와 이름이 같으면 이름 칸 아래
//   '같은 이름의 회사가 이미 있어요 · 주식회사 테스트 보기 ↑' (주식회사·㈜·띄어쓰기는 빼고 비교 · 사용 중지 회사는 '(사용 중지)')
//   → 누르면 그 회사 카드로 · 버튼은 '그래도 만들기' (막지는 않음) · 0.2초 톡 (움직임 줄이기면 없음)
// 인터랙션 · 회사를 만들고 돌아오면(?new=id) 그 카드로 내려가 가운데 · '방금 만듦' 0.25초 톡 · 테두리 0.3초 한 번 · 안내는 떠 있는 알림
//   (움직임 줄이기면 바로 옮기고 테두리·톡 없음) · 목록에 없는 id·잘못된 값이면 아무것도 안 함
// node scripts/qa/batch475.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const CX = '99999999-0000-4000-8000-0000004750c1'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const inView = (p, sel) => p.locator(sel).evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight && r.bottom > 0 }).catch(() => false)

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: CX, company_name: '봄빛상회', active: false, created_at: new Date(Date.now() - 40 * 864e5).toISOString() })

  const b = await chromium.launch()
  const errs = []
  const open = async (path, reduce = false) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => {
      try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {}
      // 카드 테두리 움직임(Element.animate) 기록
      window.__anims = []
      const orig = Element.prototype.animate
      Element.prototype.animate = function (k, o) { window.__anims.push({ id: this.id, d: o && o.duration }); return orig.call(this, k, o) }
    })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'hw_company', value: C1, url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    return p
  }
  const nameIn = (p) => p.locator('form:has(button:text-matches("회사 만들기|그래도 만들기")) input[name=company_name]')
  const btn = (p) => p.locator('form:has(input[name=company_name]) button[type=submit]').last()
  const dup = (p) => p.locator('[data-dup-company]')

  // ── 1. 같은 이름 알림
  const p = await open('/admin/companies')
  ok('처음엔 알림 없음 · 버튼 회사 만들기', (await dup(p).count()) === 0 && one(await btn(p).innerText()) === '회사 만들기')
  await nameIn(p).pressSequentially('테스트', { delay: 20 })
  await dup(p).waitFor({ timeout: 5000 }).catch(() => {})
  ok("'테스트' → '같은 이름의 회사가 이미 있어요 · 주식회사 테스트 보기 ↑'", one(await dup(p).innerText().catch(() => '')) === '같은 이름의 회사가 이미 있어요 · 주식회사 테스트 보기 ↑', one(await dup(p).innerText().catch(() => '')))
  ok('그 회사 카드로 가는 링크', (await dup(p).getAttribute('data-dup-company')) === C1 && (await dup(p).locator('a').getAttribute('href')) === `#company-${C1}`)
  const pop = await dup(p).evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration].join())
  ok('0.2초 톡', pop === 'pop,0.2s', pop)
  ok("버튼 '그래도 만들기' (막지 않음)", one(await btn(p).innerText()) === '그래도 만들기' && !(await btn(p).isDisabled()))
  ok('알림은 칸 이름(label) 밖 (읽어 주기 칸 이름 그대로)', (await p.locator('label:has(input[name=company_name]) [data-dup-company]').count()) === 0)
  ok('360px 옆으로 안 밀림', await noSide(p))
  const fit = await dup(p).evaluate((el) => [...el.children].every((c) => c.getClientRects().length === 1 && c.getBoundingClientRect().right <= el.getBoundingClientRect().right + 1))
  ok('두 덩어리가 각각 한 줄 (어색한 줄바꿈 없음)', fit)
  if (SHOTS) {
    await p.locator('section:has(input[name=company_name])').last().scrollIntoViewIfNeeded()
    await p.waitForTimeout(300)
    await p.locator('section:has(input[name=company_name])').last().screenshot({ path: `${SHOTS}/475-dup.png` }).catch(() => {})
  }
  await nameIn(p).fill('(주) 테 스트')
  await p.waitForTimeout(150)
  ok("'(주) 테 스트'도 같은 이름 (법인 표시·띄어쓰기 빼고)", (await dup(p).getAttribute('data-dup-company').catch(() => null)) === C1)
  await nameIn(p).fill('테스트2')
  await p.waitForTimeout(150)
  ok("'테스트2'는 다른 이름 → 알림 없음 · '회사 만들기'", (await dup(p).count()) === 0 && one(await btn(p).innerText()) === '회사 만들기')
  await nameIn(p).fill('봄빛상회 ㈜')
  await p.waitForTimeout(150)
  ok("사용 중지 회사 '봄빛상회 (사용 중지) 보기 ↑'", (await dup(p).getAttribute('data-dup-company').catch(() => null)) === CX && one(await dup(p).locator('a').innerText().catch(() => '')) === '봄빛상회 (사용 중지) 보기 ↑')
  await nameIn(p).fill('주식회사')
  await p.waitForTimeout(150)
  ok("'주식회사'만 쳐서는 알림 없음", (await dup(p).count()) === 0)
  // 링크를 누르면 그 카드로
  await nameIn(p).fill('테스트')
  await dup(p).locator('a').click()
  await p.waitForTimeout(600)
  ok('링크 → 주식회사 테스트 카드가 화면에', (await p.evaluate(() => location.hash)) === `#company-${C1}` && (await inView(p, `#company-${C1}`)))

  // ── 2. 새 회사를 만들면 그 카드로 · '방금 만듦' · 테두리 한 번 · 떠 있는 알림
  await p.goto(`${D}/admin/companies`, { waitUntil: 'networkidle' })
  await nameIn(p).fill('새봄날회사')
  await Promise.all([p.waitForURL((u) => new URL(u).searchParams.has('new'), { timeout: 20000 }).catch(() => {}), btn(p).click()])
  await p.waitForTimeout(1200)
  const made = ((await rest('companies')) ?? []).find((c) => c.company_name === '새봄날회사')
  const url = new URL(p.url())
  // (안내 m은 알림이 뜬 뒤 주소에서 지워짐 — Flash 동작 그대로)
  ok('만든 뒤 ?new=새 회사 id', !!made && url.searchParams.get('new') === made.id, p.url())
  const badge = p.locator(`#company-${made?.id} [data-company-new]`)
  ok("새 회사 카드에 '방금 만듦'", one(await badge.innerText().catch(() => '')) === '방금 만듦')
  const bp = await badge.evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration].join()).catch(() => '')
  ok('0.25초 톡', bp === 'pop,0.25s', bp)
  ok('그 카드가 화면에 (내려감)', await inView(p, `#company-${made?.id}`))
  const anims = await p.evaluate(() => window.__anims)
  ok('카드 테두리 0.3초 한 번', anims.filter((a) => a.id === `company-${made?.id}`).length === 1 && anims.find((a) => a.id === `company-${made?.id}`).d === 300, JSON.stringify(anims))
  ok("떠 있는 알림 '새봄날회사을(를) 만들었어요…' 보임", await p.getByText('새봄날회사을(를) 만들었어요').first().isVisible().catch(() => false))
  ok('다른 회사 카드엔 없음', (await p.locator('[data-company-new]').count()) === 1)
  ok('360px 옆으로 안 밀림 (만든 뒤)', await noSide(p))
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/475-new.png` }).catch(() => {})

  // ── 3. 같은 이름이어도 '그래도 만들기'로 만들어짐
  await p.goto(`${D}/admin/companies`, { waitUntil: 'networkidle' })
  const before = ((await rest('companies')) ?? []).filter((c) => c.company_name === '새봄날회사').length
  await nameIn(p).pressSequentially('새봄날회사', { delay: 10 })
  await dup(p).waitFor({ timeout: 5000 }).catch(() => {})
  ok('방금 만든 회사 이름도 알림', (await dup(p).getAttribute('data-dup-company').catch(() => null)) === made?.id)
  await Promise.all([p.waitForURL((u) => new URL(u).searchParams.has('new'), { timeout: 20000 }).catch(() => {}), btn(p).click()])
  const after = ((await rest('companies')) ?? []).filter((c) => c.company_name === '새봄날회사').length
  ok("'그래도 만들기' → 만들어짐 (막지 않음)", after === before + 1, `${before}→${after}`)

  // ── 4. 움직임 줄이기: 바로 옮기고 테두리·톡 없음
  const r = await open(`/admin/companies?new=${made?.id}`, true)
  await r.waitForTimeout(800)
  ok('움직임 줄이기: 카드로 바로 옮김', await inView(r, `#company-${made?.id}`))
  ok('움직임 줄이기: 테두리 없음 · 톡 없음', (await r.evaluate(() => window.__anims.length)) === 0 && (await r.locator('[data-company-new]').evaluate((el) => getComputedStyle(el).animationName).catch(() => 'x')) === 'none')
  await r.locator('input[name=company_name]').last().pressSequentially('테스트', { delay: 10 })
  ok('움직임 줄이기: 같은 이름 알림은 그대로 · 톡 없음', (await r.locator('[data-dup-company]').evaluate((el) => getComputedStyle(el).animationName).catch(() => 'x')) === 'none')

  // ── 5. 목록에 없는 id · 잘못된 값 → 아무것도 안 함
  const q = await open('/admin/companies?new=99999999-0000-4000-8000-00000000dead')
  await q.waitForTimeout(500)
  ok('목록에 없는 id: 표시 없음 · 맨 위 그대로', (await q.locator('[data-company-new]').count()) === 0 && (await q.evaluate(() => scrollY)) === 0)
  const q2 = await open('/admin/companies?new=../../x')
  ok('잘못된 값: 표시 없음 · 화면 정상', (await q2.locator('[data-company-new]').count()) === 0 && (await q2.getByRole('heading', { name: '회사 관리' }).count()) === 1)

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
