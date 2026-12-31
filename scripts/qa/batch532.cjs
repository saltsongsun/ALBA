// 묶음 532 (✏️ 정기 개선 2026-12-10 21:35 KST)
// ① 관리자 공고 화면 '일정 변경 확인 n/m' 칸 — 공고를 고쳐 보낸 마지막 '🔔 일정 변경' 알림을 지금 확정자 중 몇 명이 확인했는지
//   · 안 읽은 사람 이름 칩(누르면 전화 · 알림 꺼 둔 사람 🔕 먼저) · '문자 n명'(바뀐 것 한 줄) · 바뀐 것 이름 줄
//   · 모두 확인하면 초록 '확정자 모두 확인했어요' · 끝난 공고엔 없음 · 다른 회사 관리자에겐 없음
// ② 관리자 홈 '확인할 일' — '일정 변경 안 읽음 · 내일 근무'(주황) / '오늘 근무'(빨강) · 누르면 그 칸으로 (#change-reads)
// ③ 움직임: 처음 뜰 때 내려옴 0.25초 · 막대 차오름 0.3초 · 읽은 수 톡 0.25초 · 칩 차례로 톡 0.2초 — 움직임 줄이기면 없음
// node scripts/qa/batch532.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', AP = '33333333-0000-4000-8000-000000000011'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000005320', M2 = 'aaaaaaaa-0000-4000-8000-000000005320'
const J = 'cccccccc-0000-4000-8000-000000000003', J2 = 'cccccccc-0000-4000-8000-000000005320'
const WAPP = '11111111-0000-4000-8000-000000005321', APAPP = '11111111-0000-4000-8000-000000005322'
const SUB = 'eeeeeeee-0000-4000-8000-0000005320f1'
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kmin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  // 준비: 우리 회사 내일 공고 J2 (J 복사) · 근무자 W(알림 켬)·김지원 AP(알림 꺼짐) 둘 다 확정
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, ...seed } = base
  // ✏️ 정기 개선 2026-12-31 15:35: 시급 10,700원 — 12/31에는 kday(1)이 2027-01-01이라 새해 최저임금 확인에 걸려 저장이 막힘 (예전: hourly_wage: 10320)
  const jb = { ...seed, id: J2, title: '변경 확인 공고532', start_date: kday(1), end_date: kday(1), start_time: '09:00:00', end_time: '18:00:00', location_name: '광장', address: null, meeting_point: '정문 A게이트 앞', dress_code: '검은 바지', supplies: '신분증', status: 'open', pay_type: 'hourly', hourly_wage: 10700, required_docs: [], applications: [{ status: 'approved' }, { status: 'approved' }], created_at: new Date().toISOString() }
  await rest('jobs', 'POST', jb)
  const [wApp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [apUser] = await rest(`users?id=eq.${AP}`)
  await rest('applications', 'POST', { ...wApp, id: WAPP, job_id: J2, status: 'approved', position: null, available_dates: null, job: jb })
  await rest('applications', 'POST', { ...wApp, id: APAPP, job_id: J2, user_id: AP, status: 'approved', position: null, available_dates: null, message: '', job: jb, user: { id: AP, name: apUser.name, phone: apUser.phone } })
  await rest('push_subscriptions', 'POST', { id: SUB, user_id: W, endpoint: 'https://push.example/532', p256dh: 'x', auth: 'y', created_at: new Date().toISOString() })
  // 다른 회사(C2)만 맡은 관리자
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 남의오삼이', verified: true, join_code: 'ZZZZ5320', created_at: new Date().toISOString() })
  await rest('users', 'POST', { ...ua, id: M2, name: '남의대표532', phone: '01053200001', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M2, role: 'owner', created_at: new Date().toISOString() })

  const b = await chromium.launch()
  const errs = []
  const pg = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    // ✏️ 사용자 요청 2026-12-22: 대시보드 '확인할 일'이 상황 버튼 4개로 묶여서 닫힌 상황의 줄은 안 보임 → 이 시험은 줄 내용을 보므로 상황을 모두 펼친 채로 봄 (묶음·버튼 자체는 batch620이 봄)
    //   예전: 이 줄 없음 (모든 줄이 한 목록으로 늘 보였음)
    await ctx.addInitScript(() => { const all = () => document.querySelectorAll('details[data-todo-sit]').forEach((d) => { if (d.hasAttribute('name')) d.removeAttribute('name'); if (!d.open) d.open = true }); new MutationObserver(all).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'name'] }) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const anim = (l) => l.evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName} ${s.animationDuration}` }).catch(() => '')
  const ad = await pg(A)
  const card = ad.locator('#change-reads')
  const todo = ad.locator(`[data-todo="change-${J2}"]`)

  // ── 0. 고치기 전: 칸·할 일 없음 ──
  await ad.goto(`${D}/admin/jobs/${J2}`, { waitUntil: 'networkidle' })
  ok('고치기 전: 공고 화면에 일정 변경 확인 칸 없음', (await card.count()) === 0)
  await ad.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('고치기 전: 홈 할 일에 일정 변경 줄 없음', (await todo.count()) === 0)

  // ── 1. 관리자가 장소·집결을 고쳐 알림 (실제 공고 고치기 화면) ──
  await ad.goto(`${D}/admin/jobs/${J2}/edit`)
  await ad.locator('#job-form').waitFor({ timeout: 15000 }).catch(() => {})
  await ad.waitForTimeout(150)
  await ad.evaluate(() => document.querySelectorAll('#job-form details').forEach((d) => (d.open = true)))
  await ad.waitForTimeout(350)
  const field = (n) => ad.locator(`#job-form [name="${n}"]`).first()
  await field('location_name').fill('체육관')
  await field('meeting_point').fill('후문 B게이트')
  await ad.waitForTimeout(200)
  await ad.locator('#job-form button[type="submit"]').click()
  await ad.waitForURL(new RegExp(`/admin/jobs/${J2}\\?m=`), { timeout: 20000 }).catch(() => {})
  const flash = decodeURIComponent(new URL(ad.url()).searchParams.get('m') ?? '')
  ok("저장: '확정·지원자 2명에게 바뀐 내용을 알렸어요.'", flash.includes('확정·지원자 2명에게 바뀐 내용을 알렸어요.'), flash)

  // ── 2. 공고 화면 칸: 0/2 · 바뀐 것 · 안 읽은 사람 (🔕 먼저) · 문자 ──
  await card.waitFor({ timeout: 15000 }).catch(() => {})
  ok("칸 보임 · '일정 변경 확인 0/2명'", (await card.getAttribute('data-change-reads').catch(() => '')) === 'some' && one(await card.locator('p').first().locator('span').first().textContent().catch(() => '')) === '일정 변경 확인 0/2명', one(await card.locator('p').first().textContent().catch(() => '')))
  ok("보낸 때 '방금'·'n분 전'", /^(방금|\d+분 전)$/.test(one(await card.locator('[data-change-when]').textContent().catch(() => ''))), one(await card.locator('[data-change-when]').textContent().catch(() => '')))
  ok("바뀐 것 · 장소 · 집결", one(await card.locator('[data-change-labels]').textContent().catch(() => '')) === '바뀐 것 · 장소 · 집결', one(await card.locator('[data-change-labels]').textContent().catch(() => '')))
  const people = card.locator('[data-change-unread-person]')
  const names = (await people.allTextContents()).map(one)
  ok("안 읽음: 알림 꺼 둔 김지원 🔕 먼저 · 근무자", JSON.stringify(names) === JSON.stringify([`${apUser.name}🔕`, '근무자']) && (await people.first().getAttribute('data-change-unread-person')) === 'push-off' && (await people.nth(1).getAttribute('data-change-unread-person')) === '', JSON.stringify(names))
  ok('이름 칩 = 전화 (tel:)', (await people.first().getAttribute('href')) === `tel:${apUser.phone}` && (await people.nth(1).getAttribute('href')) === 'tel:01033334444')
  ok("'🔕 알림을 꺼 둔 사람이에요' 줄", one(await card.locator('[data-change-push-off]').textContent().catch(() => '')) === '🔕 알림을 꺼 둔 사람이에요')
  const sms = card.getByRole('link', { name: '문자 2명' })
  const smsHref = decodeURIComponent((await sms.getAttribute('href').catch(() => '')) ?? '')
  ok("'문자 2명': 두 번호 · '일정이 바뀌었어요 · 장소 체육관 · 집결 후문 B게이트 · 앱에서 확인해 주세요'", smsHref.startsWith(`sms:${apUser.phone},01033334444?body=`) && smsHref.includes('변경 확인 공고532') && smsHref.endsWith('일정이 바뀌었어요 · 장소 체육관 · 집결 후문 B게이트 · 앱에서 확인해 주세요'), smsHref.slice(0, 200))
  ok('막대 0% · 차오름 0.3초', (await card.locator('[data-change-bar]').evaluate((el) => el.style.width).catch(() => '')) === '0%' && (await anim(card.locator('[data-change-bar]'))) === 'grow 0.3s')
  ok('방금 보냄: 칸 내려옴 0.25초 · 칩 톡 0.2초 (차례로)', (await anim(card)) === 'slide-down 0.25s' && (await anim(people.first())) === 'pop 0.2s' && (await people.nth(1).evaluate((el) => el.style.animationDelay).catch(() => '')) === '40ms', await anim(card))
  ok("'지금 할 일' 맨 위", await card.evaluate((el) => el.parentElement.matches('[data-job-now]') && el === el.parentElement.querySelector('div')).catch(() => false))
  ok('칸 줄마다 한 줄 · 360px 옆으로 안 밀림', (await card.locator('p').first().evaluate((el) => el.getBoundingClientRect().height < 26).catch(() => false)) && (await noSide(ad)))
  if (SHOTS) {
    await card.evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 120))
    await ad.waitForTimeout(500)
    await ad.screenshot({ path: `${SHOTS}/532-reads-unread.png`, clip: { x: 0, y: 0, width: 360, height: 600 } }).catch(() => {})
  }

  // ── 3. 홈 할 일: '일정 변경 안 읽음 · 내일 근무' 2명 (주황) → 누르면 그 칸 ──
  await ad.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok("홈: '일정 변경 안 읽음 · 내일 근무' · 공고 이름 · 2명", one(await todo.innerText().catch(() => '')) === '일정 변경 안 읽음 · 내일 근무 변경 확인 공고532 2명 ›', one(await todo.innerText().catch(() => '')))
  ok('내일 근무: 주황 · 종 아이콘', (await todo.locator('b').getAttribute('class').catch(() => '')).includes('text-amber-700') && (await todo.locator('[data-todo-tint]').getAttribute('data-todo-tint').catch(() => '')) === 'amber')
  ok('할 일 줄 360px 안', (await todo.evaluate((el) => el.getBoundingClientRect().right <= innerWidth + 1).catch(() => false)) && (await noSide(ad)))
  if (SHOTS) {
    await todo.evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 260))
    await ad.waitForTimeout(500)
    await ad.screenshot({ path: `${SHOTS}/532-home-todo.png`, clip: { x: 0, y: 0, width: 360, height: 600 } }).catch(() => {})
  }
  await todo.locator('a').first().click()
  await ad.waitForURL(new RegExp(`/admin/jobs/${J2}#change-reads`), { timeout: 15000 }).catch(() => {})
  await card.waitFor({ timeout: 15000 }).catch(() => {})
  await ad.waitForTimeout(700)
  ok('누르면 공고 화면 그 칸으로 (테두리 · 화면 안)', (await card.getAttribute('data-hash-focus').catch(() => null)) === '' && (await card.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight }).catch(() => false)), ad.url())

  // ── 4. 근무자 W가 '✓ 확인했어요' → 1/2 · 김지원만 남음 · 홈 1명 ──
  const w = await pg(W)
  await w.goto(`${D}/jobs/${J2}`, { waitUntil: 'networkidle' })
  const wbox = w.locator('[data-job-change]')
  await wbox.getByRole('button', { name: '✓ 확인했어요' }).click()
  await wbox.locator('[data-notice-acked]').waitFor({ timeout: 15000 }).catch(() => {})
  await ad.goto(`${D}/admin/jobs/${J2}`, { waitUntil: 'networkidle' })
  ok("근무자 확인 뒤: '1/2명' · 막대 50% · 안 읽음 김지원만", one(await card.locator('[data-change-read-count]').textContent().catch(() => '')) === '1' && (await card.locator('[data-change-bar]').evaluate((el) => el.style.width).catch(() => '')) === '50%' && JSON.stringify((await people.allTextContents()).map(one)) === JSON.stringify([`${apUser.name}🔕`]))
  ok("읽은 수 톡 0.25초 · '문자 1명'", (await anim(card.locator('[data-change-read-count]'))) === 'pop 0.25s' && (await card.getByRole('link', { name: '문자 1명' }).count()) === 1)
  await ad.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('홈: 1명', one(await todo.locator('b').textContent().catch(() => '')) === '1명')

  // ── 5. 오늘 근무로 바꾸면 빨강 '오늘 근무' (밤 늦게는 건너뜀) ──
  if (kmin() < 23 * 60 + 40) {
    await rest(`jobs?id=eq.${J2}`, 'PATCH', { start_date: kday(0), end_date: kday(1), start_time: '00:00:00', end_time: '23:59:00' })
    await ad.reload({ waitUntil: 'networkidle' })
    ok("오늘 근무가 남았으면: '일정 변경 안 읽음 · 오늘 근무' 빨강", one(await todo.locator('span.min-w-0 span').first().textContent().catch(() => '')) === '일정 변경 안 읽음 · 오늘 근무' && (await todo.locator('b').getAttribute('class').catch(() => '')).includes('text-rose-600'), one(await todo.innerText().catch(() => '')))
    await rest(`jobs?id=eq.${J2}`, 'PATCH', { start_date: kday(1), end_date: kday(1), start_time: '09:00:00', end_time: '18:00:00' })
  } else console.log('INFO  밤 23:40 뒤라 오늘 근무 확인은 건너뜀')

  // ── 6. 다른 회사 관리자: 홈·공고 화면 어디에도 없음 ──
  const m2 = await pg(M2)
  await m2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('다른 회사 관리자 홈: 일정 변경 줄·공고 이름 없음', (await m2.locator('[data-todo^="change-"]').count()) === 0 && !(await m2.content()).includes('변경 확인 공고532'))
  await m2.goto(`${D}/admin/jobs/${J2}`, { waitUntil: 'networkidle' })
  ok('다른 회사 관리자 공고 화면: 칸·이름·번호 없음', (await m2.locator('#change-reads').count()) === 0 && !(await m2.content()).includes(apUser.phone))
  await m2.context().close()

  // ── 7. 김지원도 확인 → 초록 '확정자 모두 확인했어요' · 홈 줄 사라짐 ──
  const apg = await pg(AP)
  await apg.goto(`${D}/jobs/${J2}`, { waitUntil: 'networkidle' })
  await apg.locator('[data-job-change]').getByRole('button', { name: '✓ 확인했어요' }).click()
  await apg.locator('[data-job-change] [data-notice-acked]').waitFor({ timeout: 15000 }).catch(() => {})
  await apg.context().close()
  await ad.goto(`${D}/admin/jobs/${J2}`, { waitUntil: 'networkidle' })
  ok("모두 확인: 초록 '2/2명' · '확정자 모두 확인했어요' · 막대 100%", (await card.getAttribute('data-change-reads').catch(() => '')) === 'all' && one(await card.locator('[data-change-read-count]').textContent().catch(() => '')) === '2' && one(await card.locator('[data-change-all-read]').textContent().catch(() => '')) === '확정자 모두 확인했어요' && (await card.locator('[data-change-bar]').evaluate((el) => el.style.width).catch(() => '')) === '100%')
  ok('모두 확인: 이름 칩·문자 없음 · ✓ 그려짐', (await card.locator('[data-change-unread]').count()) === 0 && (await card.locator('a[href^="sms:"]').count()) === 0 && (await anim(card.locator('[data-change-all-read] path'))).startsWith('draw '), await anim(card.locator('[data-change-all-read] path')))
  if (SHOTS) {
    await card.evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 120))
    await ad.waitForTimeout(600)
    await ad.screenshot({ path: `${SHOTS}/532-reads-all.png`, clip: { x: 0, y: 0, width: 360, height: 520 } }).catch(() => {})
  }
  await ad.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('모두 확인: 홈 할 일 줄 없음', (await todo.count()) === 0)

  // ── 8. 움직임 줄이기: 칸·막대·숫자 움직임 없음 ──
  await rest(`messages?job_id=eq.${J2}&thread_user_id=eq.${AP}`, 'PATCH', { read_at: null })
  const rm = await pg(A, { reducedMotion: 'reduce' })
  await rm.goto(`${D}/admin/jobs/${J2}`, { waitUntil: 'networkidle' })
  const rc = rm.locator('#change-reads')
  const rmAnims = [await anim(rc), await anim(rc.locator('[data-change-bar]')), await anim(rc.locator('[data-change-read-count]')), await anim(rc.locator('[data-change-unread-person]').first())]
  ok('움직임 줄이기: 내려옴·막대·숫자·칩 움직임 없음', rmAnims.every((a) => a.startsWith('none')), JSON.stringify(rmAnims))
  await rm.context().close()

  // ── 9. 끝난 공고: 칸·할 일 없음 ──
  await rest(`jobs?id=eq.${J2}`, 'PATCH', { start_date: kday(-2), end_date: kday(-1) })
  await ad.goto(`${D}/admin/jobs/${J2}`, { waitUntil: 'networkidle' })
  ok('끝난 공고: 일정 변경 확인 칸 없음', (await card.count()) === 0)
  await ad.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('끝난 공고: 홈 할 일 줄 없음', (await todo.count()) === 0)

  // 정리 (이 묶음이 만든 것만)
  for (const t of ['messages', 'shift_changes', 'signed_docs', 'attendance', 'audit_log', 'audit_logs']) await rest(`${t}?job_id=eq.${J2}`, 'DELETE').catch(() => {})
  await rest(`applications?job_id=eq.${J2}`, 'DELETE')
  await rest(`jobs?id=eq.${J2}`, 'DELETE')
  await rest(`push_subscriptions?id=eq.${SUB}`, 'DELETE')
  await rest(`company_members?user_id=eq.${M2}`, 'DELETE')
  await rest(`users?id=eq.${M2}`, 'DELETE')
  await rest(`companies?id=eq.${C2}`, 'DELETE')
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
