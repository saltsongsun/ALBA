// ✏️ 정기 개선 2027-01-01 14:35 새 파일
// 기능(관리자 현장 운영 · 정산) · 정산 탭 '지급 전 확인' — '최저임금보다 낮은 근무 n건' (1/1부터 최저 10,700원 · 그 공고 급여가 낮고 · 2027년 근무 · 지급 전)
//   둘째 줄 첫 사람 · M/D (외 n건) · 시급 10,320원 → 최저 10,700원 · 지급 전에 고쳐요 → 누르면 공고 고치기 급여 칸(#wage-2027)
//   '미지급 n명 모두 지급 완료' 첫 누름 '최저임금 미달 n건 · n명 지급 완료?' · 회사 사이 자료 분리 · 급여 계산·서버 값은 그대로
// 디자인 · 관리자 홈 '다른 회사' 칩: 360px에서 회사 이름이 잘리지 않음 (숫자 칩은 둘째 줄로) · 한 줄이면 예전처럼 36px 알약
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 4줄은 batch714와 같은 로그인 도우미
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)
const X = 'aaaaaaaa-0000-4000-8000-000000007432' // 남의743 대표
const ADM = 'aaaaaaaa-0000-4000-8000-000000007433' // 봄날743 대표 · 테스트(C1) 관리자
const wk = (n) => `bbbbbbbb-0000-4000-8000-00000000743${n}`
const WK = [1, 2, 3, 4, 5].map(wk) // 근무자 (휴대폰 없음)
const co = (n) => `99999999-0000-4000-8000-00000000743${n}`
const CP = co(1) // 최저743
const CX = co(2) // 남의743 (소속 안 된 회사)
const NC = co(3) // 봄날743 (다른 회사 칩 보기용)
const jb = (n) => `cccccccc-0000-4000-8000-00000000743${n}`
const JL = jb(1) // 시급 10,320원 · 1/1까지
const JOK = jb(2) // 시급 10,700원
const JD = jb(3) // 일급 80,000원 · 8시간
const JX = jb(4) // 남의743 · 시급 10,320원
const JOBS = [JL, JOK, JD, JX]
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const dotLines = (loc) => loc.evaluate((el) => {
  const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const cs = []
  let n
  while ((n = w.nextNode())) for (let i = 0; i < n.data.length; i++) {
    const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1)
    const b = r.getClientRects()[0]
    if (b && b.width > 0) cs.push({ c: n.data[i], top: Math.round(b.top) })
  }
  let dots = 0, bad = 0
  const lines = new Set(cs.map((c) => c.top)).size
  for (let i = 0; i < cs.length; i++) {
    if (cs[i].c !== '·') continue
    dots++
    let j = i - 1
    while (j >= 0 && /\s/.test(cs[j].c)) j--
    if (j >= 0 && Math.abs(cs[j].top - cs[i].top) > 3) bad++
  }
  return { dots, bad, lines }
}).catch(() => ({ dots: 0, bad: 99, lines: 0 }))

