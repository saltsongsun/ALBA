// ✏️ 묶음 567 (정기 개선 2026-12-14 22:35 KST) — 새 파일
// 기능 · 근무자 홈 인사 줄 '연장 확인 n건' (lib/otWait.ts · app/(site)/(home)/page.tsx)
//   담당자가 연장을 인정해 내 '맞아요, 확인'을 기다리는 근무 수 (내 기록만 · 지급 끝난 근무 · 종료 뒤 10분 미만은 빼고)
//   오늘 근무가 없거나 끝났으면 인사 카드가 /me#ot-confirm 으로 (그 밖에는 예전 그대로 /me)
// 기능 · 내 근무 연장 확인 카드 (app/(site)/me/page.tsx)
//   #ot-confirm 으로 오면 카드가 화면 안 + 담당자가 인정한 줄 번쩍임 (HashFlash pick)
//   일한 회사가 두 곳 이상이면 줄마다 회사 이름 (CompanyLabel) · '문의하기'는 그 회사 대화로 (?co=)
//   시간 막대: 계산된 시간(청록) · 담당자가 인정한 만큼(진한 주황) · 나머지(연한 주황) + '계산 10:00~14:00 · 확인 전 ~15:30'
// 기능 · 누른 뒤 안내 (app/actions/worker.ts answerOvertime) — 저장 값은 예전 그대로
//   확인 → '연장 1시간을 확인했어요. 급여에 들어가요.' / 요청 → '담당자에게 연장 40분 확인을 요청했어요.' / 아니요 → '14:00까지로 정리했어요.'
//   담당자 알림(연장 인정 · 다시 알리기)도 /me#ot-confirm 으로 (app/actions/admin.ts)
// 디자인 · 막대 0.25초 자라남 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 자료 분리 점검 34: 다른 근무자 · 다른 회사 대표가 연장 확인을 직접 불러도 안 바뀜 (안내·이동도 없음)
// node scripts/qa/batch567.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5670000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const M = id('aaaaaaaa', 1)
const [X, Y] = [1, 2].map((n) => id('bbbbbbbb', n))
const [JP, JQ, JF] = [1, 2, 3].map((n) => id('cccccccc', n))
const APPS = [1, 2, 3, 4].map((n) => id('11111111', n))
const [AX1, AX2, AX3, AX4, AX5, AY1] = [1, 2, 3, 4, 5, 6].map((n) => id('eeeeeeee', n))
const NAME = { X: '오육칠연장', Y: '오육칠다른' }
const CO2 = '(주)둘째567'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const D1 = addDays(today, -2), D2 = addDays(today, -3), D3 = addDays(today, -4), DF = addDays(today, 4)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || '') }
    },
    { id: idOf(file, name), args },
  )
