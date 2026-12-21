// 묶음 616 (정기 개선 2026-12-21 20:35 KST)
// 기능 · 지난 근무 '⭐ 후기 남길 근무 n건' 줄 — 아직 후기를 안 남긴, 일을 마친 공고 (내 기록 · 지난 120일 · 최근 근무부터)
//   - 첫 공고: 회사 첫 글자 표시 + 부르는 이름 · 날짜 · 공고 이름 한 줄 · 누르면 그 공고 후기 쓰기로
//   - 이미 쓴 공고·오늘 첫날 근무 중·120일 넘은 공고·다른 사람 공고는 뺌 (오래된 공고의 '⭐ 후기 쓰기' 버튼은 그대로)
//   - 위에서 회사를 고르면 그 회사 공고만 · 0건이면 줄 없음 · 관리자 계정엔 없음
// 인터랙션 · 후기 화면 '외 n건 · 지난 근무에서 보기 ›' → /me/history#review-todo 로 내려와 테두리 한 번 (0.3초 · 움직임 줄이기면 없음) · 별 톡 0.25초
// 회사별 자료 분리 점검 47: 다른 근무자에겐 남의 공고·수 없음 · 남의 공고 후기 쓰기는 막힘 · 내 회사가 아닌 ?co= 는 무시
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch616.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6160000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3), CZ = id('99999999', 9)
const P1 = id('bbbbbbbb', 1), P2 = id('bbbbbbbb', 2)
const PS = [P1, P2]
const NAME = { [P1]: '후기줄616', [P2]: '다른616' }
const [JA, JB, JC, JD, JE, JG, JH, JO, JX] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => id('cccccccc', n))
const TITLE = { [JA]: '첫 행사616', [JB]: '어제 행사616', [JC]: '남의회사 행사616', [JD]: '이미 쓴 행사616', [JE]: '오늘 첫날616', [JG]: '나흘 전 행사616', [JH]: '닷새 전 행사616', [JO]: '오래된 행사616', [JX]: '다른 사람 행사616' }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const fmt = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}(${'일월화수목금토'[new Date(`${d}T12:00:00+09:00`).getUTCDay()]})`
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)

;(async () => {
  for (;;) { const m = kmin(); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const at = new Date(Date.now() - 6 * 864e5).toISOString()
  const DAY = { [JA]: kday(-2), [JB]: kday(-1), [JC]: kday(-3), [JD]: kday(-1), [JE]: kday(0), [JG]: kday(-4), [JH]: kday(-5), [JO]: kday(-130), [JX]: kday(-1) }
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], jobs = []

  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사616', verified: true, seal_image: null, join_code: null, created_at: at })
  for (const [n, uid] of PS.entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `010616001${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, bank_account_enc: null, careers: [], created_at: '2026-01-01T00:00:00Z' })
  const coName = { [C1]: c1.company_name, [C3]: '남의회사616' }
  const coOf = { [JA]: C1, [JB]: C1, [JC]: C3, [JD]: C1, [JE]: C1, [JG]: C1, [JH]: C1, [JO]: C1, [JX]: C1 }
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300 }
  for (const jid of Object.keys(TITLE)) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: coOf[jid], company: { company_name: coName[coOf[jid]] }, title: TITLE[jid], created_by: A, status: jid === JE ? 'open' : 'closed', start_date: DAY[jid], end_date: DAY[jid], start_time: '10:00:00', end_time: '18:00:00' })
    jobs.push(jid)
  }
  const fullJob = {}
  for (const j of jobs) fullJob[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0, tn = 0
  const pairs = [[P1, JA], [P1, JB], [P1, JC], [P1, JD], [P1, JE], [P1, JG], [P1, JH], [P1, JO], [P2, JX]]
  for (const [uid, job] of pairs) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: coOf[job], job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: fullJob[job], user: { id: uid, name: NAME[uid], phone: '0106160000', photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } })
    apps.push(aid)
    const d = DAY[job]
    const live = job === JE
    await rest('attendance', 'POST', {
      id: id('dddddddd', ++tn), company_id: coOf[job], job_id: job, user_id: uid, work_date: d, clock_in: live ? new Date(Date.now() - 60e3).toISOString() : kst(d, '10:00'), clock_out: live ? null : kst(d, '18:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid: true, paid_at: at, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: fullJob[job],
    })
  }
  // 이미 쓴 후기 (JD)
  await rest('company_reviews', 'POST', { company_id: C1, job_id: JD, author_id: P1, rating: 4, body: '이미 남긴 후기예요616', hidden_at: null, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const H = (q = '') => `${D}/me/history${q}`
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
  const todo = async (p) => {
    const el = p.locator('[data-review-todo]')
    if (!(await el.count())) return null
    return el.evaluate((e) => ({
      n: e.getAttribute('data-review-todo'),
      href: e.getAttribute('href'),
      head: (e.querySelector('b')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
      first: (e.querySelector('[data-review-todo-first]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
      co: e.querySelector('[data-company-label]')?.getAttribute('data-company-label') ?? null,
    })).catch(() => null)
  }

  try {
    // ── 1. 자료 분리 점검 47 ──
    const q = await mk(P2)
    await q.goto(H(), { waitUntil: 'networkidle' }).catch(() => {})
    const q1 = await todo(q)
    const qBody = one(await q.locator('body').innerText().catch(() => ''))
    ok("다른 근무자(P2): 자기 공고만 '후기 남길 근무 1건' · 첫 공고 JX · P1 공고 이름 없음", q1?.n === '1' && q1?.href === `/me/review/${JX}` && q1?.first.includes(TITLE[JX]) && !/첫 행사616|어제 행사616|남의회사 행사616|나흘 전|닷새 전|오래된 행사616/.test(qBody), JSON.stringify(q1))
    await q.goto(H(`?co=${C3}`), { waitUntil: 'networkidle' }).catch(() => {})
    const q2 = await todo(q)
    ok('P2가 남의 회사 ?co= 를 붙여도 무시 (자기 1건 그대로 · 남의회사 공고 없음)', q2?.n === '1' && q2?.href === `/me/review/${JX}` && !one(await q.locator('body').innerText().catch(() => '')).includes('남의회사 행사616'), JSON.stringify(q2))
    await q.goto(`${D}/me/review/${JA}`, { waitUntil: 'networkidle' }).catch(() => {})
    ok('P2가 P1 공고 후기 쓰기 주소로 가면 예전처럼 막힘 (쓰기 칸 없음)', (await q.locator('[data-review-blocked]').count()) === 1 && (await q.locator('[data-review-form]').count()) === 0)
    // 후기를 남기면 줄이 사라짐
    await rest('company_reviews', 'POST', { company_id: C1, job_id: JX, author_id: P2, rating: 5, body: '다른 사람 후기예요616', hidden_at: null, created_at: new Date().toISOString() })
    await q.goto(H(), { waitUntil: 'networkidle' }).catch(() => {})
    ok("P2가 후기를 남기면 '후기 남길 근무' 줄 없음 (0건) · 공고 줄은 '⭐ 내 후기'", (await q.locator('[data-review-todo]').count()) === 0 && one(await q.locator(`a[href="/me/review/${JX}"]`).first().innerText().catch(() => '')).includes('내 후기'))
    await q.context().close()
    const x = await mk(A)
    await x.goto(H(), { waitUntil: 'networkidle' }).catch(() => {})
    ok('관리자 계정: 줄 없음', (await x.locator('[data-review-todo]').count()) === 0)
    await x.context().close()

    // ── 2. 본인 · 줄 내용 ──
    const p = await mk(P1)
    await p.goto(H(), { waitUntil: 'networkidle' })
    const t1 = await todo(p)
    ok("'후기 남길 근무 5건' (JA·JB·JC·JG·JH · 이미 쓴 JD·오늘 첫날 JE·130일 전 JO 뺌)", t1?.n === '5' && t1?.head === '후기 남길 근무 5건', JSON.stringify(t1))
    ok("가장 최근 근무(어제 JB)부터: 누르면 그 공고 후기 · '테주식회사 테스트· M/D(요일) 어제 행사616'", t1?.href === `/me/review/${JB}` && t1?.co === '테스트' && t1?.first === `테주식회사 테스트· ${fmt(DAY[JB])}${TITLE[JB]}`, JSON.stringify(t1))
    ok("130일 전 공고의 '⭐ 후기 쓰기' 버튼은 그대로", one(await p.locator(`a[href="/me/review/${JO}"]`).first().innerText().catch(() => '')).includes('후기 쓰기'))
    const star = await anim(p.locator('[data-review-todo] > span').first())
    ok('별 톡 (pop 0.25s)', star === 'pop 0.25s', star)
    const geo = await p.locator('[data-review-todo]').evaluate((e) => {
      const r = e.getBoundingClientRect()
      const f = e.querySelector('[data-review-todo-first]').getBoundingClientRect()
      return { l: r.left, r: r.right, h: Math.round(r.height), fh: Math.round(f.height) }
    }).catch(() => ({}))
    ok('360px: 줄은 화면 안 · 첫 공고 줄 한 줄 · 옆으로 안 밀림', geo.l >= 0 && geo.r <= 360 && geo.fh <= 18 && geo.h <= 72 && (await noSide(p)), JSON.stringify(geo))
    if (SHOTS) {
      await p.locator('[data-review-todo]').scrollIntoViewIfNeeded().catch(() => {})
      await p.waitForTimeout(400)
      await p.screenshot({ path: path.join(SHOTS, 'batch616-history.png') }).catch(() => {})
    }
    // 회사 고르기
    await p.goto(H(`?co=${C3}`), { waitUntil: 'networkidle' })
    const t2 = await todo(p)
    ok("남의회사616 고르면 1건 · JC · 회사 이름 '남의회사616'", t2?.n === '1' && t2?.href === `/me/review/${JC}` && t2?.co === '남의회사616', JSON.stringify(t2))
    await p.goto(H(`?co=${C1}`), { waitUntil: 'networkidle' })
    const t3 = await todo(p)
    ok('테스트 고르면 4건 · 첫 공고 JB', t3?.n === '4' && t3?.href === `/me/review/${JB}`, JSON.stringify(t3))
    await p.goto(H(`?co=${CZ}`), { waitUntil: 'networkidle' })
    const t4 = await todo(p)
    ok('내 회사가 아닌 ?co= 는 무시 → 전체 5건', t4?.n === '5', JSON.stringify(t4))
    // 줄을 누르면 그 공고 후기 쓰기
    await p.goto(H(), { waitUntil: 'networkidle' })
    await p.locator('[data-review-todo]').click()
    await p.waitForURL(`**/me/review/${JB}`, { timeout: 15000 }).catch(() => {})
    await p.locator('[data-review-form]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('줄을 누르면 JB 후기 쓰기 화면', new URL(p.url()).pathname === `/me/review/${JB}` && (await p.locator('[data-review-form]').count()) === 1)

    // ── 3. 후기 화면 '외 n건' → 내려와 테두리 ──
    await p.locator('#review-body').fill('담당자가 친절했어요 616')
    await p.locator('[data-review-form] [role=radio]').nth(4).click()
    await p.locator('[data-review-form] button[type=submit]').click()
    const more = p.locator('[data-review-next-more]')
    await more.waitFor({ timeout: 15000 }).catch(() => {})
    ok("남기면 '외 1건 · 지난 근무에서 보기 ›' (→ #review-todo)", one(await more.innerText().catch(() => '')) === '외 1건 · 지난 근무에서 보기 ›' && (await more.getAttribute('href').catch(() => '')) === '/me/history#review-todo')
    await more.click()
    await p.waitForURL('**/me/history#review-todo', { timeout: 15000 }).catch(() => {})
    await p.locator('[data-review-todo]').waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(450)
    const landOf = (pg) => pg.locator('[data-review-todo]').evaluate((e) => {
      const s = getComputedStyle(e)
      const r = e.getBoundingClientRect()
      return { target: e.matches(':target'), hf: e.hasAttribute('data-hash-focus'), a: `${s.animationName} ${s.animationDuration} ${s.animationDelay}`, top: Math.round(r.top), bottom: Math.round(r.bottom) }
    }).catch(() => ({}))
    const land = await landOf(p)
    const t5 = await todo(p)
    ok("앱 안에서 지난 근무로 와도 줄이 화면 안 · 테두리 한 번 (HashFocus · flash-ring 0.3s · 0.3s 뒤)", land.hf === true && land.a === 'flash-ring 0.3s 0.3s' && land.top >= 0 && land.bottom <= 740, JSON.stringify(land))
    // 주소로 바로 열면 :target
    await p.goto(H('#review-todo'), { waitUntil: 'networkidle' })
    await p.waitForTimeout(450)
    const land2 = await landOf(p)
    ok("주소로 바로 열어도 ':target' 테두리 한 번 (flash-ring 0.3s · 0.3s 뒤)", land2.target === true && land2.a === 'flash-ring 0.3s 0.3s' && land2.top >= 0 && land2.bottom <= 740, JSON.stringify(land2))
    ok('방금 쓴 JB는 빠지고 4건 · 첫 공고 JA', t5?.n === '4' && t5?.href === `/me/review/${JA}`, JSON.stringify(t5))
    await p.context().close()

    // ── 4. 움직임 줄이기 ──
    const r = await mk(P1, { reducedMotion: 'reduce' })
    await r.goto(H('#review-todo'), { waitUntil: 'networkidle' })
    await r.locator('[data-review-todo]').waitFor({ timeout: 15000 }).catch(() => {})
    const rLand = await anim(r.locator('[data-review-todo]'))
    const rStar = await anim(r.locator('[data-review-todo] > span').first())
    ok('움직임 줄이기: 테두리·별 톡 없음', /^none /.test(rLand) && /^none /.test(rStar), `${rLand} | ${rStar}`)
    await r.context().close()

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close().catch(() => {})
    for (const y of ((await rest('company_reviews')) ?? []).filter((v) => PS.includes(v.author_id))) await rest(`company_reviews?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const jid of jobs) for (const y of ((await rest(`attendance?job_id=eq.${jid}`)) ?? [])) await rest(`attendance?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of apps) await rest(`applications?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const u of PS) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('rate_events')) ?? []).filter((v) => PS.some((u) => String(v.bucket ?? '').includes(u)))) await rest(`rate_events?id=eq.${y.id}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  }
  console.log(fails === 0 ? 'ALL PASSED' : `${fails} FAILED`)
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
