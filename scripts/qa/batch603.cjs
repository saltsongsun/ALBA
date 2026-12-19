// 묶음 603 (정기 개선 2026-12-19 20:35 KST)
// 기능 · 외주 업체 화면 '내 다른 회사에서도 거래해요' (여러 회사를 맡은 관리자가 같은 업체에 회사마다 맡긴 대금을 한눈에)
//   - 같은 업체: 같은 앱 계정 · 같은 사업자번호 · 같은 연락처 · 같은 상호 (상호만 같고 사업자번호가 서로 다르면 다른 업체)
//   - 내가 대표·관리자로 있는 다른 회사만 · 지금 회사 · 최고 관리자 권한으로만 보이는 회사 · 쉬는 회사는 안 나옴
//   - 회사마다 '지급 전 n건' · '지급일 지남 n건'(빨강) · 지급 전 금액 · '지급 내역 없음' · '거래 중지' · 지급일 지난 회사 먼저 → 금액 많은 순
//   - 줄을 누르면 그 회사로 바꾸고 그 회사의 같은 업체 화면으로 · 열 주소를 다른 회사 업체로 바꿔 보내면 업체 목록으로만
// 디자인 · 위 칸 '지급 완료 · 미지급' 막대 (초록·주황·빨강 · 0.25초 차오름) + '지급일 지남 n건 · 금액' 칩 + 0은 옅은 글자
//   + 대금 줄 'D+1'(빨강) · 'D-1'(주황) · 줄마다 한 줄 · 움직임 줄이기면 없음 · 360px 옆 밀림 없음
// node scripts/qa/batch603.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6030000 + n).toString(16).padStart(12, '0')}`
// C2: N 대표(지금 보는 회사) · C3: N 관리자·K 대표 · C4: 소속 아님(N은 최고 관리자라 보이기만) · C5·C6: N 관리자 · C7: N 대표(상호만 같고 사업자번호 다름) · C8: N 관리자지만 쉬는 회사
const [C2, C3, C4, C5, C6, C7, C8] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const [V2, V3, V4, V5, V6, V7, V8] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('77777777', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

;(async () => {
  // 자정 2분 전후엔 '오늘'이 바뀌므로 잠깐 기다림
  for (;;) { const m = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const at = new Date(Date.now() - 30 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const coName = { [C2]: '주식회사 둘째603', [C3]: '셋째603', [C4]: '넷째603', [C5]: '다섯째603', [C6]: '(주)여섯째603', [C7]: '일곱째603', [C8]: '여덟째603' }
  for (const [k, co] of [C2, C3, C4, C5, C6, C7, C8].entries())
    await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, active: co !== C8, seal_image: null, business_no: null, join_code: `ZZZZ603${k}`, created_at: new Date(Date.parse(at) + k * 1000).toISOString() })
  await rest('users', 'POST', { ...ua, id: N, name: '여러회사603', phone: '01060300001', is_super: true })
  await rest('users', 'POST', { ...ua, id: K, name: '한회사603', phone: '01060300002', is_super: false })
  for (const [co, uid, role] of [[C2, N, 'owner'], [C3, N, 'admin'], [C3, K, 'owner'], [C5, N, 'admin'], [C6, N, 'admin'], [C7, N, 'owner'], [C8, N, 'admin']])
    await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const BIZ = '6030312345', PH = '01060309999'
  const vendor = (vid, co, name, extra = {}) =>
    rest('vendors', 'POST', { id: vid, company_id: co, user_id: null, name, category: '음향', contact_name: null, phone: null, email: null, business_no: null, bank_name: '국민은행', bank_account_enc: null, account_holder: null, memo: '메모는 다른 회사 칸에 안 나옴603', active: true, created_at: at, ...extra })
  await vendor(V2, C2, '소리음향603', { business_no: BIZ, phone: PH, contact_name: '김음향' })
  await vendor(V3, C3, '소리음향 셋째점603', { business_no: BIZ }) // 사업자번호로 같은 업체
  await vendor(V4, C4, '소리음향 넷째603', { business_no: BIZ }) // 소속 아닌 회사 → 안 나옴
  await vendor(V5, C5, '소리음향603') // 상호로 같은 업체 (사업자번호·연락처 없음)
  await vendor(V6, C6, '소리 음향 여섯째603', { phone: '010-6030-9999', active: false }) // 연락처로 같은 업체 · 거래 중지
  await vendor(V7, C7, '소리음향603', { business_no: '6039999999' }) // 상호만 같고 사업자번호 다름 → 안 나옴
  await vendor(V8, C8, '소리음향603', { business_no: BIZ }) // 쉬는 회사 → 안 나옴
  const pays = []
  let pn = 0
  const pay = async (vid, co, title, amount, due, paidAt = null) => {
    const pid = id('88888888', ++pn)
    await rest('vendor_payments', 'POST', { id: pid, company_id: co, vendor_id: vid, job_id: null, quote_id: null, title, amount, vat_included: true, due_date: due, invoice_at: null, paid_at: paidAt, memo: null, created_at: at })
    pays.push(pid)
  }
  // V2(지금 회사): 지급 완료 100만 · 지급일 지남 20만 · 내일 지급 10만
  await pay(V2, C2, '둘째 행사 음향 지급끝603', 1000000, kday(-20), kday(-15))
  await pay(V2, C2, '둘째 지남 대금603', 200000, kday(-1))
  await pay(V2, C2, '둘째 내일 대금603', 100000, kday(1))
  // C3: 지급일 지남 35만 + 지급 끝 20만 · C5: 이틀 뒤 50만 (지남 없음) · C4·C8·C7: 안 나와야 함
  await pay(V3, C3, '셋째 지남 대금603', 350000, kday(-3))
  await pay(V3, C3, '셋째 지급끝603', 200000, kday(-30), kday(-25))
  await pay(V5, C5, '다섯째 대금603', 500000, kday(2))
  await pay(V4, C4, '넷째 대금603', 900000, kday(-5))
  await pay(V7, C7, '일곱째 대금603', 700000, kday(-5))
  await pay(V8, C8, '여덟째 대금603', 600000, kday(-5))

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const card = (p) =>
    p.$$eval('[data-other-vendor-row]', (els) =>
      els.map((el) => ({
        core: el.getAttribute('data-other-vendor-row'),
        sub: (el.querySelector('[data-other-vendor-sub]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
        amt: Number((el.querySelector('[data-other-vendor-amount]')?.textContent ?? '').replace(/[^0-9]/g, '') || 0),
        late: !!el.querySelector('[data-other-vendor-late]'),
        amber: /amber/.test(el.querySelector('[data-other-vendor-amount]')?.className ?? ''),
        mute: /text-mute/.test(el.querySelector('[data-other-vendor-amount]')?.className ?? ''),
        open: el.querySelector('input[name=open]')?.value ?? '',
        subH: Math.round(el.querySelector('[data-other-vendor-sub]')?.getBoundingClientRect().height ?? 0),
        nameH: Math.round(el.querySelector('.font-bold')?.getBoundingClientRect().height ?? 0),
      })),
    )
  const loadCard = async (p, vid) => {
    await p.goto(`${D}/admin/vendors/${vid}`, { waitUntil: 'networkidle' })
    await p.waitForSelector('[data-other-vendor]', { timeout: 15000 }).catch(() => {})
    return card(p)
  }
  const clickRow = async (p, core) => {
    const before = p.url()
    await p.waitForSelector(`[data-other-vendor-row="${core}"] button`)
    await Promise.all([p.waitForURL((u) => u.href !== before && u.search.includes('m='), { timeout: 15000 }).catch(() => {}), p.click(`[data-other-vendor-row="${core}"] button`)])
    await p.waitForLoadState('networkidle')
    return new URL(p.url())
  }
  try {
    // ── N: 둘째(C2)의 소리음향 ──
    const p = await mk(N, { company: C2 })
    const rows = await loadCard(p, V2)
    ok('다른 회사 칸이 보임', rows.length > 0, JSON.stringify(rows.map((r) => r.core)))
    ok('같은 업체가 있는 내 다른 회사 3곳만 (지급일 지난 셋째 → 금액 많은 다섯째 → 여섯째)', JSON.stringify(rows.map((r) => r.core)) === JSON.stringify(['셋째603', '다섯째603', '여섯째603']), JSON.stringify(rows.map((r) => r.core)))
    ok('소속 아닌 회사(넷째) · 쉬는 회사(여덟째) · 상호만 같고 사업자번호 다른 회사(일곱째) · 지금 회사(둘째)는 없음', !rows.some((r) => /넷째|여덟째|일곱째|둘째/.test(r.core)))
    const r3 = rows.find((r) => r.core === '셋째603'), r5 = rows.find((r) => r.core === '다섯째603'), r6 = rows.find((r) => r.core === '여섯째603')
    ok("셋째(사업자번호로 찾음): '지급 전 1건 · 지급일 지남 1건' · 350,000원 주황", r3 && r3.sub === '지급 전 1건 · 지급일 지남 1건' && r3.late && r3.amt === 350000 && r3.amber, JSON.stringify(r3))
    ok("다섯째(상호로 찾음): '지급 전 1건' · 500,000원 · 지급일 지남 없음", r5 && r5.sub === '지급 전 1건' && !r5.late && r5.amt === 500000 && r5.amber, JSON.stringify(r5))
    ok("여섯째(연락처로 찾음 · 하이픈 달라도): '지급 내역 없음 · 거래 중지' · 0원 옅은 글자", r6 && r6.sub === '지급 내역 없음 · 거래 중지' && r6.amt === 0 && r6.mute, JSON.stringify(r6))
    const sum = one(await p.textContent('[data-other-vendor-sum]').catch(() => ''))
    ok("제목 아래 '회사 3곳 · 지급 전 850,000원'", sum === '회사 3곳 · 지급 전 850,000원', sum)
    const hFit = await p.$eval('#other-vendor-h', (h) => h.scrollWidth <= h.clientWidth + 1).catch(() => false)
    ok('360px에서 카드 제목이 잘리지 않음', hFit, '')
    const cardText = one(await p.textContent('[data-other-vendor]').catch(() => ''))
    ok('대금 제목·메모·은행은 칸에 안 나옴', !/대금603|지급끝603|메모|국민은행/.test(cardText), cardText)
    ok('줄마다 열 주소는 그 회사 업체 화면', r3 && r3.open === `/admin/vendors/${V3}` && r5.open === `/admin/vendors/${V5}` && r6.open === `/admin/vendors/${V6}`, JSON.stringify(rows.map((r) => r.open)))
    ok('법인 표시는 화면에서 1px 안쪽 · 전체 이름은 title로', await p.$eval('[data-other-vendor-row="여섯째603"] [title]', (el) => el.getAttribute('title') === '(주)여섯째603' && el.firstElementChild?.getBoundingClientRect().width <= 1).catch(() => false))
    ok('회사 줄은 이름 한 줄 + 설명 한 줄', rows.every((r) => r.subH > 0 && r.subH <= 18 && r.nameH <= 26), JSON.stringify(rows.map((r) => [r.nameH, r.subH])))
    const anim = await p.$eval('[data-other-vendor]', (el) => getComputedStyle(el).animationName).catch(() => '')
    ok('칸이 올라오며 나타남 (rise)', /rise/.test(anim), anim)
    ok('360px 옆 밀림 없음 (업체 화면)', await noSide(p))

    // 디자인: 위 칸 막대 · 칩 · 0 옅은 글자 · 대금 줄 남은 날
    const split = await p.$$eval('[data-vendor-split-part]', (els) => els.map((e) => ({ k: e.getAttribute('data-vendor-split-part'), w: Math.round(e.getBoundingClientRect().width), anim: getComputedStyle(e).animationName })))
    ok('막대 세 칸 (지급 완료 · 미지급 · 지급일 지남)', JSON.stringify(split.map((s) => s.k)) === JSON.stringify(['paid', 'open', 'late']), JSON.stringify(split))
    ok('지급 완료 칸이 가장 넓음 (100만 / 130만)', split[0] && split.every((s) => s.w > 0) && split[0].w > split[1].w && split[0].w > split[2].w, JSON.stringify(split.map((s) => s.w)))
    ok('막대가 차오름 (grow)', split.every((s) => /grow/.test(s.anim)), JSON.stringify(split.map((s) => s.anim)))
    const lateChip = one(await p.textContent('[data-vendor-late]').catch(() => ''))
    ok("'지급일 지남 1건 · 200,000원' 칩", lateChip === '지급일 지남 1건 · 200,000원', lateChip)
    // 숫자는 0에서 올라가므로(LiveNumber) 다 올라갈 때까지 기다림
    await p.waitForFunction(() => (document.querySelector('[data-vendor-sum="지급 완료"]')?.textContent ?? '').replace(/\s+/g, '') === '1,000,000원', null, { timeout: 8000 }).catch(() => {})
    await p.waitForTimeout(300)
    const dds = await p.$$eval('[data-vendor-sum]', (els) => els.map((e) => [e.getAttribute('data-vendor-sum'), e.textContent.replace(/\s+/g, ''), /text-mute/.test(e.className)]))
    ok("'받은 견적 0건'은 옅은 글자 · 지급 완료·미지급은 진한 글자", JSON.stringify(dds) === JSON.stringify([['받은 견적', '0건', true], ['지급 완료', '1,000,000원', false], ['미지급', '300,000원', false]]), JSON.stringify(dds))
    const left = await p.$$eval('[data-vendor-due-left]', (els) => els.map((e) => [e.textContent.trim(), /rose/.test(e.className) ? 'rose' : /amber/.test(e.className) ? 'amber' : '']))
    ok("대금 줄: 'D+1' 빨강 · 'D-1' 주황 · 지급 끝난 줄은 없음", JSON.stringify(left.sort()) === JSON.stringify([['D+1', 'rose'], ['D-1', 'amber']].sort()), JSON.stringify(left))
    // 360px에서 D-day가 붙은 대금 아래 줄이 두 줄로 넘어가지 않음 · 지급 끝난 줄 날짜가 제대로 (NaN 없음)
    const subs = await p.$$eval('[data-vendor-due-left]', (els) => els.map((e) => { const q = e.closest('p'); const lh = parseFloat(getComputedStyle(q).lineHeight) || 16; return [q.textContent.replace(/\s+/g, ' ').trim(), q.getBoundingClientRect().height <= lh * 1.4] }))
    ok('D-day 붙은 대금 아래 줄은 한 줄', subs.length === 2 && subs.every((x) => x[1]), JSON.stringify(subs))
    const body = await p.textContent('main').catch(() => '')
    ok("지급 끝난 줄 'M/D(요일) 지급' (NaN 없음)", !/NaN|undefined/.test(body) && /\d+\/\d+\([일월화수목금토]\) 지급/.test(body), '')
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/603-vendor.png`, fullPage: true })

    // 줄을 누르면 그 회사로 바꾸고 같은 업체 화면으로
    const u1 = await clickRow(p, '셋째603')
    ok('셋째 소리음향 화면으로 (회사도 셋째)', u1.pathname === `/admin/vendors/${V3}` && (u1.searchParams.get('m') ?? '').includes('셋째603'), decodeURIComponent(p.url().replace(D, '')))
    ok('고르기 칸이 셋째', (await p.$eval('select[name=company]', (el) => el.value).catch(() => '')) === C3)
    ok('셋째 업체 이름이 보임', one(await p.textContent('h1').catch(() => '')) === '소리음향 셋째점603')
    await p.waitForSelector('[data-other-vendor]', { timeout: 15000 }).catch(() => {})
    const rows3 = await card(p)
    ok('셋째 업체에서는 사업자번호가 같은 둘째만 (상호·연락처가 다른 다섯째·여섯째는 없음)', JSON.stringify(rows3.map((r) => [r.core, r.sub, r.amt])) === JSON.stringify([['둘째603', '지급 전 2건 · 지급일 지남 1건', 300000]]), JSON.stringify(rows3))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/603-vendor-switched.png`, fullPage: false })

    await p.context().close()

    // 열 주소를 다른 회사(소속 아님) 업체로 바꿔 보내면: 업체 목록으로만
    const pt = await mk(N, { company: C2 })
    await loadCard(pt, V2)
    await pt.$eval('[data-other-vendor-row="다섯째603"] input[name=open]', (el, v) => { el.value = `/admin/vendors/${v}` }, V4)
    const u2 = await clickRow(pt, '다섯째603')
    ok('다른 회사 업체 주소로 바꿔 보내면 → 다섯째 업체 목록으로', u2.pathname === '/admin/vendors' && (u2.searchParams.get('m') ?? '').includes('다섯째603'), decodeURIComponent(pt.url().replace(D, '')))
    ok('넷째 업체 이름은 안 보임', !one(await pt.textContent('main').catch(() => '')).includes('소리음향 넷째603'))
    await pt.context().close()

    // 최고 관리자 권한으로 넷째(소속 아님)를 볼 때도: 내가 대표·관리자인 회사만
    const p4 = await mk(N, { company: C4 })
    const rows4 = await loadCard(p4, V4)
    ok('넷째 업체를 볼 때: 사업자번호 같은 내 회사 셋째·둘째만 (셋째 350,000 → 둘째 300,000)', JSON.stringify(rows4.map((r) => r.core)) === JSON.stringify(['셋째603', '둘째603']), JSON.stringify(rows4.map((r) => [r.core, r.amt])))
    await p4.context().close()

    // 회사가 하나뿐인 관리자(K · 셋째 대표): 칸 없음 · 업체 화면은 그대로
    const pk = await mk(K, { company: C3 })
    await pk.goto(`${D}/admin/vendors/${V3}`, { waitUntil: 'networkidle' })
    ok('회사 하나뿐이면 다른 회사 칸 없음', (await pk.$('[data-other-vendor]')) === null)
    ok('K 화면엔 셋째 업체 그대로 · 지급일 지남 칩', one(await pk.textContent('h1').catch(() => '')) === '소리음향 셋째점603' && one(await pk.textContent('[data-vendor-late]').catch(() => '')) === '지급일 지남 1건 · 350,000원')
    await pk.context().close()

    // 기존 테스트 관리자(A · 최고 관리자)가 둘째를 볼 때: 이 묶음 회사들은 소속이 아니라 칸 없음
    const pa = await mk(A, { company: C2 })
    await pa.goto(`${D}/admin/vendors/${V2}`, { waitUntil: 'networkidle' })
    await pa.waitForTimeout(800)
    ok('A 화면엔 다른 회사 칸 없음 (최고 관리자로만 보이는 회사)', (await pa.$('[data-other-vendor]')) === null)
    await pa.context().close()

    // 움직임 줄이기: 칸·글자·막대 움직임 없음
    const pr = await mk(N, { company: C2, reduce: true })
    await loadCard(pr, V2)
    const red = await pr.evaluate(() => ({
      card: getComputedStyle(document.querySelector('[data-other-vendor]')).animationName,
      late: getComputedStyle(document.querySelector('[data-other-vendor-late]')).animationName,
      bar: getComputedStyle(document.querySelector('[data-vendor-split-part]')).animationName,
      chip: getComputedStyle(document.querySelector('[data-vendor-late]')).animationName,
    })).catch((e) => ({ err: String(e).slice(0, 80) }))
    ok('움직임 줄이기면 칸·글자·막대·칩 움직임 없음', red.card === 'none' && red.late === 'none' && red.bar === 'none' && red.chip === 'none', JSON.stringify(red))
    await pr.context().close()
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of pays) await rest(`vendor_payments?id=eq.${x}`, 'DELETE')
    for (const x of [V2, V3, V4, V5, V6, V7, V8]) await rest(`vendors?id=eq.${x}`, 'DELETE')
    for (const u of [N, K]) await rest(`company_members?user_id=eq.${u}`, 'DELETE')
    for (const u of [N, K]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    for (const c of [C2, C3, C4, C5, C6, C7, C8]) { await rest(`audit_logs?company_id=eq.${c}`, 'DELETE'); await rest(`companies?id=eq.${c}`, 'DELETE') }
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
