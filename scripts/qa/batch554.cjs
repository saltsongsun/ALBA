// 묶음 554 (✏️ 정기 개선 2026-12-13 07:35 KST)
// 기능 · 여러 회사 — '회사로 시작하기'(로그인한 관리자)에서 이미 맡고 있는 회사 알아보기
//   · '지금 맡은 회사' 줄: 소속(대표·관리자)된 회사만 첫 글자 표시 + 부르는 이름 (3곳까지 · '외 n곳') · 0.25초 올라옴
//   · 사업자등록번호가 내 회사 번호면 '기존 회사에 합류' 대신 '이미 맡고 있는 회사예요 · ○○ 그 회사로 가기 →' (서버에 묻지 않음)
//   · 회사 이름이 내 회사와 같으면(법인 표시·띄어쓰기 빼고) 주황 한 줄 + 그 회사로 가기 · 막지는 않음
//   · '그 회사로 가기' → 가입은 보내지 않고 그 회사 관리자 화면으로 (회사가 새로 생기지 않음)
//   · 분리: 소속 아닌 회사(최고 관리자가 들어갈 수 있는 회사 포함)는 이름·번호 모두 '내 회사'로 안 나옴 · 로그인 안 한 사람은 예전 그대로
//   · 서버 규칙 그대로: 내 회사 번호로 그냥 가입을 눌러도 예전 안내로 막힘
// 디자인·인터랙션 · 새 공고 '일정 · 인원' 날짜 빠른 고르기
//   · 네 칸 달력(오늘·내일·다가오는 토·일 + 날짜, 토 하늘색·일 분홍) 360px 한 줄 · 누르면 시작일 칸이 채워지고 ✓ 0.2초 톡
//   · 시작일이 정해지면 '하루·2일·3일' (종료일 채우기/비우기) · 기간을 고른 채 날짜를 바꾸면 기간 그대로 따라감
//   · 칸에 직접 쓴 날짜도 맞는 칸에 ✓ · 공고 수정 화면엔 없음 · 움직임 줄이기면 ✓ 톡 없음 · 칩으로 고른 날짜로 실제 저장
// node scripts/qa/batch554.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5540000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 2), C3 = id('99999999', 3), C4 = id('99999999', 4), C6 = id('99999999', 6), M2 = id('aaaaaaaa', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
const addDays = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10) }
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const nextDow = (from, w) => { let d = addDays(from, 2); while (new Date(d + 'T00:00:00Z').getUTCDay() !== w) d = addDays(d, 1); return d }
// 국세청 계산법으로 끝자리를 맞춘 사업자등록번호
const biz = (nine) => { const n = nine.split('').map(Number); const w = [1, 3, 7, 1, 3, 7, 1, 3, 5]; const s = w.reduce((a, x, i) => a + x * n[i], 0) + Math.floor((n[8] * 5) / 10); return `${nine}${(10 - (s % 10)) % 10}` }
const dash = (d) => `${d.slice(0, 3)}-${d.slice(3, 5)}-${d.slice(5)}`
const BIZ2 = biz('554000002'), BIZ3 = biz('554000003'), BIZ4 = biz('554000004'), BIZ6 = biz('554000006'), FREE = biz('554999991')

