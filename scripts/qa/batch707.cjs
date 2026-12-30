// 묶음 707 (정기 개선 2026-12-31 02:35 KST)
// 기능 · '처음 설정'(/setup)이 이미 끝난 뒤: '이미 관리자 계정이 있습니다 · 관리자 로그인'만 있던 막다른 화면에 길을 더함
//   로그인 안 함·근무자: '새 회사 등록'(/start) · '기존 회사에 합류'(/start?tab=join)
//   관리자: '지금 맡은 회사' 칩(소속 회사만 · 누르면 그 회사 관리자 화면 · 서버가 다시 확인) + '회사 하나 더 만들기' · 합류
//   최고 관리자도 소속 회사만 칩으로 (남의 회사 안 보임) · 예전 카드 글·버튼 그대로
// 디자인 · 길 줄: 아이콘 + 제목 + 한 줄 설명 + › · 0.25초 올라옴(0.06초 차이) · 움직임 줄이기면 바로 · 360px 옆으로 안 넘침, 줄 접힘 없음
// ✏️ 정기 개선 2026-12-31 02:35 새 파일
// node scripts/qa/batch707.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x7070000 + n).toString(16).padStart(12, '0')}`
// C2: 둘째 회사 · C9: 남의 회사 · N: C1·C2 관리자 · SU: 최고 관리자(C1만 소속) · P: 근무자
const [C2, C9] = [1, 9].map((n) => id('99999999', n))
const [N, SU] = [1, 2].map((n) => id('aaaaaaaa', n))
const P = id('bbbbbbbb', 1)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const coName = { [C1]: c1.company_name, [C2]: '둘째707', [C9]: '남의707' }
  const clean = async () => {
    for (const co of [C2, C9]) { await rest(`company_members?company_id=eq.${co}`, 'DELETE'); await rest(`companies?id=eq.${co}`, 'DELETE') }
    for (const u of [N, SU]) await rest(`company_members?user_id=eq.${u}`, 'DELETE')
    for (const u of [P, N, SU]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  for (const [k, co] of [C2, C9].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, seal_image: null, business_no: null, join_code: `ZZZZ707${k}`, created_at: at })
  for (const [u, n, sup] of [[N, '두회사707', false], [SU, '최고707', true]]) await rest('users', 'POST', { ...ua, id: u, name: n, phone: null, is_super: sup })
  for (const [co, u, role] of [[C1, N, 'admin'], [C2, N, 'owner'], [C1, SU, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: u, role, created_at: at })
  await rest('users', 'POST', { ...uw, id: P, name: '칠공칠', phone: null, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, rm = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: rm ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    const cks = []
    if (uid) cks.push({ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D })
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    if (cks.length) await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const open = async (p) => {
    await p.goto(`${D}/setup`, { waitUntil: 'networkidle' })
    await p.locator('[data-setup-paths]').waitFor({ timeout: 15000 }).catch(() => {})
  }
  const read = (p) => p.evaluate(() => {
    const box = document.querySelector('[data-setup-paths]')
    const card = document.querySelector('[data-setup-done] .card')
    const rows = [...document.querySelectorAll('[data-setup-path]')].map((a) => {
      const [t, s] = a.querySelectorAll('span.min-w-0 > span')
      const lh = (el) => parseFloat(getComputedStyle(el).lineHeight) || 20
      return { key: a.dataset.setupPath, href: a.getAttribute('href'), title: t?.textContent ?? '', sub: s?.textContent ?? '', h: a.getBoundingClientRect().height, tOne: t ? t.getBoundingClientRect().height < lh(t) * 1.5 : false, sOne: s ? s.getBoundingClientRect().height < lh(s) * 1.5 : false, right: a.getBoundingClientRect().right }
    })
    return {
      mode: box?.getAttribute('data-setup-paths') ?? null,
      old: card ? card.querySelector('p')?.textContent : null,
      login: card?.querySelector('a')?.getAttribute('href') ?? null,
      loginText: card?.querySelector('a')?.textContent?.trim() ?? null,
      head: box?.querySelector('h2')?.textContent ?? '',
      own: document.querySelector('[data-setup-own]')?.getAttribute('data-setup-own') ?? null,
      chips: [...document.querySelectorAll('[data-setup-own] form input[name=company]')].map((i) => i.value),
      rows,
      text: document.body.innerText,
    }
  })
  try {
    // 1 로그인 안 함: 예전 카드 그대로 + 새 회사 등록 · 합류
    {
      const { ctx, p } = await mk(null)
      await open(p)
      const r = await read(p)
      ok('1 예전 카드 글·버튼 그대로', r.old === '이미 관리자 계정이 있습니다.' && r.login === '/login?next=/admin' && r.loginText === '관리자 로그인', JSON.stringify([r.old, r.login, r.loginText]))
      ok("1 안내 제목 '해피워크는 여러 회사가 함께 써요'", r.head === '해피워크는 여러 회사가 함께 써요' && r.mode === 'guest', r.head)
      const want = [['new', '/start', '새 회사 등록', '우리 회사가 처음 써요'], ['join', '/start?tab=join', '기존 회사에 합류', '회사 코드를 받았어요']]
      ok('1 길 두 줄: 새 회사 등록 → /start · 기존 회사에 합류 → /start?tab=join', JSON.stringify(r.rows.map((x) => [x.key, x.href, x.title, x.sub])) === JSON.stringify(want), JSON.stringify(r.rows.map((x) => [x.key, x.href, x.title])))
      ok('1 지금 맡은 회사 칩 없음', r.own === null && r.chips.length === 0)
      ok('1 360px 옆으로 안 넘침 · 제목·설명 한 줄 · 두 줄 높이 같음 · 화면 안', (await noSide(p)) && r.rows.every((x) => x.tOne && x.sOne && x.right <= 360) && Math.abs(r.rows[0].h - r.rows[1].h) < 1, JSON.stringify(r.rows.map((x) => [x.h, x.tOne, x.sOne, x.right])))
      const an = await p.evaluate(() => [...document.querySelectorAll('[data-setup-path]')].map((a) => { const s = getComputedStyle(a.parentElement); return [s.animationName, s.animationDuration, s.animationDelay] }))
      ok('1 줄마다 0.25초 올라옴 · 0.06초 차이', an.length === 2 && an.every((x) => x[0] === 'rise' && x[1] === '0.25s') && an[0][2] === '0s' && an[1][2] === '0.06s', JSON.stringify(an))
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/setup-guest.png`, fullPage: true })
      await p.locator('[data-setup-path=join]').click()
      await p.waitForURL((u) => u.pathname === '/start', { timeout: 15000 }).catch(() => {})
      const u = new URL(p.url())
      ok('1 합류 줄 누르면 /start?tab=join', u.pathname === '/start' && u.searchParams.get('tab') === 'join', u.pathname + u.search)
      await ctx.close()
    }
    // 2 근무자: 같은 두 줄 (관리자 칩 없음)
    {
      const { ctx, p } = await mk(P)
      await open(p)
      const r = await read(p)
      ok('2 근무자: 손님과 같은 두 줄 · 칩 없음 · 예전 카드 그대로', r.mode === 'guest' && r.rows.map((x) => x.key).join() === 'new,join' && r.own === null && r.old === '이미 관리자 계정이 있습니다.', JSON.stringify([r.mode, r.own]))
      await ctx.close()
    }
    // 3 두 회사 관리자: 지금 맡은 회사 칩 2개 + '회사 하나 더 만들기'
    {
      const { ctx, p } = await mk(N, { company: C1 })
      await open(p)
      const r = await read(p)
      ok("3 관리자: '회사 하나 더 만들기' → /start · 합류 → /start?tab=join", r.mode === 'admin' && r.rows[0]?.title === '회사 하나 더 만들기' && r.rows[0]?.href === '/start' && r.rows[1]?.href === '/start?tab=join', JSON.stringify(r.rows.map((x) => [x.title, x.href])))
      ok('3 지금 맡은 회사 칩: 소속 2곳만 (남의 회사 없음)', r.own === '2' && r.chips.slice().sort().join() === [C1, C2].sort().join() && !r.text.includes('남의707'), JSON.stringify([r.own, r.chips.length]))
      ok('3 360px 옆으로 안 넘침 · 줄 한 줄', (await noSide(p)) && r.rows.every((x) => x.tOne && x.sOne), JSON.stringify(r.rows.map((x) => [x.tOne, x.sOne])))
      const an = await p.evaluate(() => [...document.querySelectorAll('[data-setup-path]')].map((a) => getComputedStyle(a.parentElement).animationDelay))
      ok('3 칩 줄 다음으로 0.06·0.12초', an.join() === '0.06s,0.12s', an.join())
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/setup-admin.png`, fullPage: true })
      // 남의 회사로 바꿔 보내기: 서버가 막음
      await p.evaluate((c9) => { const i = document.querySelector('[data-setup-own] form input[name=company]'); i.value = c9 }, C9)
      await p.locator('[data-setup-own] form button').first().click()
      await p.waitForURL((u) => u.searchParams.get('m')?.includes('들어갈 수 없는'), { timeout: 20000 }).catch(() => {})
      ok('3 칩을 남의 회사로 바꿔 보내면: 회사 그대로', (await ctx.cookies()).find((c) => c.name === 'hw_company')?.value !== C9 && !(await p.locator('body').innerText()).includes('남의707'))
      await open(p)
      await p.locator(`[data-setup-own] form:has(input[value="${C2}"]) button`).click()
      await p.waitForURL((u) => u.pathname.startsWith('/admin'), { timeout: 20000 }).catch(() => {})
      ok('3 둘째 칩 누르면 둘째 관리자 화면', new URL(p.url()).pathname.startsWith('/admin') && (await ctx.cookies()).find((c) => c.name === 'hw_company')?.value === C2, new URL(p.url()).pathname)
      await ctx.close()
    }
    // 4 최고 관리자: 소속 회사(C1)만 칩
    {
      const { ctx, p } = await mk(SU, { company: C1 })
      await open(p)
      const r = await read(p)
      ok('4 최고 관리자: 소속 1곳만 칩 (둘째·남의 회사 없음)', r.mode === 'admin' && r.own === '1' && r.chips.join() === C1 && !r.text.includes('남의707') && !r.text.includes('둘째707'), JSON.stringify([r.own, r.chips.length]))
      await ctx.close()
    }
    // 5 움직임 줄이기: 바로 보임
    {
      const { ctx, p } = await mk(null, { rm: true })
      await open(p)
      const d = await p.evaluate(() => [...document.querySelectorAll('[data-setup-path]')].map((a) => parseFloat(getComputedStyle(a.parentElement).animationDuration)))
      ok('5 움직임 줄이기: 올라옴 없음', d.length === 2 && d.every((x) => x < 0.01), d.join())
      await ctx.close()
    }
    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    await clean()
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
