// ✏️ 새 파일 · 묶음 557 (사용자 요청 2026-12-13 "근무 상태 전환과 / 첫날은 왔는데 둘째날에는 아파서 못온경우도 대응이 필요해")
// ① 근무자 '내 근무': 출근 전 · 오늘이 내 근무일이면 '🤒 아파서·다쳐서 오늘 못 가요' 접힌 칸
//    · 아파요/다쳤어요 · '남은 날도 못 가요' · 누르면 바뀌는 것 한 줄(빠짐/취소) · 오늘(과 남은 날)을 근무일에서 빼고 담당자에게 알림
//    · 첫날 일하고 둘째 날 못 옴 → 둘째 날만 빠지고 확정 그대로 · 마지막 날이어도 됨(일한 날 그대로) · 남는 날이 없으면 확정 취소
//    · 그 뒤 '🤒 오늘은 아파서 쉬는 날이에요' 카드 (다쳤으면 🩹 + 산재 안내) · 출근 기록이 있으면 막힘 · 남의 지원은 막힘
// ② 관리자 출퇴근 탭: 출근 기록 없는 확정자 줄에 '🤒 아파서·다쳐서 못 와요' → 아파서 쉼 (이날 · 남은 날도) · 근무자에게 안내
//    · '🤒 이날 아파서 쉼 n명' 이름 칩 · 위 숫자 줄 '· 🤒 아파서 쉼 n' · '· 🤒 먼저 귀가 n' · 앞으로의 날도 됨
//    · 출근 기록이 있는 날은 막힘 · 다른 회사 관리자는 억지로 보내도 못 함 (대조: 우리 회사는 됨)
// ③ 문의함 오늘 근무 줄: 아파서 먼저 귀가한 사람은 '오늘 🤒 아파서 귀가 HH:MM' (퇴근과 다르게)
// ④ 근무일 빼기(DateChange): 첫날 일한 확정 근무는 마지막 남은 날도 뺄 수 있음 (일한 적 없으면 예전처럼 막힘)
// 움직임 줄이기: 톡 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch557.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5570000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), M = id('aaaaaaaa', 1)
const U = (n) => id('bbbbbbbb', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (t) => new Date((typeof t === 'number' ? t : Date.parse(t)) + 9 * 3600e3).toISOString().slice(11, 16)
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const fd = (d) => `${md(d)}(${'일월화수목금토'[new Date(`${d}T00:00:00Z`).getUTCDay()]})` // 앱의 fmtDate와 같은 모양
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (form: FormData 인자 · 없으면 JSON 인자 · batch546과 같은 방식)
const call = (p, file, name, args, form) =>
  p.evaluate(
    async ({ id, args, form }) => {
      const headers = { 'Next-Action': id, Accept: 'text/x-component' }
      let body
      if (form) {
        body = new FormData()
        for (const [k, v] of Object.entries(form)) for (const x of [].concat(v)) body.append(`_1_${k}`, x)
        body.append('0', JSON.stringify([...args, '$K1']))
      } else {
        body = JSON.stringify(args)
        headers['Content-Type'] = 'text/plain;charset=UTF-8'
      }
      const r = await fetch(location.pathname, { method: 'POST', headers, body })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text: await r.text() }
    },
    { id: idOf(file, name), args, form },
  )
const INJURY = '근로복지공단 1588-0075'

