// 묶음 620 (사용자 요청 2026-12-22 "버튼위주로 하고 누르면 나오는 식으로해서 심플하게 … 상황별로 버튼을 잘 정리해줘") — 2단계 1번
// 대시보드 '확인할 일'을 상황 버튼 4개로 묶음 (출근 전 · 근무 중 · 끝난 뒤·정산 · 문의·서류)
//   - 줄마다 알맞은 상황에: 미출근 → 근무 중 · 집결 장소 없음 → 출근 전 · 급여 지급 전 → 끝난 뒤·정산 · 서명 안 함 → 문의·서류
//   - 버튼 숫자를 다 더하면 머리 합계와 같음 · 버튼 색 = 그 상황에서 가장 급한 줄 · 버튼 아래 줄에 가장 급한 줄 한 줄 (+ 외 n)
//   - 처음엔 가장 급한 상황 하나만 펼침 (빨강 > 주황 > 그 밖 · 같으면 근무 중 → 출근 전 → 끝난 뒤 → 문의)
//   - 누르면 그 상황 줄만 버튼 아래에 · 한 번에 하나 · 다시 누르면 닫힘 · 줄 링크는 예전 그대로
//   - 할 일 없는 상황은 흐린 '✓ 할 일 없음' 칸 (누를 수 없음)
//   - 360px: 2×2 같은 너비 · 옆 밀림 없음 · 펼친 줄은 버튼 아래부터 / 넓은 화면: 한 줄 4칸
//   - 움직임 줄이기면 눌림·색 바뀜 움직임 없음
// 회사별 자료 분리 점검 50: 다른 회사 대표 · 회원이 아닌 회사 쿠키를 꾸민 경우 · 같은 관리자가 다른 회사를 보는 중
//   → 우리 회사 줄·제목이 상황 버튼에도 펼친 줄에도 안 보임 (대조: 그 회사 대표에게는 자기 줄이 '출근 전'에)
// node scripts/qa/batch620.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const BASE_DOC = 'dddddddd-0000-4000-8000-000000000004'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6200000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P4] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['안옴620', '내일옴620', '지난일620', '남의620'][i]]))
const [JT, JF, JP, JX] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
const TITLE = { [JT]: '오늘 행사620', [JF]: '내일 행사620', [JP]: '지난 행사620', [JX]: '남의 내일620' }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const SITS = ['before', 'now', 'after', 'desk']
const RANK = { rose: 3, amber: 2, calm: 1 }

