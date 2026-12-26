// 묶음 646 (정기 개선 2026-12-26 20:35 UTC · KST 12/27 05:35)
// 기능(여러 회사·관리자 현장) · 날짜마다 시간이 다른 공고: 아직 기본 시간을 보이던 글자를 그날 시간으로
//   - 공고 목록 '내 다른 회사 · 행사' 줄: 시작 전 'HH:MM 시작' · 내일 'HH:MM~HH:MM' (그날 시간)
//   - 다른 회사 칩 '집결 없음 n': 오늘 시작 전인지 그날 시작 시각으로 판단 (기본 시간과 달라도 맞게)
//   - 관리자 홈 확정 대기 카드 '오늘 HH:MM 시작': 그날 시작 시각
//   - 근무자 공고 '오늘 근무가 HH:MM에 끝났어요': 마지막 날 그날 끝 시각
// 디자인·인터랙션 · 날짜별 시간 목록: 오늘 줄 끝에 '오늘' 칩(0.25초 톡) + 흰 바탕 테두리 · 지난 날 줄은 흐리게
//   오늘이 기본 시간인 날이면 '나머지 날은' 줄 끝에 칩 · 움직임 줄이기면 톡 없음 · 360px 옆으로 안 밀림
// 회사별 자료 분리: 관리자가 안 맡은 회사(셋째646) 공고는 줄·칩에 안 나옴
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch646.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const crypto = require('node:crypto')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-000000064601'
const C3 = '99999999-0000-4000-8000-000000064602'
const jid = (n) => `cccccccc-0000-4000-8000-00000006460${n}`
const aid = (n) => `11111111-0000-4000-8000-00000006460${n}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm5 = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  // 자정 근처는 피함 (오늘·내일·어제 계산)
  for (;;) { const m = kmin(); if (m >= 10 && m <= 1430) break; await wait(20e3) }
  // 오늘 시작 전 공고를 만들 수 있는 시각인지 (그날 시작을 지금부터 40분 뒤로 · 23:18 넘으면 건너뜀)
  const early = kmin() + 40 <= 23 * 60 + 58
  // 오늘 이미 끝난 공고를 만들 수 있는 시각인지 (그날 끝을 20분 전으로)
  const late = kmin() >= 40
  const ahead = hm5(Math.min(kmin() + 40, 23 * 60 + 58))
  const past = hm5(Math.max(kmin() - 20, 1))
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째646', seal_image: null, business_no: null, join_code: 'ZZZZ6461', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째646', seal_image: null, business_no: null, join_code: 'ZZZZ6462', created_at: at })
  // 관리자 A는 둘째646만 함께 맡음 (셋째646은 안 맡음 — 회사별 자료 분리 확인용)
  await rest('company_members', 'POST', { company_id: C2, user_id: A, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  const mkJob = async (n, title, extra = {}, appStatus = 'approved', co = C1) => {
    const job = { ...base, id: jid(n), company_id: co, title, start_date: day(0), end_date: day(0), status: 'open', meeting_point: '정문 앞646', day_times: null, created_at: at, ...extra }
    await rest('jobs', 'POST', { ...job, applications: appStatus === 'approved' ? [{ status: 'approved' }] : [] })
    if (appStatus) await rest('applications', 'POST', { ...wa, id: aid(n), job_id: job.id, company_id: co, status: appStatus, available_dates: null, position: null, job })
  }
  // 1 = 둘째646 내일 (기본 09~18 · 내일만 13~21)
  await mkJob(1, '둘째 내일646', { start_date: day(1), end_date: day(1), start_time: '09:00:00', end_time: '18:00:00', day_times: { [day(1)]: { start: '13:00', end: '21:00' } } }, 'approved', C2)
  // 3 = 셋째646 내일 (A가 안 맡은 회사 — 줄·칩에 안 나와야 함)
  await mkJob(3, '셋째 내일646', { start_date: day(1), end_date: day(1), start_time: '09:00:00', end_time: '18:00:00', meeting_point: null }, 'approved', C3)
  // 6 = 우리 회사 어제~모레 · 어제 10~15 · 오늘 11~16 (오늘 줄에 '오늘' 칩 · 어제 줄은 흐리게)
  await mkJob(6, '날짜별 오늘646', { start_date: day(-1), end_date: day(2), start_time: '09:00:00', end_time: '18:00:00', day_times: { [day(-1)]: { start: '10:00', end: '15:00' }, [day(0)]: { start: '11:00', end: '16:00' } } }, null)
  // 7 = 우리 회사 어제~내일 · 내일만 12~20 (오늘은 기본 시간 → '나머지 날은' 줄 끝에 '오늘' 칩)
  await mkJob(7, '날짜별 기본646', { start_date: day(-1), end_date: day(1), start_time: '09:00:00', end_time: '18:00:00', day_times: { [day(1)]: { start: '12:00', end: '20:00' } } }, null)

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const ocRow = (p, title) => p.locator('[data-other-jobs] li').filter({ hasText: title })
  const chip = (p) => p.locator('[data-other-companies] form').filter({ has: p.locator('[data-other-name="둘째646"]') })

  try {
    // ── 1. 공고 목록 '내 다른 회사 · 행사' — 내일 줄은 그날 시간 ──
    const a = await page(A)
    await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    const r1 = ocRow(a, '둘째 내일646')
    const s1 = one(await r1.locator('[data-other-jobs-state]').textContent().catch(() => ''))
    ok("내 다른 회사 · 내일 줄: '13:00~21:00' (그날 시간 · 예전엔 기본 09:00~18:00)", (await r1.getAttribute('data-other-jobs-row').catch(() => '')) === 'tomorrow' && s1 === '13:00~21:00', s1)
    ok('안 맡은 회사(셋째646) 공고는 줄에 없음', (await ocRow(a, '셋째 내일646').count()) === 0)
    ok('공고 목록 360px 옆으로 안 밀림', await noSide(a))

    if (early) {
      // 2 = 둘째646 오늘 · 기본 00:00 시작(이미 시작) · 오늘만 늦게 시작 · 집결 없음 · 확정 1
      await mkJob(2, '둘째 오늘646', { start_time: '00:00:00', end_time: '23:59:00', meeting_point: null }, 'approved', C2)
      // 오늘 하루짜리는 날짜별 시간을 저장하지 않으므로(공고 수정 규칙) 이틀짜리로: 오늘만 따로, 내일은 기본
      await rest(`jobs?id=eq.${jid(2)}`, 'PATCH', { end_date: day(1), day_times: { [day(0)]: { start: ahead, end: '23:59' } } })
      await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
      const r2 = ocRow(a, '둘째 오늘646')
      const s2 = one(await r2.locator('[data-other-jobs-state]').textContent().catch(() => ''))
      ok(`내 다른 회사 · 오늘 시작 전 줄: '${ahead} 시작' (그날 시간 · 예전엔 00:00 시작)`, (await r2.getAttribute('data-other-jobs-row').catch(() => '')) === 'before' && s2 === `${ahead} 시작`, s2)
      if (SHOTS) {
        await a.locator('[data-other-jobs]').evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {})
        await a.waitForTimeout(350)
        await a.locator('[data-other-jobs]').screenshot({ path: `${SHOTS}/646-other-jobs.png` }).catch(() => {})
      }

      // ── 2. 다른 회사 칩 '집결 없음' — 오늘 시작 전인지 그날 시각으로 ──
      await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const m1 = chip(a).locator('[data-other-meet]')
      ok("기본 시간으론 이미 시작했지만 오늘은 늦게 시작 → '집결 없음 1' (오늘 · 빨강)", (await m1.getAttribute('data-other-meet').catch(() => '')) === '1' && (await m1.locator('b.text-rose-600').count()) === 1, await m1.getAttribute('title').catch(() => ''))
      // 반대로: 기본 시간은 늦은데 오늘만 일찍(이미 시작) → 오늘은 안 셈, 내일(기본)만 → 주황 1
      await rest(`jobs?id=eq.${jid(2)}`, 'PATCH', { start_time: `${ahead}:00`, day_times: { [day(0)]: { start: '00:00', end: '23:59' } } })
      await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const m2 = chip(a).locator('[data-other-meet]')
      ok("오늘만 일찍 시작(이미 시작) → 오늘은 안 셈 · 내일만 '집결 없음 1' (주황)", (await m2.getAttribute('data-other-meet').catch(() => '')) === '1' && (await m2.locator('b.text-amber-600').count()) === 1, await m2.getAttribute('title').catch(() => ''))
      await rest(`applications?id=eq.${aid(2)}`, 'DELETE')
      await rest(`jobs?id=eq.${jid(2)}`, 'DELETE')

      // ── 3. 관리자 홈 확정 대기 카드 '오늘 HH:MM 시작' ──
      // 4 = 우리 회사 오늘~내일 · 기본 00:00 시작 · 오늘만 늦게 · 대기 지원 1
      await mkJob(4, '대기 오늘646', { end_date: day(1), start_time: '00:00:00', end_time: '23:59:00', day_times: { [day(0)]: { start: ahead, end: '23:59' } } }, 'applied')
      await rest(`applications?id=eq.${aid(4)}`, 'PATCH', { available_dates: [day(0)], created_at: new Date().toISOString() })
      await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      // 확정 대기 카드의 공고 이름 바로 옆 배지 (같은 공고 링크가 '인원 부족' 카드에도 있어서 배지 형제로 찾음)
      const badge = a.locator(`a[href="/admin/jobs/${jid(4)}?tab=apps"] ~ [data-pending-today]`).first()
      const card = badge.locator('xpath=../..')
      const t4 = one(await badge.textContent().catch(() => ''))
      ok(`확정 대기 카드 '오늘 ${ahead} 시작' (그날 시각 · 예전엔 00:00)`, t4 === `오늘 ${ahead} 시작`, t4)
      ok("'이미 시작했어요' 줄은 없음 (오늘은 아직 시작 전)", (await card.count()) === 1 && (await card.locator('[data-pending-started]').count()) === 0)
      ok('관리자 홈 360px 옆으로 안 밀림', await noSide(a))
    } else ok('(23:18 넘어서 오늘 시작 전 확인은 건너뜀)', true)

    // ── 4. 근무자 공고 '오늘 근무가 HH:MM에 끝났어요' ──
    const w = await page(W)
    if (late) {
      // 5 = 우리 회사 어제~오늘 · 기본 23:59 끝 · 오늘(마지막 날)만 일찍 끝남 · 지원 없음
      await mkJob(5, '일찍 끝남646', { start_date: day(-1), end_date: day(0), start_time: '00:00:00', end_time: '23:59:00', day_times: { [day(0)]: { start: '00:00', end: past } } }, null)
      await w.goto(`${D}/jobs/${jid(5)}`, { waitUntil: 'networkidle' })
      const t5 = one(await w.locator('[data-over-today-note] p').first().textContent().catch(() => ''))
      ok(`근무자 공고: '오늘 근무가 ${past}에 끝났어요' (마지막 날 그날 끝 · 예전엔 23:59)`, t5 === `오늘 근무가 ${past}에 끝났어요`, t5)
    } else ok('(00:40 전이라 오늘 끝난 공고 확인은 건너뜀)', true)

    // ── 5. 날짜별 시간 목록 '오늘' 칩 · 지난 날 흐리게 ──
    await w.goto(`${D}/jobs/${jid(6)}`, { waitUntil: 'networkidle' })
    const t0 = w.locator(`[data-day-time="${day(0)}"]`)
    const tc = t0.locator('[data-day-times-today]')
    const t0t = one(await t0.innerText().catch(() => ''))
    ok("오늘 줄 끝에 '오늘' 칩 · 시간은 그대로 (11:00 ~ 16:00)", (await tc.count()) === 1 && one(await tc.textContent()) === '오늘' && t0t.includes('11:00 ~ 16:00') && t0t.endsWith('오늘') && (await t0.getAttribute('data-day-time-today')) === '', t0t)
    ok("'오늘' 칩은 처음 보일 때 0.25초 톡", (await anim(tc)).startsWith('pop 0.25s'), await anim(tc))
    // 360px에서 오늘 줄 시간 글자가 두 줄로 꺾이지 않음 (칩은 테두리 모서리에 얹어서 줄 자리를 안 차지함)
    const th = await t0.locator(':scope > span').nth(1).evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 99)
    const cpos = await tc.evaluate((e) => getComputedStyle(e).position).catch(() => '')
    ok("오늘 줄 시간은 한 줄 (칩은 테두리 오른쪽 위 모서리)", th <= 26 && cpos === 'absolute', `${th}px · ${cpos}`)
    const y = w.locator(`[data-day-time="${day(-1)}"]`)
    const yo = await y.evaluate((e) => getComputedStyle(e).opacity).catch(() => '')
    ok('지난 날(어제) 줄은 흐리게 · 칩 없음', (await y.getAttribute('data-day-time-past')) === '' && Number(yo) < 0.8 && (await y.locator('[data-day-times-today]').count()) === 0, yo)
    ok("'나머지 날은 09:00 ~ 18:00' 줄엔 칩 없음 (오늘은 따로 적은 날)", one(await w.locator('[data-day-times-rest]').innerText().catch(() => '')) === '나머지 날은 09:00 ~ 18:00' && (await w.locator('[data-day-times-rest] [data-day-times-today]').count()) === 0)
    ok('근무자 공고 360px 옆으로 안 밀림', await noSide(w))
    if (SHOTS) {
      await w.locator('[data-day-times-list]').evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {})
      await w.waitForTimeout(400)
      await w.screenshot({ path: `${SHOTS}/646-worker-daytimes.png` }).catch(() => {})
    }
    await w.goto(`${D}/jobs/${jid(7)}`, { waitUntil: 'networkidle' })
    const rest7 = one(await w.locator('[data-day-times-rest]').innerText().catch(() => ''))
    ok("오늘이 기본 시간인 날이면 '나머지 날은 09:00 ~ 18:00' 줄 끝에 '오늘' 칩 · 날짜 줄엔 없음", rest7 === '나머지 날은 09:00 ~ 18:00 오늘' && (await w.locator('[data-day-time] [data-day-times-today]').count()) === 0, rest7)
    const rh = await w.locator('[data-day-times-rest]').evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 99)
    ok("'나머지 날은' 줄도 칩과 함께 한 줄", rh <= 22, `${rh}px`)
    if (SHOTS) {
      await w.locator('[data-day-times-list]').evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {})
      await w.waitForTimeout(400)
      await w.locator('[data-day-times-list]').screenshot({ path: `${SHOTS}/646-rest-today.png` }).catch(() => {})
    }

    // 관리자 공고 화면도 같은 목록
    await a.goto(`${D}/admin/jobs/${jid(6)}`, { waitUntil: 'networkidle' })
    ok("관리자 공고 화면도 오늘 줄에 '오늘' 칩 · 360px 옆으로 안 밀림", (await a.locator(`[data-day-time="${day(0)}"] [data-day-times-today]`).count()) === 1 && (await noSide(a)))

    // 움직임 줄이기: 칩은 그냥 보임
    const r = await page(W, { reducedMotion: 'reduce' })
    await r.goto(`${D}/jobs/${jid(6)}`, { waitUntil: 'networkidle' })
    const rc = r.locator(`[data-day-time="${day(0)}"] [data-day-times-today]`)
    ok("움직임 줄이기: '오늘' 칩은 톡 없이 보임", (await rc.count()) === 1 && (await anim(rc)).startsWith('none') && (await rc.isVisible()))
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (let n = 1; n <= 7; n++) {
      await rest(`applications?id=eq.${aid(n)}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${jid(n)}`, 'DELETE').catch(() => {})
    }
    await rest(`company_members?company_id=eq.${C2}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch646: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
