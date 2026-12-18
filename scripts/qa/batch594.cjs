// 묶음 594 (정기 개선 2026-12-18 08:35 KST · '찾는 화면이 없어요' 안내를 보는 사람에 맞게)
// · 없는 주소 안내 카드: 관리자 → '관리자 홈 · 공고' / 전문가 → '의뢰 찾기 · 내 일' / 외주 업체 → '홈 · 견적·대금' / 근무자·비회원 → 예전 그대로 ('모집 중인 알바 · 내 근무')
// · 잘못 친 메뉴 주소면 '혹시 ‘문의’ 화면을 찾나요? 가기 →' 한 줄 (주소 글자와 보는 사람 역할만 봄 · 아래 버튼과 같은 곳이면 안 보임)
// · 관리자 화면 안의 없는 주소 (/admin/worker · /admin/team · 지워진 공고)도 같은 한 줄
// · 360px: 카드 양옆 여백 (예전: 화면 끝에 붙음) · 옆으로 안 밀림 · 404 그대로 · 움직임 줄이기면 애니메이션 없음
// · 회사 분리 점검 41: 다른 회사 관리자 → 남의 회사 공고 주소는 그 회사 이름 없이 안내만 · 한 줄은 내 회사 메뉴로만 · 최고 관리자 화면은 막힘
// node scripts/qa/batch594.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5940000 + n).toString(16).padStart(12, '0')}`
const V = id('bbbbbbbb', 1), E = id('bbbbbbbb', 2), C2 = id('99999999', 1), A2 = id('aaaaaaaa', 1), GONE = id('cccccccc', 9)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const at = new Date(Date.now() - 60 * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  // 외주 업체 V · 전문가 E · 다른 회사 C2 (관리자 A2, 최고 관리자 아님)
  await rest('users', 'POST', { ...ub, id: V, name: '업체오구사', phone: '01059400001', role: 'worker', member_type: 'vendor', created_at: at })
  await rest('users', 'POST', { ...ub, id: E, name: '전문가오구사', phone: '01059400002', role: 'worker', member_type: 'expert', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째회사오구사', verified: true, seal_image: null, join_code: 'ZZZZ5941', created_at: at })
  await rest('users', 'POST', { ...ua, id: A2, name: '둘째회사오구사관리자', phone: '01059400098', is_super: false, created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: A2, role: 'owner', created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, extra = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...extra })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, path) => {
    const r = await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    await p.locator('[data-404], [data-admin-404]').first().waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(350)
    return r ? r.status() : 0
  }
  const sug = (p) => p.locator('[data-404-suggest]')
  const sugHref = async (p) => ((await sug(p).count()) ? sug(p).getAttribute('href') : null)
  const btns = (p) => p.locator('[data-404] a[data-404-main], [data-404] a[data-404-second]').evaluateAll((els) => els.map((e) => `${e.innerText.trim()}>${e.getAttribute('href')}`))

  // ── 1. 비회원: 예전 버튼 그대로 + 360px 여백 + '혹시 ○○ 화면을 찾나요?'
  const g = await mk(null)
  let st = await open(g, '/chat')
  ok('없는 주소는 404 그대로', st === 404, String(st))
  ok('비회원 카드: 근무자용 (예전 그대로)', (await g.locator('[data-404-who="worker"]').count()) === 1)
  ok("버튼 '모집 중인 알바 · 내 근무' 그대로", (await btns(g)).join(' | ') === '모집 중인 알바>/ | 내 근무>/me', (await btns(g)).join(' | '))
  const box = await g.locator('[data-404]').boundingBox()
  ok('360px: 카드 양옆 여백 (예전: 화면 끝에 붙음)', !!box && box.x >= 12 && box.x + box.width <= 348, box ? `${Math.round(box.x)}~${Math.round(box.x + box.width)}` : '')
  ok('360px 옆으로 안 밀림', await noSide(g))
  ok("/chat → '혹시 ‘문의’ 화면을 찾나요? 가기 →' (/me/chat)", (await sugHref(g)) === '/me/chat' && one(await sug(g).innerText()) === '혹시 ‘문의’ 화면을 찾나요? 가기 →', one(await sug(g).innerText().catch(() => '')))
  const sb = await sug(g).boundingBox()
  ok('찾나요 줄 한 줄 (360px)', !!sb && sb.height <= 48, sb ? String(Math.round(sb.height)) : '')
  ok('찾나요 줄 손가락 크기 (44px 이상)', !!sb && sb.height >= 43)
  ok('찾나요 줄은 카드 안 · 버튼보다 위', (await g.locator('[data-404] [data-404-suggest] ~ div a[data-404-main]').count()) === 1)
  if (SHOTS) await g.screenshot({ path: `${SHOTS}/594-guest.png` })
  await open(g, '/mypage')
  ok("/mypage → '내 정보' (/me/profile)", (await sugHref(g)) === '/me/profile')
  await open(g, '/%EB%AC%B8%EC%9D%98')
  ok('한글 주소 /문의 → 문의', (await sugHref(g)) === '/me/chat')
  await open(g, '/Settings/')
  ok('대문자·끝 / → 내 정보', (await sugHref(g)) === '/me/profile')
  await open(g, '/work')
  ok('/work → 아래 내 근무 버튼과 같은 곳이라 한 줄 없음', (await g.locator('[data-404]').count()) === 1 && (await sug(g).count()) === 0)
  await open(g, '/nothing-here')
  ok('모르는 말이면 한 줄 없음 (안내 카드만)', (await g.locator('[data-404]').count()) === 1 && (await sug(g).count()) === 0)

  // ── 2. 근무자: 누르면 그 화면으로
  const w = await mk(W)
  await open(w, '/inbox')
  ok('근무자 /inbox → 문의', (await sugHref(w)) === '/me/chat')
  await sug(w).click()
  await w.waitForURL((u) => new URL(u).pathname === '/me/chat', { timeout: 15000 }).catch(() => {})
  ok("'가기 →' 누르면 문의 화면", new URL(w.url()).pathname === '/me/chat', w.url())
  await open(w, '/payslip')
  ok('근무자 /payslip → 지난 근무', (await sugHref(w)) === '/me/history' && one(await sug(w).innerText()).includes('‘지난 근무’'))
  await open(w, `/jobs/${GONE}`)
  ok('없는 공고 (근무자): 예전 그대로 · 한 줄 없음 (모집 중인 알바 버튼과 같음)', (await w.locator('[data-404-who="worker"]').count()) === 1 && (await sug(w).count()) === 0 && (await btns(w)).join(' | ') === '모집 중인 알바>/ | 내 근무>/me')

  // ── 3. 관리자: 근무자 쪽 없는 주소 → 관리자용 버튼
  const a = await mk(A)
  st = await open(a, '/chat')
  ok('관리자 /chat: 404 그대로', st === 404, String(st))
  ok('관리자 카드 (근무자용 버튼 없음)', (await a.locator('[data-404-who="admin"]').count()) === 1 && (await a.getByRole('link', { name: '모집 중인 알바' }).count()) === 0)
  ok("버튼 '관리자 홈 · 공고'", (await btns(a)).join(' | ') === '관리자 홈>/admin | 공고>/admin/jobs', (await btns(a)).join(' | '))
  ok("한 줄 '‘문의’ 화면' → /admin/chat", (await sugHref(a)) === '/admin/chat')
  ok('360px 옆으로 안 밀림 (관리자)', await noSide(a))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/594-admin-root.png` })
  await open(a, '/workers')
  ok('관리자 /workers → 근무자 (/admin/workers)', (await sugHref(a)) === '/admin/workers')
  await open(a, '/jobs-list')
  ok('관리자 /jobs-list → 공고 버튼과 같아 한 줄 없음', (await a.locator('[data-404]').count()) === 1 && (await sug(a).count()) === 0)
  // 관리자 화면 안의 없는 주소
  for (const [path, href, label] of [['/admin/worker', '/admin/workers', '근무자'], ['/admin/team', '/admin/settings', '회사 설정'], ['/admin/settle', '/admin/reports', '정산'], [`/admin/jobs/${GONE}`, '/admin/jobs', '공고']]) {
    await open(a, path)
    ok(`${path.replace(GONE, '(지워진 공고)')} → ‘${label}’`, (await a.locator('[data-admin-404]').count()) === 1 && (await sugHref(a)) === href && one(await sug(a).innerText()).includes(`‘${label}’`), `${await sugHref(a)}`)
  }
  ok('관리자 없는 화면 한 줄 · 360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) { await open(a, '/admin/worker'); await a.screenshot({ path: `${SHOTS}/594-admin-in.png` }) }
  await open(a, '/admin/nothing-here')
  ok('관리자 모르는 말 → 한 줄 없음 (예전 그대로)', (await a.locator('[data-admin-404]').count()) === 1 && (await sug(a).count()) === 0)
  await open(a, '/admin/home')
  ok("관리자 '/admin/home' → 관리자 홈 버튼이 있어 한 줄 없음", (await sug(a).count()) === 0)

  // ── 4. 외주 업체 · 전문가
  const v = await mk(V)
  await open(v, '/money')
  ok('업체 카드', (await v.locator('[data-404-who="vendor"]').count()) === 1)
  ok("업체 버튼 '홈 · 견적·대금'", (await btns(v)).join(' | ') === '홈>/pro | 견적·대금>/pro/money', (await btns(v)).join(' | '))
  ok('업체 /money → 견적·대금 버튼과 같아 한 줄 없음', (await sug(v).count()) === 0)
  await open(v, '/chat')
  ok('업체 /chat → 문의', (await sugHref(v)) === '/me/chat')
  if (SHOTS) await v.screenshot({ path: `${SHOTS}/594-vendor.png` })
  await open(v, '/workers')
  ok('업체에겐 관리자 메뉴 안 알려 줌 (/workers → 한 줄 없음)', (await sug(v).count()) === 0 && (await v.locator('a[href^="/admin"]').count()) === 0)
  const e = await mk(E)
  await open(e, '/invoice')
  ok('전문가 카드 · 버튼 의뢰 찾기 · 내 일', (await e.locator('[data-404-who="expert"]').count()) === 1 && (await btns(e)).join(' | ') === '의뢰 찾기>/pro | 내 일>/me', (await btns(e)).join(' | '))
  ok('전문가 /invoice → 견적·대금 (/pro/money)', (await sugHref(e)) === '/pro/money')
  await open(e, '/history')
  ok('전문가 /history → 지난 일', (await sugHref(e)) === '/me/history' && one(await sug(e).innerText()).includes('‘지난 일’'))
  await open(e, '/workers')
  ok('전문가에게도 관리자 메뉴 안 알려 줌', (await sug(e).count()) === 0)

  // ── 5. 움직임 줄이기
  const r = await mk(W, { reducedMotion: 'reduce' })
  await open(r, '/chat')
  const anim = await sug(r).evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기 → 한 줄 애니메이션 없음', anim === 'none', anim)
  const anim2 = await sug(g).count() ? '' : (await (async () => { await open(g, '/chat'); return sug(g).evaluate((el) => getComputedStyle(el).animationName) })())
  ok('보통 설정 → 짧게 튀어나옴 (0.25초)', anim2 !== 'none' && (await sug(g).evaluate((el) => getComputedStyle(el).animationDuration)) === '0.25s', anim2)

  // ── 6. 회사 분리 점검 41
  const a2 = await mk(A2)
  await open(a2, `/admin/jobs/${J}`)
  const body2 = one(await a2.locator('main').innerText().catch(() => ''))
  ok('다른 회사 관리자: 남의 회사 공고 주소 → 공고 내용 없음', !body2.includes(base.title), body2.slice(0, 80))
  ok('그 회사 이름도 안 보임', !body2.includes(c1.company_name))
  const s2 = await sugHref(a2)
  ok('한 줄이 있으면 내 회사 공고 목록으로만', s2 === null || s2 === '/admin/jobs', String(s2))
  await open(a2, '/admin/companies')
  ok('최고 관리자 아님: 회사 관리 화면 막힘 (회사 카드 없음)', (await a2.locator('[data-company-card]').count()) === 0)
  await open(a2, '/chat')
  ok('다른 회사 관리자 /chat → 관리자용 카드 · 내 문의함으로', (await a2.locator('[data-404-who="admin"]').count()) === 1 && (await sugHref(a2)) === '/admin/chat')
  const html = await a2.content()
  ok('없는 화면 HTML에 다른 회사 이름·전화 없음', !html.includes(c1.company_name) && !html.includes(ua.phone ?? '@@none'))
  // 근무자가 관리자 주소를 쳐도 관리자 안내·메뉴는 안 보임 (예전 그대로)
  await w.goto(`${D}/admin/worker`, { waitUntil: 'networkidle' })
  ok('근무자: 없는 관리자 주소 → 관리자 안내·한 줄 없음', (await w.locator('[data-admin-404]').count()) === 0 && (await w.locator('[data-404-suggest^="/admin"]').count()) === 0, w.url())

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails === 0 ? 'ALL PASSED' : `${fails} FAILED`)
  process.exit(fails === 0 ? 0 : 1)
})().catch((e) => { console.error(e); process.exit(2) })
