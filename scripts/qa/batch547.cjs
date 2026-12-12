// ✏️ 새 파일 · 묶음 547 (사용자 요청 2026-12-12 "확정이 되어있는 근무가 있을때 다른 근무에 투입안되도록 해줘")
// 같은 시간에 이미 확정된 근무(또는 다른 공고 출퇴근 기록)가 있는 사람은 다른 근무에 확정·출근 처리되지 않음
// ① 지원자 탭: 같은 시간 이 회사 다른 공고에 확정된 사람은 '확정' 대신 '겹쳐서 확정 못 해요' (누를 수 없음) + '⛔ 같은 시간 확정 · …' (그 공고로)
//    서버도 막음: 한 명 확정 · 고른 사람 확정 · 모두 확정 · 근무자 화면에서 공고에 확정 · 번호로 추가 → 그 사람만 빼고 안내
//    다른 회사 확정은 보지도 막지도 않음 (회사별 자료 분리) · 겹치지 않는 공고는 그대로 확정 (대조)
// ② 출석 체크: 지금 이 회사 다른 공고에서 근무 중인 사람 카드는 '다른 공고 근무 중' (못 누름) · 억지로 보내도 그 사람은 빼고 기록
//    기록 추가 · 근무 시작 못 누름 기록도 겹치면 막음 · 이미 겹친 기록은 '⚠ 겹침 · 공고 시각' 배지 (그 공고 그 사람 줄로)
// ③ 근무자: QR 합류 막힘 · 자동 확정 공고는 대기로 · 종료 뒤 다른 근무 기록이 생겼으면 종료 되돌리기 안 됨 (관리자도)
// node scripts/qa/batch547.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const joinCode = (jobId, date) => createHmac('sha256', SECRET).update(`join|${jobId}|${date}`).digest('base64url').slice(0, 12)
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5470000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const U = (n) => id('bbbbbbbb', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kmin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (form: FormData 인자 · 없으면 JSON 인자 · batch480과 같은 방식)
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
const TAIL = '그 근무를 먼저 취소하거나 대기로 바꿔야 확정할 수 있어요.'

;(async () => {
  const today = kday(0), tm = kday(1)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째547', verified: true, seal_image: null, join_code: null, created_at: at })
  const jobs = [], users = []
  const job = async (n, co, title, date, st, et, extra = {}) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: co === C1 ? '주식회사 테스트' : '둘째547' }, title, status: 'open', start_date: date, end_date: date, start_time: `${st}:00`, end_time: `${et}:00`, headcount: 10, auto_approve: false, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at, ...extra })
    jobs.push(jid)
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const JA = await job(1, C1, '투입할 곳547', today, '00:10', '23:50')
  const JB = await job(2, C1, '확정된 곳547', today, '00:10', '23:50')
  const JC = await job(3, C1, '내일 곳547', tm, '09:00', '18:00')
  const JX = await job(4, C1, '자동 확정547', today, '00:10', '23:50', { auto_approve: true, headcount: 5 })
  const JZ = await job(5, C2, '남의 회사547', today, '00:00', '23:59')
  const person = async (n, name) => {
    const uid = U(n)
    await rest('users', 'POST', { ...uw, id: uid, name, phone: `010547000${String(n).padStart(2, '0')}`, nickname: null, photo_at: uw.photo_at ?? at, careers: [], created_at: '2026-09-01T00:00:00Z' })
    users.push(uid)
    return uid
  }
  let an = 0
  // 가짜 DB는 공고를 함께 읽어 오지 않아서 job을 넣어 둠 (실제 DB에선 job:jobs(…)로 읽힘)
  const app = async (jobRow, uid, status) => {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, job_id: jobRow.id, user_id: uid, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: jobRow, user: { id: uid, name: 'x', phone: '0' } })
    return aid
  }
  let tn = 0
  const att = async (jobRow, uid, inMin, outMin) => {
    const tid = id('dddddddd', ++tn)
    await rest('attendance', 'POST', { id: tid, job_id: jobRow.id, user_id: uid, work_date: today, clock_in: ago(inMin), clock_out: outMin == null ? null : ago(outMin), adj_in: null, adj_out: null, source: 'app', note: null, confirmed: false, paid: false, job: { status: jobRow.status, title: jobRow.title } })
    return tid
  }
  const X = await person(1, '겹친547') // JB 확정 · JA·JC 지원
  const Y = await person(2, '여유547') // JA 지원 (대조)
  const Z = await person(3, '남회사547') // 다른 회사 JZ 확정 + 근무 중 · JA 지원 (회사별 자료 분리)
  const Q = await person(4, '근무중547') // JA 확정(예전 자료) · 지금 JB에서 근무 중
  const R = await person(5, '겹침기록547') // JA·JB 기록이 겹침
  const V = await person(6, '되돌림547') // JA 종료 뒤 JB 기록 → 종료 되돌리기 안 됨
  const K = await person(7, '자동547') // JB 확정 → 자동 확정 공고는 대기로
  const L = await person(8, '자동대조547') // 겹침 없음 → 자동 확정
  const appXB = await app(JB, X, 'approved'), appXA = await app(JA, X, 'applied'), appXC = await app(JC, X, 'applied')
  const appYA = await app(JA, Y, 'applied')
  await app(JZ, Z, 'approved')
  const appZA = await app(JA, Z, 'applied')
  await att(JZ, Z, 60, null)
  await app(JA, Q, 'approved')
  await att(JB, Q, 60, null)
  await app(JA, R, 'approved')
  await att(JA, R, 180, 120)
  await att(JB, R, 150, 90)
  await app(JA, V, 'approved')
  const attV = await att(JA, V, 60, 3)
  await att(JB, V, 2, 1)
  await app(JB, K, 'approved')
  const statusOf = async (aid) => ((await rest(`applications?id=eq.${aid}`)) ?? [])[0]?.status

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

  try {
    // ── 1. 지원자 탭: 겹치는 확정이 있는 사람은 '확정' 대신 막힌 표시 ──
    const ad = await mk(A)
    await ad.goto(`${D}/admin/jobs/${JA.id}?tab=apps`, { waitUntil: 'networkidle' })
    const cx = ad.locator(`#app-${appXA}`)
    const blocked = cx.locator('[data-approve-blocked]').first()
    ok("겹친 사람 카드: '확정' 대신 '겹쳐서 확정 못 해요' (누를 수 없음)", (await blocked.count()) === 1 && /겹쳐서 확정 못 해요|확정 불가/.test(one(await blocked.textContent())) && (await blocked.getAttribute('aria-disabled')) === 'true', one(await blocked.textContent().catch(() => '')))
    const busy = cx.locator(`[data-app-busy="${JB.id}"]`).first()
    const busyT = one(await busy.textContent().catch(() => ''))
    ok("'⛔ 같은 시간 확정 · … 확정된 곳547' → 그 공고 지원자 탭", /^⛔\s*같은 시간 확정 · /.test(busyT) && busyT.includes('확정된 곳547') && (await busy.getAttribute('href')) === `/admin/jobs/${JB.id}?tab=apps`, busyT)
    const anim = await busy.evaluate((e) => getComputedStyle(e).animationName).catch(() => '')
    ok('막힌 표시가 톡 하고 나타남', anim === 'pop', anim)
    ok('겹침 없는 사람은 예전 그대로 (막힘 없음)', (await ad.locator(`#app-${appYA} [data-approve-blocked]`).count()) === 0 && (await ad.locator(`#app-${appYA} [data-app-busy]`).count()) === 0)
    ok('다른 회사 확정은 보이지도 막지도 않음', (await ad.locator(`#app-${appZA} [data-approve-blocked]`).count()) === 0 && (await ad.locator(`#app-${appZA} [data-app-busy]`).count()) === 0 && !(await ad.content()).includes('남의 회사547'))
    ok('360px: 옆으로 밀리지 않음', await noSide(ad))
    if (SHOTS) {
      await cx.scrollIntoViewIfNeeded()
      await ad.waitForTimeout(300)
      await ad.screenshot({ path: `${SHOTS}/547-apps-blocked.png` })
    }

    // ── 2. 서버도 막음 ──
    const r1 = await call(ad, 'admin', 'decideApplication', [appXA, 'approved'])
    ok("한 명 확정 억지로: '겹친547님은 같은 시간 … 「확정된 곳547」에 확정돼 있어요. …' · 대기 그대로", r1.redirect.includes('겹친547님은 같은 시간') && r1.redirect.includes('「확정된 곳547」에 확정돼 있어요.') && r1.redirect.includes(TAIL) && (await statusOf(appXA)) === 'applied', r1.redirect.slice(-140))
    const r2 = await call(ad, 'admin', 'decideSelected', [JA.id, 'approved'], { app: [appXA, appYA] })
    ok("고른 사람 확정: 여유547만 확정 · '같은 시간 다른 근무에 확정된 겹친547님은 확정하지 않았어요.'", (await statusOf(appYA)) === 'approved' && (await statusOf(appXA)) === 'applied' && r2.redirect.includes('1명을 확정했어요') && r2.redirect.includes('같은 시간 다른 근무에 확정된 겹친547님은 확정하지 않았어요.'), r2.redirect.slice(-140))
    await rest(`applications?id=eq.${appYA}`, 'PATCH', { status: 'applied' })
    const r3 = await call(ad, 'admin', 'approveAllApplied', [JA.id])
    ok('모두 확정: 겹친 사람만 빼고 2명 확정 (다른 회사 확정이 있는 사람은 확정됨)', (await statusOf(appYA)) === 'approved' && (await statusOf(appZA)) === 'approved' && (await statusOf(appXA)) === 'applied' && r3.redirect.includes('2명을 확정했어요') && r3.redirect.includes('겹친547님은 확정하지 않았어요.'), r3.redirect.slice(-140))
    const r4 = await call(ad, 'admin', 'assignWorkerToJob', [X], { job_id: JA.id })
    ok('근무자 화면에서 공고에 확정 억지로: 막힘', r4.redirect.includes('겹친547님은 같은 시간') && r4.redirect.includes(TAIL) && (await statusOf(appXA)) === 'applied', r4.redirect.slice(-120))
    const r5 = await call(ad, 'admin', 'addWorkerToJob', [JA.id], { phone: '01054700001' })
    ok('번호로 추가 억지로: 막힘', r5.redirect.includes('겹친547님은 같은 시간') && (await statusOf(appXA)) === 'applied', r5.redirect.slice(-120))
    await call(ad, 'admin', 'decideApplication', [appXC, 'approved'])
    ok('대조: 겹치지 않는 내일 공고는 그대로 확정', (await statusOf(appXC)) === 'approved' && (await statusOf(appXB)) === 'approved')

    // ── 3. 출석 체크: 다른 공고 근무 중인 사람 ──
    await ad.goto(`${D}/admin/jobs/${JA.id}?tab=att&view=check&date=${today}`, { waitUntil: 'networkidle' })
    await ad.locator('[data-roll]').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    const qc = ad.locator(`[data-roll="${Q}"]`)
    ok("지금 다른 공고에서 근무 중: 카드 '다른 공고 근무 중' · 못 누름 · 어디서인지 (같은 회사)", (await qc.getAttribute('data-roll-busy')) === 'true' && (await qc.isDisabled()) && one(await qc.textContent()).includes('다른 공고 근무 중') && ((await qc.getAttribute('title')) ?? '').includes('「확정된 곳547」'), `${await qc.getAttribute('title')}`)
    ok('다른 회사에서 근무 중인 건 보이지 않음 (그 사람 카드는 예전 그대로)', (await ad.locator(`[data-roll="${Z}"]`).count()) === 1 && (await ad.locator(`[data-roll="${Z}"]`).getAttribute('data-roll-busy')) === null && (await ad.locator(`[data-roll="${Y}"]`).getAttribute('data-roll-busy')) === null)
    ok('360px: 옆으로 밀리지 않음', await noSide(ad))
    if (SHOTS) {
      await qc.scrollIntoViewIfNeeded()
      await ad.waitForTimeout(300)
      await ad.screenshot({ path: `${SHOTS}/547-roll-busy.png` })
    }
    const r6 = await call(ad, 'admin', 'bulkClockIn', [JA.id, today], { user_ids: [Q] })
    const qa = ((await rest(`attendance?job_id=eq.${JA.id}&user_id=eq.${Q}`)) ?? []).length
    ok("근무 중인 사람만 억지로 체크: '근무 시작으로 기록하지 않았어요. 다른 공고에서 근무 중인 근무중547님은 넣지 않았어요. …'", qa === 0 && r6.redirect.includes('근무 시작으로 기록하지 않았어요. 다른 공고에서 근무 중인 근무중547님은 넣지 않았어요.'), r6.redirect.slice(-140))
    const r7 = await call(ad, 'admin', 'bulkClockIn', [JA.id, today], { user_ids: [Q, Y] })
    const ya = ((await rest(`attendance?job_id=eq.${JA.id}&user_id=eq.${Y}`)) ?? []).length
    ok('함께 고르면 근무 중인 사람만 빼고 기록 + 안내', ya === 1 && ((await rest(`attendance?job_id=eq.${JA.id}&user_id=eq.${Q}`)) ?? []).length === 0 && r7.redirect.includes('1명 근무 시작으로 기록했어요.') && r7.redirect.includes('다른 공고에서 근무 중인 근무중547님은 넣지 않았어요.'), r7.redirect.slice(-140))
    const r8 = await call(ad, 'admin', 'addAttendance', [JA.id], { user_id: Q, work_date: today, in: '00:10', out: '' })
    ok("기록 추가도 겹치면 막힘: '그 시간에 이미 … 「확정된 곳547」 근무 기록이 있어요.'", ((await rest(`attendance?job_id=eq.${JA.id}&user_id=eq.${Q}`)) ?? []).length === 0 && r8.redirect.includes('「확정된 곳547」 근무 기록이 있어요. 겹치는 기록은 넣을 수 없어요.'), r8.redirect.slice(-140))
    if (kmin() > 20) {
      const r9 = await call(ad, 'admin', 'recordMissedClockIn', [JA.id, Q, today])
      ok('근무 시작 못 누름 기록도 겹치면 막힘', ((await rest(`attendance?job_id=eq.${JA.id}&user_id=eq.${Q}`)) ?? []).length === 0 && r9.redirect.includes('겹치는 출근 기록은 넣을 수 없어요.'), r9.redirect.slice(-120))
    }

    // ── 4. 이미 겹친 기록: '⚠ 겹침' 배지 ──
    await ad.goto(`${D}/admin/jobs/${JA.id}?tab=att&date=${today}`, { waitUntil: 'networkidle' })
    const ov = ad.locator(`#att-${R} [data-att-overlap="${JB.id}"]`)
    const ovT = one(await ov.textContent().catch(() => ''))
    ok("겹친 기록 줄: '⚠ 겹침 · 확정된 곳547 HH:MM~HH:MM' → 그 공고 그 사람 줄", /^⚠ 겹침 · 확정된 곳547 \d\d:\d\d~\d\d:\d\d$/.test(ovT) && ((await ov.getAttribute('href')) ?? '').startsWith(`/admin/jobs/${JB.id}?tab=att&date=`) && ((await ov.getAttribute('href')) ?? '').endsWith(`#att-${R}`), ovT)
    ok('겹침 없는 사람 줄엔 배지 없음', (await ad.locator(`#att-${Y} [data-att-overlap]`).count()) === 0)
    if (SHOTS) {
      await ov.scrollIntoViewIfNeeded().catch(() => {})
      await ad.waitForTimeout(300)
      await ad.screenshot({ path: `${SHOTS}/547-att-overlap.png` })
    }
    // 종료 뒤 다른 공고 기록이 생긴 사람은 관리자도 되돌리지 못함
    const r10 = await call(ad, 'admin', 'reopenAttendance', [JA.id, today], { att_ids: attV })
    const av = ((await rest(`attendance?id=eq.${attV}`)) ?? [])[0]
    ok("종료 뒤 다른 공고 기록이 있으면 관리자 '다시 근무 중으로'도 안 됨", !!av?.clock_out && r10.redirect.includes('지금은 되돌릴 수 없어요.'), r10.redirect.slice(-100))
    await ad.context().close()

    // ── 5. 근무자 쪽 ──
    const wv = await mk(V)
    await wv.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const rv = await call(wv, 'worker', 'undoClockOut', [attV])
    ok("근무자 종료 되돌리기도 '종료한 뒤 다른 근무 기록이 있어요.'", rv.text.includes('종료한 뒤 다른 근무 기록이 있어요.') && !!((await rest(`attendance?id=eq.${attV}`)) ?? [])[0]?.clock_out, rv.text.slice(-120))
    await wv.context().close()
    const wx = await mk(X)
    await wx.goto(`${D}/join/${JA.id}?c=${joinCode(JA.id, today)}`, { waitUntil: 'networkidle' })
    ok('QR 합류 화면: 확정된 근무와 겹치면 합류 버튼 대신 안내', (await wx.locator('[data-join-blocked]').count()) === 1)
    const rj = await call(wx, 'worker', 'joinNow', [JA.id, joinCode(JA.id, today)])
    ok('QR 합류 억지로: 막힘 · 대기 그대로', rj.redirect.includes('확정돼 있어 합류할 수 없어요') && (await statusOf(appXA)) === 'applied', rj.redirect.slice(-100))
    await wx.context().close()
    const wk = await mk(K)
    await wk.goto(`${D}/jobs/${JX.id}`, { waitUntil: 'networkidle' })
    await call(wk, 'worker', 'applyJob', [JX.id], {})
    const ak = ((await rest(`applications?job_id=eq.${JX.id}&user_id=eq.${K}`)) ?? [])[0]
    ok('자동 확정 공고: 같은 시간 확정이 있으면 대기로 (지원은 받음)', ak?.status === 'applied', JSON.stringify(ak?.status))
    await wk.context().close()
    const wl = await mk(L)
    await wl.goto(`${D}/jobs/${JX.id}`, { waitUntil: 'networkidle' })
    await call(wl, 'worker', 'applyJob', [JX.id], {})
    const al = ((await rest(`applications?job_id=eq.${JX.id}&user_id=eq.${L}`)) ?? [])[0]
    ok('대조: 겹침 없으면 예전처럼 자동 확정', al?.status === 'approved', JSON.stringify(al?.status))
    await wl.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const u of users) {
      for (const x of (await rest(`attendance?user_id=eq.${u}`)) ?? []) await rest(`attendance?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`applications?user_id=eq.${u}`)) ?? []) await rest(`applications?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`messages?thread_user_id=eq.${u}`)) ?? []) await rest(`messages?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`signed_docs?user_id=eq.${u}`)) ?? []) await rest(`signed_docs?id=eq.${x.id}`, 'DELETE')
      await rest(`users?id=eq.${u}`, 'DELETE')
    }
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
