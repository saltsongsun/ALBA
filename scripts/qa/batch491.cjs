// 묶음 491 (정기 개선 2026-12-05 17:36 KST)
// 기능·디자인 · 관리자 '외주 관리' > '대금 지급' 탭: 지급 완료 건을 지급한 달별로 묶고 접기 (지난 공고·서류 메뉴와 같은 모양):
//   '지급 완료'·'전체' 칩에서 지급한 건만 달별로 · 최근 달부터 · 머리글 '2026년 12월'(+ '이번 달') + '지급 n건 · 합계 · 계산서 n건 안 받음'
//   합계는 부가세 포함 (별도 건은 10% 더함 · 별도가 섞인 달만 '(부가세 포함)') · 계산서 안 받은 건이 있으면 주황 글자
//   처음엔 최근 달과 계산서 안 받은 달만 펼침 · 펴면 화살표 0.2초·카드 0.2초 내려옴 (움직임 줄이기면 바로) · 360px 옆으로 안 밀림
//   '지급 전' 칩은 예전 그대로 (달 묶음 없음) · '전체'는 지급 전 건이 위에, 그 아래 달 묶음
//   주소의 #pay-… 건이 접힌 달에 있으면 그 달을 펼치고 테두리 (견적 화면 '지급 완료 M/D' 링크 · HashFocus)
// 자료 분리 점검 17 (외주 대금 달 묶음): 다른 회사 대표 M의 달 묶음·합계에 우리 지급 건이 섞이지 않음 · 우리 달 합계에도 M 회사 건이 안 섞임
//   M이 우리 지급 건 주소(#pay-…)로 와도 아무것도 펼쳐지거나 보이지 않음
//   대조: 우리 대표 A가 지급 완료를 누르면 그 건이 '이번 달' 묶음으로 들어감
// node scripts/qa/batch491.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004910c2', M = 'aaaaaaaa-0000-4000-8000-0000004910a2'
const V = 'dddddddd-0000-4000-8000-0000004910d1', VM = 'dddddddd-0000-4000-8000-0000004910d2'
const pid = (n) => `ffffffff-0000-4000-8000-${(0x4910000 + n).toString(16).padStart(12, '0')}`
const [P1, P2, P3, P4, P5, PM] = [1, 2, 3, 4, 5, 9].map(pid)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const label = (ym) => `${Number(ym.slice(0, 4))}년 ${Number(ym.slice(5, 7))}월`
const won = (n) => `${n.toLocaleString('ko-KR')}원`
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text: await r.text() }
    },
    { id: idOf(file, name), args },
  )

