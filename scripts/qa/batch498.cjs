// 묶음 498 (정기 개선 2026-12-06 14:35 KST)
// 기능 · 근무자 문의: 빠른 질문 중 공고에 답이 적힌 것('쉬는 시간이 언제인가요?' · '현장 담당자를 못 찾겠어요.' · '급여 지급일이 언제인가요?' ·
//   '식사가 제공되나요?' · '주차할 수 있나요?' · '집결 장소가 어디인가요?')을 누르면 입력칸 위에 '공고에 적힌 ○○'을 먼저 보여 줌
//   '알았어요 · 안 보내기' = 넣은 질문만 빼고 닫음 (아무것도 안 보내짐) · 칩을 다시 눌러 빼거나 보내면 닫힘 · 그래도 보내면 그대로 보내짐
//   정산 예정일은 담당자가 알린 날이 있으면 그 날 (없으면 공고 지급일로 짐작)
// 인터랙션: 0.2초 아래로 나타남 · 0.15초 흐려지며 닫힘 · 움직임 줄이기면 바로 · 360px 안에
// 자료 분리 점검 24:
//   다른 회사(C2)의 내 확정 근무 · 다른 회사 문의함에 온 '정산 예정일' 안내 · 확정 안 된 지원(C3)은 이 회사 답에 안 섞임
//   대조: C2 문의함에서는 C2 공고의 답 · 공고를 열고 문의하면 그 공고(공고 화면에 보이는 칸)의 답
// node scripts/qa/batch498.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x4980000 + n).toString(16).padStart(12, '0')}`
// C2: W가 확정된 다른 회사 · C3: 지원만 해 둔 회사
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const [JB, JC] = [1, 2].map((n) => id('cccccccc', n))
const [PB, PC] = [1, 2].map((n) => id('11111111', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
// 공고 지급일 '익월 10일' → 다음 달 10일
const [ty, tm] = today.split('-').map(Number)
const nextTen = `${tm === 12 ? 1 : tm + 1}/10`
const later = addDays(today, 3)

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const msgs0 = await rest(`messages?thread_user_id=eq.${W}`)
  for (const [co, name, code] of [[C2, '둘째498', 'ZZZZ4981'], [C3, '셋째498', 'ZZZZ4982']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const jobs = [
    // C2: 확정된 내 근무 (3일 뒤) · 쉬는 시간·현장 담당·지급일이 C1과 다름
    [JB, PB, C2, '둘째498', '둘째회사 행사498', 'approved', { conditions: [{ label: '휴게', value: '15:00~15:30 간식' }], manager_name: '둘째담당', manager_phone: '01049800002', pay_day: '행사 종료 후 7일 이내', meeting_point: '둘째 정문 앞' }],
    // C3: 지원만 (확정 전) · 식사·주차 조건
    [JC, PC, C3, '셋째498', '셋째회사 행사498', 'applied', { conditions: [{ label: '식사', value: '셋째 김밥 제공' }, { label: '주차', value: '셋째 주차장 무료' }], manager_name: '셋째담당', manager_phone: '01049800003', pay_day: '당월 25일', meeting_point: '셋째 후문' }],
  ]
  for (const [jid, aid, co, cname, title, status, extra] of jobs) {
    await rest('jobs', 'POST', { ...jb, ...extra, id: jid, company_id: co, company: { company_name: cname }, title, status: 'open', start_date: later, end_date: later, start_time: '10:00:00', end_time: '14:00:00', required_docs: [], applications: [], attendance: [], created_at: at })
    const [full] = await rest(`jobs?id=eq.${jid}`)
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: W, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: W, name: '근무자', phone: '01033334444' } })
  }
  // 다른 회사(C2) 담당자가 알린 '정산 예정일' (C2 공고) → C1 문의함 답에 쓰이면 안 됨 · C2 문의함에서는 그 날
  //   (메시지의 회사는 공고의 회사로 정해짐 — 실제 DB 트리거와 같음 · C1 공고를 C2 문의함에 붙일 수는 없음)
  await rest('messages', 'POST', { id: 49801, thread_user_id: W, sender_id: 'aaaaaaaa-0000-4000-8000-000000000001', from_admin: true, company_id: C2, job_id: JB, body: '💰 정산 예정일 안내\n정산 예정일: 12/31(목)', read_at: null, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(W), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e)))
    return p
  }
  const chip = (p, q) => p.locator('[data-quick-replies] button, [data-quick-lead]').filter({ hasText: q }).first()
  const card = (p) => p.locator('[data-quick-answer]')
  const box = (p) => p.locator('textarea[name=body]')
  const go = async (p, path) => {
    await p.goto(D + path, { waitUntil: 'networkidle' })
    await p.waitForTimeout(300)
  }

  try {
    // ── C1 문의함 (오늘 근무 중) ──
    const p = await mk()
    await go(p, `/me/chat?co=${C1}`)
    ok('C1: 빠른 질문 칩이 보임', (await chip(p, '쉬는 시간이 언제인가요?').count()) === 1)
    ok('C1: 처음엔 답 카드 없음', (await card(p).count()) === 0)
    // 답이 적힌 질문 칩에만 작은 점 (답 없는 질문은 점 없음)
    const dot = (q) => chip(p, q).locator('[data-quick-has-answer]')
    ok('점: 답이 있는 질문(쉬는 시간·현장 담당)에 점', (await dot('쉬는 시간이 언제인가요?').count()) === 1 && (await dot('현장 담당자를 못 찾겠어요.').count()) === 1)
    ok('점: 답이 없는 질문(근무 종료 버튼)엔 점 없음', (await dot('근무 종료 버튼이 안 눌려요.').count()) === 0)
    ok('점: 칩 글자는 그대로', one(await chip(p, '쉬는 시간이 언제인가요?').innerText()) === '쉬는 시간이 언제인가요?')
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/498-quick-dots.png` })

    await chip(p, '쉬는 시간이 언제인가요?').click()
    await card(p).waitFor({ timeout: 3000 }).catch(() => {})
    ok('점: 넣은 질문은 점 대신 ✓', (await dot('쉬는 시간이 언제인가요?').count()) === 0 && /✓/.test(await chip(p, '쉬는 시간이 언제인가요?').innerText()))
    ok('쉬는 시간: 입력칸에 질문이 들어감', (await box(p).inputValue()) === '쉬는 시간이 언제인가요?')
    ok('쉬는 시간: 카드가 뜸', (await card(p).getAttribute('data-quick-answer')) === '쉬는 시간')
    ok('쉬는 시간: C1 공고에 적힌 그대로', one(await p.locator('[data-quick-answer-text]').innerText()) === '12:00~13:00 점심', one(await card(p).innerText()))
    ok('쉬는 시간: 어느 근무인지 (오늘 날짜)', one(await card(p).innerText()).includes(`${md(today)}(`) && one(await card(p).innerText()).includes('근무'))
    ok('쉬는 시간: 다른 회사(C2) 휴게는 안 섞임', !(await card(p).innerText()).includes('15:00'))
    const anim = await card(p).evaluate((el) => { const cs = getComputedStyle(el); return { name: cs.animationName, dur: cs.animationDuration } })
    ok('나타남: slide-down 0.2초', anim.name === 'slide-down' && anim.dur === '0.2s', JSON.stringify(anim))
    const fit = await card(p).evaluate((el) => { const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth })
    ok('카드가 360px 안에 · 옆으로 안 밀림', fit && (await noSide(p)))
    if (SHOTS) {
      await p.waitForTimeout(300)
      await p.screenshot({ path: `${SHOTS}/498-quick-answer.png` })
    }

    const before = (await rest(`messages?thread_user_id=eq.${W}`)).length
    await p.locator('[data-quick-answer-ok]').click()
    await p.waitForTimeout(80)
    const leaving = await card(p).evaluate((el) => getComputedStyle(el).opacity).catch(() => 'gone')
    ok('알았어요: 0.15초 흐려지며 닫힘', leaving === 'gone' || Number(leaving) < 1, String(leaving))
    await p.waitForTimeout(300)
    ok('알았어요: 카드 닫힘', (await card(p).count()) === 0)
    ok('알았어요: 넣은 질문이 빠짐', (await box(p).inputValue()) === '')
    await p.waitForTimeout(600)
    ok('알았어요: 아무것도 안 보내짐', (await rest(`messages?thread_user_id=eq.${W}`)).length === before)

    // 쓰던 글 + 질문 → 알았어요 = 질문만 빠짐
    await box(p).fill('안녕하세요')
    await chip(p, '쉬는 시간이 언제인가요?').click()
    await card(p).waitFor({ timeout: 3000 }).catch(() => {})
    ok('쓰던 글 뒤에 질문', (await box(p).inputValue()) === '안녕하세요 쉬는 시간이 언제인가요?')
    await p.locator('[data-quick-answer-ok]').click()
    await p.waitForTimeout(400)
    ok('알았어요: 쓰던 글은 그대로', (await box(p).inputValue()) === '안녕하세요')
    await box(p).fill('')
    await box(p).dispatchEvent('input')

    // 현장 담당: 이름 · 전화
    await chip(p, '현장 담당자를 못 찾겠어요.').click()
    await card(p).waitFor({ timeout: 3000 }).catch(() => {})
    ok('현장 담당: 카드', (await card(p).getAttribute('data-quick-answer').catch(() => null)) === '현장 담당')
    ok('현장 담당: C1 공고의 담당 이름', one(await p.locator('[data-quick-answer-text]').innerText()) === '담당')
    const call = p.locator('[data-quick-answer-call]')
    ok('현장 담당: 전화 버튼 (C1 공고 번호)', (await call.getAttribute('href')) === 'tel:01055556666' && one(await p.locator('[data-quick-answer-phone]').innerText()) === '010-5555-6666')
    const row = await p.locator('[data-quick-answer-ok]').evaluate((el) => { const a = el.getBoundingClientRect(), c = document.querySelector('[data-quick-answer-call]').getBoundingClientRect(); return Math.abs(a.top - c.top) < 4 && a.right <= innerWidth })
    ok('현장 담당: 전화·알았어요가 한 줄 (360px)', row)
    ok('현장 담당: 다른 회사 담당 번호 없음', !(await card(p).innerText()).includes('4980'))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/498-quick-call.png` })
    // 칩을 다시 눌러 빼면 닫힘
    await chip(p, '현장 담당자를 못 찾겠어요.').click()
    await p.waitForTimeout(250)
    ok('칩을 다시 누르면: 질문 빠지고 카드 닫힘', (await card(p).count()) === 0 && (await box(p).inputValue()) === '')

    // 답이 없는 질문은 카드 없음
    await chip(p, '근무 종료 버튼이 안 눌려요.').click()
    await p.waitForTimeout(300)
    ok('공고에 답이 없는 질문: 카드 없음', (await card(p).count()) === 0)
    await chip(p, '근무 종료 버튼이 안 눌려요.').click()
    await p.waitForTimeout(200)

    // 정산 예정일: 공고 지급일 '익월 10일' (다른 회사 문의함의 12/31 안내는 안 씀) → 그래도 보내면 보내짐
    await chip(p, '급여 지급일이 언제인가요?').click()
    await card(p).waitFor({ timeout: 3000 }).catch(() => {})
    const payTxt = one(await p.locator('[data-quick-answer-text]').innerText().catch(() => ''))
    ok('정산 예정일: 공고 지급일(익월 10일)로', payTxt.startsWith(nextTen), payTxt)
    ok('정산 예정일: 다른 회사 문의함 안내(12/31)는 안 섞임', !payTxt.includes('12/31'))
    await p.locator('button[aria-label="보내기"]').click()
    await p.waitForTimeout(1500)
    const sent = (await rest(`messages?thread_user_id=eq.${W}`)).filter((m) => m.body === '급여 지급일이 언제인가요?')
    ok('그래도 보내면: 그대로 보내짐 (C1 문의함)', sent.length === 1 && sent[0].company_id === C1, JSON.stringify(sent.map((m) => m.company_id)))
    ok('보낸 뒤: 카드 닫힘 · 입력칸 비움', (await card(p).count()) === 0 && (await box(p).inputValue()) === '')

    // 이 회사(C1) 담당자가 알린 정산 예정일이 있으면 그 날
    await rest('messages', 'POST', { id: 49802, thread_user_id: W, sender_id: 'aaaaaaaa-0000-4000-8000-000000000001', from_admin: true, company_id: C1, job_id: J, body: '💰 정산 예정일 안내\n정산 예정일: 12/20(일)', read_at: null, created_at: new Date().toISOString() })
    await go(p, `/me/chat?co=${C1}`)
    await chip(p, '급여 지급일이 언제인가요?').click()
    await card(p).waitFor({ timeout: 3000 }).catch(() => {})
    ok('정산 예정일: 이 회사 담당자가 알린 날(12/20)', one(await p.locator('[data-quick-answer-text]').innerText().catch(() => '')) === '12/20(일)')

    // ── 자료 분리 대조: C2 문의함에서는 C2 공고의 답 ──
    await go(p, `/me/chat?co=${C2}`)
    const brk2 = chip(p, '쉬는 시간이 언제인가요?')
    if (await brk2.count()) {
      await brk2.click()
      await card(p).waitFor({ timeout: 3000 }).catch(() => {})
      ok('대조 C2: 쉬는 시간은 C2 공고 것', one(await p.locator('[data-quick-answer-text]').innerText().catch(() => '')) === '15:00~15:30 간식')
      await brk2.click()
      await p.waitForTimeout(200)
    }
    await chip(p, '집결 장소가 어디인가요?').click()
    await card(p).waitFor({ timeout: 3000 }).catch(() => {})
    ok('대조 C2: 집결 장소는 C2 공고 것 · 그 근무 날짜', one(await p.locator('[data-quick-answer-text]').innerText().catch(() => '')) === '둘째 정문 앞' && one(await card(p).innerText()).includes(`${md(later)}(`))
    await chip(p, '집결 장소가 어디인가요?').click()
    await p.waitForTimeout(200)
    await chip(p, '급여 지급일이 언제인가요?').click()
    await card(p).waitFor({ timeout: 3000 }).catch(() => {})
    const pay2 = one(await p.locator('[data-quick-answer-text]').innerText().catch(() => ''))
    ok('대조 C2: 정산 예정일은 C2 담당자가 알린 날(12/31)', pay2 === '12/31(목)', pay2)
    // ✏️ 정기 개선 2026-12-16 22:35: 12/17에 돌리면 C2 근무 날짜(오늘+3일)가 마침 12/20이라 카드에 '12/20('이 맞게 보임 → 그날만 날짜 비교 건너뜀 (정산 예정일은 위 '12/31(목)'에서 이미 확인) — 예전: 늘 !includes('12/20')
    ok('C2: C1 공고 답(12/20·담당 번호)은 안 섞임', !(await card(p).innerText()).includes('5555') && (md(later) === '12/20' || !(await card(p).innerText()).includes('12/20')))

    // ── C3: 지원만 해 둔 회사 (확정 전) → 문의함 답 없음 ──
    await go(p, `/me/chat?co=${C3}`)
    const meal3 = chip(p, '식사가 제공되나요?')
    ok('C3(확정 전): 빠른 질문은 있음', (await meal3.count()) === 1)
    await meal3.click()
    await p.waitForTimeout(400)
    ok('C3(확정 전): 확정 안 된 공고 답은 안 띄움', (await card(p).count()) === 0)
    await meal3.click()

    // ── 공고를 열고 문의 (job=JC): 공고 화면에 보이는 칸의 답 (날짜 표시 없음) ──
    await go(p, `/me/chat?job=${JC}`)
    await chip(p, '식사가 제공되나요?').click()
    await card(p).waitFor({ timeout: 3000 }).catch(() => {})
    ok('공고 문의: 그 공고의 식사', one(await p.locator('[data-quick-answer-text]').innerText().catch(() => '')) === '셋째 김밥 제공')
    ok('공고 문의: 날짜 표시 없음 (위에 공고가 보이므로)', !/근무/.test(one(await card(p).locator('p').first().innerText())))
    await chip(p, '식사가 제공되나요?').click()
    await p.waitForTimeout(200)
    await chip(p, '주차할 수 있나요?').click()
    await card(p).waitFor({ timeout: 3000 }).catch(() => {})
    ok('공고 문의: 그 공고의 주차', (await card(p).getAttribute('data-quick-answer').catch(() => null)) === '주차' && one(await p.locator('[data-quick-answer-text]').innerText()) === '셋째 주차장 무료')
    ok('공고 문의: 옆으로 안 밀림', await noSide(p))

    // ── 공고에서 '지급일'을 숨긴 공고 (jobs.hidden_fields): 공고 화면처럼 빠른 답에도 안 보임 ──
    //   (지급일 빠른 질문이 나오는 길: 명세서 '종료 기록 없음 · 담당자에게 알리기' + 공고)
    const payQ = '급여 지급일이 언제인가요?'
    await go(p, `/me/chat?job=${JC}&ask=noend`)
    await chip(p, payQ).click()
    await card(p).waitFor({ timeout: 3000 }).catch(() => {})
    ok('공고 문의: 지급일을 보이는 공고면 정산 예정일 답', (await card(p).getAttribute('data-quick-answer').catch(() => null)) === '정산 예정일')
    await rest(`jobs?id=eq.${JC}`, 'PATCH', { hidden_fields: ['pay_day'] })
    await go(p, `/me/chat?job=${JC}&ask=noend`)
    ok('공고 문의(지급일 숨김): 빠른 질문은 그대로', (await chip(p, payQ).count()) === 1)
    await chip(p, payQ).click()
    await p.waitForTimeout(400)
    ok('공고 문의(지급일 숨김): 정산 예정일 답 안 띄움', (await card(p).count()) === 0)
    await rest(`jobs?id=eq.${JC}`, 'PATCH', { hidden_fields: [] })
    await p.context().close()

    // ── 움직임 줄이기: 바로 나타나고 바로 닫힘 ──
    const r = await mk({ reduce: true })
    await go(r, `/me/chat?co=${C1}`)
    await chip(r, '쉬는 시간이 언제인가요?').click()
    await card(r).waitFor({ timeout: 3000 }).catch(() => {})
    const ra = await card(r).evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
    ok('움직임 줄이기: 나타날 때 움직임 없음', ra === 'none', ra)
    await r.locator('[data-quick-answer-ok]').click()
    await r.waitForTimeout(30)
    ok('움직임 줄이기: 알았어요 누르면 바로 닫힘', (await card(r).count()) === 0 && (await box(r).inputValue()) === '')
    await r.context().close()
  } finally {
    await b.close()
    // 정리: 만든 공고·지원·회사·메시지 (원래 메시지는 그대로)
    for (const jid of [JB, JC]) await rest(`jobs?id=eq.${jid}`, 'DELETE')
    for (const aid of [PB, PC]) await rest(`applications?id=eq.${aid}`, 'DELETE')
    for (const co of [C2, C3]) await rest(`companies?id=eq.${co}`, 'DELETE')
    const keep = new Set((msgs0 ?? []).map((m) => String(m.id)))
    for (const m of (await rest(`messages?thread_user_id=eq.${W}`)) ?? []) if (!keep.has(String(m.id))) await rest(`messages?id=eq.${m.id}`, 'DELETE')
  }
  ok('페이지 오류 없음', errs.length === 0, errs.slice(0, 2).join(' | '))
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
