// 묶음 539 (✏️ 정기 개선 2026-12-11 18:35 KST)
// 기능 · 회사 설정 '상시 근로자 5인 이상 사업장' 체크 아래 지난 30일 기록 (어제까지 · 앱 출근 기록만)
//   · 날짜마다 일한 사람 수 막대 30개 (5명 이상은 파란 막대 · 점선이 5명 높이) · '지난 30일 일한 날 n일 · 5명 이상 n일'
//   · 같은 날 같은 사람이 공고 두 개에서 일해도 1명 · 오늘·31일 전 기록은 안 셈
//   · 5명 이상인 날이 일한 날의 절반을 넘는데 체크가 꺼져 있으면 '5인 이상 사업장일 수 있어요 · 체크하기'
//     → 누르면 체크만 켜짐 (저장 바가 뜸 · 저장 전엔 서버 값 그대로) · 다시 끄면 다시 보임 · 저장하면 사라짐
//   · 이 회사 기록만 (다른 회사 대표는 제 회사 숫자만 · 기록 없는 회사는 아무것도 안 보임)
// 기능 · 공고 작성: 회사가 '5인 이상'인데 시급제 공고에서 연장·야간 가산수당을 끄면 한 줄 + '다시 켜기'
//   · 일급제·5인 미만 회사는 없음 · 고칠 때 이미 꺼진 공고면 처음부터 보임
// 디자인 · 막대 0.25초에 아래에서 자라남 · 경고·체크 완료 줄 0.25초 톡 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch539.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5390000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2), M2 = id('aaaaaaaa', 1), M3 = id('aaaaaaaa', 2)
const J2 = id('cccccccc', 1), J3 = id('cccccccc', 2), JX = id('cccccccc', 3)
const U = Array.from({ length: 8 }, (_, i) => id('bbbbbbbb', i + 1))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)

