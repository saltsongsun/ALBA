// 묶음 662 (✏️ 정기 개선 2026-12-28 09:35 KST)
// 기능 · 근무자 휴대폰 — 홈 '공고 찾기'로 찾다가 공고를 열어 보고 '뒤로' 오면 찾던 글자·보던 공고가 그대로
//   · '뒤로'로 왔을 때만 되살림 (새로 들어오면 빈 칸 · 예전 기억 지움) · 다른 글자를 치면 그 글자로 · ✕로 지우면 기억도 지움
//   · 되살리면 보던 공고 카드로 바로 가고 테두리 한 번 (0.3초 · 움직임 줄이기면 반짝임 없음)
// 디자인 · 공고 출퇴근 탭 '할 일' 버튼 줄 — 좁은 휴대폰에서 가려진 버튼 수 '+n ›' (누르면 옆으로 밀림 · 끝까지 가면 사라짐)
//   · 다 들어가면 안 보임 · 나타날 때 0.2초 톡 · 움직임 줄이기면 톡 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch662.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const J = 'cccccccc-0000-4000-8000-000000000003', A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const CA = '99999999-0000-4000-8000-000000066201' // 찾기회사662 (공고 7개)
const CB = '99999999-0000-4000-8000-000000066202' // 적은회사662 (공고 2개 → 찾기 칸 없음)
const jid = (n) => `cccccccc-0000-4000-8000-0000000662${String(n).padStart(2, '0')}`
const TITLES = ['음향 보조662', '무대 설치662', '행사장 안내662', '주차 안내662', '케이터링 서빙662', '조명 보조662', '물품 정리662']
const PLACES = ['올림픽홀662', '야외무대662', '정문662', '주차장662', '연회장662', '대극장662', '창고662']
const MULTI = jid(7) // 여러 날 공고 (둘째 날 밤샘 · 셋째 날 낮 짧게)

