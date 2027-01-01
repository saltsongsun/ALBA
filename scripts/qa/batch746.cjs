// ✏️ 묶음 746 (정기 개선 2027-01-01 17:35 KST) — 새 파일
// 기능(근무자 휴대폰 · 출퇴근) · '근무 시작'을 누르고 기다리는 동안 버튼 아래 한 줄 (components/worker.tsx ClockPanel · ClockWait)
//   위치 찾는 중 '📍 현장 위치를 찾는 중이에요 · 최대 10초' → 3초 지나면 '실내라면 창가나 입구 쪽에서 잠시만요'
//   기록 중 '기록하는 중이에요 · 화면을 닫지 마세요' · 끝나면 사라짐 · 기다리는 동안엔 예전 '버튼을 누르면 현장 위치도 함께 기록돼요.' 숨김
//   버튼 아래가 10초(위치 찾기 최대 시간)에 걸쳐 차오름 (움직임 줄이기면 없음) · role=status 아님(aria-live)
// 기능(여러 회사 · 회사별 설정) · 회사 설정 '내 다른 회사 값으로' 채운 뒤 '↩ 되돌리기' (components/admin.tsx FillFromCompany)
//   처음 채우기 전 값으로 · 채운 뒤 손으로 고친 칸은 그대로 · 칩을 이어 눌러도 맨 처음 값으로 · 저장하면 사라짐 · 속하지 않은 회사는 칩 없음
// 디자인 · 글 바뀔 때 0.2초 톡 · 되돌린 칸 회색 테두리 0.3초 · '↩ 원래 값으로 되돌렸어요' 0.25초 톡 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 서버·DB·로그인 규칙은 그대로
// node scripts/qa/batch746.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 4줄은 batch714와 같은 로그인 도우미
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const until = async (fn, ms = 10000) => { for (let t = 0; t < ms; t += 100) { const v = await fn(); if (v) return v; await wait(100) } return null }
const id = (p, n) => `${p}-0000-4000-8000-${(0x7460000 + n).toString(16).padStart(12, '0')}`
const P1 = id('bbbbbbbb', 1), P2 = id('bbbbbbbb', 2) // 근무자 (움직임 그대로 / 움직임 줄이기)
const JG = id('cccccccc', 1)
const MA = id('aaaaaaaa', 1), N1 = id('aaaaaaaa', 2) // 여러 회사 관리자 / 한 회사 관리자
const C2 = id('99999999', 2), C3 = id('99999999', 3), C4 = id('99999999', 4) // 내 다른 회사 둘 / 속하지 않은 회사
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const V = { lat: 37.5, lng: 127.0 }
const WAIT_LOCATE = '📍 현장 위치를 찾는 중이에요 · 최대 10초', WAIT_SLOW = '실내라면 창가나 입구 쪽에서 잠시만요', WAIT_REC = '기록하는 중이에요 · 화면을 닫지 마세요'
const OLD_HINT = '버튼을 누르면 현장 위치도 함께 기록돼요.'

