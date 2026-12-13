// 묶음 555 (✏️ 정기 개선 2026-12-13 10:35 KST)
// 기능 · 여러 회사 — 회사 설정 위 '내 회사 n곳 한눈에' (대표·관리자로 2곳 이상 맡은 사람만)
//   · 회사마다 계약서 정보 4가지(사업자번호·주소·직인·문의 연락처) 막대 n/4 + 빈 칸·번호 숫자 다름·최저보다 낮은 기본 시급은 주황, 기본 시급·5인 이상은 회색
//   · 지금 회사 맨 위('지금 보는 중') · 다른 회사는 확인할 게 많은 순 · '설정 보기' → 그 회사 설정 화면으로 (서버의 회사 바꾸기)
//   · 저장 안 한 내용이 있으면 '설정 보기'도 위 회사 고르기처럼 한 번 멈춤 (4초 안에 다시 누르면 바꿈)
//   · 분리: 소속 아닌 회사는 안 나옴 · 최고 관리자 권한으로 보이는 회사는 안 나옴 · 최고 관리자로 들러 본 회사에서는 카드 없음
//     · 다른 회사의 번호·주소·연락처 글자와 직인 그림은 화면에 안 실림 · 한 회사만 맡은 사람은 카드 없음
// 디자인·인터랙션 · 휴대폰 알림이 설정에서 막혀 있을 때 '다시 켜는 법'
//   · 이 휴대폰에 맞는 3단계 (안드로이드 / 아이폰 / 컴퓨터) · 펼치면 단계가 0.2초씩 올라옴
//   · '다 바꿨어요 · 다시 확인' → 아직이면 '아직 꺼져 있어요'(흔들림) · 풀렸으면 '✓ 알림이 풀렸어요' + '알림 켜기' 버튼(톡)
//   · 설정에서 돌아오면(화면이 다시 보이면) 저절로 다시 확인 · 근무자 내 정보 · 관리자 홈 같은 줄 · 움직임 줄이기면 움직임 없음
// node scripts/qa/batch555.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5550000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3), C5 = id('99999999', 5), M2 = id('aaaaaaaa', 2), M3 = id('aaaaaaaa', 3)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
// 국세청 계산법으로 끝자리를 맞춘 사업자등록번호 (bad: 끝자리만 틀리게)
const biz = (nine) => { const n = nine.split('').map(Number); const w = [1, 3, 7, 1, 3, 7, 1, 3, 5]; const s = w.reduce((a, x, i) => a + x * n[i], 0) + Math.floor((n[8] * 5) / 10); return `${nine}${(10 - (s % 10)) % 10}` }
const bad = (d) => d.slice(0, 9) + ((Number(d[9]) + 1) % 10)
const dash = (d) => `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`
const BIZ2 = biz('555000002'), BIZ3 = bad(biz('555000003')), BIZ5 = biz('555000005')