const att = async (aid) => (await rest(`attendance?id=eq.${aid}`))?.[0] ?? {}

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: CO2, verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5671', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표567', phone: '01056700003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  for (const [uid, name, phone] of [[X, NAME.X, '01056700011'], [Y, NAME.Y, '01056700012']]) {
    await rest('users', 'POST', { ...uw, id: uid, name, phone, nickname: null, attendance: [], ratings: [], bank_account_enc: 'x', careers: [], created_at: '2026-09-01T00:00:00Z' })
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 5, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at }
  await rest('jobs', 'POST', { ...jb, ...pay, id: JP, company_id: C1, company: { company_name: c1.company_name }, title: '연장 확인567', status: 'closed', start_date: D3, end_date: D1, start_time: '10:00:00', end_time: '14:00:00' })
  await rest('jobs', 'POST', { ...jb, ...pay, id: JQ, company_id: C2, company: { company_name: CO2 }, title: '둘째 행사567', status: 'closed', start_date: D2, end_date: D1, start_time: '09:00:00', end_time: '13:00:00' })
  await rest('jobs', 'POST', { ...jb, ...pay, id: JF, company_id: C1, company: { company_name: c1.company_name }, title: '다음 행사567', status: 'open', start_date: DF, end_date: DF, start_time: '10:00:00', end_time: '14:00:00' })
  const full = {}
  for (const j of [JP, JQ, JF]) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  for (const [aid, uid, name, job, co] of [[APPS[0], X, NAME.X, JP, C1], [APPS[1], X, NAME.X, JQ, C2], [APPS[2], X, NAME.X, JF, C1], [APPS[3], Y, NAME.Y, JP, C1]]) {
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full[job], user: { id: uid, name, phone: '0105670000' } })
  }
  // X: AX1 C1 D1 10~15:30 (담당자 인정 60분 · 일부) / AX2 C1 D2 10~14:40 (아직 안 고름 → 요청) / AX5 C1 D3 10~14:20 (아직 안 고름 → 아니요)
  //    AX3 C2 D1 09~13:30 (담당자 인정 30분) / AX4 C2 D2 09~13:30 (담당자 인정 · 지급 끝 → 셈에서 빠짐)
  // Y: AY1 C1 D1 10~15:00 (담당자 인정 60분)
  const rows = [
    [AX1, X, JP, C1, D1, '10:00', '15:30', 'pending', 'admin', 60, false],
    [AX2, X, JP, C1, D2, '10:00', '14:40', null, null, 0, false],
    [AX5, X, JP, C1, D3, '10:00', '14:20', null, null, 0, false],
    [AX3, X, JQ, C2, D1, '09:00', '13:30', 'pending', 'admin', 30, false],
    [AX4, X, JQ, C2, D2, '09:00', '13:30', 'pending', 'admin', 30, true],
    [AY1, Y, JP, C1, D1, '10:00', '15:00', 'pending', 'admin', 60, false],
  ]
  for (const [aid, uid, job, co, date, inT, out, ot_status, ot_by, ot_minutes, paid] of rows) {
    await rest('attendance', 'POST', {
      id: aid, company_id: co, job_id: job, user_id: uid, work_date: date, clock_in: kst(date, inT), clock_out: kst(date, out), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid, paid_at: paid ? at : null, ot_minutes, ot_status, ot_by, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: full[job], // 가짜 DB는 join(job:jobs)을 안 해서 줄에 같이 넣어 둠 (다른 점검과 같음)
    })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); localStorage.setItem('install-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const inView = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.height > 0 }).catch(() => false)
  // 줄 찾기: 날짜·공고 이름이 들어간 줄
  const rowOf = (p, title, md) => p.locator('[data-ot-item]').filter({ hasText: title }).filter({ hasText: md })
  const md = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}` }
  const toast = (p, text) => p.locator('[role=status]', { hasText: text }).first().waitFor({ timeout: 10000 }).then(() => true, () => false)
  try {
    // ── 1. 홈 인사 줄 ──
    const x = await mk(X)
    await x.goto(`${D}/`, { waitUntil: 'networkidle' })
    const parts = await x.locator('[data-hello-part]').evaluateAll((els) => els.map((e) => `${e.getAttribute('data-hello-part')}|${e.textContent.replace(/\s+/g, ' ').trim().replace(/^· /, '')}`))
    ok("X 홈: '연장 확인 2건' (지급 끝난 근무 · 아직 안 고른 근무는 빼고) · '확정 1건'보다 앞", JSON.stringify(parts) === JSON.stringify(['ot|연장 확인 2건', 'approved|확정 1건']), parts.join(' / '))
    const dot = await x.locator('[data-hello-part=ot] span[class*="rounded-full"]').first().getAttribute('class').catch(() => '')
    ok('연장 확인 점은 주황 (할 일)', (dot || '').includes('bg-amber-400'), dot)
    const hrefX = await x.locator('[data-hello-card]').getAttribute('href')
    ok('인사 카드 → /me#ot-confirm (오늘 근무 없음)', hrefX === '/me#ot-confirm', hrefX)
    ok('360px: 옆으로 안 밀림 (홈)', await noSide(x))
    if (SHOTS) {
      await x.locator('[data-hello-card]').scrollIntoViewIfNeeded()
      await x.waitForTimeout(300)
      await x.screenshot({ path: `${SHOTS}/567-home-ot.png` })
    }
    const y = await mk(Y)
    await y.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok("Y 홈: '연장 확인 1건' (내 것만)", one(await y.locator('[data-hello-part=ot]').innerText().catch(() => '')) === '연장 확인 1건')
    const w = await mk(W)
    await w.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok('연장 확인할 것이 없으면 줄 없음 · 인사 카드는 예전 그대로 /me', (await w.locator('[data-hello-part=ot]').count()) === 0 && ['/me', null].includes(await w.locator('[data-hello-card]').getAttribute('href').catch(() => null)))

    // ── 2. 인사 카드 → 내 근무 연장 확인 카드 ──
    await x.locator('[data-hello-card]').click()
    await x.waitForURL((u) => u.pathname === '/me', { timeout: 10000 }).catch(() => {})
    const card = x.locator('#ot-confirm[data-ot-card]')
    await card.waitFor({ timeout: 10000 }).catch(() => {})
    const flashed = await x.locator("[data-ot-item='admin'][data-flash]").first().waitFor({ timeout: 5000 }).then(() => true, () => false)
    ok('내 근무 #ot-confirm: 카드가 화면 안 + 담당자가 인정한 줄 번쩍임', new URL(x.url()).hash === '#ot-confirm' && (await inView(card)) && flashed, x.url())
    const kinds = await x.locator('[data-ot-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-ot-item')))
    ok('줄 4개: 인정 2 (C1·C2) · 고를 차례 2 · 지급 끝난 근무는 없음', kinds.length === 4 && kinds.filter((k) => k === 'admin').length === 2 && kinds.filter((k) => k === 'ask').length === 2, kinds.join(','))
    const cos = await x.locator('[data-ot-company]').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()))
    ok('회사 두 곳 → 줄마다 회사 이름 (짧은 이름)', cos.length === 4 && cos.some((t) => t.includes('둘째567')) && cos.some((t) => t.includes(c1.company_name.replace(/\(주\)|주식회사/g, '').trim().slice(0, 4))), cos.join(' / '))
    const r1 = rowOf(x, '연장 확인567', md(D1))
    const r3 = rowOf(x, '둘째 행사567', md(D1))
    const links = [await r1.locator('[data-ot-ask-link]').getAttribute('href'), await r3.locator('[data-ot-ask-link]').getAttribute('href')]
    ok("'다르면 문의하기' → 그 회사 대화 (?co=)", links[0] === `/me/chat?co=${C1}` && links[1] === `/me/chat?co=${C2}`, links.join(' , '))
    // 시간 막대
    const bar = r1.locator('[data-ot-bar]')
    // 자라나는 움직임(scaleX)과 상관없이 칸 너비로 잼 (offsetWidth)
    const widths = await bar.evaluate((el) => {
      const t = el.querySelector('[role=img]').offsetWidth
      const w = (s) => { const e = el.querySelector(s); return e ? Math.round((e.offsetWidth / t) * 1000) / 10 : -1 }
      return [w('[data-ot-bar-paid]'), w('[data-ot-bar-ok]'), w('[data-ot-bar-extra]')]
    })
    // 10:00~15:30 (330분) · 계산 240 · 인정 60 · 나머지 30
    const near = (a, b) => Math.abs(a - b) <= 1.5
    ok('막대: 계산 72.7% · 인정 18.2% · 나머지 9.1%', near(widths[0], 72.7) && near(widths[1], 18.2) && near(widths[2], 9.1), widths.join(','))
    const legend = one(await bar.locator('p').innerText())
    ok("막대 아래: '계산 10:00~14:00' · '확인 전 ~15:30'", legend.includes('계산 10:00~14:00') && one(await bar.locator('[data-ot-bar-out]').innerText()) === '확인 전 ~15:30', legend)
    const aria = await bar.locator('[role=img]').getAttribute('aria-label')
    ok('막대 읽어 주기: 계산된 시간 · 1시간 30분 더 · 담당자 인정 1시간', (aria || '').includes('계산된 시간 10:00~14:00') && aria.includes('1시간 30분 더 기록') && aria.includes('담당자 인정 1시간'), aria)
    const anim = await bar.locator('[data-ot-bar-paid]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('막대 자라남 0.25초', anim[0] === 'grow' && anim[1] === '0.25s', anim.join(' '))
    const r2 = rowOf(x, '연장 확인567', md(D2))
    ok('고를 차례 줄도 막대 (인정 칸 없음)', (await r2.locator('[data-ot-bar]').count()) === 1 && (await r2.locator('[data-ot-bar-ok]').count()) === 0 && one(await r2.locator('[data-ot-bar-out]').innerText()) === '확인 전 ~14:40')
    ok('예전 글 그대로 (계약 종료 14:00 이후 1시간 30분이 더 기록됐어요)', one(await r1.innerText()).includes('계약 종료 14:00 이후 1시간 30분이 더 기록됐어요'))
    ok('360px: 옆으로 안 밀림 (내 근무)', await noSide(x))
    if (SHOTS) {
      await card.evaluate((e) => e.scrollIntoView({ block: 'start' }))
      await x.waitForTimeout(500)
      await x.screenshot({ path: `${SHOTS}/567-ot-card.png` })
    }

    // ── 3. 자료 분리 점검 34 (누르기 전에) ──
    ok('점검 준비: 서버 주소를 찾음', !!idOf('worker', 'answerOvertime'))
    const before = JSON.stringify([await att(AX1), await att(AX3)].map((r) => [r.ot_status, r.ot_by, r.ot_minutes]))
    const cy = await call(y, 'worker', 'answerOvertime', [AX3, 'accept'])
    const cy2 = await call(y, 'worker', 'answerOvertime', [AX1, 'decline'])
    const m = await mk(M)
    await m.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const cm = await call(m, 'worker', 'answerOvertime', [AX3, 'accept'])
    const cm2 = await call(m, 'worker', 'answerOvertime', [AX1, 'request'])
    const after = JSON.stringify([await att(AX1), await att(AX3)].map((r) => [r.ot_status, r.ot_by, r.ot_minutes]))
    ok('다른 근무자 · 다른 회사 대표가 직접 불러도 안 바뀜', before === after, `${before} → ${after}`)
    ok('그때는 안내 · 이동도 없음', [cy, cy2, cm, cm2].every((r) => !r.redirect), JSON.stringify([cy, cy2, cm, cm2]))
    const cp = await call(x, 'worker', 'answerOvertime', [AX4, 'accept'])
    ok('지급 끝난 근무는 내 것이어도 안 바뀜', !cp.redirect && (await att(AX4)).ot_status === 'pending')

    // ── 4. 맞아요, 확인 ──
    await x.goto(`${D}/me#ot-confirm`, { waitUntil: 'networkidle' })
    await rowOf(x, '연장 확인567', md(D1)).locator('button', { hasText: '맞아요, 확인' }).click()
    const t1 = await toast(x, '연장 1시간을 확인했어요. 급여에 들어가요.')
    await x.waitForTimeout(600)
    ok("확인 → 안내 '연장 1시간을 확인했어요. 급여에 들어가요.' · #ot-confirm", t1 && new URL(x.url()).hash === '#ot-confirm', x.url())
    const a1 = await att(AX1)
    ok('저장: agreed · 60분 그대로', a1.ot_status === 'agreed' && a1.ot_minutes === 60 && a1.ot_by === 'admin', JSON.stringify([a1.ot_status, a1.ot_by, a1.ot_minutes]))
    ok('그 줄은 카드에서 빠짐 · 카드는 화면 안', (await rowOf(x, '연장 확인567', md(D1)).count()) === 0 && (await inView(x.locator('#ot-confirm'))))

    // ── 5. 연장 근무했어요 · 확인 요청 ──
    await rowOf(x, '연장 확인567', md(D2)).locator('button', { hasText: '확인 요청' }).click()
    const t2 = await toast(x, '담당자에게 연장 40분 확인을 요청했어요.')
    await x.waitForTimeout(600)
    const a2 = await att(AX2)
    ok("요청 → 안내 '담당자에게 연장 40분 확인을 요청했어요.' · 저장 pending/worker/40", t2 && a2.ot_status === 'pending' && a2.ot_by === 'worker' && a2.ot_minutes === 40, JSON.stringify([a2.ot_status, a2.ot_by, a2.ot_minutes]))
    const r2b = rowOf(x, '연장 확인567', md(D2))
    ok("그 줄: '연장 40분 확인 요청함' · data-ot-item=wait", one(await r2b.innerText().catch(() => '')).includes('연장 40분 확인 요청함') && (await r2b.getAttribute('data-ot-item')) === 'wait')

    // ── 6. 아니요 ──
    await rowOf(x, '연장 확인567', md(D3)).locator('button', { hasText: '아니요' }).click()
    const t3 = await toast(x, '14:00까지로 정리했어요.')
    await x.waitForTimeout(600)
    const a5 = await att(AX5)
    ok("아니요 → 안내 '14:00까지로 정리했어요.' · 저장 rejected/worker/0", t3 && a5.ot_status === 'rejected' && a5.ot_by === 'worker' && a5.ot_minutes === 0, JSON.stringify([a5.ot_status, a5.ot_by, a5.ot_minutes]))
    ok('360px: 옆으로 안 밀림 (누른 뒤)', await noSide(x))

    // ── 7. 홈 숫자가 줄어듦 ──
    await x.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok("홈: '연장 확인 1건' (둘째 회사 것만 남음)", one(await x.locator('[data-hello-part=ot]').innerText().catch(() => '')) === '연장 확인 1건')

    // ── 8. 움직임 줄이기 ──
    const rm = await mk(X, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/me#ot-confirm`, { waitUntil: 'networkidle' })
    const an = await rm.locator('[data-ot-bar] [role=img] > span').evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName))
    ok('움직임 줄이기: 막대 자라남 없음', an.length > 0 && an.every((n) => n === 'none'), an.join(','))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  }
  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
