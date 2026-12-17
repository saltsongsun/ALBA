// 묶음 583 (정기 개선 2026-12-17 10:35 KST)
// 기능 · 근무자 '내 근무'의 '예정된 근무'를 회사별로 골라 보기 (여러 회사 일을 하는 근무자)
//   - 제목 옆 '· n건 · 회사 n곳' · 예정 근무 3건 이상 + 회사 두 곳 이상일 때만 회사 칩 줄 ('전체 n' + 첫 글자 표시 + 부르는 이름 + 개수)
//   - 누르면 화면을 다시 부르지 않고 그 회사 근무만 · '다른 회사 근무 n건은 숨겨 뒀어요 · 전체 보기' · 이 창에서 기억 (다시 열어도 그대로)
//   - 다른 칸에서 #work-… 카드로 오면(처음 열 때 · 화면 안에서) 가려진 카드가 숨지 않게 전체로 풀어 줌
// 디자인 · 확정된 여러 날 근무의 '내 근무일'을 날짜 칩으로 (다음 근무일 굵은 테두리 · 토 하늘 · 일 빨강 · 날이 많으면 4일 + '외 n일')
//   - 고른 칩 0.2초 톡 · 목록 0.25초 올라옴 · 날짜 칩 0.25초 차례로 톡 · 움직임 줄이기면 없음 · 360px 옆 밀림 없음
// 자료 분리: 칩은 내 확정 근무의 회사만 (대기 지원만 있는 회사 · 다른 근무자 근무는 안 들어감) · 다른 근무자 화면엔 안 보임
// node scripts/qa/batch583.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5830000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2)
const P = id('bbbbbbbb', 1), Q = id('bbbbbbbb', 2), R = id('bbbbbbbb', 3)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const fmt = (d) => { const [, m, day] = d.split('-').map(Number); return `${m}/${day}(${'일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()]})` }
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  // 자정 1분 전후엔 '오늘'이 바뀌므로 잠깐 기다림
  for (;;) { const m = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째583', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5831', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째583 주식회사', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5832', created_at: at })
  for (const [k, [u, n]] of [[P, '오팔삼'], [Q, '오팔삼둘'], [R, '오팔삼셋']].entries())
    await rest('users', 'POST', { ...uw, id: u, name: n, phone: `0105830000${k + 1}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const coName = { [C1]: '주식회사 테스트', [C2]: '주식회사 둘째583', [C3]: '셋째583 주식회사' }
  const jobs = [], apps = []
  const job = async (n, co, title, s, e, extra = {}) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: s, end_date: e, start_time: '10:00:00', end_time: '18:00:00', lat: null, lng: null, gps_required: false, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at, ...extra })
    jobs.push(jid)
    return jid
  }
  const app = async (n, jid, u, status, days = null) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jid, company_id: full.company_id, user_id: u, status, available_dates: days, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, held_at: null, created_at: at, job: full, user: { id: u, name: 'x', phone: '0' } })
    apps.push(aid)
    return aid
  }
  // P: 가장 가까운 근무(위 '다음 근무' 큰 카드) + 예정 4건 (우리 회사 2 · 둘째 회사 2) + 셋째 회사는 대기 지원만
  const P1 = await app(1, await job(1, C1, '다음 행사583', kday(2), kday(3)), P, 'approved', [kday(3)])
  const P3 = await app(3, await job(3, C1, '긴 행사583', kday(4), kday(10)), P, 'approved', [kday(10), kday(4), kday(5), kday(6), kday(8), kday(9)])
  const P2 = await app(2, await job(2, C2, '둘째 하루 행사583', kday(5), kday(5)), P, 'approved')
  const P4 = await app(4, await job(4, C2, '둘째 사흘 행사583', kday(6), kday(9)), P, 'approved', [kday(7), kday(9)])
  const P5 = await app(5, await job(5, C1, '테스트 하루 행사583', kday(11), kday(11)), P, 'approved')
  await app(6, await job(6, C3, '셋째 대기 행사583', kday(12), kday(12)), P, 'applied')
  // Q: 한 회사 근무만 4건 → 칩 없음 (제목 옆 '· n건'만)
  for (let i = 0; i < 4; i++) await app(10 + i, await job(10 + i, C1, `큐 행사583 ${i}`, kday(2 + i), kday(2 + i)), Q, 'approved')
  // R: 다음 근무 + 예정 2건(두 회사) → 2건뿐이라 칩 없음
  await app(20, await job(20, C1, '알 행사583 a', kday(2), kday(2)), R, 'approved')
  await app(21, await job(21, C1, '알 행사583 b', kday(3), kday(3)), R, 'approved')
  await app(22, await job(22, C2, '알 행사583 c', kday(4), kday(4)), R, 'approved')

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const SEEN = `(e) => { if (!e) return ''; const c = e.cloneNode(true); c.querySelectorAll('.size-px').forEach((x) => x.remove()); return c.textContent.replace(/\\s+/g, ' ').trim() }`
  const chips = (p) =>
    p.$$eval('[data-up-co-chip]', (els, seen) => els.map((e) => ({ id: e.getAttribute('data-up-co-chip'), on: e.getAttribute('aria-pressed'), text: eval(seen)(e), full: e.textContent.replace(/\s+/g, ' ').trim(), mark: !!e.querySelector('[data-company-mark]'), anim: getComputedStyle(e).animationName })), SEEN)
  const cards = (p) => p.$$eval('[data-up-list] [data-up-co]', (els) => els.map((e) => ({ id: e.id.replace('work-', ''), co: e.getAttribute('data-up-co'), shown: e.getBoundingClientRect().height > 0 })))
  const head = (p) => p.$eval('[data-up-count]', (e) => ({ n: e.getAttribute('data-up-count'), text: e.textContent.replace(/\s+/g, ' ').trim() })).catch(() => null)
  const days = (p, appId) =>
    p.evaluate((appId) => {
      const box = document.querySelector(`#work-${appId}`)?.querySelector('[data-my-days]')
      if (!box) return null
      return {
        n: box.getAttribute('data-my-days'), left: box.getAttribute('data-my-days-left'), label: box.querySelector('span')?.textContent.replace(/\s+/g, ' ').trim(),
        chips: [...box.querySelectorAll('[data-my-day]')].map((c) => ({ d: c.getAttribute('data-my-day'), t: c.textContent.trim(), next: c.hasAttribute('data-my-day-next'), cls: c.className })),
        more: box.querySelector('[data-my-days-more]')?.textContent.trim() ?? null, h: box.getBoundingClientRect().height, sw: box.scrollWidth, cw: box.clientWidth,
      }
    }, appId)
  try {
    // ── 1. P: 제목 옆 개수 + 회사 칩 줄 ──
    const p = await mk(P)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.evaluate(() => { try { sessionStorage.removeItem('me-up-co') } catch {} })
    await p.reload({ waitUntil: 'networkidle' })
    const list = await cards(p)
    const byCo = (co) => list.filter((c) => c.co === co).length
    const hd = await head(p)
    ok("제목 옆 '· 4건 · 회사 2곳'", hd?.n === '4' && hd?.text === '· 4건 · 회사 2곳', JSON.stringify(hd))
    ok('예정 목록: P3·P2·P4·P5 (가장 가까운 P1은 위 큰 카드 · 대기 지원은 없음)', list.length === 4 && [P3, P2, P4, P5].every((x) => list.some((c) => c.id === x)) && !list.some((c) => c.id === P1), JSON.stringify(list.map((c) => c.id.slice(-3))))
    let cs = await chips(p)
    ok("칩: '전체 4' + 테스트 2 + 둘째583 2 (부르는 이름 · 첫 글자 표시 · 셋째 회사 없음)", cs.length === 3 && cs[0].id === 'all' && cs[0].text === '전체4' && cs[0].on === 'true' && cs.slice(1).every((c) => c.mark) && cs.some((c) => c.id === C1 && c.text === '테테스트2' && c.full.includes('주식회사 테스트')) && cs.some((c) => c.id === C2 && c.text === '둘둘째5832') && !cs.some((c) => c.id === C3), JSON.stringify(cs.map((c) => [c.id.slice(-3), c.text, c.on])))
    ok('처음엔 4건 모두 보임', (await cards(p)).every((c) => c.shown))
    ok('360px 옆 밀림 없음', await noSide(p))

    // ── 2. 둘째 회사 칩 누름 → 그 회사만 · 숨김 안내 · 톡/올라옴 ──
    await p.locator(`[data-up-co-chip="${C2}"]`).scrollIntoViewIfNeeded()
    await p.locator(`[data-up-co-chip="${C2}"]`).click()
    await wait(80)
    cs = await chips(p)
    const on2 = cs.find((c) => c.id === C2)
    const picked = await p.$eval('[data-up-list]', (e) => ({ p: e.getAttribute('data-up-picked'), anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration }))
    ok('고른 칩 aria-pressed · 0.2초 톡', on2?.on === 'true' && cs.find((c) => c.id === 'all')?.on === 'false' && on2?.anim !== 'none', JSON.stringify(on2))
    ok('목록 0.25초 올라옴', picked.p === C2 && picked.anim !== 'none' && picked.dur === '0.25s', JSON.stringify(picked))
    await wait(400)
    let now = await cards(p)
    ok('둘째 회사 근무(P2·P4)만 보임', now.filter((c) => c.shown).map((c) => c.id).sort().join() === [P2, P4].sort().join() && byCo(C2) === 2, JSON.stringify(now.map((c) => [c.id.slice(-3), c.shown])))
    const hid = await p.$eval('[data-up-hidden]', (e) => ({ n: e.getAttribute('data-up-hidden'), t: e.textContent.replace(/\s+/g, ' ').trim() })).catch(() => null)
    ok("'다른 회사 근무 2건은 숨겨 뒀어요 · 전체 보기'", hid?.n === '2' && hid?.t === '다른 회사 근무 2건은 숨겨 뒀어요 · 전체 보기', JSON.stringify(hid))
    ok('고른 뒤에도 360px 옆 밀림 없음', await noSide(p))
    if (SHOTS) {
      await p.locator('[data-up-cos]').evaluate((e) => e.closest('section').scrollIntoView({ block: 'start' }))
      await p.evaluate(() => scrollBy(0, -70))
      await wait(400)
      await p.screenshot({ path: `${SHOTS}/583-up-picked.png` })
    }

    // ── 3. 다시 열어도 그대로 (이 창에서 기억) ──
    await p.reload({ waitUntil: 'networkidle' })
    await wait(300)
    now = await cards(p)
    ok('다시 열어도 둘째 회사만', (await chips(p)).find((c) => c.id === C2)?.on === 'true' && now.filter((c) => c.shown).length === 2 && now.filter((c) => c.shown).every((c) => c.co === C2))

    // ── 4. 화면 안에서 우리 회사 카드로 (#work-P3) → 전체로 풀림 ──
    await p.evaluate((x) => { location.hash = `#work-${x}` }, P3)
    await wait(400)
    now = await cards(p)
    ok('숨은 카드로 가면 전체로 풀림 (P3 보임 · 전체 칩 눌림)', now.every((c) => c.shown) && (await chips(p)).find((c) => c.id === 'all')?.on === 'true', JSON.stringify(now.map((c) => [c.id.slice(-3), c.shown])))
    ok('풀리면 기억도 지움', (await p.evaluate(() => sessionStorage.getItem('me-up-co'))) === null)

    // ── 5. 기억한 회사가 있어도 #work-… 로 열면 전체 ──
    await p.locator(`[data-up-co-chip="${C2}"]`).click()
    await wait(300)
    await p.goto(`${D}/me#work-${P5}`, { waitUntil: 'networkidle' })
    await wait(400)
    now = await cards(p)
    ok('#work-(우리 회사 카드)로 열면 기억한 둘째 회사 대신 전체', now.every((c) => c.shown) && (await chips(p)).find((c) => c.id === 'all')?.on === 'true', JSON.stringify(now.map((c) => [c.id.slice(-3), c.shown])))
    // '전체 보기' 단추
    await p.locator(`[data-up-co-chip="${C1}"]`).click()
    await wait(300)
    ok('우리 회사 칩: P3·P5만', (await cards(p)).filter((c) => c.shown).map((c) => c.id).sort().join() === [P3, P5].sort().join())
    await p.locator('[data-up-hidden]').click()
    await wait(300)
    ok("'전체 보기' → 4건 모두 + 숨김 안내 사라짐", (await cards(p)).every((c) => c.shown) && (await p.locator('[data-up-hidden]').count()) === 0)

    // ── 6. 내 근무일 날짜 칩 ──
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const d3 = await days(p, P3)
    ok("긴 행사: '내 근무일 6일' + 4일 칩 + '외 2일' (날짜순)", d3?.n === '6' && d3?.label === '내 근무일 6일' && d3?.chips.length === 4 && d3?.chips.map((c) => c.d).join() === [kday(4), kday(5), kday(6), kday(8)].join() && d3?.more === '외 2일', JSON.stringify(d3))
    ok('칩 글자는 M/D(요일) · 다음 근무일(첫 칩)만 굵은 테두리', d3?.chips[0].t === fmt(kday(4)) && d3?.chips[0].next && d3?.chips.slice(1).every((c) => !c.next) && /ring-2/.test(d3?.chips[0].cls ?? ''), JSON.stringify(d3?.chips.map((c) => [c.t, c.next])))
    const tone = (d) => { const w = new Date(d + 'T00:00:00Z').getUTCDay(); return w === 6 ? 'sky' : w === 0 ? 'rose' : 'bg-bg' }
    ok('토 하늘 · 일 빨강 (다음 근무일 아닌 칩)', d3?.chips.slice(1).every((c) => c.cls.includes(tone(c.d))), JSON.stringify(d3?.chips.map((c) => [c.d, c.cls.split(' ').filter((x) => /^bg-/.test(x))])))
    ok('칩 줄이 카드 안에 (넘침 없음)', d3 && d3.sw <= d3.cw + 1, JSON.stringify([d3?.sw, d3?.cw]))
    const d4 = await days(p, P4)
    ok("사흘 행사 중 이틀: '내 근무일 2일' + 칩 2개 · '외' 없음", d4?.n === '2' && d4?.label === '내 근무일 2일' && d4?.chips.map((c) => c.d).join() === [kday(7), kday(9)].join() && d4?.more === null, JSON.stringify(d4))
    ok('하루 행사·모든 날 근무(P2·P5)는 날짜 칩 없음', (await days(p, P2)) === null && (await days(p, P5)) === null)
    const hero = await p.evaluate(() => {
      const box = [...document.querySelectorAll('[data-my-days]')].find((e) => !e.closest('[data-up-list]'))
      return box ? { n: box.getAttribute('data-my-days'), label: box.querySelector('span')?.textContent.replace(/\s+/g, ' ').trim(), chips: [...box.querySelectorAll('[data-my-day]')].map((c) => [c.getAttribute('data-my-day'), c.textContent.trim(), c.hasAttribute('data-my-day-next')]), cls: box.className } : null
    })
    ok("위 '다음 근무' 큰 카드: '내 근무일' + 칩 하나 (다음 근무일 테두리 · 조금 큰 글자)", hero?.n === '1' && hero?.label === '내 근무일' && hero?.chips.length === 1 && hero?.chips[0][0] === kday(3) && hero?.chips[0][1] === fmt(kday(3)) && hero?.chips[0][2] && /text-\[13px\]/.test(hero?.cls ?? ''), JSON.stringify(hero))
    const pop = await p.$eval(`#work-${P3} [data-my-day]`, (e) => ({ a: getComputedStyle(e).animationName, d: getComputedStyle(e).animationDuration }))
    ok('날짜 칩 0.25초 톡', pop.a !== 'none' && pop.d === '0.25s', JSON.stringify(pop))
    ok('예전 글 한 줄(내 근무일 M/D(요) · M/D(요))은 없음', !(await p.locator('body').innerText()).includes(`내 근무일 ${fmt(kday(4))} · ${fmt(kday(5))}`))
    if (SHOTS) {
      await p.locator(`#work-${P3}`).scrollIntoViewIfNeeded()
      await p.evaluate(() => scrollBy(0, 120))
      await wait(500)
      await p.screenshot({ path: `${SHOTS}/583-my-days.png` })
    }
    ok('360px 옆 밀림 없음 (날짜 칩)', await noSide(p))
    await p.context().close()

    // ── 7. 움직임 줄이기: 칩·목록·날짜 칩 움직임 없음 ──
    const pr = await mk(P, { reducedMotion: 'reduce' })
    await pr.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await pr.locator(`[data-up-co-chip="${C2}"]`).click()
    await wait(100)
    const rm = await pr.evaluate((c2) => ({
      chip: getComputedStyle(document.querySelector(`[data-up-co-chip="${c2}"]`)).animationName,
      list: getComputedStyle(document.querySelector('[data-up-list]')).animationName,
      day: getComputedStyle(document.querySelector('[data-my-day]')).animationName,
    }), C2)
    ok('움직임 줄이기: 칩·목록·날짜 칩 움직임 없음', rm.chip === 'none' && rm.list === 'none' && rm.day === 'none', JSON.stringify(rm))
    await pr.evaluate(() => sessionStorage.removeItem('me-up-co'))
    await pr.context().close()

    // ── 8. 칩이 안 나오는 경우 ──
    const q = await mk(Q)
    await q.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const hq = await head(q)
    ok("한 회사 근무만(Q): 칩 없음 · 제목 옆 '· 3건' (회사 n곳 없음)", (await q.locator('[data-up-cos]').count()) === 0 && hq?.text === '· 3건', JSON.stringify(hq))
    ok('Q 화면에 P의 근무·회사 칩 없음', !(await q.locator('body').innerText()).includes('둘째 하루 행사583') && (await q.locator(`#work-${P2}`).count()) === 0)
    await q.context().close()
    const r = await mk(R)
    await r.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const hr = await head(r)
    ok("예정 2건(두 회사)뿐(R): 칩 없음 · '· 2건 · 회사 2곳'", (await r.locator('[data-up-cos]').count()) === 0 && hr?.text === '· 2건 · 회사 2곳', JSON.stringify(hr))
    await r.context().close()

    // ── 9. 대기 지원만 있는 회사(셋째)는 P 칩에 없음 · 셋째 회사 대기 카드는 따로 (예정 목록 밖) ──
    const p2 = await mk(P)
    await p2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('셋째 회사(대기만)는 예정 목록·칩에 없음', !(await cards(p2)).some((c) => c.co === C3) && !(await chips(p2)).some((c) => c.id === C3))
    await p2.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [P, Q, R]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`signed_docs?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
