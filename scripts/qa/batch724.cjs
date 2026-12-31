// ✏️ 정기 개선 2026-12-31 19:35 새 파일
// 기능(근무자 휴대폰 · 지원) · 모집이 끝났거나 취소된 아르바이트 공고: 지원 칸이 없어 화면이 그냥 끝나던 자리에 '모집이 끝났어요'/'행사가 취소됐어요' + 다음 갈 곳
//   같은 회사에 다른 공고가 있으면 '이 회사 다른 공고 n개 보기' (위 회사 줄과 같은 수) + '모집 중인 다른 알바 보기 →' / 없으면 '모집 중인 다른 알바 보기' 하나
//   근무자·비회원만 · 내 지원이 없을 때만 (취소한 지원은 없는 것과 같음) · 그 회사 관리자 · 미선발·확정된 사람은 예전 그대로
// 기능 · 오늘 끝난 공고 칸에도 '이 회사 다른 공고 n개 보기 →' 한 줄 (예전 글·버튼 그대로)
// 디자인 · 위 '마감'/'행사 취소' 배지를 누르면 그 칸으로 (#apply · 글자 그대로 · '↓'는 ::after) · 칸 0.25초 올라옴 · 아이콘 0.25초 톡 · 움직임 줄이기면 멈춤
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
const JC = 'cccccccc-0000-4000-8000-000000007241' // 어제 끝난 '마감' 공고 (C1)
const JX = 'cccccccc-0000-4000-8000-000000007242' // 어제 '행사 취소' 공고 (다른 회사 · 모집 중 공고 없음)
const JO = 'cccccccc-0000-4000-8000-000000007243' // 오늘 00:00~00:30 근무가 끝난 모집 중 공고 (C1)
const CX = '99999999-0000-4000-8000-000000007241'
const U = 'bbbbbbbb-0000-4000-8000-000000007241' // JC에 지원했던 근무자 (미선발 → 취소)
const UA = 'aaaa7241-0000-4000-8000-000000007241'
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kstHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const numOf = (t) => Number((/(\d+)\s*개/.exec(t ?? '') ?? [])[1] ?? NaN)

