// 묶음 652 (정기 개선 2026-12-27 21:35 UTC · KST 12/28 06:35)
// 기능(여러 회사가 함께 쓰기) · 회사 설정 '👀 근무자에게 이렇게 보여요' — 근무자가 회사 화면에서 보는 두 칩(지원 결과 답변 속도 · 급여 입금까지 걸린 날)을 같은 모양으로
//   - 답변이 하루 넘게 걸리면 주황 칩 + '답변이 하루 넘게 걸려요' 한 줄 · 기록이 적은 칸은 '기록 쌓는 중 · 3건부터'
//   - 내가 대표·관리자인 다른 회사 값도 줄로 (기록이 있는 회사만 · 내 회사가 아닌 회사는 안 보임 · 최고 관리자로 들러 본 회사에서는 이 회사 값만)
//   - 기록이 하나도 없고 다른 회사 값도 없으면 카드가 안 보임
// 기능(근무자 휴대폰) · 정산일 안내가 없는 근무: 마지막 근무일부터 '보통 n일'보다 3일 넘게 지났으면 '평소보다 n일 늦어요 · 물어보기 ›'
//   - 누르면 그 회사 문의함 + 첫 빠른 답 '급여가 아직 안 들어왔어요. 언제쯤 들어올까요?' · 물어본 뒤면 '✓ 물어봄 ›'
//   - 예전 흐린 한 줄('이 회사는 보통 근무 n일 뒤 입금해요')은 그대로 · 덜 늦었으면 예전과 똑같음
// 0.25초 톡 · 움직임 줄이기면 그냥 보임 · 360px 옆으로 안 밀림 · 칩 두 줄로 안 꺾임
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 끝나면 만든 자료 지움
// node scripts/qa/batch652.cjs <default 앱> <default 가짜> <shots>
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
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const oneLine = (loc) => loc.evaluate((e) => e.getClientRects().length === 1 && e.getBoundingClientRect().height < 30).catch(() => false)
const ASK_PAYWAIT = '급여가 아직 안 들어왔어요. 언제쯤 들어올까요?'
const N = 'bbbbbbbb-0000-4000-8000-000000065201' // 근무자652 (입금 전 근무)
const N2 = 'bbbbbbbb-0000-4000-8000-000000065202' // 기록용 근무자
const N3 = 'bbbbbbbb-0000-4000-8000-000000065203' // 기록용 근무자
const M = 'aaaaaaaa-0000-4000-8000-000000065201' // 첫째652·둘째652 대표
const Y = 'aaaaaaaa-0000-4000-8000-000000065202' // 셋째652 대표 (M의 회사 아님)
const Q = 'aaaaaaaa-0000-4000-8000-000000065203' // 넷째652 대표 (기록 없음)
const CO = (n) => `99999999-0000-4000-8000-00000006520${n}` // 첫째652 · 둘째652 · 셋째652 · 넷째652
const jid = (n) => `cccccccc-0000-4000-8000-0000000652${String(n).padStart(2, '0')}`
const aid = (n) => `11111111-0000-4000-8000-0000000652${String(n).padStart(2, '0')}`
const tid = (n) => `dddddddd-0000-4000-8000-0000000652${String(n).padStart(2, '0')}`
const mid = (n) => `eeeeeeee-0000-4000-8000-0000000652${String(n).padStart(2, '0')}`
const made = { att: [], app: [], job: [], msg: [] }

