// ✏️ 정기 개선 2027-01-02 14:35 새 파일
// 기능(근무자 휴대폰) · '내 근무' 근무 중 카드에 '⏱ 예정 HH:MM보다 n분 늦게 시작' 줄 (10분 넘게 늦게 누른 오늘 출근만)
//   '알리기 ›' → 그 회사 문의 (?job=&ask=latein) 첫 빠른 답 '근무 시작을 늦게 눌렀어요…' · 보내면 '✓ HH:MM 알림 · 읽기 전/✓ 읽음'
//   제시간·이미 고친 기록(adj_in)·관리자가 넣은 기록·긴급 QR 합류는 줄 없음
// 관리자 현장 운영 · 관리자 대화 말풍선 아래 '기록 HH:MM · 출근 시각 고치기 →' (출퇴근 탭 그 사람 고치기 칸) · 고치면 '✓ 출근 시각 고침 · HH:MM'
//   빠른 답 '출근 시각을 고쳤어요…' · 다른 회사 관리자·가짜 hw_company 쿠키는 못 봄 · 0.25초 톡 (움직임 줄이기면 없음) · 360px 옆으로 넘침 없음
//   빈 단체방 줄 '👋 아직 대화 없음 · 첫 인사 남기기' · 가짜 DB 자료만 (전화번호 없는 근무자) · 끝나면 만든 자료 지움
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 4줄은 batch714와 같은 로그인 도우미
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

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)
const ASK = '근무 시작을 늦게 눌렀어요. 실제로 온 시각으로 고쳐 주세요.'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(11, 16)
const id766 = (p, n) => `${p}-0000-4000-8000-${(0x7660000 + n).toString(16).padStart(12, '0')}`
const U = [1, 2, 3, 4, 5].map((n) => id766('bbbbbbbb', n)) // 늦음 · 제시간 · 고침 · 관리자 기록 · 긴급 QR
const JA = id766('cccccccc', 1)
const T = [1, 2, 3, 4, 5].map((n) => id766('eeeeeeee', n))
const C2 = id766('99999999', 2), K = id766('aaaaaaaa', 9)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const still = (a) => a.startsWith('none') || /0\.01ms|1e-05s|\b0s/.test(a)

