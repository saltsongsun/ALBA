// ✏️ 새 파일 · 묶음 657 (정기 개선 2026-12-28 04:35 KST)
// ① 근무자 '지난 근무': 담당자가 '💸 급여 지급' 알림을 보낸 공고에 '💸 오늘 급여를 보냈대요 · 들어왔나요?' + '✓ 받았어요' / '아직 안 들어왔어요'
//    → '✓ 받았어요' 누르면 그 회사 문의함에 '💸 급여 받음' 한 번 (다시 눌러도 안 쌓임) · 화면은 '받았다고 담당자에게 알렸어요 · HH:MM'
// ② 관리자 정산 탭 이름 아래 '✓ 받았대요' · 대화방은 사과 대신 고맙다는 답장 제안 · 문의함 목록 '급여 받음'
// ③ 회사 간 자료 분리: 다른 회사 이름의 알림 · 지급 전 공고 · 남의 공고는 줄도 저장도 안 됨 · 다른 회사 관리자는 칩 못 봄
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 번호·계좌 없음 · 끝나면 만든 자료 지움
// node scripts/qa/batch657.cjs <default 앱> <default 가짜> <shots>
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

const N1 = 'bbbbbbbb-0000-4000-8000-000000065701' // 가657 (근무자)
const N2 = 'bbbbbbbb-0000-4000-8000-000000065702' // 나657 (같은 공고 다른 근무자 · 받았어요 안 누름)
const M = 'aaaaaaaa-0000-4000-8000-000000065701' // 첫째657 대표
const M2 = 'aaaaaaaa-0000-4000-8000-000000065702' // 둘째657 대표 (다른 회사)
const CO = '99999999-0000-4000-8000-000000065701'
const CO2 = '99999999-0000-4000-8000-000000065702'
const J1 = 'cccccccc-0000-4000-8000-000000065701' // 정리657 (첫째657 · 지급 완료 · 오늘 지급 알림)
const J2 = 'cccccccc-0000-4000-8000-000000065702' // 둘째회사657 (둘째657 · 지급 완료 · 어제쯤 지급 알림)
const J3 = 'cccccccc-0000-4000-8000-000000065703' // 미지급657 (첫째657 · 아직 지급 전인데 알림 글만 있음)
const J4 = 'cccccccc-0000-4000-8000-000000065704' // 알림없음657 (첫째657 · 지급 완료로 바꿨지만 지급 알림 글은 없음)
const aid = (n) => `11111111-0000-4000-8000-0000000657${String(n).padStart(2, '0')}`
const tid = (n) => `dddddddd-0000-4000-8000-0000000657${String(n).padStart(2, '0')}`
const made = { att: [], app: [], msg: [] }
const NAMES = { [N1]: '가657', [N2]: '나657' }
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
  for (const u of [N1, N2]) await rest('users', 'POST', { ...uw, id: u, name: NAMES[u], phone: null, is_super: false, attendance: [], ratings: [], careers: [], bank_name: null, bank_account_enc: null, account_holder: null, member_type: 'worker' })
  await rest('users', 'POST', { ...ua, id: M, name: '대표657', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘대표657', phone: null, is_super: false })
  await rest('companies', 'POST', { ...c1, id: CO, company_name: '첫째657', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6571', created_at: madeAt })
  await rest('companies', 'POST', { ...c1, id: CO2, company_name: '둘째657', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6572', created_at: madeAt })
  await rest('company_members', 'POST', { company_id: CO, user_id: M, role: 'owner', created_at: madeAt })
  await rest('company_members', 'POST', { company_id: CO2, user_id: M2, role: 'owner', created_at: madeAt })
  const mkJob = (id, co, title, d) => ({ ...base, id, company_id: co, title, start_time: '10:00:00', end_time: '19:00:00', status: 'closed', audience: 'worker', event_name: null, conditions: [], day_times: null, pay_day: '행사 종료 후 1일', pay_type: 'hourly', hourly_wage: 10000, daily_wage: null, break_mode: 'none', break_minutes: 0, round_unit: 1, early_clamp: false, premium_enabled: false, allowance: 0, headcount: 5, start_date: d, end_date: d, created_at: madeAt })
  const job1 = mkJob(J1, CO, '정리657', day(-4))
  const job2 = mkJob(J2, CO2, '둘째회사657', day(-5))
  const job3 = mkJob(J3, CO, '미지급657', day(-3))
  const job4 = mkJob(J4, CO, '알림없음657', day(-6))
  for (const jb of [job1, job2, job3, job4]) await rest('jobs', 'POST', { ...jb, applications: [{ status: 'approved' }] })
  let an = 0
  for (const [u, jb] of [[N1, job1], [N1, job2], [N1, job3], [N1, job4], [N2, job1]]) {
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
  await mkAtt(N1, job2, true)
  await mkAtt(N1, job3, false)
  await mkAtt(N1, job4, true)
  await mkAtt(N2, job1, true)
  // 담당자가 보낸 '💸 급여 지급' 알림 (근무자 문의함 · 공고·회사가 붙음)
  const sent = { [J1]: ago(120), [J2]: ago(26 * 60), [J3]: ago(100) }
  const notice = async (id, u, co, jb, min) => {
    await rest('messages', 'POST', { id, thread_user_id: u, sender_id: co === CO ? M : M2, from_admin: true, company_id: co, job_id: jb.id, job: { id: jb.id, title: jb.title }, body: `${PAID}\n${jb.title} 급여 90,000원(세금 뗀 실지급액)을 등록한 계좌로 보냈어요. '근무 내역'에서 명세서를 볼 수 있어요.`, read_at: null, created_at: min, user: { id: u, name: NAMES[u], phone: null, photo_at: null, member_type: 'worker' } })
    made.msg.push(id)
  }
  await notice(6570001, N1, CO, job1, sent[J1])
  await notice(6570002, N1, CO2, job2, sent[J2])
  await notice(6570003, N1, CO, job3, sent[J3]) // 지급 전인데 알림 글만 (억지로 받았어요 막혀야 함)
  await notice(6570005, N2, CO, job1, sent[J1])
  // DB는 글의 회사를 공고 회사로 맞춤 (다른 회사 이름으로 이 공고 지급 알림을 남길 수 없음)
  await rest('messages', 'POST', { id: 6570004, thread_user_id: N1, sender_id: M2, from_admin: true, company_id: CO2, job_id: J4, body: `${PAID}\n알림없음657 급여`, read_at: null, created_at: ago(90) })
  const forcedCo = ((await rest('messages?id=eq.6570004')) ?? [])[0]?.company_id
  await rest('messages?id=eq.6570004', 'DELETE')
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
  const card = (p, id) => p.locator(`[data-history-job="${id}"]`)

  try {
    // ── A. 근무자 '지난 근무': 지급 알림 받은 공고에만 '들어왔나요?' 줄
    ok('DB가 글의 회사를 공고 회사(첫째657)로 맞춤 · 다른 회사 이름 지급 알림 못 남김', forcedCo === CO)
    const w = await page(N1)
    const stale = await page(N1) // 같은 사람 다른 창 (먼저 열어 둔 화면에서 한 번 더 누르기)
    await w.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    await stale.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    await card(w, J1).waitFor({ timeout: 15000 }).catch(() => {})
    const ask1 = card(w, J1).locator('[data-paid-ask]')
    const t1 = one(await ask1.locator('p').first().textContent().catch(() => ''))
    ok("정리657: '💸 … 급여를 보냈대요 · 들어왔나요?' 한 줄", (await ask1.count()) === 1 && t1 === `💸 ${whenOf(sent[J1])} 급여를 보냈대요 · 들어왔나요?`, t1)
    ok("둘째회사657(다른 회사)도 따로: '…어제/날짜…'", one(await card(w, J2).locator('[data-paid-ask] p').first().textContent().catch(() => '')) === `💸 ${whenOf(sent[J2])} 급여를 보냈대요 · 들어왔나요?`)
    ok('아직 지급 전 공고(미지급657)엔 줄 없음 · 알림 글이 있어도', (await card(w, J3).count()) === 1 && (await card(w, J3).locator('[data-paid-ask], [data-paid-acked]').count()) === 0)
    ok('지급 완료여도 지급 알림이 없는 공고(알림없음657)엔 줄 없음', (await card(w, J4).count()) === 1 && (await card(w, J4).locator('[data-paid-ask], [data-paid-acked]').count()) === 0)
    const btn = ask1.getByRole('button', { name: '✓ 받았어요' })
    const notyet = ask1.locator('[data-paid-notyet]')
    ok("버튼 두 개: '✓ 받았어요' · '아직 안 들어왔어요'", (await btn.count()) === 1 && one(await notyet.textContent().catch(() => '')) === '아직 안 들어왔어요')
    ok("'아직 안 들어왔어요' → 그 공고 문의 (급여 문의 빠른 답)", (await notyet.getAttribute('href')) === `/me/chat?job=${J1}&ask=paywait`)
    const boxes = await Promise.all([btn, notyet].map((l) => l.boundingBox()))
    ok('두 버튼 같은 줄 · 높이 40px · 글자 한 줄', boxes.every(Boolean) && Math.abs(boxes[0].y - boxes[1].y) < 2 && boxes.every((x) => Math.round(x.height) === 40), JSON.stringify(boxes.map((x) => x && [Math.round(x.y), Math.round(x.height), Math.round(x.width)])))
    ok('줄 떠오름 0.25초', /^rise 0\.25s/.test(await anim(ask1)), await anim(ask1))
    ok('360px 옆으로 안 밀림', await noSide(w))
    if (SHOTS) await card(w, J1).screenshot({ path: `${SHOTS}/1-ask.png` }).catch(() => {})

    // ── B. '✓ 받았어요' → 그 회사 문의함에 '💸 급여 받음' 한 번 · 화면은 '받았다고 알렸어요'
    await btn.click()
    const done = card(w, J1).locator('[data-paid-acked]')
    await done.waitFor({ timeout: 15000 }).catch(() => {})
    const acks = await acksOf(N1)
    acks.forEach((m) => made.msg.push(m.id))
    ok('누르면 문의함에 한 번 저장 · 그 공고 · 그 회사(첫째657) · 근무자 글', acks.length === 1 && acks[0].job_id === J1 && acks[0].company_id === CO && acks[0].sender_id === N1 && !acks[0].from_admin, JSON.stringify(acks.map((m) => [m.job_id === J1, m.company_id === CO])))
    ok("글: '💸 급여 받음' + '정리657 급여 잘 받았어요.'", acks[0] && acks[0].body.startsWith(`${ACK}\n정리657 급여 잘 받았어요.`), acks[0]?.body)
    ok('담당자가 읽기 전 (읽음 표시 없음)', acks[0] && !acks[0].read_at)
    ok("화면: '✓ 받았다고 담당자에게 알렸어요 · HH:MM' · 물어보는 줄 사라짐", /^받았다고 담당자에게 알렸어요 · \d{2}:\d{2}$/.test(one(await done.textContent().catch(() => ''))) && (await card(w, J1).locator('[data-paid-ask]').count()) === 0, one(await done.textContent().catch(() => '')))
    ok('알린 줄 톡 0.25초 · 체크 그려짐', /^pop 0\.25s/.test(await anim(done)) && (await done.locator('.check-draw').count()) === 1, await anim(done))
    ok('다른 회사 공고(둘째회사657) 줄은 그대로', (await card(w, J2).locator('[data-paid-ask]').count()) === 1)
    ok('360px 옆으로 안 밀림 (알린 뒤)', await noSide(w))
    if (SHOTS) { await w.waitForTimeout(700); await card(w, J1).screenshot({ path: `${SHOTS}/2-acked.png` }).catch(() => {}) } // 체크 다 그려진 뒤 (0.1초 + 0.45초)

    // 먼저 열어 둔 다른 창에서 또 누름 → 더 안 쌓임
    await card(stale, J1).locator('[data-paid-ask]').getByRole('button', { name: '✓ 받았어요' }).click()
    await stale.waitForTimeout(1500)
    ok('다른 창에서 또 눌러도 한 번만 저장', (await acksOf(N1)).length === 1)

    // ── C. 억지로 보내기: 지급 전 공고 · 엇갈린 회사 알림 · 남의 공고 · 잘못된 값 → 저장 안 됨
    for (const [lbl, arg] of [['지급 전(미지급657)', J3], ['지급 알림 없음(알림없음657)', J4], ['없는 공고', 'cccccccc-0000-4000-8000-000000065799'], ['잘못된 값', 'x']]) {
      await call(w, 'worker', 'ackPaid', [arg]).catch(() => null)
      ok(`억지로 보내기 막힘: ${lbl}`, (await acksOf(N1)).length === 1)
    }
    const w2 = await page(N2)
    await w2.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    await call(w2, 'worker', 'ackPaid', [J2]).catch(() => null)
    ok('남의 공고(나657 → 둘째회사657, 내 근무 아님) 막힘', (await acksOf(N2)).length === 0)
    ok('나657 자기 화면엔 자기 공고 줄만 (정리657)', (await card(w2, J1).locator('[data-paid-ask]').count()) === 1 && (await w2.locator('[data-history-job]').count()) === 1)

    // ── D. 관리자 정산 탭: 받았다고 한 사람만 '✓ 받았대요'
    const m = await page(M, CO)
    await m.goto(`${D}/admin/jobs/${J1}?tab=pay`, { waitUntil: 'networkidle' })
    const rowOf = (p, name) => p.locator('[data-pay-row]', { hasText: name })
    await rowOf(m, '가657').first().waitFor({ timeout: 15000 }).catch(() => {})
    const chip = rowOf(m, '가657').locator('[data-pay-acked]')
    ok("정리657 정산 탭: 가657 이름 아래 '✓ 받았대요'", (await chip.count()) === 1 && one(await chip.textContent()) === '✓ 받았대요')
    ok('칩에 손대면 언제 알렸는지', /^근무자가 \d{1,2}\/\d{1,2}\(.\) \d{2}:\d{2}에 '급여 잘 받았어요'라고 알렸어요$/.test((await chip.getAttribute('title')) ?? ''), await chip.getAttribute('title'))
    ok('칩 톡 0.25초', /^pop 0\.25s/.test(await anim(chip)), await anim(chip))
    ok('안 누른 나657은 칩 없음', (await rowOf(m, '나657').count()) >= 1 && (await rowOf(m, '나657').locator('[data-pay-acked]').count()) === 0)
    ok('360px 옆으로 안 밀림 (정산 탭)', await noSide(m))
    if (SHOTS) await rowOf(m, '가657').first().locator('td').first().screenshot({ path: `${SHOTS}/3-pay-chip.png` }).catch(() => {})

    // ── E. 관리자 대화방: 받았다는 글엔 사과·정산 답장 대신 고맙다는 답장 · 노란 줄 아님
    await m.goto(`${D}/admin/chat/${N1}`, { waitUntil: 'networkidle' })
    ok("답장 제안 '확인해 줘서 고마워요. 다음에도 함께해요!'", (await m.locator('button', { hasText: '확인해 줘서 고마워요. 다음에도 함께해요!' }).count()) >= 1)
    ok("'늦어져서 죄송해요…' · '급여는 지급했어요…' 제안 없음", (await m.locator('button', { hasText: '늦어져서 죄송해요' }).count()) === 0 && (await m.locator('button', { hasText: '급여는 지급했어요' }).count()) === 0)
    ok('지급 전 줄이 있어도 노랗게 안 함 (물어본 게 아님)', (await m.locator('[data-pay-asked-line]').count()) === 0)
    await m.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    const inboxRow = m.locator('a[href*="/admin/chat/' + N1 + '"]').first()
    ok("문의함 목록: '급여 받음' 표시 · '급여 문의' 아님", /급여 받음/.test(one(await inboxRow.textContent().catch(() => ''))) && !/급여 문의/.test(one(await inboxRow.textContent().catch(() => ''))), one(await inboxRow.textContent().catch(() => '')).slice(0, 80))

    // ── F. 다른 회사 관리자: 첫째657 공고 정산 탭 못 봄 · 자기 공고(둘째회사657)엔 칩 없음
    const m2 = await page(M2, CO2)
    await m2.goto(`${D}/admin/jobs/${J1}?tab=pay`, { waitUntil: 'networkidle' })
    ok('둘째657 대표: 첫째657 정산 표·칩 안 보임', (await m2.locator('[data-pay-row], [data-pay-acked]').count()) === 0)
    await m2.goto(`${D}/admin/jobs/${J2}?tab=pay`, { waitUntil: 'networkidle' })
    ok('둘째657 자기 공고: 가657 아직 안 받았다고 함 → 칩 없음', (await rowOf(m2, '가657').count()) >= 1 && (await m2.locator('[data-pay-acked]').count()) === 0)

    // ── G. 지급을 다시 하면 새로 받아야 함 (예전 '받았어요'는 그 전 알림 것)
    await rest('messages', 'POST', { id: 6570009, thread_user_id: N1, sender_id: M, from_admin: true, company_id: CO, job_id: J1, job: { id: J1, title: '정리657' }, body: `${PAID}\n정리657 급여 90,000원(세금 뗀 실지급액)을 등록한 계좌로 보냈어요.`, read_at: null, created_at: new Date().toISOString(), user: { id: N1, name: '가657', phone: null, photo_at: null, member_type: 'worker' } })
    made.msg.push(6570009)
    await m.goto(`${D}/admin/jobs/${J1}?tab=pay`, { waitUntil: 'networkidle' })
    ok('다시 지급 알림 뒤엔 칩 사라짐', (await rowOf(m, '가657').locator('[data-pay-acked]').count()) === 0)
    await w.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    ok('근무자 화면도 다시 물어봄', (await card(w, J1).locator('[data-paid-ask]').count()) === 1)

    // ── H. 움직임 줄이기
    const r = await page(N1, null, { reduce: true })
    await r.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    const rAsk = card(r, J2).locator('[data-paid-ask]')
    ok('움직임 줄이기: 줄 떠오름 없음', (await anim(rAsk)).startsWith('none'), await anim(rAsk))
    const rBtn = rAsk.getByRole('button', { name: '✓ 받았어요' })
    const rDur = await rBtn.evaluate((e) => getComputedStyle(e).transitionDuration).catch(() => '?')
    ok('움직임 줄이기: 버튼 눌림 움직임 없음 (0초 · 앱 전체 규칙 0.01ms 포함)', parseFloat(rDur) <= 0.0001, rDur)

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    for (const u of [N1, N2]) await rest(`messages?thread_user_id=eq.${u}`, 'DELETE')
    for (const id of made.msg) await rest(`messages?id=eq.${id}`, 'DELETE')
    for (const id of made.att) await rest(`attendance?id=eq.${id}`, 'DELETE')
    for (const id of made.app) await rest(`applications?id=eq.${id}`, 'DELETE')
    for (const id of [J1, J2, J3, J4]) await rest(`jobs?id=eq.${id}`, 'DELETE')
    for (const co of [CO, CO2]) {
      await rest(`company_members?company_id=eq.${co}`, 'DELETE')
      await rest(`companies?id=eq.${co}`, 'DELETE')
    }
    for (const u of [N1, N2, M, M2]) await rest(`users?id=eq.${u}`, 'DELETE')
    await b.close()
  }
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
