// 묶음 640 (정기 개선 2026-12-25 16:35 UTC · KST 12/26 01:35)
// 기능 · 근무자 홈 공고 목록 '일 특징' 칩 (🙂 처음도 OK 4 · 💪 힘쓰는 일 3 …) — 공고에 적힌 특징으로 거르기 (?trait=easy)
//   - 공고 6개 이상 · 고를 특징 2개 이상일 때만 · 많은 순(같으면 특징 목록 순) · 모든 공고에 다 있는 특징은 칩 없음 · 다시 누르면 풀림
//   - 다른 거르기와 함께: 칩 수는 다른 거르기 결과 기준 · '오늘·내일' 등 칩을 눌러도 특징 유지 · '모두 풀기'면 특징도 풂
//   - 고른 특징 공고가 없으면 빈 화면에 '특징 전체 · n개 →' · 꾸민 ?trait= 값은 무시
// 디자인 · 고른 특징은 공고 카드에서도 맨 앞에 연한 파랑 칩 (3개 밖에 있던 특징도 보이게) · 고른 칩 톡 0.25초 (움직임 줄이기면 없음)
//   - 360px: 특징 칩 한 줄 · 옆으로 안 밀림
// 회사별 자료 분리: 회사 공고 모음(?co=)의 특징 칩·공고는 그 회사 것만 (다른 회사 '운전' 공고 안 섞임) · 대조: 전체 홈에서는 보임
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch640.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6400000 + n).toString(16).padStart(12, '0')}`
const C4 = id('99999999', 4), C3 = id('99999999', 3)
const [JA, JB, JC, JD, JE, JF, JG, JX] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('cccccccc', n))
const TR = {
  [JA]: '💪 힘쓰는 일 · 🙂 처음도 OK',
  [JB]: '😊 친절한 응대 · 🙂 처음도 OK',
  [JC]: '💪 힘쓰는 일 · 🏃 체력 필요 · ⏳ 오래 서 있는 일 · 😊 친절한 응대 · 🙂 처음도 OK',
  [JD]: '💪 힘쓰는 일',
  [JE]: '😊 친절한 응대',
  [JF]: null,
  [JG]: '🙂 처음도 OK',
  [JX]: '🚗 운전',
}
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

  // ── 준비: 특징 회사 C4 (공고 7개 · 모두 서울이라 지역 칩 없음) · 다른 회사 C3 ('운전' 1개) ──
  await rest('companies', 'POST', { ...c1, id: C4, company_name: '특징회사640', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의특징640', verified: true, seal_image: null, join_code: null, created_at: at })
  const coOf = (j) => (j === JX ? C3 : C4)
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300 }
  for (const [n, jid] of [...MINE, JX].entries()) {
    const d = jid === JA ? kday(1) : kday(3 + (n % 3))
    await rest('jobs', 'POST', {
      ...jb, ...pay, id: jid, company_id: coOf(jid), company: { company_name: coOf(jid) === C3 ? '남의특징640' : '특징회사640', verified: true }, title: `특징 공고${n + 1}-640`, created_by: A,
      status: 'open', start_date: d, end_date: d, start_time: '10:00:00', end_time: '18:00:00', address: '서울특별시 중구 세종대로 110', location_name: `행사장${n + 1}-640`,
      conditions: TR[jid] ? [{ label: '일 특징', value: TR[jid] }] : [],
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
  const listed = (p) => p.evaluate((ids) => [...document.querySelectorAll('a[href^="/jobs/"]')].map((a) => a.getAttribute('href').split('/')[2].split(/[?#]/)[0]).filter((x, i, arr) => ids.includes(x) && arr.indexOf(x) === i), [...MINE, JX])
  // 칩: '키:수' (보이는 글자는 따로 확인)
  const chips = (p) => p.locator('[data-trait-row] [data-trait-chip]').evaluateAll((es) => es.map((e) => `${e.getAttribute('data-trait-chip')}:${e.lastElementChild?.textContent ?? ''}`))
  const params = (p) => Object.fromEntries(new URL(p.url()).searchParams)
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
  const sorted = (a) => JSON.stringify([...a].sort())

  try {
    // ── 1. 회사 공고 모음 (?co=C4): 특징 칩 ──
    const g = await mk()
    await go(g, qs({ co: C4 }))
    await g.locator('[data-trait-row]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('특징 칩 줄 보임 (공고 7개 · 특징 5가지)', await g.locator('[data-trait-row]').isVisible().catch(() => false))
    ok('지역 칩 줄은 없음 (모두 서울)', (await g.locator('[data-area-row]').count()) === 0)
    const want = ['easy:4', 'power:3', 'kind:3', 'stamina:1', 'stand:1']
    ok('칩 순서: 처음도 OK 4 · 힘쓰는 일 3 · 친절한 응대 3 · 체력 필요 1 · 오래 서 있는 일 1 (많은 순 → 목록 순)', JSON.stringify(await chips(g)) === JSON.stringify(want), JSON.stringify(await chips(g)))
    const easyTxt = one(await g.locator('[data-trait-chip="easy"]').textContent())
    ok("칩 글자: '🙂 처음도 OK 4' (이모지 · 이름 · 수)", easyTxt.replace(/\s/g, '') === '🙂처음도OK4', easyTxt)
    ok("칩 설명(title): '처음 해도 할 수 있어요'", (await g.locator('[data-trait-chip="easy"]').getAttribute('title')) === '처음 해도 할 수 있어요')
    ok('다른 회사 운전 칩 없음 (분리)', !(await chips(g)).some((t) => t.startsWith('drive:')))
    ok('목록: 이 회사 공고 7개 · 다른 회사 공고 없음', (await listed(g)).length === 7 && !(await listed(g)).includes(JX), JSON.stringify(await listed(g)))
    const row = await g.locator('[data-trait-row]').boundingBox()
    ok('360px: 칩 줄 한 줄 (높이 40px 이하) · 화면 안', !!row && row.height <= 40 && row.x >= 0 && row.x + row.width <= 361, JSON.stringify(row))
    ok('360px: 옆으로 안 밀림', await noSide(g))
    ok('고른 칩 없음 · 카드에 진한 특징 칩 없음', (await g.locator('[data-trait-chip][aria-pressed="true"]').count()) === 0 && (await g.locator('[data-trait-on]').count()) === 0)
    const jcTraits = await g.locator(`a[href^="/jobs/${JC}"] [data-card-traits]`).getAttribute('data-card-traits').catch(() => '')
    ok("고르기 전 카드 순서 그대로 (처음도 OK는 5번째 → '외 2'에 숨음)", jcTraits === 'power stamina stand kind easy', jcTraits)
    if (SHOTS) await g.screenshot({ path: `${SHOTS}/640-1-row.png`, fullPage: false }).catch(() => {})

    // 처음도 OK 누름 → 4개만
    await g.locator('[data-trait-chip="easy"]').click()
    await g.waitForURL(/trait=/, { timeout: 10000 }).catch(() => {})
    await g.locator('[data-trait-chip="easy"][aria-pressed="true"]').waitFor({ timeout: 10000 }).catch(() => {})
    ok('처음도 OK 누름: 주소에 trait=easy · co 그대로', params(g).trait === 'easy' && params(g).co === C4, g.url())
    ok('처음도 OK 공고 4개만', sorted(await listed(g)) === sorted([JA, JB, JC, JG]), JSON.stringify(await listed(g)))
    ok("'조건에 맞는 공고 4개' 줄", /조건에 맞는 공고 4개/.test(one(await g.locator('[data-filter-count]').innerText().catch(() => ''))))
    const on = g.locator('[data-trait-chip="easy"]')
    ok("고른 칩: '✓ 처음도 OK 4' · aria-pressed", one(await on.textContent()).replace(/\s/g, '') === '✓처음도OK4' && (await on.getAttribute('aria-pressed')) === 'true', one(await on.textContent()))
    ok('고른 칩 톡 0.25초 (pop)', (await anim(on)) === 'pop 0.25s', await anim(on))
    ok('다른 칩은 그대로 (수는 특징 빼고 셈)', JSON.stringify(await chips(g)) === JSON.stringify(want), JSON.stringify(await chips(g)))
    // 카드: 고른 특징이 맨 앞 · 연한 파랑
    const jc = g.locator(`a[href^="/jobs/${JC}"]`)
    const jcOn = await jc.locator('[data-card-traits]').getAttribute('data-card-traits').catch(() => '')
    ok("카드: 고른 특징이 맨 앞 ('easy power stamina …')", jcOn === 'easy power stamina stand kind', jcOn)
    const chipOn = jc.locator('[data-trait-on]')
    ok('카드: 숨어 있던 처음도 OK 칩이 보임 · 진한 칩 1개', (await chipOn.count()) === 1 && (await chipOn.isVisible()) && /처음도 OK/.test(await chipOn.textContent()), await chipOn.textContent().catch(() => ''))
    const cs = await chipOn.evaluate((e) => { const s = getComputedStyle(e); return { bg: s.backgroundColor, c: s.color } })
    const plain = await jc.locator('[data-card-traits] > span:not([data-trait-on])').first().evaluate((e) => getComputedStyle(e).backgroundColor)
    ok('카드: 고른 칩 색이 다른 칩과 다름 (연한 파랑)', cs.bg !== plain, JSON.stringify({ ...cs, plain }))
    ok("카드: '외 2' (5개 중 3개 보이고 나머지)", /외 2/.test(await jc.locator('[data-card-traits]').innerText()), await jc.locator('[data-card-traits]').innerText())
    const ja = g.locator(`a[href^="/jobs/${JA}"]`)
    ok("카드(특징 2개): '처음도 OK'가 맨 앞 · 진한 칩", (await ja.locator('[data-card-traits]').getAttribute('data-card-traits')) === 'easy power' && (await ja.locator('[data-trait-on]').count()) === 1)
    const soonHref = await g.locator('[data-chip-row] a', { hasText: '오늘·내일' }).getAttribute('href')
    ok("'오늘·내일' 칩을 눌러도 특징 유지 (링크에 trait=easy)", new URL(soonHref, D).searchParams.get('trait') === 'easy', soonHref)
    ok('360px: 옆으로 안 밀림 (고른 뒤)', await noSide(g))
    if (SHOTS) await g.screenshot({ path: `${SHOTS}/640-2-on.png`, fullPage: false }).catch(() => {})
    if (SHOTS) await jc.screenshot({ path: `${SHOTS}/640-3-card.png` }).catch(() => {})
    // 다시 누르면 풀림
    await on.click()
    await g.waitForURL((u) => !new URL(u).searchParams.get('trait'), { timeout: 10000 }).catch(() => {})
    await g.waitForTimeout(400)
    ok('고른 칩 다시 누르면 풀림 (trait 없음 · 7개 · 진한 칩 없음)', !params(g).trait && (await listed(g)).length === 7 && (await g.locator('[data-trait-on]').count()) === 0, g.url())

    // ── 2. 다른 거르기와 함께 ──
    await go(g, qs({ co: C4, when: 'soon', trait: 'easy' }))
    ok('처음도 OK + 오늘·내일: 내일 공고 1개만', JSON.stringify(await listed(g)) === JSON.stringify([JA]), JSON.stringify(await listed(g)))
    ok("칩 수는 다른 거르기 기준: 고른 칩만 ('easy:1' · 공고 1개라 다른 칩 없음)", JSON.stringify(await chips(g)) === JSON.stringify(['easy:1']), JSON.stringify(await chips(g)))
    const clear = g.locator('[data-filter-clear]')
    ok("거르기 2개 → '모두 풀기' 보임", await clear.isVisible().catch(() => false))
    await clear.click()
    await g.waitForURL((u) => !new URL(u).searchParams.get('when'), { timeout: 10000 }).catch(() => {})
    await g.waitForTimeout(400)
    ok("'모두 풀기' → 특징도 풀림 (when·trait 없음 · 7개)", !params(g).when && !params(g).trait && (await listed(g)).length === 7, g.url())
    await go(g, qs({ co: C4, when: 'soon' }))
    ok('오늘·내일만: 공고 1개라 특징 칩 줄 없음 (6개 미만)', (await g.locator('[data-trait-row]').count()) === 0)

    // ── 3. 고른 특징 공고 없음 → '특징 전체 · n개 →' ──
    await go(g, qs({ co: C4, when: 'soon', trait: 'kind' }))
    const loosen = g.locator('[data-loosen] a').first()
    ok("빈 화면: 첫 칩 '특징 전체 · 1개 →'", one(await loosen.innerText().catch(() => '')) === '특징 전체 · 1개 →', one(await loosen.innerText().catch(() => '')))
    ok("고른 특징 칩은 0개여도 남음 ('kind:0')", (await chips(g)).includes('kind:0'), JSON.stringify(await chips(g)))
    await loosen.click()
    await g.waitForURL((u) => !new URL(u).searchParams.get('trait'), { timeout: 10000 }).catch(() => {})
    await g.waitForTimeout(400)
    ok("'특징 전체' 누름 → 오늘·내일 그대로 · 특징만 풀림 → 1개", params(g).when === 'soon' && !params(g).trait && JSON.stringify(await listed(g)) === JSON.stringify([JA]), g.url())

    // ── 4. 꾸민 ?trait= 는 무시 ──
    for (const bad of ['bogus', '<b>easy</b>', 'EASY', ' easy', '']) {
      await go(g, qs({ co: C4, trait: bad }))
      ok(`꾸민 trait='${bad}' → 무시 (7개 · 고른 칩 없음)`, (await listed(g)).length === 7 && (await g.locator('[data-trait-chip][aria-pressed="true"]').count()) === 0)
    }
    await go(g, `/?co=${C4}&trait=easy&trait=power`)
    ok('trait 두 번 → 무시 (7개)', (await listed(g)).length === 7)

    // ── 5. 분리: 다른 회사 공고 모음 · 전체 홈 대조 ──
    await go(g, qs({ co: C3 }))
    ok('?co=C3(공고 1개): 특징 칩 줄 없음 · C4 공고 없음', (await g.locator('[data-trait-row]').count()) === 0 && JSON.stringify(await listed(g)) === JSON.stringify([JX]), JSON.stringify(await listed(g)))
    await go(g, qs({ co: C3, trait: 'power' }))
    ok('?co=C3&trait=power: C4 힘쓰는 일 공고가 안 섞임 (0개)', (await listed(g)).length === 0, JSON.stringify(await listed(g)))
    await go(g, qs({ co: C3, trait: 'drive' }))
    ok('?co=C3&trait=drive: 그 회사 운전 공고 1개', JSON.stringify(await listed(g)) === JSON.stringify([JX]), JSON.stringify(await listed(g)))
    await go(g, '/')
    const allMine = await listed(g)
    if (allMine.length === 8) {
      ok('전체 홈(대조): 운전 칩 있음', (await chips(g)).some((t) => t.startsWith('drive:')), JSON.stringify(await chips(g)))
      await go(g, qs({ trait: 'drive' }))
      ok('전체 홈 운전 → 이 묶음 공고 중 남의 운전만', JSON.stringify(await listed(g)) === JSON.stringify([JX]), JSON.stringify(await listed(g)))
    } else ok(`전체 홈(대조): 목록 50개 밖이라 건너뜀 (보인 것 ${allMine.length})`, true)
    ok('360px: 옆으로 안 밀림 (전체 홈)', await noSide(g))
    await g.context().close()

    // ── 6. 회원(근무자)도 같음 · 움직임 줄이기 ──
    const r = await mk({ uid: W, reducedMotion: 'reduce' })
    await go(r, qs({ co: C4, trait: 'power' }))
    ok('근무자 로그인 + 힘쓰는 일: 3개', sorted(await listed(r)) === sorted([JA, JC, JD]), JSON.stringify(await listed(r)))
    ok('움직임 줄이기: 고른 칩 톡 없음', (await anim(r.locator('[data-trait-chip="power"]'))).startsWith('none'), await anim(r.locator('[data-trait-chip="power"]')))
    ok('움직임 줄이기: 카드 진한 칩도 톡 없음', (await anim(r.locator(`a[href^="/jobs/${JD}"] [data-trait-on]`))).startsWith('none'), await anim(r.locator(`a[href^="/jobs/${JD}"] [data-trait-on]`)))
    await r.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const c of [C3, C4]) { await rest(`audit_logs?company_id=eq.${c}`, 'DELETE').catch(() => {}); await rest(`companies?id=eq.${c}`, 'DELETE').catch(() => {}) }
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch640: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