;(async () => {
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const jobs = []
  await rest('companies', 'POST', { ...c1, id: CA, company_name: '찾기회사662', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: CB, company_name: '적은회사662', verified: true, seal_image: null, join_code: null, created_at: at })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300, conditions: [], event_name: null, day_times: null }
  const mkJob = async (id, cid, cname, title, place, extra = {}) => {
    const d = kday(3)
    await rest('jobs', 'POST', {
      ...jb, ...pay, id, company_id: cid, company: { company_name: cname, verified: true }, title, created_by: A,
      status: 'open', start_date: d, end_date: d, start_time: '10:00:00', end_time: '18:00:00', address: '서울특별시 중구 세종대로 110', location_name: place, ...extra,
    })
    jobs.push(id)
  }
  for (let n = 1; n <= 7; n++) {
    const extra = jid(n) === MULTI
      ? { start_date: kday(3), end_date: kday(5), day_times: { [kday(4)]: { start: '22:00', end: '06:00' }, [kday(5)]: { start: '13:00', end: '17:00' } } }
      : {}
    await mkJob(jid(n), CA, '찾기회사662', TITLES[n - 1], PLACES[n - 1], extra)
  }
  await mkJob(jid(11), CB, '적은회사662', '적은 공고1-662', '적은장소662')
  const IN = '[data-job-find-input]'
  const visCards = (p) => p.locator('[data-job-list] > *').evaluateAll((es) => es.filter((e) => e.style.display !== 'none').map((e) => e.getAttribute('href')))
  const inView = (p, href) => p.evaluate((h) => { const e = document.querySelector(`[data-job-list] > a[href="${h}"]`); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight }, href)
  const stored = (p) => p.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('job-find:')).map((k) => k + '=' + sessionStorage.getItem(k)).join(' | '))
  const openCard = async (p, href) => {
    await p.locator(`[data-job-list] > a[href="${href}"]`).click()
    await p.waitForURL(/\/jobs\//, { timeout: 15000 })
    await wait(600)
  }
  const back = async (p) => {
    await p.goBack()
    await p.waitForSelector(IN, { timeout: 15000 })
    await wait(900)
  }
  const errs = []
  const b = await chromium.launch()
  try {
    // ── 기능: 찾다가 공고 보고 뒤로 ──
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    const g = await ctx.newPage()
    g.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    const CO = `${D}/?co=${CA}`
    await g.goto(CO, { waitUntil: 'networkidle' })
    ok('1 처음 들어오면 찾는 칸 비어 있음', (await g.locator(IN).inputValue()) === '')
    await g.locator(IN).fill('음향')
    await wait(300)
    ok("1 '음향' → 공고 1개", (await visCards(g)).length === 1, String((await visCards(g)).length))
    const h1 = `/jobs/${jid(1)}`
    await openCard(g, h1)
    ok('1 공고 화면으로 감', g.url().includes(h1))
    await back(g)
    ok("2 뒤로 오면 찾던 글자 '음향' 그대로", (await g.locator(IN).inputValue()) === '음향', JSON.stringify(await g.locator(IN).inputValue()))
    const v2 = await visCards(g)
    ok('2 거른 공고도 그대로 (1개 · 그 공고)', v2.length === 1 && v2[0] === h1, v2.join(','))
    ok("2 '‘음향’ 공고 1개' 줄 보임", one(await g.locator('[data-job-find-count]').innerText().catch(() => '')).includes('공고 1개'))
    ok('2 보던 공고 카드 표시 (data-job-find-back)', (await g.locator(`[data-job-list] > a[href="${h1}"][data-job-find-back]`).count()) === 1)
    ok('2 보던 공고 카드가 화면 안에 보임', await inView(g, h1))
    ok('2 360px 옆으로 안 밀림', await noSide(g))
    if (SHOTS) await g.screenshot({ path: `${SHOTS}/1-back.png` })

    // 다른 글자로 바꾸고 다른 공고 → 뒤로 = 새 글자·새 공고
    await g.locator(IN).fill('주차')
    await wait(300)
    const h4 = `/jobs/${jid(4)}`
    ok("3 '주차' → 주차 안내 공고", (await visCards(g)).includes(h4), (await visCards(g)).join(','))
    await openCard(g, h4)
    await back(g)
    ok("3 뒤로 오면 바꾼 글자 '주차'", (await g.locator(IN).inputValue()) === '주차')
    ok('3 바꾼 뒤 누른 공고에 표시', (await g.locator(`[data-job-list] > a[href="${h4}"][data-job-find-back]`).count()) === 1)

    // ✕로 지우면 기억도 지움 → 공고 보고 뒤로 와도 빈 칸
    await g.locator('[data-job-find-clear]').click()
    await wait(300)
    ok('4 ✕ 누르면 기억도 지움', (await stored(g)) === '', await stored(g))
    const h2 = `/jobs/${jid(2)}`
    await openCard(g, h2)
    await back(g)
    ok('4 지운 뒤에는 뒤로 와도 빈 칸 · 공고 7개 다 보임', (await g.locator(IN).inputValue()) === '' && (await visCards(g)).length === 7, String((await visCards(g)).length))

    // 새로 들어오면(뒤로가 아님) 빈 칸 · 예전 기억 지움
    await g.locator(IN).fill('조명')
    await wait(300)
    ok("5 '조명' 친 동안은 기억함", (await stored(g)).includes('조명'))
    await g.goto(CO, { waitUntil: 'networkidle' })
    await wait(400)
    ok('5 새로 들어오면 빈 칸 (되살리지 않음)', (await g.locator(IN).inputValue()) === '')
    ok('5 새로 들어오면 예전 기억도 지움', (await stored(g)) === '', await stored(g))

    // 공고를 보고 주소로 다시 들어와도(뒤로가 아님) 되살리지 않음
    await g.locator(IN).fill('물품')
    await wait(300)
    const h7 = `/jobs/${jid(7)}`
    await openCard(g, h7)
    await g.goto(CO, { waitUntil: 'networkidle' })
    await wait(400)
    ok('6 뒤로가 아니라 다시 들어오면 빈 칸', (await g.locator(IN).inputValue()) === '')

    // 기억엔 찾는 글자·공고 주소만 (이름·번호 없음)
    await g.locator(IN).fill('무대')
    await wait(300)
    const s7 = await stored(g)
    ok('7 기억한 값은 글자·주소·시각뿐', /^job-find:\/\?co=[0-9a-f-]+=\{"q":"무대","at":\d+\}$/.test(s7), s7)

    // 움직임 줄이기: 되살리기는 그대로 · 반짝임 없음
    const rctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: 'reduce' })
    const r = await rctx.newPage()
    r.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    await r.goto(CO, { waitUntil: 'networkidle' })
    await r.locator(IN).fill('케이터링')
    await wait(300)
    const h5 = `/jobs/${jid(5)}`
    await openCard(r, h5)
    await r.goBack()
    await r.waitForSelector(`[data-job-list] > a[href="${h5}"][data-job-find-back]`, { timeout: 15000 }).catch(() => {})
    ok('8 움직임 줄이기: 뒤로 오면 글자 그대로', (await r.locator(IN).inputValue()) === '케이터링')
    const ra = await r.evaluate((h) => { const e = document.querySelector(`[data-job-list] > a[href="${h}"]`); e.setAttribute('data-ring-once', ''); return getComputedStyle(e).animationName }, h5)
    ok('8 움직임 줄이기: 반짝임 없음', ra === 'none', ra)
    ok('8 360px 옆으로 안 밀림', await noSide(r))
    await rctx.close()

    // ── 디자인: 출퇴근 탭 '+n ›' ──
    const actx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    await actx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }, { name: 'hw_company', value: C1, url: D }])
    const a = await actx.newPage()
    a.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    await a.goto(`${D}/admin/jobs/${J}?tab=att`, { waitUntil: 'networkidle' })
    const more = a.locator('[data-chip-row-more]')
    await more.waitFor({ timeout: 15000 }).catch(() => {})
    const st = await a.evaluate(() => {
      const w = document.querySelector('[data-chip-row-more-wrap]')
      const row = w?.firstElementChild
      if (!row) return null
      const edge = row.getBoundingClientRect().right - 44
      const hid = [...row.children].filter((c) => { const r = c.getBoundingClientRect(); return r.width > 0 && r.left + r.width / 2 > edge }).length
      return { sw: row.scrollWidth, cw: row.clientWidth, hid, n: Number(document.querySelector('[data-chip-row-more]')?.getAttribute('data-chip-row-more') ?? 0) }
    })
    ok("9 360px: 줄이 넘치면 '+n ›' 보임", !!st && st.sw > st.cw && (await more.isVisible()), JSON.stringify(st))
    ok('9 숫자 = 가려진 버튼 수', !!st && st.n === st.hid && st.n >= 1, JSON.stringify(st))
    ok("9 단추 글자 '+n ›'", one(await more.innerText().catch(() => '')) === `+${st?.n} ›`, one(await more.innerText().catch(() => '')))
    ok('9 이름표 (가려진 버튼 n개 더 보기)', (await more.getAttribute('aria-label')) === `가려진 버튼 ${st?.n}개 더 보기`)
    ok('9 나타날 때 0.2초 톡', (await anim(more)) === 'pop 0.2s', await anim(more))
    ok('9 360px 옆으로 안 밀림', await noSide(a))
    if (SHOTS) {
      await more.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await wait(300)
      await a.locator('[data-chip-row-more-wrap]').screenshot({ path: `${SHOTS}/2-more.png` })
    }
    const sl0 = await a.evaluate(() => document.querySelector('[data-chip-row-more-wrap]').firstElementChild.scrollLeft)
    await more.click()
    await wait(700)
    const sl1 = await a.evaluate(() => document.querySelector('[data-chip-row-more-wrap]').firstElementChild.scrollLeft)
    ok('10 누르면 줄이 옆으로 밀림', sl1 > sl0 + 50, `${sl0} → ${sl1}`)
    for (let i = 0; i < 6 && (await more.count()); i++) {
      await more.click().catch(() => {})
      await wait(700)
    }
    const end = await a.evaluate(() => { const r = document.querySelector('[data-chip-row-more-wrap]').firstElementChild; return r.scrollLeft + r.clientWidth >= r.scrollWidth - 4 })
    ok('10 끝까지 밀면 단추 사라짐', end && (await more.count()) === 0)
    if (SHOTS) await a.locator('[data-chip-row-more-wrap]').screenshot({ path: `${SHOTS}/3-end.png` })
    // 손으로 처음으로 되돌리면 다시 나옴
    await a.evaluate(() => { document.querySelector('[data-chip-row-more-wrap]').firstElementChild.scrollLeft = 0 })
    await wait(400)
    ok('10 다시 앞으로 오면 단추 다시 보임', (await more.count()) === 1)
    // 넓은 화면: 다 들어가면 안 보임 (넘치면 보임 — 둘이 맞아야 함)
    await a.setViewportSize({ width: 1280, height: 900 })
    await wait(600)
    const wide = await a.evaluate(() => { const r = document.querySelector('[data-chip-row-more-wrap]').firstElementChild; return { fits: r.scrollWidth <= r.clientWidth + 4, btn: !!document.querySelector('[data-chip-row-more]') } })
    ok('11 넓은 화면: 다 들어가면 단추 없음 (넘칠 때만)', wide.fits === !wide.btn, JSON.stringify(wide))
    await actx.close()
    // 움직임 줄이기: 톡 없음
    const mctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: 'reduce' })
    await mctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }, { name: 'hw_company', value: C1, url: D }])
    const m = await mctx.newPage()
    await m.goto(`${D}/admin/jobs/${J}?tab=att`, { waitUntil: 'networkidle' })
    const mm = m.locator('[data-chip-row-more]')
    await mm.waitFor({ timeout: 15000 }).catch(() => {})
    ok('12 움직임 줄이기: 단추는 보이고 톡 없음', (await mm.isVisible()) && (await anim(mm)).startsWith('none'), await anim(mm))
    await mctx.close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const c of [CA, CB]) { await rest(`audit_logs?company_id=eq.${c}`, 'DELETE').catch(() => {}); await rest(`companies?id=eq.${c}`, 'DELETE').catch(() => {}) }
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
