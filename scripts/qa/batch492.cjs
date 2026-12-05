// 묶음 492 (정기 개선 2026-12-05 20:36 KST)
// 기능·디자인 · 외주 업체(전문가) '견적 · 대금' > 대금: 받은 대금을 받은 달별로 묶고 접기 (회사 쪽 '대금 지급'과 같은 모양):
//   받을 대금은 예전처럼 맨 위 카드에 그대로 · 받은 대금만 달별로 · 최근 달부터 · 머리글 '2026년 12월'(+ '이번 달')
//   '받은 n건 · 합계 · 회사 n곳(여러 회사일 때 · 회사 골라 보기 중엔 없음) · 계산서 발행 필요 n건(주황 · 이미 알린 건은 빼고)'
//   처음엔 가장 최근 달과 계산서를 아직 안 알린 달만 펼침 · 펴면 화살표 0.2초·줄 0.2초 내려옴 (움직임 줄이기면 바로) · 360px 옆으로 안 밀림
//   달 합계를 다 더하면 위 '받은 대금' 칸과 같음 · 회사 칩으로 고르면 그 회사 것만 달별로
// 자료 분리 점검 18 (외주 업체 쪽): 같은 회사의 다른 업체 U2 화면에 U1 대금·달 합계가 안 섞임 (반대도)
//   U2가 거래 안 하는 회사(?co=)로 골라도 무시 · U2가 U1 대금 번호로 '계산서 알리기' 주소를 열어도 글이 안 채워짐
//   대조: U1이 같은 주소를 열면 '세금계산서를 보냈어요. 천막492 · 800,000원'이 빠른 답장으로 · 회사 대표 A 화면엔 C1 대금만
// node scripts/qa/batch492.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004920c2'
const C9 = '99999999-0000-4000-8000-0000004920c9' // 아무도 거래 안 하는 회사 번호 (만들지 않음)
const U1 = 'cccccccc-0000-4000-8000-0000004920e1', U2 = 'cccccccc-0000-4000-8000-0000004920e2'
const V1 = 'dddddddd-0000-4000-8000-0000004920d1', V2 = 'dddddddd-0000-4000-8000-0000004920d2', V3 = 'dddddddd-0000-4000-8000-0000004920d3'
const pid = (n) => `ffffffff-0000-4000-8000-${(0x4920000 + n).toString(16).padStart(12, '0')}`
const [Q1, Q2, Q3, Q4, Q5, Q6, PX] = [1, 2, 3, 4, 5, 6, 9].map(pid)
const MSG = 4920001
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const label = (ym) => `${Number(ym.slice(0, 4))}년 ${Number(ym.slice(5, 7))}월`
const won = (n) => `${n.toLocaleString('ko-KR')}원`

