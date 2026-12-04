// 묶음 482 (정기 개선 2026-12-04 13:36 KST)
// 디자인·인터랙션 · 공고 출퇴근 탭 배치 칩: 고른 배치 칩이 360px 줄 밖에 숨어 있으면 가운데로 (KeepChipInView · 움직임 줄이기면 바로)
//   0명인 배치('미배치 0' 등)는 글자를 흐리게 · 고른 칩은 그대로 · 고른 칩 표시는 하나만 · 360px 옆으로 안 밀림
// 기능 · 회사 간 자료 분리 점검 10 (외주 견적·대금): 다른 회사 대표가 서버 동작을 직접 불러도
//   업체 고치기 · 업체 가져오기 · 견적 요청 만들기 · 업체 더하기 · 다시 알림 · 견적 기록 · 선정 · 선정 취소 · 요청 마감 ·
//   지급 건 고치기·등록 · 예정일 · 세금계산서 받음 · 지급 완료 · 지급 건 지우기가 모두 막힘 (자료 그대로 · 그 사람 이름의 기록 없음)
//   우리 회사 업체·요청 화면도 안 열림 · 대조: 같은 방법으로 우리 회사 대표는 됨
// node scripts/qa/batch482.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const WAPP = '11111111-0000-4000-8000-000000000008'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004820c2', M = 'aaaaaaaa-0000-4000-8000-0000004820a2'
// 우리 회사(C1) 외주 자료
const V = '77777777-0000-4000-8000-000000048201', VM = '77777777-0000-4000-8000-000000048209'
const R = 'dddddddd-0000-4000-8000-000000048211', R2 = 'dddddddd-0000-4000-8000-000000048212'
const Q1 = 'dddddddd-0000-4000-8000-000000048221', Q2 = 'dddddddd-0000-4000-8000-000000048222'
const VP = 'dddddddd-0000-4000-8000-000000048231', VP2 = 'dddddddd-0000-4000-8000-000000048232'
const T1 = 'tok482aaaaaaaaaaaaaaaaaaaaaaa1', T2 = 'tok482aaaaaaaaaaaaaaaaaaaaaaa2'
// 배치 칩용 근무자 다섯 (배치 이름이 길어 360px 한 줄을 넘김 · 마지막 사람은 오늘 근무가 아니라 그 배치는 0명)
const PU = [1, 2, 3, 4, 5].map((i) => `bbbbbbbb-0000-4000-8000-00000048240${i}`)
const PA = [1, 2, 3, 4, 5].map((i) => `11111111-0000-4000-8000-00000048241${i}`)
const PP = ['정문 안내 A구역', '무대 뒤 출입 통제', '물품 보관소 운영', '주차장 안내 B', '야간 철수 지원']
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = async (p) => ((await rest(p)) ?? [])[0]
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (form: FormData 인자 · 없으면 JSON 인자)
const call = (p, file, name, args, form) =>
  p.evaluate(
    async ({ id, args, form }) => {
      const headers = { 'Next-Action': id, Accept: 'text/x-component' }
      let body
      if (form) {
        body = new FormData()
        for (const [k, v] of Object.entries(form)) for (const x of [].concat(v)) body.append(`_1_${k}`, x)
        body.append('0', JSON.stringify([...args, '$K1']))
      } else {
        body = JSON.stringify(args)
        headers['Content-Type'] = 'text/plain;charset=UTF-8'
      }
      const r = await fetch(location.pathname, { method: 'POST', headers, body })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text: await r.text() }
    },
    { id: idOf(file, name), args, form },
  )
const kst = (d = new Date()) => new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10)
// 줄 안에서 고른 칩이 다 보이는지 · 줄이 얼마나 밀렸는지
const chipState = (p, row, sel = '[aria-current]') =>
  p.evaluate(
    ({ row, sel }) => {
      const r = document.querySelector(row)
      const c = r?.querySelector(sel)
      if (!r || !c) return null
      const a = r.getBoundingClientRect(), b = c.getBoundingClientRect()
      return { left: Math.round(b.left - a.left), right: Math.round(a.right - b.right), scroll: Math.round(r.scrollLeft), over: r.scrollWidth > r.clientWidth + 1, text: c.textContent.trim(), y: Math.round(scrollY) }
    },
    { row, sel },
  )
