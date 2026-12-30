// ✏️ 정기 개선 2026-12-30 17:35 새 파일
// 기능(여러 회사 함께 쓰기) · 회사 설정 '내 회사 n곳 한눈에'의 주황 칩을 누르면 그 칸으로
//   지금 회사 칩 → 아래 회사 설정의 그 칸으로 내려가 커서 · 다른 회사 칩 → 그 회사로 바꾸고(서버가 내 회사인지 다시 확인) 바뀐 화면에서 그 칸으로
//   저장 안 한 내용이 있으면 '설정 보기'처럼 한 번 멈춤 · 남의 회사 id·오래된 기록은 무시 · 칩 글자는 그대로
// 디자인 · 칩 끝 '›' · 누를 때 0.15초 눌림 · 도착한 칸 0.3초 주황 테두리 · 움직임 줄이기면 움직임 없음 · 360px 옆으로 안 밀림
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

const O = 'aaaaaaaa-0000-4000-8000-000000006981' // 본사698 대표 + 둘째698 관리자
const CH = '99999999-0000-4000-8000-000000006981' // 처음 보는 회사 — 사업자번호 없음 · 기본 시급 9,000원
const CS = '99999999-0000-4000-8000-000000006982' // 내 다른 회사 — 사업자번호·문의 연락처 없음 · 주소 번지 없음 · 시급 10,500원
const CX = '99999999-0000-4000-8000-000000006983' // 소속 안 된 회사 — 안 보이고 못 바꿈
const USERS = [O]
const COS = [CH, CS, CX]
const LAND = 'hw-my-co-land'