;(async () => {
  // 자정 근처는 피함 (날짜 계산)
  for (;;) { const m = kmin(); if (m >= 10 && m <= 1430) break; await wait(20e3) }
  const now = Date.now()
  const at = new Date(now - 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const att0 = ((await rest('attendance?limit=1')) ?? [])[0] ?? {}
  for (const [u, nm, ph] of [[N, '근무자652', '01065200001'], [N2, '기록652가', '01065200002'], [N3, '기록652나', '01065200003']]) {
    await rest('users', 'POST', { ...uw, id: u, name: nm, phone: ph, is_super: false, attendance: [], ratings: [] })
  }
  for (const [u, nm, ph] of [[M, '두회사대표652', '01065200011'], [Y, '남의회사652', '01065200012'], [Q, '새회사652', '01065200013']]) {
    await rest('users', 'POST', { ...ua, id: u, name: nm, phone: ph, is_super: false })
  }
  const names = ['첫째652', '둘째652', '셋째652', '넷째652']
  for (let i = 1; i <= 4; i++) await rest('companies', 'POST', { ...c1, id: CO(i), company_name: names[i - 1], verified: true, seal_image: null, business_no: null, join_code: `ZZZZ652${i}`, created_at: at })
  for (const [co, uid] of [[CO(1), M], [CO(2), M], [CO(3), Y], [CO(4), Q]]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role: 'owner', created_at: at })

  const mkJob = async (n, cid, title, dates, extra = {}) => {
    const job = { ...base, id: jid(n), company_id: cid, title, start_time: '09:00:00', end_time: '18:00:00', status: 'closed', audience: 'worker', event_name: null, conditions: [], day_times: null, pay_day: null, start_date: dates[0], end_date: dates[dates.length - 1], created_at: at, ...extra }
    await rest('jobs', 'POST', { ...job, applications: [{ status: 'approved' }] })
    made.job.push(job.id)
    return job
  }
  let an = 0
  // 지원 기록: replyMin = 지원부터 결과까지 몇 분 (null = 지원과 같은 때 → 답변 속도에 안 셈)
  const mkApp = async (job, user, replyMin = null, status = 'approved') => {
    an++
    const created = replyMin == null ? at : new Date(now - 20 * 864e5 - an * 60e3).toISOString()
    const decided = replyMin == null ? at : new Date(Date.parse(created) + replyMin * 60e3).toISOString()
    await rest('applications', 'POST', { ...wa, id: aid(an), user_id: user, job_id: job.id, company_id: job.company_id, status, available_dates: null, position: null, decided_at: decided, created_at: created, job })
    made.app.push(aid(an))
  }
  let tn = 0
  // 출퇴근 기록: work = 근무한 날(오늘 기준 며칠), paidAfter = 근무 뒤 며칠에 지급 표시 (null = 입금 전)
  const mkAtt = async (job, user, work, paidAfter) => {
    tn++
    const d = day(work)
    const row = { ...att0, id: tid(tn), job_id: job.id, user_id: user, company_id: job.company_id, work_date: d, clock_in: new Date(`${d}T09:00:00+09:00`).toISOString(), clock_out: new Date(`${d}T18:00:00+09:00`).toISOString(), adj_in: null, adj_out: null, source: 'app', note: null, confirmed: true, paid: paidAfter != null, paid_at: paidAfter != null ? `${day(work + paidAfter)}T05:00:00.000Z` : null }
    for (const k of ['sched_start', 'sched_end', 'ot_status', 'ot_by', 'ot_raise_minutes', 'status', 'sick', 'sick_reason']) if (k in row) row[k] = null
    if ('job' in row) row.job = (({ applications: _x, ...j }) => j)(job)
    if (row.user && typeof row.user === 'object') row.user = { ...row.user, id: user }
    await rest('attendance', 'POST', row)
    made.att.push(row.id)
  }

  // 회사별 지난 기록 — 답변 속도(분) · 입금까지 걸린 날
  //   첫째652: 답변 100·120·200분 → 120분(2시간) · 입금 2·2·3일 → 2일
  //   둘째652: 답변 30·30·40시간 → 30시간(2일, 하루 넘음) · 입금 10·10·11일 → 10일
  //   셋째652(M의 회사 아님): 답변 60·60·60분 · 입금 1·1·1일 → M 화면에 절대 안 보여야 함
  const p1 = await mkJob(1, CO(1), '첫째652 지난 행사', [day(-40), day(-30)])
  const p2 = await mkJob(2, CO(2), '둘째652 지난 행사', [day(-50), day(-40)])
  const p3 = await mkJob(3, CO(3), '셋째652 지난 행사', [day(-40), day(-30)])
  for (const [m, u, s] of [[100, N2, 'approved'], [120, N3, 'approved'], [200, N2, 'rejected']]) await mkApp(p1, u, m, s)
  for (const [m, u] of [[30 * 60, N2], [30 * 60, N3], [40 * 60, N2]]) await mkApp(p2, u, m)
  for (const u of [N2, N3, N2]) await mkApp(p3, u, 60)
  await mkAtt(p1, N2, -40, 2); await mkAtt(p1, N2, -35, 2); await mkAtt(p1, N3, -31, 3)
  await mkAtt(p2, N2, -50, 10); await mkAtt(p2, N2, -45, 10); await mkAtt(p2, N3, -41, 11)
  await mkAtt(p3, N2, -40, 1); await mkAtt(p3, N2, -35, 1); await mkAtt(p3, N3, -31, 1)

  // N의 입금 전 근무 (정산일 안내 없음) — 넣은 순서대로 '내 근무' 카드 3개
  //   u1 첫째652 10일 전 → 보통 2일 · 8일 늦음 → '물어보기'
  //   u2 첫째652 3일 전 → 1일 늦음 → 예전 흐린 한 줄만
  //   u3 둘째652 25일 전 → 보통 10일 · 15일 늦음 → '물어보기' (첫째652에 물어봐도 그대로)
  const u1 = await mkJob(11, CO(1), '첫째652 무대', [day(-10)]); await mkApp(u1, N); await mkAtt(u1, N, -10, null)
  const u2 = await mkJob(12, CO(1), '첫째652 주차', [day(-3)]); await mkApp(u2, N); await mkAtt(u2, N, -3, null)
  const u3 = await mkJob(13, CO(2), '둘째652 무대', [day(-25)]); await mkApp(u3, N); await mkAtt(u3, N, -25, null)
  // 회사별 자료 분리: 다른 근무자가 보낸 같은 문의 · 담당자가 내 대화에 쓴 같은 글 → 내 '물어봄'으로 안 셈
  let mn = 0
  for (const m of [{ thread_user_id: N2, sender_id: N2, from_admin: false }, { thread_user_id: N, sender_id: M, from_admin: true }]) {
    mn++
    await rest('messages', 'POST', { id: mid(mn), ...m, company_id: CO(1), job_id: u1.id, body: ASK_PAYWAIT, read_at: null, created_at: new Date(now - 600e3).toISOString() })
    made.msg.push(mid(mn))
  }

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) {
      const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
      if (company) cks.push({ name: 'hw_company', value: company, url: D })
      await ctx.addCookies(cks)
    }
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = async (p, name, loc) => {
    if (!SHOTS) return
    try {
      await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(450)
      await loc.screenshot({ path: path.join(SHOTS, `${name}.png`) })
    } catch {}
  }
  const settings = async (p) => { await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' }); await p.locator('[data-worker-view], #admins').first().waitFor({ timeout: 15000 }).catch(() => {}) }
  try {
    // ── 근무자: 내 근무 '근무 내역' 카드 ──
    const n = await page(N)
    await n.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const hc = (j) => n.locator(`[data-history-job="${j.id}"]`)
    await hc(u1).waitFor({ timeout: 15000 }).catch(() => {})
    const late1 = hc(u1).locator('[data-payday-late]')
    ok('내 근무: 첫째652 10일 전 → 평소보다 8일 늦어요 · 물어보기', (await late1.count()) === 1 && (await late1.getAttribute('data-payday-late')) === 'ask' && (await late1.getAttribute('data-payday-late-days')) === '8' && one(await late1.textContent()) === '평소보다 8일 늦어요 · 물어보기 ›', one(await late1.textContent().catch(() => '')))
    ok('물어보기 → 그 공고 문의 (ask=paywait)', /\/me\/chat\?job=cccccccc-0000-4000-8000-000000065211&ask=paywait$/.test((await late1.getAttribute('href').catch(() => '')) ?? ''), await late1.getAttribute('href').catch(() => ''))
    ok('예전 흐린 한 줄은 그대로 (보통 근무 2일 뒤)', one(await hc(u1).locator('[data-payday-typical]').textContent().catch(() => '')) === '💰 이 회사는 보통 근무 2일 뒤 입금해요')
    ok('덜 늦은 근무(1일)는 늦음 줄 없음 · 흐린 한 줄만', (await hc(u2).locator('[data-payday-late]').count()) === 0 && (await hc(u2).locator('[data-payday-typical]').count()) === 1)
    const late3 = hc(u3).locator('[data-payday-late]')
    ok('둘째652 25일 전 → 보통 10일 · 15일 늦어요', (await late3.getAttribute('data-payday-late').catch(() => null)) === 'ask' && (await late3.getAttribute('data-payday-late-days').catch(() => null)) === '15')
    ok('다른 사람이 보낸 문의 · 담당자 글은 내 물어봄으로 안 셈', (await late1.getAttribute('data-payday-late')) === 'ask')
    ok('늦음 줄 톡 0.25초', /pop/.test(await anim(late1)) && /0\.25s/.test(await anim(late1)), await anim(late1))
    ok('늦음 줄 한 줄 (360px)', await oneLine(late1), String(await late1.evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => '?')))
    ok('360px 옆으로 안 밀림 (내 근무)', await noSide(n))
    await shot(n, '1-me-late', hc(u1))

    // ── 지난 근무도 같은 줄 ──
    await n.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    await hc(u1).waitFor({ timeout: 15000 }).catch(() => {})
    ok('지난 근무: 첫째652 → 8일 늦어요 · 물어보기 · 둘째652 → 15일', (await hc(u1).locator('[data-payday-late]').getAttribute('data-payday-late-days').catch(() => null)) === '8' && (await hc(u3).locator('[data-payday-late]').getAttribute('data-payday-late-days').catch(() => null)) === '15')
    ok('지난 근무: 덜 늦은 근무는 늦음 줄 없음', (await hc(u2).count()) === 1 && (await hc(u2).locator('[data-payday-late]').count()) === 0)
    ok('360px 옆으로 안 밀림 (지난 근무)', await noSide(n))

    // ── 물어보기 → 문의함 첫 빠른 답 · 보내기 ──
    await n.goto(`${D}${await hc(u1).locator('[data-payday-late]').getAttribute('href')}`, { waitUntil: 'networkidle' })
    const lead = n.locator('[data-quick-lead]')
    await lead.waitFor({ timeout: 15000 }).catch(() => {})
    ok('문의함: 첫 빠른 답이 ‘급여가 아직 안 들어왔어요…’ ', one(await lead.textContent().catch(() => '')) === ASK_PAYWAIT, one(await lead.textContent().catch(() => '')))
    ok('첫 빠른 답 한 줄 (360px 두 줄로 안 꺾임)', (await lead.evaluate((e) => e.getBoundingClientRect().height < 44).catch(() => false)), String(await lead.evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => '?')))
    ok('다른 급여 빠른 답은 겹치지 않음', (await n.locator('[data-quick-replies] button').filter({ hasText: /^급여/ }).count()) === 0)
    ok('360px 옆으로 안 밀림 (문의함)', await noSide(n))
    await shot(n, '2-chat-lead', lead)
    await lead.click()
    await n.locator('button[type=submit][aria-label="보내기"]').click()
    await n.waitForTimeout(1500)
    const sent = ((await rest(`messages?thread_user_id=eq.${N}&from_admin=eq.false`)) ?? []).filter((m) => m.body === ASK_PAYWAIT)
    for (const m of sent) made.msg.push(m.id)
    ok('보낸 문의: 그 공고 · 그 회사로 저장', sent.length === 1 && sent[0].job_id === u1.id && sent[0].company_id === CO(1), JSON.stringify(sent.map((m) => [m.job_id === u1.id, m.company_id === CO(1)])))

    // ── 보낸 뒤 ──
    await n.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await hc(u1).waitFor({ timeout: 15000 }).catch(() => {})
    const asked = hc(u1).locator('[data-payday-late]')
    ok('보낸 뒤: ‘평소보다 8일 늦어요 · ✓ 물어봄’', (await asked.getAttribute('data-payday-late').catch(() => null)) === 'asked' && one(await asked.textContent().catch(() => '')) === '평소보다 8일 늦어요 · ✓ 물어봄 ›', one(await asked.textContent().catch(() => '')))
    ok('물어봄 → 그 회사 문의함', ((await asked.getAttribute('href').catch(() => '')) ?? '').endsWith(`/me/chat?co=${CO(1)}`))
    ok('둘째652 근무는 그대로 ‘물어보기’ (회사·공고별로 따로)', (await hc(u3).locator('[data-payday-late]').getAttribute('data-payday-late').catch(() => null)) === 'ask')
    await shot(n, '3-me-asked', hc(u1))

    // ── 움직임 줄이기 (근무자) ──
    const nr = await page(N, { reduce: true })
    await nr.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const rl = nr.locator(`[data-history-job="${u3.id}"] [data-payday-late]`)
    await rl.waitFor({ timeout: 10000 }).catch(() => {})
    ok('움직임 줄이기: 늦음 줄 그냥 보임', (await rl.count()) === 1 && /^none/.test(await anim(rl)), await anim(rl))

    // ── 관리자: 회사 설정 '👀 근무자에게 이렇게 보여요' ──
    const m = await page(M, { company: CO(1) })
    await settings(m)
    const card = m.locator('[data-worker-view]')
    ok('설정: 카드 있음 (첫째652)', (await card.count()) === 1)
    const rep = card.locator('[data-worker-view-reply]')
    const pay = card.locator('[data-worker-view-pay]')
    ok('지원 결과 답변: 보통 2시간 내 답변 (120분)', (await rep.getAttribute('data-worker-view-reply').catch(() => null)) === '120' && one(await rep.textContent().catch(() => '')) === '보통 2시간 내 답변', one(await rep.textContent().catch(() => '')))
    ok('급여 입금: 💰 보통 근무 2일 뒤 입금', (await pay.getAttribute('data-worker-view-pay').catch(() => null)) === '2' && one(await pay.textContent().catch(() => '')) === '💰 보통 근무 2일 뒤 입금', one(await pay.textContent().catch(() => '')))
    // 근무자가 회사 화면에서 보는 칩과 글이 똑같은지
    await n.goto(`${D}/community/company/${CO(1)}`, { waitUntil: 'networkidle' })
    await n.locator('[data-company-paydays]').first().waitFor({ timeout: 10000 }).catch(() => {})
    const wr = one(await n.locator('[data-company-reply]').first().textContent().catch(() => ''))
    const wp = one(await n.locator('[data-company-paydays]').first().textContent().catch(() => ''))
    ok('근무자 회사 화면 칩과 같은 글 (같은 계산)', wr === one(await rep.textContent().catch(() => '-')) && wp === one(await pay.textContent().catch(() => '-')), `${wr} / ${wp}`)
    ok('답변이 빠르면 주황 안내 없음', (await card.locator('[data-worker-view-hint]').count()) === 0)
    const sib2 = card.locator(`[data-worker-view-sib="${CO(2)}"]`)
    ok('내 다른 회사: 둘째652 · 답변 2일 · 입금 10일 뒤', (await sib2.count()) === 1 && (await sib2.locator('[data-worker-view-sib-reply]').getAttribute('data-worker-view-sib-reply')) === '1800' && (await sib2.locator('[data-worker-view-sib-pay]').getAttribute('data-worker-view-sib-pay')) === '10' && /답변 2일 · 입금 10일 뒤/.test(one(await sib2.textContent())), one(await sib2.textContent().catch(() => '')))
    ok('내 다른 회사: 하루 넘는 답변은 주황 글씨', /amber/.test((await sib2.locator('[data-worker-view-sib-reply]').getAttribute('class').catch(() => '')) ?? ''))
    ok('회사별 자료 분리: 내 회사 아닌 셋째652는 안 보임', (await card.locator(`[data-worker-view-sib="${CO(3)}"]`).count()) === 0 && !/셋째652/.test(one(await card.textContent())))
    ok('지금 회사(첫째652)는 다른 회사 줄에 안 나옴', (await card.locator(`[data-worker-view-sib="${CO(1)}"]`).count()) === 0)
    ok('칩 두 줄로 안 꺾임', (await oneLine(rep)) && (await oneLine(pay)))
    ok('칩 톡 0.25초', /pop/.test(await anim(rep)) && /0\.25s/.test(await anim(rep)), await anim(rep))
    ok('다른 회사 줄 0.25초 올라옴', /rise/.test(await anim(sib2)) && /0\.25s/.test(await anim(sib2)), await anim(sib2))
    ok('360px 옆으로 안 밀림 (설정)', await noSide(m))
    await shot(m, '4-settings-card', card)

    // 둘째652로 보면: 답변 2일 + 주황 안내 · 다른 회사 줄에 첫째652
    const m2 = await page(M, { company: CO(2) })
    await settings(m2)
    const card2 = m2.locator('[data-worker-view]')
    ok('둘째652 설정: 보통 2일 내 답변 (주황) + 안내 한 줄', (await card2.locator('[data-worker-view-reply]').getAttribute('data-worker-view-reply').catch(() => null)) === '1800' && /amber/.test((await card2.locator('[data-worker-view-reply]').getAttribute('class').catch(() => '')) ?? '') && one(await card2.locator('[data-worker-view-hint]').textContent().catch(() => '')) === '답변이 하루 넘게 걸려요 · 빨리 답하면 지원이 늘어요')
    ok('안내 한 줄 (360px 두 줄로 안 꺾임)', (await card2.locator('[data-worker-view-hint]').evaluate((e) => e.getBoundingClientRect().height < 34).catch(() => false)), String(await card2.locator('[data-worker-view-hint]').evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => '?')))
    ok('둘째652 설정: 다른 회사 줄에 첫째652만', (await card2.locator(`[data-worker-view-sib="${CO(1)}"]`).count()) === 1 && (await card2.locator('[data-worker-view-sib]').count()) === 1)
    ok('360px 옆으로 안 밀림 (둘째652 설정)', await noSide(m2))
    await shot(m2, '5-settings-slow', card2)

    // 남의 회사 대표 Y: 셋째652 값만 · 다른 회사 줄 없음
    const y = await page(Y, { company: CO(3) })
    await settings(y)
    const cy = y.locator('[data-worker-view]')
    ok('셋째652 대표: 보통 1시간 내 답변 · 근무 1일 뒤 · 다른 회사 줄 없음', (await cy.locator('[data-worker-view-reply]').getAttribute('data-worker-view-reply').catch(() => null)) === '60' && (await cy.locator('[data-worker-view-pay]').getAttribute('data-worker-view-pay').catch(() => null)) === '1' && (await cy.locator('[data-worker-view-sibs]').count()) === 0 && !/첫째652|둘째652/.test(one(await cy.textContent().catch(() => ''))))
    // M이 hw_company를 남의 회사로 바꿔도 그 회사 값은 안 보임
    const mf = await page(M, { company: CO(3) })
    await settings(mf)
    const cf = mf.locator('[data-worker-view]')
    ok('쿠키를 남의 회사로 바꿔도 셋째652 값 안 보임', (await cf.locator('[data-worker-view-reply]').getAttribute('data-worker-view-reply').catch(() => null)) !== '60' && (await cf.locator(`[data-worker-view-sib="${CO(3)}"]`).count()) === 0)
    // 최고 관리자가 들러 본 회사: 이 회사 값만
    const a = await page(A, { company: CO(1) })
    await settings(a)
    const ca = a.locator('[data-worker-view]')
    ok('최고 관리자로 들러 봄: 첫째652 값만 · 다른 회사 줄 없음', (await ca.locator('[data-worker-view-reply]').getAttribute('data-worker-view-reply').catch(() => null)) === '120' && (await ca.locator('[data-worker-view-sibs]').count()) === 0)
    // 기록이 없는 새 회사: 카드 없음
    const q = await page(Q, { company: CO(4) })
    await settings(q)
    ok('기록 없는 새 회사: 카드 안 보임', (await q.locator('main').count()) === 1 && (await q.locator('[data-worker-view]').count()) === 0)

    // ── 움직임 줄이기 (관리자) ──
    const mr = await page(M, { company: CO(1), reduce: true })
    await settings(mr)
    const rr = mr.locator('[data-worker-view-reply]')
    const rs = mr.locator(`[data-worker-view-sib="${CO(2)}"]`)
    ok('움직임 줄이기: 칩·줄 그냥 보임', /^none/.test(await anim(rr)) && /^none/.test(await anim(rs)), `${await anim(rr)} / ${await anim(rs)}`)
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message.slice(0, 300))
  } finally {
    await b.close()
    // ── 정리 ──
    for (const id of made.msg) await rest(`messages?id=eq.${id}`, 'DELETE').catch(() => {})
    for (const u of [N, N2]) await rest(`messages?thread_user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const id of made.att) await rest(`attendance?id=eq.${id}`, 'DELETE').catch(() => {})
    for (const id of made.app) await rest(`applications?id=eq.${id}`, 'DELETE').catch(() => {})
    for (const id of made.job) await rest(`jobs?id=eq.${id}`, 'DELETE').catch(() => {})
    for (const u of [M, Y, Q]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, N2, N3, M, Y, Q]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (let i = 1; i <= 4; i++) await rest(`companies?id=eq.${CO(i)}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch652: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