;(async () => {
  // 자정 바로 앞이면 '어제까지 30일'이 테스트 중에 바뀜 → 넘어갈 때까지 기다림
  while (kHM() >= '23:55') await new Promise((r) => setTimeout(r, 15000))
  const at = new Date(Date.now() - 5 * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const job = (o) => ({ ...jb, company_id: C1, status: 'open', hidden_fields: [], required_docs: [], attendance: [], applications: [], created_at: at, ...o })
  let attN = 0
  const att = (jobId, user, d) => rest('attendance', 'POST', { id: id('eeeeeeee', ++attN), job_id: jobId, user_id: user, work_date: d, clock_in: `${d}T00:00:00Z`, clock_out: `${d}T09:00:00Z`, source: 'app', confirmed: true, paid: false, extra_pay: 0, deduction: 0, created_at: at, updated_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const anim = (l) => l.evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName} ${s.animationDuration}` }).catch(() => '')
  const settings = async (p) => {
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    await p.locator('input[name=workplace_5plus]').waitFor({ timeout: 15000 }).catch(() => {})
  }
  const box = (p) => p.locator('input[name=workplace_5plus]')
  const hintShot = async (p, name) => {
    if (!SHOTS) return
    const r = await p.evaluate(() => {
      const lab = document.querySelector('input[name=workplace_5plus]')?.closest('label')
      const end = document.querySelector('[data-five-plus]') ?? lab
      if (!lab || !end) return null
      lab.scrollIntoView({ block: 'center' })
      const a = lab.getBoundingClientRect(), z = end.getBoundingClientRect()
      return { x: 0, y: Math.max(0, a.top - 12), width: innerWidth, height: Math.min(innerHeight, z.bottom - a.top + 24) }
    })
    if (r) await p.screenshot({ path: `${SHOTS}/${name}`, clip: r }).catch(() => {})
  }
  const jobForm = async (p, path) => {
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    await p.locator('input[name=premium_enabled]').waitFor({ state: 'attached', timeout: 15000 }).catch(() => {})
    // '급여' 접힌 칸 열기
    await p.evaluate(() => { const d = document.querySelector('input[name=premium_enabled]')?.closest('details'); if (d) d.open = true })
    await p.waitForTimeout(350)
  }
  const prem = (p) => p.locator('input[name=premium_enabled]')

  try {
    // ── 0. 지난 30일 기록이 없으면(오늘 기록만) 아무것도 안 보임 ──
    await rest(`companies?id=eq.${C1}`, 'PATCH', { workplace_5plus: false })
    const a0 = await mk(A)
    await settings(a0)
    ok('기록 없음(오늘만): 막대·줄 없음', (await box(a0).count()) === 1 && (await a0.locator('[data-five-plus]').count()) === 0)
    await a0.context().close()

    // ── 기록 만들기 ──
    // 우리 회사(C1): 어제~7일 전 6명씩 · 8~10일 전 2명씩 = 일한 날 10일 · 5명 이상 7일
    //   어제는 U0이 다른 공고(J2)에서도 일함 → 그래도 6명 · 오늘 · 31일 전 기록은 안 셈
    await rest('jobs', 'POST', job({ id: J2, title: '둘째 공고539', start_date: kday(-1), end_date: kday(-1) }))
    for (let d = 1; d <= 7; d++) for (let u = 0; u < 6; u++) await att(J, U[u], kday(-d))
    for (let d = 8; d <= 10; d++) for (let u = 0; u < 2; u++) await att(J, U[u], kday(-d))
    await att(J2, U[0], kday(-1))
    for (let u = 0; u < 7; u++) await att(J, U[u], kday(-31))
    for (let u = 1; u < 7; u++) await att(J2, U[u], kday(0))
    // 다른 회사 C2 (대표 M2): 어제·2일 전 8명 · 3~5일 전 2명 = 일한 날 5일 · 5명 이상 2일 (절반 안 넘음)
    await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째오삼구', verified: true, seal_image: null, join_code: 'ZZZZ5391', workplace_5plus: false, created_at: at })
    await rest('companies', 'POST', { ...c1, id: C3, company_name: '주식회사 셋째오삼구', verified: true, seal_image: null, join_code: 'ZZZZ5392', workplace_5plus: false, created_at: at })
    await rest('users', 'POST', { ...ua, id: M2, name: '둘째대표539', phone: '01053900001', is_super: false })
    await rest('users', 'POST', { ...ua, id: M3, name: '셋째대표539', phone: '01053900002', is_super: false })
    await rest('company_members', 'POST', { company_id: C2, user_id: M2, role: 'owner', created_at: at })
    await rest('company_members', 'POST', { company_id: C3, user_id: M3, role: 'owner', created_at: at })
    await rest('jobs', 'POST', job({ id: JX, company_id: C2, company: { company_name: '주식회사 둘째오삼구' }, title: '둘째회사 공고539', start_date: kday(-1), end_date: kday(-1) }))
    for (let d = 1; d <= 2; d++) for (let u = 0; u < 8; u++) await att(JX, U[u], kday(-d))
    for (let d = 3; d <= 5; d++) for (let u = 0; u < 2; u++) await att(JX, U[u], kday(-d))

    // ── 1. 회사 설정: 막대 30개 · 한 줄 · '체크하기' ──
    const a = await mk(A)
    await settings(a)
    const fp = a.locator('[data-five-plus]')
    ok('막대·줄이 보임 (일한 날 10 · 5명 이상 7)', (await fp.getAttribute('data-worked').catch(() => '')) === '10' && (await fp.getAttribute('data-five').catch(() => '')) === '7', `${await fp.getAttribute('data-worked').catch(() => '')} / ${await fp.getAttribute('data-five').catch(() => '')}`)
    const bars = a.locator('[data-five-bars] > span[data-day]')
    ok('막대 30개 (어제까지 30일)', (await bars.count()) === 30 && (await bars.first().getAttribute('data-day')) === kday(-30) && (await bars.last().getAttribute('data-day')) === kday(-1), `${await bars.count()}`)
    const ns = await bars.evaluateAll((s) => s.map((e) => [e.getAttribute('data-day'), +e.getAttribute('data-n'), e.className.includes('bg-brand-500')]))
    ok('5명 이상 파란 막대 7개', ns.filter((x) => x[2]).length === 7 && ns.filter((x) => x[1] >= 5).length === 7)
    ok('같은 날 같은 사람(공고 두 개)은 1명: 어제 6명', ns.find((x) => x[0] === kday(-1))?.[1] === 6, JSON.stringify(ns.find((x) => x[0] === kday(-1))))
    ok('8~10일 전 2명 · 11일 전부터는 0명', ns.find((x) => x[0] === kday(-8))?.[1] === 2 && ns.filter((x) => x[1] === 0).length === 20)
    ok('5명 높이 점선', (await a.locator('[data-five-line]').count()) === 1)
    ok("읽어 주는 글 '지난 30일 일한 날 10일 중 5명 이상 7일'", (await a.locator('[data-five-bars]').getAttribute('aria-label').catch(() => '')) === '지난 30일 일한 날 10일 중 5명 이상 7일')
    ok("한 줄 '지난 30일 일한 날 10일 · 5명 이상 7일 · 앱 출근 기록만'", one(await a.locator('[data-five-plus-line]').textContent().catch(() => '')) === '지난 30일 일한 날 10일 · 5명 이상 7일 · 앱 출근 기록만', one(await a.locator('[data-five-plus-line]').textContent().catch(() => '')))
    const warn = a.locator('[data-five-plus-warn]')
    ok("체크가 꺼져 있음 → '5인 이상 사업장일 수 있어요 · 체크하기'", (await box(a).isChecked()) === false && (await warn.count()) === 1 && one(await warn.textContent().catch(() => '')).startsWith('5인 이상 사업장일 수 있어요'))
    ok('경고 줄 0.25초 톡', (await anim(warn)) === 'pop 0.25s', await anim(warn))
    ok('막대 0.25초에 자라남', (await anim(bars.first())).startsWith('grow-up 0.25s'), await anim(bars.first()))
    ok('360px 옆으로 안 밀림 (설정)', await noSide(a))
    const lineBox = await a.locator('[data-five-plus-line]').evaluate((el) => { const r = el.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), vw: innerWidth } }).catch(() => null)
    ok('줄이 화면 안', !!lineBox && lineBox.l >= 0 && lineBox.r <= lineBox.vw, JSON.stringify(lineBox))
    await hintShot(a, '539-settings-warn.png')

    // 체크하기 → 체크만 켜짐 · 저장 바 · 서버는 아직 그대로
    await a.locator('[data-five-plus-check]').click()
    await a.waitForTimeout(300)
    ok('체크하기 → 체크 켜짐 · 경고 사라짐', (await box(a).isChecked()) === true && (await warn.count()) === 0)
    ok("'✓ 체크했어요 · 저장해야 바뀌어요' (0.25초 톡)", one(await a.locator('[data-five-plus-done]').textContent().catch(() => '')) === '✓ 체크했어요 · 저장해야 바뀌어요' && (await anim(a.locator('[data-five-plus-done]'))) === 'pop 0.25s', await anim(a.locator('[data-five-plus-done]')))
    ok('저장 바가 뜸', (await a.locator('[data-unsaved]').count()) >= 1)
    ok('저장 전: 서버 값은 그대로 (꺼짐)', ((await rest(`companies?id=eq.${C1}`))?.[0]?.workplace_5plus) === false)
    await hintShot(a, '539-settings-done.png')
    // 직접 끄면 경고가 다시
    await box(a).click()
    await a.waitForTimeout(250)
    ok('다시 끄면 경고가 다시 · 완료 줄 사라짐', (await warn.count()) === 1 && (await a.locator('[data-five-plus-done]').count()) === 0)
    await a.locator('[data-five-plus-check]').click()
    await a.getByRole('button', { name: '설정 저장' }).last().click()
    const saved = await a.getByText('저장했습니다.').first().waitFor({ timeout: 15000 }).then(() => true, () => false)
    ok('저장 → 서버 값 켜짐', saved && ((await rest(`companies?id=eq.${C1}`))?.[0]?.workplace_5plus) === true)
    await settings(a)
    ok('다시 열면: 막대는 그대로 · 경고 없음', (await a.locator('[data-five-plus]').count()) === 1 && (await box(a).isChecked()) && (await a.locator('[data-five-plus-warn]').count()) === 0)
    await a.context().close()

    // ── 2. 움직임 줄이기: 막대·경고 움직임 없음 ──
    await rest(`companies?id=eq.${C1}`, 'PATCH', { workplace_5plus: false })
    const rm = await mk(A, { reducedMotion: 'reduce' })
    await settings(rm)
    ok('움직임 줄이기: 막대 자라남 없음', (await anim(rm.locator('[data-five-bars] > span[data-day]').first())).startsWith('none'), await anim(rm.locator('[data-five-bars] > span[data-day]').first()))
    ok('움직임 줄이기: 경고 톡 없음', (await anim(rm.locator('[data-five-plus-warn]'))).startsWith('none'), await anim(rm.locator('[data-five-plus-warn]')))
    await rm.context().close()
    await rest(`companies?id=eq.${C1}`, 'PATCH', { workplace_5plus: true })

    // ── 3. 다른 회사: 제 회사 숫자만 · 기록 없는 회사는 없음 ──
    const m2 = await mk(M2)
    await settings(m2)
    const f2 = m2.locator('[data-five-plus]')
    ok('다른 회사 대표: 제 회사 숫자만 (일한 날 5 · 5명 이상 2)', (await f2.getAttribute('data-worked').catch(() => '')) === '5' && (await f2.getAttribute('data-five').catch(() => '')) === '2', `${await f2.getAttribute('data-worked').catch(() => '')} / ${await f2.getAttribute('data-five').catch(() => '')}`)
    ok('절반을 안 넘으면 체크가 꺼져 있어도 경고 없음', (await box(m2).isChecked()) === false && (await m2.locator('[data-five-plus-warn]').count()) === 0)
    await m2.context().close()
    const m3 = await mk(M3)
    await settings(m3)
    ok('기록 없는 회사: 아무것도 안 보임', (await box(m3).count()) === 1 && (await m3.locator('[data-five-plus]').count()) === 0)
    await m3.context().close()

    // ── 4. 공고 작성: 가산수당 끄면 한 줄 + '다시 켜기' ──
    const p = await mk(A)
    await jobForm(p, '/admin/jobs/new')
    ok('5인 이상 회사 새 공고: 가산수당 켜짐 · 줄 없음', (await prem(p).isChecked()) === true && (await p.locator('[data-premium-off]').count()) === 0)
    await prem(p).click()
    await p.waitForTimeout(250)
    const off = p.locator('[data-premium-off]')
    ok("끄면: '회사 설정은 ‘5인 이상’이에요 · 끄면 연장·야간 50%가 빠져요' + '다시 켜기'", one(await off.textContent().catch(() => '')) === '회사 설정은 ‘5인 이상’이에요 · 끄면 연장·야간 50%가 빠져요다시 켜기', one(await off.textContent().catch(() => '')))
    ok('줄 0.2초 톡', (await anim(off)) === 'pop 0.2s', await anim(off))
    ok('360px 옆으로 안 밀림 (공고 작성)', await noSide(p))
    const ob = await off.evaluate((el) => { const r = el.getBoundingClientRect(); return { r: Math.round(r.right), vw: innerWidth } }).catch(() => null)
    ok('줄이 화면 안', !!ob && ob.r <= ob.vw, JSON.stringify(ob))
    if (SHOTS) { await off.scrollIntoViewIfNeeded().catch(() => {}); const r = await p.evaluate(() => { const l = document.querySelector('input[name=premium_enabled]')?.closest('label')?.getBoundingClientRect(); const o = document.querySelector('[data-premium-off]')?.getBoundingClientRect(); return l && o ? { x: 0, y: Math.max(0, l.top - 10), width: innerWidth, height: o.bottom - l.top + 20 } : null }); if (r) await p.screenshot({ path: `${SHOTS}/539-jobform-off.png`, clip: r }).catch(() => {}) }
    await p.locator('[data-premium-on]').click()
    await p.waitForTimeout(250)
    ok("'다시 켜기' → 켜짐 · '✓ 다시 켰어요'", (await prem(p).isChecked()) === true && one(await p.locator('[data-premium-back]').textContent().catch(() => '')) === '✓ 다시 켰어요' && (await off.count()) === 0)
    await prem(p).click()
    await p.waitForTimeout(200)
    ok('다시 끄면 줄이 다시', (await off.count()) === 1)
    await p.locator('select[name=pay_type]').selectOption('daily')
    await p.waitForTimeout(200)
    ok('일급제: 줄 없음', (await off.count()) === 0)
    await p.locator('select[name=pay_type]').selectOption('hourly')
    await p.waitForTimeout(200)
    ok('시급제로 돌아오면 (꺼진 채) 줄이 다시', (await off.count()) === 1)
    await p.context().close()

    // 고칠 때: 이미 꺼진 공고면 처음부터 보임
    await rest('jobs', 'POST', job({ id: J3, title: '가산 끈 공고539', start_date: kday(5), end_date: kday(5), pay_type: 'hourly', premium_enabled: false }))
    const e = await mk(A)
    await jobForm(e, `/admin/jobs/${J3}/edit`)
    ok('꺼진 공고 고치기: 처음부터 줄이 보임', (await prem(e).isChecked()) === false && (await e.locator('[data-premium-off]').count()) === 1)
    await e.context().close()

    // 5인 미만 회사: 꺼져 있어도 줄 없음
    await rest(`companies?id=eq.${C1}`, 'PATCH', { workplace_5plus: false })
    const n = await mk(A)
    await jobForm(n, '/admin/jobs/new')
    ok('5인 미만 회사: 가산수당 꺼짐 · 줄 없음', (await prem(n).isChecked()) === false && (await n.locator('[data-premium-off]').count()) === 0)
    await n.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    // 정리 (이 묶음이 만든 것만 · C1 체크는 처음 값으로)
    for (let i = 1; i <= attN; i++) await rest(`attendance?id=eq.${id('eeeeeeee', i)}`, 'DELETE').catch(() => {})
    for (const jid of [J2, J3, JX]) await rest(`jobs?id=eq.${jid}`, 'DELETE').catch(() => {})
    for (const m of [M2, M3]) await rest(`company_members?user_id=eq.${m}`, 'DELETE').catch(() => {})
    for (const u of [M2, M3]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C1}`, 'PATCH', { workplace_5plus: c1.workplace_5plus }).catch(() => {})
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