;(async () => {
  const at = new Date(Date.now() - 864e5 * 30).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
  for (const [id, name, code, t] of [[CP, '최저743', 'MW7431ZQ', at], [CX, '남의743', 'MW7432ZQ', at], [NC, '봄날743', 'MW7433ZQ', new Date(Date.now() - 2 * 3600e3).toISOString()]]) {
    await rest('companies', 'POST', { ...c1, id, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: t, workplace_5plus: false })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표743', phone: null, is_super: false, active: true })
  await rest('users', 'POST', { ...ua, id: X, name: '남대표743', phone: null, is_super: false, active: true })
  await rest('users', 'POST', { ...ua, id: ADM, name: '봄대표743', phone: null, is_super: false, active: true })
  const WN = ['가최저743', '나최저743', '다최저743', '라최저743', '마최저743']
  const UR = {}
  for (const [i, u] of WK.entries()) { UR[u] = { ...uw, id: u, name: WN[i], phone: null, emergency_phone: null, bank_account: null }; await rest('users', 'POST', UR[u]) }
  await rest('company_members', 'POST', { company_id: CP, user_id: O, role: 'owner', created_at: at })
  await rest('company_members', 'POST', { company_id: CX, user_id: X, role: 'owner', created_at: at })
  await rest('company_members', 'POST', { company_id: NC, user_id: ADM, role: 'owner', created_at: at })
  await rest('company_members', 'POST', { company_id: C1, user_id: ADM, role: 'admin', created_at: at })
  // C1에 새 문의 하나 (봄날743 홈 '다른 회사' 줄에 C1 칩이 나오게 · 본문만)
  const msg = await rest('messages', 'POST', { thread_user_id: W, sender_id: W, from_admin: false, company_id: C1, body: '743 내일 몇 시까지 가면 될까요?', read_at: null, created_at: new Date().toISOString() })
  const MSG = Array.isArray(msg) ? msg[0]?.id : msg?.id
  const JR = {}
  const job = (id, company_id, title, extra) => rest('jobs', 'POST', (JR[id] = { ...base, id, company_id, title, status: 'closed', start_date: '2026-12-31', end_date: '2027-01-01', meeting_point: '정문 앞', manager_phone: null, manager_name: null, pay_type: 'hourly', hourly_wage: 10320, daily_wage: null, premium_enabled: false, start_time: '09:00:00', end_time: '13:00:00', break_minutes: 0, day_times: null, created_at: at, applications: [], conditions: [], ...extra }))
  await job(JL, CP, '최저743 시급')
  await job(JOK, CP, '최저743 맞춤', { hourly_wage: 10700 })
  await job(JD, CP, '최저743 일급', { pay_type: 'daily', daily_wage: 80000, hourly_wage: null, start_time: '09:00:00', end_time: '18:00:00', break_minutes: 60 })
  await job(JX, CX, '남의743 시급')
  let seq = 10
  const rid = () => `dddddddd-0000-4000-8000-0000007430${seq++}`
  const app = (job_id, company_id, user_id) => rest('applications', 'POST', { id: rid(), job: JR[job_id], user: UR[user_id], job_id, company_id, user_id, status: 'approved', available_dates: null, message: null, position: null, admin_memo: null, created_at: at, decided_at: at })
  for (const u of WK.slice(0, 3)) await app(JL, CP, u)
  await app(JOK, CP, WK[0])
  await app(JD, CP, WK[0])
  await app(JX, CX, WK[4])
  const AT = {}
  const att = (key, job_id, company_id, user_id, date, extra = {}) => {
    const end = JR[job_id].end_time.slice(0, 5)
    return rest('attendance', 'POST', { id: (AT[key] = rid()), job: JR[job_id], user: UR[user_id], adj_in: null, adj_out: null, sched_start: null, sched_end: null, ot_minutes: null, ot_status: null, break_override: null, note: null, job_id, company_id, user_id, work_date: date, clock_in: kst(date, '09:00'), clock_out: kst(date, end), extra_pay: 0, deduction: 0, paid: false, paid_at: null, confirmed: true, created_at: at, ...extra })
  }
  // 1/1 가·나 지급 전 → 2건 · 다 지급 완료 → 안 셈 · 가 12/31 → 2026년이라 안 셈
  await att('ga', JL, CP, WK[0], '2027-01-01')
  await att('na', JL, CP, WK[1], '2027-01-01')
  await att('da', JL, CP, WK[2], '2027-01-01', { paid: true, paid_at: at })
  await att('g0', JL, CP, WK[0], '2026-12-31')
  await att('ok', JOK, CP, WK[0], '2027-01-01')
  await att('dd', JD, CP, WK[0], '2027-01-01')
  await att('xx', JX, CX, WK[4], '2027-01-01')

  const b = await chromium.launch()
  const errs = []
  const page = async (company, who = O, { reduce = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2, isMobile: width < 700, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const payTab = async (p, jobId) => {
    const r = await p.goto(`${D}/admin/jobs/${jobId}?tab=pay`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(400)
    await p.evaluate(() => { const d = document.querySelector('[data-pay-w27]')?.closest('details'); if (d) d.open = true })
    await p.waitForTimeout(350)
    return r?.status()
  }
  const box = (p) => p.locator('[data-pay-w27]')
  const allPaidBtn = async (p) => {
    await p.evaluate(() => { const d = document.querySelector('[data-pay-sit="tools"]'); if (d) d.open = true })
    await p.waitForTimeout(350)
    // 누르면 글이 바뀌어 같은 글로 다시 찾으면 다른 버튼이 잡힐 수 있어서 그 버튼 자체를 잡아 둠
    return p.locator('[data-pay-panel="tools"] button[data-confirm]', { hasText: '모두 지급 완료' }).first().elementHandle()
  }
  try {
    // ── 1. 시급 10,320원 · 1/1 지급 전 2건 ──
    {
      const p = await page(CP)
      const st = await payTab(p, JL)
      const bx = box(p)
      ok('정산 탭 열림', st === 200, String(st))
      ok("'최저임금보다 낮은 근무' 상자 (2건 · 지급 완료·12/31은 안 셈)", (await bx.count()) === 1 && (await bx.getAttribute('data-pay-w27')) === '2', String(await bx.getAttribute('data-pay-w27').catch(() => null)))
      ok('시급 공고 표시 (kind=hourly)', (await bx.getAttribute('data-pay-w27-kind').catch(() => null)) === 'hourly')
      const t = sp(await bx.innerText().catch(() => ''))
      ok("윗줄 '최저임금보다 낮은 근무 2건 · 급여 고치기 ›'", t.includes('최저임금보다 낮은 근무 2건') && t.includes('급여 고치기 ›'), t)
      const top = sp(await p.locator('[data-pay-w27-top]').innerText().catch(() => ''))
      ok("둘째 줄 '가최저743 · 1/1 (외 1건)'", top.startsWith('가최저743 · 1/1 (외 1건)'), top)
      ok("둘째 줄 '시급 10,320원 → 최저 10,700원 · 지급 전에 고쳐요'", top.includes('시급 10,320원 → 최저 10,700원') && top.endsWith('지급 전에 고쳐요'), top)
      ok('누르면 공고 고치기 급여 칸 (#wage-2027)', (await bx.getAttribute('href')) === `/admin/jobs/${JL}/edit#wage-2027`, String(await bx.getAttribute('href')))
      const topLine = sp(await p.locator('[data-pay-sit="check"] [data-pay-sit-top]').innerText().catch(() => ''))
      ok("'지급 전 확인' 버튼 둘째 줄이 이 일 (가장 급함)", topLine.startsWith('최저임금보다 낮은 근무 2건'), topLine)
      ok('버튼 색 빨강 (rose)', (await p.locator('[data-pay-sit-btn="check"]').getAttribute('data-pay-sit-tone').catch(() => null)) === 'rose')
      ok('지급 전 확인 수에 2건 더함', Number(await p.locator('[data-pay-sit="check"]').getAttribute('data-pay-sit-n')) >= 2)
      ok('확인 칸 맨 위에 보임', await p.locator('[data-pay-panel="check"]').evaluate((e) => !!e.firstElementChild?.hasAttribute('data-pay-w27')).catch(() => false))
      ok('상자 떠오름 0.25s', (await anim(bx)).startsWith('rise 0.25s'), await anim(bx))
      const dl = await dotLines(p.locator('[data-pay-w27-top]'))
      ok(`360px '·'가 줄 맨 앞에 안 옴 (줄 ${dl.lines})`, dl.dots >= 2 && dl.bad === 0, JSON.stringify(dl))
      ok('360px 옆으로 넘침 없음', await noSide(p))
      const [w1, w2] = await bx.evaluate((e) => [e.getBoundingClientRect().right, innerWidth])
      ok('상자가 화면 안', w1 <= w2 + 0.5, `${w1}/${w2}`)
      if (SHOTS) await bx.screenshot({ path: `${SHOTS}/pay-w27.png` }).catch(() => {})
      // 모두 지급 완료 첫 누름: 최저임금 미달을 먼저 알려 줌 (두 번째는 안 누름)
      const btn = await allPaidBtn(p)
      ok("'미지급 2명 모두 지급 완료' 버튼", sp(await btn.innerText().catch(() => '')).includes('미지급 2명 모두 지급 완료'), sp(await btn.innerText().catch(() => '')))
      await btn.click()
      await p.waitForTimeout(300)
      const armed = sp(await btn.innerText().catch(() => ''))
      // 시드 근무자는 계좌가 없어서 예전 '정리 안 된 근무·계좌' 문구가 먼저 나옴 (예전 문구 우선 · 최저임금 상자는 위에 늘 보임)
      ok("첫 누름: 계좌 없는 사람이 있으면 예전 문구 '정리 안 된 근무·계좌가 있어요 · 2명 지급 완료?'", armed.includes('정리 안 된 근무·계좌가 있어요 · 2명 지급 완료?'), armed)
      if (SHOTS) await p.locator('[data-pay-panel="tools"]').screenshot({ path: `${SHOTS}/pay-w27-confirm.png` }).catch(() => {})
      const srv = (await rest(`attendance?id=eq.${AT.ga}`))?.[0]
      ok('첫 누름만으로는 지급 안 됨 (서버 값 그대로)', srv && srv.paid === false, String(srv?.paid))
      await p.context().close()
      // 누르면 → 공고 고치기 급여 칸
      const q = await page(CP)
      await payTab(q, JL)
      await box(q).click()
      await q.waitForURL(/\/edit/, { timeout: 15000 }).catch(() => {})
      await q.waitForTimeout(800)
      ok('공고 고치기 화면 · #wage-2027', q.url().endsWith(`/admin/jobs/${JL}/edit#wage-2027`), q.url())
      ok('급여 칸의 2027 최저임금 줄 보임', (await q.locator('#wage-2027').count()) === 1)
      const jsv = (await rest(`jobs?id=eq.${JL}`))?.[0]
      ok('공고 시급은 그대로 (자동으로 안 바꿈)', jsv && Number(jsv.hourly_wage) === 10320, String(jsv?.hourly_wage))
      await q.context().close()
    }
    // ── 2. 시급 10,700원: 상자 없음 · 첫 누름 문구도 예전 그대로 ──
    {
      const p = await page(CP)
      await payTab(p, JOK)
      ok('시급 10,700원 공고는 상자 없음', (await box(p).count()) === 0)
      const btn = await allPaidBtn(p)
      await btn.click().catch(() => {})
      await p.waitForTimeout(300)
      const armed = sp(await btn.innerText().catch(() => ''))
      ok("첫 누름 문구에 '최저임금 미달' 없음 (예전 문구)", armed.length > 0 && !armed.includes('최저임금 미달') && armed.includes('지급 완료'), armed)
      await p.context().close()
    }
    // ── 3. 일급 80,000원 · 8시간: 일급으로 표시 ──
    {
      const p = await page(CP)
      await payTab(p, JD)
      const bx = box(p)
      const top = sp(await p.locator('[data-pay-w27-top]').innerText().catch(() => ''))
      const m = top.match(/일급 80,000원 → 최저 ([\d,]+)원/)
      ok('일급 공고도 상자 (1건 · 외 없음 · kind=daily)', (await bx.getAttribute('data-pay-w27').catch(() => null)) === '1' && (await bx.getAttribute('data-pay-w27-kind').catch(() => null)) === 'daily' && !top.includes('(외'), top)
      ok("'일급 80,000원 → 최저 85,600원' (8시간 × 10,700원)", !!m && m[1] === '85,600', top)
      await p.context().close()
    }
    // ── 4. 회사 사이 자료 분리 ──
    {
      const p = await page(CP)
      const st = await payTab(p, JX)
      const body = await p.locator('body').innerText().catch(() => '')
      ok('남의 회사 공고 정산 탭: 상자·이름 안 보임', (await box(p).count()) === 0 && !body.includes('마최저743'), String(st))
      await p.context().close()
      const x = await page(CX, X)
      await payTab(x, JX)
      ok('대조: 남의743 대표는 자기 공고 상자 봄 (1건)', (await box(x).getAttribute('data-pay-w27').catch(() => null)) === '1')
      await x.context().close()
    }
    // ── 5. 지급하면 줄어듦 ──
    {
      await rest(`attendance?id=eq.${AT.ga}`, 'PATCH', { paid: true, paid_at: at })
      const p = await page(CP)
      await payTab(p, JL)
      const top = sp(await p.locator('[data-pay-w27-top]').innerText().catch(() => ''))
      ok('가를 지급하면 1건 · 나만', (await box(p).getAttribute('data-pay-w27').catch(() => null)) === '1' && top.startsWith('나최저743 · 1/1') && !top.includes('(외'), top)
      await rest(`attendance?id=eq.${AT.na}`, 'PATCH', { paid: true, paid_at: at })
      await payTab(p, JL)
      ok('나까지 지급 완료면 상자 없음', (await box(p).count()) === 0)
      await p.context().close()
      await rest(`attendance?id=eq.${AT.ga}`, 'PATCH', { paid: false, paid_at: null })
      await rest(`attendance?id=eq.${AT.na}`, 'PATCH', { paid: false, paid_at: null })
    }
    // ── 6. 움직임 줄이기 · 320px ──
    {
      const p = await page(CP, O, { reduce: true })
      await payTab(p, JL)
      ok('움직임 줄이기: 상자 멈춤', (await anim(box(p))).startsWith('none'), await anim(box(p)))
      await p.context().close()
      const q = await page(CP, O, { width: 320 })
      await payTab(q, JL)
      const dl = await dotLines(q.locator('[data-pay-w27-top]'))
      ok(`320px '·'가 줄 맨 앞에 안 옴 (줄 ${dl.lines})`, dl.dots >= 2 && dl.bad === 0, JSON.stringify(dl))
      ok('320px 옆으로 넘침 없음', await noSide(q))
      await q.context().close()
    }
    // ── 7. 디자인: 관리자 홈 '다른 회사' 칩 — 이름이 잘리지 않음 ──
    for (const width of [360, 320]) {
      const p = await page(NC, ADM, { width })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(500)
      const chip = p.locator('[data-other-companies] [data-other-name]').first()
      ok(`${width}px '다른 회사' 줄에 테스트 칩`, (await chip.count()) === 1)
      const ci = await chip.evaluate((el) => {
        const btn = el.closest('button')
        const br = btn.getBoundingClientRect()
        const kids = [...btn.querySelectorAll(':scope > span')].filter((s) => getComputedStyle(s).display !== 'none' && s.getBoundingClientRect().width > 0 && !s.hasAttribute('data-other-hol-fit'))
        return {
          cut: el.scrollWidth > el.clientWidth + 1,
          vis: [...el.childNodes].filter((n) => n.nodeType === 3 || !n.hasAttribute('data-legal')).map((n) => n.textContent).join(''),
          inside: kids.every((s) => { const r = s.getBoundingClientRect(); return r.right <= br.right + 1 && r.left >= br.left - 1 }),
          h: Math.round(br.height), right: br.right, vw: innerWidth, radius: getComputedStyle(btn).borderTopLeftRadius,
        }
      }).catch((e) => ({ err: String(e) }))
      ok(`${width}px 회사 이름 '테스트' 다 보임 (안 잘림)`, ci.vis === '테스트' && ci.cut === false, JSON.stringify(ci))
      ok(`${width}px 숫자 칩이 모두 버튼 안 (넘치면 둘째 줄로)`, ci.inside === true && ci.right <= ci.vw + 0.5, JSON.stringify(ci))
      ok(`${width}px 버튼 높이 36px 이상 · 모서리 18px`, ci.h >= 36 && ci.radius === '18px', JSON.stringify(ci))
      ok(`${width}px 관리자 홈 옆으로 넘침 없음`, await noSide(p))
      if (SHOTS && width === 360) {
        await p.locator('[data-other-companies]').scrollIntoViewIfNeeded().catch(() => {})
        await p.waitForTimeout(400)
        await p.locator('[data-other-companies]').screenshot({ path: `${SHOTS}/other-chip-360.png` }).catch(() => {})
      }
      await p.context().close()
    }
    {
      // 넓은 화면: 한 줄이면 예전과 같은 36px 알약
      const p = await page(NC, ADM, { width: 1280 })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(500)
      const h = await p.locator('[data-other-companies] [data-other-name]').first().evaluate((el) => Math.round(el.closest('button').getBoundingClientRect().height)).catch(() => 0)
      ok('넓은 화면: 한 줄 칩 높이 36px (예전 그대로)', h === 36, String(h))
      await p.context().close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('테스트 중 오류 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const j of JOBS) {
      await rest(`attendance?job_id=eq.${j}`, 'DELETE')
      await rest(`applications?job_id=eq.${j}`, 'DELETE')
      await rest(`jobs?id=eq.${j}`, 'DELETE')
    }
    if (MSG) await rest(`messages?id=eq.${MSG}`, 'DELETE')
    await rest(`company_members?user_id=eq.${ADM}`, 'DELETE')
    for (const c of [CP, CX, NC]) await rest(`company_members?company_id=eq.${c}`, 'DELETE')
    for (const u of [O, X, ADM, ...WK]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of [CP, CX, NC]) await rest(`companies?id=eq.${c}`, 'DELETE')
    console.log(`\n${fails ? `FAIL ${fails}` : 'ALL PASS'}`)
    process.exit(fails ? 1 : 0)
  }
})()
