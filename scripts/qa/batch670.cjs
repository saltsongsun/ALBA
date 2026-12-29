// 묶음 670 (✏️ 정기 개선 2026-12-29 13:35 KST)
// ① 기능(근무자 휴대폰 사용성) · '내 근무' 오늘 근무·다음 근무 카드에 현장 주소 한 줄 — 누르면 주소 복사 (택시·지도 앱에 붙여 넣기)
//   · 공고에 주소가 있을 때만 · 긴 주소는 한 줄로 줄임(…) · title에 전체 주소 · 오른쪽 '복사' 칩 → '✓ 복사함' 1.6초
//   · '✓ 주소를 복사했어요' 알림 0.2초 톡 · 칩 색 0.2초 · 움직임 줄이기면 톡·색 바뀜 없음 · 근무 중에도 보임
//   · 주소 없는 공고엔 없음 · 다른 근무자 화면엔 안 보임 · 360px 옆으로 안 밀림
// ② 디자인 · 지난 근무 '오늘 근무 중' 앞 작은 초록 점 (퍼지는 고리 · 나타날 때 0.25초 톡 · 움직임 줄이기면 고리·톡 없음 · 글자는 그대로)
// 가짜 DB 자료만 씀 (실제 DB 안 건드림 · 전화번호 없는 근무자) · 끝나면 만든 자료 지움
// node scripts/qa/batch670.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const trans = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.transitionDuration}` }).catch(() => '?')
const uid = (n) => `bbbbbbbb-0000-4000-8000-00000006700${n}`
const jid = (n) => `cccccccc-0000-4000-8000-00000006700${n}`
const aid = (n) => `11111111-0000-4000-8000-00000006700${n}`
const TID = 'abababab-0000-4000-8000-000000067001'
const ADDR1 = '서울특별시 마포구 월드컵북로 400 서울월드컵경기장 북측 광장 3번 게이트 앞 (테스트670)'
const ADDR3 = '부산광역시 해운대구 APEC로 55 벡스코 제1전시장'

