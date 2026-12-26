// 묶음 634 (정기 개선 2026-12-24 12:35 UTC · 12/24 21:35 KST)
// 디자인 · 홈: 오늘 근무 카드가 '근무 종료를 아직 안 눌렀어요'를 보여 주면, 같은 근무를 가리키는 맨 위 빨간 안내(⏰ 종료 시각이 지났어요)는 홈에서만 숨김
//   (같은 말이 세 번 보이던 것 → 카드 하나) · 다른 화면의 맨 위 안내는 그대로
//   담당자가 근무 종료 버튼을 보냈으면 '담당자가 기다려요 · HH:MM'을 카드로 옮김 (0.25초 톡 · 맨 위 안내에만 있던 말이 사라지지 않게)
//   다른 근무(어제 안 누른 근무)를 가리키는 안내는 홈에서도 그대로 보임
// 기능(여러 회사) · 확정된 근무가 회사 두 곳 이상이면 오늘 근무 카드 제목 앞에 회사 짧은 이름 ('테스트 · 공고 제목') · 한 회사만이면 그대로
//   대기·취소·거절된 다른 회사 지원은 안 셈 · 이 회사 공고 모음(?co=)에서는 안 보임 · 내 지원만
// 움직임 0.25초 톡 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림 · 카드 글이 줄 밖으로 안 나감
// node scripts/qa/batch634.cjs <default 앱> <default 가짜> <shots>
// (도움 줄 4개는 다른 묶음과 같음)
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6340000 + n).toString(16).padStart(12, '0')}`
// C2: 둘째634 (W가 다음 주 근무 확정) · C3: 셋째634 (W 지원 대기 · 취소만)
// Y: 어제 근무(JY)를 아직 종료 안 누름 + 오늘 근무(JT)는 아직 시작 전
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const Y = id('bbbbbbbb', 1)
const [JF, JG, JH, JY, JT] = [1, 2, 3, 4, 5].map((n) => id('cccccccc', n))
const APPS = Array.from({ length: 8 }, (_, i) => id('11111111', i + 1))
const ATT_Y = id('eeeeeeee', 1)
const NUDGE = 6340001
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kstDay = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10)
const hm = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(11, 16)
const today = kstDay(Date.now())
const iso = (ms) => new Date(ms).toISOString()
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [wApp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [wAtt] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  // 준비: 오늘 근무가 00:00~00:01이라 종료 시각이 이미 지남 · W는 아직 근무 중 · 서류는 다 서명 (서명 안내가 먼저 나오지 않게)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_time: '00:00:00', end_time: '00:01:00' })
  await rest(`signed_docs?user_id=eq.${W}`, 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
  // 출근은 2시간 전 (담당자 안내는 출근 뒤에 온 것만 셈)
  const clockIn = iso(Date.now() - 2 * 3600e3)
  await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`, 'PATCH', { clock_in: clockIn, clock_out: null, work_date: today, sched_start: null, sched_end: null })
  for (const [co, name, code] of [[C2, '주식회사 둘째634', 'ZZZZ6341'], [C3, '셋째634', 'ZZZZ6342']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const day = (n) => kstDay(Date.now() + n * 864e5)
  for (const [jid, co, cname, title, s, e, st, et] of [
    [JF, C2, '주식회사 둘째634', '둘째회사 다음주634', day(7), day(7), '09:00:00', '18:00:00'],
    [JG, C3, '셋째634', '셋째 대기634', day(8), day(8), '09:00:00', '18:00:00'],
    [JH, C3, '셋째634', '셋째 취소634', day(9), day(9), '09:00:00', '18:00:00'],
    [JY, C1, c1.company_name, '어제 안누름634', day(-1), day(-1), '00:00:00', '00:01:00'],
    [JT, C1, c1.company_name, '오늘 늦은634', today, today, '23:58:00', '23:59:00'],
  ]) {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: cname }, title, event_name: null, status: 'open', start_date: s, end_date: e, start_time: st, end_time: et, audience: 'worker', created_at: at })
  }
  // 가짜 DB는 함께 읽는 공고(job)·사람(user)을 줄에 담아 둠 → 새로 만든 공고 그대로 담기
  const full = {}
  for (const jid of [JF, JG, JH, JY, JT]) full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
  const yRow = { ...uw, id: Y, name: '어제634', phone: '01063400001', nickname: null, created_at: at }
  await rest('users', 'POST', yRow)
  const app = (i, jid, co, uid, status) => rest('applications', 'POST', { ...wApp, id: APPS[i], company_id: co, job_id: jid, user_id: uid, status, available_dates: null, position: null, decided_at: at, created_at: at, user: uid === Y ? yRow : wApp.user, job: full[jid] })
  await app(0, JG, C3, W, 'applied')
  await app(1, JH, C3, W, 'cancelled')
  await app(2, JY, C1, Y, 'approved')
  await app(3, JT, C1, Y, 'approved')
  const yIn = Date.now() - 864e5 - 3600e3
  await rest('attendance', 'POST', { ...wAtt, id: ATT_Y, company_id: C1, job_id: JY, user_id: Y, work_date: kstDay(Date.now() - 864e5), clock_in: iso(yIn), clock_out: null, sched_start: null, sched_end: null, job: full[JY] })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = (p, name, sel) => (SHOTS ? (sel ? p.locator(sel).first().screenshot({ path: `${SHOTS}/${name}.png` }) : p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false })).catch(() => {}) : null)
  const prompt = (p) => p.locator('[data-clockout-prompt]')
  const hero = (p) => p.locator('[data-today-hero]')
  const goHome = async (p, q = '') => { await p.goto(`${D}/${q}`, { waitUntil: 'networkidle' }); await hero(p).waitFor({ timeout: 15000 }).catch(() => {}); await p.waitForTimeout(500) }
  const shown = (loc) => loc.first().isVisible().catch(() => false)

  try {
    // ── 1. 홈: 맨 위 빨간 안내는 숨기고 오늘 근무 카드 하나로 ──
    const w = await mk(W)
    await goHome(w)
    ok('홈: 오늘 근무 카드 있음 · 상태 근무 중 · 종료 지남', (await hero(w).count()) === 1 && (await hero(w).getAttribute('data-today-state')) === 'working' && (await hero(w).getAttribute('data-today-out-late')) !== null)
    const label = one(await w.locator('[data-today-label]').innerText().catch(() => ''))
    ok("카드 글 '근무 종료를 아직 안 눌렀어요' 그대로", label === '근무 종료를 아직 안 눌렀어요', label)
    ok('맨 위 안내 상자는 그 공고 표시(data-clockout-job)를 달고 있음', (await w.locator(`[data-clockout-job="${J}"]`).count()) === 1)
    ok('홈에서는 맨 위 빨간 안내가 안 보임 (카드가 같은 말을 보여 줌)', !(await shown(prompt(w))))
    const lab = await w.locator('[data-today-label]').evaluate((e) => e.scrollWidth <= e.clientWidth + 1).catch(() => false)
    ok("360px: 카드 글 '근무 종료를 아직 안 눌렀어요'가 잘리지 않음", lab)
    ok("담당자 안내가 없으면 '기다려요' 줄 없음", (await w.locator('[data-today-out-asked]').count()) === 0)
    ok('카드를 누르면 근무 종료 버튼으로 (/me#clock)', (await hero(w).getAttribute('href')) === '/me#clock')
    const homeText = one(await w.locator('main').innerText().catch(() => ''))
    ok("홈에 '종료 시각(00:01)이 지났어요'가 안 보임 (같은 말 두 번 없음)", !(await w.locator('text=종료 시각(00:01)이 지났어요').first().isVisible().catch(() => false)), homeText.slice(0, 120))
    ok('360px: 옆으로 안 밀림 (홈)', await noSide(w))
    await shot(w, '634-1-home')

    // ── 2. 다른 화면에서는 맨 위 안내 그대로 ──
    for (const path of ['/me/history', '/community']) {
      await w.goto(`${D}${path}`, { waitUntil: 'networkidle' })
      await prompt(w).waitFor({ timeout: 15000 }).catch(() => {})
      const t = one(await prompt(w).innerText().catch(() => ''))
      ok(`${path}: 맨 위 안내 '⏰ 종료 시각(00:01)이 지났어요' 그대로 보임`, (await shown(prompt(w))) && t.includes('종료 시각(00:01)이 지났어요'), t.slice(0, 80))
    }
    await shot(w, '634-2-other-screen')
    // 홈으로 돌아오면 다시 숨김 (다른 화면 갔다 와도)
    await w.locator('a[href="/"]').first().click().catch(() => w.goto(`${D}/`))
    await hero(w).waitFor({ timeout: 15000 }).catch(() => {})
    await w.waitForTimeout(600)
    ok('아래 메뉴로 홈에 돌아오면 다시 카드 하나 (맨 위 안내 안 보임)', (await hero(w).count()) === 1 && !(await shown(prompt(w))))
    await w.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    await prompt(w).waitFor({ timeout: 15000 }).catch(() => {})
    ok('홈에서 다른 화면으로 가면 맨 위 안내가 다시 보임', await shown(prompt(w)))

    // ── 3. 담당자가 근무 종료 버튼을 보냈으면 카드에 그 시각 ──
    const askAt = Date.now() - 5 * 60e3
    await rest('messages', 'POST', { id: NUDGE, thread_user_id: W, sender_id: A, from_admin: true, job_id: J, company_id: C1, body: `🏁 근무 종료 확인\n${base.title} · 일이 끝났으면 근무 종료를 눌러 주세요`, read_at: null, created_at: iso(askAt) })
    await goHome(w)
    const asked = w.locator('[data-today-out-asked]')
    const askedT = one(await asked.innerText().catch(() => ''))
    ok(`카드에 '담당자가 기다려요 · ${hm(askAt)}'`, askedT === `담당자가 기다려요 · ${hm(askAt)}`, askedT)
    ok('그래도 맨 위 안내는 홈에서 안 보임 · 카드 글 그대로', !(await shown(prompt(w))) && one(await w.locator('[data-today-label]').innerText().catch(() => '')) === '근무 종료를 아직 안 눌렀어요')
    const askA = await asked.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => ['?', '?'])
    ok("'기다려요' 줄 0.25초 톡", askA[0] === 'pop' && askA[1] === '0.25s', askA.join(' '))
    const geo = await hero(w).evaluate((h) => {
      const r = h.getBoundingClientRect()
      const kids = [...h.querySelectorAll('[data-today-label], [data-today-time], [data-today-out-asked]')].map((e) => e.getBoundingClientRect())
      const a = h.querySelector('[data-today-out-asked]')
      return { inside: kids.every((k) => k.left >= r.left - 0.5 && k.right <= r.right + 0.5), full: !!a && a.scrollWidth <= a.clientWidth + 1, h: Math.round(r.height) }
    })
    ok('360px: 카드 글이 카드 안 · 기다려요 줄이 잘리지 않음', geo.inside && geo.full, JSON.stringify(geo))
    ok('360px: 옆으로 안 밀림 (기다려요 줄)', await noSide(w))
    await hero(w).scrollIntoViewIfNeeded()
    await shot(w, '634-3-asked')
    await w.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    await prompt(w).waitFor({ timeout: 15000 }).catch(() => {})
    ok("다른 화면 맨 위 안내에는 예전처럼 '담당자가 근무 종료를 기다려요'", one(await w.locator('[data-clockout-asked]').innerText().catch(() => '')).includes('담당자가 근무 종료를 기다려요'))

    // ── 4. 움직임 줄이기 ──
    const wr = await mk(W, { reduce: true })
    await goHome(wr)
    const ra = await wr.locator('[data-today-out-asked]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    ok('움직임 줄이기: 기다려요 줄 톡 없음', ra === 'none', ra)
    await rest(`messages?id=eq.${NUDGE}`, 'DELETE')

    // ── 5. 다른 근무를 가리키는 안내는 홈에서도 그대로 ──
    const y = await mk(Y)
    await goHome(y)
    ok('Y: 오늘 근무 카드는 오늘 근무(시작 전)', (await hero(y).getAttribute('data-today-state')) === 'before' && one(await hero(y).innerText().catch(() => '')).includes('오늘 늦은634'))
    await prompt(y).waitFor({ timeout: 15000 }).catch(() => {})
    const yt = one(await prompt(y).innerText().catch(() => ''))
    ok("Y: 어제 근무의 맨 위 안내는 홈에서도 보임 ('어제 안누름634')", (await shown(prompt(y))) && yt.includes('어제 안누름634'), yt.slice(0, 90))
    ok('Y: 카드에 기다려요 줄 없음', (await y.locator('[data-today-out-asked]').count()) === 0)
    await shot(y, '634-5-other-job')

    // ── 6. 여러 회사: 카드 제목 앞에 회사 짧은 이름 ──
    // 처음엔 W 확정이 테스트(C1)뿐 (셋째는 대기·취소) → 이름 없음
    await goHome(w)
    ok('확정 근무가 한 회사뿐(다른 회사는 대기·취소): 카드 제목 앞 회사 이름 없음', (await w.locator('[data-today-co]').count()) === 0)
    // 둘째 회사 다음 주 근무 확정 → 회사 두 곳
    await app(4, JF, C2, W, 'approved')
    await goHome(w)
    const co = w.locator('[data-today-co]')
    const coT = one(await co.innerText().catch(() => ''))
    const core = coT.replace(/\s*·$/, '')
    ok(`확정 근무가 두 회사: 제목 앞에 '${core} ·' (오늘 근무 회사 짧은 이름)`, (await co.count()) === 1 && coT.endsWith('·') && core.length > 0 && c1.company_name.includes(core) && !/주식회사|\(주\)/.test(core), coT)
    ok('둘째 회사 이름은 오늘 카드에 안 붙음 (오늘 근무 회사만)', !one(await hero(w).innerText().catch(() => '')).includes('둘째634'))
    const tg = await hero(w).evaluate((h) => {
      const t = h.querySelector('[data-today-co]')?.parentElement
      const r = h.getBoundingClientRect()
      const tr = t?.getBoundingClientRect()
      return { inside: !!tr && tr.left >= r.left - 0.5 && tr.right <= r.right + 0.5, oneLine: !!t && t.scrollHeight <= t.clientHeight + 2 }
    })
    ok('360px: 제목 줄이 카드 안 · 한 줄 (길면 … 로)', tg.inside && tg.oneLine, JSON.stringify(tg))
    ok('360px: 옆으로 안 밀림 (회사 이름)', await noSide(w))
    await hero(w).scrollIntoViewIfNeeded()
    await shot(w, '634-6-multi-co')
    // 이 회사 공고 모음(?co=)에서는 이 회사 것만 세니까 이름 없음
    await goHome(w, `?co=${C1}`)
    ok('이 회사 공고 모음(?co=): 회사 이름 안 붙음', (await hero(w).count()) === 0 || (await w.locator('[data-today-co]').count()) === 0)
    // 자료 분리: 다른 근무자(Y)는 회사 한 곳 → 이름 없음 · W의 둘째 근무가 Y 화면에 안 보임
    await goHome(y)
    // (둘째 공고는 누구나 보는 공고 목록에는 원래 보임 → 오늘 근무 카드만 확인)
    ok('Y(한 회사): 오늘 근무 카드에 회사 이름 없음 · 둘째634 안 붙음', (await y.locator('[data-today-co]').count()) === 0 && !one(await hero(y).innerText().catch(() => '')).includes('둘째634'))
    // 둘째 회사 근무 취소 → 다시 한 회사
    await rest(`applications?id=eq.${APPS[4]}`, 'PATCH', { status: 'cancelled' })
    await goHome(w)
    ok('둘째 회사 근무를 취소하면 다시 이름 없음', (await w.locator('[data-today-co]').count()) === 0)

    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e?.message ?? e).slice(0, 200))
  } finally {
    await b.close()
    // 정리: 이 묶음이 만든 자료만 지우고 공고 시간은 되돌림
    await rest(`messages?id=eq.${NUDGE}`, 'DELETE')
    for (const a of APPS) await rest(`applications?id=eq.${a}`, 'DELETE')
    await rest(`attendance?id=eq.${ATT_Y}`, 'DELETE')
    for (const j of [JF, JG, JH, JY, JT]) await rest(`jobs?id=eq.${j}`, 'DELETE')
    for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE')
    await rest(`users?id=eq.${Y}`, 'DELETE')
    await rest(`jobs?id=eq.${J}`, 'PATCH', { start_time: base.start_time, end_time: base.end_time })
    if (wAtt) await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`, 'PATCH', { clock_in: wAtt.clock_in, clock_out: wAtt.clock_out, work_date: wAtt.work_date, sched_start: wAtt.sched_start ?? null, sched_end: wAtt.sched_end ?? null })
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})()
