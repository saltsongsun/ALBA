// 묶음 485 (정기 개선 2026-12-04 22:36 KST)
// 기능 · 계좌 변경 알림: 이미 있던 계좌의 번호·은행을 바꿔 저장하면 → 아직 지급 전인 근무(종료까지 찍힘)가 있는 회사에만
//   문의함 '💳 계좌 변경 · 지급 전 근무 n건은 새 계좌로 보내 주세요' + 담당자 휴대폰 (계좌번호는 담지 않음 · 회사마다 자기 건수만)
//   다 지급한 회사 · 주소만 고친 저장 · 처음 등록은 해당 없음 · 관리자 문의함 '계좌 변경' 표시 (답장할 일 아님)
// 디자인·인터랙션 · 근무자 내 정보: 계좌를 바꾸는 동안 '저장하면 ○○에 알려요 · 지급 전 n건' 한 줄 (톡 0.25초 · 움직임 줄이기면 끔)
//   관리자 대화 '정산 탭에서 새 계좌 보기 →' → 정산 탭이 그 사람 줄로 내려가 계좌 칸을 이름 옆으로 밀고 노랗게 빛남 (저절로 한 번)
// 회사 간 자료 분리: 둘째 회사 대표는 자기 회사 건수 글만 보고 우리 회사 글은 못 봄
// node scripts/qa/batch485.cjs <default 앱> <default 가짜> <shots>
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
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004850c2', M = 'aaaaaaaa-0000-4000-8000-0000004850a2'
const C3 = '99999999-0000-4000-8000-0000004850c3'
const J2 = 'cccccccc-0000-4000-8000-000000485002' // 우리 회사 · 오늘 끝남 · W 지급 전 2건 (다른 테스트가 남긴 어제 근무보다 늘 최근)
const J3 = 'cccccccc-0000-4000-8000-000000485003' // 둘째 회사 · 어제 끝남 · W 지급 전 1건
const J4 = 'cccccccc-0000-4000-8000-000000485004' // 셋째 회사 · 다 지급함
const att = (n) => `eeeeeeee-0000-4000-8000-00000004850${n}`
const CHANGED = '💳 계좌 변경'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kst = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const changedMsgs = async () => ((await rest(`messages?thread_user_id=eq.${W}`)) ?? []).filter((m) => !m.from_admin && (m.body ?? '').startsWith(CHANGED))

