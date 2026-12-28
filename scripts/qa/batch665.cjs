// 묶음 665 (✏️ 정기 개선 2026-12-28 12:35 KST)
// 기능 · 여러 회사 — 외주 관리 '업체' 탭 '업체 찾기' (상호·분야·담당자·초성) + 내 다른 회사 업체도 함께 거름
//   · 이 회사엔 없고 내 다른 회사에만 있으면 '내 다른 회사에 n곳 있어요 · 가져오기 목록 보기' → 가져오기 칸이 펴지고 그 칸으로
//   · 내가 대표·관리자로 있는 다른 회사만 (소속 아닌 회사 · 최고 관리자 권한으로만 보이는 회사 업체는 화면에 아예 없음)
//   · 이 회사 업체 + 가져올 업체가 4곳 미만이면 칸 없음 · Esc로 지우면 모두 그대로
// 디자인 · 업체 카드 '견적 0건 · 선정 0건 · 지급 0원'의 0은 흐리게 (글자는 그대로) · 맞는 수 0.2초 톡 · 없음 카드 0.2초 내려옴
//   · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const C1 = '99999999-0000-4000-8000-000000000099'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const anim = (loc) => loc.evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
const id = (p, n) => `${p}-0000-4000-8000-${(0x6650000 + n).toString(16).padStart(12, '0')}`
// C2: M 대표 (내 다른 회사) · C3: 소속 아님 · C4: P만 대표 (업체 2곳뿐)
const [C2, C3, C4] = [1, 2, 3].map((n) => id('99999999', n))
// M: C1 관리자 + C2 대표 · N: 최고 관리자 (C1 관리자) · P: C4 대표
const [M, N, P] = [1, 2, 3].map((n) => id('aaaaaaaa', n))
const VID = (n) => id('66500000', n)
const OWN = ['한결사운드665', '바른렌탈665', '새벽조명665', '든든무대665']
const PAY = id('66500000', 99)

