// 묶음 668 (✏️ 정기 개선 2026-12-29 11:35 KST)
// ① 출석 체크 '화면 켜두기' (관리자 · 현장 입구에서 휴대폰으로 출석 받을 때)
//   · 오늘 출석 체크 화면 안내 칸 아래 한 줄 + 오른쪽 스위치 (화면 켜 두기가 되는 휴대폰만)
//   · 누르면 켜짐(✓ 화면이 꺼지지 않아요) · 다시 누르면 꺼짐(풀어 줌) · 휴대폰이 풀어 버리면 화면으로 돌아올 때 다시 켬
//   · 이 탭에서 켜 둔 건 새로 불러와도 다시 켬 · 다른 보기로 가면 풀어 줌
//   · 안 되는 휴대폰(켜기 실패)은 '이 휴대폰에서는 화면 켜두기가 안 돼요' 3초 → 꺼진 상태
//   · 화면 켜 두기가 없는 브라우저는 줄 자체가 없음 · 오늘이 아닌 날짜는 출석 체크가 없으니 줄도 없음
//   · 글자 톡(누른 뒤만)·스위치 0.2초 · 움직임 줄이기면 바로 바뀜 · 360px 옆으로 안 밀림
// ② 문의함 '오늘 근무'로 거른 채 찾고 '지우기'/'검색 지우기'를 누르면 '오늘 근무'는 그대로 (안 읽음도 그대로)
// node scripts/qa/batch668.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const KA = '[data-keep-awake]'
const J2 = 'cccccccc-0000-4000-8000-000000000668', AP2 = '11111111-0000-4000-8000-000000006681'
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const made = { applications: [], jobs: [] }
const cleanup = async () => { for (const t of ['applications', 'jobs']) for (const x of made[t]) await rest(`${t}?id=eq.${x}`, 'DELETE').catch(() => {}) }

