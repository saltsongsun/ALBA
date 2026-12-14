// ✏️ 묶음 566 (정기 개선 2026-12-14 18:35 KST) — 새 파일
// 기능 · 정산 탭 노란 '정리할 근무' 상자 → 줄마다 바로 가기 (app/admin/jobs/[id]/PayTab.tsx)
//   '연장 확인 전 n건 / 종료 시각까지만 계산돼 있어요 · 이름 M/D 외 n건 · 근무자 확인 기다림 n' + '확인 ›' → 출퇴근 탭 그날 · 그 사람 연장 칸(#ot-사람)
//   '퇴근 기록 없음 n건 / 퇴근 기록이 없는 근무 n건은 금액에서 빠져 있어요 · 이름 M/D' + '고치기 ›' (예전 링크 그대로 · data-fix-link)
//   '확정 전 근무 n건' + 날짜 칩 'M/D · n건 ›' → 그날 출퇴근 탭 '이날 근무 확정' 버튼(#confirm-day)
//   내가 정할 연장이 없고 근무자 확인만 기다리면 '다시 알리기 ›'
// 기능 · 출퇴근 탭 연장 칸 '다시 알리기' (app/actions/admin.ts remindOvertime · AttTab)
//   담당자가 인정했는데(ot_by admin · pending) 근무자가 확인 안 한 근무 → 문의함 글('⏱ 연장 근무 확인') + 알림 · 연장 상태·금액 그대로
//   같은 근무는 10분에 한 번 ('방금 알렸어요…') · 다시 알린 때 '· 방금 다시 알림' (톡 0.25초)
// 디자인 · 줄이 차례로 0.25초 (rise) · 누름 반응 · 바로 가기로 오면 테두리 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 자료 분리 점검 33: 다른 회사 대표 · 근무자가 다시 알리기를 직접 불러도 안 감 · 다른 회사 관리자는 우리 공고 정산 탭 못 봄 · 대조: 우리 대표는 됨
// node scripts/qa/batch566.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5660000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const M = id('aaaaaaaa', 1)
const [X, Y, Z] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const JP = id('cccccccc', 1)
const APPS = [1, 2, 3].map((n) => id('11111111', n))
const [AX1, AY1, AZ1, AX2, AY2] = [1, 2, 3, 4, 5].map((n) => id('eeeeeeee', n))
const NAME = { X: '오육육대기', Y: '오육육연장', Z: '오육육종료없음' }
const HEAD = '⏱ 연장 근무 확인'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const D1 = addDays(today, -3), D2 = addDays(today, -2)
const WD = '일월화수목금토'
const fmt = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}(${WD[new Date(`${d}T00:00:00Z`).getUTCDay()]})` }
const short = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}` }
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
const reminders = async (uid) => ((await rest(`messages?thread_user_id=eq.${uid}`)) ?? []).filter((m) => String(m.body).startsWith(`${HEAD}\n`))

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째566', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5661', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표566', phone: '01056600003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  for (const [uid, name, phone] of [[X, NAME.X, '01056600011'], [Y, NAME.Y, '01056600012'], [Z, NAME.Z, '01056600013']]) {
    await rest('users', 'POST', { ...uw, id: uid, name, phone, nickname: null, attendance: [], ratings: [], bank_account_enc: 'x', careers: [], created_at: '2026-09-01T00:00:00Z' })
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  await rest('jobs', 'POST', { ...jb, ...pay, id: JP, company_id: C1, company: { company_name: c1.company_name }, title: '연장 정리566', status: 'closed', start_date: D1, end_date: D2, start_time: '10:00:00', end_time: '14:00:00', headcount: 5, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
  const [full] = await rest(`jobs?id=eq.${JP}`)
  for (const [aid, uid, name] of [[APPS[0], X, NAME.X], [APPS[1], Y, NAME.Y], [APPS[2], Z, NAME.Z]]) {
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: JP, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: uid, name, phone: '0105660000' } })
  }
  // D1: X·Y 10~14 (확정 전) · Z 시작만 / D2: X 10~15:30 (연장 90분 · 내가 인정 · 근무자 확인 대기 · 확정 전) · Y 10~15 (연장 60분 · 아직 아무도 안 정함 · 확정됨)
  const rows = [
    [AX1, X, D1, '14:00', false, null, null, 0],
    [AY1, Y, D1, '14:00', false, null, null, 0],
    [AZ1, Z, D1, null, false, null, null, 0],
    [AX2, X, D2, '15:30', false, 'pending', 'admin', 90],
    [AY2, Y, D2, '15:00', true, null, null, 0],
  ]
  for (const [aid, uid, date, out, confirmed, ot_status, ot_by, ot_minutes] of rows) {
    await rest('attendance', 'POST', {
      id: aid, company_id: C1, job_id: JP, user_id: uid, work_date: date, clock_in: kst(date, '10:00'), clock_out: out ? kst(date, out) : null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed, paid: false, paid_at: null, ot_minutes, ot_status, ot_by, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: full, // 가짜 DB는 join(job:jobs)을 안 해서 줄에 같이 넣어 둠 (다른 점검과 같음)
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
  const inView = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.height > 0 }).catch(() => false)
  try {
    const a = await mk(A)
    const payTab = async () => {
      await a.goto(`${D}/admin/jobs/${JP}?tab=pay`, { waitUntil: 'networkidle' })
      await a.locator('[data-pay-warn]').waitFor({ timeout: 10000 }).catch(() => {})
      await a.waitForTimeout(400)
    }
    // ── 1. 정산 탭: 세 줄 ──
    await payTab()
    const warn = a.locator('[data-pay-warn]')
    const kinds = await warn.locator('[data-pay-todo]').evaluateAll((els) => els.map((e) => e.getAttribute('data-pay-todo')))
    ok("줄 세 개: 연장 확인 전 → 퇴근 기록 없음 → 확정 전", JSON.stringify(kinds) === JSON.stringify(['ot', 'missing', 'unconfirmed']), kinds.join(','))
    const ot = warn.locator('[data-pay-todo=ot]')
    const otText = one(await ot.innerText())
    ok("연장 줄: '연장 확인 전 2건'", otText.startsWith('연장 확인 전 2건'), otText)
    ok(`연장 줄 아랫글: '종료 시각까지만 계산돼 있어요 · ${NAME.Y} ${short(D2)} 외 1건 · 근무자 확인 기다림 1'`, one(await ot.locator('[data-pay-todo-sub]').innerText()) === `종료 시각까지만 계산돼 있어요 · ${NAME.Y} ${short(D2)} 외 1건 · 근무자 확인 기다림 1`, one(await ot.locator('[data-pay-todo-sub]').innerText()))
    ok("내가 정할 연장이 있으면 오른쪽 '확인 ›'", one(await ot.locator('[data-pay-todo-go]').innerText()) === '확인 ›')
    const otHref = (await ot.getAttribute('href')) || ''
    ok('연장 줄 → 출퇴근 탭 그날 · 내가 정할 사람 연장 칸', otHref === `/admin/jobs/${JP}?tab=att&date=${D2}#ot-${Y}`, otHref)
    const miss = warn.locator('[data-pay-todo=missing]')
    const missText = one(await miss.innerText())
    ok(`퇴근 기록 줄: '퇴근 기록 없음 1건' · 예전 글 '퇴근 기록이 없는 근무 1건은 금액에서 빠져 있어요' · '${NAME.Z} ${short(D1)}' · '고치기 ›'`, missText.startsWith('퇴근 기록 없음 1건') && missText.includes('퇴근 기록이 없는 근무 1건은 금액에서 빠져 있어요') && missText.includes(`${NAME.Z} ${short(D1)}`) && missText.endsWith('고치기 ›'), missText)
    const fixHref = (await warn.locator('[data-fix-link]').getAttribute('href')) || ''
    ok('고치기 링크는 예전 그대로 (그날 · 그 사람 고치기 칸)', fixHref === `/admin/jobs/${JP}?tab=att&date=${D1}&fix=${Z}#att-${Z}`, fixHref)
    const un = warn.locator('[data-pay-todo=unconfirmed]')
    ok("확정 전 줄: '확정 전 근무 3건' · '날짜를 누르면 그날 확정해요'", one(await un.innerText()).startsWith('확정 전 근무 3건 날짜를 누르면 그날 확정해요'), one(await un.innerText()))
    const chips = await un.locator('[data-pay-unconf-day]').evaluateAll((els) => els.map((e) => `${e.textContent.replace(/\s+/g, ' ').trim()}|${e.getAttribute('href')}`))
    ok(`날짜 칩: '${short(D1)} · 2건 ›' · '${short(D2)} · 1건 ›' → 그날 #confirm-day`, JSON.stringify(chips) === JSON.stringify([`${short(D1)} · 2건 ›|/admin/jobs/${JP}?tab=att&date=${D1}#confirm-day`, `${short(D2)} · 1건 ›|/admin/jobs/${JP}?tab=att&date=${D2}#confirm-day`]), chips.join(' / '))
    const wt = one(await warn.innerText())
    ok("예전 긴 문장('서로 확인되지 않아' · '출퇴근 탭에서 확인해 주세요')은 없음 · 해요체", !wt.includes('서로 확인되지 않아') && !wt.includes('출퇴근 탭에서 확인해 주세요') && !wt.includes('있습니다'), wt)
    const anim = await warn.locator('[data-pay-todo]').evaluateAll((els) => els.map((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration, getComputedStyle(e).animationDelay]))
    ok('줄이 차례로 올라옴 (rise 0.25초 · 0 / 0.04 / 0.08초)', anim.every((x) => x[0].includes('rise') && x[1] === '0.25s') && anim.map((x) => x[2]).join(',') === '0s,0.04s,0.08s', JSON.stringify(anim))
    const tr = await ot.evaluate((e) => [getComputedStyle(e).transitionProperty, getComputedStyle(e).transitionDuration])
    ok('누름 반응 (배경색 0.15초)', tr[0].includes('background-color') && tr[1].includes('0.15s'), tr.join(' '))
    const chipBox = await un.locator('[data-pay-unconf-day]').first().boundingBox()
    ok('날짜 칩 누르기 좋은 높이 (32px)', chipBox && chipBox.height >= 31, String(chipBox?.height))
    ok('360px: 옆으로 안 밀림 (정산 탭)', await noSide(a))
    const rowsTaller = await warn.locator('[data-pay-todo]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
    ok('줄마다 너무 길지 않음 (각 90px 이하)', rowsTaller.every((h) => h <= 90), rowsTaller.join(','))
    if (SHOTS) {
      await warn.scrollIntoViewIfNeeded()
      await a.waitForTimeout(400)
      await a.screenshot({ path: `${SHOTS}/566-pay-todo.png` })
    }

    // ── 2. 연장 줄 → 출퇴근 탭 그 사람 연장 칸 ──
    await ot.click()
    await a.waitForURL((u) => u.searchParams.get('tab') === 'att' && u.searchParams.get('date') === D2, { timeout: 10000 }).catch(() => {})
    const boxY = a.locator(`#ot-${Y}`)
    await boxY.waitFor({ timeout: 10000 }).catch(() => {})
    await a.waitForTimeout(700)
    ok('출퇴근 탭: 그날 · 그 사람 연장 칸이 화면 안', await inView(boxY))
    ok('그 칸에 테두리 표시 (data-hash-focus · ring)', (await boxY.getAttribute('data-hash-focus')) !== null && (await boxY.evaluate((e) => getComputedStyle(e).boxShadow)) !== 'none')
    ok("Y 칸: '연장 인정' · '불인정' (다시 알리기 없음)", (await boxY.locator('button', { hasText: '연장 인정' }).count()) === 1 && (await boxY.locator('[data-ot-remind]').count()) === 0)
    const boxX = a.locator(`#ot-${X}`)
    ok("X 칸: '인정함, 근무자 확인 대기' + '다시 알리기' (연장 인정 버튼은 없음)", one(await boxX.innerText()).includes('인정함, 근무자 확인 대기') && (await boxX.locator('[data-ot-remind] button').count()) === 1 && (await boxX.locator('button', { hasText: '연장 인정' }).count()) === 0, one(await boxX.innerText()))
    ok('아직 안 보냈으면 다시 알린 때 없음', (await boxX.locator('[data-ot-reminded]').count()) === 0)
    ok('360px: 옆으로 안 밀림 (출퇴근)', await noSide(a))

    // ── 3. 다시 알리기 ──
    await boxX.locator('[data-ot-remind] button').click()
    // 안내(?m=)는 화면 위쪽 안내로 뜬 뒤 주소에서 지워짐 (Flash) → 안내 글로 확인
    const toast1 = await a.locator('[role=status]', { hasText: '연장 확인을 다시 알렸어요.' }).first().waitFor({ timeout: 10000 }).then(() => true, () => false)
    await a.waitForTimeout(800)
    ok("돌아온 화면: 그날 출퇴근 탭 + 안내 '연장 확인을 다시 알렸어요.' + #ot-X", toast1 && new URL(a.url()).hash === `#ot-${X}` && new URL(a.url()).searchParams.get('date') === D2 && new URL(a.url()).searchParams.get('tab') === 'att', a.url())
    const sent = await reminders(X)
    ok('X 문의함에 한 건 (우리 회사 · 이 공고 · 담당자 글)', sent.length === 1 && sent[0].company_id === C1 && sent[0].job_id === JP && sent[0].from_admin === true, JSON.stringify(sent.map((m) => [m.company_id, m.job_id])))
    const body = sent[0]?.body ?? ''
    ok(`글: '${HEAD}' / '${fmt(D2)} 연장 정리566 · 담당자가 연장 1시간 30분을 인정했어요. 맞으면 … ‘맞아요, 확인’…'`, body.split('\n')[1]?.startsWith(`${fmt(D2)} 연장 정리566 · 담당자가 연장 1시간 30분을 인정했어요.`) && body.includes('‘맞아요, 확인’'), body)
    const [ax] = await rest(`attendance?id=eq.${AX2}`)
    ok('연장 상태·분은 그대로 (대기 · 내가 인정 · 90분)', ax.ot_status === 'pending' && ax.ot_by === 'admin' && ax.ot_minutes === 90)
    const logs = ((await rest('audit_logs')) ?? []).filter((l) => l.action === 'overtime.remind')
    ok('기록: overtime.remind (우리 대표 · X)', logs.length === 1 && logs[0].actor_id === A && logs[0].target_user_id === X, JSON.stringify(logs.map((l) => [l.actor_id, l.target_user_id])))
    const reminded = a.locator(`#ot-${X} [data-ot-reminded]`)
    ok("X 칸에 '· 방금 다시 알림' (톡 0.25초)", one(await reminded.innerText().catch(() => '')) === '· 방금 다시 알림' && (await reminded.getAttribute('data-ot-reminded')) === 'now' && (await reminded.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration].join(' '))).includes('0.25s'))
    ok('돌아오면 그 사람 연장 칸이 화면 안', await inView(a.locator(`#ot-${X}`)))
    ok('360px: 옆으로 안 밀림 (다시 알린 뒤)', await noSide(a))
    if (SHOTS) {
      await a.locator(`#ot-${X}`).evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await a.waitForTimeout(400)
      await a.screenshot({ path: `${SHOTS}/566-ot-remind.png` })
    }
    // 바로 또 누르면: 막음
    await a.locator(`#ot-${X} [data-ot-remind] button`).click()
    const toast2 = await a.locator('[role=status]', { hasText: '방금 알렸어요. 10분 뒤에 다시 보낼 수 있어요.' }).first().waitFor({ timeout: 10000 }).then(() => true, () => false)
    ok("10분 안에 또 누르면 '방금 알렸어요. 10분 뒤에 다시 보낼 수 있어요.' · 글은 그대로 한 건", toast2 && (await reminders(X)).length === 1, a.url())

    // ── 4. 근무자 화면: 알림 글 · 확인 카드 그대로 ──
    const x = await mk(X)
    await x.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const card = one(await x.locator('main').innerText())
    ok("근무자 내 근무: '담당자가 연장 1시간 30분을 인정했어요' + '맞아요, 확인' (예전 그대로)", card.includes('담당자가 연장 1시간 30분을 인정했어요') && card.includes('맞아요, 확인'))

    // ── 5. 자료 분리 점검 33 ──
    ok('점검 준비: 서버 주소를 찾음', !!idOf('admin', 'remindOvertime'))
    const m = await mk(M)
    await m.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    await rest(`rate_events?bucket=eq.ot-remind:${AX2}`, 'DELETE')
    await call(m, 'admin', 'remindOvertime', [AX2])
    ok('다른 회사 대표가 우리 근무 다시 알리기를 직접 불러도 안 감', (await reminders(X)).length === 1)
    await call(x, 'admin', 'remindOvertime', [AX2])
    ok('근무자가 직접 불러도 안 감', (await reminders(X)).length === 1)
    const mlogs = ((await rest('audit_logs')) ?? []).filter((l) => l.action === 'overtime.remind' && l.actor_id !== A)
    ok('다른 사람 이름으로 남은 기록 없음', mlogs.length === 0)
    const r = await m.goto(`${D}/admin/jobs/${JP}?tab=pay`, { waitUntil: 'networkidle' })
    const mt = one(await m.locator('body').innerText())
    ok('다른 회사 대표는 우리 공고 정산 탭에서 우리 근무자·줄을 못 봄', (r?.status() === 404 || !mt.includes(NAME.Y)) && (await m.locator('[data-pay-warn]').count()) === 0, String(r?.status()))
    // Y는 아무도 안 정한 연장 → 다시 알리기 대상 아님
    await call(a, 'admin', 'remindOvertime', [AY2])
    ok('아직 인정하지 않은 연장(Y)은 다시 알리기로 안 감', (await reminders(Y)).length === 0)
    // 대조: 같은 방법으로 우리 대표는 됨 (10분 막음을 지운 뒤)
    await rest(`rate_events?bucket=eq.ot-remind:${AX2}`, 'DELETE')
    await call(a, 'admin', 'remindOvertime', [AX2])
    ok('대조: 우리 대표는 같은 방법으로 보내짐', (await reminders(X)).length === 2)

    // ── 6. 날짜 칩 → 그날 '이날 근무 확정' 버튼 → 확정하면 칩이 줄어듦 ──
    await payTab()
    await a.locator(`[data-pay-unconf-day="${D1}"]`).click()
    await a.waitForURL((u) => u.searchParams.get('date') === D1, { timeout: 10000 }).catch(() => {})
    const cd = a.locator('#confirm-day')
    await cd.waitFor({ timeout: 10000 }).catch(() => {})
    await a.waitForTimeout(700)
    ok("그날 출퇴근 탭 '이날 근무 확정' 버튼이 화면 안 + 테두리", (await inView(cd)) && (await cd.getAttribute('data-hash-focus')) !== null && (await cd.evaluate((e) => getComputedStyle(e).boxShadow)) !== 'none')
    await cd.locator('button').click()
    await a.waitForURL((u) => (u.searchParams.get('m') ?? '').includes('확정'), { timeout: 10000 }).catch(() => {})
    await payTab()
    const chips2 = await a.locator('[data-pay-unconf-day]').evaluateAll((els) => els.map((e) => e.getAttribute('data-pay-unconf-day')))
    ok(`확정하면 '확정 전 근무 1건' · 칩은 ${short(D2)}만`, one(await a.locator('[data-pay-todo=unconfirmed]').innerText()).startsWith('확정 전 근무 1건') && JSON.stringify(chips2) === JSON.stringify([D2]), chips2.join(','))

    // ── 7. 내가 정할 연장이 없으면 '다시 알리기 ›' ──
    await rest(`attendance?id=eq.${AY2}`, 'PATCH', { ot_status: 'pending', ot_by: 'admin', ot_minutes: 60 })
    await payTab()
    const ot2 = a.locator('[data-pay-todo=ot]')
    ok("근무자 확인만 기다리면 '다시 알리기 ›' · 아랫글에 '근무자 확인 기다림' 숫자 없음 (모두 같아서)", one(await ot2.locator('[data-pay-todo-go]').innerText()) === '다시 알리기 ›' && !one(await ot2.innerText()).includes('근무자 확인 기다림'), one(await ot2.innerText()))
    ok('그때도 그날 · 그 사람 연장 칸으로', /\?tab=att&date=\d{4}-\d\d-\d\d#ot-/.test((await ot2.getAttribute('href')) || '') && ((await ot2.getAttribute('href')) || '').includes(`date=${D2}`))

    // ── 8. 움직임 줄이기 ──
    const rm = await mk(A, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/admin/jobs/${JP}?tab=pay`, { waitUntil: 'networkidle' })
    const an = await rm.locator('[data-pay-todo]').evaluateAll((els) => els.map((e) => getComputedStyle(e).animationName))
    ok('움직임 줄이기: 줄 올라옴 없음', an.length > 0 && an.every((n) => n === 'none'), an.join(','))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  }
  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
