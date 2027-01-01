// ✏️ 정기 개선 2027-01-01 10:35 새 파일
// 기능(여러 회사 함께 쓰기) · 새 공고 화면 '○○ 공고로 올라가요' 줄 아래 '다른 회사에 올리나요? [둘째 ›]' 칩 — 그 자리에서 회사를 바꾸고 새 공고 화면 그대로
//   내가 대표·관리자인 다른 회사만 (지금 회사·최고 관리자 권한으로만 보이는 회사·남의 회사는 없음) · 서버(switchCompany)가 다시 확인 · 남의 회사로 바꿔 보내면 '들어갈 수 없는 회사예요.'
//   쓰던 내용이 있으면 첫 번째 누름은 멈추고 저장 막대가 알려 줌 · 4초 안에 다시 누르면 바뀜 · 칩 3개 + '외 n곳' · 한 회사만 맡은 관리자에겐 줄도 칩도 없음
// 디자인 · 방금 바꾼 회사 이름 한 번 톡 0.25초 + 연한 파란 바탕 · 칩 톡 0.2초 · 움직임 줄이기면 없음 · 360px 옆으로 넘침 없음 · 줄 글자는 그대로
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
const C2 = '99999999-0000-4000-8000-000000007392', C3 = '99999999-0000-4000-8000-000000007393', C4 = '99999999-0000-4000-8000-000000007394', C5b = '99999999-0000-4000-8000-000000007395', C9 = '99999999-0000-4000-8000-000000007399'
const N = 'aaaaaaaa-0000-4000-8000-000000007390' // C1 관리자 · 둘째739 관리자 · 셋째739 대표
const K = 'aaaaaaaa-0000-4000-8000-000000007391' // C1만
const SU = 'aaaaaaaa-0000-4000-8000-000000007398' // 최고 관리자 (C1만 소속 · 다른 회사는 최고 관리자 권한으로만 보임)
const coName = { [C2]: '둘째739', [C3]: '셋째739', [C4]: '넷째739', [C5b]: '다섯째739', [C9]: '남의739' }
const SWITCH_WARN = '저장하지 않았어요 · 한 번 더 고르면 회사가 바뀌어요'
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const c1name = c1.company_name
  const clean = async () => {
    for (const co of [C2, C3, C4, C5b, C9]) { await rest(`company_members?company_id=eq.${co}`, 'DELETE'); await rest(`companies?id=eq.${co}`, 'DELETE') }
    for (const u of [N, K, SU]) { await rest(`company_members?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
  }
  await clean()
  for (const [k, co] of [C2, C3, C4, C5b, C9].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, seal_image: null, business_no: null, join_code: `ZZZZ739${k}`, created_at: at })
  for (const [u, n, sup] of [[N, '세회사739', false], [K, '한회사739', false], [SU, '최고739', true]]) await rest('users', 'POST', { ...ua, id: u, name: n, phone: null, is_super: sup, active: true })
  for (const [co, u, role] of [[C1, N, 'admin'], [C2, N, 'admin'], [C3, N, 'owner'], [C1, K, 'admin'], [C1, SU, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: u, role, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const open = async (who, company, { reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    await p.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    await p.locator('form [name=title]').first().waitFor({ timeout: 20000 }).catch(() => {})
    return { ctx, p }
  }
  const coCookie = async (ctx) => (await ctx.cookies()).filter((c) => c.name === 'hw_company').map((c) => c.value).join(',')
  const chips = (p) => p.locator('[data-job-co-switch-form]').evaluateAll((els) => els.map((f) => f.getAttribute('data-job-co-switch-form')))
  const line = (p) => p.locator('[data-job-company]')
  const row = (p) => p.locator('[data-job-co-switch]')
  const waitName = (p, n) => p.waitForFunction((x) => document.querySelector('[data-job-company]')?.textContent?.includes(x), n, { timeout: 20000 }).catch(() => {})
  const shot = async (p, name) => {
    if (!SHOTS) return
    const r = await p.evaluate(() => {
      const h = document.querySelector('h1'), rw = document.querySelector('[data-job-co-switch]') || document.querySelector('[data-job-company]')
      if (!h || !rw) return null
      const a = h.getBoundingClientRect(), z = rw.getBoundingClientRect()
      return { y: a.top + scrollY - 10, h: z.bottom - a.top + 20 }
    })
    if (r) await p.screenshot({ path: `${SHOTS}/${name}.png`, clip: { x: 0, y: r.y, width: 360, height: r.h } })
  }
  try {
    // ── 1) N이 C1에서 새 공고: 줄 글자 그대로 + 아래 칩 (둘째·셋째만)
    {
      const { ctx, p } = await open(N, C1)
      ok("1 줄 글자 그대로 ('○○ 공고로 올라가요')", sp(await line(p).innerText().catch(() => '')) === `${c1name} 공고로 올라가요`, sp(await line(p).innerText().catch(() => '')))
      const ids = await chips(p)
      ok('1 칩 = 둘째·셋째 (지금 회사·남의 회사 없음)', ids.length === 2 && ids.includes(C2) && ids.includes(C3) && !ids.includes(C1) && !ids.includes(C9), JSON.stringify(ids))
      const rt = sp(await row(p).innerText().catch(() => ''))
      ok("1 칩 줄 '다른 회사에 올리나요?' + 짧은 이름", rt.startsWith('다른 회사에 올리나요?') && rt.includes('둘째739') && rt.includes('셋째739') && !rt.includes('남의739') && !rt.includes('외 '), rt)
      const labels = await p.locator('[data-job-co-switch-go]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))
      ok("1 버튼 이름 '둘째739 공고로 바꾸기 · 새 공고 화면 그대로'", labels.includes('둘째739 공고로 바꾸기 · 새 공고 화면 그대로'), JSON.stringify(labels))
      const backs = await p.locator('[data-job-co-switch-form] input[name=back]').evaluateAll((els) => els.map((e) => e.value))
      ok('1 돌아올 곳 = /admin/jobs/new', backs.length === 2 && backs.every((v) => v === '/admin/jobs/new'), JSON.stringify(backs))
      const pos = await p.evaluate(() => {
        const l = document.querySelector('[data-job-company]'), r = document.querySelector('[data-job-co-switch]'), t = document.querySelector('form [name=title]')
        return { afterLine: !!(l.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING), beforeForm: !!(r.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING), gap: r.getBoundingClientRect().top - l.getBoundingClientRect().bottom, h: r.getBoundingClientRect().height, right: Math.max(...[...r.querySelectorAll('[data-job-co-switch-go]')].map((e) => e.getBoundingClientRect().right)) }
      })
      ok('1 줄 바로 아래 · 공고 양식보다 위', pos.afterLine && pos.beforeForm && pos.gap >= 0 && pos.gap <= 10, JSON.stringify(pos))
      ok('1 360px 한 줄 · 칩이 화면 안', pos.h <= 30 && pos.right <= 344, JSON.stringify(pos))
      ok('1 360px 옆으로 넘침 없음', await noSide(p))
      ok('1 칩 톡 0.2초 (pop)', (await p.locator('[data-job-co-switch-go]').first().evaluate((e) => getComputedStyle(e).animationName)).includes('pop'))
      ok('1 방금 바꾼 표시 없음', (await line(p).getAttribute('data-just-switched')) === null)
      await shot(p, 'chips')
      // ── 2) 둘째 칩 누름 → 둘째739로 바뀌고 새 공고 화면 그대로
      await p.locator(`[data-job-co-switch-form="${C2}"] button`).click()
      await waitName(p, '둘째739')
      await p.waitForTimeout(300)
      ok('2 새 공고 화면 그대로', new URL(p.url()).pathname === '/admin/jobs/new', p.url())
      ok('2 회사 쿠키 = 둘째739', (await coCookie(ctx)) === C2, await coCookie(ctx))
      ok("2 줄 '둘째739 공고로 올라가요'", sp(await line(p).innerText().catch(() => '')) === '둘째739 공고로 올라가요')
      ok("2 안내 '둘째739 화면으로 바꿨어요'", sp(await p.textContent('body')).includes('둘째739 화면으로 바꿨어요'))
      const hl = await p.locator('[data-job-company] b').evaluate((e) => ({ cls: e.className, anim: getComputedStyle(e).animationName }))
      ok('2 방금 바꾼 회사 이름 강조 (연한 파란 바탕 + 톡)', (await line(p).getAttribute('data-just-switched')) !== null && hl.cls.includes('bg-brand-50') && hl.anim.includes('pop'), JSON.stringify(hl))
      const ids2 = await chips(p)
      ok('2 칩 = 우리 회사(C1)·셋째 (둘째는 빠짐)', ids2.length === 2 && ids2.includes(C1) && ids2.includes(C3) && !ids2.includes(C2), JSON.stringify(ids2))
      ok('2 360px 옆으로 넘침 없음', await noSide(p))
      await shot(p, 'switched')
      // ── 3) 쓰던 내용이 있으면 첫 번째 누름은 멈춤 → 4초 안에 다시 누르면 바뀜
      await p.locator('form [name=title]').first().fill('행사739 제목')
      await p.waitForFunction(() => document.documentElement.dataset.unsavedForm === '1', null, { timeout: 5000 }).catch(() => {})
      await p.locator(`[data-job-co-switch-form="${C3}"] button`).click()
      await p.waitForTimeout(900)
      ok('3 첫 누름: 그대로 (회사 둘째739)', (await coCookie(ctx)) === C2 && sp(await line(p).innerText().catch(() => '')) === '둘째739 공고로 올라가요')
      ok('3 첫 누름: 쓰던 제목 그대로', (await p.locator('form [name=title]').first().inputValue()) === '행사739 제목')
      ok(`3 저장 막대 '${SWITCH_WARN}'`, sp(await p.textContent('body')).includes(SWITCH_WARN))
      await p.locator(`[data-job-co-switch-form="${C3}"] button`).click()
      await waitName(p, '셋째739')
      await p.waitForTimeout(300)
      ok('3 4초 안에 다시 누름 → 셋째739 · 새 공고 화면', (await coCookie(ctx)) === C3 && new URL(p.url()).pathname === '/admin/jobs/new', `${await coCookie(ctx)} ${p.url()}`)
      await ctx.close()
    }
    // ── 4) 남의 회사로 바꿔 보내면 거절 · 쿠키 그대로
    {
      const { ctx, p } = await open(N, C1)
      await p.locator('[data-job-co-switch-form] input[name=company]').first().evaluate((e, v) => { e.value = v }, C9)
      await p.locator('[data-job-co-switch-go]').first().click()
      await p.waitForFunction(() => document.body.textContent.includes('들어갈 수 없는 회사예요.'), null, { timeout: 20000 }).catch(() => {})
      ok("4 남의 회사 → '들어갈 수 없는 회사예요.'", sp(await p.textContent('body')).includes('들어갈 수 없는 회사예요.'))
      ok('4 회사 쿠키 그대로 (C1)', (await coCookie(ctx)) === C1, await coCookie(ctx))
      ok('4 남의739 이름 없음', !sp(await p.textContent('body')).includes('남의739'))
      await ctx.close()
    }
    // ── 5) 한 회사만 맡은 관리자: 줄도 칩도 없음
    {
      const { ctx, p } = await open(K, C1)
      ok('5 K(C1만): 줄·칩 없음', (await line(p).count()) === 0 && (await row(p).count()) === 0)
      ok('5 K: 다른 회사 이름 없음', !/둘째739|셋째739|남의739/.test(sp(await p.textContent('body'))))
      await ctx.close()
    }
    // ── 6) 최고 관리자: 최고 관리자 권한으로만 보이는 회사는 칩에 없음
    {
      const { ctx, p } = await open(SU, C1)
      ok('6 최고 관리자: 칩 없음 (권한으로만 보이는 회사 빼고)', (await row(p).count()) === 0 && (await p.locator('[data-job-co-switch-form]').count()) === 0)
      await ctx.close()
    }
    // ── 7) 움직임 줄이기: 칩·이름 톡 없음
    {
      const { ctx, p } = await open(N, C1, { reduce: true })
      ok('7 움직임 줄이기: 칩 톡 없음', (await p.locator('[data-job-co-switch-go]').first().evaluate((e) => getComputedStyle(e).animationName)) === 'none')
      await p.locator(`[data-job-co-switch-form="${C2}"] button`).click()
      await waitName(p, '둘째739')
      await p.waitForTimeout(300)
      const hl = await p.locator('[data-job-company] b').evaluate((e) => ({ cls: e.className, anim: getComputedStyle(e).animationName }))
      ok('7 움직임 줄이기: 이름 톡 없음 · 바탕만', hl.anim === 'none' && hl.cls.includes('bg-brand-50'), JSON.stringify(hl))
      await ctx.close()
    }
    // ── 8) 다른 회사 4곳 → 칩 3개 + '외 1곳' · 360px 안
    {
      for (const co of [C4, C5b]) await rest('company_members', 'POST', { company_id: co, user_id: N, role: 'admin', created_at: at })
      const { ctx, p } = await open(N, C1)
      const rt = sp(await row(p).innerText().catch(() => ''))
      ok("8 칩 3개 + '외 1곳'", (await chips(p)).length === 3 && rt.endsWith('외 1곳'), rt)
      const right = await p.locator('[data-job-co-switch] > *').evaluateAll((els) => Math.max(...els.map((e) => e.getBoundingClientRect().right)))
      ok('8 360px 칩이 화면 안 · 옆으로 넘침 없음', right <= 344 && (await noSide(p)), String(right))
      await shot(p, 'more')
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