;(async () => {
  const b = await chromium.launch()
  const errs = []
  // wake: 'stub' = 기록하는 가짜 화면 켜 두기 · 'none' = 없는 브라우저
  const pg = async ({ wake = 'stub', reducedMotion = 'no-preference' } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    await ctx.addInitScript((mode) => {
      if (mode === 'none') {
        try { Object.defineProperty(Navigator.prototype, 'wakeLock', { configurable: true, get: () => undefined }) } catch {}
        try { Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: undefined }) } catch {}
        return
      }
      window.__wl = { req: 0, rel: 0, fail: false, last: null }
      const mk = () => {
        const ls = []
        const l = { released: false, release: async () => { if (l.released) return; l.released = true; window.__wl.rel++; ls.forEach((f) => f()) }, addEventListener: (t, f) => { if (t === 'release') ls.push(f) } }
        window.__wl.last = l
        return l
      }
      Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { window.__wl.req++; if (window.__wl.fail) throw new Error('NotAllowedError'); return mk() } } })
    }, wake)
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const check = async (p, date, job = J) => {
    await p.goto(`${D}/admin/jobs/${job}?tab=att&view=check${date ? `&date=${date}` : ''}`)
    await p.locator('[data-roll-call]').first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(300)
  }
  const st = (p) => p.locator(KA).getAttribute('data-keep-awake').catch(() => null)
  const lab = async (p) => one(await p.locator('[data-keep-awake-label]').innerText().catch(() => ''))
  const wl = (p) => p.evaluate(() => ({ req: window.__wl.req, rel: window.__wl.rel }))
  const ss = (p) => p.evaluate(() => sessionStorage.getItem('roll-keep-awake'))

  // ── 1. 오늘 출석 체크: 줄이 보이고 처음엔 꺼짐 ──
  const a = await pg()
  await check(a)
  ok('오늘 출석 체크에 화면 켜두기 줄 1개 (안내 칸 안)', (await a.locator(`[data-roll-call] ${KA}`).count()) === 1)
  ok("처음엔 꺼짐 · '출석 받는 동안 화면 켜두기' · 스위치 aria-checked=false", (await st(a)) === 'off' && (await lab(a)) === '출석 받는 동안 화면 켜두기' && (await a.locator(KA).getAttribute('aria-checked')) === 'false' && (await a.locator(KA).getAttribute('role')) === 'switch', `${await st(a)} ${await lab(a)}`)
  ok('처음엔 아무것도 요청 안 함 · 글자 톡 없음', (await wl(a)).req === 0 && (await a.locator('[data-keep-awake-label]').evaluate((e) => getComputedStyle(e).animationName)) === 'none')
  ok('360px 옆으로 안 밀림 (꺼짐)', await noSide(a))

  // ── 2. 켜기 ──
  await a.locator(KA).click()
  await a.waitForFunction(() => document.querySelector('[data-keep-awake]')?.getAttribute('data-keep-awake') === 'on', null, { timeout: 5000 }).catch(() => {})
  ok("누르면 켜짐 · '✓ 화면이 꺼지지 않아요' · aria-checked=true · 요청 1번", (await st(a)) === 'on' && (await lab(a)) === '✓ 화면이 꺼지지 않아요' && (await a.locator(KA).getAttribute('aria-checked')) === 'true' && (await wl(a)).req === 1, `${await st(a)} ${await lab(a)} ${JSON.stringify(await wl(a))}`)
  ok('켠 것을 이 탭에 기억 (roll-keep-awake=1)', (await ss(a)) === '1')
  const anim = await a.locator('[data-keep-awake-label]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
  ok('누른 뒤 글자 톡 0.25초 · 스위치 0.2초 · 손잡이 오른쪽', anim[0] === 'pop' && anim[1] === '0.25s' && (await a.locator('[data-keep-awake-knob]').evaluate((e) => [getComputedStyle(e).transitionDuration, getComputedStyle(e).translate]).then(([d, t]) => d.startsWith('0.2s') && t !== 'none' && t !== '0px')), JSON.stringify(anim))
  ok('360px 옆으로 안 밀림 (켜짐)', await noSide(a))
  if (SHOTS) await a.locator('[data-roll-call] > div').first().screenshot({ path: `${SHOTS}/1-on.png` })

  // ── 3. 휴대폰이 풀어 버림 → 화면으로 돌아오면 다시 켬 ──
  await a.evaluate(() => window.__wl.last.release())
  await a.waitForTimeout(200)
  ok("휴대폰이 풀면 '화면 켜는 중…' (켜 둘 마음은 그대로)", (await st(a)) === 'wait' && (await lab(a)) === '화면 켜는 중…', `${await st(a)} ${await lab(a)}`)
  await a.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await a.waitForFunction(() => document.querySelector('[data-keep-awake]')?.getAttribute('data-keep-awake') === 'on', null, { timeout: 5000 }).catch(() => {})
  ok('화면으로 돌아오면 다시 켬 (요청 2번째)', (await st(a)) === 'on' && (await wl(a)).req === 2, JSON.stringify(await wl(a)))

  // ── 4. 새로 불러와도 다시 켬 (이 탭 기억) ──
  await check(a)
  await a.waitForFunction(() => document.querySelector('[data-keep-awake]')?.getAttribute('data-keep-awake') === 'on', null, { timeout: 5000 }).catch(() => {})
  ok('새로 불러와도 저절로 다시 켜짐 · 글자 톡 없음', (await st(a)) === 'on' && (await wl(a)).req === 1 && (await a.locator('[data-keep-awake-label]').evaluate((e) => getComputedStyle(e).animationName)) === 'none', `${await st(a)} ${JSON.stringify(await wl(a))}`)

  // ── 5. 다른 보기로 가면 풀어 줌 ──
  await a.locator('[data-att-views] a[data-view="list"]').click()
  await a.waitForURL((u) => !/view=check/.test(u.toString()), { timeout: 10000 }).catch(() => {})
  await a.waitForTimeout(400)
  ok("'자세히'로 가면 줄 없음 · 화면 켜 두기 풀어 줌", (await a.locator(KA).count()) === 0 && (await wl(a)).rel >= 1, JSON.stringify(await wl(a)))
  await a.locator('[data-att-views] a[data-view="check"]').click()
  await a.locator(KA).waitFor({ timeout: 10000 }).catch(() => {})
  await a.waitForFunction(() => document.querySelector('[data-keep-awake]')?.getAttribute('data-keep-awake') === 'on', null, { timeout: 5000 }).catch(() => {})
  ok('출석 체크로 돌아오면 다시 켬', (await st(a)) === 'on' && (await wl(a)).req === 2, JSON.stringify(await wl(a)))

  // ── 6. 끄기 ──
  const rel0 = (await wl(a)).rel
  await a.locator(KA).click()
  await a.waitForTimeout(300)
  ok("다시 누르면 꺼짐 · 풀어 줌 · 기억 지움 · '출석 받는 동안 화면 켜두기'", (await st(a)) === 'off' && (await wl(a)).rel === rel0 + 1 && (await ss(a)) === null && (await lab(a)) === '출석 받는 동안 화면 켜두기' && (await a.locator(KA).getAttribute('aria-checked')) === 'false', `${await st(a)} ${JSON.stringify(await wl(a))}`)

  // ── 7. 안 되는 휴대폰 ──
  await a.evaluate(() => { window.__wl.fail = true })
  await a.locator(KA).click()
  await a.waitForFunction(() => document.querySelector('[data-keep-awake]')?.getAttribute('data-keep-awake') === 'fail', null, { timeout: 5000 }).catch(() => {})
  ok("켜기 실패 → '이 휴대폰에서는 화면 켜두기가 안 돼요' · aria-checked=false · 기억 안 함", (await st(a)) === 'fail' && (await lab(a)) === '이 휴대폰에서는 화면 켜두기가 안 돼요' && (await a.locator(KA).getAttribute('aria-checked')) === 'false' && (await ss(a)) === null, `${await st(a)} ${await lab(a)}`)
  ok('360px 옆으로 안 밀림 (실패 글)', await noSide(a))
  if (SHOTS) await a.locator('[data-roll-call] > div').first().screenshot({ path: `${SHOTS}/2-fail.png` })
  await a.waitForTimeout(3300)
  ok('3초 뒤 꺼진 상태 글로 돌아옴', (await st(a)) === 'off' && (await lab(a)) === '출석 받는 동안 화면 켜두기', `${await st(a)} ${await lab(a)}`)

  // ── 8. 오늘이 아닌 날짜 · 없는 브라우저 ──
  // 이틀짜리 공고(오늘·내일)를 잠깐 만들어 같은 사람을 확정 → 오늘은 줄 있음 · 내일은 출석 체크 자체가 없음
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const [ap0] = await rest(`applications?job_id=eq.${J}&status=eq.approved&limit=1`)
  await rest('jobs', 'POST', { ...j0, id: J2, title: '행사668 이틀', start_date: kday(0), end_date: kday(1), day_times: null })
  made.jobs.push(J2)
  if (ap0) { await rest('applications', 'POST', { ...ap0, id: AP2, job_id: J2 }); made.applications.push(AP2) }
  await check(a, kday(0), J2)
  ok('이틀 공고 오늘: 줄 있음 (견줘 보기)', (await a.locator(KA).count()) === 1)
  await check(a, kday(1), J2)
  ok('이틀 공고 내일: 출석 체크 없음 → 줄 없음', (await a.locator('[data-att-views] a[data-view="check"]').count()) === 0 && (await a.locator(KA).count()) === 0 && /date=/.test(a.url()))
  const n = await pg({ wake: 'none' })
  await check(n)
  ok('화면 켜 두기가 없는 브라우저: 출석 체크는 그대로 · 줄 없음', (await n.locator('[data-roll-call]').count()) === 1 && (await n.locator(KA).count()) === 0)

  // ── 9. 움직임 줄이기 ──
  const r = await pg({ reducedMotion: 'reduce' })
  await check(r)
  await r.locator(KA).click()
  await r.waitForFunction(() => document.querySelector('[data-keep-awake]')?.getAttribute('data-keep-awake') === 'on', null, { timeout: 5000 }).catch(() => {})
  const rm = await r.evaluate(() => {
    const l = getComputedStyle(document.querySelector('[data-keep-awake-label]'))
    const k = getComputedStyle(document.querySelector('[data-keep-awake-knob]'))
    return [l.animationName, parseFloat(l.animationDuration), parseFloat(k.transitionDuration)]
  })
  ok('움직임 줄이기: 켜지긴 함 · 글자 톡·스위치 움직임 없음', (await st(r)) === 'on' && (rm[0] === 'none' || rm[1] < 0.01) && rm[2] < 0.01, JSON.stringify(rm))

  // ── 10. 문의함 '지우기'가 '오늘 근무'를 지키는지 ──
  const href = (p, s) => p.locator(s).first().getAttribute('href').catch(() => null)
  await a.goto(`${D}/admin/chat?today=1&q=${encodeURIComponent('없는이름668')}`)
  await a.locator('[data-chat-search-clear]').first().waitFor({ timeout: 15000 }).catch(() => {})
  ok("오늘 근무로 거른 채 찾기: '지우기' → /admin/chat?today=1", (await href(a, '[data-chat-search-clear]')) === '/admin/chat?today=1', await href(a, '[data-chat-search-clear]'))
  ok("맞는 대화 없음: '검색 지우기' → /admin/chat?today=1", (await href(a, '[data-chat-search-clear-empty]')) === '/admin/chat?today=1', await href(a, '[data-chat-search-clear-empty]'))
  await a.locator('[data-chat-search-clear-empty]').click()
  await a.waitForURL((u) => !/q=/.test(u.toString()), { timeout: 10000 }).catch(() => {})
  ok('누르면 검색만 지워지고 오늘 근무 그대로', /today=1/.test(a.url()) && !/q=/.test(a.url()), a.url())
  await a.goto(`${D}/admin/chat?unread=1&q=${encodeURIComponent('없는이름668')}`)
  await a.locator('[data-chat-search-clear]').first().waitFor({ timeout: 15000 }).catch(() => {})
  ok("안 읽음으로 찾기: 두 링크 모두 /admin/chat?unread=1 (예전 그대로)", (await href(a, '[data-chat-search-clear]')) === '/admin/chat?unread=1' && (await href(a, '[data-chat-search-clear-empty]')) === '/admin/chat?unread=1')
  await a.goto(`${D}/admin/chat?q=${encodeURIComponent('없는이름668')}`)
  await a.locator('[data-chat-search-clear]').first().waitFor({ timeout: 15000 }).catch(() => {})
  ok('거르기 없이 찾기: 두 링크 모두 /admin/chat (예전 그대로)', (await href(a, '[data-chat-search-clear]')) === '/admin/chat' && (await href(a, '[data-chat-search-clear-empty]')) === '/admin/chat')

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  // 정리
  await cleanup()
  console.log(fails ? `== batch668: ${fails} FAIL` : '== batch668: ALL PASS')
  process.exitCode = fails ? 1 : 0
})().catch(async (e) => {
  console.error(e)
  // 실패해도 만든 줄은 지우고 끝냄
  await cleanup()
  process.exit(1)
})