;(async () => {
  while (kHM() >= '23:55') await new Promise((r) => setTimeout(r, 15000))
  const today = kday(0), tomorrow = kday(1)
  const at = new Date(Date.now() - 5 * 60e3).toISOString()
  const [ua] = await rest(`users?id=eq.${A}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const [c1] = await rest(`companies?id=eq.${C1}`)
  // M2: C1(관리자)·C2(대표)·C4(대표)·C6(대표) 소속 · C3는 소속 아님 (남의 회사)
  const co = (cid, name, b, created) => rest('companies', 'POST', { ...c1, id: cid, company_name: name, business_no: dash(b), verified: true, active: true, seal_image: null, join_code: `Q${cid.slice(-7)}`, created_at: created })
  await co(C2, '주식회사 둘째오오사', BIZ2, '2026-09-02T00:00:00Z')
  await co(C3, '셋째회사오오사', BIZ3, '2026-09-03T00:00:00Z')
  await co(C4, '넷째상사오오사', BIZ4, '2026-09-04T00:00:00Z')
  await co(C6, '여섯째오오사 ㈜', BIZ6, '2026-09-06T00:00:00Z')
  await rest('users', 'POST', { ...ua, id: M2, name: '둘째대표554', phone: '01055400002', is_super: false })
  for (const [cid, role] of [[C1, 'admin'], [C2, 'owner'], [C4, 'owner'], [C6, 'owner']]) await rest('company_members', 'POST', { company_id: cid, user_id: M2, role, created_at: at })
  const companiesBefore = (await rest('companies')).length

  const b = await chromium.launch()
  const mk = async (who, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (who) await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }])
    return ctx
  }
  const typeBiz = async (p, v) => {
    await p.fill('#business_no', '')
    await p.fill('#business_no', v)
    await p.waitForTimeout(900)
    return { check: await p.getAttribute('#business_no-check', 'data-biz-check'), text: one(await p.textContent('#business_no-check')) }
  }
  try {
    // ── 1) M2(소속 4곳)의 /start ──
    const ctx = await mk(M2)
    const p = await ctx.newPage()
    await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
    const ownLine = p.locator('[data-start-own]')
    ok('1 지금 맡은 회사 줄: 4곳', (await ownLine.getAttribute('data-start-own')) === '4')
    const chips = await p.locator('[data-start-own-chip]').allTextContents()
    ok('1 칩은 3곳까지 (만든 순) · 부르는 이름', chips.length === 3 && one(chips[0]).includes('테스트') && one(chips[1]).includes('둘째오오사') && one(chips[2]).includes('넷째상사오오사'), JSON.stringify(chips.map(one)))
    ok("1 나머지는 '외 1곳'", one(await ownLine.textContent()).includes('외 1곳'))
    const html1 = await p.content()
    ok('1 분리: 소속 아닌 회사(셋째) 이름·번호는 화면에 없음', !html1.includes('셋째회사오오사') && !html1.includes(BIZ3) && !html1.includes(dash(BIZ3)))
    ok('1 360px 옆으로 밀림 없음', await noSide(p))
    if (SHOTS) await ownLine.screenshot({ path: `${SHOTS}/554-own-line.png` })

    // ── 2) 번호: 내 회사 / 남의 회사 / 새 번호 ──
    let r = await typeBiz(p, BIZ2)
    ok("2 내 회사(둘째) 번호 → 'own' · 이미 맡고 있는 회사예요 · 둘째오오사", r.check === 'own' && r.text.includes('이미 맡고 있는 회사예요') && r.text.includes('둘째오오사') && r.text.includes('그 회사로 가기'), r.text)
    ok("2 '기존 회사에 합류' 안내는 없음 · 칸 aria-invalid", !r.text.includes('합류') && (await p.getAttribute('#business_no', 'aria-invalid')) === 'true' && (await p.getAttribute('#business_no', 'data-own')) === C2)
    ok('2 그 회사로 가기 버튼은 둘째 회사 id', (await p.getAttribute('#business_no-check [data-own-switch]', 'data-own-switch')) === C2)
    ok('2 360px 옆으로 밀림 없음', await noSide(p))
    if (SHOTS) await p.locator('#business_no').evaluate((el) => el.closest('div').scrollIntoView({ block: 'center' }))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/554-biz-own.png` })
    r = await typeBiz(p, BIZ6)
    ok("2 뒤 법인 표시가 있는 내 회사(여섯째 ㈜)도 'own' · 부르는 이름만", r.check === 'own' && r.text.includes('여섯째오오사') && !r.text.includes('㈜'), r.text)
    r = await typeBiz(p, BIZ3)
    ok("2 분리: 소속 아닌 회사(셋째) 번호 → 예전처럼 'taken' + 합류 안내 · 이름 없음", r.check === 'taken' && r.text.includes('합류') && !r.text.includes('셋째') && !(await p.locator('[data-biz-own]').count()), r.text)
    r = await typeBiz(p, FREE)
    ok("2 새 번호 → 예전처럼 '새로 시작할 수 있어요'", r.check === 'free' && r.text.includes('새로 시작할 수 있어요'), r.text)

    // ── 3) 이름: 같으면 주황 한 줄 (법인 표시·띄어쓰기 무시) ──
    const nameLine = p.locator('[data-own-name]')
    await p.fill('#company_name', '둘째오오사')
    ok("3 '둘째오오사' → 둘째 회사와 이름이 같아요", (await nameLine.getAttribute('data-own-name')) === C2 && one(await nameLine.textContent()).includes('이미 맡고 있는 회사와 이름이 같아요') && one(await nameLine.textContent()).includes('그 회사로 가기'))
    await p.fill('#company_name', '(주) 둘째 오오사')
    ok("3 '(주) 둘째 오오사'(법인 표시·띄어쓰기 다름)도 같은 회사로", (await nameLine.getAttribute('data-own-name').catch(() => null)) === C2)
    await p.fill('#company_name', '넷째상사오오사 주식회사')
    ok("3 '넷째상사오오사 주식회사' → 넷째 회사", (await nameLine.getAttribute('data-own-name').catch(() => null)) === C4)
    await p.fill('#company_name', '셋째회사오오사')
    ok('3 분리: 소속 아닌 회사(셋째) 이름은 안내 없음', (await nameLine.count()) === 0)
    await p.fill('#company_name', '새로운이벤트554')
    ok('3 새 이름 → 안내 없음', (await nameLine.count()) === 0)
    ok('3 360px 옆으로 밀림 없음', await noSide(p))

    // ── 4) 서버 규칙 그대로: 내 회사 번호로 가입을 눌러도 예전 안내로 막힘 (회사 안 생김) ──
    await p.fill('#company_name', '새로운이벤트554')
    await typeBiz(p, BIZ2)
    await p.fill('#ceo_name', '홍길동')
    await p.getByRole('button', { name: '회사로 시작하기' }).click()
    await p.waitForTimeout(1800)
    const msg4 = one(await p.locator('form:has(#company_name)').textContent())
    ok('4 서버가 예전 안내로 막음 (이미 해피워크를 쓰는 사업자등록번호예요)', msg4.includes('이미 해피워크를 쓰는 사업자등록번호예요'), msg4.slice(0, 120))
    ok('4 회사가 새로 생기지 않음', (await rest('companies')).length === companiesBefore)

    // ── 5) '그 회사로 가기' → 둘째 회사 관리자 화면 (가입은 안 보냄) ──
    await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
    await p.fill('#company_name', '이건가입안됨554')
    await typeBiz(p, BIZ2)
    await Promise.all([p.waitForURL((u) => u.pathname.startsWith('/admin'), { timeout: 15000 }), p.click('#business_no-check [data-own-switch]')])
    await p.waitForLoadState('networkidle')
    const flash5 = one(await p.locator('[role=status]', { hasText: '화면으로 바꿨어요' }).first().textContent().catch(() => ''))
    ok("5 관리자 화면으로 · '주식회사 둘째오오사 화면으로 바꿨어요'", new URL(p.url()).pathname.startsWith('/admin') && flash5.includes('둘째오오사 화면으로 바꿨어요'), `${new URL(p.url()).pathname} ${flash5}`)
    ok("5 화면 머리에 '둘째오오사'", one(await p.textContent('body')).includes('둘째오오사'))
    const all5 = await rest('companies')
    ok('5 가입은 보내지 않음 (회사 수 그대로 · 쓴 이름의 회사 없음)', all5.length === companiesBefore && !all5.some((c) => c.company_name === '이건가입안됨554'))
    await ctx.close()

    // ── 6) 최고 관리자 A(소속은 테스트 1곳): 남의 회사는 '내 회사'가 아님 ──
    const ctxA = await mk(A)
    const pa = await ctxA.newPage()
    await pa.goto(`${D}/start`, { waitUntil: 'networkidle' })
    ok('6 최고 관리자: 지금 맡은 회사 = 소속 1곳(테스트)만', (await pa.getAttribute('[data-start-own]', 'data-start-own')) === '1' && one(await pa.textContent('[data-start-own]')).includes('테스트') && !one(await pa.textContent('[data-start-own]')).includes('둘째'))
    r = await typeBiz(pa, BIZ2)
    ok("6 최고 관리자가 들어갈 수 있는 남의 회사(둘째) 번호 → 'taken' (내 회사로 안 나옴)", r.check === 'taken' && !r.text.includes('둘째'), r.text)
    await pa.fill('#company_name', '둘째오오사')
    ok('6 남의 회사 이름 → 안내 없음', (await pa.locator('[data-own-name]').count()) === 0)
    await ctxA.close()

    // ── 7) 로그인 안 한 사람: 예전 그대로 ──
    const ctxG = await mk(null)
    const pg = await ctxG.newPage()
    await pg.goto(`${D}/start`, { waitUntil: 'networkidle' })
    ok("7 로그인 전: '지금 맡은 회사' 없음", (await pg.locator('[data-start-own]').count()) === 0)
    r = await typeBiz(pg, BIZ2)
    ok("7 로그인 전: 번호는 예전처럼 'taken' + 합류", r.check === 'taken' && r.text.includes('합류'), r.text)
    await pg.fill('#company_name', '둘째오오사')
    ok('7 로그인 전: 이름 안내 없음', (await pg.locator('[data-own-name]').count()) === 0)
    await ctxG.close()

    // ── 8) 움직임 줄이기: 톡·올라옴 없음 ──
    const ctxR = await mk(M2, { reducedMotion: 'reduce' })
    const pr = await ctxR.newPage()
    await pr.goto(`${D}/start`, { waitUntil: 'networkidle' })
    await typeBiz(pr, BIZ2)
    await pr.fill('#company_name', '둘째오오사')
    const anim = await pr.evaluate(() => ['[data-start-own]', '[data-biz-own]', '[data-own-name]'].map((s) => getComputedStyle(document.querySelector(s)).animationName))
    ok('8 움직임 줄이기: 맡은 회사 줄·번호 줄·이름 줄 애니메이션 없음', anim.every((a) => a === 'none'), JSON.stringify(anim))
    await ctxR.close()

    // ── 9) 새 공고 날짜 빠른 고르기 ──
    const ctxJ = await mk(A)
    const pj = await ctxJ.newPage()
    await pj.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    const tiles = pj.locator('[data-quick-date]')
    const sat = nextDow(today, 6), sun = nextDow(today, 0)
    const want = [['today', '오늘', today], ['tomorrow', '내일', tomorrow], ...[['sat', '토', sat], ['sun', '일', sun]].sort((x, y) => x[2].localeCompare(y[2]))]
    const got = await tiles.evaluateAll((els) => els.map((e) => [e.getAttribute('data-quick-date'), e.textContent.replace(/\s+/g, ' ').trim(), e.getBoundingClientRect().top]))
    ok('9 네 칸: 오늘·내일·다가오는 토·일 (날짜 순) + 날짜', got.length === 4 && want.every((w, i) => got[i][0] === w[0] && got[i][1].includes(w[1]) && got[i][1].includes(md(w[2]))), JSON.stringify(got))
    ok('9 360px 한 줄 (네 칸 높이 같음) · 옆으로 밀림 없음', new Set(got.map((g) => Math.round(g[2]))).size === 1 && (await noSide(pj)))
    const satColor = await pj.locator('[data-quick-date="sat"] span').last().evaluate((e) => getComputedStyle(e).color)
    const sunColor = await pj.locator('[data-quick-date="sun"] span').last().evaluate((e) => getComputedStyle(e).color)
    ok('9 토 날짜 하늘색 · 일 날짜 분홍', satColor !== sunColor && /rgb|oklch|lab/.test(satColor) && /rgb|oklch|lab/.test(sunColor), `${satColor} / ${sunColor}`)
    ok("9 시작일 전엔 '기간' 줄 없음", (await pj.locator('[data-quick-span]').count()) === 0)
    await pj.click('[data-quick-date="tomorrow"]')
    await pj.waitForTimeout(250)
    ok("9 '내일' → 시작일 칸 = 내일 · 눌린 칸 ✓", (await pj.inputValue('input[name=start_date]')) === tomorrow && (await pj.getAttribute('[data-quick-date="tomorrow"]', 'aria-pressed')) === 'true' && (await pj.locator('[data-quick-date="tomorrow"] [data-quick-check]').count()) === 1)
    ok("9 '기간' 줄 나옴 · '하루' 눌림", (await pj.locator('[data-quick-span]').count()) === 3 && (await pj.getAttribute('[data-quick-span="1"]', 'aria-pressed')) === 'true')
    const spanTops = await pj.locator('[data-quick-span]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)))
    ok("9 '기간' 줄도 360px 한 줄 (하루·2일·3일 높이 같음) · 끝나는 날 표시", new Set(spanTops).size === 1 && one(await pj.textContent('[data-quick-span="3"]')).includes(md(addDays(tomorrow, 2))), JSON.stringify(spanTops))
    if (SHOTS) {
      await pj.locator('[data-date-quick]').evaluate((el) => el.closest('details, section, div').scrollIntoView({ block: 'center' }))
      await pj.waitForTimeout(300)
    }
    await pj.click('[data-quick-span="2"]')
    await pj.waitForTimeout(250)
    const endHint = one(await pj.locator('input[name=end_date]').evaluate((el) => el.closest('label, div').textContent))
    ok("9 '2일' → 종료일 = 내일+1 · 칸 안내 '2일'", (await pj.inputValue('input[name=end_date]')) === addDays(tomorrow, 1) && endHint.includes('2일') && (await pj.getAttribute('[data-quick-span="2"]', 'aria-pressed')) === 'true', endHint)
    if (SHOTS) await pj.locator('[data-date-quick]').evaluate((el) => el.parentElement.parentElement.scrollIntoView({ block: 'center' }))
    if (SHOTS) await pj.screenshot({ path: `${SHOTS}/554-date-quick.png` })
    await pj.click(`[data-quick-date="${sat < sun ? 'sat' : 'sun'}"]`)
    await pj.waitForTimeout(250)
    const wk = sat < sun ? sat : sun
    ok('9 기간을 고른 채 주말 칸 → 기간(2일) 그대로 따라감', (await pj.inputValue('input[name=start_date]')) === wk && (await pj.inputValue('input[name=end_date]')) === addDays(wk, 1) && (await pj.getAttribute('[data-quick-span="2"]', 'aria-pressed')) === 'true')
    await pj.click('[data-quick-span="1"]')
    await pj.waitForTimeout(250)
    ok("9 '하루' → 종료일 비움", (await pj.inputValue('input[name=end_date]')) === '' && (await pj.getAttribute('[data-quick-span="1"]', 'aria-pressed')) === 'true')
    await pj.fill('input[name=start_date]', today)
    await pj.waitForTimeout(250)
    ok("9 칸에 직접 오늘 날짜를 써도 '오늘' 칸 ✓", (await pj.getAttribute('[data-quick-date="today"]', 'aria-pressed')) === 'true' && (await pj.getAttribute('[data-quick-date="tomorrow"]', 'aria-pressed')) === 'false')
    ok('9 360px 옆으로 밀림 없음', await noSide(pj))

    // 칩으로 고른 날짜로 실제 저장
    const T = '날짜칩 저장 확인554'
    await pj.fill('input[name=title]', T)
    await pj.click('[data-quick-date="tomorrow"]')
    await pj.click('[data-quick-span="3"]')
    // ✏️ 사용자 요청 2026-12-30 (2027년 최저임금 서버 확인): 내일+2가 2027년이 될 수 있어 시급을 10,700원 이상으로 (예전: 회사 기본 시급 10,320원 그대로 저장)
    await pj.fill('input[name=hourly_wage]', '10800')
    await pj.waitForTimeout(250)
    await pj.locator('button[type=submit]', { hasText: '공고 등록' }).first().click()
    let saved = null
    for (let i = 0; i < 20 && !saved; i++) { await pj.waitForTimeout(500); saved = (await rest('jobs')).find((j) => j.title === T) }
    ok('9 저장: 고른 날짜 그대로 (내일 ~ 내일+2)', saved?.start_date === tomorrow && saved?.end_date === addDays(tomorrow, 2), saved ? `${saved.start_date}~${saved.end_date}` : 'not saved')
    if (saved) await rest(`jobs?id=eq.${saved.id}`, 'DELETE')

    // 공고 수정 화면엔 없음
    await pj.goto(`${D}/admin/jobs/${J}/edit`, { waitUntil: 'networkidle' })
    ok('9 공고 수정 화면엔 빠른 고르기 없음', (await pj.locator('[data-date-quick]').count()) === 0 && (await pj.locator('input[name=start_date]').count()) === 1)
    await ctxJ.close()

    const ctxJR = await mk(A, { reducedMotion: 'reduce' })
    const pjr = await ctxJR.newPage()
    await pjr.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    await pjr.click('[data-quick-date="today"]')
    await pjr.waitForTimeout(150)
    const a9 = await pjr.evaluate(() => [getComputedStyle(document.querySelector('[data-quick-check]')).animationName, getComputedStyle(document.querySelector('[data-quick-span]').parentElement).animationName])
    ok('9 움직임 줄이기: ✓ 톡·기간 줄 올라옴 없음', a9.every((x) => x === 'none'), JSON.stringify(a9))
    await ctxJR.close()
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message)
  } finally {
    // 정리 (가짜 데이터)
    for (const cid of [C1, C2, C4, C6]) await rest(`company_members?company_id=eq.${cid}&user_id=eq.${M2}`, 'DELETE').catch(() => {})
    for (const cid of [C2, C3, C4, C6]) await rest(`companies?id=eq.${cid}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${M2}`, 'DELETE').catch(() => {})
    await b.close()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
