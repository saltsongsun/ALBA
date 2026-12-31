// ✏️ 정기 개선 2026-12-31 20:35 새 파일
// 기능(근무자 휴대폰 · 지원 결과) · 미선발 · 확정 없이 끝난 지원: '모집 중인 다른 알바 보기 →' 아래에 '이 회사 다른 공고 n개 보기 →' 한 줄
//   (위 회사 줄 '다른 공고 n개'와 같은 수 · /?co= · 0개면 없음 · 확정·대기 중인 지원은 예전 그대로) · 0.25초 올라옴 · 움직임 줄이기면 없음
// 디자인 · 아래 서명 바 안내: 좁은 화면에서 '…서명이 아직 남았…'으로 잘리던 것 → 앞말만 보이고 뒤 ' · 서명이 아직 남았어요'는 읽어 주기에만
//   (아래 굵은 줄 '서류 n건 서명이 남았어요'와 같은 말 · [data-sticky-note] 글자 자체는 예전과 같음 — batch285·batch367 그대로)
//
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
const JR = 'cccccccc-0000-4000-8000-000000007251' // 내일 모집 중 공고 (C1) · U1 미선발
const JL = 'cccccccc-0000-4000-8000-000000007252' // 어제 끝난 마감 공고 (C1) · U2 지원 중 그대로 끝남
const JZ = 'cccccccc-0000-4000-8000-000000007253' // 내일 모집 중 공고 (다른 회사 · 그 회사 다른 공고 없음) · U1 미선발
const CX = '99999999-0000-4000-8000-000000007251'
const U1 = 'bbbbbbbb-0000-4000-8000-000000007251'
const U2 = 'bbbbbbbb-0000-4000-8000-000000007252'
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const numOf = (t) => Number((/(\d+)\s*개/.exec(t ?? '') ?? [])[1] ?? NaN)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

