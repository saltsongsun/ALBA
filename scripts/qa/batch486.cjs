// 묶음 486 (정기 개선 2026-12-05 01:36 KST)
// 기능 · 관리자 문의 대화: 근무자의 '💳 계좌 변경' 알림이 마지막 글이면 답장 제안이 '정산 예정일은 ○○이에요.' 대신
//   '새 계좌 확인했어요. ○○에 새 계좌로 보내 드릴게요.' (그 공고 정산 예정일 · 다 지급했으면 예전처럼 '급여는 지급했어요')
//   보통 '돈 언제 들어와요?' 문의는 예전 그대로 '정산 예정일은 ○○이에요.'
// 디자인 · 근무자 명단: 최근 14일 안에 넣거나 바꾼 계좌면 '계좌 등록' 대신 노란 '새 계좌 M/D' (톡 0.25초 · 움직임 줄이기면 끔 · 넓은 화면 표도)
// 회사 간 자료 분리: 둘째 회사 대표는 자기 회사 공고의 정산일로만 제안받고, 우리 회사 정산일·글은 못 봄
// node scripts/qa/batch486.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac, createCipheriv, randomBytes } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const ENC = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const encrypt = (plain) => { const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', Buffer.from(ENC, 'base64'), iv); const b = Buffer.concat([c.update(plain, 'utf8'), c.final()]); return 'v1:' + Buffer.concat([iv, c.getAuthTag(), b]).toString('base64') }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const K = '33333333-0000-4000-8000-000000000011'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004860c2', M = 'aaaaaaaa-0000-4000-8000-0000004860a2'
const J2 = 'cccccccc-0000-4000-8000-000000486002' // 우리 회사 · 오늘 끝남 · 익월 10일 · W 지급 전 2건
const J3 = 'cccccccc-0000-4000-8000-000000486003' // 둘째 회사 · 어제 끝남 · 익월 25일 · W 지급 전 1건
const att = (n) => `eeeeeeee-0000-4000-8000-00000004860${n}`
const msg = (n) => `f0f0f0f0-0000-4000-8000-00000004860${n}`
const CHANGED = '💳 계좌 변경'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kst = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const md = (iso) => { const [, m, d] = new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(0, 10).split('-').map(Number); return `${m}/${d}` }
const ACK = /^새 계좌 확인했어요\. \d{1,2}\/\d{1,2}\([일월화수목금토]\)에 새 계좌로 보내 드릴게요\.$/