;(async () => {
  // 자정 근처는 피함 (오늘 근무 00:10 ~ 23:55)
  for (;;) { const m = kmin(); if (m >= 15 && m <= 1420) break; await wait(20e3) }
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  // 근무자 3명 (전화번호 없음 · 가짜 자료)
  // 1 = 오늘 근무 (주소 있음) · 2 = 다음 근무 (주소 없음) · 3 = 다음 근무 (주소 있음)
  for (let n = 1; n <= 3; n++) await rest('users', 'POST', { ...uw, id: uid(n), name: `근무자670${n}`, phone: null, emergency_phone: null, is_super: false, attendance: [], ratings: [] })
  const mk = async (n, title, d0, extra) => {
    const job = { ...base, id: jid(n), title, start_date: d0, end_date: d0, start_time: n === 1 ? '00:10:00' : '09:00:00', end_time: n === 1 ? '23:55:00' : '18:00:00', status: 'open', audience: 'worker', event_name: null, day_times: null, conditions: [], meeting_point: null, created_at: at, ...extra }
    await rest('jobs', 'POST', { ...job, applications: [{ status: 'approved' }] })
    await rest('applications', 'POST', { ...wa, id: aid(n), user_id: uid(n), job_id: job.id, status: 'approved', available_dates: null, position: null, decided_at: at, created_at: at, job })
    return job
  }
  const job1 = await mk(1, '주소복사670 오늘', day(0), { location_name: '광장670', address: ADDR1 })
  await mk(2, '주소복사670 주소없음', day(3), { location_name: '체육관670', address: null })
  await mk(3, '주소복사670 다음', day(3), { location_name: '벡스코670', address: ADDR3 })

  const b = await chromium.launch()
  const errs = []
  const page = async (u, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: D })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(u), url: D }, { name: 'alba_roster', value: roster(u), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = async (p, name, loc, pad = 16) => {
    if (!SHOTS) return
    try {
      if (loc) await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(450)
      const bx = loc ? await loc.boundingBox() : null
      await p.screenshot({ path: path.join(SHOTS, `${name}.png`), ...(bx ? { clip: { x: 0, y: Math.max(0, bx.y - pad), width: 360, height: Math.min(740, bx.height + pad * 2) } } : {}) })
    } catch {}
  }

  try {
    // ── ① 오늘 근무 카드: 현장 주소 한 줄 ──
    const p1 = await page(uid(1))
    await p1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const card = p1.locator(`#today-${aid(1)}`)
    await card.waitFor({ timeout: 15000 }).catch(() => {})
    const btn = card.locator('[data-copy-addr-where="today"]')
    ok('오늘 근무 카드에 주소 줄', (await btn.count()) === 1)
    ok('주소 글자 = 공고 주소', one(await btn.locator('[data-copy-addr-text]').textContent().catch(() => '')) === ADDR1)
    ok("오른쪽 '복사' 칩", one(await btn.locator('[data-copy-addr-chip]').textContent().catch(() => '')) === '복사')
    ok('긴 주소는 한 줄로 줄임 (…)', await btn.locator('[data-copy-addr-text]').evaluate((e) => e.scrollWidth > e.clientWidth && getComputedStyle(e).whiteSpace === 'nowrap').catch(() => false))
    const bh = await btn.evaluate((e) => e.getBoundingClientRect().height).catch(() => 0)
    ok('누르기 쉬운 높이 (32px 이상)', bh >= 32, String(Math.round(bh)))
    ok('title에 전체 주소', (await btn.getAttribute('title')) === ADDR1)
    ok('장소 이름 줄 그대로 (· 광장670)', /· 광장670/.test(one(await card.textContent())))
    ok('360px 옆으로 안 밀림 (누르기 전)', await noSide(p1))
    await shot(p1, 'c670-today', card.locator('[data-copy-addr]').first(), 90)
    await btn.click()
    const toast = p1.locator('[data-copy-addr-toast]')
    await toast.waitFor({ timeout: 3000 }).catch(() => {})
    ok("'✓ 주소를 복사했어요' 알림", one(await toast.textContent().catch(() => '')) === '✓ 주소를 복사했어요')
    ok('알림 0.2초 톡', /^pop 0\.2s/.test(await anim(toast)), await anim(toast))
    ok("칩 '✓ 복사함'", one(await btn.locator('[data-copy-addr-chip]').textContent().catch(() => '')) === '✓ 복사함')
    ok('칩 색 바뀜 0.2초', (await trans(btn.locator('[data-copy-addr-chip]'))) === '0.2s', await trans(btn.locator('[data-copy-addr-chip]')))
    const clip = await p1.evaluate(() => navigator.clipboard.readText()).catch(() => '')
    ok('복사된 글 = 전체 주소', clip === ADDR1)
    ok('360px 옆으로 안 밀림 (알림 중)', await noSide(p1))
    await shot(p1, 'c670-toast', null)
    await p1.waitForTimeout(2000)
    ok('1.6초 뒤 알림 사라짐', (await toast.count()) === 0)
    ok("칩 다시 '복사'", one(await btn.locator('[data-copy-addr-chip]').textContent().catch(() => '')) === '복사')

    // ── ② 근무 중이어도 주소 줄 그대로 · 지난 근무 '오늘 근무 중' 점 ──
    await rest('attendance', 'POST', { id: TID, job_id: jid(1), user_id: uid(1), company_id: job1.company_id, work_date: day(0), clock_in: new Date(Date.now() - 20 * 60e3).toISOString(), clock_out: null, adj_in: null, adj_out: null, sched_start: null, sched_end: null, paid: false, paid_at: null, note: null, created_at: at, job: job1 })
    await p1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await card.waitFor({ timeout: 15000 }).catch(() => {})
    ok('근무 중에도 주소 줄', (await card.locator('[data-copy-addr-where="today"]').count()) === 1)
    await p1.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    const live = p1.locator('[data-live-shift]').filter({ hasText: '오늘 근무 중' }).first()
    await live.waitFor({ timeout: 10000 }).catch(() => {})
    const dot = live.locator('[data-live-dot]')
    ok("지난 근무 '오늘 근무 중' 앞 초록 점", (await dot.count()) === 1 && (await dot.getAttribute('data-live-dot')) === 'on')
    ok('점 나타날 때 0.25초 톡', /^pop 0\.25s/.test(await anim(dot)), await anim(dot))
    ok('퍼지는 고리 있음', (await dot.locator('.animate-ping').count()) === 1)
    ok("글자는 그대로 '오늘 근무 중'", one(await live.textContent()) === '오늘 근무 중')
    ok('360px 옆으로 안 밀림 (지난 근무)', await noSide(p1))
    await shot(p1, 'c670-history', live.locator('xpath=ancestor::*[contains(@class,"card")][1]'), 12)

    // ── ③ 다음 근무 큰 카드 ──
    const p3 = await page(uid(3))
    await p3.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const hero = p3.locator(`#work-${aid(3)}`)
    await hero.waitFor({ timeout: 15000 }).catch(() => {})
    const nb = hero.locator('[data-copy-addr-where="next"]')
    ok('다음 근무 큰 카드에 주소 줄', (await nb.count()) === 1)
    ok('다음 근무 주소 글자', one(await nb.locator('[data-copy-addr-text]').textContent().catch(() => '')) === ADDR3)
    await nb.click()
    const clip3 = await p3.evaluate(() => navigator.clipboard.readText()).catch(() => '')
    ok('다음 근무 주소 복사', clip3 === ADDR3)
    ok('360px 옆으로 안 밀림 (다음 근무)', await noSide(p3))
    await shot(p3, 'c670-next', hero, 8)

    // ── ④ 주소 없는 공고 · 다른 근무자 화면엔 안 보임 ──
    const p2 = await page(uid(2))
    await p2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p2.locator(`#work-${aid(2)}`).waitFor({ timeout: 15000 }).catch(() => {})
    ok('주소 없는 공고: 주소 줄 없음', (await p2.locator(`#work-${aid(2)}`).count()) === 1 && (await p2.locator('[data-copy-addr]').count()) === 0)
    const html2 = await p2.content()
    ok('다른 근무자 주소 안 보임', !html2.includes('월드컵북로 400 서울월드컵경기장') && !html2.includes('벡스코 제1전시장'))
    await p2.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    ok('다른 근무자 지난 근무: 초록 점 없음', (await p2.locator('[data-live-dot]').count()) === 0)

    // ── ⑤ 움직임 줄이기 ──
    const r1 = await page(uid(1), { reduce: true })
    await r1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const rb = r1.locator(`#today-${aid(1)} [data-copy-addr-where="today"]`)
    await rb.waitFor({ timeout: 15000 }).catch(() => {})
    await rb.click()
    const rt = r1.locator('[data-copy-addr-toast]')
    await rt.waitFor({ timeout: 3000 }).catch(() => {})
    ok('움직임 줄이기: 알림은 뜨고 톡 없음', (await rt.count()) === 1 && /^none/.test(await anim(rt)), await anim(rt))
    ok('움직임 줄이기: 칩 색 바로', /^(0s|1e-05s)/.test(await trans(rb.locator('[data-copy-addr-chip]'))), await trans(rb.locator('[data-copy-addr-chip]')))
    await r1.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    const rd = r1.locator('[data-live-dot]').first()
    await rd.waitFor({ timeout: 10000 }).catch(() => {})
    ok('움직임 줄이기: 점 톡 없음', /^none/.test(await anim(rd)), await anim(rd))
    ok('움직임 줄이기: 고리 숨김', await rd.locator('.animate-ping').evaluate((e) => getComputedStyle(e).display === 'none').catch(() => false))
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message.slice(0, 300))
  } finally {
    await b.close()
    // ── 정리 ──
    await rest(`attendance?id=eq.${TID}`, 'DELETE').catch(() => {})
    for (let n = 1; n <= 3; n++) {
      await rest(`applications?id=eq.${aid(n)}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${jid(n)}`, 'DELETE').catch(() => {})
      await rest(`users?id=eq.${uid(n)}`, 'DELETE').catch(() => {})
    }
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch670: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
