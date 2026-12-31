// ✏️ 정기 개선 2026-12-31 23:35 새 파일
// 기능(여러 회사 함께 쓰기): 관리자 위 줄 회사 고르기 옆 '방금 본 회사로 한 번에' 단추 (PrevCompany)
//   회사를 바꾼 뒤에만 · 내 회사 목록 안에서만 · 12시간 넘은 기록·남의 회사 id는 안 보임 · 바꾸기는 switchCompany (서버가 다시 확인)
//   저장 안 한 내용이 있으면 첫 누름은 멈춤 · 보던 달 그대로 · 0.25초 톡 · 누름 0.15초 · 바꾸는 중 고리 · 움직임 줄이기면 없음
// 디자인·인터랙션(근무자 휴대폰): 홈 날짜 거르기 칩 줄 끝 '+n ›' (ChipRowMore) — 가려진 칩 수 · 누르면 옆으로 밀림 · 끝까지 가면 사라짐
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x7280000 + n).toString(16).padStart(12, '0')}`
const [C2, C3, C9] = [1, 2, 9].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const coName = { [C2]: '둘째728', [C3]: '셋째728', [C9]: '남의728' }
  const clean = async () => {
    for (const co of [C2, C3, C9]) { await rest(`company_members?company_id=eq.${co}`, 'DELETE'); await rest(`companies?id=eq.${co}`, 'DELETE') }
    for (const u of [N, K]) { await rest(`company_members?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
  }
  await clean()
  for (const [k, co] of [C2, C3, C9].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, seal_image: null, business_no: null, join_code: `ZZZZ728${k}`, created_at: at })
  for (const [u, n] of [[N, '세회사728'], [K, '한회사728']]) await rest('users', 'POST', { ...ua, id: u, name: n, phone: null, is_super: false })
  for (const [co, u, role] of [[C1, N, 'admin'], [C2, N, 'admin'], [C3, N, 'owner'], [C1, K, 'admin'], [C9, A, 'owner']].filter((r) => r[1] !== A)) await rest('company_members', 'POST', { company_id: co, user_id: u, role, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, rm = false, admin = true, w = 360 } = {}) => {
    const ctx = await b.newContext({ viewport: { width: w, height: 740 }, deviceScaleFactor: 2, isMobile: w < 500, hasTouch: w < 500, locale: 'ko-KR', reducedMotion: rm ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    const cks = []
    if (uid) { cks.push({ name: 'alba_session', value: cookie(uid), url: D }); if (admin) cks.push({ name: 'alba_roster', value: roster(uid), url: D }) }
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    if (cks.length) await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const co = async (ctx) => (await ctx.cookies()).find((c) => c.name === 'hw_company')?.value
  const waitCo = async (ctx, want, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { if ((await co(ctx)) === want) return true; await new Promise((r) => setTimeout(r, 200)) } return false }
  const prevId = (p) => p.locator('[data-prev-company]').getAttribute('data-prev-company', { timeout: 6000 }).catch(() => null)
  const pick = async (p, ctx, target) => {
    await p.locator('header select[name="company"]').selectOption(target)
    const ok1 = await waitCo(ctx, target)
    await p.waitForLoadState('networkidle').catch(() => {})
    await p.waitForTimeout(500)
    return ok1
  }
  try {
    // ── 1) N (회사 3곳) — 처음엔 단추 없음 → 고르기로 둘째 → '방금 본 회사' = C1
    {
      const { ctx, p } = await mk(N, { company: C1 })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(600)
      ok('1 처음 (회사 안 바꿈) 단추 없음', (await p.locator('[data-prev-company]').count()) === 0)
      ok('1 고르기로 둘째728로 바뀜', await pick(p, ctx, C2))
      ok('1 단추 보임 · 방금 본 회사 = C1', (await prevId(p)) === C1, String(await prevId(p)))
      const info = await p.locator('[data-prev-company-go]').evaluate((el) => {
        const row = el.closest('.h-14'), sel = document.querySelector('header select[name="company"]'), r = el.getBoundingClientRect(), cs = getComputedStyle(el)
        return { label: el.getAttribute('aria-label'), title: el.getAttribute('title'), rowH: row?.getBoundingClientRect().height, selW: sel?.getBoundingClientRect().width, right: r.right, h: r.height, an: cs.animationName, ad: cs.animationDuration, tr: cs.transitionDuration, text: el.innerText.replace(/\s+/g, ' ').trim(), back: el.form?.querySelector('input[name="back"]')?.value, coVal: el.form?.querySelector('input[name="company"]')?.value }
      })
      ok("1 이름 '‘…’로/으로 돌아가기 · 방금 본 회사'", /^‘.+’(로|으로) 돌아가기 · 방금 본 회사$/.test(info.label ?? '') && info.title === info.label, info.label)
      ok('1 보낼 값: C1 · 지금 화면', info.coVal === C1 && info.back === '/admin', JSON.stringify([info.coVal, info.back]))
      ok('1 360px 위 줄 한 줄 (56px) · 고르기 칸 110px 넘음 · 단추 화면 안', info.rowH === 56 && info.selW >= 110 && info.right <= 360 && info.h === 32, JSON.stringify([info.rowH, Math.round(info.selW), Math.round(info.right), info.h]))
      ok('1 360px 이름 글자 숨김 (동그라미만)', info.text.length <= 2, JSON.stringify(info.text))
      ok('1 나타날 때 톡 0.25초 · 누름 0.15초', info.an === 'pop' && info.ad === '0.25s' && info.tr === '0.15s', JSON.stringify([info.an, info.ad, info.tr]))
      ok('1 360px 옆으로 안 넘침', await noSide(p))
      if (SHOTS) {
        await p.waitForTimeout(400)
        await p.screenshot({ path: `${SHOTS}/728-header.png`, clip: { x: 0, y: 0, width: 360, height: 56 } })
      }
      // ── 2) 누르면 바로 C1 · 다시 보면 단추 = 둘째 (한 번 더 누르면 또 바뀜) · 바꾸는 중 고리
      await p.route((u) => u.pathname === '/admin', async (route) => { if (route.request().method() === 'POST') await new Promise((r) => setTimeout(r, 1000)); await route.continue() })
      await p.locator('[data-prev-company-go]').click()
      await p.waitForTimeout(350)
      const busy = await p.locator('[data-prev-company-go]').evaluate((el) => ({ dis: el.disabled, ring: !!el.querySelector('.animate-spin'), aria: el.getAttribute('aria-busy') })).catch(() => null)
      ok('2 바꾸는 중: 단추 잠김 + 도는 고리', !!busy && busy.dis && busy.ring && busy.aria === 'true', JSON.stringify(busy))
      ok('2 한 번 누르면 C1로', await waitCo(ctx, C1))
      await p.unroute((u) => u.pathname === '/admin')
      await p.waitForLoadState('networkidle').catch(() => {})
      await p.waitForTimeout(500)
      ok('2 이제 단추 = 둘째728', (await prevId(p)) === C2, String(await prevId(p)))
      await p.locator('[data-prev-company-go]').click()
      ok('2 또 누르면 둘째728로', await waitCo(ctx, C2))
      await p.waitForLoadState('networkidle').catch(() => {})
      await p.waitForTimeout(500)
      ok('2 단추 = C1 (오간 두 회사끼리)', (await prevId(p)) === C1)
      // ── 3) 보던 달 그대로 (정산 ?month=)
      await p.goto(`${D}/admin/reports?month=2026-11`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(500)
      await p.locator('[data-prev-company-go]').click()
      ok('3 정산 화면에서 누름 → C1', await waitCo(ctx, C1))
      await p.waitForURL((u) => u.pathname === '/admin/reports', { timeout: 10000 }).catch(() => {})
      ok('3 같은 화면 · 같은 달 (?month=2026-11)', new URL(p.url()).pathname === '/admin/reports' && new URL(p.url()).searchParams.get('month') === '2026-11', p.url().replace(D, ''))
      // ── 4) 저장 안 한 내용 있으면 첫 누름은 멈춤 → 4초 안에 다시 누르면 바꿈
      await p.waitForTimeout(500)
      await p.evaluate(() => { document.documentElement.dataset.unsavedForm = '1'; window.__sw = 0; window.addEventListener('unsaved:switch', () => { window.__sw++ }) })
      await p.locator('[data-prev-company-go]').click()
      await p.waitForTimeout(900)
      ok('4 첫 누름: 그대로 C1 + 저장 막대 알림', (await co(ctx)) === C1 && (await p.evaluate(() => window.__sw)) === 1)
      await p.locator('[data-prev-company-go]').click()
      ok('4 4초 안에 다시 누름 → 둘째728로', await waitCo(ctx, C2))
      await p.waitForLoadState('networkidle').catch(() => {})
      // ── 5) 남의 회사 id·12시간 넘은 기록은 안 보임 (이 휴대폰 기록을 고쳐도)
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const cur = await co(ctx)
      await p.evaluate(([cur, c9, c3]) => localStorage.setItem('admin-co-trail', JSON.stringify([{ id: cur, at: Date.now() }, { id: c9, at: Date.now() }, { id: c3, at: Date.now() - 13 * 3600e3 }, { id: 'x', at: 'y' }])), [cur, C9, C3])
      await p.reload({ waitUntil: 'networkidle' })
      await p.waitForTimeout(600)
      ok('5 남의 회사(C9)·13시간 전 기록 → 단추 없음', (await p.locator('[data-prev-company]').count()) === 0)
      await p.evaluate(([cur, c3]) => localStorage.setItem('admin-co-trail', JSON.stringify([{ id: cur, at: Date.now() }, { id: c3, at: Date.now() - 3600e3 }])), [cur, C3])
      await p.reload({ waitUntil: 'networkidle' })
      await p.waitForTimeout(600)
      ok('5 내 회사 1시간 전 기록 → 셋째728 단추', (await prevId(p)) === C3)
      const stored = await p.evaluate(() => localStorage.getItem('admin-co-trail'))
      const arr = (() => { try { return JSON.parse(stored ?? '[]') } catch { return null } })()
      ok('5 적어 두는 건 회사 id·시각뿐 (이름 없음)', Array.isArray(arr) && arr.length > 0 && arr.every((x) => Object.keys(x).sort().join() === 'at,id' && /^[0-9a-f-]{36}$/.test(x.id) && typeof x.at === 'number') && !/둘째|셋째|테스트|name/.test(stored ?? ''), (stored ?? '').slice(0, 60))
      await ctx.close()
    }
    // ── 6) 회사 1곳 관리자(K)·고친 기록 있어도 단추 없음
    {
      const { ctx, p } = await mk(K, { company: C1 })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      await p.evaluate(([c2]) => localStorage.setItem('admin-co-trail', JSON.stringify([{ id: c2, at: Date.now() }])), [C2])
      await p.reload({ waitUntil: 'networkidle' })
      await p.waitForTimeout(500)
      ok('6 회사 1곳 관리자: 단추 없음 · 회사 이름 줄 그대로', (await p.locator('[data-prev-company]').count()) === 0 && (await p.locator('header select[name="company"]').count()) === 0)
      await ctx.close()
    }
    // ── 7) 넓은 화면은 짧은 이름도 · 움직임 줄이기면 톡 없음
    {
      const { ctx, p } = await mk(N, { company: C1, w: 1024 })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      await pick(p, ctx, C3)
      const t = await p.locator('[data-prev-company-go]').innerText().catch(() => '')
      ok('7 넓은 화면: 동그라미 + 짧은 이름', t.replace(/\s+/g, ' ').trim().length > 2, JSON.stringify(t))
      ok('7 1024px 옆으로 안 넘침', await noSide(p))
      await ctx.close()
    }
    {
      const { ctx, p } = await mk(N, { company: C1, rm: true })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      await pick(p, ctx, C2)
      const an = await p.locator('[data-prev-company-go]').evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).transitionDuration]).catch(() => null)
      ok('7 움직임 줄이기: 톡·누름 움직임 없음', !!an && an[0] === 'none' && parseFloat(an[1]) < 0.01, JSON.stringify(an))
      await ctx.close()
    }
    // ── 8) 근무자 홈 날짜 거르기 칩 줄 '+n ›'
    {
      const { ctx, p } = await mk(W, { admin: false })
      await p.goto(`${D}/`, { waitUntil: 'networkidle' })
      await p.locator('[data-chip-row]').waitFor({ timeout: 10000 }).catch(() => {})
      await p.waitForTimeout(500)
      const row = await p.locator('[data-chip-row]').evaluate((el) => ({ sw: el.scrollWidth, cw: el.clientWidth, wrap: el.parentElement?.hasAttribute('data-chip-row-more-wrap'), cls: el.className }))
      ok('8 data-chip-row 그대로 · 감싼 칸 안', row.wrap === true && /fade-x/.test(row.cls) && /overflow-x-auto/.test(row.cls), JSON.stringify(row).slice(0, 120))
      const more = p.locator('[data-chip-row-more-wrap] [data-chip-row-more]')
      const n0 = Number(await more.getAttribute('data-chip-row-more', { timeout: 4000 }).catch(() => '0'))
      ok("8 360px: 가려진 칩 수 '+n ›' 보임", row.sw > row.cw + 1 ? n0 > 0 : n0 === 0, JSON.stringify([row.sw, row.cw, n0]))
      if (n0 > 0) {
        const m = await more.evaluate((el) => ({ label: el.getAttribute('aria-label'), text: el.innerText.replace(/\s+/g, ''), an: getComputedStyle(el).animationName, h: el.getBoundingClientRect().height, right: el.getBoundingClientRect().right }))
        ok("8 이름 '가려진 버튼 n개 더 보기' · 글자 '+n›'", m.label === `가려진 버튼 ${n0}개 더 보기` && m.text === `+${n0}›`, JSON.stringify(m))
        ok('8 톡 0.2초 · 32px · 화면 안', m.an === 'pop' && m.h === 32 && m.right <= 360, JSON.stringify(m))
        if (SHOTS) {
          const bx = await p.locator('[data-chip-row-more-wrap]').boundingBox()
          if (bx) await p.screenshot({ path: `${SHOTS}/728-home-chips.png`, clip: { x: 0, y: Math.max(0, bx.y - 46), width: 360, height: bx.height + 58 } })
        }
        await more.click()
        await p.waitForTimeout(700)
        const sl = await p.locator('[data-chip-row]').evaluate((el) => el.scrollLeft)
        ok('8 누르면 옆으로 밀림', sl > 40, String(sl))
        for (let i = 0; i < 6 && (await more.count()); i++) { await more.click().catch(() => {}); await p.waitForTimeout(600) }
        ok('8 끝까지 가면 사라짐', (await more.count()) === 0)
      }
      ok('8 칩 링크 그대로 (오늘·내일)', (await p.locator('[data-chip-row] a', { hasText: '오늘·내일' }).count()) === 1)
      ok('8 360px 옆으로 안 넘침', await noSide(p))
      await ctx.close()
    }
    ok('페이지 오류 없음', errs.length === 0, errs.join(' | ').slice(0, 300))
  } finally {
    await b.close()
    await clean()
    console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})()
