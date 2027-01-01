// ✏️ 정기 개선 2027-01-01 13:35 새 파일
// 기능(여러 회사 함께 쓰기 · 실수 막기) · 새 공고 화면 '내 다른 회사 공고로 시작' 목록에 '✓ 1/1 가져옴 · 임시 저장 · 보기 ›'
//   같은 기록(audit 'job.copy_company'·'job.import_company')에서 받은 회사 = 지금 회사인 것만 · 가져온 공고가 지금도 이 회사에 있을 때만
//   이미 가져온 공고는 '가져오기'를 두 번 눌러 확인 ('또 가져오기?') · 다른 회사(지금 회사가 아닌 곳)로 가져온 기록은 표시 안 함 · 가짜 기록 무시
// 인터랙션 · 한 번 누르면 그 줄에 테두리 + 흔들림(0.25초) · 공고 화면 '더보기'의 '또 복사'도 같은 방식(회사 한 곳 · 여러 곳 고른 회사 줄만)
//   움직임 줄이기면 테두리만 · 360px 한 줄 · 옆 넘침 없음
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
const C2 = '99999999-0000-4000-8000-000000007422', C3 = '99999999-0000-4000-8000-000000007423', C9 = '99999999-0000-4000-8000-000000007429'
const M = 'aaaaaaaa-0000-4000-8000-000000007420' // C1 관리자 · 둘째742 대표 (다른 회사 1곳)
const N = 'aaaaaaaa-0000-4000-8000-000000007421' // C1 관리자 · 둘째742·셋째742 대표 (다른 회사 2곳)
const Q = 'aaaaaaaa-0000-4000-8000-000000007422' // 둘째742·셋째742 대표 (C1 아님)
const JS2 = 'cccccccc-0000-4000-8000-000000007422' // 둘째742 공고 (가져올 공고)
const J9 = 'cccccccc-0000-4000-8000-000000007429' // 남의742 공고
const JX = 'cccccccc-0000-4000-8000-000000007420' // C1의 다른 공고 (가짜 기록용)
const AMBER = 'rgb(251, 191, 36)'
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j] = await rest(`jobs?id=eq.${J}`)
  const made = []
  const clean = async () => {
    for (const co of [C2, C3, C9]) { await rest(`jobs?company_id=eq.${co}`, 'DELETE'); await rest(`audit_logs?company_id=eq.${co}`, 'DELETE'); await rest(`company_members?company_id=eq.${co}`, 'DELETE'); await rest(`companies?id=eq.${co}`, 'DELETE') }
    for (const id of [JX, ...made]) await rest(`jobs?id=eq.${id}`, 'DELETE')
    for (const a of ['job.import_company', 'job.copy_company', 'job.create742']) { const rows = (await rest(`audit_logs?action=eq.${a}&company_id=eq.${C1}`)) || []; for (const r of rows) if (/742|cccccccc-0000-4000-8000-00000000742/.test(r.detail || '') || (r.detail || '').startsWith(JS2) || (r.detail || '').startsWith(J)) await rest(`audit_logs?id=eq.${r.id}`, 'DELETE') }
    for (const u of [M, N, Q]) { await rest(`company_members?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
  }
  await clean()
  for (const [k, [co, nm]] of [[C2, '둘째742'], [C3, '셋째742'], [C9, '남의742']].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: nm, verified: true, seal_image: null, business_no: null, join_code: `ZZZZ742${k}`, created_at: at })
  for (const [u, n] of [[M, '두회사742'], [N, '세회사742'], [Q, '밖회사742']]) await rest('users', 'POST', { ...ua, id: u, name: n, phone: null, is_super: false, active: true })
  for (const [co, u, role] of [[C1, M, 'admin'], [C2, M, 'owner'], [C1, N, 'admin'], [C2, N, 'owner'], [C3, N, 'owner'], [C2, Q, 'owner'], [C3, Q, 'owner']]) await rest('company_members', 'POST', { company_id: co, user_id: u, role, created_at: at })
  const d7 = kdate(7)
  await rest('jobs', 'POST', { ...j, id: JS2, company_id: C2, title: '둘째742 행사', status: 'open', start_date: d7, end_date: d7, created_at: at })
  await rest('jobs', 'POST', { ...j, id: J9, company_id: C9, title: '남의742 공고', status: 'draft', created_at: at })
  await rest('jobs', 'POST', { ...j, id: JX, company_id: C1, title: 'C1 다른742', status: 'draft', created_at: at })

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
  const setCo = async (ctx, co) => ctx.addCookies([{ name: 'hw_company', value: co, url: D }])
  const coCookie = async (ctx) => (await ctx.cookies()).filter((c) => c.name === 'hw_company').map((c) => c.value).join(',')
  const row = (p) => p.locator(`form[data-import-job="${JS2}"]`)
  const line = (p) => row(p).locator('[data-imported-line]')
  const btn = (p) => row(p).locator('button[type=submit]').first()
  const openFold = async (p) => {
    const d = p.locator('[data-import-jobs] details').first()
    if (!(await d.evaluate((e) => e.open).catch(() => true))) { await d.locator('summary').first().click(); await p.waitForTimeout(400) }
  }
  const toEdit = async (p, click) => {
    await Promise.all([p.waitForURL(/\/admin\/jobs\/[0-9a-f-]{36}\/edit/, { timeout: 30000 }).catch(() => {}), click()])
    await p.waitForLoadState('networkidle').catch(() => {})
    const id = (new URL(p.url()).pathname.match(/\/admin\/jobs\/([0-9a-f-]{36})\/edit/) || [])[1] || ''
    if (id) made.push(id)
    return id
  }
  const md = `${+kdate().slice(5, 7)}/${+kdate().slice(8, 10)}`
  let imp1 = '', imp2 = ''
  try {
    // ── 1) M @ C1: 가져오기 전 → 표시 없음 · 한 번 누름
    {
      const { ctx, p } = await open(M, C1, '/admin/jobs/new?import=1')
      await openFold(p)
      ok('1 목록에 둘째742 공고가 있음', (await row(p).count()) === 1)
      ok('1 가져오기 전: 가져옴 줄 없음', (await line(p).count()) === 0)
      ok('1 가져오기 버튼 = 한 번 누름 (두 번 확인 아님)', (await btn(p).getAttribute('data-confirm')) === null, String(await btn(p).getAttribute('data-confirm')))
      imp1 = await toEdit(p, () => btn(p).click())
      ok('1 가져오기 → 이 회사 새 공고 고치기 화면 (회사 그대로 C1)', !!imp1 && imp1 !== JS2 && (await coCookie(ctx)) === C1, `${imp1} ${await coCookie(ctx)}`)
      // ── 2) 다시 새 공고 화면 → '✓ M/D 가져옴 · 임시 저장 · 보기 ›'
      await p.goto(`${D}/admin/jobs/new?import=1`, { waitUntil: 'networkidle' })
      await openFold(p)
      ok('2 가져옴 줄 1개 (가져온 공고 번호)', (await line(p).count()) === 1 && (await line(p).getAttribute('data-imported-line')) === imp1)
      const t = sp(await line(p).innerText().catch(() => ''))
      ok(`2 줄 글자 '✓ ${md} 가져옴 · 임시 저장 보기 ›'`, t === `✓ ${md} 가져옴 · 임시 저장 보기 ›`, t)
      ok('2 누르면 가져온 공고 고치기 화면 (임시 저장)', (await line(p).getAttribute('href')) === `/admin/jobs/${imp1}/edit`, String(await line(p).getAttribute('href')))
      ok('2 title에 날짜', ((await line(p).getAttribute('title')) || '').includes(`${md}에 이 회사로 가져온 공고`))
      const an = await line(p).evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName}|${s.animationDuration}` })
      ok('2 나타날 때 pop 0.25초', /pop/.test(an) && an.includes('0.25s'), an)
      const box = await line(p).evaluate((e) => { const r = e.getBoundingClientRect(); return { h: r.height, right: r.right } })
      const bb = await btn(p).evaluate((e) => e.getBoundingClientRect().left)
      ok('2 360px 한 줄 (24px 이하) · 버튼과 안 겹침', box.h <= 24 && box.right <= bb, JSON.stringify({ ...box, bb }))
      ok('2 360px 옆으로 넘침 없음', await noSide(p))
      ok('2 버튼이 두 번 눌러 확인으로 (글자 그대로 가져오기)', (await btn(p).getAttribute('data-confirm')) === 'idle' && sp(await btn(p).innerText()) === '가져오기')
      if (SHOTS) {
        await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e).position; if (s === 'fixed' || s === 'sticky') { e.dataset.shotHide = '1'; e.style.visibility = 'hidden' } } })
        const list = p.locator('[data-import-jobs]')
        await list.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
        await p.waitForTimeout(500)
        const r = await list.evaluate((e) => { const x = e.getBoundingClientRect(); return { y: x.top - 8, h: x.height + 16 } })
        await p.screenshot({ path: `${SHOTS}/import.png`, clip: { x: 0, y: Math.max(0, r.y), width: 360, height: Math.min(r.h, 740) } })
        await p.evaluate(() => { for (const e of document.querySelectorAll('[data-shot-hide]')) { e.style.visibility = ''; delete e.dataset.shotHide } })
      }
      // ── 3) 첫 누름: 멈춤 + '또 가져오기?' + 가져옴 줄 테두리·흔들림
      await btn(p).click()
      await p.waitForTimeout(350) // 테두리는 0.2초 동안 켜짐
      const st = await line(p).evaluate((e) => { const s = getComputedStyle(e); return { sh: s.boxShadow, an: s.animationName } })
      ok("3 첫 누름: 멈춤 + '또 가져오기?'", p.url().includes('/admin/jobs/new') && (await btn(p).getAttribute('data-confirm')) === 'armed' && sp(await btn(p).innerText()) === '또 가져오기?', `${p.url().slice(-40)} | ${sp(await btn(p).innerText())}`)
      ok('3 가져옴 줄 진한 테두리 + 흔들림', st.sh.includes(AMBER) && /shake/.test(st.an), JSON.stringify(st))
      if (SHOTS) {
        await p.evaluate(() => { for (const e of document.querySelectorAll('body *')) { const s = getComputedStyle(e).position; if (s === 'fixed' || s === 'sticky') { e.dataset.shotHide = '1'; e.style.visibility = 'hidden' } } })
        await p.waitForTimeout(300)
        const r = await row(p).evaluate((e) => { const x = e.getBoundingClientRect(); return { y: x.top - 10, h: x.height + 20 } })
        await p.screenshot({ path: `${SHOTS}/armed.png`, clip: { x: 0, y: Math.max(0, r.y), width: 360, height: r.h } })
        await p.evaluate(() => { for (const e of document.querySelectorAll('[data-shot-hide]')) { e.style.visibility = ''; delete e.dataset.shotHide } })
      }
      await p.waitForTimeout(4300)
      const st2 = await line(p).evaluate((e) => { const s = getComputedStyle(e); return { sh: s.boxShadow, an: s.animationName } })
      ok('3 4초 지나면 원래대로 (테두리 없음 · 버튼 가져오기)', !st2.sh.includes(AMBER) && (await btn(p).getAttribute('data-confirm')) === 'idle', JSON.stringify(st2))
      // ── 4) 두 번 누르면 또 가져옴 → '· 2번' + 최근 것
      await btn(p).click()
      await p.waitForTimeout(150)
      imp2 = await toEdit(p, () => btn(p).click())
      ok('4 두 번째 누름: 또 가져옴 (새 공고)', !!imp2 && imp2 !== imp1 && (await coCookie(ctx)) === C1, imp2)
      await p.goto(`${D}/admin/jobs/new?import=1`, { waitUntil: 'networkidle' })
      await openFold(p)
      const t4 = sp(await line(p).innerText().catch(() => ''))
      ok("4 '· 2번' + 최근 가져온 공고로", t4 === `✓ ${md} 가져옴 · 2번 · 임시 저장 보기 ›` && (await line(p).getAttribute('data-imported-line')) === imp2, t4)
      // ── 5) 모집 중으로 바뀌면 상태 글자 + 공고 화면으로
      await rest(`jobs?id=eq.${imp2}`, 'PATCH', { status: 'open' })
      await p.goto(`${D}/admin/jobs/new?import=1`, { waitUntil: 'networkidle' })
      await openFold(p)
      ok("5 모집 중이면 '모집 중' + 공고 화면 주소", sp(await line(p).innerText()).includes('· 모집 중') && (await line(p).getAttribute('href')) === `/admin/jobs/${imp2}`, String(await line(p).getAttribute('href')))
      // ── 6) 가져온 공고를 지우면 줄에서 빠짐
      await rest(`jobs?id=eq.${imp2}`, 'DELETE')
      await p.goto(`${D}/admin/jobs/new?import=1`, { waitUntil: 'networkidle' })
      await openFold(p)
      ok('6 하나 지우면 남은 것 하나 (2번 없음)', (await line(p).getAttribute('data-imported-line')) === imp1 && !sp(await line(p).innerText()).includes('2번'))
      await rest(`jobs?id=eq.${imp1}`, 'DELETE')
      await p.goto(`${D}/admin/jobs/new?import=1`, { waitUntil: 'networkidle' })
      await openFold(p)
      ok('6 모두 지우면 줄 없음 + 한 번 누름으로', (await line(p).count()) === 0 && (await btn(p).getAttribute('data-confirm')) === null)
      // ── 7) 가짜 기록: 다른 회사 기록 · 다른 회사 공고를 가리키는 기록 · 다른 종류 기록 → 무시
      await rest('audit_logs', 'POST', { actor_id: M, action: 'job.import_company', target_user_id: null, detail: `${JS2} → ${J9} 둘째742 → 남의742 · 가짜742`, company_id: C9, created_at: new Date().toISOString() })
      await rest('audit_logs', 'POST', { actor_id: M, action: 'job.import_company', target_user_id: null, detail: `${JS2} → ${J9} 둘째742 → 본사 · 가짜742`, company_id: C1, created_at: new Date().toISOString() })
      await rest('audit_logs', 'POST', { actor_id: M, action: 'job.create742', target_user_id: null, detail: `${JS2} → ${JX} 둘째742 → 본사 · 가짜742`, company_id: C1, created_at: new Date().toISOString() })
      await p.goto(`${D}/admin/jobs/new?import=1`, { waitUntil: 'networkidle' })
      await openFold(p)
      ok('7 가짜 기록(다른 회사 · 다른 회사 공고 · 다른 종류)은 표시 안 함', (await line(p).count()) === 0)
      // 진짜 같은 기록이라도 C1 공고(JX)를 가리키면 표시 — 기록 기준 확인
      await rest('audit_logs', 'POST', { actor_id: M, action: 'job.copy_company', target_user_id: null, detail: `${JS2} → ${JX} 둘째742 → 본사 · 복사742`, company_id: C1, created_at: new Date().toISOString() })
      await p.goto(`${D}/admin/jobs/new?import=1`, { waitUntil: 'networkidle' })
      await openFold(p)
      ok("7 '다른 회사로 복사'(받은 회사 C1) 기록도 같이 셈", (await line(p).getAttribute('data-imported-line').catch(() => '')) === JX)
      await ctx.close()
    }
    // ── 8) Q @ C3 (C1 아님): 둘째742 공고가 목록에 있어도 C1이 가져온 기록은 안 보임
    {
      const { ctx, p } = await open(Q, C3, '/admin/jobs/new?import=1')
      await openFold(p)
      ok('8 다른 회사(셋째742) 화면: 목록엔 있음 · 가져옴 줄 없음', (await row(p).count()) === 1 && (await line(p).count()) === 0 && (await btn(p).getAttribute('data-confirm')) === null)
      ok('8 화면 어디에도 C1 공고 번호 없음', !(await p.content()).includes(JX))
      await ctx.close()
    }
    // ── 9) 움직임 줄이기: pop 없음 · 첫 누름 테두리만
    {
      const { ctx, p } = await open(M, C1, '/admin/jobs/new?import=1', { reduce: true })
      await openFold(p)
      const dur = await line(p).evaluate((e) => getComputedStyle(e).animationDuration)
      ok('9 움직임 줄이기: 나타날 때 움직임 없음', parseFloat(dur) < 0.01 || dur === '0s', dur)
      await btn(p).click()
      await p.waitForTimeout(120)
      const st = await line(p).evaluate((e) => { const s = getComputedStyle(e); return { sh: s.boxShadow, an: s.animationName, d: s.animationDuration } })
      ok('9 움직임 줄이기: 첫 누름 테두리만 (흔들림 없음)', st.sh.includes(AMBER) && (st.an === 'none' || parseFloat(st.d) < 0.01), JSON.stringify(st))
      await ctx.close()
    }
    // ── 10) 더보기 '또 복사' (회사 한 곳): M @ C1 공고 J → 둘째742로 복사 후 첫 누름 → 복사함 줄 안쪽 테두리 + 흔들림
    {
      const { ctx, p } = await open(M, C1, `/admin/jobs/${J}`)
      const more = async () => { await p.locator('[data-more-toggle]').first().click(); await p.locator('[data-more-panel]:not([hidden])').first().waitFor({ timeout: 8000 }).catch(() => {}) }
      await more()
      ok('10 회사 한 곳: 복사 폼에 data-copy-one', (await p.locator('form[data-copy-to][data-copy-one]').count()) === 1)
      const c = await toEdit(p, () => p.locator('form[data-copy-to] button[type=submit]').first().click())
      ok('10 둘째742로 복사됨', !!c && (await coCookie(ctx)) === C2, c)
      await setCo(ctx, C1)
      await p.goto(`${D}/admin/jobs/${J}`, { waitUntil: 'networkidle' })
      await more()
      const go = p.locator('[data-more-panel] [data-copied-go]').first()
      const s0 = await go.evaluate((e) => getComputedStyle(e).boxShadow)
      ok('10 누르기 전: 복사함 줄 테두리 없음', !s0.includes(AMBER), s0)
      await p.locator('form[data-copy-to] button[type=submit]').first().click()
      await p.waitForTimeout(350)
      const s1 = await go.evaluate((e) => { const s = getComputedStyle(e); return { sh: s.boxShadow, an: s.animationName } })
      ok('10 첫 누름: 복사함 줄 안쪽 테두리 + 흔들림', s1.sh.includes(AMBER) && s1.sh.includes('inset') && /shake/.test(s1.an), JSON.stringify(s1))
      ok('10 360px 옆으로 넘침 없음', await noSide(p))
      await ctx.close()
    }
    // ── 11) 더보기 (회사 여러 곳): N @ C1 · 고르는 칸에서 복사한 회사(둘째742)를 고를 때만 그 줄에 표시
    {
      const { ctx, p } = await open(N, C1, `/admin/jobs/${J}`)
      await p.locator('[data-more-toggle]').first().click()
      await p.locator('[data-more-panel]:not([hidden])').first().waitFor({ timeout: 8000 }).catch(() => {})
      const sel = p.locator('form[data-copy-to] select[name=company]')
      ok('11 처음엔 아직 안 한 회사(셋째742) · 줄 표시 없음', (await sel.inputValue()) === C3 && (await p.locator('form[data-copied-to][data-again-pick]').count()) === 0)
      await sel.selectOption(C2)
      await p.waitForTimeout(150)
      ok('11 둘째742 고르면 그 줄에 표시', (await p.locator(`form[data-copied-to="${C2}"][data-again-pick]`).count()) === 1)
      await p.locator('form[data-copy-to] button[type=submit]').first().click()
      await p.waitForTimeout(350)
      const s = await p.locator(`form[data-copied-to="${C2}"] [data-copied-go]`).evaluate((e) => { const x = getComputedStyle(e); return { sh: x.boxShadow, an: x.animationName } })
      ok("11 '또 복사?' 첫 누름: 그 줄 안쪽 테두리 + 흔들림", s.sh.includes(AMBER) && /shake/.test(s.an), JSON.stringify(s))
      await sel.selectOption(C3)
      await p.waitForTimeout(150)
      ok('11 다른 회사 고르면 표시 빠짐', (await p.locator('form[data-copied-to][data-again-pick]').count()) === 0)
      await ctx.close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 2).join(' / '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 200))
  } finally {
    await b.close()
    await clean()
  }
  console.log(fails ? `FAIL ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
function kdate(add = 0) { return new Date(Date.now() + 9 * 3600e3 + add * 86400e3).toISOString().slice(0, 10) }