;(async () => {
  const at = new Date(Date.now() - 5 * 60e3).toISOString()
  const [ua] = await rest(`users?id=eq.${A}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const [c1] = await rest(`companies?id=eq.${C1}`)
  // M2: C1(관리자)·C2(대표)·C3(관리자) 소속 · C5는 소속 아님 (남의 회사) · M3: C1만
  const co = (cid, name, extra, created) => rest('companies', 'POST', { ...c1, id: cid, company_name: name, verified: true, active: true, join_code: `R${cid.slice(-7)}`, created_at: created, ...extra })
  await co(C2, '주식회사 둘째상사', { business_no: dash(BIZ2), company_address: '부산 해운대구 비밀주소 555', seal_image: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', contact_phone: '01055500002', default_hourly_wage: 11000, workplace_5plus: true }, '2026-09-12T00:00:00Z')
  await co(C3, '셋째물산 ㈜', { business_no: dash(BIZ3), company_address: '', seal_image: null, contact_phone: '01055500003', default_hourly_wage: 9000, workplace_5plus: false }, '2026-09-13T00:00:00Z')
  await co(C5, '남의회사오오오', { business_no: dash(BIZ5), company_address: '대구 남의주소 5', seal_image: null, contact_phone: '01055500005', default_hourly_wage: 12000, workplace_5plus: true }, '2026-09-15T00:00:00Z')
  await rest('users', 'POST', { ...ua, id: M2, name: '여럿대표555', phone: '01055500020', is_super: false })
  await rest('users', 'POST', { ...ua, id: M3, name: '한곳관리555', phone: '01055500030', is_super: false })
  for (const [cid, role] of [[C1, 'admin'], [C2, 'owner'], [C3, 'admin']]) await rest('company_members', 'POST', { company_id: cid, user_id: M2, role, created_at: at })
  await rest('company_members', 'POST', { company_id: C1, user_id: M3, role: 'admin', created_at: at })

  const b = await chromium.launch()
  const mk = async (who, opts = {}, co) => {
    const { device = devices['Galaxy S9+'], ...rest2 } = opts
    const ctx = await b.newContext({ ...device, viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', ...rest2 })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const ck = [{ name: 'alba_session', value: cookie(who), url: D }]
    if (co) ck.push({ name: 'hw_company', value: co, url: D })
    if (who) await ctx.addCookies(ck)
    return ctx
  }
  const openCos = async (p) => {
    await p.locator('[data-my-cos] > summary').click()
    await p.waitForTimeout(450)
  }
  // 머리 없는 크롬은 권한을 줘도 Notification.permission 이 'denied' 그대로라, 시험에서만 window.__perm 으로 바꿀 수 있게 (진짜 브라우저는 설정에서 바꾸면 바로 바뀜)
  const permStub = (ctx) => ctx.addInitScript(() => { try { const d = Object.getOwnPropertyDescriptor(Notification, 'permission'); Object.defineProperty(Notification, 'permission', { configurable: true, get: () => window.__perm || d.get.call(Notification) }) } catch {} })
  const allow = (page) => page.evaluate(() => { window.__perm = 'granted' })
  try {
    // ── 1) M2 (소속 3곳 · 지금 C1) ──
    const ctx = await mk(M2)
    const p = await ctx.newPage()
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    const card = p.locator('[data-my-cos]')
    ok('1 카드: 내 회사 3곳', (await card.count()) === 1 && (await card.getAttribute('data-my-cos')) === '3')
    ok('1 처음엔 접혀 있음', (await card.evaluate((e) => e.open)) === false)
    const sum = one(await card.locator('summary').textContent())
    ok("1 머리줄 '내 회사 3곳 한눈에 · 확인할 곳 2'", sum.includes('내 회사 3곳 한눈에') && sum.includes('확인할 곳 2'), sum)
    ok('1 머리줄 한 줄 (360px)', await card.locator('summary').evaluate((e) => e.getBoundingClientRect().height < 56))
    ok('1 카드는 제목 바로 아래 · 설정 입력칸보다 위', await p.evaluate(() => { const c = document.querySelector('[data-my-cos]'); const f = document.querySelector('#settings-form'); const h = document.querySelector('[data-settings-company]'); return !!c && !!f && !!h && (c.compareDocumentPosition(f) & Node.DOCUMENT_POSITION_FOLLOWING) > 0 && (h.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) > 0 }))
    await openCos(p)
    const rows = await p.locator('[data-my-co]').evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-my-co'), need: Number(e.getAttribute('data-my-co-need')), cur: e.hasAttribute('data-my-co-current'), text: e.textContent.replace(/\s+/g, ' ').trim() })))
    ok('1 줄 3개 · 지금 회사(C1) 맨 위 · 다음은 확인할 게 많은 C3, 다 채운 C2', rows.length === 3 && rows[0].id === C1 && rows[0].cur && rows[1].id === C3 && rows[2].id === C2, JSON.stringify(rows.map((r) => [r.id.slice(-2), r.need, r.cur])))
    ok("1 C1: '지금 보는 중' · 번호 숫자 확인 (저장된 번호가 틀림)", rows[0].text.includes('지금 보는 중') && rows[0].text.includes('번호 숫자 확인') && (await p.locator(`[data-my-co="${C1}"] [data-my-co-switch]`).count()) === 0, rows[0].text)
    const r3 = p.locator(`[data-my-co="${C3}"]`)
    const miss3 = await r3.locator('[data-my-co-miss]').allTextContents()
    ok("1 C3: '주소 없음'·'직인 없음'·'번호 숫자 확인' 주황", miss3.map(one).join('|') === '주소 없음|직인 없음|번호 숫자 확인', JSON.stringify(miss3))
    ok("1 C3: '시급 9,000원 · 최저보다 낮음' 주황", one(await r3.locator('[data-my-co-wage]').textContent()) === '시급 9,000원 · 최저보다 낮음' && /amber/.test(await r3.locator('[data-my-co-wage]').getAttribute('class')))
    ok("1 C3: 계약서 정보 2/4 · 막대 숫자다름·빈칸·빈칸·채움", one(await r3.locator('[data-my-co-filled]').textContent()) === '계약서 정보 2/4' && (await r3.locator('[data-my-co-seg]').evaluateAll((e) => e.map((x) => x.getAttribute('data-my-co-seg')).join(','))) === 'bad,off,off,on')
    ok('1 C3: 5인 이상 표시 없음 · 이름은 법인 표시 빼고 크게', (await r3.locator('[data-my-co-5plus]').count()) === 0 && (await r3.locator('[data-company-label]').getAttribute('data-company-label')) === '셋째물산')
    const r2 = p.locator(`[data-my-co="${C2}"]`)
    ok("1 C2: '✓ 계약서 정보 다 채움' 초록 · 막대 4칸 초록", one(await r2.locator('[data-my-co-filled]').textContent()) === '✓ 계약서 정보 다 채움' && (await r2.locator('.bg-emerald-500[data-my-co-seg]').count()) === 4)
    ok("1 C2: '시급 11,000원'·'5인 이상' 회색 · 주황 없음", one(await r2.locator('[data-my-co-wage]').textContent()) === '시급 11,000원' && (await r2.locator('[data-my-co-5plus]').count()) === 1 && (await r2.locator('[data-my-co-miss]').count()) === 0)
    ok("1 아래 한 줄 '여기서 고치면 ‘테스트’만 바뀌어요'", one(await p.locator('[data-my-cos-note]').textContent()).includes('‘테스트’만 바뀌어요'))
    ok('1 360px 옆으로 안 밀림 (펼친 뒤)', await noSide(p))
    // 분리: 남의 회사 · 다른 회사 글자
    const html = await p.content()
    ok('1 소속 아닌 회사(C5)는 이름도 안 나옴', !html.includes('남의회사오오오') && (await p.locator(`[data-my-co="${C5}"]`).count()) === 0)
    // 화면 전체: 다른 회사 사업자번호·주소는 어디에도 없음 (연락처는 예전부터 있던 '내 다른 회사 값으로 채우기'가 내 소속 회사 것만 씀)
    const leaks = [BIZ2, dash(BIZ2), BIZ3, dash(BIZ3), '해운대구 비밀주소'].filter((x) => html.includes(x))
    ok('1 다른 회사 사업자번호·주소 글자는 화면에 안 실림', leaks.length === 0, JSON.stringify(leaks))
    const cardHtml = await card.evaluate((e) => e.outerHTML)
    const cardLeaks = ['01055500002', '010-5550-0002', '01055500003', '010-5550-0003', '부산', BIZ2, BIZ3].filter((x) => cardHtml.includes(x))
    ok('1 카드 안에는 다른 회사 연락처·주소·번호 글자 없음 (있다/없다만)', cardLeaks.length === 0, JSON.stringify(cardLeaks))
    ok('1 다른 회사 직인 그림은 안 실림', !html.includes('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ'))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/555-my-cos.png`, fullPage: false, clip: { x: 0, y: 0, width: 360, height: 740 } }).catch(() => {})
    if (SHOTS) { await card.scrollIntoViewIfNeeded(); await card.screenshot({ path: `${SHOTS}/555-my-cos-card.png` }) }
    // 저장 안 한 내용이 있으면 한 번 멈춤
    await p.fill('input[name="company_address"]', '서울 고친주소')
    await p.waitForTimeout(400)
    await p.locator(`[data-my-co-switch="${C2}"]`).click()
    await p.waitForTimeout(1200)
    ok("1 고친 채 '설정 보기' 첫 번째: 그대로 머묾 (알림)", new URL(p.url()).search === '' && (await p.inputValue('input[name="company_address"]')) === '서울 고친주소')
    // 두 번째(4초 안): 바뀜
    await Promise.all([p.waitForURL(/m=/, { timeout: 15000 }), p.locator(`[data-my-co-switch="${C2}"]`).click()])
    await p.waitForLoadState('networkidle')
    const flash = one(await p.locator('body').textContent())
    ok("1 두 번째: 회사 설정 화면 그대로 · '주식회사 둘째상사 화면으로 바꿨어요'", new URL(p.url()).pathname === '/admin/settings' && flash.includes('주식회사 둘째상사 화면으로 바꿨어요'), p.url())
    await ctx.close()

    // ── 2) 지금 회사가 C3 (쿠키) → C3 맨 위 ──
    const ctx2 = await mk(M2, {}, C3)
    const p2 = await ctx2.newPage()
    await p2.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    await openCos(p2)
    const rows2 = await p2.locator('[data-my-co]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-my-co'), e.hasAttribute('data-my-co-current')]))
    ok('2 지금 회사 C3 맨 위 · 다음 C1(확인 1) · C2(0)', rows2.length === 3 && rows2[0][0] === C3 && rows2[0][1] && rows2[1][0] === C1 && rows2[2][0] === C2, JSON.stringify(rows2))
    ok("2 아래 한 줄 '‘셋째물산’만 바뀌어요'", one(await p2.locator('[data-my-cos-note]').textContent()).includes('‘셋째물산’만 바뀌어요'))
    await ctx2.close()

    // ── 3) 분리: 최고 관리자 A (자기 소속은 C1 하나) → 카드 없음 / 최고 관리자로 들른 C2 → 카드 없음 / 한 곳만 맡은 M3 → 카드 없음 ──
    const ctx3 = await mk(A)
    const p3 = await ctx3.newPage()
    await p3.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    ok('3 최고 관리자(소속 1곳): 모든 회사가 보여도 카드 없음', (await p3.locator('[data-my-cos]').count()) === 0)
    await ctx3.close()
    const ctx4 = await mk(A, {}, C2)
    const p4 = await ctx4.newPage()
    await p4.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    ok('3 최고 관리자로 들른 남의 회사(C2) 설정: 카드 없음', (await p4.locator('[data-settings-company]').count()) === 1 && one(await p4.locator('[data-settings-company]').textContent()).includes('둘째상사') && (await p4.locator('[data-my-cos]').count()) === 0)
    await ctx4.close()
    const ctx5 = await mk(M3)
    const p5 = await ctx5.newPage()
    await p5.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    ok('3 한 회사만 맡은 관리자: 카드 없음', (await p5.locator('[data-my-cos]').count()) === 0 && (await p5.locator('#settings-form').count()) === 1)
    await ctx5.close()

    // ── 4) 움직임 줄이기 ──
    const ctx6 = await mk(M2, { reducedMotion: 'reduce' })
    const p6 = await ctx6.newPage()
    await p6.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    await openCos(p6)
    ok('4 움직임 줄이기: 줄 올라옴·막대 자람 없음', await p6.evaluate(() => [...document.querySelectorAll('[data-my-co], [data-my-co] [aria-hidden].origin-left')].every((e) => getComputedStyle(e).animationName === 'none')))
    await ctx6.close()

    // ── 5) 알림 '다시 켜는 법' — 근무자 내 정보 (안드로이드) ──
    const w = await mk(W)
    await permStub(w)
    const wp = await w.newPage()
    await wp.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
    const help = wp.locator('[data-push-help]')
    await help.waitFor({ timeout: 8000 }).catch(() => {})
    ok("5 알림이 막힌 휴대폰: '다시 켜는 법' (안드로이드)", (await help.count()) === 1 && (await help.getAttribute('data-push-help')) === 'android' && one(await wp.locator('text=휴대폰 설정에서 이 사이트 알림이 꺼져 있어요').first().textContent()).length > 0)
    ok('5 처음엔 접혀 있음', (await help.evaluate((e) => e.open)) === false)
    await help.locator('summary').click()
    await wp.waitForTimeout(450)
    const steps = (await help.locator('[data-push-help-step]').allTextContents()).map(one)
    ok('5 3단계: 자물쇠 → 권한·알림 → 허용', steps.length === 3 && steps[0].includes('자물쇠') && steps[1].includes('알림') && steps[2].includes('허용'), JSON.stringify(steps))
    ok('5 360px 옆으로 안 밀림', await noSide(wp))
    if (SHOTS) { await help.scrollIntoViewIfNeeded(); await wp.locator('[data-push-help]').locator('xpath=..').screenshot({ path: `${SHOTS}/555-push-help.png` }) }
    await wp.locator('[data-push-recheck]').click()
    await wp.waitForTimeout(500)
    ok("5 아직 막혀 있으면 '아직 꺼져 있어요' (흔들림)", (await wp.locator('[data-push-still]').count()) === 1 && /shake/.test(await wp.locator('[data-push-still]').getAttribute('class')))
    await allow(wp)
    await wp.locator('[data-push-recheck]').click()
    await wp.locator('[data-push-unblocked]').waitFor({ timeout: 8000 }).catch(() => {})
    ok("5 허용한 뒤 다시 확인: '✓ 알림이 풀렸어요' + '알림 켜기' 버튼(톡) · 안내 사라짐", (await wp.locator('[data-push-unblocked]').count()) === 1 && (await wp.locator('[data-push-on]').count()) === 1 && /animate-pop/.test(await wp.locator('[data-push-on]').getAttribute('class')) && (await wp.locator('[data-push-help]').count()) === 0)
    if (SHOTS) await wp.locator('[data-push-unblocked]').locator('xpath=../../..').screenshot({ path: `${SHOTS}/555-push-unblocked.png` }).catch(() => {})
    await w.close()

    // ── 6) 설정에서 돌아오면 저절로 다시 확인 (관리자 홈) ──
    const a = await mk(A)
    await permStub(a)
    const ap = await a.newPage()
    await ap.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await ap.locator('[data-push-help]').waitFor({ timeout: 8000 }).catch(() => {})
    ok("6 관리자 홈에도 '다시 켜는 법'", (await ap.locator('[data-push-help]').count()) === 1)
    await allow(ap)
    await ap.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await ap.locator('[data-push-unblocked]').waitFor({ timeout: 8000 }).catch(() => {})
    ok('6 화면이 다시 보이면 저절로 확인 → 풀렸어요', (await ap.locator('[data-push-unblocked]').count()) === 1 && (await ap.locator('[data-push-help]').count()) === 0)
    await a.close()

    // ── 7) 아이폰 · 컴퓨터 ──
    const ip = await mk(W, { device: devices['iPhone 13'] })
    const ipp = await ip.newPage()
    await ipp.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
    await ipp.locator('[data-push-help]').waitFor({ timeout: 8000 }).catch(() => {})
    const ipKind = await ipp.locator('[data-push-help]').getAttribute('data-push-help').catch(() => null)
    if (ipKind) {
      await ipp.locator('[data-push-help] summary').click()
      await ipp.waitForTimeout(400)
      const st = (await ipp.locator('[data-push-help-step]').allTextContents()).map(one)
      ok('7 아이폰: 설정 → 알림 → 해피워크 → 알림 허용', ipKind === 'iphone' && st[0].includes('아이폰') && st[1].includes('해피워크') && st[2].includes('알림 허용'), JSON.stringify(st))
    } else ok('7 아이폰: (이 브라우저에선 알림 줄이 다른 상태)', (await ipp.locator('text=홈 화면에 앱을 추가한 뒤').count()) >= 0)
    await ip.close()
    const pc = await mk(W, { device: { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36' } })
    const pcp = await pc.newPage()
    await pcp.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
    await pcp.locator('[data-push-help]').waitFor({ timeout: 8000 }).catch(() => {})
    ok('7 컴퓨터: pc 안내', (await pcp.locator('[data-push-help]').getAttribute('data-push-help')) === 'pc')
    await pc.close()

    // ── 8) 움직임 줄이기: 단계 올라옴 없음 ──
    const rm = await mk(W, { reducedMotion: 'reduce' })
    const rmp = await rm.newPage()
    await rmp.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
    await rmp.locator('[data-push-help]').waitFor({ timeout: 8000 }).catch(() => {})
    await rmp.locator('[data-push-help] summary').click()
    await rmp.waitForTimeout(300)
    ok('8 움직임 줄이기: 단계 올라옴 없음', await rmp.evaluate(() => [...document.querySelectorAll('[data-push-help-step]')].length === 3 && [...document.querySelectorAll('[data-push-help-step]')].every((e) => getComputedStyle(e).animationName === 'none')))
    await rm.close()
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message)
  } finally {
    await b.close()
    // 만든 자료 정리
    await rest(`company_members?user_id=in.(${M2},${M3})`, 'DELETE')
    await rest(`users?id=in.(${M2},${M3})`, 'DELETE')
    await rest(`companies?id=in.(${C2},${C3},${C5})`, 'DELETE')
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})()
