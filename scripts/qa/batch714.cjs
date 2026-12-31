// ✏️ 정기 개선 2026-12-31 09:35 새 파일
// 기능(여러 회사 함께 쓰기 · 회사별 설정과 안내) · 공휴일 근무 — 그 회사 설정이 '5인 이상 사업장'일 때만
//   관리자 홈 '공휴일 근무 · 내일 신정' 할 일 (7일 안 · 확정자 수 · 근무 가능한 날 고른 사람은 그날 고른 사람만 · 이 회사 공고만) → 출석 체크 탭 그날 #holiday-note
//   출석 체크 탭 '🎌 M/D 신정 · 5인 이상은 휴일 가산 50% · 앱이 자동으로 더하지 않아요' 줄 · 기록 고치기 '휴일 가산 50% ≈ n원 · 추가지급에 넣기' (칸만 채움 · 저장해야 바뀜 · 되돌리기)
// 디자인 · 줄 pop 0.25s · ✓ pop 0.2s · 움직임 줄이기면 없음 · 360px 옆으로 넘침 없음 · 급여 계산 규칙은 그대로 (서버 값 안 바뀜)
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 4줄은 batch713과 같은 로그인 도우미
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

const O = 'aaaaaaaa-0000-4000-8000-000000007141' // 휴일714·쉼714 대표 (남의714는 아님)
const X = 'aaaaaaaa-0000-4000-8000-000000007142' // 남의714 대표
const wk = (n) => `bbbbbbbb-0000-4000-8000-00000000714${n}`
const WK = [1, 2, 3, 4, 5].map(wk) // 근무자 (휴대폰 없음)
const co = (n) => `99999999-0000-4000-8000-00000000714${n}`
const C5 = co(1) // 5인 이상
const CN = co(2) // 5인 미만 (같은 대표)
const CX = co(3) // 소속 안 된 회사 (5인 이상)
const jb = (n) => `cccccccc-0000-4000-8000-00000000714${n}`
const JN1 = jb(1) // 휴일714 · 오늘~공휴일 (홈 할 일)
const JP = jb(2) // 휴일714 · 지난 공휴일 시급 (출석 체크 · 넣기)
const JD = jb(3) // 휴일714 · 지난 공휴일 일당
const JC = jb(4) // 쉼714 (5인 미만) · 지난 공휴일 + 다가오는 공휴일
const JX = jb(5) // 남의714 · 다가오는 공휴일
const JOBS = [JN1, JP, JD, JC, JX]
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const FIXED = { '01-01': '신정', '03-01': '삼일절', '05-05': '어린이날', '06-06': '현충일', '08-15': '광복절', '10-03': '개천절', '10-09': '한글날', '12-25': '성탄절' }
const ymd = (d) => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10)
const hol = (s) => FIXED[s.slice(5)] ?? null
const md = (s) => `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}`

