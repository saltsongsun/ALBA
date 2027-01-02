// ✏️ 정기 개선 2027-01-02 16:35 새 파일
// 기능(여러 회사 함께 쓰기) · '모집 QR' 화면 아래 '내 다른 회사 QR [둘째 · 모집 2 ›]' 칩 — 누르면 그 회사 모집 QR 화면으로 바로 (switchCompany가 다시 확인)
//   내가 대표·관리자인 다른 회사만 (지금 회사·최고 관리자 권한으로만 보이는 회사·남의 회사는 없음) · 남의 회사로 바꿔 보내면 '들어갈 수 없는 회사예요.'
// 인터랙션 · '크게 띄우기' (긴급 투입 QR과 같은 부품) — 휴대폰 화면 가득 QR · 라벨 '모집 QR' · '지금 모집 중 n개' · Esc/닫기 · 닫으면 버튼으로 포커스
//   긴급 투입 QR 화면은 예전 그대로 ('긴급 투입 QR' · '오늘 합류') · 360px 옆으로 넘침 없음 · 움직임 줄이기면 톡 없음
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
const C2 = '99999999-0000-4000-8000-000000007682', C3 = '99999999-0000-4000-8000-000000007683', C9 = '99999999-0000-4000-8000-000000007689'
const C4 = '99999999-0000-4000-8000-000000007684', C5 = '99999999-0000-4000-8000-000000007685'
const N = 'aaaaaaaa-0000-4000-8000-000000007680' // C1 관리자 · 둘째768 관리자 · 셋째768 대표
const K = 'aaaaaaaa-0000-4000-8000-000000007681' // C1만
const SU = 'aaaaaaaa-0000-4000-8000-000000007688' // 최고 관리자 (C1만 소속)
const SEED_JOB = 'cccccccc-0000-4000-8000-000000000003'
const JOBS = ['cccccccc-0000-4000-8000-000000007681', 'cccccccc-0000-4000-8000-000000007682', 'cccccccc-0000-4000-8000-000000007689']
const coName = { [C2]: '둘째768', [C3]: '셋째768', [C9]: '남의768', [C4]: '넷째768', [C5]: '다섯째768' }
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 86400e3).toISOString().slice(0, 10)
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [sj] = await rest(`jobs?id=eq.${SEED_JOB}`)
  const c1name = c1.company_name
  const clean = async () => {
    for (const j of JOBS) await rest(`jobs?id=eq.${j}`, 'DELETE')
    for (const co of [C2, C3, C9, C4, C5]) { await rest(`company_members?company_id=eq.${co}`, 'DELETE'); await rest(`companies?id=eq.${co}`, 'DELETE') }
    for (const u of [N, K, SU]) { await rest(`company_members?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
  }
  await clean()
  for (const [k, co] of [C2, C3, C9].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, seal_image: null, business_no: null, join_code: `ZZZZ768${k}`, created_at: at })
  for (const [u, n, sup] of [[N, '세회사768', false], [K, '한회사768', false], [SU, '최고768', true]]) await rest('users', 'POST', { ...ua, id: u, name: n, phone: null, is_super: sup, active: true })
  for (const [co, u, role] of [[C1, N, 'admin'], [C2, N, 'admin'], [C3, N, 'owner'], [C1, K, 'admin'], [C1, SU, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: u, role, created_at: at })
  // 둘째768: 모집 중 2개 · 셋째768: 0개 · 남의768: 1개 (남의 회사 — 칩에 나오면 안 됨)
  for (const [j, co, t] of [[JOBS[0], C2, '둘째768 공고 A'], [JOBS[1], C2, '둘째768 공고 B'], [JOBS[2], C9, '남의768 공고']]) await rest('jobs', 'POST', { ...sj, id: j, company_id: co, title: t, status: 'open', audience: 'worker', start_date: kday(1), end_date: kday(3) })
  const c1open = (await rest(`jobs?company_id=eq.${C1}&audience=eq.worker&status=eq.open&end_date=gte.${kday()}&select=id`)).length

  const b = await chromium.launch()
  const errs = []
  const open = async (who, company, { reduce = false, path = '/admin/jobs/poster' } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    await p.locator('[data-poster]').first().waitFor({ timeout: 20000 }).catch(() => {})
    return { ctx, p }
  }
  const coCookie = async (ctx) => (await ctx.cookies()).filter((c) => c.name === 'hw_company').map((c) => c.value).join(',')
  const chips = (p) => p.locator('[data-poster-co-form]').evaluateAll((els) => els.map((f) => f.getAttribute('data-poster-co-form')))
  const row = (p) => p.locator('[data-poster-co]')
  const waitH1 = (p, n) => p.waitForFunction((x) => document.querySelector('[data-poster] h1')?.textContent?.includes(x), n, { timeout: 20000 }).catch(() => {})
  const shot = async (p, name, full = false) => {
    if (!SHOTS) return
    if (full) return p.screenshot({ path: `${SHOTS}/${name}.png` })
    // 맨 아래까지 내린 화면에서 찍기 (고정 아래 메뉴가 칩을 덮지 않게 · 화면 기준 좌표)
    await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(250)
    const r = await p.evaluate(() => {
      const q = document.querySelector('[data-poster-qr]'), z = document.querySelector('[data-poster-co]') || document.querySelector('[data-poster-big]')
      if (!q || !z) return null
      const a = q.getBoundingClientRect(), e = z.getBoundingClientRect()
      return { y: Math.max(0, a.bottom - 40), h: e.bottom - Math.max(0, a.bottom - 40) + 16 }
    })
    if (r) await p.screenshot({ path: `${SHOTS}/${name}.png`, clip: { x: 0, y: r.y, width: 360, height: r.h } })
    await p.evaluate(() => scrollTo(0, 0))
  }
  try {
    // ── 1) N이 C1 모집 QR: 버튼 줄 [링크 복사][크게 띄우기][QR 인쇄] + 아래 칩 (둘째·셋째만, 모집 많은 순)
    {
      const { ctx, p } = await open(N, C1)
      const btns = await p.locator('[data-poster] ~ div.no-print').first().evaluate((d) => [...d.children].filter((e) => e.tagName === 'BUTTON').map((e) => ({ t: e.textContent.replace(/\s+/g, ' ').trim(), top: Math.round(e.getBoundingClientRect().top), right: e.getBoundingClientRect().right })))
      ok("1 버튼 줄 순서 '링크 복사 · 크게 띄우기 · QR 인쇄'", btns.length === 3 && btns[0].t.includes('링크 복사') && btns[1].t === '크게 띄우기' && btns[2].t.includes('QR 인쇄'), JSON.stringify(btns.map((x) => x.t)))
      ok('1 360px 버튼 줄 한 줄 · 화면 안', btns.length === 3 && new Set(btns.map((x) => x.top)).size === 1 && Math.max(...btns.map((x) => x.right)) <= 344, JSON.stringify(btns))
      ok("1 '크게 띄우기'는 흰 버튼 (btn-white)", (await p.locator('[data-poster-big]').getAttribute('class')).includes('btn-white'))
      const ids = await chips(p)
      ok('1 칩 = 둘째·셋째 · 모집 많은 순 (둘째 먼저) · 지금 회사·남의 회사 없음', ids.length === 2 && ids[0] === C2 && ids[1] === C3 && !ids.includes(C1) && !ids.includes(C9), JSON.stringify(ids))
      const rt = sp(await row(p).innerText().catch(() => ''))
      ok("1 칩 줄 '내 다른 회사 QR' + 짧은 이름 + 모집 수", rt.startsWith('내 다른 회사 QR') && rt.includes('둘째768') && rt.includes('모집 2') && rt.includes('셋째768') && rt.includes('모집 0') && !rt.includes('남의768') && !rt.includes('외 '), rt)
      const mute = await p.locator(`[data-poster-co-form="${C3}"] [data-poster-co-open]`).evaluate((e) => Number(getComputedStyle(e).opacity))
      ok('1 모집 0은 흐리게', mute < 0.8, String(mute))
      const labels = await p.locator('[data-poster-co-go]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
      ok("1 버튼 이름 '둘째768 모집 QR 보기 · 지금 모집 중 2개'", labels.includes('둘째768 모집 QR 보기 · 지금 모집 중 2개'), JSON.stringify(labels))
      const backs = await p.locator('[data-poster-co-form] input[name=back]').evaluateAll((els) => els.map((e) => e.value))
      ok('1 돌아올 곳 = /admin/jobs/poster', backs.length === 2 && backs.every((v) => v === '/admin/jobs/poster'), JSON.stringify(backs))
      const right = await p.locator('[data-poster-co] > *').evaluateAll((els) => Math.max(...els.map((e) => e.getBoundingClientRect().right)))
      ok('1 360px 칩이 화면 안 · 옆으로 넘침 없음', right <= 344 && (await noSide(p)), String(right))
      ok('1 칩 톡 0.2초 (pop)', (await p.locator('[data-poster-co-go]').first().evaluate((e) => getComputedStyle(e).animationName)).includes('pop'))
      ok('1 칩은 인쇄에 안 나옴 (no-print)', (await row(p).getAttribute('class')).includes('no-print'))
      // 맨 아래까지 내리면 칩 줄이 아래 메뉴(고정)에 가리지 않아요
      await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(200)
      const cover = await p.evaluate(() => { const z = document.querySelector('[data-poster-co]')?.getBoundingClientRect(), n = document.querySelector('[data-admin-tabbar]')?.getBoundingClientRect(); return z && n ? { z: Math.round(z.bottom), n: Math.round(n.top + 12) } : { z: !!z, n: !!n, nav: document.querySelectorAll('nav').length } })
      ok('1 맨 아래에서 칩 줄이 아래 메뉴에 안 가림', typeof cover.z === 'number' && cover.z <= cover.n, JSON.stringify(cover))
      await p.evaluate(() => scrollTo(0, 0))
      await shot(p, 'poster')
      // ── 2) 크게 띄우기: 라벨 '모집 QR' · 모집 수 · Esc · 포커스 돌아옴
      await p.locator('[data-poster-big]').click()
      await p.locator('[data-qr-big]').waitFor({ timeout: 5000 }).catch(() => {})
      const dlg = p.locator('[data-qr-big]')
      ok('2 크게 띄우기 열림 (role=dialog)', (await dlg.count()) === 1 && (await dlg.getAttribute('role')) === 'dialog')
      ok(`2 이름 '모집 QR · ${c1name} 모집 공고'`, (await dlg.getAttribute('aria-label')) === `모집 QR · ${c1name} 모집 공고`, String(await dlg.getAttribute('aria-label')))
      const dt = sp(await dlg.innerText().catch(() => ''))
      ok("2 위 라벨 '모집 QR' · '긴급 투입 QR'·'오늘 합류' 없음", dt.startsWith('모집 QR') && !dt.includes('긴급 투입') && !dt.includes('오늘 합류'), dt.slice(0, 80))
      ok('2 QR 그림 들어 있음', (await p.locator('[data-qr-big-code] svg').count()) === 1)
      const chip = await p.locator('[data-poster-big-open]').evaluate((e) => ({ v: e.getAttribute('data-poster-big-open'), t: e.textContent.replace(/\s+/g, ' ').trim() }))
      ok(`2 '지금 모집 중 ${c1open}개' (없으면 '지금은 모집 중인 공고가 없어요')`, chip.v === String(c1open) && (c1open > 0 ? chip.t === `지금 모집 중 ${c1open}개` : chip.t === '지금은 모집 중인 공고가 없어요'), JSON.stringify(chip))
      ok('2 360px 옆으로 넘침 없음', await noSide(p))
      await p.waitForTimeout(400) // 페이드(0.15s)·팝(0.25s) 끝난 뒤 찍기
      await shot(p, 'big', true)
      await p.keyboard.press('Escape')
      await p.waitForTimeout(250)
      ok('2 Esc로 닫힘', (await dlg.count()) === 0)
      ok("2 닫으면 '크게 띄우기' 버튼으로 포커스", await p.evaluate(() => document.activeElement?.hasAttribute('data-poster-big') ?? false))
      // ── 3) 둘째 칩 → 둘째768 모집 QR 화면 그대로
      await p.locator(`[data-poster-co-form="${C2}"] button`).click()
      await waitH1(p, '둘째768')
      await p.waitForTimeout(300)
      ok('3 모집 QR 화면 그대로', new URL(p.url()).pathname === '/admin/jobs/poster', p.url())
      ok('3 회사 쿠키 = 둘째768', (await coCookie(ctx)) === C2, await coCookie(ctx))
      ok("3 제목 '둘째768 모집 공고'", sp(await p.locator('[data-poster] h1').innerText().catch(() => '')) === '둘째768 모집 공고')
      ok('3 QR 주소 = 둘째768 공고 모음', (await p.locator('[data-poster-url]').getAttribute('title'))?.endsWith(`/?co=${C2}`), String(await p.locator('[data-poster-url]').getAttribute('title')))
      ok("3 안내 '둘째768 화면으로 바꿨어요'", sp(await p.textContent('body')).includes('둘째768 화면으로 바꿨어요'))
      const ids3 = await chips(p)
      ok('3 이제 칩 = 본사·셋째 (둘째 빠짐)', ids3.length === 2 && ids3.includes(C1) && ids3.includes(C3) && !ids3.includes(C2), JSON.stringify(ids3))
      await ctx.close()
    }
    // ── 4) 모집 0개 회사: 크게 띄우기 주황 안내
    {
      const { ctx, p } = await open(N, C3)
      await p.locator('[data-poster-big]').click()
      await p.locator('[data-qr-big]').waitFor({ timeout: 5000 }).catch(() => {})
      const chip = await p.locator('[data-poster-big-open]').evaluate((e) => ({ v: e.getAttribute('data-poster-big-open'), t: e.textContent.trim(), c: e.className })).catch(() => ({}))
      ok("4 셋째768(0개): '지금은 모집 중인 공고가 없어요' 주황", chip.v === '0' && chip.t === '지금은 모집 중인 공고가 없어요' && String(chip.c).includes('amber'), JSON.stringify(chip))
      await p.locator('[data-qr-big-close]').click()
      await p.waitForTimeout(250)
      ok('4 닫기 버튼으로 닫힘', (await p.locator('[data-qr-big]').count()) === 0)
      await ctx.close()
    }
    // ── 5) 남의 회사로 바꿔 보내면 거절 · 쿠키 그대로
    {
      const { ctx, p } = await open(N, C1)
      await p.locator('[data-poster-co-form] input[name=company]').first().evaluate((e, v) => { e.value = v }, C9)
      await p.locator('[data-poster-co-go]').first().click()
      await p.waitForFunction(() => document.body.textContent.includes('들어갈 수 없는 회사예요.'), null, { timeout: 20000 }).catch(() => {})
      ok("5 남의 회사 → '들어갈 수 없는 회사예요.'", sp(await p.textContent('body')).includes('들어갈 수 없는 회사예요.'))
      ok('5 회사 쿠키 그대로 (C1)', (await coCookie(ctx)) === C1, await coCookie(ctx))
      ok('5 남의768 이름 없음', !sp(await p.textContent('body')).includes('남의768'))
      await ctx.close()
    }
    // ── 6) 한 회사만 맡은 관리자: 칩 없음 · 크게 띄우기는 있음
    {
      const { ctx, p } = await open(K, C1)
      ok('6 K(C1만): 칩 줄 없음', (await row(p).count()) === 0)
      ok('6 K: 다른 회사 이름 없음', !/둘째768|셋째768|남의768/.test(sp(await p.textContent('body'))))
      ok('6 K: 크게 띄우기 있음', (await p.locator('[data-poster-big]').count()) === 1)
      ok('6 K: 360px 옆으로 넘침 없음', await noSide(p))
      await ctx.close()
    }
    // ── 7) 최고 관리자: 권한으로만 보이는 회사는 칩에 없음 · 남의 회사 쿠키로 와도 남의 칩 없음
    {
      const { ctx, p } = await open(SU, C1)
      ok('7 최고 관리자: 칩 없음', (await row(p).count()) === 0 && (await p.locator('[data-poster-co-form]').count()) === 0)
      await ctx.close()
      const o = await open(K, C9)
      ok('7 K가 남의768 쿠키로 와도: 남의 회사 화면 아님 · 칩 없음', !sp(await o.p.textContent('body')).includes('남의768') && (await row(o.p).count()) === 0)
      await o.ctx.close()
    }
    // ── 8) 움직임 줄이기: 칩 톡 없음
    {
      const { ctx, p } = await open(N, C1, { reduce: true })
      ok('8 움직임 줄이기: 칩 톡 없음', (await p.locator('[data-poster-co-go]').first().evaluate((e) => getComputedStyle(e).animationName)) === 'none')
      await ctx.close()
    }
    // ── 9) 긴급 투입 QR 화면은 예전 그대로
    {
      const { ctx, p } = await open(A, C1, { path: `/admin/jobs/${SEED_JOB}/qr` })
      const ob = p.locator('[data-qr-big-open]')
      if (await ob.count()) {
        ok("9 긴급 투입 QR 버튼 글자 그대로", sp(await ob.innerText()) === '크게 띄우기 · 여러 명에게 보여 주기' && (await ob.getAttribute('class')).includes('btn-primary') && (await ob.getAttribute('data-poster-big')) === null)
        await ob.click()
        await p.locator('[data-qr-big]').waitFor({ timeout: 5000 }).catch(() => {})
        const dt = sp(await p.locator('[data-qr-big]').innerText().catch(() => ''))
        ok("9 열면 '긴급 투입 QR' · '오늘 합류' 그대로 · '모집 중' 없음", dt.startsWith('긴급 투입 QR') && dt.includes('오늘 합류') && !dt.includes('모집 중'), dt.slice(0, 80))
        ok("9 이름 '긴급 투입 QR · …'", (await p.locator('[data-qr-big]').getAttribute('aria-label'))?.startsWith('긴급 투입 QR · '))
      } else ok('9 긴급 투입 QR 화면 (오늘 행사 아님 — 크게 띄우기 없음, 예전과 같음)', true)
      await ctx.close()
    }
    // ── 10) 다른 회사 4곳: 칩 3개 + '외 1곳' · 360px 안
    {
      for (const [k, co] of [C4, C5].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, seal_image: null, business_no: null, join_code: `ZZZZ768${k + 5}`, created_at: at })
      for (const co of [C4, C5]) await rest('company_members', 'POST', { company_id: co, user_id: N, role: 'admin', created_at: at })
      const { ctx, p } = await open(N, C1)
      const ids = await chips(p)
      const rt = sp(await row(p).innerText().catch(() => ''))
      ok("10 다른 회사 4곳: 칩 3개 + '외 1곳'", ids.length === 3 && ids[0] === C2 && rt.endsWith('외 1곳'), `${ids.length} · ${rt}`)
      const right = await p.locator('[data-poster-co] > *').evaluateAll((els) => Math.max(...els.map((e) => e.getBoundingClientRect().right)))
      ok('10 360px 칩 줄 화면 안 · 옆으로 넘침 없음', right <= 344 && (await noSide(p)), String(right))
      await shot(p, 'poster4')
      await ctx.close()
    }
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    await clean()
  }
  ok('페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