;(async () => {
  const yday = kst(-1), d2 = kst(-2)
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...jbase } = j1
  const [a0] = await rest(`attendance?job_id=eq.${J}`)
  const { job: _j, user: _u, ...abase } = a0

  // 근무자 W: 어제 바꾼 계좌 · 김지원 K: 30일 전에 넣은 계좌 (새 계좌 아님)
  const wChanged = new Date(Date.now() - 864e5).toISOString()
  await rest(`users?id=eq.${W}`, 'PATCH', { bank_name: '하나은행', bank_account_enc: encrypt('110123456789'), account_holder: '근무자', bank_changed_at: wChanged })
  await rest(`users?id=eq.${K}`, 'PATCH', { bank_name: 'KB국민은행', bank_account_enc: encrypt('333012345678'), account_holder: '김지원', bank_changed_at: new Date(Date.now() - 30 * 864e5).toISOString() })
  const [uw] = await rest(`users?id=eq.${W}`)
  // 둘째 회사(+대표 M)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째486', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4861', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표486', phone: '01048600002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  // 끝난 공고 둘 (회사마다 하나 · 지급일이 다름)
  const j2 = { ...jbase, id: J2, company_id: C1, title: '우리행사486', start_date: d2, end_date: kst(0), status: 'done', pay_day: '익월 10일' }
  const j3 = { ...jbase, id: J3, company_id: C2, title: '둘째행사486', start_date: d2, end_date: yday, status: 'done', pay_day: '익월 25일' }
  for (const j of [j2, j3]) await rest('jobs', 'POST', { ...j, applications: [{ status: 'approved' }] })
  const work = (n, j, day) =>
    rest('attendance', 'POST', {
      ...abase, id: att(n), job_id: j.id, company_id: j.company_id, user_id: W, work_date: day,
      clock_in: `${day}T00:00:00Z`, clock_out: `${day}T09:00:00Z`, paid: false, paid_at: null,
      job: j, user: { ...uw, rrn_enc: null, is_foreigner: false },
    })
  await work(1, j2, d2)
  await work(2, j2, kst(0))
  await work(3, j3, yday)
  // 근무자가 계좌를 바꿔 저장했을 때 앱이 넣는 글과 같은 모양 (회사마다 자기 공고 · 자기 건수)
  const now = Date.now()
  await rest('messages', 'POST', { id: msg(1), thread_user_id: W, sender_id: W, from_admin: false, company_id: C1, job_id: J2, body: `${CHANGED}\n받을 계좌를 바꿨어요. 지급 전 근무 2건은 새 계좌로 보내 주세요.`, created_at: new Date(now - 60e3).toISOString(), read_at: null })
  await rest('messages', 'POST', { id: msg(2), thread_user_id: W, sender_id: W, from_admin: false, company_id: C2, job_id: J3, body: `${CHANGED}\n받을 계좌를 바꿨어요. 지급 전 근무 1건은 새 계좌로 보내 주세요.`, created_at: new Date(now - 60e3).toISOString(), read_at: null })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }
  const leadText = async (p) => one(await p.locator('[data-quick-lead]').first().innerText().catch(() => ''))
  const allQuick = async (p) => one(await p.locator('form').filter({ has: p.locator('textarea') }).last().innerText().catch(() => ''))

  // ── 1. 우리 회사 관리자: '💳 계좌 변경'에는 '새 계좌 확인 · 그날 새 계좌로' 답장 제안 (맨 위 한 줄)
  const a = await mk(A)
  await a.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  await a.locator('[data-quick-lead]').first().waitFor({ timeout: 15000 }).catch(() => {})
  const t1 = await leadText(a)
  ok("계좌 변경 → '새 계좌 확인했어요. M/D(요일)에 새 계좌로 보내 드릴게요.'", ACK.test(t1), t1)
  const q1 = await allQuick(a)
  ok("'정산 예정일은 ○○이에요.' 제안은 없음 (계좌 변경엔 어울리지 않음)", !q1.includes('정산 예정일은'), q1.slice(0, 160))
  ok('대화 360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) {
    await a.locator('[data-quick-lead]').first().scrollIntoViewIfNeeded().catch(() => {})
    await a.screenshot({ path: `${SHOTS}/486-chat-ack.png` }).catch(() => {})
  }
  // 누르면 입력칸에 그대로 들어가고 ✓ (기존 동작)
  await a.locator('[data-quick-lead]').first().click().catch(() => {})
  const typed = await a.locator('textarea').first().inputValue().catch(() => '')
  ok('제안을 누르면 입력칸에 그대로 · ✓ 표시', typed === t1 && (await a.locator('[data-quick-lead][data-quick-on]').count()) === 1, typed)

  // ── 2. 둘째 회사 대표: 자기 회사 공고의 정산일(25일)로만 · 우리 회사 정산일·글 없음
  const m = await mk(M)
  await m.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  await m.locator('[data-quick-lead]').first().waitFor({ timeout: 15000 }).catch(() => {})
  const t2 = await leadText(m)
  ok('둘째 회사: 자기 공고 정산일로 제안 (…/25(요일)에)', ACK.test(t2) && /\/25\(/.test(t2) && t2 !== t1, `${t2} | 우리: ${t1}`)
  const mt = one(await m.locator('main').innerText().catch(() => ''))
  ok('둘째 회사: 우리 회사 글(지급 전 근무 2건)·공고 이름 안 보임', !mt.includes('지급 전 근무 2건') && !mt.includes('우리행사486') && mt.includes('지급 전 근무 1건'), mt.slice(0, 140))
  ok('우리 회사: 둘째 회사 정산일(25일) 제안 아님', !/\/25\(/.test(t1), t1)

  // ── 3. 그 공고를 다 지급했으면 예전처럼 '급여는 지급했어요. 통장을 확인해 주세요.'
  for (const n of [1, 2]) await rest(`attendance?id=eq.${att(n)}`, 'PATCH', { paid: true, paid_at: at })
  await a.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  await a.locator('[data-quick-lead], [data-quick-replies]').first().waitFor({ timeout: 15000 }).catch(() => {})
  const q3 = await allQuick(a)
  ok("다 지급한 뒤엔 '급여는 지급했어요. 통장을 확인해 주세요.' (예전 그대로)", q3.includes('급여는 지급했어요. 통장을 확인해 주세요.') && !q3.includes('새 계좌 확인했어요'), q3.slice(0, 160))
  for (const n of [1, 2]) await rest(`attendance?id=eq.${att(n)}`, 'PATCH', { paid: false, paid_at: null })

  // ── 4. 보통 '돈 언제 들어와요?' 문의는 예전 그대로 '정산 예정일은 ○○이에요.'
  await rest('messages', 'POST', { id: msg(3), thread_user_id: W, sender_id: W, from_admin: false, company_id: C1, job_id: J2, body: '돈 언제 들어와요?', created_at: new Date().toISOString(), read_at: null })
  await a.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  await a.locator('[data-quick-replies], [data-quick-lead]').first().waitFor({ timeout: 15000 }).catch(() => {})
  const q4 = await allQuick(a)
  ok("보통 정산 문의는 '정산 예정일은 M/D(요일)이에요.' (예전 그대로)", /정산 예정일은 \d{1,2}\/\d{1,2}\([일월화수목금토]\)이에요\./.test(q4) && !q4.includes('새 계좌 확인했어요'), q4.slice(0, 160))
  await rest(`messages?id=eq.${msg(3)}`, 'DELETE')

  // ── 5. 근무자 명단: W는 '새 계좌 M/D' (노랑 · 톡 0.25초) · K(30일 전)는 '계좌 등록'
  await a.goto(`${D}/admin/workers`, { waitUntil: 'networkidle' })
  const wCard = a.locator(`a[href="/admin/workers/${W}"]`).first().locator('xpath=ancestor::*[contains(@class,"card")][1]')
  const chip = a.locator(`[data-roster-newacc="${md(wChanged)}"]`).first()
  await chip.waitFor({ timeout: 15000 }).catch(() => {})
  ok(`W: '새 계좌 ${md(wChanged)}' (노랑)`, one(await chip.innerText().catch(() => '')) === `새 계좌 ${md(wChanged)}` && ((await chip.getAttribute('class').catch(() => '')) ?? '').includes('text-amber-700'))
  const st = await chip.evaluate((el) => ({ n: getComputedStyle(el).animationName, d: getComputedStyle(el).animationDuration })).catch(() => ({}))
  ok('톡 0.25초', st.n && st.n !== 'none' && st.d === '0.25s', JSON.stringify(st))
  const wLine = one(await chip.locator('xpath=..').innerText().catch(() => ''))
  ok("'계좌 새 계좌'처럼 같은 말이 두 번 안 나옴 · 계좌번호 없음", !wLine.includes('계좌 새 계좌') && !wLine.includes('6789'), wLine)
  const kLine = one(await a.locator('main').innerText().catch(() => ''))
  // (넓은 화면 표는 휴대폰에서 숨겨져 있어 보이는 것만 셈)
  const vis = await a.locator('[data-roster-newacc]:visible').count()
  ok("K(30일 전 계좌): '새 계좌' 없이 '계좌 등록'", vis === 1 && kLine.includes('계좌 등록'), String(vis))
  ok('명단 360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) {
    await chip.scrollIntoViewIfNeeded().catch(() => {})
    await a.screenshot({ path: `${SHOTS}/486-roster.png` }).catch(() => {})
  }
  void wCard
  // 넓은 화면 표도 같게
  const wide = await mk(A, { viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 })
  await wide.goto(`${D}/admin/workers`, { waitUntil: 'networkidle' })
  const cell = wide.locator('table [data-roster-newacc]').first()
  await cell.waitFor({ timeout: 15000 }).catch(() => {})
  ok(`넓은 화면 표: 계좌 칸 '새 계좌 ${md(wChanged)}'`, one(await cell.innerText().catch(() => '')) === `새 계좌 ${md(wChanged)}`)
  // 움직임 줄이기면 톡 없음
  const rm = await mk(A, { reducedMotion: 'reduce' })
  await rm.goto(`${D}/admin/workers`, { waitUntil: 'networkidle' })
  const rchip = rm.locator('[data-roster-newacc]').first()
  await rchip.waitFor({ timeout: 15000 }).catch(() => {})
  ok('움직임 줄이기면 톡 없음 (글자는 그대로)', (await rchip.evaluate((el) => getComputedStyle(el).animationName).catch(() => '')) === 'none' && (await rchip.count()) === 1)
  // 15일 지난 계좌면 다시 '등록'
  await rest(`users?id=eq.${W}`, 'PATCH', { bank_changed_at: new Date(Date.now() - 15 * 864e5).toISOString() })
  await a.goto(`${D}/admin/workers`, { waitUntil: 'networkidle' })
  ok("14일이 지나면 '새 계좌' 표시 없음", (await a.locator('[data-roster-newacc]').count()) === 0)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  // 가짜 DB는 테스트마다 초기화되지 않으므로 만든 자료를 지움
  for (const n of [1, 2, 3]) await rest(`messages?id=eq.${msg(n)}`, 'DELETE')
  for (const n of [1, 2, 3]) await rest(`attendance?id=eq.${att(n)}`, 'DELETE')
  for (const j of [J2, J3]) await rest(`jobs?id=eq.${j}`, 'DELETE')
  await rest(`company_members?user_id=eq.${M}`, 'DELETE')
  await rest(`users?id=eq.${M}`, 'DELETE')
  await rest(`companies?id=eq.${C2}`, 'DELETE')
  await rest(`users?id=eq.${W}`, 'PATCH', { bank_account_enc: null, bank_name: null, account_holder: null, bank_changed_at: null })
  await rest(`users?id=eq.${K}`, 'PATCH', { bank_account_enc: null, bank_name: null, account_holder: null, bank_changed_at: null })
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