;(async () => {
  let NEXT = null
  for (let d = 0; d <= 6 && !NEXT; d++) if (hol(ymd(d))) NEXT = { date: ymd(d), name: hol(ymd(d)), d }
  let PAST = null
  for (let d = 1; d <= 120 && !PAST; d++) if (hol(ymd(-d))) PAST = { date: ymd(-d), name: hol(ymd(-d)) }
  console.log(`(오늘 ${ymd(0)} · 다가오는 공휴일 ${NEXT ? `${NEXT.date} ${NEXT.name}` : '7일 안 없음'} · 지난 공휴일 ${PAST.date} ${PAST.name})`)
  const at = new Date(Date.now() - 864e5 * 30).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
  for (const [id, name, code, five] of [[C5, '휴일714', 'HD7141ZQ', true], [CN, '쉼714', 'HD7142ZQ', false], [CX, '남의714', 'HD7143ZQ', true]]) {
    await rest('companies', 'POST', { ...c1, id, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at, workplace_5plus: five })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표714', phone: null, is_super: false, active: true })
  await rest('users', 'POST', { ...ua, id: X, name: '남대표714', phone: null, is_super: false, active: true })
  const WN = ['가휴일714', '나휴일714', '다휴일714', '라휴일714', '마휴일714']
  const UR = {}
  for (const [i, u] of WK.entries()) { UR[u] = { ...uw, id: u, name: WN[i], phone: null, emergency_phone: null, bank_account: null }; await rest('users', 'POST', UR[u]) }
  for (const c of [C5, CN]) await rest('company_members', 'POST', { company_id: c, user_id: O, role: 'owner', created_at: at })
  await rest('company_members', 'POST', { company_id: CX, user_id: X, role: 'owner', created_at: at })
  const nextTo = NEXT ? NEXT.date : ymd(1)
  const JR = {}
  const job = (id, company_id, title, extra) => rest('jobs', 'POST', (JR[id] = { ...base, id, company_id, title, status: 'open', meeting_point: '정문 앞', manager_phone: null, manager_name: null, hourly_wage: 12000, premium_enabled: false, start_time: '09:00:00', end_time: '20:00:00', break_minutes: 60, created_at: at, applications: [], conditions: [], ...extra }))
  // ✏️ 정기 개선 2027-01-01 08:35 (테스트 데이터만): 오늘이 공휴일(1/1)이면 공고를 어제부터 시작 — 오늘=공휴일이라 '그날 안 고른 확정자'·'공휴일 아닌 날'이 안 만들어지던 것 (예전: start_date: ymd(0))
  const s0 = NEXT && NEXT.d === 0 ? ymd(-1) : ymd(0)
  await job(JN1, C5, '휴일714 행사', { start_date: s0, end_date: nextTo })
  await job(JP, C5, '지난714 시급', { start_date: PAST.date, end_date: PAST.date, status: 'closed' })
  await job(JD, C5, '지난714 일당', { start_date: PAST.date, end_date: PAST.date, status: 'closed', pay_type: 'daily', daily_wage: 150000 })
  await job(JC, CN, '쉼714 행사', { start_date: PAST.date, end_date: nextTo })
  await job(JX, CX, '남의714 행사', { start_date: ymd(0), end_date: nextTo })
  let seq = 10
  const rid = () => `dddddddd-0000-4000-8000-0000007140${seq++}`
  const app = (job_id, company_id, user_id, status, available_dates = null) => rest('applications', 'POST', { id: rid(), job: JR[job_id], user: UR[user_id], job_id, company_id, user_id, status, available_dates, message: null, position: null, admin_memo: null, created_at: at, decided_at: at })
  // 휴일714 행사: 가(모든 날 확정) · 나(오늘만 고른 확정 → 안 셈) · 다(대기 → 안 셈) · 라(공휴일 고른 확정) → 2명
  await app(JN1, C5, WK[0], 'approved')
  await app(JN1, C5, WK[1], 'approved', [s0]) // ✏️ 2027-01-01 08:35 (예전: [ymd(0)])
  await app(JN1, C5, WK[2], 'applied')
  await app(JN1, C5, WK[3], 'approved', [nextTo])
  for (const u of WK.slice(0, 4)) await app(JP, C5, u, 'approved')
  await app(JD, C5, WK[0], 'approved')
  await app(JC, CN, WK[0], 'approved')
  await app(JX, CX, WK[4], 'approved')
  // mock는 공고 줄에 지원(상태·고른 날)을 함께 들고 있어야 홈에서 셈 (batch686처럼)
  const emb = (rows) => rows.map(([status, available_dates]) => ({ status, available_dates }))
  await rest(`jobs?id=eq.${JN1}`, 'PATCH', { applications: emb([['approved', null], ['approved', [s0]], ['applied', null], ['approved', [nextTo]]]) }) // ✏️ 2027-01-01 08:35 (예전: [ymd(0)])
  await rest(`jobs?id=eq.${JC}`, 'PATCH', { applications: emb([['approved', null]]) })
  await rest(`jobs?id=eq.${JX}`, 'PATCH', { applications: emb([['approved', null]]) })
  // 지난 공휴일 기록: 가 09~18 (8시간) · 나 09~20 (10시간 → 연장 가산 꺼짐이라 8시간 넘는 2시간 50% 더) · 다 09~18 + 추가지급 50,000원 · 라 09~18 지급 완료
  const att = (job_id, company_id, user_id, end, extra = {}) => rest('attendance', 'POST', { id: rid(), job: JR[job_id], user: UR[user_id], adj_in: null, adj_out: null, sched_start: null, sched_end: null, ot_minutes: null, ot_status: null, break_override: null, note: null, job_id, company_id, user_id, work_date: PAST.date, clock_in: kst(PAST.date, '09:00'), clock_out: kst(PAST.date, end), extra_pay: 0, deduction: 0, paid: false, paid_at: null, confirmed: true, created_at: at, ...extra })
  await att(JP, C5, WK[0], '18:00')
  await att(JP, C5, WK[1], '20:00')
  await att(JP, C5, WK[2], '18:00', { extra_pay: 50000 })
  await att(JP, C5, WK[3], '18:00', { paid: true, paid_at: at })
  await att(JD, C5, WK[0], '18:00')
  await att(JC, CN, WK[0], '18:00')

  const b = await chromium.launch()
  const errs = []
  const page = async (company, who = O, { reduce = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const home = async (p) => {
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await p.locator('h2.section-title', { hasText: '진행·예정 공고' }).waitFor()
  }
  const attTab = async (p, jobId, date, fix) => {
    await p.goto(`${D}/admin/jobs/${jobId}?tab=att&date=${date}${fix ? `&fix=${fix}#att-${fix}` : ''}`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(400)
  }
  const todo = (p) => p.locator('[data-todo="holiday"]')
  const fill = (p) => p.locator('[data-att-edit="open"] [data-holiday-fill]')
  const extra = (p) => p.locator('[data-att-edit="open"] input[name="extra_pay"]')

  try {
    // ── ① 관리자 홈 · 휴일714 (5인 이상) ──
    let p = await page(C5)
    await home(p)
    if (NEXT) {
      const r = todo(p)
      ok("휴일714 홈: '공휴일 근무' 할 일 한 줄", (await r.count()) === 1)
      const txt = sp(await r.textContent().catch(() => ''))
      const when = NEXT.d === 0 ? '오늘' : NEXT.d === 1 ? '내일' : md(NEXT.date)
      ok(`줄 글 '공휴일 근무 · ${when} ${NEXT.name}'`, txt.includes(`공휴일 근무 · ${when}`) && txt.includes(NEXT.name), txt)
      ok("아래 줄 '휴일714 행사 · 휴일 가산 50%는 직접 넣어요'", txt.includes('휴일714 행사 · 휴일 가산 50%는 직접 넣어요'), txt)
      const n = sp(await r.locator('b').last().textContent().catch(() => ''))
      ok('수 = 2명 (그날 안 고른 확정자·대기 뺌)', n === '2명', n)
      const href = await r.locator('a').first().getAttribute('href')
      ok('누르면 → 그 공고 출석 체크 탭 그날 #holiday-note', href === `/admin/jobs/${JN1}?tab=att&date=${NEXT.date}#holiday-note`, href)
      ok('다른 회사(남의714·쉼714) 공고는 안 섞임', !txt.includes('남의714') && !txt.includes('쉼714'))
      ok("'출근 전' 상황 버튼 아래", (await p.locator('[data-todo-panel="before"] [data-todo="holiday"]').count()) === 1)
      ok('주황 (곧 챙길 일)', ((await r.locator('b').last().getAttribute('class')) ?? '').includes('text-amber-700'))
      ok('360px 옆으로 넘침 없음 (홈)', await noSide(p))
      const openSit = async () => {
        if (!(await p.locator('details[data-todo-sit="before"]').evaluate((e) => e.open).catch(() => false))) {
          await p.locator('[data-todo-sit-btn="before"]').click().catch(() => {})
          await p.waitForTimeout(450)
        }
      }
      if (SHOTS) {
        await openSit()
        await r.scrollIntoViewIfNeeded()
        await r.screenshot({ path: `${SHOTS}/h714-todo.png` }).catch(() => {})
      }
      // 누르면 출석 체크 탭 '🎌 공휴일' 줄로
      await openSit()
      await r.locator('a').first().click()
      await p.waitForURL((u) => u.pathname === `/admin/jobs/${JN1}`, { timeout: 15000 })
      const note = p.locator('#holiday-note')
      await note.waitFor({ timeout: 10000 }).catch(() => {})
      ok('할 일 → 출석 체크 탭 공휴일 줄이 보임', await note.isVisible().catch(() => false))
      await p.waitForTimeout(600)
      const land = await note.evaluate((e) => e.hasAttribute('data-hash-focus') || e.matches(':target')).catch(() => false)
      ok('도착한 줄에 테두리 (HashFocus · :target)', land)
    } else ok('(7일 안 공휴일 없음 — 홈 할 일 검사는 건너뜀)', true)
    await p.context().close()

    // ── ② 출석 체크 탭 · 지난 공휴일 (시급) ──
    p = await page(C5)
    await attTab(p, JP, PAST.date)
    const note = p.locator('#holiday-note')
    ok('지난 공휴일 출석 체크: 🎌 줄 하나', (await note.count()) === 1)
    const nt = sp(await note.textContent().catch(() => ''))
    ok(`줄 글 '🎌 ${md(PAST.date)}(…) ${PAST.name} · 5인 이상은 휴일 가산 50% · 앱이 자동으로 더하지 않아요'`, nt.includes(`🎌 ${md(PAST.date)}(`) && nt.includes(PAST.name) && nt.includes('5인 이상은 휴일 가산 50%') && nt.includes('앱이 자동으로 더하지 않아요'), nt)
    const na = await anim(note)
    ok('줄이 0.25초 톡 (pop)', na.startsWith('pop') && na.includes('0.25s'), na)
    ok('360px 옆으로 넘침 없음 (출석 체크)', await noSide(p))
    if (SHOTS) {
      // 아래 메뉴에 가리지 않게 가운데로 옮긴 뒤 찍어요
      await note.evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {})
      await p.waitForTimeout(350)
      await note.screenshot({ path: `${SHOTS}/h714-note.png` }).catch(() => {})
    }
    // 평일(공휴일 아닌 날)은 안 보임
    await attTab(p, JN1, ymd(0) === NEXT?.date ? s0 : ymd(0)) // ✏️ 2027-01-01 08:35: 오늘이 공휴일이면 어제(공고 첫날) (예전: ymd(1) — 공고 기간 밖이라 오늘로 돌아옴)
    ok('공휴일 아닌 날은 🎌 줄 없음', (await p.locator('#holiday-note').count()) === 0)
    await p.context().close()

    // ── ③ 기록 고치기 · 추가지급에 넣기 ──
    p = await page(C5)
    await attTab(p, JP, PAST.date, WK[0])
    let f = fill(p)
    ok('가(8시간): 기록 고치기 칸에 공휴일 줄', (await f.count()) === 1 && (await f.getAttribute('data-holiday-fill')) === 'ready')
    let ft = sp(await f.textContent().catch(() => ''))
    ok(`'🎌 ${PAST.name} 근무 · 5인 이상은 휴일 가산 50% ≈ 48,000원' (480분 × 12,000원 × 50%)`, ft.includes(`🎌 ${PAST.name} 근무`) && ft.includes('≈ 48,000원'), ft)
    ok('넣기 전 추가지급 0', (await extra(p).inputValue()) === '0')
    if (SHOTS) await f.screenshot({ path: `${SHOTS}/h714-fill.png` }).catch(() => {})
    await f.locator('[data-holiday-add]').click()
    ok('누르면 추가지급 = 48000 (칸만 채움)', (await extra(p).inputValue()) === '48000')
    ok("'✓ 넣었어요 · 저장해야 바뀌어요' + 되돌리기", (await f.getAttribute('data-holiday-fill')) === 'done' && sp(await f.locator('[data-holiday-done]').textContent()).includes('✓ 넣었어요 · 저장해야 바뀌어요'))
    const da = await anim(f.locator('[data-holiday-done]'))
    ok('✓ 0.2초 톡', da.startsWith('pop') && da.includes('0.2s'), da)
    ok('입력칸 반짝 표시 (data-filled)', await extra(p).evaluate((e) => e.hasAttribute('data-filled')))
    ok('두 번 더하지 않음 (넣기 버튼 사라짐)', (await f.locator('[data-holiday-add]').count()) === 0)
    if (SHOTS) await f.screenshot({ path: `${SHOTS}/h714-done.png` }).catch(() => {})
    const [srv] = await rest(`attendance?job_id=eq.${JP}&user_id=eq.${WK[0]}`)
    ok('저장 전에는 서버 값 그대로 (추가지급 0)', srv && Number(srv.extra_pay) === 0, String(srv?.extra_pay))
    await f.getByRole('button', { name: '되돌리기' }).click()
    ok('되돌리기 → 추가지급 0 · 다시 넣기 버튼', (await extra(p).inputValue()) === '0' && (await f.getAttribute('data-holiday-fill')) === 'ready')
    ok('360px 옆으로 넘침 없음 (기록 고치기)', await noSide(p))

    await attTab(p, JP, PAST.date, WK[1])
    f = fill(p)
    ft = sp(await f.textContent().catch(() => ''))
    ok('나(10시간 · 연장 가산 꺼짐): ≈ 72,000원 (600분 50% + 8시간 넘는 120분 50%)', ft.includes('≈ 72,000원'), ft)

    await attTab(p, JP, PAST.date, WK[2])
    f = fill(p)
    ok("다(추가지급 50,000원 있음): '추가지급에 50,000원 있어요' · 넣기 버튼 없음", (await f.getAttribute('data-holiday-fill')) === 'has' && sp(await f.textContent()).includes('추가지급에 50,000원 있어요') && (await f.locator('[data-holiday-add]').count()) === 0)

    await attTab(p, JP, PAST.date, WK[3])
    // 다른 사람 기록의 접힌 칸에도 공휴일 줄이 있으니 라의 기록 칸만 봐요
    const rowD = p.locator(`#att-${WK[3]}`)
    ok('라(지급 완료): 고치기 칸 잠김 → 공휴일 줄 없음', (await rowD.locator('[data-att-paid-lock]').count()) > 0 && (await rowD.locator('[data-holiday-fill]').count()) === 0 && (await fill(p).count()) === 0)

    await attTab(p, JD, PAST.date, WK[0])
    f = fill(p)
    ok("일당 공고: '일당은 가산을 직접 정해 주세요' · 금액·버튼 없음", (await f.getAttribute('data-holiday-fill')) === 'daily' && sp(await f.textContent()).includes('일당은 가산을 직접 정해 주세요') && (await f.locator('[data-holiday-add]').count()) === 0)
    await p.context().close()

    // ── ④ 움직임 줄이기 ──
    p = await page(C5, O, { reduce: true })
    await attTab(p, JP, PAST.date, WK[0])
    ok('움직임 줄이기: 🎌 줄 움직임 없음', (await anim(p.locator('#holiday-note'))).startsWith('none'))
    await fill(p).locator('[data-holiday-add]').click()
    ok('움직임 줄이기: ✓ 움직임 없음', (await anim(fill(p).locator('[data-holiday-done]'))).startsWith('none'))
    await p.context().close()

    // ── ⑤ 5인 미만 회사(쉼714) · 같은 대표 → 안 보임 ──
    p = await page(CN)
    await home(p)
    ok('쉼714(5인 미만) 홈: 공휴일 근무 할 일 없음', (await todo(p).count()) === 0)
    await attTab(p, JC, PAST.date, WK[0])
    ok('쉼714 출석 체크: 🎌 줄 없음', (await p.locator('#holiday-note').count()) === 0)
    ok('쉼714 기록 고치기: 공휴일 줄 없음', (await p.locator('[data-holiday-fill]').count()) === 0)
    await p.context().close()

    // ── ⑥ 회사 분리: 남의714 대표는 자기 공고만 · 휴일714 대표가 남의714 쿠키를 넣어도 남의714 공고는 안 보임 ──
    if (NEXT) {
      p = await page(CX, X)
      await home(p)
      const tx = sp(await todo(p).textContent().catch(() => ''))
      ok('남의714 대표 홈: 자기 공고 1명', tx.includes('남의714 행사') && !tx.includes('휴일714') && sp(await todo(p).locator('b').last().textContent().catch(() => '')) === '1명', tx)
      await p.context().close()
      p = await page(CX, O)
      await home(p)
      const tf = sp(await todo(p).textContent().catch(() => ''))
      ok('소속 안 된 회사 쿠키(위조): 남의714 공고는 안 보임', !tf.includes('남의714'), tf)
      await p.context().close()
    }
    // 둘러보는 시드 회사(C1)는 그대로 (오늘 하루 공고 → 공휴일 없음)
    p = await page(C1, A)
    await home(p)
    const t1 = sp(await todo(p).textContent().catch(() => ''))
    ok('시드 회사 홈: 714 공고는 안 섞임', !t1.includes('714'), t1)
    await p.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const j of JOBS) {
      await rest(`attendance?job_id=eq.${j}`, 'DELETE')
      await rest(`applications?job_id=eq.${j}`, 'DELETE')
      await rest(`jobs?id=eq.${j}`, 'DELETE')
    }
    for (const c of [C5, CN, CX]) await rest(`company_members?company_id=eq.${c}`, 'DELETE')
    for (const u of [O, X, ...WK]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of [C5, CN, CX]) await rest(`companies?id=eq.${c}`, 'DELETE')
    console.log(fails ? `FAILS=${fails}` : 'ALL PASS')
    process.exit(fails ? 1 : 0)
  }
})()
