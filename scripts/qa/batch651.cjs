// 묶음 651 (정기 개선 2026-12-27 17:35 UTC · KST 12/28 02:35)
// 기능(여러 회사가 함께 쓰기 · 근무자 휴대폰) · 회사마다 '보통 근무 며칠 뒤 입금' — 그 회사 지급 기록(지급 표시한 날 − 근무한 날)의 중간값
//   - 회사 후기 화면 칩 '💰 보통 근무 5일 뒤 입금' (최근 120일 · 3번 넘게 있을 때만 · 같은 공고·근무일·지급일은 한 번 · 근무일보다 먼저 지급 표시한 기록은 뺌)
//   - 공고 화면 '급여 자세히' 펼치면 '보통 · 근무 5일 뒤 입금 · 이 회사 지난 기록' (로그인한 근무자만 · 요약 글은 그대로)
//   - 내 근무 '근무 내역' 카드 · 지난 근무 카드: 입금 전인데 정산일 안내가 없으면 '💰 이 회사는 보통 근무 5일 뒤 입금해요' (정산일 안내가 있으면 예전 그대로)
// 디자인 · 접기 화살표가 두 개였던 곳 정리: 날짜별 시간 '외 n일 더 보기' · 시트 기록(관리자) 카드 — 앱 공통 앞 화살표 숨기고 뒤 › 하나만
// 회사별 자료 분리: 회사 A 카드엔 A 기록만 (둘째651의 10일이 안 섞임) · 기록이 2번뿐인 셋째651은 아무것도 안 보임 · 360px 옆으로 안 밀림
// 0.25초 톡 · 움직임 줄이기면 그냥 보임
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 끝나면 만든 자료 지움
// node scripts/qa/batch651.cjs <default 앱> <default 가짜> <shots>
//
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
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const before = (loc) => loc.evaluate((e) => getComputedStyle(e, '::before').display).catch(() => '?') // 앱 공통 접기 화살표 (summary::before)
const N = 'bbbbbbbb-0000-4000-8000-000000065101' // 근무자651 (입금 전 근무 카드 · 공고 보기)
const N2 = 'bbbbbbbb-0000-4000-8000-000000065102' // 지급 기록용 근무자
const N3 = 'bbbbbbbb-0000-4000-8000-000000065103' // 지급 기록용 근무자 (같은 공고·근무일·지급일 겹침)
const CO = (n) => `99999999-0000-4000-8000-00000006510${n}` // 첫째651 · 둘째651 · 셋째651
const jid = (n) => `cccccccc-0000-4000-8000-0000000651${String(n).padStart(2, '0')}`
const aid = (n) => `11111111-0000-4000-8000-0000000651${String(n).padStart(2, '0')}`
const tid = (n) => `dddddddd-0000-4000-8000-0000000651${String(n).padStart(2, '0')}`
const made = { att: [], app: [], job: [] }

