// 묶음 518 (정기 개선 2026-12-09 02:35 KST)
// 기능 · 근무자 화면의 회사 줄을 '🏢 주식회사 ○○' → 첫 글자 표시 + 부르는 이름('○○')으로 (회사 설정 미리 보기 '근무자 목록·칩에는 짧게 보여요' 약속과 같게)
//   공고 목록 카드 · 공고 화면 맨 위 · 내 근무(오늘의 근무 · 확정 대기) · 지난 근무
//   360px에서 이름이 길어도 정작 부르는 이름이 보이고('주식회사 아주…'로 잘리지 않음) 옆 칩('✓ 확인된 회사')은 그대로 보임
//   '주식회사' 같은 법인 표시는 1px 안쪽 (읽어 주기·복사엔 전체 이름) · 길게 누르면 전체 이름(title)
// 디자인 · 공고 화면 맨 위 회사 첫 글자 표시가 열릴 때 0.25초 톡 (움직임 줄이기면 없음)
// node scripts/qa/batch518.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5180000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const LONG = '주식회사 아주아주아주아주긴이름의오일팔행사기획및운영상사', CORE = '아주아주아주아주긴이름의오일팔행사기획및운영상사'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

// 회사 칸 하나를 읽음: 부르는 이름 · 첫 글자 · 법인 표시 너비 · title · 이름이 잘렸는지 · 움직임
const readLabel = (loc) =>
  loc.first().evaluate((el) => {
    const mark = el.querySelector('[data-company-mark]'), name = mark?.nextElementSibling
    const legal = [...el.querySelectorAll('[data-legal]')].map((x) => Math.round(x.getBoundingClientRect().width * 10) / 10)
    const cs = mark ? getComputedStyle(mark) : null
    return {
      core: el.dataset.companyLabel, title: el.getAttribute('title'), mark: mark?.textContent?.trim(), legal,
      text: el.textContent?.replace(/\s+/g, ' ').trim(), cut: name ? name.scrollWidth > name.clientWidth + 1 : null,
      h: Math.round(el.getBoundingClientRect().height), anim: cs?.animationName, dur: cs?.animationDuration,
    }
  }).catch(() => null)

