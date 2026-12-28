// 묶음 660 (✏️ 정기 개선 2026-12-28 07:35 KST)
// 기능 · 여러 회사 — '회사로 시작하기'의 '지금 맡은 회사' 칩을 누르면 그 회사 관리자 화면으로 바로 감
//   · 칩 = 회사마다 작은 폼(회사 id만) → 서버 '회사 바꾸기'가 다시 확인 · 회사가 새로 생기지 않음
//   · 누르는 동안 첫 글자 둘레가 도는 표시 + 버튼 잠김 · 누를 때 0.15초 살짝 눌림 · 움직임 줄이기면 없음
//   · 분리: 소속 아닌 회사(최고 관리자가 들어갈 수 있는 회사 포함)는 칩에 없음 · 칩 값을 남의 회사로 바꿔 보내면 막힘
// 디자인·UX · 관리자 계정이면 '회사로 시작하기'(/start · /start?tab=join · /start/wait)에서 근무자 아래 탭을 숨김
//   · 다른 화면(알바 찾기 등)은 예전 그대로 탭이 보임 · 근무자 계정은 /start에서도 그대로
// node scripts/qa/batch660.cjs <default 앱> <default 가짜> <shots>
// (아래 10~40줄은 batch659와 같은 도구 줄)
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const J = 'cccccccc-0000-4000-8000-000000000003', W = 'bbbbbbbb-0000-4000-8000-000000000002', A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(0, 10)
const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (화면에 버튼이 없는 공고로 억지로 보내 보기)
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status }
    },
    { id: idOf(file, name), args },
  )

const M = 'aaaaaaaa-0000-4000-8000-000000066001' // 대표660 (관리자 · 테스트 회사 관리자 + 둘째660 대표)
const CO2 = '99999999-0000-4000-8000-000000066002' // 둘째660 (M 소속)
const CO3 = '99999999-0000-4000-8000-000000066003' // 셋째660 (M 소속 아님)