;(async () => {
  // 자정 근처는 피함 (날짜 계산)
  for (;;) { const m = kmin(); if (m >= 10 && m <= 1430) break; await wait(20e3) }
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const att0 = ((await rest('attendance?limit=1')) ?? [])[0] ?? {}
  for (const [u, nm, ph] of [[N, '근무자651', '01065100001'], [N2, '기록651가', '01065100002'], [N3, '기록651나', '01065100003']]) {
    await rest('users', 'POST', { ...uw, id: u, name: nm, phone: ph, is_super: false, attendance: [], ratings: [] })
  }
  const names = ['첫째651', '둘째651', '셋째651']
  for (let i = 1; i <= 3; i++) await rest('companies', 'POST', { ...c1, id: CO(i), company_name: names[i - 1], seal_image: null, business_no: null, join_code: `ZZZZ651${i}`, created_at: at })

  const mkJob = async (n, cid, title, dates, extra = {}) => {
    const job = { ...base, id: jid(n), company_id: cid, title, start_time: '09:00:00', end_time: '18:00:00', status: 'closed', audience: 'worker', event_name: null, conditions: [], day_times: null, pay_day: null, start_date: dates[0], end_date: dates[dates.length - 1], created_at: at, ...extra }
    await rest('jobs', 'POST', { ...job, applications: [{ status: 'approved' }] })
    made.job.push(job.id)
    return job
  }
  let an = 0
  const mkApp = async (job, user) => {
    an++
    await rest('applications', 'POST', { ...wa, id: aid(an), user_id: user, job_id: job.id, company_id: job.company_id, status: 'approved', available_dates: null, position: null, decided_at: at, created_at: at, job })
    made.app.push(aid(an))
  }
  let tn = 0
  // 지급 기록: work = 근무한 날(오늘 기준 며칠), paidAfter = 근무 뒤 며칠에 지급 표시 (null = 입금 전)
  const mkAtt = async (job, user, work, paidAfter) => {
    tn++
    const d = day(work)
    const row = { ...att0, id: tid(tn), job_id: job.id, user_id: user, company_id: job.company_id, work_date: d, clock_in: new Date(`${d}T09:00:00+09:00`).toISOString(), clock_out: new Date(`${d}T18:00:00+09:00`).toISOString(), adj_in: null, adj_out: null, source: 'app', note: null, confirmed: true, paid: paidAfter != null, paid_at: paidAfter != null ? `${day(work + paidAfter)}T05:00:00.000Z` : null }
    for (const k of ['sched_start', 'sched_end', 'ot_status', 'ot_by', 'ot_raise_minutes', 'status', 'sick', 'sick_reason']) if (k in row) row[k] = null
    // 가짜 DB는 출퇴근 줄에 공고를 같이 담아 둠 (실제 DB는 job_id로 이어 읽음) — 이 줄의 공고로 바꿔 둠
    if ('job' in row) row.job = (({ applications: _x, ...j }) => j)(job)
    if (row.user && typeof row.user === 'object') row.user = { ...row.user, id: user }
    await rest('attendance', 'POST', row)
    made.att.push(row.id)
  }

  // 첫째651 지난 공고 (지급 기록): 2일 (+ 같은 공고·근무일·지급일 2번 더) · 5일 · 6일 · 근무일보다 3일 먼저 지급 표시(뺌) · 130일 전(기간 밖)
  //   → 중복을 안 빼면 2일 · 먼저 표시를 안 빼면 4일 · 기간 밖을 안 빼면 4일 · 맞으면 5일
  const p1 = await mkJob(1, CO(1), '첫째651 지난 행사', [day(-30), day(-20)])
  await mkAtt(p1, N2, -30, 2)
  await mkAtt(p1, N3, -30, 2)
  await mkAtt(p1, N2, -25, 5)
  await mkAtt(p1, N2, -22, 6)
  await mkAtt(p1, N2, -21, -3)
  const p0 = await mkJob(9, CO(1), '첫째651 옛 행사', [day(-130)])
  await mkAtt(p0, N2, -130, 0)
  // 둘째651: 10 · 10 · 11 → 10일
  const p2 = await mkJob(2, CO(2), '둘째651 지난 행사', [day(-40), day(-30)])
  await mkAtt(p2, N2, -40, 10)
  await mkAtt(p2, N2, -35, 10)
  await mkAtt(p2, N2, -31, 11)
  // 셋째651: 2번뿐 → 안 보임
  const p3 = await mkJob(3, CO(3), '셋째651 지난 행사', [day(-30), day(-29)])
  await mkAtt(p3, N2, -30, 1)
  await mkAtt(p3, N2, -29, 1)

  // N의 입금 전 근무 (정산일 안내 없음): 첫째651 -3 · 둘째651 -4 · 셋째651 -5 · 첫째651 정산일 적힌 공고 -6 ('지난 근무'에서만 보임)
  const u1 = await mkJob(11, CO(1), '첫째651 무대', [day(-3)]); await mkApp(u1, N); await mkAtt(u1, N, -3, null)
  const u2 = await mkJob(12, CO(2), '둘째651 무대', [day(-4)]); await mkApp(u2, N); await mkAtt(u2, N, -4, null)
  const u3 = await mkJob(13, CO(3), '셋째651 무대', [day(-5)]); await mkApp(u3, N); await mkAtt(u3, N, -5, null)
  const u4 = await mkJob(14, CO(1), '첫째651 주차', [day(-6)], { pay_day: '근무 후 7일 이내' }); await mkApp(u4, N); await mkAtt(u4, N, -6, null)
  await mkApp(p1, N)
  await mkAtt(p1, N, -30, 2) // N도 이 공고는 이미 받음 (가장 오래된 근무 · 내 근무 카드 3개엔 안 들어옴 · 가짜 DB는 넣은 순서대로 돌려주므로 맨 뒤에 넣음)
  // 첫째651 모집 중 공고: 날짜마다 시간 다른 10일 (8일 넘으면 '외 n일 더 보기' 접기) · 수당 있어 '급여 자세히' 칸 있음
  const F = Array.from({ length: 10 }, (_, i) => day(20 + i))
  const dt = Object.fromEntries(F.map((d, i) => [d, { start: `${String(10 + (i % 4)).padStart(2, '0')}:00`, end: `${String(15 + (i % 3)).padStart(2, '0')}:00` }]))
  const o1 = await mkJob(21, CO(1), '첫째651 모집 행사', F, { status: 'open', allowance: 10000, allowance_label: '식대', day_times: dt })

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) {
      const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
      if (company) cks.push({ name: 'hw_company', value: company, url: D })
      await ctx.addCookies(cks)
    }
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = async (p, name, loc) => {
    if (!SHOTS) return
    try {
      if (loc) await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(450)
      const bx = loc ? await loc.boundingBox() : null
      await p.screenshot({ path: path.join(SHOTS, `${name}.png`), ...(bx ? { clip: { x: 0, y: Math.max(0, bx.y - 16), width: 360, height: Math.min(740, bx.height + 32) } } : {}) })
    } catch {}
  }
  try {
    // ── 회사 후기 화면 칩 ──
    const n = await page(N)
    await n.goto(`${D}/community/company/${CO(1)}`, { waitUntil: 'networkidle' })
    const chip1 = n.locator('[data-company-paydays]')
    await chip1.first().waitFor({ timeout: 15000 }).catch(() => {})
    ok('첫째651 칩: 보통 근무 5일 뒤 (중복·먼저 표시·기간 밖은 뺌)', (await chip1.count()) === 1 && (await chip1.getAttribute('data-company-paydays')) === '5' && one(await chip1.textContent()) === '💰 보통 근무 5일 뒤 입금', one(await chip1.textContent().catch(() => '')))
    ok('칩 톡 0.25초', /pop/.test(await anim(chip1)) && /0\.25s/.test(await anim(chip1)), await anim(chip1))
    ok('칩 한 줄 (두 줄로 안 꺾임)', (await chip1.evaluate((e) => e.getClientRects().length === 1 && e.getBoundingClientRect().height < 30).catch(() => false)))
    ok('360px 옆으로 안 밀림 (회사 후기)', await noSide(n))
    await shot(n, '1-company-chip', chip1.locator('xpath=..'))
    await n.goto(`${D}/community/company/${CO(2)}`, { waitUntil: 'networkidle' })
    const chip2 = n.locator('[data-company-paydays]')
    await chip2.first().waitFor({ timeout: 10000 }).catch(() => {})
    ok('둘째651 칩: 보통 근무 10일 뒤 (다른 회사 기록 안 섞임)', (await chip2.getAttribute('data-company-paydays').catch(() => null)) === '10', one(await chip2.textContent().catch(() => '')))
    await n.goto(`${D}/community/company/${CO(3)}`, { waitUntil: 'networkidle' })
    ok('셋째651 (기록 2번뿐): 칩 없음', (await n.locator('[data-company-paydays]').count()) === 0)

    // ── 내 근무 '근무 내역' 카드 ──
    await n.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const hc = (j) => n.locator(`[data-history-job="${j.id}"]`)
    await hc(u1).waitFor({ timeout: 15000 }).catch(() => {})
    const t1 = hc(u1).locator('[data-payday-typical]')
    ok('내 근무: 첫째651 카드 → 5일', (await t1.count()) === 1 && (await t1.getAttribute('data-payday-typical')) === '5' && one(await t1.textContent()) === '💰 이 회사는 보통 근무 5일 뒤 입금해요', one(await t1.textContent().catch(() => '')))
    const t2 = hc(u2).locator('[data-payday-typical]')
    ok('내 근무: 둘째651 카드 → 10일 (회사별로 따로)', (await t2.getAttribute('data-payday-typical').catch(() => null)) === '10', one(await t2.textContent().catch(() => '')))
    ok('내 근무: 셋째651 카드 → 줄 없음', (await hc(u3).count()) === 1 && (await hc(u3).locator('[data-payday-typical]').count()) === 0)
    ok('안내 줄 톡 0.25초', /pop/.test(await anim(t1)) && /0\.25s/.test(await anim(t1)), await anim(t1))
    ok('안내 줄 한 줄 (360px)', (await t1.evaluate((e) => e.getBoundingClientRect().height < 22).catch(() => false)), String(await t1.evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => '?')))
    ok('360px 옆으로 안 밀림 (내 근무)', await noSide(n))
    await shot(n, '2-me-card', hc(u1))

    // ── 지난 근무 ──
    await n.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    await hc(u1).waitFor({ timeout: 15000 }).catch(() => {})
    ok('지난 근무: 첫째651 → 5일 · 둘째651 → 10일', (await hc(u1).locator('[data-payday-typical]').getAttribute('data-payday-typical').catch(() => null)) === '5' && (await hc(u2).locator('[data-payday-typical]').getAttribute('data-payday-typical').catch(() => null)) === '10')
    ok('지난 근무: 셋째651 → 줄 없음', (await hc(u3).count()) === 1 && (await hc(u3).locator('[data-payday-typical]').count()) === 0)
    ok('지난 근무: 정산일 적힌 공고는 예전 정산일 줄 그대로', (await hc(u4).locator('[data-payday-typical]').count()) === 0 && (await hc(u4).locator('[data-payday-line]').count()) === 1)
    ok('지난 근무: 이미 받은 공고엔 줄 없음', (await hc(p1).count()) === 0 || (await hc(p1).locator('[data-payday-typical]').count()) === 0)
    ok('360px 옆으로 안 밀림 (지난 근무)', await noSide(n))
    await shot(n, '3-history-card', hc(u1))

    // ── 공고 화면 '급여 자세히' ──
    await n.goto(`${D}/jobs/${o1.id}`, { waitUntil: 'networkidle' })
    const more = n.locator('[data-pay-more]')
    await more.waitFor({ timeout: 15000 }).catch(() => {})
    const sum = more.locator('summary')
    ok('급여 자세히 요약 글은 그대로 (보통 줄은 안 셈)', !/보통/.test(one(await sum.textContent().catch(() => ''))), one(await sum.textContent().catch(() => '')))
    await sum.click()
    await n.waitForTimeout(400)
    const row = more.locator('[data-pay-typical]')
    ok('펼치면 보통 · 근무 5일 뒤 입금 · 이 회사 지난 기록', (await row.getAttribute('data-pay-typical').catch(() => null)) === '5' && one(await row.textContent().catch(() => '')) === '보통근무 5일 뒤 입금 · 이 회사 지난 기록' && (await row.isVisible()), one(await row.textContent().catch(() => '')))
    ok('보통 줄 글자가 두 줄로 안 꺾임', (await row.locator('dd').evaluate((e) => e.getBoundingClientRect().height < 24).catch(() => false)))
    // 디자인: 날짜별 시간 '외 n일 더 보기' 화살표 하나만
    const restSum = n.locator('summary', { hasText: '일 더 보기' }).first()
    ok('외 n일 더 보기: 있음', (await restSum.count()) === 1, one(await restSum.textContent().catch(() => '')))
    ok('외 n일 더 보기: 앞 화살표 숨김 (뒤 › 하나만)', (await before(restSum)) === 'none' && /›/.test(await restSum.textContent().catch(() => '')), await before(restSum))
    ok('급여 자세히 접기는 예전처럼 앞 화살표 하나', (await before(sum)) !== 'none', await before(sum))
    ok('360px 옆으로 안 밀림 (공고)', await noSide(n))
    await shot(n, '4-job-pay', more)

    // 로그인 안 한 사람은 공고 화면에 '보통' 줄 없음
    const g = await page(null)
    await g.goto(`${D}/jobs/${o1.id}`, { waitUntil: 'networkidle' })
    ok('로그인 안 함: 보통 줄 없음', (await g.locator('[data-pay-typical]').count()) === 0)

    // ── 관리자 시트 기록 카드 화살표 (기록이 있을 때만) ──
    const a = await page(A, { company: C1 })
    await a.goto(`${D}/admin/ledger`, { waitUntil: 'networkidle' })
    const runSum = a.locator('details[data-ledger-run] > summary').first()
    if (await runSum.count()) ok('시트 기록 카드: 앞 화살표 숨김 (오른쪽 › 하나만)', (await before(runSum)) === 'none', await before(runSum))
    else ok('시트 기록 카드: 가짜 DB에 기록 없음 (화면만 확인)', (await a.locator('main').count()) === 1)
    ok('360px 옆으로 안 밀림 (시트 기록)', await noSide(a))

    // ── 움직임 줄이기 ──
    const nr = await page(N, { reduce: true })
    await nr.goto(`${D}/community/company/${CO(1)}`, { waitUntil: 'networkidle' })
    const rc = nr.locator('[data-company-paydays]')
    await rc.waitFor({ timeout: 10000 }).catch(() => {})
    ok('움직임 줄이기: 칩 그냥 보임', (await rc.count()) === 1 && /^none/.test(await anim(rc)), await anim(rc))
    await nr.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const rt = nr.locator(`[data-history-job="${u1.id}"] [data-payday-typical]`)
    await rt.waitFor({ timeout: 10000 }).catch(() => {})
    ok('움직임 줄이기: 안내 줄 그냥 보임', (await rt.count()) === 1 && /^none/.test(await anim(rt)), await anim(rt))
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message.slice(0, 300))
  } finally {
    await b.close()
    // ── 정리 ──
    for (const id of made.att) await rest(`attendance?id=eq.${id}`, 'DELETE').catch(() => {})
    for (const id of made.app) await rest(`applications?id=eq.${id}`, 'DELETE').catch(() => {})
    for (const id of made.job) await rest(`jobs?id=eq.${id}`, 'DELETE').catch(() => {})
    for (const u of [N, N2, N3]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (let i = 1; i <= 3; i++) await rest(`companies?id=eq.${CO(i)}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch651: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