;(async () => {
  const today = kday(0), d3 = kday(3)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: LONG, verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5181', created_at: at })
  const jobs = [], apps = []
  const JL = id('cccccccc', 1)
  await rest('jobs', 'POST', { ...jb, id: JL, company_id: C2, company: { company_name: LONG, verified: true }, title: '긴 이름 회사 공고518', event_name: '오일팔 행사', status: 'open', start_date: d3, end_date: d3, start_time: '10:00:00', end_time: '17:00:00', pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
  jobs.push(JL)
  const [full] = await rest(`jobs?id=eq.${JL}`)
  const AP = id('eeeeeeee', 1)
  await rest('applications', 'POST', { id: AP, job_id: JL, company_id: C2, user_id: W, status: 'applied', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: null, created_at: at, job: full, user: { id: W, name: 'x', phone: '0' } })
  apps.push(AP)

  const b = await chromium.launch()
  const errs = []
  const mk = async (opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(W), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  try {
    const p = await mk()

    // ── 1. 공고 목록 카드
    await p.goto(`${D}/`, { waitUntil: 'networkidle' })
    const card = p.locator('a.card-link', { hasText: '긴 이름 회사 공고518' }).first()
    await card.waitFor({ timeout: 10000 }).catch(() => {})
    const cl = await readLabel(card.locator('[data-card-company] [data-company-label]'))
    ok("목록 카드: '🏢 주식회사 …' 대신 첫 글자 '아' + 부르는 이름", !!cl && cl.core === CORE && cl.mark === '아' && !(await card.innerText()).includes('🏢'), JSON.stringify(cl))
    ok("목록 카드: '주식회사'는 1px 안쪽 · 길게 누르면 전체 이름 · 읽어 주기엔 전체 이름", !!cl && cl.legal.length === 1 && cl.legal[0] <= 1 && cl.title === LONG && cl.text === `아${LONG}`, JSON.stringify(cl))
    // 이름이 길면 이름만 줄고 '✓ 확인된 회사'는 다 보임 (예전엔 줄 전체가 잘려 칩이 사라짐)
    const row = await card.locator('[data-card-company]').evaluate((el) => {
      const r = el.getBoundingClientRect(), chip = [...el.children].find((c) => c.textContent?.includes('확인된 회사'))
      const c = chip?.getBoundingClientRect()
      return { h: Math.round(r.height), right: r.right, chip: c ? { l: c.left, r: c.right, w: Math.round(c.width) } : null, chipFull: chip ? chip.scrollWidth <= chip.clientWidth + 1 : false }
    }).catch(() => null)
    ok("목록 카드: 이름이 길면 이름만 '…' · '✓ 확인된 회사' 칩은 줄 안에 다 보임 · 한 줄", !!row && cl?.cut === true && !!row.chip && row.chip.w >= 50 && row.chip.r <= row.right + 1 && row.chipFull && row.h < 22, JSON.stringify({ row, cut: cl?.cut }))
    // 우리 회사 카드: 짧은 이름 '테스트'
    const tc = await readLabel(p.locator('[data-card-company] [data-company-label="테스트"]'))
    ok("목록 카드(우리 회사): '테' + '테스트' (전체 이름은 title)", !!tc && tc.mark === '테' && tc.title === '주식회사 테스트' && tc.cut === false, JSON.stringify(tc))
    ok('목록 360px: 옆으로 안 밀림', await noSide(p))
    if (SHOTS) {
      await card.evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {})
      await p.waitForTimeout(200)
      const bx = await card.boundingBox()
      if (bx) await p.screenshot({ path: `${SHOTS}/home-card.png`, clip: { x: 0, y: Math.max(0, bx.y - 8), width: 360, height: Math.min(bx.height + 16, 260) } }).catch(() => {})
    }

    // ── 2. 공고 화면 맨 위
    await p.goto(`${D}/jobs/${JL}`, { waitUntil: 'networkidle' })
    const jl = await readLabel(p.locator('[data-company-line] [data-company-label]'))
    ok("공고 화면: 회사 줄 '아' + 부르는 이름 · 전체 이름 title · 🏢 없음", !!jl && jl.core === CORE && jl.mark === '아' && jl.title === LONG && !(await p.locator('[data-company-line]').innerText()).includes('🏢'), JSON.stringify(jl))
    ok('공고 화면: 첫 글자 표시 0.25초 톡', !!jl && jl.anim === 'pop' && jl.dur === '0.25s', JSON.stringify(jl))
    ok('공고 화면: 회사 줄을 누르면 그 회사 공고 모음 (그대로)', (await p.locator('[data-company-line]').getAttribute('href')) === `/?co=${C2}`)
    ok('공고 화면 360px: 회사 줄 한 줄 · 옆으로 안 밀림', !!jl && jl.h < 26 && (await noSide(p)), JSON.stringify(jl))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/job-head.png`, clip: { x: 0, y: 0, width: 360, height: 300 } }).catch(() => {})

    // ── 3. 내 근무: 오늘의 근무 · 확정 대기
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const tl = await p.locator('[data-today-company]').first().evaluate((el) => ({ h: Math.round(el.getBoundingClientRect().height), text: el.textContent?.replace(/\s+/g, ' ').trim() })).catch(() => null)
    const tlab = await readLabel(p.locator('[data-today-company] [data-company-label="테스트"]'))
    ok("오늘의 근무: '테' + '테스트' · 행사 이름은 그 뒤 · 한 줄", !!tl && !!tlab && tlab.mark === '테' && tl.text.includes('주식회사 테스트') && tl.text.includes('·') && tl.text.includes(base.event_name ?? '') && tl.h < 22, JSON.stringify({ tl, tlab }))
    const pl = await readLabel(p.locator('[data-me-company] [data-company-label]').filter({ hasText: CORE }))
    ok("확정 대기: 긴 이름 회사도 '아' + 부르는 이름 · 전체 이름 title", !!pl && pl.core === CORE && pl.mark === '아' && pl.title === LONG && pl.legal[0] <= 1, JSON.stringify(pl))
    ok('내 근무 360px: 회사 줄 모두 한 줄 · 옆으로 안 밀림', (await p.locator('[data-me-company]').evaluateAll((l) => l.every((e) => e.getBoundingClientRect().height < 22))) && (await noSide(p)))
    if (SHOTS) {
      const tc2 = p.locator('[data-today-card]').first()
      await tc2.scrollIntoViewIfNeeded().catch(() => {})
      const bx = await tc2.boundingBox()
      if (bx) await p.screenshot({ path: `${SHOTS}/me-today.png`, clip: { x: 0, y: Math.max(0, bx.y - 8), width: 360, height: 200 } }).catch(() => {})
      const pend = p.locator('[data-me-company]').filter({ hasText: CORE }).first()
      await pend.scrollIntoViewIfNeeded().catch(() => {})
      const pb = await pend.boundingBox()
      if (pb) await p.screenshot({ path: `${SHOTS}/me-pending.png`, clip: { x: 0, y: Math.max(0, pb.y - 60), width: 360, height: 180 } }).catch(() => {})
    }

    // ── 4. 지난 근무
    await p.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    const hl = await readLabel(p.locator(`[data-history-job="${J}"] [data-history-company] [data-company-label]`))
    ok("지난 근무: 회사 줄 '테' + '테스트' (위 회사 칩과 같게)", !!hl && hl.core === '테스트' && hl.mark === '테' && hl.title === '주식회사 테스트' && hl.legal[0] <= 1, JSON.stringify(hl))
    ok('지난 근무 360px: 옆으로 안 밀림', await noSide(p))
    if (SHOTS) {
      const row2 = p.locator(`[data-history-job="${J}"]`).first()
      await row2.scrollIntoViewIfNeeded().catch(() => {})
      const bx = await row2.boundingBox()
      if (bx) await p.screenshot({ path: `${SHOTS}/history.png`, clip: { x: 0, y: Math.max(0, bx.y - 8), width: 360, height: Math.min(bx.height + 16, 200) } }).catch(() => {})
    }
    await p.context().close()

    // ── 5. 움직임 줄이기
    const rm = await mk({ reducedMotion: 'reduce' })
    await rm.goto(`${D}/jobs/${JL}`, { waitUntil: 'networkidle' })
    const rl = await readLabel(rm.locator('[data-company-line] [data-company-label]'))
    ok('움직임 줄이기: 첫 글자 표시는 톡 없이 바로', !!rl && rl.anim === 'none' && rl.core === CORE, JSON.stringify(rl))
    await rm.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
