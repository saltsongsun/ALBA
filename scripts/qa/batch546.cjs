// ✏️ 새 파일 · 묶음 546 (사용자 요청 2026-12-12 "잘못 종료 누른 경우에도 수정할수 있게해주")
// ① 관리자 출퇴근 탭: 근무 종료가 잘못 눌린 것 같은 줄(예정 종료 전에 끝남 · 끝난 지 30분 안)에 'HH:MM 종료 · 잘못 눌렀나요?' + '↩ 다시 근무 중으로' (두 번 눌러야)
//    → 퇴근 기록이 지워지고 근무 중으로 · 메모 '종료 취소 (HH:MM 종료)' · '↩ 종료 취소함' 배지 · 근무자에게 '↩️ 다시 근무 중이에요' 알림 · 그 줄 초록 테두리
//    지급 완료한 기록은 버튼 없음 · 억지로 보내도 막힘 · 그 밖의 기록(예정 종료 뒤 끝나고 30분 지남)은 '기록 보기 · 수정' 안에 작은 버튼
//    '행사 종료'된 공고였으면 다시 진행 중(closed)으로
// ② 근무자 '내 근무': 근무 종료를 누르고 10분 안이면 '잘못 눌렀어요 · 다시 근무 중으로' (두 번 눌러야 · 남은 분 + 줄어드는 막대)
//    10분이 지났거나 행사가 끝났으면 버튼 없음 · 억지로 보내도 막힘 · 남의 기록은 안 됨
// ③ 다른 회사 관리자는 억지로 보내도 못 되돌림 · 우리 회사 관리자는 됨 (대조)
// 움직임 줄이기: 톡·막대 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch546.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5460000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), M = id('aaaaaaaa', 1)
const U = (n) => id('bbbbbbbb', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(11, 16)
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

;(async () => {
  const today = kday(0), yday = kday(-1)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const jobs = [], users = [], atts = {}
  const job = async (n, title, date, st, et, status) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: C1, company: { company_name: '주식회사 테스트' }, title, status, start_date: date, end_date: date, start_time: `${st}:00`, end_time: `${et}:00`, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
    jobs.push(jid)
    const [full] = await rest(`jobs?id=eq.${jid}`)
    return full
  }
  // 오늘 하루 종일 진행 중 · 어제 행사(종료됨 → 되돌리면 다시 진행 중) · 오늘 행사 종료됨
  const JU = await job(1, '종료 되돌리기546', today, '00:10', '23:50', 'open')
  const JF = await job(2, '어제 행사546', yday, '09:00', '10:00', 'done')
  const JD = await job(3, '끝난 오늘546', today, '00:10', '23:50', 'done')
  const person = async (n, name, jobRow, workDate, inMin, outMin, extra = {}) => {
    const uid = U(n)
    await rest('users', 'POST', { ...uw, id: uid, name, phone: `010546000${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
    users.push(uid)
    await rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: jobRow.id, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: jobRow, user: { id: uid, name, phone: '0' } })
    const aid = id('dddddddd', n)
    // 가짜 DB는 공고를 함께 읽어 오지 않아서 job을 넣어 둠 (실제 DB에선 job:jobs(…)로 읽힘)
    await rest('attendance', 'POST', { id: aid, job_id: jobRow.id, user_id: uid, work_date: workDate, clock_in: ago(inMin), clock_out: outMin == null ? null : ago(outMin), adj_in: null, adj_out: null, source: 'app', note: null, confirmed: false, paid: false, job: { status: jobRow.status, title: jobRow.title }, ...extra })
    atts[n] = aid
    return uid
  }
  const U1 = await person(1, '되돌림하나', JU, today, 120, 5) // 관리자: 잘못 눌린 것 같은 줄 (끝난 지 5분)
  const U2 = await person(2, '지급끝둘', JU, today, 120, 5, { paid: true, paid_at: ago(1) }) // 지급 완료 → 버튼 없음
  const U3 = await person(3, '접힌셋', JF, yday, 180, 120) // 어제 예정 종료 뒤 끝나고 2시간 → '기록 보기 · 수정' 안의 작은 버튼
  const U4 = await person(4, '근무자넷', JU, today, 120, 3) // 근무자: 3분 전 종료 → 되돌리기 버튼
  const U5 = await person(5, '늦은다섯', JU, today, 120, 11) // 11분 전 → 버튼 없음
  const U6 = await person(6, '남의여섯', JU, today, 120, null) // 근무 중 (남의 기록 되돌리기 시도용)
  const U7 = await person(7, '끝난일곱', JD, today, 120, 2) // 행사 종료됨 → 버튼 없음
  const U8 = await person(8, '조용여덟', JU, today, 120, 1) // 움직임 줄이기
  // 다른 회사 C2 + 그 대표 M
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째546', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표546', phone: '01054600099', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  const attOf = async (n) => ((await rest(`attendance?id=eq.${atts[n]}`)) ?? [])[0]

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
    // ── 1. 근무자: 3분 전 종료 → '잘못 눌렀어요 · 다시 근무 중으로' (두 번) ──
    const w = await mk(U4)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const un = w.locator('[data-undo-out]')
    ok('근무 종료 3분 뒤: 되돌리기 칸이 보임', (await un.count()) === 1)
    const bt = w.locator('[data-undo-out-btn]')
    ok("버튼 '잘못 눌렀어요 · 다시 근무 중으로' (처음엔 한 번 누른 상태 아님)", (await bt.getAttribute('data-undo-out-btn')) === 'idle' && one(await bt.textContent()).endsWith('잘못 눌렀어요 · 다시 근무 중으로'), one(await bt.textContent().catch(() => '')))
    const left = one(await w.locator('[data-undo-out-left]').textContent().catch(() => ''))
    const bar = await w.locator('[data-undo-out-bar]').evaluate((e) => parseFloat(e.style.width)).catch(() => -1)
    ok("'7분 안에만 되돌릴 수 있어요' + 막대 약 70%", /^[67]분 안에만 되돌릴 수 있어요$/.test(left) && bar > 55 && bar < 75, `${left} ${bar}`)
    const anim = await un.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration].join(' ')).catch(() => '')
    ok('칸이 0.25초 톡 하고 나타남', anim === 'pop 0.25s', anim)
    ok('360px: 옆으로 밀리지 않음', await noSide(w))
    await un.scrollIntoViewIfNeeded()
    if (SHOTS) await w.screenshot({ path: `${SHOTS}/546-worker-undo.png` })
    await bt.click()
    await w.waitForTimeout(250)
    ok("한 번 누르면 '한 번 더 누르면 다시 근무 중' (아직 그대로)", (await bt.getAttribute('data-undo-out-btn')) === 'armed' && one(await bt.textContent()).endsWith('한 번 더 누르면 다시 근무 중') && !!(await attOf(4))?.clock_out, one(await bt.textContent()))
    if (SHOTS) await w.screenshot({ path: `${SHOTS}/546-worker-undo-armed.png` })
    await bt.click()
    let a4
    for (let i = 0; i < 40; i++) { a4 = await attOf(4); if (a4 && !a4.clock_out) break; await w.waitForTimeout(250) }
    ok("두 번째 누름: 퇴근 기록이 지워지고 근무 중 · 메모 '종료 취소 (HH:MM 종료)'", a4 && a4.clock_out === null && (a4.note ?? '').includes('종료 취소 (') && a4.confirmed === false, JSON.stringify({ out: a4?.clock_out, note: a4?.note }))
    await w.waitForTimeout(800)
    await w.reload({ waitUntil: 'networkidle' })
    const main = await w.locator('[data-clock-main]').first().getAttribute('data-track').catch(() => null)
    ok("다시 '근무 종료' 버튼이 있는 근무 중 화면 · 되돌리기 칸은 사라짐", main === '근무 종료' && (await w.locator('[data-undo-out]').count()) === 0, String(main))
    const au4 = (await rest(`audit_logs?action=eq.attendance.undo_out`)) ?? []
    ok('기록에 남음 (attendance.undo_out)', au4.some((x) => x.target_user_id === U4))
    if (SHOTS) await w.screenshot({ path: `${SHOTS}/546-worker-after.png` })
    await w.context().close()

    // ── 2. 근무자: 10분이 지났거나 · 행사 종료 · 남의 기록 → 안 됨 ──
    const w5 = await mk(U5)
    await w5.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('11분 전에 종료: 되돌리기 칸 없음', (await w5.locator('[data-undo-out]').count()) === 0)
    const r5 = await call(w5, 'worker', 'undoClockOut', [atts[5]])
    ok("억지로 보내도 '누른 지 10분이 지나…' · 기록 그대로", r5.text.includes('누른 지 10분이 지나') && !!(await attOf(5))?.clock_out, r5.text.slice(-160))
    await w5.context().close()
    const w6 = await mk(U6)
    await w6.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const r6 = await call(w6, 'worker', 'undoClockOut', [atts[5]])
    ok('남의 기록은 못 되돌림 (기록을 찾을 수 없음)', r6.text.includes('근무 기록을 찾을 수 없습니다') && !!(await attOf(5))?.clock_out, r6.text.slice(-120))
    await w6.context().close()
    const w7 = await mk(U7)
    await w7.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('행사가 끝난 공고: 되돌리기 칸 없음', (await w7.locator('[data-undo-out]').count()) === 0)
    const r7 = await call(w7, 'worker', 'undoClockOut', [atts[7]])
    ok("억지로 보내도 '행사가 끝난 것으로 바뀌었어요' · 기록 그대로", r7.text.includes('행사가 끝난 것으로 바뀌었어요') && !!(await attOf(7))?.clock_out, r7.text.slice(-120))
    await w7.context().close()

    // ── 3. 움직임 줄이기: 톡·막대 없음 ──
    const w8 = await mk(U8, { reducedMotion: 'reduce' })
    await w8.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const an8 = await w8.locator('[data-undo-out]').evaluate((e) => getComputedStyle(e).animationName).catch(() => 'missing')
    await w8.locator('[data-undo-out-btn]').click().catch(() => {})
    await w8.waitForTimeout(250)
    const drain8 = await w8.locator('[data-undo-out-btn] span[aria-hidden].absolute').evaluateAll((els) => els.map((e) => getComputedStyle(e).display))
    ok('움직임 줄이기: 칸 톡 없음 · 한 번 누르면 글자만 바뀌고 막대 안 보임', an8 === 'none' && (await w8.locator('[data-undo-out-btn]').getAttribute('data-undo-out-btn')) === 'armed' && drain8.every((d) => d === 'none'), `${an8} ${JSON.stringify(drain8)}`)
    await w8.context().close()

    // ── 4. 관리자: 잘못 눌린 것 같은 줄 → '↩ 다시 근무 중으로' (두 번) ──
    const ad = await mk(A)
    await ad.goto(`${D}/admin/jobs/${JU.id}?tab=att&date=${today}`, { waitUntil: 'networkidle' })
    const row1 = ad.locator(`[data-att-reopen="${U1}"]`)
    const a1 = await attOf(1)
    ok(`'${hm(a1.clock_out)} 종료 · 잘못 눌렀나요?' 줄이 보임`, (await row1.count()) === 1 && one(await row1.textContent()).startsWith(`${hm(a1.clock_out)} 종료 · 잘못 눌렀나요?`), one(await row1.textContent().catch(() => '')))
    ok('지급 완료한 기록엔 되돌리기 버튼 없음 (큰 줄·작은 버튼 모두)', (await ad.locator(`[data-att-reopen="${U2}"]`).count()) === 0 && (await ad.locator(`[data-att-reopen-fold="${U2}"]`).count()) === 0)
    ok('근무자가 되돌린 기록엔 \'↩ 종료 취소함\' 배지', (await ad.locator(`#att-${U4} [data-att-undone]`).count()) === 1)
    ok('360px: 옆으로 밀리지 않음', await noSide(ad))
    await row1.scrollIntoViewIfNeeded()
    if (SHOTS) await ad.screenshot({ path: `${SHOTS}/546-admin-reopen.png` })
    const rb = row1.locator('button')
    await rb.click()
    await ad.waitForTimeout(250)
    ok("한 번 누르면 '한 번 더 누르면 근무 중' (아직 그대로)", one(await rb.textContent()).includes('한 번 더 누르면 근무 중') && !!(await attOf(1))?.clock_out, one(await rb.textContent()))
    await Promise.all([ad.waitForURL(/reopened=/, { timeout: 20000 }).catch(() => {}), rb.click()])
    await ad.waitForLoadState('networkidle').catch(() => {})
    const b1 = await attOf(1)
    ok("두 번째 누름: 근무 중으로 · 메모 '종료 취소 (HH:MM 종료)'", b1.clock_out === null && (b1.note ?? '').includes(`종료 취소 (${hm(a1.clock_out)} 종료)`), JSON.stringify({ out: b1.clock_out, note: b1.note }))
    ok('되돌린 사람 줄로 · 초록 테두리 · 배지 · 버튼은 사라짐', ad.url().includes(`reopened=${U1}`) && (await ad.locator(`#att-${U1}[data-att-reopened]`).count()) === 1 && (await ad.locator(`#att-${U1} [data-att-undone]`).count()) === 1 && (await ad.locator(`[data-att-reopen="${U1}"]`).count()) === 0, ad.url().slice(-80))
    ok("안내 '1명을 다시 근무 중으로 바꿨어요. 근무자에게 알렸어요.'", (await ad.content()).includes('1명을 다시 근무 중으로 바꿨어요. 근무자에게 알렸어요.'))
    const m1 = (await rest(`messages?thread_user_id=eq.${U1}`)) ?? []
    ok("근무자에게 '↩️ 다시 근무 중이에요' + 종료 버튼", m1.some((x) => x.body.startsWith('↩️ 다시 근무 중이에요') && x.body.includes(`${hm(a1.clock_out)} 근무 종료를 취소했어요`) && x.company_id === C1), JSON.stringify(m1.map((x) => x.body.slice(0, 60))))
    if (SHOTS) {
      await ad.locator(`#att-${U1}`).scrollIntoViewIfNeeded()
      await ad.waitForTimeout(300)
      await ad.screenshot({ path: `${SHOTS}/546-admin-reopened.png` })
    }
    // 지급 완료 기록을 억지로 보내면 막힘
    const r2 = await call(ad, 'admin', 'reopenAttendance', [JU.id, today], { att_ids: atts[2] })
    ok("지급 완료 기록: 억지로 보내도 '지급 완료한 기록은 되돌릴 수 없어요.'", r2.redirect.includes('지급 완료한 기록은 되돌릴 수 없어요.') && !!(await attOf(2))?.clock_out, r2.redirect.slice(-60))

    // ── 5. 관리자: 어제 행사(종료됨) · 예정 종료 뒤 끝나고 2시간 → '기록 보기 · 수정' 안의 작은 버튼 → 행사 다시 진행 중 ──
    await ad.goto(`${D}/admin/jobs/${JF.id}?tab=att&date=${yday}`, { waitUntil: 'networkidle' })
    ok('예정 종료 뒤 오래 지난 기록: 큰 줄 없음 · 접힌 칸 안에 작은 버튼', (await ad.locator(`[data-att-reopen="${U3}"]`).count()) === 0 && (await ad.locator(`[data-att-reopen-fold="${U3}"]`).count()) === 1)
    const fold = ad.locator(`[data-att-reopen-fold="${U3}"]`)
    await fold.evaluate((e) => { const d = e.closest('details'); if (d) d.open = true })
    await ad.waitForTimeout(400)
    const fb = fold.locator('button')
    await fb.scrollIntoViewIfNeeded()
    await fb.click()
    await ad.waitForTimeout(250)
    await Promise.all([ad.waitForURL(/reopened=/, { timeout: 20000 }).catch(() => {}), fb.click()])
    await ad.waitForLoadState('networkidle').catch(() => {})
    // ✏️ 사용자 요청 2026-12-12 (#121 확인 중): 안내 문구(Flash)는 화면이 바뀐 뒤 브라우저에서 늦게 뜰 때가 있어서 잠깐 기다림 (예전: 바로 읽어서 가끔 놓침)
    await ad.waitForFunction(() => document.body.innerText.includes('행사도 다시 진행 중으로'), null, { timeout: 8000 }).catch(() => {})
    const [jf] = await rest(`jobs?id=eq.${JF.id}`)
    ok("되돌리면 '행사 종료' → 다시 진행 중 · 안내에 '행사도 다시 진행 중으로'", jf.status === 'closed' && (await attOf(3)).clock_out === null && (await ad.content()).includes('행사도 다시 진행 중으로 바꿨어요.'), jf.status)
    await ad.context().close()

    // ── 6. 다른 회사 관리자는 억지로 보내도 못 되돌림 · 우리 회사 관리자는 됨 ──
    const m = await mk(M)
    await m.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await call(m, 'admin', 'reopenAttendance', [JU.id, today], { att_ids: atts[5] })
    const m5 = (await rest(`messages?thread_user_id=eq.${U5}`)) ?? []
    ok('다른 회사 관리자: 기록 그대로 · 알림 없음', !!(await attOf(5))?.clock_out && m5.length === 0, JSON.stringify(m5.map((x) => x.body.slice(0, 30))))
    await m.context().close()
    const a2 = await mk(A)
    await a2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const rc = await call(a2, 'admin', 'reopenAttendance', [JU.id, today], { att_ids: atts[5] })
    ok('대조: 우리 회사 관리자는 10분이 지난 기록도 되돌림 (12시간 안)', (await attOf(5)).clock_out === null && rc.redirect.includes('1명을 다시 근무 중으로 바꿨어요'), rc.redirect.slice(-80))
    await a2.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const u of users) {
      for (const x of (await rest(`attendance?user_id=eq.${u}`)) ?? []) await rest(`attendance?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`applications?user_id=eq.${u}`)) ?? []) await rest(`applications?id=eq.${x.id}`, 'DELETE')
      for (const x of (await rest(`messages?thread_user_id=eq.${u}`)) ?? []) await rest(`messages?id=eq.${x.id}`, 'DELETE')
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
