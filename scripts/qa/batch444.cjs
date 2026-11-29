// 묶음 444 (정기 개선 2026-11-30 06:36 KST)
// 기능 · 공고 서류 탭 '서명 안 한 n명' 칸: 5명까지는 이름 전화 칩 (누르면 바로 전화) — 현장에서 누가 안 했는지 보고 바로 연락
//   · 이미 일한 사람(출근 기록 있음)이 먼저 · 빨간 테두리 · 6명부터는 칩 없음(아래 표에 이름이 있음)
//   · 기존 '서명 안 한 n명 · 일함 n' · '앱 알림' · '문자'는 그대로
// 디자인 · 칩이 하나씩 톡 0.25초 (앞에서부터 40ms씩 늦게 · 움직임 줄이기면 없음) · 360px 옆으로 안 밀림
// node scripts/qa/batch444.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', TPL = 'ffffffff-0000-4000-8000-000000000007'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const uid = (n) => `bbbbbbbb-0000-4000-8000-0000004440${String(n).padStart(2, '0')}`

;(async () => {
  const [uw] = await rest(`users?id=eq.${W}`)
  const [job] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _b, ...jl } = job
  const [doc] = await rest(`signed_docs?status=eq.pending&job_id=eq.${J}`)
  // 서명 안 한 확정자 하나 더 (아직 출근 기록 없음)
  const addPerson = async (n, name) => {
    const id = uid(n), phone = `0104440${String(n).padStart(4, '0')}`
    await rest('users', 'POST', { ...uw, id, name, phone, attendance: [], ratings: [], created_at: new Date().toISOString() })
    await rest('applications', 'POST', { id: crypto.randomUUID(), job_id: J, user_id: id, company_id: C1, status: 'approved', available_dates: null, created_at: new Date().toISOString(), job: jl, user: { id, name, phone } })
    await rest('signed_docs', 'POST', { ...doc, id: crypto.randomUUID(), user_id: id, worker: { name, phone, birth_date: '1995-01-01', address: '서울' }, created_at: new Date().toISOString() })
    return { id, phone }
  }
  const x = await addPerson(1, '이서명')

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const a = await mk()
  const go = async () => { await a.goto(`${D}/admin/jobs/${J}?tab=docs`, { waitUntil: 'networkidle' }); await a.waitForTimeout(400) }
  const tools = () => a.locator('[data-unsigned-tools]')
  const chips = () => tools().locator('[data-unsigned-call] a')

  // ── 1. 두 명: 이미 일한 근무자 먼저 ──
  await go()
  const t = one(await tools().locator('p').first().innerText().catch(() => ''))
  ok("기존 '서명 안 한 2명 · 일함 1' 그대로", t.startsWith('서명 안 한 2명') && t.includes('일함 1'), t)
  ok("기존 '앱 알림' · '문자' 그대로", (await tools().getByRole('button', { name: '앱 알림' }).count()) === 1 && (await tools().getByText('문자', { exact: true }).count()) >= 1)
  const list = await chips().evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.getAttribute('href'), e.hasAttribute('data-unsigned-call-worked'), e.style.animationDelay]))
  ok("이름 전화 칩 둘: 일한 '근무자'(빨간 테두리) 먼저 → '이서명'", list.length === 2 && list[0][0] === uw.name && list[0][1] === `tel:${uw.phone}` && list[0][2] === true && list[1][0] === '이서명' && list[1][1] === `tel:${x.phone}` && list[1][2] === false, JSON.stringify(list))
  const anim = await chips().first().evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
  ok('칩 톡 0.25초 · 두 번째는 40ms 늦게', anim[0] === 'pop' && anim[1] === '0.25s' && list[1]?.[3] === '40ms', JSON.stringify([anim, list[1]?.[3]]))
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await tools().screenshot({ path: `${SHOTS}/444-unsigned-call.png` }).catch(() => {})

  // ── 2. 6명이면 칩 없음 (아래 표에 이름이 있음) ──
  for (let n = 2; n <= 5; n++) await addPerson(n, `서명안함${n}`)
  await go()
  const t2 = one(await tools().locator('p').first().innerText().catch(() => ''))
  ok("6명이면 이름 칩 없음 ('서명 안 한 6명'은 그대로)", t2.startsWith('서명 안 한 6명') && (await a.locator('[data-unsigned-call]').count()) === 0, t2)

  // ── 3. 움직임 줄이기 ──
  for (let n = 2; n <= 5; n++) await rest(`signed_docs?user_id=eq.${uid(n)}`, 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
  const rm = await mk({ reducedMotion: 'reduce' })
  await rm.goto(`${D}/admin/jobs/${J}?tab=docs`, { waitUntil: 'networkidle' })
  const anim2 = await rm.locator('[data-unsigned-call] a').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 애니메이션 없음', anim2 === 'none', anim2)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch444: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