;(async () => {
  const Y = kday(-1), T = kday(0), N = kday(1)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  // 어제 근무 (일한 날): 어제 09:00~18:00 (한국 시각)
  const yIn = new Date(`${Y}T00:00:00Z`).toISOString(), yOut = new Date(`${Y}T09:00:00Z`).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [], users = [], apps = {}, names = {}
  const mkJob = async (n, title, start, end) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: C1, company: { company_name: '주식회사 테스트' }, title, status: 'open', start_date: start, end_date: end, start_time: '00:10:00', end_time: '23:50:00', pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
    jobs.push(jid)
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const JA = await mkJob(1, '사흘 행사557', Y, N) // 어제·오늘·내일
  const JB = await mkJob(2, '이틀 행사557', Y, T) // 어제·오늘 (오늘이 마지막 날)
  const JC = await mkJob(3, '하루 행사557', T, T) // 오늘 하루
  const person = async (n, name, job, avail = null, worked = []) => {
    const uid = U(n)
    await rest('users', 'POST', { ...ub, id: uid, name, phone: `010557000${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
    users.push(uid)
    names[n] = name
    // 가짜 DB는 공고·사람을 함께 읽어 오지 않아서 job·user를 넣어 둠 (실제 DB에선 job:jobs(…)·user:users(…)로 읽힘)
    await rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: job.id, user_id: uid, company_id: C1, status: 'approved', available_dates: avail, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job, user: { id: uid, name, phone: `010557000${String(n).padStart(2, '0')}`, photo_at: null, member_type: 'worker' } })
    apps[n] = id('eeeeeeee', n)
    for (const [k, w] of worked.entries()) await rest('attendance', 'POST', { id: id('dddddddd', n * 10 + k), job_id: job.id, user_id: uid, company_id: C1, work_date: w.date, clock_in: w.in, clock_out: w.out, adj_in: null, adj_out: null, source: 'app', note: w.note ?? null, confirmed: false, paid: false, job })
    return uid
  }
  const yWork = [{ date: Y, in: yIn, out: yOut }]
  const U1 = await person(1, '둘째날하나', JA, null, yWork) // 근무자: 첫날 일함 · 오늘 아파요 → 오늘만 빠짐
  const U2 = await person(2, '마지막날둘', JB, null, yWork) // 근무자: 첫날 일함 · 마지막 날 다쳤어요 → 확정 그대로
  const U3 = await person(3, '하루셋', JC) // 근무자: 하루 근무 → 취소
  const U4 = await person(4, '남은날넷', JA, [T, N]) // 근무자: 오늘·내일 고름 · 남은 날도 → 취소
  const U5 = await person(5, '관리자다섯', JA, null, yWork) // 관리자: 오늘 다쳐서 쉼 (남은 날 그대로)
  const U6 = await person(6, '미래여섯', JA) // 관리자: 내일 아파서 쉼 · 움직임 줄이기
  const U7 = await person(7, '남의일곱', JA, [T, N]) // 다른 회사 관리자 시도 · 대조 (남은 날도 → 취소)
  const U8 = await person(8, '근무중여덟', JA, null, [{ date: T, in: ago(60), out: null }]) // 오늘 출근함 → 막힘
  const U9 = await person(9, '먼저귀가아홉', JA, null, [{ date: T, in: ago(180), out: ago(30), note: '아파서 먼저 귀가 · 관리자 기록' }])
  const U10 = await person(10, '일정빼기열', JB, null, yWork) // 근무일 빼기: 첫날 일함 → 마지막 날도 뺄 수 있음
  const U11 = await person(11, '안일한열하나', JB) // 대조: 일한 적 없음 → 예전처럼 막힘
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째557', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표557', phone: '01055700099', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  // 문의함에 보이게 아홉의 문의 하나 (사람 정보 함께)
  await rest('messages', 'POST', { id: 5570001, thread_user_id: U9, sender_id: U9, from_admin: false, job_id: JA.id, company_id: C1, body: '몸이 안 좋아서 먼저 들어갔어요', read_at: null, created_at: ago(20), user: { id: U9, name: names[9], phone: '01055700009', photo_at: null, member_type: 'worker' } })
  const appOf = async (n) => ((await rest(`applications?id=eq.${apps[n]}`)) ?? [])[0]
  const msgs = async (u) => (await rest(`messages?thread_user_id=eq.${u}`)) ?? []
  const logs = async (u) => ((await rest(`audit_logs?target_user_id=eq.${u}`)) ?? []).filter((x) => x.action === 'attendance.sickday')

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const ATT = (d) => `${D}/admin/jobs/${JA.id}?tab=att&date=${d}`
  const openFold = async (p, sel) => {
    const f = p.locator(sel)
    await f.locator('summary').first().scrollIntoViewIfNeeded()
    await f.locator('summary').first().click()
    await p.waitForTimeout(400)
    return f
  }
  // 두 번 눌러 보내고 돌아온 화면까지 기다림
  const send = async (p, f) => {
    const btn = f.locator('form button').last()
    await btn.click()
    await p.waitForTimeout(250)
    const armed = one(await btn.textContent())
    await Promise.all([p.waitForNavigation({ timeout: 20000 }).catch(() => {}), btn.click()])
    await p.waitForLoadState('networkidle').catch(() => {})
    return armed
  }
  // 근무자 접힌 칸에서 누르고 화면이 다시 그려질 때까지
  const press = async (p) => {
    await p.locator('[data-sick-day-go]').click()
    await p.waitForTimeout(1500)
    await p.waitForLoadState('networkidle').catch(() => {})
  }

  try {
    // ── 0. 문의함 오늘 근무 줄: 아파서 먼저 귀가 ──
    const ib = await mk(A)
    await ib.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    const l9 = ib.locator(`[data-inbox-row="${U9}"] [data-inbox-today]`)
    await l9.waitFor({ timeout: 15000 }).catch(() => {})
    ok(`문의함: '오늘 🤒 아파서 귀가 ${hm(ago(30))}' (퇴근과 다르게 · 하늘색 점)`, (await l9.getAttribute('data-inbox-today').catch(() => '')) === 'done' && one(await l9.innerText().catch(() => '')) === `오늘 🤒 아파서 귀가 ${hm(ago(30))}` && (await l9.locator('.bg-sky-500').count()) === 1, one(await l9.innerText().catch(() => '')))
    await ib.context().close()

    // ── 1. 근무자: 첫날 일하고 오늘(둘째 날) 아파요 ──
    const w1 = await mk(U1)
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const sd = w1.locator('[data-sick-day]')
    ok("출근 전: '🤒 아파서·다쳐서 오늘 못 가요' 접힌 칸", (await sd.count()) === 1 && (await sd.evaluate((e) => e.open)) === false && one(await sd.locator('summary').textContent()).startsWith('🤒 아프거나 사정이 있어 오늘 못 가요')) // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 메뉴·안내 말 바뀜 — 예전: startsWith('🤒 아파서·다쳐서 오늘 못 가요')
    await openFold(w1, '[data-sick-day]')
    const go = w1.locator('[data-sick-day-go]')
    ok("고르기 전엔 버튼 막힘 '아파요 · 다쳤어요 중에 골라 주세요'", (await go.isDisabled()) && one(await go.textContent()) === '까닭을 골라 주세요') // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 메뉴·안내 말 바뀜 — 예전: === '아파요 · 다쳤어요 중에 골라 주세요'
    ok(`'남은 날도 못 가요 (${md(N)})'`, one(await w1.locator('[data-sick-day-rest]').textContent().catch(() => '')) === `남은 날도 못 가요 (${md(N)})`)
    const r1 = w1.locator('[data-sick-day-result]')
    ok(`바뀌는 것: '오늘(${md(T)}) 근무가 빠져요. 남는 근무일: ${md(N)}'`, (await r1.getAttribute('data-sick-day-result')) === 'skip' && one(await r1.textContent()) === `오늘(${md(T)}) 근무가 빠져요. 남는 근무일: ${md(N)}`, one(await r1.textContent()))
    await w1.locator('[data-sick-day-rest] input').check()
    await w1.waitForTimeout(250)
    ok("남은 날도 → '부터 남은 날까지 … 이미 일한 날 급여는 그대로예요' (첫날 일해서 취소 아님 · 톡)", (await r1.getAttribute('data-sick-day-result')) === 'skip' && one(await r1.textContent()) === `오늘(${md(T)})부터 남은 날까지 근무가 빠져요. 이미 일한 날 급여는 그대로예요.` && (await r1.evaluate((e) => getComputedStyle(e).animationName)) !== 'none', one(await r1.textContent()))
    await w1.locator('[data-sick-day-rest] input').uncheck()
    await w1.locator('[data-sick-day-reason="아파서"]').click()
    await w1.locator('[data-sick-day] input[aria-label="상황 (선택)"]').fill('열이 나요')
    await w1.waitForTimeout(250)
    ok("아파요 고름 · 산재 안내 없음 · 버튼 '오늘 근무 빼고 담당자에게 알리기'", (await w1.locator('[data-sick-day-reason="아파서"]').getAttribute('aria-checked')) === 'true' && (await w1.locator('[data-sick-day-injury]').count()) === 0 && one(await go.textContent()) === '오늘 근무 빼고 담당자에게 알리기')
    ok('360px: 칸을 열어도 옆으로 밀리지 않음', await noSide(w1))
    if (SHOTS) { await sd.scrollIntoViewIfNeeded(); await w1.waitForTimeout(300); await sd.screenshot({ path: `${SHOTS}/557-worker-sickday.png` }) }
    await press(w1)
    const a1 = await appOf(1)
    ok('오늘만 근무일에서 빠짐 · 확정 그대로 (어제·내일 남음)', a1.status === 'approved' && JSON.stringify(a1.available_dates) === JSON.stringify([Y, N]), JSON.stringify(a1))
    const m1 = (await msgs(U1)).find((x) => x.body.startsWith('🤒 오늘 못 가요'))
    ok('담당자에게 알림 (근무자 글 · 이 회사 · 공고 · 남은 근무일 · 상황)', !!m1 && m1.from_admin === false && m1.company_id === C1 && m1.job_id === JA.id && m1.body.includes(`${JA.title} · 오늘(${fd(T)}) 몸이 아파서 근무를 못 해요.`) && m1.body.includes(`남은 근무일: ${fd(N)}`) && m1.body.includes('상황: 열이 나요'), m1?.body)
    const g1 = await logs(U1)
    ok('활동 기록: 이 회사 · 공고 · 오늘 · 아파서', g1.length === 1 && g1[0].company_id === C1 && g1[0].detail === `${JA.id} ${T} 아파서`, JSON.stringify(g1))
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const ts1 = w1.locator('[data-today-sick]')
    ok(`'🤒 오늘은 아파서 쉬는 날이에요' · 다음 근무일 ${fd(N)} · 결근 아님 (접힌 칸은 사라짐)`, (await ts1.getAttribute('data-today-sick').catch(() => '')) === '아파서' && one(await ts1.textContent().catch(() => '')).includes('🤒 오늘은 아파서 쉬는 날이에요') && one(await ts1.textContent()).includes(`담당자에게 알렸어요 · 다음 근무일은 ${fd(N)}이에요.`) && one(await ts1.textContent()).includes('쉬는 날은 결근으로 남지 않아요') && (await w1.locator('[data-sick-day]').count()) === 0, one(await ts1.textContent().catch(() => '')))
    ok("예전 '오늘은 내 근무일이 아니에요' 카드는 안 보임", (await w1.getByText('오늘은 내 근무일이 아니에요').count()) === 0)
    if (SHOTS) { await ts1.scrollIntoViewIfNeeded(); await w1.waitForTimeout(350); await w1.screenshot({ path: `${SHOTS}/557-worker-today-sick.png` }) }
    const again1 = await call(w1, 'worker', 'skipSickToday', [apps[1], '아파서', '', false])
    ok('이미 뺀 날에 또 보내면 막힘 (내 근무일 아님)', again1.text.includes('오늘은 내 근무일이 아니에요') && (await msgs(U1)).filter((x) => x.body.startsWith('🤒 오늘 못 가요')).length === 1)
    await w1.context().close()

    // ── 2. 근무자: 오늘·내일 고름 · 남은 날도 → 취소 ──
    const w4 = await mk(U4)
    await w4.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await openFold(w4, '[data-sick-day]')
    await w4.locator('[data-sick-day-rest] input').check()
    await w4.locator('[data-sick-day-reason="아파서"]').click()
    await w4.waitForTimeout(250)
    const r4 = w4.locator('[data-sick-day-result]')
    ok("남은 날도 · 일한 날 없음 → '남는 근무일이 없어 이 근무가 취소돼요.' (빨강)", (await r4.getAttribute('data-sick-day-result')) === 'cancel' && one(await r4.textContent()) === '남는 근무일이 없어 이 근무가 취소돼요.' && /rose/.test(await r4.getAttribute('class')))
    if (SHOTS) { await w4.locator('[data-sick-day]').scrollIntoViewIfNeeded(); await w4.waitForTimeout(300); await w4.locator('[data-sick-day]').screenshot({ path: `${SHOTS}/557-worker-sickday-cancel.png` }) }
    await press(w4)
    const a4 = await appOf(4)
    const m4 = (await msgs(U4)).find((x) => x.body.startsWith('🤒 오늘 못 가요'))
    ok('확정 취소 · 알림에 남은 날·취소됨', a4.status === 'cancelled' && !!m4 && m4.body.includes(`남은 날(${fd(N)})도 못 가요.`) && m4.body.includes('이 근무는 취소됐어요.'), `${a4.status} ${m4?.body}`)
    ok('활동 기록: 오늘·내일', (await logs(U4))[0]?.detail === `${JA.id} ${T},${N} 아파서`)
    await w4.context().close()

    // ── 3. 근무자: 첫날 일하고 마지막 날(오늘) 다쳤어요 → 확정 그대로 ──
    const w2 = await mk(U2)
    await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await openFold(w2, '[data-sick-day]')
    ok("마지막 날: '남은 날도' 칸 없음 · '이미 일한 날 급여는 그대로예요'", (await w2.locator('[data-sick-day-rest]').count()) === 0 && one(await w2.locator('[data-sick-day-result]').textContent()) === `오늘(${md(T)}) 근무가 빠져요. 이미 일한 날 급여는 그대로예요.`)
    await w2.locator('[data-sick-day-reason="다쳐서"]').click()
    await w2.waitForTimeout(300)
    const inj2 = w2.locator('[data-sick-day-injury]')
    ok('다쳤어요: 산재 안내 (톡)', (await inj2.isVisible()) && one(await inj2.textContent()).includes(INJURY) && (await inj2.evaluate((e) => getComputedStyle(e).animationName)) !== 'none')
    await press(w2)
    const a2 = await appOf(2)
    ok('마지막 날만 빠지고 확정 그대로 (일한 첫날 남음)', a2.status === 'approved' && JSON.stringify(a2.available_dates) === JSON.stringify([Y]), JSON.stringify(a2))
    const m2 = (await msgs(U2)).find((x) => x.body.startsWith('🤒 오늘 못 가요'))
    ok("알림: '다쳐서 근무를 못 해요' · '남은 근무일: 없음'", !!m2 && m2.body.includes('다쳐서 근무를 못 해요.') && m2.body.includes('남은 근무일: 없음'), m2?.body)
    await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const ts2 = w2.locator('[data-today-sick]')
    ok("'🩹 오늘은 다쳐서 쉬는 날이에요' · 남은 근무일 없음 · 산재 안내", (await ts2.getAttribute('data-today-sick').catch(() => '')) === '다쳐서' && one(await ts2.textContent()).includes('🩹 오늘은 다쳐서 쉬는 날이에요') && one(await ts2.textContent()).includes('이 행사에서 남은 근무일이 없어요.') && one(await ts2.textContent()).includes(INJURY), one(await ts2.textContent().catch(() => '')))
    ok('카드 0.25초 올라옴', (await ts2.evaluate((e) => getComputedStyle(e).animationName)) !== 'none')
    if (SHOTS) { await ts2.scrollIntoViewIfNeeded(); await w2.waitForTimeout(350); await ts2.screenshot({ path: `${SHOTS}/557-worker-today-injury.png` }) }
    await w2.context().close()

    // ── 4. 근무자: 하루 근무 → 취소 (움직임 줄이기) ──
    const w3 = await mk(U3, { reducedMotion: 'reduce' })
    await w3.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await openFold(w3, '[data-sick-day]')
    await w3.locator('[data-sick-day-reason="다쳐서"]').click()
    await w3.waitForTimeout(150)
    const r3 = w3.locator('[data-sick-day-result]')
    const an3 = [await r3.evaluate((e) => getComputedStyle(e).animationName), await w3.locator('[data-sick-day-injury]').evaluate((e) => getComputedStyle(e).animationName)]
    ok("하루 근무: '이 근무가 취소돼요' · 움직임 줄이기면 톡 없음", (await r3.getAttribute('data-sick-day-result')) === 'cancel' && an3.every((x) => x === 'none'), an3.join(','))
    const s3 = await call(w3, 'worker', 'skipSickToday', [apps[3], '아파서', '', false])
    ok("하루 근무 → 확정 취소 · '오늘 근무를 취소하고 담당자에게 알렸어요'", (await appOf(3)).status === 'cancelled' && s3.text.includes('오늘 근무를 취소하고 담당자에게 알렸어요'), s3.text.slice(-120))
    await w3.context().close()

    // ── 5. 근무자: 출근 기록 있음 · 남의 지원 · 이상한 사유 ──
    const w8 = await mk(U8)
    await w8.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('근무 중: 오늘 못 가요 칸 없음 (먼저 귀가 칸만)', (await w8.locator('[data-sick-day]').count()) === 0 && (await w8.locator('[data-sick-leave]').count()) === 1)
    const o8 = await call(w8, 'worker', 'skipSickToday', [apps[8], '아파서', '', false])
    ok('출근 기록이 있으면 막힘', o8.text.includes('오늘 출근 기록이 있어요') && (await appOf(8)).available_dates === null)
    const x8 = await call(w8, 'worker', 'skipSickToday', [apps[5], '아파서', '', false])
    ok('남의 지원은 막힘', x8.text.includes('지원 내역을 찾을 수 없습니다') && (await appOf(5)).available_dates === null && (await logs(U5)).length === 0)
    const y8 = await call(w8, 'worker', 'skipSickToday', [apps[8], '귀찮아서', '', false])
    ok('이상한 사유는 막힘', y8.text.includes('까닭을 골라 주세요')) // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 메뉴·안내 말 바뀜 — 예전: '아파서인지 다쳐서인지 골라 주세요'
    await w8.context().close()

    // ── 6. 관리자: 출퇴근 탭 오늘 ──
    const ad = await mk(A)
    await ad.goto(ATT(T), { waitUntil: 'networkidle' })
    ok("위 숫자 줄 '· 🤒 먼저 귀가 1' · '· 🤒 아파서 쉼 2' (하나·넷)", one(await ad.locator('[data-att-sick-count="left"]').textContent().catch(() => '')) === '· 🤒 먼저 귀가 1' && one(await ad.locator('[data-att-sick-count="rest"]').textContent().catch(() => '')) === '· 🤒 아파서 쉼 2')
    const chips0 = await ad.locator('[data-att-sick-rest-name]').evaluateAll((els) => els.map((e) => e.getAttribute('data-att-sick-rest-name')))
    ok("'🤒 이날 아파서 쉼 2명' 이름 칩 (취소된 넷도 이름이 보임)", chips0.length === 2 && chips0.includes(U1) && chips0.includes(U4) && one(await ad.locator(`[data-att-sick-rest-name="${U4}"]`).textContent()) === `${names[4]} 🤒 아파서`, JSON.stringify(chips0))
    ok('쉬는 사람은 명단 줄·근무 불가 줄에 없음', (await ad.locator(`#att-${U1}`).count()) === 0 && !(await ad.content()).includes(`이날 근무 불가로 지원한 확정자: ${names[1]}`))
    ok("출근 기록 없는 확정자 줄에만 '🤒 아파서·다쳐서 못 와요' (근무 중·귀가는 없음)", (await ad.locator(`#att-${U5} [data-att-sickday-fold]`).count()) === 1 && (await ad.locator(`#att-${U8} [data-att-sickday-fold]`).count()) === 0 && (await ad.locator(`#att-${U9} [data-att-sickday-fold]`).count()) === 0)
    const f5 = await openFold(ad, `#att-${U5} [data-att-sickday-fold]`)
    ok('처음엔 아파서 · 산재 안내 숨음', (await f5.locator('input[name=reason][value="아파서"]').isChecked()) && (await f5.locator('[data-att-sickday-injury]').isVisible()) === false)
    ok(`'남은 날도 못 와요 (${fd(N)})'`, one(await f5.locator('[data-att-sickday-rest]').textContent()) === `남은 날도 못 와요 (${fd(N)})`)
    await f5.locator('label:has(input[value="다쳐서"])').click()
    await ad.waitForTimeout(300)
    const inj5 = f5.locator('[data-att-sickday-injury]')
    ok('다쳐서 → 산재 안내 (0.25초 톡)', (await inj5.isVisible()) && one(await inj5.textContent()).includes(INJURY) && (await inj5.evaluate((e) => getComputedStyle(e).animationName)) !== 'none')
    await f5.locator('input[name=sick_memo]').fill('발목을 삐었어요')
    ok('360px: 칸을 열어도 옆으로 밀리지 않음', await noSide(ad))
    if (SHOTS) { await f5.scrollIntoViewIfNeeded(); await ad.waitForTimeout(300); await f5.screenshot({ path: `${SHOTS}/557-admin-fold.png` }) }
    const armed5 = await send(ad, f5)
    ok("한 번 누르면 '아파서 쉼으로 바꿀까요?'", armed5.includes('쉬는 날로 바꿀까요?'), armed5) // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 메뉴·안내 말 바뀜 — 예전: armed5.includes('아파서 쉼으로 바꿀까요?')
    const a5 = await appOf(5)
    ok('오늘만 빠짐 · 확정 그대로 (어제·내일)', a5.status === 'approved' && JSON.stringify(a5.available_dates) === JSON.stringify([Y, N]), JSON.stringify(a5.available_dates))
    await ad.getByText('쉼으로 바꿨어요', { exact: false }).first().waitFor({ timeout: 8000 }).catch(() => {})
    ok('안내: 다쳐서 쉼으로 바꿨어요 · 근무자에게 알렸어요', (await ad.content()).includes(`${fd(T)} 다쳐서 쉼으로 바꿨어요. 근무자에게 알렸어요.`))
    const t5 = (await msgs(U5)).find((x) => x.body.startsWith('🤒 쉬는 날로 바꿨어요'))
    ok('근무자에게 안내 (담당자 글 · 이 회사 · 남은 근무일 · 산재 · 몸조리)', !!t5 && t5.from_admin === true && t5.company_id === C1 && t5.job_id === JA.id && t5.body.includes(`${fd(T)} 근무는 다쳐서 쉬는 것으로 바꿨어요. (발목을 삐었어요)`) && t5.body.includes(`남은 근무일: ${fd(N)}`) && t5.body.includes(INJURY) && t5.body.includes('몸조리 잘 하세요'), t5?.body)
    ok("돌아온 화면: '· 🤒 아파서 쉼 3' · 다섯 칩 '🩹 다쳐서' · 줄은 사라짐", one(await ad.locator('[data-att-sick-count="rest"]').textContent().catch(() => '')) === '· 🤒 아파서 쉼 3' && one(await ad.locator(`[data-att-sick-rest-name="${U5}"]`).textContent().catch(() => '')) === `${names[5]} 🩹 다쳐서` && (await ad.locator(`#att-${U5}`).count()) === 0)
    const d5 = await call(ad, 'admin', 'sickDayByAdmin', [apps[5], Y], { reason: '아파서' })
    ok('출근 기록이 있는 날(어제)은 막힘', d5.redirect.includes('이날 출퇴근 기록이 있어요') && JSON.stringify((await appOf(5)).available_dates) === JSON.stringify([Y, N]), d5.redirect.slice(-60))
    const d8 = await call(ad, 'admin', 'sickDayByAdmin', [apps[8], T], { reason: '아파서' })
    ok('근무 중인 사람(오늘 출근)도 막힘', d8.redirect.includes('이날 출퇴근 기록이 있어요') && (await appOf(8)).available_dates === null)

    // ── 7. 관리자: 앞으로의 날(내일) ──
    await ad.goto(ATT(N), { waitUntil: 'networkidle' })
    ok("내일 화면에도 '아파서·다쳐서 못 와요' 칸", (await ad.locator(`#att-${U6} [data-att-sickday-fold]`).count()) === 1)
    const r6 = await call(ad, 'admin', 'sickDayByAdmin', [apps[6], N], { reason: '아파서' })
    const a6 = await appOf(6)
    ok('내일만 빠짐 (어제·오늘 남음)', a6.status === 'approved' && JSON.stringify(a6.available_dates) === JSON.stringify([Y, T]) && r6.redirect.includes(`${fd(N)} 아파서 쉼으로 바꿨어요.`), `${JSON.stringify(a6.available_dates)} ${r6.redirect.slice(-50)}`)
    const t6 = (await msgs(U6)).find((x) => x.body.startsWith('🤒 쉬는 날로 바꿨어요'))
    ok("내일 쉼 안내: '이 행사에서 남은 근무일은 없어요' · 산재 줄 없음", !!t6 && t6.body.includes('이 행사에서 남은 근무일은 없어요.') && !t6.body.includes(INJURY), t6?.body)
    await ad.context().close()

    // ── 8. 다른 회사 관리자는 억지로 보내도 못 함 · 우리 회사는 됨 ──
    const m = await mk(M)
    await m.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await call(m, 'admin', 'sickDayByAdmin', [apps[7], T], { reason: '아파서', rest: '1' })
    const a7m = await appOf(7)
    ok('다른 회사 관리자: 그대로 · 알림·기록 없음', a7m.status === 'approved' && JSON.stringify(a7m.available_dates) === JSON.stringify([T, N]) && (await msgs(U7)).length === 0 && (await logs(U7)).length === 0)
    await m.context().close()
    const ac = await mk(A)
    await ac.goto(ATT(T), { waitUntil: 'networkidle' })
    const r7 = await call(ac, 'admin', 'sickDayByAdmin', [apps[7], T], { reason: '아파서', rest: '1' })
    const t7 = (await msgs(U7)).find((x) => x.body.startsWith('🤒 쉬는 날로 바꿨어요'))
    ok("대조: 우리 회사 관리자는 됨 · 남은 날도 → 확정 취소 '남은 근무일이 없어 확정을 취소했어요'", (await appOf(7)).status === 'cancelled' && r7.redirect.includes('남은 근무일이 없어 확정을 취소했어요') && !!t7 && t7.body.includes('남은 근무일이 없어 이 근무는 취소됐어요.'), r7.redirect.slice(-80))
    await ac.goto(ATT(T), { waitUntil: 'networkidle' })
    const chips1 = await ac.locator('[data-att-sick-rest-name]').evaluateAll((els) => els.map((e) => e.getAttribute('data-att-sick-rest-name')))
    ok("'🤒 이날 아파서 쉼 4명' (하나·넷·다섯·일곱) · 위 줄 '· 🤒 아파서 쉼 4'", chips1.length === 4 && [U1, U4, U5, U7].every((u) => chips1.includes(u)) && one(await ac.locator('[data-att-sick-rest] p').first().textContent()) === '🤒 이날 아파서 쉼 4명' && one(await ac.locator('[data-att-sick-count="rest"]').textContent()) === '· 🤒 아파서 쉼 4', JSON.stringify(chips1))
    ok('360px: 옆으로 안 밀림', await noSide(ac))
    if (SHOTS) {
      await ac.locator('[data-att-sick-rest]').scrollIntoViewIfNeeded()
      await ac.waitForTimeout(350)
      await ac.locator('[data-att-sick-rest]').screenshot({ path: `${SHOTS}/557-admin-sick-rest.png` })
      await ac.locator('[data-att-sick-count="rest"]').scrollIntoViewIfNeeded()
      await ac.waitForTimeout(200)
      await ac.screenshot({ path: `${SHOTS}/557-admin-top.png` })
    }
    await ac.locator('[data-att-sick-count="rest"]').click()
    await ac.waitForTimeout(600)
    ok("'· 🤒 아파서 쉼 4' 누르면 그 줄로", /#sick-rest$/.test(ac.url()) && (await ac.locator('#sick-rest').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight })), ac.url())
    await ac.context().close()

    // ── 9. 움직임 줄이기 (관리자) ──
    const ar = await mk(A, { reducedMotion: 'reduce' })
    await ar.goto(ATT(T), { waitUntil: 'networkidle' })
    const fr = await openFold(ar, `#att-${U6} [data-att-sickday-fold]`)
    await fr.locator('label:has(input[value="다쳐서"])').click()
    await ar.waitForTimeout(150)
    const anr = [await fr.locator('[data-att-sickday-injury]').evaluate((e) => getComputedStyle(e).animationName), await ar.locator('[data-att-sick-rest]').evaluate((e) => getComputedStyle(e).animationName)]
    ok('움직임 줄이기: 산재 안내·쉼 상자 톡 없음', anr.every((x) => x === 'none'), anr.join(','))
    await ar.context().close()

    // ── 10. 근무일 빼기: 첫날 일한 확정 근무는 마지막 날도 뺄 수 있음 ──
    const w10 = await mk(U10)
    await w10.goto(`${D}/jobs/${JB.id}`, { waitUntil: 'networkidle' })
    await openFold(w10, '[data-change-dates]')
    await w10.locator(`[data-dc-day="${T}"]`).click()
    await w10.waitForTimeout(300)
    const sum10 = w10.locator('[data-dc-summary]')
    ok("마지막 날 체크를 풀면 '바뀜' · '남는 근무일 0일 · 이미 일한 날은 그대로예요'", (await sum10.getAttribute('data-dc-summary')) === 'changed' && one(await w10.locator('[data-dc-left]').textContent()) === '남는 근무일 0일 · 이미 일한 날은 그대로예요', `${await sum10.getAttribute('data-dc-summary')} ${one(await w10.locator('[data-dc-left]').textContent().catch(() => ''))}`)
    if (SHOTS) { await w10.locator('[data-date-change]').scrollIntoViewIfNeeded(); await w10.waitForTimeout(300); await w10.locator('[data-date-change]').screenshot({ path: `${SHOTS}/557-datechange-worked.png` }) }
    await Promise.all([w10.waitForNavigation({ timeout: 20000 }).catch(() => {}), w10.locator('[data-date-change] button[type=submit]').click()])
    await w10.waitForLoadState('networkidle').catch(() => {})
    const a10 = await appOf(10)
    const m10 = (await msgs(U10)).find((x) => x.body.startsWith('⚠️ 근무일 취소'))
    ok("저장됨: 일한 첫날만 남고 확정 그대로 · 담당자 알림 '남은 근무일: 없음'", a10.status === 'approved' && JSON.stringify(a10.available_dates) === JSON.stringify([Y]) && !!m10 && m10.body.includes('(남은 근무일: 없음)'), `${JSON.stringify(a10.available_dates)} ${m10?.body}`)
    await w10.context().close()
    const w11 = await mk(U11)
    await w11.goto(`${D}/jobs/${JB.id}`, { waitUntil: 'networkidle' })
    await openFold(w11, '[data-change-dates]')
    await w11.locator(`[data-dc-day="${T}"]`).click()
    await w11.waitForTimeout(300)
    ok("대조: 일한 적 없으면 예전처럼 '비어 있음'으로 막힘", (await w11.locator('[data-dc-summary]').getAttribute('data-dc-summary')) === 'empty' && (await w11.locator('[data-dc-blocked]').count()) === 1)
    const c11 = await call(w11, 'worker', 'changeDates', [apps[11]], { reason: '아파서' })
    ok("대조: 억지로 보내도 '남은 날을 모두 빼려면 … 취소해 주세요'", c11.redirect.includes('남은 날을 모두 빼려면') && (await appOf(11)).available_dates === null, c11.redirect.slice(-60))
    await w11.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const u of users) {
      for (const x of (await rest(`attendance?user_id=eq.${u}`)) ?? []) await rest(`attendance?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`applications?user_id=eq.${u}`)) ?? []) await rest(`applications?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`messages?thread_user_id=eq.${u}`)) ?? []) await rest(`messages?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`audit_logs?target_user_id=eq.${u}`)) ?? []) await rest(`audit_logs?id=eq.${x.id}`, 'DELETE')
      await rest(`users?id=eq.${u}`, 'DELETE')
    }
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    await rest(`company_members?user_id=eq.${M}`, 'DELETE')
    await rest(`users?id=eq.${M}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
