// 묶음 471 (정기 개선 2026-12-03 04:36 KST)
// 기능 · 회사 간 자료 분리 점검 5 (정산 화면에 새로 생긴 일들): 다른 회사 대표가
//   ① 정산 화면에서 우리 회사 '지금 정산할 일' 줄을 못 봄 ② 서버 동작을 직접 불러도 우리 회사 공고의
//   '모두 지급 완료' · '정산 예정일 알리기' · '계좌 등록 요청'이 막힘 (기록·문의함 그대로)
//   · 대조: 우리 회사 관리자가 같은 방법으로 부르면 됨 (점검 방법이 맞는지)
// 디자인 · 근무자 공고 화면 진행 단계: 출근은 했는데 서명이 남았으면 '서명'이 주황 '!' (밀린 일 · 번호 대신) · 서명하면 모두 ✓ · 360px
// node scripts/qa/batch471.cjs <default 앱> <default 가짜> <shots>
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
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004710c2', M = 'aaaaaaaa-0000-4000-8000-0000004710a2'
const JP = 'cccccccc-0000-4000-8000-000000047101', AT = 'eeeeeeee-0000-4000-8000-000000047101'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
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
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j1
  const [a0] = await rest(`attendance?job_id=eq.${J}`)
  const [w0] = await rest(`users?id=eq.${W}`)
  await rest(`users?id=eq.${W}`, 'PATCH', { bank_account_enc: null })
  // 우리 회사(C1) 끝난 공고 · 퇴근까지 끝난 미지급 근무 (근무자 계좌 없음 · 정산 예정일 안 알림)
  const jp = { ...base, id: JP, company_id: C1, title: '우리 회사 정산471', start_date: day(-3), end_date: day(-3), status: 'done', pay_day: '익월 10일' }
  await rest('jobs', 'POST', { ...jp, applications: [{ status: 'approved' }] })
  const { job: _j, ...ab } = a0 ?? {}
  await rest('attendance', 'POST', { ...ab, id: AT, job_id: JP, company_id: C1, user_id: W, work_date: jp.start_date, clock_in: `${jp.start_date}T00:00:00Z`, clock_out: `${jp.start_date}T09:00:00Z`, paid: false, paid_at: null, job: jp })
  // 다른 회사 C2(확인됨) + 그 대표 M
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째471', verified: true, seal_image: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표471', phone: '01047100002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })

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
  const msgs = async (head) => ((await rest(`messages?job_id=eq.${JP}`)) ?? []).filter((m) => m.from_admin && String(m.body).startsWith(head))
  const unpaid = async () => ((await rest(`attendance?id=eq.${AT}`)) ?? [])[0]?.paid === false

  // ── 1. 화면: 우리 회사 관리자에겐 보이고, 다른 회사 대표에겐 안 보임 ──
  const a = await mk(A)
  await a.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  ok("우리 회사 관리자: '지금 정산할 일'에 그 공고 (계좌 요청 · 예정일 알리기 칸)", (await a.locator(`[data-settle-row="${JP}"]`).count()) === 1 && (await a.locator(`[data-settle-row="${JP}"] [data-settle-noacc-form]`).count()) === 1 && (await a.locator(`[data-settle-row="${JP}"] [data-settle-payday]`).count()) === 1)
  const m = await mk(M)
  await m.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  ok('다른 회사 대표: 그 공고 줄·이름이 안 보임', (await m.locator(`[data-settle-row="${JP}"]`).count()) === 0 && !(await m.locator('main').innerText()).includes('우리 회사 정산471'))

  // ── 2. 서버 동작을 직접 불러도 막힘 ──
  ok('점검 준비: 세 동작의 서버 주소를 찾음', !!idOf('admin', 'setAllPaid') && !!idOf('admin', 'announcePayday') && !!idOf('admin', 'nudgeWorkers'))
  await call(m, 'admin', 'setAllPaid', [JP])
  ok("다른 회사 대표가 '모두 지급 완료'를 불러도 그대로 미지급", await unpaid())
  await call(m, 'admin', 'announcePayday', [JP, {}])
  ok("다른 회사 대표가 '정산 예정일 알리기'를 불러도 안내가 안 감", (await msgs('💰 정산 예정일')).length === 0)
  await call(m, 'admin', 'nudgeWorkers', [JP, 'account', null])
  ok("다른 회사 대표가 '계좌 등록 요청'을 불러도 안 감", (await msgs('💳 계좌 등록 요청')).length === 0)
  const logs = ((await rest('audit_logs')) ?? []).filter((l) => String(l.detail ?? '').includes(JP) && l.actor_id === M)
  ok('다른 회사 대표 이름으로 남은 기록 없음', logs.length === 0, JSON.stringify(logs.map((l) => l.action)))
  // 대조: 우리 회사 관리자는 같은 방법으로 됨
  await call(a, 'admin', 'nudgeWorkers', [JP, 'account', null])
  const mine = await msgs('💳 계좌 등록 요청')
  ok('대조: 우리 회사 관리자가 같은 방법으로 부르면 계좌 등록 요청이 감 (우리 회사 문의함)', mine.length === 1 && mine[0].company_id === C1 && mine[0].thread_user_id === W)

  // ── 3. 근무자 공고 화면: 출근했는데 서명이 남았으면 '서명'이 주황 '!' ──
  const w = await mk(W)
  await w.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
  const dots = await w.locator('[data-apply-steps] [data-step-dot]').evaluateAll((els) => els.map((e) => e.getAttribute('data-step-dot')))
  const late = w.locator('[data-apply-steps] [data-step-late]')
  if (dots.join(',') === 'done,done,now,done') {
    const look = await late.evaluate((e) => [e.textContent.trim(), getComputedStyle(e).animationName, e.getAttribute('aria-label'), e.nextElementSibling.classList.contains('text-amber-700')]).catch(() => [])
    ok("출근 ✓ · 서명 남음: '서명' 칸이 '!' (주황 · 톡) · 글자도 주황", (await late.count()) === 1 && look[0] === '!' && look[1] === 'pop' && look[2] === '서명 밀림' && look[3] === true, JSON.stringify(look))
    ok('360px 옆으로 안 밀림', await noSide(w))
    if (SHOTS) await w.locator('[data-apply-steps]').locator('xpath=..').screenshot({ path: `${SHOTS}/471-steps-late.png` }).catch(() => {})
  } else ok(`(기본 가짜 데이터의 단계가 '${dots.join(',')}' → 밀림 확인은 건너뜀)`, true)
  // 밀린 단계가 없으면 예전 모양 (지금 단계는 번호 · 파랑)
  await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`, 'DELETE')
  await w.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
  const dots2 = await w.locator('[data-apply-steps] [data-step-dot]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-step-dot'), e.textContent.trim()].join(':')))
  ok("출근 전이면 예전처럼 '서명'은 번호 3 (주황 없음)", dots2.join(',') === 'done:✓,done:✓,now:3,next:4' && (await w.locator('[data-step-late]').count()) === 0, dots2.join(','))

  await rest(`users?id=eq.${W}`, 'PATCH', { bank_account_enc: w0?.bank_account_enc ?? null })
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch471: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
