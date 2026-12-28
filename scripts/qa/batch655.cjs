// ✏️ 새 파일 · 묶음 655 (정기 개선 2026-12-28 02:35 KST)
// ① 근무자 '평소보다 n일 늦어요 · 물어보기'로 보낸 '급여가 아직 안 들어왔어요. 언제쯤 들어올까요?'도 관리자 쪽에서 '급여 문의'로:
//    문의함 빨간 '급여 문의' → 지급하면 '✓ 지급함' · 대화방 사과 답장 제안 · 정산 탭 이름 아래 '💬 급여 문의'
//    대조: 평범한 문의는 그대로 · 다른 회사 관리자는 못 봄 (회사·공고별)
// ② 출석 체크 탭 '🔒 지급 완료된 기록이에요 · 정산 탭 ›' → 정산 탭 그 사람 지급 칸으로 (줄·칸으로 밀어 줌 + '↑ 눌러서 미지급으로' + 버튼 테두리 한 번)
//    미지급으로 바꾸면 '기록 고치러 가기 ›' → 그날 그 사람 기록 칸 (저장하면 정산 탭으로) · 움직임 줄이기면 노란 테두리만
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 번호·계좌 없음 · 끝나면 만든 자료 지움
// node scripts/qa/batch655.cjs <default 앱> <default 가짜> <shots>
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

const N1 = 'bbbbbbbb-0000-4000-8000-000000065501' // 가655 (확정 · 지급 완료 기록)
const N2 = 'bbbbbbbb-0000-4000-8000-000000065502' // 나655 (확정 · 지급 전 · '급여가 아직 안 들어왔어요…' 문의)
const N3 = 'bbbbbbbb-0000-4000-8000-000000065503' // 다655 (확정 · 지급 전 · 평범한 문의)
const M = 'aaaaaaaa-0000-4000-8000-000000065501' // 첫째655 대표
const M2 = 'aaaaaaaa-0000-4000-8000-000000065502' // 둘째655 대표 (다른 회사)
const CO = '99999999-0000-4000-8000-000000065501'
const CO2 = '99999999-0000-4000-8000-000000065502'
const J1 = 'cccccccc-0000-4000-8000-000000065501'
const J2 = 'cccccccc-0000-4000-8000-000000065502' // 둘째655 공고 (나655도 일함 · 지급 전)
const aid = (n) => `11111111-0000-4000-8000-0000000655${String(n).padStart(2, '0')}`
const tid = (n) => `dddddddd-0000-4000-8000-0000000655${String(n).padStart(2, '0')}`
const made = { att: [], app: [], msg: [] }
const at = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const PAYWAIT = '급여가 아직 안 들어왔어요. 언제쯤 들어올까요?'
const SORRY = '늦어져서 죄송해요. 바로 확인해서 입금해 드릴게요.'
const NAMES = { [N1]: '가655', [N2]: '나655', [N3]: '다655' }

