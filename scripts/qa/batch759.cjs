// ✏️ 정기 개선 2027-01-02 07:35 새 파일
// 기능(관리자 현장 운영) · 공고 위 '근무 중 n | 퇴근 n | 미출근 n' 숫자를 누르면 출퇴근 탭에서 그 상태인 사람만 (?tab=att&date=오늘&st=…#att-stats)
//   숫자·글자는 그대로 · 1명 이상일 때만 누름 · 행사 기간 밖/시작 전/대시보드 작은 카드는 그대로 (링크 없음)
//   도착하면 출퇴근 탭 '이날 현황' 칸(#att-stats)으로 (HashFocus · 주소로 바로 오면 data-target-land 테두리 한 번)
// 디자인 · 0명 칸은 흐리게 (opacity 0.45, 글자 그대로) · 누를 때 살짝 눌림 0.15초 · 움직임 줄이기면 전환 없음
// 360px 옆으로 넘침 없음 · 만든 자료는 끝에 모두 지움
const { chromium, devices } = require('playwright')
const [D, MD, SHOTS] = process.argv.slice(2)
let fails = 0
const ok = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${cond ? '' : ` :: ${String(extra).slice(0, 240)}`}`); if (!cond) fails++ }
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
// ── 이 파일에서만 쓰는 도구 ──
const id759 = (p, n) => `${p}-0000-4000-8000-${(0x7590000 + n).toString(16).padStart(12, '0')}`
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const today = kday(0)
const U1 = id759('bbbbbbbb', 1), U2 = id759('bbbbbbbb', 2), U3 = id759('bbbbbbbb', 3), U4 = id759('bbbbbbbb', 4)
const JT = id759('cccccccc', 1), JZ = id759('cccccccc', 2), JB = id759('cccccccc', 3)
const A1 = id759('eeeeeeee', 1), A2 = id759('eeeeeeee', 2), A3 = id759('eeeeeeee', 3), A4 = id759('eeeeeeee', 4), A5 = id759('eeeeeeee', 5)
const T1 = id759('dddddddd', 1), T2 = id759('dddddddd', 2), T4 = id759('dddddddd', 4)
const TITLE = { [JT]: '숫자759', [JZ]: '영759', [JB]: '시작전759' }
const NAME759 = { [U1]: '근무759', [U2]: '퇴근759', [U3]: '미출759', [U4]: '혼자759' }
const until759 = async (fn, ms = 10000) => { for (let t = 0; t < ms; t += 200) { const v = await fn(); if (v) return v; await new Promise((r) => setTimeout(r, 200)) } return null }

;(async () => {
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const cleanup = async () => {
    const atts = (await rest('attendance')) || []
    for (const t of atts.filter((x) => [U1, U2, U3, U4].includes(x.user_id))) await rest(`attendance?id=eq.${t.id}`, 'DELETE').catch(() => {})
    for (const a of [A1, A2, A3, A4, A5]) await rest(`applications?id=eq.${a}`, 'DELETE').catch(() => {})
    for (const j of [JT, JZ, JB]) await rest(`jobs?id=eq.${j}`, 'DELETE').catch(() => {})
    for (const u of [U1, U2, U3, U4]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
  }
  await cleanup()
  let n = 0
  for (const uid of [U1, U2, U3, U4]) await rest('users', 'POST', { ...ub, id: uid, name: NAME759[uid], phone: `0107590000${++n}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10700, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 12, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at }
  const mkJob = (jid, day, st, et) =>
    rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C1, company: { company_name: c1.company_name }, title: TITLE[jid], created_by: A, status: 'open', start_date: day, end_date: day, start_time: st, end_time: et, day_times: null, lat: null, lng: null, gps_required: false, location_name: '행사장759', address: '서울 어딘가 758', manager_name: null, manager_phone: null })
  await mkJob(JT, today, '00:00:00', '23:59:00')
  await mkJob(JZ, today, '00:00:00', '23:59:00')
  await mkJob(JB, today, '23:58:00', '23:59:00')
  const full = {}
  for (const j of [JT, JZ, JB]) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  const appOf = [[A1, U1, JT], [A2, U2, JT], [A3, U3, JT], [A4, U4, JZ], [A5, U4, JB]]
  for (const [aid, uid, jid] of appOf)
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[jid], user: { id: uid, name: NAME759[uid], photo_at: null, member_type: 'worker' } })
  const mkAtt = (id, jid, uid, inMin, outMin) =>
    rest('attendance', 'POST', {
      id, company_id: C1, job_id: jid, user_id: uid, work_date: today, clock_in: new Date(Date.now() - inMin * 60e3).toISOString(), clock_out: outMin == null ? null : new Date(Date.now() - outMin * 60e3).toISOString(), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[jid],
    })
  // 테스트 시각이 00:00~02:00이면 '2시간 전 시작'이 어제가 되므로 짧게
  const kh = new Date(Date.now() + 9 * 3600e3).getUTCHours() * 60 + new Date(Date.now() + 9 * 3600e3).getUTCMinutes()
  const back = Math.max(2, Math.min(120, kh - 1))
  await mkAtt(T1, JT, U1, Math.ceil(back / 2), null) // 근무 중
  await mkAtt(T2, JT, U2, back, 1) // 퇴근
  await mkAtt(T4, JZ, U4, Math.ceil(back / 2), null) // 근무 중 (퇴근 0)

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }, { name: 'hw_company', value: C1, url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim()
  try {
    const p = await mk()
    // 1. 지원자 탭에서 숫자 줄: 글자 그대로 + 세 칸 모두 링크
    await p.goto(`${D}/admin/jobs/${JT}?tab=apps`, { waitUntil: 'networkidle' })
    const counts = p.locator('[data-job-counts]')
    await counts.waitFor({ timeout: 15000 })
    const txt = norm(await counts.innerText())
    ok('1. 숫자 줄 글자 그대로 (근무 중 1 | 퇴근 1 | 미출근 1)', /근무 중 1 \| 퇴근 1 \| 미출근 1/.test(txt), txt)
    const hrefs = {}
    for (const st of ['working', 'done', 'absent']) hrefs[st] = await p.locator(`a[data-job-count=${st}]`).getAttribute('href').catch(() => null)
    const want = (st) => (h) => !!h && h.startsWith(`/admin/jobs/${JT}?`) && h.includes('tab=att') && h.includes(`date=${today}`) && h.includes(`st=${st}`) && h.endsWith('#att-stats')
    ok('1. 근무 중 → 출퇴근 탭 st=working', want('working')(hrefs.working), hrefs.working)
    ok('1. 퇴근 → st=done', want('done')(hrefs.done), hrefs.done)
    ok('1. 미출근 → st=absent', want('absent')(hrefs.absent), hrefs.absent)
    ok('1. aria-label 그 사람만 보기', (await p.locator('a[data-job-count=absent]').getAttribute('aria-label')) === '미출근 1명만 보기')
    ok('1. 0명 흐림 없음 (모두 1명 이상)', (await p.locator('[data-job-count-zero]').count()) === 0)
    ok("1. '출석 체크' 링크는 여전히 하나", (await p.locator('[data-job-actions] a', { hasText: '출석 체크' }).count()) <= 1)
    const box = await counts.evaluate((e) => ({ sw: e.scrollWidth, cw: e.clientWidth, h: e.getBoundingClientRect().height, doc: document.documentElement.scrollWidth }))
    ok('1. 360px 한 줄 · 옆으로 넘침 없음', box.sw <= box.cw + 1 && box.h < 34 && box.doc <= 360, JSON.stringify(box))
    const tr = await p.locator('a[data-job-count=working]').evaluate((e) => getComputedStyle(e).transitionDuration)
    ok('1. 누를 때 전환 0.15초', /0\.15s/.test(tr), tr)
    if (SHOTS) {
      await counts.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(300)
      const bb = await p.locator('[data-job-actions]').first().boundingBox()
      if (bb) await p.screenshot({ path: `${SHOTS}/759-counts.png`, clip: { x: 0, y: Math.max(0, bb.y - 8), width: 360, height: Math.min(bb.height + 16, 320) } }).catch(() => {})
    }

    // 2. 미출근 누르면 출퇴근 탭 그 사람만 + 이날 현황 칸으로
    await p.locator('a[data-job-count=absent]').click()
    const landed = await until759(async () => p.url().includes('st=absent') && p.url().includes('tab=att') && (await p.locator('#att-stats').count()) > 0)
    ok('2. 미출근 → 출퇴근 탭 (st=absent)', !!landed, p.url())
    await p.waitForTimeout(900)
    ok('2. 거름 켜짐 (data-att-stat-on=absent)', (await p.locator('[data-att-stat-on=absent]').count()) > 0)
    const v3 = await p.locator(`#att-${U3}`).isVisible().catch(() => false)
    const v1 = await p.locator(`#att-${U1}`).isVisible().catch(() => false)
    ok('2. 미출근한 사람만 보임', v3 && !v1, `U3 ${v3} U1 ${v1}`)
    const top = await p.locator('#att-stats').evaluate((e) => e.getBoundingClientRect().top)
    ok('2. 이날 현황 칸이 화면 안으로 내려옴', top >= 0 && top < 400, top)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/759-land.png` }).catch(() => {})

    // 3. 정산 탭에서 근무 중 → st=working
    await p.goto(`${D}/admin/jobs/${JT}?tab=pay`, { waitUntil: 'networkidle' })
    await p.locator('a[data-job-count=working]').click()
    const l2 = await until759(async () => p.url().includes('st=working') && (await p.locator('[data-att-stat-on=working]').count()) > 0)
    ok('3. 정산 탭에서 근무 중 → 출퇴근 탭 근무 중만', !!l2, p.url())
    await p.waitForTimeout(600)
    const w1 = await p.locator(`#att-${U1}`).isVisible().catch(() => false)
    const w2 = await p.locator(`#att-${U2}`).isVisible().catch(() => false)
    ok('3. 근무 중인 사람만 보임', w1 && !w2, `U1 ${w1} U2 ${w2}`)

    // 4. 주소로 바로 오면 이날 현황 칸 테두리 한 번 (data-target-land)
    await p.goto(`${D}/admin/jobs/${JT}?tab=att&date=${today}&st=done#att-stats`, { waitUntil: 'networkidle' })
    const an = await p.locator('#att-stats').evaluate((e) => getComputedStyle(e).animationName)
    ok('4. 주소로 오면 #att-stats 테두리 (flash-ring)', an === 'flash-ring', an)
    ok('4. 퇴근한 사람만 보임', (await p.locator(`#att-${U2}`).isVisible().catch(() => false)) && !(await p.locator(`#att-${U1}`).isVisible().catch(() => false)))

    // 5. 0명 칸은 흐리게 · 링크 없음 · 미출근 0은 안 보임
    await p.goto(`${D}/admin/jobs/${JZ}?tab=apps`, { waitUntil: 'networkidle' })
    await p.locator('[data-job-counts]').waitFor({ timeout: 15000 })
    const zt = norm(await p.locator('[data-job-counts]').innerText())
    ok('5. 글자 그대로 (근무 중 1 | 퇴근 0)', /근무 중 1 \| 퇴근 0/.test(zt) && !zt.includes('미출근'), zt)
    const zop = await p.locator('[data-job-count-zero=done]').evaluate((e) => getComputedStyle(e).opacity).catch(() => null)
    ok('5. 퇴근 0 흐리게 (0.45)', zop === '0.45', zop)
    ok('5. 퇴근 0은 누르지 않음', (await p.locator('a[data-job-count=done]').count()) === 0)
    ok('5. 근무 중 1은 누름', (await p.locator('a[data-job-count=working]').count()) === 1)
    if (SHOTS) await p.locator('[data-job-counts]').screenshot({ path: `${SHOTS}/759-zero.png` }).catch(() => {})

    // 6. 시작 전: 예전 줄 그대로, 링크 없음
    await p.goto(`${D}/admin/jobs/${JB}?tab=apps`, { waitUntil: 'networkidle' })
    const bs = p.locator('[data-job-counts][data-before-start]')
    const hasBs = await bs.count()
    ok('6. 시작 전 줄 그대로 (아직 출근 전)', hasBs > 0 && (await bs.innerText()).includes('아직 출근 전'), hasBs)
    ok('6. 시작 전엔 숫자 링크 없음', (await p.locator('[data-job-count]').count()) === 0)

    // 7. 대시보드 작은 카드엔 숫자 링크 없음
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    ok('7. 관리자 홈 카드엔 숫자 링크 없음', (await p.locator('[data-job-count]').count()) === 0)
    await p.context().close()

    // 8. 움직임 줄이기: 전환 없음
    const q = await mk({ reducedMotion: 'reduce' })
    await q.goto(`${D}/admin/jobs/${JT}?tab=apps`, { waitUntil: 'networkidle' })
    const rm = await q.locator('a[data-job-count=working]').evaluate((e) => { const s = getComputedStyle(e); return `${s.transitionProperty}|${s.transitionDuration}` }).catch(() => 'none')
    ok('8. 움직임 줄이기면 전환 없음', /^none\|/.test(rm) || /0\.00001s|1e-05s|0s/.test(rm.split('|')[1] || ''), rm)
    await q.goto(`${D}/admin/jobs/${JT}?tab=att&date=${today}&st=working#att-stats`, { waitUntil: 'networkidle' })
    const an2 = await q.locator('#att-stats').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    ok('8. 움직임 줄이기면 테두리 없음', an2 === 'none', an2)
    await q.context().close()

    // 9. 다른 회사 관리자에겐 이 공고가 안 보임 (숫자 링크도 없음)
    const O2 = await rest(`users?id=eq.${O}`)
    if (O2 && O2[0]) {
      const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
      await ctx.addCookies([{ name: 'alba_session', value: cookie(O), url: D }, { name: 'alba_roster', value: roster(O), url: D }])
      const o = await ctx.newPage()
      const r = await o.goto(`${D}/admin/jobs/${JT}?tab=apps`, { waitUntil: 'networkidle' }).catch(() => null)
      const leak = (await o.locator('[data-job-count]').count()) > 0 || (await o.content()).includes(NAME759[U3])
      ok('9. 다른 회사 관리자: 숫자 링크·이름 안 보임', !leak, r && r.status())
      await ctx.close()
    } else ok('9. 다른 회사 관리자 (건너뜀 — 시드 없음)', true)
    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    await cleanup()
    const left = ((await rest('attendance')) || []).filter((x) => [U1, U2, U3, U4].includes(x.user_id)).length + ((await rest(`jobs?id=eq.${JT}`)) || []).length
    console.log(left === 0 ? 'cleanup ok' : `cleanup left ${left}`)
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(String(e).slice(0, 400)); process.exit(1) })
