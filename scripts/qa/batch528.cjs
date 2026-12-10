// 묶음 528 (✏️ 정기 개선 2026-12-10 09:35 KST)
// ① 출석 체크 이름 찾기 (관리자 · 현장 입구)
//   · 미출근+근무 중이 8명 이상일 때만 위에 찾기 칸 (적으면 예전처럼 카드만)
//   · 이름·배치 일부나 초성(ㄱㅁㅅ)으로 줄임 · 띄어쓰기 무시 · 맞는 글자 노란 표시 · 'n명' 숫자 톡
//   · 한 명만 남으면 '엔터(완료)로 바로 체크' → 엔터 = 체크하고 칸 비움 · 커서 그대로 · 그 카드 테두리 한 번 · '✓ 이름 체크했어요'
//   · 여러 명이면 엔터해도 아무것도 안 함 · 다시 엔터하면 체크 풀기
//   · 가려진 사람도 체크는 그대로 (아래 처리 칸 숫자·근무 시작에 그대로 들어감)
//   · 맞는 사람이 없으면 '‘글자’와 맞는 사람이 없어요' + 종료한 사람 중에 있으면 한 줄 + '지우고 다시 찾기'
//   · 움직임 줄이기면 숫자 톡·테두리 없음 · 360px 옆으로 안 밀림
// ② 내 정보 비상연락처가 내 번호와 같으면 노란 한 줄 (쓰는 대로 · 저장돼 있던 것도) · 다른 번호면 사라짐 · 저장은 막지 않음
// node scripts/qa/batch528.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const U = (n) => `bbbbbbbb-0000-4000-8000-0000005280${String(n).padStart(2, '0')}`
const AP = (n) => `11111111-0000-4000-8000-0000005280${String(n).padStart(2, '0')}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const PEOPLE = [
  ['김민수', 'A게이트'],
  ['김민지', 'B게이트'],
  ['박서준', '주차'],
  ['이하늘', 'A게이트'],
  ['최지우', '주차'],
  ['정다은', 'B게이트'],
  ['한유진', 'A게이트'],
  ['오세훈', 'B게이트'],
  ['윤아름', 'A게이트'],
  ['강도윤', '주차'],
]

;(async () => {
  const b = await chromium.launch()
  const errs = []
  const pg = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const check = async (p) => {
    await p.goto(`${D}/admin/jobs/${J}?tab=att&view=check`)
    await p.locator('[data-roll-grid] [data-roll]').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
  }
  const ad = await pg(A)

  // ── 0. 사람이 적으면(1명) 찾기 칸 없음 (예전 그대로) ──
  await check(ad)
  ok('미출근+근무 중 8명 미만: 찾기 칸 없음', (await ad.locator('[data-roll-search]').count()) === 0 && (await ad.locator('[data-roll-grid] [data-roll]').count()) >= 1)

  // ── 확정자 10명 더 (1명 근무 중 · 1명 종료) ──
  const [w] = await rest(`users?id=eq.${W}`)
  for (let i = 0; i < PEOPLE.length; i++) {
    const [name, pos] = PEOPLE[i]
    const id = U(i + 1)
    await rest('users', 'POST', { ...w, id, name, phone: `0105280${String(i + 1).padStart(4, '0')}`, attendance: [], ratings: [] })
    await rest('applications', 'POST', { id: AP(i + 1), job_id: J, user_id: id, status: 'approved', position: pos, available_dates: null, created_at: new Date().toISOString(), user: { id, name, phone: '01012345678', birth_date: '1990-01-01', address: '서울', bank_name: '국민', bank_account_enc: null, account_holder: name, photo_at: null } })
  }
  const MINSU = U(1), SEOJUN = U(3), DOYUN = U(10)
  await rest('attendance', 'POST', { job_id: J, user_id: SEOJUN, work_date: today, clock_in: new Date(Date.now() - 3600e3).toISOString(), clock_out: null, source: 'app', note: null, confirmed: false, paid: false })
  await rest('attendance', 'POST', { job_id: J, user_id: DOYUN, work_date: today, clock_in: new Date(Date.now() - 5 * 3600e3).toISOString(), clock_out: new Date(Date.now() - 600e3).toISOString(), source: 'app', note: null, confirmed: false, paid: false })

  await check(ad)
  const q = ad.locator('[data-roll-search]')
  const cards = ad.locator('[data-roll-grid] [data-roll]')
  const visibleNames = () => ad.locator('[data-roll-grid] [data-roll] p.font-bold').allInnerTexts().then((l) => l.map(one))
  ok('8명 이상: 찾기 칸 보임 · 안내 글 쉬움', (await q.isVisible()) && (await q.getAttribute('placeholder')) === '이름·배치·초성으로 찾기')
  const all = (await cards.count())
  ok('처음: 미출근+근무 중 모두 (종료 1명은 접힘)', all === 10 && (await ad.locator('[data-roll-done] summary').innerText()).includes('종료 1명'), String(all))
  ok('360px: 옆으로 안 밀림 (찾기 칸)', await noSide(ad))

  // ── 1. 이름 일부 '민' → 김민수·김민지 ──
  await q.fill('민')
  await ad.waitForTimeout(150)
  let names = await visibleNames()
  ok("'민': 김민수·김민지만", names.length === 2 && names.includes('김민수') && names.includes('김민지'), names.join(','))
  ok("'2명' 숫자 · 맞는 글자 노란 표시", one(await ad.locator('[data-roll-count]').innerText()) === '2명' && (await ad.locator('[data-roll-hl]').first().innerText()) === '민')
  ok('여러 명이면 엔터 안내 없음', (await ad.locator('[data-roll-enter]').count()) === 0)
  await q.press('Enter')
  await ad.waitForTimeout(200)
  ok('여러 명일 때 엔터: 아무도 체크 안 됨', (await ad.locator('[data-roll-bar]').count()) === 0 && (await ad.locator('[data-roll][aria-pressed="true"]').count()) === 0)

  // ── 2. 초성 'ㄱㅁㅅ' → 김민수 한 명 · 엔터로 체크 ──
  await q.fill('ㄱㅁㅅ')
  await ad.waitForTimeout(150)
  names = await visibleNames()
  ok("초성 'ㄱㅁㅅ': 김민수 한 명 · 이름 전체 노란 표시", names.length === 1 && names[0] === '김민수' && (await ad.locator('[data-roll-hl]').first().innerText()) === '김민수', names.join(','))
  ok("한 명이면 '엔터(완료)를 누르면 바로 체크돼요'", one(await ad.locator('[data-roll-enter]').innerText()).includes('엔터(완료)를 누르면 바로 체크돼요'))
  if (SHOTS) { await q.evaluate((el) => el.scrollIntoView({ block: 'start' })); await ad.evaluate(() => scrollBy(0, -80)); await ad.waitForTimeout(100); await ad.screenshot({ path: `${SHOTS}/528-roll-one.png` }) }
  await q.press('Enter')
  const flashed = await ad.waitForSelector(`[data-roll="${MINSU}"][data-filled]`, { timeout: 1500 }).then(() => true).catch(() => false)
  ok('엔터: 체크한 카드 테두리 한 번 (data-filled)', flashed)
  await ad.waitForTimeout(500)
  ok('엔터: 김민수 체크됨 · 칸 비움 · 커서 그대로', (await ad.locator(`[data-roll="${MINSU}"]`).getAttribute('aria-pressed')) === 'true' && (await q.inputValue()) === '' && (await q.evaluate((el) => document.activeElement === el)))
  ok("'✓ 김민수 체크했어요 · 다음 사람을 찾아요'", one(await ad.locator('[data-roll-last="on"]').innerText()) === '✓ 김민수 체크했어요 · 다음 사람을 찾아요')
  ok("아래 처리 칸 '체크한 1명 근무 시작'", one(await ad.locator('[data-roll-start]').innerText()) === '체크한 1명 근무 시작')
  ok('테두리는 잠깐만 (0.4초 뒤 사라짐)', (await ad.locator('[data-roll][data-filled]').count()) === 0)
  ok('칸 비우면 다시 모두 보임', (await cards.count()) === 10)

  // ── 3. 배치 '주차' → 주차 사람만 · 김민수는 가려져도 체크 그대로 ──
  await q.fill('주 차')
  await ad.waitForTimeout(150)
  names = await visibleNames()
  ok("배치 '주 차'(띄어쓰기 무시): 주차 2명 (종료한 강도윤은 아래 종료 칸)", names.length === 2 && names.includes('박서준') && names.includes('최지우'), names.join(','))
  ok('가려진 김민수도 체크 그대로 (처리 칸 1명)', one(await ad.locator('[data-roll-start]').innerText()) === '체크한 1명 근무 시작' && (await ad.locator(`[data-roll="${MINSU}"]`).count()) === 0)
  ok("찾는 중이면 종료 칸도 맞는 사람만 '종료 1명'", (await ad.locator('[data-roll-done] summary').innerText()).includes('종료 1명'))

  // ── 4. 없는 이름 · 종료한 사람만 맞을 때 ──
  await q.fill('없는사람')
  await ad.locator('[data-roll-empty]').waitFor({ timeout: 3000 }).catch(() => {})
  ok("맞는 사람 없음: '‘없는사람’과 맞는 사람이 없어요' · '0명' 빨간 글", one(await ad.locator('[data-roll-empty]').innerText()).startsWith('‘없는사람’과 맞는 사람이 없어요') && (await ad.locator('[data-roll-count]').getAttribute('class')).includes('text-rose-600'))
  ok('맞는 사람 없음: 카드 칸·종료 칸 없음', (await ad.locator('[data-roll-grid]').count()) === 0 && (await ad.locator('[data-roll-done]').count()) === 0)
  await q.fill('박서준1')
  await ad.waitForTimeout(150)
  await q.fill('홍길동')
  await ad.waitForTimeout(150)
  ok("받침 있으면 '과': '‘홍길동’과 맞는 사람이 없어요'", one(await ad.locator('[data-roll-empty]').innerText()).startsWith('‘홍길동’과 맞는 사람이 없어요'))
  await q.fill('강도')
  await ad.waitForTimeout(150)
  ok("종료한 사람만 맞으면 '근무를 마친 사람 중에 1명 있어요 (아래 종료 칸)'", one(await ad.locator('[data-roll-empty]').innerText()).includes('근무를 마친 사람 중에 1명 있어요 (아래 종료 칸)') && (await ad.locator('[data-roll-done] summary').innerText()).includes('종료 1명'))
  if (SHOTS) { await q.evaluate((el) => el.scrollIntoView({ block: 'start' })); await ad.evaluate(() => scrollBy(0, -80)); await ad.waitForTimeout(100); await ad.screenshot({ path: `${SHOTS}/528-roll-empty.png` }) }
  await ad.locator('[data-roll-empty] button', { hasText: '지우고 다시 찾기' }).click()
  ok("'지우고 다시 찾기': 칸 비움 · 모두 보임 · 커서", (await q.inputValue()) === '' && (await cards.count()) === 10 && (await q.evaluate((el) => document.activeElement === el)))

  // ── 5. × 지우기 · 다시 엔터 = 체크 풀기 ──
  await q.fill('김민수')
  await ad.locator('[data-roll-clear]').click()
  ok('× 지우기: 칸 비움 · 모두 보임', (await q.inputValue()) === '' && (await cards.count()) === 10)
  await q.fill('ㄱㅁㅅ')
  await q.press('Enter')
  await ad.waitForTimeout(300)
  ok("다시 엔터: 체크 풀림 '김민수 체크를 풀었어요' · 처리 칸 사라짐", one(await ad.locator('[data-roll-last="off"]').innerText()) === '김민수 체크를 풀었어요' && (await ad.locator('[data-roll-bar]').count()) === 0)

  // ── 6. 찾아서 체크 → 가린 채로 근무 시작 (가려진 사람도 들어감) ──
  await q.fill('김민수')
  await q.press('Enter')
  await ad.waitForTimeout(200)
  await q.fill('하늘')
  await q.press('Enter')
  await ad.waitForTimeout(200)
  await q.fill('주차')
  await ad.waitForTimeout(150)
  ok("두 명 체크 후 '주차'로 가려도 '체크한 2명 근무 시작'", one(await ad.locator('[data-roll-start]').innerText()) === '체크한 2명 근무 시작')
  if (SHOTS) await ad.screenshot({ path: `${SHOTS}/528-roll-hidden-picked.png` })
  const startBtn = ad.locator('[data-roll-bar] form').first().locator('button[type="submit"]')
  await startBtn.click()
  await ad.waitForTimeout(300)
  await startBtn.click()
  let got = []
  for (let t = 0; t < 30; t++) {
    got = ((await rest(`attendance?job_id=eq.${J}&work_date=eq.${today}`)) ?? []).map((a) => a.user_id)
    if (got.includes(MINSU) && got.includes(U(4))) break
    await ad.waitForTimeout(300)
  }
  ok('근무 시작: 가려진 김민수·이하늘 모두 기록됨', got.includes(MINSU) && got.includes(U(4)), got.length + '건')
  ok('360px: 옆으로 안 밀림 (처리 후)', await noSide(ad))

  // ── 7. 움직임 줄이기: 숫자 톡·테두리 없음 ──
  const rm = await pg(A, { reducedMotion: 'reduce' })
  await check(rm)
  const rq = rm.locator('[data-roll-search]')
  await rq.fill('ㅇㅅㅎ')
  await rm.waitForTimeout(150)
  ok('움직임 줄이기: 숫자 톡 없음', (await rm.locator('[data-roll-count]').evaluate((el) => getComputedStyle(el).animationName)) === 'none')
  await rq.press('Enter')
  const rmFlash = await rm.waitForSelector('[data-roll][data-filled]', { timeout: 1500 }).catch(() => null)
  ok('움직임 줄이기: 엔터로 체크해도 테두리 움직임 없음', !!rmFlash && (await rmFlash.evaluate((el) => getComputedStyle(el).animationName).catch(() => 'none')) === 'none')
  ok('움직임 줄이기: 체크는 그대로 됨', (await rm.locator(`[data-roll="${U(8)}"]`).getAttribute('aria-pressed')) === 'true')

  // ── 8. 내 정보: 비상연락처 = 내 번호 (근무자 010-3333-4444) ──
  const wk = await pg(W)
  await wk.goto(`${D}/me/profile`)
  const em = wk.locator('#emergency_phone')
  await em.waitFor({ timeout: 15000 }).catch(() => {})
  const self = wk.locator('[data-emergency-self]')
  ok('처음(비어 있음): 안내 없음', (await self.count()) === 0)
  await em.pressSequentially('01033334444', { delay: 20 })
  await self.waitFor({ timeout: 3000 }).catch(() => {})
  ok("내 번호를 쓰면: '비상연락처가 내 번호와 같아요 · … 가족이나 지인 번호를 적어 주세요'", one(await self.innerText().catch(() => '')) === '비상연락처가 내 번호와 같아요 · 나와 연락이 안 될 때 담당자가 거는 번호라 가족이나 지인 번호를 적어 주세요', one(await self.innerText().catch(() => '')))
  const selfBox = await self.boundingBox()
  ok('360px: 옆으로 안 밀림 · 세 줄 이하', (await noSide(wk)) && selfBox && selfBox.height <= 64, selfBox ? `${Math.round(selfBox.height)}px` : '')
  if (SHOTS) await wk.locator('#profile-form').screenshot({ path: `${SHOTS}/528-emergency-self.png` }).catch(() => {})
  await em.fill('')
  await em.pressSequentially('01055556666', { delay: 20 })
  await wk.waitForTimeout(150)
  ok('다른 번호면 사라짐', (await self.count()) === 0)
  await em.fill('')
  await em.pressSequentially('0103333', { delay: 20 })
  await wk.waitForTimeout(150)
  ok('다 쓰기 전(7자리)엔 안 보임', (await self.count()) === 0)
  // 저장돼 있던 비상연락처가 내 번호면 들어오자마자 보임
  await rest(`users?id=eq.${W}`, 'PATCH', { emergency_phone: '010-3333-4444' })
  await wk.goto(`${D}/me/profile`)
  await em.waitFor({ timeout: 15000 }).catch(() => {})
  ok('저장돼 있던 비상연락처가 내 번호면 들어오자마자 보임', await self.isVisible().catch(() => false))
  ok('저장은 막지 않음 (저장 버튼 그대로)', await wk.locator('#profile-form button[type="submit"]').last().isEnabled())
  const wrm = await pg(W, { reducedMotion: 'reduce' })
  await wrm.goto(`${D}/me/profile`)
  await wrm.locator('[data-emergency-self]').waitFor({ timeout: 15000 }).catch(() => {})
  ok('움직임 줄이기: 안내가 톡 튀지 않음', (await wrm.locator('[data-emergency-self]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')) === 'none')
  await rest(`users?id=eq.${W}`, 'PATCH', { emergency_phone: null })

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