;(async () => {
  const now = Date.now()
  const madeAt = new Date(now - 3 * 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const att0 = ((await rest('attendance?limit=1')) ?? [])[0] ?? {}
  for (const u of [N1, N2, N3]) await rest('users', 'POST', { ...uw, id: u, name: NAMES[u], phone: null, is_super: false, attendance: [], ratings: [], careers: [], bank_name: null, bank_account_enc: null, account_holder: null })
  await rest('users', 'POST', { ...ua, id: M, name: '대표655', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘대표655', phone: null, is_super: false })
  await rest('companies', 'POST', { ...c1, id: CO, company_name: '첫째655', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6551', created_at: madeAt })
  await rest('companies', 'POST', { ...c1, id: CO2, company_name: '둘째655', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6552', created_at: madeAt })
  await rest('company_members', 'POST', { company_id: CO, user_id: M, role: 'owner', created_at: madeAt })
  await rest('company_members', 'POST', { company_id: CO2, user_id: M2, role: 'owner', created_at: madeAt })
  const y = day(-1)
  const mkJob = (id, co, title) => ({ ...base, id, company_id: co, title, start_time: '10:00:00', end_time: '19:00:00', status: 'open', audience: 'worker', event_name: null, conditions: [], day_times: null, pay_day: null, pay_type: 'hourly', hourly_wage: 10000, daily_wage: null, break_mode: 'none', break_minutes: 0, round_unit: 1, early_clamp: false, premium_enabled: false, allowance: 0, headcount: 5, start_date: day(-1), end_date: day(2), created_at: madeAt })
  const job = mkJob(J1, CO, '정리655')
  const job2 = mkJob(J2, CO2, '둘째행사655')
  await rest('jobs', 'POST', { ...job, applications: [{ status: 'approved' }] })
  await rest('jobs', 'POST', { ...job2, applications: [{ status: 'approved' }] })
  let an = 0
  for (const [u, jb, co] of [[N1, job, CO], [N2, job, CO], [N3, job, CO], [N2, job2, CO2]]) {
    an++
    const user = wa.user && typeof wa.user === 'object' ? { ...wa.user, id: u, name: NAMES[u], phone: null, birth_date: null, bank_name: null, bank_account_enc: null, account_holder: null, careers: [] } : undefined
    await rest('applications', 'POST', { ...wa, id: aid(an), user_id: u, job_id: jb.id, company_id: co, status: 'approved', held_at: null, available_dates: null, message: null, position: null, decided_at: madeAt, created_at: madeAt, job: jb, ...(user ? { user } : {}) })
    made.app.push(aid(an))
  }
  const mkAtt = async (n, user, jb, co, extra = {}) => {
    const row = { ...att0, id: tid(n), job_id: jb.id, user_id: user, company_id: co, work_date: y, clock_in: at(y, '10:00'), clock_out: at(y, '19:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, source: 'app', note: null, confirmed: true, paid: false, paid_at: null, ...extra }
    for (const k of ['sched_start', 'sched_end', 'ot_status', 'ot_by', 'ot_raise_minutes', 'status', 'sick', 'sick_reason']) if (k in row) row[k] = null
    if ('ot_minutes' in row) row.ot_minutes = 0
    if ('job' in row) row.job = jb
    if (row.user && typeof row.user === 'object') row.user = { ...row.user, id: user, name: NAMES[user], phone: null, bank_name: null, bank_account_enc: null, account_holder: null }
    await rest('attendance', 'POST', row)
    made.att.push(row.id)
  }
  await mkAtt(1, N1, job, CO, { paid: true, paid_at: new Date(now - 3600e3).toISOString() })
  await mkAtt(2, N2, job, CO)
  await mkAtt(3, N3, job, CO)
  await mkAtt(4, N2, job2, CO2)
  // 근무자 글: 나655 '급여가 아직 안 들어왔어요…'(첫째655 · 정리655) / 다655 평범한 문의 / 나655가 둘째655에도 평범한 글
  const userOf = (u) => ({ id: u, name: NAMES[u], phone: null, photo_at: null, member_type: 'worker' })
  const msg = async (id, u, co, jb, body, min) => {
    await rest('messages', 'POST', { id, thread_user_id: u, sender_id: u, from_admin: false, company_id: co, job_id: jb?.id ?? null, job: jb ? { id: jb.id, title: jb.title } : null, body, read_at: ago(min - 2), created_at: ago(min), user: userOf(u) })
    made.msg.push(id)
  }
  await msg(6550001, N2, CO, job, PAYWAIT, 20)
  await msg(6550002, N3, CO, job, '주차할 곳이 있나요?', 15)
  await msg(6550003, N2, CO2, null, '안녕하세요 다음 행사도 할 수 있을까요?', 12)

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
  const tagOf = async (p, uid) => {
    const row = p.locator(`[data-inbox-row="${uid}"]`)
    await row.waitFor({ timeout: 15000 }).catch(() => {})
    const tg = row.locator('[data-inbox-tag]')
    const has = (await tg.count()) > 0
    return { row: await row.count(), text: has ? one(await tg.first().textContent()) : '', kind: has ? await tg.first().getAttribute('data-inbox-tag') : null }
  }
  const payRow = (p, name) => p.locator('[data-pay-row]', { hasText: name })

  try {
    // ── A. 근무자 '급여가 아직 안 들어왔어요…' → 관리자 쪽 '급여 문의'
    const m = await page(M, CO)
    await m.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    const t2 = await tagOf(m, N2)
    ok("문의함: '급여가 아직 안 들어왔어요…'가 빨간 '급여 문의'", t2.text === '급여 문의' && t2.kind === 'urgent', JSON.stringify(t2))
    const t3 = await tagOf(m, N3)
    ok("대조: 평범한 문의(주차)는 '급여 문의' 아님", t3.row === 1 && t3.text !== '급여 문의', JSON.stringify(t3))
    ok('360px 옆으로 안 밀림 (문의함)', await noSide(m))
    if (SHOTS) await m.locator(`[data-inbox-row="${N2}"]`).screenshot({ path: `${SHOTS}/a1-inbox-ask.png` }).catch(() => {})
    await m.goto(`${D}/admin/chat/${N2}`, { waitUntil: 'networkidle' })
    const sorry = m.locator('button', { hasText: SORRY })
    await sorry.first().waitFor({ timeout: 10000 }).catch(() => {})
    ok("대화방: 맨 앞 답장 제안 '늦어져서 죄송해요. 바로 확인해서 입금해 드릴게요.'", (await sorry.count()) === 1)
    ok("예전 '정산 예정일은 …' 제안 대신 사과 답장", (await m.locator('button', { hasText: '정산 예정일은' }).count()) === 0)
    if (SHOTS) await sorry.first().screenshot({ path: `${SHOTS}/a2-thread-sorry.png` }).catch(() => {})
    await m.goto(`${D}/admin/jobs/${J1}?tab=pay`, { waitUntil: 'networkidle' })
    const asked = m.locator('[data-pay-asked]')
    await asked.first().waitFor({ timeout: 10000 }).catch(() => {})
    ok("정산 탭: 나655 이름 아래 '💬 급여 문의' → 그 대화", (await payRow(m, '나655').locator('[data-pay-asked]').count()) === 1 && one(await asked.first().textContent()) === '💬 급여 문의' && (await asked.first().getAttribute('href')) === `/admin/chat/${N2}`)
    ok("평범한 문의를 한 다655·지급 끝난 가655엔 없음", (await asked.count()) === 1)
    ok('평소 정산 탭엔 미지급 안내 없음', (await m.locator('[data-pay-unpay-hint], [data-pay-unpaid-back]').count()) === 0)

    // 다른 회사: 둘째655 대표는 첫째655 문의를 못 봄 · 둘째655 공고 정산 탭엔 '급여 문의' 없음
    const m2 = await page(M2, CO2)
    await m2.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    const o2 = await tagOf(m2, N2)
    ok("다른 회사 문의함: 나655 줄은 그 회사 글만 · '급여 문의' 아님", o2.row === 1 && o2.text !== '급여 문의', JSON.stringify(o2))
    ok('다른 회사 문의함에 다655(첫째655에만 씀) 없음', (await m2.locator(`[data-inbox-row="${N3}"]`).count()) === 0)
    await m2.goto(`${D}/admin/jobs/${J2}?tab=pay`, { waitUntil: 'networkidle' })
    await payRow(m2, '나655').first().waitFor({ timeout: 10000 }).catch(() => {})
    ok("다른 회사 정산 탭: 나655 줄은 있지만 '급여 문의' 없음", (await payRow(m2, '나655').count()) === 1 && (await m2.locator('[data-pay-asked]').count()) === 0)
    await m2.goto(`${D}/admin/jobs/${J1}?tab=pay&unpay=${N1}&date=${y}`, { waitUntil: 'networkidle' })
    ok('다른 회사가 첫째655 공고 주소(+unpay)를 열어도 정산 표·안내 안 보임', (await m2.locator('[data-pay-row]').count()) === 0 && (await m2.locator('[data-pay-unpay-hint]').count()) === 0)

    // 나655 지급 완료 → '✓ 지급함' · 정산 탭 '급여 문의' 사라짐
    const payBtn = payRow(m, '나655').locator('form button', { hasText: '미지급' }).first()
    await payBtn.click()
    await m.waitForTimeout(400)
    const again = payRow(m, '나655').locator('form button', { hasText: '계좌 없음' })
    if ((await again.count()) > 0) await again.first().click()
    await m.waitForLoadState('networkidle')
    await m.waitForTimeout(800)
    const paidMsg = ((await rest(`messages?thread_user_id=eq.${N2}`)) ?? []).filter((x) => x.from_admin && x.body.startsWith('💸 급여 지급') && x.job_id === J1)
    paidMsg.forEach((x) => made.msg.push(x.id))
    ok('지급 완료하면 그 공고 급여 지급 알림이 감', paidMsg.length === 1 && paidMsg[0].company_id === CO)
    await m.goto(`${D}/admin/jobs/${J1}?tab=pay`, { waitUntil: 'networkidle' })
    ok("지급하면 정산 탭 '급여 문의' 사라짐", (await m.locator('[data-pay-asked]').count()) === 0)
    await m.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    const t2b = await tagOf(m, N2)
    ok("문의함: 지급 뒤 '✓ 지급함'(초록)", t2b.text === '✓ 지급함' && t2b.kind === 'paid', JSON.stringify(t2b))
    if (SHOTS) await m.locator(`[data-inbox-row="${N2}"]`).screenshot({ path: `${SHOTS}/a3-inbox-paid.png` }).catch(() => {})

    // ── B. 출석 체크 탭 '🔒 지급 완료 · 정산 탭 ›' → 그 사람 지급 칸
    await m.goto(`${D}/admin/jobs/${J1}?tab=att&date=${y}&fix=${N1}#att-${N1}`, { waitUntil: 'networkidle' })
    const lock = m.locator(`[data-att-row="${N1}"] [data-att-paid-lock]`)
    await lock.waitFor({ timeout: 10000 }).catch(() => {})
    const lockA = lock.locator('a')
    ok("잠금 줄 '정산 탭 ›' 주소에 그 사람·그날", ((await lockA.getAttribute('href').catch(() => '')) ?? '').endsWith(`/admin/jobs/${J1}?tab=pay&unpay=${N1}&date=${y}`))
    // 버튼에 data-pay-land가 붙는 순간을 기록 (화면 안에서 지켜봄 · 붙은 시각·애니메이션)
    await m.evaluate(() => {
      window.__land = []
      window.__t0 = performance.now()
      new MutationObserver((ms) => {
        for (const x of ms) if (x.attributeName === 'data-pay-land' && x.target.hasAttribute('data-pay-land')) { const s = getComputedStyle(x.target); window.__land.push({ name: s.animationName, dur: s.animationDuration, text: x.target.textContent.trim(), at: Math.round(performance.now() - window.__t0) }) }
      }).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['data-pay-land'] })
    })
    await lockA.click()
    await m.waitForURL(/unpay=/, { timeout: 15000 }).catch(() => {})
    const hint = m.locator('[data-pay-unpay-hint]')
    await hint.waitFor({ timeout: 15000 }).catch(() => {})
    ok("정산 탭: 가655 지급 칸에 '↑ 눌러서 미지급으로'", (await payRow(m, '가655').locator('[data-pay-unpay-hint]').count()) === 1 && one(await hint.textContent()) === '↑ 눌러서 미지급으로')
    ok('안내는 그 사람 줄에만 (1개)', (await hint.count()) === 1)
    ok('안내 글 톡 나타남 0.25초', /^pop 0\.25s/.test(await anim(hint)), await anim(hint))
    await m.waitForFunction(() => window.__land && window.__land.length > 0, null, { timeout: 5000 }).catch(() => {})
    const land = await m.evaluate(() => (window.__land ?? [])[0] ?? null).catch(() => null)
    ok("'지급완료' 버튼 테두리가 한 번 퍼짐 (flash-ring 0.3초)", land?.name === 'flash-ring' && land?.dur === '0.3s' && land?.text === '지급완료', JSON.stringify(land))
    await m.waitForTimeout(900)
    ok('테두리 표시는 잠깐 뒤 사라짐', (await m.locator('[data-pay-land]').count()) === 0)
    const pos = await hint.evaluate((e) => {
      const cell = e.closest('td'), row = cell.closest('tr'), wrap = row.closest('[data-pay-table]')
      const c = cell.getBoundingClientRect(), pin = row.querySelector('td').getBoundingClientRect(), w = wrap.getBoundingClientRect(), r = row.getBoundingClientRect()
      return { scrolled: wrap.scrollLeft, cl: Math.round(c.left), cr: Math.round(c.right), pin: Math.round(pin.right), wr: Math.round(w.right), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight }
    })
    ok('표가 옆으로 밀려 지급 칸이 이름 칸 바로 오른쪽에 보임', pos.scrolled > 0 && pos.cl >= pos.pin - 1 && pos.cr <= pos.wr + 1 && pos.cl - pos.pin <= 40, JSON.stringify(pos))
    ok('그 줄이 화면 안에 보임', pos.top >= 0 && pos.bottom <= pos.vh, JSON.stringify(pos))
    ok('360px 옆으로 안 밀림 (정산 탭 안내)', await noSide(m))
    ok('지급 칸 안내가 한 줄', await hint.evaluate((e) => e.getClientRects().length === 1 && e.getBoundingClientRect().height < 26))
    if (SHOTS) await m.locator('[data-pay-table]').screenshot({ path: `${SHOTS}/b1-pay-land.png` }).catch(() => {})

    // 눌러서 미지급으로 → '기록 고치러 가기 ›' → 출석 체크 탭 그 사람 (저장하면 정산 탭으로)
    await payRow(m, '가655').locator('form button', { hasText: '지급완료' }).first().click()
    const back = m.locator('[data-pay-unpaid-back]')
    await back.waitFor({ timeout: 15000 }).catch(() => {})
    const a1 = await attOf(tid(1))
    ok('누르면 그 기록이 미지급이 됨', a1 && a1.paid === false)
    ok("미지급으로 바뀌면 '기록 고치러 가기 ›' (그날 그 사람 · 정산 탭에서 옴)", (await payRow(m, '가655').locator('[data-pay-unpaid-back]').count()) === 1 && one(await back.textContent()) === '기록 고치러 가기 ›' && (await back.getAttribute('href')) === `/admin/jobs/${J1}?tab=att&date=${y}&fix=${N1}&from=pay#att-${N1}`)
    ok("'미지급' 버튼으로 바뀜 · 안내 사라짐", (await payRow(m, '가655').locator('form button', { hasText: '미지급' }).count()) === 1 && (await m.locator('[data-pay-unpay-hint]').count()) === 0)
    ok('기록 고치러 가기 톡 0.25초', /^pop 0\.25s/.test(await anim(back)), await anim(back))
    ok('360px 옆으로 안 밀림 (미지급 뒤)', await noSide(m))
    if (SHOTS) await m.locator('[data-pay-table]').screenshot({ path: `${SHOTS}/b2-pay-back.png` }).catch(() => {})
    await back.click()
    await m.waitForURL(/tab=att/, { timeout: 15000 }).catch(() => {})
    const edit = m.locator(`[data-att-row="${N1}"] form[data-att-edit]`)
    await edit.waitFor({ timeout: 15000 }).catch(() => {})
    ok('출석 체크 탭: 이제 고치는 칸이 열림 (잠금 없음)', (await edit.count()) === 1 && (await m.locator(`[data-att-row="${N1}"] [data-att-paid-lock]`).count()) === 0)
    ok('저장하면 정산 탭으로 돌아가게 (back=pay)', (await edit.locator('input[name="back"][value="pay"]').count()) === 1)

    // 다른 날짜·다른 사람 주소, 일부만 지급된 경우: 안내 없음
    await m.goto(`${D}/admin/jobs/${J1}?tab=pay&unpay=${N3}&date=${y}`, { waitUntil: 'networkidle' })
    await m.waitForTimeout(500)
    ok("지급 전 사람(다655)으로 열면: '↑ 눌러서 미지급으로' 없음 · '기록 고치러 가기'는 그날 미지급이라 보임", (await m.locator('[data-pay-unpay-hint]').count()) === 0 && (await payRow(m, '다655').locator('[data-pay-unpaid-back]').count()) === 1)
    await m.goto(`${D}/admin/jobs/${J1}?tab=pay&unpay=${N1}&date=${day(-5)}`, { waitUntil: 'networkidle' })
    ok("그날 기록이 없는 날짜면 '기록 고치러 가기' 없음", (await m.locator('[data-pay-unpaid-back]').count()) === 0)
    await m.goto(`${D}/admin/jobs/${J1}?tab=pay&unpay=not-a-uuid&date=xx`, { waitUntil: 'networkidle' })
    ok('잘못된 주소 값은 무시 (안내 없음 · 오류 없음)', (await m.locator('[data-pay-unpay-hint], [data-pay-unpaid-back]').count()) === 0 && (await m.locator('[data-pay-row]').count()) >= 3)

    // 움직임 줄이기: 톡·퍼짐 없이 노란 테두리만 잠깐
    await rest(`attendance?id=eq.${tid(1)}`, 'PATCH', { paid: true, paid_at: new Date().toISOString() })
    const r = await page(M, CO, { reduce: true })
    const rSeen = r.waitForSelector('[data-pay-land]', { state: 'attached', timeout: 15000 }).then((h) => h.evaluate((e) => { const s = getComputedStyle(e); return { name: s.animationName, outline: s.outlineStyle } })).catch(() => null)
    await r.goto(`${D}/admin/jobs/${J1}?tab=pay&unpay=${N1}&date=${y}`, { waitUntil: 'domcontentloaded' })
    const rh = r.locator('[data-pay-unpay-hint]')
    await rh.waitFor({ timeout: 15000 }).catch(() => {})
    const rl = await rSeen
    ok('움직임 줄이기: 버튼 퍼짐 없음 · 노란 테두리만', rl?.name === 'none' && rl?.outline === 'solid', JSON.stringify(rl))
    ok('움직임 줄이기: 안내 글 톡 없음', (await anim(rh)).startsWith('none'), await anim(rh))
    await r.waitForTimeout(1800)
    ok('움직임 줄이기: 테두리도 잠깐 뒤 사라짐', (await r.locator('[data-pay-land]').count()) === 0)
    const rpos = await rh.evaluate((e) => { const c = e.closest('td').getBoundingClientRect(), row = e.closest('tr'), pin = row.querySelector('td').getBoundingClientRect(), w = row.closest('[data-pay-table]').getBoundingClientRect(); return c.left >= pin.right - 1 && c.right <= w.right + 1 })
    ok('움직임 줄이기: 지급 칸은 바로 보이는 자리로', rpos)

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    for (const u of [N1, N2, N3]) await rest(`messages?thread_user_id=eq.${u}`, 'DELETE')
    for (const id of made.msg) await rest(`messages?id=eq.${id}`, 'DELETE')
    for (const id of made.att) await rest(`attendance?id=eq.${id}`, 'DELETE')
    for (const id of made.app) await rest(`applications?id=eq.${id}`, 'DELETE')
    for (const id of [J1, J2]) await rest(`jobs?id=eq.${id}`, 'DELETE')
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
