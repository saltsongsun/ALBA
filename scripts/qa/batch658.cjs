// ✏️ 새 파일 · 묶음 658 (정기 개선 2026-12-28 05:35 KST)
// ① 근무자 문의 대화방(그 회사 방): 담당자가 '💸 급여 지급'을 보낸 공고 → 입력칸 위 '💸 오늘 급여를 보냈대요 · 들어왔나요?' 카드
//    '✓ 받았어요' (지난 근무와 같은 ackPaid) · '아직 안 들어왔어요' (?ask=paywait) · 같은 회사에 더 있으면 '외 n건 ›' (지난 근무 ?co=)
//    → 누르면 다음 공고를 물어보고, 다 알리면 '받았다고 담당자에게 알렸어요' 한 줄 (10분)
// ② 관리자 정산 탭 요약 '💬 지급한 n명 중 m명이 받았대요' / '지급한 n명 모두 받았대요'
// ③ 회사 간 자료 분리: 다른 회사 방엔 그 회사 공고만 · 지급 전 공고 없음 · ?ask=paywait·전문가 계정엔 카드 없음 · 다른 회사 관리자는 요약 못 봄
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 번호·계좌 없음 · 끝나면 만든 자료 지움
// node scripts/qa/batch658.cjs <default 앱> <default 가짜> <shots>
//
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const J = 'cccccccc-0000-4000-8000-000000000003', W = 'bbbbbbbb-0000-4000-8000-000000000002', A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(0, 10)
const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (화면에 버튼이 없는 공고로 억지로 보내 보기)
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status }
    },
    { id: idOf(file, name), args },
  )


const N1 = 'bbbbbbbb-0000-4000-8000-000000065801' // 가658 (근무자)
const N2 = 'bbbbbbbb-0000-4000-8000-000000065802' // 나658 (같은 공고 다른 근무자 · 받았어요 안 누름)
const N3 = 'bbbbbbbb-0000-4000-8000-000000065803' // 전문658 (전문가 계정 · 카드 없음)
const M = 'aaaaaaaa-0000-4000-8000-000000065801' // 첫째658 대표
const M2 = 'aaaaaaaa-0000-4000-8000-000000065802' // 둘째658 대표 (다른 회사)
const CO = '99999999-0000-4000-8000-000000065801'
const CO2 = '99999999-0000-4000-8000-000000065802'
const J1 = 'cccccccc-0000-4000-8000-000000065801' // 정리658 (첫째658 · 지급 완료 · 2시간 전 알림)
const J5 = 'cccccccc-0000-4000-8000-000000065805' // 두번째658 (첫째658 · 지급 완료 · 3시간 전 알림)
const J2 = 'cccccccc-0000-4000-8000-000000065802' // 둘째회사658 (둘째658 · 지급 완료 · 어제쯤 알림)
const J3 = 'cccccccc-0000-4000-8000-000000065803' // 미지급658 (첫째658 · 아직 지급 전인데 알림 글만)
const aid = (n) => `11111111-0000-4000-8000-0000000658${String(n).padStart(2, '0')}`
const tid = (n) => `dddddddd-0000-4000-8000-0000000658${String(n).padStart(2, '0')}`
const made = { att: [], app: [], msg: [] }
const NAMES = { [N1]: '가658', [N2]: '나658', [N3]: '전문658' }
const PAID = '💸 급여 지급'
const ACK = '💸 급여 받음'

