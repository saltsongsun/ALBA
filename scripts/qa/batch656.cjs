// ✏️ 새 파일 · 묶음 656 (정기 개선 2026-12-28 03:35 KST)
// ① 관리자 문의 대화(근무자) 이름 아래 '지급 전 n일 · 행사명 (외 n개)' 한 줄 (+ 정산 예정일 지났으면 빨간 둘째 줄 · 돈 문의에 아직 답 안 했으면 노란 줄)
//    → 누르면 그 공고 정산 탭에서 그 사람 '미지급' 버튼으로 ('↑ 눌러서 지급 완료로' + 버튼 테두리 한 번)
//    → 지급 완료로 바꾸면 '✓ 대화로 돌아가기 ›' → 대화방 (남은 미지급 공고로 줄이 바뀜 · '급여는 지급했어요' 답장 제안)
// ② 회사 간 자료 분리: 다른 회사 미지급은 안 보임 · 다른 회사 관리자는 정산 표·안내 못 봄 · 지급 끝난 사람·근무 중인 사람은 줄 없음
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 번호·계좌 없음 · 끝나면 만든 자료 지움
// node scripts/qa/batch656.cjs <default 앱> <default 가짜> <shots>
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
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
const attOf = async (id) => ((await rest(`attendance?id=eq.${id}`)) ?? [])[0]
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

const N1 = 'bbbbbbbb-0000-4000-8000-000000065601' // 가656 (첫째656 · 미지급 공고 2개: 예정일 지난 정리656 1일 + 둘째일656 2일 · 급여 문의)
const N2 = 'bbbbbbbb-0000-4000-8000-000000065602' // 나656 (첫째656 · 다 지급함)
const N3 = 'bbbbbbbb-0000-4000-8000-000000065603' // 다656 (첫째656엔 글만 · 미지급은 둘째656에만)
const N4 = 'bbbbbbbb-0000-4000-8000-000000065604' // 라656 (첫째656 · 지금 근무 중 · 퇴근 안 찍힘)
const M = 'aaaaaaaa-0000-4000-8000-000000065601' // 첫째656 대표
const M2 = 'aaaaaaaa-0000-4000-8000-000000065602' // 둘째656 대표 (다른 회사)
const CO = '99999999-0000-4000-8000-000000065601'
const CO2 = '99999999-0000-4000-8000-000000065602'
const J1 = 'cccccccc-0000-4000-8000-000000065601' // 정리656 (끝남 · 지급일 '행사 종료 후 1일' → 지남)
const J3 = 'cccccccc-0000-4000-8000-000000065603' // 둘째일656 (어제 끝남 · '행사 종료 후 7일' → 아직)
const J2 = 'cccccccc-0000-4000-8000-000000065602' // 둘째회사656 (둘째656 공고)
const aid = (n) => `11111111-0000-4000-8000-0000000656${String(n).padStart(2, '0')}`
const tid = (n) => `dddddddd-0000-4000-8000-0000000656${String(n).padStart(2, '0')}`
const made = { att: [], app: [], msg: [] }
const at = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const PAYWAIT = '급여가 아직 안 들어왔어요. 언제쯤 들어올까요?'
const PAIDREPLY = '급여는 지급했어요. 통장을 확인해 주세요.'
const NAMES = { [N1]: '가656', [N2]: '나656', [N3]: '다656', [N4]: '라656' }