;(async () => {
  const nowIso = new Date().toISOString(), at = new Date(Date.now() - 3600e3).toISOString()
  const today = kday(0), dMid = kday(-35), dOld = kday(-70)
  const ymNow = today.slice(0, 7), ymMid = dMid.slice(0, 7), ymOld = dOld.slice(0, 7)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  // 둘째 회사 C2 (U1이 두 회사와 거래) · 업체 계정 U1(두 회사) · U2(C1만)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째492', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4921', created_at: at })
  const vendorUser = (id, name, phone) => rest('users', 'POST', { id, name, phone, role: 'worker', member_type: 'vendor', active: true, careers: [], photo_at: null, created_at: at })
  await vendorUser(U1, '한빛음향492', '01049200001')
  await vendorUser(U2, '남의업체492', '01049200009')
  const vbase = { category: '음향·조명', contact_name: '김대표', business_no: null, email: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, created_at: nowIso }
  await rest('vendors', 'POST', { ...vbase, id: V1, company_id: C1, name: '한빛음향492', phone: '01049200001', user_id: U1 })
  await rest('vendors', 'POST', { ...vbase, id: V2, company_id: C2, name: '한빛음향492', phone: '01049200001', user_id: U1 })
  await rest('vendors', 'POST', { ...vbase, id: V3, company_id: C1, name: '남의업체492', phone: '01049200009', user_id: U2 })
  const pay = { company_id: C1, vendor_id: V1, job_id: null, quote_id: null, vat_included: true, due_date: null, paid_at: null, invoice_at: null, memo: null, created_at: nowIso }
  // U1: 받을 대금 1 · 이번 달 받은 2(C1 계산서 받음 · C2 계산서 필요) · 지난달쯤 1(C1 다 끝남) · 더 전 달 2(C2 계산서 '알렸어요' · C1 다 끝남)
  await rest('vendor_payments', 'POST', { ...pay, id: Q1, title: '무대 음향492', amount: 1500000, due_date: kday(1) })
  await rest('vendor_payments', 'POST', { ...pay, id: Q2, title: '조명492', amount: 1100000, paid_at: today, invoice_at: today })
  await rest('vendor_payments', 'POST', { ...pay, company_id: C2, vendor_id: V2, id: Q3, title: '천막492', amount: 800000, paid_at: today })
  await rest('vendor_payments', 'POST', { ...pay, id: Q4, title: '트러스492', amount: 500000, paid_at: dMid, invoice_at: dMid })
  await rest('vendor_payments', 'POST', { ...pay, company_id: C2, vendor_id: V2, id: Q5, title: '발전기492', amount: 300000, paid_at: dOld })
  await rest('vendor_payments', 'POST', { ...pay, id: Q6, title: '무전기492', amount: 200000, paid_at: dOld, invoice_at: dOld })
  // U2 (같은 C1의 다른 업체): 이번 달 받은 1
  await rest('vendor_payments', 'POST', { ...pay, vendor_id: V3, id: PX, title: '남의대금492', amount: 999000, paid_at: today, invoice_at: today })
  // U1이 C2에 '발전기492' 계산서를 보냈다고 이미 알림 (회사가 아직 '받음'을 안 누름)
  await rest('messages', 'POST', { id: MSG, thread_user_id: U1, sender_id: U1, from_admin: false, company_id: C2, job_id: null, body: `세금계산서를 보냈어요. 발전기492 · ${won(300000)}`, read_at: null, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const months = (p) =>
    p.$$eval('[data-money-month]', (els) =>
      els.map((e) => ({
        ym: e.getAttribute('data-money-month'),
        open: e.open,
        head: e.querySelector('h3')?.textContent.replace(/\s+/g, ' ').trim(),
        sum: e.querySelector('[data-money-month-sum]')?.textContent.replace(/\s+/g, ' ').trim(),
        rows: [...e.querySelectorAll('[data-pay-row]')].map((r) => r.getAttribute('data-pay-row')),
      })),
    )
  const outside = (p) => p.$$eval('[data-pay-row]', (els) => els.filter((e) => !e.closest('[data-money-months]')).map((e) => e.getAttribute('data-pay-row')))
  try {
    // ── 1. U1 · 전체: 받을 대금은 위 · 받은 대금은 달별 ──
    const u = await mk(U1)
    await u.goto(`${D}/pro/money`, { waitUntil: 'networkidle' })
    ok('받을 대금은 맨 위 카드에 그대로 (달 묶음 밖)', JSON.stringify(await outside(u)) === JSON.stringify(['무대 음향492']), JSON.stringify(await outside(u)))
    let ms = await months(u)
    ok('달 순서: 이번 달 → 지난달쯤 → 더 전 달', ms.map((m) => m.ym).join() === [ymNow, ymMid, ymOld].join(), ms.map((m) => m.ym).join())
    ok("달 머리글 '2026년 12월'처럼 · '이번 달'은 이번 달에만", ms[0]?.head === `${label(ymNow)}이번 달` && ms[1]?.head === label(ymMid) && ms[2]?.head === label(ymOld), ms.map((m) => m.head).join(' | '))
    ok("이번 달: '받은 2건 · 1,900,000원 · 회사 2곳 · 계산서 발행 필요 1건'", ms[0]?.sum === `받은 2건 · ${won(1900000)} · 회사 2곳 · 계산서 발행 필요 1건`, ms[0]?.sum)
    ok("다 끝난 달은 '받은 1건 · 500,000원'만", ms[1]?.sum === `받은 1건 · ${won(500000)}`, ms[1]?.sum)
    ok('이미 알린 계산서는 발행 필요에서 빠짐 (더 전 달: 회사 2곳 · 발행 필요 없음)', ms[2]?.sum === `받은 2건 · ${won(500000)} · 회사 2곳`, ms[2]?.sum)
    ok('처음엔 가장 최근 달만 펼침 (다 끝난 달·알린 달은 접힘)', ms[0]?.open && !ms[1]?.open && !ms[2]?.open, JSON.stringify(ms.map((m) => m.open)))
    ok('달마다 그 달 받은 대금만', ms[0]?.rows.sort().join() === ['조명492', '천막492'].sort().join() && ms[1]?.rows.join() === '트러스492' && ms[2]?.rows.sort().join() === ['무전기492', '발전기492'].sort().join(), JSON.stringify(ms.map((m) => m.rows)))
    ok('접힌 달의 줄은 안 보임 · 펼친 달은 보임', !(await u.locator('[data-pay-row="트러스492"]').isVisible()) && (await u.locator('[data-pay-row="천막492"]').isVisible()))
    const tile = await u.evaluate(() => [...document.querySelectorAll('section.grid p')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()).join(' | '))
    ok("달 합계를 더하면 위 '받은 대금' 칸과 같음 (5건 · 2,900,000원)", tile.includes('받은 대금 5건') && tile.includes(won(2900000)), tile)
    const text = await u.locator('main').innerText()
    ok('같은 회사의 다른 업체 대금이 안 섞임 (남의대금492 없음)', !text.includes('남의대금492') && !text.includes('999,000'))
    const noinv = await u.evaluate(() => {
      const s = document.querySelector('[data-money-month-noinv]')
      return s ? { cls: s.className, color: getComputedStyle(s).color, parent: getComputedStyle(s.parentElement).color } : null
    })
    ok("'계산서 발행 필요 n건'은 주황 글자", !!noinv && noinv.cls.includes('text-amber-700') && noinv.color !== noinv.parent, JSON.stringify(noinv))
    ok('360px 옆으로 안 밀림', await noSide(u))
    const lines = await u.$$eval('[data-money-month-sum] > span', (els) => els.map((e) => new Set([...e.getClientRects()].map((r) => Math.round(r.top))).size))
    ok('요약 덩어리는 한 줄씩 (받은 n건 · 금액이 끊기지 않음)', lines.length > 0 && lines.every((n) => n === 1), JSON.stringify(lines))
    ok("이번 달 '천막492' 줄은 예전처럼 '세금계산서 발행 필요 · 알리기 ›'", (await u.locator('[data-pay-row="천막492"] [data-invoice="need"]').count()) === 1)
    if (SHOTS) {
      const s = await mk(U1, { deviceScaleFactor: 2 })
      await s.goto(`${D}/pro/money`, { waitUntil: 'networkidle' })
      await s.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      await s.locator('#pay').screenshot({ path: `${SHOTS}/492-money-months.png` }).catch(() => {})
      await s.locator(`[data-money-month="${ymOld}"] > summary`).click()
      await s.waitForTimeout(500)
      await s.locator(`[data-money-month="${ymOld}"]`).screenshot({ path: `${SHOTS}/492-month-open.png`, animations: 'disabled' }).catch(() => {})
      await s.context().close()
    }

    // ── 2. 접힌 달 펴기·접기 (0.2초) ──
    await u.locator(`[data-money-month="${ymOld}"] > summary`).click()
    await u.waitForTimeout(80)
    const anim = await u.evaluate((ym) => {
      const d = document.querySelector(`[data-money-month="${ym}"]`)
      const list = d.querySelector('[data-money-month-list]'), svg = d.querySelector('summary svg')
      const cs = getComputedStyle(list), ss = getComputedStyle(svg)
      return { open: d.open, name: cs.animationName, dur: cs.animationDuration, tr: ss.transitionProperty, trd: ss.transitionDuration }
    }, ymOld)
    ok('누르면 펼쳐짐 · 줄이 0.2초 내려옴', anim.open && anim.name.includes('slide-down') && anim.dur === '0.2s', JSON.stringify(anim))
    ok('화살표는 0.2초 돌아감', anim.tr.includes('transform') && anim.trd === '0.2s', JSON.stringify(anim))
    await u.waitForTimeout(400)
    ok("알린 계산서 줄은 예전처럼 '✓ 계산서 보냈다고 알렸어요 · 확인 전'", (await u.locator('[data-pay-row="발전기492"] [data-invoice="told"]').isVisible()))
    await u.locator(`[data-money-month="${ymOld}"] > summary`).click()
    await u.waitForTimeout(300)
    ok('다시 누르면 접힘', !(await u.evaluate((ym) => document.querySelector(`[data-money-month="${ym}"]`).open, ymOld)))

    // ── 3. 회사 칩으로 고르기: 그 회사 것만 달별로 · '회사 n곳' 없음 ──
    await u.goto(`${D}/pro/money?co=${C2}`, { waitUntil: 'networkidle' })
    ms = await months(u)
    ok('C2만: 이번 달·더 전 달 두 묶음 (C1만 있던 달은 없음)', ms.map((m) => m.ym).join() === [ymNow, ymOld].join(), ms.map((m) => m.ym).join())
    ok("C2만 이번 달: '받은 1건 · 800,000원 · 계산서 발행 필요 1건' (회사 n곳 없음)", ms[0]?.sum === `받은 1건 · ${won(800000)} · 계산서 발행 필요 1건`, ms[0]?.sum)
    ok("C2만 더 전 달: '받은 1건 · 300,000원'", ms[1]?.sum === `받은 1건 · ${won(300000)}`, ms[1]?.sum)
    ok('C2엔 받을 대금이 없어 위 카드 없음 (C1의 무대 음향492 안 보임)', (await outside(u)).length === 0 && !(await u.locator('main').innerText()).includes('무대 음향492'))
    ok('360px 옆으로 안 밀림 (회사 고른 화면)', await noSide(u))

    // ── 4. 움직임 줄이기 · 넓은 화면 ──
    const r = await mk(U1, { reducedMotion: 'reduce' })
    await r.goto(`${D}/pro/money`, { waitUntil: 'networkidle' })
    await r.locator(`[data-money-month="${ymMid}"] > summary`).click()
    const rd = await r.evaluate((ym) => getComputedStyle(document.querySelector(`[data-money-month="${ym}"] [data-money-month-list]`)).animationDuration, ymMid)
    ok('움직임 줄이기면 내려오는 움직임 없음', parseFloat(rd) <= 0.01, rd)
    await r.context().close()
    const w = await mk(U1, { viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false })
    await w.goto(`${D}/pro/money`, { waitUntil: 'networkidle' })
    ok('넓은 화면도 같은 달 묶음 (3달 · 이번 달 줄 보임)', (await w.locator('[data-money-month]').count()) === 3 && (await w.locator('[data-pay-row="조명492"]').isVisible()))
    await w.context().close()

    // ── 5. 자료 분리 점검 18 (외주 업체 쪽) ──
    const x = await mk(U2)
    await x.goto(`${D}/pro/money`, { waitUntil: 'networkidle' })
    ms = await months(x)
    ok("U2는 자기 대금만: 이번 달 '받은 1건 · 999,000원'", ms.length === 1 && ms[0]?.sum === `받은 1건 · ${won(999000)}` && ms[0]?.rows.join() === '남의대금492', JSON.stringify(ms))
    const xt = await x.locator('main').innerText()
    ok('U2 화면에 U1 대금 이름이 하나도 없음', !['무대 음향492', '조명492', '천막492', '트러스492', '발전기492', '무전기492'].some((t) => xt.includes(t)))
    await x.goto(`${D}/pro/money?co=${C2}`, { waitUntil: 'networkidle' })
    ms = await months(x)
    ok('U2가 거래 안 하는 회사(C2)로 골라도 무시 → 자기 대금 그대로', ms.length === 1 && ms[0]?.rows.join() === '남의대금492' && !(await x.locator('main').innerText()).includes('천막492'), JSON.stringify(ms))
    await x.goto(`${D}/pro/money?co=${C9}`, { waitUntil: 'networkidle' })
    ok('없는 회사 번호로 골라도 무시', (await x.locator('[data-pay-row="남의대금492"]').count()) === 1)
    await x.goto(`${D}/me/chat?co=${C2}&ask=invoice&pay=${Q3}`, { waitUntil: 'networkidle' })
    ok('U2가 U1 대금 번호로 계산서 알리기 주소를 열어도 글이 안 채워짐', !(await x.locator('body').innerText()).includes(`천막492 · ${won(800000)}`))
    await x.context().close()
    await u.goto(`${D}/me/chat?co=${C2}&ask=invoice&pay=${Q3}`, { waitUntil: 'networkidle' })
    ok("대조: U1이 같은 주소를 열면 '세금계산서를 보냈어요. 천막492 · 800,000원' 빠른 답장", (await u.locator('body').innerText()).includes(`세금계산서를 보냈어요. 천막492 · ${won(800000)}`))
    await u.goto(`${D}/pro/money?co=${C9}`, { waitUntil: 'networkidle' })
    ok('U1이 거래 안 하는 회사 번호로 골라도 전체로 (3달)', (await u.locator('[data-money-month]').count()) === 3)
    const a = await mk(A)
    await a.goto(`${D}/admin/vendors?tab=pay&show=paid`, { waitUntil: 'networkidle' })
    const at2 = await a.locator('main').innerText()
    ok('회사 대표 A 화면엔 C1 대금만 (C2의 천막492·발전기492 없음)', at2.includes('조명492') && at2.includes('남의대금492') && !at2.includes('천막492') && !at2.includes('발전기492'))
    await a.context().close()
    await u.context().close()
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const id of [Q1, Q2, Q3, Q4, Q5, Q6, PX]) await rest(`vendor_payments?id=eq.${id}`, 'DELETE')
    await rest(`messages?id=eq.${MSG}`, 'DELETE')
    for (const id of [V1, V2, V3]) await rest(`vendors?id=eq.${id}`, 'DELETE')
    for (const id of [U1, U2]) await rest(`users?id=eq.${id}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    const left = [
      ...((await rest(`vendor_payments?id=in.(${[Q1, Q2, Q3, Q4, Q5, Q6, PX].join(',')})`)) ?? []),
      ...((await rest(`vendors?id=in.(${[V1, V2, V3].join(',')})`)) ?? []),
      ...((await rest(`users?id=in.(${[U1, U2].join(',')})`)) ?? []),
      ...((await rest(`companies?id=eq.${C2}`)) ?? []),
      ...((await rest(`messages?id=eq.${MSG}`)) ?? []),
    ]
    ok('정리: 만든 자료가 남지 않음', left.length === 0, String(left.length))
  }
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED')
  process.exit(fails ? 1 : 0)
})()