;(async () => {
  const now = Date.now()
  const madeAt = new Date(now - 9 * 864e5).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const att0 = ((await rest('attendance?limit=1')) ?? [])[0] ?? {}
  for (const u of [N1, N2, N3]) await rest('users', 'POST', { ...uw, id: u, name: NAMES[u], phone: null, is_super: false, attendance: [], ratings: [], careers: [], bank_name: null, bank_account_enc: null, account_holder: null, member_type: u === N3 ? 'expert' : 'worker' })
  await rest('users', 'POST', { ...ua, id: M, name: '대표658', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘대표658', phone: null, is_super: false })
  await rest('companies', 'POST', { ...c1, id: CO, company_name: '첫째658', verified: true, seal_image: null, business_no: null, contact_phone: null, join_code: 'ZZZZ6581', created_at: madeAt })
  await rest('companies', 'POST', { ...c1, id: CO2, company_name: '둘째658', verified: true, seal_image: null, business_no: null, contact_phone: null, join_code: 'ZZZZ6582', created_at: madeAt })
  await rest('company_members', 'POST', { company_id: CO, user_id: M, role: 'owner', created_at: madeAt })
  await rest('company_members', 'POST', { company_id: CO2, user_id: M2, role: 'owner', created_at: madeAt })
  const mkJob = (id, co, title, d) => ({ ...base, id, company_id: co, title, start_time: '10:00:00', end_time: '19:00:00', status: 'closed', audience: 'worker', event_name: null, conditions: [], day_times: null, pay_day: '행사 종료 후 1일', pay_type: 'hourly', hourly_wage: 10000, daily_wage: null, break_mode: 'none', break_minutes: 0, round_unit: 1, early_clamp: false, premium_enabled: false, allowance: 0, headcount: 5, start_date: d, end_date: d, created_at: madeAt, manager_phone: null })
  const job1 = mkJob(J1, CO, '정리658', day(-4))
  const job5 = mkJob(J5, CO, '두번째658', day(-6))
  const job2 = mkJob(J2, CO2, '둘째회사658', day(-5))
  const job3 = mkJob(J3, CO, '미지급658', day(-3))
  for (const jb of [job1, job5, job2, job3]) await rest('jobs', 'POST', { ...jb, applications: [{ status: 'approved' }] })
  let an = 0
  for (const [u, jb] of [[N1, job1], [N1, job5], [N1, job2], [N1, job3], [N2, job1], [N3, job1]]) {
    an++
    const user = wa.user && typeof wa.user === 'object' ? { ...wa.user, id: u, name: NAMES[u], phone: null, birth_date: null, bank_name: null, bank_account_enc: null, account_holder: null, careers: [] } : undefined
    await rest('applications', 'POST', { ...wa, id: aid(an), user_id: u, job_id: jb.id, company_id: jb.company_id, status: 'approved', held_at: null, available_dates: null, message: null, position: null, decided_at: madeAt, created_at: madeAt, job: jb, ...(user ? { user } : {}) })
    made.app.push(aid(an))
  }
  const at = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
  let tn = 0
  const mkAtt = async (user, jb, paid) => {
    tn++
    const d = jb.start_date
    const row = { ...att0, id: tid(tn), job_id: jb.id, user_id: user, company_id: jb.company_id, work_date: d, clock_in: at(d, '10:00'), clock_out: at(d, '19:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, source: 'app', note: null, confirmed: true, paid, paid_at: paid ? ago(130) : null }
    for (const k of ['sched_start', 'sched_end', 'ot_status', 'ot_by', 'ot_raise_minutes', 'status', 'sick', 'sick_reason']) if (k in row) row[k] = null
    if ('ot_minutes' in row) row.ot_minutes = 0
    if ('job' in row) row.job = jb
    if (row.user && typeof row.user === 'object') row.user = { ...row.user, id: user, name: NAMES[user], phone: null, bank_name: null, bank_account_enc: null, account_holder: null }
    await rest('attendance', 'POST', row)
    made.att.push(row.id)
  }
  await mkAtt(N1, job1, true)
  await mkAtt(N1, job5, true)
  await mkAtt(N1, job2, true)
  await mkAtt(N1, job3, false)
  await mkAtt(N2, job1, true)
  await mkAtt(N3, job1, true)
  const sent = { [J1]: ago(120), [J5]: ago(180), [J2]: ago(26 * 60), [J3]: ago(100) }
  const notice = async (id, u, co, jb, at) => {
    await rest('messages', 'POST', { id, thread_user_id: u, sender_id: co === CO ? M : M2, from_admin: true, company_id: co, job_id: jb.id, job: { id: jb.id, title: jb.title }, body: `${PAID}\n${jb.title} 급여 90,000원(세금 뗀 실지급액)을 등록한 계좌로 보냈어요. '근무 내역'에서 명세서를 볼 수 있어요.`, read_at: null, created_at: at, user: { id: u, name: NAMES[u], phone: null, photo_at: null, member_type: u === N3 ? 'expert' : 'worker' } })
    made.msg.push(id)
  }
  await notice(6580001, N1, CO, job1, sent[J1])
  await notice(6580002, N1, CO, job5, sent[J5])
  await notice(6580003, N1, CO2, job2, sent[J2])
  await notice(6580004, N1, CO, job3, sent[J3]) // 지급 전인데 알림 글만 → 카드에 안 나옴
  await notice(6580005, N2, CO, job1, sent[J1])
  await notice(6580006, N3, CO, job1, sent[J1])
  const whenOf = (iso) => (kst(iso) === day(0) ? '오늘' : kst(iso) === day(-1) ? '어제' : kst(iso).slice(5).split('-').map(Number).join('/'))
  const acksOf = async (u) => ((await rest(`messages?thread_user_id=eq.${u}&from_admin=eq.false`)) ?? []).filter((m) => (m.body ?? '').startsWith(ACK))

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, co, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(co ? [{ name: 'hw_company', value: co, url: D }] : [])])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    p.on('dialog', (dl) => dl.accept().catch(() => {}))
    return p
  }
  const askCard = (p) => p.locator('[data-chat-paid-ask]')

  try {
    // ── A. 첫째658 대화방: 가장 최근 알림 공고 하나 · '외 1건 ›'
    const w = await page(N1)
    const stale = await page(N1) // 같은 사람 다른 창 (먼저 열어 둔 화면에서 한 번 더 누르기)
    await w.goto(`${D}/me/chat?co=${CO}`, { waitUntil: 'networkidle' })
    await stale.goto(`${D}/me/chat?co=${CO}`, { waitUntil: 'networkidle' })
    await askCard(w).first().waitFor({ timeout: 15000 }).catch(() => {})
    const c1 = askCard(w)
    const t1 = one(await c1.locator('p').first().textContent().catch(() => ''))
    ok("첫째658 방: 카드 하나 · 가장 최근 지급 알림 공고(정리658)", (await c1.count()) === 1 && (await c1.getAttribute('data-chat-paid-ask')) === J1, String(await c1.getAttribute('data-chat-paid-ask').catch(() => '')))
    ok("제목 '💸 … 급여를 보냈대요 · 들어왔나요?'", t1 === `💸 ${whenOf(sent[J1])} 급여를 보냈대요 · 들어왔나요?`, t1)
    ok('공고 이름 한 줄', one(await c1.locator('[data-chat-paid-title]').textContent().catch(() => '')) === '정리658')
    const more = c1.locator('[data-chat-paid-more]')
    ok("같은 회사에 하나 더 → '외 1건 ›' → 지난 근무(이 회사만)", one(await more.textContent().catch(() => '')) === '외 1건 ›' && (await more.getAttribute('href')) === `/me/history?co=${CO}`, one(await more.textContent().catch(() => '')))
    const btn = c1.getByRole('button', { name: '✓ 받았어요' })
    const notyet = c1.locator('[data-chat-paid-notyet]')
    ok("버튼 두 개: '✓ 받았어요' · '아직 안 들어왔어요' → 그 공고 급여 문의", (await btn.count()) === 1 && one(await notyet.textContent().catch(() => '')) === '아직 안 들어왔어요' && (await notyet.getAttribute('href')) === `/me/chat?job=${J1}&ask=paywait`)
    const boxes = await Promise.all([btn, notyet].map((l) => l.boundingBox()))
    ok('두 버튼 같은 줄 · 높이 40px', boxes.every(Boolean) && Math.abs(boxes[0].y - boxes[1].y) < 2 && boxes.every((x) => Math.round(x.height) === 40), JSON.stringify(boxes.map((x) => x && [Math.round(x.y), Math.round(x.height), Math.round(x.width)])))
    ok('카드 떠오름 0.25초', /^rise 0\.25s/.test(await anim(c1)), await anim(c1))
    ok('지급 전 공고(미지급658)는 카드에 안 나옴', !(await c1.textContent()).includes('미지급658'))
    ok('360px 옆으로 안 밀림', await noSide(w))
    if (SHOTS) { await c1.evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {}); await w.waitForTimeout(350); await c1.screenshot({ path: `${SHOTS}/1-chat-ask.png` }).catch(() => {}) }

    // ── B. 다른 회사 방: 그 회사 공고만 · '외' 없음
    const w2 = await page(N1)
    await w2.goto(`${D}/me/chat?co=${CO2}`, { waitUntil: 'networkidle' })
    const c2 = askCard(w2)
    ok('둘째658 방: 둘째회사658만 · 외 n건 없음', (await c2.count()) === 1 && (await c2.getAttribute('data-chat-paid-ask')) === J2 && (await c2.locator('[data-chat-paid-more]').count()) === 0)
    ok("둘째658 방 제목 날짜 ('어제'/날짜)", one(await c2.locator('p').first().textContent().catch(() => '')) === `💸 ${whenOf(sent[J2])} 급여를 보냈대요 · 들어왔나요?`)

    // ── C. '아직 안 들어왔어요'로 온 화면(?ask=paywait)엔 다시 묻지 않음
    const w3 = await page(N1)
    await w3.goto(`${D}/me/chat?job=${J1}&ask=paywait`, { waitUntil: 'networkidle' })
    ok('?ask=paywait 화면엔 카드 없음', (await askCard(w3).count()) === 0 && (await w3.locator('[data-chat-paid-acked]').count()) === 0)

    // ── D. '✓ 받았어요' → 그 회사 문의함에 한 번 · 다음 공고(두번째658)를 물어봄
    await btn.click()
    await w.waitForFunction((id) => document.querySelector('[data-chat-paid-ask]')?.getAttribute('data-chat-paid-ask') === id, J5, { timeout: 15000 }).catch(() => {})
    let acks = await acksOf(N1)
    acks.forEach((m) => made.msg.push(m.id))
    ok('누르면 문의함에 한 번 · 정리658 · 첫째658 · 근무자 글', acks.length === 1 && acks[0].job_id === J1 && acks[0].company_id === CO && acks[0].sender_id === N1 && !acks[0].from_admin, JSON.stringify(acks.map((m) => [m.job_id === J1, m.company_id === CO])))
    ok("글: '💸 급여 받음' + '정리658 급여 잘 받았어요.'", acks[0] && acks[0].body.startsWith(`${ACK}\n정리658 급여 잘 받았어요.`), acks[0]?.body)
    ok('같은 화면에서 바로 다음 공고(두번째658)를 물어봄 · 외 n건 없음', (await askCard(w).getAttribute('data-chat-paid-ask').catch(() => '')) === J5 && (await askCard(w).locator('[data-chat-paid-more]').count()) === 0)
    ok('대화에 내 받았어요 글이 보임', (await w.getByText('정리658 급여 잘 받았어요.', { exact: false }).count()) >= 1)

    // 먼저 열어 둔 창에서 정리658을 또 누름 → 더 안 쌓임
    await askCard(stale).getByRole('button', { name: '✓ 받았어요' }).click()
    await stale.waitForTimeout(1500)
    ok('다른 창에서 또 눌러도 정리658은 한 번만', (await acksOf(N1)).filter((m) => m.job_id === J1).length === 1)

    // 두번째658도 누름 → 물어볼 공고 없음 → '받았다고 담당자에게 알렸어요'
    await askCard(w).getByRole('button', { name: '✓ 받았어요' }).click()
    const done = w.locator('[data-chat-paid-acked]')
    await done.waitFor({ timeout: 15000 }).catch(() => {})
    acks = await acksOf(N1)
    acks.forEach((m) => made.msg.push(m.id))
    ok('두번째658도 한 번 저장 (합 2건)', acks.length === 2 && acks.some((m) => m.job_id === J5 && m.company_id === CO))
    ok("다 알리면 카드 사라지고 '받았다고 담당자에게 알렸어요' (방금 알린 공고)", (await askCard(w).count()) === 0 && one(await done.textContent().catch(() => '')) === '받았다고 담당자에게 알렸어요' && (await done.getAttribute('data-chat-paid-acked')) === J5)
    ok('알린 줄 톡 0.25초 · 체크 그려짐', /^pop 0\.25s/.test(await anim(done)) && (await done.locator('.check-draw').count()) === 1, await anim(done))
    ok('360px 옆으로 안 밀림 (알린 뒤)', await noSide(w))
    if (SHOTS) { await done.scrollIntoViewIfNeeded().catch(() => {}); await w.waitForTimeout(700); const bx = await done.boundingBox(); if (bx) await w.screenshot({ path: `${SHOTS}/2-chat-acked.png`, clip: { x: 0, y: Math.max(0, bx.y - 70), width: 360, height: bx.height + 84 } }).catch(() => {}) }
    await w2.goto(`${D}/me/chat?co=${CO2}`, { waitUntil: 'networkidle' })
    ok('다른 회사 방(둘째658) 카드는 그대로', (await askCard(w2).getAttribute('data-chat-paid-ask').catch(() => '')) === J2)

    // ── E. 전문가 계정 · 같은 공고 다른 근무자
    const pro = await page(N3)
    await pro.goto(`${D}/me/chat?co=${CO}`, { waitUntil: 'networkidle' })
    ok('전문가 계정엔 카드 없음', (await askCard(pro).count()) === 0)
    const n2 = await page(N2)
    await n2.goto(`${D}/me/chat?co=${CO}`, { waitUntil: 'networkidle' })
    ok('나658은 자기 공고(정리658)만 · 가658이 알린 것과 상관없이 물어봄', (await askCard(n2).getAttribute('data-chat-paid-ask').catch(() => '')) === J1 && (await askCard(n2).locator('[data-chat-paid-more]').count()) === 0)
    ok('나658 방에 가658 글 없음', (await n2.getByText('가658', { exact: false }).count()) === 0 && !(await n2.content()).includes('두번째658'))

    // ── F. 관리자 정산 탭 요약
    const m = await page(M, CO)
    await m.goto(`${D}/admin/jobs/${J1}?tab=pay`, { waitUntil: 'networkidle' })
    const sum = m.locator('[data-paid-ack-sum]')
    await sum.waitFor({ timeout: 15000 }).catch(() => {})
    ok("정리658 요약: '💬 지급한 3명 중 1명이 받았대요' (가658만 알림)", (await sum.getAttribute('data-paid-ack-sum').catch(() => '')) === '1/3' && one(await sum.textContent().catch(() => '')) === '💬 지급한 3명 중 1명이 받았대요', one(await sum.textContent().catch(() => '')))
    ok('숫자 톡 0.25초', /^pop 0\.25s/.test(await anim(sum.locator('b'))), await anim(sum.locator('b')))
    ok('요약 줄은 요약 칸 안 · 이름 칩 수와 같음', (await m.locator('[data-pay-summary] [data-paid-ack-sum]').count()) === 1 && (await m.locator('[data-pay-acked]').count()) === 1)
    ok('360px 옆으로 안 밀림 (정산 탭)', await noSide(m))
    if (SHOTS) { const sb = m.locator('[data-pay-summary]').first(); await sb.evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {}); await m.waitForTimeout(500); await sb.screenshot({ path: `${SHOTS}/3-pay-sum.png` }).catch(() => {}) }
    await m.goto(`${D}/admin/jobs/${J5}?tab=pay`, { waitUntil: 'networkidle' })
    const sum5 = m.locator('[data-paid-ack-sum]')
    ok("두번째658: '💬 지급한 1명 모두 받았대요' · 초록 · 톡", (await sum5.getAttribute('data-paid-ack-sum').catch(() => '')) === '1/1' && one(await sum5.textContent().catch(() => '')) === '💬 지급한 1명 모두 받았대요' && /^pop 0\.25s/.test(await anim(sum5)), one(await sum5.textContent().catch(() => '')))
    await m.goto(`${D}/admin/jobs/${J3}?tab=pay`, { waitUntil: 'networkidle' })
    ok('지급 전 공고(미지급658)엔 요약 줄 없음', (await m.locator('[data-pay-summary]').count()) >= 1 && (await m.locator('[data-paid-ack-sum]').count()) === 0)

    // ── G. 다른 회사 관리자
    const m2 = await page(M2, CO2)
    await m2.goto(`${D}/admin/jobs/${J1}?tab=pay`, { waitUntil: 'networkidle' })
    ok('둘째658 대표: 첫째658 공고 요약 안 보임', (await m2.locator('[data-paid-ack-sum], [data-pay-row]').count()) === 0)
    await m2.goto(`${D}/admin/jobs/${J2}?tab=pay`, { waitUntil: 'networkidle' })
    ok('둘째658 자기 공고: 아직 아무도 안 알림 → 요약 줄 없음', (await m2.locator('[data-pay-summary]').count()) >= 1 && (await m2.locator('[data-paid-ack-sum]').count()) === 0)

    // ── H. 움직임 줄이기
    const r = await page(N1, null, { reduce: true })
    await r.goto(`${D}/me/chat?co=${CO2}`, { waitUntil: 'networkidle' })
    const rc = askCard(r)
    ok('움직임 줄이기: 카드 떠오름 없음', (await anim(rc)).startsWith('none'), await anim(rc))
    const rDur = await rc.getByRole('button', { name: '✓ 받았어요' }).evaluate((e) => getComputedStyle(e).transitionDuration).catch(() => '?')
    ok('움직임 줄이기: 버튼 눌림 움직임 없음 (0초 · 앱 전체 규칙 0.01ms 포함)', parseFloat(rDur) <= 0.0001, rDur)
    const rm = await page(M, CO, { reduce: true })
    await rm.goto(`${D}/admin/jobs/${J1}?tab=pay`, { waitUntil: 'networkidle' })
    ok('움직임 줄이기: 정산 요약 숫자 톡 없음', (await anim(rm.locator('[data-paid-ack-sum] b'))).startsWith('none'), await anim(rm.locator('[data-paid-ack-sum] b')))

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    for (const u of [N1, N2, N3]) await rest(`messages?thread_user_id=eq.${u}`, 'DELETE')
    for (const id of made.msg) await rest(`messages?id=eq.${id}`, 'DELETE')
    for (const id of made.att) await rest(`attendance?id=eq.${id}`, 'DELETE')
    for (const id of made.app) await rest(`applications?id=eq.${id}`, 'DELETE')
    for (const id of [J1, J5, J2, J3]) await rest(`jobs?id=eq.${id}`, 'DELETE')
    for (const co of [CO, CO2]) {
      await rest(`company_members?company_id=eq.${co}`, 'DELETE')
      await rest(`companies?id=eq.${co}`, 'DELETE')
    }
    for (const u of [N1, N2, N3, M, M2]) await rest(`users?id=eq.${u}`, 'DELETE')
    await b.close()
  }
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