;(async () => {
  const nowIso = new Date().toISOString(), at = new Date(Date.now() - 3600e3).toISOString()
  const today = kday(0), dMid = kday(-35), dOld = kday(-70)
  const ymNow = today.slice(0, 7), ymMid = dMid.slice(0, 7), ymOld = dOld.slice(0, 7)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  // 다른 회사 C2 + 대표 M + 그 회사 업체·지급 건 (이번 달 지급)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째491', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4911', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표491', phone: '01049100003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  const vbase = { category: '음향·조명', contact_name: '김대표', business_no: null, email: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, user_id: null, created_at: nowIso }
  await rest('vendors', 'POST', { ...vbase, company_id: C1, id: V, name: '한빛음향491', phone: '01049100001' })
  await rest('vendors', 'POST', { ...vbase, company_id: C2, id: VM, name: '둘째업체491', phone: '01049100009' })
  const pay = { company_id: C1, vendor_id: V, job_id: null, quote_id: null, vat_included: true, due_date: null, paid_at: null, invoice_at: null, memo: null, created_at: nowIso }
  // 지급 전 1건 · 이번 달 지급 2건(하나는 부가세 별도·계산서 안 받음) · 지난달쯤 1건(다 받음) · 더 전 달 1건(계산서 안 받음)
  await rest('vendor_payments', 'POST', { ...pay, id: P1, title: '무대 음향491', amount: 1500000, due_date: kday(1) })
  await rest('vendor_payments', 'POST', { ...pay, id: P2, title: '조명491', amount: 1100000, paid_at: today, invoice_at: today })
  await rest('vendor_payments', 'POST', { ...pay, id: P3, title: '천막491', amount: 1000000, vat_included: false, paid_at: today })
  await rest('vendor_payments', 'POST', { ...pay, id: P4, title: '트러스491', amount: 500000, paid_at: dMid, invoice_at: dMid })
  await rest('vendor_payments', 'POST', { ...pay, id: P5, title: '발전기491', amount: 300000, paid_at: dOld })
  await rest('vendor_payments', 'POST', { ...pay, company_id: C2, vendor_id: VM, id: PM, title: '둘째지급491', amount: 777000, paid_at: today, invoice_at: today })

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
  const months = (p) => p.$$eval('[data-pay-month]', (els) => els.map((e) => ({ ym: e.getAttribute('data-pay-month'), open: e.open, head: e.querySelector('h2')?.textContent.replace(/\s+/g, ' ').trim(), sum: e.querySelector('[data-pay-month-sum]')?.textContent.replace(/\s+/g, ' ').trim(), cards: [...e.querySelectorAll('[id^="pay-"]')].map((c) => c.id.slice(4)) })))
  const cardVisible = (p, id) => p.locator(`#pay-${id}`).isVisible()
  try {
    // ── 1. 지급 전 (예전 그대로) ──
    const a = await mk(A)
    await a.goto(`${D}/admin/vendors?tab=pay`, { waitUntil: 'networkidle' })
    ok("'지급 전'은 달 묶음 없음 (예전 그대로)", (await a.locator('[data-pay-months]').count()) === 0)
    ok("'지급 전'에 지급 전 건만 (무대 음향491)", (await cardVisible(a, P1)) && (await a.locator(`#pay-${P2}`).count()) === 0)

    // ── 2. 지급 완료: 달별 묶음 ──
    await a.goto(`${D}/admin/vendors?tab=pay&show=paid`, { waitUntil: 'networkidle' })
    let ms = await months(a)
    ok('달 순서: 이번 달 → 지난달쯤 → 더 전 달', ms.map((m) => m.ym).join() === [ymNow, ymMid, ymOld].join(), ms.map((m) => m.ym).join())
    ok("달 머리글 '2026년 12월'처럼 · '이번 달'은 이번 달에만", ms[0]?.head === `${label(ymNow)}이번 달` && ms[1]?.head === label(ymMid) && ms[2]?.head === label(ymOld), ms.map((m) => m.head).join(' | '))
    ok('이번 달 합계: 부가세 포함 (별도 1,000,000원 → 1,100,000원) · 계산서 1건 안 받음', ms[0]?.sum === `지급 2건 · ${won(2200000)} (부가세 포함) · 계산서 1건 안 받음`, ms[0]?.sum)
    ok("다 받은 달은 '지급 1건 · 500,000원'만 (부가세 포함·계산서 문구 없음)", ms[1]?.sum === `지급 1건 · ${won(500000)}`, ms[1]?.sum)
    ok('더 전 달: 계산서 안 받음 1건', ms[2]?.sum === `지급 1건 · ${won(300000)} · 계산서 1건 안 받음`, ms[2]?.sum)
    ok('처음엔 최근 달·계산서 안 받은 달만 펼침 (다 받은 지난달은 접힘)', ms[0]?.open && !ms[1]?.open && ms[2]?.open, JSON.stringify(ms.map((m) => m.open)))
    ok('접힌 달의 지급 건은 안 보임 · 펼친 달은 보임', !(await cardVisible(a, P4)) && (await cardVisible(a, P2)) && (await cardVisible(a, P5)))
    ok('달마다 그 달 지급 건만', ms[0]?.cards.sort().join() === [P2, P3].sort().join() && ms[1]?.cards.join() === P4 && ms[2]?.cards.join() === P5, JSON.stringify(ms.map((m) => m.cards.length)))
    ok("'지급 완료'에 지급 전 건은 없음", (await a.locator(`#pay-${P1}`).count()) === 0)
    const text = await a.locator('main').innerText()
    ok('다른 회사 지급 건이 안 섞임 (둘째지급491 없음 · 합계에도 안 들어감)', !text.includes('둘째지급491') && !text.includes('둘째업체491'))
    const noinv = await a.evaluate(() => {
      const s = document.querySelector('[data-pay-month-noinv]')
      return s ? { cls: s.className, color: getComputedStyle(s).color, parent: getComputedStyle(s.parentElement).color } : null
    })
    ok("'계산서 n건 안 받음'은 주황 글자", !!noinv && noinv.cls.includes('text-amber-700') && noinv.color !== noinv.parent, JSON.stringify(noinv))
    ok('360px 옆으로 안 밀림', await noSide(a))
    const lines = await a.$$eval('[data-pay-month-sum] > span', (els) => els.map((e) => new Set([...e.getClientRects()].map((r) => Math.round(r.top))).size))
    ok('요약 덩어리는 한 줄씩 (지급 n건 · 금액이 끊기지 않음)', lines.length > 0 && lines.every((n) => n === 1), JSON.stringify(lines))
    if (SHOTS) {
      const s = await mk(A, { deviceScaleFactor: 2 })
      await s.goto(`${D}/admin/vendors?tab=pay&show=paid`, { waitUntil: 'networkidle' })
      await s.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      await s.locator('[data-pay-months]').screenshot({ path: `${SHOTS}/491-pay-months.png` }).catch(() => {})
      await s.context().close()
    }

    // ── 3. 접힌 달 펴기·접기 (0.2초) ──
    await a.locator(`[data-pay-month="${ymMid}"] > summary`).click()
    await a.waitForTimeout(80)
    const anim = await a.evaluate((ym) => {
      const d = document.querySelector(`[data-pay-month="${ym}"]`)
      const l = d.querySelector('[data-pay-month-list]'), sv = d.querySelector('summary svg')
      const s = getComputedStyle(l), t = getComputedStyle(sv)
      return { open: d.open, name: s.animationName, dur: s.animationDuration, prop: t.transitionProperty, tdur: t.transitionDuration }
    }, ymMid)
    ok('누르면 펼쳐지고 카드가 0.2초 내려옴', anim.open && anim.name === 'slide-down' && anim.dur === '0.2s', JSON.stringify(anim))
    ok('화살표가 0.2초 돌아감', /transform/.test(anim.prop) && anim.tdur === '0.2s', `${anim.prop} ${anim.tdur}`)
    await a.waitForTimeout(300)
    ok('펼친 달의 지급 건이 보임', await cardVisible(a, P4))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/491-month-open.png` }).catch(() => {})
    await a.locator(`[data-pay-month="${ymMid}"] > summary`).click()
    ok('다시 누르면 접힘', !(await a.locator(`[data-pay-month="${ymMid}"]`).evaluate((d) => d.open)))

    // ── 4. 전체: 지급 전 건이 위 · 그 아래 달 묶음 ──
    await a.goto(`${D}/admin/vendors?tab=pay&show=all`, { waitUntil: 'networkidle' })
    const order = await a.evaluate((p1) => {
      const c = document.getElementById(`pay-${p1}`), g = document.querySelector('[data-pay-months]')
      return !!c && !!g && !!(c.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING) && !c.closest('[data-pay-month]')
    }, P1)
    ok("'전체': 지급 전 건이 달 묶음 위에 (묶음 밖)", order)
    ok("'전체'도 달 묶음 3개", (await a.locator('[data-pay-month]').count()) === 3)

    // ── 5. 주소로 접힌 달의 건을 부르면 그 달이 펼쳐지고 테두리 ──
    const focusState = (p) =>
      p.evaluate((p4) => {
        const c = document.getElementById(`pay-${p4}`)
        const r = c.getBoundingClientRect()
        return { open: c.closest('details').open, focus: c.hasAttribute('data-hash-focus'), inView: r.top >= 0 && r.bottom <= innerHeight }
      }, P4)
    // (1) 주소를 바로 열 때
    await a.goto(`${D}/admin/vendors?tab=pay&show=paid`, { waitUntil: 'networkidle' })
    await a.goto(`${D}/admin/vendors?tab=pay&show=all#pay-${P4}`, { waitUntil: 'networkidle' })
    await a.waitForTimeout(700)
    let hf = await focusState(a)
    ok('#pay-… 건이 접힌 달에 있으면 (주소로 열 때): 그 달이 펼쳐지고 테두리 · 화면 안으로', hf.open && hf.focus && hf.inView, JSON.stringify(hf))
    // (2) 앱 안에서 넘어올 때 (견적 화면 '지급 완료 M/D' 링크처럼 · 브라우저가 대신 펼쳐 주지 않음)
    await a.goto(`${D}/admin/vendors?tab=quotes`, { waitUntil: 'networkidle' })
    await a.evaluate((u) => window.next.router.push(u), `/admin/vendors?tab=pay&show=all#pay-${P4}`)
    await a.waitForSelector(`#pay-${P4}`, { state: 'attached' })
    await a.waitForTimeout(800)
    hf = await focusState(a)
    ok('앱 안에서 넘어와도: 접힌 달이 펼쳐지고 테두리 · 높이가 다 늘어난 뒤 화면 안으로', hf.open && hf.focus && hf.inView, JSON.stringify(hf))

    // ── 6. 움직임 줄이기 ──
    const r = await mk(A, { reducedMotion: 'reduce' })
    await r.goto(`${D}/admin/vendors?tab=pay&show=paid`, { waitUntil: 'networkidle' })
    await r.locator(`[data-pay-month="${ymMid}"] > summary`).click()
    const rd = await r.evaluate((ym) => parseFloat(getComputedStyle(document.querySelector(`[data-pay-month="${ym}"] [data-pay-month-list]`)).animationDuration), ymMid)
    ok('움직임 줄이기: 바로 펼침 (움직임 거의 0)', rd <= 0.01, String(rd))
    await r.context().close()

    // ── 7. 큰 화면 ──
    const w = await mk(A, { viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false })
    await w.goto(`${D}/admin/vendors?tab=pay&show=paid`, { waitUntil: 'networkidle' })
    ok('큰 화면: 달 묶음 3개 · 이번 달 건 보임', (await w.locator('[data-pay-month]').count()) === 3 && (await w.locator(`#pay-${P2}`).isVisible()))
    await w.context().close()

    // ── 8. 자료 분리 점검 17: 다른 회사 대표 M ──
    const m = await mk(M)
    await m.goto(`${D}/admin/vendors?tab=pay&show=paid`, { waitUntil: 'networkidle' })
    const mm = await months(m)
    ok('M의 달 묶음: 자기 회사 건 1건만 (이번 달 · 777,000원)', mm.length === 1 && mm[0].ym === ymNow && mm[0].sum === `지급 1건 · ${won(777000)}` && mm[0].cards.join() === PM, JSON.stringify(mm))
    const mt = await m.locator('main').innerText()
    ok('M 화면에 우리 지급 건·업체가 없음', !/조명491|천막491|트러스491|발전기491|무대 음향491|한빛음향491/.test(mt))
    await m.goto(`${D}/admin/vendors?tab=pay&show=all#pay-${P4}`, { waitUntil: 'networkidle' })
    await m.waitForTimeout(600)
    ok('M이 우리 지급 건 주소로 와도 아무것도 안 보임·안 펼쳐짐', (await m.locator(`#pay-${P4}`).count()) === 0 && (await m.locator('[data-hash-focus]').count()) === 0)

    // ── 9. 대조: A가 지급 완료를 누르면 '이번 달' 묶음으로 ──
    ok('점검 준비: 서버 주소를 찾음', !!idOf('vendor', 'markVendorPaid'))
    await call(m, 'vendor', 'markVendorPaid', [P1, true])
    ok('M이 우리 지급 건을 지급 완료로 바꾸려 해도 그대로', !(await rest(`vendor_payments?id=eq.${P1}`))?.[0]?.paid_at)
    await call(a, 'vendor', 'markVendorPaid', [P1, true])
    await a.goto(`${D}/admin/vendors?tab=pay&show=paid`, { waitUntil: 'networkidle' })
    ms = await months(a)
    ok("대조: A가 지급 완료 → 이번 달 묶음 '지급 3건 · 3,700,000원'", ms[0]?.ym === ymNow && ms[0].cards.includes(P1) && ms[0].sum.startsWith(`지급 3건 · ${won(3700000)}`), ms[0]?.sum)
    await call(a, 'vendor', 'markVendorPaid', [P1, false])
    ok('대조: 지급 취소도 됨 (원래대로)', !(await rest(`vendor_payments?id=eq.${P1}`))?.[0]?.paid_at)

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const id of [P1, P2, P3, P4, P5, PM]) await rest(`vendor_payments?id=eq.${id}`, 'DELETE')
    await rest(`vendors?id=eq.${V}`, 'DELETE')
    await rest(`vendors?id=eq.${VM}`, 'DELETE')
    await rest(`company_members?user_id=eq.${M}`, 'DELETE')
    await rest(`users?id=eq.${M}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    const logs = ((await rest('audit_logs')) ?? []).filter((l) => l.actor_id === M || [P1, P2, P3, P4, P5, PM].includes(l.detail) || [P1, P2, P3, P4, P5, PM].includes(l.target_id))
    for (const l of logs) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE')
    const left = ((await rest('vendor_payments')) ?? []).filter((p) => String(p.title).includes('491')).length + ((await rest('vendors')) ?? []).filter((v) => String(v.name).includes('491')).length
    ok('정리: 점검용 업체·지급 건 지움', left === 0, String(left))
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch491: ALL PASS')
  process.exit(fails ? 1 : 0)
})()
