// 묶음 490 (정기 개선 2026-12-05 13:36 KST)
// 기능·디자인 · 관리자 '공고 · 출퇴근' > 지난 공고를 달별로 묶고 접기 (서류 메뉴 '달별로 묶고 접기'와 같은 방식 · 사용자 요청 "여기도 월별 관리"):
//   공고 시작일의 달로 묶음 · 최근 달부터 · 달 머리글 '2026년 11월' + '공고 n개 · 지급 n원 · 미지급 n건' (이번 달이면 '이번 달')
//   처음엔 가장 최근 달과 미지급이 남은 달만 펼침 · 나머지 달은 접혀 한 줄 요약만 · 찾는 중이면 모두 펼침
//   펴면 화살표가 0.2초 돌고 카드가 0.2초 내려옴 (움직임 줄이기면 바로) · 360px 옆으로 안 밀림 · 큰 화면은 달마다 표
//   진행·예정 탭은 예전 그대로 (달 묶음 없음) · 다른 회사 공고·금액은 섞이지 않음
// 기능 · 자료 분리 점검 16 (근무자 사진·대금 시트):
//   다른 회사 대표 M이 서버 동작을 직접 불러도(회사 쿠키를 우리 회사로 바꿔도) 우리 회사 근무자 사진 바꾸기·지우기 막힘
//   M의 대금 시트 맞추기는 우리 회사 시트로 가지 않음 (우리 회사 기록 없음) · 근무자 X2의 사진 바꾸기(관리자용) 막힘
//   대조: 우리 회사 관리자 A의 사진 바꾸기는 됨 · A의 대금 시트 맞추기는 회사 확인을 지나 '연결 전' 안내까지 감
// node scripts/qa/batch490.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const K = '33333333-0000-4000-8000-000000000011' // 우리 회사 지원자 (사진 있음)
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004900c2', M = 'aaaaaaaa-0000-4000-8000-0000004900a2'
const X2 = 'bbbbbbbb-0000-4000-8000-0000004900b2' // 관계없는 근무자
const jid = (n) => `cccccccc-0000-4000-8000-${(0x4900000 + n).toString(16).padStart(12, '0')}`
const aid = (n) => `eeeeeeee-0000-4000-8000-${(0x4900000 + n).toString(16).padStart(12, '0')}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const label = (ym) => `${Number(ym.slice(0, 4))}년 ${Number(ym.slice(5, 7))}월`
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args, form) =>
  p.evaluate(
    async ({ id, args, form }) => {
      const headers = { 'Next-Action': id, Accept: 'text/x-component' }
      let body
      if (form) {
        body = new FormData()
        for (const [k, v] of Object.entries(form)) for (const x of [].concat(v)) body.append(`_1_${k}`, x)
        body.append('0', JSON.stringify([...args, '$K1']))
      } else {
        body = JSON.stringify(args)
        headers['Content-Type'] = 'text/plain;charset=UTF-8'
      }
      const r = await fetch(location.pathname, { method: 'POST', headers, body })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text: await r.text() }
    },
    { id: idOf(file, name), args, form },
  )
const JPEG = 'data:image/jpeg;base64,' + fs.readFileSync(path.join(__dirname, 'face.jpg')).toString('base64')

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j1
  const [a0] = await rest(`attendance?job_id=eq.${J}`)
  const { job: _j, ...ab } = a0 ?? {}
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [uk] = await rest(`users?id=eq.${K}`)
  const [pk] = await rest(`user_photos?user_id=eq.${K}`)
  const [pw0] = await rest(`user_photos?user_id=eq.${W}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째490', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4901', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표490', phone: '01049000003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  await rest('users', 'POST', { ...uw, id: X2, name: '다른근무490', phone: '01049000002', created_at: at, bank_account_enc: null })

  // 지난 공고 (끝난 행사): 최근 달 1개 · 그 전 달 2개(다 지급) · 더 전 달 1개(미지급 남음) · 다른 회사 1개(미지급)
  const dRecent = kday(-3), dMid = kday(-35), dOld = kday(-70)
  const ymRecent = dRecent.slice(0, 7), ymMid = dMid.slice(0, 7), ymOld = dOld.slice(0, 7)
  const dMid2 = `${ymMid}-01` // 같은 달 첫날
  const job = async (n, title, d, co = C1) => {
    const j = { ...base, id: jid(n), company_id: co, title, event_name: null, start_date: d, end_date: d, status: 'done', meeting_point: '정문', created_at: at }
    await rest('jobs', 'POST', { ...j, applications: [{ status: 'approved' }] })
    return j
  }
  const work = (n, j, paid) =>
    rest('attendance', 'POST', { ...ab, id: aid(n), job_id: j.id, company_id: j.company_id, user_id: W, work_date: j.start_date, clock_in: `${j.start_date}T00:00:00Z`, clock_out: `${j.start_date}T09:00:00Z`, paid, paid_at: paid ? at : null, job: j })
  const jR = await job(1, '최근 달 행사490', dRecent)
  const jM1 = await job(2, '지난 달 행사490', dMid)
  const jM2 = await job(3, '지난 달 둘째 행사490', dMid2)
  const jO = await job(4, '미지급 남은 행사490', dOld)
  const jX = await job(5, '다른 회사 행사490', dRecent, C2)
  await work(2, jM1, true)
  await work(3, jM2, true)
  await work(4, jO, false)
  await work(5, jX, false)

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }

  // ── 1. 지난 공고: 달별로 묶기 ──
  const a = await page(A)
  await a.goto(`${D}/admin/jobs?tab=past`, { waitUntil: 'networkidle' })
  const months = a.locator('[data-jobs-month]')
  const yms = await months.evaluateAll((els) => els.map((e) => e.getAttribute('data-jobs-month')))
  ok('달 묶음: 최근 달부터 차례로', yms.length >= 3 && yms.join() === [...yms].sort().reverse().join() && [ymRecent, ymMid, ymOld].every((y) => yms.includes(y)), yms.join(','))
  const month = (ym) => a.locator(`[data-jobs-month="${ym}"]`)
  const isOpen = (ym) => month(ym).evaluate((e) => e.open)
  ok('가장 최근 달은 펼쳐 둠', (await isOpen(yms[0])) && (await isOpen(ymRecent)) === (ymRecent === yms[0] || (await month(ymRecent).locator('[data-jobs-month-unpaid]').count()) > 0))
  ok('미지급이 남은 달은 펼쳐 둠', await isOpen(ymOld))
  ok('다 지급한 지난 달은 접어 둠 (카드 안 보임)', !(await isOpen(ymMid)) && !(await month(ymMid).locator('a.card-link').first().isVisible()))
  const head = (ym) => month(ym).locator('summary h2')
  ok(`달 머리글 '${label(ymMid)}'`, one(await head(ymMid).innerText()) === label(ymMid), one(await head(ymMid).innerText()))
  ok("'이번 달'은 이번 달 묶음에만", (await a.locator('[data-jobs-month] summary .badge', { hasText: '이번 달' }).count()) === (yms.includes(kday().slice(0, 7)) ? 1 : 0) && (ymOld === kday().slice(0, 7) || (await head(ymOld).innerText()).indexOf('이번 달') < 0))
  // 요약 줄: 공고 수 = 그 달 카드 수 · 지급 합계 = 그 달 카드 지급총액 합 · 미지급 = 미지급 공고 수
  const sum = async (ym) => one(await month(ym).locator('[data-jobs-month-sum]').innerText())
  const cardsIn = (ym) => month(ym).locator('div.lg\\:hidden > a.card-link')
  const wageSum = async (ym) => (await cardsIn(ym).locator('[data-job-wage] b').allTextContents()).reduce((s, t) => s + Number(t.replace(/[^0-9]/g, '')), 0)
  const midWage = await wageSum(ymMid)
  ok(`접힌 달 요약: '공고 2개 · 지급 ${midWage.toLocaleString()}원'`, (await cardsIn(ymMid).count()) === 2 && midWage > 0 && (await sum(ymMid)) === `공고 2개 · 지급 ${midWage.toLocaleString()}원`, await sum(ymMid))
  const oldSum = await sum(ymOld)
  ok("미지급 달 요약 끝에 빨간 '· 미지급 1건' + 카드에 '💰 미지급 1명'", oldSum.endsWith('· 미지급 1건') && (await month(ymOld).locator('[data-jobs-month-unpaid="1"]').evaluate((e) => e.classList.contains('text-rose-600') && getComputedStyle(e).color !== getComputedStyle(e.parentElement).color)) && (await month(ymOld).getByText('💰 미지급 1명').first().isVisible()), oldSum)
  ok('최근 달: 지급 기록 없으면 금액 없이 공고 수만', /^공고 \d+개/.test(await sum(ymRecent)) && (await sum(ymRecent)).startsWith(`공고 ${await cardsIn(ymRecent).count()}개`))
  ok('다른 회사 공고·금액은 안 섞임', (await a.locator('main').innerText()).indexOf('다른 회사 행사490') < 0)
  ok('달마다 카드는 그 달 공고만', (await cardsIn(ymMid).evaluateAll((els) => els.map((e) => e.getAttribute('href')))).sort().join() === [`/admin/jobs/${jM1.id}`, `/admin/jobs/${jM2.id}`].sort().join() && (await cardsIn(ymOld).evaluateAll((els) => els.map((e) => e.getAttribute('href')))).includes(`/admin/jobs/${jO.id}`))
  ok('360px 옆으로 안 밀림', await noSide(a))
  // 요약 덩어리('지급 1,200,000원')는 줄이 바뀌어도 끊기지 않음
  ok("요약 덩어리마다 한 줄 ('지급 n원'이 두 줄로 안 끊김)", await month(ymMid).locator('[data-jobs-month-sum] > span').evaluateAll((els) => els.every((e) => new Set([...e.getClientRects()].map((r) => Math.round(r.top))).size === 1)))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/490-past-months.png`, fullPage: true }).catch(() => {})
  // 보고용 캡처: 아래 탭을 가리고 달 묶음만 (2배 선명하게)
  if (SHOTS) {
    const s = await page(A, { deviceScaleFactor: 2 })
    await s.goto(`${D}/admin/jobs?tab=past`, { waitUntil: 'networkidle' })
    await s.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
    await s.locator('[data-jobs-months]').screenshot({ path: `${SHOTS}/490-past-months-report.png` }).catch(() => {})
    await s.context().close()
  }

  // ── 2. 접힌 달 펴기: 화살표 0.2초 · 카드 0.2초 내려옴 ──
  await month(ymMid).locator('summary').click()
  await a.waitForTimeout(80)
  const anim = await month(ymMid).locator('[data-jobs-month-list]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
  const chev = await month(ymMid).locator('summary svg').evaluate((e) => [getComputedStyle(e).transitionProperty, getComputedStyle(e).transitionDuration])
  ok('누르면 펼쳐지고 카드가 보임', (await isOpen(ymMid)) && (await cardsIn(ymMid).first().isVisible()))
  ok('펼 때 카드가 0.2초 내려옴 (slide-down)', anim[0] === 'slide-down' && anim[1] === '0.2s', anim.join(' '))
  ok('화살표가 0.2초 돌아감', chev[0].includes('transform') && chev[1] === '0.2s', chev.join(' '))
  await a.waitForTimeout(300)
  if (SHOTS) await month(ymMid).screenshot({ path: `${SHOTS}/490-month-open.png` }).catch(() => {})
  await month(ymMid).locator('summary').click()
  ok('다시 누르면 접힘', !(await isOpen(ymMid)))

  // ── 3. 찾는 중이면 모두 펼침 · 진행·예정 탭은 그대로 ──
  await a.goto(`${D}/admin/jobs?tab=past&q=${encodeURIComponent('행사490')}`, { waitUntil: 'networkidle' })
  const opens = await a.locator('[data-jobs-month]').evaluateAll((els) => els.map((e) => e.open))
  ok("'행사490'으로 찾으면 모든 달 펼침 · 다른 회사 공고 없음", opens.length >= 3 && opens.every(Boolean) && (await a.locator('div.lg\\:hidden > a.card-link').count()) === 4)
  await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  ok('진행·예정 탭은 예전처럼 (달 묶음 없음 · 카드 그대로)', (await a.locator('[data-jobs-month]').count()) === 0 && (await a.locator(`div.lg\\:hidden > a[href="/admin/jobs/${J}"]`).count()) === 1)

  // ── 4. 움직임 줄이기 · 큰 화면 ──
  const r = await page(A, { reducedMotion: 'reduce' })
  await r.goto(`${D}/admin/jobs?tab=past`, { waitUntil: 'networkidle' })
  await r.locator(`[data-jobs-month="${ymMid}"] summary`).click()
  const rd = await r.locator(`[data-jobs-month="${ymMid}"] [data-jobs-month-list]`).evaluate((e) => parseFloat(getComputedStyle(e).animationDuration))
  ok('움직임 줄이기: 바로 펼쳐짐 (움직임 없음)', rd < 0.01, String(rd))
  const big = await page(A, { viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 })
  await big.goto(`${D}/admin/jobs?tab=past`, { waitUntil: 'networkidle' })
  const tables = await big.locator('[data-jobs-month] table').count()
  ok('큰 화면: 달마다 표 · 펼친 달의 표는 보임', tables === yms.length && (await big.locator(`[data-jobs-month="${ymOld}"] table`).isVisible()) && (await big.locator(`[data-jobs-month="${ymOld}"] table a[href="/admin/jobs/${jO.id}"]`).isVisible()), `${tables}/${yms.length}`)

  // ── 5. 다른 회사 대표 M: 자기 회사 달만 ──
  const m = await page(M)
  await m.goto(`${D}/admin/jobs?tab=past`, { waitUntil: 'networkidle' })
  const myms = await m.locator('[data-jobs-month]').evaluateAll((els) => els.map((e) => e.getAttribute('data-jobs-month')))
  const mt = await m.locator('main').innerText()
  ok('M 지난 공고: 자기 회사 달 하나 · 우리 회사 공고 없음', myms.join() === ymRecent && mt.includes('다른 회사 행사490') && !/최근 달 행사490|지난 달 행사490|미지급 남은 행사490/.test(mt), myms.join())
  ok("M 달 요약: '공고 1개 · 지급 …원 · 미지급 1건' (자기 회사 금액만)", /^공고 1개 · 지급 [\d,]+원 · 미지급 1건$/.test(one(await m.locator('[data-jobs-month-sum]').innerText())), one(await m.locator('[data-jobs-month-sum]').innerText()))

  // ── 6. 자료 분리 점검 16: 근무자 사진 · 대금 시트 ──
  const photoOf = async (u) => ((await rest(`user_photos?user_id=eq.${u}`)) ?? [])[0] ?? null
  const photoAt = async (u) => ((await rest(`users?id=eq.${u}`)) ?? [])[0]?.photo_at ?? null
  const kAt0 = await photoAt(K)
  for (const withCookie of [false, true]) {
    const tag = withCookie ? ' (회사 쿠키를 우리 회사로)' : ''
    if (withCookie) await m.context().addCookies([{ name: 'hw_company', value: C1, url: D }])
    await m.goto(`${D}/admin/settings`, { waitUntil: 'domcontentloaded' })
    const r1 = await call(m, 'photo', 'savePhoto', [W, null], { photo: JPEG })
    ok(`M: 우리 회사 근무자 W 사진 바꾸기 막힘${tag}`, r1.text.includes('이 회사에 지원한 근무자가 아닙니다') && (await photoOf(W))?.data === pw0?.data && (await photoAt(W)) === (uw.photo_at ?? null), r1.text.slice(-120))
    const r2 = await call(m, 'photo', 'savePhoto', [K, null], { remove: '1' })
    ok(`M: 우리 회사 지원자 K 사진 지우기 막힘${tag}`, r2.text.includes('이 회사에 지원한 근무자가 아닙니다') && (await photoOf(K))?.data === pk?.data && (await photoAt(K)) === kAt0, r2.text.slice(-120))
    const r3 = await call(m, 'ledger', 'syncLedgerNow', [], { from: '/admin/settings' })
    ok(`M: 대금 시트 맞추기는 우리 회사 시트로 안 감${tag}`, r3.redirect.includes('대금 시트 연동 대상이 아니에요'), r3.redirect || String(r3.status))
  }
  const x = await page(X2)
  await x.goto(`${D}/me`, { waitUntil: 'domcontentloaded' })
  const r4 = await call(x, 'photo', 'savePhoto', [K, null], { remove: '1' })
  ok('근무자 X2: 관리자용 사진 지우기 막힘', (await photoOf(K))?.data === pk?.data && !r4.text.includes('"ok"'), `${r4.status} ${r4.redirect}`)
  const logs = ((await rest('audit_logs')) ?? []).filter((l) => [M, X2].includes(l.actor_id))
  ok('M·X2 이름으로 사진·대금 시트 기록 없음', !logs.some((l) => /^photo\.|^ledger\./.test(l.action)), logs.map((l) => l.action).join(','))
  // 대조: 우리 회사 관리자 A
  await a.goto(`${D}/admin/settings`, { waitUntil: 'domcontentloaded' })
  const c1r = await call(a, 'photo', 'savePhoto', [W, null], { photo: JPEG })
  ok('대조: 우리 회사 관리자 A는 W 사진 바꿈', !!(await photoOf(W))?.data && (await photoOf(W)).updated_by === A && !c1r.text.includes('지원한 근무자가 아닙니다'))
  const c2r = await call(a, 'ledger', 'syncLedgerNow', [], { from: '/admin/settings' })
  ok("대조: A의 대금 시트 맞추기는 회사 확인을 지나 '연결 전' 안내", c2r.redirect.includes('아직 연결되지 않았어요'), c2r.redirect)

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()

  // 정리 (가짜 DB를 처음처럼)
  for (let n = 1; n <= 5; n++) await rest(`jobs?id=eq.${jid(n)}`, 'DELETE')
  for (let n = 2; n <= 5; n++) await rest(`attendance?id=eq.${aid(n)}`, 'DELETE')
  if (pw0) await rest('user_photos', 'POST', pw0)
  else await rest(`user_photos?user_id=eq.${W}`, 'DELETE')
  await rest('users', 'POST', { ...uw })
  await rest('users', 'POST', { ...uk })
  await rest(`company_members?user_id=eq.${M}`, 'DELETE')
  for (const u of [M, X2]) await rest(`users?id=eq.${u}`, 'DELETE')
  await rest(`companies?id=eq.${C2}`, 'DELETE')
  for (const l of ((await rest('audit_logs')) ?? []).filter((l) => [M, X2].includes(l.actor_id) || (l.actor_id === A && /^photo\./.test(l.action) && l.target_user_id === W))) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE')
  ok('정리: W 사진 처음대로', ((await photoOf(W))?.data ?? null) === (pw0?.data ?? null) && ((await photoAt(W)) ?? null) === (uw.photo_at ?? null))
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
