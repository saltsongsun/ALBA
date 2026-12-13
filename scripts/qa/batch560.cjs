// ✏️ 새 파일 · 묶음 560 (정기 개선 2026-12-13 21:35)
// 오늘 근무 하나를 아파서·다쳐서·사정으로 알린 뒤 — 아직 시작 안 한 오늘 다른 근무(다른 회사 포함)도 쉽게 알리기
// ① 근무자 W1: 하루짜리 A(우리 회사)를 '오늘 못 가요 · 아파요'로 뺌 → A는 취소돼 목록에서 사라짐
//    · 맨 위 '✓ 🤒 아파서 오늘 근무를 뺐어요' 카드 (회사 짧은 이름 · 제목 · '담당자에게 알렸어요 · 이 근무는 취소됐어요' · 몸조리)
//    · 다른 회사 B: '오늘 못 가요' 칸이 펼쳐져 있고 '🤒 아파요'가 골라져 있음 + '테스트에 🤒 아파서 못 간다고 알렸어요'
//    · 같은 회사 C: '다른 근무에 …' (회사 이름 없음) · 까닭은 바꿀 수 있음 · 보내기는 버튼을 눌러야 (자동으로 안 감)
//    · B도 보내면 B는 둘째 회사로만 알림 · 카드에 2건 (최근 것 먼저)
// ② W2: 담당자가 '다쳐서 먼저 귀가'로 끝낸 근무 D → 다른 회사 E 칸 '테스트에서 🩹 다쳐서 먼저 귀가했어요' · 다쳐서 골라 둠 · 뺀 근무 카드 없음
// ③ W3: 담당자가 여러 날 근무 F의 오늘을 '아파서 쉬는 날'로 기록 → G 칸 '테스트 담당자가 🤒 아파서 쉬는 날로 기록했어요' · 뺀 근무 카드 없음
// ④ W4: 다른 회사 이름으로 남은 기록 · 어제 기록 · 남의 기록은 무시 → 칸 접힘 · 까닭 안 고름 · 카드 없음
// ⑤ 움직임 줄이기면 카드·줄 움직임 없음 · 360px 옆으로 안 밀림 · 화면 오류 없음
// node scripts/qa/batch560.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5600000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), M = id('aaaaaaaa', 1)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kMin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }

