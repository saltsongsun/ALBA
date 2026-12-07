// 묶음 507 (정기 개선 2026-12-07 17:35 KST)
// 기능 · 근무자 휴대폰 (여러 회사):
//   1) 공고 화면 '⚠️ 같은 시간에 잡힌 근무가 있어요' — 다른 회사면 짧은 회사 이름 칩 · 날짜·시간 한 덩어리 · 'n시간 겹쳐요'
//      · 하루짜리 공고면 '같은 시간에는 한 곳만 근무할 수 있어요.' (여러 날 행사는 예전 문장 그대로)
//   2) 홈 공고 목록 카드: 내 근무(확정·지원) 앞뒤 3시간 안에 붙은 공고에 '🕑 내 근무와 n 간격' (사이가 없으면 '내 근무 바로 앞뒤')
//      · 겹치는 공고는 겹침 표시만 · 내가 지원한 공고 · 3시간 넘게 떨어진 공고 · 로그아웃이면 안 붙음
// 디자인: 겹침 막대 두 줄 (위: 내 다른 근무 · 아래: 이 근무 · 겹치는 구간 빨간 띠) 0.25초 자라남 · 띠는 0.25초 뒤 0.2초 · 움직임 줄이기면 바로
// 자료 분리: 남(다른 근무자)의 근무 기준 간격은 내 목록에 안 붙음 (반대로도)
// node scripts/qa/batch507.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const APPLICANT = '33333333-0000-4000-8000-000000000011'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5070000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const JA = id('cccccccc', 1), JB = id('cccccccc', 2), JC = id('cccccccc', 3), JM = id('cccccccc', 4), JD = id('cccccccc', 5), JS = id('cccccccc', 6), JZ = id('cccccccc', 7), JG = id('cccccccc', 8), JF = id('cccccccc', 9), JN = id('cccccccc', 10)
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
  const coName1 = c1?.company_name ?? ''
  const job = async (jid, co, coName, title, day, st, et, { last = day } = {}) => {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName }, title, status: 'open', start_date: kday(day), end_date: kday(last), start_time: st, end_time: et, applications: [], attendance: [], created_at: at })
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const app = (n, jid, uid, status, j) => rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: jid, user_id: uid, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: null, created_at: at, job: j, user: { id: uid } })
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 이어칠', verified: true, join_code: 'ZZZZ5071', created_at: at })
  // W의 근무: 다른 회사 확정 JA (모레 09~13) · 같은 회사 지원함 JD (모레 19~22)
  const ja = await job(JA, C2, '주식회사 이어칠', '오전근무507', 2, '09:00:00', '13:00:00')
  await app(1, JA, W, 'approved', ja)
  const jd = await job(JD, base.company_id, coName1, '저녁근무507', 2, '19:00:00', '22:00:00')
  await app(2, JD, W, 'applied', jd)
  // 볼 공고들 (우리 회사)
  await job(JB, base.company_id, coName1, '이어하기507', 2, '14:00:00', '18:00:00') // JA 끝나고 1시간 뒤 → '내 근무와 1시간 간격'
  await job(JC, base.company_id, coName1, '겹침하루507', 2, '12:00:00', '15:00:00') // JA와 1시간 겹침 (하루짜리)
  await job(JM, base.company_id, coName1, '겹침여러날507', 2, '10:00:00', '12:00:00', { last: 3 }) // JA와 2시간 겹침 (여러 날)
  await job(JS, base.company_id, coName1, '밤겹침507', 2, '21:30:00', '23:00:00') // JD(같은 회사 · 지원함)와 30분 겹침
  await job(JZ, base.company_id, coName1, '바로이어507', 2, '13:00:00', '14:00:00') // JA 끝나자마자 → '내 근무 바로 앞뒤'
  await job(JG, base.company_id, coName1, '새벽멀리507', 2, '03:00:00', '05:00:00') // JA와 4시간 떨어짐 → 표시 없음
  // 다른 근무자(APPLICANT)의 근무와 그 가까이 공고 — W 목록엔 안 붙음 (APPLICANT 목록엔 붙음)
  const jf = await job(JF, C2, '주식회사 이어칠', '남의근무507', 3, '02:00:00', '04:00:00')
  await app(3, JF, APPLICANT, 'approved', jf)
  await job(JN, base.company_id, coName1, '남의옆507', 3, '04:30:00', '05:00:00')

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
  const go = async (p, path) => {
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
  }
  const box = (p) => p.locator('[data-clash-box]')
  const item = (p, jid) => p.locator(`[data-clash-job="${jid}"]`)
  const card = (p, t) => p.locator('a.card-link', { hasText: t })

  // ── 1. 공고 화면: 하루짜리 JC (다른 회사 확정 JA와 1시간 겹침) ──
  const ctx = await mkCtx()
  await as(ctx, W)
  const w = await page(ctx)
  await go(w, `/jobs/${JC}`)
  ok("겹침 안내 '같은 시간에 잡힌 근무가 있어요'", (await box(w).count()) === 1 && one(await box(w).innerText()).includes('같은 시간에 잡힌 근무가 있어요'))
  ok('겹치는 근무는 JA 하나', (await box(w).locator('[data-clash-job]').count()) === 1 && (await item(w, JA).count()) === 1)
  ok("다른 회사: 짧은 회사 이름 칩 '이어칠' (주식회사 뺌)", one(await item(w, JA).locator('[data-clash-co]').innerText().catch(() => '')) === '이어칠')
  const t1 = one(await item(w, JA).innerText())
  ok("줄: 제목 · (확정) · 날짜 시간 · '1시간 겹쳐요'", t1.includes('오전근무507') && t1.includes('(확정)') && t1.includes(`${md(kday(2))} 09:00~13:00`) && t1.includes('1시간 겹쳐요'), t1)
  ok('겹치는 분 값 60', (await item(w, JA).getAttribute('data-clash-min')) === '60')
  ok("하루짜리 공고: '같은 시간에는 한 곳만 근무할 수 있어요.'", one(await w.locator('[data-clash-foot]').innerText()) === '같은 시간에는 한 곳만 근무할 수 있어요.')
  ok('제목 누르면 그 공고로', (await item(w, JA).locator('a').getAttribute('href')) === `/jobs/${JA}`)
  // 막대: JA 09~13 · JC 12~15 → 전체 6시간: 위(다른 근무) 0~4/6 · 아래(이 근무) 3/6~6/6 · 겹침 3/6~4/6
  const bar = await item(w, JA).evaluate((li) => {
    const r = (s) => li.querySelector(s).getBoundingClientRect()
    const bx = r('[data-clash-bar]'), o = r('[data-clash-bar-other]'), t = r('[data-clash-bar-this]'), v = r('[data-clash-bar-over]')
    return { bw: bx.width, ox: (o.left - bx.left) / bx.width, ow: o.width / bx.width, tx: (t.left - bx.left) / bx.width, tw: t.width / bx.width, vx: (v.left - bx.left) / bx.width, vw: v.width / bx.width, oy: o.top, ty: t.top, vt: v.top, vb: v.bottom, ob: o.bottom, tb: t.bottom }
  })
  const near = (a, b) => Math.abs(a - b) < 0.03
  ok('막대: 다른 근무는 위 줄 0~4/6', near(bar.ox, 0) && near(bar.ow, 4 / 6), JSON.stringify(bar))
  ok('막대: 이 근무는 아래 줄 3/6~끝', bar.ty > bar.oy && near(bar.tx, 3 / 6) && near(bar.tw, 3 / 6))
  ok('겹치는 구간 띠 3/6~4/6 · 두 줄을 가로지름', near(bar.vx, 3 / 6) && near(bar.vw, 1 / 6) && bar.vt <= bar.oy && bar.vb >= bar.tb)
  const an = async (sel) => item(w, JA).locator(sel).evaluate((el) => ({ n: getComputedStyle(el).animationName, d: getComputedStyle(el).animationDuration, l: getComputedStyle(el).animationDelay }))
  const aThis = await an('[data-clash-bar-this]')
  const aOver = await an('[data-clash-bar-over]')
  ok('막대는 0.25초 자라남', aThis.n !== 'none' && aThis.d === '0.25s', JSON.stringify(aThis))
  ok('겹침 띠는 0.25초 뒤 0.2초', aOver.n !== 'none' && aOver.d === '0.2s' && aOver.l === '0.25s', JSON.stringify(aOver))
  ok('360px: 옆으로 안 밀림', await noSide(w))
  const bb = await box(w).boundingBox()
  ok('안내 칸이 화면 폭 안', bb && bb.x >= 0 && bb.x + bb.width <= 361, JSON.stringify(bb))
  ok("'n시간 겹쳐요'는 한 덩어리 (한 줄)", (await w.locator('[data-clash-text]').evaluate((e) => Math.round(e.getBoundingClientRect().height))) <= 20)
  ok('제목 줄은 한 줄', (await item(w, JA).locator('a').evaluate((e) => Math.round(e.getBoundingClientRect().height))) <= 24)
  ok("이어지는 근무 안내는 없음 (겹치는 근무는 겹침 안내로만)", (await w.locator('[data-near-shift]').count()) === 0)
  if (SHOTS) {
    await w.waitForTimeout(500)
    await box(w).scrollIntoViewIfNeeded()
    await w.evaluate(() => window.scrollBy(0, -80))
    await w.screenshot({ path: `${SHOTS}/507-clash.png` })
  }

  // ── 2. 여러 날 행사 JM: 2시간 겹침 · 예전 문장 그대로 ──
  await go(w, `/jobs/${JM}`)
  ok("여러 날 행사: '2시간 겹쳐요'", one(await item(w, JA).locator('[data-clash-text]').innerText().catch(() => '')) === '2시간 겹쳐요' && (await item(w, JA).getAttribute('data-clash-min')) === '120')
  ok('여러 날 행사: 예전 안내 문장 그대로', one(await w.locator('[data-clash-foot]').innerText()) === '겹치는 날은 근무할 수 없어요. 여러 날 행사라면 가능한 날짜만 골라 지원해 주세요.')

  // ── 3. 같은 회사 지원함 JD와 30분 겹침 (JS): 회사 칩 없음 ──
  await go(w, `/jobs/${JS}`)
  ok('같은 회사 근무: 회사 칩 없음', (await item(w, JD).count()) === 1 && (await item(w, JD).locator('[data-clash-co]').count()) === 0)
  const t3 = one(await item(w, JD).innerText())
  ok("같은 회사 줄: (지원함) · '30분 겹쳐요'", t3.includes('저녁근무507') && t3.includes('(지원함)') && t3.includes('19:00~22:00') && t3.includes('30분 겹쳐요'), t3)

  // ── 4. 겹치지 않는 JB: 겹침 안내 없음 · 이어지는 근무 안내(지난 회차)는 그대로 ──
  await go(w, `/jobs/${JB}`)
  ok('안 겹치는 공고: 겹침 안내 없음 · 이어지는 근무 안내 있음', (await box(w).count()) === 0 && (await w.locator('[data-near-shift]').count()) === 1)

  // ── 5. 홈 목록 카드 ──
  await go(w, '/')
  const nearOf = async (t) => card(w, t).locator('[data-near]').getAttribute('data-near').catch(() => null)
  ok("JB 카드: '🕑 내 근무와 1시간 간격'", (await nearOf('이어하기507')) === '60' && one(await card(w, '이어하기507').locator('[data-near]').innerText()) === '🕑 내 근무와 1시간 간격')
  ok("JZ 카드: 사이가 없으면 '🕑 내 근무 바로 앞뒤'", (await nearOf('바로이어507')) === '0' && one(await card(w, '바로이어507').locator('[data-near]').innerText()) === '🕑 내 근무 바로 앞뒤')
  ok('겹치는 공고(JC·JM·JS) 카드: 겹침 표시만 · 간격 칩 없음', (await card(w, '겹침하루507').locator('[data-clash]').count()) === 1 && (await card(w, '겹침하루507').locator('[data-near]').count()) === 0 && (await card(w, '겹침여러날507').locator('[data-near]').count()) === 0 && (await card(w, '밤겹침507').locator('[data-near]').count()) === 0 && (await card(w, '밤겹침507').locator('[data-clash]').count()) === 1)
  ok('3시간 넘게 떨어진 공고(JG): 칩 없음', (await card(w, '새벽멀리507').count()) === 1 && (await card(w, '새벽멀리507').locator('[data-near], [data-clash]').count()) === 0)
  ok('내가 지원·확정한 공고(JA·JD): 칩 없음', (await card(w, '오전근무507').locator('[data-near], [data-clash]').count()) === 0 && (await card(w, '저녁근무507').locator('[data-near], [data-clash]').count()) === 0)
  ok('남의 근무 옆 공고(JN): W 목록엔 칩 없음', (await card(w, '남의옆507').count()) === 1 && (await card(w, '남의옆507').locator('[data-near]').count()) === 0)
  const chipBox = await card(w, '이어하기507').locator('[data-near]').boundingBox()
  ok('칩은 한 줄 · 화면 폭 안', chipBox && chipBox.height <= 26 && chipBox.x + chipBox.width <= 361, JSON.stringify(chipBox))
  const ca = await card(w, '이어하기507').locator('[data-near]').evaluate((el) => ({ n: getComputedStyle(el).animationName, d: getComputedStyle(el).animationDuration }))
  ok('칩은 톡 튀어나옴 (pop)', ca.n !== 'none', JSON.stringify(ca))
  ok('홈 360px: 옆으로 안 밀림', await noSide(w))
  if (SHOTS) {
    await card(w, '바로이어507').scrollIntoViewIfNeeded()
    await w.waitForTimeout(400)
    await w.evaluate(() => window.scrollBy(0, -120))
    await w.screenshot({ path: `${SHOTS}/507-list.png` })
  }
  await ctx.close()

  // ── 6. 자료 분리 · 로그아웃 ──
  const c2 = await mkCtx()
  await as(c2, APPLICANT)
  const ap = await page(c2)
  await go(ap, '/')
  ok("APPLICANT 목록: 자기 근무 옆 JN에만 '🕑 내 근무와 30분 간격'", (await card(ap, '남의옆507').locator('[data-near]').getAttribute('data-near').catch(() => null)) === '30')
  ok('APPLICANT 목록: W 근무 기준 칩(JB·JZ)·겹침(JC) 없음', (await card(ap, '이어하기507').locator('[data-near]').count()) === 0 && (await card(ap, '바로이어507').locator('[data-near]').count()) === 0 && (await card(ap, '겹침하루507').locator('[data-clash]').count()) === 0)
  await go(ap, `/jobs/${JC}`)
  ok('APPLICANT 공고 화면: W 근무로 겹침 안내 안 뜸', (await box(ap).count()) === 0)
  await as(c2, null)
  await go(ap, '/')
  ok('로그아웃 목록: 간격·겹침 칩 없음', (await ap.locator('[data-near], [data-clash]').count()) === 0 && (await card(ap, '이어하기507').count()) === 1)
  await go(ap, `/jobs/${JC}`)
  ok('로그아웃 공고 화면: 겹침 안내 없음', (await box(ap).count()) === 0)
  await c2.close()

  // ── 7. 움직임 줄이기 ──
  const c3 = await mkCtx({ reduce: true })
  await as(c3, W)
  const r = await page(c3)
  await go(r, `/jobs/${JC}`)
  const rr = await item(r, JA).evaluate((li) => ['[data-clash-bar-other]', '[data-clash-bar-this]', '[data-clash-bar-over]'].map((s) => getComputedStyle(li.querySelector(s)).animationName))
  ok('움직임 줄이기: 막대·띠 움직임 없음', rr.every((n) => n === 'none'), JSON.stringify(rr))
  const rw = await item(r, JA).evaluate((li) => { const bx = li.querySelector('[data-clash-bar]').getBoundingClientRect(); const t = li.querySelector('[data-clash-bar-this]').getBoundingClientRect(); return t.width / bx.width })
  ok('움직임 줄이기: 막대는 처음부터 제 길이', Math.abs(rw - 0.5) < 0.03, String(rw))
  await go(r, '/')
  ok('움직임 줄이기: 카드 칩 움직임 없음', (await card(r, '이어하기507').locator('[data-near]').evaluate((el) => getComputedStyle(el).animationName)) === 'none')
  if (SHOTS) {
    await go(r, `/jobs/${JC}`)
    await box(r).scrollIntoViewIfNeeded()
    await r.evaluate(() => window.scrollBy(0, -80))
    await r.screenshot({ path: `${SHOTS}/507-clash-reduce.png` })
  }
  await c3.close()

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `FAILS=${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.log('FAIL  예외', String(e).slice(0, 300))
  process.exit(1)
})
