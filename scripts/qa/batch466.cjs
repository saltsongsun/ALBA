// 묶음 466 (정기 개선 2026-12-02 15:36 KST)
// 기능 · 관리자 현장 운영 (문의 줄이기): 관리자 홈 '확인할 일'에 오늘·내일 근무인데 집결 장소가 비어 있는 공고
//   '집결 장소 없음 · 내일 근무' (아래 작은 줄에 공고 이름 · 숫자는 확정 인원 · 오늘은 빨강 · 내일은 주황) → 누르면 공고 고치기의 집결 칸으로
//   · 집결이 있으면 · 확정이 없으면 · 모레 이후면 없음 · 다른 회사 공고는 안 섞임
// 디자인 · 공고 고치기의 접힌 '장소' 요약에 집결도 ('광장 · 집결 없음 · 위치만 기록' → 쓰는 대로 '집결 08:40 정문 앞')
//   · 확정이 없는 새 공고는 '집결 없음'을 안 씀 · 할 일 줄은 기존처럼 0.25초 올라옴 (움직임 줄이기면 바로) · 360px
// node scripts/qa/batch466.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000046602'
const jid = (n) => `cccccccc-0000-4000-8000-00000004660${n}`
const aid = (n) => `11111111-0000-4000-8000-00000004660${n}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  await rest(`jobs?id=eq.${J}`, 'PATCH', { meeting_point: null })
  // 오늘 공고를 하루 종일(00:00~23:59)로 — 저녁(18:00 뒤)에 돌려도 '근무가 다 끝났으면 없음'에 걸리지 않게 (시각과 상관없이 같은 결과)
  // ✏️ 정기 개선 2026-12-26 08:35: 오늘 근무는 시작 시각 전까지만 '오늘 근무' 할 일이 되므로 (묶음 644) — 시작을 지금부터 1시간 뒤로 (23:58을 넘지 않게) · 끝은 그대로 23:59
  //   예전: { start_time: '00:00:00', end_time: '23:59:00' }
  const kNow = new Date(Date.now() + 9 * 3600e3 + 60 * 60e3)
  const ahead = kNow.toISOString().slice(0, 10) === day(0) ? kNow.toISOString().slice(11, 16) : '23:58'
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_time: `${ahead < '23:58' ? ahead : '23:58'}:00`, end_time: '23:59:00' })
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j1
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째466', seal_image: null })
  // 공고 + 확정 지원 (지원에 공고 모양을 붙여 둠)
  const mk = async (n, title, d, extra = {}, approved = true, co = C1) => {
    const job = { ...base, id: jid(n), company_id: co, title, start_date: day(d), end_date: day(d), status: 'open', meeting_point: null, ...extra }
    await rest('jobs', 'POST', { ...job, applications: approved ? [{ status: 'approved' }] : [] })
    if (approved) await rest('applications', 'POST', { ...wa, id: aid(n), job_id: job.id, company_id: co, status: 'approved', available_dates: null, position: null, job })
  }
  await mk(1, '내일 박람회466', 1)
  await mk(2, '내일 집결 있음466', 1, { meeting_point: '08:30 정문' })
  await mk(3, '모레 이후466', 3)
  await mk(4, '내일 확정 없음466', 1, {}, false)
  await mk(5, '다른 회사 내일466', 1, {}, true, C2)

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
  const row = (p, id) => p.locator(`[data-todo="meeting-${id}"]`)

  // ── 1. 확인할 일: 오늘 · 내일 공고 ──
  const a = await page()
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const t0 = one(await row(a, J).innerText().catch(() => ''))
  ok("오늘 공고: '집결 장소 없음 · 오늘 근무' · 공고 이름 · 1명 (빨강)", t0.startsWith('집결 장소 없음 · 오늘 근무') && t0.includes('경상남도 생활체육대축전 행사장 안내 스태프') && t0.includes('1명') && (await row(a, J).locator('b.text-rose-600').count()) === 1, t0)
  const t1 = one(await row(a, jid(1)).innerText().catch(() => ''))
  ok("내일 공고: '집결 장소 없음 · 내일 근무' · '내일 박람회466' (주황)", t1.startsWith('집결 장소 없음 · 내일 근무') && t1.includes('내일 박람회466') && (await row(a, jid(1)).locator('b.text-amber-700').count()) === 1, t1)
  ok('누르면 공고 고치기의 집결 칸으로', (await row(a, jid(1)).locator('a').first().getAttribute('href')) === `/admin/jobs/${jid(1)}/edit#meeting_point`)
  ok('집결 있음 · 모레 이후 · 확정 없음 공고는 없음', (await row(a, jid(2)).count()) === 0 && (await row(a, jid(3)).count()) === 0 && (await row(a, jid(4)).count()) === 0)
  ok('다른 회사 공고는 안 섞임', (await row(a, jid(5)).count()) === 0 && !(await a.locator('[data-todo]').allInnerTexts()).join(' ').includes('다른 회사 내일466'))
  const an = await row(a, jid(1)).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok('줄은 기존처럼 0.25초 올라옴 · 360px 옆으로 안 밀림', an[0] === 'rise' && an[1] === '0.25s' && (await noSide(a)), JSON.stringify(an))
  if (SHOTS) {
    await row(a, J).scrollIntoViewIfNeeded().catch(() => {})
    await row(a, J).locator('xpath=ancestor::section[1]').screenshot({ path: `${SHOTS}/466-todo-meeting.png` }).catch(() => {})
  }

  // ── 2. 누르면 집결 칸 (접힌 묶음이 펼쳐지고 가운데 · 테두리) ──
  await row(a, jid(1)).locator('a').first().click()
  await a.waitForURL((u) => u.pathname === `/admin/jobs/${jid(1)}/edit`, { timeout: 15000 }).catch(() => {})
  await a.waitForTimeout(1200)
  const st = await a.locator('#meeting_point').evaluate((e) => { const r = e.getBoundingClientRect(); return [e.hasAttribute('data-hash-focus'), r.top >= 0 && r.bottom <= innerHeight] }).catch(() => [])
  ok('공고 고치기의 집결 칸이 화면에 보이고 표시됨', st[0] === true && st[1] === true, JSON.stringify(st))

  // ── 3. 접힌 '장소' 요약에 집결 ──
  await a.goto(`${D}/admin/jobs/${J}/edit`, { waitUntil: 'networkidle' })
  const fold = a.locator('#meeting_point').locator('xpath=ancestor::details[1]')
  const sum = () => fold.locator('summary').textContent().then(one).catch(() => '')
  const s0 = await sum()
  ok("확정이 있는데 비었으면 요약에 '집결 없음' (장소 · 집결 없음 · 위치만 기록)", s0.includes('광장 · 집결 없음 · 위치만 기록'), s0)
  if (!(await fold.evaluate((d) => d.open))) await fold.locator('summary').click()
  await a.locator('#meeting_point').fill('08:40 정문 앞')
  const s1 = await sum()
  ok("쓰는 대로 '집결 08:40 정문 앞'", s1.includes('광장 · 집결 08:40 정문 앞 · 위치만 기록'), s1)
  await fold.locator('summary').click()
  if (SHOTS) {
    await fold.scrollIntoViewIfNeeded().catch(() => {})
    await fold.screenshot({ path: `${SHOTS}/466-fold-summary.png` }).catch(() => {})
  }
  await a.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
  const sNew = one(await a.locator('#meeting_point').locator('xpath=ancestor::details[1]').locator('summary').textContent().catch(() => ''))
  ok("확정이 없는 새 공고엔 '집결 없음'을 안 씀", sNew.length > 0 && !sNew.includes('집결'), sNew)

  // ── 4. 집결을 적으면 줄 없음 ──
  await rest(`jobs?id=eq.${jid(1)}`, 'PATCH', { meeting_point: '09:00 정문' })
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('집결을 적으면 그 공고 줄은 없음 (오늘 공고 줄은 그대로)', (await row(a, J).count()) === 1 && (await row(a, jid(1)).count()) === 0)

  // ── 5. 움직임 줄이기 ──
  const r = await page({ reducedMotion: 'reduce' })
  await r.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const rd = await row(r, J).evaluate((el) => parseFloat(getComputedStyle(el).animationDuration) || 0).catch(() => 1)
  ok('움직임 줄이기: 줄이 바로 (줄은 그대로)', rd < 0.05, String(rd))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch466: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
