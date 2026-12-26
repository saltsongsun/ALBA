// 묶음 465 (정기 개선 2026-12-02 13:36 KST)
// 기능 · 관리자 현장 운영 (새 공고 쓰기 · 문의 줄이기): 새 공고 등록에서 집결 장소 · 복장 · 준비물에도 '최근' 칩
//   — 이 회사 지난 공고에 쓴 값 (최근 것부터 · 겹치는 값은 한 번 · 2개씩) · 누르면 칸에 들어감 (시간만 고치면 됨)
//   · 다른 회사 공고 값은 안 나옴 · 지난 값이 없으면 줄 없음 · 공고 수정 화면엔 없음 (기존 '최근' 칩과 같음)
// 디자인 · 공고 목록: 확정된 사람이 있는 진행·예정 공고인데 집결 장소가 비어 있으면 '집결 없음' 배지 (0.25초 톡)
//   · 집결이 있으면 · 확정이 없으면 · 지난 공고 탭이면 없음
// 인터랙션 · '최근' 칩을 고르면 ✓가 0.2초 톡 (글자는 예전처럼 '✓ 값' · 움직임 줄이기면 없음) · 360px
// node scripts/qa/batch465.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000046502'
const jid = (n) => `cccccccc-0000-4000-8000-00000004650${n}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString()

;(async () => {
  // 오늘 공고를 하루 종일(00:00~23:59)로 — 저녁(18:00 뒤)에 돌려도 '근무가 다 끝났으면 없음'에 걸리지 않게 (시각과 상관없이 같은 결과)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_time: '00:00:00', end_time: '23:59:00' })
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j1
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째465', seal_image: null })
  const past = (id, title, extra, h, co = C1) => rest('jobs', 'POST', { ...base, id, company_id: co, title, start_date: day(-10), end_date: day(-10), status: 'done', created_at: ago(h), applications: [], ...extra })
  // 이 회사 지난 공고 둘 (최근 것: 정문 · 예전 것: 촉석문) · 복장은 둘 다 같음 · 준비물은 예전 것만
  await past(jid(1), '예전 공고465', { meeting_point: '08:40 촉석문 앞 운영본부 천막', dress_code: '검정 바지 · 운동화', supplies: '신분증' }, 300)
  await past(jid(2), '최근 공고465', { meeting_point: '09:00 정문 앞', dress_code: '검정 바지 · 운동화', supplies: null }, 30)
  // 다른 회사 공고 (가장 최근) — 이 회사 칩에 안 나와야 함
  await past(jid(3), '다른 회사465', { meeting_point: '다른회사 집결465', dress_code: '다른회사 복장465', supplies: '다른회사 준비물465' }, 1, C2)
  // 확정 없는 예정 공고 (집결 없음 배지 안 나옴)
  await rest('jobs', 'POST', { ...base, id: jid(4), title: '확정 없음465', start_date: day(3), end_date: day(3), status: 'open', meeting_point: null, applications: [] })

  const b = await chromium.launch()
  const errs = []
  const page = async (opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const chips = (p, n) => p.locator(`[data-recent="${n}"] button`)
  const texts = (p, n) => chips(p, n).evaluateAll((els) => els.map((e) => e.textContent.trim()))

  // ── 1. 새 공고: 집결 · 복장 · 준비물 '최근' 칩 (이 회사 것만 · 최근 것부터 · 겹치면 한 번) ──
  const a = await page()
  await a.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
  const m = await texts(a, 'meeting_point')
  ok("집결 '최근' 칩: '09:00 정문 앞' · '08:40 촉석문 앞 운영본부 천막' (최근 것부터)", JSON.stringify(m) === JSON.stringify(['09:00 정문 앞', '08:40 촉석문 앞 운영본부 천막']), JSON.stringify(m))
  const dr = await texts(a, 'dress_code'), su = await texts(a, 'supplies')
  ok("복장은 겹치는 값 한 번 · 준비물은 쓴 값만", JSON.stringify(dr) === JSON.stringify(['검정 바지 · 운동화']) && JSON.stringify(su) === JSON.stringify(['신분증']), JSON.stringify([dr, su]))
  const html = await a.content()
  ok('다른 회사 공고의 집결·복장·준비물은 안 나옴', !html.includes('다른회사 집결465') && !html.includes('다른회사 복장465') && !html.includes('다른회사 준비물465'))

  // ── 2. 누르면 칸에 들어감 · ✓ 0.2초 톡 ──
  await chips(a, 'meeting_point').nth(1).scrollIntoViewIfNeeded()
  await chips(a, 'meeting_point').nth(1).click()
  const mp = a.locator('#job-form [name=meeting_point]')
  ok("누르면 집결 칸에 '08:40 촉석문 앞 운영본부 천막' · 칸에 표시", (await mp.inputValue()) === '08:40 촉석문 앞 운영본부 천막' && !!(await mp.getAttribute('data-filled')))
  const chk = chips(a, 'meeting_point').nth(1)
  const an = await chk.locator('[data-recent-check]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok("고른 칩: '✓ 08:40 …' (글자는 예전처럼) · ✓ 0.2초 톡", (await chk.getAttribute('aria-pressed')) === 'true' && (await chk.innerText()).trim() === '✓ 08:40 촉석문 앞 운영본부 천막' && an[0] === 'pop' && an[1] === '0.2s', JSON.stringify(an))
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) {
    await a.locator('[data-recent="meeting_point"]').evaluate((e) => e.scrollIntoView({ block: 'center' }))
    await a.waitForTimeout(300)
    await a.screenshot({ path: `${SHOTS}/465-recent-meeting.png` }).catch(() => {})
  }
  // 복장 · 준비물 ('근무 안내' 묶음 안)
  const fold = a.locator('[data-recent="dress_code"]').locator('xpath=ancestor::details[1]')
  if (!(await fold.evaluate((d) => d.open).catch(() => true))) await fold.locator('summary').click()
  await chips(a, 'dress_code').first().click()
  await chips(a, 'supplies').first().click()
  ok('복장·준비물도 칸에 들어가고 묶음 요약(접으면 보이는 줄)도 바로 바뀜', (await a.locator('#job-form [name=dress_code]').inputValue()) === '검정 바지 · 운동화' && (await a.locator('#job-form [name=supplies]').inputValue()) === '신분증' && one(await fold.locator('summary').textContent()).includes('복장 검정 바지 · 운동화 · 준비물 신분증'), one(await fold.locator('summary').textContent().catch(() => '')))

  // ── 3. 공고 수정 화면엔 없음 ──
  await a.goto(`${D}/admin/jobs/${J}/edit`, { waitUntil: 'networkidle' })
  // ✏️ 정기 개선 2026-12-26 08:35: 공고 수정에서도 집결 장소가 비어 있으면 집결 '최근' 칩만 보임 (이번 회차) — 복장·준비물 칩은 그대로 없음 · 집결이 적혀 있으면 집결 칩도 없음
  //   (예전: ok('공고 수정 화면엔 집결·복장·준비물 칩 없음', … '[data-recent="meeting_point"], [data-recent="dress_code"], [data-recent="supplies"]' … === 0))
  const jMeet465 = (((await rest(`jobs?id=eq.${J}&select=meeting_point`)) ?? [])[0] ?? {}).meeting_point
  ok('공고 수정 화면엔 복장·준비물 칩 없음 (집결 칩은 집결 장소가 비었을 때만)', (await a.locator('#job-form').count()) === 1 && (await a.locator('[data-recent="dress_code"], [data-recent="supplies"]').count()) === 0 && (await a.locator('[data-recent="meeting_point"]').count()) === (String(jMeet465 ?? '').trim() ? 0 : 1), String(jMeet465))

  // ── 4. 공고 목록 '집결 없음' 배지 ──
  await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  const card = (id) => a.locator(`a[href="/admin/jobs/${id}"]`).first()
  const badge = card(J).locator('[data-job-no-meeting]')
  const ba = await badge.evaluate((e) => [e.textContent.trim(), getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok("확정 1명 · 집결 없는 오늘 공고: '집결 없음' 0.25초 톡", ba[0] === '집결 없음' && ba[1] === 'pop' && ba[2] === '0.25s', JSON.stringify(ba))
  ok('확정 없는 예정 공고엔 없음', (await card(jid(4)).count()) === 1 && (await card(jid(4)).locator('[data-job-no-meeting]').count()) === 0)
  ok('360px 옆으로 안 밀림 (공고 목록)', await noSide(a))
  if (SHOTS) await card(J).screenshot({ path: `${SHOTS}/465-list-no-meeting.png` }).catch(() => {})
  await a.goto(`${D}/admin/jobs?tab=past`, { waitUntil: 'networkidle' })
  ok('지난 공고 탭엔 없음', (await a.locator('h1').count()) === 1 && (await a.locator('[data-job-no-meeting]').count()) === 0)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { meeting_point: '08:40 정문 앞' })
  await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  ok('집결 장소를 적으면 배지 없음', (await card(J).count()) === 1 && (await card(J).locator('[data-job-no-meeting]').count()) === 0)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { meeting_point: null })

  // ── 5. 움직임 줄이기 ──
  const r = await page({ reducedMotion: 'reduce' })
  await r.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
  await chips(r, 'meeting_point').first().scrollIntoViewIfNeeded()
  await chips(r, 'meeting_point').first().click()
  const ra = await chips(r, 'meeting_point').first().locator('[data-recent-check]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  await r.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  const rb = await r.locator(`a[href="/admin/jobs/${J}"] [data-job-no-meeting]`).evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: ✓·배지 톡 없음 (표시는 그대로)', ra === 'none' && rb === 'none', JSON.stringify([ra, rb]))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch465: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
