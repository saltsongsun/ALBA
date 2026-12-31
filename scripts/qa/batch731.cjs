// ✏️ 정기 개선 2027-01-01 02:35 새 파일
// (1) 다시 지원하는 회사: 지원 칸 '○○ 담당자에게 Lv.n · 82점' (이 회사 기록만) · 점수 전이면 점 n/3 · 낮으면 💡 한마디
// (2) 처음 지원하는 회사 / 관리자 / 손님 / 이미 지원함: 안 보임 · 다른 회사 기록은 안 섞임
// (3) '근무를 못 하게 됐어요' 칸 '미리 알리면 노쇼로 세지 않아요' · (4) 내 근무 레벨 카드 점 3개 · 움직임 줄이기 · 360px · 오류 없음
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x7310000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const [U1, U2, U3, U4] = [1, 2, 3, 4].map((n) => id('bbbbbbbb', n))
const [JA, J2, JN, JC2, JP, JF] = [1, 2, 3, 4, 5, 6].map((n) => id('cccccccc', n))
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
    for (const u of [U1, U2, U3, U4]) { await rest(`attendance?user_id=eq.${u}`, 'DELETE'); await rest(`applications?user_id=eq.${u}`, 'DELETE') }
    for (const j of [JA, J2, JN, JC2, JP, JF]) await rest(`jobs?id=eq.${j}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C2}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    for (const u of [U1, U2, U3, U4]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '(주)둘째731', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ7311', created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: A, role: 'owner' })
  const coName = { [C1]: c1.company_name, [C2]: '(주)둘째731' }
  const mkJob = (jid, co, title, s, e, extra = {}) => ({ ...jobBase, id: jid, company_id: co, company: { company_name: coName[co] }, title, start_date: s, end_date: e, start_time: '09:00:00', end_time: '18:00:00', day_times: null, lat: null, lng: null, gps_required: false, required_docs: [], applications: [], attendance: [], audience: 'worker', pay_type: 'hourly', hourly_wage: 10700, status: 'open', created_at: at, ...extra })
  const jobRow = {
    [JA]: mkJob(JA, C1, '지난731 행사', kday(-6), kday(-1), { status: 'closed' }),
    [J2]: mkJob(J2, C2, '둘째731 지난 행사', kday(-9), kday(-7), { status: 'closed' }),
    [JN]: mkJob(JN, C1, '모집731 행사', kday(3), kday(3)),
    [JC2]: mkJob(JC2, C2, '둘째731 모집', kday(4), kday(4)),
    [JP]: mkJob(JP, C1, '지원함731 행사', kday(5), kday(5)),
    [JF]: mkJob(JF, C1, '확정731 행사', kday(6), kday(6)),
  }
  for (const j of Object.keys(jobRow)) await rest('jobs', 'POST', jobRow[j])
  const users = {}
  for (const [u, n] of [[U1, '성실731'], [U2, '만점731'], [U3, '새내기731'], [U4, '처음731']]) {
    users[u] = { ...uw, id: u, name: n, phone: null, nickname: null, emergency_phone: null, photo_at: new Date().toISOString(), careers: [], created_at: at }
    await rest('users', 'POST', users[u])
  }
  let an = 0
  const app = (u, job, dates = null, status = 'approved') =>
    rest('applications', 'POST', { ...wa, id: id('11111111', ++an), user_id: u, job_id: job, company_id: jobRow[job].company_id, status, available_dates: dates, held_at: null, decided_at: status === 'applied' ? null : at, job: jobRow[job], user: users[u], created_at: new Date(Date.now() - 3600e3 + an * 1000).toISOString() })
  await app(U1, JA)
  await app(U2, JA)
  await app(U3, JA, [kday(-1)])
  await app(U1, J2, [kday(-9), kday(-8), kday(-7)])
  await app(U1, JP, null, 'applied')
  await app(U1, JF)
  let tn = 0
  const att = (u, job, n, late = false) =>
    rest('attendance', 'POST', { ...wAtt, id: id('eeeeeeee', ++tn), user_id: u, job_id: job, company_id: jobRow[job].company_id, work_date: kday(n), clock_in: new Date(`${kday(n)}T${late ? '10' : '09'}:00:00+09:00`).toISOString(), clock_out: new Date(`${kday(n)}T18:00:00+09:00`).toISOString(), note: null, adj_in: null, adj_out: null, paid_at: null, sched_start: null, job: jobRow[job] })
  // 성실731 (이 회사): 출근 5/6 · 정시 4/5 → 82점 · (둘째731): 3일 모두 지각 → 60점
  for (const n of [-6, -5, -4, -1]) await att(U1, JA, n)
  await att(U1, JA, -3, true)
  for (const n of [-9, -8, -7]) await att(U1, J2, n, true)
  // 만점731: 6일 모두 정시 → 100점 · 새내기731: 1일 → 점수 없음
  for (const n of [-6, -5, -4, -3, -2, -1]) await att(U2, JA, n)
  await att(U3, JA, -1)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { rm = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: rm ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const box = (p) => p.evaluate(() => {
    const e = document.querySelector('[data-apply-level]')
    if (!e) return null
    const bd = e.querySelector('[data-level]'), sub = e.querySelector('[data-apply-level-sub]'), dots = e.querySelector('[data-score-dots]'), tip = e.querySelector('[data-apply-level-tip]')
    return {
      level: e.getAttribute('data-apply-level'), score: bd ? bd.getAttribute('data-score') : null, title: bd ? bd.getAttribute('title') : '',
      text: e.textContent.replace(/\s+/g, ' ').trim(), sub: sub ? sub.textContent.replace(/\s+/g, ' ').trim() : '', dots: dots ? dots.getAttribute('data-score-dots') : null,
      on: e.querySelectorAll('[data-score-dot="on"]').length, dotsText: dots ? dots.closest('[data-apply-level-dots]').textContent.replace(/\s+/g, ' ').trim() : null, subFits: sub ? sub.scrollWidth <= sub.clientWidth : null, tip: tip ? tip.textContent.trim() : null, anim: getComputedStyle(e).animationName, inForm: !!e.closest('form'),
    }
  })
  const first = (p) => p.locator('[data-first-company]').count()
  const shot = async (p, sel, name, pad = 60) => {
    const el = p.locator(sel).first()
    await el.scrollIntoViewIfNeeded().catch(() => {})
    await p.waitForTimeout(400)
    const bx = await el.boundingBox().catch(() => null)
    if (SHOTS && bx) await p.screenshot({ path: `${SHOTS}/${name}`, clip: { x: 0, y: Math.max(0, bx.y - pad), width: 360, height: Math.min(700, bx.height + pad * 2) } })
  }
  try {
    // ── 1. 성실731 → 이 회사 새 공고: 82점 · 💡 한마디 · 근무 5번
    {
      const { ctx, p } = await mk(U1)
      await p.goto(`${D}/jobs/${JN}`, { waitUntil: 'networkidle' })
      const r = await box(p)
      ok('다시 지원하는 회사 → 지원 칸에 레벨 줄', !!r && r.inForm, JSON.stringify(r))
      ok('담당자 배지와 같은 성실 점수 82점 (이 회사 기록만)', r?.score === '82', r?.score)
      ok("'테스트 담당자에게' 회사 짧은 이름", !!r && /담당자에게/.test(r.text) && !/\(주\)/.test(r.text), r?.text)
      ok("'이 회사 기록만 봐요 · 근무 5번'", r?.sub.startsWith('이 회사 기록만 봐요 · 근무 5번'), r?.sub)
      ok('82점(보통) → 💡 미리 ‘못 가요’ 한마디', !!r?.tip && /못 가요/.test(r.tip), r?.tip)
      ok('점수 있으면 점 3개 없음', r?.dots == null)
      ok('배지 title에 출근·정시 기록', /성실 82점/.test(r?.title ?? ''), r?.title)
      ok('톡 나타남 (pop)', /pop/.test(r?.anim ?? ''), r?.anim)
      ok("처음 지원 줄('처음 지원해요')은 없음", (await first(p)) === 0)
      ok('360px 옆으로 안 밀림', await noSide(p))
      await shot(p, '[data-apply-level]', 'apply-level-82.png')
      await ctx.close()
    }
    // ── 2. 성실731 → 둘째731 공고: 그 회사 기록만 (60점) — 82점이 섞이지 않음
    {
      const { ctx, p } = await mk(U1)
      await p.goto(`${D}/jobs/${JC2}`, { waitUntil: 'networkidle' })
      const r = await box(p)
      ok('다른 회사 공고에서는 그 회사 점수 60점 (기록 안 섞임)', r?.score === '60', JSON.stringify(r))
      ok("'근무 3번' (둘째731 기록만)", /근무 3번/.test(r?.sub ?? ''), r?.sub)
      await ctx.close()
    }
    // ── 3. 만점731: 100점 · 한마디 없음
    {
      const { ctx, p } = await mk(U2)
      await p.goto(`${D}/jobs/${JN}`, { waitUntil: 'networkidle' })
      const r = await box(p)
      ok('만점731 100점', r?.score === '100', JSON.stringify(r))
      ok('높은 점수는 💡 한마디 없음', r?.tip == null)
      await ctx.close()
    }
    // ── 4. 새내기731: 점수 전 → 점 1/3 · '점수까지 2번'
    {
      const { ctx, p } = await mk(U3)
      await p.goto(`${D}/jobs/${JN}`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(500)
      const r = await box(p)
      ok('점수 전에도 레벨 줄 (근무 1번)', !!r && /근무 1번/.test(r.sub), JSON.stringify(r))
      ok('배지에 점수 없음', r?.score == null)
      ok('점 3개 중 1개 채움', r?.dots === '1' && r?.on === 1, `${r?.dots}/${r?.on}`)
      ok("점 줄 '성실 점수까지 2번 남았어요' (따로 한 줄)", r?.dotsText === '성실 점수까지 2번 남았어요', r?.dotsText)
      ok("'근무 1번' 안 잘림", r?.subFits === true, r?.sub)
      ok('360px 옆으로 안 밀림 (점)', await noSide(p))
      await shot(p, '[data-apply-level]', 'apply-level-dots.png')
      // 새내기731 → 둘째731은 처음 → 레벨 줄 대신 '처음 지원해요'
      await p.goto(`${D}/jobs/${JC2}`, { waitUntil: 'networkidle' })
      ok('처음 지원하는 회사는 레벨 줄 없음', (await box(p)) == null)
      ok("대신 '처음 지원해요' 줄", (await first(p)) === 1)
      await ctx.close()
    }
    // ── 5. 처음731 (아무 회사도 처음) · 손님 · 관리자 · 이미 지원함 → 없음
    {
      const { ctx, p } = await mk(U4)
      await p.goto(`${D}/jobs/${JN}`, { waitUntil: 'networkidle' })
      ok('처음 오는 사람: 레벨 줄 없음 · 처음 지원 줄', (await box(p)) == null && (await first(p)) === 1)
      await ctx.close()
    }
    {
      const { ctx, p } = await mk(null)
      await p.goto(`${D}/jobs/${JN}`, { waitUntil: 'networkidle' })
      ok('손님: 레벨 줄 없음', (await box(p)) == null)
      await ctx.close()
    }
    {
      const { ctx, p } = await mk(A)
      await p.goto(`${D}/jobs/${JN}`, { waitUntil: 'networkidle' })
      ok('맡은 회사 관리자: 레벨 줄 없음', (await box(p)) == null)
      await ctx.close()
    }
    {
      const { ctx, p } = await mk(U1)
      await p.goto(`${D}/jobs/${JP}`, { waitUntil: 'networkidle' })
      ok('이미 지원한 공고: 레벨 줄 없음', (await box(p)) == null)
      // ── 6. 확정 근무 '못 하게 됐어요' 칸: 노쇼로 세지 않아요
      await p.goto(`${D}/jobs/${JF}?cant=1`, { waitUntil: 'networkidle' })
      const line = p.locator('[data-cant] [data-cant-score]')
      const t = sp(await line.textContent({ timeout: 4000 }).catch(() => ''))
      ok("취소 칸 '미리 알리면 노쇼로 세지 않아요 · 성실 점수는 그대로예요'", t === '✓미리 알리면 노쇼로 세지 않아요 · 성실 점수는 그대로예요' || t.endsWith('미리 알리면 노쇼로 세지 않아요 · 성실 점수는 그대로예요'), t)
      ok('취소 칸 예전 안내 글 그대로', (await p.locator('[data-cant]').innerText().catch(() => '')).includes('취소하면 담당자에게 바로 알림이 가요. 사유를 고르면 담당자가 사정을 알 수 있어요.'))
      ok('취소 칸 한 줄 안 넘침 (360px)', await noSide(p))
      await shot(p, '[data-cant] form', 'cant-score.png', 20)
      await ctx.close()
    }
    // ── 7. 내 근무 레벨 카드: 점수 전 점 3개 (글자 '1/3' 그대로)
    {
      const { ctx, p } = await mk(U3)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const none = p.locator('[data-work-score="none"]')
      await none.waitFor({ timeout: 15000 }).catch(() => {})
      ok("'1/3' 글자 그대로", sp(await none.locator('[data-work-score-base]').textContent().catch(() => '')) === '1/3')
      ok('점 3개 중 1개', (await none.locator('[data-score-dots]').getAttribute('data-score-dots').catch(() => null)) === '1' && (await none.locator('[data-score-dot="on"]').count()) === 1)
      ok('점이 톡 나타남 (pop)', await none.locator('[data-score-dot="on"]').first().evaluate((e) => getComputedStyle(e).animationName).then((n) => /pop/.test(n)).catch(() => false))
      ok("'근무 3번 하면 생겨요' 그대로", sp(await none.textContent().catch(() => '')).includes('근무 3번 하면 생겨요'))
      ok('내 근무 360px 옆으로 안 밀림', await noSide(p))
      await shot(p, '[data-work-score="none"]', 'me-dots.png', 20)
      await ctx.close()
    }
    // ── 8. 움직임 줄이기: 레벨 줄·점 움직임 없음
    {
      const { ctx, p } = await mk(U3, { rm: true })
      await p.goto(`${D}/jobs/${JN}`, { waitUntil: 'networkidle' })
      const r = await box(p)
      ok('움직임 줄이기: 레벨 줄 바로', r?.anim === 'none', r?.anim)
      ok('움직임 줄이기: 점 바로', await p.locator('[data-apply-level] [data-score-dot="on"]').first().evaluate((e) => getComputedStyle(e).animationName === 'none').catch(() => false))
      await ctx.close()
    }
    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    await clean()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
