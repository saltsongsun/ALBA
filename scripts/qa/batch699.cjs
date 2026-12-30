// ✏️ 정기 개선 2026-12-30 18:35 새 파일
// 기능(여러 회사 함께 쓰기) · 회사 설정 '내 회사 n곳 한눈에'로 다른 회사 설정에 넘어간 뒤 '‘본사’에서 넘어왔어요 · ‹ 돌아가기' 줄
//   '설정 보기'·주황 칩으로 넘어갈 때만 · 돌아가기 = 같은 회사 바꾸기 폼(서버가 내 회사인지 다시 확인) · ✕로 닫기 · 저장 안 한 내용이 있으면 한 번 멈춤
//   남의 회사 id·10분 지난 기록·다른 길로 온 회사는 무시하고 지움
// 디자인 · 줄 0.2초 내려옴 · 회사 동그라미 0.25초 톡 · 버튼 0.15초 눌림 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').replace(/\s*·\s*/g, ' · ').trim()

const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const O = 'aaaaaaaa-0000-4000-8000-000000006991' // 본사699 대표 + 둘째699 관리자
const CH = '99999999-0000-4000-8000-000000006991' // 처음 보는 회사 — 사업자번호 없음 · 기본 시급 9,000원
const CS = '99999999-0000-4000-8000-000000006992' // 내 다른 회사 — 사업자번호·문의 연락처 없음 · 주소 번지 없음 · 시급 10,500원
const CX = '99999999-0000-4000-8000-000000006993' // 소속 안 된 회사 — 안 보이고 못 바꿈
const USERS = [O]
const COS = [CH, CS, CX]
const FROM = 'hw-my-co-from'

