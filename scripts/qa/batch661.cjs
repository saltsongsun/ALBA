// 묶음 661 (✏️ 정기 개선 2026-12-28 08:35 KST)
// 기능 · 근무자 휴대폰 — 홈(회사 공고 모음 포함) '공고 찾기' 칸
//   · 공고가 6개 이상일 때만 보임 · 화면에 있는 카드를 글자(행사·장소·회사)·초성으로 바로 줄임 (서버에서 새로 읽지 않음)
//   · '‘음향’ 공고 n개' (0.2초 톡) · 없으면 '‘X’에 맞는 공고가 없어요 · 지우기' · Esc/✕ 지우기 · 엔터 = 자판 닫고 첫 공고로
//   · 분리: 회사 공고 모음(?co=)은 그 회사 공고만 거름 (다른 회사 공고가 끼어들지 않음)
// 디자인 · 날짜별 시간 줄 — 밤샘 근무는 '22:00 ~' · '다음날 06:00' 두 덩어리 (각각 안 꺾임) + '다음날' 작은 남색 글자
// node scripts/qa/batch661.cjs <default 앱> <default 가짜> <shots>
// (로그인 없이 손님 화면만 씀 — 도구 줄에 비밀 값 없음)
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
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

const CA = '99999999-0000-4000-8000-000000066101' // 찾기회사661 (공고 7개)
const CB = '99999999-0000-4000-8000-000000066102' // 적은회사661 (공고 2개 → 찾기 칸 없음)
const jid = (n) => `cccccccc-0000-4000-8000-0000000661${String(n).padStart(2, '0')}`
const TITLES = ['음향 보조661', '무대 설치661', '행사장 안내661', '주차 안내661', '케이터링 서빙661', '조명 보조661', '물품 정리661']
const PLACES = ['올림픽홀661', '야외무대661', '정문661', '주차장661', '연회장661', '대극장661', '창고661']
const MULTI = jid(7) // 여러 날 공고 (둘째 날 밤샘 · 셋째 날 낮 짧게)

