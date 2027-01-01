// ✏️ 정기 개선 2027-01-01 11:35 새 파일
// 기능(여러 회사 함께 쓰기) · 공고를 '다른 회사로 복사'하면 받은 회사로 화면이 바뀜 → 수정 화면 맨 위 '[둘] 지금 ‘둘째740’ 화면 · ‹ 본사 원래 공고' 줄
//   원래 공고(?from=)는 서버가 다시 읽어 내가 대표·관리자인 다른 회사(최고 관리자 권한으로만 보이는 회사·지금 회사 제외) 공고일 때만 줄이 보임
//   '원래 공고'는 switchCompany 폼 — 서버가 회사와 그 공고를 다시 확인 · 쓰던 내용이 있으면 첫 번째 누름은 멈춤
// 인터랙션 · 복사해서 막 만든 임시 공고(?open=schedule · 임시 저장)에도 날짜 빠른 고르기 칩(오늘·내일·토·일 · 하루·2일·3일) + 옛 날짜면 '지난 날짜' 노란 안내
//   줄 0.2초 내려옴 · 회사 동그라미 0.25초 톡 · 움직임 줄이기면 없음 · 360px 옆으로 넘침 없음
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 줄들은 batch714와 같은 로그인 도우미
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
const C2 = '99999999-0000-4000-8000-000000007402', C9 = '99999999-0000-4000-8000-000000007409'
const N = 'aaaaaaaa-0000-4000-8000-000000007400' // C1 관리자 · 둘째740 대표
const K = 'aaaaaaaa-0000-4000-8000-000000007401' // C1만
const SU = 'aaaaaaaa-0000-4000-8000-000000007408' // 최고 관리자 (C1만 소속 · 둘째740은 최고 관리자 권한으로만 보임)
const J9 = 'cccccccc-0000-4000-8000-000000007409' // 남의740 공고
const SWITCH_WARN = '저장하지 않았어요 · 한 번 더 고르면 회사가 바뀌어요'
const kst = (d = 0) => new Date(Date.now() + 9 * 3600e3 + d * 86400e3).toISOString().slice(0, 10)
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j] = await rest(`jobs?id=eq.${J}`)
  const c1name = c1.company_name
  const clean = async () => {
    await rest(`jobs?company_id=eq.${C2}`, 'DELETE'); await rest(`jobs?id=eq.${J9}`, 'DELETE')
    for (const co of [C2, C9]) { await rest(`company_members?company_id=eq.${co}`, 'DELETE'); await rest(`companies?id=eq.${co}`, 'DELETE') }
    for (const u of [N, K, SU]) { await rest(`company_members?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
  }
  await clean()
  for (const [k, [co, nm]] of [[C2, '둘째740'], [C9, '남의740']].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: nm, verified: true, seal_image: null, business_no: null, join_code: `ZZZZ740${k}`, created_at: at })
  for (const [u, n, sup] of [[N, '두회사740', false], [K, '한회사740', false], [SU, '최고740', true]]) await rest('users', 'POST', { ...ua, id: u, name: n, phone: null, is_super: sup, active: true })
  for (const [co, u, role] of [[C1, N, 'admin'], [C2, N, 'owner'], [C1, K, 'admin'], [C1, SU, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: u, role, created_at: at })
  await rest('jobs', 'POST', { ...j, id: J9, company_id: C9, title: '남의740 공고', status: 'draft' })

  const b = await chromium.launch()
  const errs = []
  const open = async (who, company, path, { reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    return { ctx, p }
  }
  const coCookie = async (ctx) => (await ctx.cookies()).filter((c) => c.name === 'hw_company').map((c) => c.value).join(',')
  const pill = (p) => p.locator('[data-copy-origin]')
  const formReady = (p) => p.locator('form#job-form [name=title], form [name=title]').first().waitFor({ timeout: 20000 }).catch(() => {})
  let copyId = ''
  try {
    // ── 1) N이 C1 공고 J를 '둘째740로 복사' → 둘째740 회사 · 복사본 수정 화면 · 맨 위 줄
    {
      const { ctx, p } = await open(N, C1, `/admin/jobs/${J}`)
      await p.locator('[data-more-toggle]').first().click()
      const form = p.locator('form[data-copy-to]').first()
      ok('1 더보기에 다른 회사로 복사 (둘째740)', (await form.count()) === 1 && sp(await form.innerText()).includes('둘째740'), sp(await form.innerText().catch(() => '')))
      await Promise.all([p.waitForURL(/\/admin\/jobs\/[0-9a-f-]{36}\/edit\?/, { timeout: 30000 }).catch(() => {}), form.locator('button[type=submit]').click()])
      await p.waitForLoadState('networkidle').catch(() => {})
      await formReady(p)
      const u = new URL(p.url())
      copyId = (u.pathname.match(/\/admin\/jobs\/([0-9a-f-]{36})\/edit/) || [])[1] || ''
      ok('1 복사본 수정 화면 · ?from=원래 공고 · open=schedule', !!copyId && copyId !== J && u.searchParams.get('from') === J && u.searchParams.get('open') === 'schedule', p.url().slice(0, 140))
      ok('1 회사가 둘째740로 바뀜', (await coCookie(ctx)) === C2)
      const [row] = await rest(`jobs?id=eq.${copyId}`)
      ok('1 복사본 = 둘째740 · 임시 저장', row?.company_id === C2 && row?.status === 'draft', `${row?.company_id} ${row?.status}`)
      await pill(p).waitFor({ timeout: 8000 }).catch(() => {})
      ok('1 맨 위 줄 보임 (원래 공고 번호)', (await pill(p).count()) === 1 && (await pill(p).getAttribute('data-copy-origin')) === J)
      const txt = sp(await p.locator('[data-copy-origin-now]').innerText().catch(() => ''))
      ok("1 '지금 ‘둘째740’ 화면'", txt === '지금 ‘둘째740’ 화면', txt)
      // 360px 한 줄에 글자가 잘리지 않음 (말줄임 없음)
      ok('1 맨 위 줄 글자 안 잘림', await p.locator('[data-copy-origin-now]').evaluate((e) => e.scrollWidth <= e.clientWidth + 1), '')
      const go = p.locator('[data-copy-origin-go]')
      const gt = sp(await go.innerText().catch(() => ''))
      ok("1 버튼 '‹ … 원래 공고' + 이름표에 원래 회사 전체 이름", gt.startsWith('‹ ') && gt.endsWith('원래 공고') && (await go.getAttribute('aria-label')) === `${c1name} 회사로 바꿔서 원래 공고 보기`, `${gt} | ${await go.getAttribute('aria-label')}`)
      const hid = await pill(p).locator('input[type=hidden]').evaluateAll((els) => Object.fromEntries(els.map((e) => [e.name, e.value])))
      ok('1 폼 = 원래 회사 · 원래 공고 · 공고 목록 (switchCompany)', hid.company === C1 && hid.open === `/admin/jobs/${J}` && hid.back === '/admin/jobs', JSON.stringify(hid))
      ok('1 Flash 글자와 줄 글자가 겹치지 않음', !sp(await pill(p).innerText()).includes('복사했어요'))
      const order = await p.evaluate(() => { const a = document.querySelector('[data-copy-origin]'), h = document.querySelector('h1'); return !!a && !!h && a.getBoundingClientRect().bottom <= h.getBoundingClientRect().top + 1 })
      ok('1 줄은 제목(공고 수정) 위', order)
      const anim = await pill(p).evaluate((e) => getComputedStyle(e).animationName)
      ok('1 줄 내려옴 움직임 (slide-down)', /slide-down/.test(anim), anim)
      // 날짜 빠른 고르기 (복사해서 막 만든 임시 공고)
      const dq = p.locator('[data-date-quick-copy] [data-date-quick]')
      ok('1 날짜 빠른 고르기 칩 보임 (복사본)', (await dq.count()) === 1 && (await dq.locator('[data-quick-date]').count()) === 4)
      await p.locator('[data-quick-date="tomorrow"]').first().click()
      await p.waitForTimeout(250)
      const sd = await p.locator('input[name=start_date]').inputValue()
      ok("1 '내일' 누르면 시작일 = 내일", sd === kst(1), sd)
      ok('1 360px 옆으로 넘침 없음', await noSide(p))
      if (SHOTS) {
        await p.evaluate(() => scrollTo(0, 0))
        const r = await p.evaluate(() => { const a = document.querySelector('[data-copy-origin]'), h = document.querySelector('h1'); const x = a.getBoundingClientRect(), y = h.getBoundingClientRect(); return { y: Math.min(x.top, y.top) + scrollY - 10, h: Math.max(x.bottom, y.bottom) - Math.min(x.top, y.top) + 20 } })
        await p.screenshot({ path: `${SHOTS}/pill.png`, clip: { x: 0, y: r.y, width: 360, height: r.h } })
        await dq.scrollIntoViewIfNeeded()
        await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e).position; if (s === 'fixed' || s === 'sticky') { e.dataset.shotHide = '1'; e.style.visibility = 'hidden' } } }) // 사진에만: 아래 고정 '공고 저장'·메뉴 숨김
        const q = await p.evaluate(() => { const a = document.querySelector('[data-date-quick-copy]'); const x = a.getBoundingClientRect(); const s = document.querySelector('input[name=start_date]').closest('label, div').getBoundingClientRect(); return { y: Math.min(x.top, s.top) + scrollY - 8, h: Math.max(x.bottom, s.bottom) - Math.min(x.top, s.top) + 16 } })
        await p.screenshot({ path: `${SHOTS}/datequick.png`, clip: { x: 0, y: q.y, width: 360, height: q.h } })
        await p.evaluate(() => { for (const e of document.querySelectorAll('[data-shot-hide]')) { e.style.visibility = ''; delete e.dataset.shotHide } })
      }
      // 2) 쓰던 내용이 있음 → 첫 번째 누름은 멈춤 · 알림 · 두 번째에 원래 회사의 원래 공고로
      await p.waitForFunction(() => document.documentElement.dataset.unsavedForm === '1', null, { timeout: 5000 }).catch(() => {})
      await go.click()
      await p.waitForTimeout(700)
      ok('2 쓰던 내용이 있으면 첫 번째 누름은 멈춤 (화면·회사 그대로)', p.url().includes(`/admin/jobs/${copyId}/edit`) && (await coCookie(ctx)) === C2, p.url().slice(0, 90))
      ok('2 저장 막대가 알림', (await p.getByText(SWITCH_WARN).count()) > 0)
      await Promise.all([p.waitForURL((x) => x.pathname === `/admin/jobs/${J}`, { timeout: 30000 }).catch(() => {}), go.click()])
      await p.waitForLoadState('networkidle').catch(() => {})
      ok('2 두 번째 누름 → 원래 공고 화면', new URL(p.url()).pathname === `/admin/jobs/${J}`, p.url().slice(0, 100))
      ok('2 회사가 원래 회사로 돌아옴', (await coCookie(ctx)) === C1)
      await ctx.close()
    }
    // 3) 쓰던 내용 없으면 한 번에 · 주소 from만 있고 open=schedule 없으면 날짜 칩 없음(예전 그대로)
    {
      const { ctx, p } = await open(N, C2, `/admin/jobs/${copyId}/edit?from=${J}`)
      await formReady(p)
      ok('3 주소 from만 있어도 (서버 확인 뒤) 줄 보임', (await pill(p).count()) === 1)
      ok('3 open=schedule 없으면 날짜 칩 없음 (예전 그대로)', (await p.locator('[data-date-quick]').count()) === 0)
      await Promise.all([p.waitForURL((x) => x.pathname === `/admin/jobs/${J}`, { timeout: 30000 }).catch(() => {}), p.locator('[data-copy-origin-go]').click()])
      ok('3 쓰던 내용 없으면 한 번에 원래 공고', new URL(p.url()).pathname === `/admin/jobs/${J}` && (await coCookie(ctx)) === C1, p.url().slice(0, 100))
      await ctx.close()
    }
    // 4) 옛 날짜 그대로인 복사본 → '지난 날짜' 노란 안내 (저장은 그대로)
    {
      await rest(`jobs?id=eq.${copyId}`, 'PATCH', { start_date: kst(-3), end_date: kst(-3) })
      const { ctx, p } = await open(N, C2, `/admin/jobs/${copyId}/edit?open=schedule&from=${J}`)
      await formReady(p)
      await p.waitForTimeout(400)
      const warn = await p.locator('input[name=start_date]').getAttribute('data-missing')
      ok("4 옛 날짜 복사본 → 시작일 '지난 날짜' 노란 칸", warn === '' && (await p.getByText(/지난 날짜 ·/).count()) > 0)
      await ctx.close()
    }
    // 5) 고쳐 넣은 from · 남의 회사 공고 · 자기 자신 · 잘못된 번호 → 줄 없음
    for (const [lab, q] of [['남의 회사 공고', J9], ['자기 자신', copyId], ['잘못된 번호', 'x-1']]) {
      const { ctx, p } = await open(N, C2, `/admin/jobs/${copyId}/edit?open=schedule&from=${q}`)
      await formReady(p)
      ok(`5 from=${lab} → 줄 없음`, (await pill(p).count()) === 0 && !(await p.content()).includes('남의740'))
      await ctx.close()
    }
    // 6) 한 회사만 맡은 관리자 · 최고 관리자(둘째740은 권한으로만 보임) → 줄 없음
    {
      const { ctx, p } = await open(K, C1, `/admin/jobs/${J}/edit?open=schedule&from=${copyId}`)
      await formReady(p)
      ok('6 한 회사 관리자 → 줄 없음', (await pill(p).count()) === 0)
      await ctx.close()
    }
    {
      const { ctx, p } = await open(SU, C1, `/admin/jobs/${J}/edit?open=schedule&from=${copyId}`)
      await formReady(p)
      ok('6 최고 관리자 (권한으로만 보이는 회사 공고) → 줄 없음', (await pill(p).count()) === 0)
      await ctx.close()
    }
    // 7) 확정된 공고(임시 아님)에 open=schedule → 날짜 칩 없음 (예전 그대로)
    {
      const { ctx, p } = await open(N, C1, `/admin/jobs/${J}/edit?open=schedule`)
      await formReady(p)
      ok(`7 임시가 아닌 공고(${j.status}) → 날짜 칩 없음`, j.status === 'draft' || (await p.locator('[data-date-quick]').count()) === 0)
      await ctx.close()
    }
    // 8) 움직임 줄이기 → 움직임 없음
    {
      const { ctx, p } = await open(N, C2, `/admin/jobs/${copyId}/edit?open=schedule&from=${J}`, { reduce: true })
      await formReady(p)
      await pill(p).waitFor({ timeout: 8000 }).catch(() => {})
      if (!(await pill(p).count())) console.log('  (8 진단)', p.url().slice(0, 120), '|', sp(await p.locator('h1').first().innerText().catch(() => '')), '|', (await coCookie(ctx)).slice(-4))
      const a = await pill(p).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e.querySelector('[data-copy-origin-go]')).transitionDuration, getComputedStyle(e.children[3]).animationName], null, { timeout: 5000 }).catch(() => ['missing'])
      ok('8 움직임 줄이기 → 줄·동그라미 움직임 없음 · 누름 전환 없음', a[0] === 'none' && a[2] === 'none' && parseFloat(a[1]) < 0.01, JSON.stringify(a))
      await ctx.close()
    }
  } finally {
    await b.close()
    await clean()
  }
  ok('페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