;(async () => {
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const nowIso = new Date().toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const NAME = { [P1]: '기다림746', [P2]: '조용746' }
  for (const [n, uid] of [P1, P2].entries()) await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `0107460000${n + 1}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10700, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 12, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at }
  await rest('jobs', 'POST', { ...jb, ...pay, id: JG, company_id: C1, company: { company_name: c1.company_name }, title: '위치기다림746', created_by: A, status: 'open', start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00', location_name: '기다림행사장746', address: '서울 어딘가 746', lat: V.lat, lng: V.lng, gps_required: true, gps_radius_m: 300, manager_name: '김현장746', manager_phone: '01074609999' })
  const [full] = await rest(`jobs?id=eq.${JG}`)
  let an = 0
  for (const uid of [P1, P2]) await rest('applications', 'POST', { id: id('eeeeeeee', ++an), company_id: C1, job_id: JG, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full, user: { id: uid, name: NAME[uid], phone: '01074600000', photo_at: null, member_type: 'worker' } })

  // 회사 설정: C2·C3 = 내 다른 회사(값이 다름) · C4 = 속하지 않은 회사
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '되돌림둘746', join_code: 'UD7462', seal_image: null, contact_name: '김둘746', contact_phone: '01074602222', default_hourly_wage: 11200, created_at: nowIso })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '되돌림셋746', join_code: 'UD7463', seal_image: null, contact_name: '박셋746', contact_phone: '01074603333', default_hourly_wage: 11300, created_at: nowIso })
  await rest('companies', 'POST', { ...c1, id: C4, company_name: '남의회사746', join_code: 'UD7464', seal_image: null, contact_name: '남의746', contact_phone: '01074604444', default_hourly_wage: 11400, created_at: nowIso })
  await rest('users', 'POST', { ...ua, id: MA, name: '여러회사746', phone: '01074605555', is_super: false })
  await rest('users', 'POST', { ...ua, id: N1, name: '한회사746', phone: '01074606666', is_super: false })
  for (const [company_id, user_id, role] of [[C1, MA, 'admin'], [C2, MA, 'owner'], [C3, MA, 'admin'], [C1, N1, 'admin']]) await rest('company_members', 'POST', { company_id, user_id, role, created_at: nowIso })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion, geoDelay = 0, actionDelay = 0, geo = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(geo ? { geolocation: { latitude: V.lat, longitude: V.lng, accuracy: 20 }, permissions: ['geolocation'] } : {}), ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); localStorage.setItem('install-later', String(Date.now())) } catch {} })
    if (geoDelay)
      await ctx.addInitScript((ms) => {
        const g = navigator.geolocation
        if (!g) return
        const orig = g.getCurrentPosition.bind(g)
        g.getCurrentPosition = (a, c, o) => setTimeout(() => orig(a, c, o), ms)
      }, geoDelay)
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    if (actionDelay)
      await p.route((u) => u.pathname === '/me', async (route) => {
        const r = route.request()
        if (r.method() === 'POST' && r.headers()['next-action']) await wait(actionDelay)
        await route.continue()
      })
    return p
  }
  const waitOf = (p) => p.locator('#today-work [data-clock-wait]').first()
  const hintCount = (p) => p.locator('#today-work p', { hasText: OLD_HINT }).count()

  try {
    // ── 1. 근무자: 위치 찾는 동안 · 3초 뒤 · 기록 중 · 끝 ──
    const w = await mk(P1, { geo: true, geoDelay: 4600, actionDelay: 1600 })
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const main = w.locator('#today-work button[data-clock-main]').first()
    await main.waitFor({ timeout: 15000 }).catch(() => {})
    await main.scrollIntoViewIfNeeded().catch(() => {})
    ok('누르기 전: 기다림 줄 없음 · 예전 안내 한 줄 그대로', (await w.locator('[data-clock-wait]').count()) === 0 && (await hintCount(w)) === 1)
    const t0 = Date.now()
    await main.click()
    await until(async () => (await w.locator('[data-clock-wait="locate"]').count()) > 0, 3000)
    const wl = waitOf(w)
    ok(`위치 찾는 중: '${WAIT_LOCATE}'`, sp(await wl.innerText().catch(() => '')) === WAIT_LOCATE, sp(await wl.innerText().catch(() => '')))
    ok("버튼 글자는 예전 그대로 '위치 확인 중…'", sp(await main.innerText()) === '위치 확인 중…', sp(await main.innerText()))
    ok('기다리는 동안 예전 안내는 숨김 (같은 말 두 번 없음)', (await hintCount(w)) === 0)
    const fill = await w.locator('#today-work button[data-clock-main] [data-locate-fill]').evaluate((el) => { const s = getComputedStyle(el); return { name: s.animationName, dur: s.animationDuration, disp: s.display, tf: s.animationTimingFunction } }).catch(() => null)
    ok('버튼 아래가 10초에 걸쳐 차오름 (grow · linear)', !!fill && fill.name === 'grow' && fill.dur === '10s' && fill.disp !== 'none' && fill.tf === 'linear', JSON.stringify(fill))
    const wa = await wl.evaluate((el) => ({ role: el.getAttribute('role'), live: el.getAttribute('aria-live'), pop: getComputedStyle(el.firstElementChild).animationName, dur: getComputedStyle(el.firstElementChild).animationDuration, h: el.getBoundingClientRect().height }))
    ok('role=status 아님 · aria-live=polite (결과 줄과 섞이지 않게)', wa.role === null && wa.live === 'polite', JSON.stringify(wa))
    ok('글 나타날 때 0.2초 톡 · 360px 한 줄', wa.pop === 'pop' && wa.dur === '0.2s' && wa.h <= 20, JSON.stringify(wa))
    ok('360px 옆으로 안 밀림 (위치 찾는 중)', await noSide(w))
    await until(async () => (await w.locator('[data-clock-wait="slow"]').count()) > 0, 4000)
    const slowAt = Date.now() - t0
    ok(`3초 지나면 '${WAIT_SLOW}'`, sp(await waitOf(w).innerText().catch(() => '')) === WAIT_SLOW && slowAt >= 2900 && slowAt < 4600, `${slowAt}ms · ${sp(await waitOf(w).innerText().catch(() => ''))}`)
    if (SHOTS) {
      await w.evaluate(() => document.querySelectorAll('nav.fixed, header.sticky, [data-bottom-nav]').forEach((el) => (el.style.visibility = 'hidden')))
      const box = await w.evaluate(() => { const a = document.querySelector('#today-work button[data-clock-main]').getBoundingClientRect(), c = document.querySelector('#today-work [data-clock-wait]').getBoundingClientRect(); return { x: 0, y: Math.max(0, a.top - 12), width: 360, height: c.bottom - a.top + 24 } })
      await w.screenshot({ path: `${SHOTS}/746-clock-wait.png`, clip: box }).catch(() => {})
      await w.evaluate(() => document.querySelectorAll('nav.fixed, header.sticky, [data-bottom-nav]').forEach((el) => (el.style.visibility = '')))
    }
    await until(async () => (await w.locator('[data-clock-wait="record"]').count()) > 0, 5000)
    ok(`기록 중: '${WAIT_REC}'`, sp(await waitOf(w).innerText().catch(() => '')) === WAIT_REC, sp(await waitOf(w).innerText().catch(() => '')))
    ok("기록 중엔 버튼 글자 '기록 중…' · 차오름 막대 없음", sp(await main.innerText()) === '기록 중…' && (await w.locator('[data-locate-fill]').count()) === 0, sp(await main.innerText()))
    await until(async () => (await w.locator('[data-clock-wait]').count()) === 0 && !(await main.isDisabled().catch(() => true)), 10000)
    await wait(400)
    ok('끝나면 기다림 줄 사라짐 · 근무 시작됨 (버튼이 근무 종료로)', (await w.locator('[data-clock-wait]').count()) === 0 && sp(await main.innerText()) === '근무 종료', sp(await main.innerText()))
    const [att] = await rest(`attendance?user_id=eq.${P1}&job_id=eq.${JG}`)
    ok('출근 기록이 남음 (서버 규칙 그대로)', !!att?.clock_in, JSON.stringify(att ? { in: !!att.clock_in } : null))

    // ── 2. 움직임 줄이기: 막대 없음 · 글은 그대로 · 톡 없음 ──
    const r = await mk(P2, { geo: true, geoDelay: 1800, reducedMotion: 'reduce' })
    await r.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const rm = r.locator('#today-work button[data-clock-main]').first()
    await rm.waitFor({ timeout: 15000 }).catch(() => {})
    await rm.scrollIntoViewIfNeeded().catch(() => {})
    await rm.click()
    await until(async () => (await r.locator('[data-clock-wait="locate"]').count()) > 0, 3000)
    const rf = await r.locator('[data-locate-fill]').evaluate((el) => getComputedStyle(el).display).catch(() => 'none')
    const rp = await waitOf(r).evaluate((el) => getComputedStyle(el.firstElementChild).animationName).catch(() => '?')
    ok('움직임 줄이기: 차오름 막대 안 보임 · 글은 보임 · 톡 없음', rf === 'none' && sp(await waitOf(r).innerText().catch(() => '')) === WAIT_LOCATE && rp === 'none', `${rf} · ${rp}`)
    await until(async () => (await r.locator('[data-clock-wait]').count()) === 0 && !(await rm.isDisabled().catch(() => true)), 12000)

    // ── 3. 회사 설정 '되돌리기' ──
    const pg = async (uid, opts = {}) => {
      const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
      await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
      await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
      const p = await ctx.newPage()
      p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
      return p
    }
    const open = async (p) => {
      await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
      await p.locator('main h1').first().waitFor({ timeout: 15000 }).catch(() => {})
    }
    const val = (p, n) => p.locator(`#settings-form input[name=${n}]`).inputValue()
    const vals = async (p) => ({ name: await val(p, 'contact_name'), phone: await val(p, 'contact_phone'), wage: await val(p, 'default_hourly_wage') })

    const one1 = await pg(N1)
    await open(one1)
    ok('한 회사 관리자: 다른 회사 줄·되돌리기 없음', (await one1.locator('[data-fill-from]').count()) === 0 && (await one1.locator('[data-fill-undo]').count()) === 0)

    const m = await pg(MA)
    await open(m)
    const chips = await m.locator('[data-fill-company]').evaluateAll((els) => els.map((e) => e.getAttribute('data-fill-company')))
    ok('칩은 내 다른 회사(C2·C3)만 · 속하지 않은 회사(C4)는 없음', chips.includes(C2) && chips.includes(C3) && !chips.includes(C4), JSON.stringify(chips))
    const before = await vals(m)
    ok('채우기 전엔 되돌리기 없음', (await m.locator('[data-fill-undo]').count()) === 0)
    await m.locator(`[data-fill-company="${C2}"]`).click()
    await wait(80)
    const undo = m.locator('[data-fill-undo]')
    ok("채우면 ✓ 줄 글은 예전 그대로 + 옆에 '↩ 되돌리기'", sp(await m.locator('[data-fill-done]').innerText().catch(() => '')) === '✓ 되돌림둘746 값으로 채웠어요 · 저장해야 바뀌어요' && sp(await undo.innerText().catch(() => '')) === '↩ 되돌리기')
    const filled = await vals(m)
    ok('C2 값으로 채워짐 (담당자·시급)', filled.name === '김둘746' && filled.wage === '11200' && filled.phone !== before.phone)
    ok('360px 옆으로 안 밀림 (되돌리기 줄)', await noSide(m))
    if (SHOTS) {
      const sec = m.locator('[data-fill-from]')
      await sec.scrollIntoViewIfNeeded().catch(() => {})
      await m.evaluate(() => document.querySelectorAll('nav.fixed, header.sticky, [data-unsaved]').forEach((el) => (el.style.visibility = 'hidden')))
      const bx = await sec.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top - 10), width: 360, height: r.height + 20 } })
      await m.screenshot({ path: `${SHOTS}/746-fill-undo.png`, clip: bx }).catch(() => {})
      await m.evaluate(() => document.querySelectorAll('nav.fixed, header.sticky, [data-unsaved]').forEach((el) => (el.style.visibility = '')))
    }
    await undo.click()
    await wait(60)
    const ring = await m.locator('#settings-form input[name=contact_name]').evaluate((el) => el.getAnimations().map((x) => x.effect?.getTiming().duration))
    const back = await vals(m)
    ok('되돌리면 세 칸 모두 처음 값으로', JSON.stringify(back) === JSON.stringify(before))
    ok('되돌린 칸에 회색 테두리 0.3초 한 번', JSON.stringify(ring) === '[300]', JSON.stringify(ring))
    const ud = m.locator('[data-fill-undone]')
    ok("'↩ 원래 값으로 되돌렸어요' 0.25초 톡 · ✓ 줄·되돌리기는 사라짐", sp(await ud.innerText().catch(() => '')) === '↩ 원래 값으로 되돌렸어요' && (await ud.evaluate((el) => getComputedStyle(el).animationDuration).catch(() => '')) === '0.25s' && (await m.locator('[data-fill-done]').count()) === 0 && (await undo.count()) === 0)
    await wait(300)
    ok('처음 값으로 돌아오면 저장 바도 사라짐', (await m.locator('[data-unsaved]').count()) === 0, String(await m.locator('[data-unsaved]').count()))

    // 손으로 고친 칸은 그대로
    await m.locator(`[data-fill-company="${C2}"]`).click()
    await m.locator('#settings-form input[name=contact_name]').fill('손으로746')
    await m.locator('[data-fill-undo]').click()
    await wait(60)
    const kept = await vals(m)
    ok('채운 뒤 손으로 고친 칸(담당자)은 그대로 · 나머지(연락처·시급)만 처음 값', kept.name === '손으로746' && kept.phone === before.phone && kept.wage === before.wage, JSON.stringify({ name: kept.name, wage: kept.wage, phoneSame: kept.phone === before.phone }))
    await m.locator('#settings-form input[name=contact_name]').fill(before.name)

    // 칩을 이어 눌러도 맨 처음 값으로
    await m.locator(`[data-fill-company="${C2}"]`).click()
    await m.locator(`[data-fill-company="${C3}"]`).click()
    ok('이어 누르면 마지막 회사(C3) 값 + ✓ 줄 C3', (await val(m, 'contact_name')) === '박셋746' && sp(await m.locator('[data-fill-done]').innerText().catch(() => '')).startsWith('✓ 되돌림셋746 값으로'))
    await m.locator('[data-fill-undo]').click()
    ok('되돌리면 C2 값이 아니라 맨 처음 값으로', JSON.stringify(await vals(m)) === JSON.stringify(before))

    // 값이 같은 칸만 있으면 되돌리기 없음 (바뀐 칸 없음) → C2 채운 뒤 저장하면 되돌리기 사라짐
    await m.locator(`[data-fill-company="${C2}"]`).click()
    await wait(300)
    await m.locator('[data-unsaved] button[form=settings-form]').click()
    await m.locator('[data-saved-toast]').waitFor({ timeout: 15000 }).catch(() => {})
    await wait(500)
    ok('저장하면 되돌리기는 사라짐 (저장한 값을 되돌리지 않게)', (await m.locator('[data-fill-undo]').count()) === 0)
    const [c1after] = await rest(`companies?id=eq.${C1}`)
    const [c2after] = await rest(`companies?id=eq.${C2}`)
    ok('저장은 지금 회사만 바뀜 · C2는 그대로', c1after.contact_name === '김둘746' && c2after.contact_name === '김둘746' && c2after.default_hourly_wage === 11200)
    await rest(`companies?id=eq.${C1}`, 'PATCH', { contact_name: c1.contact_name, contact_phone: c1.contact_phone, default_hourly_wage: c1.default_hourly_wage })

    // ── 4. 움직임 줄이기: 되돌린 칸 테두리 없음 · 줄 톡 없음 ──
    const mr = await pg(MA, { reducedMotion: 'reduce' })
    await open(mr)
    const b0 = await vals(mr)
    await mr.locator(`[data-fill-company="${C2}"]`).click()
    await mr.locator('[data-fill-undo]').click()
    await wait(60)
    const rr = await mr.locator('#settings-form input[name=contact_name]').evaluate((el) => el.getAnimations().length)
    const ra = await mr.locator('[data-fill-undone]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
    ok('움직임 줄이기: 값은 되돌아오고 테두리·톡 없음', JSON.stringify(await vals(mr)) === JSON.stringify(b0) && rr === 0 && ra === 'none', `${rr} · ${ra}`)

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