;(async () => {
  // 예정 시작을 '지금 − 60분'으로 잡으므로 자정 근처는 피함
  for (;;) { const m = kmin(); if (m >= 75 && m <= 1380) break; await wait(20e3) }
  const at = new Date(Date.now() - 3 * 3600e3).toISOString()
  const startMs = Math.floor((Date.now() - 60 * 60e3) / 60e3) * 60e3
  const START = hm(startMs)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const CO = base.company_id
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const cleanup = async () => {
    for (const u of U) await rest(`messages?thread_user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const t of T) await rest(`attendance?id=eq.${t}`, 'DELETE').catch(() => {})
    await rest(`applications?job_id=eq.${JA}`, 'DELETE').catch(() => {})
    await rest(`jobs?id=eq.${JA}`, 'DELETE').catch(() => {})
    for (const u of U) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`company_members?company_id=eq.${C2}&user_id=eq.${K}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${K}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  await cleanup()
  const [c1] = await rest(`companies?id=eq.${CO}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째766', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ7661', created_at: at })
  await rest('users', 'POST', { ...ua, id: K, name: '둘째관리766', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: K, role: 'owner', created_at: at })
  for (let i = 0; i < U.length; i++) await rest('users', 'POST', { ...uw, id: U[i], name: `근무자766${i + 1}`, phone: null, emergency_phone: null, is_super: false, created_at: at })
  const job = { ...base, id: JA, title: '늦은출근766', start_date: day(0), end_date: day(0), start_time: `${START}:00`, end_time: '23:59:00', status: 'open', audience: 'worker', event_name: null, day_times: null, meeting_point: null, dress_code: null, supplies: null, manager_phone: null, manager_name: null }
  await rest('jobs', 'POST', { ...job, applications: U.map(() => ({ status: 'approved' })) })
  for (let i = 0; i < U.length; i++) {
    await rest('applications', 'POST', { ...wa, id: id766('11111111', 100 + i), user_id: U[i], job_id: JA, status: 'approved', available_dates: null, position: null, admin_memo: i === 4 ? '긴급 투입(QR)' : null, decided_at: at, created_at: at, job })
  }
  const inAt = (ms) => new Date(ms).toISOString()
  const att = (i, clockMs, extra = {}) => ({ id: T[i], job_id: JA, user_id: U[i], company_id: CO, work_date: day(0), clock_in: inAt(clockMs), clock_out: null, adj_in: null, adj_out: null, sched_start: null, sched_end: null, paid: false, paid_at: null, note: null, source: 'app', created_at: at, job, ...extra })
  const lateMs = Date.now() - 20 * 60e3 // 예정보다 약 40분 늦게
  await rest('attendance', 'POST', att(0, lateMs))
  await rest('attendance', 'POST', att(1, startMs + 5 * 60e3)) // 5분 늦음 → 줄 없음
  await rest('attendance', 'POST', att(2, lateMs, { adj_in: inAt(startMs) }))
  await rest('attendance', 'POST', att(3, lateMs, { source: 'admin' }))
  await rest('attendance', 'POST', att(4, lateMs))

  const b = await chromium.launch()
  const page = async (u, { reduce = false, co } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {}
    })
    const cs = [{ name: 'alba_session', value: cookie(u), url: D }, { name: 'alba_roster', value: roster(u), url: D }]
    if (co) cs.push({ name: 'hw_company', value: co, url: D })
    await ctx.addCookies(cs)
    return { ctx, p: await ctx.newPage() }
  }
  const late = (p) => p.locator('[data-live-late]')
  try {
    // 1. 늦게 누른 출근 → 줄 · 알리기
    const w1 = await page(U[0])
    let p = w1.p
    let r = await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('1. 내 근무 열림', r && r.status() === 200, r && r.status())
    let l = late(p)
    const n1 = Number((await l.getAttribute('data-live-late').catch(() => '')) || 0)
    ok('1. 늦게 시작 줄 하나', (await l.count()) === 1 && n1 >= 39 && n1 <= 41, `${await l.count()} · ${n1}`)
    const t1 = sp(await l.innerText().catch(() => ''))
    ok("1. '⏱ 40분 늦게 시작'", /^⏱ (39|40|41)분 늦게 시작/.test(t1), t1)
    ok(`1. '예정 ${START} · 기록 ${hm(lateMs)}'`, t1.includes(`예정 ${START} · 기록 ${hm(lateMs)}`), t1)
    const cut1 = await l.evaluate((e) => [...e.querySelectorAll('span.truncate')].some((x) => x.scrollWidth > x.clientWidth + 1)).catch(() => true)
    ok('1. 두 줄 다 안 잘림 (360px)', !cut1)
    const ask = l.locator('[data-live-late-ask]')
    ok("1. 버튼 '시각 고치기 ›'", sp(await ask.innerText().catch(() => '')) === '시각 고치기 ›')
    ok('1. 알리기 → 그 회사 문의 ?job=&ask=latein', ((await ask.getAttribute('href').catch(() => '')) || '') === `/me/chat?job=${JA}&ask=latein`, await ask.getAttribute('href').catch(() => ''))
    const a1 = await anim(ask)
    ok('1. 알리기 0.25초 톡', a1.includes('pop') && a1.includes('0.25s'), a1)
    ok('1. 360px 옆으로 넘침 없음', await noSide(p))
    const h1 = await l.evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 999)
    ok('1. 두 줄 안 (높이 64px 이하)', h1 <= 64, `${h1}px`)
    if (SHOTS) { await l.scrollIntoViewIfNeeded().catch(() => {}); const bx = await l.boundingBox(); if (bx) await p.screenshot({ path: `${SHOTS}/w-late.png`, clip: { x: 0, y: Math.max(0, bx.y - 120), width: 360, height: Math.min(300, bx.height + 180) } }) }
    // 2. 문의 화면: 첫 빠른 답이 '근무 시작을 늦게 눌렀어요…' → 눌러서 보내기
    await Promise.all([p.waitForURL(/ask=latein/, { timeout: 15000 }).catch(() => {}), ask.click()])
    await p.waitForLoadState('networkidle').catch(() => {})
    const lead = p.locator('[data-quick-lead]')
    ok('2. 문의 첫 빠른 답 = 늦게 눌렀어요', sp(await lead.first().innerText().catch(() => '')).includes(ASK), sp(await lead.first().innerText().catch(() => '')))
    await lead.first().click()
    await p.getByRole('button', { name: '보내기', exact: true }).click()
    await wait(2500)
    const sent = (await rest(`messages?thread_user_id=eq.${U[0]}`)) ?? []
    const m = sent.find((x) => (x.body || '').startsWith(ASK))
    ok('2. 보낸 말이 그 공고(job_id)·그 회사로 남음', !!m && m.job_id === JA && m.company_id === CO && m.from_admin === false, m ? `${m.job_id === JA} ${m.company_id === CO}` : 'none')
    // 3. 내 근무로 돌아오면 '✓ HH:MM 알림 · 읽기 전'
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    l = late(p)
    const t3 = sp(await l.innerText().catch(() => ''))
    ok("3. 보낸 뒤 '✓ HH:MM 알림'", /✓ \d\d:\d\d 알림/.test(t3), t3)
    ok("3. '읽기 전' 딱지 · 알리기 버튼 없음", (await l.locator('[data-live-late-asked]').innerText().catch(() => '')) === '읽기 전' && (await l.locator('[data-live-late-ask]').count()) === 0)
    const cut3 = await l.evaluate((e) => [...e.querySelectorAll('span.truncate')].some((x) => x.scrollWidth > x.clientWidth + 1)).catch(() => true)
    ok('3. 보낸 뒤에도 두 줄 다 안 잘림 (360px)', !cut3)
    if (SHOTS) { await l.scrollIntoViewIfNeeded().catch(() => {}); const bx = await l.boundingBox(); if (bx) await p.screenshot({ path: `${SHOTS}/w-late-asked.png`, clip: { x: 0, y: Math.max(0, bx.y - 20), width: 360, height: Math.min(140, bx.height + 40) } }) }
    await w1.ctx.close()
    // 4. 줄이 없어야 하는 사람들
    for (const [i, why] of [[1, '5분 늦음(10분 안)'], [2, '이미 고친 기록(adj_in)'], [3, '관리자가 넣은 기록'], [4, '긴급 QR 합류']]) {
      const w = await page(U[i])
      await w.p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      ok(`4. ${why}: 줄 없음`, (await late(w.p).count()) === 0)
      await w.ctx.close()
    }
    // 5. 움직임 줄이기
    const w5 = await page(U[0], { reduce: true })
    await rest(`messages?thread_user_id=eq.${U[0]}`, 'DELETE').catch(() => {})
    await w5.p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const a5 = await anim(late(w5.p).locator('[data-live-late-ask]'))
    ok('5. 움직임 줄이기면 톡 없음', still(a5), a5)
    await w5.ctx.close()
    // 관리자 쪽 확인용으로 말을 다시 남김 (그 회사 · 그 공고)
    const now = new Date().toISOString()
    await rest('messages', 'POST', { id: 7660001, thread_user_id: U[0], sender_id: U[0], from_admin: false, company_id: CO, job_id: JA, body: ASK, read_at: null, created_at: now, job: { id: JA, title: job.title } })

    // 6~8. 관리자 대화
    const ad = await page(A, { co: CO })
    p = ad.p
    r = await p.goto(`${D}/admin/chat/${U[0]}`, { waitUntil: 'networkidle' })
    ok('6. 관리자 대화 열림', r && r.status() === 200, r && r.status())
    const fix = p.locator('[data-latein-fix-link]')
    const tf = sp(await fix.innerText().catch(() => ''))
    ok(`6. '기록 ${hm(lateMs)} · 출근 시각 고치기 →'`, tf === `기록 ${hm(lateMs)} · 출근 시각 고치기 →`, tf)
    ok('6. 출퇴근 탭 그 사람 고치기 칸으로', ((await fix.getAttribute('href').catch(() => '')) || '') === `/admin/jobs/${JA}?tab=att&date=${day(0)}&fix=${U[0]}#att-${U[0]}`, await fix.getAttribute('href').catch(() => ''))
    const a6 = await anim(p.locator('[data-latein-fix]'))
    ok('6. 0.25초 톡', a6.includes('pop') && a6.includes('0.25s'), a6)
    ok("6. 빠른 답 '출근 시각을 고쳤어요'", (await p.content()).includes('출근 시각을 고쳤어요. 확인해 주세요.'))
    ok('6. 360px 옆으로 넘침 없음', await noSide(p))
    if (SHOTS) { const bx = await fix.boundingBox().catch(() => null); if (bx) await p.screenshot({ path: `${SHOTS}/a-latein.png`, clip: { x: 0, y: Math.max(0, bx.y - 200), width: 360, height: 300 } }) }
    // 7. 고치면 '✓ 출근 시각 고침 · HH:MM'
    await rest(`attendance?id=eq.${T[0]}`, 'PATCH', { adj_in: inAt(startMs) })
    await p.goto(`${D}/admin/chat/${U[0]}`, { waitUntil: 'networkidle' })
    const tx = sp(await p.locator('[data-latein-fixed]').innerText().catch(() => ''))
    ok(`7. 고친 뒤 '✓ 출근 시각 고침 · ${START}'`, tx === `✓ 출근 시각 고침 · ${START}` && (await p.locator('[data-latein-fix-link]').count()) === 0, tx)
    await ad.ctx.close()
    // 7b. 근무자 쪽도 고친 뒤엔 줄 없음
    const w7 = await page(U[0])
    await w7.p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('7. 고친 뒤 근무자 줄 없음', (await late(w7.p).count()) === 0)
    await w7.ctx.close()
    await rest(`attendance?id=eq.${T[0]}`, 'PATCH', { adj_in: null })
    // 8. 다른 회사 관리자 · 가짜 hw_company 쿠키
    const k1 = await page(K, { co: C2 })
    await k1.p.goto(`${D}/admin/chat/${U[0]}`, { waitUntil: 'networkidle' })
    ok('8. 다른 회사 관리자: 고치기 버튼 없음', (await k1.p.locator('[data-latein-fix], [data-latein-fixed]').count()) === 0)
    await k1.ctx.close()
    const k2 = await page(K, { co: CO })
    await k2.p.goto(`${D}/admin/chat/${U[0]}`, { waitUntil: 'networkidle' })
    ok('8. 가짜 hw_company 쿠키: 고치기 버튼 없음', (await k2.p.locator('[data-latein-fix], [data-latein-fixed]').count()) === 0)
    ok('8. 가짜 hw_company 쿠키: 근무자 이름 안 보임', !(await k2.p.content()).includes('근무자7661'))
    await k2.ctx.close()
    // 9. 빈 단체방 줄 (근무자 문의 목록)
    const w9 = await page(U[1])
    await w9.p.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    const hi = w9.p.locator('[data-room-hi]').first()
    const th = sp(await hi.innerText().catch(() => ''))
    ok("9. 빈 단체방 '👋 아직 대화 없음 · 첫 인사 남기기'", th === '👋 아직 대화 없음 · 첫 인사 남기기', th)
    const a9 = await anim(hi.locator('span').first())
    ok('9. 손 0.25초 흔듦', a9.includes('hop') && a9.includes('0.25s'), a9)
    const cut = await hi.evaluate((e) => { const row = e.parentElement; return row ? row.scrollWidth > row.clientWidth + 1 : true }).catch(() => true)
    ok('9. 360px에서 안 잘림', !cut)
    ok('9. 360px 옆으로 넘침 없음', await noSide(w9.p))
    if (SHOTS) { await hi.scrollIntoViewIfNeeded().catch(() => {}); const bx = await hi.evaluate((e) => { const r = (e.closest('a') || e.parentElement).getBoundingClientRect(); return { y: r.y, h: r.height } }).catch(() => null); if (bx) await w9.p.screenshot({ path: `${SHOTS}/w-room-hi.png`, clip: { x: 0, y: Math.max(0, bx.y - 12), width: 360, height: Math.min(120, bx.h + 24) } }) }
    await w9.ctx.close()
  } catch (e) {
    ok('예외 없이 끝남', false, String(e && e.stack || e).slice(0, 300))
  } finally {
    await b.close()
    await cleanup()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