;(async () => {
  const at = new Date(Date.now() - 864e5 * 5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  for (const [co, name, code, addr, wage] of [
    [CH, '주식회사 본사699', 'HQ6991ZY', '서울 중구 세종대로 110', 9000],
    [CS, '둘째699', 'SB6992ZY', '부산 해운대구', 10500],
    [CX, '남의699', 'OT6993ZY', '대구', 12000],
  ]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, contact_phone: null, join_code: code, company_address: addr, default_hourly_wage: wage, created_at: at })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표699', phone: null, is_super: false })
  for (const [co, role] of [[CH, 'owner'], [CS, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: O, role, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = []
    if (uid) cks.push({ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D })
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    if (cks.length) await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const openCos = async (p) => {
    const d = p.locator('[data-my-cos]')
    if (!(await d.evaluate((e) => e.open))) await d.locator('summary').first().click()
    await sleep(400)
  }
  const row = (p, co) => p.locator(`[data-my-co="${co}"]`)
  const active = (p) => p.evaluate(() => document.activeElement?.getAttribute('name') || document.activeElement?.closest('#seal')?.id || document.activeElement?.tagName || '')
  const here = async (p) => one(await p.locator('[data-settings-company]').textContent().catch(() => ''))
  const landed = (p, name) => p.locator(`form input[name="${name}"][data-my-co-landed]`).count()
  const waitHere = async (p, name, ms = 12000) => {
    const t = Date.now()
    while (Date.now() - t < ms) { if ((await here(p)).includes(name)) return true; await sleep(250) }
    return false
  }
  const waitActive = async (p, name, ms = 5000) => {
    const t = Date.now()
    while (Date.now() - t < ms) { if ((await active(p)) === name) return true; await sleep(150) }
    return false
  }
  const land = (p) => p.evaluate((k) => { try { return sessionStorage.getItem(k) } catch { return 'ERR' } }, LAND)

  const back = (p) => p.locator('[data-my-co-back]')
  const from = (p) => p.evaluate((k) => { try { return sessionStorage.getItem(k) } catch { return 'ERR' } }, FROM)
  const setFrom = (p, v) => p.evaluate(([k, v]) => sessionStorage.setItem(k, JSON.stringify(v)), [FROM, v])
  try {
    // ── ① 처음 화면: 줄 없음 ──
    let p = await mk(O, { company: CH })
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    ok('1 처음엔 돌아가기 줄 없음', (await back(p).count()) === 0)

    // ── ② '설정 보기'로 둘째699 → 줄 보임 ──
    await openCos(p)
    await row(p, CS).locator('[data-my-co-switch]').click()
    ok('2 둘째699 설정으로 바뀜', await waitHere(p, '둘째699'), await here(p))
    await back(p).waitFor({ timeout: 8000 }).catch(() => {})
    ok('2 줄 보임 · 돌아갈 회사 = 본사699', (await back(p).getAttribute('data-my-co-back').catch(() => '')) === CH)
    ok("2 글자 '‘본사699’에서 넘어왔어요'", one(await back(p).locator('span').last().textContent().catch(() => '')) === '‘본사699’에서 넘어왔어요', one(await back(p).textContent().catch(() => '')))
    const go = back(p).locator('[data-my-co-back-go]')
    const gAttr = await go.evaluate((e) => [e.tagName, e.getAttribute('type'), e.getAttribute('form'), e.getAttribute('name'), e.getAttribute('value'), e.textContent.trim()])
    ok("2 '‹ 돌아가기' = 회사 바꾸기 폼 버튼", JSON.stringify(gAttr) === JSON.stringify(['BUTTON', 'submit', 'my-cos-switch', 'company', CH, '‹ 돌아가기']), JSON.stringify(gAttr))
    const an = await back(p).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('2 줄 0.2초 내려옴', an[0].includes('slide-down') && an[1] === '0.2s', JSON.stringify(an))
    const mk2 = await back(p).locator('> :first-child').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('2 회사 동그라미 0.25초 톡', mk2[0].includes('pop') && mk2[1] === '0.25s', JSON.stringify(mk2))
    const gt = await go.evaluate((e) => getComputedStyle(e).transitionDuration)
    ok('2 버튼 눌림 0.15초', gt.split(',').some((x) => x.trim() === '0.15s'), gt)
    const st = JSON.parse((await from(p)) || '{}')
    ok('2 기록엔 회사 id 두 개·시각만', st.from === CH && st.to === CS && typeof st.t === 'number' && Object.keys(st).length === 3, JSON.stringify(Object.keys(st)))
    ok('2 360px 옆으로 안 밀림', await noSide(p))
    if (SHOTS) { await sleep(300); await p.screenshot({ path: `${SHOTS}/699-1-back.png` }) }

    // ── ③ 돌아가기 → 본사699 · 줄 사라짐 · 기록 지움 ──
    await go.click()
    ok('3 본사699 설정으로 돌아옴', await waitHere(p, '본사699'), await here(p))
    await sleep(600)
    ok('3 돌아온 뒤 줄 없음 · 기록 지움 (왔다 갔다 줄 안 생김)', (await back(p).count()) === 0 && (await from(p)) === null, String(await from(p)))

    // ── ④ 주황 칩으로 넘어가도 줄 · ✕로 닫기 ──
    await openCos(p)
    await row(p, CS).locator('[data-my-co-miss="사업자번호"]').click()
    ok('4 주황 칩 → 둘째699', await waitHere(p, '둘째699'), await here(p))
    await back(p).waitFor({ timeout: 8000 }).catch(() => {})
    ok('4 줄 보임 (본사699로)', (await back(p).getAttribute('data-my-co-back').catch(() => '')) === CH)
    ok('4 칩 칸 도착도 그대로 (사업자등록번호 칸 커서)', await waitActive(p, 'business_no', 6000), await active(p))
    await back(p).locator('[data-my-co-back-close]').click()
    await sleep(300)
    ok('4 ✕ → 줄 없음 · 기록 지움', (await back(p).count()) === 0 && (await from(p)) === null)
    await p.reload({ waitUntil: 'networkidle' })
    await sleep(600)
    ok('4 새로 열어도 줄 없음', (await back(p).count()) === 0)

    // ── ⑤ 남의 회사·오래된 기록·다른 회사 기록은 무시하고 지움 ──
    await setFrom(p, { from: CX, to: CS, t: Date.now() })
    await p.reload({ waitUntil: 'networkidle' })
    await sleep(800)
    ok('5 남의 회사 id → 줄 없음 · 지움', (await back(p).count()) === 0 && (await from(p)) === null)
    await setFrom(p, { from: CH, to: CS, t: Date.now() - 11 * 60_000 })
    await p.reload({ waitUntil: 'networkidle' })
    await sleep(800)
    ok('5 10분 지난 기록 → 줄 없음 · 지움', (await back(p).count()) === 0 && (await from(p)) === null)
    await setFrom(p, { from: CS, to: CH, t: Date.now() })
    await p.reload({ waitUntil: 'networkidle' })
    await sleep(800)
    ok('5 다른 회사로 가는 기록(지금 회사와 다름) → 줄 없음 · 지움', (await back(p).count()) === 0 && (await from(p)) === null)
    // 버튼 값을 남의 회사로 바꿔 보내도 서버가 거절
    await setFrom(p, { from: CH, to: CS, t: Date.now() })
    await p.reload({ waitUntil: 'networkidle' })
    await back(p).waitFor({ timeout: 8000 }).catch(() => {})
    await back(p).locator('[data-my-co-back-go]').evaluate((e, co) => e.setAttribute('value', co), CX)
    await back(p).locator('[data-my-co-back-go]').click()
    await sleep(2500)
    ok('5 남의 회사로 바꾸기 → 서버가 거절', !(await here(p)).includes('남의699'), await here(p))

    // ── ⑥ 저장 안 한 내용 → 첫 번째 누름은 멈춤 (기록도 그대로) ──
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    if (!(await here(p)).includes('둘째699')) { await openCos(p); await row(p, CS).locator('[data-my-co-switch]').click(); await waitHere(p, '둘째699') }
    await setFrom(p, { from: CH, to: CS, t: Date.now() })
    await p.reload({ waitUntil: 'networkidle' })
    await back(p).waitFor({ timeout: 8000 }).catch(() => {})
    const addr = p.locator('form input[name="company_address"]')
    await addr.click(); await addr.press('End'); await addr.pressSequentially(' 2', { delay: 20 })
    await sleep(300)
    ok('6 저장 안 한 내용 표시', (await p.evaluate(() => document.documentElement.dataset.unsavedForm)) === '1')
    await back(p).locator('[data-my-co-back-go]').click()
    await sleep(1500)
    ok('6 첫 번째 누름: 회사 안 바뀜 · 줄·기록 그대로', (await here(p)).includes('둘째699') && (await back(p).count()) === 1 && (await from(p)) !== null, await here(p))
    await p.close()

    // ── ⑦ 움직임 줄이기 ──
    p = await mk(O, { company: CS, reduce: true })
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    await setFrom(p, { from: CH, to: CS, t: Date.now() })
    await p.reload({ waitUntil: 'networkidle' })
    await back(p).waitFor({ timeout: 8000 }).catch(() => {})
    const ra = await back(p).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e.firstElementChild).animationName, getComputedStyle(e.querySelector('[data-my-co-back-go]')).transitionDuration])
    ok('7 움직임 줄이기: 내려옴·톡·눌림 없음', ra[0] === 'none' && ra[1] === 'none' && ra[2].split(',').every((x) => parseFloat(x) <= 0.0001), JSON.stringify(ra))
    await p.close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const co of COS) await rest(`company_members?company_id=eq.${co}`, 'DELETE')
    for (const uid of USERS) {
      await rest(`company_members?user_id=eq.${uid}`, 'DELETE')
      await rest(`users?id=eq.${uid}`, 'DELETE')
    }
    for (const co of COS) await rest(`companies?id=eq.${co}`, 'DELETE')
    const left = [
      ...((await rest(`company_members?user_id=in.(${USERS.join(',')})`)) ?? []),
      ...((await rest(`users?id=in.(${USERS.join(',')})`)) ?? []),
      ...((await rest(`companies?id=in.(${COS.join(',')})`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})()
