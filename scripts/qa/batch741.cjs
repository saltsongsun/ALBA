// ✏️ 정기 개선 2027-01-01 12:35 새 파일
// 기능(여러 회사 함께 쓰기 · 실수 막기) · 공고 화면 '더보기'의 '다른 회사로 복사' 아래 '✓ ‘둘째741’에 복사함 · 1/1 · 임시 저장 · 보기 ›'
//   복사 기록(audit 'job.copy_company'·'job.import_company', 받은 회사) + 복사본이 아직 그 회사에 있을 때만 · 내가 대표·관리자인 다른 회사만 (최고 관리자 권한으로만 보이는 회사 제외)
//   이미 복사한 회사로 또 복사하면 두 번 눌러 확인 · 회사가 여러 곳이면 고르는 칸에 ' · 복사함' + 처음엔 아직 안 한 회사
//   '보기 ›'는 switchCompany 폼 — 서버가 회사·공고를 다시 확인 (가짜 회사면 회사 그대로)
// 인터랙션 · 더보기 펼치면 줄이 차례로 떠오름(.stagger 0.22초) · 점 세 개 아이콘 90도 돌기 0.2초 · Esc로 닫고 '더보기' 버튼으로 · 움직임 줄이기면 없음 · 360px 옆 넘침 없음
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
const C2 = '99999999-0000-4000-8000-000000007412', C3 = '99999999-0000-4000-8000-000000007413', C9 = '99999999-0000-4000-8000-000000007419'
const M = 'aaaaaaaa-0000-4000-8000-000000007410' // C1 관리자 · 둘째741 대표 (다른 회사 1곳)
const N = 'aaaaaaaa-0000-4000-8000-000000007411' // C1 관리자 · 둘째741·셋째741 대표 (다른 회사 2곳)
const K = 'aaaaaaaa-0000-4000-8000-000000007412' // C1만
const SU = 'aaaaaaaa-0000-4000-8000-000000007418' // 최고 관리자 (C1만 소속)
const J9 = 'cccccccc-0000-4000-8000-000000007419' // 남의741 공고
const CONFIRM1 = '이미 복사했어요 · 한 번 더 누르면 또 복사'
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j] = await rest(`jobs?id=eq.${J}`)
  const clean = async () => {
    for (const co of [C2, C3, C9]) { await rest(`jobs?company_id=eq.${co}`, 'DELETE'); await rest(`audit_logs?company_id=eq.${co}`, 'DELETE'); await rest(`company_members?company_id=eq.${co}`, 'DELETE'); await rest(`companies?id=eq.${co}`, 'DELETE') }
    await rest(`jobs?id=eq.${J9}`, 'DELETE')
    for (const u of [M, N, K, SU]) { await rest(`company_members?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
  }
  await clean()
  for (const [k, [co, nm]] of [[C2, '둘째741'], [C3, '셋째741'], [C9, '남의741']].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: nm, verified: true, seal_image: null, business_no: null, join_code: `ZZZZ741${k}`, created_at: at })
  for (const [u, n, sup] of [[M, '두회사741', false], [N, '세회사741', false], [K, '한회사741', false], [SU, '최고741', true]]) await rest('users', 'POST', { ...ua, id: u, name: n, phone: null, is_super: sup, active: true })
  for (const [co, u, role] of [[C1, M, 'admin'], [C2, M, 'owner'], [C1, N, 'admin'], [C2, N, 'owner'], [C3, N, 'owner'], [C1, K, 'admin'], [C1, SU, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: u, role, created_at: at })
  await rest('jobs', 'POST', { ...j, id: J9, company_id: C9, title: '남의741 공고', status: 'draft' })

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
  const setCo = async (ctx, co) => ctx.addCookies([{ name: 'hw_company', value: co, url: D }])
  const more = async (p) => { await p.locator('[data-more-toggle]').first().click(); await p.locator('[data-more-panel]:not([hidden])').first().waitFor({ timeout: 8000 }).catch(() => {}) }
  const rows = (p) => p.locator('[data-more-panel] [data-copied-go]')
  const copyBtn = (p) => p.locator('form[data-copy-to] button[type=submit]').first()
  const toEdit = async (p, click) => {
    await Promise.all([p.waitForURL(/\/admin\/jobs\/[0-9a-f-]{36}\/edit/, { timeout: 30000 }).catch(() => {}), click()])
    await p.waitForLoadState('networkidle').catch(() => {})
    return (new URL(p.url()).pathname.match(/\/admin\/jobs\/([0-9a-f-]{36})\/edit/) || [])[1] || ''
  }
  let copy1 = '', copy2 = ''
  try {
    // ── 1) M (다른 회사 1곳): 복사 전엔 줄 없음 · 움직임 · 복사
    {
      const { ctx, p } = await open(M, C1, `/admin/jobs/${J}`)
      await more(p)
      ok('1 복사 전: 복사함 줄 없음', (await rows(p).count()) === 0)
      ok('1 복사 버튼 = 한 번 누름 (두 번 확인 아님)', (await copyBtn(p).getAttribute('data-confirm')) === null, String(await copyBtn(p).getAttribute('data-confirm')))
      const anim = await p.locator('[data-more-list] > *').first().evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName}|${s.animationDuration}` })
      ok('1 더보기 줄이 떠오름 (rise 0.22초)', /rise/.test(anim) && anim.includes('0.22s'), anim)
      const d2 = await p.locator('[data-more-list] > *').nth(1).evaluate((e) => getComputedStyle(e).animationDelay)
      ok('1 둘째 줄은 조금 늦게 (30ms)', d2 === '0.03s', d2)
      const rot = await p.locator('[data-more-toggle] svg').evaluate((e) => `${getComputedStyle(e).transitionDuration}|${e.getAttribute('class')}`)
      ok('1 펼치면 점 아이콘 90도 (0.2초)', rot.startsWith('0.2s') && /rotate-90/.test(rot), rot)
      // Esc로 닫고 버튼으로
      await p.keyboard.press('Escape')
      await p.waitForTimeout(150)
      const st = await p.evaluate(() => ({ hid: document.querySelector('[data-more-panel]')?.hidden, exp: document.querySelector('[data-more-toggle]')?.getAttribute('aria-expanded'), foc: document.activeElement?.hasAttribute('data-more-toggle') }))
      ok('1 Esc → 닫힘 · 더보기 버튼으로 돌아감', st.hid === true && st.exp === 'false' && st.foc === true, JSON.stringify(st))
      const rot0 = await p.locator('[data-more-toggle] svg').getAttribute('class')
      ok('1 닫으면 아이콘 제자리', !/rotate-90/.test(rot0 || ''))
      await more(p)
      copy1 = await toEdit(p, () => copyBtn(p).click())
      ok('1 둘째741로 복사됨 (복사본 수정 화면 · 회사 바뀜)', !!copy1 && copy1 !== J && (await coCookie(ctx)) === C2, `${copy1} ${await coCookie(ctx)}`)
      // ── 2) 다시 원래 회사 · 원래 공고 → 복사함 줄 · 두 번 눌러 확인
      await setCo(ctx, C1)
      await p.goto(`${D}/admin/jobs/${J}`, { waitUntil: 'networkidle' })
      await more(p)
      ok('2 복사함 줄 1개 (둘째741 · 복사본 번호)', (await rows(p).count()) === 1 && (await p.locator('[data-more-panel] [data-copied-to]').first().getAttribute('data-copied-job')) === copy1)
      const line = sp(await p.locator('[data-copied-line]').first().innerText().catch(() => ''))
      const md = `${+kdate().slice(5, 7)}/${+kdate().slice(8, 10)}`
      ok("2 줄 글자 '‘둘째741’에 복사함 · 오늘 M/D'", line === `‘둘째741’에 복사함 · ${md}`, line)
      ok("2 상태 '임시 저장'", sp(await p.locator('[data-copied-status]').first().innerText()) === '임시 저장')
      ok("2 '보기 ›' + 이름표에 회사 전체 이름", sp(await rows(p).first().innerText()).endsWith('보기 ›') && (await rows(p).first().getAttribute('aria-label')) === '둘째741 회사로 바꿔서 복사한 공고 보기')
      const hid = await p.locator('[data-more-panel] [data-copied-to] input[type=hidden]').evaluateAll((els) => Object.fromEntries(els.map((e) => [e.name, e.value])))
      ok('2 폼 = 둘째741 · 복사본 고치기 화면 · 공고 목록', hid.company === C2 && hid.open === `/admin/jobs/${copy1}/edit` && hid.back === '/admin/jobs', JSON.stringify(hid))
      const h = await rows(p).first().evaluate((e) => e.getBoundingClientRect().height)
      ok('2 360px 한 줄 (48px 이하)', h <= 48, String(h))
      ok('2 360px 옆으로 넘침 없음', await noSide(p))
      if (SHOTS) {
        await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e).position; if (s === 'fixed' || s === 'sticky') { e.dataset.shotHide = '1'; e.style.visibility = 'hidden' } } })
        const list = p.locator('[data-more-list]')
        await list.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
        await p.waitForTimeout(400)
        const r = await list.evaluate((e) => { const x = e.getBoundingClientRect(); return { y: x.top - 8, h: x.height + 16 } })
        await p.screenshot({ path: `${SHOTS}/menu.png`, clip: { x: 0, y: Math.max(0, r.y), width: 360, height: Math.min(r.h, 740) } })
        await p.evaluate(() => { for (const e of document.querySelectorAll('[data-shot-hide]')) { e.style.visibility = ''; delete e.dataset.shotHide } })
      }
      ok('2 복사 버튼이 두 번 눌러 확인으로', (await copyBtn(p).getAttribute('data-confirm')) === 'idle')
      await copyBtn(p).click()
      await p.waitForTimeout(600)
      ok("2 첫 번째 누름: 멈춤 + '이미 복사했어요 · 한 번 더 누르면 또 복사'", p.url().endsWith(`/admin/jobs/${J}`) && (await copyBtn(p).getAttribute('data-confirm')) === 'armed' && sp(await copyBtn(p).innerText()) === CONFIRM1, `${p.url().slice(-50)} | ${sp(await copyBtn(p).innerText())}`)
      ok('2 첫 번째 누름 뒤 회사 그대로', (await coCookie(ctx)) === C1)
      copy2 = await toEdit(p, () => copyBtn(p).click())
      ok('2 두 번째 누름: 또 복사 (새 복사본)', !!copy2 && copy2 !== copy1 && copy2 !== J && (await coCookie(ctx)) === C2, copy2)
      await setCo(ctx, C1)
      await p.goto(`${D}/admin/jobs/${J}`, { waitUntil: 'networkidle' })
      await more(p)
      const line2 = sp(await p.locator('[data-copied-line]').first().innerText().catch(() => ''))
      ok("2 줄 '· 2개' + 최근 복사본으로", line2.endsWith(' · 2개') && (await p.locator('[data-more-panel] [data-copied-to]').first().getAttribute('data-copied-job')) === copy2, line2)
      // ── 3) '보기 ›' → 둘째741 회사 · 최근 복사본 고치기 화면
      await Promise.all([p.waitForURL((u) => u.pathname === `/admin/jobs/${copy2}/edit`, { timeout: 30000 }).catch(() => {}), rows(p).first().click()])
      await p.waitForLoadState('networkidle').catch(() => {})
      ok("3 '보기 ›' → 둘째741 · 복사본 고치기 화면", new URL(p.url()).pathname === `/admin/jobs/${copy2}/edit` && (await coCookie(ctx)) === C2, p.url().slice(-70))
      // ── 4) 가짜 회사로 바꾼 폼 → 회사 그대로 (서버 확인)
      await setCo(ctx, C1)
      await p.goto(`${D}/admin/jobs/${J}`, { waitUntil: 'networkidle' })
      await more(p)
      await p.locator('[data-more-panel] [data-copied-to]').first().evaluate((f, [co, jid]) => { f.querySelector('input[name=company]').value = co; f.querySelector('input[name=open]').value = `/admin/jobs/${jid}/edit` }, [C9, J9])
      await rows(p).first().click()
      await p.waitForTimeout(2500)
      await p.waitForLoadState('networkidle').catch(() => {})
      ok('4 가짜 회사(남의741)로 바꾼 폼 → 회사 그대로 · 남의 공고 안 열림', (await coCookie(ctx)) === C1 && !p.url().includes(J9), `${await coCookie(ctx)} ${p.url().slice(-60)}`)
      await ctx.close()
    }
    // ── 5) 가짜 기록: 셋째741 기록인데 남의741 공고 · 남의741 기록 → 보이지 않음
    await rest('audit_logs', 'POST', { actor_id: A, action: 'job.copy_company', detail: `${J} → ${J9} 가짜 → 셋째741 · 가짜`, company_id: C3, target_user_id: null, ip: null })
    await rest('audit_logs', 'POST', { actor_id: A, action: 'job.copy_company', detail: `${J} → ${J9} 가짜 → 남의741 · 가짜`, company_id: C9, target_user_id: null, ip: null })
    // ── 6) N (다른 회사 2곳): 고르는 칸 ' · 복사함' · 처음엔 셋째741 · 둘째741을 고르면 두 번 확인
    {
      const { ctx, p } = await open(N, C1, `/admin/jobs/${J}`)
      await more(p)
      const sel = p.locator('form[data-copy-to] select[name=company]')
      const opts = await sel.locator('option').evaluateAll((os) => os.map((o) => `${o.value}=${o.textContent}`))
      ok("6 고르는 칸: 둘째741 · 복사함 / 셋째741 (가짜 기록은 안 셈)", opts.includes(`${C2}=둘째741 · 복사함`) && opts.includes(`${C3}=셋째741`) && opts.length === 2, opts.join(' | '))
      ok('6 처음엔 아직 안 한 셋째741', (await sel.inputValue()) === C3)
      ok('6 셋째741이면 한 번 누름', (await copyBtn(p).getAttribute('data-confirm')) === null)
      ok('6 복사함 줄은 둘째741 하나 (셋째741·남의741 가짜 기록 없음)', (await rows(p).count()) === 1 && (await p.locator('[data-more-panel] [data-copied-to]').first().getAttribute('data-copied-to')) === C2)
      await sel.selectOption(C2)
      await p.waitForTimeout(150)
      ok('6 둘째741을 고르면 두 번 눌러 확인', (await copyBtn(p).getAttribute('data-confirm')) === 'idle')
      await copyBtn(p).click()
      await p.waitForTimeout(500)
      ok("6 첫 번째 누름: '또 복사?' · 화면 그대로", sp(await copyBtn(p).innerText()) === '또 복사?' && p.url().endsWith(`/admin/jobs/${J}`), sp(await copyBtn(p).innerText()))
      await sel.selectOption(C3)
      await p.waitForTimeout(150)
      ok('6 다시 셋째741 → 한 번 누름으로', (await copyBtn(p).getAttribute('data-confirm')) === null && sp(await copyBtn(p).innerText()) === '복사')
      ok('6 360px 옆으로 넘침 없음', await noSide(p))
      await ctx.close()
    }
    // ── 7) K (C1만) · SU (최고 관리자 · 둘째741은 권한으로만 보임): 줄·칸 없음
    for (const [who, nm] of [[K, 'C1만'], [SU, '최고 관리자']]) {
      const { ctx, p } = await open(who, C1, `/admin/jobs/${J}`)
      await more(p)
      ok(`7 ${nm}: 다른 회사 복사 칸 없음 · 복사함 줄 없음`, (await p.locator('form[data-copy-to]').count()) === 0 && (await rows(p).count()) === 0)
      await ctx.close()
    }
    // ── 8) 복사본을 지우면 줄도 사라짐 (기록은 그대로여도 공고가 없으면 안 보여 줌)
    await rest(`jobs?company_id=eq.${C2}`, 'DELETE')
    {
      const { ctx, p } = await open(M, C1, `/admin/jobs/${J}`)
      await more(p)
      ok('8 복사본이 없으면 줄 없음 · 한 번 누름으로', (await rows(p).count()) === 0 && (await copyBtn(p).getAttribute('data-confirm')) === null)
      await ctx.close()
    }
    // ── 9) 움직임 줄이기: 떠오름·돌기 없음
    {
      const { ctx, p } = await open(M, C1, `/admin/jobs/${J}`, { reduce: true })
      await more(p)
      const a = await p.locator('[data-more-list] > *').first().evaluate((e) => parseFloat(getComputedStyle(e).animationDuration))
      const t = await p.locator('[data-more-toggle] svg').evaluate((e) => parseFloat(getComputedStyle(e).transitionDuration))
      ok('9 움직임 줄이기: 떠오름 없음', a < 0.01, String(a))
      ok('9 움직임 줄이기: 아이콘 돌기 없음', t < 0.01, String(t))
      await ctx.close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 2).join(' / '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 200))
  } finally {
    await b.close()
    await clean()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
function kdate() { return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10) }
