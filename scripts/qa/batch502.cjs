// 묶음 502 (정기 개선 2026-12-07 02:35 KST)
// 기능 · 여러 회사 서류를 이어서 서명할 때: 서명하고 넘어간 다음 서류가 다른 회사 것이면
//   위 안내가 '서명했어요. 다음은 ○○ 서류예요. 남은 서류 n건도 이어서 서명해 주세요.' (회사 이름은 법인 표시 빼고)
//   + 서류 화면 '회사 · 공고' 줄이 옅은 노란 바탕 + 회사 이름 옆 '다른 회사' 작은 표시 (0.25초 톡 · 움직임 줄이기면 바로)
//   · 같은 회사 서류로 넘어가면 예전 안내 그대로 · 표시 없음 · 이미 서명한 서류·담당자 화면에는 표시 없음
// 디자인 · '서명할 서류 n/m' 줄: 여러 회사 서류가 섞여 있으면 '· 회사 n곳' + 회사가 바뀌는 칸 사이를 조금 더 띄움 (한 회사면 예전 그대로)
// node scripts/qa/batch502.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const DOC = 'dddddddd-0000-4000-8000-000000000004', DOC2 = 'dddddddd-0000-4000-8000-000000000005'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5020000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), J2 = id('cccccccc', 1), AP2 = id('eeeeeeee', 1), TPL2 = id('77777777', 1), DC2 = id('dddddddd', 1)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const see = (p, t, ms = 8000) => p.getByText(t).first().waitFor({ timeout: ms }).then(() => true, () => false)
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const anim = (loc) => loc.evaluate((el) => `${getComputedStyle(el).animationName} ${getComputedStyle(el).animationDuration}`).catch(() => '?')
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const pendingAgain = (docId) => rest(`signed_docs?id=eq.${docId}`, 'PATCH', { status: 'pending', signed_at: null, signature: null, body: null, signed_ip: null, signed_ua: null, company_snapshot: null })

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [d1] = await rest(`signed_docs?id=eq.${DOC}`)
  const [tpl] = await rest(`doc_templates?id=eq.${d1.template_id}`)
  // 둘째 회사 (법인 표시가 붙은 이름 → 안내에는 '둘째오공이'만) · 그 회사 공고에 W 확정 · W가 서명할 그 회사 서류 1건
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째오공이', verified: true, join_code: 'ZZZZ5021', created_at: at })
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('jobs', 'POST', { ...jb, id: J2, company_id: C2, company: { company_name: '주식회사 둘째오공이' }, title: '둘째회사 행사502', status: 'open', start_date: kday(3), end_date: kday(3), pay_day: null, applications: [], attendance: [], created_at: at })
  const [j2] = await rest(`jobs?id=eq.${J2}`)
  await rest('applications', 'POST', { id: AP2, job_id: J2, user_id: W, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: j2, user: { id: W, name: '근무자', phone: '01033334444' } })
  await rest('doc_templates', 'POST', { ...tpl, id: TPL2, company_id: C2 })
  await rest('signed_docs', 'POST', { ...d1, id: DC2, job_id: J2, company_id: C2, template_id: TPL2, status: 'pending', created_at: '2026-10-02T00:00:00Z' })
  const [dc2] = await rest(`signed_docs?id=eq.${DC2}`)
  ok('준비: 둘째 회사 서류 (회사 = 둘째)', dc2?.company_id === C2 && dc2?.status === 'pending', `${dc2?.company_id} ${dc2?.status}`)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false, big = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript((lg) => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); if (lg) localStorage.setItem('text-size', 'lg'); else localStorage.removeItem('text-size') } catch {} }, big)
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }
  const sign = async (p) => {
    await p.locator('canvas').evaluate((el) => el.scrollIntoView({ block: 'center' }))
    const box = await p.locator('canvas').boundingBox()
    await p.mouse.move(box.x + 30, box.y + 100)
    await p.mouse.down()
    for (let i = 1; i <= 12; i++) await p.mouse.move(box.x + 30 + i * 18, box.y + 100 + (i % 2 ? -30 : 30))
    await p.mouse.up()
    await p.locator('input[name=agree]').check()
    await p.getByRole('button', { name: '서명하고 제출하기' }).click()
  }
  const badge = (p) => p.locator('[data-doc-other-company]')
  const forLine = (p) => p.locator('[data-doc-for]')
  const qCo = (p) => p.locator('[data-doc-queue-companies]')

  // ── 1. 첫 서류(우리 회사): '서명할 서류 1/2 · 회사 2곳' + 회사 바뀌는 칸 띄움 · '다른 회사' 표시는 아직 없음 ──
  const p = await mk(W)
  await p.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  ok("줄: '서명할 서류 1/2'", await see(p, '서명할 서류 1/2'))
  ok("'· 회사 2곳' 표시", (await qCo(p).innerText().catch(() => '')).replace(/\s+/g, ' ').trim() === '· 회사 2곳', await qCo(p).innerText().catch(() => ''))
  const steps = p.locator('[data-doc-step]')
  ok('칸 2개 · 둘째 칸이 회사 바뀌는 칸', (await steps.count()) === 2 && (await steps.nth(1).getAttribute('data-doc-step-company-start')) === '' && (await steps.nth(0).getAttribute('data-doc-step-company-start')) === null)
  const gapInfo = await p.evaluate(() => {
    const s = [...document.querySelectorAll('[data-doc-step]')].map((e) => e.getBoundingClientRect())
    return s.length === 2 ? Math.round(s[1].left - s[0].right) : -1
  })
  ok('회사가 바뀌는 칸 사이가 더 넓음 (4px → 10px)', gapInfo >= 9 && gapInfo <= 11, String(gapInfo))
  const strip = p.locator('[data-doc-step]').first().locator('xpath=../..')
  ok('줄이 한 줄 (360px · 넘치지 않음)', await strip.evaluate((el) => el.getBoundingClientRect().height <= 48 && el.scrollWidth <= el.clientWidth + 1).catch(() => false), String(await strip.evaluate((el) => Math.round(el.getBoundingClientRect().height)).catch(() => '?')))
  ok("처음 서류: '다른 회사' 표시 없음 · 바탕 없음", (await badge(p).count()) === 0 && (await forLine(p).getAttribute('data-doc-for-other')) === null)
  ok('360px 옆으로 안 밀림 (첫 서류)', await noSide(p))
  if (SHOTS) await strip.screenshot({ path: `${SHOTS}/502-queue-two-companies.png` }).catch(() => {})

  // ── 2. 서명 → 다음은 둘째 회사 서류 ──
  await sign(p)
  ok("안내: '다음은 둘째오공이 서류예요' (법인 표시 빼고)", await see(p, /서명했어요\. 다음은 둘째오공이 서류예요\. 남은 서류 1건도 이어서 서명해 주세요\./, 15000))
  ok('둘째 회사 서류 주소 + cc=1', p.url().includes(`/docs/${DC2}`) && p.url().includes('cc=1'), p.url())
  await p.waitForLoadState('networkidle')
  ok("회사 이름 옆 '다른 회사'", (await badge(p).innerText().catch(() => '')).trim() === '다른 회사')
  ok('회사 이름은 그대로 전체 (주식회사 둘째오공이)', (await forLine(p).innerText().catch(() => '')).includes('주식회사 둘째오공이'))
  ok("'다른 회사' 0.25초 톡", (await anim(badge(p))).startsWith('pop 0.25s'), await anim(badge(p)))
  ok('줄 바탕이 옅은 노랑', (await forLine(p).getAttribute('data-doc-for-other')) === '' && /bg-amber-50/.test((await forLine(p).getAttribute('class')) ?? ''))
  ok('회사 · 공고 줄은 한 줄 (보통 글자 크기)', await forLine(p).evaluate((el) => el.getBoundingClientRect().height <= 34).catch(() => false), String(await forLine(p).evaluate((el) => Math.round(el.getBoundingClientRect().height)).catch(() => '?')))
  ok('남은 서류 1건이면 진행 줄 없음 (예전 그대로)', (await p.locator('[data-doc-step]').count()) === 0)
  ok('360px 옆으로 안 밀림 (다른 회사 서류)', await noSide(p))
  ok('우리 회사 서류는 서명됨', (await rest(`signed_docs?id=eq.${DOC}`))[0]?.status === 'signed')
  if (SHOTS) {
    await p.evaluate(() => scrollTo(0, 0))
    await p.waitForTimeout(400)
    await p.screenshot({ path: `${SHOTS}/502-other-company.png` }).catch(() => {})
  }

  // ── 3. 같은 회사 서류로 넘어가면 예전 그대로 ──
  await pendingAgain(DOC)
  await pendingAgain(DOC2)
  await rest(`signed_docs?id=eq.${DOC2}`, 'PATCH', { template_id: d1.template_id })
  await p.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  ok("세 건: '서명할 서류 1/3 · 회사 2곳'", (await see(p, '서명할 서류 1/3')) && (await qCo(p).innerText().catch(() => '')).includes('회사 2곳'))
  ok('우리 회사 두 칸은 붙고 셋째 칸(둘째 회사)만 띄움', (await p.locator('[data-doc-step-company-start]').count()) === 1 && (await p.locator('[data-doc-step]').nth(2).getAttribute('data-doc-step-company-start')) === '')
  await sign(p)
  ok('같은 회사: 예전 안내 그대로', await see(p, /서명했어요\. 남은 서류 2건도 이어서 서명해 주세요\./, 15000))
  ok('같은 회사: 회사 이름 안내 없음', !(await see(p, /다음은 .* 서류예요/, 800)))
  ok('같은 공고 서류 먼저 · cc 없음', p.url().includes(`/docs/${DOC2}`) && !p.url().includes('cc='), p.url())
  await p.waitForLoadState('networkidle')
  ok("같은 회사: '다른 회사' 표시 없음", (await badge(p).count()) === 0 && (await forLine(p).getAttribute('data-doc-for-other')) === null)
  ok("남은 두 건(우리·둘째): '1/2 · 회사 2곳'", (await see(p, '서명할 서류 1/2')) && (await qCo(p).count()) === 1)

  // ── 4. 한 회사 서류만 남으면 '회사 n곳' 없음 (예전 그대로) ──
  await rest(`signed_docs?id=eq.${DC2}`, 'PATCH', { status: 'void' })
  await pendingAgain(DOC)
  await p.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  ok("한 회사 두 건: '서명할 서류' 줄은 있고 '회사 n곳'·띄움 없음", (await p.locator('[data-doc-step]').count()) === 2 && (await qCo(p).count()) === 0 && (await p.locator('[data-doc-step-company-start]').count()) === 0)
  await rest(`signed_docs?id=eq.${DC2}`, 'PATCH', { status: 'pending' })

  // ── 5. 주소에 cc=1만 붙여도: 이미 서명한 서류 · 담당자 화면에는 표시 없음 ──
  // DOC2는 3번에서 아직 대기 → 서명된 서류로 바꿔서 확인
  await rest(`signed_docs?id=eq.${DOC2}`, 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
  await p.goto(`${D}/docs/${DOC2}?cc=1`, { waitUntil: 'networkidle' })
  ok("서명한 서류: cc=1이어도 '다른 회사' 없음", (await badge(p).count()) === 0)
  const pa = await mk(A)
  await pa.goto(`${D}/docs/${DC2}?cc=1`, { waitUntil: 'networkidle' })
  ok("담당자 화면: '다른 회사' 없음", (await badge(pa).count()) === 0 && (await pa.locator('[data-doc-for-other]').count()) === 0)

  // ── 6. 움직임 줄이기: 표시는 그대로 · 톡 없음 ──
  const pr = await mk(W, { reduce: true })
  await pr.goto(`${D}/docs/${DC2}?cc=1`, { waitUntil: 'networkidle' })
  ok("움직임 줄이기: '다른 회사' 보임", (await badge(pr).count()) === 1)
  ok('움직임 줄이기: 톡 없음', (await anim(badge(pr))).startsWith('none'), await anim(badge(pr)))

  // ── 7. 글자 크게 보기: 넘치지 않음 ──
  const pl = await mk(W, { big: true })
  await pl.goto(`${D}/docs/${DC2}?cc=1`, { waitUntil: 'networkidle' })
  ok("글자 크게: '다른 회사' 보임", await badge(pl).isVisible().catch(() => false))
  ok('글자 크게: 360px 옆으로 안 밀림', await noSide(pl))
  ok("글자 크게: '다른 회사' 글자가 잘리지 않음", await badge(pl).evaluate((el) => el.scrollWidth <= el.clientWidth + 1).catch(() => false))
  if (SHOTS) await forLine(pl).screenshot({ path: `${SHOTS}/502-lg.png` }).catch(() => {})

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `FAILS ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
