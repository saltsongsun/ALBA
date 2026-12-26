// ✏️ 새 파일 · 묶음 558 (사용자 요청 2026-12-13 (3) "개인사정도 추가해줘")
// '아파서·다쳐서' 메뉴 네 곳에 세 번째 사유 '🙏 개인 사정' — 아파서·다쳐서와 같은 규칙(결근·신뢰도에 안 들어감) · 산재 안내와 '몸조리 잘 하세요'는 없음
// ① 근무자 '먼저 가야 하나요?': 세 칸(🤒 아파요 · 🩹 다쳤어요 · 🙏 개인 사정 — 셋째는 두 칸 너비) · 고르면 산재 안내 없음 · 지금 종료 + 담당자에게 '개인 사정으로'
//    · 완료 상자 '🙏 담당자에게 알렸어요' (몸조리 없음) · 문의함 오늘 근무 줄 '오늘 🙏 사정으로 귀가 HH:MM'
// ② 근무자 '오늘 못 가요': 개인 사정 → 오늘을 근무일에서 빼고 알림 · 활동 기록 '… 개인 사정으로' · '🙏 오늘은 개인 사정으로 쉬는 날이에요' (몸조리·산재 없음)
// ③ 관리자 '먼저 귀가': 개인 사정 → 메모 '개인 사정으로 먼저 귀가 · 관리자 기록' · 줄 배지 '🙏 사정으로 귀가'(회색) · 근무자 안내 '사유: 개인 사정으로' (몸조리·산재 없음)
// ④ 관리자 '못 와요': 개인 사정 → '개인 사정으로 쉬는 날로 바꿨어요' · 위 숫자 줄 '🤒 아파서 쉼 n'과 '🙏 사정으로 쉼 n'을 나눠 셈 · 쉼 상자 '아파서·사정으로 쉼 n명'
// ⑤ 이상한 사유는 막힘 · 다른 회사 관리자는 억지로 보내도 못 함 (대조: 우리 회사는 됨) · 근무자 직접 결과 글에 몸조리 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch558.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5580000 + n).toString(16).padStart(12, '0')}`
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
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [], users = [], apps = {}, atts = {}, names = {}
  const jid = id('cccccccc', 1)
  await rest('jobs', 'POST', { ...jb, id: jid, company_id: C1, company: { company_name: '주식회사 테스트' }, title: '사흘 행사558', status: 'open', start_date: Y, end_date: N, start_time: '00:10:00', end_time: '23:50:00', pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
  jobs.push(jid)
  const [JA] = await rest(`jobs?id=eq.${jid}`)
  // inMin: 오늘 출근한 지 몇 분 (없으면 출근 기록 없음)
  const person = async (n, name, inMin = null) => {
    const uid = U(n)
    const phone = `010558000${String(n).padStart(2, '0')}`
    await rest('users', 'POST', { ...ub, id: uid, name, phone, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
    users.push(uid)
    names[n] = name
    // 가짜 DB는 공고·사람을 함께 읽어 오지 않아서 job·user를 넣어 둠 (실제 DB에선 job:jobs(…)·user:users(…)로 읽힘)
    await rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: JA.id, user_id: uid, company_id: C1, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: JA, user: { id: uid, name, phone, photo_at: null, member_type: 'worker' } })
    apps[n] = id('eeeeeeee', n)
    if (inMin != null) {
      atts[n] = id('dddddddd', n)
      await rest('attendance', 'POST', { id: atts[n], job_id: JA.id, user_id: uid, company_id: C1, work_date: T, clock_in: ago(inMin), clock_out: null, adj_in: null, adj_out: null, source: 'app', note: null, confirmed: false, paid: false, job: JA })
    }
    return uid
  }
  const U1 = await person(1, '사정하나', 100) // 근무자 직접: 먼저 가요 · 개인 사정
  const U2 = await person(2, '사정둘') // 근무자 직접: 오늘 못 가요 · 개인 사정
  const U3 = await person(3, '사정셋', 100) // 관리자: 먼저 귀가 · 개인 사정 · 10분 전
  const U4 = await person(4, '사정넷') // 관리자: 못 와요 · 개인 사정
  const U5 = await person(5, '아픈다섯') // 관리자: 못 와요 · 아파서 (나눠 세는지 보려고)
  const U6 = await person(6, '남의여섯') // 다른 회사 관리자 시도 (못 와요) · 이상한 사유
  const U7 = await person(7, '남의일곱', 100) // 다른 회사 관리자 시도 (먼저 귀가) · 대조
  const U8 = await person(8, '직접여덟', 100) // 근무자 직접 보낸 결과 글 (먼저 가요)
  const U9 = await person(9, '직접아홉') // 근무자 직접 보낸 결과 글 (오늘 못 가요)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째558', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표558', phone: '01055800099', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  // 문의함에 보이게 하나의 문의 하나 (사람 정보 함께)
  await rest('messages', 'POST', { id: 5580001, thread_user_id: U1, sender_id: U1, from_admin: false, job_id: JA.id, company_id: C1, body: '집에 일이 생겼어요', read_at: null, created_at: ago(5), user: { id: U1, name: names[1], phone: '01055800001', photo_at: null, member_type: 'worker' } })
  const appOf = async (n) => ((await rest(`applications?id=eq.${apps[n]}`)) ?? [])[0]
  const attOf = async (n) => ((await rest(`attendance?id=eq.${atts[n]}`)) ?? [])[0]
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
  const ATT = `${D}/admin/jobs/${JA.id}?tab=att&date=${T}`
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
  const width = (l) => l.evaluate((e) => e.getBoundingClientRect().width)
  const CARE = '몸조리'

  try {
    // ── 1. 근무자: 근무 중 '먼저 가야 하나요?' · 개인 사정 ──
    const w1 = await mk(U1)
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const sl = w1.locator('[data-sick-leave]')
    ok("근무 중: '🤒 아프거나 사정이 있어 먼저 가야 하나요?' 접힌 칸", (await sl.count()) === 1 && one(await sl.locator('summary').textContent()).startsWith('🤒 아프거나 사정이 있어 먼저 가야 하나요?'), one(await sl.locator('summary').textContent().catch(() => '')))
    await openFold(w1, '[data-sick-leave]')
    const picks1 = await sl.locator('[data-sick-reason]').evaluateAll((els) => els.map((e) => `${e.getAttribute('data-sick-reason')}=${e.textContent.trim()}`))
    ok("세 칸: '🤒 아파요 · 🩹 다쳤어요 · 🙏 개인 사정'", JSON.stringify(picks1) === JSON.stringify(['아파서=🤒 아파요', '다쳐서=🩹 다쳤어요', '개인 사정으로=🙏 개인 사정']), JSON.stringify(picks1))
    const p1w = [await width(sl.locator('[data-sick-reason="아파서"]')), await width(sl.locator('[data-sick-reason="개인 사정으로"]'))]
    ok('셋째 칸(개인 사정)은 두 칸 너비로 한 줄', p1w[1] > p1w[0] * 1.9, p1w.join(' / '))
    const go1 = w1.locator('[data-sick-go]')
    ok("고르기 전엔 버튼 막힘 '까닭을 골라 주세요'", (await go1.isDisabled()) && one(await go1.textContent()) === '까닭을 골라 주세요')
    await w1.locator('[data-sick-reason="개인 사정으로"]').click()
    await w1.waitForTimeout(300)
    ok("개인 사정 고름 · 산재 안내 없음 · 버튼 '지금 근무 끝내고 담당자에게 알리기'", (await w1.locator('[data-sick-reason="개인 사정으로"]').getAttribute('aria-checked')) === 'true' && (await w1.locator('[data-sick-injury]').count()) === 0 && one(await go1.textContent()) === '지금 근무 끝내고 담당자에게 알리기')
    await sl.locator('input').fill('집에 급한 일')
    ok('360px: 옆으로 밀리지 않음', await noSide(w1))
    if (SHOTS) { await sl.scrollIntoViewIfNeeded(); await w1.waitForTimeout(300); await sl.screenshot({ path: `${SHOTS}/558-worker-leave.png` }) }
    await go1.click()
    await w1.waitForTimeout(1500)
    await w1.waitForLoadState('networkidle').catch(() => {})
    const a1 = await attOf(1)
    ok("지금 시각으로 종료 · 메모 '개인 사정으로 먼저 귀가 · 본인 · 집에 급한 일'", !!a1.clock_out && Date.now() - Date.parse(a1.clock_out) < 2 * 60e3 && a1.note === '개인 사정으로 먼저 귀가 · 본인 · 집에 급한 일', `${a1.clock_out} ${a1.note}`)
    const t1 = (await msgs(U1)).find((x) => x.body.startsWith('🤒 먼저 귀가해요'))
    ok("담당자에게 알림 '개인 사정으로 HH:MM에 근무를 끝냈어요' (이 회사 · 상황)", !!t1 && t1.from_admin === false && t1.company_id === C1 && t1.body.includes(`${JA.title} · 개인 사정으로 ${hm(a1.clock_out)}에 근무를 끝냈어요`) && t1.body.includes('상황: 집에 급한 일'), t1?.body)
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const ds1 = w1.locator('[data-done-sick]')
    ok("완료 상자 '🙏 담당자에게 알렸어요' · 몸조리·산재 없음", (await ds1.count()) === 1 && one(await ds1.textContent()).startsWith('🙏 담당자에게 알렸어요') && !one(await ds1.textContent()).includes(CARE) && !one(await ds1.textContent()).includes(INJURY), one(await ds1.textContent().catch(() => '')))
    await w1.context().close()

    // ── 2. 문의함 오늘 근무 줄 ──
    const ib = await mk(A)
    await ib.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    const l1 = ib.locator(`[data-inbox-row="${U1}"] [data-inbox-today]`)
    await l1.waitFor({ timeout: 15000 }).catch(() => {})
    ok(`문의함: '오늘 🙏 사정으로 귀가 ${hm(a1.clock_out)}'`, (await l1.getAttribute('data-inbox-today').catch(() => '')) === 'done' && one(await l1.innerText().catch(() => '')) === `오늘 🙏 사정으로 귀가 ${hm(a1.clock_out)}`, one(await l1.innerText().catch(() => '')))
    await ib.context().close()

    // ── 3. 근무자: 출근 전 '오늘 못 가요' · 개인 사정 ──
    const w2 = await mk(U2)
    await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const sd = w2.locator('[data-sick-day]')
    ok("출근 전: '🤒 아프거나 사정이 있어 오늘 못 가요' 접힌 칸", (await sd.count()) === 1 && one(await sd.locator('summary').textContent()).startsWith('🤒 아프거나 사정이 있어 오늘 못 가요'))
    await openFold(w2, '[data-sick-day]')
    const picks2 = await sd.locator('[data-sick-day-reason]').evaluateAll((els) => els.map((e) => e.textContent.trim()))
    ok("세 칸: '🤒 아파요 · 🩹 다쳤어요 · 🙏 개인 사정'", JSON.stringify(picks2) === JSON.stringify(['🤒 아파요', '🩹 다쳤어요', '🙏 개인 사정']), JSON.stringify(picks2))
    const go2 = w2.locator('[data-sick-day-go]')
    ok("고르기 전엔 버튼 막힘 '까닭을 골라 주세요'", (await go2.isDisabled()) && one(await go2.textContent()) === '까닭을 골라 주세요')
    await w2.locator('[data-sick-day-reason="개인 사정으로"]').click()
    await sd.locator('input[aria-label="상황 (선택)"]').fill('가족 일')
    await w2.waitForTimeout(250)
    ok("개인 사정 고름 · 산재 안내 없음 · 버튼 '오늘 근무 빼고 담당자에게 알리기'", (await w2.locator('[data-sick-day-reason="개인 사정으로"]').getAttribute('aria-checked')) === 'true' && (await w2.locator('[data-sick-day-injury]').count()) === 0 && one(await go2.textContent()) === '오늘 근무 빼고 담당자에게 알리기')
    ok('안내: 결근으로 남지 않음 (아파서만이 아님)', one(await sd.textContent()).includes('이렇게 빠진 날은 결근으로 남지 않아요'))
    ok('360px: 칸을 열어도 옆으로 밀리지 않음', await noSide(w2))
    if (SHOTS) { await sd.scrollIntoViewIfNeeded(); await w2.waitForTimeout(300); await sd.screenshot({ path: `${SHOTS}/558-worker-sickday.png` }) }
    await go2.click()
    await w2.waitForTimeout(1500)
    await w2.waitForLoadState('networkidle').catch(() => {})
    const ap2 = await appOf(2)
    ok('오늘만 근무일에서 빠짐 · 확정 그대로', ap2.status === 'approved' && JSON.stringify(ap2.available_dates) === JSON.stringify([Y, N]), JSON.stringify(ap2.available_dates))
    const m2 = (await msgs(U2)).find((x) => x.body.startsWith('🤒 오늘 못 가요'))
    ok("담당자에게 알림 '오늘(…) 개인 사정으로 근무를 못 해요.' · 상황", !!m2 && m2.from_admin === false && m2.company_id === C1 && m2.body.includes(`${JA.title} · 오늘(${fd(T)}) 개인 사정으로 근무를 못 해요.`) && m2.body.includes('가족 일'), m2?.body)
    const g2 = await logs(U2)
    ok("활동 기록: 이 회사 · 공고 · 오늘 · '개인 사정으로'", g2.length === 1 && g2[0].company_id === C1 && g2[0].detail === `${JA.id} ${T} 개인 사정으로`, JSON.stringify(g2.map((x) => x.detail)))
    await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const ts2 = w2.locator('[data-today-sick]')
    const tx2 = one(await ts2.textContent().catch(() => ''))
    ok("'🙏 오늘은 개인 사정으로 쉬는 날이에요' · 결근 아님 · 몸조리·산재 없음", (await ts2.getAttribute('data-today-sick').catch(() => '')) === '개인 사정으로' && tx2.includes('🙏 오늘은 개인 사정으로 쉬는 날이에요') && tx2.includes('쉬는 날은 결근으로 남지 않아요') && !tx2.includes(CARE) && !tx2.includes(INJURY), tx2)
    if (SHOTS) { await ts2.scrollIntoViewIfNeeded(); await w2.waitForTimeout(350); await ts2.screenshot({ path: `${SHOTS}/558-worker-today.png` }) }
    await w2.context().close()

    // ── 4. 관리자: '먼저 귀가' · 개인 사정 ──
    const ad = await mk(A)
    await ad.goto(ATT, { waitUntil: 'networkidle' })
    ok("근무 중인 줄 버튼 '🤒 먼저 귀가'", one(await ad.locator(`#att-${U3} [data-att-sick]`).textContent()) === '🤒 먼저 귀가') // ✏️ 사용자 요청 2026-12-22 (관리자 버튼 위주): 버튼 글자 짧게 — 예전: '🤒 아프거나 사정이 있어 먼저 귀가'
    const f3 = await openFold(ad, `#att-${U3} [data-att-sick-fold]`)
    const labs3 = await f3.locator('[role=radiogroup] label').evaluateAll((els) => els.map((e) => e.textContent.trim()))
    ok("세 칸 '🤒 아파서 · 🩹 다쳐서 · 🙏 개인 사정' · 처음엔 아파서", JSON.stringify(labs3) === JSON.stringify(['🤒 아파서', '🩹 다쳐서', '🙏 개인 사정']) && (await f3.locator('input[name=reason][value="아파서"]').isChecked()), JSON.stringify(labs3))
    const l3w = [await width(f3.locator('label:has(input[value="아파서"])')), await width(f3.locator('label:has(input[value="개인 사정으로"])'))]
    ok('셋째 칸은 두 칸 너비', l3w[1] > l3w[0] * 1.9, l3w.join(' / '))
    await f3.locator('label:has(input[value="개인 사정으로"])').click()
    await ad.waitForTimeout(250)
    ok('개인 사정이면 산재 안내 숨음', (await f3.locator('input[name=reason][value="개인 사정으로"]').isChecked()) && (await f3.locator('[data-att-injury]').isVisible()) === false)
    ok("안내 글에 '몸조리' 없음 (사유가 셋이라)", !one(await f3.locator('.hint').last().textContent()).includes(CARE))
    await f3.locator('label:has(input[name=ago][value="10"])').click()
    await f3.locator('input[name=sick_memo]').fill('집에 급한 일')
    ok('360px: 칸을 열어도 옆으로 밀리지 않음', await noSide(ad))
    if (SHOTS) { await f3.scrollIntoViewIfNeeded(); await ad.waitForTimeout(300); await f3.screenshot({ path: `${SHOTS}/558-admin-leave.png` }) }
    const armed3 = await send(ad, f3)
    ok("한 번 누르면 '먼저 귀가로 기록할까요?'", armed3.includes('먼저 귀가로 기록할까요?'), armed3)
    const a3 = await attOf(3)
    ok("10분 전 종료 · 메모 '개인 사정으로 먼저 귀가 · 관리자 기록 · 집에 급한 일'", !!a3.clock_out && Math.abs(Date.parse(a3.clock_out) - (Date.now() - 10 * 60e3)) < 3 * 60e3 && a3.note === '개인 사정으로 먼저 귀가 · 관리자 기록 · 집에 급한 일', `${a3.clock_out} ${a3.note}`)
    await ad.getByText('먼저 귀가로 기록했어요', { exact: false }).first().waitFor({ timeout: 8000 }).catch(() => {})
    ok('안내: 개인 사정으로 먼저 귀가로 기록했어요', (await ad.content()).includes(`개인 사정으로 먼저 귀가로 기록했어요. ${hm(a3.clock_out)} 종료 · 근무자에게 알렸어요.`))
    const bg3 = ad.locator(`#att-${U3} [data-att-sick-badge]`)
    ok("줄 배지 '🙏 사정으로 귀가' (회색)", one(await bg3.textContent().catch(() => '')) === '🙏 사정으로 귀가' && ((await bg3.getAttribute('class')) ?? '').includes('bg-slate-100'), one(await bg3.textContent().catch(() => '')))
    const t3 = (await msgs(U3)).find((x) => x.body.startsWith('🤒 먼저 귀가로 기록했어요'))
    ok("근무자 안내 '사유: 개인 사정으로 (집에 급한 일)' · 급여 지급 · 몸조리·산재 없음", !!t3 && t3.from_admin === true && t3.company_id === C1 && t3.body.includes('사유: 개인 사정으로 (집에 급한 일)') && t3.body.includes('일한 시간의 급여는 지급돼요') && t3.body.includes('기록이 다르면 문의함으로 알려 주세요.') && !t3.body.includes(CARE) && !t3.body.includes(INJURY), t3?.body)

    // ── 5. 관리자: '못 와요' · 개인 사정 (넷) + 아파서 (다섯, 대조로 나눠 세기) ──
    ok("출근 기록 없는 줄 버튼 '🤒 못 와요'", one(await ad.locator(`#att-${U4} [data-att-sickday]`).textContent().catch(() => '')) === '🤒 못 와요') // ✏️ 사용자 요청 2026-12-22 (관리자 버튼 위주): 버튼 글자 짧게 — 예전: '🤒 아프거나 사정이 있어 못 와요'
    const f4 = await openFold(ad, `#att-${U4} [data-att-sickday-fold]`)
    await f4.locator('label:has(input[value="개인 사정으로"])').click()
    await ad.waitForTimeout(250)
    ok('개인 사정이면 산재 안내 숨음 · 안내 글에 몸조리 없음', (await f4.locator('[data-att-sickday-injury]').isVisible()) === false && !one(await f4.locator('.hint').last().textContent()).includes(CARE))
    if (SHOTS) { await f4.scrollIntoViewIfNeeded(); await ad.waitForTimeout(300); await f4.screenshot({ path: `${SHOTS}/558-admin-sickday.png` }) }
    const armed4 = await send(ad, f4)
    ok("한 번 누르면 '쉬는 날로 바꿀까요?'", armed4.includes('쉬는 날로 바꿀까요?'), armed4)
    const ap4 = await appOf(4)
    ok('오늘만 빠짐 · 확정 그대로', ap4.status === 'approved' && JSON.stringify(ap4.available_dates) === JSON.stringify([Y, N]), JSON.stringify(ap4.available_dates))
    await ad.getByText('쉬는 날로 바꿨어요', { exact: false }).first().waitFor({ timeout: 8000 }).catch(() => {})
    ok("안내: '개인 사정으로 쉬는 날로 바꿨어요'", (await ad.content()).includes(`${fd(T)} 개인 사정으로 쉬는 날로 바꿨어요. 근무자에게 알렸어요.`))
    const t4 = (await msgs(U4)).find((x) => x.body.startsWith('🤒 쉬는 날로 바꿨어요'))
    ok("근무자 안내 '근무는 개인 사정으로 쉬는 것으로 바꿨어요' · 몸조리·산재 없음", !!t4 && t4.from_admin === true && t4.company_id === C1 && t4.body.includes(`${fd(T)} 근무는 개인 사정으로 쉬는 것으로 바꿨어요.`) && t4.body.includes('다르게 기록됐으면 문의함으로 알려 주세요.') && !t4.body.includes(CARE) && !t4.body.includes(INJURY), t4?.body)
    const g4 = await logs(U4)
    ok("활동 기록 '… 개인 사정으로' (이 회사)", g4.length === 1 && g4[0].company_id === C1 && g4[0].detail === `${JA.id} ${T} 개인 사정으로`, JSON.stringify(g4.map((x) => x.detail)))
    const r5 = await call(ad, 'admin', 'sickDayByAdmin', [apps[5], T], { reason: '아파서' })
    ok("대조: 아파서는 예전 그대로 '아파서 쉼으로 바꿨어요'", r5.redirect.includes(`${fd(T)} 아파서 쉼으로 바꿨어요.`), r5.redirect.slice(-50))
    await ad.goto(ATT, { waitUntil: 'networkidle' })
    const cnt = [one(await ad.locator('[data-att-sick-count="left"]').textContent().catch(() => '')), one(await ad.locator('[data-att-sick-count="rest"]').textContent().catch(() => '')), one(await ad.locator('[data-att-sick-count="rest-personal"]').textContent().catch(() => ''))]
    ok("위 숫자 줄 '· 🤒 먼저 귀가 2' · '· 🤒 아파서 쉼 1' · '· 🙏 사정으로 쉼 2' (나눠 셈)", JSON.stringify(cnt) === JSON.stringify(['· 🤒 먼저 귀가 2', '· 🤒 아파서 쉼 1', '· 🙏 사정으로 쉼 2']), JSON.stringify(cnt))
    ok("'🙏 사정으로 쉼' 누르면 쉼 상자로 가는 고리", (await ad.locator('[data-att-sick-count="rest-personal"]').getAttribute('href')) === '#sick-rest')
    const rb = ad.locator('[data-att-sick-rest]')
    const chips = await ad.locator('[data-att-sick-rest-name]').evaluateAll((els) => Object.fromEntries(els.map((e) => [e.getAttribute('data-att-sick-rest-name'), e.textContent.replace(/\s+/g, ' ').trim()])))
    ok("쉼 상자 '🤒 이날 아파서·사정으로 쉼 3명' · 칩 '🙏 사정으로'/'🤒 아파서'", one(await rb.locator('p').first().textContent().catch(() => '')) === '🤒 이날 아파서·사정으로 쉼 3명' && chips[U2] === `${names[2]} 🙏 사정으로` && chips[U4] === `${names[4]} 🙏 사정으로` && chips[U5] === `${names[5]} 🤒 아파서`, JSON.stringify(chips))
    const bg1 = ad.locator(`#att-${U1} [data-att-sick-badge]`)
    ok("근무자가 직접 간 하나도 '🙏 사정으로 귀가'", one(await bg1.textContent().catch(() => '')) === '🙏 사정으로 귀가')
    ok('360px: 옆으로 밀리지 않음', await noSide(ad))
    if (SHOTS) { await rb.scrollIntoViewIfNeeded(); await ad.waitForTimeout(350); await rb.screenshot({ path: `${SHOTS}/558-admin-rest.png` }); await ad.locator('[data-att-sick-count="rest-personal"]').scrollIntoViewIfNeeded(); await ad.waitForTimeout(200); await ad.screenshot({ path: `${SHOTS}/558-admin-top.png` }) }

    // ── 6. 이상한 사유 · 다른 회사 관리자 · 대조 ──
    const w6 = await mk(U6)
    await w6.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const bad6 = await call(w6, 'worker', 'skipSickToday', [apps[6], '기타', '', false])
    ok("근무자: 이상한 사유는 막힘 '까닭을 골라 주세요.'", bad6.text.includes('까닭을 골라 주세요.') && (await appOf(6)).available_dates === null)
    await w6.context().close()
    const badA = await call(ad, 'admin', 'sickDayByAdmin', [apps[6], T], { reason: '사정' })
    ok("관리자: 이상한 사유는 막힘 '까닭을 골라 주세요'", badA.redirect.includes('까닭을 골라 주세요') && (await appOf(6)).available_dates === null, badA.redirect.slice(-40))
    const oc = await mk(M)
    await oc.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const x6 = await call(oc, 'admin', 'sickDayByAdmin', [apps[6], T], { reason: '개인 사정으로' })
    const x7 = await call(oc, 'admin', 'sickLeaveByAdmin', [atts[7]], { reason: '개인 사정으로', ago: '0', sick_memo: '' })
    ok('다른 회사 관리자: 못 와요 · 먼저 귀가 둘 다 못 함 (기록·알림 없음)', (await appOf(6)).available_dates === null && (await logs(U6)).length === 0 && (await attOf(7)).clock_out === null && (await msgs(U7)).length === 0 && (await msgs(U6)).length === 0, `${x6.status} ${x7.status}`)
    await oc.context().close()
    const c7 = await call(ad, 'admin', 'sickLeaveByAdmin', [atts[7]], { reason: '개인 사정으로', ago: '0', sick_memo: '' })
    const a7 = await attOf(7)
    ok('대조: 우리 회사 관리자는 됨', !!a7.clock_out && a7.note === '개인 사정으로 먼저 귀가 · 관리자 기록', `${a7.note} ${c7.redirect.slice(-40)}`)
    await ad.context().close()

    // ── 7. 근무자 직접 보낸 결과 글 (몸조리 없음) ──
    const w8 = await mk(U8)
    await w8.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const r8 = await call(w8, 'worker', 'leaveSick', [atts[8], '개인 사정으로', ''])
    ok("먼저 가요 결과: '…에 근무를 끝내고 담당자에게 알렸어요.' · 몸조리 없음", r8.text.includes('근무를 끝내고 담당자에게 알렸어요.') && !r8.text.includes(CARE) && (await attOf(8)).note === '개인 사정으로 먼저 귀가 · 본인', r8.text.slice(-120))
    const r8b = await call(w8, 'worker', 'leaveSick', [atts[8], '아파서', ''])
    ok('대조: 이미 끝난 기록은 다시 못 함', !r8b.text.includes('근무를 끝내고 담당자에게 알렸어요.'))
    await w8.context().close()
    const w9 = await mk(U9)
    await w9.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const r9 = await call(w9, 'worker', 'skipSickToday', [apps[9], '개인 사정으로', '', false])
    ok("오늘 못 가요 결과: '근무를 뺐어요. 담당자에게 알렸어요.' · 몸조리 없음", r9.text.includes('근무를 뺐어요. 담당자에게 알렸어요.') && !r9.text.includes(CARE) && JSON.stringify((await appOf(9)).available_dates) === JSON.stringify([Y, N]), r9.text.slice(-120))
    await w9.context().close()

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