;(async () => {
  const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.aaaaaaaa-0000-4000-8000-000000000001`)
  const coName = { [C2]: '둘째상사665', [C3]: '남의회사665', [C4]: '작은회사665' }
  for (const [k, co] of [C2, C3, C4].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], join_code: `VF665${k}`, seal_image: null, created_at: ago(50) })
  await rest('users', 'POST', { ...ua, id: M, name: '두회사관리자665', phone: '01066500091', is_super: false })
  await rest('users', 'POST', { ...ua, id: N, name: '최고관리자665', phone: '01066500092', is_super: true })
  await rest('users', 'POST', { ...ua, id: P, name: '한회사관리자665', phone: '01066500093', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: M, role: 'admin', created_at: ago(50) })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: ago(50) })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: ago(50) })
  await rest('company_members', 'POST', { company_id: C4, user_id: P, role: 'owner', created_at: ago(50) })
  // 번호는 비워 둠 (화면 사진에 번호가 안 나오게)
  const base = { user_id: null, email: null, phone: null, business_no: null, bank_name: null, account_holder: null, memo: null, active: true, created_at: ago(48) }
  const vend = [
    [1, C1, OWN[0], '음향', '김담당665'],
    [2, C1, OWN[1], '렌탈', '이담당'],
    [3, C1, OWN[2], '조명', '박담당'],
    [4, C1, OWN[3], '무대', '최담당'],
    [5, C2, '푸른사운드665', '음향', '정담당'],
    [6, C2, '하늘드론665', '촬영', '한담당'],
    [7, C2, OWN[0], '음향', '김담당665'], // 같은 상호가 이미 C1에 있어 가져오기에서 빠짐
    [8, C3, '남의사운드665', '음향', '남담당'],
    [9, C4, '작은렌탈665', '렌탈', '갑담당'],
    [10, C4, '작은조명665', '조명', '을담당'],
  ]
  for (const [n, co, name, category, contact_name] of vend) await rest('vendors', 'POST', { ...base, id: VID(n), company_id: co, name, category, contact_name })
  // 한결사운드665만 지급 기록 하나 (0이 아닌 칸은 흐리지 않음)
  await rest('vendor_payments', 'POST', { id: PAY, company_id: C1, vendor_id: VID(1), amount: 330000, paid_at: ago(30), due_date: null, created_at: ago(40) })

  const b = await chromium.launch()
  const errs = []
  const ctxOf = async (uid, { company = null, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  // 내가 만든 업체 카드 중 보이는 것
  const shownOwn = (p) => p.$$eval('[data-vendor-card]', (els) => els.filter((e) => e.style.display !== 'none').map((e) => e.getAttribute('data-find').split(' ')[0]).filter((n) => n.endsWith('665')))
  const shownRows = (p) => p.$$eval('[data-vendor-import-row]', (els) => els.filter((e) => e.style.display !== 'none').map((e) => e.getAttribute('data-find').split(' ')[0]).filter((n) => n.endsWith('665')))
  const foldShown = (p) => p.locator('[data-vendor-import]').evaluate((e) => e.closest('details').style.display !== 'none').catch(() => null)

  try {
    // ── 1. 두 회사를 맡은 M (지금 C1)
    const m = await ctxOf(M, { company: C1 })
    await m.goto(`${D}/admin/vendors?tab=list`, { waitUntil: 'networkidle' })
    const find = m.locator('[data-vendor-find]')
    const input = m.locator('[data-vendor-find-input]')
    ok("'업체 찾기' 칸이 보임 (이 회사 4곳 + 가져올 업체)", (await find.count()) === 1 && (await input.isVisible()))
    const html = await m.content()
    ok('소속 아닌 회사 업체는 화면에 없음 (남의사운드665)', !html.includes('남의사운드665'))
    ok('가져오기 목록: 내 다른 회사 업체 2곳 (같은 상호는 빠짐)', JSON.stringify((await shownRows(m)).sort()) === JSON.stringify(['푸른사운드665', '하늘드론665'].sort()), JSON.stringify(await shownRows(m)))
    ok('처음엔 내 업체 4곳 모두 보임', (await shownOwn(m)).length === 4)
    ok('360px 옆으로 안 밀림 (처음)', await noSide(m))

    // 상호로 찾기: 이 회사 1곳 + 내 다른 회사 1곳
    await input.fill('사운드665')
    await m.waitForTimeout(250)
    ok("'사운드665' → 이 회사 한결사운드665만", JSON.stringify(await shownOwn(m)) === JSON.stringify(['한결사운드665']), JSON.stringify(await shownOwn(m)))
    const cnt = m.locator('[data-vendor-find-count]')
    ok("맞는 수 '‘사운드665’ 업체 1곳'", (await cnt.getAttribute('data-vendor-find-count')) === '1' && one(await cnt.textContent()).includes('‘사운드665’ 업체 1곳'), one(await cnt.textContent().catch(() => '')))
    ok('맞는 수 0.2초 톡 (pop)', (await anim(cnt)).includes('pop'))
    const other = m.locator('[data-vendor-find-other]')
    ok("'· 내 다른 회사에 1곳 ›'", (await other.count()) === 1 && one(await other.textContent()).includes('내 다른 회사에 1곳'))
    ok('가져오기 목록도 같은 글자로 거름 → 푸른사운드665만', JSON.stringify(await shownRows(m)) === JSON.stringify(['푸른사운드665']))
    if (SHOTS) await m.screenshot({ path: `${SHOTS}/1.png` })
    await other.click()
    await m.waitForTimeout(500)
    const fold = m.locator('details:has([data-vendor-import])')
    ok('누르면 가져오기 칸이 펴지고 그 칸으로 (테두리 한 번)', (await fold.evaluate((d) => d.open)) && (await fold.getAttribute('data-vendor-find-landed')) === '')
    const top = await fold.evaluate((d) => d.getBoundingClientRect().top)
    ok('가져오기 칸이 화면 안에 들어옴', top >= -5 && top < 500, String(Math.round(top)))

    // 이 회사엔 없고 내 다른 회사에만
    await m.goto(`${D}/admin/vendors?tab=list`, { waitUntil: 'networkidle' })
    await input.fill('드론665')
    await m.waitForTimeout(250)
    const none = m.locator('[data-vendor-find-none]')
    ok("'드론665' → '맞는 업체가 없어요'", (await none.count()) === 1 && one(await none.textContent()).includes('‘드론665’에 맞는 업체가 없어요') && (await shownOwn(m)).length === 0)
    ok('없음 카드 0.2초 내려옴 (slide-down)', (await anim(none)).includes('slide-down'))
    const other2 = none.locator('[data-vendor-find-other]')
    ok("'내 다른 회사에 1곳 있어요 · 가져오기 목록 보기'", one(await other2.textContent().catch(() => '')).includes('내 다른 회사에 1곳 있어요 · 가져오기 목록 보기'))
    ok('360px 옆으로 안 밀림 (없음 카드)', await noSide(m))
    if (SHOTS) await m.screenshot({ path: `${SHOTS}/2.png` })
    await other2.click()
    await m.waitForTimeout(500)
    ok('가져오기 칸이 펴지고 하늘드론665만 보임', (await fold.evaluate((d) => d.open)) && JSON.stringify(await shownRows(m)) === JSON.stringify(['하늘드론665']))
    if (SHOTS) await m.screenshot({ path: `${SHOTS}/3.png` })

    // 초성·분야·담당자
    await input.fill('ㄷㄷㅁㄷ')
    await m.waitForTimeout(200)
    ok("초성 'ㄷㄷㅁㄷ' → 든든무대665", JSON.stringify(await shownOwn(m)) === JSON.stringify(['든든무대665']), JSON.stringify(await shownOwn(m)))
    await input.fill('렌탈')
    await m.waitForTimeout(200)
    ok("분야 '렌탈' → 바른렌탈665 (내 업체 중)", JSON.stringify(await shownOwn(m)) === JSON.stringify(['바른렌탈665']), JSON.stringify(await shownOwn(m)))
    await input.fill('김담당665')
    await m.waitForTimeout(200)
    ok("담당자 '김담당665' → 한결사운드665", JSON.stringify(await shownOwn(m)) === JSON.stringify(['한결사운드665']))

    // 어디에도 없음 → 가져오기 칸도 잠깐 숨김
    await input.fill('없는업체665')
    await m.waitForTimeout(200)
    ok("'없는업체665' → 없음 카드 · 다른 회사 버튼 없음", (await none.count()) === 1 && (await none.locator('[data-vendor-find-other]').count()) === 0)
    ok('맞는 게 없는 가져오기 칸은 찾는 동안 숨김', (await foldShown(m)) === false)
    // Esc → 모두 그대로
    await input.press('Escape')
    await m.waitForTimeout(200)
    ok('Esc → 글자 지워지고 내 업체 4곳 · 가져오기 칸·줄 그대로', (await input.inputValue()) === '' && (await shownOwn(m)).length === 4 && (await foldShown(m)) === true && (await shownRows(m)).length === 2)

    // 0인 숫자는 흐리게 (글자는 그대로)
    const card = m.locator(`[data-vendor-card="${VID(2)}"]`)
    const line = card.locator('p:has([data-vendor-stat])')
    ok("바른렌탈665 줄 글자 그대로 '견적 0건 · 선정 0건 · 지급 0원'", one(await line.textContent()) === '견적 0건 · 선정 0건 · 지급 0원', one(await line.textContent()))
    const z = await card.locator('[data-vendor-stat]').evaluateAll((els) => els.map((e) => ({ z: e.hasAttribute('data-zero'), c: getComputedStyle(e).color, p: getComputedStyle(e.parentElement).color })))
    ok('0인 칸 3개 모두 흐림 (부모 글자색과 다름)', z.length === 3 && z.every((x) => x.z && x.c !== x.p), JSON.stringify(z))
    const paid = m.locator(`[data-vendor-card="${VID(1)}"] [data-vendor-stat="paid"]`)
    ok('지급 330,000원 칸은 흐리지 않음', !(await paid.evaluate((e) => e.hasAttribute('data-zero'))) && one(await paid.textContent()) === '지급 330,000원')
    if (SHOTS) await card.screenshot({ path: `${SHOTS}/4.png` })

    // ── 2. 움직임 줄이기
    const r = await ctxOf(M, { company: C1, reduce: true })
    await r.goto(`${D}/admin/vendors?tab=list`, { waitUntil: 'networkidle' })
    await r.locator('[data-vendor-find-input]').fill('사운드665')
    await r.waitForTimeout(200)
    ok('움직임 줄이기: 맞는 수 톡 없음', (await anim(r.locator('[data-vendor-find-count]'))) === 'none')
    await r.locator('[data-vendor-find-input]').fill('드론665')
    await r.waitForTimeout(200)
    ok('움직임 줄이기: 없음 카드 내려옴 없음', (await anim(r.locator('[data-vendor-find-none]'))) === 'none')

    // ── 3. 최고 관리자 N (C1 관리자): 최고 관리자 권한으로만 보이는 회사 업체는 안 나옴
    const n = await ctxOf(N, { company: C1 })
    await n.goto(`${D}/admin/vendors?tab=list`, { waitUntil: 'networkidle' })
    const nh = await n.content()
    ok('최고 관리자: 소속 아닌 회사 업체(푸른사운드665·하늘드론665·남의사운드665)는 화면에 없음', !nh.includes('푸른사운드665') && !nh.includes('하늘드론665') && !nh.includes('남의사운드665'))
    ok('최고 관리자: 이 회사 업체 4곳이라 찾기 칸은 보임', (await n.locator('[data-vendor-find]').count()) === 1)
    await n.locator('[data-vendor-find-input]').fill('드론665')
    await n.waitForTimeout(200)
    ok("최고 관리자: '드론665' → 없음 · 다른 회사 버튼 없음", (await n.locator('[data-vendor-find-none]').count()) === 1 && (await n.locator('[data-vendor-find-other]').count()) === 0)

    // ── 4. 업체 2곳뿐인 회사 (P · C4): 칸 없음
    const p4 = await ctxOf(P, { company: C4 })
    await p4.goto(`${D}/admin/vendors?tab=list`, { waitUntil: 'networkidle' })
    ok('업체 2곳뿐이면 찾기 칸 없음 · 카드는 그대로 2곳', (await p4.locator('[data-vendor-find]').count()) === 0 && (await p4.locator('[data-vendor-card]').count()) === 2)

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    await rest(`vendor_payments?id=eq.${PAY}`, 'DELETE')
    for (let i = 1; i <= 10; i++) await rest(`vendors?id=eq.${VID(i)}`, 'DELETE')
    for (const u of [M, N, P]) { await rest(`company_members?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    for (const c of [C2, C3, C4]) { await rest(`audit_logs?company_id=eq.${c}`, 'DELETE'); await rest(`companies?id=eq.${c}`, 'DELETE') }
  }
  console.log(fails ? `== batch665: ${fails} FAIL` : '== batch665: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
