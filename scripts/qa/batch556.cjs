// ✏️ 새 파일 · 묶음 556 (사용자 요청 2026-12-13 "아파서 앱에서 조작이 어렵거나 / 다쳐서 집에 귀가 했거나 할때 메뉴가 없어")
// ① 관리자 출퇴근 탭: 근무 중인 사람 줄에 '🤒 아파서·다쳐서 먼저 귀가' (귀가 조치와 따로)
//    · 아파서/다쳐서 · 간 시각 '지금/10분 전/30분 전/1시간 전'(출근 뒤만) 또는 직접 고르기 · 두 번 눌러야 기록
//    · 그 시각으로 종료 기록 · 메모 '아파서 먼저 귀가 · 관리자 기록' (귀가 조치로 시작하지 않음 → 신뢰도에 안 들어감) · 배지
//    · 근무자에게 '🤒 먼저 귀가로 기록했어요' + 일한 시간 급여 지급 + 몸조리 · 다쳐서면 산재 안내 (화면에도 다쳐서 고르면 안내가 톡)
//    · 출근 전 시각은 막힘 · 이미 끝난 기록은 막힘 · 다른 회사 관리자는 억지로 보내도 못 함 (대조: 우리 회사는 됨)
// ② 근무자 '내 근무': 근무 중이면 '🤒 아파서·다쳐서 먼저 가야 하나요?' 접힌 칸 → 아파요/다쳤어요 → 지금 종료 + 담당자에게 알림
//    · 완료 상자에 '담당자에게 알렸어요 · 몸조리 잘 하세요' (+ 다쳤으면 산재 안내) · 직접 누른 것은 10분 안 되돌리기 그대로
//    · 담당자가 대신 기록한 것·귀가 조치는 근무자가 되돌리기 없음 · 억지로 보내도 막힘 · 남의 기록·이상한 사유는 막힘
// 움직임 줄이기: 안내 톡 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch556.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5560000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), M = id('aaaaaaaa', 1)
const U = (n) => id('bbbbbbbb', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (t) => new Date((typeof t === 'number' ? t : Date.parse(t)) + 9 * 3600e3).toISOString().slice(11, 16)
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
  const today = kday(0)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const jobs = [], users = [], atts = {}
  const jid = id('cccccccc', 1)
  await rest('jobs', 'POST', { ...jb, id: jid, company_id: C1, company: { company_name: '주식회사 테스트' }, title: '아파서 귀가556', status: 'open', start_date: today, end_date: today, start_time: '00:10:00', end_time: '23:50:00', pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
  jobs.push(jid)
  const [JS] = await rest(`jobs?id=eq.${jid}`)
  const person = async (n, name, inMin, outMin, note = null) => {
    const uid = U(n)
    await rest('users', 'POST', { ...uw, id: uid, name, phone: `010556000${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
    users.push(uid)
    await rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: JS.id, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: JS, user: { id: uid, name, phone: '0' } })
    const aid = id('dddddddd', n)
    // 가짜 DB는 공고를 함께 읽어 오지 않아서 job을 넣어 둠 (실제 DB에선 job:jobs(…)로 읽힘)
    await rest('attendance', 'POST', { id: aid, job_id: JS.id, user_id: uid, work_date: today, clock_in: ago(inMin), clock_out: outMin == null ? null : ago(outMin), adj_in: null, adj_out: null, source: 'app', note, confirmed: false, paid: false, job: JS })
    atts[n] = aid
    return uid
  }
  const U1 = await person(1, '아픈하나', 120, null, '위치 확인 실패 · 09:00 출근 확인 요청 승인') // 관리자: 아파서 · 30분 전 (원래 메모는 남음)
  const U2 = await person(2, '다친둘', 90, null) // 관리자: 다쳐서 · 직접 고른 시각
  const U3 = await person(3, '이른셋', 40, null) // 관리자: 출근 전 시각 → 막힘 · '1시간 전' 칩 없음
  const U4 = await person(4, '스스로넷', 100, null) // 근무자 직접: 다쳤어요
  const U5 = await person(5, '대신다섯', 100, 2, '아파서 먼저 귀가 · 관리자 기록') // 담당자가 대신 기록 (2분 전)
  const U6 = await person(6, '조치여섯', 100, 2, '귀가 조치(무단 이탈)') // 귀가 조치 (2분 전)
  const U7 = await person(7, '남의일곱', 100, null) // 다른 회사 관리자 시도 · 대조
  const U8 = await person(8, '조용여덟', 100, null) // 움직임 줄이기 · 남의 기록 시도
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째556', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표556', phone: '01055600099', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  const attOf = async (n) => ((await rest(`attendance?id=eq.${atts[n]}`)) ?? [])[0]
  const msgs = async (u) => (await rest(`messages?thread_user_id=eq.${u}`)) ?? []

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
  const ATT = `${D}/admin/jobs/${jid}?tab=att&date=${today}`
  // 그 사람 줄의 '먼저 귀가' 접힌 칸 열기
  const openSick = async (p, uid) => {
    const f = p.locator(`#att-${uid} [data-att-sick-fold]`)
    await f.locator('summary').scrollIntoViewIfNeeded()
    await f.locator('summary').click()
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

  try {
    // ── 1. 관리자: 접힌 칸 · 기본 모양 ──
    const ad = await mk(A)
    await ad.goto(ATT, { waitUntil: 'networkidle' })
    ok('근무 중인 사람 줄마다 먼저 귀가 칸 (끝난 사람은 없음)', (await ad.locator(`#att-${U1} [data-att-sick-fold]`).count()) === 1 && (await ad.locator(`#att-${U5} [data-att-sick-fold]`).count()) === 0 && (await ad.locator(`#att-${U6} [data-att-sick-fold]`).count()) === 0)
    ok("버튼 '🤒 먼저 귀가' · 귀가 조치 칸과 따로", one(await ad.locator(`#att-${U1} [data-att-sick]`).textContent()) === '🤒 먼저 귀가' && (await ad.locator(`#att-${U1} [data-att-dismiss]`).count()) === 1) // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 메뉴·안내 말 바뀜 — 예전: '🤒 아파서·다쳐서 먼저 귀가' · ✏️ 사용자 요청 2026-12-22 (관리자 버튼 위주): 버튼 글자 짧게 (긴 말은 펼친 칸 제목) — 예전: 이름 '🤒 아프거나 사정이 있어 먼저 귀가'
    const f1 = await openSick(ad, U1)
    const chips1 = await f1.locator('input[name=ago]').evaluateAll((els) => els.map((e) => e.value))
    ok("간 시각 칩 '지금/10분 전/30분 전/1시간 전' (출근 2시간 전)", JSON.stringify(chips1) === '["0","10","30","60"]', JSON.stringify(chips1))
    ok('처음엔 아파서 · 지금 이 골라져 있음', (await f1.locator('input[name=reason][value="아파서"]').isChecked()) && (await f1.locator('input[name=ago][value="0"]').isChecked()))
    ok('아파서일 땐 산재 안내 안 보임', (await f1.locator('[data-att-injury]').isVisible()) === false)
    await f1.locator('label:has(input[value="다쳐서"])').click()
    await ad.waitForTimeout(300)
    const inj = f1.locator('[data-att-injury]')
    ok('다쳐서를 고르면 산재 안내가 보임 (0.25초 톡)', (await inj.isVisible()) && one(await inj.textContent()).includes(INJURY) && (await inj.evaluate((e) => getComputedStyle(e).animationName)) !== 'none', await inj.evaluate((e) => getComputedStyle(e).animationName))
    ok('360px: 칸을 열어도 옆으로 밀리지 않음', await noSide(ad))
    if (SHOTS) {
      await f1.scrollIntoViewIfNeeded()
      await ad.waitForTimeout(350)
      await f1.screenshot({ path: `${SHOTS}/556-admin-injury.png` })
    }
    await f1.locator('label:has(input[value="아파서"])').click()
    await ad.waitForTimeout(200)
    ok('다시 아파서로 바꾸면 안내 숨음', (await inj.isVisible()) === false)
    await f1.locator('label:has(input[name=ago][value="30"])').click()
    await f1.locator('input[name=sick_memo]').fill('어지러워서 쉬다가 귀가')
    if (SHOTS) {
      await ad.waitForTimeout(200)
      await f1.screenshot({ path: `${SHOTS}/556-admin-sick.png` })
    }
    const armed1 = await send(ad, f1)
    ok("한 번 누르면 '먼저 귀가로 기록할까요?'", armed1.includes('먼저 귀가로 기록할까요?'), armed1)
    const a1 = await attOf(1)
    const d1 = Math.abs(Date.parse(a1.clock_out ?? 0) - (Date.now() - 30 * 60e3))
    ok('30분 전으로 종료 기록 (±3분)', !!a1.clock_out && d1 < 3 * 60e3, `${a1.clock_out} ${Math.round(d1 / 1000)}s`)
    ok("메모: 원래 메모 뒤에 '아파서 먼저 귀가 · 관리자 기록 · 어지러워서…' (귀가 조치로 시작 안 함)", a1.note === '위치 확인 실패 · 09:00 출근 확인 요청 승인 · 아파서 먼저 귀가 · 관리자 기록 · 어지러워서 쉬다가 귀가' && !a1.note.startsWith('귀가 조치'), a1.note)
    // 위쪽 안내(Flash)는 화면이 브라우저에 올라온 뒤에 그려지므로 글이 보일 때까지 잠깐 기다림 (주소에 m이 남아 있는 동안엔 아직 안 그려짐)
    await ad.getByText('먼저 귀가로 기록했어요', { exact: false }).first().waitFor({ timeout: 8000 }).catch(() => {})
    ok('안내: 아파서 먼저 귀가로 기록했어요', (await ad.content()).includes(`아파서 먼저 귀가로 기록했어요. ${hm(a1.clock_out)} 종료 · 근무자에게 알렸어요.`))
    ok("줄 배지 '🤒 아파서 귀가' · 칸은 사라짐", one(await ad.locator(`#att-${U1} [data-att-sick-badge]`).textContent().catch(() => '')) === '🤒 아파서 귀가' && (await ad.locator(`#att-${U1} [data-att-sick-fold]`).count()) === 0)
    const m1 = await msgs(U1)
    const t1 = m1.find((x) => x.body.startsWith('🤒 먼저 귀가로 기록했어요'))
    ok('근무자에게 안내 (회사·공고 · 급여 지급 · 몸조리 · 산재 줄 없음)', !!t1 && t1.company_id === C1 && t1.job_id === jid && t1.from_admin === true && t1.body.includes(`${hm(a1.clock_out)}에 끝난 것으로 기록했어요`) && t1.body.includes('사유: 몸이 아파서 (어지러워서 쉬다가 귀가)') && t1.body.includes(`${hm(a1.clock_in)}부터 ${hm(a1.clock_out)}까지 일한 시간의 급여는 지급돼요`) && t1.body.includes('몸조리 잘 하세요') && !t1.body.includes(INJURY), t1?.body)

    // ── 2. 관리자: 다쳐서 · 직접 고른 시각 ──
    const f2 = await openSick(ad, U2)
    await f2.locator('label:has(input[value="다쳐서"])').click()
    const want2 = hm(Date.now() - 20 * 60e3)
    await f2.locator('input[name=at]').fill(want2)
    await send(ad, f2)
    const a2 = await attOf(2)
    ok('직접 고른 시각으로 종료 · 메모 다쳐서', !!a2.clock_out && hm(a2.clock_out) === want2 && a2.note === '다쳐서 먼저 귀가 · 관리자 기록', `${a2.clock_out && hm(a2.clock_out)} ${want2} ${a2.note}`)
    ok("줄 배지 '🩹 다쳐서 귀가'", one(await ad.locator(`#att-${U2} [data-att-sick-badge]`).textContent().catch(() => '')) === '🩹 다쳐서 귀가')
    const t2 = (await msgs(U2)).find((x) => x.body.startsWith('🤒 먼저 귀가로 기록했어요'))
    ok('다쳐서 안내엔 산재 줄', !!t2 && t2.body.includes('사유: 다쳐서') && t2.body.includes(INJURY), t2?.body)

    // ── 3. 관리자: 출근 전 시각은 막힘 · '1시간 전' 칩 없음 ──
    const f3 = await openSick(ad, U3)
    const chips3 = await f3.locator('input[name=ago]').evaluateAll((els) => els.map((e) => e.value))
    ok("출근 40분 전 사람: '1시간 전' 칩 없음", JSON.stringify(chips3) === '["0","10","30"]', JSON.stringify(chips3))
    await f3.locator('input[name=at]').fill(hm(Date.now() - 60 * 60e3))
    await send(ad, f3)
    const a3 = await attOf(3)
    await ad.getByText('보다 앞선 시각은 고를 수 없어요', { exact: false }).first().waitFor({ timeout: 8000 }).catch(() => {})
    ok('출근 전 시각: 기록 그대로 · 안내', a3.clock_out === null && (await ad.content()).includes(`출근 시각(${hm(a3.clock_in)})보다 앞선 시각은 고를 수 없어요.`), String(a3.clock_out))
    ok('막힌 사람에게는 알림 없음', (await msgs(U3)).length === 0)
    const done1 = await call(ad, 'admin', 'sickLeaveByAdmin', [atts[1]], { reason: '아파서', ago: '0' })
    ok('이미 끝난 기록에 또 보내면 막힘', done1.redirect.includes('이미 근무가 끝난 기록이에요') && (await attOf(1)).clock_out === a1.clock_out, done1.redirect.slice(-60))
    const bad1 = await call(ad, 'admin', 'sickLeaveByAdmin', [atts[3]], { reason: '귀찮아서', ago: '0' })
    ok('이상한 사유는 막힘', bad1.redirect.includes('까닭을 골라 주세요') && (await attOf(3)).clock_out === null, bad1.redirect.slice(-60)) // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 메뉴·안내 말 바뀜 — 예전: '아파서인지 다쳐서인지 골라 주세요'
    await ad.context().close()

    // ── 4. 다른 회사 관리자는 억지로 보내도 못 함 · 우리 회사는 됨 ──
    const m = await mk(M)
    await m.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await call(m, 'admin', 'sickLeaveByAdmin', [atts[7]], { reason: '아파서', ago: '0' })
    ok('다른 회사 관리자: 기록 그대로 · 알림 없음', (await attOf(7)).clock_out === null && (await msgs(U7)).length === 0)
    await m.context().close()
    const a7p = await mk(A)
    await a7p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const r7 = await call(a7p, 'admin', 'sickLeaveByAdmin', [atts[7]], { reason: '아파서', ago: '10' })
    const a7 = await attOf(7)
    ok('대조: 우리 회사 관리자는 됨 (10분 전)', !!a7.clock_out && Math.abs(Date.parse(a7.clock_out) - (Date.now() - 10 * 60e3)) < 3 * 60e3 && r7.redirect.includes('아파서 먼저 귀가로 기록했어요'), r7.redirect.slice(-60))
    await a7p.context().close()

    // ── 5. 근무자 직접: 다쳤어요 ──
    const w = await mk(U4)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const sl = w.locator('[data-sick-leave]')
    ok("근무 중: '🤒 아파서·다쳐서 먼저 가야 하나요?' 접힌 칸", (await sl.count()) === 1 && (await sl.evaluate((e) => e.open)) === false && one(await sl.locator('summary').textContent()).startsWith('🤒 아프거나 사정이 있어 먼저 가야 하나요?')) // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 메뉴·안내 말 바뀜 — 예전: startsWith('🤒 아파서·다쳐서 먼저 가야 하나요?')
    ok('근무 종료 버튼 아래에 있음', await w.evaluate(() => { const b = document.querySelector('[data-clock-main]'); const s = document.querySelector('[data-sick-leave]'); return !!b && !!s && (b.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING) > 0 }))
    await sl.locator('summary').click()
    await w.waitForTimeout(400)
    const go = w.locator('[data-sick-go]')
    ok("고르기 전엔 버튼이 막혀 있음 '아파요 · 다쳤어요 중에 골라 주세요'", (await go.isDisabled()) && one(await go.textContent()) === '까닭을 골라 주세요') // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 메뉴·안내 말 바뀜 — 예전: === '아파요 · 다쳤어요 중에 골라 주세요'
    await w.locator('[data-sick-reason="다쳐서"]').click()
    await w.waitForTimeout(300)
    const wi = w.locator('[data-sick-injury]')
    ok('다쳤어요: 산재 안내 + 119 (톡)', (await wi.isVisible()) && one(await wi.textContent()).includes(INJURY) && (await wi.locator('a[href="tel:119"]').count()) === 1 && (await wi.evaluate((e) => getComputedStyle(e).animationName)) !== 'none')
    ok("고른 칸 표시 · 버튼 '지금 근무 끝내고 담당자에게 알리기'", (await w.locator('[data-sick-reason="다쳐서"]').getAttribute('aria-checked')) === 'true' && !(await go.isDisabled()) && one(await go.textContent()) === '지금 근무 끝내고 담당자에게 알리기')
    await w.locator('[data-sick-leave] input').fill('손을 베였어요')
    ok('360px: 옆으로 밀리지 않음', await noSide(w))
    if (SHOTS) {
      await sl.scrollIntoViewIfNeeded()
      await w.waitForTimeout(300)
      await w.screenshot({ path: `${SHOTS}/556-worker-fold.png` })
    }
    await go.click()
    await w.waitForTimeout(1500)
    await w.waitForLoadState('networkidle').catch(() => {})
    const a4 = await attOf(4)
    ok('지금 시각으로 종료 · 메모 다쳐서 · 본인', !!a4.clock_out && Date.now() - Date.parse(a4.clock_out) < 2 * 60e3 && a4.note === '다쳐서 먼저 귀가 · 본인 · 손을 베였어요', `${a4.clock_out} ${a4.note}`)
    const m4 = await msgs(U4)
    const t4 = m4.find((x) => x.body.startsWith('🤒 먼저 귀가해요'))
    ok('담당자에게 알림 (근무자 글 · 이 회사 · 공고 · 상황)', !!t4 && t4.from_admin === false && t4.company_id === C1 && t4.job_id === jid && t4.body.includes(`다쳐서 ${hm(a4.clock_out)}에 근무를 끝냈어요`) && t4.body.includes('상황: 손을 베였어요'), t4?.body)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const ds = w.locator('[data-done-sick]')
    ok("완료 상자: '담당자에게 알렸어요 · 몸조리 잘 하세요' + 산재 안내", (await ds.count()) === 1 && one(await ds.textContent()).includes('담당자에게 알렸어요 · 몸조리 잘 하세요') && one(await ds.textContent()).includes(INJURY), one(await ds.textContent().catch(() => '')))
    ok('직접 누른 것은 10분 안 되돌리기 그대로 보임 · 근무 중 칸은 사라짐', (await w.locator('[data-undo-out]').count()) === 1 && (await w.locator('[data-sick-leave]').count()) === 0)
    if (SHOTS) {
      await ds.scrollIntoViewIfNeeded()
      await w.waitForTimeout(400)
      await w.screenshot({ path: `${SHOTS}/556-worker-done.png` })
    }
    const again = await call(w, 'worker', 'leaveSick', [atts[4], '아파서', ''])
    ok('이미 끝난 근무에 또 보내면 막힘', again.text.includes('이미 종료된 근무입니다') && (await attOf(4)).note === a4.note)
    await w.context().close()

    // ── 6. 담당자가 대신 기록 · 귀가 조치: 근무자 되돌리기 없음 ──
    const w5 = await mk(U5)
    await w5.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok("대신 기록: '담당자가 먼저 귀가로 기록했어요' · 되돌리기 없음", one(await w5.locator('[data-done-sick]').textContent().catch(() => '')).includes('담당자가 먼저 귀가로 기록했어요 · 몸조리 잘 하세요') && (await w5.locator('[data-undo-out]').count()) === 0)
    const u5 = await call(w5, 'worker', 'undoClockOut', [atts[5]])
    ok('대신 기록: 억지로 되돌려도 막힘', u5.text.includes('담당자가 종료한 기록이에요') && !!(await attOf(5)).clock_out, u5.text.slice(-80))
    await w5.context().close()
    const w6 = await mk(U6)
    await w6.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('귀가 조치: 되돌리기 없음 · 몸조리 줄 없음', (await w6.locator('[data-undo-out]').count()) === 0 && (await w6.locator('[data-done-sick]').count()) === 0)
    const u6 = await call(w6, 'worker', 'undoClockOut', [atts[6]])
    ok('귀가 조치: 억지로 되돌려도 막힘', u6.text.includes('담당자가 종료한 기록이에요') && !!(await attOf(6)).clock_out, u6.text.slice(-80))
    await w6.context().close()

    // ── 7. 남의 기록 · 이상한 사유 · 움직임 줄이기 ──
    const w8 = await mk(U8, { reducedMotion: 'reduce' })
    await w8.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const o7 = await call(w8, 'worker', 'leaveSick', [atts[3], '아파서', ''])
    ok('남의 기록은 막힘', o7.text.includes('근무 기록을 찾을 수 없습니다') && (await attOf(3)).clock_out === null)
    const o8 = await call(w8, 'worker', 'leaveSick', [atts[8], '귀찮아서', ''])
    ok('이상한 사유는 막힘', o8.text.includes('까닭을 골라 주세요') && (await attOf(8)).clock_out === null) // ✏️ 사용자 요청 2026-12-13 (3) "개인사정도 추가해줘": 메뉴·안내 말 바뀜 — 예전: '아파서인지 다쳐서인지 골라 주세요'
    await w8.locator('[data-sick-leave] summary').click()
    await w8.waitForTimeout(300)
    await w8.locator('[data-sick-reason="다쳐서"]').click()
    await w8.waitForTimeout(150)
    const an8 = await w8.locator('[data-sick-injury]').evaluate((e) => getComputedStyle(e).animationName).catch(() => 'missing')
    ok('움직임 줄이기: 산재 안내 톡 없음', an8 === 'none', an8)
    await w8.context().close()
    const ad8 = await mk(A, { reducedMotion: 'reduce' })
    await ad8.goto(ATT, { waitUntil: 'networkidle' })
    const f8 = await openSick(ad8, U8)
    await f8.locator('label:has(input[value="다쳐서"])').click()
    await ad8.waitForTimeout(150)
    const an8a = await f8.locator('[data-att-injury]').evaluate((e) => getComputedStyle(e).animationName).catch(() => 'missing')
    ok('움직임 줄이기(관리자): 산재 안내 톡 없음', an8a === 'none', an8a)
    await ad8.context().close()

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
