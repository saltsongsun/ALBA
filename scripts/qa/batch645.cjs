// 묶음 645 (정기 개선 2026-12-26 12:35 UTC · KST 12/26 21:35)
// 기능(관리자 현장) · 공고 목록 '지금 할 일'에 빨간 '종료 안 누름 n명' (근무 종료 시각이 지났는데 종료를 안 누른 사람 · 그 출퇴근 탭으로)
//   - 근무 시간이 끝나면 '출퇴근 보기'가 사라져서 퇴근 처리가 남은 공고를 목록에서 놓치던 것 · 같은 탭으로 가는 '출퇴근 보기'와 겹치지 않음
//   - 더 늦게 끝나는 근무시간 변경에 답을 기다리는 사람은 안 셈 (관리자 홈과 같은 말) · 종료를 누르면 없어짐
//   - 한 공고에 여러 명이면 'n명' · 회사별 자료 분리: 다른 회사 공고의 종료 안 누름은 우리 목록에 안 섞임
// 기능(근무자 휴대폰) · 지난 근무 카드 '근무 종료하러 가기 ›' (종료를 눌러야 계산돼요 글만 있고 누를 곳이 없던 것 → 내 근무 근무 종료 버튼으로)
//   - 같은 공고의 '종료 시각이 지났어요' 알림 줄이 위에 떠 있으면 숨김 (버튼 두 개 안 보이게) · '나중에'를 누르면 보임
// 디자인·인터랙션 · 버튼 0.25초 톡 + 깜빡이는 점 · 누르면 살짝 눌림 0.15초 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch645.cjs <default 앱> <default 가짜> <shots>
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
const C2 = '99999999-0000-4000-8000-000000064501' // 다른 회사 (A는 안 맡음)
const J2 = 'cccccccc-0000-4000-8000-000000064501'
const UX = 'bbbbbbbb-0000-4000-8000-000000064501'
const ATT_NEW = 'eeeeeeee-0000-4000-8000-000000064501', ATT_X = 'eeeeeeee-0000-4000-8000-000000064502', ATT_2 = 'eeeeeeee-0000-4000-8000-000000064503'
const SC = '12121212-0000-4000-8000-000000064501'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}:00`
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  // 종료 시각을 30분 전으로 잡을 수 있고 자정 근처가 아닐 때 (01:10 ~ 23:50)
  for (;;) { const m = kmin(); if (m >= 70 && m <= 1430) break; await wait(20e3) }
  const today = day(0)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const keepJ = { start_time: j0.start_time, end_time: j0.end_time, start_date: j0.start_date, end_date: j0.end_date, status: j0.status }
  const mine = (await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}&work_date=eq.${today}`)) ?? []
  const keepA = mine[0] ? { clock_in: mine[0].clock_in, clock_out: mine[0].clock_out, sched_start: mine[0].sched_start ?? null, sched_end: mine[0].sched_end ?? null } : null
  const attId = mine[0]?.id ?? ATT_NEW
  const inAt = new Date(Date.now() - 2 * 3600e3).toISOString()
  // J: 오늘 00:00 ~ (지금 - 30분) · W는 근무 시작만 누름
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: hm(kmin() - 30), status: 'open' })
  if (mine[0]) await rest(`attendance?id=eq.${attId}`, 'PATCH', { clock_in: inAt, clock_out: null, sched_start: null, sched_end: null })
  else await rest('attendance', 'POST', { id: attId, job_id: J, user_id: W, company_id: C1, work_date: today, clock_in: inAt, clock_out: null, sched_start: null, sched_end: null, created_at: inAt })
  // 같은 공고에 한 사람 더 (종료 안 누름) → '2명'
  await rest('attendance', 'POST', { id: ATT_X, job_id: J, user_id: UX, company_id: C1, work_date: today, clock_in: inAt, clock_out: null, sched_start: null, sched_end: null, created_at: inAt })
  // 다른 회사(C2) 공고 · 종료 안 누름 1명 — 우리 목록에 섞이면 안 됨
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const { applications: _a, company: _c, ...jbase } = j0
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '남의회사645', seal_image: null, business_no: null, join_code: 'ZZZZ6451', created_at: inAt })
  await rest('jobs', 'POST', { ...jbase, id: J2, company_id: C2, title: '남의 행사645', start_date: today, end_date: today, start_time: '00:00:00', end_time: hm(kmin() - 30), status: 'open', created_at: inAt, applications: [] })
  await rest('attendance', 'POST', { id: ATT_2, job_id: J2, user_id: UX, company_id: C2, work_date: today, clock_in: inAt, clock_out: null, sched_start: null, sched_end: null, created_at: inAt })

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies(uid === A ? [{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }] : [{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const acts = (p) => p.locator(`.lg\\:hidden [data-job-acts]:has(a[href^="/admin/jobs/${J}"])`)

  try {
    // ── 1. 공고 목록 '종료 안 누름 1명' ──
    const a = await page(A)
    await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    const row = acts(a)
    const over = row.locator('[data-job-act="over"]')
    const keys = await row.getAttribute('data-job-acts').catch(() => null)
    ok("지금 할 일 맨 앞에 '종료 안 누름 2명' (한 공고 두 사람)", (await over.count()) === 1 && one(await over.innerText()).startsWith('종료 안 누름 2명') && (keys ?? '').split(' ')[0] === 'over', `${keys} / ${one(await over.innerText().catch(() => ''))}`)
    ok('다른 회사 공고의 종료 안 누름은 우리 목록에 안 섞임', (await a.locator(`[data-job-act="over"][href*="${J2}"]`).count()) === 0 && !(await a.locator('main').innerText()).includes('남의 행사645') && (await a.locator('.lg\\:hidden a[data-job-act="over"]').count()) === 1)
    ok('누르면 그 공고 오늘 출퇴근 탭으로', (await over.getAttribute('href')) === `/admin/jobs/${J}?tab=att&date=${today}`, await over.getAttribute('href'))
    ok("같은 탭으로 가는 '출퇴근 보기'는 같이 안 뜸", !(keys ?? '').split(' ').includes('att') && (await row.locator('[data-job-act="att"]').count()) === 0, keys)
    ok('빨간 버튼 · 0.25초 톡 · 깜빡이는 점', /bg-rose-50/.test((await over.getAttribute('class')) ?? '') && (await anim(over)).startsWith('pop 0.25s') && (await anim(over.locator('[data-job-act-ping] span').first())).startsWith('ping'), `${await anim(over)} / ${await anim(over.locator('[data-job-act-ping] span').first())}`)
    ok('공고 목록 360px 옆으로 안 밀림', await noSide(a))
    if (SHOTS) {
      await row.evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {})
      await a.waitForTimeout(400)
      await a.screenshot({ path: `${SHOTS}/645-jobs-over.png` }).catch(() => {})
    }
    await over.click()
    await a.waitForURL((u) => u.pathname === `/admin/jobs/${J}` && u.searchParams.get('tab') === 'att', { timeout: 15000 }).catch(() => {})
    ok('누르니 출퇴근 탭이 열림', new URL(a.url()).searchParams.get('tab') === 'att' && new URL(a.url()).searchParams.get('date') === today, a.url())

    // 넓은 화면 '할 일' 칸에도 같은 버튼
    const wide = await page(A, { viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 })
    await wide.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    ok("넓은 화면 '할 일' 칸에도 '종료 안 누름 2명'", (await wide.locator(`a[data-job-act="over"][href^="/admin/jobs/${J}"]:visible`).count()) >= 1)
    await wide.close()

    // 움직임 줄이기: 톡·깜빡임 없음
    const r = await page(A, { reducedMotion: 'reduce' })
    await r.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    const ro = acts(r).locator('[data-job-act="over"]')
    ok('움직임 줄이기: 버튼은 그대로 · 톡·깜빡임 없음', (await ro.count()) === 1 && (await anim(ro)).startsWith('none') && (await anim(ro.locator('[data-job-act-ping] span').first())).startsWith('none'), `${await anim(ro)}`)
    await r.close()

    // 더 늦게 끝나는 근무시간 변경에 답을 기다리면 안 셈
    await rest('shift_changes', 'POST', { id: SC, job_id: J, company_id: C1, user_id: W, work_date: today, status: 'pending', start_time: '00:00:00', end_time: '23:59:00', prev_start: '00:00:00', prev_end: hm(kmin() - 30), reason: null, requested_by: A, answered_at: null, answered_by: null, answer_ip: null, created_at: new Date().toISOString() })
    await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    ok("늦게 끝나는 변경에 답을 기다리는 사람은 안 셈 (2명 → 1명)", one(await acts(a).locator('[data-job-act="over"]').innerText().catch(() => '')).startsWith('종료 안 누름 1명'), one(await acts(a).locator('[data-job-act="over"]').innerText().catch(() => '')))
    await rest(`shift_changes?id=eq.${SC}`, 'DELETE')

    // 둘 다 종료를 누르면 없어짐
    await rest(`attendance?id=eq.${attId}`, 'PATCH', { clock_out: new Date().toISOString() })
    await rest(`attendance?id=eq.${ATT_X}`, 'PATCH', { clock_out: new Date().toISOString() })
    await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    ok('모두 종료를 누르면 버튼 없음', (await acts(a).locator('[data-job-act="over"]').count()) === 0)
    await rest(`attendance?id=eq.${attId}`, 'PATCH', { clock_out: null })

    // ── 2. 근무자 지난 근무 '근무 종료하러 가기' ──
    const w = await page(W)
    await w.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    const card = w.locator(`[data-history-job="${J}"]`)
    const go = card.locator(`[data-history-clockout="${J}"]`)
    const banner = w.locator(`[data-clockout-prompt][data-clockout-job="${J}"]`)
    ok("위에 같은 공고 알림 줄이 떠 있으면 카드 버튼은 숨김 (버튼 두 개 안 보이게)", (await banner.count()) === 1 && (await go.count()) === 1 && !(await go.isVisible()), `banner ${await banner.count()} · go ${await go.count()}`)
    await banner.locator('button', { hasText: '나중에' }).click()
    await w.waitForTimeout(400)
    ok("'나중에'를 누르면 카드에 '근무 종료하러 가기 ›' 버튼 (0.25초 톡)", (await go.isVisible()) && one(await go.innerText()).startsWith('근무 종료하러 가기') && (await go.getAttribute('href')) === '/me#clock' && (await anim(go)).startsWith('pop 0.25s'), `${one(await go.innerText().catch(() => ''))} ${await anim(go)}`)
    ok("예전 글 '종료를 눌러야 계산돼요'는 그대로", one(await card.innerText()).includes('종료를 눌러야 계산돼요'))
    ok('지난 근무 360px 옆으로 안 밀림', await noSide(w))
    if (SHOTS) {
      await card.evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {})
      await w.waitForTimeout(400)
      await w.screenshot({ path: `${SHOTS}/645-history-go.png` }).catch(() => {})
    }
    await go.click()
    await w.waitForURL((u) => u.pathname === '/me', { timeout: 15000 }).catch(() => {})
    await w.waitForLoadState('networkidle').catch(() => {})
    await w.waitForTimeout(900)
    const inView = await w.locator('[data-clock-main]:visible').first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight }).catch(() => false)
    ok('누르면 내 근무로 가서 근무 종료 버튼이 화면 안에 (/me#clock)', new URL(w.url()).pathname === '/me' && new URL(w.url()).hash === '#clock' && inView && one(await w.locator('[data-clock-main]:visible').first().innerText().catch(() => '')).includes('근무 종료'), `${w.url()} · inView ${inView}`)
    await w.close()

    // 움직임 줄이기 (알림 줄은 '나중에' 상태로 시작)
    const wr = await page(W, { reducedMotion: 'reduce' })
    await wr.addInitScript(() => { try { sessionStorage.setItem('clockout-prompt-later', String(Date.now())) } catch {} })
    await wr.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    const rg = wr.locator(`[data-history-clockout="${J}"]`)
    ok('움직임 줄이기: 버튼은 보이고 톡·깜빡임 없음', (await rg.isVisible()) && (await anim(rg)).startsWith('none') && (await anim(rg.locator('span').first().locator('span').first())).startsWith('none'), await anim(rg))
    await wr.close()

    // 종료를 누르면 카드 버튼 없음
    await rest(`attendance?id=eq.${attId}`, 'PATCH', { clock_out: new Date().toISOString() })
    const w2 = await page(W)
    await w2.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    ok('종료를 누른 뒤엔 카드 버튼 없음', (await w2.locator('[data-history-clockout]').count()) === 0)
    await w2.close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    await rest(`shift_changes?id=eq.${SC}`, 'DELETE').catch(() => {})
    await rest(`attendance?id=eq.${ATT_X}`, 'DELETE').catch(() => {})
    await rest(`attendance?id=eq.${ATT_2}`, 'DELETE').catch(() => {})
    await rest(`jobs?id=eq.${J2}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
    if (keepA) await rest(`attendance?id=eq.${attId}`, 'PATCH', keepA).catch(() => {})
    else await rest(`attendance?id=eq.${attId}`, 'DELETE').catch(() => {})
    await rest(`jobs?id=eq.${J}`, 'PATCH', keepJ).catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch645: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