;(async () => {
  // 오늘 근무가 00:10~23:55라 자정 근처는 피함
  while (kMin() < 20 || kMin() > 23 * 60 + 40) await new Promise((r) => setTimeout(r, 30000))
  const Y = kday(-1), T = kday(0), N = kday(1)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const made = { jobs: [], users: [], apps: [], atts: [], logs: [], msgsOf: [] }

  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째560', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표560', phone: '01056000099', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })

  const job = async (n, co, title, from = T, to = T) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: co === C1 ? '주식회사 테스트' : '주식회사 둘째560' }, title, status: 'open', start_date: from, end_date: to, start_time: '00:10:00', end_time: '23:55:00', pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
    made.jobs.push(jid)
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const person = async (n, name) => {
    const uid = id('bbbbbbbb', n)
    await rest('users', 'POST', { ...ub, id: uid, name, phone: `010560000${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
    made.users.push(uid)
    return uid
  }
  const apply = async (n, uid, jobRow, dates = null) => {
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jobRow.id, user_id: uid, company_id: jobRow.company_id, status: 'approved', available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: jobRow, user: { id: uid, name: 'x', phone: '010', photo_at: null, member_type: 'worker' } })
    made.apps.push(aid)
    return aid
  }
  const log = async (n, actor, target, co, detail, created = ago(5)) => {
    const lid = 5600000 + n
    await rest('audit_logs', 'POST', { id: lid, actor_id: actor, action: 'attendance.sickday', target_user_id: target, detail, ip: null, company_id: co, created_at: created })
    made.logs.push(lid)
  }

  // W1: A(우리 회사 · 하루) · B(둘째 회사 · 하루) · C(우리 회사 · 하루)
  const W1 = await person(1, '아픈하나')
  const JA = await job(1, C1, '오전 행사A560'), JB = await job(2, C2, '오후 행사B560'), JC = await job(3, C1, '저녁 행사C560')
  const A1 = await apply(1, W1, JA), B1 = await apply(2, W1, JB), C1a = await apply(3, W1, JC)
  // W2: D(우리 회사 · 담당자가 다쳐서 먼저 귀가로 끝냄) · E(둘째 회사)
  const W2 = await person(2, '다친둘')
  const JD = await job(4, C1, '낮 행사D560'), JE = await job(5, C2, '밤 행사E560')
  await apply(4, W2, JD)
  await apply(5, W2, JE)
  const attD = id('dddddddd', 4)
  await rest('attendance', 'POST', { id: attD, job_id: JD.id, user_id: W2, company_id: C1, work_date: T, clock_in: ago(15), clock_out: ago(3), adj_in: null, adj_out: null, source: 'app', note: '다쳐서 먼저 귀가 · 관리자 기록', confirmed: false, paid: false, job: JD })
  made.atts.push(attD)
  // W3: F(우리 회사 · 어제~내일 · 담당자가 오늘을 아파서 쉬는 날로) · G(둘째 회사)
  const W3 = await person(3, '쉬는셋')
  const JF = await job(6, C1, '사흘 행사F560', Y, N), JG = await job(7, C2, '하루 행사G560')
  await apply(6, W3, JF, [Y, N])
  await apply(7, W3, JG)
  await log(1, A, W3, C1, `${JF.id} ${T} 아파서`)
  // W4: H(우리 회사) — 무시해야 할 기록만: 다른 회사 이름으로 남은 기록 · 어제 기록 · (남의 기록은 W1 것)
  const W4 = await person(4, '무관넷')
  const JH = await job(8, C1, '평소 행사H560'), JX = await job(9, C1, '지난 행사X560', Y, Y)
  await apply(8, W4, JH)
  await apply(9, W4, JX)
  await log(2, A, W4, C2, `${JX.id} ${T} 아파서`) // 공고는 우리 회사인데 기록은 둘째 회사 → 무시
  await log(3, W4, W4, C1, `${JX.id} ${Y} 다쳐서`, new Date(Date.now() - 864e5).toISOString()) // 어제 → 무시

  const appOf = async (aid) => ((await rest(`applications?id=eq.${aid}`)) ?? [])[0]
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
  // 오늘 근무 카드 (공고 제목으로 찾음) 안의 '오늘 못 가요' 칸
  const dayOf = (p, title) => p.locator('[data-today-card]').filter({ hasText: title }).locator('[data-sick-day]')
  const isOpen = (l) => l.evaluate((e) => e.open).catch(() => null)

  try {
    // ── 1. W1: 알리기 전 ──
    const w1 = await mk(W1)
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const dA = dayOf(w1, JA.title), dB = dayOf(w1, JB.title), dC = dayOf(w1, JC.title)
    ok('알리기 전: 세 근무 모두 칸이 접혀 있고 까닭 안 고름 · 뺀 근무 카드 없음', (await isOpen(dA)) === false && (await isOpen(dB)) === false && (await isOpen(dC)) === false && (await w1.locator('[data-sick-day-hint]').count()) === 0 && (await w1.locator('[data-sick-gone]').count()) === 0)
    // A를 '아파요'로 뺌 (하루짜리 → 취소)
    await dA.locator('summary').click()
    await w1.waitForTimeout(400)
    await dA.locator('[data-sick-day-reason="아파서"]').click()
    await dA.locator('input[aria-label="상황 (선택)"]').fill('열이 나요')
    await dA.locator('[data-sick-day-go]').click()
    await w1.waitForTimeout(1500)
    await w1.waitForLoadState('networkidle').catch(() => {})
    ok('A는 취소됨 (하루짜리 · 남는 날 없음)', (await appOf(A1)).status === 'cancelled')
    ok('B·C는 그대로 확정 (자동으로 안 보냄)', (await appOf(B1)).status === 'approved' && (await appOf(C1a)).status === 'approved')

    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const gone = w1.locator('[data-sick-gone]')
    ok("맨 위 '✓ 🤒 아파서 오늘 근무를 뺐어요' 카드", (await gone.count()) === 1 && one(await gone.locator('p').first().textContent()).endsWith('🤒 아파서 오늘 근무를 뺐어요'), one(await gone.locator('p').first().textContent().catch(() => '')))
    ok("카드 줄: '테스트 · 오전 행사A560' (회사 짧은 이름 · 제목)", one(await gone.locator(`[data-sick-gone-job="${JA.id}"]`).textContent().catch(() => '')) === `테스트 · ${JA.title}`, one(await gone.locator('li').first().textContent().catch(() => '')))
    ok("'담당자에게 알렸어요 · 이 근무는 취소됐어요. 몸조리 잘 하세요. 결근으로 남지 않아요.'", one(await gone.locator('p').last().textContent()) === '담당자에게 알렸어요 · 이 근무는 취소됐어요. 몸조리 잘 하세요. 결근으로 남지 않아요.', one(await gone.locator('p').last().textContent().catch(() => '')))
    ok('카드는 오늘의 근무 제목 바로 아래 (A 카드는 사라짐)', (await w1.locator('#today-work [data-sick-gone]').count()) === 1 && (await w1.locator('[data-today-card]').filter({ hasText: JA.title }).count()) === 0)
    const goneAnim = await gone.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration, getComputedStyle(e.querySelector('[aria-hidden]')).animationName])
    ok('카드 0.25초 올라옴 + ✓ 톡', goneAnim[0] !== 'none' && goneAnim[1] === '0.25s' && goneAnim[2] !== 'none', goneAnim.join(' '))

    const hb = w1.locator('[data-today-card]').filter({ hasText: JB.title }).locator('[data-sick-day]')
    ok("다른 회사 B: 칸이 펼쳐져 있음 · data-sick-day-hint='아파서'", (await isOpen(hb)) === true && (await hb.getAttribute('data-sick-day-hint')) === '아파서')
    ok("B 줄: '테스트에 🤒 아파서 못 간다고 알렸어요' + 안내", one(await hb.locator('[data-sick-day-note]').textContent()) === '테스트에 🤒 아파서 못 간다고 알렸어요이 근무도 못 가면 아래 버튼을 눌러 주세요. 까닭은 같게 골라 뒀어요.' && one(await hb.locator('[data-sick-day-where]').textContent()) === '테스트', one(await hb.locator('[data-sick-day-note]').textContent().catch(() => '')))
    ok("B: '🤒 아파요'가 골라져 있고 버튼 '오늘 근무 빼고 담당자에게 알리기' (누를 수 있음)", (await hb.locator('[data-sick-day-reason="아파서"]').getAttribute('aria-checked')) === 'true' && one(await hb.locator('[data-sick-day-go]').textContent()) === '오늘 근무 빼고 담당자에게 알리기' && !(await hb.locator('[data-sick-day-go]').isDisabled()))
    const noteAnim = await hb.locator('[data-sick-day-note]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('B 줄 0.25초 올라옴', noteAnim[0] !== 'none' && noteAnim[1] === '0.25s', noteAnim.join(' '))
    const hc = w1.locator('[data-today-card]').filter({ hasText: JC.title }).locator('[data-sick-day]')
    ok("같은 회사 C: '다른 근무에 🤒 아파서 못 간다고 알렸어요' (회사 이름 없음)", (await isOpen(hc)) === true && one(await hc.locator('[data-sick-day-note] span').first().textContent()) === '다른 근무에 🤒 아파서 못 간다고 알렸어요' && (await hc.locator('[data-sick-day-where]').count()) === 0, one(await hc.locator('[data-sick-day-note]').textContent().catch(() => '')))
    // 까닭은 바꿀 수 있음
    await hc.locator('[data-sick-day-reason="개인 사정으로"]').click()
    await w1.waitForTimeout(200)
    ok('C: 까닭을 바꿀 수 있음 (개인 사정 고르면 아파요 풀림)', (await hc.locator('[data-sick-day-reason="개인 사정으로"]').getAttribute('aria-checked')) === 'true' && (await hc.locator('[data-sick-day-reason="아파서"]').getAttribute('aria-checked')) === 'false')
    ok('360px: 옆으로 밀리지 않음', await noSide(w1))
    if (SHOTS) {
      await w1.locator('#today-work').evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 90))
      await w1.waitForTimeout(400)
      await w1.screenshot({ path: `${SHOTS}/560-today-gone.png` })
      await hb.scrollIntoViewIfNeeded()
      await w1.waitForTimeout(300)
      await hb.screenshot({ path: `${SHOTS}/560-hint-open.png` })
    }
    // B도 보냄 → 둘째 회사로만 알림 · 카드 2건 (최근 것 먼저)
    const before = (await msgs(W1)).length
    await hb.locator('[data-sick-day-go]').click()
    await w1.waitForTimeout(1500)
    await w1.waitForLoadState('networkidle').catch(() => {})
    const mB = (await msgs(W1)).slice(before).filter((x) => x.body.startsWith('🤒 오늘 못 가요'))
    ok('B 알림은 둘째 회사로만 1건', (await appOf(B1)).status === 'cancelled' && mB.length === 1 && mB[0].company_id === C2 && mB[0].job_id === JB.id, JSON.stringify(mB.map((x) => [x.company_id, x.job_id])))
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const rows = await w1.locator('[data-sick-gone] li').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()))
    ok("카드 2건 · 최근 것 먼저 ('둘째560 · 오후 행사B560', '테스트 · 오전 행사A560')", JSON.stringify(rows) === JSON.stringify([`둘째560 · ${JB.title}`, `테스트 · ${JA.title}`]), JSON.stringify(rows))
    ok("C 칸은 이제 '둘째560에 …' (가장 최근 알림 기준)", one(await dayOf(w1, JC.title).locator('[data-sick-day-note] span').first().textContent().catch(() => '')) === '둘째560에 🤒 아파서 못 간다고 알렸어요', one(await dayOf(w1, JC.title).locator('[data-sick-day-note]').textContent().catch(() => '')))
    await w1.context().close()

    // ── 2. W2: 담당자가 다쳐서 먼저 귀가로 끝낸 근무 → 다른 회사 E ──
    const w2 = await mk(W2)
    await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const hE = dayOf(w2, JE.title)
    ok("E 칸: 펼쳐짐 · '테스트에서 🩹 다쳐서 먼저 귀가했어요' · 다쳤어요 골라 둠", (await isOpen(hE)) === true && one(await hE.locator('[data-sick-day-note] span').first().textContent()) === '테스트에서 🩹 다쳐서 먼저 귀가했어요' && (await hE.locator('[data-sick-day-reason="다쳐서"]').getAttribute('aria-checked')) === 'true', one(await hE.locator('[data-sick-day-note]').textContent().catch(() => '')))
    ok('다쳐서 골라 두면 산재 안내도 보임', (await hE.locator('[data-sick-day-injury]').count()) === 1)
    ok('뺀 근무 카드 없음 (D는 취소된 게 아님)', (await w2.locator('[data-sick-gone]').count()) === 0)
    await w2.context().close()

    // ── 3. W3: 담당자가 F의 오늘을 아파서 쉬는 날로 기록 → G ──
    const w3 = await mk(W3)
    await w3.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const hG = dayOf(w3, JG.title)
    ok("G 칸: '테스트 담당자가 🤒 아파서 쉬는 날로 기록했어요'", (await isOpen(hG)) === true && one(await hG.locator('[data-sick-day-note] span').first().textContent()) === '테스트 담당자가 🤒 아파서 쉬는 날로 기록했어요', one(await hG.locator('[data-sick-day-note]').textContent().catch(() => '')))
    ok("F는 예전처럼 '🤒 오늘은 아파서 쉬는 날이에요' · 뺀 근무 카드 없음", (await w3.locator('[data-today-sick="아파서"]').count()) === 1 && (await w3.locator('[data-sick-gone]').count()) === 0)
    await w3.context().close()

    // ── 4. W4: 무시해야 할 기록만 ──
    const w4 = await mk(W4)
    await w4.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const hH = dayOf(w4, JH.title)
    ok('다른 회사 이름 기록 · 어제 기록 · 남의 기록은 무시: 칸 접힘 · 까닭 안 고름 · 카드 없음', (await hH.count()) === 1 && (await isOpen(hH)) === false && (await w4.locator('[data-sick-day-hint]').count()) === 0 && (await w4.locator('[data-sick-gone]').count()) === 0 && (await hH.locator('[aria-checked="true"]').count()) === 0)
    await w4.context().close()

    // ── 5. 움직임 줄이기 ──
    const w5 = await mk(W1, { reducedMotion: 'reduce' })
    await w5.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const rm = await w5.locator('[data-sick-gone]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e.querySelector('[aria-hidden]')).animationName]).catch(() => ['?', '?'])
    const rmNote = await dayOf(w5, JC.title).locator('[data-sick-day-note]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    ok('움직임 줄이기: 카드·✓·줄 움직임 없음', rm[0] === 'none' && rm[1] === 'none' && rmNote === 'none', `${rm.join(' ')} ${rmNote}`)
    await w5.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message.slice(0, 300))
  } finally {
    for (const x of made.logs) await rest(`audit_logs?id=eq.${x}`, 'DELETE')
    for (const x of made.atts) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of made.apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of made.jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const x of made.users) await rest(`users?id=eq.${x}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C2}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    await rest(`users?id=eq.${M}`, 'DELETE')
    await b.close()
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
