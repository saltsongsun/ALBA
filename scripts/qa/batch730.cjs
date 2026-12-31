// ✏️ 정기 개선 2027-01-01 01:35 새 파일
// 성실 점수 다듬기 — (1) 회사마다 보는 점수 (여러 회사에서 일한 근무자: 접힌 칸 '경험치·점수 얻는 법' 안 한 줄 · 그 회사 기록만으로 센 점수)
//   (2) 지원자 탭 '성실한 순' = 카드 배지의 성실 점수 높은 순 (점수 없는 사람은 뒤)
//   (3) 점수가 바뀌었으면 숫자·막대가 지난번 점수에서 지금 점수까지 0.3초 동안 따라감 (움직임 줄이기면 바로)
//   360px 옆으로 안 밀림 · 자바스크립트 오류 없음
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x7300000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const [U1, U2, U3] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const [JA, J2, JN] = [1, 2, 3].map((n) => id('cccccccc', n))
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { job: _wj, user: _wu, ...wa } = (await rest(`applications?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { job: _tj, user: _tu, ...wAtt } = (await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { applications: _a, company: _c, ...jobBase } = j0
  const clean = async () => {
    for (const u of [U1, U2, U3]) { await rest(`attendance?user_id=eq.${u}`, 'DELETE'); await rest(`applications?user_id=eq.${u}`, 'DELETE') }
    for (const j of [JA, J2, JN]) await rest(`jobs?id=eq.${j}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C2}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    for (const u of [U1, U2, U3]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '(주)둘째730', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ7301', created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: A, role: 'owner' })
  const jobRow = {
    [JA]: { ...jobBase, id: JA, company_id: C1, title: '점수730 행사', start_date: kday(-6), end_date: kday(-1), start_time: '09:00:00', end_time: '18:00:00', day_times: null, status: 'closed', created_at: at },
    [J2]: { ...jobBase, id: J2, company_id: C2, title: '둘째730 행사', start_date: kday(-9), end_date: kday(-7), start_time: '09:00:00', end_time: '18:00:00', day_times: null, status: 'closed', created_at: at },
    [JN]: { ...jobBase, id: JN, company_id: C1, title: '정렬730 행사', start_date: kday(3), end_date: kday(3), start_time: '09:00:00', end_time: '18:00:00', day_times: null, status: 'open', hourly_wage: 10700, created_at: at },
  }
  for (const j of [JA, J2, JN]) await rest('jobs', 'POST', jobRow[j])
  const users = {}
  for (const [u, n] of [[U1, '성실730'], [U2, '만점730'], [U3, '새내기730']]) {
    users[u] = { ...uw, id: u, name: n, phone: null, emergency_phone: null, created_at: at }
    await rest('users', 'POST', users[u])
  }
  let an = 0
  // 지원 줄에는 공고·사람을 묶어 넣음 (목 DB는 묶음을 저장된 그대로 돌려줌 — 지원자 탭이 사람 정보를 읽음)
  const app = (u, job, co, dates = null, status = 'approved') =>
    rest('applications', 'POST', { ...wa, id: id('11111111', ++an), user_id: u, job_id: job, company_id: co, status, available_dates: dates, held_at: null, decided_at: status === 'applied' ? null : at, job: jobRow[job], user: users[u], created_at: new Date(Date.now() - 3600e3 + an * 1000).toISOString() })
  await app(U1, JA, C1)
  await app(U2, JA, C1)
  await app(U3, JA, C1, [kday(-1)])
  await app(U1, J2, C2, [kday(-9), kday(-8), kday(-7)])
  // 정렬730 (모집 중): 새내기 → 성실 → 만점 순으로 지원 (지원순과 성실한 순이 다르게)
  for (const u of [U3, U1, U2]) await app(u, JN, C1, null, 'applied')
  let tn = 0
  const att = (u, job, co, n, late = false) =>
    rest('attendance', 'POST', { ...wAtt, id: id('eeeeeeee', ++tn), user_id: u, job_id: job, company_id: co, work_date: kday(n), clock_in: new Date(`${kday(n)}T${late ? '10' : '09'}:00:00+09:00`).toISOString(), clock_out: new Date(`${kday(n)}T18:00:00+09:00`).toISOString(), note: null, adj_in: null, adj_out: null, paid_at: null, sched_start: null, job: jobRow[job] })
  // 성실730 (이 회사): 출근 5/6 · 정시 4/5 → 82점 · (둘째730): 3일 모두 지각 → 60점 · 본인 화면 합쳐서 73점
  for (const n of [-6, -5, -4, -1]) await att(U1, JA, C1, n)
  await att(U1, JA, C1, -3, true)
  for (const n of [-9, -8, -7]) await att(U1, J2, C2, n, true)
  // 만점730: 6일 모두 정시 → 100점 · 새내기730: 1일 → 점수 없음
  for (const n of [-6, -5, -4, -3, -2, -1]) await att(U2, JA, C1, n)
  await att(U3, JA, C1, -1)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, rm = false, admin = false, w = 360, init } = {}) => {
    const ctx = await b.newContext({ viewport: { width: w, height: 740 }, deviceScaleFactor: 2, isMobile: w < 500, hasTouch: w < 500, locale: 'ko-KR', reducedMotion: rm ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    if (init != null) await ctx.addInitScript((v) => { try { if (!sessionStorage.getItem('seed730')) { localStorage.setItem('work-score-seen', v); sessionStorage.setItem('seed730', '1') } } catch {} }, String(init))
    // 점수 숫자가 지나간 값 모두 적어 둠 (숫자 올라가는 효과 확인)
    await ctx.addInitScript(() => {
      window.__seen = []
      const tick = () => {
        const el = document.querySelector('[data-work-score-num]')
        const v = el ? parseInt(el.textContent, 10) : NaN
        if (Number.isFinite(v) && window.__seen[window.__seen.length - 1] !== v) window.__seen.push(v)
        requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }]
    if (admin) cks.push({ name: 'alba_roster', value: roster(uid), url: D })
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const txt = (l) => l.innerText({ timeout: 4000 }).then((s) => s.replace(/\s+/g, ' ').trim()).catch(() => '')
  const attr = (l, a) => l.getAttribute(a, { timeout: 4000 }).catch(() => null)

  // ── 1. 성실730 '내 근무': 지난번 70점 → 73점까지 숫자가 따라감 · 막대도 지난 자리에서 · 회사마다 보는 점수
  {
    const { ctx, p } = await mk(U1, { init: 70 })
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const card = p.locator('[data-xp-card]')
    await card.waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(400)
    const row = card.locator('[data-work-score]')
    ok('점수 73점 그대로 (모든 회사 합침)', (await attr(row, 'data-work-score')) === '73')
    // 카드가 화면에 들어올 때 따라가기 시작 (화면 밖에서 미리 끝나 버리지 않게)
    await row.scrollIntoViewIfNeeded().catch(() => {})
    await p.waitForTimeout(700)
    const seen = await p.evaluate(() => window.__seen)
    const k = seen.indexOf(70)
    const run = k < 0 ? [] : seen.slice(k)
    ok('숫자가 70에서 73까지 따라감 (화면에 보일 때)', run.length >= 3 && run[run.length - 1] === 73 && run.every((v, i) => i === 0 || v > run[i - 1]), JSON.stringify(seen))
    ok("'▲3' 그대로", (await txt(row.locator('[data-work-score-delta]'))) === '▲3')
    const bar = row.locator('[data-work-score-bar]')
    ok('막대 끝 자리 73%', (await bar.evaluate((el) => el.style.width).catch(() => '')) === '73%')
    ok('따라간 뒤 처음 차오름(grow)을 다시 안 함', await bar.evaluate((el) => !/animate-\[grow/.test(el.className) && getComputedStyle(el).animationName === 'none').catch(() => false))
    await card.locator('[data-xp-rules] summary').click()
    await p.waitForTimeout(450)
    const cos = card.locator('[data-score-cos]')
    const vals = await cos.locator('[data-score-co]').evaluateAll((els) => els.map((e) => e.getAttribute('data-score-co')))
    ok("'회사마다 보는 점수' 한 줄: 기록 많은 이 회사 82점 → 둘째730 60점", JSON.stringify(vals) === '["82","60"]', JSON.stringify(vals))
    const t = await txt(cos)
    ok('회사 이름은 짧게 ((주) 뺌) · 점수 글자', t.startsWith('회사마다 보는 점수') && t.includes('둘째730 60점') && !t.includes('(주)'), t)
    ok('긴 이름은 title에', (await attr(cos.locator('[data-score-co="60"]'), 'title')) === '(주)둘째730')
    ok('60점 글자에 점수 색 (배지와 같은 색 규칙)', await cos.locator('[data-score-co="60"] b').evaluate((el) => /text-(rose|amber|emerald)-/.test(el.className)).catch(() => false))
    ok('회사 하나는 한 덩어리로 줄바꿈 (nowrap)', await cos.locator('[data-score-co]').evaluateAll((els) => els.every((e) => getComputedStyle(e).whiteSpace === 'nowrap')))
    ok('내 근무 360px 옆으로 안 밀림 (접힌 칸 열어도)', await noSide(p))
    if (SHOTS) await card.screenshot({ path: `${SHOTS}/me-cos.png` }).catch(() => {})
    await ctx.close()
  }
  // ── 2. 움직임 줄이기: 숫자 바로 73 · 막대는 예전처럼
  {
    const { ctx, p } = await mk(U1, { init: 60, rm: true })
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.locator('[data-work-score]').waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(500)
    const seen = await p.evaluate(() => window.__seen)
    ok('움직임 줄이기면 숫자가 바로 73 (따라가지 않음)', JSON.stringify(seen) === '[73]', JSON.stringify(seen))
    ok("▲13은 그대로 보임", (await txt(p.locator('[data-work-score-delta]'))) === '▲13')
    await ctx.close()
  }
  // ── 3. 처음 보는 휴대폰: 따라가기 없음
  {
    const { ctx, p } = await mk(U1)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.locator('[data-work-score]').waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(500)
    ok('처음 볼 때는 숫자 따라가기 없음', JSON.stringify(await p.evaluate(() => window.__seen)) === '[73]')
    await ctx.close()
  }
  // ── 4. 한 회사에서만 일한 만점730: '회사마다 보는 점수' 줄 없음
  {
    const { ctx, p } = await mk(U2)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.locator('[data-xp-card]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('한 회사만이면 회사별 줄 없음', (await p.locator('[data-score-cos]').count()) === 0)
    ok('점수 100점', (await attr(p.locator('[data-work-score]'), 'data-work-score')) === '100')
    await ctx.close()
  }
  // ── 5. 관리자 지원자 탭 '성실한 순' = 배지 점수 순 (만점 100 → 성실 82 → 새내기 점수 없음)
  {
    const { ctx, p } = await mk(A, { admin: true, company: C1 })
    const order = async (q) => {
      await p.goto(`${D}/admin/jobs/${JN}?tab=apps${q}`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(400)
      return p.evaluate(() => {
        const names = ['만점730', '성실730', '새내기730']
        const out = []
        for (const el of document.querySelectorAll('[id^="app-"]')) {
          if (!el.offsetParent) continue
          const t = el.innerText
          const n = names.find((x) => t.includes(x))
          if (n && !out.includes(n)) out.push(n)
        }
        return out
      })
    }
    const byTime = await order('')
    ok('지원순은 지원한 차례 그대로 (새내기 → 성실 → 만점)', JSON.stringify(byTime) === '["새내기730","성실730","만점730"]', JSON.stringify(byTime))
    const byRel = await order('&sort=reliable')
    ok("'성실한 순' = 배지 점수 순 (만점 100 → 성실 82 → 점수 없는 새내기)", JSON.stringify(byRel) === '["만점730","성실730","새내기730"]', JSON.stringify(byRel))
    const badge = await p.evaluate(() => [...document.querySelectorAll('[data-score-text]')].filter((e) => e.offsetParent).map((e) => e.getAttribute('data-score-text')))
    ok('배지 점수도 같은 순서 (100 → 82)', badge.length >= 2 && /100/.test(badge[0]) && /82/.test(badge[1]), JSON.stringify(badge))
    ok('지원자 탭 360px 옆으로 안 밀림', await noSide(p))
    await ctx.close()
  }
  // ── 6. 다른 회사(둘째730) 관리자로 보면 성실730 점수는 그 회사 기록만 (60점) — 회사 자료 분리
  {
    const { ctx, p } = await mk(A, { admin: true, company: C2 })
    await p.goto(`${D}/admin/workers/${U1}`, { waitUntil: 'networkidle' })
    const chip = p.locator('[data-worker-score]').first()
    ok('둘째730 관리자: 성실730 60점 (우리 회사 82점·합친 73점 안 섞임)', /60/.test(await txt(chip)), await txt(chip))
    await ctx.close()
  }
  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  await clean()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})()
