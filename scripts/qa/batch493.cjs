// 묶음 493 (정기 개선 2026-12-05 23:36 KST)
// 기능·디자인 · 관리자 근무자 상세 '근무 이력': 행사가 두 달 이상에 걸치면 시작한 달별로 묶고 접기 (지난 공고·대금 지급과 같은 모양):
//   최근 달부터 · 머리글 '2026년 12월'(+ '이번 달') + '행사 n개 · n일 · 실지급 n원 · 지급 전 n원(주황)'
//   처음엔 가장 최근 달 · 지급 전이 남은 달 · 오늘 근무 중인 달만 펼침 · 펴면 화살표 0.2초·줄 0.2초 내려옴 (움직임 줄이기면 바로)
//   달 합계 = 그 달 줄들의 실지급 합 · 지급 전 합 = 위 '지급 전' 칩 · 한 달뿐이면 예전 그대로 (달 묶음 없음) · 360px 옆으로 안 밀림
// 자료 분리 점검 19 (근무 이력 달 묶음): 둘째 회사 관리자 M 화면엔 그 회사 행사만 (한 달뿐 → 달 묶음 없음) · 우리 달 합계에 M 회사 행사가 안 섞임
//   M이 우리 행사 정산 탭 주소로 와도 안 보임 · M이 우리 근무 기록 지급 완료를 위조해 보내도 막힘
//   대조: 우리 대표 A가 지급 완료를 누르면 그 달의 '지급 전'이 사라지고 달이 접힘
// node scripts/qa/batch493.cjs <default 앱> <default 가짜> <shots>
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
const C2 = '99999999-0000-4000-8000-0000004930c2', M = 'aaaaaaaa-0000-4000-8000-0000004930a2'
const id = (p, n) => `${p}-0000-4000-8000-${(0x4930000 + n).toString(16).padStart(12, '0')}`
const [JA, JB, JC, JM] = [1, 2, 3, 9].map((n) => id('cccccccc', n))
const [TA, TB, TC, TM] = [1, 2, 3, 9].map((n) => id('eeeeeeee', n))
const [PA, PB, PC, PM] = [1, 2, 3, 9].map((n) => id('11111111', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
// n달 전 그 달의 d일 (YYYY-MM-DD)
const monthsAgo = (n, d) => { const t = new Date(Date.now() + 9 * 3600e3); const x = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - n, d)); return x.toISOString().slice(0, 10) }
const label = (ym) => `${Number(ym.slice(0, 4))}년 ${Number(ym.slice(5, 7))}월`
const won = (n) => `${n.toLocaleString('ko-KR')}원`
const num = (s) => Number((s ?? '').replace(/[^0-9]/g, '') || 0)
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
  const today = kday(0)
  const dMid1 = monthsAgo(1, 10), dMid2 = monthsAgo(1, 12), dOld = monthsAgo(2, 10)
  const ymNow = today.slice(0, 7), ymMid = dMid1.slice(0, 7), ymOld = dOld.slice(0, 7)
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째493', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4931', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표493', phone: '01049300003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const mkJob = (jid, company, title, date) =>
    rest('jobs', 'POST', { ...jb, id: jid, company_id: company, company: { company_name: company === C2 ? '둘째493' : '주식회사 테스트' }, title, status: 'closed', start_date: date, end_date: date, pay_day: null, applications: [], attendance: [], created_at: at })
  // 우리 회사: 지난달 2개(다 지급) · 두 달 전 1개(지급 전) / 둘째 회사: 지난달 1개 (우리 화면엔 안 보여야 함)
  await mkJob(JA, C1, '지난달 행사A493', dMid1)
  await mkJob(JB, C1, '지난달 행사B493', dMid2)
  await mkJob(JC, C1, '두달전 행사C493', dOld)
  await mkJob(JM, C2, '둘째회사 행사493', dMid1)
  const jobOf = async (jid) => (await rest(`jobs?id=eq.${jid}`))[0]
  for (const [jid, aid, tid, date, paid] of [[JA, PA, TA, dMid1, true], [JB, PB, TB, dMid2, true], [JC, PC, TC, dOld, false], [JM, PM, TM, dMid1, false]]) {
    const full = await jobOf(jid)
    await rest('applications', 'POST', { id: aid, job_id: jid, user_id: W, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full })
    await rest('attendance', 'POST', { id: tid, job_id: jid, job: full, user_id: W, work_date: date, clock_in: `${date}T09:00:00+09:00`, clock_out: `${date}T18:00:00+09:00`, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, paid, paid_at: paid ? `${date}T20:00:00+09:00` : null, confirmed: true, created_at: at })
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
  const months = (p) =>
    p.$$eval('[data-work-month]', (els) =>
      els.map((e) => ({
        ym: e.getAttribute('data-work-month'),
        open: e.open,
        head: e.querySelector('h3')?.textContent.replace(/\s+/g, ' ').trim(),
        sum: e.querySelector('[data-work-month-sum]')?.textContent.replace(/\s+/g, ' ').trim(),
        titles: [...e.querySelectorAll('li a[href^="/admin/jobs/"]')].map((a) => a.textContent.trim()),
        nets: [...e.querySelectorAll('li [data-net]')].map((x) => x.textContent.replace(/[^0-9]/g, '')).map(Number),
      })),
    )
  const url = `${D}/admin/workers/${W}`
  try {
    // ── 1. 우리 대표 A: 세 달로 묶임 ──
    const a = await mk(A)
    await a.goto(url, { waitUntil: 'networkidle' })
    ok('근무 이력 묶음은 하나 (data-work-history · 예전 테스트 그대로 찾을 수 있게)', (await a.locator('[data-work-history]').count()) === 1 && (await a.locator('[data-work-months]').count()) === 1)
    let ms = await months(a)
    ok('달 순서: 이번 달 → 지난달 → 두 달 전', ms.map((m) => m.ym).join() === [ymNow, ymMid, ymOld].join(), ms.map((m) => m.ym).join())
    ok("달 머리글 '2026년 12월'처럼 · '이번 달'은 이번 달에만", ms[0]?.head === `${label(ymNow)}이번 달` && ms[1]?.head === label(ymMid) && ms[2]?.head === label(ymOld), ms.map((m) => m.head).join(' | '))
    ok('달마다 그 달 행사만 (둘째 회사 행사 없음)', ms[1]?.titles.sort().join() === ['지난달 행사A493', '지난달 행사B493'].join() && ms[2]?.titles.join() === '두달전 행사C493' && !ms.some((m) => m.titles.includes('둘째회사 행사493')), JSON.stringify(ms.map((m) => m.titles)))
    const midNet = (ms[1]?.nets ?? []).reduce((n, x) => n + x, 0), oldNet = (ms[2]?.nets ?? []).reduce((n, x) => n + x, 0)
    ok('지난달 합계 = 두 줄 실지급 합 · 지급 전 없음', midNet > 0 && ms[1]?.sum === `행사 2개 · 2일 · 실지급 ${won(midNet)}`, ms[1]?.sum)
    ok("두 달 전: '행사 1개 · 1일 · 실지급 · 지급 전'(같은 금액)", oldNet > 0 && ms[2]?.sum === `행사 1개 · 1일 · 실지급 ${won(oldNet)} · 지급 전 ${won(oldNet)}`, ms[2]?.sum)
    ok('이번 달(오늘 근무 중): 근무 중 줄이 펼친 달 안에 그대로', ms[0]?.open && (await a.locator(`[data-work-month="${ymNow}"] [data-live], [data-work-month="${ymNow}"] [data-live-over]`).count()) === 1)
    ok('처음엔 이번 달·지급 전 남은 달만 펼침 (다 지급한 지난달은 접힘)', ms[0]?.open && !ms[1]?.open && ms[2]?.open, JSON.stringify(ms.map((m) => m.open)))
    ok('접힌 달의 줄은 안 보임 · 펼친 달은 보임', !(await a.locator('[data-work-history] li', { hasText: '지난달 행사A493' }).isVisible()) && (await a.locator('[data-work-history] li', { hasText: '두달전 행사C493' }).isVisible()))
    const chip = one(await a.locator('[data-unpaid-chip]').textContent().catch(() => ''))
    ok("위 '지급 전' 칩 금액 = 달의 '지급 전' 합 (같은 기준)", num(chip) === oldNet, chip)
    const unp = await a.evaluate(() => {
      const s = document.querySelector('[data-work-month-unpaid]')
      return s ? { cls: s.className, color: getComputedStyle(s).color, parent: getComputedStyle(s.parentElement).color } : null
    })
    ok("'지급 전 n원'은 주황 글자", !!unp && unp.cls.includes('text-amber-700') && unp.color !== unp.parent, JSON.stringify(unp))
    ok('360px 옆으로 안 밀림 (화면 · 근무 이력 안)', (await noSide(a)) && (await a.locator('[data-work-history]').evaluate((el) => el.scrollWidth <= el.clientWidth + 1)))
    const lines = await a.$$eval('[data-work-month-sum] > span', (els) => els.map((e) => new Set([...e.getClientRects()].map((r) => Math.round(r.top))).size))
    ok('요약 덩어리는 한 줄씩 (끊기지 않음)', lines.length > 0 && lines.every((n) => n === 1), JSON.stringify(lines))
    if (SHOTS) {
      const s = await mk(A, { deviceScaleFactor: 2 })
      await s.goto(url, { waitUntil: 'networkidle' })
      await s.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      await s.locator('#work-history').screenshot({ path: `${SHOTS}/493-work-months.png` }).catch(() => {})
      await s.locator(`[data-work-month="${ymMid}"] > summary`).click()
      await s.waitForTimeout(500)
      await s.locator(`[data-work-month="${ymMid}"]`).screenshot({ path: `${SHOTS}/493-month-open.png`, animations: 'disabled' }).catch(() => {})
      await s.context().close()
    }

    // ── 2. 접힌 달 펴기·접기 (0.2초) ──
    await a.locator(`[data-work-month="${ymMid}"] > summary`).click()
    await a.waitForTimeout(80)
    const anim = await a.evaluate((ym) => {
      const d = document.querySelector(`[data-work-month="${ym}"]`)
      const list = d.querySelector('[data-work-month-list]'), svg = d.querySelector('summary svg')
      const cs = getComputedStyle(list), ss = getComputedStyle(svg)
      return { open: d.open, name: cs.animationName, dur: cs.animationDuration, tr: ss.transitionProperty, trd: ss.transitionDuration }
    }, ymMid)
    ok('누르면 펼쳐짐 · 줄이 0.2초 내려옴', anim.open && anim.name.includes('slide-down') && anim.dur === '0.2s', JSON.stringify(anim))
    ok('화살표는 0.2초 돌아감', anim.tr.includes('transform') && anim.trd === '0.2s', JSON.stringify(anim))
    await a.waitForTimeout(300)
    ok('펼친 달의 줄은 예전 모양 그대로 (지급완료 · 명세서)', (await a.locator(`[data-work-month="${ymMid}"] [data-pay-state="paid"]`).count()) === 2 && (await a.locator(`[data-work-month="${ymMid}"] a[href^="/print/payslip/"]`).count()) === 2)
    await a.locator(`[data-work-month="${ymMid}"] > summary`).click()
    await a.waitForTimeout(300)
    ok('다시 누르면 접힘', !(await a.evaluate((ym) => document.querySelector(`[data-work-month="${ym}"]`).open, ymMid)))

    // ── 3. 움직임 줄이기 · 넓은 화면 ──
    const r = await mk(A, { reducedMotion: 'reduce' })
    await r.goto(url, { waitUntil: 'networkidle' })
    await r.locator(`[data-work-month="${ymMid}"] > summary`).click()
    const rd = await r.evaluate((ym) => getComputedStyle(document.querySelector(`[data-work-month="${ym}"] [data-work-month-list]`)).animationDuration, ymMid)
    ok('움직임 줄이기면 내려오는 움직임 없음', parseFloat(rd) <= 0.01, rd)
    await r.context().close()
    const w = await mk(A, { viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false })
    await w.goto(url, { waitUntil: 'networkidle' })
    ok('넓은 화면도 같은 달 묶음 (3달)', (await w.locator('[data-work-month]').count()) === 3)
    await w.context().close()

    // ── 4. 자료 분리 점검 19 ──
    const m = await mk(M)
    await m.goto(url, { waitUntil: 'networkidle' })
    const mt = one(await m.locator('[data-work-history]').textContent().catch(() => ''))
    ok('둘째 회사 대표 M: 자기 회사 행사 하나뿐 → 달 묶음 없음 (예전 목록 그대로)', (await m.locator('[data-work-months]').count()) === 0 && mt.includes('둘째회사 행사493'), mt.slice(0, 80))
    ok('M 화면에 우리 행사 이름이 하나도 없음', !['지난달 행사A493', '지난달 행사B493', '두달전 행사C493'].some((t) => mt.includes(t)) && !(await m.locator('main').innerText()).includes('두달전 행사C493'))
    await m.goto(`${D}/admin/jobs/${JC}?tab=pay`, { waitUntil: 'networkidle' })
    ok('M이 우리 행사 정산 탭 주소로 와도 안 보임', !(await m.locator('body').innerText()).includes('두달전 행사C493'))
    await m.goto(url, { waitUntil: 'networkidle' })
    const forged = await call(m, 'admin', 'setPaid', [JC, W, true])
    const [tc] = await rest(`attendance?id=eq.${TC}`)
    ok('M이 우리 근무 기록 지급 완료를 위조해 보내도 막힘', tc && tc.paid === false, `${forged.status} paid=${tc?.paid}`)
    await m.context().close()

    // ── 5. 대조: 우리 대표 A가 지급 완료 → 두 달 전 '지급 전'이 사라지고 접힘 ──
    await call(a, 'admin', 'setPaid', [JC, W, true])
    const [tc2] = await rest(`attendance?id=eq.${TC}`)
    await a.goto(url, { waitUntil: 'networkidle' })
    ms = await months(a)
    ok("대조: A가 지급 완료 → 두 달 전 '지급 전' 없음 · 접힘", tc2?.paid === true && ms[2]?.sum === `행사 1개 · 1일 · 실지급 ${won(oldNet)}` && !ms[2]?.open, `${tc2?.paid} ${ms[2]?.sum} ${ms[2]?.open}`)
    await a.context().close()
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of [TA, TB, TC, TM]) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of [PA, PB, PC, PM]) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of [JA, JB, JC, JM]) await rest(`jobs?id=eq.${x}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C2}&user_id=eq.${M}`, 'DELETE')
    await rest(`users?id=eq.${M}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    await rest(`audit_logs?actor_id=eq.${M}`, 'DELETE')
    const audits = ((await rest('audit_logs')) ?? []).filter((l) => JSON.stringify(l).includes(JC) || JSON.stringify(l).includes(TC))
    for (const l of audits) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE')
    const left = [
      ...((await rest(`attendance?id=in.(${[TA, TB, TC, TM].join(',')})`)) ?? []),
      ...((await rest(`applications?id=in.(${[PA, PB, PC, PM].join(',')})`)) ?? []),
      ...((await rest(`jobs?id=in.(${[JA, JB, JC, JM].join(',')})`)) ?? []),
      ...((await rest(`users?id=eq.${M}`)) ?? []),
      ...((await rest(`companies?id=eq.${C2}`)) ?? []),
    ]
    ok('정리: 만든 자료가 남지 않음', left.length === 0, String(left.length))
  }
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED')
  process.exit(fails ? 1 : 0)
})()
