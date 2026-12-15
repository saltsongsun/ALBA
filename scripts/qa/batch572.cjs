// ✏️ 묶음 572 (사용자 요청 2026-12-15 "7일이상고용이 아니면 주휴수당 15시간 이상 일해도 주휴수당 대상이 아닌거 아니야" → "대상 판단에 조건을 넣어줘") — 새 파일
// 주휴 요건 ③: 근로 관계(그 회사 근로자 공고의 계약 기간 = 공고 시작일~종료일, 하루도 비지 않고 이어지면 이어 붙임)가
//   7일 이상이고 그 주 일요일까지 이어져야 주휴 대상 · 못 채우면 '짧은 계약' (주휴 없음 · 정산에 안 붙음)
//  · 짧은: 월~수 3일 공고 24시간 개근 → '짧은 계약' · '계약 3일 (M/D~M/D) · 7일 미만' · 정산 탭·명세서에 주휴 없음
//  · 긴: 월~일 공고(근무일 월·화·수) 24시간 개근 → '주휴 대상' 49,536원 · 정산 탭 '주휴 +49,536원' · 명세서 같은 금액
//  · 이어진: 월~수 공고 + 목~일 공고(근무일 목) 32시간 → 이어 붙여 7일 → 66,048원 (마지막 근무일 공고에)
//  · 일요일 전 끝: 지난 금~이번 목 7일 공고(근무일 월~목) → '짧은 계약' · 'M/D에 계약 끝 · 그 주 일요일 전'
//  · 다음 주와 이어짐: 금~일 공고 + 다음 주 월~목 공고 → 이어 붙여 7일 · 그 주 일요일 뒤까지 → 대상 (앞뒤 6일 공고도 읽음)
//  · 두 회사: 우리 회사 월~수 + 다른 회사 목~일 → 우리 회사는 '짧은 계약' (다른 회사 계약은 안 이어 붙임) · 다른 회사 화면엔 우리 회사 사람 없음
//  · 확정 전 미리 보기: 하루짜리 공고 둘(16시간) → 지원자 탭·대시보드 '짧은 계약 · 주휴 없음'(흐리게) · 한 번 누르면 바로 확정 (주휴 경고 없음)
//    월~일 공고(근무일 월) + 화 공고 대기 → '확정하면 주휴 대상 · 약 33,024원' 그대로 · 주간 화면 '확정하면 주휴 대상 1명'에 이 사람만
//  · 주간 화면 계산 방법에 7일 줄 · 360px 옆으로 안 밀림
// node scripts/qa/batch572.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5720000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2)
const U = Array.from({ length: 9 }, (_, i) => id('bbbbbbbb', i + 1)) // U[1]..U[8]
const NAME = { [U[1]]: '짧은계약572', [U[2]]: '긴계약572', [U[3]]: '이어진572', [U[4]]: '일요일전572', [U[5]]: '다음주이어짐572', [U[6]]: '두회사572', [U[7]]: '하루둘572', [U[8]]: '주간계약572' }
const JID = Object.fromEntries(['S1', 'L1', 'A1', 'A2', 'E1', 'N1', 'N2', 'X1', 'X2', 'P1', 'P2', 'P3'].map((k, i) => [k, id('cccccccc', i + 1)]))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const weekStart = (d) => addDays(d, -((new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7))
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const thisWeek = weekStart(today)
const W0 = addDays(thisWeek, -7) // 다 지난 주 (월)
const NEXT = addDays(thisWeek, 7) // 다음 주 (월)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const won = (n) => `${n.toLocaleString('ko-KR')}원`

;(async () => {
  const at = new Date(Date.now() - 30 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw

  // ── 준비 ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '다른회사572', verified: true, join_code: null, created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: A, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of U.entries()) if (n > 0) await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `010572000${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, careers: [], bank_account_enc: null, created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 10, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], gps_required: false, created_at: at }
  const full = {}
  const mkJob = async (k, co, title, s, e, status = 'closed') => {
    await rest('jobs', 'POST', { ...jb, ...pay, id: JID[k], company_id: co, company: { company_name: co === C1 ? c1.company_name : '다른회사572' }, title, created_by: A, status, start_date: s, end_date: e, start_time: '09:00:00', end_time: '18:00:00' })
    full[k] = (await rest(`jobs?id=eq.${JID[k]}`))[0]
  }
  await mkJob('S1', C1, '짧은 행사572', W0, addDays(W0, 2))
  await mkJob('L1', C1, '한 주 계약572', W0, addDays(W0, 6))
  await mkJob('A1', C1, '앞 공고572', W0, addDays(W0, 2))
  await mkJob('A2', C1, '뒤 공고572', addDays(W0, 3), addDays(W0, 6))
  await mkJob('E1', C1, '목요일 끝572', addDays(W0, -3), addDays(W0, 3))
  await mkJob('N1', C1, '주말 공고572', addDays(W0, 4), addDays(W0, 6))
  await mkJob('N2', C1, '이번 주 공고572', thisWeek, addDays(thisWeek, 3), 'open')
  await mkJob('X1', C1, '우리 회사 앞572', W0, addDays(W0, 2))
  await mkJob('X2', C2, '다른 회사 뒤572', addDays(W0, 3), addDays(W0, 6))
  await mkJob('P1', C1, '다음 주 월572', NEXT, NEXT, 'open')
  await mkJob('P2', C1, '다음 주 화572', addDays(NEXT, 1), addDays(NEXT, 1), 'open')
  await mkJob('P3', C1, '다음 주 한 주572', NEXT, addDays(NEXT, 6), 'open')
  let an = 0
  const app = (uid, k, status = 'approved', dates = null) =>
    rest('applications', 'POST', {
      id: id('eeeeeeee', ++an), company_id: full[k].company_id, job_id: JID[k], user_id: uid, status, available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null,
      decided_at: status === 'approved' ? at : null, created_at: new Date(Date.now() - an * 60e3).toISOString(), job: full[k], user: { id: uid, name: NAME[uid], phone: '01057200099', photo_at: null, member_type: 'worker' },
    })
  let tn = 0
  const att = (uid, k, date) =>
    rest('attendance', 'POST', {
      id: id('dddddddd', ++tn), company_id: full[k].company_id, job_id: JID[k], user_id: uid, work_date: date,
      clock_in: kst(date, '09:00'), clock_out: kst(date, '18:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null,
      in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
  const d = (n) => addDays(W0, n)
  // 짧은: 월~수 3일
  await app(U[1], 'S1'); for (const n of [0, 1, 2]) await att(U[1], 'S1', d(n))
  // 긴: 월~일 공고 · 근무일 월·화·수
  await app(U[2], 'L1', 'approved', [d(0), d(1), d(2)]); for (const n of [0, 1, 2]) await att(U[2], 'L1', d(n))
  // 이어진: 월~수 + 목~일(근무일 목)
  await app(U[3], 'A1'); await app(U[3], 'A2', 'approved', [d(3)])
  for (const n of [0, 1, 2]) await att(U[3], 'A1', d(n))
  await att(U[3], 'A2', d(3))
  // 일요일 전 끝: 지난 금~이번 목 (근무일 이번 월~목)
  await app(U[4], 'E1', 'approved', [d(0), d(1), d(2), d(3)]); for (const n of [0, 1, 2, 3]) await att(U[4], 'E1', d(n))
  // 다음 주와 이어짐: 금~일 + 다음 주 월~목
  await app(U[5], 'N1'); await app(U[5], 'N2'); for (const n of [4, 5, 6]) await att(U[5], 'N1', d(n))
  // 두 회사: 우리 회사 월~수 + 다른 회사 목~일
  await app(U[6], 'X1'); await app(U[6], 'X2'); for (const n of [0, 1, 2]) await att(U[6], 'X1', d(n))
  // 확정 전 미리 보기 (다음 주)
  await app(U[7], 'P1'); await app(U[7], 'P2', 'applied')
  await app(U[8], 'P3', 'approved', [NEXT]); await app(U[8], 'P2', 'applied')

  const b = await chromium.launch()
  const errs = []
  const pg = async (uid, extra = []) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...extra])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const wide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
  const ap = await pg(A)

  // ── 1. 주간 화면 (지난 주) ──
  await ap.goto(`${D}/admin/weekly?w=${W0}`)
  await ap.locator('[data-weekly-person]').first().waitFor({ timeout: 20000 }).catch(() => {})
  // ✏️ 정기 개선 2026-12-15 18:35: 고칠 날 없는 '짧은 계약' 줄이 2명 이상이면 목록 아래에 접혀 있음 → 먼저 펼치고 읽음 (예전: 바로 읽음)
  const briefFold = ap.locator('[data-weekly-brief-fold]')
  if (await briefFold.count()) { await briefFold.locator('summary').click(); await ap.waitForTimeout(400) }
  const person = (uid) => ap.locator('[data-weekly-person]', { hasText: NAME[uid] }).first()
  const rowOf = async (uid) => ({ st: await person(uid).getAttribute('data-status').catch(() => ''), t: one(await person(uid).innerText().catch(() => '')), amt: await person(uid).locator('[data-weekly-amount]').count().catch(() => -1) })
  const r1 = await rowOf(U[1])
  ok(`짧은(3일 24시간): '짧은 계약' · '계약 3일 (${md(d(0))}~${md(d(2))}) · 7일 미만' · 금액 없음`, r1.st === 'brief' && r1.t.includes('짧은 계약') && r1.t.includes(`24시간 · 계약 3일 (${md(d(0))}~${md(d(2))}) · 7일 미만`) && r1.amt === 0, JSON.stringify(r1))
  const r2 = await rowOf(U[2])
  ok("긴(월~일 계약 · 24시간): '주휴 대상' 49,536원", r2.st === 'eligible' && r2.t.includes('주휴 대상') && r2.t.includes(won(49536)), JSON.stringify(r2))
  const r3 = await rowOf(U[3])
  ok("이어진(월~수 + 목~일 · 32시간): '주휴 대상' 66,048원 · 공고 2개", r3.st === 'eligible' && r3.t.includes(won(66048)) && r3.t.includes('공고 2개'), JSON.stringify(r3))
  const r4 = await rowOf(U[4])
  ok(`일요일 전 끝(7일 계약 · ${md(d(3))} 끝): '짧은 계약' · '${md(d(3))}에 계약 끝 · 그 주 일요일 전'`, r4.st === 'brief' && r4.t.includes(`${md(d(3))}에 계약 끝 · 그 주 일요일 전`) && r4.amt === 0, JSON.stringify(r4))
  const r5 = await rowOf(U[5])
  ok("다음 주와 이어짐(금~일 + 다음 주 월~목): '주휴 대상' 49,536원 (앞뒤 6일 공고까지 읽어 이어 붙임)", r5.st === 'eligible' && r5.t.includes(won(49536)), JSON.stringify(r5))
  const r6 = await rowOf(U[6])
  ok("두 회사(우리 월~수 + 다른 회사 목~일): 우리 회사는 '짧은 계약 · 계약 3일' (다른 회사 계약은 안 이어 붙임)", r6.st === 'brief' && r6.t.includes('계약 3일') && !r6.t.includes('다른 회사 뒤572'), JSON.stringify(r6))
  const order = await ap.locator('[data-weekly-person]').evaluateAll((els) => els.map((e) => e.dataset.status))
  ok('정렬: 대상 먼저 · 짧은 계약은 맨 아래', order.indexOf('brief') > order.lastIndexOf('eligible') && order.slice(order.indexOf('brief')).every((s) => s === 'brief'), order.join(','))
  ok('주휴수당 칸 = 49,536 + 66,048 + 49,536 = 165,120원 (짧은 계약은 0)', (await ap.locator('[data-weekly-tiles] [data-value]').nth(1).getAttribute('data-value')) === '165120')
  const badge = person(U[1]).locator('span.rounded-full', { hasText: '짧은 계약' }).first()
  ok("'짧은 계약' 칩은 흐린 글자(초록 아님)", await badge.evaluate((el) => !/emerald/.test(el.className) && /text-mute/.test(el.className)).catch(() => false))
  await ap.locator('[data-weekly-rule] summary').click()
  await ap.waitForTimeout(400) // 접힌 칸 열림 효과(0.28s) 뒤에 읽음
  ok("계산 방법에 '7일 이상 · 그 주 일요일까지' 줄", (await ap.locator('[data-weekly-rule]').evaluate((el) => el.open)) && one(await ap.locator('[data-weekly-rule-contract]').textContent().catch(() => '')).includes('7일 이상이고 그 주 일요일까지'))
  ok('360px: 주간 화면 옆으로 안 밀림', await wide(ap))
  if (SHOTS) await ap.locator('[data-weekly-people]').screenshot({ path: `${SHOTS}/572-weekly-brief.png` }).catch(() => {})

  // ── 2. 정산 탭 · 명세서 ──
  const payRow = async (k, uid) => {
    await ap.goto(`${D}/admin/jobs/${JID[k]}?tab=pay`)
    await ap.locator('[data-pay-summary]').waitFor({ timeout: 15000 }).catch(() => {})
    return one(await ap.locator('tr', { hasText: NAME[uid] }).first().innerText().catch(() => ''))
  }
  ok('짧은: 정산 탭에 주휴 없음', !(await payRow('S1', U[1])).includes('주휴'))
  const p2 = await payRow('L1', U[2])
  ok("긴: 정산 탭 '주휴 +49,536원'", p2.includes(`주휴 +${won(49536)}`), p2)
  ok('이어진: 앞 공고 정산엔 주휴 없음', !(await payRow('A1', U[3])).includes('주휴'))
  const p3 = await payRow('A2', U[3])
  ok("이어진: 마지막 근무일 공고(뒤 공고) 정산 '주휴 +66,048원'", p3.includes(`주휴 +${won(66048)}`), p3)
  ok('일요일 전 끝: 정산 탭에 주휴 없음', !(await payRow('E1', U[4])).includes('주휴'))
  const p5 = await payRow('N1', U[5])
  ok("다음 주와 이어짐: '주휴 +49,536원'", p5.includes(`주휴 +${won(49536)}`), p5)
  ok('두 회사: 우리 회사 정산에 주휴 없음', !(await payRow('X1', U[6])).includes('주휴'))
  if (SHOTS) await ap.screenshot({ path: `${SHOTS}/572-pay.png` }).catch(() => {})
  const slip = async (p, k, uid) => {
    await p.goto(`${D}/print/payslip/${JID[k]}/${uid}`)
    await p.locator('.print-sheet').first().waitFor({ timeout: 15000 }).catch(() => {})
    return one(await p.locator('.print-sheet').first().innerText().catch(() => ''))
  }
  const sp2 = await pg(U[2])
  ok('긴: 근무자 본인 명세서에 주휴수당 49,536원', (await slip(sp2, 'L1', U[2])).includes('49,536'))
  const sp1 = await pg(U[1])
  ok('짧은: 근무자 본인 명세서에 주휴수당 없음', !(await slip(sp1, 'S1', U[1])).includes('주휴수당'))

  // ── 3. 확정 전 미리 보기 (다음 주) ──
  await ap.goto(`${D}/admin`)
  await ap.locator('#pending').waitFor({ timeout: 15000 }).catch(() => {})
  const dash = (uid) => ap.locator('#pending .card', { hasText: NAME[uid] }).first().locator('[data-weekly-impact]')
  const d7 = dash(U[7])
  ok("대시보드: 하루 공고 둘(16시간) → '짧은 계약 · 주휴 없음' (흐리게)", one(await d7.innerText().catch(() => '')) === '짧은 계약 · 주휴 없음' && (await d7.getAttribute('data-weekly-impact')) === 'brief' && (await d7.evaluate((el) => /text-mute/.test(el.className)).catch(() => false)))
  ok("대시보드: 월~일 계약 + 화 → '확정하면 주휴 대상'", one(await dash(U[8]).innerText().catch(() => '')).includes('확정하면 주휴 대상'))
  ok('360px: 대시보드 옆으로 안 밀림', await wide(ap))
  await ap.goto(`${D}/admin/weekly?w=${NEXT}`)
  const ex = ap.locator('[data-weekly-extra]')
  await ex.waitFor({ timeout: 15000 }).catch(() => {})
  const exT = one(await ex.innerText().catch(() => ''))
  ok("주간 화면: '확정하면 주휴 대상 1명' = 주간계약만 (하루둘은 짧은 계약이라 빠짐)", exT.includes('확정하면 주휴 대상 1명') && exT.includes(NAME[U[8]]) && !exT.includes(NAME[U[7]]) && exT.includes(won(33024)), exT)
  await ap.goto(`${D}/admin/jobs/${JID.P2}?tab=apps`)
  await ap.locator('[data-weekly-impact]').first().waitFor({ timeout: 15000 }).catch(() => {})
  const card = (uid) => ap.locator('.card', { has: ap.getByRole('link', { name: NAME[uid], exact: true }) }).first()
  const c7 = card(U[7]).locator('[data-weekly-impact]')
  ok("지원자 탭: 하루둘 '짧은 계약 · 주휴 없음' · title에 '계약 2일'(월·화 하루 공고 둘이 이어 붙음)·'7일 이상'", one(await c7.innerText().catch(() => '')) === '짧은 계약 · 주휴 없음' && (await c7.getAttribute('data-weekly-impact')) === 'brief' && /계약 2일.*7일 이상/.test((await c7.getAttribute('title')) ?? ''), (await c7.getAttribute('title').catch(() => '')) ?? '')
  ok("지원자 탭: 주간계약 '확정하면 주휴 대상 · 약 33,024원'", one(await card(U[8]).locator('[data-weekly-impact]').innerText().catch(() => '')) === `확정하면 주휴 대상 · 약 ${won(33024)}`)
  ok("요약 줄: '확정하면 주휴 대상 1명 · 약 33,024원'", one(await ap.locator('[data-weekly-impact-summary]').innerText().catch(() => '')).includes(`확정하면 주휴 대상 1명 · 약 ${won(33024)}`))
  ok('360px: 지원자 탭 옆으로 안 밀림', await wide(ap))
  if (SHOTS) await card(U[7]).screenshot({ path: `${SHOTS}/572-apps-brief.png` }).catch(() => {})
  // 하루둘: 주휴 경고 없이 한 번에 확정 · 주간계약: '주휴 대상이 돼요 · 확정?' 한 번 더 (예전 그대로)
  const b8 = await card(U[8]).getByRole('button', { name: '확정', exact: true }).elementHandle()
  await b8.click()
  await ap.waitForTimeout(300)
  ok("주간계약: 첫 누름 '주휴 대상이 돼요 · 확정?' (예전 그대로)", (await b8.innerText().catch(() => '')) === '주휴 대상이 돼요 · 확정?')
  const b7 = card(U[7]).getByRole('button', { name: '확정', exact: true })
  await b7.click()
  await ap.waitForTimeout(2500)
  const s7 = (await rest(`applications?job_id=eq.${JID.P2}`)).find((a) => a.user_id === U[7])
  ok('하루둘: 주휴 경고 없이 한 번 누르면 확정', s7?.status === 'approved', s7?.status)

  // ── 4. 다른 회사로 바꾸면 그 회사 사람만 (자료 분리) ──
  const cp = await pg(A, [{ name: 'hw_company', value: C2, url: D }])
  await cp.goto(`${D}/admin/weekly?w=${W0}`)
  await cp.locator('[data-weekly]').waitFor({ timeout: 15000 }).catch(() => {})
  const cT = one(await cp.locator('[data-weekly-people]').innerText().catch(() => ''))
  ok("다른 회사 화면: 두회사만 ('계약 4일' 짧은 계약) · 우리 회사 사람(짧은계약·긴계약…)은 없음", cT.includes(NAME[U[6]]) && cT.includes('계약 4일') && ![1, 2, 3, 4, 5].some((i) => cT.includes(NAME[U[i]])), cT)

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