const inRow = (s) => !!s && s.left >= 0 && s.right >= 0

;(async () => {
  const today = kst()
  const tomorrow = kst(new Date(Date.now() + 864e5))
  const nowIso = new Date().toISOString(), at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const wApp = await one(`applications?id=eq.${WAPP}`)
  // 다른 회사 C2(확인됨) + 그 대표 M + 그 회사 업체 VM
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째482', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표482', phone: '01048200002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  const vbase = { category: '음향·조명', contact_name: '김대표', business_no: null, email: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, user_id: null, created_at: nowIso }
  await rest('vendors', 'POST', { ...vbase, company_id: C1, id: V, name: '한빛음향482', phone: '01048200001' })
  await rest('vendors', 'POST', { ...vbase, company_id: C2, id: VM, name: '둘째업체482', phone: '01048200009' })
  // 우리 회사 견적 요청 둘 (받는 중 · 선정 끝남) + 견적 + 지급 건
  await rest('quote_requests', 'POST', { id: R, company_id: C1, title: '메인 무대 음향482', details: '스피커 4조', due_date: tomorrow, job_id: J, status: 'open', created_by: A, created_at: nowIso })
  await rest('quote_requests', 'POST', { id: R2, company_id: C1, title: '조명 장비482', details: null, due_date: null, job_id: null, status: 'closed', created_by: A, created_at: nowIso })
  const qbase = { status: 'submitted', submitted_at: nowIso, submitted_by: 'vendor', vat_included: true, note: null, created_at: nowIso }
  await rest('quotes', 'POST', { ...qbase, id: Q1, request_id: R, vendor_id: V, token: T1, amount: 1500000 })
  await rest('quotes', 'POST', { ...qbase, id: Q2, request_id: R2, vendor_id: V, token: T2, amount: 900000, status: 'selected' })
  const pay = { company_id: C1, vendor_id: V, job_id: null, vat_included: true, paid_at: null, invoice_at: null, memo: null, created_at: nowIso }
  await rest('vendor_payments', 'POST', { ...pay, id: VP, quote_id: null, title: '무대 음향482', amount: 1500000, due_date: tomorrow })
  await rest('vendor_payments', 'POST', { ...pay, id: VP2, quote_id: Q2, title: '조명 장비482', amount: 900000, due_date: null })
  // 배치 칩용: 확정 근무자 다섯 (긴 배치 이름) · 기본 근무자(W)는 'A게이트'라 '미배치'는 0명
  for (let i = 0; i < 5; i++) {
    const u = { ...uw, id: PU[i], name: `배치${i + 1}`, phone: `0104824000${i + 1}` }
    await rest('users', 'POST', u)
    await rest('applications', 'POST', { ...wApp, id: PA[i], user_id: PU[i], position: PP[i], available_dates: i === 4 ? [tomorrow] : null, user: { ...wApp.user, id: PU[i], name: u.name, phone: u.phone } })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }

  // ── 1. 출퇴근 탭 배치 칩 ──
  const a = await mk(A)
  const PR = '[data-pos-row]'
  const att = (pos) => `${D}/admin/jobs/${J}?tab=att&date=${today}${pos == null ? '' : `&pos=${encodeURIComponent(pos)}`}`
  await a.goto(att(null), { waitUntil: 'networkidle' })
  let s = await chipState(a, PR)
  ok("'전체' 칩이 고른 칩 · 줄은 그대로 (안 밀림)", inRow(s) && s.scroll === 0 && /^전체 5$/.test(s.text), JSON.stringify(s))
  ok('고른 칩 표시(aria-current)는 하나만', (await a.locator(`${PR} [aria-current]`).count()) === 1)
  const zero = await a.$$eval(`${PR} [data-pos-zero]`, (els) => els.map((e) => e.textContent.trim()))
  ok("0명인 배치만 흐리게 ('야간 철수 지원 0' · '미배치 0')", zero.length === 2 && zero.includes('야간 철수 지원 0') && zero.includes('미배치 0'), JSON.stringify(zero))
  const colors = await a.$$eval(`${PR} a`, (els) => Object.fromEntries(els.map((e) => [e.textContent.trim(), getComputedStyle(e).color])))
  ok('흐린 칩은 회색(mute) · 다른 칩은 그대로(sub)', colors['미배치 0'] === 'rgb(107, 118, 132)' && colors['A게이트 1'] === 'rgb(78, 89, 104)', JSON.stringify(colors))
  ok('흐린 칩도 누를 수 있음 (링크 그대로)', (await a.locator(`${PR} a[data-pos-zero][href*="pos="]`).count()) === 2)
  if (SHOTS) { await a.evaluate((sel) => { const r = document.querySelector(sel); scrollTo(0, scrollY + r.getBoundingClientRect().top - 260) }, PR); await a.screenshot({ path: `${SHOTS}/482-pos-all.png` }).catch(() => {}); await a.evaluate(() => scrollTo(0, 0)) }
  // 끝 쪽 배치를 고르고 열면: 그 칩이 줄 안에 보임 (처음엔 바로)
  await a.goto(att('주차장 안내 B'), { waitUntil: 'networkidle' })
  await a.waitForTimeout(150)
  s = await chipState(a, PR)
  ok("'주차장 안내 B'를 고르고 열면: 그 칩이 줄 안으로 밀려 보임", s?.over && inRow(s) && s.scroll > 0 && s.text === '주차장 안내 B 1', JSON.stringify(s))
  ok('360px 옆으로 안 밀림 (출퇴근 탭)', await noSide(a))
  if (SHOTS) { await a.evaluate((sel) => { const r = document.querySelector(sel); scrollTo(0, scrollY + r.getBoundingClientRect().top - 260) }, PR); await a.screenshot({ path: `${SHOTS}/482-pos-picked.png` }).catch(() => {}); await a.evaluate(() => scrollTo(0, 0)) }
  // '전체'를 누르면 다시 앞쪽으로 (부드럽게)
  const y0 = await a.evaluate(() => Math.round(scrollY))
  await a.evaluate((sel) => [...document.querySelectorAll(`${sel} a`)].find((e) => /^전체/.test(e.textContent.trim())).click(), PR)
  await a.waitForFunction((sel) => /^전체/.test(document.querySelector(`${sel} [aria-current]`)?.textContent.trim() ?? ''), PR, { timeout: 8000 }).catch(() => {})
  await a.waitForTimeout(700)
  s = await chipState(a, PR)
  ok("'전체'를 누르면: 그 칩이 다시 보임", inRow(s) && /^전체/.test(s.text), JSON.stringify(s))
  ok('고른 0명 칩은 흐리게가 아니라 고른 색 (미배치)', await (async () => {
    await a.goto(att('-'), { waitUntil: 'networkidle' })
    const c = await a.$eval(`${PR} [aria-current]`, (e) => ({ t: e.textContent.trim(), z: e.hasAttribute('data-pos-zero'), bg: getComputedStyle(e).backgroundColor }))
    return c.t === '미배치 0' && !c.z && c.bg !== 'rgb(255, 255, 255)'
  })())
  // 움직임 줄이기: 같은 자리 (바로)
  const ar = await mk(A, { reducedMotion: 'reduce' })
  await ar.goto(att('주차장 안내 B'), { waitUntil: 'networkidle' })
  await ar.waitForTimeout(150)
  s = await chipState(ar, PR)
  ok("움직임 줄이기: '주차장 안내 B'도 보임", inRow(s) && s.scroll > 0, JSON.stringify(s))
  await ar.close()

  // ── 2. 회사 간 자료 분리 점검 10 (외주 견적·대금) ──
  const names = [
    'saveVendor', 'importVendorFromCompany', 'createQuoteRequest', 'addVendorsToRequest', 'remindQuoteVendors', 'recordQuote', 'selectQuote',
    'unselectQuote', 'setRequestStatus', 'savePayment', 'setPaymentDue', 'markInvoice', 'markVendorPaid', 'deletePayment',
  ]
  ok('점검 준비: 서버 주소를 찾음', names.every((n) => !!idOf('vendor', n)), names.filter((n) => !idOf('vendor', n)).join(','))
  const before = {
    v: await one(`vendors?id=eq.${V}`), vCount: ((await rest('vendors')) ?? []).length,
    r: await one(`quote_requests?id=eq.${R}`), rCount: ((await rest('quote_requests')) ?? []).length,
    q1: await one(`quotes?id=eq.${Q1}`), qCount: ((await rest('quotes')) ?? []).length,
    vp: await one(`vendor_payments?id=eq.${VP}`), pCount: ((await rest('vendor_payments')) ?? []).length,
    msgs: ((await rest('messages')) ?? []).length,
  }
  const m = await mk(M)
  // 화면: 우리 회사 업체·요청·지급이 안 보임
  await m.goto(`${D}/admin/vendors?tab=pay`, { waitUntil: 'networkidle' })
  const payText = await m.locator('main').innerText()
  ok('다른 회사 대표 지급 탭에 우리 지급 건이 안 보임', !payText.includes('무대 음향482') && !payText.includes('한빛음향482'))
  // (불러오는 중 화면이 먼저 나가서 상태 번호는 200일 수 있음 → 내용으로 확인)
  await m.goto(`${D}/admin/vendors/${V}`, { waitUntil: 'networkidle' })
  let body = await m.locator('body').innerText()
  ok('우리 업체 화면이 안 열림 (찾는 화면이 없어요 · 다른 회사로 바꾸기도 없음)', body.includes('찾는 화면이 없어요') && !body.includes('한빛음향482') && !body.includes('다른 회사 외주 업체예요'))
  await m.goto(`${D}/admin/vendors/requests/${R}`, { waitUntil: 'networkidle' })
  body = await m.locator('body').innerText()
  ok('우리 견적 요청 화면이 안 열림 (찾는 화면이 없어요)', body.includes('찾는 화면이 없어요') && !body.includes('메인 무대 음향482'))
  await m.goto(`${D}/admin/vendors`, { waitUntil: 'networkidle' })

  const r1 = await call(m, 'vendor', 'saveVendor', [V, null], { name: '위조482 업체', phone: '01048200001', active: 'on' })
  await call(m, 'vendor', 'importVendorFromCompany', [V])
  let v = await one(`vendors?id=eq.${V}`)
  const c2v = ((await rest('vendors')) ?? []).filter((x) => x.company_id === C2)
  ok('우리 업체를 고치거나 자기 회사로 가져가려 해도 그대로', v?.name === '한빛음향482' && c2v.length === 1 && c2v[0].id === VM, `${v?.name} · C2 ${c2v.length}`)
  ok('막힌 이유 (외주사를 찾을 수 없어요)', /외주사를 찾을 수 없어요/.test(r1.text))
  const r2 = await call(m, 'vendor', 'createQuoteRequest', [null], { title: '위조482 요청', vendor: [V], job_id: J })
  const r3 = await call(m, 'vendor', 'createQuoteRequest', [null], { title: '위조482 요청', vendor: [V] })
  await call(m, 'vendor', 'addVendorsToRequest', [R], { vendor: [VM] })
  const r4 = await call(m, 'vendor', 'remindQuoteVendors', [R, null])
  ok('우리 업체·공고로 견적 요청을 만들거나 우리 요청에 업체를 더하려 해도 안 됨',
    ((await rest('quote_requests')) ?? []).length === before.rCount && ((await rest('quotes')) ?? []).length === before.qCount)
  ok('막힌 이유 (공고 없음 · 업체 없음 · 요청 없음)', /연결할 공고를 찾을 수 없어요/.test(r2.text) && /고른 업체를 찾을 수 없어요/.test(r3.text) && /견적 요청을 찾을 수 없어요/.test(r4.text))
  const r5 = await call(m, 'vendor', 'recordQuote', [Q1, null], { amount: '1', vat: 'excluded' })
  await call(m, 'vendor', 'selectQuote', [Q1])
  await call(m, 'vendor', 'unselectQuote', [Q2])
  await call(m, 'vendor', 'setRequestStatus', [R, 'cancelled'])
  const q1 = await one(`quotes?id=eq.${Q1}`), q2 = await one(`quotes?id=eq.${Q2}`)
  const rq = await one(`quote_requests?id=eq.${R}`), rq2 = await one(`quote_requests?id=eq.${R2}`)
  ok('견적 금액 기록 · 선정 · 선정 취소 · 요청 취소도 그대로',
    q1?.amount === 1500000 && q1?.status === 'submitted' && q2?.status === 'selected' && rq?.status === 'open' && rq2?.status === 'closed',
    `${q1?.amount}/${q1?.status} · ${q2?.status} · ${rq?.status}/${rq2?.status}`)
  ok('막힌 이유 (견적을 찾을 수 없어요)', /견적을 찾을 수 없어요/.test(r5.text))
  const r6 = await call(m, 'vendor', 'savePayment', [VP, null], { vendor_id: VM, title: '위조482 지급', amount: '1' })
  const r7 = await call(m, 'vendor', 'savePayment', [null, null], { vendor_id: V, title: '위조482 지급', amount: '1' })
  const r8 = await call(m, 'vendor', 'savePayment', [null, null], { vendor_id: VM, title: '위조482 지급', amount: '1', job_id: J })
  await call(m, 'vendor', 'setPaymentDue', [VP], { due_date: '2030-01-01' })
  await call(m, 'vendor', 'markInvoice', [VP, true])
  await call(m, 'vendor', 'markVendorPaid', [VP, true])
  await call(m, 'vendor', 'deletePayment', [VP])
  await call(m, 'vendor', 'deletePayment', [VP2])
  const vp = await one(`vendor_payments?id=eq.${VP}`), vp2 = await one(`vendor_payments?id=eq.${VP2}`)
  const pays = (await rest('vendor_payments')) ?? []
  ok('지급 건 고치기 · 예정일 · 세금계산서 · 지급 완료 · 지우기도 그대로',
    vp?.title === '무대 음향482' && vp?.amount === 1500000 && vp?.due_date === tomorrow && vp?.invoice_at == null && vp?.paid_at == null && !!vp2,
    JSON.stringify({ t: vp?.title, d: vp?.due_date, i: vp?.invoice_at, p: vp?.paid_at, vp2: !!vp2 }))
  ok('우리 업체·공고로 새 지급 건도 안 생김', pays.length === before.pCount && !pays.some((x) => String(x.title).includes('위조482')), `${before.pCount}→${pays.length}`)
  ok('막힌 이유 (지급 건 없음 · 외주사 고르기 · 공고 다시 고르기)', /지급 건을 찾을 수 없어요/.test(r6.text) && /외주사를 골라 주세요/.test(r7.text) && /연결할 공고를 다시 골라 주세요/.test(r8.text))
  ok('업체에게 간 알림 없음', ((await rest('messages')) ?? []).length === before.msgs)
  const logs = ((await rest('audit_logs')) ?? []).filter((l) => l.actor_id === M)
  ok('다른 회사 대표 이름으로 남은 기록 없음 (세금계산서 받음 기록 포함)', logs.length === 0, JSON.stringify(logs.map((l) => l.action)))

  // ── 3. 대조: 같은 방법으로 우리 회사 대표는 됨 ──
  await a.goto(`${D}/admin/vendors`, { waitUntil: 'networkidle' })
  await call(a, 'vendor', 'markInvoice', [VP, true])
  ok('대조: 우리 회사 대표는 세금계산서 받음이 됨 (오늘 날짜)', (await one(`vendor_payments?id=eq.${VP}`))?.invoice_at === today)
  ok('대조: 기록도 남음', ((await rest('audit_logs')) ?? []).some((l) => l.actor_id === A && l.action === 'vpay.invoice' && l.detail === VP))
  await call(a, 'vendor', 'markInvoice', [VP, false])
  ok('대조: 받음 취소도 됨 (원래대로)', (await one(`vendor_payments?id=eq.${VP}`))?.invoice_at == null)
  const rc = await call(a, 'vendor', 'setRequestStatus', [R, 'closed'])
  ok('대조: 요청 마감이 되고 안내도 뜸', (await one(`quote_requests?id=eq.${R}`))?.status === 'closed' && /견적 요청을 마감했어요/.test(rc.redirect + rc.text), rc.redirect)
  await call(a, 'vendor', 'setRequestStatus', [R, 'open'])
  ok('대조: 다시 열기도 됨 (원래대로)', (await one(`quote_requests?id=eq.${R}`))?.status === 'open')

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch482: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
