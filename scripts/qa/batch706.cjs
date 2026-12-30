// 묶음 706 (정기 개선 2026-12-31 01:35 KST)
// 기능 · 근무자 정보(관리자) '내 다른 회사 · 앞으로 14일 근무' 줄마다 '›' — 누르면 그 회사로 바꾸고 그 공고의 그날 화면
//   오늘 줄: /admin/jobs/<공고>?tab=att&date=<오늘> (출석 체크 탭) · 다른 날: ?tab=apps&day=<그날> (지원자 탭 그날만)
//   서버(switchCompany)가 내가 맡은 회사인지 · 그 회사 공고인지 다시 확인 → 남의 회사 '들어갈 수 없는 회사예요.' · 다른 회사 공고로 바꿔 보내면 공고로 안 감
//   줄 글자·높이 그대로 · 이 회사만 맡은 관리자에겐 상자도 버튼도 없음 · 저장 안 한 내용 있으면 첫 번째 누름은 멈춤
// 디자인 · 근무자 정보 '주민등록번호' 줄: 360px에서 '전체 보기' 버튼이 혼자 다음 줄로 떨어지지 않음 (가린 번호 글자 사이 살짝 좁힘 · 간격 6px)
// ✏️ 정기 개선 2026-12-31 01:35 새 파일
// node scripts/qa/batch706.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x7060000 + n).toString(16).padStart(12, '0')}`
// C2·C3: 둘째·셋째 회사 · C9: 남의 회사 · N: C1·C2·C3 관리자 · K: C1만 · P: 근무자
const [C2, C3, C9] = [1, 2, 9].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const P = id('bbbbbbbb', 1)
const JOBS = [1, 2, 3, 4].map((n) => id('cccccccc', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const day = (n) => addDays(today, n)
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName = { [C1]: c1.company_name, [C2]: '둘째706', [C3]: '셋째706', [C9]: '남의706' }
  const clean = async () => {
    await rest(`applications?user_id=eq.${P}`, 'DELETE'); await rest(`attendance?user_id=eq.${P}`, 'DELETE')
    for (const j of JOBS) await rest(`jobs?id=eq.${j}`, 'DELETE')
    for (const co of [C2, C3, C9]) { await rest(`company_members?company_id=eq.${co}`, 'DELETE'); await rest(`companies?id=eq.${co}`, 'DELETE') }
    for (const u of [N, K]) await rest(`company_members?user_id=eq.${u}`, 'DELETE')
    for (const u of [P, N, K]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  for (const [k, co] of [C2, C3, C9].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, seal_image: null, business_no: null, join_code: `ZZZZ706${k}`, created_at: at })
  for (const [u, n] of [[N, '세회사706'], [K, '한회사706']]) await rest('users', 'POST', { ...ua, id: u, name: n, phone: null, is_super: false })
  for (const [co, u, role] of [[C1, N, 'admin'], [C2, N, 'admin'], [C3, N, 'owner'], [C1, K, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: u, role, created_at: at })
  await rest('users', 'POST', { ...uw, id: P, name: '칠공육', phone: null, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const [pu] = await rest(`users?id=eq.${P}`)
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  // [회사, 제목, 시작일, 시작, 끝] — 0: 우리(C1) 확정 3일 뒤 · 1: 둘째 오늘 밤샘 · 2: 셋째 3일 뒤 · 3: 우리(C1) 공고 (다른 회사 공고로 바꿔 보내기 점검용 · P는 지원 안 함)
  const spec = [[C1, '우리 확정706', day(3), '08:00', '09:00'], [C2, '둘째 밤샘706', day(0), '22:00', '06:00'], [C3, '셋째 행사706', day(3), '10:00', '14:00'], [C1, '우리 다른706', day(5), '10:00', '14:00']]
  for (const [i, [co, title, d, st, et]] of spec.entries()) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: JOBS[i], company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: d, end_date: d, start_time: `${st}:00`, end_time: `${et}:00`, day_times: null, conditions: [], headcount: 5, created_at: at })
    if (i === 3) continue
    const [full] = await rest(`jobs?id=eq.${JOBS[i]}`)
    await rest('applications', 'POST', { id: id('11111111', i + 1), company_id: co, job_id: JOBS[i], user_id: P, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: pu })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, rm = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: rm ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide', '1') } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const open = async (p, who = P) => {
    await p.goto(`${D}/admin/workers/${who}`, { waitUntil: 'networkidle' })
    await p.locator('[data-worker-rel]').first().waitFor({ timeout: 15000 }).catch(() => {})
  }
  const forms = (p) => p.locator('[data-worker-other-next-row] form').evaluateAll((fs) => fs.map((f) => Object.fromEntries([...f.querySelectorAll('input')].map((i) => [i.name, i.value]))))
  try {
    // ── 1. N이 우리 회사(C1)에서 P 화면
    {
      const { ctx, p } = await mk(N, { company: C1 })
      await open(p)
      const rows = (await p.locator('[data-worker-other-next-row]').allInnerTexts()).map(one)
      ok('1 N(C1): 줄 2개 · 글자 그대로 (오늘 둘째 → 3일 뒤 셋째)', rows.length === 2 && rows[0] === '둘째706 오늘 22:00~06:00' && rows[1].startsWith('셋째706 ') && rows[1].includes('10:00~14:00'), JSON.stringify(rows))
      const go = p.locator('[data-worker-other-next-go]')
      ok('1 N(C1): 줄마다 › 버튼 (data-worker-other-next-go) · 예전 줄 버튼 이름(data-worker-other-go)은 이 상자에 없음', (await go.count()) === 2 && (await p.locator('[data-worker-other-next] [data-worker-other-go]').count()) === 0)
      const f = await forms(p)
      ok('1 N(C1): 오늘 줄 → 둘째 공고 출석 체크 탭 그날', f[0]?.company === C2 && f[0]?.open === `/admin/jobs/${JOBS[1]}?tab=att&date=${today}` && f[0]?.back === `/admin/workers/${P}`, JSON.stringify(f[0]))
      ok('1 N(C1): 3일 뒤 줄 → 셋째 공고 지원자 탭 그날만', f[1]?.company === C3 && f[1]?.open === `/admin/jobs/${JOBS[2]}?tab=apps&day=${day(3)}`, JSON.stringify(f[1]))
      const labels = await go.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
      // 조사는 기존 roJosa 그대로 (끝 글자가 한글이 아니면 '로')
      ok("1 N(C1): 버튼 이름 '둘째706로 바꿔서 오늘 근무 보기' · '셋째706로 바꿔서 M/D(요일) 근무 보기'", labels[0] === '둘째706로 바꿔서 오늘 근무 보기' && /^셋째706로 바꿔서 \d+\/\d+\(.\) 근무 보기$/.test(labels[1] ?? ''), JSON.stringify(labels))
      const fit = await p.locator('[data-worker-other-next]').evaluate((box) => {
        const r = box.getBoundingClientRect()
        return { h: [...box.querySelectorAll('[data-worker-other-next-row]')].map((x) => Math.round(x.getBoundingClientRect().height)), btn: [...box.querySelectorAll('[data-worker-other-next-go]')].map((x) => { const q = x.getBoundingClientRect(); return [Math.round(q.right - r.right), Math.round(q.height)] }) }
      })
      ok('1 N(C1): 줄 높이 그대로 (< 26px) · 버튼은 상자 안 · 360px 옆으로 안 밀림', fit.h.every((h) => h < 26) && fit.btn.every(([dr, h]) => dr <= 0 && h >= 18) && (await noSide(p)), JSON.stringify(fit))
      // 짧은 회사 이름(셋째706)은 '같은 날' 칩과 '›'가 있어도 안 잘림 · 칩과 '›' 사이 4px 이상
      const tight = await p.locator('[data-worker-other-next-row]').nth(1).evaluate((li) => {
        const b = li.querySelector('b'), chip = li.querySelector('[data-worker-other-next-clash], span.ml-auto'), svg = li.querySelector('[data-worker-other-next-go] svg')
        const g = svg?.querySelector('path')?.getBoundingClientRect()
        return { cut: b ? b.scrollWidth > b.clientWidth + 0.5 : null, gap: chip && g ? Math.round(g.left - chip.getBoundingClientRect().right) : null }
      })
      ok("1 N(C1): '셋째706' 이름 안 잘림 · 칩과 '›' 사이 띄움", tight.cut === false && (tight.gap ?? 0) >= 4, JSON.stringify(tight))
      const tr = await go.first().evaluate((e) => getComputedStyle(e).transitionDuration)
      ok('1 N(C1): 누를 때 0.15초 바탕 (transition 0.15s)', tr === '0.15s', tr)
      if (SHOTS) {
        const bx = await p.locator('[data-worker-other-next]').boundingBox()
        if (bx) { await p.locator('[data-worker-other-next]').scrollIntoViewIfNeeded(); const bb = await p.locator('[data-worker-other-next]').boundingBox(); await p.screenshot({ path: `${SHOTS}/706-next-go.png`, clip: { x: 0, y: Math.max(0, bb.y - 12), width: 360, height: Math.min(200, bb.height + 24) } }) }
      }
      // 3일 뒤 줄 누름 → 셋째로 바꾸고 셋째 공고 지원자 탭
      await go.nth(1).click()
      await p.waitForURL((u) => u.pathname === `/admin/jobs/${JOBS[2]}`, { timeout: 20000 }).catch(() => {})
      const u = new URL(p.url())
      ok('1 누름: 셋째 공고로 (tab=apps · day=그날)', u.pathname === `/admin/jobs/${JOBS[2]}` && u.searchParams.get('tab') === 'apps' && u.searchParams.get('day') === day(3), p.url().replace(D, ''))
      await p.waitForLoadState('networkidle').catch(() => {})
      await p.locator('text=셋째 행사706').first().waitFor({ timeout: 10000 }).catch(() => {})
      const body = one(await p.textContent('body').catch(() => ''))
      ok("1 누름: 셋째 공고 화면 ('셋째 행사706') · 다른 회사 공고 안내 아님", body.includes('셋째 행사706') && !body.includes('다른 회사 공고예요'), one(body).slice(0, 80))
      const ck = (await ctx.cookies()).find((c) => c.name === 'hw_company')?.value
      ok('1 누름: 지금 회사 = 셋째 (쿠키)', ck === C3, String(ck))
      await ctx.close()
    }
    // ── 2. 오늘 줄 → 둘째 공고 출석 체크 탭 오늘
    {
      const { ctx, p } = await mk(N, { company: C1 })
      await open(p)
      await p.locator('[data-worker-other-next-go]').first().click()
      await p.waitForURL((u) => u.pathname === `/admin/jobs/${JOBS[1]}`, { timeout: 20000 }).catch(() => {})
      const u = new URL(p.url())
      ok('2 오늘 줄 누름: 둘째 공고 출석 체크 탭 (tab=att · date=오늘)', u.pathname === `/admin/jobs/${JOBS[1]}` && u.searchParams.get('tab') === 'att' && u.searchParams.get('date') === today, p.url().replace(D, ''))
      ok('2 오늘 줄 누름: 지금 회사 = 둘째', (await ctx.cookies()).find((c) => c.name === 'hw_company')?.value === C2)
      await ctx.close()
    }
    // ── 3. 바꿔 보내기 (화면 코드를 고쳐서): 남의 회사 → 거절 · 둘째로 바꾸면서 우리(C1) 공고 열기 → 공고로 안 감
    {
      const { ctx, p } = await mk(N, { company: C1 })
      await open(p)
      await p.locator('[data-worker-other-next-row] form').first().evaluate((f, c9) => { f.querySelector('input[name=company]').value = c9 }, C9)
      await p.locator('[data-worker-other-next-go]').first().click()
      await p.waitForURL((u) => u.searchParams.get('m')?.includes('들어갈 수 없는'), { timeout: 20000 }).catch(() => {})
      const ck = (await ctx.cookies()).find((c) => c.name === 'hw_company')?.value
      const txt = one(await p.textContent('body').catch(() => ''))
      const r3 = { msg: txt.includes('들어갈 수 없는 회사예요') || new URL(p.url()).searchParams.get('m') === '들어갈 수 없는 회사예요.', co: ck !== C9, name: !txt.includes('남의706'), job: !p.url().includes(JOBS[1]) }
      ok("3 남의 회사로 바꿔 보내기: '들어갈 수 없는 회사예요.' · 회사 그대로 · 남의706 이름 없음", Object.values(r3).every(Boolean), JSON.stringify(r3))
      await open(p)
      await p.locator('[data-worker-other-next-row] form').first().evaluate((f, o) => { f.querySelector('input[name=open]').value = o }, `/admin/jobs/${JOBS[3]}?tab=apps`)
      await p.locator('[data-worker-other-next-go]').first().click()
      await p.waitForURL((u) => !u.pathname.startsWith(`/admin/workers/${P}`) || u.search.includes('m='), { timeout: 20000 }).catch(() => {})
      await p.waitForLoadState('networkidle').catch(() => {})
      ok('3 둘째로 바꾸며 우리 회사 공고 열기: 그 공고로 안 감 (둘째 화면으로만)', !new URL(p.url()).pathname.startsWith(`/admin/jobs/${JOBS[3]}`) && (await ctx.cookies()).find((c) => c.name === 'hw_company')?.value === C2, p.url().replace(D, ''))
      await ctx.close()
    }
    // ── 4. 저장 안 한 내용이 있으면 첫 번째 누름은 멈춤 · 4초 안에 다시 누르면 바꿈
    {
      const { ctx, p } = await mk(N, { company: C1 })
      await open(p)
      await p.evaluate(() => { document.documentElement.dataset.unsavedForm = '1'; window.__sw = 0; addEventListener('unsaved:switch', () => { window.__sw++ }) })
      await p.locator('[data-worker-other-next-go]').first().click()
      await p.waitForTimeout(700)
      ok('4 저장 안 한 내용: 첫 번째 누름은 그대로 (화면 안 바뀜 · 알림 1번)', new URL(p.url()).pathname === `/admin/workers/${P}` && (await p.evaluate(() => window.__sw)) === 1)
      await p.locator('[data-worker-other-next-go]').first().click()
      await p.waitForURL((u) => u.pathname === `/admin/jobs/${JOBS[1]}`, { timeout: 20000 }).catch(() => {})
      ok('4 저장 안 한 내용: 다시 누르면 바꿈', new URL(p.url()).pathname === `/admin/jobs/${JOBS[1]}`, p.url().replace(D, ''))
      await ctx.close()
    }
    // ── 5. 이 회사만 맡은 관리자 K · 움직임 줄이기
    {
      const { ctx, p } = await mk(K, { company: C1 })
      await open(p)
      const html = await p.content()
      ok('5 K(C1만): 상자·버튼 없음 · 둘째706·셋째706 이름 없음', (await p.locator('[data-worker-other-next]').count()) === 0 && (await p.locator('[data-worker-other-next-go]').count()) === 0 && !html.includes('둘째706') && !html.includes('셋째706') && !html.includes(JOBS[1]))
      await ctx.close()
      const r = await mk(N, { company: C1, rm: true })
      await open(r.p)
      const t = await r.p.locator('[data-worker-other-next-go]').first().evaluate((e) => parseFloat(getComputedStyle(e).transitionDuration)).catch(() => 9)
      ok('5 움직임 줄이기: 버튼 바탕 바로 (transition < 0.01s)', t < 0.01, String(t))
      await r.ctx.close()
    }
    // ── 6. 디자인: 주민등록번호 줄 한 줄 (seed 근무자 · seed 관리자)
    {
      const { ctx, p } = await mk(A, { company: C1 })
      await open(p, W)
      const dd = p.locator('[data-worker-rrn]')
      const m = await dd.evaluate((el) => {
        const r = el.getBoundingClientRect()
        const val = el.querySelector('[data-reveal-value]')
        const btn = [...el.querySelectorAll('button')].find((x) => x.textContent.trim() === '전체 보기')
        const f = el.querySelector('form')
        if (!val || !btn) return { miss: true, text: el.textContent.trim().slice(0, 30) }
        const a = val.getBoundingClientRect(), q = btn.getBoundingClientRect()
        return { sameLine: Math.abs((a.top + a.bottom) / 2 - (q.top + q.bottom) / 2) < 6, inside: q.right <= r.right + 0.5, h: Math.round(r.height), gap: getComputedStyle(f).columnGap, ls: parseFloat(getComputedStyle(val).letterSpacing) || 0, txt: val.textContent.trim().length }
      }).catch((e) => ({ err: e.message.slice(0, 80) }))
      ok("6 주민등록번호: 가린 번호와 '전체 보기'가 한 줄 · dd 안 · 높이 낮음", m.sameLine === true && m.inside === true && m.h < 44, JSON.stringify(m))
      ok('6 주민등록번호: 간격 6px · 가린 번호 글자 사이 살짝 좁힘 (음수)', m.gap === '6px' && m.ls < 0, JSON.stringify(m))
      ok('6 360px 옆으로 안 밀림', await noSide(p))
      if (SHOTS) { await dd.scrollIntoViewIfNeeded(); const bb = await dd.boundingBox(); if (bb) await p.screenshot({ path: `${SHOTS}/706-rrn.png`, clip: { x: 0, y: Math.max(0, bb.y - 50), width: 360, height: 140 } }) }
      await ctx.close()
    }
    ok('페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message.slice(0, 300))
  } finally {
    await b.close()
    await clean()
  }
  console.log(fails ? `FAILS ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
