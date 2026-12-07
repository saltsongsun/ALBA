// 묶음 506 (정기 개선 2026-12-07 14:35 KST)
// 기능 · 근무자 휴대폰 (여러 회사): 지원 전 공고 화면에 '🕑 같은 날 이어지는 근무가 있어요'
//   - 시간은 안 겹치지만 같은 날 앞뒤로 3시간 안에 붙은 내 다른 근무 (확정·지원함) · 사이가 짧은 것부터 3개
//   - 다른 회사면 회사 짧은 이름(주식회사 뺀) 칩 · '끝나고 n 뒤 이 근무 시작' / '이 근무 끝나고 n 뒤 시작' · 같은 장소면 '같은 장소'
//   - 장소가 다르면 '장소가 다르면 이동 시간을 확인해 주세요.' · 두 근무를 한 줄 막대로 (0.25초 자라남)
//   - 이미 지원한 공고 · 로그아웃 · 취소한 지원 · 취소된 공고 · 3시간 넘게 떨어진 근무 · 시간이 겹치는 근무(겹침 안내로) → 안 뜸
// 자료 분리: 남(다른 근무자)의 근무는 내 공고 화면에 안 뜸 (반대로도)
// 디자인: 승인 대기 화면(/start/wait) 불러오는 동안 신청 카드 모양 (data-skeleton=join-wait) · 다 불러오면 예전 화면 그대로
// node scripts/qa/batch506.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const APPLICANT = '33333333-0000-4000-8000-000000000011'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5060000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const JA = id('cccccccc', 1), JB = id('cccccccc', 2), JD = id('cccccccc', 3), JE = id('cccccccc', 4), JF = id('cccccccc', 5), JG = id('cccccccc', 6), JH = id('cccccccc', 7), JX = id('cccccccc', 8)
const U = id('aaaaaaaa', 1)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const WD = ['일', '월', '화', '수', '목', '금', '토']
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}(${WD[new Date(`${d}T00:00:00Z`).getUTCDay()]})`

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${base.company_id}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const ADDR1 = '서울 중구 세종대로 110', ADDR2 = '서울 송파구 올림픽로 424'
  const job = async (jid, co, coName, title, day, st, et, { address = ADDR2, location_name = '올림픽공원', status = 'open' } = {}) => {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName }, title, status, start_date: kday(day), end_date: kday(day), start_time: st, end_time: et, address, location_name, applications: [], attendance: [], created_at: at })
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const app = (n, jid, uid, status, j) => rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: jid, user_id: uid, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: null, created_at: at, job: j, user: { id: uid } })
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 이어일', verified: true, join_code: 'ZZZZ5061', created_at: at })
  const coName1 = c1?.company_name ?? ''
  // 볼 공고 JB: 우리 회사 · 모레 14:00~18:00 · 올림픽공원
  await job(JB, base.company_id, coName1, '오후행사506', 2, '14:00:00', '18:00:00')
  // W의 다른 근무
  const ja = await job(JA, C2, '주식회사 이어일', '오전행사506', 2, '09:00:00', '13:00:00', { address: ADDR1, location_name: '시청광장' }) // 다른 회사 · 확정 · 1시간 전 끝남
  await app(1, JA, W, 'approved', ja)
  const jd = await job(JD, base.company_id, coName1, '저녁행사506', 2, '19:30:00', '22:00:00') // 같은 회사 · 지원함 · 같은 장소 · 1시간 30분 뒤
  await app(2, JD, W, 'applied', jd)
  const je = await job(JE, C2, '주식회사 이어일', '취소한지원506', 2, '18:20:00', '19:00:00') // 내가 취소한 지원 → 안 뜸
  await app(3, JE, W, 'cancelled', je)
  const jg = await job(JG, C2, '주식회사 이어일', '멀리떨어진506', 2, '22:30:00', '23:30:00') // 4시간 30분 뒤 → 안 뜸
  await app(4, JG, W, 'approved', jg)
  const jh = await job(JH, C2, '주식회사 이어일', '겹치는행사506', 2, '15:00:00', '16:00:00') // 시간이 겹침 → 겹침 안내로만
  await app(5, JH, W, 'approved', jh)
  const jx = await job(JX, C2, '주식회사 이어일', '취소된공고506', 2, '18:10:00', '19:00:00', { status: 'cancelled' }) // 공고가 취소됨 → 안 뜸
  await app(6, JX, W, 'approved', jx)
  const jf = await job(JF, C2, '주식회사 이어일', '남의근무506', 2, '12:30:00', '13:30:00') // 다른 근무자(APPLICANT) 확정 → W 화면엔 안 뜸
  await app(7, JF, APPLICANT, 'approved', jf)
  // 승인 대기 화면용: 회사 없는 새 관리자 U가 C2에 가입 신청
  const [au] = await rest(`users?id=eq.${A}`)
  await rest('users', 'POST', { ...au, id: U, name: '대기관리506', phone: '01050600001', is_super: false })
  await rest('company_join_requests', 'POST', { company_id: C2, user_id: U, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mkCtx = async ({ reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    return ctx
  }
  const as = async (ctx, uid) => {
    await ctx.clearCookies()
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
  }
  const page = async (ctx) => {
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }
  const near = (p) => p.locator('[data-near-shift]')
  const items = (p) => p.locator('[data-near-job]')
  const go = async (p, path) => {
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
  }

  // ── 1. W가 JB를 봄: 다른 회사 확정(1시간 전 끝남) + 같은 회사 지원함(1시간 30분 뒤) ──
  const ctx = await mkCtx()
  await as(ctx, W)
  const w = await page(ctx)
  await go(w, `/jobs/${JB}`)
  ok("지원 전 공고: '같은 날 이어지는 근무가 있어요' 안내", (await near(w).count()) === 1 && one(await near(w).innerText()).includes('같은 날 이어지는 근무가 있어요'))
  const ids = await items(w).evaluateAll((els) => els.map((e) => e.getAttribute('data-near-job')))
  ok('두 근무만 · 사이가 짧은 것부터 (확정 1시간 → 지원함 1시간 30분)', JSON.stringify(ids) === JSON.stringify([JA, JD]), JSON.stringify(ids))
  ok('사이(분) 값', (await items(w).first().getAttribute('data-near-gap')) === '60' && (await items(w).nth(1).getAttribute('data-near-gap')) === '90')
  const t1 = one(await items(w).first().innerText())
  ok("다른 회사 근무: 짧은 회사 이름 칩 '이어일' (주식회사 뺌)", one(await items(w).first().locator('[data-near-co]').innerText().catch(() => '')) === '이어일', t1)
  ok("다른 회사 근무 줄: 제목 · (확정) · 날짜 시간 · '끝나고 1시간 뒤 이 근무 시작'", t1.includes('오전행사506') && t1.includes('(확정)') && t1.includes(`${md(kday(2))} 09:00~13:00`) && t1.includes('끝나고 1시간 뒤 이 근무 시작'), t1)
  ok('다른 장소: 같은 장소 표시 없음', !t1.includes('같은 장소'))
  const t2 = one(await items(w).nth(1).innerText())
  ok('같은 회사 근무: 회사 칩 없음', (await items(w).nth(1).locator('[data-near-co]').count()) === 0)
  ok("같은 회사 근무 줄: (지원함) · '이 근무 끝나고 1시간 30분 뒤 시작' · 같은 장소", t2.includes('저녁행사506') && t2.includes('(지원함)') && t2.includes('19:30~22:00') && t2.includes('이 근무 끝나고 1시간 30분 뒤 시작') && t2.includes('같은 장소'), t2)
  ok("장소가 다른 근무가 있으면 '이동 시간을 확인해 주세요'", one(await near(w).innerText()).includes('장소가 다르면 이동 시간을 확인해 주세요.'))
  const txt = one(await near(w).innerText())
  ok('취소한 지원 · 3시간 넘게 떨어진 근무 · 취소된 공고 · 겹치는 근무 · 남의 근무는 안 뜸', !/취소한지원506|멀리떨어진506|취소된공고506|겹치는행사506|남의근무506/.test(txt), txt)
  ok('겹치는 근무는 예전 겹침 안내에 그대로', one(await w.locator('#apply').innerText()).includes('같은 시간에 잡힌 근무가 있어요') && one(await w.locator('#apply').innerText()).includes('겹치는행사506'))
  // 링크 · 막대
  ok('제목 누르면 그 공고로', (await items(w).first().locator('a').getAttribute('href')) === `/jobs/${JA}`)
  const bar = await items(w).first().evaluate((li) => {
    const box = li.querySelector('[data-near-bar]').getBoundingClientRect()
    const o = li.querySelector('[data-near-bar-other]').getBoundingClientRect()
    const t = li.querySelector('[data-near-bar-this]').getBoundingClientRect()
    return { bw: box.width, ox: o.left - box.left, ow: o.width, tx: t.left - box.left, tw: t.width }
  })
  // JA 09~13 · 사이 1시간 · JB 14~18 → 전체 9시간: 다른 근무 0~4/9, 이 근무 5/9~끝
  ok('막대: 다른 근무가 왼쪽(먼저) · 사이 빈칸 · 이 근무가 오른쪽', Math.abs(bar.ox) < 1 && Math.abs(bar.ow / bar.bw - 4 / 9) < 0.03 && Math.abs(bar.tx / bar.bw - 5 / 9) < 0.03 && Math.abs(bar.tw / bar.bw - 4 / 9) < 0.03, JSON.stringify(bar))
  const bar2 = await items(w).nth(1).evaluate((li) => {
    const box = li.querySelector('[data-near-bar]').getBoundingClientRect()
    const o = li.querySelector('[data-near-bar-other]').getBoundingClientRect()
    const t = li.querySelector('[data-near-bar-this]').getBoundingClientRect()
    return { bw: box.width, ox: o.left - box.left, tx: t.left - box.left }
  })
  ok('막대: 이 근무가 먼저면 이 근무가 왼쪽', bar2.tx < 1 && bar2.ox > bar2.bw * 0.5, JSON.stringify(bar2))
  const anim = await near(w).evaluate((el) => ({ n: getComputedStyle(el).animationName, d: getComputedStyle(el).animationDuration }))
  ok('안내는 0.25초 내려옴', anim.n !== 'none' && anim.d === '0.25s', JSON.stringify(anim))
  const banim = await items(w).first().locator('[data-near-bar-this]').evaluate((el) => ({ n: getComputedStyle(el).animationName, d: getComputedStyle(el).animationDuration }))
  ok('막대는 0.25초 자라남', banim.n !== 'none' && banim.d === '0.25s', JSON.stringify(banim))
  ok('360px: 옆으로 안 밀림', await noSide(w))
  const nb = await near(w).boundingBox()
  ok('안내 칸이 화면 폭 안', nb && nb.x >= 0 && nb.x + nb.width <= 361, JSON.stringify(nb))
  const lines = await items(w).evaluateAll((els) => els.map((e) => { const a = e.querySelector('a').getBoundingClientRect(); return Math.round(a.height) }))
  ok('제목 줄은 한 줄 (길면 … 처리)', lines.every((h) => h <= 24), JSON.stringify(lines))
  const rel = await w.locator('[data-near-text]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
  ok("'…뒤 시작' 말은 한 덩어리 (360px에서 '시작'만 아랫줄로 안 떨어짐)", rel.length === 2 && rel.every((h) => h <= 20), JSON.stringify(rel))
  if (SHOTS) {
    await near(w).scrollIntoViewIfNeeded()
    await w.evaluate(() => window.scrollBy(0, -80))
    await w.waitForTimeout(400)
    await w.screenshot({ path: `${SHOTS}/506-near.png` })
  }

  // ── 2. 지원한 공고에서는 안 뜸 · 로그아웃이면 안 뜸 ──
  await go(w, `/jobs/${JA}`)
  ok('이미 확정된 공고(JA)에서는 안 뜸 (사이 2시간인 근무가 있어도)', (await near(w).count()) === 0)
  await go(w, `/jobs/${JD}`)
  ok('지원한 공고(JD)에서도 안 뜸', (await near(w).count()) === 0)
  await as(ctx, null)
  await go(w, `/jobs/${JB}`)
  ok('로그아웃이면 안 뜸', (await near(w).count()) === 0)

  // ── 3. 자료 분리: 다른 근무자(APPLICANT)가 JB를 보면 자기 근무(남의근무506)만 · W 근무는 안 보임 ──
  await as(ctx, APPLICANT)
  await go(w, `/jobs/${JB}`)
  const at3 = (await near(w).count()) ? one(await near(w).innerText()) : ''
  ok('다른 근무자: 자기 근무만 (12:30~13:30 · 끝나고 30분 뒤)', at3.includes('남의근무506') && at3.includes('끝나고 30분 뒤 이 근무 시작'), at3)
  ok('다른 근무자 화면에 W의 근무 이름 안 보임', !/오전행사506|저녁행사506/.test(at3))
  // 관리자(A)는 근무자로 지원하지 않음 → 안내 없음
  await as(ctx, A)
  await go(w, `/jobs/${JB}`)
  ok('관리자 계정: 안내 없음', (await near(w).count()) === 0)
  await ctx.close()

  // ── 4. 움직임 줄이기 ──
  const rctx = await mkCtx({ reduce: true })
  await as(rctx, W)
  const r = await page(rctx)
  await go(r, `/jobs/${JB}`)
  const ra = await near(r).evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  const rb = await r.locator('[data-near-bar-this]').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 안내·막대 움직임 없이 바로', ra === 'none' && rb === 'none', `${ra} ${rb}`)
  if (SHOTS) {
    await near(r).scrollIntoViewIfNeeded()
    await r.screenshot({ path: `${SHOTS}/506-near-reduce.png` })
  }
  await rctx.close()

  // ── 5. 승인 대기 화면: 불러오는 동안 신청 카드 모양 → 다 불러오면 예전 화면 ──
  const html = await fetch(`${D}/start/wait`, { headers: { cookie: `alba_session=${cookie(U)}` } }).then((x) => x.text())
  ok('승인 대기 화면 첫 응답에 불러오는 중 모양 (data-skeleton=join-wait)', html.includes('data-skeleton="join-wait"'))
  ok('같은 응답 끝에 실제 화면 (승인을 기다리고 있어요 · 신청한 회사)', html.includes('승인을 기다리고 있어요') && html.includes('주식회사 이어일'))
  ok('불러오는 중 모양이 실제 화면보다 먼저 옴', html.indexOf('data-skeleton="join-wait"') < html.indexOf('승인을 기다리고 있어요'))
  const sctx = await mkCtx()
  await as(sctx, U)
  const s = await page(sctx)
  await go(s, '/start/wait')
  ok('다 불러오면 불러오는 중 모양은 사라지고 예전 화면 그대로', (await s.locator('[data-skeleton="join-wait"]').count()) === 0 && (await s.locator(`[data-join-wait="${C2}"]`).count()) === 1)
  ok('360px: 옆으로 안 밀림 (승인 대기)', await noSide(s))
  // 화면을 옮겨 갈 때: 불러오는 중 모양 → 실제 화면 (모양은 잠깐이라 보이면 크기만 확인 · 사진은 되면 찍음)
  await go(s, '/start')
  await s.evaluate(() => window.next?.router?.push('/start/wait'))
  const sk = await s.waitForSelector('[data-skeleton="join-wait"]', { timeout: 3000 }).then(() => true).catch(() => false)
  if (sk) {
    if (SHOTS) await s.screenshot({ path: `${SHOTS}/506-wait-skeleton.png` }).catch(() => {})
    const sb = await s.locator('[data-skeleton="join-wait"]').boundingBox().catch(() => null)
    if (sb) ok('불러오는 중 모양도 360px 안', sb.x >= 0 && sb.x + sb.width <= 361, JSON.stringify(sb))
  }
  await s.waitForSelector(`[data-join-wait="${C2}"]`, { timeout: 10000 }).catch(() => {})
  ok('옮겨 간 뒤 실제 승인 대기 화면 (불러오는 중 모양은 사라짐)', (await s.locator(`[data-join-wait="${C2}"]`).count()) === 1 && (await s.locator('[data-skeleton="join-wait"]').count()) === 0)
  // 로그아웃이면 예전처럼 로그인으로
  await as(sctx, null)
  await go(s, '/start/wait')
  await s.waitForURL(/\/login/, { timeout: 8000 }).catch(() => {})
  ok('로그아웃: 로그인 화면으로 (예전 그대로)', /\/login\?next=%2Fstart%2Fwait/.test(s.url()), s.url())
  await sctx.close()

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  // 정리
  await rest(`company_join_requests?user_id=eq.${U}`, 'DELETE')
  console.log(fails ? `FAILS=${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
