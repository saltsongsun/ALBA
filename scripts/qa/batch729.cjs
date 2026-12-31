// ✏️ 사용자 요청 2027-01-01 "점수도 넣어서 레벨시스템 고도화해줘" 새 파일
// 성실 점수 (100점 만점 · 출근 60점 + 정시 40점 · 귀가 조치 −10 · 기록 3일부터) — 레벨(경험치)과 따로 셈
//   근무자 '내 근무' 레벨 카드: 점수 줄 (숫자 · 막대 · 등급 · 출근/정시 한 줄 · 올리는 방법 한 줄 · 지난번보다 ▲▼) · 3일 전이면 'n/3'
//   관리자: 근무자 목록 레벨 배지 옆 점수(::after) · '성실 점수 높은 순' 정렬 · 근무자 상세 '성실 n점' 칩 — 이 회사 기록만
//   360px 옆으로 안 밀림 · 움직임 줄이기면 멈춤 · 자바스크립트 오류 없음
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x7290000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const [U1, U2, U3] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const [JA, J2] = [1, 2].map((n) => id('cccccccc', n))
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  // 목록에서 읽은 줄에는 묶여 온 공고·사람(job·user)이 들어 있어 빼고 복사 (안 빼면 새 줄도 옛 공고를 가리킴)
  const { job: _wj, user: _wu, ...wa } = (await rest(`applications?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { job: _tj, user: _tu, ...wAtt } = (await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { applications: _a, company: _c, ...jobBase } = j0
  const clean = async () => {
    for (const u of [U1, U2, U3]) { await rest(`attendance?user_id=eq.${u}`, 'DELETE'); await rest(`applications?user_id=eq.${u}`, 'DELETE') }
    for (const j of [JA, J2]) await rest(`jobs?id=eq.${j}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C2}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    for (const u of [U1, U2, U3]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째729', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ7291', created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: A, role: 'owner' })
  const jobRow = {
    [JA]: { ...jobBase, id: JA, company_id: C1, title: '점수729 행사', start_date: kday(-6), end_date: kday(-1), start_time: '09:00:00', end_time: '18:00:00', day_times: null, status: 'closed', created_at: at },
    [J2]: { ...jobBase, id: J2, company_id: C2, title: '둘째729 행사', start_date: kday(-9), end_date: kday(-7), start_time: '09:00:00', end_time: '18:00:00', day_times: null, status: 'closed', created_at: at },
  }
  for (const j of [JA, J2]) await rest('jobs', 'POST', jobRow[j])
  for (const [u, n] of [[U1, '성실729'], [U2, '만점729'], [U3, '새내기729']]) await rest('users', 'POST', { ...uw, id: u, name: n, phone: null, emergency_phone: null, created_at: at })
  let an = 0
  const app = (u, job, co, dates = null) => rest('applications', 'POST', { ...wa, id: id('11111111', ++an), user_id: u, job_id: job, company_id: co, status: 'approved', available_dates: dates, job: jobRow[job], created_at: at })
  await app(U1, JA, C1)
  await app(U2, JA, C1)
  await app(U3, JA, C1, [kday(-1)])
  await app(U1, J2, C2, [kday(-9), kday(-8), kday(-7)])
  let tn = 0
  // late = 10:00 KST 출근 (시작 09:00보다 60분 늦음) · 아니면 09:00 KST 정시
  const att = (u, job, co, n, late = false) =>
    rest('attendance', 'POST', { ...wAtt, id: id('eeeeeeee', ++tn), user_id: u, job_id: job, company_id: co, work_date: kday(n), clock_in: new Date(`${kday(n)}T${late ? '10' : '09'}:00:00+09:00`).toISOString(), clock_out: new Date(`${kday(n)}T18:00:00+09:00`).toISOString(), sched_start: '09:00:00', sched_end: '18:00:00', note: null, paid: false, job: jobRow[job], created_at: at })
  // 성실729 (이 회사): 6일 중 5일 출근 (−2일 노쇼) · 지각 1번 → 출근 5/6 · 정시 4/5 → 82점
  for (const n of [-6, -5, -4, -1]) await att(U1, JA, C1, n)
  await att(U1, JA, C1, -3, true)
  // 만점729: 6일 모두 정시 → 100점 (−2일에 출퇴근을 받았다는 표시도 됨)
  for (const n of [-6, -5, -4, -3, -2, -1]) await att(U2, JA, C1, n)
  // 새내기729: 1일 → 점수 없음 (1/3)
  await att(U3, JA, C1, -1)
  // 성실729 (다른 회사 둘째729): 3일 모두 지각 → 둘째729 관리자에게는 60점 · 우리 회사 점수에는 안 섞임 · 본인 화면은 합쳐서 73점
  for (const n of [-9, -8, -7]) await att(U1, J2, C2, n, true)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, rm = false, admin = false, w = 360, init } = {}) => {
    const ctx = await b.newContext({ viewport: { width: w, height: 740 }, deviceScaleFactor: 2, isMobile: w < 500, hasTouch: w < 500, locale: 'ko-KR', reducedMotion: rm ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (init != null) await ctx.addInitScript((v) => { try { if (!sessionStorage.getItem('seed729')) { localStorage.setItem('work-score-seen', v); sessionStorage.setItem('seed729', '1') } } catch {} }, String(init))
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }]
    if (admin) cks.push({ name: 'alba_roster', value: roster(uid), url: D })
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const noSide = async (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
  const txt = (l) => l.innerText({ timeout: 4000 }).then((s) => s.replace(/\s+/g, ' ').trim()).catch(() => '')
  const attr = (l, a) => l.getAttribute(a, { timeout: 4000 }).catch(() => null)

  // ── 1. 근무자 '내 근무' — 성실729 (모든 회사 기록 합침: 출근 8/9 · 정시 4/8 → 73점 · 보통이에요)
  {
    const { ctx, p } = await mk(U1, { init: 70 })
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const card = p.locator('[data-xp-card]')
    await card.waitFor({ timeout: 15000 }).catch(() => {})
    const row = card.locator('[data-work-score]')
    ok("레벨 숫자는 '경험치 n' (점수와 헷갈리지 않게)", /^경험치 \d/.test(await txt(card.locator('[data-xp-num]'))), await txt(card.locator('[data-xp-num]')))
    ok('성실 점수 73점 · 보통이에요 (내 모든 회사 기록)', (await attr(row, 'data-work-score')) === '73' && (await attr(row, 'data-tone')) === 'ok' && (await txt(row.locator('[data-work-score-grade]'))) === '보통이에요', `${await attr(row, 'data-work-score')} ${await attr(row, 'data-tone')}`)
    ok("한 줄 설명 '확정 9일 중 8일 출근 · 정시 4번'", (await txt(row.locator('[data-work-score-detail]'))) === '확정 9일 중 8일 출근 · 정시 4번', await txt(row.locator('[data-work-score-detail]')))
    ok("노쇼가 있으면 '못 가요' 안내 한 줄", (await txt(row.locator('[data-work-score-tip]'))).includes('못 가요'), await txt(row.locator('[data-work-score-tip]')))
    ok("지난번 70점 → '▲3' 톡", (await txt(row.locator('[data-work-score-delta]'))) === '▲3', await txt(row.locator('[data-work-score-delta]')))
    ok('막대: meter 73 · 0~100', (await attr(row.locator('[role=meter]'), 'aria-valuenow')) === '73' && (await attr(row.locator('[role=meter]'), 'aria-valuemax')) === '100')
    ok('점수 줄 한 줄 (360px)', await row.locator('p').first().evaluate((el) => el.getBoundingClientRect().height < 30).catch(() => false))
    ok('설명·안내 줄 안 잘림 (360px)', await row.locator('[data-work-score-detail], [data-work-score-tip]').evaluateAll((els) => els.length === 2 && els.every((e) => e.scrollWidth <= e.clientWidth + 1)).catch(() => false))
    ok('내 근무 360px 옆으로 안 밀림', await noSide(p))
    if (SHOTS) await card.screenshot({ path: `${SHOTS}/me-score.png` }).catch(() => {})
    await card.locator('[data-xp-rules] summary').click()
    await p.waitForTimeout(450)
    ok("접힌 칸 제목 '경험치·점수 얻는 법'", (await txt(card.locator('[data-xp-rules] summary'))).includes('경험치·점수 얻는 법'), await txt(card.locator('[data-xp-rules] summary')))
    ok('경험치 얻는 법 6가지 그대로', (await card.locator('[data-xp-rules] li').count()) === 6)
    const rule = await txt(card.locator('[data-score-rule]'))
    ok("점수 셈 방법 '출근 60점 + 정시 40점 (100점 만점) · 레벨과 따로'", rule.includes('출근 60점') && rule.includes('정시 출근 40점') && rule.includes('100점 만점') && rule.includes('레벨과 따로'), rule)
    if (SHOTS) await card.screenshot({ path: `${SHOTS}/me-score-rules.png` }).catch(() => {})
    await p.reload({ waitUntil: 'networkidle' })
    await card.waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(300)
    ok('같은 점수면 다시 열어도 ▲▼ 없음', (await row.locator('[data-work-score-delta]').count()) === 0)
    await p.evaluate(() => localStorage.setItem('work-score-seen', '76'))
    await p.reload({ waitUntil: 'networkidle' })
    await card.waitFor({ timeout: 15000 }).catch(() => {})
    ok("지난번 76점 → '▼3'", (await txt(row.locator('[data-work-score-delta]'))) === '▼3', await txt(row.locator('[data-work-score-delta]')))
    ok('▲▼는 빨강/초록 글씨만 (작게)', await row.locator('[data-work-score-delta]').evaluate((el) => /text-rose-500/.test(el.className) && parseFloat(getComputedStyle(el).fontSize) <= 12).catch(() => false))
    await ctx.close()
  }
  // 처음 보는 휴대폰: ▲▼ 없음
  {
    const { ctx, p } = await mk(U1)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.locator('[data-work-score]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('처음 볼 때는 ▲▼ 없음 · 숫자만 기억', (await p.locator('[data-work-score-delta]').count()) === 0 && (await p.evaluate(() => localStorage.getItem('work-score-seen'))) === '73')
    await ctx.close()
  }
  // 움직임 줄이기: 막대·톡 멈춤
  {
    const { ctx, p } = await mk(U1, { rm: true, init: 60 })
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.locator('[data-work-score]').waitFor({ timeout: 15000 }).catch(() => {})
    // ✏️ 정기 개선 2027-01-01 03:35: 막대 안 '다음 근무' 연한 칸(data-work-score-ghost)은 빼고 셈 (그 칸의 움직임 줄이기는 batch732에서 확인) — 예전: '[data-work-score] [role=meter] > span, [data-work-score-delta]'
    const dur = await p.locator('[data-work-score] [role=meter] > span:not([data-work-score-ghost]), [data-work-score-delta]').evaluateAll((els) => els.map((e) => parseFloat(getComputedStyle(e).animationDuration)))
    ok('움직임 줄이기면 막대·▲ 움직임 없음', dur.length === 2 && dur.every((d) => d < 0.01), JSON.stringify(dur))
    await ctx.close()
  }
  // 만점729: 100점 · 최고예요 · 안내 줄 없음
  {
    const { ctx, p } = await mk(U2)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const row = p.locator('[data-work-score]')
    await row.waitFor({ timeout: 15000 }).catch(() => {})
    ok('만점: 100점 · 최고예요 · 안내 줄 없음', (await attr(row, 'data-work-score')) === '100' && (await txt(row.locator('[data-work-score-grade]'))) === '최고예요' && (await row.locator('[data-work-score-tip]').count()) === 0)
    ok("만점 한 줄 설명 '확정 6일 중 6일 출근 · 정시 6번'", (await txt(row.locator('[data-work-score-detail]'))) === '확정 6일 중 6일 출근 · 정시 6번', await txt(row.locator('[data-work-score-detail]')))
    await ctx.close()
  }
  // 새내기729: 기록 1일 → '근무 3번 하면 생겨요 · 1/3'
  {
    const { ctx, p } = await mk(U3)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const none = p.locator('[data-work-score="none"]')
    await none.waitFor({ timeout: 15000 }).catch(() => {})
    ok("기록 3일 전: '근무 3번 하면 생겨요' · 1/3", (await txt(none)).includes('근무 3번 하면 생겨요') && (await txt(none.locator('[data-work-score-base]'))) === '1/3', await txt(none))
    ok('3일 전 줄 한 줄 (360px)', await none.evaluate((el) => el.getBoundingClientRect().height < 40).catch(() => false))
    if (SHOTS) await p.locator('[data-xp-card]').screenshot({ path: `${SHOTS}/me-none.png` }).catch(() => {})
    await ctx.close()
  }

  // ── 2. 관리자 근무자 목록 (이 회사 기록만)
  {
    const { ctx, p } = await mk(A, { admin: true, company: C1 })
    const names = () => p.locator('div.stagger.lg\\:hidden a[href^="/admin/workers/"]:not([data-roster-noaccount])').evaluateAll((els) => els.map((e) => e.textContent.trim()))
    const ours = (l) => l.filter((n) => ['성실729', '만점729', '새내기729'].includes(n))
    const card = (n) => p.locator('div.stagger.lg\\:hidden .card', { has: p.locator('a', { hasText: n }) }).first()
    await p.goto(`${D}/admin/workers?s=score`, { waitUntil: 'networkidle' })
    await p.locator('[data-sort-select]').waitFor({ timeout: 15000 }).catch(() => {})
    ok("정렬에 '성실 점수 높은 순'", (await p.locator('[data-sort-select] select').inputValue().catch(() => '')) === 'score' && (await txt(p.locator('[data-sort-select] select option[value=score]'))) === '성실 점수 높은 순')
    const order = ours(await names())
    ok('성실 점수 높은 순: 100 → 82 → 점수 없음', JSON.stringify(order) === JSON.stringify(['만점729', '성실729', '새내기729']), JSON.stringify(order))
    const b1 = card('성실729').locator('[data-level]')
    ok("배지 글자는 'Lv.n' 그대로 · 점수 82는 옆에 (우리 회사 기록만)", /^Lv\.\d$/.test(await txt(b1)) && (await attr(b1, 'data-score')) === '82', `${await txt(b1)} ${await attr(b1, 'data-score')}`)
    ok("배지 옆 '· 82점' 글씨", (await b1.evaluate((el) => getComputedStyle(el, '::after').content).catch(() => '')).includes('82점'))
    ok('배지 길게 누르면 출근·정시 기록', ((await attr(b1, 'title')) || '').includes('성실 82점 (출근 5/6일 · 정시 4/5)'), await attr(b1, 'title'))
    ok('만점 배지 data-score 100 · 새내기는 점수 없음', (await attr(card('만점729').locator('[data-level]'), 'data-score')) === '100' && (await attr(card('새내기729').locator('[data-level]'), 'data-score')) === null)
    ok('배지 한 줄 · 목록 360px 옆으로 안 밀림', (await b1.evaluate((el) => el.getClientRects().length === 1).catch(() => false)) && (await noSide(p)))
    if (SHOTS) await card('성실729').screenshot({ path: `${SHOTS}/roster-card.png` }).catch(() => {})

    // ── 3. 근무자 상세 '성실 82점' 칩 (레벨 칩 바로 뒤)
    await p.goto(`${D}/admin/workers/${U1}`, { waitUntil: 'networkidle' })
    const chip = p.locator('[data-worker-score]')
    await chip.waitFor({ timeout: 15000 }).catch(() => {})
    ok("상세 '성실 82점' 칩 · 보통", (await txt(chip)) === '성실 82점' && (await attr(chip, 'data-tone')) === 'ok', await txt(chip))
    ok('레벨 칩 바로 뒤', await chip.evaluate((el) => !!el.previousElementSibling?.hasAttribute('data-level')).catch(() => false))
    ok("길게 누르면 셈 방법 · '우리 회사 기록만'", ((await attr(chip, 'title')) || '').includes('100점 만점') && ((await attr(chip, 'title')) || '').includes('우리 회사 기록만'))
    ok('다른 회사(둘째729) 지각 3번은 안 섞임', !(await txt(p.locator('[data-worker-record]'))).includes('지각 4'), await txt(p.locator('[data-worker-record]')))
    ok('상세 360px 옆으로 안 밀림', await noSide(p))
    if (SHOTS) await p.locator('[data-worker-rel]').screenshot({ path: `${SHOTS}/worker-rel.png` }).catch(() => {})
    await p.goto(`${D}/admin/workers/${U3}`, { waitUntil: 'networkidle' })
    await p.locator('[data-worker-rel]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('기록 1일 근무자는 점수 칩 없음', (await p.locator('[data-worker-score]').count()) === 0)
    await ctx.close()
  }
  // 둘째729 관리자로 보면: 그 회사 기록만 → 60점 (조금 더 힘내요)
  {
    const { ctx, p } = await mk(A, { admin: true, company: C2 })
    await p.goto(`${D}/admin/workers/${U1}`, { waitUntil: 'networkidle' })
    const chip = p.locator('[data-worker-score]')
    await chip.waitFor({ timeout: 15000 }).catch(() => {})
    ok('다른 회사 화면은 그 회사 기록만: 60점 · 빨강', (await txt(chip)) === '성실 60점' && (await attr(chip, 'data-tone')) === 'low', await txt(chip))
    await ctx.close()
  }
  // 움직임 줄이기: 상세 칩 톡 멈춤
  {
    const { ctx, p } = await mk(A, { admin: true, company: C1, rm: true })
    await p.goto(`${D}/admin/workers/${U1}`, { waitUntil: 'networkidle' })
    await p.locator('[data-worker-score]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('움직임 줄이기면 칩 톡 없음', await p.locator('[data-worker-score]').evaluate((el) => parseFloat(getComputedStyle(el).animationDuration) < 0.01).catch(() => false))
    await ctx.close()
  }

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  if (!process.env.KEEP729) await clean()
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})().catch(async (e) => { console.error(e); process.exit(1) })