;(async () => {
  const now = Date.now()
  const madeAt = new Date(now - 6 * 864e5).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const att0 = ((await rest('attendance?limit=1')) ?? [])[0] ?? {}
  for (const u of [N1, N2, N3, N4]) await rest('users', 'POST', { ...uw, id: u, name: NAMES[u], phone: null, is_super: false, attendance: [], ratings: [], careers: [], bank_name: null, bank_account_enc: null, account_holder: null, member_type: 'worker' })
  await rest('users', 'POST', { ...ua, id: M, name: '대표656', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘대표656', phone: null, is_super: false })
  await rest('companies', 'POST', { ...c1, id: CO, company_name: '첫째656', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6561', created_at: madeAt })
  await rest('companies', 'POST', { ...c1, id: CO2, company_name: '둘째656', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6562', created_at: madeAt })
  await rest('company_members', 'POST', { company_id: CO, user_id: M, role: 'owner', created_at: madeAt })
  await rest('company_members', 'POST', { company_id: CO2, user_id: M2, role: 'owner', created_at: madeAt })
  const mkJob = (id, co, title, s, e, payDay) => ({ ...base, id, company_id: co, title, start_time: '10:00:00', end_time: '19:00:00', status: 'closed', audience: 'worker', event_name: null, conditions: [], day_times: null, pay_day: payDay, pay_type: 'hourly', hourly_wage: 10000, daily_wage: null, break_mode: 'none', break_minutes: 0, round_unit: 1, early_clamp: false, premium_enabled: false, allowance: 0, headcount: 5, start_date: s, end_date: e, created_at: madeAt })
  const job1 = mkJob(J1, CO, '정리656', day(-4), day(-4), '행사 종료 후 1일')
  const job3 = mkJob(J3, CO, '둘째일656', day(-2), day(-1), '행사 종료 후 7일')
  const job2 = mkJob(J2, CO2, '둘째회사656', day(-2), day(-2), '행사 종료 후 1일')
  const jobT = { ...mkJob('cccccccc-0000-4000-8000-000000065604', CO, '오늘656', day(0), day(0), null), status: 'open' }
  for (const jb of [job1, job3, job2, jobT]) await rest('jobs', 'POST', { ...jb, applications: [{ status: 'approved' }] })
  let an = 0
  for (const [u, jb, co] of [[N1, job1, CO], [N1, job3, CO], [N2, job1, CO], [N3, job2, CO2], [N4, jobT, CO]]) {
    an++
    const user = wa.user && typeof wa.user === 'object' ? { ...wa.user, id: u, name: NAMES[u], phone: null, birth_date: null, bank_name: null, bank_account_enc: null, account_holder: null, careers: [] } : undefined
    await rest('applications', 'POST', { ...wa, id: aid(an), user_id: u, job_id: jb.id, company_id: co, status: 'approved', held_at: null, available_dates: null, message: null, position: null, decided_at: madeAt, created_at: madeAt, job: jb, ...(user ? { user } : {}) })
    made.app.push(aid(an))
  }
  const mkAtt = async (n, user, jb, co, d, extra = {}) => {
    const row = { ...att0, id: tid(n), job_id: jb.id, user_id: user, company_id: co, work_date: d, clock_in: at(d, '10:00'), clock_out: at(d, '19:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, source: 'app', note: null, confirmed: true, paid: false, paid_at: null, ...extra }
    for (const k of ['sched_start', 'sched_end', 'ot_status', 'ot_by', 'ot_raise_minutes', 'status', 'sick', 'sick_reason']) if (k in row) row[k] = null
    if ('ot_minutes' in row) row.ot_minutes = 0
    if ('job' in row) row.job = jb
    if (row.user && typeof row.user === 'object') row.user = { ...row.user, id: user, name: NAMES[user], phone: null, bank_name: null, bank_account_enc: null, account_holder: null }
    await rest('attendance', 'POST', row)
    made.att.push(row.id)
  }
  await mkAtt(1, N1, job1, CO, day(-4))
  await mkAtt(2, N1, job3, CO, day(-2))
  await mkAtt(3, N1, job3, CO, day(-1))
  await mkAtt(4, N2, job1, CO, day(-4), { paid: true, paid_at: new Date(now - 864e5).toISOString() })
  await mkAtt(5, N3, job2, CO2, day(-2))
  await mkAtt(6, N4, jobT, CO, day(0), { clock_in: new Date(now - 3600e3).toISOString(), clock_out: null })
  const userOf = (u) => ({ id: u, name: NAMES[u], phone: null, photo_at: null, member_type: 'worker' })
  const msg = async (id, u, co, jb, body, min) => {
    await rest('messages', 'POST', { id, thread_user_id: u, sender_id: u, from_admin: false, company_id: co, job_id: jb?.id ?? null, job: jb ? { id: jb.id, title: jb.title } : null, body, read_at: ago(min - 2), created_at: ago(min), user: userOf(u) })
    made.msg.push(id)
  }
  await msg(6560001, N1, CO, job1, PAYWAIT, 20)
  await msg(6560002, N2, CO, null, '다음 행사도 있나요?', 18)
  await msg(6560003, N3, CO, null, '안녕하세요 지원하고 싶어요', 16)
  await msg(6560004, N4, CO, null, '조금 늦을 것 같아요', 14)

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, co, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: co, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    p.on('dialog', (dl) => dl.accept().catch(() => {}))
    return p
  }
  const payRow = (p, name) => p.locator('[data-pay-row]', { hasText: name })
  const lineOf = async (p, uid) => {
    await p.goto(`${D}/admin/chat/${uid}`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(300)
    const l = p.locator('[data-thread-pay]')
    const n = await l.count()
    return { n, l, text: n ? one(await l.first().textContent()) : '', kind: n ? await l.first().getAttribute('data-thread-pay') : null, href: n ? await l.first().getAttribute('href') : null }
  }

  try {
    // ── A. 대화방 이름 아래 '지급 전' 줄
    const m = await page(M, CO)
    const a = await lineOf(m, N1)
    ok("가656 대화: '지급 전' 줄 1개", a.n === 1, JSON.stringify(a.text))
    ok("예정일 지난 공고 먼저: '지급 전 1일 · 정리656 외 1개'", a.text.startsWith('지급 전 1일 · 정리656 외 1개'), a.text)
    const late = m.locator('[data-thread-pay] [data-pay-late]')
    ok("둘째 줄 빨강 '정산 예정일 지남 · M/D(요일)'", a.kind === 'late' && (await late.count()) === 1 && /^정산 예정일 지남 · \d{1,2}\/\d{1,2}\(.\)$/.test(one(await late.textContent())), one(await late.textContent().catch(() => '')))
    ok("오른쪽 '정산 ›'", a.text.endsWith('정산 ›'), a.text)
    ok('누르면 그 공고 정산 탭 · 그 사람 (?tab=pay&pay=)', a.href === `/admin/jobs/${J1}?tab=pay&pay=${N1}`, a.href)
    ok('돈 문의에 아직 답 안 함 → 줄이 노랗게', (await m.locator('[data-thread-pay][data-pay-asked-line]').count()) === 1 && /amber/.test((await a.l.getAttribute('class')) ?? ''))
    ok('줄이 떠오름 0.25초', /^rise 0\.25s/.test(await anim(a.l)), await anim(a.l))
    ok('첫 줄은 한 줄 (360px)', await m.locator('[data-thread-pay] [data-pay-due]').evaluate((e) => e.getBoundingClientRect().height < 22))
    ok('360px 옆으로 안 밀림 (대화방)', await noSide(m))
    if (SHOTS) await m.locator('[data-thread-pay]').screenshot({ path: `${SHOTS}/a1-line.png` }).catch(() => {})

    // 대조: 지급 끝난 나656 · 근무 중(퇴근 안 찍힘) 라656 · 둘째656에만 미지급이 있는 다656 → 줄 없음
    const b2 = await lineOf(m, N2)
    ok('다 지급한 나656: 줄 없음', b2.n === 0, b2.text)
    const b4 = await lineOf(m, N4)
    ok('근무 중이라 퇴근 안 찍힌 라656: 줄 없음', b4.n === 0, b4.text)
    const b3 = await lineOf(m, N3)
    ok('다른 회사(둘째656)에만 미지급이 있는 다656: 첫째656 대화엔 줄 없음 (회사 분리)', b3.n === 0, b3.text)

    // ── B. 누르면 정산 탭 그 사람 '미지급' 버튼으로
    await lineOf(m, N1)
    await m.evaluate(() => {
      window.__land = []
      new MutationObserver((ms) => {
        for (const x of ms) if (x.attributeName === 'data-pay-land' && x.target.hasAttribute('data-pay-land')) { const s = getComputedStyle(x.target); window.__land.push({ name: s.animationName, dur: s.animationDuration, text: x.target.textContent.trim() }) }
      }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['data-pay-land'] })
    })
    await m.locator('[data-thread-pay]').click()
    await m.waitForURL(/tab=pay&pay=/, { timeout: 15000 }).catch(() => {})
    const hint = m.locator('[data-pay-paid-hint]')
    await hint.waitFor({ timeout: 15000 }).catch(() => {})
    ok("정산 탭: 가656 지급 칸에 '↑ 눌러서 지급 완료로'", (await payRow(m, '가656').locator('[data-pay-paid-hint]').count()) === 1 && one(await hint.textContent()) === '↑ 눌러서 지급 완료로')
    ok("안내는 그 사람 줄에만 (1개) · '미지급으로' 안내는 없음", (await hint.count()) === 1 && (await m.locator('[data-pay-unpay-hint]').count()) === 0)
    ok('안내 글 톡 0.25초', /^pop 0\.25s/.test(await anim(hint)), await anim(hint))
    await m.waitForFunction(() => window.__land && window.__land.length > 0, null, { timeout: 5000 }).catch(() => {})
    const land = await m.evaluate(() => (window.__land ?? [])[0] ?? null).catch(() => null)
    ok("'미지급' 버튼 테두리가 한 번 퍼짐 (flash-ring 0.3초)", land?.name === 'flash-ring' && land?.dur === '0.3s' && land?.text === '미지급', JSON.stringify(land))
    await m.waitForTimeout(900)
    const pos = await hint.evaluate((e) => {
      const cell = e.closest('td'), row = cell.closest('tr'), wrap = row.closest('[data-pay-table]')
      const c = cell.getBoundingClientRect(), pin = row.querySelector('td').getBoundingClientRect(), w = wrap.getBoundingClientRect(), r = row.getBoundingClientRect()
      return { scrolled: wrap.scrollLeft, cl: Math.round(c.left), cr: Math.round(c.right), pin: Math.round(pin.right), wr: Math.round(w.right), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight }
    })
    ok('표가 옆으로 밀려 지급 칸이 이름 칸 바로 오른쪽에 · 그 줄이 화면 안', pos.scrolled > 0 && pos.cl >= pos.pin - 1 && pos.cr <= pos.wr + 1 && pos.top >= 0 && pos.bottom <= pos.vh, JSON.stringify(pos))
    ok('360px 옆으로 안 밀림 (정산 탭 안내)', await noSide(m))
    if (SHOTS) await m.locator('[data-pay-table]').screenshot({ path: `${SHOTS}/b1-pay-land.png` }).catch(() => {})

    // ── C. 지급 완료로 → '✓ 대화로 돌아가기 ›'
    await payRow(m, '가656').locator('form button', { hasText: '미지급' }).first().click()
    await m.waitForTimeout(400)
    const again = payRow(m, '가656').locator('form button', { hasText: '계좌 없음' })
    if ((await again.count()) > 0) await again.first().click()
    const back = m.locator('[data-pay-chat-back]')
    await back.waitFor({ timeout: 15000 }).catch(() => {})
    const a1 = await attOf(tid(1))
    ok('누르면 그 공고 기록이 지급 완료', a1 && a1.paid === true)
    const a2 = await attOf(tid(2))
    ok('다른 공고(둘째일656) 기록은 그대로 미지급', a2 && a2.paid === false)
    ok("'✓ 대화로 돌아가기 ›' → 그 대화", (await payRow(m, '가656').locator('[data-pay-chat-back]').count()) === 1 && one(await back.textContent()) === '✓ 대화로 돌아가기 ›' && (await back.getAttribute('href')) === `/admin/chat/${N1}`)
    ok('돌아가기 톡 0.25초 · 안내 사라짐', /^pop 0\.25s/.test(await anim(back)) && (await m.locator('[data-pay-paid-hint]').count()) === 0, await anim(back))
    ok('360px 옆으로 안 밀림 (지급 뒤)', await noSide(m))
    if (SHOTS) await m.locator('[data-pay-table]').screenshot({ path: `${SHOTS}/c1-pay-back.png` }).catch(() => {})
    const paidMsg = ((await rest(`messages?thread_user_id=eq.${N1}`)) ?? []).filter((x) => x.from_admin && x.body.startsWith('💸 급여 지급'))
    paidMsg.forEach((x) => made.msg.push(x.id))

    // ── D. 대화로 돌아가면: 남은 미지급 공고로 줄이 바뀜 · 노란 줄 끝 · '급여는 지급했어요' 답장 제안
    await back.click()
    await m.waitForURL(new RegExp(`/admin/chat/${N1}`), { timeout: 15000 }).catch(() => {})
    await m.locator('[data-thread-pay]').first().waitFor({ timeout: 15000 }).catch(() => {})
    const d1 = m.locator('[data-thread-pay]')
    const dt = one(await d1.first().textContent().catch(() => ''))
    ok("돌아온 대화: 줄이 남은 공고로 '지급 전 2일 · 둘째일656' (예정일 전이라 빨간 줄 없음)", dt.startsWith('지급 전 2일 · 둘째일656') && !dt.includes('외') && (await d1.first().getAttribute('data-thread-pay')) === 'due' && (await m.locator('[data-pay-late]').count()) === 0, dt)
    ok('지급 알림이 간 뒤라 노란 줄 아님', (await m.locator('[data-pay-asked-line]').count()) === 0)
    ok('줄 주소도 남은 공고로', (await d1.first().getAttribute('href')) === `/admin/jobs/${J3}?tab=pay&pay=${N1}`)
    ok(`답장 제안 '${PAIDREPLY}'`, (await m.locator('button', { hasText: PAIDREPLY }).count()) >= 1)

    // ── E. 다른 회사 관리자: 자기 회사 미지급만
    const m2 = await page(M2, CO2)
    const e3 = await lineOf(m2, N3)
    ok("둘째656 대표 · 다656 대화: 자기 회사 공고 '지급 전 1일 · 둘째회사656'", e3.n === 1 && e3.text.startsWith('지급 전 1일 · 둘째회사656') && e3.href === `/admin/jobs/${J2}?tab=pay&pay=${N3}`, JSON.stringify(e3))
    ok('둘째656 쪽엔 첫째656 문의가 없으니 노란 줄 아님', (await m2.locator('[data-pay-asked-line]').count()) === 0)
    await m2.goto(`${D}/admin/jobs/${J3}?tab=pay&pay=${N1}`, { waitUntil: 'networkidle' })
    ok('다른 회사가 첫째656 공고 주소(+pay)를 열어도 정산 표·안내 안 보임', (await m2.locator('[data-pay-row]').count()) === 0 && (await m2.locator('[data-pay-paid-hint], [data-pay-chat-back]').count()) === 0)

    // ── F. 잘못된 값 · 평소 정산 탭
    await m.goto(`${D}/admin/jobs/${J3}?tab=pay&pay=not-a-uuid`, { waitUntil: 'networkidle' })
    ok('잘못된 주소 값은 무시 (안내 없음 · 표는 보임)', (await m.locator('[data-pay-paid-hint], [data-pay-chat-back]').count()) === 0 && (await m.locator('[data-pay-row]').count()) >= 1)
    await m.goto(`${D}/admin/jobs/${J3}?tab=pay`, { waitUntil: 'networkidle' })
    ok('평소 정산 탭엔 안내 없음', (await m.locator('[data-pay-paid-hint], [data-pay-chat-back], [data-pay-unpay-hint]').count()) === 0)
    await m.goto(`${D}/admin/jobs/${J3}?tab=pay&pay=${N2}`, { waitUntil: 'networkidle' })
    ok('이 공고에 없는 사람으로 열면 안내 없음', (await m.locator('[data-pay-paid-hint], [data-pay-chat-back]').count()) === 0)

    // ── G. 움직임 줄이기: 줄 떠오름 없음 · 버튼은 노란 테두리만
    const r = await page(M, CO, { reduce: true })
    const g = await lineOf(r, N1)
    ok('움직임 줄이기: 줄 떠오름 없음', g.n === 1 && (await anim(g.l)).startsWith('none'), await anim(g.l))
    const rSeen = r.waitForSelector('[data-pay-land]', { state: 'attached', timeout: 15000 }).then((h) => h.evaluate((e) => { const s = getComputedStyle(e); return { name: s.animationName, outline: s.outlineStyle } })).catch(() => null)
    await r.goto(`${D}/admin/jobs/${J3}?tab=pay&pay=${N1}`, { waitUntil: 'domcontentloaded' })
    const rh = r.locator('[data-pay-paid-hint]')
    await rh.waitFor({ timeout: 15000 }).catch(() => {})
    const rl = await rSeen
    ok('움직임 줄이기: 버튼 퍼짐 없음 · 노란 테두리만', rl?.name === 'none' && rl?.outline === 'solid', JSON.stringify(rl))
    ok('움직임 줄이기: 안내 글 톡 없음', (await anim(rh)).startsWith('none'), await anim(rh))

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    for (const u of [N1, N2, N3, N4]) await rest(`messages?thread_user_id=eq.${u}`, 'DELETE')
    for (const id of made.msg) await rest(`messages?id=eq.${id}`, 'DELETE')
    for (const id of made.att) await rest(`attendance?id=eq.${id}`, 'DELETE')
    for (const id of made.app) await rest(`applications?id=eq.${id}`, 'DELETE')
    for (const id of [J1, J2, J3, 'cccccccc-0000-4000-8000-000000065604']) await rest(`jobs?id=eq.${id}`, 'DELETE')
    for (const co of [CO, CO2]) {
      await rest(`company_members?company_id=eq.${co}`, 'DELETE')
      await rest(`companies?id=eq.${co}`, 'DELETE')
    }
    for (const u of [N1, N2, N3, N4, M, M2]) await rest(`users?id=eq.${u}`, 'DELETE')
    await b.close()
  }
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
