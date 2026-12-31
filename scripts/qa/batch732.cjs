// ✏️ 정기 개선 2027-01-01 03:35 새 파일
// (1) 내 근무 레벨 카드: '⏱ 다음 근무 제시간에 출근하면 76점 +3' 한 줄 + 막대에 연한 칸 (100점이면 없음)
// (2) 점 3개(근무 n/3)를 본 뒤 점수가 처음 생기면 '🎉 근무 3번을 채워서 성실 점수가 생겼어요' 한 번 (다시 열면 없음)
// (3) 움직임 줄이기 · 360px 한 줄 · 오류 없음
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래는 batch715와 같은 로그인 도우미 (12~25줄)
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
// (rest · noSide · sp · W · C1 · J 는 위 도우미 줄에 이미 있음)
const id = (p, n) => `${p}-0000-4000-8000-${(0x7320000 + n).toString(16).padStart(12, '0')}`
const [U1, U2, U3] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const [JA] = [1].map((n) => id('cccccccc', n))
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { job: _wj, user: _wu, ...wa } = (await rest(`applications?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { job: _tj, user: _tu, ...wAtt } = (await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { applications: _a, attendance: _t, company: _c, ...jobBase } = j0
  const clean = async () => {
    for (const u of [U1, U2, U3]) { await rest(`attendance?user_id=eq.${u}`, 'DELETE'); await rest(`applications?user_id=eq.${u}`, 'DELETE') }
    await rest(`jobs?id=eq.${JA}`, 'DELETE')
    for (const u of [U1, U2, U3]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  const jobRow = { ...jobBase, id: JA, company_id: C1, company: { company_name: c1.company_name }, title: '지난732 행사', start_date: kday(-6), end_date: kday(-1), start_time: '09:00:00', end_time: '18:00:00', day_times: null, status: 'closed' }
  await rest('jobs', 'POST', jobRow)
  for (const [u, n] of [[U1, '정시732'], [U2, '만점732'], [U3, '새내기732']]) {
    await rest('users', 'POST', { ...uw, id: u, name: n, phone: null, nickname: null, emergency_phone: null, photo_at: new Date().toISOString(), careers: [], created_at: at })
  }
  let an = 0
  const app = (u, dates = null) => rest('applications', 'POST', { ...wa, id: id('11111111', ++an), user_id: u, job_id: JA, company_id: C1, status: 'approved', available_dates: dates, held_at: null, decided_at: at, job: jobRow })
  await app(U1)
  await app(U2)
  await app(U3, [kday(-1)]) // 근무 가능일은 −1일만 (다른 날은 노쇼로 안 셈)
  let tn = 0
  const att = (u, n, late = false) =>
    rest('attendance', 'POST', { ...wAtt, id: id('eeeeeeee', ++tn), user_id: u, job_id: JA, company_id: C1, work_date: kday(n), clock_in: new Date(`${kday(n)}T${late ? '10' : '09'}:00:00+09:00`).toISOString(), clock_out: new Date(`${kday(n)}T18:00:00+09:00`).toISOString(), paid: false, note: null, adj_in: null, adj_out: null, job: jobRow })
  // 정시732: 6일 중 5일 출근(−2일 노쇼 · 만점732가 그날 출근해서 '출퇴근 받은 날') · 지각 1번 → 60×5/6 + 40×4/5 = 82점 · 다음 정시면 60×6/7 + 40×5/6 = 84.8 → 85점 (+3)
  for (const n of [-6, -5, -4, -1]) await att(U1, n)
  await att(U1, -3, true)
  for (const n of [-6, -5, -4, -3, -2, -1]) await att(U2, n)
  // 새내기732: 처음엔 1일 (점수 없음 · 점 1/3)
  await att(U3, -1)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { rm = false, store } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: rm ? 'reduce' : 'no-preference', storageState: store })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const row = async (p) => {
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const r = p.locator('[data-work-score]').first()
    await r.waitFor({ timeout: 15000 })
    await r.scrollIntoViewIfNeeded()
    await p.waitForTimeout(700)
    return r
  }
  const info = (r) => r.evaluate((e) => {
    const nx = e.querySelector('[data-work-score-next]'), gh = e.querySelector('[data-work-score-ghost]'), nw = e.querySelector('[data-work-score-new]')
    const fits = (x) => !x || x.scrollWidth <= x.clientWidth + 1
    const kids = nx ? [...nx.children].map((c) => ({ t: c.textContent, cut: c.scrollWidth > c.clientWidth + 1, top: Math.round(c.getBoundingClientRect().top) })) : []
    return {
      score: e.getAttribute('data-work-score'),
      next: nx ? nx.getAttribute('data-work-score-next') : null,
      nextText: nx ? nx.textContent.replace(/\s+/g, ' ').trim() : null,
      nextOne: kids.length === 3 && kids.every((k) => k.top === kids[0].top) && !kids.some((k, i) => i > 0 && k.cut),
      nextFirstCut: kids[0] ? kids[0].cut : null,
      ghost: gh ? { left: gh.style.left, width: gh.style.width, anim: getComputedStyle(gh).animationName, op: getComputedStyle(gh).opacity, v: gh.getAttribute('data-work-score-ghost') } : null,
      gainAnim: (() => { const g = e.querySelector('[data-work-score-gain]'); return g ? getComputedStyle(g).animationName : null })(),
      fresh: nw ? nw.textContent.trim() : null, freshFits: fits(nw), freshAnim: nw ? getComputedStyle(nw).animationName : null,
      tip: (e.querySelector('[data-work-score-tip]') || {}).textContent || null,
      detail: (e.querySelector('[data-work-score-detail]') || {}).textContent || null,
    }
  })

  // ── (1) 정시732: 82점 → 다음 정시면 85점 +3
  {
    const { ctx, p } = await mk(U1)
    const r = await row(p)
    const x = await info(r)
    ok('점수 82점 (그대로)', x.score === '82', x.score)
    ok("'⏱ 다음 근무 제시간에 출근하면 85점 +3'", x.nextText === '⏱ 다음 근무 제시간에 출근하면 85점 +3' && x.next === '85', x.nextText)
    ok('한 줄 · 숫자 안 잘림 (360px)', x.nextOne && x.nextFirstCut === false, JSON.stringify(x))
    ok('막대 연한 칸: 82% 자리에서 3% (85점까지)', !!x.ghost && x.ghost.left === '82%' && x.ghost.width === '3%' && x.ghost.v === '85', JSON.stringify(x.ghost))
    ok('연한 칸·+3은 톡 (grow·pop)', !!x.ghost && x.ghost.anim === 'grow' && x.gainAnim === 'pop', `${x.ghost && x.ghost.anim} ${x.gainAnim}`)
    ok('연한 칸은 흐리게 (opacity 0.35)', !!x.ghost && Math.abs(Number(x.ghost.op) - 0.35) < 0.01, x.ghost && x.ghost.op)
    ok('기존 설명·안내 줄 그대로', x.detail === '확정 6일 중 5일 출근 · 정시 4번' && (x.tip || '').includes('못 가요'), `${x.detail} / ${x.tip}`)
    ok('축하 줄 없음 (점수 전 점을 본 적 없음)', x.fresh === null)
    ok('옆으로 안 밀림', await noSide(p))
    if (SHOTS) await r.screenshot({ path: `${SHOTS}/next-85.png` })
    await ctx.close()
  }
  // ── 움직임 줄이기: 연한 칸·+3 바로 (애니메이션 없음)
  {
    const { ctx, p } = await mk(U1, { rm: true })
    const x = await info(await row(p))
    ok('움직임 줄이기: 연한 칸·+3 애니메이션 없음', !!x.ghost && x.ghost.anim === 'none' && x.gainAnim === 'none', `${x.ghost && x.ghost.anim} ${x.gainAnim}`)
    await ctx.close()
  }
  // ── 만점732: 100점 → 다음 줄·연한 칸 없음
  {
    const { ctx, p } = await mk(U2)
    const x = await info(await row(p))
    ok('100점: 다음 근무 줄·연한 칸 없음', x.score === '100' && x.next === null && x.ghost === null, JSON.stringify(x))
    await ctx.close()
  }
  // ── (2) 새내기732: 점 1/3을 본 뒤 → 근무 2번 더 → 첫 화면에서 축하 한 번 → 다시 열면 없음
  {
    const { ctx, p } = await mk(U3)
    const r0 = await row(p)
    ok('점수 전: 점 1/3', (await r0.getAttribute('data-work-score')) === 'none' && (await r0.locator('[data-score-dots]').getAttribute('data-score-dots')) === '1')
    ok('점수 전 기록은 숫자 하나만 (이 휴대폰)', (await p.evaluate(() => localStorage.getItem('work-score-wait'))) === '1')
    await att(U3, -3)
    await att(U3, -2)
    const r1 = await row(p)
    const x = await info(r1)
    ok('3번 채우면 점수 100점', x.score === '100', x.score)
    ok("'🎉 근무 3번을 채워서 성실 점수가 생겼어요' (한 줄 · 톡)", x.fresh === '🎉 근무 3번을 채워서 성실 점수가 생겼어요' && x.freshFits && x.freshAnim === 'pop', `${x.fresh} ${x.freshFits} ${x.freshAnim}`)
    ok('축하 뒤 기록 지움', (await p.evaluate(() => localStorage.getItem('work-score-wait'))) === null)
    if (SHOTS) await r1.screenshot({ path: `${SHOTS}/fresh.png` })
    const x2 = await info(await row(p))
    ok('다시 열면 축하 줄 없음', x2.fresh === null, x2.fresh)
    ok('옆으로 안 밀림', await noSide(p))
    await ctx.close()
  }
  // ── 점 본 적 없는 휴대폰(새 브라우저)으로 처음 열면 축하 없음
  {
    const { ctx, p } = await mk(U3)
    const x = await info(await row(p))
    ok('다른 휴대폰에서 처음 보면 축하 없음', x.score === '100' && x.fresh === null, x.fresh)
    await ctx.close()
  }
  ok('JS 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  await clean()
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