;(async () => {
  const [ua] = await rest(`users?id=eq.${A}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const at = ago(5)
  const co = (cid, name, created) => rest('companies', 'POST', { ...c1, id: cid, company_name: name, business_no: null, verified: true, active: true, seal_image: null, join_code: `Q${cid.slice(-7)}`, created_at: created })
  await co(CO2, '주식회사 둘째660', '2026-09-02T00:00:00Z')
  await co(CO3, '셋째660', '2026-09-03T00:00:00Z')
  await rest('users', 'POST', { ...ua, id: M, name: '대표660', phone: ['010', '6600', '0001'].join(''), is_super: false })
  for (const [cid, role] of [[C1, 'admin'], [CO2, 'owner']]) await rest('company_members', 'POST', { company_id: cid, user_id: M, role, created_at: at })
  const companiesBefore = (await rest('companies')).length

  const b = await chromium.launch()
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: C1, url: D }])
    return ctx
  }
  const navCount = (p) => p.locator('[data-bottom-nav]').count()
  try {
    // ── 1) M(소속 2곳)의 /start: 칩 2개가 누를 수 있는 버튼 · 아래 탭 없음 ──
    const ctx = await mk(M)
    const p = await ctx.newPage()
    await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
    ok('1 지금 맡은 회사 줄: 2곳', (await p.getAttribute('[data-start-own]', 'data-start-own')) === '2')
    const chips = p.locator('[data-start-own-chip]')
    ok('1 칩 2개', (await chips.count()) === 2)
    const tags = await chips.evaluateAll((els) => els.map((e) => `${e.tagName}:${e.getAttribute('type')}:${e.closest('form')?.getAttribute('data-own-chip-form') ?? ''}`))
    ok('1 칩은 폼 안의 보내기 버튼 (회사마다 따로)', tags.length === 2 && tags.every((t) => t.startsWith('BUTTON:submit:')) && tags.some((t) => t.endsWith(CO2)) && tags.some((t) => t.endsWith(C1)), JSON.stringify(tags))
    const texts = (await chips.allTextContents()).map(one)
    ok("1 칩 글자: 부르는 이름 + '›'", texts.some((t) => t.includes('둘째660') && t.endsWith('›')) && texts.some((t) => t.includes('테스트')), JSON.stringify(texts))
    ok('1 칩 이름표: 회사 이름 전체를 읽어 줌', (await p.getAttribute(`[data-own-chip-form="${CO2}"] button`, 'aria-label')) === '주식회사 둘째660 관리자 화면으로 가기')
    ok('1 분리: 소속 아닌 셋째660은 화면에 없음', !(await p.content()).includes('셋째660'))
    ok('1 관리자: /start 아래 탭 없음', (await navCount(p)) === 0)
    ok('1 360px 옆으로 밀림 없음', await noSide(p))
    const tr = await chips.first().evaluate((e) => { const s = getComputedStyle(e); return `${s.transitionDuration}` })
    ok('1 누를 때 살짝 눌림 0.15초', tr.split(',').every((x) => x.trim() === '0.15s'), tr)
    if (SHOTS) {
      await p.screenshot({ path: `${SHOTS}/1-start-top.png`, clip: { x: 0, y: 0, width: 360, height: 360 } })
      await p.locator('#business_no').scrollIntoViewIfNeeded()
      await p.evaluate(() => window.scrollBy(0, 120))
      await p.waitForTimeout(400)
      await p.screenshot({ path: `${SHOTS}/2-start-bottom.png` })
    }
    // 합류 칸에서도 아래 탭 없음
    await p.goto(`${D}/start?tab=join`, { waitUntil: 'networkidle' })
    ok('2 관리자: 합류 칸에서도 아래 탭 없음', (await navCount(p)) === 0)
    // 다른 화면은 예전 그대로 (알바 찾기)
    // (관리자는 홈(/)을 열면 관리자 화면으로 가므로 공고 화면으로 확인)
    await p.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
    ok('2 관리자: 공고 화면은 예전처럼 아래 탭 있음', (await navCount(p)) === 1)
    // /start에서 공고 화면으로 옮겨 가면 (한 화면 앱 이동) 탭이 다시 보임
    await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
    await p.evaluate((j) => { const a = document.createElement('a'); a.href = `/jobs/${j}`; a.id = 'zz660'; a.textContent = 'go'; document.querySelector('main').append(a) }, J)
    await p.click('#zz660')
    await p.waitForURL((u) => u.pathname.startsWith('/jobs/'), { timeout: 10000 }).catch(() => {})
    await p.waitForTimeout(800)
    ok('2 /start에서 다른 화면으로 옮기면 아래 탭 다시 보임', (await navCount(p)) === 1, p.url().replace(D, ''))

    // ── 3) 칩 누르는 동안: 도는 표시 + 버튼 잠김 → 둘째660 관리자 화면 ──
    await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
    await p.route((u) => u.pathname === '/start', async (route) => {
      if (route.request().method() === 'POST') await new Promise((r) => setTimeout(r, 1500))
      await route.continue()
    })
    const btn2 = p.locator(`[data-own-chip-form="${CO2}"] button`)
    await btn2.click()
    await p.waitForTimeout(400)
    ok('3 누르는 동안 도는 표시', (await p.locator(`[data-own-chip-form="${CO2}"] [data-own-chip-spin]`).count()) === 1)
    ok('3 누르는 동안 버튼 잠김', await btn2.isDisabled())
    ok('3 누르는 동안 표시 0.7초 돎', (await anim(p.locator('[data-own-chip-spin]').first())).startsWith('spin 0.7s'), await anim(p.locator('[data-own-chip-spin]').first()))
    await p.waitForURL((u) => u.pathname.startsWith('/admin'), { timeout: 15000 })
    const ckAll = await ctx.cookies()
    const ck = ckAll.filter((c) => c.name === 'hw_company').map((c) => c.value)
    ok('3 둘째660 관리자 화면으로 바뀜 (회사 쿠키)', ck.includes(CO2) && !ck.includes(C1), JSON.stringify(ck) + ' ' + ckAll.map((c) => c.name).join(','))
    await p.waitForTimeout(600)
    ok('3 안내: 둘째660 화면으로 바꿨어요', one(await p.textContent('body')).includes('둘째660 화면으로 바꿨어요'))
    ok('3 회사가 새로 생기지 않음', (await rest('companies')).length === companiesBefore)
    await p.unroute((u) => u.pathname === '/start')

    // ── 4) 분리: 칩 값을 소속 아닌 회사로 바꿔 보내면 막힘 ──
    await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
    await p.evaluate((cid) => { document.querySelector('[data-own-chip-form] input[name="company"]').value = cid }, CO3)
    await p.locator('[data-own-chip-form] button').first().click()
    await p.waitForURL((u) => u.pathname.startsWith('/admin'), { timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(600)
    const ck2 = (await ctx.cookies()).filter((c) => c.name === 'hw_company').map((c) => c.value)
    ok('4 남의 회사(셋째660)로는 못 바꿈', !ck2.includes(CO3), JSON.stringify(ck2))
    ok("4 안내: '들어갈 수 없는 회사예요.'", one(await p.textContent('body')).includes('들어갈 수 없는 회사예요'))
    await ctx.close()

    // ── 5) 근무자 계정: /start에서도 아래 탭 그대로 · 로그인 안 한 사람은 예전처럼 없음 ──
    const cw = await mk(W)
    const pw = await cw.newPage()
    await pw.goto(`${D}/start`, { waitUntil: 'networkidle' })
    ok('5 근무자: /start 아래 탭 그대로 있음', (await navCount(pw)) === 1)
    await cw.close()
    const cg = await mk(null)
    const pg = await cg.newPage()
    await pg.goto(`${D}/start`, { waitUntil: 'networkidle' })
    ok('5 로그인 전: 아래 탭 없음 · 칩 없음 (예전 그대로)', (await navCount(pg)) === 0 && (await pg.locator('[data-start-own-chip]').count()) === 0)
    await cg.close()

    // ── 6) 최고 관리자: 소속 회사만 칩 (들어갈 수 있는 남의 회사는 없음) · 아래 탭 없음 ──
    const ca = await mk(A)
    const pa = await ca.newPage()
    await pa.goto(`${D}/start`, { waitUntil: 'networkidle' })
    const aChips = (await pa.locator('[data-start-own-chip]').allTextContents()).map(one)
    ok('6 최고 관리자: 둘째660·셋째660 칩 없음', !aChips.some((t) => t.includes('둘째660') || t.includes('셋째660')), JSON.stringify(aChips))
    ok('6 최고 관리자: /start 아래 탭 없음', (await navCount(pa)) === 0)
    await ca.close()

    // ── 7) 움직임 줄이기: 눌림·도는 표시 없음 ──
    const cr = await mk(M, { reducedMotion: 'reduce' })
    const pr = await cr.newPage()
    await pr.goto(`${D}/start`, { waitUntil: 'networkidle' })
    const rm = await pr.locator('[data-start-own-chip]').first().evaluate((e) => { const s = getComputedStyle(e); return `${s.transitionProperty}|${s.transitionDuration}` })
    ok('7 움직임 줄이기: 칩 눌림 움직임 없음', rm.startsWith('none') || rm.split('|')[1].split(',').every((x) => parseFloat(x) <= 0.0001), rm)
    await pr.route((u) => u.pathname === '/start', async (route) => {
      if (route.request().method() === 'POST') await new Promise((r) => setTimeout(r, 1500))
      await route.continue()
    })
    await pr.locator(`[data-own-chip-form="${CO2}"] button`).click()
    await pr.waitForTimeout(400)
    const sp = await anim(pr.locator('[data-own-chip-spin]').first())
    ok('7 움직임 줄이기: 도는 표시 멈춤', sp.startsWith('none') || parseFloat(sp.split(' ')[1]) <= 0.0001, sp)
    await pr.waitForURL((u) => u.pathname.startsWith('/admin'), { timeout: 15000 }).catch(() => {})
    await cr.close()
  } catch (e) {
    fails++
    console.log('FAIL  예외', e && e.message)
  } finally {
    for (const cid of [C1, CO2]) await rest(`company_members?company_id=eq.${cid}&user_id=eq.${M}`, 'DELETE').catch(() => {})
    for (const cid of [CO2, CO3]) await rest(`companies?id=eq.${cid}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${M}`, 'DELETE').catch(() => {})
    await b.close()
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
