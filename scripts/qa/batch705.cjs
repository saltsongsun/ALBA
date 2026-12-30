// 기능 · 근무자 정보(관리자) '내 다른 회사' 줄마다 '›' — 누르면 그 회사로 바꾸고 같은 사람 화면으로 (switchCompany open=/admin/workers/<id>)
//   서버는 소속 회사인지 다시 확인 · 그 회사에 지원했거나 소속된 사람일 때만 그 사람 화면 (workerInCompany) · 아니면 그 회사 근무자 목록
//   남의 회사로 바꿔 보내면 '들어갈 수 없는 회사예요.' · 이 회사만 맡은 관리자·최고 관리자에겐 줄도 버튼도 없음 · 줄 글자·높이 그대로
// 디자인 · 공고 '하루 시간 띠' '지금' 바늘이 아래 시각 글자 줄로 안 내려옴 (-bottom-0.5) · 겹치는 시각 글자만 0.2초에 흐리게 (움직임 줄이기면 바로)
// ✏️ 정기 개선 2026-12-31 00:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x7050000 + n).toString(16).padStart(12, '0')}`
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
// C2·C3: 둘째·셋째 회사 · N: C1·C2·C3 관리자 · K: C1만 · P: 세 회사에서 일한 근무자 · Q: C1에서만 일한 근무자 · X: 남의 회사(C9)
const [C2, C3, C9] = [1, 2, 9].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const [P, Q] = [1, 2].map((n) => id('bbbbbbbb', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName = { [C1]: c1.company_name, [C2]: '둘째705', [C3]: '셋째705', [C9]: '남의705' }
  const clean = async () => {
    for (const u of [P, Q]) { await rest(`applications?user_id=eq.${u}`, 'DELETE'); await rest(`attendance?user_id=eq.${u}`, 'DELETE') }
    for (const n of [1, 2, 3, 4]) await rest(`jobs?id=eq.${id('cccccccc', n)}`, 'DELETE')
    for (const co of [C2, C3, C9]) { await rest(`company_members?company_id=eq.${co}`, 'DELETE'); await rest(`companies?id=eq.${co}`, 'DELETE') }
    for (const u of [N, K]) await rest(`company_members?user_id=eq.${u}`, 'DELETE')
    for (const u of [P, Q, N, K]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  for (const [k, co] of [C2, C3, C9].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, seal_image: null, business_no: null, join_code: `ZZZZ705${k}`, created_at: at })
  for (const [u, n] of [[N, '세회사705'], [K, '한회사705']]) await rest('users', 'POST', { ...ua, id: u, name: n, phone: null, is_super: false })
  for (const [co, u, role] of [[C1, N, 'admin'], [C2, N, 'admin'], [C3, N, 'owner'], [C1, K, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: u, role, created_at: at })
  for (const [u, n] of [[P, '칠공오'], [Q, '칠공오큐']]) await rest('users', 'POST', { ...uw, id: u, name: n, phone: null, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const days = { 1: addDays(today, -20), 2: addDays(today, -6), 3: addDays(today, -12), 4: addDays(today, -9) } // 목록은 최근 순 → 둘째(6일 전) · 셋째(12일 전)
  const jobs = [[1, C1, P], [2, C2, P], [3, C3, P], [4, C1, Q]]
  for (const [n, co, u] of jobs) {
    const jid = id('cccccccc', n), d = days[n]
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: coName[co] }, title: `행사705-${n}`, status: 'closed', start_date: d, end_date: d, start_time: '10:00:00', end_time: '14:00:00', day_times: null, headcount: 3, pay_day: null, required_docs: [] })
    const [full] = await rest(`jobs?id=eq.${jid}`)
    await rest('applications', 'POST', { id: id('11111111', n), company_id: co, job_id: jid, user_id: u, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full })
    await rest('attendance', 'POST', { id: id('eeeeeeee', n), company_id: co, job_id: jid, user_id: u, work_date: d, clock_in: kst(d, '10:00'), clock_out: kst(d, '14:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app', confirmed: true, paid: true, paid_at: at, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, rm = false, admin = true } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: rm ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    const cks = []
    if (uid) { cks.push({ name: 'alba_session', value: cookie(uid), url: D }); if (admin) cks.push({ name: 'alba_roster', value: roster(uid), url: D }) }
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    if (cks.length) await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const openWorker = async (p, who = P) => {
    await p.goto(`${D}/admin/workers/${who}`, { waitUntil: 'networkidle' })
    await p.locator('[data-worker-rel]').first().waitFor({ timeout: 15000 }).catch(() => {})
  }
  const openList = async (p) => {
    const chip = p.locator('[data-worker-other]')
    if (!(await chip.count())) return false
    if (await p.locator('[data-worker-other-list]').count()) return true
    await chip.click()
    await p.locator('[data-worker-other-list]').waitFor({ timeout: 3000 }).catch(() => {})
    await p.waitForTimeout(300)
    return true
  }
  const coCookie = async (ctx) => (await ctx.cookies()).filter((c) => c.name === 'hw_company').map((c) => c.value)
  try {
    // ── 1) N이 C1에서 P 화면: 줄마다 '›' 버튼 · 줄 글자·높이 그대로
    {
      const { ctx, p } = await mk(N, { company: C1 })
      await openWorker(p)
      ok('1 칩 보임 (내 다른 회사 2곳)', (await p.locator('[data-worker-other]').getAttribute('data-worker-other').catch(() => '')) === '2')
      await openList(p)
      const rows = await p.locator('[data-worker-other-row]').evaluateAll((els) => els.map((li) => {
        const go = li.querySelector('[data-worker-other-go]')
        const list = li.closest('[data-worker-other-list]').getBoundingClientRect()
        return { text: li.innerText.replace(/\s+/g, ' ').trim(), h: li.getBoundingClientRect().height, go: !!go, label: go?.getAttribute('aria-label') ?? '', type: go?.getAttribute('type') ?? '', inList: [...li.children].filter((c) => c.tagName === 'SPAN').every((s) => s.getBoundingClientRect().right <= list.right + 0.5), goIn: go ? go.getBoundingClientRect().right <= list.right + 8 : false, company: li.querySelector('input[name="company"]')?.value ?? '', open: li.querySelector('input[name="open"]')?.value ?? '' }
      }))
      ok('1 줄 2개 · 줄마다 버튼 (submit)', rows.length === 2 && rows.every((r) => r.go && r.type === 'submit'), JSON.stringify(rows.map((r) => [r.go, r.type])))
      ok("1 줄 글자 그대로 ('둘째705 근무 1일 · 마지막 …' — 버튼 글자 없음)", /^둘째705 근무 1일 · 마지막 \d+\/\d+$/.test(rows[0]?.text ?? '') && /^셋째705 근무 1일 · 마지막 \d+\/\d+$/.test(rows[1]?.text ?? ''), JSON.stringify(rows.map((r) => r.text)))
      ok("1 버튼 이름 '둘째705로 바꿔서 이 사람 보기' (받침 따라 로/으로)", rows[0]?.label === '둘째705로 바꿔서 이 사람 보기' && rows[1]?.label === '셋째705로 바꿔서 이 사람 보기', JSON.stringify(rows.map((r) => r.label)))
      ok('1 보낼 값: 그 회사 · 같은 사람 화면', rows[0]?.company === C2 && rows[1]?.company === C3 && rows.every((r) => r.open === `/admin/workers/${P}`))
      ok('1 줄 한 줄 (26px 안) · 글자·버튼 목록 안', rows.every((r) => r.h < 26 && r.inList && r.goIn), JSON.stringify(rows.map((r) => [Math.round(r.h), r.inList, r.goIn])))
      ok('1 360px 옆으로 안 넘침', await noSide(p))
      const tr = await p.locator('[data-worker-other-go]').first().evaluate((e) => getComputedStyle(e).transitionDuration)
      ok('1 누름 색 0.15초', tr === '0.15s', tr)
      if (SHOTS) {
        await p.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
        await p.locator('[data-worker-other-list]').scrollIntoViewIfNeeded()
        await p.waitForTimeout(300)
        const bx = await p.locator('[data-worker-other-list]').boundingBox()
        if (bx) await p.screenshot({ path: `${SHOTS}/705-other-go.png`, clip: { x: 0, y: Math.max(0, bx.y - 90), width: 360, height: Math.min(300, bx.height + 120) } })
      }
      // ── 2) 둘째 줄 누름 → 둘째705로 바뀌고 같은 사람 화면
      await p.route((u) => u.pathname === `/admin/workers/${P}`, async (route) => {
        if (route.request().method() === 'POST') await new Promise((r) => setTimeout(r, 1200))
        await route.continue()
      })
      const go = p.locator('[data-worker-other-go]').first()
      await go.click()
      await p.waitForTimeout(350)
      ok('2 누르는 동안 도는 표시 · 버튼 잠김', (await go.locator('svg.animate-spin').count()) === 1 && (await go.isDisabled()))
      await p.waitForURL((u) => u.searchParams.get('m')?.includes('바꿨어요'), { timeout: 15000 }).catch(() => {})
      await p.waitForTimeout(500)
      const u2 = new URL(p.url())
      ok('2 같은 사람 화면으로 (/admin/workers/P)', u2.pathname === `/admin/workers/${P}`, u2.pathname)
      ok('2 회사 쿠키 = 둘째705', (await coCookie(ctx)).includes(C2), JSON.stringify(await coCookie(ctx)))
      ok("2 안내 '둘째705 화면으로 바꿨어요'", one(await p.textContent('body')).includes('둘째705 화면으로 바꿨어요'))
      ok('2 둘째에서 본 칩: 우리 회사·셋째 (둘째는 빠짐)', !(await p.locator('[data-worker-other-row]').allInnerTexts()).some((t) => t.startsWith('둘째705')))
      await p.unroute((u) => u.pathname === `/admin/workers/${P}`)
      // ── 3) 그 회사와 관계없는 사람으로 바꿔 보내면 그 회사 근무자 목록 (남의 회사 사람 화면 안 열림)
      await openList(p)
      await p.evaluate((q) => { const f = [...document.querySelectorAll('[data-worker-other-row] form')].find((x) => x.querySelector('input[name="company"]')); f.querySelector('input[name="open"]').value = `/admin/workers/${q}` }, Q)
      const targetCo = await p.locator('[data-worker-other-row] input[name="company"]').first().inputValue()
      await p.locator('[data-worker-other-go]').first().click()
      await p.waitForURL((u) => u.searchParams.get('m')?.includes('바꿨어요'), { timeout: 15000 }).catch(() => {})
      await p.waitForTimeout(400)
      const u3 = new URL(p.url())
      ok('3 관계없는 사람이면 그 회사 근무자 목록으로 (그 사람 화면 아님)', targetCo !== C1 ? u3.pathname === '/admin/workers' : true, `${u3.pathname} ${targetCo === C1 ? 'C1' : targetCo === C3 ? 'C3' : '?'}`)
      // ── 4) 남의 회사(C9)로 바꿔 보내면 막힘
      await openWorker(p)
      await openList(p)
      const before = await coCookie(ctx)
      await p.evaluate((c9) => { document.querySelector('[data-worker-other-row] input[name="company"]').value = c9 }, C9)
      await p.locator('[data-worker-other-go]').first().click()
      await p.waitForURL((u) => u.searchParams.get('m')?.includes('들어갈 수 없는'), { timeout: 15000 }).catch(() => {})
      await p.waitForTimeout(400)
      ok("4 남의 회사로는 못 바꿈 · '들어갈 수 없는 회사예요.'", !(await coCookie(ctx)).includes(C9) && one(await p.textContent('body')).includes('들어갈 수 없는 회사예요'), JSON.stringify({ before: before.length, after: await coCookie(ctx) }))
      await ctx.close()
    }
    // ── 5) 이 회사만 맡은 K · 최고 관리자 · 근무자 본인: 버튼 없음
    {
      const { ctx, p } = await mk(K, { company: C1 })
      await openWorker(p)
      ok('5 K(C1만): 칩·버튼 없음 · 둘째705 이름 없음', (await p.locator('[data-worker-other]').count()) === 0 && (await p.locator('[data-worker-other-go]').count()) === 0 && !(await p.content()).includes('둘째705'))
      await ctx.close()
      const s = await mk(A, { company: C1 })
      await openWorker(s.p)
      ok('5 최고 관리자(둘러보기): 칩·버튼 없음', (await s.p.locator('[data-worker-other]').count()) === 0 && (await s.p.locator('[data-worker-other-go]').count()) === 0)
      await s.ctx.close()
    }
    // ── 6) 움직임 줄이기: 버튼 전환 없음
    {
      const { ctx, p } = await mk(N, { company: C1, rm: true })
      await openWorker(p)
      await openList(p)
      const tr = await p.locator('[data-worker-other-go]').first().evaluate((e) => parseFloat(getComputedStyle(e).transitionDuration)).catch(() => 9)
      ok('6 움직임 줄이기: 버튼 전환 없음', tr < 0.01, String(tr))
      await ctx.close()
    }
    // ── 7) 공고 '지금' 바늘: 시각 글자 줄로 안 내려옴 · 겹치는 글자만 흐림 (0.2초)
    for (const rm of [false, true]) {
      const { ctx, p } = await mk(null, { rm })
      await p.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
      const nd = p.locator('[data-day-bar] [data-now-needle]')
      await nd.waitFor({ state: 'attached', timeout: 8000 }).catch(() => {})
      await p.waitForTimeout(400)
      const s = (await nd.count()) ? await nd.evaluate((e) => {
        const bar = e.closest('[data-day-bar]')
        const r = e.getBoundingClientRect()
        const ticks = [...bar.querySelectorAll('[data-day-tick]')].map((t) => { const b = t.getBoundingClientRect(); return { i: t.dataset.dayTick, top: b.top, hit: r.left - 2 < b.right && r.right + 2 > b.left, op: Number(getComputedStyle(t).opacity), tr: getComputedStyle(t).transitionDuration, text: t.textContent } })
        return { bottom: r.bottom, near: e.getAttribute('data-near-tick'), hm: e.getAttribute('data-now-needle'), ticks }
      }) : null
      if (!rm) {
        ok('7 바늘 있음 (오늘 행사)', !!s, s?.hm ?? '')
        ok('7 시각 글자 5개 그대로 (0시~24시)', s?.ticks.map((t) => t.text).join(',') === '0시,6시,12시,18시,24시', JSON.stringify(s?.ticks.map((t) => t.text)))
        ok('7 바늘 아래 끝이 시각 글자 줄 위에서 멈춤', !!s && s.bottom <= Math.min(...s.ticks.map((t) => t.top)) + 0.5, s && `${s.bottom.toFixed(1)} vs ${Math.min(...s.ticks.map((t) => t.top)).toFixed(1)}`)
        ok('7 겹치는 글자만 흐림 · 나머지 그대로', !!s && s.ticks.every((t) => (t.hit ? t.op < 0.5 : t.op === 1)) && (s.ticks.some((t) => t.hit) ? s.near === s.ticks.find((t) => t.hit).i : s.near === null), JSON.stringify(s && { hm: s.hm, near: s.near, t: s.ticks.map((t) => [t.text, t.hit, t.op]) }))
        ok('7 흐려짐 0.2초', !!s && s.ticks.every((t) => t.tr === '0.2s'), s?.ticks[0]?.tr)
        ok('7 360px 옆으로 안 넘침 (공고)', await noSide(p))
        if (SHOTS && s) {
          await p.addStyleTag({ content: '[data-bottom-nav]{visibility:hidden!important}' })
          await p.locator('[data-day-bar]').scrollIntoViewIfNeeded()
          await p.waitForTimeout(300)
          const bx = await p.locator('[data-day-bar]').boundingBox()
          if (bx) await p.screenshot({ path: `${SHOTS}/705-needle.png`, clip: { x: 0, y: Math.max(0, bx.y - 60), width: 360, height: bx.height + 100 } })
        }
      } else {
        ok('7 움직임 줄이기: 흐려짐 전환 없음 (겹치면 바로 흐림)', !!s && s.ticks.every((t) => parseFloat(t.tr) < 0.01) && s.ticks.every((t) => (t.hit ? t.op < 0.5 : t.op === 1)), JSON.stringify(s?.ticks.map((t) => [t.tr, t.op])))
      }
      await ctx.close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', String(e?.message ?? e).slice(0, 300))
  } finally {
    await b.close()
    await clean()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
