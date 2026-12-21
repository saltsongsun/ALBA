// 묶음 610 (정기 개선 2026-12-21 01:35 KST)
// 기능 · 근무자 홈 공고 목록 정렬 '날짜순 · 💰 일당순' (?sort=pay) — 하루 금액(카드의 '하루 약 ○○원' · 일급)이 큰 순
//   - 같은 금액이면 날짜순 그대로 · '하루 약'을 숨긴 시급 공고는 뒤로 ('금액 모름 n개는 뒤에') · 오늘 끝난 공고는 맨 아래 그대로
//   - 거르기 칩·모두 풀기·조건 풀기를 눌러도 일당순 유지 · 날짜순을 누르면 예전 순서 · 꾸민 ?sort= 값은 무시
//   - 지원할 공고 3개 이상 · 금액 2가지 이상일 때만 버튼이 보임 (일당순을 켰으면 끌 수 있게 늘 보임)
// 디자인 · 손잡이(진한 칸)가 누른 쪽으로 0.2초 미끄러짐 · 카드 '하루 약'이 연한 칸으로 톡 0.25초 · 목록이 새 순서로 차례차례 올라옴
//   - 360px: 제목 줄 한 줄 (제목 글자 그대로) · 옆으로 안 밀림 · 움직임 줄이기면 모두 바로
// 회사별 자료 분리 점검 45: 회사 공고 모음(?co=)을 일당순으로 봐도 그 회사 공고만 (다른 회사의 더 비싼 공고가 안 끼어듦)
//   대조: 전체 홈 일당순에서는 그 공고가 맨 위쪽에 보임
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch610.cjs <default 앱> <default 가짜> <shots>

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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6100000 + n).toString(16).padStart(12, '0')}`
const C4 = id('99999999', 4), C3 = id('99999999', 3)
const [JE, JD, JA, JB, JC, JF, JT, JX] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('cccccccc', n))
const MINE = [JE, JD, JA, JB, JC, JF, JT]
const DATE_ORDER = [JE, JD, JA, JB, JC, JF] // 넣은 순서 = 날짜순 (가짜 DB는 정렬을 무시하므로 날짜순으로 넣음)
const PAY_ORDER = [JC, JB, JF, JA, JE, JD] // 앱의 '하루 약' 계산 그대로: 일급 15만 · 시급 1.5만 112,500 ×2 (같으면 날짜순) · 시급 10,320+식대 2만 97,400 · 시급 1.2만(9시간) 96,000 · 숨김
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)

;(async () => {
  // 날짜가 바뀌는 순간은 피함 (오늘 끝난 공고 · '오늘·내일' 거르기)
  for (;;) { const m = kmin(); if (m >= 3 && m <= 1436) break; await wait(20e3) }
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const jobs = []

  // ── 준비: 일당 회사 C4 (모집 6개 + 오늘 끝난 1개) · 다른 회사 C3 (일급 90만 1개) ──
  await rest('companies', 'POST', { ...c1, id: C4, company_name: '일당회사610', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의일당610', verified: true, seal_image: null, join_code: null, created_at: at })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, daily_wage: 0, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, allowance_label: null, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300, address: null }
  const SPEC = {
    [JE]: { title: '시급12000 내일610', d: kday(1), t: ['09:00:00', '18:00:00'], hourly_wage: 12000 },
    [JD]: { title: '하루약숨김610', d: kday(2), hourly_wage: 20000, hidden_fields: ['estimate'] },
    [JA]: { title: '수당있음610', d: kday(3), allowance: 20000, allowance_label: '식대' },
    [JB]: { title: '시급15000 앞610', d: kday(4), hourly_wage: 15000 },
    [JC]: { title: '일급15만610', d: kday(5), pay_type: 'daily', hourly_wage: 0, daily_wage: 150000 },
    [JF]: { title: '시급15000 뒤610', d: kday(6), hourly_wage: 15000 },
    [JT]: { title: '오늘끝남610', d: kday(0), t: ['00:00:00', '00:01:00'], pay_type: 'daily', hourly_wage: 0, daily_wage: 999000 },
    [JX]: { title: '남의일급90만610', d: kday(2), pay_type: 'daily', hourly_wage: 0, daily_wage: 900000 },
  }
  for (const jid of [...MINE, JX]) {
    const { title, d, t = ['10:00:00', '18:00:00'], ...rest_ } = SPEC[jid]
    const co = jid === JX ? C3 : C4
    await rest('jobs', 'POST', {
      ...jb, ...pay, ...rest_, id: jid, company_id: co, company: { company_name: co === C3 ? '남의일당610' : '일당회사610', verified: true }, title, created_by: A,
      status: 'open', start_date: d, end_date: d, start_time: t[0], end_time: t[1], location_name: `${title} 행사장`,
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
  // 위쪽(모집 중) 목록 순서 — 오늘 끝난 공고 칸은 뺌 (이 묶음 것만)
  const listed = (p) => p.evaluate((ids) => [...document.querySelectorAll('a[href^="/jobs/"]')].filter((a) => !a.closest('[data-done-today]')).map((a) => a.getAttribute('href').split('/')[2].split(/[?#]/)[0]).filter((x, i, arr) => ids.includes(x) && arr.indexOf(x) === i), [...MINE, JX])
  const doneIds = (p) => p.evaluate((ids) => [...document.querySelectorAll('[data-done-today] a[href^="/jobs/"]')].map((a) => a.getAttribute('href').split('/')[2].split(/[?#]/)[0]).filter((x) => ids.includes(x)), [...MINE, JX])
  const params = (p) => new URL(p.url()).searchParams
  const anim = (loc) => loc.evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  const S = (o) => JSON.stringify(o)
  const short = (arr) => S(arr.map((x) => SPEC[x]?.title ?? x))

  try {
    // ── 1. 회사 공고 모음 (?co=C4): 날짜순이 기본 ──
    const g = await mk()
    await go(g, qs({ co: C4 }))
    const sortBox = g.locator('[data-job-sort]')
    await sortBox.waitFor({ timeout: 15000 }).catch(() => {})
    ok("정렬 버튼 보임 · 기본 '날짜순' (data-job-sort=date)", (await sortBox.getAttribute('data-job-sort').catch(() => '')) === 'date')
    ok("버튼 글자: '날짜순' · '💰 일당순'", one(await sortBox.innerText().catch(() => '')) === '날짜순 💰 일당순', one(await sortBox.innerText().catch(() => '')))
    ok("'날짜순' aria-pressed=true · '일당순' false", (await g.locator('[data-sort-opt="date"]').getAttribute('aria-pressed')) === 'true' && (await g.locator('[data-sort-opt="pay"]').getAttribute('aria-pressed')) === 'false')
    ok('목록: 날짜순 그대로 (예전과 같음)', S(await listed(g)) === S(DATE_ORDER), short(await listed(g)))
    ok('오늘 끝난 공고는 아래 칸', S(await doneIds(g)) === S([JT]), S(await doneIds(g)))
    ok("제목 글자 그대로: '모집 중인 알바 6'", one(await g.locator('h2#jobs').innerText()) === '모집 중인 알바 6', one(await g.locator('h2#jobs').innerText()))
    const head = await g.locator('h2#jobs').boundingBox()
    const sb = await sortBox.boundingBox()
    const chipRow = await g.locator('[data-chip-row]').boundingBox()
    ok('360px: 제목 한 줄 (높이 34px 이하) · 버튼이 화면 안 오른쪽', !!head && head.height <= 34 && !!sb && sb.x + sb.width <= 361 - 12 && sb.x > 180, S({ head, sb }))
    ok('360px: 버튼이 제목과 같은 줄 · 아래 칩 줄과 안 겹침', !!head && !!sb && !!chipRow && sb.y >= head.y - 1 && sb.y + sb.height <= head.y + head.height + 1 && chipRow.y >= sb.y + sb.height, S({ head, sb, chipRow }))
    ok('제목 바로 뒤 목록 구조 그대로 (#jobs ~ .stagger 카드 6개)', (await g.locator('#jobs ~ .stagger a.card-link').count()) === 6, String(await g.locator('#jobs ~ .stagger a.card-link').count()))
    ok('360px: 옆으로 안 밀림', await noSide(g))
    ok("날짜순: '하루 약' 연한 칸 없음 · 안내 줄 없음", (await g.locator('[data-card-day-first]').count()) === 0 && (await g.locator('[data-sort-note]').count()) === 0)
    if (SHOTS) await g.screenshot({ path: `${SHOTS}/610-date.png` }).catch(() => {})

    // ── 2. '💰 일당순' 누름 ──
    await g.locator('[data-sort-opt="pay"]').click()
    ok('누르자마자 손잡이가 일당순 쪽 (aria-pressed 먼저 바뀜)', (await g.locator('[data-sort-opt="pay"]').getAttribute('aria-pressed')) === 'true')
    await g.waitForURL(/sort=pay/, { timeout: 10000 }).catch(() => {})
    await g.locator('[data-job-sort="pay"]').waitFor({ timeout: 10000 }).catch(() => {})
    ok('주소에 sort=pay · co 그대로', params(g).get('sort') === 'pay' && params(g).get('co') === C4, g.url())
    ok('목록: 하루 금액이 큰 순 (같으면 날짜순 · 숨김은 뒤)', S(await listed(g)) === S(PAY_ORDER), short(await listed(g)))
    ok('오늘 끝난 공고(일급 99.9만)는 그대로 아래 칸 (위로 안 올라옴)', S(await doneIds(g)) === S([JT]) && !(await listed(g)).includes(JT))
    const note = g.locator('[data-sort-note]')
    ok("안내 줄 '하루 금액이 큰 순서예요 · 금액 모름 1개는 뒤에'", one(await note.innerText().catch(() => '')) === '하루 금액이 큰 순서예요 · 금액 모름 1개는 뒤에', one(await note.innerText().catch(() => '')))
    // 공고가 50개 넘을 때 문구('불러온 공고 중 …' + 금액 모름 두 자리)도 360px 한 줄인지 — 같은 줄에 그 글자를 넣어 재 봄
    const worst = await note.evaluate((e) => { const c = e.cloneNode(true); c.innerHTML = '불러온 공고 중 금액이 큰 순이에요 · 금액 모름 <b class="tabular-nums">48</b>개는 뒤에'; e.after(c); const r = { h: c.getBoundingClientRect().height, sw: c.scrollWidth, cw: c.clientWidth }; c.remove(); return r })
    ok('360px: 안내 줄 한 줄 (가장 긴 문구도 안 잘리고 안 넘침)', worst.h <= 20 && worst.sw <= worst.cw && (await note.boundingBox()).height <= 20, S(worst))
    const days = await g.locator('[data-card-day-first]').evaluateAll((es) => es.map((e) => Number((e.textContent ?? '').replace(/[^0-9]/g, ''))))
    ok("'하루 약' 연한 칸 4개 (시급 공고 · 숨김 공고 없음) · 큰 순", days.length === 4 && days.every((v, i) => i === 0 || days[i - 1] >= v) && days[0] > 0, S(days))
    const pill = g.locator('[data-card-day-first]').first()
    const pc = await pill.evaluate((e) => { const s = getComputedStyle(e); return { an: s.animationName, ad: s.animationDuration, bg: s.backgroundColor } })
    ok("'하루 약' 칸 톡 0.25초 (pop) · 연한 배경", pc.an === 'pop' && pc.ad === '0.25s' && pc.bg !== 'rgba(0, 0, 0, 0)', S(pc))
    await g.waitForTimeout(350)
    const thumb = g.locator('[data-job-sort-thumb]')
    const tb = await thumb.boundingBox(), pb = await g.locator('[data-sort-opt="pay"]').boundingBox()
    ok('손잡이가 일당순 칸 위로 옮겨 감', !!tb && !!pb && Math.abs(tb.x + tb.width / 2 - (pb.x + pb.width / 2)) <= 3, S({ tb, pb }))
    const tc = await thumb.evaluate((e) => { const s = getComputedStyle(e); return { td: s.transitionDuration, tp: s.transitionProperty } })
    ok('손잡이 움직임 0.2초', tc.td.split(',').some((t) => parseFloat(t) === 0.2) && /translate|transform/.test(tc.tp), S(tc))
    ok('카드 목록이 새로 올라옴 (rise)', (await anim(g.locator('.stagger > *').first())) === 'rise', await anim(g.locator('.stagger > *').first()))
    ok('360px: 옆으로 안 밀림 (일당순)', await noSide(g))
    if (SHOTS) await g.screenshot({ path: `${SHOTS}/610-pay.png` }).catch(() => {})

    // ── 3. 다른 거르기와 함께 — 일당순 유지 ──
    const soonHref = await g.locator('[data-chip-row] a', { hasText: '오늘·내일' }).getAttribute('href')
    ok("'오늘·내일' 칩 링크에 sort=pay", new URL(soonHref, D).searchParams.get('sort') === 'pay', soonHref)
    await go(g, qs({ co: C4, sort: 'pay', when: 'week', avail: '1' }))
    const clearHref = await g.locator('[data-filter-clear]').getAttribute('href').catch(() => '')
    const cq = new URL(clearHref || '/', D).searchParams
    ok("'모두 풀기'는 거르기만 풂 (when·avail 없음 · sort=pay 그대로)", !!clearHref && cq.get('sort') === 'pay' && !cq.get('when') && !cq.get('avail'), clearHref)
    await go(g, qs({ co: C4, sort: 'pay', area: '부산' }))
    const loosenHref = await g.locator('[data-loosen] a').first().getAttribute('href').catch(() => '')
    ok("빈 화면 '지역 전체' 링크에도 sort=pay", !!loosenHref && new URL(loosenHref, D).searchParams.get('sort') === 'pay' && !new URL(loosenHref, D).searchParams.get('area'), loosenHref)
    await go(g, qs({ co: C4, when: 'soon' }))
    ok('지원할 공고 1개(오늘·내일)면 정렬 버튼 없음', (await g.locator('[data-job-sort]').count()) === 0, S(await listed(g)))

    // ── 4. '날짜순' 누름 → 예전 순서 ──
    await go(g, qs({ co: C4, sort: 'pay' }))
    await g.locator('[data-sort-opt="date"]').click()
    await g.waitForURL((u) => !new URL(u).searchParams.get('sort'), { timeout: 10000 }).catch(() => {})
    await g.locator('[data-job-sort="date"]').waitFor({ timeout: 10000 }).catch(() => {})
    ok("'날짜순' 누름: sort 없음 · co 그대로 · 날짜순", !params(g).get('sort') && params(g).get('co') === C4 && S(await listed(g)) === S(DATE_ORDER), g.url() + ' ' + short(await listed(g)))
    ok("'하루 약' 연한 칸·안내 줄 사라짐", (await g.locator('[data-card-day-first]').count()) === 0 && (await g.locator('[data-sort-note]').count()) === 0)

    // ── 5. 꾸민 ?sort= 값은 무시 (날짜순) ──
    for (const bad of ['price', 'PAY', '<b>pay</b>', 'pay ', '']) {
      await go(g, qs({ co: C4, sort: bad }))
      ok(`?sort=${S(bad)} → 날짜순 그대로`, S(await listed(g)) === S(DATE_ORDER) && (await g.locator('[data-job-sort]').getAttribute('data-job-sort').catch(() => '')) === 'date', short(await listed(g)))
    }
    await go(g, `/?co=${C4}&sort=pay&sort=x`)
    ok('?sort=pay&sort=x (두 번) → 날짜순', S(await listed(g)) === S(DATE_ORDER), short(await listed(g)))

    // ── 6. 회사별 자료 분리 점검 45 ──
    await go(g, qs({ co: C4, sort: 'pay' }))
    ok('?co=C4 일당순: 다른 회사 일급 90만 공고 안 끼어듦', !(await listed(g)).includes(JX) && S(await listed(g)) === S(PAY_ORDER), short(await listed(g)))
    await go(g, qs({ co: C3 }))
    ok('?co=C3 (공고 1개): 정렬 버튼 없음 · C4 공고 없음', (await g.locator('[data-job-sort]').count()) === 0 && S(await listed(g)) === S([JX]), short(await listed(g)))
    await go(g, qs({ co: C3, sort: 'pay' }))
    ok('?co=C3&sort=pay: 끌 수 있게 버튼은 보임 · C3 공고만', (await g.locator('[data-job-sort="pay"]').count()) === 1 && S(await listed(g)) === S([JX]), short(await listed(g)))
    // 대조: 전체 홈 일당순에서는 그 공고가 C4 공고들보다 위
    await go(g, qs({ sort: 'pay' }))
    const all = await listed(g)
    ok('대조: 전체 홈 일당순 — 남의 일급 90만이 C4 공고들보다 위', all.includes(JX) && all.indexOf(JX) < Math.min(...PAY_ORDER.map((x) => (all.includes(x) ? all.indexOf(x) : 1e9))), short(all))
    ok('대조: 전체 홈 일당순 — C4끼리 순서는 같음', S(all.filter((x) => x !== JX)) === S(PAY_ORDER), short(all))
    await g.context().close()

    // ── 7. 근무자 로그인 · 움직임 줄이기 ──
    const r = await mk({ uid: W, reducedMotion: 'reduce' })
    await go(r, qs({ co: C4, sort: 'pay' }))
    ok('근무자 로그인 + 일당순: 같은 순서', S(await listed(r)) === S(PAY_ORDER), short(await listed(r)))
    const rp = await r.locator('[data-card-day-first]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    ok("움직임 줄이기: '하루 약' 칸 톡 없음", rp === 'none', rp)
    const rt = await r.locator('[data-job-sort-thumb]').evaluate((e) => { const s = getComputedStyle(e); return { td: s.transitionDuration, tp: s.transitionProperty } })
    ok('움직임 줄이기: 손잡이 바로 (움직임 없음)', rt.tp === 'none' || rt.td.split(',').every((t) => parseFloat(t) < 0.01), S(rt))
    ok('360px: 옆으로 안 밀림 (근무자)', await noSide(r))
    await r.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const c of [C3, C4]) { await rest(`audit_logs?company_id=eq.${c}`, 'DELETE').catch(() => {}); await rest(`companies?id=eq.${c}`, 'DELETE').catch(() => {}) }
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch610: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
