// 묶음 439 (정기 개선 2026-11-29 18:36 KST)
// 기능 · 회사로 시작하기(/start): 근무자 계정으로 열면 '먼저 로그아웃해 주세요' 안내 아래에 바로 '로그아웃'
//   · 누르면 로그아웃 → 다시 회사로 시작하기를 열면 회사 가입 칸이 보임 (머리줄 로그아웃과 같은 버튼 · 안내 글은 그대로)
//   · 외주 업체 계정으로 '기존 회사에 합류'를 열어도 같은 버튼 · 관리자 계정에는 없음 (회사 하나 더 만들기 그대로)
// 디자인 · 관리자 홈 숫자 칸(지금 근무 중 · 확정 대기 지원 · 서명 대기 서류 · 가입 근무자): 0이면 숫자·그림 흐리게 (값이 있는 칸은 그대로)
//   · 360px 옆으로 안 밀림
// node scripts/qa/batch439.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const V = 'bbbbbbbb-0000-4000-8000-000000043901'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const [uw] = await rest(`users?id=eq.${W}`)
  await rest('users', 'POST', { ...uw, id: V, name: '한빛음향439', phone: '01043900001', member_type: 'vendor', attendance: [], ratings: [], created_at: new Date().toISOString() })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const go = async (p, path) => { await p.goto(`${D}${path}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(300) }

  // ── 1. 근무자 계정: 안내 + 로그아웃 ──
  const w = await mk(W)
  await go(w, '/start')
  const box = w.locator('[data-start-logout="worker"]')
  ok('근무자 안내 글은 그대로', one(await box.locator('p').innerText().catch(() => '')) === '지금은 근무자 계정으로 로그인돼 있어요. 회사 담당자 휴대폰 번호로 따로 가입하려면 먼저 로그아웃해 주세요.')
  const btn = box.getByRole('button', { name: '로그아웃' })
  ok("안내 아래에 '로그아웃' 버튼", (await btn.count()) === 1)
  ok('360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) {
    await box.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await w.waitForTimeout(200)
    await w.screenshot({ path: `${SHOTS}/439-start-logout.png` }).catch(() => {})
  }
  await Promise.all([w.waitForURL((u) => u.pathname === '/', { timeout: 15000 }).catch(() => {}), btn.click()])
  await w.waitForTimeout(300)
  const cookies = await w.context().cookies(D)
  ok('누르면 로그아웃 → 홈으로 (로그인 쿠키 없음)', new URL(w.url()).pathname === '/' && !cookies.some((c) => c.name === 'alba_session' && c.value), w.url())
  await go(w, '/start')
  ok('다시 열면 회사 가입 칸이 보임 (로그아웃 안내 없음)', (await w.locator('[data-start-logout]').count()) === 0 && (await w.locator('form input').count()) > 0)

  // ── 2. 외주 업체 계정: 기존 회사에 합류 ──
  const v = await mk(V)
  await go(v, '/start?tab=join')
  const vb = v.locator('[data-start-logout="vendor"]')
  ok("외주 업체: 안내 글 그대로 + '로그아웃'", one(await vb.locator('p').innerText().catch(() => '')) === '외주 업체 계정으로는 관리자가 될 수 없어요. 로그아웃한 뒤 담당자 번호로 따로 가입해 주세요.' && (await vb.getByRole('button', { name: '로그아웃' }).count()) === 1)

  // ── 3. 관리자 계정: 버튼 없음 (회사 하나 더 만들기 그대로) ──
  const a = await mk(A)
  await go(a, '/start')
  ok('관리자: 로그아웃 안내 없음 · 회사 하나 더 만들기 그대로', (await a.locator('[data-start-logout]').count()) === 0 && (await a.locator('[data-start-signed]').count()) === 1)

  // ── 4. 관리자 홈 숫자 칸: 0이면 흐리게 ──
  const tiles = () =>
    a.locator('a.card-link').filter({ has: a.locator('p.truncate') }).evaluateAll((els) =>
      els
        .map((e) => [e.querySelector('p')?.textContent?.trim(), e.querySelector('p + div > p')?.textContent?.trim(), e.querySelector('p + div > p')?.className.includes('text-mute'), /\bbg-gray-100\b/.test(e.querySelector('p + div > span')?.className ?? '') && /\btext-mute\b/.test(e.querySelector('p + div > span')?.className ?? '')])
        .filter(([l]) => ['지금 근무 중', '확정 대기 지원', '서명 대기 서류', '가입 근무자'].includes(l)),
    )
  await go(a, '/admin')
  await a.waitForTimeout(1200) // 숫자 올라가는 효과가 끝난 뒤
  const t1 = await tiles()
  ok('숫자 칸 넷이 보임', t1.length === 4, JSON.stringify(t1))
  ok('값이 있는 칸은 흐리지 않음', t1.filter(([, n]) => n !== '0').every(([, , m]) => !m) && t1.some(([, n]) => n !== '0'), JSON.stringify(t1))
  // 근무 중 0 · 확정 대기 0 · 서명 대기 0으로 만들기
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { clock_out: new Date().toISOString() })
  await rest('applications?status=eq.applied', 'PATCH', { status: 'approved' })
  await rest('signed_docs?status=eq.pending', 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
  await go(a, '/admin')
  await a.waitForTimeout(1200)
  const t2 = await tiles()
  const zero = t2.filter(([, n]) => n === '0')
  ok('0인 칸은 숫자·그림 모두 흐리게', zero.length >= 2 && zero.every(([, , m, g]) => m && g), JSON.stringify(t2))
  ok("'가입 근무자'처럼 값이 있는 칸은 그대로", t2.filter(([, n]) => n !== '0').every(([, , m, g]) => !m && !g), JSON.stringify(t2))
  ok('360px 옆으로 안 밀림 (관리자 홈)', await noSide(a))
  if (SHOTS) await a.locator('a.card-link', { hasText: '지금 근무 중' }).locator('xpath=..').screenshot({ path: `${SHOTS}/439-home-stats.png` }).catch(() => {})

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch439: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
