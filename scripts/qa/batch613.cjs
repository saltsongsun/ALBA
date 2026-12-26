// 묶음 613 (✏️ 사용자 요청 2026-12-21 — 공고에 날짜마다 다른 근무시간)
// 기능 · 여러 날 공고에서 날짜마다 시간을 따로 (예: 24일 9~18시, 25일 10~15시)
//   · 공고 고치기: '날짜마다 시간 다르게' 스위치 → 날마다 한 줄 (시작 · 종료) · 바꾼 날만 연한 색 + '되돌리기' · 'n일 다름' 칩
//   · 저장 칸에는 기본 시간과 다른 날만 (기본과 같게 고치면 안 남음) · 끄면 '저장하면 n일 모두 기본 시간이에요' → 저장하면 없어짐
//   · 바뀐 것 미리 보기 '날짜별' 줄 + 확정자에게 계속할지 묻는다는 안내 · 저장하면 바뀐 날마다 그날 일하는 확정자에게 그날 시간으로 동의 요청
//   · 근무자 공고 화면·관리자 공고 화면: '날짜마다 시간이 달라요 · n일' 목록 + '나머지 날은 기본 시간' · 공고 카드·관리자 공고 목록: '날짜마다 시간 다름' 칩
//   · 출퇴근 탭: 그날 시간이 13시까지인 날 15시에 퇴근하면 연장 칸 (기본 18시였다면 없었을 것) · 다른 날은 없음
//   · 하루짜리 공고엔 스위치가 없음 · 움직임 줄이기면 펼침·칩 움직임 없음 · 360px 옆으로 밀림 없음
// 자료 분리 · 다른 회사 관리자가 saveJob을 직접 불러 날짜별 시간을 넣어도 막힘 ('공고를 찾을 수 없습니다') · 공고 화면도 안 보임
// node scripts/qa/batch613.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6130000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), M2 = id('aaaaaaaa', 1), U = id('bbbbbbbb', 1)
const JD = id('cccccccc', 1), JE = id('cccccccc', 2), JS = id('cccccccc', 3), JP = id('cccccccc', 4)
const APD = id('eeeeeeee', 1), APP = id('eeeeeeee', 2)
const AT1 = id('dddddddd', 1), AT2 = id('dddddddd', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const mdw = (d) => `${md(d)}(${'일월화수목금토'[new Date(`${d}T00:00:00Z`).getUTCDay()]})`
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (form: FormData 인자)
const call = (p, file, name, args, form) =>
  p.evaluate(
    async ({ id, args, form }) => {
      const body = new FormData()
      for (const [k, v] of Object.entries(form)) for (const x of [].concat(v)) body.append(`_1_${k}`, x)
      body.append('0', JSON.stringify([...args, '$K1']))
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component' }, body })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text: await r.text() }
    },
    { id: idOf(file, name), args, form },
  )
const keys = (o) => Object.keys(o ?? {}).sort().join(',')
const tm = (o, d) => (o?.[d] ? `${String(o[d].start).slice(0, 5)}~${String(o[d].end).slice(0, 5)}` : '')

;(async () => {
  // 자정 바로 앞이면 '오늘'이 테스트 중에 바뀜 → 넘어갈 때까지 기다림
  while (kHM() >= '23:50') await sleep(15000)
  const T0 = kday(0), T1 = kday(1), T2 = kday(2), T3 = kday(3), P1 = kday(-3), P2 = kday(-2)
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const common = { ...jb, ...pay, company_id: C1, company: { company_name: c1.company_name }, status: 'open', headcount: 3, hidden_fields: [], required_docs: [], meeting_point: null, lat: null, lng: null, gps_required: false, pay_day: null, start_time: '09:00:00', end_time: '18:00:00', day_times: null, applications: [], attendance: [], created_at: at }
  // JD: 오늘~3일 뒤 · 기본 9~18시 · 오늘 10~15시 · 모레 13~22시 · W 확정
  const DT0 = { [T0]: { start: '10:00', end: '15:00' }, [T2]: { start: '13:00', end: '22:00' } }
  const jd = { ...common, id: JD, title: '날짜별 시간613', start_date: T0, end_date: T3, day_times: DT0 }
  await rest('jobs', 'POST', jd)
  await rest('applications', 'POST', { id: APD, company_id: C1, job_id: JD, user_id: W, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: jd, user: { id: W, name: uw.name, phone: '01061300009' } })
  // JE: 내일~3일 뒤 · 날짜별 없음 · JS: 내일 하루
  await rest('jobs', 'POST', { ...common, id: JE, title: '날짜별 켜기613', start_date: T1, end_date: T3 })
  await rest('jobs', 'POST', { ...common, id: JS, title: '하루짜리613', start_date: T1, end_date: T1 })
  // JP: 사흘 전~그저께 (끝난 공고) · 사흘 전만 9~13시 · W가 그날 9~15시 근무 (그날 기준으로 연장 120분) · 그저께는 9~18시 (연장 없음)
  const jp = { ...common, id: JP, title: '지난 날짜별613', status: 'closed', start_date: P1, end_date: P2, day_times: { [P1]: { start: '09:00', end: '13:00' } } }
  await rest('jobs', 'POST', jp)
  const [full] = await rest(`jobs?id=eq.${JP}`)
  await rest('applications', 'POST', { id: APP, company_id: C1, job_id: JP, user_id: W, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: W, name: uw.name, phone: '01061300009' } })
  for (const [aid, date, out] of [[AT1, P1, '15:00'], [AT2, P2, '18:00']]) {
    await rest('attendance', 'POST', {
      id: aid, company_id: C1, job_id: JP, user_id: W, work_date: date, clock_in: kst(date, '09:00'), clock_out: kst(date, out), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid: false, paid_at: null, ot_minutes: null, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: full, // 가짜 DB는 join(job:jobs)을 안 해서 줄에 같이 넣어 둠 (다른 점검과 같음)
    })
  }
  // 공고 카드 확인용 근무자 U (지원 없음) · 다른 회사 C2 대표 M2
  await rest('users', 'POST', { ...ub, id: U, name: '날짜보기613', phone: '01061300001', nickname: null, attendance: [], ratings: [], careers: [], created_at: '2026-09-01T00:00:00Z' })
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째육일삼', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6131', created_at: at })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘째대표613', phone: '01061300002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M2, role: 'owner', created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); localStorage.setItem('install-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = async (p, name) => SHOTS && p.screenshot({ path: `${SHOTS}/batch613-${name}.png` }).catch(() => {})
  const openEdit = async (p, jid) => {
    await p.goto(`${D}/admin/jobs/${jid}/edit`)
    await p.locator('#job-form').waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(150)
    await p.evaluate(() => document.querySelectorAll('#job-form details').forEach((d) => (d.open = true)))
    await p.waitForTimeout(350)
  }
  const hidden = (p) => p.locator('#job-form input[name="day_times"]').inputValue().catch(() => null)
  const parsed = async (p) => { const v = await hidden(p); try { return v ? JSON.parse(v) : {} } catch { return null } }
  const save = async (p, jid) => {
    await p.locator('#job-form button[type="submit"]').click()
    await p.waitForURL((u) => u.pathname === `/admin/jobs/${jid}` && u.searchParams.has('m'), { timeout: 20000 }).catch(() => {})
    return decodeURIComponent(new URL(p.url()).searchParams.get('m') ?? '')
  }
  const dbJob = async (jid) => ((await rest(`jobs?id=eq.${jid}`)) ?? [])[0] ?? {}

  try {
    // ── 1. 근무자 공고 화면: 날짜별 목록 ──
    const w = await mk(W)
    await w.goto(`${D}/jobs/${JD}`, { waitUntil: 'networkidle' }).catch(() => {})
    const wl = w.locator('[data-day-times-list]')
    const wt = one(await wl.first().innerText().catch(() => ''))
    ok("근무자 공고: '날짜마다 시간이 달라요 · 2일'", wt.startsWith('날짜마다 시간이 달라요 · 2일'), wt)
    ok(`오늘(${md(T0)}) 10:00 ~ 15:00 · 모레(${md(T2)}) 13:00 ~ 22:00`, one(await w.locator(`[data-day-time="${T0}"]`).innerText().catch(() => '')).replace(/ 오늘$/, '').endsWith('10:00 ~ 15:00') && one(await w.locator(`[data-day-time="${T2}"]`).innerText().catch(() => '')).endsWith('13:00 ~ 22:00')) // ✏️ 정기 개선 2026-12-26 20:35: 오늘 줄 끝 '오늘' 칩은 빼고 비교 (예전: 그대로 endsWith)
    ok("'나머지 날은 09:00 ~ 18:00' · 날짜 줄 2개뿐", wt.includes('나머지 날은 09:00 ~ 18:00') && (await w.locator('[data-day-time]').count()) === 2, wt)
    ok('근무자 공고 360px 옆으로 밀림 없음', await noSide(w))
    await wl.first().scrollIntoViewIfNeeded().catch(() => {})
    await shot(w, 'worker-job')

    // ── 2. 공고 카드 칩 (지원 안 한 근무자 홈) ──
    const u = await mk(U)
    await u.goto(`${D}/`, { waitUntil: 'networkidle' }).catch(() => {})
    const cardD = u.locator(`a[href="/jobs/${JD}"]`).first()
    const cardE = u.locator(`a[href="/jobs/${JE}"]`).first()
    ok("홈 공고 카드: 날짜별 공고에 '날짜마다 시간 다름' 칩", (await cardD.locator('[data-day-times-mark]').count()) === 1 && one(await cardD.locator('[data-day-times-mark]').innerText().catch(() => '')) === '날짜마다 시간 다름')
    ok('홈 공고 카드: 날짜별 없는 공고엔 칩 없음', (await cardE.count()) === 1 && (await cardE.locator('[data-day-times-mark]').count()) === 0)
    ok('홈 360px 옆으로 밀림 없음', await noSide(u))
    await cardD.scrollIntoViewIfNeeded().catch(() => {})
    await shot(u, 'home-card')

    // ── 3. 관리자 공고 목록·공고 화면 ──
    const a = await mk(A)
    await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' }).catch(() => {})
    const marks = await a.evaluate(() => [...document.querySelectorAll('[data-day-times-mark]')].filter((m) => m.offsetParent).map((m) => (m.closest('a,li,tr')?.textContent ?? '').replace(/\s+/g, ' ')))
    ok("관리자 공고 목록: '날짜별 시간613' 줄에 칩 · 날짜별 없는 공고엔 없음", marks.some((t) => t.includes('날짜별 시간613')) && marks.every((t) => /날짜별 시간613|지난 날짜별613/.test(t)), JSON.stringify(marks.map((t) => t.slice(0, 40))))
    ok('관리자 공고 목록 360px 옆으로 밀림 없음', await noSide(a))
    await a.goto(`${D}/admin/jobs/${JD}`, { waitUntil: 'networkidle' }).catch(() => {})
    const at1 = one(await a.locator('[data-day-times-list]').first().innerText().catch(() => ''))
    ok('관리자 공고 화면 머리: 날짜별 목록 (오늘 10~15 · 모레 13~22)', at1.startsWith('날짜마다 시간이 달라요 · 2일') && at1.includes('10:00 ~ 15:00') && at1.includes('13:00 ~ 22:00'), at1)
    ok('관리자 공고 화면 360px 옆으로 밀림 없음', await noSide(a))
    await shot(a, 'admin-job')

    // ── 4. 공고 고치기 (JD): 켜진 채로 열림 → 내일 11시 시작 · 모레 되돌리기 → 저장 ──
    await openEdit(a, JD)
    const tog = a.locator('[data-day-times-toggle]')
    ok('고치기: 스위치 켜진 채로 (aria-checked=true)', (await tog.getAttribute('aria-checked').catch(() => null)) === 'true')
    ok('날마다 한 줄 (4일) · 바꾼 날 2줄 · 칩 \'2일 다름\'', (await a.locator('[data-day-row]').count()) === 4 && (await a.locator('[data-day-row][data-changed]').count()) === 2 && one(await a.locator('[data-day-times-count]').innerText().catch(() => '')) === '2일 다름')
    let pv = await parsed(a)
    ok('숨은 칸: 오늘·모레만', keys(pv) === [T0, T2].sort().join(',') && tm(pv, T0) === '10:00~15:00' && tm(pv, T2) === '13:00~22:00', JSON.stringify(pv))
    ok('처음엔 바뀐 것 미리 보기에 날짜별 줄 없음', (await a.locator('[data-change-row="daytimes"]').count()) === 0)
    await a.locator(`[data-day-row="${T1}"] input[aria-label$="시작"]`).fill('11:00')
    await a.waitForTimeout(350)
    ok("내일 11:00 시작 → '3일 다름' · 내일 줄 연한 색", one(await a.locator('[data-day-times-count]').innerText().catch(() => '')) === '3일 다름' && (await a.locator(`[data-day-row="${T1}"][data-changed]`).count()) === 1)
    await a.locator(`[data-day-row="${T2}"] [data-day-reset]`).click()
    await a.waitForTimeout(350)
    pv = await parsed(a)
    ok("모레 '되돌리기' → '2일 다름' · 모레 9~18시", one(await a.locator('[data-day-times-count]').innerText().catch(() => '')) === '2일 다름' && (await a.locator(`[data-day-row="${T2}"][data-changed]`).count()) === 0 && (await a.locator(`[data-day-row="${T2}"] input[aria-label$="시작"]`).inputValue()) === '09:00' && (await a.locator(`[data-day-row="${T2}"] input[aria-label$="종료"]`).inputValue()) === '18:00')
    ok('숨은 칸: 오늘(10~15) · 내일(11~18)', keys(pv) === [T0, T1].sort().join(',') && tm(pv, T0) === '10:00~15:00' && tm(pv, T1) === '11:00~18:00', JSON.stringify(pv))
    const row = one(await a.locator('[data-change-row="daytimes"]').innerText().catch(() => ''))
    ok("미리 보기 '날짜별': 내일 09:00~18:00 → 11:00~18:00 · 모레 13:00~22:00 → 09:00~18:00", row.includes(`${mdw(T1)} 09:00~18:00, ${mdw(T2)} 13:00~22:00`) && row.includes(`${mdw(T1)} 11:00~18:00, ${mdw(T2)} 09:00~18:00`), row)
    ok("미리 보기: '확정 1명에게는 바뀐 시간으로 계속할지 물어봐요'", one(await a.locator('[data-change-to]').first().innerText().catch(() => '')).includes('확정 1명에게는 바뀐 시간으로 계속할지 물어봐요'))
    ok('고치기 360px 옆으로 밀림 없음', await noSide(a))
    await a.locator('[data-day-times]').scrollIntoViewIfNeeded().catch(() => {})
    await shot(a, 'edit-rows')
    const before = ((await rest(`messages?job_id=eq.${JD}`)) ?? []).length
    const flash = await save(a, JD)
    ok("저장 알림: '확정·지원자 1명에게 바뀐 내용을 알렸어요.' + '바뀐 날의 시간으로 계속할지 동의를 요청했어요.'", flash.includes('확정·지원자 1명에게 바뀐 내용을 알렸어요.') && flash.includes('확정자에게 바뀐 날의 시간으로 계속할지 동의를 요청했어요.'), flash)
    const jd2 = await dbJob(JD)
    ok('DB: 오늘 10~15 · 내일 11~18 만 (모레는 기본으로 돌아가 빠짐)', keys(jd2.day_times) === [T0, T1].sort().join(',') && tm(jd2.day_times, T0) === '10:00~15:00' && tm(jd2.day_times, T1) === '11:00~18:00', JSON.stringify(jd2.day_times))
    ok('DB: 기본 시간 09:00~18:00 그대로', String(jd2.start_time).slice(0, 5) === '09:00' && String(jd2.end_time).slice(0, 5) === '18:00')
    const sc = ((await rest(`shift_changes?job_id=eq.${JD}`)) ?? []).filter((r) => r.user_id === W && r.status === 'pending')
    const scOf = (d) => sc.find((r) => r.work_date === d)
    ok('W에게 그날 시간으로 동의 요청: 내일 11:00~18:00 (예전 09:00~18:00)', !!scOf(T1) && String(scOf(T1).start_time).slice(0, 5) === '11:00' && String(scOf(T1).end_time).slice(0, 5) === '18:00' && String(scOf(T1).prev_start).slice(0, 5) === '09:00', JSON.stringify(scOf(T1) ?? null))
    ok('모레 09:00~18:00 (예전 13:00~22:00) · 오늘(안 바뀜)은 요청 없음', !!scOf(T2) && String(scOf(T2).start_time).slice(0, 5) === '09:00' && String(scOf(T2).prev_start).slice(0, 5) === '13:00' && !scOf(T0) && sc.every((r) => r.work_date), String(sc.length))
    const msgs = ((await rest(`messages?job_id=eq.${JD}`)) ?? []).slice(before)
    ok("W에게 간 알림: '날짜별 시간:' 줄 + 계속 근무할지 알려 달라는 말", msgs.some((m) => m.thread_user_id === W && String(m.body).includes('날짜별 시간:') && String(m.body).includes('계속 근무할지 알려 주세요')), String(msgs.length))
    await w.goto(`${D}/jobs/${JD}`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('근무자 공고 다시: 오늘 10~15 · 내일 11~18 · 모레 줄 없음', one(await w.locator(`[data-day-time="${T1}"]`).innerText().catch(() => '')).endsWith('11:00 ~ 18:00') && (await w.locator(`[data-day-time="${T2}"]`).count()) === 0 && (await w.locator(`[data-day-time="${T0}"]`).count()) === 1)

    // ── 5. 날짜별 없는 공고 (JE): 켜기 → 모레 20시까지 → 저장 → 다시 끄기 → 저장 ──
    await openEdit(a, JE)
    ok('JE: 스위치 꺼짐 · 목록 없음 · 숨은 칸 비어 있음', (await tog.getAttribute('aria-checked').catch(() => null)) === 'false' && (await a.locator('#day-times-list').count()) === 0 && (await hidden(a)) === '')
    await tog.click()
    await a.waitForTimeout(80)
    const anim = await a.locator('#day-times-list').evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
    ok('켜면 목록이 펼쳐짐 (slide-down) · 3일 · 바꾼 날 없음 · 칩 없음', anim.includes('slide-down') && (await a.locator('[data-day-row]').count()) === 3 && (await a.locator('[data-day-row][data-changed]').count()) === 0 && (await a.locator('[data-day-times-count]').count()) === 0, anim)
    ok("목록 머리 '기본 09:00~18:00 · 다른 날만 고치세요'", one(await a.locator('#day-times-list > p').first().innerText().catch(() => '')) === '기본 09:00~18:00 · 다른 날만 고치세요')
    await a.locator(`[data-day-row="${T2}"] input[aria-label$="종료"]`).fill('20:00')
    await a.locator(`[data-day-row="${T3}"] input[aria-label$="시작"]`).fill('10:00')
    await a.locator(`[data-day-row="${T3}"] input[aria-label$="시작"]`).fill('09:00')
    await a.waitForTimeout(350)
    pv = await parsed(a)
    ok('기본과 같게 되돌린 날(3일 뒤)은 안 남음 · 숨은 칸 모레만', keys(pv) === T2 && tm(pv, T2) === '09:00~20:00' && (await a.locator(`[data-day-row="${T3}"][data-changed]`).count()) === 0, JSON.stringify(pv))
    ok("칩 '1일 다름'", one(await a.locator('[data-day-times-count]').innerText().catch(() => '')) === '1일 다름')
    await save(a, JE)
    let je = await dbJob(JE)
    ok('JE DB: 모레 09:00~20:00 만', keys(je.day_times) === T2 && tm(je.day_times, T2) === '09:00~20:00', JSON.stringify(je.day_times))
    await openEdit(a, JE)
    ok('다시 열면 켜진 채 · 바꾼 날 1줄', (await tog.getAttribute('aria-checked').catch(() => null)) === 'true' && (await a.locator('[data-day-row][data-changed]').count()) === 1)
    await tog.click()
    await a.waitForTimeout(250)
    ok("끄면 '저장하면 1일 모두 기본 시간이에요' · 숨은 칸 비움", one(await a.locator('[data-day-times-off]').innerText().catch(() => '')) === '저장하면 1일 모두 기본 시간이에요' && (await hidden(a)) === '')
    await shot(a, 'edit-off')
    await save(a, JE)
    je = await dbJob(JE)
    ok('끄고 저장 → DB 날짜별 없음', je.day_times == null, JSON.stringify(je.day_times))

    // ── 6. 하루짜리 공고엔 스위치 없음 ──
    await openEdit(a, JS)
    ok('하루짜리 공고: 날짜별 칸 없음', (await a.locator('#job-form').count()) === 1 && (await a.locator('[data-day-times]').count()) === 0 && (await a.locator('[data-day-times-toggle]').count()) === 0)

    // ── 7. 움직임 줄이기 ──
    const ar = await mk(A, { reducedMotion: 'reduce' })
    await openEdit(ar, JE)
    await ar.locator('[data-day-times-toggle]').click()
    await ar.waitForTimeout(80)
    const an2 = await ar.locator('#day-times-list').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
    await ar.locator(`[data-day-row="${T1}"] input[aria-label$="종료"]`).fill('17:00')
    await ar.waitForTimeout(100)
    const an3 = await ar.locator('[data-day-times-count]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
    ok('움직임 줄이기: 펼침·칩 움직임 없음', an2 === 'none' && an3 === 'none', `${an2} ${an3}`)
    await ar.context().close()

    // ── 8. 출퇴근 탭: 그날 시간 기준으로 연장 ──
    await a.goto(`${D}/admin/jobs/${JP}?tab=att&date=${P1}`, { waitUntil: 'networkidle' }).catch(() => {})
    const ot1 = a.locator(`#ot-${W}`)
    ok(`출퇴근 탭 ${md(P1)} (그날 9~13시 · 15시 퇴근): 연장 칸 나옴`, (await ot1.count()) === 1 && (await ot1.getAttribute('data-att-ot').catch(() => '')) === 'open')
    ok('그날 연장 칸에 120분 (기본 18시였다면 연장 없음)', /120분|2시간/.test(one(await ot1.innerText().catch(() => ''))), one(await ot1.innerText().catch(() => '')).slice(0, 80))
    ok('출퇴근 탭 360px 옆으로 밀림 없음', await noSide(a))
    await ot1.scrollIntoViewIfNeeded().catch(() => {})
    await shot(a, 'att-ot')
    await a.goto(`${D}/admin/jobs/${JP}?tab=att&date=${P2}`, { waitUntil: 'networkidle' }).catch(() => {})
    ok(`출퇴근 탭 ${md(P2)} (기본 9~18시 · 18시 퇴근): 연장 칸 없음`, (await a.locator('#att-tab, [data-att-ot], main').first().count()) === 1 && (await a.locator(`#ot-${W}`).count()) === 0)

    // ── 9. 자료 분리: 다른 회사 관리자 ──
    const m2 = await mk(M2)
    await m2.goto(`${D}/admin`, { waitUntil: 'networkidle' }).catch(() => {})
    const form = { title: '가짜613', start_date: T0, end_date: T3, start_time: '09:00', end_time: '18:00', hourly_wage: '10320', pay_type: 'hourly', status: 'open', location_name: '가짜', notify_change: 'on', day_times: JSON.stringify({ [T1]: { start: '05:00', end: '23:00' } }) }
    const r9 = await call(m2, 'admin', 'saveJob', [JD, null], form)
    const jd3 = await dbJob(JD)
    ok("다른 회사 관리자 saveJob(날짜별 시간 포함) → '공고를 찾을 수 없습니다' · DB 그대로", r9.text.includes('공고를 찾을 수 없습니다') && tm(jd3.day_times, T1) === '11:00~18:00' && jd3.title === '날짜별 시간613', String(r9.status))
    await m2.goto(`${D}/admin/jobs/${JD}`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('다른 회사 관리자: 공고 화면에 날짜별 목록 안 보임', (await m2.locator('[data-day-times-list]').count()) === 0 && !(await m2.content()).includes('날짜별 시간613'))
    await m2.goto(`${D}/admin/jobs/${JD}/edit`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('다른 회사 관리자: 고치기 화면에 날짜별 칸 안 보임', (await m2.locator('[data-day-times]').count()) === 0)
    // 대조: 우리 회사 관리자가 잘못된 시각을 보내면 저장 안 됨 (서버가 다시 확인)
    const bad = { ...form, title: '날짜별 켜기613', start_date: T1, day_times: JSON.stringify({ [T2]: { start: '25:00', end: '10:00' } }) }
    const r10 = await call(a, 'admin', 'saveJob', [JE, null], bad)
    je = await dbJob(JE)
    ok("우리 회사도 잘못된 시각은 막힘 ('시작·종료 시각을 입력해 주세요') · DB 그대로", r10.text.includes('시작·종료 시각을 입력해 주세요') && je.day_times == null && je.title === '날짜별 켜기613', String(r10.status))

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const jid of [JD, JE, JS, JP]) {
      for (const t of ['shift_changes', 'messages', 'signed_docs', 'attendance', 'applications']) await rest(`${t}?job_id=eq.${jid}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${jid}`, 'DELETE').catch(() => {})
    }
    await rest(`company_members?user_id=eq.${M2}`, 'DELETE').catch(() => {})
    for (const u of [M2, U]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