;(async () => {
  // 오늘 행사가 '시작함 · 아직 안 끝남'이게 (00:05~23:55 행사)
  for (;;) { const m = kmin(); if (m >= 15 && m <= 1415) break; await wait(20e3) }
  const T0 = kday(0), T1 = kday(1), TP = kday(-2)
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [d1] = await rest(`signed_docs?id=eq.${BASE_DOC}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], jobs = [], docs = [], atts = []

  // ── 준비: 보통 관리자 N (C1·C2) · 다른 회사 대표 O (C3만) ──
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째620', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사620', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자620', phone: '01062000001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표620', phone: '01062000002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of PS.entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `010620001${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const coName = { [C1]: c1.company_name, [C3]: '남의회사620' }
  const coOf = { [JT]: C1, [JF]: C1, [JP]: C1, [JX]: C3 }
  const mkJob = async (jid, o) => {
    await rest('jobs', 'POST', {
      ...jb, id: jid, company_id: coOf[jid], company: { company_name: coName[coOf[jid]] }, title: TITLE[jid], created_by: coOf[jid] === C3 ? O : N,
      status: 'open', start_time: '00:05:00', end_time: '23:55:00', pay_type: 'hourly', hourly_wage: 10320, headcount: 8, hidden_fields: [], required_docs: [],
      attendance: [], created_at: at, meeting_point: '정문 앞', lat: null, lng: null, gps_required: false, applications: [{ status: 'approved' }], ...o,
    })
    jobs.push(jid)
  }
  // 오늘 행사: 확정 1 · 출근 안 함 → 미출근 (근무 중 · 빨강)
  await mkJob(JT, { start_date: T0, end_date: T0 })
  // 내일 행사: 확정 1 · 집결 없음 (출근 전 · 주황) · 서명 안 함 (문의·서류)
  await mkJob(JF, { start_date: T1, end_date: T1, meeting_point: null })
  // 지난 행사 (이틀 전 · 끝남): 근무 끝 · 지급 전 → 급여 지급 전 (끝난 뒤·정산)
  await mkJob(JP, { start_date: TP, end_date: TP, status: 'closed' })
  // 남의 회사 (C3) 내일 행사: 확정 1 · 집결 없음 → 그 회사 대표에게만 '출근 전'
  await mkJob(JX, { start_date: T1, end_date: T1, meeting_point: null })
  const fullJob = {}
  for (const j of jobs) fullJob[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0
  for (const [uid, job] of [[P1, JT], [P2, JF], [P3, JP], [P4, JX]]) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: coOf[job], job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: fullJob[job] })
    apps.push(aid)
  }
  {
    const tid = id('dddddddd', 1)
    await rest('attendance', 'POST', {
      id: tid, company_id: C1, job_id: JP, user_id: P3, work_date: TP, clock_in: kst(TP, '09:00'), clock_out: kst(TP, '18:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: fullJob[JP],
    })
    atts.push(tid)
  }
  {
    const did = id('ffffffff', 1)
    await rest('signed_docs', 'POST', { ...d1, id: did, job_id: JF, user_id: P2, company_id: C1, status: 'pending', signed_at: null, created_at: at })
    docs.push(did)
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, width, { company, reduce } = {}) => {
    const ctx = await b.newContext({ ...(width === 360 ? devices['Galaxy S9+'] : {}), viewport: { width, height: width === 360 ? 740 : 900 }, locale: 'ko-KR', ...(reduce ? { reducedMotion: 'reduce' } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e)))
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(500)
    return { ctx, p }
  }
  const groupOf = (p, key) => p.locator(`[data-todo="${key}"]`).first().evaluate((el) => el.closest('[data-todo-sit]')?.getAttribute('data-todo-sit') ?? null).catch(() => null)
  const sitsInfo = (p) =>
    p.evaluate(() =>
      [...document.querySelectorAll('[data-todo-sits] > [data-todo-sit], [data-todo-sits] > [data-todo-sit-empty]')].map((e) => ({
        key: e.getAttribute('data-todo-sit') ?? e.getAttribute('data-todo-sit-empty'),
        empty: e.hasAttribute('data-todo-sit-empty'),
        n: Number(e.getAttribute('data-todo-sit-n') ?? 0),
        open: e.tagName === 'DETAILS' ? e.open : false,
        tone: e.querySelector('summary')?.getAttribute('data-todo-sit-tone') ?? null,
        rows: [...e.querySelectorAll('[data-todo]')].map((r) => r.getAttribute('data-todo')),
      })),
    )
  const tileBox = (p, k) => p.locator(`[data-todo-sit-btn="${k}"], [data-todo-sit-empty="${k}"]`).first().boundingBox()

  try {
  // ── 1. 보통 관리자 N · C1 · 360px ──
  {
    const { ctx, p } = await mk(N, 360, { company: C1 })
    const info = await sitsInfo(p)
    ok('상황 칸 4개 · 차례 출근 전 → 근무 중 → 끝난 뒤 → 문의·서류', info.map((s) => s.key).join() === SITS.join(), info.map((s) => s.key).join())
    ok('미출근 줄 → 근무 중', (await groupOf(p, `absent-${JT}`)) === 'now', String(await groupOf(p, `absent-${JT}`)))
    ok('집결 장소 없음 (내일) → 출근 전', (await groupOf(p, `meeting-${JF}`)) === 'before', String(await groupOf(p, `meeting-${JF}`)))
    ok('급여 지급 전 → 끝난 뒤 · 정산', (await groupOf(p, `unpaid-${JP}`)) === 'after', String(await groupOf(p, `unpaid-${JP}`)))
    ok('내일 서명 안 함 → 문의 · 서류', (await groupOf(p, `unsigned-${JF}`)) === 'desk', String(await groupOf(p, `unsigned-${JF}`)))
    const allRows = await p.locator('[data-todo]').count()
    ok('모든 줄이 어느 한 상황 안에 (빠진 줄 없음)', allRows === info.reduce((t, s) => t + s.rows.length, 0) && allRows > 0, `${allRows}`)
    const total = Number((await p.locator('[data-todo-total]').textContent()).trim())
    const sum = info.reduce((t, s) => t + s.n, 0)
    ok('상황 버튼 숫자 합 = 머리 합계', sum === total, `${sum} / ${total}`)
    for (const s of info.filter((x) => !x.empty)) {
      const shown = Number((await p.locator(`[data-todo-sit-btn="${s.key}"] [data-todo-sit-count]`).textContent()).trim())
      ok(`${s.key} 버튼 숫자 = 그 상황 합`, shown === s.n, `${shown}/${s.n}`)
    }
    ok('근무 중 버튼 빨강 (미출근)', info.find((s) => s.key === 'now')?.tone === 'rose')
    ok('출근 전 버튼 주황 이상 (내일 집결 없음)', ['amber', 'rose'].includes(info.find((s) => s.key === 'before')?.tone))
    const first = ['now', 'before', 'after', 'desk']
    const expect = info.filter((s) => !s.empty).sort((a, b) => RANK[b.tone] - RANK[a.tone] || first.indexOf(a.key) - first.indexOf(b.key))[0]?.key
    const opened = info.filter((s) => s.open).map((s) => s.key)
    ok('처음엔 가장 급한 상황 하나만 펼침', opened.length === 1 && opened[0] === expect && (await p.locator('[data-todo-sits]').getAttribute('data-todo-sits')) === expect, `${opened} / ${expect}`)
    const topNow = (await p.locator('[data-todo-sit-btn="now"] [data-todo-sit-top]').innerText()).replace(/\s+/g, ' ')
    const nowRows = info.find((s) => s.key === 'now').rows.length
    ok('근무 중 버튼 아래 줄 = 빨강 줄 글 (+ 외 n)', /미출근|종료 안 누름/.test(topNow) && (nowRows > 1 ? topNow.includes(`외 ${nowRows - 1}`) : !/외 \d/.test(topNow)), topNow)
    ok('펼친 상황 줄은 보이고 · 닫힌 상황 줄은 안 보임', (await p.locator(`[data-todo="absent-${JT}"]`).isVisible()) && !(await p.locator(`[data-todo="meeting-${JF}"]`).isVisible()))
    // 2×2 배치 · 같은 너비 · 겹침 없음
    const bx = {}
    for (const k of SITS) bx[k] = await tileBox(p, k)
    const vw = 360
    ok('360px: 2×2 (윗줄 출근 전·근무 중 · 아랫줄 끝난 뒤·문의)', Math.abs(bx.before.y - bx.now.y) < 1 && Math.abs(bx.after.y - bx.desk.y) < 1 && bx.after.y >= bx.before.y + bx.before.height + 4 && bx.now.x > bx.before.x + bx.before.width)
    ok('360px: 네 칸 같은 너비 · 화면 안', SITS.every((k) => Math.abs(bx[k].width - bx.before.width) < 1 && bx[k].x >= 0 && bx[k].x + bx[k].width <= vw), JSON.stringify(SITS.map((k) => Math.round(bx[k].width))))
    ok('360px 옆 밀림 없음', await noSide(p))
    const panelTop = (await p.locator(`[data-todo-panel="${expect}"]`).boundingBox()).y
    ok('펼친 줄은 버튼 아래부터 (가리지 않음)', panelTop >= bx.after.y + bx.after.height, `${Math.round(panelTop)} / ${Math.round(bx.after.y + bx.after.height)}`)
    const clip = await p.evaluate(() => [...document.querySelectorAll('[data-todo-sit-btn] span.truncate, [data-todo-sit-empty] span.truncate')].filter((e) => e.getBoundingClientRect().right > e.closest('[data-todo-sit-btn],[data-todo-sit-empty]').getBoundingClientRect().right + 1).length)
    ok('버튼 글자가 칸 밖으로 안 나감', clip === 0, `${clip}`)
    if (SHOTS) await p.locator('section:has([data-todo-sits])').screenshot({ path: `${SHOTS}/620-n-360.png` })
    // 누르면 그 상황만 · 다시 누르면 닫힘
    await p.click('[data-todo-sit-btn="before"]')
    await p.waitForTimeout(400)
    let o2 = (await sitsInfo(p)).filter((s) => s.open).map((s) => s.key)
    ok('출근 전 누르면 출근 전만 펼침 (근무 중 닫힘)', o2.join() === 'before', o2.join())
    ok('펼친 줄 보임 · 링크 그대로 (집결 칸으로)', (await p.locator(`[data-todo="meeting-${JF}"]`).isVisible()) && (await p.locator(`[data-todo="meeting-${JF}"] a, a[data-todo="meeting-${JF}"]`).first().getAttribute('href'))?.endsWith(`/admin/jobs/${JF}/edit#meeting_point`))
    ok('근무 중 줄은 숨음', !(await p.locator(`[data-todo="absent-${JT}"]`).isVisible()))
    const btnBg = await p.locator('[data-todo-sit-btn="before"]').evaluate((e) => getComputedStyle(e).backgroundColor)
    ok('펼친 버튼은 색으로 채움 (흰 바탕 아님)', btnBg !== 'rgb(255, 255, 255)', btnBg)
    await p.click('[data-todo-sit-btn="before"]')
    await p.waitForTimeout(400)
    o2 = (await sitsInfo(p)).filter((s) => s.open).map((s) => s.key)
    ok('다시 누르면 닫힘 (다 닫힐 수 있음)', o2.length === 0, o2.join())
    await p.click('[data-todo-sit-btn="after"]')
    await p.waitForTimeout(400)
    ok('끝난 뒤 누르면 급여 지급 전 줄 보임', await p.locator(`[data-todo="unpaid-${JP}"]`).isVisible())
    if (SHOTS) await p.locator('section:has([data-todo-sits])').screenshot({ path: `${SHOTS}/620-n-360-after.png` })
    // N 화면에 남의 회사 줄 없음
    ok('N(C1) 화면에 남의 회사 줄·제목 없음', (await p.locator(`[data-todo="meeting-${JX}"]`).count()) === 0 && !(await p.locator('section:has([data-todo-sits])').innerText()).includes('남의 내일620'))
    await ctx.close()
  }

  // ── 2. 넓은 화면: 한 줄 4칸 ──
  {
    const { ctx, p } = await mk(N, 1280, { company: C1 })
    const bx = {}
    for (const k of SITS) bx[k] = await tileBox(p, k)
    ok('넓은 화면: 네 칸 한 줄 · 왼쪽부터 차례', SITS.every((k) => Math.abs(bx[k].y - bx.before.y) < 1) && bx.before.x < bx.now.x && bx.now.x < bx.after.x && bx.after.x < bx.desk.x)
    ok('넓은 화면: 같은 너비 · 사이 겹침 없음', SITS.every((k) => Math.abs(bx[k].width - bx.before.width) < 1) && bx.now.x >= bx.before.x + bx.before.width && bx.desk.x >= bx.after.x + bx.after.width)
    const exp = await p.locator('[data-todo-sits]').getAttribute('data-todo-sits')
    const panelTop = (await p.locator(`[data-todo-panel="${exp}"]`).boundingBox()).y
    ok('넓은 화면: 펼친 줄은 버튼 아래', panelTop >= bx.before.y + bx.before.height)
    ok('넓은 화면 옆 밀림 없음', await noSide(p))
    if (SHOTS) await p.locator('section:has([data-todo-sits])').screenshot({ path: `${SHOTS}/620-n-1280.png` })
    await ctx.close()
  }

  // ── 3. 움직임 줄이기 ──
  {
    const { ctx, p } = await mk(N, 360, { company: C1, reduce: true })
    const st = await p.locator('[data-todo-sit-btn="now"]').evaluate((e) => {
      const s = getComputedStyle(e), c = getComputedStyle(e.querySelector('[data-todo-sit-count]'))
      return { td: s.transitionDuration, an: c.animationName }
    })
    const short = st.td.split(',').every((x) => parseFloat(x) <= 0.001)
    ok('움직임 줄이기: 버튼 색 바뀜 움직임 없음 · 숫자 톡 없음', short && st.an === 'none', JSON.stringify(st))
    await p.click('[data-todo-sit-btn="before"]')
    await p.waitForTimeout(150)
    ok('움직임 줄이기에도 누르면 바로 펼침', await p.locator(`[data-todo="meeting-${JF}"]`).isVisible())
    await ctx.close()
  }

  // ── 4. 남의 회사 대표 O (C3): 자기 줄만 · 할 일 없는 상황은 흐린 칸 (대조) ──
  {
    const { ctx, p } = await mk(O, 360, { company: C3 })
    const info = await sitsInfo(p)
    ok('O: 자기 회사 집결 없음 줄 → 출근 전', (await groupOf(p, `meeting-${JX}`)) === 'before', String(await groupOf(p, `meeting-${JX}`)))
    ok('O: 처음 펼친 상황 = 출근 전 (근무 중 일 없음)', (await p.locator('[data-todo-sits]').getAttribute('data-todo-sits')) === 'before')
    const empties = info.filter((s) => s.empty)
    ok('O: 할 일 없는 상황은 흐린 칸 · 버튼 아님', empties.length >= 1 && (await p.locator('[data-todo-sit-empty] summary').count()) === 0, empties.map((s) => s.key).join())
    ok('O: 흐린 칸 글 \'✓ 할 일 없음\'', (await p.locator('[data-todo-sit-empty]').first().innerText()).includes('할 일 없음'))
    const sec = await p.locator('section:has([data-todo-sits])').innerText()
    ok('점검 50: O 화면에 우리(C1) 줄·제목 없음', [JT, JF, JP].every((j) => !sec.includes(TITLE[j])) && (await p.locator(`[data-todo$="${JT}"], [data-todo$="${JF}"], [data-todo$="${JP}"]`).count()) === 0)
    ok('O 360px 옆 밀림 없음', await noSide(p))
    if (SHOTS) await p.locator('section:has([data-todo-sits])').screenshot({ path: `${SHOTS}/620-o-360.png` })
    await ctx.close()
  }
  // 꾸민 쿠키: O가 hw_company=C1 → 여전히 C1 줄 없음
  {
    const { ctx, p } = await mk(O, 360, { company: C1 })
    const html = await p.content()
    ok('점검 50: 회원 아닌 회사 쿠키를 꾸며도 C1 줄·제목 없음', [JT, JF, JP].every((j) => !html.includes(TITLE[j]) && !html.includes(`data-todo="absent-${j}"`)) && (await p.locator(`[data-todo$="${JT}"], [data-todo$="${JF}"], [data-todo$="${JP}"]`).count()) === 0)
    await ctx.close()
  }
  // N이 C2를 보는 중 → C1 줄 없음
  {
    const { ctx, p } = await mk(N, 360, { company: C2 })
    const html = await p.content()
    ok('점검 50: 같은 관리자가 C2를 보는 중엔 C1 줄·제목 없음', [JT, JF, JP].every((j) => !html.includes(TITLE[j])) && (await p.locator(`[data-todo$="${JT}"], [data-todo$="${JF}"], [data-todo$="${JP}"]`).count()) === 0)
    await ctx.close()
  }

  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 2).join(' | '))
    await b.close()
    // ── 정리 ──
    for (const jid of jobs) for (const y of ((await rest(`attendance?job_id=eq.${jid}`)) ?? [])) await rest(`attendance?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of atts) await rest(`attendance?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of apps) await rest(`applications?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of docs) await rest(`signed_docs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const u of [...PS, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const y of [C2, C3]) { await rest(`audit_logs?company_id=eq.${y}`, 'DELETE').catch(() => {}); await rest(`companies?id=eq.${y}`, 'DELETE').catch(() => {}) }
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch620: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