;(async () => {
  const [job] = await rest(`jobs?id=eq.${J}`)
  const [co1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [app0] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const { applications: _a, company: _c, ...jobRow } = job
  const now = new Date().toISOString()
  const tmr = kday(1), yday = kday(-1)
  await rest('companies', 'POST', { ...co1, id: CX, company_name: '혼자회사725', created_at: now })
  await rest('jobs', 'POST', { ...jobRow, id: JR, title: '미선발 공고 725', start_date: tmr, end_date: tmr, status: 'open', hourly_wage: 11000, required_docs: [], day_times: null, created_at: now })
  await rest('jobs', 'POST', { ...jobRow, id: JL, title: '끝난 공고 725', start_date: yday, end_date: yday, status: 'closed', required_docs: [], day_times: null, created_at: now })
  await rest('jobs', 'POST', { ...jobRow, id: JZ, company_id: CX, title: '혼자 공고 725', start_date: tmr, end_date: tmr, status: 'open', hourly_wage: 11000, required_docs: [], day_times: null, created_at: now })
  for (const [id, name] of [[U1, '미선발725'], [U2, '지원만725']]) await rest('users', 'POST', { ...uw, id, name, phone: null })
  const appRow = (id, jobId, uid, name, status, title) => ({ ...app0, id, job_id: jobId, user_id: uid, status, decided_at: status === 'rejected' ? now : null, created_at: now, user: { ...(app0.user ?? {}), id: uid, name, phone: null }, job: { ...(app0.job ?? {}), id: jobId, title } })
  await rest('applications', 'POST', appRow('aaaa7251-0000-4000-8000-000000007251', JR, U1, '미선발725', 'rejected', '미선발 공고 725'))
  await rest('applications', 'POST', appRow('aaaa7251-0000-4000-8000-000000007252', JL, U2, '지원만725', 'applied', '끝난 공고 725'))
  await rest('applications', 'POST', appRow('aaaa7251-0000-4000-8000-000000007253', JZ, U1, '미선발725', 'rejected', '혼자 공고 725'))

  const b = await chromium.launch()
  const errs = []
  const page = async (who, { reduce = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-later', String(Date.now())) } catch {} })
    if (who) await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, id) => { await p.goto(`${D}/jobs/${id}`, { waitUntil: 'networkidle' }); await p.locator('main h1').first().waitFor({ timeout: 15000 }).catch(() => {}); await p.waitForTimeout(400) }
  const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
  try {
    // ── 1. 미선발 (같은 회사에 다른 공고 있음) ──
    const u = await page(U1)
    await open(u, JR)
    ok("미선발: 예전 글 '이번에는 함께하지 못하게 됐어요.' 그대로", (await u.getByText('이번에는 함께하지 못하게 됐어요.').count()) >= 1)
    const allBtn = u.locator('a.btn-primary', { hasText: '모집 중인 다른 알바 보기 →' })
    ok("예전 큰 버튼 '모집 중인 다른 알바 보기 →' (/) 그대로", (await allBtn.count()) === 1 && (await allBtn.getAttribute('href')) === '/')
    const nx = u.locator('[data-next-co]')
    const more = one(await u.locator('[data-company-more]').innerText().catch(() => ''))
    const nt = one(await nx.innerText().catch(() => ''))
    ok("새 줄 '이 회사 다른 공고 n개 보기 →' (위 회사 줄과 같은 수 · 0보다 큼)", /^이 회사 다른 공고 \d+개 보기 →$/.test(nt) && numOf(nt) === numOf(more) && numOf(nt) > 0, `${nt} / ${more}`)
    ok('새 줄 → /?co=C1 · data-next-co=rejected · 큰 버튼 아님', (await nx.getAttribute('href')) === `/?co=${C1}` && (await nx.getAttribute('data-next-co')) === 'rejected' && !/btn-primary/.test((await nx.getAttribute('class')) ?? ''))
    const order = await u.evaluate(() => { const a = [...document.querySelectorAll('a.btn-primary')].find((e) => e.textContent.includes('모집 중인 다른 알바 보기')); const n = document.querySelector('[data-next-co]'); return !!a && !!n && !!(a.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) })
    ok('새 줄은 큰 버튼 아래', order)
    ok('0.25초 올라옴', /^rise 0\.25s/.test(await anim(nx)), await anim(nx))
    ok('360px: 옆으로 안 밀림', await noSide(u))
    const bx = await nx.boundingBox()
    ok('360px: 줄이 화면 안 · 한 줄 (높이 < 34px)', !!bx && bx.x >= 0 && bx.x + bx.width <= 361 && bx.height < 34, JSON.stringify(bx))
    if (SHOTS) await nx.locator('xpath=..').screenshot({ path: `${SHOTS}/rejected-next.png` }).catch(() => {})
    await nx.click()
    await u.waitForURL((x) => x.searchParams.get('co') === C1, { timeout: 15000 }).catch(() => {})
    ok('누르면 그 회사 공고 모음 (/?co=C1)', new URL(u.url()).searchParams.get('co') === C1)

    // ── 2. 확정 없이 끝난 지원 (lapsed) ──
    const l = await page(U2)
    await open(l, JL)
    ok("끝난 지원: 예전 글 '행사가 끝나 이번에는 확정되지 않았어요.' 그대로", (await l.getByText('행사가 끝나 이번에는 확정되지 않았어요.').count()) >= 1)
    const nl = l.locator('[data-next-co]')
    ok("끝난 지원에도 '이 회사 다른 공고 n개 보기 →' (data-next-co=lapsed)", (await nl.getAttribute('data-next-co').catch(() => null)) === 'lapsed' && /^이 회사 다른 공고 \d+개 보기 →$/.test(one(await nl.innerText().catch(() => ''))))
    ok('360px: 옆으로 안 밀림 (끝난 지원)', await noSide(l))

    // ── 3. 그 회사에 다른 공고 없음 → 새 줄 없음 ──
    const u2 = await page(U1)
    await open(u2, JZ)
    ok('다른 공고 0개 회사: 새 줄 없음 · 예전 버튼만', (await u2.locator('[data-next-co]').count()) === 0 && (await u2.locator('a.btn-primary', { hasText: '모집 중인 다른 알바 보기 →' }).count()) === 1)

    // ── 4. 확정된 지원 · 관리자 → 새 줄 없음 ──
    const w = await page(W)
    await open(w, J)
    ok('확정된 근무자: 새 줄 없음', (await w.locator('[data-next-co]').count()) === 0)
    const a = await page(A)
    await open(a, JR)
    ok('관리자: 새 줄 없음', (await a.locator('[data-next-co]').count()) === 0)

    // ── 5. 움직임 줄이기 ──
    const r = await page(U1, { reduce: true })
    await open(r, JR)
    ok('움직임 줄이기: 올라옴 없음', /^none/.test(await anim(r.locator('[data-next-co]'))), await anim(r.locator('[data-next-co]')))

    // ── 6. 아래 서명 바: 잘림 없이 앞말만 · 글자 그대로 ──
    await w.evaluate(() => scrollTo(0, 0))
    await w.locator('[data-sticky-apply=shown]').first().waitFor({ timeout: 15000 }).catch(() => {})
    const note = w.locator('[data-sticky-note]')
    const tc = one(await note.textContent().catch(() => ''))
    ok("[data-sticky-note] 글자는 예전 그대로 ('… · 서명이 아직 남았어요')", tc === '근무 시간이 끝났어요 · 서명이 아직 남았어요' || tc === '지금 근무 중이에요 · 서명이 아직 남았어요', tc)
    const vis = await note.locator('[data-lg-wrap]').evaluate((e) => {
      const more = e.querySelector('[data-sticky-note-more]')
      const ms = more ? getComputedStyle(more) : null
      const r = document.createRange(); r.selectNodeContents(e)
      return { cut: e.scrollWidth > e.clientWidth + 1, hidden: !!ms && ms.position === 'absolute' && parseFloat(ms.width) <= 1, w: e.clientWidth }
    }).catch(() => ({}))
    ok('뒤 말은 화면에서 숨김 (읽어 주기용) · 앞말은 잘리지 않음 (…없음)', vis.hidden === true && vis.cut === false, JSON.stringify(vis))
    const sum = one(await w.locator('[data-sticky-apply]').first().innerText().catch(() => ''))
    ok("아래 굵은 줄 '서류 n건 서명이 남았어요' 그대로", /서류 \d+건 서명이 남았어요/.test(sum), sum)
    const sh = await w.locator('[data-sticky-apply]').first().boundingBox()
    ok('360px: 서명 바 화면 안 · 옆으로 안 밀림', !!sh && sh.x >= 0 && sh.x + sh.width <= 361 && (await noSide(w)), JSON.stringify(sh))
    if (SHOTS) await w.locator('[data-sticky-apply]').first().screenshot({ path: `${SHOTS}/sign-bar.png` }).catch(() => {})
    const w3 = await page(W, { width: 320 })
    await open(w3, J)
    await w3.locator('[data-sticky-apply=shown]').first().waitFor({ timeout: 15000 }).catch(() => {})
    const cut320 = await w3.locator('[data-sticky-note] [data-lg-wrap]').evaluate((e) => e.scrollWidth > e.clientWidth + 1).catch(() => null)
    ok('320px: 앞말 잘리지 않음', cut320 === false)

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e).slice(0, 300))
  } finally {
    await b.close()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})()