;(async () => {
  const [job] = await rest(`jobs?id=eq.${J}`)
  const [co1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [app0] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const { applications: _a, company: _c, ...jobRow } = job
  const today = kday(0), yday = kday(-1)
  const now = new Date().toISOString()
  await rest('companies', 'POST', { ...co1, id: CX, company_name: '취소회사724', created_at: now })
  await rest('jobs', 'POST', { ...jobRow, id: JC, title: '마감 공고 724', start_date: yday, end_date: yday, status: 'closed', required_docs: [], day_times: null, created_at: now })
  await rest('jobs', 'POST', { ...jobRow, id: JX, company_id: CX, title: '취소 공고 724', start_date: yday, end_date: yday, status: 'cancelled', required_docs: [], day_times: null, created_at: now })
  await rest('jobs', 'POST', { ...jobRow, id: JO, title: '오늘 끝난 공고 724', start_date: today, end_date: today, start_time: '00:00', end_time: '00:30', status: 'open', required_docs: [], day_times: null, created_at: now })
  await rest('users', 'POST', { ...uw, id: U, name: '지원했던724', phone: null })
  await rest('applications', 'POST', { ...app0, id: UA, job_id: JC, user_id: U, status: 'rejected', user: { ...(app0.user ?? {}), id: U, name: '지원했던724', phone: null }, job: { ...(app0.job ?? {}), id: JC, title: '마감 공고 724', start_date: yday, end_date: yday, status: 'closed' } })

  const b = await chromium.launch()
  const errs = []
  const page = async (who, { reduce = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.setItem('photo-prompt-later', '1') } catch {} })
    if (who) await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, id) => { await p.goto(`${D}/jobs/${id}`, { waitUntil: 'networkidle' }); await p.locator('main h1').first().waitFor({ timeout: 15000 }).catch(() => {}); await p.waitForTimeout(400) }
  const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
  try {
    // ── 1. 근무자 · 마감된 공고 (같은 회사에 다른 공고 있음) ──
    const w = await page(W)
    await open(w, JC)
    const note = w.locator('[data-closed-note]')
    ok("마감 공고: '다음 갈 곳' 칸 (data-closed-note=closed)", (await note.getAttribute('data-closed-note').catch(() => null)) === 'closed')
    const nt = sp(await note.innerText().catch(() => ''))
    ok("칸 글: '모집이 끝났어요' + '이 공고는 더 지원할 수 없어요.'", nt.includes('모집이 끝났어요') && nt.includes('이 공고는 더 지원할 수 없어요.'), nt)
    const more = sp(await w.locator('[data-company-more]').innerText().catch(() => ''))
    const coBtn = w.locator('[data-closed-co]')
    const coTxt = sp(await coBtn.innerText().catch(() => ''))
    ok("'이 회사 다른 공고 n개 보기' (위 회사 줄과 같은 수 · 0보다 큼)", /^이 회사 다른 공고 \d+개 보기$/.test(coTxt) && numOf(coTxt) === numOf(more) && numOf(coTxt) > 0, `${coTxt} / ${more}`)
    ok('회사 버튼 → 그 회사 공고 모음 (/?co=C1) · 큰 버튼', (await coBtn.getAttribute('href')) === `/?co=${C1}` && /btn-primary/.test((await coBtn.getAttribute('class')) ?? ''))
    const all = w.locator('[data-closed-all]')
    ok("'모집 중인 다른 알바 보기 →' 작은 줄 (/)", (await all.getAttribute('href')) === '/' && sp(await all.innerText()) === '모집 중인 다른 알바 보기 →' && !/btn-primary/.test((await all.getAttribute('class')) ?? ''))
    ok('지원 버튼 없음', (await w.getByRole('button', { name: /지원하기/ }).count()) === 0)
    ok('칸은 #apply 안 (배지로 갈 곳)', (await w.locator('#apply [data-closed-note]').count()) === 1)
    ok('칸 0.25초 올라옴 · 아이콘 0.25초 톡', /^rise 0\.25s/.test(await anim(note)) && /^pop 0\.25s/.test(await anim(note.locator('span[aria-hidden]').first())), `${await anim(note)} / ${await anim(note.locator('span[aria-hidden]').first())}`)
    const badge = w.locator('[data-closed-badge]')
    // '↓'는 ::before를 맨 뒤 순서로 (::after는 tap 누름 범위가 써서 겹치면 화살표가 배지 밖으로 떠 버림)
    const arrow = await badge.evaluate((e) => { const b = getComputedStyle(e, '::before'), a = getComputedStyle(e, '::after'); return { c: b.content, pos: b.position, order: b.order, after: a.content } }).catch(() => ({}))
    ok("위 배지 글자는 그대로 '마감' · '↓'는 배지 안 맨 뒤 (::before · 제자리 · 순서 맨 뒤)", sp(await badge.innerText().catch(() => '')) === '마감' && (arrow.c ?? '').includes('↓') && arrow.pos === 'static' && Number(arrow.order) > 0 && !(arrow.after ?? '').includes('↓'), JSON.stringify(arrow))
    const bw = await badge.evaluate((e) => { const r = document.createRange(); r.selectNodeContents(e); return { box: e.getBoundingClientRect().width, text: r.getBoundingClientRect().width } }).catch(() => ({}))
    ok('배지 폭에 화살표 자리가 들어 있음 (글자보다 넓음)', bw.box - bw.text >= 14 + 6, JSON.stringify(bw))
    ok('배지 → #apply 링크 · 읽어 주기 이름', (await badge.getAttribute('href')) === '#apply' && (await badge.getAttribute('aria-label')) === '마감 · 다음 갈 곳 보기')
    ok('360px: 옆으로 안 밀림', await noSide(w))
    const box = await note.boundingBox()
    ok('360px: 칸이 화면 안', !!box && box.x >= 0 && box.x + box.width <= 361, JSON.stringify(box))
    if (SHOTS) {
      await note.screenshot({ path: `${SHOTS}/closed-note.png` }).catch(() => {})
      await badge.locator('xpath=..').screenshot({ path: `${SHOTS}/closed-badge.png` }).catch(() => {})
    }
    await w.evaluate(() => scrollTo(0, 0))
    await badge.click()
    await w.waitForTimeout(900)
    const inView = await note.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0 }).catch(() => false)
    ok('배지 누르면 아래 칸이 화면에 보임', inView && (await w.evaluate(() => location.hash)) === '#apply')
    // 회사 버튼 누르면 그 회사 공고 모음
    await coBtn.click()
    await w.waitForURL((u) => u.searchParams.get('co') === C1, { timeout: 15000 }).catch(() => {})
    ok('회사 버튼 → /?co=C1 화면으로', new URL(w.url()).searchParams.get('co') === C1)

    // ── 2. 비회원 · 마감 공고 ──
    const g = await page(null)
    await open(g, JC)
    ok('비회원도 마감 칸 보임', (await g.locator('[data-closed-note="closed"]').count()) === 1 && (await g.locator('[data-closed-co]').count()) === 1)

    // ── 3. 근무자 · 취소된 공고 (그 회사에 다른 공고 없음) ──
    await open(w, JX)
    const nx = w.locator('[data-closed-note]')
    ok('취소 공고: data-closed-note=cancelled', (await nx.getAttribute('data-closed-note').catch(() => null)) === 'cancelled')
    ok("'행사가 취소됐어요' · 회사 버튼 없음 · '모집 중인 다른 알바 보기' 큰 버튼 하나", sp(await nx.innerText().catch(() => '')).includes('행사가 취소됐어요') && (await w.locator('[data-closed-co]').count()) === 0 && (await w.locator('[data-closed-all]').count()) === 1 && /btn-primary/.test((await w.locator('[data-closed-all]').getAttribute('class')) ?? '') && sp(await w.locator('[data-closed-all]').innerText()) === '모집 중인 다른 알바 보기')
    const bx = w.locator('[data-closed-badge]')
    ok("취소 배지: 글자 '행사 취소' 그대로 · #apply", sp(await bx.innerText().catch(() => '')) === '행사 취소' && (await bx.getAttribute('href')) === '#apply' && /rose/.test((await bx.getAttribute('class')) ?? ''))
    ok('360px: 옆으로 안 밀림 (취소)', await noSide(w))
    if (SHOTS) await nx.screenshot({ path: `${SHOTS}/cancelled-note.png` }).catch(() => {})

    // ── 4. 그 회사 관리자 · 내 지원이 있는 공고 → 예전 그대로 ──
    const a = await page(A)
    await open(a, JC)
    ok('그 회사 관리자: 칸 없음 · 배지는 예전 글자 (링크 아님)', (await a.locator('[data-closed-note]').count()) === 0 && (await a.locator('[data-closed-badge]').count()) === 0 && (await a.locator('main .badge', { hasText: '마감' }).count()) >= 1)
    await open(w, J)
    ok('모집 중인 공고(내 지원 있음): 칸·배지 링크 없음', (await w.locator('[data-closed-note]').count()) === 0 && (await w.locator('[data-closed-badge]').count()) === 0)
    const u = await page(U)
    await open(u, JC)
    ok("미선발된 사람: 예전 '이번에는 함께하지 못하게 됐어요.' · 새 칸 없음", (await u.locator('[data-closed-note]').count()) === 0 && (await u.getByText('이번에는 함께하지 못하게 됐어요.').count()) > 0)
    await rest(`applications?id=eq.${UA}`, 'PATCH', { status: 'cancelled' })
    await open(u, JC)
    ok('지원을 취소한 사람: 새 칸 보임 (없는 것과 같음)', (await u.locator('[data-closed-note="closed"]').count()) === 1)

    // ── 5. 오늘 끝난 공고 칸 · 회사 한 줄 ──
    if (kstHM() >= '00:40') {
      await open(g, JO)
      const over = g.locator('[data-over-today-note]')
      const ot = sp(await over.innerText().catch(() => ''))
      const gm = sp(await g.locator('[data-company-more]').innerText().catch(() => ''))
      const oc = g.locator('[data-over-today-co]')
      const octx = sp(await oc.innerText().catch(() => ''))
      ok("오늘 끝난 공고: 예전 글·버튼 그대로 ('끝났어요' · '/')", ot.includes('끝났어요') && ot.includes('이 공고는 더 지원할 수 없어요.') && (await over.locator('a[href="/"]').count()) === 1, ot)
      ok("+ '이 회사 다른 공고 n개 보기 →' (위 회사 줄과 같은 수 · /?co=C1)", /^이 회사 다른 공고 \d+개 보기 →$/.test(octx) && numOf(octx) === numOf(gm) && (await oc.getAttribute('href')) === `/?co=${C1}`, `${octx} / ${gm}`)
      ok('오늘 끝난 공고에는 마감 칸 겹치지 않음', (await g.locator('[data-closed-note]').count()) === 0)
      ok('360px: 옆으로 안 밀림 (오늘 끝남)', await noSide(g))
      if (SHOTS) await over.screenshot({ path: `${SHOTS}/over-today.png` }).catch(() => {})
    } else ok('오늘 끝난 공고 확인은 00:40 뒤에 (지금은 근무 시간 전)', true)

    // ── 6. 움직임 줄이기 ──
    const r = await page(W, { reduce: true })
    await open(r, JC)
    ok('움직임 줄이기: 칸·아이콘 멈춤', /^none/.test(await anim(r.locator('[data-closed-note]'))) && /^none/.test(await anim(r.locator('[data-closed-note] span[aria-hidden]').first())))
    // 320px
    const n = await page(W, { width: 320 })
    await open(n, JC)
    ok('320px: 옆으로 안 밀림', await noSide(n))
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외 ' + (e?.message ?? e))
  } finally {
    await b.close().catch(() => {})
    await rest(`applications?id=eq.${UA}`, 'DELETE')
    await rest(`users?id=eq.${U}`, 'DELETE')
    for (const id of [JC, JX, JO]) await rest(`jobs?id=eq.${id}`, 'DELETE')
    await rest(`companies?id=eq.${CX}`, 'DELETE')
    let left = 0
    for (const id of [JC, JX, JO]) left += ((await rest(`jobs?id=eq.${id}`).catch(() => [])) ?? []).length
    ok('정리: 만든 공고 지움', left === 0)
  }
  console.log(fails ? `FAIL ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
