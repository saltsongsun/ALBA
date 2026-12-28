// 묶음 663 (✏️ 정기 개선 2026-12-28 10:35 KST)
// 기능 · 여러 회사 — 공고 목록 찾기 '내 다른 회사에서도 찾았어요' (회사를 바꿔 가며 다시 찾지 않아도)
//   · 내가 대표·관리자로 있는 다른 회사만 · 지금 회사 · 최고 관리자 권한으로만 보이는 회사는 안 나옴 · 제목·날짜·상태만
//   · 진행·예정 → 임시저장 → 지난 공고 순 3개 + '외 n개' · 줄 누르면 그 회사로 바꾸고 그 공고 열기 · 결과 줄 '· 내 다른 회사 n개 ↓'
// 디자인 · 찾는 중 탭 글자 옆 맞는 수 (0은 흐리게) · 탭을 눌러도 찾는 말 그대로 · 빈 화면 '지난 공고에서 n개 보기 ›'
//   · 0.2초 톡 · 카드 0.25초 올라옴 · 움직임 줄이기면 모두 없음 · 360px 옆으로 안 밀림 · 탭 한 줄
// node scripts/qa/batch663.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const J = 'cccccccc-0000-4000-8000-000000000003', A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const anim = (loc) => loc.evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
const id = (p, n) => `${p}-0000-4000-8000-${(0x6630000 + n).toString(16).padStart(12, '0')}`
// C2: N 대표(지금 보는 회사) · C3: N 관리자·K 대표 · C4: 소속 아님 (N은 최고 관리자라 보이기만)
const [C2, C3, C4] = [1, 2, 3].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const T = '찾기663'