;(async () => {
  const yday = kst(-1), d2 = kst(-2)
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const C1N = (c1.company_name ?? '').trim()
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...jbase } = j1
  const [a0] = await rest(`attendance?job_id=eq.${J}`)
  const { job: _j, user: _u, ...abase } = a0

  // 근무자 W: 30일 전에 넣은 계좌 (하나 110123456789)
  await rest(`users?id=eq.${W}`, 'PATCH', { bank_name: '하나은행', bank_account_enc: encrypt('110123456789'), account_holder: '근무자', bank_changed_at: new Date(Date.now() - 30 * 864e5).toISOString() })
  const [uw] = await rest(`users?id=eq.${W}`)
  // 둘째 회사(+대표 M) · 셋째 회사
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째485', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4851', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째485', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4852', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표485', phone: '01048500002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  // 어제 끝난 공고 셋 (회사마다 하나)
  const job = (id, co, title) => ({ ...jbase, id, company_id: co, title, start_date: d2, end_date: yday, status: 'done', pay_day: '익월 10일' })
  const j2 = { ...job(J2, C1, '우리행사485'), end_date: kst(0) }, j3 = job(J3, C2, '둘째행사485'), j4 = job(J4, C3, '셋째행사485')
  for (const j of [j2, j3, j4]) await rest('jobs', 'POST', { ...j, applications: [{ status: 'approved' }] })
  const work = (n, j, day, paid) =>
    rest('attendance', 'POST', {
      ...abase, id: att(n), job_id: j.id, company_id: j.company_id, user_id: W, work_date: day,
      clock_in: `${day}T00:00:00Z`, clock_out: `${day}T09:00:00Z`, paid, paid_at: paid ? at : null,
      job: j, user: { ...uw, rrn_enc: null, is_foreigner: false },
    })
  await work(1, j2, d2, false)
  await work(2, j2, kst(0), false)
  await work(3, j3, yday, false)
  await work(4, j4, yday, true)
  // 기대 건수: 회사마다 W의 지급 전·종료 찍힌 근무 (기본 자료에 있는 것까지)
  const mine = ((await rest(`attendance?user_id=eq.${W}`)) ?? []).filter((r) => !r.paid && r.clock_out)
  const n1 = mine.filter((r) => r.company_id === C1).length
  const n2 = mine.filter((r) => r.company_id === C2).length
  const n3 = mine.filter((r) => r.company_id === C3).length
  ok('준비: 우리 회사 지급 전 2건 이상 · 둘째 1건 · 셋째 0건', n1 >= 2 && n2 === 1 && n3 === 0, `${n1}/${n2}/${n3}`)
  const before = (await changedMsgs()).length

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

  // ── 1. 근무자 내 정보: 계좌를 바꾸는 동안만 '저장하면 ○○에 알려요 · 지급 전 n건'
  const w = await mk(W)
  await w.goto(`${D}/me/profile#account`, { waitUntil: 'networkidle' })
  const line = w.locator('[data-account-owed]')
  ok('처음엔 줄 없음 (계좌 그대로)', (await line.count()) === 0)
  await w.locator('#address').fill('서울 마포구')
  await w.waitForTimeout(200)
  ok('주소만 고쳐도 줄 없음', (await line.count()) === 0)
  await w.locator('#bank_account').fill('3333')
  await w.waitForTimeout(200)
  ok('계좌번호가 모자라는 동안은 줄 없음', (await line.count()) === 0)
  await w.locator('#bank_account').fill('3333012345678')
  await line.waitFor({ timeout: 5000 }).catch(() => {})
  const t1 = one(await line.innerText().catch(() => ''))
  // 좁은 한 줄이라 '주식회사' 같은 말은 빼고 부르는 이름만 · 건수는 늘 보임 (이름이 길면 이름만 줄임)
  const C1S = C1N.replace(/^(주식회사|\(주\)|㈜)\s*/, '')
  ok(`다 쓰면 '저장하면 ${C1S}·둘째485 에 알려요 · 지급 전 ${n1 + n2}건' (다 지급한 셋째 회사는 없음)`, t1.startsWith('저장하면') && t1.includes(`${C1S}·둘째485`) && !t1.includes('주식회사') && !t1.includes('셋째485') && t1.endsWith(`에 알려요 · 지급 전 ${n1 + n2}건`), t1)
  const cnt = await line.evaluate((el) => { const s = el.lastElementChild.getBoundingClientRect(); const p = el.getBoundingClientRect(); return s.right <= p.right + 0.5 && s.width > 0 }).catch(() => false)
  ok('건수(지급 전 n건)는 잘리지 않고 보임', cnt)
  ok('한 줄 · 360px 옆으로 안 밀림', (await line.evaluate((el) => el.getBoundingClientRect().height <= 44).catch(() => false)) && (await noSide(w)))
  ok('톡 나타남 (0.25초)', (await line.evaluate((el) => getComputedStyle(el).animationDuration).catch(() => '')) === '0.25s')
  if (SHOTS) await w.locator('#profile-form').screenshot({ path: `${SHOTS}/485-profile-owed.png` }).catch(() => {})
  await w.locator('#bank_account').fill('110123456789')
  await w.waitForTimeout(200)
  ok('원래 번호로 되돌리면 줄이 사라짐', (await line.count()) === 0)
  await w.locator('#bank_name').selectOption('KB국민은행')
  await line.waitFor({ timeout: 5000 }).catch(() => {})
  ok('은행만 바꿔도 줄이 나타남', (await line.count()) === 1)
  await w.locator('#bank_name').selectOption('하나은행')
  await w.waitForTimeout(200)
  ok('은행도 되돌리면 다시 사라짐', (await line.count()) === 0)

  // ── 2. 움직임 줄이기: 톡 없음
  const rw = await mk(W, { reducedMotion: 'reduce' })
  await rw.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
  await rw.locator('#bank_account').fill('3333012345678')
  await rw.locator('[data-account-owed]').waitFor({ timeout: 5000 }).catch(() => {})
  ok('움직임 줄이기: 줄은 나오고 움직임 없음', (await rw.locator('[data-account-owed]').evaluate((el) => getComputedStyle(el).animationName).catch(() => 'x')) === 'none')

  // ── 3. 주소만 저장 → 알림 없음
  await w.locator('#bank_account').fill('110123456789')
  await w.locator('#address').fill('서울 마포구 485')
  await w.locator('#profile-form button[type="submit"]').last().click()
  await w.locator('#profile-form').getByText('저장했어요').first().waitFor({ timeout: 15000 }).catch(() => {})
  await w.waitForTimeout(300)
  ok('주소만 저장하면 회사에 알리지 않음', (await changedMsgs()).length === before && !(await w.locator('#profile-form').innerText()).includes('알렸어요'))

  // ── 4. 새 계좌로 저장 → 지급 전인 회사에만 한 건씩
  await w.reload({ waitUntil: 'networkidle' })
  await w.locator('#bank_account').fill('3333012345678')
  await w.locator('#bank_name').selectOption('KB국민은행')
  await w.locator('#profile-form button[type="submit"]').last().click()
  await w.locator('#profile-form').getByText('알렸어요').first().waitFor({ timeout: 15000 }).catch(() => {})
  const saved = one(await w.locator('#profile-form').innerText().catch(() => ''))
  ok(`저장 안내 '지급 전인 ${C1N}·둘째485에 바뀐 걸 알렸어요.'`, saved.includes('저장했어요. 지급 전인 ') && saved.includes(C1N) && saved.includes('둘째485') && saved.includes('에 바뀐 걸 알렸어요.') && !saved.includes('셋째485'), saved.slice(0, 160))
  const got = (await changedMsgs()).slice(before)
  const m1 = got.filter((m) => m.company_id === C1), m2 = got.filter((m) => m.company_id === C2)
  ok(`우리 회사에 한 건 · '지급 전 근무 ${n1}건' · 가장 최근 공고`, m1.length === 1 && m1[0].body.includes(`지급 전 근무 ${n1}건은 새 계좌로 보내 주세요.`) && m1[0].job_id === J2 && m1[0].sender_id === W, JSON.stringify(m1).slice(0, 200))
  ok(`둘째 회사에 한 건 · 자기 회사 건수만 '지급 전 근무 ${n2}건'`, m2.length === 1 && m2[0].body.includes(`지급 전 근무 ${n2}건`) && m2[0].job_id === J3, JSON.stringify(m2).slice(0, 200))
  ok('다 지급한 셋째 회사에는 안 감 · 다른 회사에도 안 감', got.length === 2 && got.every((m) => m.company_id === C1 || m.company_id === C2))
  ok('알림에 계좌번호·은행 없음', got.every((m) => !/3333012345678|110123456789|국민|하나/.test(m.body)))
  // 같은 계좌로 다시 저장 → 또 안 감
  await w.locator('#profile-form button[type="submit"]').last().click()
  await w.waitForTimeout(1200)
  ok('같은 계좌로 다시 저장하면 또 알리지 않음', (await changedMsgs()).length === before + 2)

  // ── 5. 관리자(우리 회사): 문의함 '계좌 변경' · 답장 전 아님 · 대화 '정산 탭에서 새 계좌 보기 →'
  const a = await mk(A)
  await a.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
  const row = a.locator(`a[href^="/admin/chat/${W}"]`).first()
  await row.waitFor({ timeout: 15000 }).catch(() => {})
  const snip = one(await row.locator('[data-chat-snippet]').innerText().catch(() => ''))
  ok("문의함: '계좌 변경' 표시 + 내용만 (머리말 겹침 없음)", one(await row.locator('[data-inbox-tag]').innerText().catch(() => '')) === '계좌 변경' && snip.endsWith('새 계좌로 보내 주세요.') && !snip.includes('💳'), snip)
  ok("'답장 전' 아님 (알리기만 하는 글)", (await row.locator('[data-inbox-noreply]').count()) === 0)
  if (SHOTS) await row.screenshot({ path: `${SHOTS}/485-inbox-row.png` }).catch(() => {})
  await a.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  const go = a.locator(`a[href="/admin/jobs/${J2}?tab=pay&acc=${W}"]`, { hasText: '정산 탭에서 새 계좌 보기' })
  await go.first().waitFor({ timeout: 15000 }).catch(() => {})
  const thread = one(await a.locator('main').innerText().catch(() => ''))
  ok("대화: 말풍선 아래 '정산 탭에서 새 계좌 보기 →' (그 공고 · 그 사람)", (await go.count()) >= 1)
  ok('대화: 우리 회사 글만 (둘째 회사 건수 글 없음)', thread.includes(`지급 전 근무 ${n1}건`) && !thread.includes(`지급 전 근무 ${n2}건은`) , thread.slice(0, 120))
  ok('대화 360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) { await go.first().scrollIntoViewIfNeeded().catch(() => {}); await a.screenshot({ path: `${SHOTS}/485-thread.png` }).catch(() => {}) }

  // ── 6. 누르면 정산 탭: 그 사람 줄로 내려가 계좌 칸을 이름 옆으로 + 노란 빛남 (저절로 한 번)
  await go.first().click()
  await a.waitForURL(/tab=pay/, { timeout: 15000 }).catch(() => {})
  const auto = a.locator('[data-pay-newacc-auto]')
  await auto.waitFor({ timeout: 15000 }).catch(() => {})
  ok("정산 탭: 그 사람 '새 계좌' 칩이 저절로 동작 표시", (await auto.count()) === 1)
  const cell = auto.locator('xpath=ancestor::tr').locator('[data-pay-acc]')
  await a.waitForFunction(() => !!document.querySelector('[data-pay-newacc-auto]')?.closest('tr')?.querySelector('[data-pay-acc][data-acc-flash]'), null, { timeout: 3000 }).catch(() => {})
  ok('계좌 칸이 노랗게 빛남', await cell.evaluate((el) => el.hasAttribute('data-acc-flash')).catch(() => false))
  await a.waitForTimeout(400)
  const pos = await cell.evaluate((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, pin: el.closest('tr').querySelector('td').getBoundingClientRect().right } }).catch(() => null)
  ok('계좌 칸이 화면 안 (이름 칸 오른쪽 · 위아래도 보임)', !!pos && pos.left >= pos.pin && pos.right <= 360 && pos.top >= 0 && pos.bottom <= 740, JSON.stringify(pos))
  ok('정산 탭 360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/485-pay-auto.png` })
  await a.waitForTimeout(1200)
  ok('빛남은 잠깐 (1.3초 뒤 사라짐)', !(await cell.evaluate((el) => el.hasAttribute('data-acc-flash')).catch(() => true)))
  // acc 없이 열면 저절로 움직이지 않음
  await a.goto(`${D}/admin/jobs/${J2}?tab=pay`, { waitUntil: 'networkidle' })
  await a.waitForTimeout(800)
  ok('acc 없이 열면 저절로 움직이지 않음', (await a.locator('[data-pay-newacc-auto]').count()) === 0 && (await a.locator('[data-acc-flash]').count()) === 0)
  // 엉뚱한 값은 무시
  await a.goto(`${D}/admin/jobs/${J2}?tab=pay&acc=x'or`, { waitUntil: 'networkidle' })
  ok('acc가 이상한 값이면 무시 (화면 정상)', (await a.locator('[data-pay-newacc-auto]').count()) === 0 && (await a.locator('[data-pay-table]').count()) === 1)

  // ── 7. 움직임 줄이기: 바로 보이고 노란 바탕만
  const ra = await mk(A, { reducedMotion: 'reduce' })
  await ra.goto(`${D}/admin/jobs/${J2}?tab=pay&acc=${W}`, { waitUntil: 'networkidle' })
  await ra.waitForFunction(() => !!document.querySelector('[data-acc-flash]'), null, { timeout: 3000 }).catch(() => {})
  await ra.waitForTimeout(100)
  const rs = await ra.locator('[data-acc-flash]').first().evaluate((el) => { const s = getComputedStyle(el); const r = el.getBoundingClientRect(); return { anim: s.animationName, bg: s.backgroundColor, left: r.left, right: r.right, top: r.top, bottom: r.bottom, pin: el.closest('tr').querySelector('td').getBoundingClientRect().right } }).catch(() => null)
  ok('움직임 줄이기: 바로 화면 안 · 빛남 대신 노란 바탕', !!rs && rs.anim === 'none' && rs.bg === 'rgb(254, 243, 199)' && rs.left >= rs.pin && rs.right <= 360 && rs.top >= 0 && rs.bottom <= 740, JSON.stringify(rs))

  // ── 8. 둘째 회사 대표: 자기 회사 글만 · 자기 공고로
  const m = await mk(M)
  await m.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  const mt = one(await m.locator('main').innerText().catch(() => ''))
  ok(`둘째 회사: '지급 전 근무 ${n2}건' 글만 · 우리 회사 건수 글 없음`, mt.includes(`지급 전 근무 ${n2}건`) && !mt.includes(`지급 전 근무 ${n1}건`), mt.slice(0, 120))
  ok('둘째 회사: 자기 공고 정산 탭으로', (await m.locator(`a[href="/admin/jobs/${J3}?tab=pay&acc=${W}"]`).count()) >= 1 && (await m.locator(`a[href^="/admin/jobs/${J2}"]`).count()) === 0)
  await m.goto(`${D}/admin/jobs/${J2}?tab=pay&acc=${W}`, { waitUntil: 'networkidle' })
  ok('둘째 회사: 우리 공고 정산 탭은 못 봄', (await m.locator('[data-pay-table]').count()) === 0 && (await m.locator('[data-pay-newacc]').count()) === 0)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await rest(`users?id=eq.${W}`, 'PATCH', { bank_account_enc: null, bank_name: null, account_holder: null })
  // 가짜 DB는 테스트마다 초기화되지 않으므로 만든 자료를 지움 (뒤 테스트의 지급 전 건수에 섞이지 않게)
  for (const m of await changedMsgs()) await rest(`messages?id=eq.${m.id}`, 'DELETE')
  for (const n of [1, 2, 3, 4]) await rest(`attendance?id=eq.${att(n)}`, 'DELETE')
  for (const j of [J2, J3, J4]) await rest(`jobs?id=eq.${j}`, 'DELETE')
  await rest(`company_members?user_id=eq.${M}`, 'DELETE')
  await rest(`users?id=eq.${M}`, 'DELETE')
  for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE')
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
