// 묶음 429 (정기 개선 2026-11-28 21:36 KST)
// 기능 · 관리자 홈: 오늘 종료 시각이 지났는데 아직 '근무 종료'를 안 누른 사람
//   · 확인할 일 맨 위쪽에 '근무 종료 안 누름 · 공고 오늘 n명' → 누르면 오늘 행사 카드로 (#today-공고)
//   · 오늘 행사 카드: '종료 안 누름 · HH:MM 지남' + 이름 칩(누르면 전화) + '앱으로 근무 종료 버튼 보내기' (두 번 눌러 보냄)
//   · 보내면 홈에 그대로 · 그 카드로 · '✓ HH:MM 근무 종료 버튼 보냄' + '다시 보내기' · 받는 사람은 이 회사·이 공고·종료 안 누른 사람만
//   · 안 보이는 때: 종료 시각 전 · 이미 종료 누름 · 그 사람만 근무 시간을 늦게 바꿨으면(sched_end) 그 시각 전
//   · 회사 간 자료 분리: 다른 회사 근무자·번호가 섞이지 않음 · 다른 회사 관리자가 우리 공고로 보내면 아무것도 안 감 (대조: 자기 공고는 보임)
// 디자인 · 이름 칩 톡(0.25s, 움직임 줄이기면 없음) · 360px 옆으로 안 밀림
// node scripts/qa/batch429.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000042902'
const M = 'aaaaaaaa-0000-4000-8000-000000042902', Z = 'bbbbbbbb-0000-4000-8000-000000042909'
const J2 = 'cccccccc-0000-4000-8000-000000042902'
const ATT2 = 'dddddddd-0000-4000-8000-000000042909'
const HEAD = '🏁 근무 종료 확인'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text: await r.text() }
    },
    { id: idOf(file, name), args },
  )
const endNudges = async (jobId) => ((await rest(`messages?job_id=eq.${jobId}`)) ?? []).filter((m) => m.from_admin && (m.body ?? '').startsWith(HEAD))

