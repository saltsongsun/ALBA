// 묶음 442 (정기 개선 2026-11-30 01:36 KST)
// 기능 · 회사 간 자료 분리 점검 2 (여러 회사가 함께 쓰기): 근무자가 일한 적 없는 다른 회사 관리자에게서
//   · 화면: 근무자 상세 · 그 근무자와의 문의 · 근무자 찾기 · 서류 찾기 · 정산·신고자료 · 주간 근무 — 우리 회사 공고 이름·평가 글·문의 글이 안 보임
//   · 몰래 보내기(서버 동작 직접 호출): 주소·계좌·비상연락처 전체 보기 → '이 회사에 지원한 근무자만' · 주민번호 전체 보기 → '이 회사에서 근무한 기록이 있는 근무자만'
//     · 비밀번호 초기화 → '이 회사에 확정됐거나 근무한 근무자만' (근무자 계정은 그대로)
//   · 대조: 우리 회사(보통 관리자)는 주소 전체 보기가 됨 · 휴대폰 번호는 확인된 회사면 누구나 (원래 규칙)
// 디자인 · 외주 업체 '견적·대금': 받은 대금 0건 · 받을 대금 0건이면 금액을 흐리게 (값은 그대로) · 360px
// node scripts/qa/batch442.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000044202'
const M = 'aaaaaaaa-0000-4000-8000-000000044202', N = 'aaaaaaaa-0000-4000-8000-000000044203'
const VU = 'bbbbbbbb-0000-4000-8000-000000044201', V = 'eeeeeeee-0000-4000-8000-000000044201'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status, text: await r.text() }
    },
    { id: idOf(file, name), args },
  )

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const at = new Date(Date.now() - 3600e3).toISOString()
  // 다른 회사 C2(확인됨) + 그 대표 M · 우리 회사 C1의 보통 관리자 N (대조)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째442', verified: true, seal_image: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표442', phone: '01044200002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '우리관리자442', phone: '01044200003', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: at })
  const [job] = await rest(`jobs?id=eq.${J}`)
  const [w0] = await rest(`users?id=eq.${W}`)
  const ratings = (await rest(`worker_ratings?user_id=eq.${W}`)) ?? []
  const msgs = (await rest(`messages?thread_user_id=eq.${W}`)) ?? []
  const secrets = [job.title, ...ratings.map((r) => r.comment).filter((t) => t && t.length > 3), ...msgs.map((m) => (m.body ?? '').split('\n')[0]).filter((t) => t.length > 4)]

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }

  // ── 1. 다른 회사 관리자 화면: 우리 회사 자료가 안 보임 ──
  const m = await mk(M)
  ok('준비: 우리 회사 자료(공고 이름·평가·문의)가 있음', secrets.length >= 2, String(secrets.length))
  for (const pth of [`/admin/workers/${W}`, `/admin/chat/${W}`, '/admin/workers?q=' + encodeURIComponent(w0.name), '/admin/docs?q=' + encodeURIComponent(w0.name), '/admin/reports', '/admin/weekly']) {
    await m.goto(`${D}${pth}`, { waitUntil: 'networkidle' })
    const html = await m.content()
    const leak = secrets.filter((t) => html.includes(t))
    ok(`다른 회사 ${pth.split('?')[0]}: 우리 회사 자료 안 보임`, leak.length === 0, leak.slice(0, 2).join(' | '))
  }

  // ── 2. 몰래 보내기: 민감 정보 · 비밀번호 초기화 ──
  await m.goto(`${D}/admin/workers/${W}`, { waitUntil: 'networkidle' })
  ok('준비: 서버 동작 id', !!idOf('admin', 'revealWorkerField') && !!idOf('admin', 'revealRrn') && !!idOf('admin', 'resetPin'))
  for (const f of ['address', 'account', 'emergency']) {
    const r = await call(m, 'admin', 'revealWorkerField', [W, f])
    ok(`다른 회사: ${f} 전체 보기 → '이 회사에 지원한 근무자만'`, r.text.includes('이 회사에 지원한 근무자만 볼 수 있어요') && !r.text.includes('"ok"'), r.text.slice(-120))
  }
  const rp = await call(m, 'admin', 'revealWorkerField', [W, 'phone'])
  ok('휴대폰 번호는 확인된 회사면 볼 수 있음 (원래 규칙)', rp.text.includes('"ok"'), rp.text.slice(-80))
  const rr = await call(m, 'admin', 'revealRrn', [W, null])
  // ✏️ 정기 개선 2026-12-17 13:35: 빌드 번호(예: "…hi-14eO…")에 우연히 '-1'이 들어가면 실패하던 검사 → 주민번호 모양(숫자6-숫자)만 확인
  //    예전: !rr.text.includes('-1')
  ok("다른 회사: 주민번호 전체 보기 → '이 회사에서 근무한 기록이 있는 근무자만'", rr.text.includes('이 회사에서 근무한 기록이 있는 근무자만 볼 수 있어요') && !/\d{6}-\d/.test(rr.text), rr.text.slice(-120))
  const before = (await rest(`users?id=eq.${W}`))[0].session_version
  const rs = await call(m, 'admin', 'resetPin', [W, null])
  ok("다른 회사: 비밀번호 초기화 → '확정됐거나 근무한 근무자만' · 계정 그대로", rs.text.includes('이 회사에 확정됐거나 근무한 근무자만 초기화할 수 있어요') && (await rest(`users?id=eq.${W}`))[0].session_version === before, rs.text.slice(-120))
  // 대조: 우리 회사 보통 관리자는 주소를 볼 수 있음
  const n = await mk(N)
  await n.goto(`${D}/admin/workers/${W}`, { waitUntil: 'networkidle' })
  const ra = await call(n, 'admin', 'revealWorkerField', [W, 'address'])
  ok('대조: 우리 회사 관리자는 주소 전체 보기 됨', ra.text.includes(`"ok":"${w0.address}"`), ra.text.slice(-80))

  // ── 3. 디자인: 외주 업체 견적·대금 0원 흐리게 ──
  const [uw] = await rest(`users?id=eq.${W}`)
  await rest('users', 'POST', { ...uw, id: VU, name: '한빛음향442', phone: '01044200001', member_type: 'vendor', attendance: [], ratings: [], created_at: at })
  await rest('vendors', 'POST', { id: V, company_id: C1, user_id: VU, name: '한빛음향442', category: '음향', contact_name: '김음향', phone: '01044200001', email: null, business_no: null, bank_name: null, bank_account_enc: null, account_holder: null, memo: null, active: true, created_at: at })
  await rest('vendor_payments', 'POST', { id: crypto.randomUUID(), company_id: C1, vendor_id: V, job_id: null, quote_id: null, title: '무대 음향', amount: 1500000, vat_included: true, due_date: kday(3), paid_at: null, invoice_at: null, memo: null, created_at: at })
  const v = await mk(VU)
  await v.goto(`${D}/pro/money`, { waitUntil: 'networkidle' })
  const cards = await v.locator('section.grid > div > p:nth-child(2)').evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.hasAttribute('data-money-zero')]))
  ok("받을 대금(1,500,000원)은 그대로 · 받은 대금 0원은 흐리게", JSON.stringify(cards) === JSON.stringify([['1,500,000원', false], ['0원', true]]), JSON.stringify(cards))
  ok('360px 옆으로 안 밀림 (견적·대금)', await noSide(v))
  if (SHOTS) await v.locator('section.grid').first().screenshot({ path: `${SHOTS}/442-pro-money.png` }).catch(() => {})

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch442: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