;(async () => {
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const jobs = []
  await rest('companies', 'POST', { ...c1, id: CA, company_name: '찾기회사661', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: CB, company_name: '적은회사661', verified: true, seal_image: null, join_code: null, created_at: at })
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
    await mkJob(jid(n), CA, '찾기회사661', TITLES[n - 1], PLACES[n - 1], extra)
  }
  await mkJob(jid(11), CB, '적은회사661', '적은 공고1-661', '적은장소661')
  await mkJob(jid(12), CB, '적은회사661', '적은 공고2-661', '적은장소661')

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const go = async (p, path) => { await p.goto(`${D}${path}`, { waitUntil: 'networkidle' }).catch(() => {}); await p.locator('main').waitFor({ timeout: 15000 }).catch(() => {}) }
  // 지금 보이는 카드의 공고 id
  const vis = (p) => p.evaluate(() => [...document.querySelectorAll('[data-job-list] > *')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => (e.getAttribute('href') ?? e.querySelector('a[href^="/jobs/"]')?.getAttribute('href') ?? '').split('/')[2]?.split(/[?#]/)[0]))
  const input = (p) => p.locator('[data-job-find-input]')
  const type = async (p, s) => { await input(p).fill(s); await wait(120) }
  const sorted = (a) => JSON.stringify([...a].sort())
  const ALL = [1, 2, 3, 4, 5, 6, 7].map(jid)

  try {
    // ── 1. 회사 공고 모음 (?co=CA · 7개): 찾기 칸 보임 ──
    const g = await mk()
    await go(g, `/?co=${CA}`)
    await g.locator('[data-job-find]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('1 찾기 칸 보임 (공고 7개)', await g.locator('[data-job-find]').isVisible().catch(() => false))
    ok("1 안내 글 (회사 공고 모음이라 '회사' 없음) '공고 찾기 · 행사·장소 이름'", (await input(g).getAttribute('placeholder')) === '공고 찾기 · 행사·장소 이름', await input(g).getAttribute('placeholder'))
    ok('1 처음엔 7개 다 보임', sorted(await vis(g)) === sorted(ALL), JSON.stringify(await vis(g)))
    ok('1 처음엔 수 줄·없음 줄 없음', (await g.locator('[data-job-find-count], [data-job-find-none]').count()) === 0)
    ok('1 찾기 칸이 목록 위 (카드보다 먼저)', await g.evaluate(() => { const f = document.querySelector('[data-job-find]'); const l = document.querySelector('[data-job-list]'); return !!f && !!l && !!(f.compareDocumentPosition(l) & Node.DOCUMENT_POSITION_FOLLOWING) }))
    ok('1 360px 옆으로 안 밀림', await noSide(g))
    if (SHOTS) await g.locator('[data-job-find]').screenshot({ path: `${SHOTS}/1-box.png` }).catch(() => {})

    // ── 2. 행사 이름 '음향' → 1개 · 수 줄 톡 ──
    await type(g, '음향')
    ok("2 '음향' → 음향 보조만", sorted(await vis(g)) === sorted([jid(1)]), JSON.stringify(await vis(g)))
    const cnt = g.locator('[data-job-find-count]')
    ok("2 수 줄 '‘음향’ 공고 1개'", one(await cnt.textContent().catch(() => '')) === '‘음향’ 공고 1개', one(await cnt.textContent().catch(() => '')))
    ok('2 수 줄 data = 1', (await cnt.getAttribute('data-job-find-count').catch(() => '')) === '1')
    ok('2 수 줄 톡 0.2초', /^pop 0\.2s/.test(await anim(cnt)), await anim(cnt))
    ok('2 ✕ 버튼 보임 + 톡 0.2초', (await g.locator('[data-job-find-clear]').isVisible()) && /^pop 0\.2s/.test(await anim(g.locator('[data-job-find-clear]'))))
    if (SHOTS) { await g.evaluate(() => { document.querySelector('#jobs')?.scrollIntoView({ block: 'start' }); scrollBy(0, -90) }); await wait(300); await g.screenshot({ path: `${SHOTS}/2-hit.png` }).catch(() => {}) }

    // ── 3. 띄어쓰기·장소·회사·초성 ──
    await type(g, '음 향')
    ok("3 '음 향'(띄어쓰기) → 같은 1개", sorted(await vis(g)) === sorted([jid(1)]))
    await type(g, '창고661')
    ok("3 장소 '창고661' → 물품 정리", sorted(await vis(g)) === sorted([MULTI]), JSON.stringify(await vis(g)))
    await type(g, '661')
    ok("3 '661' → 7개 다 · 수 줄 7", sorted(await vis(g)) === sorted(ALL) && (await g.locator('[data-job-find-count]').getAttribute('data-job-find-count').catch(() => '')) === '7', JSON.stringify(await vis(g)))
    await type(g, 'ㅋㅇㅌㄹ')
    ok("3 초성 'ㅋㅇㅌㄹ' → 케이터링", sorted(await vis(g)) === sorted([jid(5)]), JSON.stringify(await vis(g)))
    await type(g, '안내661')
    ok("3 '안내661' → 행사장 안내 · 주차 안내", sorted(await vis(g)) === sorted([jid(3), jid(4)]), JSON.stringify(await vis(g)))

    // ── 4. 없음 → 안내 줄 · 지우기 ──
    await type(g, 'zz없음661')
    ok('4 없음: 카드 0개', (await vis(g)).length === 0)
    const none = g.locator('[data-job-find-none]')
    ok("4 '‘zz없음661’에 맞는 공고가 없어요 지우기'", one(await none.textContent().catch(() => '')) === '‘zz없음661’에 맞는 공고가 없어요지우기', one(await none.textContent().catch(() => '')))
    ok('4 없음 줄 내려옴 0.2초', /^slide-down 0\.2s/.test(await anim(none)), await anim(none))
    ok('4 수 줄은 없음', (await g.locator('[data-job-find-count]').count()) === 0)
    ok('4 360px 옆으로 안 밀림 (없음 줄)', await noSide(g))
    if (SHOTS) await g.locator('[data-job-find]').screenshot({ path: `${SHOTS}/4-none.png` }).catch(() => {})
    await g.locator('[data-job-find-reset]').click()
    await wait(150)
    ok("4 '지우기' → 글자 비움 · 7개 다", (await input(g).inputValue()) === '' && sorted(await vis(g)) === sorted(ALL))
    ok("4 '지우기' 뒤 찾기 칸에 커서", await g.evaluate(() => document.activeElement?.hasAttribute('data-job-find-input')))

    // ── 5. Esc · ✕ ──
    await type(g, '무대')
    await input(g).press('Escape')
    await wait(150)
    ok('5 Esc → 글자 비움 · 7개 다', (await input(g).inputValue()) === '' && sorted(await vis(g)) === sorted(ALL))
    await type(g, '조명')
    await g.locator('[data-job-find-clear]').click()
    await wait(150)
    ok('5 ✕ → 글자 비움 · 7개 다 · ✕ 사라짐', (await input(g).inputValue()) === '' && sorted(await vis(g)) === sorted(ALL) && (await g.locator('[data-job-find-clear]').count()) === 0)

    // ── 6. 엔터 → 자판 닫힘(커서 빠짐) · 첫 공고가 화면 안 ──
    await type(g, '물품')
    await input(g).press('Enter')
    await wait(700)
    ok('6 엔터 → 찾기 칸 커서 빠짐', await g.evaluate(() => !document.activeElement?.hasAttribute('data-job-find-input')))
    const inView = await g.evaluate((id) => { const e = document.querySelector(`[data-job-list] > a[href^="/jobs/${id}"], [data-job-list] > * a[href^="/jobs/${id}"]`); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight }, MULTI)
    ok('6 엔터 → 맞는 첫 공고가 화면 안', inView)
    ok('6 페이지 주소는 그대로 (서버로 안 감)', new URL(g.url()).search === `?co=${CA}`, g.url())
    await type(g, '')

    // ── 6b. 전체 홈(/): 회사 이름으로 찾기 (카드에 회사 이름이 보임) · 안내 글에 '회사' ──
    await go(g, '/')
    await g.locator('[data-job-find]').waitFor({ timeout: 15000 }).catch(() => {})
    ok("6b 전체 홈 안내 글 '공고 찾기 · 행사·장소·회사 이름'", (await input(g).getAttribute('placeholder').catch(() => '')) === '공고 찾기 · 행사·장소·회사 이름')
    await type(g, '적은회사661')
    ok("6b 회사 이름 '적은회사661' → 그 회사 공고 2개만", sorted(await vis(g)) === sorted([jid(11), jid(12)]), JSON.stringify(await vis(g)))
    await type(g, '찾기회사661')
    ok("6b 회사 이름 '찾기회사661' → 7개", sorted(await vis(g)) === sorted(ALL), JSON.stringify(await vis(g)))
    ok('6b 360px 옆으로 안 밀림', await noSide(g))
    await type(g, '')

    // ── 7. 공고 2개 회사 → 찾기 칸 없음 ──
    await go(g, `/?co=${CB}`)
    ok('7 공고 2개 회사: 찾기 칸 없음', (await g.locator('[data-job-find]').count()) === 0)

    // ── 8. 움직임 줄이기: 톡·내려옴 없음 ──
    const r = await mk({ reducedMotion: 'reduce' })
    await go(r, `/?co=${CA}`)
    await r.locator('[data-job-find-input]').fill('음향')
    await wait(150)
    ok('8 움직임 줄이기: 수 줄 움직임 없음', /^none/.test(await anim(r.locator('[data-job-find-count]'))), await anim(r.locator('[data-job-find-count]')))
    await r.locator('[data-job-find-input]').fill('zz없음661')
    await wait(150)
    ok('8 움직임 줄이기: 없음 줄 움직임 없음', /^none/.test(await anim(r.locator('[data-job-find-none]'))), await anim(r.locator('[data-job-find-none]')))

    // ── 9. 밤샘 날짜 줄 (공고 화면 · 손님) ──
    await go(g, `/jobs/${MULTI}`)
    const over = g.locator(`[data-day-time="${kday(4)}"]`).first()
    await over.waitFor({ timeout: 15000 }).catch(() => {})
    const overTxt = one(await over.innerText().catch(() => ''))
    ok("9 밤샘 줄 글자 그대로 '22:00 ~ 다음날 06:00'", overTxt.includes('22:00 ~ 다음날 06:00'), overTxt)
    const parts = await over.evaluate((e) => {
      const box = e.querySelector('[data-day-time-over]')
      if (!box) return null
      const kids = [...box.children].map((c) => `${getComputedStyle(c).whiteSpace}|${c.textContent.replace(/\s+/g, ' ').trim()}`)
      const tag = box.querySelector('.text-indigo-600')
      return { kids, tag: tag?.textContent ?? '' }
    }).catch(() => null)
    ok("9 밤샘 줄 두 덩어리 ('22:00 ~' · '다음날 06:00') 모두 안 꺾임", !!parts && JSON.stringify(parts.kids) === JSON.stringify(['nowrap|22:00 ~', 'nowrap|다음날 06:00']), JSON.stringify(parts))
    ok("9 '다음날' 남색 작은 글자", parts?.tag === '다음날')
    const day5 = g.locator(`[data-day-time="${kday(5)}"]`).first()
    ok("9 밤샘 아닌 줄은 예전 그대로 '13:00 ~ 17:00' (덩어리 없음)", one(await day5.innerText().catch(() => '')).includes('13:00 ~ 17:00') && (await day5.locator('[data-day-time-over]').count()) === 0, one(await day5.innerText().catch(() => '')))
    ok('9 360px 옆으로 안 밀림 (공고 화면)', await noSide(g))
    if (SHOTS) await over.evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {})
    if (SHOTS) await over.locator('xpath=ancestor::*[3]').screenshot({ path: `${SHOTS}/9-over.png` }).catch(() => {})
    // 좁은 320px에서도 '다음날'과 끝 시각이 떨어지지 않음
    await g.setViewportSize({ width: 320, height: 740 })
    await wait(200)
    const split = await over.evaluate((e) => {
      const tail = e.querySelector('[data-day-time-over] > span:last-child')
      if (!tail) return 'none'
      const rs = [...tail.getClientRects()]
      return rs.length
    }).catch(() => 'err')
    ok("9 320px: '다음날 06:00'은 한 줄 (끊기지 않음)", split === 1, String(split))
    ok('9 320px 옆으로 안 밀림', await noSide(g))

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