;(async () => {
  const today = kday(0), tomorrow = kday(1), after = kday(2), yest = kday(-1), old = kday(-20)
  const at = new Date(Date.now() - 30 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName = { [C2]: '주식회사 둘째663', [C3]: '셋째663', [C4]: '넷째663' }
  for (const [k, co] of [C2, C3, C4].entries())
    await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, active: true, seal_image: null, business_no: null, join_code: `ZZZZ663${k}`, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '여러회사663', phone: '01000006631', is_super: true })
  await rest('users', 'POST', { ...ua, id: K, name: '한회사663', phone: '01000006632', is_super: false })
  for (const [co, uid, role] of [[C2, N, 'owner'], [C3, N, 'admin'], [C3, K, 'owner']]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const jobs = []
  const job = async (n, co, title, status, start, end, extra = {}) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, event_name: null, location_name: '광장', status, start_date: start, end_date: end, start_time: '09:00:00', end_time: '18:00:00', headcount: 3, required_docs: [], hidden_fields: [], applications: [], attendance: [], created_at: at, ...extra })
    jobs.push(jid)
    return jid
  }
  // 둘째(지금 회사): 진행 2 (하나는 장소로 맞음) · 임시 1 · 지난 1 (+ '옛날663'은 지난 공고에만)
  await job(1, C2, `${T} 둘째 진행`, 'open', today, tomorrow)
  await job(2, C2, '봄 축제663', 'open', tomorrow, tomorrow, { location_name: `${T} 체육관` })
  await job(3, C2, `${T} 둘째 임시`, 'draft', after, after)
  await job(4, C2, `${T} 둘째 지난 옛날663`, 'done', yest, yest)
  // 셋째(내 다른 회사): 진행 2 (하나는 행사명으로 맞음) · 임시 1 · 지난 1 · '셋째전용663'은 셋째에만
  const s1 = await job(11, C3, `${T} 셋째 진행 셋째전용663`, 'open', tomorrow, after)
  const s2 = await job(12, C3, '셋째 무대663', 'closed', after, after, { event_name: `${T} 축전` })
  const s3 = await job(13, C3, `${T} 셋째 임시`, 'draft', after, after)
  const s4 = await job(14, C3, `${T} 셋째 지난`, 'cancelled', old, old)
  // 넷째(소속 아님): 나오면 안 됨
  await job(21, C4, `${T} 넷째 진행 셋째전용663`, 'open', today, tomorrow)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, company, reduce = false) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const go = async (p, qs) => { await p.goto(`${D}/admin/jobs${qs}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(300) }
  const tabInfo = (p) => p.$$eval('[data-jobs-tabs] a', (as) => as.map((a) => ({ href: a.getAttribute('href'), n: a.querySelector('[data-tab-hits]')?.textContent?.trim() ?? null, muted: /text-mute/.test(a.querySelector('[data-tab-hits]')?.className ?? '') })))
  const rows = (p) => p.$$eval('[data-search-other-co-row]', (els) => els.map((el) => ({
    tab: el.getAttribute('data-search-other-co-row'),
    title: el.querySelector('[title]')?.getAttribute('title') ?? '',
    co: (el.querySelector('[data-search-other-co-sub] [title]')?.textContent ?? '').trim(),
    state: (el.querySelector('[data-search-other-co-state]')?.textContent ?? '').trim(),
    why: (el.querySelector('[data-search-other-co-why]')?.textContent ?? '').trim(),
    mark: !!el.querySelector('mark[data-hit]'),
    company: el.querySelector('input[name=company]')?.value, open: el.querySelector('input[name=open]')?.value, back: el.querySelector('input[name=back]')?.value,
  })))
  try {
    // ── 1. N이 둘째를 보며 '찾기663' (진행·예정 탭) ──
    const p = await mk(N, C2)
    await go(p, `?q=${encodeURIComponent(T)}`)
    const line = one(await p.textContent('main p:has-text("검색 결과")').catch(() => ''))
    ok("결과 줄 '검색 결과 2건 · 내 다른 회사 4개 ↓'", /검색 결과 2건/.test(line) && /내 다른 회사 4개 ↓/.test(line), line)
    const tabs = await tabInfo(p)
    ok('탭 숫자: 진행·예정 2 · 임시저장 1 · 지난 공고 1', JSON.stringify(tabs.map((t) => t.n)) === '["2","1","1"]', JSON.stringify(tabs))
    ok('탭 주소에 찾는 말이 그대로', tabs.every((t) => t.href.includes(`q=${encodeURIComponent(T)}`)), JSON.stringify(tabs.map((t) => t.href)))
    const tabsH = await p.$eval('[data-jobs-tabs]', (e) => Math.round(e.getBoundingClientRect().height))
    ok('탭은 한 줄 (360px)', tabsH <= 40, String(tabsH))
    ok('360px 옆 밀림 없음 (찾는 중)', await noSide(p))
    const r = await rows(p)
    ok('다른 회사 카드: 3줄 (진행 → 진행 → 임시 · 날짜 순)', JSON.stringify(r.map((x) => x.tab)) === '["active","active","draft"]' && r[0].title.includes('셋째 진행') && r[1].title === '셋째 무대663', JSON.stringify(r.map((x) => [x.tab, x.title])))
    const all = one(await p.textContent('[data-search-other-co]').catch(() => ''))
    ok('지금 회사(둘째) · 소속 아닌 회사(넷째) 공고는 안 나옴', !/둘째|넷째/.test(all), all)
    ok("제목 옆 '4개' · '외 1개'", one(await p.textContent('[data-search-other-co-sum]').catch(() => '')) === '4개' && one(await p.textContent('[data-search-other-co-more]').catch(() => '')).startsWith('외 1개'))
    ok("상태 칩 '모집중 · 모집마감 · 임시저장' · 회사 '셋째663'", JSON.stringify(r.map((x) => x.state)) === '["모집중","모집마감","임시저장"]' && r.every((x) => x.co === '셋째663'), JSON.stringify(r.map((x) => [x.state, x.co])))
    ok('행사명으로 맞은 줄은 맞은 곳 한 줄 (노란 표시)', r[1].why.includes(`${T} 축전`) && r[1].mark && !r[0].why, JSON.stringify(r.map((x) => x.why)))
    ok('줄은 그 회사로 바꾸고 그 공고 열기 (돌아갈 곳 공고 목록)', r[0].company === C3 && r[0].open === `/admin/jobs/${s1}` && r[0].back === '/admin/jobs' && r[2].open === `/admin/jobs/${s3}`, JSON.stringify(r[0]))
    ok('결과 줄 링크는 카드로', (await p.getAttribute('[data-search-other-co-jump]', 'href').catch(() => '')) === '#search-other-co')
    ok('칩 0.2초 톡 · 카드 0.25초 올라옴', /pop/.test(await anim(p.locator('[data-tab-hits]').first())) && /rise/.test(await anim(p.locator('[data-search-other-co]'))))
    if (SHOTS) {
      await p.locator('[data-jobs-tabs]').screenshot({ path: `${SHOTS}/663-tabs.png` }).catch(() => {})
      await p.locator('[data-search-other-co]').scrollIntoViewIfNeeded()
      await p.waitForTimeout(400)
      await p.locator('[data-search-other-co]').screenshot({ path: `${SHOTS}/663-card.png` }).catch(() => {})
    }

    // ── 2. 임시저장 탭 누르면 찾는 말 그대로 ──
    await p.click('[data-jobs-tabs] a:has-text("임시저장")')
    await p.waitForURL(/tab=draft/, { timeout: 10000 }).catch(() => {})
    await p.waitForLoadState('networkidle')
    const u2 = new URL(p.url())
    ok("임시저장 탭으로 가도 '찾기663' 그대로 · 결과 1건", u2.searchParams.get('q') === T && /검색 결과 1건/.test(one(await p.textContent('main p:has-text("검색 결과")').catch(() => ''))), p.url())
    ok('찾기 칸에도 그대로', (await p.inputValue('form[role=search] input[name=q]').catch(() => '')) === T)

    // ── 3. 지난 공고에만 있는 말: 진행·예정 탭 빈 화면 '지난 공고에서 1개 보기 ›' ──
    await go(p, `?q=${encodeURIComponent('옛날663')}`)
    const hint = await p.$$eval('[data-search-tabs-hint-go]', (as) => as.map((a) => [a.getAttribute('data-search-tabs-hint-go'), a.textContent.trim(), a.getAttribute('href')]))
    ok("빈 화면에 '지난 공고에서 1개 보기 ›' 하나만", hint.length === 1 && hint[0][0] === 'past' && hint[0][1] === '지난 공고에서 1개 보기 ›', JSON.stringify(hint))
    ok("'검색 지우기'도 그대로", await p.isVisible('[data-jobs-empty="search"] a:has-text("검색 지우기")'))
    ok('다른 회사에 없으면 다른 회사 카드 없음', !(await p.$('[data-search-other-co]')))
    if (SHOTS) await p.locator('[data-jobs-empty="search"]').screenshot({ path: `${SHOTS}/663-empty.png` }).catch(() => {})
    await p.click('[data-search-tabs-hint-go="past"]')
    await p.waitForURL(/tab=past/, { timeout: 10000 }).catch(() => {})
    await p.waitForLoadState('networkidle')
    ok('누르면 지난 공고 탭 · 그 공고가 보임', /tab=past/.test(p.url()) && (await p.isVisible(`text=${T} 둘째 지난 옛날663`).catch(() => false)), p.url())

    // ── 4. 셋째에만 있는 말: 빈 화면 아래 다른 회사 카드 → 누르면 셋째로 바꾸고 그 공고 ──
    await go(p, `?q=${encodeURIComponent('셋째전용663')}`)
    const r4 = await rows(p)
    ok('빈 화면 아래 다른 회사 카드 1줄 (넷째 공고는 없음)', r4.length === 1 && r4[0].open === `/admin/jobs/${s1}` && (await p.$('[data-jobs-empty="search"] [data-search-other-co]')) !== null, JSON.stringify(r4))
    ok('빈 화면 탭 안내 없음 (이 회사 다른 탭에도 없음)', !(await p.$('[data-search-tabs-hint]')))
    ok('결과 0건이면 결과 줄 링크 없음', !(await p.$('[data-search-other-co-jump]')))
    if (SHOTS) await p.locator('[data-jobs-empty="search"]').screenshot({ path: `${SHOTS}/663-empty-co.png` }).catch(() => {})
    await p.click('[data-search-other-co-row] button')
    await p.waitForURL(new RegExp(`/admin/jobs/${s1}`), { timeout: 15000 }).catch(() => {})
    ok('누르면 셋째로 바꾸고 그 공고가 열림', p.url().includes(`/admin/jobs/${s1}`), p.url())
    const ck = (await p.context().cookies()).find((c) => c.name === 'hw_company')?.value
    ok('보는 회사가 셋째로 바뀜', ck === C3, ck)
    // 셋째를 보면: 둘째(내 대표 회사) 공고가 다른 회사 카드에 · 셋째 공고는 안 나옴
    await go(p, `?q=${encodeURIComponent(T)}`)
    const r5 = await rows(p)
    ok('셋째에서 찾으면 다른 회사 카드엔 둘째 공고만 (셋째·넷째 없음)', r5.length > 0 && r5.every((x) => x.company === C2 && x.co.endsWith('둘째663')), JSON.stringify(r5.map((x) => [x.co, x.title])))
    await p.context().close()

    // ── 5. 한 회사만 맡은 K: 다른 회사 카드 없음 · 탭 숫자는 셋째 것만 ──
    const pk = await mk(K, C3)
    await go(pk, `?q=${encodeURIComponent(T)}`)
    ok('한 회사만 맡으면 다른 회사 카드 없음', !(await pk.$('[data-search-other-co]')) && !(await pk.$('[data-search-other-co-jump]')))
    const tk = await tabInfo(pk)
    ok('K 탭 숫자: 셋째 것만 (진행 2 · 임시 1 · 지난 1)', JSON.stringify(tk.map((t) => t.n)) === '["2","1","1"]', JSON.stringify(tk))
    // 찾지 않으면 숫자·카드 없음 · 탭 주소 예전 그대로
    await go(pk, '')
    const tk0 = await tabInfo(pk)
    ok('찾지 않으면 탭 숫자 없음 · 주소 예전 그대로', tk0.every((t) => t.n === null) && JSON.stringify(tk0.map((t) => t.href)) === '["/admin/jobs?tab=active","/admin/jobs?tab=draft","/admin/jobs?tab=past"]', JSON.stringify(tk0))
    // 0개 탭은 흐리게
    await go(pk, `?q=${encodeURIComponent('셋째 무대663')}`)
    const tz = await tabInfo(pk)
    ok('0개 탭 숫자는 흐리게', tz[0].n === '1' && !tz[0].muted && tz[1].n === '0' && tz[1].muted && tz[2].muted, JSON.stringify(tz))
    await pk.context().close()

    // ── 6. 움직임 줄이기 ──
    const pr = await mk(N, C2, true)
    await go(pr, `?q=${encodeURIComponent(T)}`)
    const red = [await anim(pr.locator('[data-tab-hits]').first()), await anim(pr.locator('[data-search-other-co]')), await anim(pr.locator('[data-search-other-co-state]').first())]
    ok('움직임 줄이기면 숫자·카드·칩 움직임 없음', red.every((x) => x === 'none'), JSON.stringify(red))
    await go(pr, `?q=${encodeURIComponent('옛날663')}`)
    ok('움직임 줄이기면 빈 화면 안내 버튼도 없음', (await anim(pr.locator('[data-search-tabs-hint-go]').first())) === 'none')
    await pr.context().close()
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [N, K]) { await rest(`company_members?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    for (const c of [C2, C3, C4]) { await rest(`audit_logs?company_id=eq.${c}`, 'DELETE'); await rest(`companies?id=eq.${c}`, 'DELETE') }
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
