// 정기 개선 2026-12-30 15:35 새 파일
// 기능(근무자 휴대폰 사용성) · '관심 공고 ♥' — 공고 화면 제목 옆 ♥로 담고, 홈 목록 위 '♥ 관심 공고 n' 칩으로 모아 봄
//   이 휴대폰에만 저장 (서버·DB·로그인과 상관없음) · 끝난 공고는 저절로 빠짐 · 회사 공고 모음(?co=)은 그 회사 것만 셈
//   모아 보기는 화면 주소마다 기억 · 지금 목록에 없는 관심 공고는 아래 상자 (그 공고로 가기 · ✕ 빼기) · 손님도 됨
// 디자인 · ♥ 0.25초 톡 · 알림 0.2초 올라옴 · 카드 ♥ 표 0.25초 톡 · 없는 공고 상자 0.2초 내려옴 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 정기 개선 2026-12-30 12:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').replace(/\s*·\s*/g, ' · ').trim()

const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))


const J = 'cccccccc-0000-4000-8000-000000000003' // 기본 공고 (모집 중 · 오늘 근무)
const J2 = 'cccccccc-0000-4000-8000-000000006961' // 담지 않은 다른 공고 (숨겨져야)
const J3 = 'cccccccc-0000-4000-8000-000000006962' // 끝난 공고 (♥ 버튼 없음)
const JOBS = [J2, J3]
const GHOST = 'cccccccc-0000-4000-8000-000000006969' // 목록에 없는 관심 공고
const ENDED = 'cccccccc-0000-4000-8000-000000006968' // 끝난 관심 공고 (셈에서 빠짐)
const OTHER = '99999999-0000-4000-8000-000000006969' // 다른 회사 공고로 저장된 것
const KEY = 'hw-saved-jobs'
const kst = (d = 0) => new Date(Date.now() + 9 * 36e5 + d * 864e5).toISOString().slice(0, 10)
const anim = (loc) => loc.evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
const store = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '[]'), KEY)
const put = (p, list) => p.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, list])

