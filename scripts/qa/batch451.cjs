// 묶음 451 (정기 개선 2026-11-30 23:36 KST)
// 기능 · 여러 회사 · 새 회사 시작: 운영센터 '회사별 활동' 아래 '공고를 아직 안 올린 회사 n곳'
//   · 가입하고 하루가 지났는데 공고를 한 번도 안 올린 회사만 (오래 기다린 순 · 이름 · 확인 전 · n일 전 가입 · 5곳까지 이름, 나머지는 '외 n곳')
//   · 오늘 가입한 회사 · 공고를 올린 적 있는 회사(지금은 마감됐어도)는 빠짐 · 쉬는 회사(active=false)도 빠짐 · 기존 '조용한 회사 n곳'은 그대로
// 디자인 · 줄마다 0.25초 떠오름 (40ms씩 늦게 · 움직임 줄이기면 없음) · 숫자 칸이 0이면 흐리게 (값은 그대로) · 360px
// node scripts/qa/batch451.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003', C1 = '99999999-0000-4000-8000-000000000099'
const CO = (n) => `99999999-0000-4000-8000-0000000451${String(n).padStart(2, '0')}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const daysAgo = (n) => new Date(Date.now() - n * 864e5 - 3600e3).toISOString()

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [job] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _b, ...jl } = job
  const mk = (n, name, at, extra = {}) => rest('companies', 'POST', { ...c1, id: CO(n), company_name: name, verified: true, seal_image: null, created_at: at, ...extra })
  await mk(1, '오래기다림451', daysAgo(9), { verified: false })
  await mk(2, '사흘전451', daysAgo(3))
  await mk(3, '오늘가입451', new Date(Date.now() - 3600e3).toISOString())
  await mk(4, '마감만있음451', daysAgo(20))
  await rest('jobs', 'POST', { ...jl, id: 'cccccccc-0000-4000-8000-000000045104', company_id: CO(4), title: '지난행사451', status: 'closed', start_date: '2026-10-01', end_date: '2026-10-01', created_at: daysAgo(19) })
  await mk(5, '쉬는회사451', daysAgo(10), { active: false })

  const b = await chromium.launch()
  const errs = []
  const page = async (opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const o = await page()
  await o.goto(`${D}/ops`, { waitUntil: 'networkidle' })
  await o.waitForTimeout(600)
  const box = o.locator('[data-ops-unstarted]')
  const rows = await box.locator('[data-ops-unstarted-row]').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()))

  // ── 1. 공고를 아직 안 올린 회사 ──
  ok("'공고를 아직 안 올린 회사 2곳' (회사별 활동 카드 안)", (await o.locator('[data-ops-companies] [data-ops-unstarted]').count()) === 1 && one(await box.locator('p').first().innerText()) === '공고를 아직 안 올린 회사 2곳', one(await box.locator('p').first().innerText().catch(() => '')))
  ok("오래 기다린 순: '오래기다림451 확인 전 · 9일 전 가입' → '사흘전451 · 3일 전 가입'", rows.length === 2 && rows[0] === '오래기다림451확인 전9일 전 가입' && rows[1] === '사흘전451 3일 전 가입'.replace(' 3', '3'), JSON.stringify(rows))
  const all = rows.join('|')
  ok('오늘 가입한 회사 · 공고를 올린 적 있는 회사 · 쉬는 회사 · 주식회사 테스트는 빠짐', !/오늘가입451|마감만있음451|쉬는회사451|주식회사 테스트/.test(all), all)
  const anim = await box.locator('[data-ops-unstarted-row]').evaluateAll((els) => els.map((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration, e.style.animationDelay]))
  ok('줄마다 0.25초 떠오름 · 두 번째는 40ms 늦게', anim[0]?.[0] === 'rise' && anim[0]?.[1] === '0.25s' && anim[1]?.[2] === '40ms', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림', await noSide(o))
  if (SHOTS) await o.locator('[data-ops-companies]').screenshot({ path: `${SHOTS}/451-unstarted.png` }).catch(() => {})

  // ── 2. 6곳 넘으면 5곳까지 이름 · '외 n곳' ──
  for (let n = 6; n <= 10; n++) await mk(n, `추가${n}회사451`, daysAgo(2))
  await o.reload({ waitUntil: 'networkidle' })
  const rows2 = await box.locator('[data-ops-unstarted-row]').count()
  const more = one(await box.locator('p').last().innerText().catch(() => ''))
  ok("7곳이면 이름은 5곳 · '외 2곳 · 회사 관리에서 볼 수 있어요'", rows2 === 5 && one(await box.locator('p').first().innerText()) === '공고를 아직 안 올린 회사 7곳' && more === '외 2곳 · 회사 관리에서 볼 수 있어요', `${rows2} ${more}`)

  // ── 3. 공고를 올리면 빠짐 ──
  await rest('jobs', 'POST', { ...jl, id: 'cccccccc-0000-4000-8000-000000045101', company_id: CO(1), title: '첫공고451', created_at: new Date().toISOString() })
  await o.reload({ waitUntil: 'networkidle' })
  ok('첫 공고를 올리면 그 회사는 빠짐 (6곳)', one(await box.locator('p').first().innerText()) === '공고를 아직 안 올린 회사 6곳' && !(await box.innerText()).includes('오래기다림451'))

  // ── 4. 숫자 칸 0이면 흐리게 ──
  const tiles = await o.locator('[data-ops-tile]').evaluateAll((els) => els.map((e) => { const v = e.querySelector('p:nth-of-type(2)'); return [e.querySelector('span')?.textContent.trim(), v?.textContent.trim(), v?.hasAttribute('data-ops-zero'), v?.className.includes('text-mute')] }))
  const zero = tiles.filter((t) => t[1] === '0'), nonzero = tiles.filter((t) => t[1] !== '0')
  ok('0인 숫자 칸은 흐리게 · 0이 아닌 칸은 그대로', zero.length >= 1 && zero.every((t) => t[2] && t[3]) && nonzero.length >= 1 && nonzero.every((t) => !t[2] && !t[3]), JSON.stringify(tiles))

  // ── 5. 움직임 줄이기 ──
  const rm = await page({ reducedMotion: 'reduce' })
  await rm.goto(`${D}/ops`, { waitUntil: 'networkidle' })
  const ra = await rm.locator('[data-ops-unstarted-row]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 떠오름 없음', ra === 'none', ra)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch451: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
