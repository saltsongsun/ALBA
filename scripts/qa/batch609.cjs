// 묶음 609 (정기 개선 2026-12-20 21:35 KST)
// 기능 · 근무자 홈 공고 목록 '지역 칩' (📍 서울 3 · 경기 2 · 부산 1) — 공고 주소의 시·도로 거르기 (?area=서울)
//   - 공고 6개 이상 · 지역 2곳 이상일 때만 · 많은 순 · 주소 모르는 공고는 칩에 안 셈 · 고른 칩 다시 누르면 풀림
//   - 다른 거르기와 함께: 칩 수는 다른 거르기 결과 기준 · '오늘·내일' 등 칩을 눌러도 지역 유지 · '모두 풀기'면 지역도 풂
//   - 고른 지역에 없으면 빈 화면에 '지역 전체 · n개 →' · 꾸민 ?area= 값은 무시
// 디자인 · 맨 위로 버튼이 밑의 버튼·입력칸을 가리면 비켜 줌 (흐려지며 아래로 0.2초 · 누를 수 없음 → 밑의 버튼이 눌림)
//   - 큰 링크(공고 카드처럼 80px 넘는 것)는 그대로 · 가린 게 없어지면 다시 나옴 · 움직임 줄이기면 바로
//   - 360px: 지역 칩 한 줄 · 옆으로 안 밀림 · 고른 칩 톡 0.25초 (움직임 줄이기면 없음)
// 회사별 자료 분리 점검 44: 회사 공고 모음(?co=)의 지역 칩·공고는 그 회사 것만 (다른 회사 대구 공고 안 섞임)
//   대조: 전체 홈에서는 대구 칩·그 공고가 보임 (목록 안에 있을 때)
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch609.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6090000 + n).toString(16).padStart(12, '0')}`
const C4 = id('99999999', 4), C3 = id('99999999', 3)
const [JA, JB, JC, JD, JE, JF, JG, JX] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('cccccccc', n))
const TITLE = { [JA]: '서울 내일609', [JB]: '서울 강남609', [JC]: '서울 마포609', [JD]: '경기 성남609', [JE]: '경기 고양609', [JF]: '부산 해운대609', [JG]: '주소 없음609', [JX]: '남의 대구609' }
const ADDR = { [JA]: '서울특별시 중구 세종대로 110', [JB]: '서울 강남구 테헤란로 1', [JC]: '서울시 마포구 월드컵로 240', [JD]: '경기도 성남시 분당구 판교로 1', [JE]: '경기 고양시 일산서구 킨텍스로 217', [JF]: '부산광역시 해운대구 APEC로 55', [JG]: null, [JX]: '대구 중구 동성로 1' }
const MINE = [JA, JB, JC, JD, JE, JF, JG]
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)

;(async () => {
  // 날짜가 바뀌는 순간은 피함 ('오늘·내일' 거르기)
  for (;;) { const m = kmin(); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const jobs = []

  // ── 준비: 지역 회사 C4 (공고 7개: 서울 3 · 경기 2 · 부산 1 · 주소 없음 1) · 다른 회사 C3 (대구 1) ──
  await rest('companies', 'POST', { ...c1, id: C4, company_name: '지역회사609', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의지역609', verified: true, seal_image: null, join_code: null, created_at: at })
  const coOf = (j) => (j === JX ? C3 : C4)
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300 }
  for (const [n, jid] of [...MINE, JX].entries()) {
    const d = jid === JA ? kday(1) : kday(3 + (n % 3))
    await rest('jobs', 'POST', {
      ...jb, ...pay, id: jid, company_id: coOf(jid), company: { company_name: coOf(jid) === C3 ? '남의지역609' : '지역회사609', verified: true }, title: TITLE[jid], created_by: A,
      status: 'open', start_date: d, end_date: d, start_time: '10:00:00', end_time: '18:00:00', address: ADDR[jid], location_name: jid === JG ? '체육관609' : `${TITLE[jid]} 행사장`,
    })
    jobs.push(jid)
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ uid, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const qs = (o) => '/?' + new URLSearchParams(o).toString()
  const go = async (p, path) => { await p.goto(`${D}${path}`, { waitUntil: 'networkidle' }).catch(() => {}); await p.locator('main').waitFor({ timeout: 15000 }).catch(() => {}) }
  // 목록에 보이는 공고 (이 묶음 것만, 제목 순서 그대로)
  const listed = (p) => p.evaluate((ids) => [...document.querySelectorAll('a[href^="/jobs/"]')].map((a) => a.getAttribute('href').split('/')[2].split(/[?#]/)[0]).filter((x, i, arr) => ids.includes(x) && arr.indexOf(x) === i), [...MINE, JX])
  const chips = (p) => p.locator('[data-area-row] [data-area-chip]').evaluateAll((es) => es.map((e) => (e.textContent ?? '').replace(/\s+/g, ' ').trim()))
  const params = (p) => Object.fromEntries(new URL(p.url()).searchParams)
  const anim = (loc) => loc.evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')

  try {
    // ── 1. 회사 공고 모음 (?co=C4): 지역 칩 ──
    const g = await mk()
    await go(g, qs({ co: C4 }))
    await g.locator('[data-area-row]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('지역 칩 줄 보임 (공고 7개 · 지역 3곳)', await g.locator('[data-area-row]').isVisible().catch(() => false))
    ok("칩: '서울 3 · 경기 2 · 부산 1' (많은 순 · 주소 없는 공고는 칩 없음)", JSON.stringify(await chips(g)) === JSON.stringify(['서울 3', '경기 2', '부산 1']), JSON.stringify(await chips(g)))
    ok('다른 회사 대구 칩 없음 (분리 점검 44)', !(await chips(g)).some((t) => t.startsWith('대구')))
    ok('목록: 이 회사 공고 7개 · 다른 회사 공고 없음', (await listed(g)).length === 7 && !(await listed(g)).includes(JX), JSON.stringify(await listed(g)))
    const row = await g.locator('[data-area-row]').boundingBox()
    ok('360px: 칩 줄 한 줄 (높이 40px 이하) · 화면 안', !!row && row.height <= 40 && row.x >= 0 && row.x + row.width <= 361, JSON.stringify(row))
    ok('360px: 옆으로 안 밀림', await noSide(g))
    ok('고른 칩 없음 (aria-pressed=true 0개)', (await g.locator('[data-area-chip][aria-pressed="true"]').count()) === 0)
    if (SHOTS) await g.locator('[data-area-row]').screenshot({ path: `${SHOTS}/609-area-row.png` }).catch(() => {})

    // 경기 누름 → 경기 공고 2개만
    await g.locator('[data-area-chip="경기"]').click()
    await g.waitForURL(/area=/, { timeout: 10000 }).catch(() => {})
    await g.locator('[data-area-chip="경기"][aria-pressed="true"]').waitFor({ timeout: 10000 }).catch(() => {})
    ok("경기 누름: 주소에 area=경기 · co 그대로", params(g).area === '경기' && params(g).co === C4, g.url())
    ok('경기 공고 2개만 (성남·고양)', JSON.stringify((await listed(g)).sort()) === JSON.stringify([JD, JE].sort()), JSON.stringify(await listed(g)))
    ok("'조건에 맞는 공고 2개' 줄", /조건에 맞는 공고 2개/.test(one(await g.locator('[data-filter-count]').innerText().catch(() => ''))))
    const on = g.locator('[data-area-chip="경기"]')
    ok("고른 칩: '✓ 경기 2' · aria-pressed", one(await on.innerText()) === '✓ 경기 2' && (await on.getAttribute('aria-pressed')) === 'true', one(await on.innerText()))
    ok('고른 칩 톡 (pop)', (await anim(on)) === 'pop', await anim(on))
    ok('다른 칩은 그대로 보임 (서울 3 · 부산 1)', (await chips(g)).includes('서울 3') && (await chips(g)).includes('부산 1'), JSON.stringify(await chips(g)))
    // '오늘·내일' 칩 링크는 지역을 그대로 가짐
    const soonHref = await g.locator('[data-chip-row] a', { hasText: '오늘·내일' }).getAttribute('href')
    ok("'오늘·내일' 칩을 눌러도 지역 유지 (링크에 area=경기)", new URL(soonHref, D).searchParams.get('area') === '경기', soonHref)
    if (SHOTS) await g.screenshot({ path: `${SHOTS}/609-area-on.png` }).catch(() => {})
    // 다시 누르면 풀림
    await on.click()
    await g.waitForURL((u) => !new URL(u).searchParams.get('area'), { timeout: 10000 }).catch(() => {})
    await g.waitForTimeout(400)
    ok('고른 칩 다시 누르면 풀림 (area 없음 · 7개)', !params(g).area && (await listed(g)).length === 7, g.url())

    // ── 2. 다른 거르기와 함께 ──
    await go(g, qs({ co: C4, when: 'soon', area: '서울' }))
    ok("서울 + 오늘·내일: 내일 서울 공고 1개만", JSON.stringify(await listed(g)) === JSON.stringify([JA]), JSON.stringify(await listed(g)))
    ok("칩 수는 다른 거르기 기준: '✓ 서울 1'만 (경기·부산 0개는 안 보임)", JSON.stringify(await chips(g)) === JSON.stringify(['✓ 서울 1']), JSON.stringify(await chips(g)))
    const clear = g.locator('[data-filter-clear]')
    ok("거르기 2개 → '모두 풀기' 보임", await clear.isVisible().catch(() => false))
    await clear.click()
    await g.waitForURL((u) => !new URL(u).searchParams.get('when'), { timeout: 10000 }).catch(() => {})
    await g.waitForTimeout(400)
    ok("'모두 풀기' → 지역도 풀림 (co만 남음)", JSON.stringify(Object.keys(params(g))) === JSON.stringify(['co']), g.url())
    await go(g, qs({ co: C4, when: 'soon' }))
    ok('오늘·내일만: 공고 1개라 지역 칩 줄 없음 (6개 미만)', (await g.locator('[data-area-row]').count()) === 0)

    // ── 3. 고른 지역에 없음 → '지역 전체 · n개 →' ──
    await go(g, qs({ co: C4, when: 'soon', area: '부산' }))
    const loosen = g.locator('[data-loosen] a').first()
    ok("빈 화면: 첫 칩 '지역 전체 · 1개 →'", one(await loosen.innerText().catch(() => '')) === '지역 전체 · 1개 →', one(await loosen.innerText().catch(() => '')))
    ok("고른 지역 칩은 0개여도 남음 ('✓ 부산 0')", (await chips(g)).includes('✓ 부산 0'), JSON.stringify(await chips(g)))
    await loosen.click()
    await g.waitForURL((u) => !new URL(u).searchParams.get('area'), { timeout: 10000 }).catch(() => {})
    await g.waitForTimeout(400)
    ok("'지역 전체' 누름 → 오늘·내일 그대로 · 지역만 풀림 → 1개", params(g).when === 'soon' && !params(g).area && JSON.stringify(await listed(g)) === JSON.stringify([JA]), g.url())

    // ── 4. 꾸민 ?area= 는 무시 ──
    for (const bad of ['뉴욕', '<b>서울</b>', '서울특별시', '']) {
      await go(g, qs({ co: C4, area: bad }))
      ok(`꾸민 area='${bad}' → 무시 (7개 · 고른 칩 없음)`, (await listed(g)).length === 7 && (await g.locator('[data-area-chip][aria-pressed="true"]').count()) === 0)
    }

    // ── 5. 분리 점검 44: 다른 회사 공고 모음 · 전체 홈 대조 ──
    await go(g, qs({ co: C3 }))
    ok('?co=C3(공고 1개): 지역 칩 줄 없음 · C4 공고 없음', (await g.locator('[data-area-row]').count()) === 0 && JSON.stringify(await listed(g)) === JSON.stringify([JX]), JSON.stringify(await listed(g)))
    await go(g, qs({ co: C3, area: '서울' }))
    ok('?co=C3&area=서울: C4 서울 공고가 안 섞임 (0개)', (await listed(g)).length === 0, JSON.stringify(await listed(g)))
    await go(g, '/')
    const allMine = await listed(g)
    if (allMine.length === 8) {
      ok('전체 홈(대조): 대구 칩 있음', (await chips(g)).some((t) => t.startsWith('대구 ')), JSON.stringify(await chips(g)))
      await g.locator('[data-area-chip="대구"]').click()
      await g.waitForURL(/area=/, { timeout: 10000 }).catch(() => {})
      await g.waitForTimeout(400)
      ok('전체 홈 대구 → 이 묶음 공고 중 남의 대구만', JSON.stringify(await listed(g)) === JSON.stringify([JX]), JSON.stringify(await listed(g)))
    } else ok(`전체 홈(대조): 목록 50개 밖이라 건너뜀 (보인 것 ${allMine.length})`, true)
    ok('360px: 옆으로 안 밀림 (전체 홈)', await noSide(g))

    // ── 6. 맨 위로 버튼 비켜 주기 ──
    await go(g, qs({ co: C4 }))
    await g.evaluate(() => { const s = document.createElement('div'); s.id = 'pad609'; s.style.height = '3000px'; document.querySelector('main').appendChild(s) })
    await g.evaluate(() => window.scrollTo(0, 2200))
    const st = g.locator('[data-scroll-top]')
    await st.waitFor({ timeout: 5000 }).catch(() => {})
    await g.waitForTimeout(500)
    ok('맨 위로 버튼 보임 · 비켜 있지 않음', (await st.isVisible().catch(() => false)) && (await st.getAttribute('data-scroll-aside')) === null)
    const sb = await st.boundingBox()
    // 그 자리 밑에 큰 버튼을 깖 (화면 아래 '지원하기' 같은)
    const put = (tag, h, extra = '') => g.evaluate(([tag, h, sb, extra]) => {
      document.getElementById('under609')?.remove()
      const e = document.createElement(tag); e.id = 'under609'
      if (tag === 'a') e.setAttribute('href', '#x609')
      if (tag === 'button') { e.type = 'button'; e.textContent = '지원하기609' }
      e.style.cssText = `position:fixed;left:16px;right:16px;top:${sb.y + sb.height / 2 - h / 2}px;height:${h}px;z-index:20;background:#2563eb;${extra}`
      e.addEventListener('click', (ev) => { ev.preventDefault(); window.__hit609 = (window.__hit609 ?? 0) + 1 })
      document.body.appendChild(e)
    }, [tag, h, sb, extra])
    const poke = () => g.evaluate(() => window.scrollBy(0, 1))
    await put('button', 52)
    await poke()
    await g.locator('[data-scroll-top][data-scroll-aside]').waitFor({ timeout: 3000 }).catch(() => {})
    await g.waitForTimeout(400)
    const css = () => st.evaluate((e) => { const s = getComputedStyle(e); return { o: s.opacity, pe: s.pointerEvents, tp: s.transitionProperty, td: s.transitionDuration } })
    const c1s = await css()
    ok('밑에 버튼(52px)이 깔리면 비켜 줌 (data-scroll-aside · 흐려짐 · 누를 수 없음)', (await st.getAttribute('data-scroll-aside')) !== null && Number(c1s.o) < 0.05 && c1s.pe === 'none', JSON.stringify(c1s))
    ok('비켜 줄 때 0.2초 움직임', c1s.td.split(',').some((t) => t.trim() === '0.2s'), c1s.td)
    ok('비켜 있을 땐 키보드로도 안 감 (tabindex -1 · aria-hidden)', (await st.getAttribute('tabindex')) === '-1' && (await st.getAttribute('aria-hidden')) === 'true')
    await g.mouse.click(sb.x + sb.width / 2, sb.y + sb.height / 2)
    await g.waitForTimeout(300)
    ok('그 자리를 누르면 밑의 버튼이 눌림 (맨 위로 안 감)', (await g.evaluate(() => window.__hit609 ?? 0)) === 1 && (await g.evaluate(() => window.scrollY)) > 900, String(await g.evaluate(() => window.scrollY)))
    // 가린 게 없어지면 다시 나옴
    await g.evaluate(() => document.getElementById('under609')?.remove())
    await poke()
    await g.waitForFunction(() => !document.querySelector('[data-scroll-top]')?.hasAttribute('data-scroll-aside'), null, { timeout: 3000 }).catch(() => {})
    await g.waitForTimeout(400)
    const c2s = await css()
    ok('밑의 버튼이 없어지면 다시 나옴 (흐림 풀림 · 누를 수 있음)', (await st.getAttribute('data-scroll-aside')) === null && Number(c2s.o) > 0.95 && c2s.pe !== 'none', JSON.stringify(c2s))
    // 큰 링크(공고 카드처럼 높이 200px)는 그대로
    await put('a', 200)
    await poke()
    await g.waitForTimeout(1300)
    ok('큰 링크(200px 카드)가 밑에 있으면 그대로 보임', (await st.getAttribute('data-scroll-aside')) === null)
    // 입력칸은 크기와 상관없이 비켜 줌
    await put('input', 44)
    await poke()
    await g.locator('[data-scroll-top][data-scroll-aside]').waitFor({ timeout: 3000 }).catch(() => {})
    ok('입력칸이 밑에 있으면 비켜 줌', (await st.getAttribute('data-scroll-aside')) !== null)
    // 아무것도 안 했는데 밑이 바뀐 경우 (스크롤 없이) — 1초마다 다시 봄
    await g.evaluate(() => document.getElementById('under609')?.remove())
    await g.waitForFunction(() => !document.querySelector('[data-scroll-top]')?.hasAttribute('data-scroll-aside'), null, { timeout: 2500 }).catch(() => {})
    ok('스크롤 없이 밑이 비어도 1초 안에 다시 나옴', (await st.getAttribute('data-scroll-aside')) === null)
    // 맨 위로 그대로 동작
    await st.click()
    await g.waitForFunction(() => window.scrollY < 50, null, { timeout: 4000 }).catch(() => {})
    ok('누르면 맨 위로 (예전 동작 그대로)', (await g.evaluate(() => window.scrollY)) < 50)
    ok('360px: 옆으로 안 밀림 (맨 위로 확인 뒤)', await noSide(g))
    await g.context().close()

    // ── 7. 회원(근무자)도 같음 · 움직임 줄이기 ──
    const r = await mk({ uid: W, reducedMotion: 'reduce' })
    await go(r, qs({ co: C4, area: '서울' }))
    ok('근무자 로그인 + 서울: 서울 공고 3개', JSON.stringify((await listed(r)).sort()) === JSON.stringify([JA, JB, JC].sort()), JSON.stringify(await listed(r)))
    ok('움직임 줄이기: 고른 칩 톡 없음', (await anim(r.locator('[data-area-chip="서울"]'))) === 'none', await anim(r.locator('[data-area-chip="서울"]')))
    await r.evaluate(() => { const s = document.createElement('div'); s.style.height = '3000px'; document.querySelector('main').appendChild(s) })
    await r.evaluate(() => window.scrollTo(0, 2200))
    const rst = r.locator('[data-scroll-top]')
    await rst.waitFor({ timeout: 5000 }).catch(() => {})
    const rsb = await rst.boundingBox()
    await r.evaluate((sb) => { const e = document.createElement('button'); e.id = 'under609'; e.textContent = '저장609'; e.style.cssText = `position:fixed;left:16px;right:16px;top:${sb.y}px;height:${sb.height}px;z-index:20`; document.body.appendChild(e) }, rsb)
    await r.evaluate(() => window.scrollBy(0, 1))
    await r.locator('[data-scroll-top][data-scroll-aside]').waitFor({ timeout: 3000 }).catch(() => {})
    const rc = await rst.evaluate((e) => { const s = getComputedStyle(e); return { o: s.opacity, td: s.transitionDuration, tp: s.transitionProperty } })
    ok('움직임 줄이기: 비켜 줄 때 움직임 없음 (바로)', (await rst.getAttribute('data-scroll-aside')) !== null && (rc.tp === 'none' || rc.td.split(',').every((t) => parseFloat(t) < 0.01)), JSON.stringify(rc))
    await r.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const c of [C3, C4]) { await rest(`audit_logs?company_id=eq.${c}`, 'DELETE').catch(() => {}); await rest(`companies?id=eq.${c}`, 'DELETE').catch(() => {}) }
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch609: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