;(async () => {
  const at = new Date(Date.now() - 864e5 * 5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  for (const [co, name, code, addr, wage] of [
    [CH, '주식회사 본사698', 'HQ6981ZZ', '서울 중구 세종대로 110', 9000],
    [CS, '둘째698', 'SB6982ZZ', '부산 해운대구', 10500],
    [CX, '남의698', 'OT6983ZZ', '대구', 12000],
  ]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, contact_phone: null, join_code: code, company_address: addr, default_hourly_wage: wage, created_at: at })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표698', phone: null, is_super: false })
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

  try {
    // ── ① 처음 화면: 주황 칩이 버튼 · 글자 그대로 · 끝에 '›' · 회색 참고 칩은 그대로 ──
    let p = await mk(O, { company: CH })
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    await openCos(p)
    ok('1 내 회사 2곳만 (소속 안 된 회사 없음)', (await p.locator('[data-my-co]').count()) === 2 && (await row(p, CX).count()) === 0)
    const chH = row(p, CH).locator('[data-my-co-miss="사업자번호"]')
    ok("1 지금 회사 '사업자번호 없음' = 버튼 · 글자 그대로", (await chH.evaluate((e) => e.tagName)) === 'BUTTON' && one(await chH.textContent()) === '사업자번호 없음' && (await chH.getAttribute('type')) === 'button', one(await chH.textContent()))
    const after = await chH.evaluate((e) => getComputedStyle(e, '::after').content)
    ok("1 칩 끝 '›' (글자에는 안 들어감)", after.includes('›'), after)
    const trans = await chH.evaluate((e) => [getComputedStyle(e).transitionDuration, getComputedStyle(e).cursor])
    ok('1 눌림 0.15초 · 손가락 모양', trans[0].split(',').some((x) => x.trim() === '0.15s') && trans[1] === 'pointer', JSON.stringify(trans))
    const chS = row(p, CS).locator('[data-my-co-miss="사업자번호"]')
    const sAttr = await chS.evaluate((e) => [e.tagName, e.getAttribute('type'), e.getAttribute('form'), e.getAttribute('name'), e.getAttribute('value')])
    ok("1 다른 회사 칩 = 회사 바꾸기 폼 버튼", JSON.stringify(sAttr) === JSON.stringify(['BUTTON', 'submit', 'my-cos-switch', 'company', CS]), JSON.stringify(sAttr))
    ok("1 낮은 시급 칩(9,000원) 버튼 · 글자 그대로", one(await row(p, CH).locator('button[data-my-co-wage]').textContent().catch(() => '')) === '시급 9,000원 · 최저보다 낮음')
    ok("1 다른 회사 '주소 번지 없음'·'1/1부터' 칩도 버튼", (await row(p, CS).locator('button[data-my-co-addr-nonum]').count()) === 1 && (await row(p, CS).locator('button[data-my-co-wage27]').count()) === 1)
    ok('1 360px 옆으로 안 밀림', await noSide(p))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/698-1-chips.png` })

    // ── ② 지금 회사 칩 → 그 칸으로 (화면·회사 그대로) + 0.3초 테두리 ──
    await chH.click()
    await sleep(120)
    const anims = await p.locator('form input[name="business_no"]').evaluate((e) => e.getAnimations().map((a) => [a.effect?.getTiming().duration, a.effect?.getTiming().delay]))
    ok('2 사업자등록번호 칸에 커서', await waitActive(p, 'business_no'), await active(p))
    ok('2 도착 표시 · 0.3초 테두리', (await landed(p, 'business_no')) === 1 && anims.some((a) => a[0] === 300), JSON.stringify(anims))
    ok('2 회사·주소 그대로', (await here(p)).includes('본사698') && new URL(p.url()).pathname === '/admin/settings')
    await row(p, CH).locator('button[data-my-co-wage]').click()
    ok('2 낮은 시급 칩 → 기본 시급 칸', await waitActive(p, 'default_hourly_wage'), await active(p))

    // ── ③ 다른 회사 칩 → 그 회사로 바꾸고 그 칸으로 ──
    await chS.click()
    ok('3 둘째698 설정으로 바뀜', await waitHere(p, '둘째698'), await here(p))
    ok('3 바뀐 화면에서 사업자등록번호 칸에 커서', await waitActive(p, 'business_no', 6000), await active(p))
    ok('3 기록은 한 번 쓰고 지움', (await land(p)) === null, String(await land(p)))
    if (SHOTS) { await sleep(450); await p.screenshot({ path: `${SHOTS}/698-2-landed.png` }) } // ✏️ 정기 개선 2026-12-30 17:35: 도착 화면 사진
    await openCos(p)
    const nowS = row(p, CS).locator('[data-my-co-miss="문의 연락처"]')
    ok("3 이제 지금 회사 칩은 type=button", (await nowS.getAttribute('type')) === 'button')
    await nowS.click()
    ok('3 문의 연락처 칸에 커서', await waitActive(p, 'contact_phone'), await active(p))
    await row(p, CS).locator('button[data-my-co-addr-nonum]').click()
    ok("3 '주소 번지 없음' → 회사 주소 칸", await waitActive(p, 'company_address'), await active(p))

    // ── ④ 저장 안 한 내용이 있으면 한 번 멈춤 ──
    const addr = p.locator('form input[name="company_address"]')
    await addr.click(); await addr.press('End'); await addr.pressSequentially(' 1', { delay: 20 })
    await sleep(300)
    const dirty = await p.evaluate(() => document.documentElement.dataset.unsavedForm)
    ok('4 저장 안 한 내용 표시', dirty === '1', String(dirty))
    await openCos(p)
    await row(p, CH).locator('[data-my-co-miss="사업자번호"]').click()
    await sleep(1500)
    ok('4 첫 번째 누름: 회사 안 바뀜 · 기록 안 남김', (await here(p)).includes('둘째698') && (await land(p)) === null, await here(p))
    await p.close()

    // ── ⑤ 남의 회사 id·오래된 기록은 무시 · 서버가 남의 회사로 못 바꾸게 ──
    p = await mk(O, { company: CS })
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    await p.evaluate(([k, co]) => sessionStorage.setItem(k, JSON.stringify({ co, key: 'business_no', t: Date.now() })), [LAND, CX])
    await p.reload({ waitUntil: 'networkidle' })
    await sleep(800)
    ok('5 남의 회사 id 기록 → 칸으로 안 감 · 지움', (await landed(p, 'business_no')) === 0 && (await land(p)) === null)
    await p.evaluate(([k, co]) => sessionStorage.setItem(k, JSON.stringify({ co, key: 'business_no', t: Date.now() - 120000 })), [LAND, CS])
    await p.reload({ waitUntil: 'networkidle' })
    await sleep(800)
    ok('5 2분 지난 기록 → 칸으로 안 감', (await landed(p, 'business_no')) === 0 && (await land(p)) === null)
    await p.evaluate(([k, co]) => sessionStorage.setItem(k, JSON.stringify({ co, key: 'password', t: Date.now() })), [LAND, CS])
    await p.reload({ waitUntil: 'networkidle' })
    await sleep(800)
    ok('5 모르는 칸 이름 → 아무것도 안 함', (await p.locator('[data-my-co-landed]').count()) === 0)
    await openCos(p)
    // 칩 값을 남의 회사로 바꿔 보내도 서버가 거절 (회사 그대로)
    const forged = row(p, CH).locator('[data-my-co-miss="사업자번호"]')
    await forged.evaluate((e, co) => e.setAttribute('value', co), CX)
    await forged.click()
    await sleep(2500)
    ok('5 남의 회사로 바꾸기 → 서버가 거절', !(await here(p)).includes('남의698'), await here(p))
    await p.close()

    // ── ⑥ 움직임 줄이기: 눌림·테두리 없음 · 칸으로는 감 ──
    p = await mk(O, { company: CH, reduce: true })
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    await openCos(p)
    const rc = row(p, CH).locator('[data-my-co-miss="사업자번호"]')
    const rt = await rc.evaluate((e) => getComputedStyle(e).transitionDuration)
    ok('6 움직임 줄이기: 눌림 없음 (0초 또는 0.01ms)', rt.split(',').every((x) => parseFloat(x) <= 0.0001), rt) // ✏️ 전역 줄이기 규칙은 0.01ms로 줄임
    await rc.click()
    await sleep(120)
    const ra = await p.locator('form input[name="business_no"]').evaluate((e) => e.getAnimations().length)
    ok('6 움직임 줄이기: 테두리 없음 · 칸에 커서', ra === 0 && (await waitActive(p, 'business_no')), String(ra))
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