;(async () => {
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  ok('기본 공고: 모집 중 · 오늘 이후까지', j0.status === 'open' && j0.end_date >= kst(), `${j0.status} ${j0.end_date}`)
  await rest('jobs', 'POST', { ...base, id: J2, title: '관심696 담지 않은 공고', status: 'open', start_date: kst(3), end_date: kst(3), available_dates: null, applications: [], created_at: new Date().toISOString() })
  await rest('jobs', 'POST', { ...base, id: J3, title: '관심696 끝난 공고', status: 'open', start_date: kst(-2), end_date: kst(-1), available_dates: null, applications: [], created_at: new Date(Date.now() - 864e5 * 3).toISOString() })

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, company = C1, reduce = false) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) {
      await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: company, url: D }])
    }
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const btn = (p) => p.locator('[data-save-job]')
  const chip = (p) => p.locator('[data-saved-chip]')
  const cardOf = (p, id) => p.locator(`[data-job-list] > *:has(a[href="/jobs/${id}"]), [data-job-list] > a[href="/jobs/${id}"]`).first()
  const home = async (p, q = '') => {
    await p.goto(`${D}/${q}`, { waitUntil: 'networkidle' })
    await p.waitForSelector('[data-saved-filter]', { state: 'attached' })
    await sleep(300)
  }

  try {
    // ── 근무자: 공고 화면 ♥ ──
    const p = await page(W)
    await p.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
    await btn(p).waitFor()
    ok('공고 화면: ♥ 버튼 (안 담김)', (await btn(p).getAttribute('data-save-job')) === 'off' && (await btn(p).getAttribute('aria-pressed')) === 'false')
    ok('♥ 버튼 이름 "관심 공고에 담기"', (await btn(p).getAttribute('aria-label')) === '관심 공고에 담기')
    ok('제목 줄 안에 제목 + ♥', one(await p.locator('[data-job-title-row] h1').textContent()) === one(j0.title))
    const bb = await btn(p).boundingBox()
    ok('♥ 버튼 40px · 화면 안', bb && Math.round(bb.width) === 40 && bb.x + bb.width <= 360, JSON.stringify(bb))
    ok('360px 옆으로 안 밀림 (공고)', await noSide(p))
    await btn(p).click()
    await p.waitForSelector('[data-save-job="on"]')
    const toast = p.locator('[data-save-toast="add"]')
    ok('담으면 알림 "♥ 담았어요 · 홈에서 모아 봐요"', one(await toast.textContent()) === '♥ 담았어요 · 홈에서 모아 봐요')
    ok('알림 0.2초 올라옴 (rise)', (await anim(toast)) === 'rise')
    ok('알림은 아래 링크 누름을 막지 않음', (await toast.evaluate((e) => getComputedStyle(e).pointerEvents)) === 'none')
    ok('♥ 0.25초 톡 (pop)', (await anim(btn(p).locator('svg'))) === 'pop')
    ok('담으면 이름 "관심 공고에서 빼기"', (await btn(p).getAttribute('aria-label')) === '관심 공고에서 빼기')
    const s1 = await store(p)
    ok('이 휴대폰에 저장 (id·제목·날짜·회사)', s1.length === 1 && s1[0].id === J && s1[0].t === j0.title && s1[0].d === j0.start_date && s1[0].e === j0.end_date && s1[0].c === j0.company_id, JSON.stringify(s1).slice(0, 200))
    ok('360px 옆으로 안 밀림 (알림 떠 있을 때)', await noSide(p))
    await p.screenshot({ path: `${SHOTS}/696-job-saved.png`, clip: { x: 0, y: 0, width: 360, height: 330 } })
    await sleep(2700)
    ok('알림은 잠깐 뒤 사라짐', (await p.locator('[data-save-toast]').count()) === 0)
    await p.reload({ waitUntil: 'networkidle' })
    await btn(p).waitFor()
    ok('다시 열어도 담긴 상태', (await btn(p).getAttribute('data-save-job')) === 'on')

    // ── 홈: '관심 공고' 칩 ──
    await home(p)
    ok('홈: "♥ 관심 공고 1" 칩', (await chip(p).count()) === 1 && one(await p.locator('[data-saved-count]').textContent()) === '1' && (await chip(p).getAttribute('aria-pressed')) === 'false')
    ok('칩 옆 "눌러서 모아 보기"', one(await p.locator('[data-saved-hint]').textContent()) === '눌러서 모아 보기')
    const cJ = cardOf(p, J)
    const cJ2 = cardOf(p, J2)
    ok('홈 목록에 두 공고가 다 있음', (await cJ.count()) === 1 && (await cJ2.count()) === 1)
    ok('담은 카드에만 data-saved', (await cJ.evaluate((e) => e.hasAttribute('data-saved'))) && !(await cJ2.evaluate((e) => e.hasAttribute('data-saved'))))
    const after = await cJ.evaluate((e) => { const s = getComputedStyle(e, '::after'); return `${s.content !== 'none'} ${s.animationName} ${s.width}` })
    ok('담은 카드 오른쪽 위 ♥ 표 (0.25초 톡)', after === 'true pop 20px', after)
    ok('360px 옆으로 안 밀림 (홈)', await noSide(p))
    await chip(p).click()
    await p.waitForSelector('[data-saved-chip="on"]')
    await sleep(250)
    ok('누르면 담은 카드만', (await cJ.isVisible()) && !(await cJ2.isVisible()) && (await cJ2.evaluate((e) => e.hasAttribute('data-saved-hide'))))
    ok('"관심 공고 1개만 보여요 · 전체 보기"', one(await p.locator('[data-saved-note]').textContent()) === '관심 공고 1개만 보여요 · 전체 보기', one(await p.locator('[data-saved-note]').textContent()))
    ok('켜짐 칩 aria-pressed', (await chip(p).getAttribute('aria-pressed')) === 'true')
    const hiddenDone = await p.evaluate(() => [...document.querySelectorAll('[data-done-today]')].every((s) => s.querySelector('[data-saved]') || s.hasAttribute('data-saved-hide')))
    ok('담은 카드가 없는 "오늘 끝난" 묶음도 숨김', hiddenDone)
    ok('360px 옆으로 안 밀림 (모아 보기)', await noSide(p))
    await p.screenshot({ path: `${SHOTS}/696-home-on.png`, fullPage: true })
    await p.reload({ waitUntil: 'networkidle' })
    await p.waitForSelector('[data-saved-chip="on"]')
    await sleep(300)
    ok('새로 고침해도 모아 보기 그대로 (이 화면만)', !(await cardOf(p, J2).isVisible()))
    await p.locator('[data-saved-note] button').click()
    await p.waitForSelector('[data-saved-chip="off"]')
    ok('"전체 보기" → 다시 모두', (await cardOf(p, J2).isVisible()) && (await p.locator('[data-saved-hide]').count()) === 0)
    await p.screenshot({ path: `${SHOTS}/696-home-off.png`, clip: { x: 0, y: 0, width: 360, height: 740 } })

    // ── 목록에 없는 관심 공고 · 끝난 것 빠짐 ──
    const now = Date.now()
    await put(p, [
      { id: J, t: j0.title, d: j0.start_date, e: j0.end_date, c: j0.company_id, at: now },
      { id: GHOST, t: '관심696 목록에 없는 공고', d: kst(5), e: kst(6), c: C1, at: now - 1000 },
      { id: ENDED, t: '관심696 끝난 저장', d: kst(-3), e: kst(-1), c: C1, at: now - 2000 },
    ])
    await home(p)
    ok('끝난 관심 공고는 셈에서 빠짐 (2)', one(await p.locator('[data-saved-count]').textContent()) === '2')
    await chip(p).click()
    const miss = p.locator('[data-saved-missing]')
    await miss.waitFor()
    ok('"지금 목록에 없는 관심 공고 1개"', one(await miss.textContent()).startsWith('지금 목록에 없는 관심 공고 1개'), one(await miss.textContent()).slice(0, 80))
    ok('없는 공고 줄 → 그 공고 화면', (await miss.locator('[data-saved-go]').getAttribute('href')) === `/jobs/${GHOST}` && one(await miss.locator('[data-saved-go]').textContent()).includes('목록에 없는 공고'))
    ok('없는 공고 상자 0.2초 내려옴', (await anim(miss)) === 'slide-down')
    ok('보이는 건 1개 ("1개만 보여요")', one(await p.locator('[data-saved-note]').textContent()).startsWith('관심 공고 1개만'))
    ok('360px 옆으로 안 밀림 (없는 공고 상자)', await noSide(p))
    await miss.scrollIntoViewIfNeeded()
    const mb = await miss.boundingBox()
    await p.screenshot({ path: `${SHOTS}/696-missing.png`, clip: { x: 0, y: Math.max(0, mb.y - 70), width: 360, height: Math.min(300, mb.height + 90) } })
    await miss.locator('[data-saved-del]').click()
    await p.waitForSelector('[data-saved-missing]', { state: 'detached' })
    const s2 = await store(p)
    ok('✕ → 관심 공고에서 빠짐 (끝난 것도 정리)', s2.length === 1 && s2[0].id === J, JSON.stringify(s2.map((x) => x.id.slice(-4))))
    ok('칩 숫자 1', one(await p.locator('[data-saved-count]').textContent()) === '1')
    await p.locator('[data-saved-note] button').click()

    // ── 회사 공고 모음(?co=)은 그 회사 것만 셈 ──
    await put(p, [...s2, { id: GHOST, t: '관심696 남의 회사 공고', d: kst(5), e: kst(6), c: OTHER, at: now - 500 }])
    await home(p, `?co=${C1}`)
    ok('?co= 화면: 그 회사 관심 공고만 셈 (1)', one(await p.locator('[data-saved-count]').textContent()) === '1')
    await home(p)
    ok('전체 화면에서는 모두 셈 (2)', one(await p.locator('[data-saved-count]').textContent()) === '2')
    await put(p, s2)

    // ── 모아 보기 켜 둔 채로 다 빼면 숨김이 남지 않음 ──
    await home(p)
    await chip(p).click()
    await p.waitForSelector('[data-saved-chip="on"]')
    await p.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
    await btn(p).click()
    await p.waitForSelector('[data-save-job="off"]')
    ok('빼면 알림 "관심 공고에서 뺐어요"', one(await p.locator('[data-save-toast="del"]').textContent()) === '관심 공고에서 뺐어요')
    ok('저장 비었음', (await store(p)).length === 0)
    await home(p)
    ok('다 빼면 칩 없음 · 숨긴 카드 없음 · ♥ 표 없음', (await chip(p).count()) === 0 && (await p.locator('[data-saved-hide]').count()) === 0 && (await p.locator('[data-saved]').count()) === 0 && (await cardOf(p, J2).isVisible()))

    // ── 끝난 공고에는 ♥ 없음 ──
    await p.goto(`${D}/jobs/${J3}`, { waitUntil: 'networkidle' })
    await p.locator('h1').first().waitFor()
    ok('끝난 공고: ♥ 버튼 없음 · 제목은 그대로', (await btn(p).count()) === 0 && one(await p.locator('h1').first().textContent()) === '관심696 끝난 공고')

    // ── 손님(로그인 전)도 됨 ──
    const g = await page(null)
    await g.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
    await btn(g).waitFor()
    await btn(g).click()
    await g.waitForSelector('[data-save-job="on"]')
    await home(g)
    ok('손님: 담고 홈에서 칩 1', one(await g.locator('[data-saved-count]').textContent()) === '1')
    ok('손님 홈 360px', await noSide(g))

    // ── 움직임 줄이기 ──
    const r = await page(W, C1, true)
    await r.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
    await btn(r).waitFor()
    await btn(r).click()
    await r.waitForSelector('[data-save-toast="add"]')
    ok('움직임 줄이기: 알림·♥ 움직임 없음', (await anim(r.locator('[data-save-toast]'))) === 'none' && (await anim(btn(r).locator('svg'))) === 'none')
    await home(r)
    const ra = await cardOf(r, J).evaluate((e) => getComputedStyle(e, '::after').animationName)
    ok('움직임 줄이기: 칩 숫자·카드 ♥ 표 움직임 없음', (await anim(r.locator('[data-saved-count]'))) === 'none' && ra === 'none', ra)
    await r.evaluate((k) => localStorage.removeItem(k), KEY)

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const id of JOBS) await rest(`jobs?id=eq.${id}`, 'DELETE')
    const left = (await rest(`jobs?id=in.(${JOBS.join(',')})`)) ?? []
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})()
