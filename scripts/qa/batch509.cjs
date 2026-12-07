// 묶음 509 (정기 개선 2026-12-07 23:35 KST)
// 기능 · 근무자 휴대폰 (여러 회사):
//   1) 공고 지원 칸: 하루짜리 공고가 내 다른 근무와 시간이 겹치면 지원 버튼 바로 위에 '⚠️ 확정된 근무와 n시간 겹쳐요' 한 줄
//      (확정 → 빨강 · 지원만 → 주황 '지원한 근무와…' · 다른 회사면 짧은 회사 이름 · 여러 건이면 '외 n건') → 누르면 위 겹침 안내(#clash)로 (테두리 한 번)
//      · 확정된 근무와 겹치면 두 번 누르기 확인 말이 '겹쳐도 지원하려면 한 번 더' (지원은 막지 않음 · 두 번 누르면 그대로 지원됨)
//      · 여러 날 공고(날짜 칩이 겹치는 날을 빼 둠)·안 겹치는 공고는 줄 없음 · 확인 말도 예전 그대로
// 디자인: 근무자 문의 목록 회사 줄은 부르는 이름만 굵게 ('주식회사'는 1px 안쪽에 숨김 · 칩에 밀려 '주식회사 테...'로 잘리지 않게)
//      · 글자(textContent)·길게 누르기(title)는 전체 이름 그대로 · 줄 0.2초 톡 (움직임 줄이기면 바로)
// 자료 분리: 다른 근무자(APPLICANT)에게는 W의 겹침 줄이 안 보임
// node scripts/qa/batch509.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const APPLICANT = '33333333-0000-4000-8000-000000000011'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5090000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const [KA, KB, KX, T1, T2, T3, T4] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('cccccccc', n))
const appId = (n) => id('eeeeeeee', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${base.company_id}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName1 = c1?.company_name ?? ''
  const core1 = coName1.replace(/^\s*(주식회사|\(주\)|㈜)\s*/, '').replace(/\s*(주식회사|\(주\)|㈜)\s*$/, '').trim()
  const job = async (jid, co, coName, title, day, st, et, { last = day, status = 'open' } = {}) => {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName }, title, status, start_date: kday(day), end_date: kday(last), start_time: st, end_time: et, applications: [], attendance: [], created_at: at, headcount: 9 })
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const app = (n, jid, uid, status, j, dates = null) => rest('applications', 'POST', { id: appId(n), job_id: jid, user_id: uid, status, available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: null, created_at: at, job: j, user: { id: uid } })
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 오공구', verified: true, join_code: 'ZZZZ5091', created_at: at })
  // W의 확정: 다른 회사 KA (모레 09~13) · 우리 회사 KB (모레 14~16) / 지원만: KX (글피 09~11)
  await app(1, KA, W, 'approved', await job(KA, C2, '주식회사 오공구', '오전행사509', 2, '09:00:00', '13:00:00'))
  await app(2, KB, W, 'approved', await job(KB, base.company_id, coName1, '오후행사509', 2, '14:00:00', '16:00:00'))
  await app(3, KX, W, 'applied', await job(KX, base.company_id, coName1, '지원만509', 3, '09:00:00', '11:00:00'))
  // 지원할 공고: T1 (모레 12~15 · KA와 1시간 · KB와 1시간) · T2 (글피 10~12 · 지원만 KX와 1시간) · T3 (여러 날 모레~글피 12~15) · T4 (엿새 뒤 · 안 겹침)
  await job(T1, base.company_id, coName1, '지원할공고509', 2, '12:00:00', '15:00:00')
  await job(T2, base.company_id, coName1, '지원만겹침509', 3, '10:00:00', '12:00:00')
  await job(T3, base.company_id, coName1, '여러날509', 2, '12:00:00', '15:00:00', { last: 3 })
  await job(T4, base.company_id, coName1, '안겹침509', 6, '12:00:00', '15:00:00')
  // 사진이 없으면 지원 칸 대신 사진 올리기가 나옴 → 잠깐 사진 있음으로 (끝나면 되돌림)
  const [uw] = await rest(`users?id=eq.${W}`)
  const photo0 = uw?.photo_at ?? null
  await rest(`users?id=eq.${W}`, 'PATCH', { photo_at: new Date().toISOString() })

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
  const go = (p, path) => p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
  const line = (p) => p.locator('[data-apply-clash]')
  const applyBtn = (p) => p.locator('form button[data-confirm]').last()

  // ── 1. 확정된 근무와 겹치는 하루짜리 공고 ──
  const ctx = await mkCtx()
  await as(ctx, W)
  const w = await page(ctx)
  await go(w, `/jobs/${T1}`)
  ok('겹침 안내 칸에 id=clash · 내려앉기 표시', (await w.locator('#clash[data-target-land][data-clash-box]').count()) === 1)
  ok("지원 칸에 겹침 줄 하나 (확정 → 'approved')", (await line(w).count()) === 1 && (await line(w).getAttribute('data-apply-clash')) === 'approved')
  const text1 = one(await w.locator('[data-apply-clash-text]').innerText())
  ok("굵은 말 '확정된 근무와 1시간 겹쳐요'", text1 === '확정된 근무와 1시간 겹쳐요', text1)
  const sub1 = one(await w.locator('[data-apply-clash-sub]').innerText())
  const firstJob = await line(w).getAttribute('data-apply-clash-job')
  ok("작은 말: 겹치는 근무 이름 + '외 1건' (확정 두 건)", [KA, KB].includes(firstJob) && / 외 1건$/.test(sub1) && (firstJob === KA ? /^오공구 · 오전행사509/.test(sub1) : /^오후행사509/.test(sub1)), sub1)
  if (firstJob === KA) ok("다른 회사면 짧은 회사 이름 굵게 ('오공구 · ')", one(await w.locator('[data-apply-clash-co]').innerText()) === '오공구 ·')
  else ok('같은 회사 근무면 회사 이름 없음', (await w.locator('[data-apply-clash-co]').count()) === 0)
  ok('지원 버튼 바로 위 (줄 다음이 지원 버튼)', await line(w).evaluate((a) => a.nextElementSibling?.matches('button[data-confirm]') ?? false))
  const cls = await line(w).getAttribute('class')
  ok('확정 겹침은 빨간 바탕', /bg-rose-50/.test(cls) && /text-rose-800/.test(cls))
  ok('줄이 0.2초 톡 나타남', (await line(w).evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` })) === 'pop 0.2s')
  // 360px: 카드 안 · 옆으로 안 밀림 · 굵은 말은 덩어리째 (글자 하나만 아랫줄로 떨어지지 않음)
  const geo = await line(w).evaluate((a) => {
    const r = a.getBoundingClientRect(), card = a.closest('form').getBoundingClientRect()
    const chunks = [...a.querySelectorAll('[data-apply-clash-text] > span')].map((s) => s.getClientRects().length)
    const sub = a.querySelector('[data-apply-clash-sub]')
    return { inCard: r.left >= card.left - 0.5 && r.right <= card.right + 0.5, chunks, subOne: sub.getClientRects().length === 1 && sub.getBoundingClientRect().height < 20, minH: r.height >= 44 }
  })
  ok('360px: 카드 안 · 말 덩어리마다 한 줄 · 작은 말 한 줄 · 누르기 넉넉 (44px+)', geo.inCard && geo.chunks.length === 2 && geo.chunks.every((n) => n === 1) && geo.subOne && geo.minH, JSON.stringify(geo))
  ok('360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) {
    await line(w).scrollIntoViewIfNeeded()
    await w.evaluate(() => window.scrollBy(0, 120))
    await w.waitForTimeout(300)
    await w.screenshot({ path: `${SHOTS}/509-apply-clash.png` })
  }
  // 첫 누름: 확인 말이 겹침 말로 (지원은 아직 안 됨)
  await applyBtn(w).click()
  await w.waitForTimeout(150)
  ok("첫 누름: '겹쳐도 지원하려면 한 번 더'", one(await applyBtn(w).innerText()) === '겹쳐도 지원하려면 한 번 더' && (await applyBtn(w).getAttribute('data-confirm')) === 'armed', one(await applyBtn(w).innerText()))
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/509-apply-confirm.png` })
  ok('첫 누름으로는 지원 안 됨', ((await rest(`applications?job_id=eq.${T1}&user_id=eq.${W}`)) ?? []).length === 0)
  // 줄을 누르면 위 겹침 안내로 (부드럽게 올라간 뒤 테두리 한 번)
  await w.waitForTimeout(4200) // 확인 말이 풀린 뒤
  await line(w).click()
  await w.waitForFunction(() => { const r = document.getElementById('clash')?.getBoundingClientRect(); return !!r && r.top >= 0 && r.top < innerHeight * 0.6 }, null, { timeout: 4000 }).catch(() => {})
  const land = await w.evaluate(() => { const el = document.getElementById('clash'); const r = el.getBoundingClientRect(); return { hash: location.hash, target: el.matches(':target'), top: r.top, anim: getComputedStyle(el).animationName } })
  ok('줄을 누르면 #clash로 · 겹침 안내가 화면 위쪽에 · 테두리 번쩍 (flash-ring)', land.hash === '#clash' && land.target && land.top >= 0 && land.top < 740 * 0.6 && land.anim === 'flash-ring', JSON.stringify(land))
  if (SHOTS) {
    await w.waitForTimeout(450)
    await w.screenshot({ path: `${SHOTS}/509-clash-landed.png` })
  }
  // 두 번 누르면 그대로 지원됨 (막지 않음)
  await applyBtn(w).scrollIntoViewIfNeeded()
  await applyBtn(w).click()
  await w.waitForTimeout(150)
  await Promise.all([w.waitForLoadState('networkidle').catch(() => {}), applyBtn(w).click()])
  let applied = []
  for (let i = 0; i < 20 && !applied.length; i++) {
    applied = (await rest(`applications?job_id=eq.${T1}&user_id=eq.${W}`)) ?? []
    if (!applied.length) await w.waitForTimeout(250)
  }
  ok('두 번 누르면 지원됨 (겹쳐도 막지 않음)', applied.length === 1 && applied[0].status === 'applied', JSON.stringify(applied.map((a) => a.status)))
  await w.waitForTimeout(500)
  await go(w, `/jobs/${T1}`)
  ok('지원한 뒤엔 겹침 줄 없음 (지원 칸이 없어서)', (await line(w).count()) === 0)

  // ── 2. 지원만 한 근무와 겹침 (주황 · 같은 회사 · 확인 말은 예전 그대로) ──
  await go(w, `/jobs/${T2}`)
  ok("지원만 겹침: 'applied' 줄", (await line(w).count()) === 1 && (await line(w).getAttribute('data-apply-clash')) === 'applied')
  const text2 = one(await w.locator('[data-apply-clash-text]').innerText())
  const sub2 = one(await w.locator('[data-apply-clash-sub]').innerText())
  ok("'지원한 근무와 1시간 겹쳐요' · '지원만509' (회사 이름·외 n건 없음)", text2 === '지원한 근무와 1시간 겹쳐요' && sub2 === '지원만509' && (await w.locator('[data-apply-clash-co]').count()) === 0, `${text2} / ${sub2}`)
  ok('지원만 겹침은 주황 바탕', /bg-amber-50/.test(await line(w).getAttribute('class')))
  await applyBtn(w).click()
  await w.waitForTimeout(150)
  ok("지원만 겹침: 확인 말은 예전 그대로 '한 번 더 누르면 지원돼요'", one(await applyBtn(w).innerText()) === '한 번 더 누르면 지원돼요', one(await applyBtn(w).innerText()))

  // ── 3. 여러 날 공고 · 안 겹치는 공고: 줄 없음 ──
  await go(w, `/jobs/${T3}`)
  ok('여러 날 공고: 겹침 안내는 있지만 지원 칸 줄은 없음 (날짜 칩이 맡음)', (await w.locator('#clash').count()) === 1 && (await line(w).count()) === 0 && (await w.locator('[data-apply-days], input[name=dates]').count()) > 0)
  await go(w, `/jobs/${T4}`)
  ok('안 겹치는 공고: 겹침 안내·줄 없음', (await w.locator('#clash').count()) === 0 && (await line(w).count()) === 0)
  await applyBtn(w).click()
  await w.waitForTimeout(150)
  ok("안 겹치는 공고: 확인 말 '한 번 더 누르면 지원돼요'", one(await applyBtn(w).innerText()) === '한 번 더 누르면 지원돼요')

  // ── 4. 문의 목록: 회사 줄은 부르는 이름만 굵게 ──
  await go(w, '/me/chat')
  await w.locator('[data-chat-row=company]').first().waitFor({ timeout: 15000 }).catch(() => {})
  const rows = await w.locator('a[data-chat-row=company]').evaluateAll((ls) =>
    ls.map((a) => {
      const b = a.querySelector('b')
      const legal = [...(b?.querySelectorAll('[data-legal]') ?? [])].map((s) => { const r = s.getBoundingClientRect(); return { w: r.width, h: r.height } })
      return { text: b?.textContent ?? '', core: b?.getAttribute('data-chat-co-name') ?? null, title: b?.getAttribute('title') ?? null, cut: b ? b.scrollWidth > b.clientWidth + 1 : true, legal, right: a.getBoundingClientRect().right }
    }),
  )
  const r1 = rows.find((r) => r.text === coName1), r2 = rows.find((r) => r.text === '주식회사 오공구')
  ok(`우리 회사 줄: 글자는 전체 '${coName1}' · 화면은 '${core1}' · 길게 누르면 전체`, !!r1 && r1.core === core1 && r1.title === coName1, JSON.stringify(rows))
  ok("다른 회사 줄: '오공구' (주식회사는 숨김)", !!r2 && r2.core === '오공구' && r2.title === '주식회사 오공구', JSON.stringify(r2))
  ok("'주식회사'는 1px 안쪽에 (자리 안 차지)", [r1, r2].every((r) => r && r.legal.length === 1 && r.legal[0].w <= 1.01 && r.legal[0].h <= 1.01))
  ok('360px: 회사 이름이 잘리지 않음 (칩·시각이 있어도)', [r1, r2].every((r) => r && !r.cut && r.right <= 361), JSON.stringify(rows.map((r) => [r.core, r.cut])))
  const vis = await w.locator('a[data-chat-row=company]').first().locator('b').evaluate((b) => b.innerText)
  ok('보이는 글자에 회사 이름 핵심이 다 보임', vis.includes(core1) || vis.includes('오공구'), vis)
  ok('문의 목록 360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/509-chat-list.png`, clip: { x: 0, y: 0, width: 360, height: 460 } })
  await ctx.close()

  // ── 5. 자료 분리: APPLICANT에겐 W의 겹침이 안 보임 ──
  const c2 = await mkCtx()
  await as(c2, APPLICANT)
  const ap = await page(c2)
  await go(ap, `/jobs/${T1}`)
  ok('APPLICANT: 겹침 안내·줄 없음 (W의 근무)', (await ap.locator('#clash').count()) === 0 && (await line(ap).count()) === 0)
  // (W의 공고 제목은 모집 중인 공고라 '다른 모집 중인 알바'에 보일 수 있음 → 겹침 말·칸만 봄)
  ok('APPLICANT: W 근무로 겹침 말 없음', (await ap.locator('[data-clash-job], [data-apply-clash-job]').count()) === 0 && !/같은 시간에 잡힌 근무|근무와 .*겹쳐요/.test(await ap.locator('main').innerText()))
  await c2.close()

  // ── 6. 움직임 줄이기 ──
  const c3 = await mkCtx({ reduce: true })
  await as(c3, W)
  const r = await page(c3)
  await go(r, `/jobs/${T2}`)
  ok('움직임 줄이기: 줄 톡 없음', (await line(r).evaluate((e) => getComputedStyle(e).animationName)) === 'none')
  await line(r).click()
  await r.waitForTimeout(200)
  ok('움직임 줄이기: 줄 눌러도 테두리 번쩍임 없음 · 자리로는 감', (await r.evaluate(() => location.hash)) === '#clash' && (await r.locator('#clash').evaluate((e) => getComputedStyle(e).animationName)) === 'none')
  await c3.close()

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()

  // 정리 (다른 묶음에 W의 근무가 남지 않게)
  for (const t of [T1]) await rest(`applications?job_id=eq.${t}&user_id=eq.${W}`, 'DELETE')
  for (const n of [1, 2, 3]) await rest(`applications?id=eq.${appId(n)}`, 'DELETE')
  for (const t of [KA, KB, KX, T1, T2, T3, T4]) await rest(`jobs?id=eq.${t}`, 'DELETE')
  await rest(`companies?id=eq.${C2}`, 'DELETE')
  await rest(`users?id=eq.${W}`, 'PATCH', { photo_at: photo0 })
  console.log(fails ? `FAILS=${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.error(e)
  console.log('FAILS=crash')
  process.exit(1)
})
