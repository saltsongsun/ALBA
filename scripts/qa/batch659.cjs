// ✏️ 새 파일 · 묶음 659 (정기 개선 2026-12-28 06:35 KST)
// ① 근무자 대화 목록: 회사 줄에 '💸 받았나요?' (그 회사가 급여를 보냈다는데 아직 '받았어요'를 안 누른 공고 · 2건 이상이면 'n건')
//    지급 전 공고 · 다른 회사 · 이미 알린 공고는 안 셈 · 전문가 계정엔 없음 · 마지막 말 미리보기는 그대로
// ② 대화방 '받았어요' 카드: 누르고 같은 회사 다음 공고로 넘어가면 카드가 새로 떠오르고 위에 '✓ ○○ 알렸어요 · 다음 근무예요'
// ③ 회사 간 자료 분리: 다른 회사 방엔 방금 알린 줄이 안 보임 · 남의 공고·지급 전 공고로 억지로 '받았어요'를 보내도 안 남음
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 번호·계좌 없음 · 끝나면 만든 자료 지움
// node scripts/qa/batch659.cjs <default 앱> <default 가짜> <shots>
//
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

const N1 = 'bbbbbbbb-0000-4000-8000-000000065901' // 가659 (근무자 · 두 회사)
const N2 = 'bbbbbbbb-0000-4000-8000-000000065902' // 나659 (첫째659 정리659만)
const N3 = 'bbbbbbbb-0000-4000-8000-000000065903' // 전문659 (전문가 계정 · 표시 없음)
const M = 'aaaaaaaa-0000-4000-8000-000000065901' // 첫째659 대표
const M2 = 'aaaaaaaa-0000-4000-8000-000000065902' // 둘째659 대표
const CO = '99999999-0000-4000-8000-000000065901'
const CO2 = '99999999-0000-4000-8000-000000065902'
const J1 = 'cccccccc-0000-4000-8000-000000065901' // 정리659 (첫째659 · 지급 완료 · 2시간 전 알림)
const J5 = 'cccccccc-0000-4000-8000-000000065905' // 두번째659 (첫째659 · 지급 완료 · 3시간 전 알림)
const J2 = 'cccccccc-0000-4000-8000-000000065902' // 둘째회사659 (둘째659 · 지급 완료 · 어제쯤 알림)
const J3 = 'cccccccc-0000-4000-8000-000000065903' // 미지급659 (첫째659 · 지급 전인데 알림 글만)
const aid = (n) => `11111111-0000-4000-8000-0000000659${String(n).padStart(2, '0')}`
const tid = (n) => `dddddddd-0000-4000-8000-0000000659${String(n).padStart(2, '0')}`
const made = { att: [], app: [], msg: [] }
const NAMES = { [N1]: '가659', [N2]: '나659', [N3]: '전문659' }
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
  await rest('users', 'POST', { ...ua, id: M, name: '대표659', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘대표659', phone: null, is_super: false })
  await rest('companies', 'POST', { ...c1, id: CO, company_name: '첫째659', verified: true, seal_image: null, business_no: null, contact_phone: null, join_code: 'ZZZZ6591', created_at: madeAt })
  await rest('companies', 'POST', { ...c1, id: CO2, company_name: '둘째659', verified: true, seal_image: null, business_no: null, contact_phone: null, join_code: 'ZZZZ6592', created_at: madeAt })
  await rest('company_members', 'POST', { company_id: CO, user_id: M, role: 'owner', created_at: madeAt })
  await rest('company_members', 'POST', { company_id: CO2, user_id: M2, role: 'owner', created_at: madeAt })
  const mkJob = (id, co, title, d) => ({ ...base, id, company_id: co, title, start_time: '10:00:00', end_time: '19:00:00', status: 'closed', audience: 'worker', event_name: null, conditions: [], day_times: null, pay_day: '행사 종료 후 1일', pay_type: 'hourly', hourly_wage: 10000, daily_wage: null, break_mode: 'none', break_minutes: 0, round_unit: 1, early_clamp: false, premium_enabled: false, allowance: 0, headcount: 5, start_date: d, end_date: d, created_at: madeAt, manager_phone: null })
  const job1 = mkJob(J1, CO, '정리659', day(-4))
  const job5 = mkJob(J5, CO, '두번째659', day(-6))
  const job2 = mkJob(J2, CO2, '둘째회사659', day(-5))
  const job3 = mkJob(J3, CO, '미지급659', day(-3))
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
  await notice(6590001, N1, CO, job1, sent[J1])
  await notice(6590002, N1, CO, job5, sent[J5])
  await notice(6590003, N1, CO2, job2, sent[J2])
  await notice(6590004, N1, CO, job3, sent[J3]) // 지급 전인데 알림 글만 → 안 셈
  await notice(6590005, N2, CO, job1, sent[J1])
  await notice(6590006, N3, CO, job1, sent[J1])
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
  const row = (p, co) => p.locator(`a[href^="/me/chat?co=${co}"]`).first()
  const chip = (p, co) => row(p, co).locator('[data-chat-co-paid]')
  const askCard = (p) => p.locator('[data-chat-paid-ask]')

  try {
    // ── A. 대화 목록: 첫째659 '💸 받았나요? 2건' · 둘째659 '💸 받았나요?'
    const w = await page(N1)
    await w.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    await chip(w, CO).waitFor({ timeout: 15000 }).catch(() => {})
    ok("첫째659 줄: '💸 받았나요? 2건' (지급 전 공고는 안 셈)", (await chip(w, CO).getAttribute('data-chat-co-paid').catch(() => '')) === '2' && one(await chip(w, CO).textContent().catch(() => '')) === '💸 받았나요? 2건', one(await chip(w, CO).textContent().catch(() => '')))
    ok("둘째659 줄: '💸 받았나요?' (한 건이면 숫자 없음)", (await chip(w, CO2).getAttribute('data-chat-co-paid').catch(() => '')) === '1' && one(await chip(w, CO2).textContent().catch(() => '')) === '💸 받았나요?', one(await chip(w, CO2).textContent().catch(() => '')))
    ok('표시 톡 0.25초', /^pop 0\.25s/.test(await anim(chip(w, CO))), await anim(chip(w, CO)))
    const prev = row(w, CO).locator('span.truncate').last()
    ok('마지막 말 미리보기는 그대로 (같은 줄에서 줄어듦)', (await prev.textContent().catch(() => '')).includes('급여 90,000원'), one(await prev.textContent().catch(() => '')).slice(0, 30))
    const cb = await chip(w, CO).boundingBox()
    const pb = await prev.boundingBox()
    ok('표시와 미리보기가 한 줄 · 표시는 안 잘림', cb && pb && Math.abs(cb.y - pb.y) < 4 && cb.x < pb.x && (await chip(w, CO).evaluate((e) => e.scrollWidth <= e.clientWidth + 1)), JSON.stringify([cb && Math.round(cb.y), pb && Math.round(pb.y)]))
    ok('360px 옆으로 안 밀림 (목록)', await noSide(w))
    if (SHOTS) {
      const r1 = await row(w, CO).boundingBox()
      const r2 = await row(w, CO2).boundingBox()
      if (r1 && r2) { const y = Math.min(r1.y, r2.y) - 6; await w.screenshot({ path: `${SHOTS}/1-list.png`, clip: { x: 0, y: Math.max(0, y), width: 360, height: Math.max(r1.y + r1.height, r2.y + r2.height) - y + 6 } }).catch(() => {}) }
    }

    // ── B. 대화방에서 '받았어요' → 다음 공고 카드 위 '✓ 정리659 알렸어요 · 다음 근무예요'
    await w.goto(`${D}/me/chat?co=${CO}`, { waitUntil: 'networkidle' })
    ok('처음 카드엔 알린 줄 없음', (await askCard(w).getAttribute('data-chat-paid-ask').catch(() => '')) === J1 && (await w.locator('[data-chat-paid-just]').count()) === 0)
    await askCard(w).getByRole('button', { name: '✓ 받았어요' }).click()
    await w.waitForFunction((id) => document.querySelector('[data-chat-paid-ask]')?.getAttribute('data-chat-paid-ask') === id, J5, { timeout: 15000 }).catch(() => {})
    const just = askCard(w).locator('[data-chat-paid-just]')
    ok("다음 공고 카드 위 '정리659 알렸어요 · 다음 근무예요'", (await just.getAttribute('data-chat-paid-just').catch(() => '')) === J1 && one(await just.textContent().catch(() => '')) === '정리659알렸어요 · 다음 근무예요', one(await just.textContent().catch(() => '')))
    ok('알린 줄 톡 0.25초 · 체크 그려짐', /^pop 0\.25s/.test(await anim(just)) && (await just.locator('.check-draw').count()) === 1, await anim(just))
    ok('다음 공고 카드는 새로 떠오름 0.25초', /^rise 0\.25s/.test(await anim(askCard(w))), await anim(askCard(w)))
    ok('360px 옆으로 안 밀림 (알린 줄)', await noSide(w))
    if (SHOTS) { await askCard(w).evaluate((e) => e.scrollIntoView({ block: 'center' })).catch(() => {}); await w.waitForTimeout(450); await askCard(w).screenshot({ path: `${SHOTS}/2-just.png` }).catch(() => {}) }

    // 목록: 첫째659 1건 남음 · 둘째659 그대로
    const wl = await page(N1)
    await wl.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    ok("목록: 첫째659 '💸 받았나요?' (1건) · 둘째659 그대로", (await chip(wl, CO).getAttribute('data-chat-co-paid').catch(() => '')) === '1' && one(await chip(wl, CO).textContent().catch(() => '')) === '💸 받았나요?' && (await chip(wl, CO2).getAttribute('data-chat-co-paid').catch(() => '')) === '1')

    // 다른 회사 방엔 방금 알린 줄 없음
    const w2 = await page(N1)
    await w2.goto(`${D}/me/chat?co=${CO2}`, { waitUntil: 'networkidle' })
    ok('둘째659 방: 둘째회사659 카드 · 첫째659에 알린 줄은 없음', (await askCard(w2).getAttribute('data-chat-paid-ask').catch(() => '')) === J2 && (await w2.locator('[data-chat-paid-just]').count()) === 0)

    // 두번째659도 알림 → 카드 없어지고 기존 '받았다고 담당자에게 알렸어요' · 목록에서 첫째659 표시 사라짐
    await askCard(w).getByRole('button', { name: '✓ 받았어요' }).click()
    await w.locator('[data-chat-paid-acked]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('다 알리면 카드·알린 줄 대신 기존 한 줄', (await askCard(w).count()) === 0 && (await w.locator('[data-chat-paid-just]').count()) === 0 && (await w.locator('[data-chat-paid-acked]').count()) === 1)
    await wl.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    ok('목록: 첫째659 표시 없음 · 둘째659만 남음', (await chip(wl, CO).count()) === 0 && (await chip(wl, CO2).getAttribute('data-chat-co-paid').catch(() => '')) === '1')
    const acks = await acksOf(N1)
    acks.forEach((m) => made.msg.push(m.id))
    ok('받았어요 글 2건 · 모두 첫째659', acks.length === 2 && acks.every((m) => m.company_id === CO))

    // ── C. 억지로 보내기: 남의 공고 · 지급 전 공고
    const n2 = await page(N2)
    await n2.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    ok('나659 목록: 첫째659 1건만 · 둘째659 줄 없음', (await chip(n2, CO).getAttribute('data-chat-co-paid').catch(() => '')) === '1' && (await row(n2, CO2).count()) === 0)
    const r1 = await call(n2, 'worker', 'ackPaid', [J5])
    const r2 = await call(w, 'worker', 'ackPaid', [J3])
    await w.waitForTimeout(800)
    const n2acks = await acksOf(N2)
    n2acks.forEach((m) => made.msg.push(m.id))
    ok('나659가 남의 공고(두번째659)로 억지로 보내도 안 남음', n2acks.length === 0, String(r1.status))
    ok('가659가 지급 전 공고(미지급659)로 억지로 보내도 안 남음', (await acksOf(N1)).filter((m) => m.job_id === J3).length === 0, String(r2.status))

    // ── D. 전문가 계정
    const pro = await page(N3)
    await pro.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    ok('전문가 계정 목록엔 표시 없음', (await pro.locator('[data-chat-co-paid]').count()) === 0)

    // ── E. 움직임 줄이기
    const rr = await page(N1, null, { reduce: true })
    await rr.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    ok('움직임 줄이기: 표시 톡 없음', (await anim(chip(rr, CO2))).startsWith('none'), await anim(chip(rr, CO2)))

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