;(async () => {
  // 자정 바로 뒤(00:00~00:01)면 '00:01 종료'가 아직 안 지남 → 잠깐 기다림
  const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
  while (kHM() < '00:02') await new Promise((r) => setTimeout(r, 15000))
  const today = kday(0)
  // 오늘 00:00~00:01 근무 → 지금은 종료 시각이 지남 (근무자 W는 출근 기록만 있고 종료 안 누름)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: '00:01:00', status: 'open' })
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  ok('준비: W는 오늘 출근 기록이 있고 종료를 안 누름', !!att && !att.clock_out && att.work_date === today, JSON.stringify(att && [att.work_date, att.clock_out]))
  const [job] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _b, ...jl } = job
  // 다른 회사 + 그 회사 대표 M + 그 회사 공고 J2 (오늘 종료 지남) + 종료 안 누른 근무자 Z
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '남의회사429', verified: true, seal_image: null, created_at: new Date().toISOString() })
  await rest('users', 'POST', { ...ua, id: M, name: '남의대표429', phone: '01042900001', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: new Date().toISOString() })
  await rest('users', 'POST', { ...uw, id: Z, name: '남의근무자429', phone: '01042900009', attendance: [], ratings: [] })
  await rest('jobs', 'POST', { ...jl, id: J2, company_id: C2, company: { company_name: '남의회사429' }, title: '남의행사429', created_by: M, applications: [{ status: 'approved' }], created_at: new Date().toISOString() })
  await rest('applications', 'POST', { id: crypto.randomUUID(), job_id: J2, user_id: Z, company_id: C2, status: 'approved', available_dates: null, created_at: new Date().toISOString(), job: { ...jl, id: J2, title: '남의행사429' }, user: { id: Z, name: '남의근무자429', phone: '01042900009' } })
  await rest('attendance', 'POST', { ...att, id: ATT2, job_id: J2, user_id: Z, company_id: C2, job: { ...jl, id: J2, title: '남의행사429' }, user: { id: Z, name: '남의근무자429', phone: '01042900009' } })
  const before = (await endNudges(J)).length

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }

  // ── 1. 확인할 일 + 오늘 행사 카드 ──
  const a = await mk(A)
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const card = a.locator(`#today-${J}`)
  await card.waitFor({ timeout: 15000 }).catch(() => {})
  const todo = a.locator(`a[href="#today-${J}"]`).filter({ hasText: '근무 종료 안 누름' })
  ok("확인할 일: '근무 종료 안 누름 · 공고 오늘' 1명 → 오늘 행사 카드로", (await todo.count()) === 1 && /근무 종료 안 누름 · .+ 오늘/.test(one(await todo.first().innerText().catch(() => ''))) && one(await todo.first().innerText().catch(() => '')).includes('1'), one(await todo.first().innerText().catch(() => '')))
  const over = card.locator('[data-over-end]')
  const callTxt = one(await over.locator('[data-over-call]').innerText().catch(() => ''))
  ok("카드: '종료 안 누름 · 00:01 지남' + 이름 칩", callTxt.startsWith('종료 안 누름 · 00:01 지남') && callTxt.includes('근무자'), callTxt)
  ok('이름 칩을 누르면 그 사람에게 전화 (tel:)', (await over.locator('a[href="tel:01033334444"]').count()) === 1)
  const row = over.locator('[data-over-nudge]')
  ok("'앱으로 근무 종료 버튼 보내기' + '보내기' (아직 안 보냄)", one(await row.innerText().catch(() => '')) === '앱으로 근무 종료 버튼 보내기 보내기' && (await row.locator('[data-over-nudged]').count()) === 0, one(await row.innerText().catch(() => '')))
  ok('회사 분리: 다른 회사 근무자 이름·번호가 우리 홈에 안 보임', !(await a.content()).includes('남의근무자429') && !(await a.content()).includes('01042900009') && !(await a.content()).includes('남의행사429'))
  ok('카드 안 줄 높이 한 줄 · 360px 옆으로 안 밀림', (await row.evaluate((el) => el.getBoundingClientRect().height <= 48).catch(() => false)) && (await noSide(a)))
  const anim = await over.locator('a.chip').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  ok('이름 칩이 톡 나타남 (pop)', anim === 'pop', anim)
  if (SHOTS) await card.screenshot({ path: `${SHOTS}/429-over-end.png` }).catch(() => {})

  // 확인할 일을 누르면 그 카드로
  await todo.first().click()
  await a.waitForTimeout(600)
  const top = await card.evaluate((el) => el.getBoundingClientRect().top).catch(() => -1)
  ok('확인할 일을 누르면 오늘 행사 카드가 화면에 보임', top >= 0 && top < 740, String(Math.round(top)))

  // ── 2. 두 번 눌러 보내기 ──
  const btn = row.locator('button')
  await btn.click()
  ok("한 번 누르면 확인 ('1명에게 보낼까요?') · 아직 안 보냄", one(await btn.innerText().catch(() => '')) === '1명에게 보낼까요?' && (await endNudges(J)).length === before, await btn.innerText().catch(() => ''))
  await btn.click()
  await a.waitForURL((u) => u.pathname === '/admin' && u.searchParams.get('from') === 'today', { timeout: 15000 }).catch(() => {})
  await a.waitForLoadState('networkidle').catch(() => {})
  const sent = (await endNudges(J)).slice(before)
  ok('보내면 홈에 그대로 · 그 행사 카드로 (#today-공고)', new URL(a.url()).pathname === '/admin' && a.url().endsWith(`#today-${J}`), a.url())
  ok('받는 사람: 종료 안 누른 W만 · 이 회사 · 이 공고 · 근무 종료 버튼 포함', sent.length === 1 && sent[0].thread_user_id === W && sent[0].company_id === C1 && sent[0].job_id === J && sent[0].body.includes('::b:clock-out::'), JSON.stringify(sent.map((m) => [m.thread_user_id, m.company_id])))
  ok("안내 '1명에게 앱 알림을 보냈어요.'", (await a.getByText('1명에게 앱 알림을 보냈어요.').count()) > 0)
  await a.locator(`#today-${J} [data-over-nudged]`).waitFor({ timeout: 10000 }).catch(() => {})
  const nudged = one(await a.locator(`#today-${J} [data-over-nudged]`).innerText().catch(() => ''))
  ok("보낸 뒤: '✓ HH:MM 근무 종료 버튼 보냄' + '다시 보내기'", /^✓ \d{2}:\d{2} 근무 종료 버튼 보냄$/.test(nudged) && one(await a.locator(`#today-${J} [data-over-nudge] button`).innerText().catch(() => '')) === '다시 보내기', nudged)
  ok('다른 회사 근무자에게는 안 감', ((await rest(`messages?thread_user_id=eq.${Z}`)) ?? []).every((m) => !(m.body ?? '').startsWith(HEAD)))

  // ── 3. 다른 회사 관리자 ──
  const o = await mk(M, { company: C2 })
  await o.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const oc = one(await o.locator(`#today-${J2} [data-over-call]`).innerText().catch(() => ''))
  ok('대조: 다른 회사 대표 홈에는 자기 근무자(남의근무자429)가 보임', oc.includes('남의근무자429'), oc)
  ok('다른 회사 홈에는 우리 행사 카드·근무자 없음', (await o.locator(`#today-${J}`).count()) === 0 && !(await o.content()).includes('01033334444'))
  const n0 = (await endNudges(J)).length
  const r = await call(o, 'admin', 'nudgeWorkers', [J, 'clockout', today, 'dashboard'])
  ok('다른 회사 관리자가 서버에 직접: 우리 공고로는 아무것도 안 감', (await endNudges(J)).length === n0 && !r.redirect.includes('보냈어요'), r.redirect || String(r.status))

  // ── 4. 안 보이는 때 ──
  const gone = async (label) => {
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    ok(label, (await a.locator(`#today-${J} [data-over-end]`).count()) === 0 && (await a.locator(`a[href="#today-${J}"]`).filter({ hasText: '근무 종료 안 누름' }).count()) === 0)
  }
  // 그 사람만 근무 시간을 늦게 바꿈 (오늘 23:59까지)
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { sched_start: '00:00:00', sched_end: '23:59:00' })
  if (kHM() < '23:59') await gone('그 사람만 근무 시간을 23:59까지로 바꿨으면 아직 안 보임 (사람마다 종료 시각)')
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { sched_start: null, sched_end: null })
  // 종료 시각 전
  await rest(`jobs?id=eq.${J}`, 'PATCH', { end_time: '23:59:00' })
  if (kHM() < '23:59') await gone('종료 시각(23:59) 전이면 안 보임')
  await rest(`jobs?id=eq.${J}`, 'PATCH', { end_time: '00:01:00' })
  // 이미 종료 누름
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { clock_out: new Date().toISOString() })
  await gone('이미 근무 종료를 눌렀으면 안 보임')
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { clock_out: null })
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('되돌리면 다시 보임 (대조)', (await a.locator(`#today-${J} [data-over-end]`).count()) === 1)

  // ── 5. 움직임 줄이기 ──
  const rm = await mk(A, { reducedMotion: 'reduce' })
  await rm.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const anim2 = await rm.locator(`#today-${J} [data-over-end] a.chip`).first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 이름 칩 애니메이션 없음', anim2 === 'none', anim2)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch429: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
