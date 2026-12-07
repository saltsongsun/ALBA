// 묶음 508 (정기 개선 2026-12-07 20:35 KST)
// 기능 · 근무자 휴대폰 (여러 회사):
//   1) 내 근무(/me) '⚠️ 확정된 근무 시간이 겹쳐요' 칸 — 확정된 내 근무끼리 시간이 겹치면 쌍마다
//      첫 겹치는 날 · 'n시간 겹쳐요' · '외 n일' / 두 근무 줄 (다른 회사끼리면 짧은 회사 이름) · 줄마다 '못 가요' (공고의 취소 칸으로)
//      · 지원만 한 근무 · 취소된 공고 · 이미 지나간 겹침 · 남의 근무는 안 셈
//   2) 이번 주 칸: 겹치는 날은 주황 → 누르면 겹침 칸으로 (테두리 한 번)
// 디자인: 예정된 근무 카드에 'D-n' ('내일'은 진하게) · 겹침 막대 두 줄 0.25초 자라남 + 빨간 띠 0.25초 뒤 0.2초 · 움직임 줄이기면 바로
// 자료 분리: 다른 근무자(APPLICANT)에게는 W의 겹침이 안 보임
// node scripts/qa/batch508.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const APPLICANT = '33333333-0000-4000-8000-000000000011'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5080000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const [KA, KB, KM, KN, KX, KC, KD, KT, KQ, KP1, KP2] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => id('cccccccc', n))
const appId = (n) => id('eeeeeeee', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const WD = ['일', '월', '화', '수', '목', '금', '토']
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}(${WD[new Date(`${d}T00:00:00Z`).getUTCDay()]})`
const kstHM = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${base.company_id}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName1 = c1?.company_name ?? ''
  const core1 = coName1.replace(/^\s*(주식회사|\(주\)|㈜)\s*/, '').replace(/\s*(주식회사|\(주\)|㈜)\s*$/, '').trim()
  const job = async (jid, co, coName, title, day, st, et, { last = day, status = 'open' } = {}) => {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName }, title, status, start_date: kday(day), end_date: kday(last), start_time: st, end_time: et, applications: [], attendance: [], created_at: at })
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const app = (n, jid, uid, status, j, dates = null) => rest('applications', 'POST', { id: appId(n), job_id: jid, user_id: uid, status, available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: null, created_at: at, job: j, user: { id: uid } })
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 이어팔', verified: true, join_code: 'ZZZZ5081', created_at: at })
  // W: 다른 회사 KA (모레 09~13) · 우리 회사 KB (모레 12~15) → 1시간 겹침
  await app(1, KA, W, 'approved', await job(KA, C2, '주식회사 이어팔', '오전행사508', 2, '09:00:00', '13:00:00'))
  await app(2, KB, W, 'approved', await job(KB, base.company_id, coName1, '점심행사508', 2, '12:00:00', '15:00:00'))
  // 같은 회사 여러 날: KM (모레~글피 · 고른 날 사흘째·나흘째 10~11) · KN (사흘째~나흘째 10:30~12) → 30분씩 이틀 (외 1일)
  await app(3, KM, W, 'approved', await job(KM, base.company_id, coName1, '여러날앞508', 2, '10:00:00', '11:00:00', { last: 4 }), [kday(3), kday(4)])
  await app(4, KN, W, 'approved', await job(KN, base.company_id, coName1, '여러날뒤508', 3, '10:30:00', '12:00:00', { last: 4 }))
  // 안 셈: 지원만 한 KX (모레 12:30~14) · 취소된 공고 KC (모레 09~10, 확정)
  await app(5, KX, W, 'applied', await job(KX, base.company_id, coName1, '지원만508', 2, '12:30:00', '14:00:00'))
  await app(6, KC, W, 'approved', await job(KC, base.company_id, coName1, '취소된508', 2, '09:00:00', '10:00:00', { status: 'cancelled' }))
  // 안 겹치는 확정: KD (닷새 뒤) · KT (내일 06~07)
  await app(7, KD, W, 'approved', await job(KD, base.company_id, coName1, '혼자행사508', 5, '10:00:00', '12:00:00'))
  await app(8, KT, W, 'approved', await job(KT, base.company_id, coName1, '내일행사508', 1, '06:00:00', '07:00:00'))
  // 이미 지나간 겹침 (오늘 00:00~00:30 · 00:10~00:40) → 안 셈
  await app(10, KP1, W, 'approved', await job(KP1, base.company_id, coName1, '지난겹침가508', 0, '00:00:00', '00:30:00'))
  await app(11, KP2, W, 'approved', await job(KP2, base.company_id, coName1, '지난겹침나508', 0, '00:10:00', '00:40:00'))
  // 남(APPLICANT): KA와 같은 시간 확정 하나뿐 → APPLICANT에게도 W에게도 겹침 없음
  await app(9, KQ, APPLICANT, 'approved', await job(KQ, base.company_id, coName1, '남의행사508', 2, '09:00:00', '13:00:00'))

  const b = await chromium.launch()
  const errs = []
  const mkCtx = async ({ reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    return ctx
  }
  const as = async (ctx, uid) => {
    await ctx.clearCookies()
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
  }
  const page = async (ctx) => {
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }
  const go = (p, path) => p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
  const box = (p) => p.locator('#my-clash')
  const pair = (p, a, c) => p.locator(`[data-my-clash-pair="${a}|${c}"]`)
  const cell = (p, n) => p.locator('[data-week] ol > li').nth(n).locator('a')

  // ── 1. W: 겹침 칸 ──
  const ctx = await mkCtx()
  await as(ctx, W)
  const w = await page(ctx)
  await go(w, '/me')
  ok("겹침 칸 '⚠️ 확정된 근무 시간이 겹쳐요'", (await box(w).count()) === 1 && one(await box(w).locator('h2').innerText()) === '⚠️ 확정된 근무 시간이 겹쳐요')
  ok('겹치는 쌍은 2개 (KA·KB · KM·KN)', (await box(w).getAttribute('data-my-clash')) === '2' && (await w.locator('[data-my-clash-pair]').count()) === 2, await box(w).getAttribute('data-my-clash'))
  const all = one(await box(w).innerText())
  ok('지원만 한 근무·취소된 공고·지나간 겹침·남의 근무는 없음', !/지원만508|취소된508|남의행사508|혼자행사508|내일행사508/.test(all) && (kstHM() <= 41 || !/지난겹침/.test(all)), all)
  const order = await w.locator('[data-my-clash-pair]').evaluateAll((ls) => ls.map((l) => l.getAttribute('data-my-clash-pair')))
  ok('먼저 겹치는 쌍이 위 (모레 KA·KB → 사흘째 KM·KN)', order[0] === `${KA}|${KB}` && order[1] === `${KM}|${KN}`, JSON.stringify(order))
  const p1 = pair(w, KA, KB)
  const head1 = one(await p1.locator('p').first().innerText())
  ok(`첫 줄: '${md(kday(2))} · 1시간 겹쳐요' (외 없음)`, head1 === `${md(kday(2))} · 1시간 겹쳐요` && (await p1.getAttribute('data-my-clash-min')) === '60', head1)
  ok("다른 회사끼리: 짧은 회사 이름 칩 '이어팔'·우리 회사", one(await p1.locator(`[data-my-clash-job="${KA}"] [data-my-clash-co]`).innerText().catch(() => '')) === '이어팔' && one(await p1.locator(`[data-my-clash-job="${KB}"] [data-my-clash-co]`).innerText().catch(() => '')) === core1)
  const rowA = one(await p1.locator(`[data-my-clash-job="${KA}"]`).innerText())
  ok('근무 줄: 제목 · 시간 · 못 가요', rowA.includes('오전행사508') && rowA.includes('09:00~13:00') && rowA.endsWith('못 가요'), rowA)
  ok("'못 가요' → 그 공고의 취소 칸", (await p1.locator(`[data-my-clash-cant="${KA}"]`).getAttribute('href')) === `/jobs/${KA}?cant=1#cant` && (await p1.locator(`[data-my-clash-cant="${KB}"]`).getAttribute('href')) === `/jobs/${KB}?cant=1#cant`)
  ok('제목 누르면 그 공고로', (await p1.locator(`[data-my-clash-job="${KB}"] a`).first().getAttribute('href')) === `/jobs/${KB}`)
  const p2 = pair(w, KM, KN)
  const head2 = one(await p2.locator('p').first().innerText())
  ok(`여러 날: '${md(kday(3))} · 30분 겹쳐요 · 외 1일'`, head2 === `${md(kday(3))} · 30분 겹쳐요 · 외 1일`, head2)
  ok('같은 회사끼리: 회사 칩 없음', (await p2.locator('[data-my-clash-co]').count()) === 0)
  ok("아래 안내 '같은 시간에는 한 곳만 갈 수 있어요. 못 가는 곳에 미리 알려 주세요.'", one(await w.locator('[data-my-clash-foot]').innerText()) === '같은 시간에는 한 곳만 갈 수 있어요. 못 가는 곳에 미리 알려 주세요.')
  const footLines = await w.locator('[data-my-clash-foot] > span').evaluateAll((ss) => ss.map((e) => Math.round(e.getBoundingClientRect().height)))
  ok('안내 문장은 문장마다 한 줄 (가운데서 안 나뉨)', footLines.length === 2 && footLines.every((h) => h <= 22), JSON.stringify(footLines))
  // 막대: KA 09~13 · KB 12~15 → 6시간 중 위 0~4/6 · 아래 3/6~끝 · 띠 3/6~4/6
  const bar = await p1.locator('[data-my-clash-bar]').evaluate((bx) => {
    const R = bx.getBoundingClientRect()
    const g = (s) => { const r = bx.querySelector(s).getBoundingClientRect(); return { x: (r.left - R.left) / R.width, w: r.width / R.width, t: r.top, b: r.bottom } }
    return { a: g('[data-my-clash-bar-row="0"]'), c: g('[data-my-clash-bar-row="1"]'), v: g('[data-my-clash-bar-over]') }
  })
  const near = (a, c) => Math.abs(a - c) < 0.03
  ok('막대: 먼저 시작하는 근무(KA)가 위 0~4/6', near(bar.a.x, 0) && near(bar.a.w, 4 / 6), JSON.stringify(bar))
  ok('막대: KB는 아래 3/6~끝', bar.c.t > bar.a.t && near(bar.c.x, 3 / 6) && near(bar.c.w, 3 / 6))
  ok('겹치는 구간 띠 3/6~4/6 · 두 줄을 가로지름', near(bar.v.x, 3 / 6) && near(bar.v.w, 1 / 6) && bar.v.t <= bar.a.t && bar.v.b >= bar.c.b)
  const dotColor = await p1.evaluate((li) => [...li.querySelectorAll('[data-my-clash-job] > span[aria-hidden]')].map((e) => getComputedStyle(e).backgroundColor))
  const barColor = await p1.evaluate((li) => [...li.querySelectorAll('[data-my-clash-bar-row]')].map((e) => getComputedStyle(e).backgroundColor))
  ok('줄 앞 색 점 = 막대 색 (위·아래)', dotColor.length === 2 && dotColor[0] === barColor[0] && dotColor[1] === barColor[1] && dotColor[0] !== dotColor[1], JSON.stringify([dotColor, barColor]))
  const an = (sel) => p1.locator(sel).evaluate((el) => ({ n: getComputedStyle(el).animationName, d: getComputedStyle(el).animationDuration, l: getComputedStyle(el).animationDelay }))
  const a0 = await an('[data-my-clash-bar-row="0"]'), a1 = await an('[data-my-clash-bar-row="1"]'), av = await an('[data-my-clash-bar-over]')
  ok('막대 0.25초 자라남 (아래 줄 0.05초 뒤)', a0.n !== 'none' && a0.d === '0.25s' && a1.d === '0.25s' && a1.l === '0.05s', JSON.stringify([a0, a1]))
  ok('겹침 띠 0.25초 뒤 0.2초', av.n !== 'none' && av.d === '0.2s' && av.l === '0.25s', JSON.stringify(av))
  ok('360px: 옆으로 안 밀림', await noSide(w))
  const bb = await box(w).boundingBox()
  ok('겹침 칸이 화면 폭 안', bb && bb.x >= 0 && bb.x + bb.width <= 361, JSON.stringify(bb))
  const cantH = await p1.locator(`[data-my-clash-cant="${KA}"]`).boundingBox()
  ok("'못 가요' 버튼: 한 줄 · 누르기 쉬운 높이(36px 이상)", cantH && cantH.height >= 35.5 && cantH.height <= 44, JSON.stringify(cantH))
  ok("'n시간 겹쳐요' 한 덩어리 (한 줄)", (await p1.locator('[data-my-clash-text]').evaluate((e) => Math.round(e.getBoundingClientRect().height))) <= 20)
  if (SHOTS) {
    await w.waitForTimeout(500)
    await box(w).scrollIntoViewIfNeeded()
    await w.evaluate(() => window.scrollBy(0, -70))
    await w.screenshot({ path: `${SHOTS}/508-clash.png` })
  }

  // ── 2. 이번 주 칸: 겹치는 날(모레·사흘째·나흘째) 주황 → 겹침 칸 ──
  const wk = await w.locator('[data-week] ol > li').evaluateAll((ls) => ls.map((l) => { const a = l.querySelector('a'); return a ? { clash: a.hasAttribute('data-week-clash'), href: a.getAttribute('href'), bg: getComputedStyle(a).backgroundColor, label: a.getAttribute('aria-label') } : null }))
  ok('겹치는 날 칸 (모레·사흘째·나흘째): 주황 · 겹침 칸으로', [2, 3, 4].every((i) => wk[i]?.clash && wk[i].href === '#my-clash' && wk[i].label.endsWith('· 시간 겹침')), JSON.stringify(wk))
  ok('안 겹치는 날 (오늘·내일·닷새 뒤): 예전처럼 파랑 · 그 근무로', [0, 1, 5].every((i) => wk[i] && !wk[i].clash && wk[i].href !== '#my-clash') && wk[2].bg !== wk[5].bg, JSON.stringify([wk[0], wk[5]]))
  ok("이번 주 머리: '6일 · 겹침 3일' (주황 칸 뜻)", one(await w.locator('[data-week-count]').innerText()) === '6일 · 겹침 3일' && (await w.locator('[data-week-clash-count]').count()) === 1, one(await w.locator('[data-week-count]').innerText()))
  await cell(w, 2).click()
  await w.waitForTimeout(150)
  const tg = await w.evaluate(() => ({ hash: location.hash, target: document.querySelector('#my-clash').matches(':target'), anim: getComputedStyle(document.querySelector('#my-clash')).animationName }))
  ok('주황 칸 누르면 겹침 칸으로 · 테두리 한 번 (flash-ring)', tg.hash === '#my-clash' && tg.target && /flash-ring/.test(tg.anim), JSON.stringify(tg))
  // 부드럽게 스크롤 (scroll-behavior: smooth) → 다 갈 때까지 잠깐
  await w.waitForFunction(() => { const r = document.querySelector('#my-clash').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight }, null, { timeout: 3000 }).catch(() => null)
  const inView = await box(w).evaluate((e) => { const r = e.getBoundingClientRect(); return { top: Math.round(r.top), h: innerHeight } })
  ok('겹침 칸이 화면에 보임', inView.top >= 0 && inView.top < inView.h, JSON.stringify(inView))

  // ── 3. 예정된 근무 카드 'D-n' ──
  const dd = async (n) => w.locator(`#work-${appId(n)} [data-up-dday]`)
  ok("내일 근무 카드: '내일' (진하게)", one(await (await dd(8)).innerText().catch(() => '')) === '내일' && (await (await dd(8)).evaluate((e) => getComputedStyle(e).color)) === 'rgb(255, 255, 255)')
  ok("모레 근무 카드: 'D-2' · 닷새 뒤: 'D-5' (옅게)", one(await (await dd(1)).innerText()) === 'D-2' && one(await (await dd(7)).innerText()) === 'D-5' && (await (await dd(7)).evaluate((e) => getComputedStyle(e).color)) !== 'rgb(255, 255, 255)')
  ok("여러 날 근무는 내가 고른 첫날 기준 (KM: 'D-3')", one(await (await dd(3)).innerText()) === 'D-3')
  ok("'확정' 배지 그대로", one(await w.locator(`#work-${appId(1)} .badge`).nth(1).innerText()) === '확정')
  const dBox = await (await dd(7)).boundingBox()
  ok('D-n 칩 한 줄 · 화면 폭 안', dBox && dBox.height <= 26 && dBox.x + dBox.width <= 361, JSON.stringify(dBox))
  ok('/me 360px: 옆으로 안 밀림', await noSide(w))
  if (SHOTS) {
    await w.locator(`#work-${appId(8)}`).scrollIntoViewIfNeeded()
    await w.evaluate(() => window.scrollBy(0, -60))
    await w.waitForTimeout(300)
    await w.screenshot({ path: `${SHOTS}/508-upcoming.png` })
  }
  await ctx.close()

  // ── 4. 자료 분리: APPLICANT에겐 W의 겹침이 안 보임 ──
  const c2 = await mkCtx()
  await as(c2, APPLICANT)
  const ap = await page(c2)
  await go(ap, '/me')
  ok('APPLICANT: 겹침 칸 없음 (확정 하나뿐)', (await box(ap).count()) === 0)
  ok('APPLICANT: W 근무 제목 안 보임', !/오전행사508|점심행사508|여러날앞508/.test(await ap.locator('main').innerText()))
  ok('APPLICANT: 이번 주 주황 칸·겹침 수 없음', (await ap.locator('[data-week-clash]').count()) === 0 && (await ap.locator('[data-week-clash-count]').count()) === 0)
  await c2.close()

  // ── 5. 움직임 줄이기 ──
  const c3 = await mkCtx({ reduce: true })
  await as(c3, W)
  const r = await page(c3)
  await go(r, '/me')
  const rr = await pair(r, KA, KB).evaluate((li) => ['[data-my-clash-bar-row="0"]', '[data-my-clash-bar-row="1"]', '[data-my-clash-bar-over]'].map((s) => getComputedStyle(li.querySelector(s)).animationName))
  ok('움직임 줄이기: 막대·띠 움직임 없음', rr.every((n) => n === 'none'), JSON.stringify(rr))
  ok('움직임 줄이기: 칸 튀어나옴 없음', (await box(r).evaluate((e) => getComputedStyle(e).animationName)) === 'none')
  const rw = await pair(r, KA, KB).evaluate((li) => { const bx = li.querySelector('[data-my-clash-bar]').getBoundingClientRect(); const t = li.querySelector('[data-my-clash-bar-row="1"]').getBoundingClientRect(); return t.width / bx.width })
  ok('움직임 줄이기: 막대는 처음부터 제 길이', Math.abs(rw - 0.5) < 0.03, String(rw))
  await cell(r, 2).click()
  await r.waitForTimeout(150)
  ok('움직임 줄이기: 주황 칸 눌러도 테두리 번쩍임 없음 · 자리로는 감', (await r.evaluate(() => location.hash)) === '#my-clash' && (await box(r).evaluate((e) => getComputedStyle(e).animationName)) === 'none')
  if (SHOTS) {
    await box(r).scrollIntoViewIfNeeded()
    await r.evaluate(() => window.scrollBy(0, -70))
    await r.screenshot({ path: `${SHOTS}/508-clash-reduce.png` })
  }
  await c3.close()

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `FAILS=${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.error(e)
  console.log('FAILS=crash')
  process.exit(1)
})
