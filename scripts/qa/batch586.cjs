// 묶음 586 (정기 개선 2026-12-17 17:35 KST)
// 기능 · 근무자 '내 근무'의 '확정 대기' 카드에 그 회사가 지원에 보통 답하는 시간 (회사마다 다름 · 공고 화면과 같은 값)
//   - '이 회사는 보통 2시간 안에 답해요' (흐린 글씨) · 보통보다 오래(1시간 넘게) 기다리면 주황 + '늦어지는 중'
//   - 보통의 두 배가 넘고 하루가 지나면 '물어보기 ›' → 공고 문의 (ask=confirm · '확정 여부가 궁금해요')
//   - 결과가 3건이 안 되는 회사 · 곧 시작(문의 줄 따로) · 끝난 지원엔 없음
// 디자인 · 관리자 대시보드 지원자 카드: 보통 답 시간보다 오래 기다린 지원은 지원 시각이 주황 + 앞에 작은 점 (글자는 그대로 · 0.25초 톡)
// 360px 옆 밀림 없음 · 움직임 줄이기면 움직임 없음
// node scripts/qa/batch586.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5860000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2), C4 = id('99999999', 3)
const P = id('bbbbbbbb', 1), X = id('bbbbbbbb', 2), PA = id('bbbbbbbb', 3), PB = id('bbbbbbbb', 4)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const minAgo = (n) => new Date(Date.now() - n * 60e3).toISOString()
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  const at = new Date(Date.now() - 20 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName = { [C1]: '주식회사 테스트', [C2]: '주식회사 둘째586', [C3]: '셋째586', [C4]: '넷째586 주식회사' }
  for (const [k, c] of [C2, C3, C4].entries()) await rest('companies', 'POST', { ...c1, id: c, company_name: coName[c], verified: true, seal_image: null, business_no: null, join_code: `ZZZZ586${k}`, created_at: at })
  for (const [k, [u, n]] of [[P, '오팔육'], [X, '오팔육엑스'], [PA, '오팔육가'], [PB, '오팔육나']].entries())
    await rest('users', 'POST', { ...uw, id: u, name: n, phone: `0105860000${k + 1}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const jobs = [], apps = []
  const job = async (n, co, title, s, e, extra = {}) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: s, end_date: e, start_time: '10:00:00', end_time: '18:00:00', lat: null, lng: null, gps_required: false, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at, ...extra })
    jobs.push(jid)
    return jid
  }
  const app = async (n, jid, u, status, created, decided = null, days = null) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jid, company_id: full.company_id, user_id: u, status, available_dates: days, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: decided, held_at: null, created_at: created, job: full, user: { id: u, name: 'x', phone: '0' } })
    apps.push(aid)
    return aid
  }
  // 회사별 '보통 답 시간' 만들기 (다른 근무자 X의 지난 지원 결과) — 둘째: 2시간씩 3건 → 2시간 · 셋째: 30분씩 3건 → 1시간 · 넷째: 2건뿐 → 없음
  const decided = async (n, co, mins, k) => {
    const jid = await job(n, co, `지난586 ${n}`, kday(-5), kday(-5))
    const made = Date.now() - (6 + k) * 864e5
    await app(n, jid, X, k % 2 ? 'rejected' : 'approved', new Date(made).toISOString(), new Date(made + mins * 60e3).toISOString())
  }
  for (const k of [0, 1, 2]) await decided(100 + k, C2, 120, k)
  for (const k of [0, 1, 2]) await decided(110 + k, C3, 30, k)
  for (const k of [0, 1]) await decided(120 + k, C4, 120, k)
  // 우리 회사(C1)도 2시간씩 3건 → 대시보드 '보통 n시간 내 답변'이 생김
  for (const k of [0, 1, 2]) await decided(130 + k, C1, 120, k)
  // P의 확정 대기 지원 (확정 근무 없음 → 맨 위 칸)
  const WA = await app(1, await job(1, C2, '대기586 방금', kday(4), kday(4)), P, 'applied', minAgo(30))
  const WB = await app(2, await job(2, C2, '대기586 세시간', kday(5), kday(5)), P, 'applied', minAgo(180))
  const WC = await app(3, await job(3, C2, '대기586 이틀', kday(6), kday(6)), P, 'applied', minAgo(2 * 1440))
  const WD = await app(4, await job(4, C4, '대기586 넷째', kday(7), kday(7)), P, 'applied', minAgo(2 * 1440))
  const WE = await app(5, await job(5, C3, '대기586 셋째', kday(8), kday(8)), P, 'applied', minAgo(40))
  // 곧 시작(하루 안) → '곧 시작인데 아직 확정 전이에요' 줄만 (보통 답 시간 줄 없음)
  const hm = new Date(Date.now() + 9 * 3600e3 + 3 * 3600e3).toISOString().slice(11, 16)
  const soonDay = new Date(Date.now() + 9 * 3600e3 + 3 * 3600e3).toISOString().slice(0, 10)
  const WF = await app(6, await job(6, C2, '대기586 곧', soonDay, soonDay, { start_time: `${hm}:00`, end_time: hm < '20:00' ? '23:30:00' : '23:59:00' }), P, 'applied', minAgo(3 * 1440))
  // 끝난 지원 (오늘 이미 끝남) → '미확정' · 줄 없음
  const WL = await app(7, await job(7, C2, '대기586 끝남', kday(0), kday(0), { start_time: '00:00:00', end_time: '00:01:00' }), P, 'applied', minAgo(3 * 1440))
  // 관리자 대시보드: 우리 회사(C1) 오늘 공고 J에 방금 지원(PA) · 사흘 전 지원(PB)
  await app(50, J, PA, 'applied', minAgo(5))
  await app(51, J, PB, 'applied', minAgo(3 * 1440))

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.removeItem('me-wait-co') } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const rep = (p, aid) =>
    p.evaluate((aid) => {
      const card = document.getElementById(`wait-${aid}`)
      const e = card?.querySelector('[data-wait-reply]')
      if (!e) return null
      const r = e.getBoundingClientRect(), c = card.getBoundingClientRect()
      const t = e.querySelector('[data-wait-reply-text]')
      const late = e.querySelector('[data-wait-reply-late]'), ask = e.querySelector('[data-wait-reply-ask]')
      const tag = late || ask
      return {
        kind: e.getAttribute('data-wait-reply'),
        text: t?.textContent.replace(/\s+/g, ' ').trim(),
        color: getComputedStyle(t.parentElement).color,
        h: r.height,
        inside: r.left >= c.left - 0.5 && r.right <= c.right + 0.5,
        clipped: t.scrollWidth > t.clientWidth + 1,
        late: late?.textContent.trim() ?? null,
        ask: ask?.textContent.trim() ?? null,
        href: ask?.getAttribute('href') ?? null,
        anim: tag ? getComputedStyle(tag).animationName : null,
        dur: tag ? getComputedStyle(tag).animationDuration : null,
        askH: ask ? ask.getBoundingClientRect().height : null,
      }
    }, aid)
  try {
    // ── 1. 근무자 P: 회사별 보통 답 시간 ──
    const p = await mk(P)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const a = await rep(p, WA), bb = await rep(p, WB), c = await rep(p, WC), d = await rep(p, WD), e = await rep(p, WE), f = await rep(p, WF), l = await rep(p, WL)
    ok("30분 전 지원(둘째 · 보통 2시간): '이 회사는 보통 2시간 안에 답해요' · 흐린 글씨 · 표시 없음", a?.kind === 'ok' && a.text === '이 회사는 보통 2시간 안에 답해요' && !a.late && !a.ask, JSON.stringify(a))
    ok("3시간 전 지원: 주황 + '늦어지는 중' (물어보기는 아직)", bb?.kind === 'late' && bb.text === '이 회사는 보통 2시간 안에 답해요' && bb.late === '늦어지는 중' && !bb.ask, JSON.stringify(bb))
    ok('늦어지는 중: 글씨 색이 흐린 글씨와 다름 (주황)', bb && a && bb.color !== a.color, JSON.stringify([a?.color, bb?.color]))
    ok("이틀 전 지원: '물어보기 ›' → 이 공고 문의 (ask=confirm)", c?.kind === 'ask' && c.ask === '물어보기 ›' && c.href === `/me/chat?job=${id('cccccccc', 3)}&ask=confirm` && !c.late, JSON.stringify(c))
    ok("물어보기 누르는 곳 높이 32px 이상", c?.askH >= 31.5, String(c?.askH))
    ok('결과가 2건뿐인 회사(넷째): 줄 없음', d === null, JSON.stringify(d))
    ok("셋째(보통 30분 → '1시간') · 40분 전: 한 시간 안이라 늦음 아님", e?.kind === 'ok' && e.text === '이 회사는 보통 1시간 안에 답해요' && !e.late, JSON.stringify(e))
    const soonRow = await p.locator(`#wait-${WF} [data-waiting-soon]`).count()
    ok('곧 시작: 문의 줄만 · 보통 답 시간 줄 없음', soonRow === 1 && f === null, JSON.stringify([soonRow, f]))
    ok('끝난 지원: 줄 없음', l === null && (await p.locator(`#wait-${WL}`).innerText()).includes('미확정'))
    ok('줄은 한 줄 · 카드 안 · 글씨 안 잘림', [a, bb, c, e].every((x) => x && x.h <= 34 && x.inside && !x.clipped), JSON.stringify([a, bb, c, e].map((x) => x && [x.h, x.inside, x.clipped])))
    ok('표시 0.25초 톡', bb?.anim !== 'none' && bb?.dur === '0.25s' && c?.anim !== 'none' && c?.dur === '0.25s', JSON.stringify([bb?.anim, bb?.dur, c?.anim]))
    ok('360px 옆 밀림 없음', await noSide(p))
    if (SHOTS) {
      await p.locator(`#wait-${WA}`).scrollIntoViewIfNeeded()
      await p.locator(`#wait-${WA}`).evaluate((x) => x.scrollIntoView({ block: 'start' }))
      await p.evaluate(() => scrollBy(0, -70))
      await wait(500)
      await p.screenshot({ path: `${SHOTS}/586-wait-reply.png` })
    }
    // 물어보기 → 문의 화면
    await p.locator(`#wait-${WC} [data-wait-reply-ask]`).scrollIntoViewIfNeeded()
    await Promise.all([p.waitForURL(/\/me\/chat\?/, { timeout: 15000 }), p.locator(`#wait-${WC} [data-wait-reply-ask]`).click()])
    await p.waitForLoadState('networkidle')
    const u = new URL(p.url())
    ok('물어보기 → 문의 화면 (이 공고 · 확정 여부 질문)', u.pathname === '/me/chat' && u.searchParams.get('job') === id('cccccccc', 3) && u.searchParams.get('ask') === 'confirm', p.url())
    await p.context().close()

    // ── 2. 움직임 줄이기 ──
    const pr = await mk(P, { reducedMotion: 'reduce' })
    await pr.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const rb = await rep(pr, WB), rc = await rep(pr, WC)
    ok('움직임 줄이기: 늦어지는 중·물어보기 움직임 없음', rb?.anim === 'none' && rc?.anim === 'none', JSON.stringify([rb?.anim, rc?.anim]))
    await pr.context().close()

    // ── 3. 다른 근무자(W)에겐 P의 지원 줄 없음 ──
    const w = await mk(W)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('다른 근무자 화면에 P의 대기 카드·줄 없음', (await w.locator(`#wait-${WA}, #wait-${WB}, #wait-${WC}`).count()) === 0 && !(await w.locator('body').innerText()).includes('대기586'))
    await w.context().close()

    // ── 4. 관리자 대시보드: 오래 기다린 지원 시각 주황 + 점 ──
    const ad = await mk(A)
    await ad.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const card = (uid) =>
      ad.evaluate((uid) => {
        const n = document.querySelector(`a[href="/admin/workers/${uid}"]`)
        const cardEl = n?.closest('.card')
        const t = cardEl?.querySelector('[title^="지원한 때"]')
        if (!t) return null
        const dot = t.querySelector('span[aria-hidden]')
        const row = t.parentElement.getBoundingClientRect()
        return { slow: t.hasAttribute('data-pending-slow'), title: t.getAttribute('title'), color: getComputedStyle(t).color, dot: !!dot, anim: dot ? getComputedStyle(dot).animationName : null, dur: dot ? getComputedStyle(dot).animationDuration : null, text: t.textContent.replace(/\s+/g, ' ').trim(), rowH: row.height, nameTop: Math.abs(t.getBoundingClientRect().top - n.getBoundingClientRect().top) }
      }, uid)
    const wl = await ad.locator('text=/보통 \\S+ 내 답변/').first().textContent().catch(() => '')
    const fresh = await card(PA), old = await card(PB)
    ok('대시보드에 우리 회사 보통 답 시간 줄', /보통 \S+ 내 답변/.test(wl ?? ''), wl)
    ok('방금 지원: 예전처럼 흐린 시각 · 점 없음', fresh && !fresh.slow && !fresh.dot && fresh.title === '지원한 때', JSON.stringify(fresh))
    ok("사흘 전 지원: 주황 + 앞에 점 · title '보통 … 안에 답하는데 더 기다리고 있어요'", old && old.slow && old.dot && /^지원한 때 · 보통 \S+ 안에 답하는데 더 기다리고 있어요$/.test(old.title) && old.color !== fresh?.color, JSON.stringify(old))
    ok('읽어 주기: 보통보다 오래 기다림', (old?.text ?? '').endsWith('· 보통보다 오래 기다림'), old?.text)
    ok('점 0.25초 톡', old?.anim !== 'none' && old?.dur === '0.25s', JSON.stringify([old?.anim, old?.dur]))
    ok('시각은 이름 줄에 그대로 (한 줄)', old && old.nameTop < 12, JSON.stringify(old && [old.rowH, old.nameTop]))
    ok('관리자 360px 옆 밀림 없음', await noSide(ad))
    if (SHOTS) {
      await ad.locator(`a[href="/admin/workers/${PB}"]`).first().evaluate((x) => x.closest('.card').scrollIntoView({ block: 'center' }))
      await wait(500)
      await ad.screenshot({ path: `${SHOTS}/586-admin-slow.png` })
    }
    await ad.context().close()
    // 넓은 화면 표에서도 같은 기준
    const dt = await mk(A, { viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 })
    await dt.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const td = await dt.evaluate(([pa, pb]) => {
      const row = (uid) => [...document.querySelectorAll('tr')].find((r) => r.querySelector(`a[href="/admin/workers/${uid}"]`))
      const slow = (r) => !!r?.querySelector('td[data-pending-slow]')
      return { fresh: row(pa) ? slow(row(pa)) : null, old: row(pb) ? slow(row(pb)) : null }
    }, [PA, PB])
    ok('넓은 화면 표: 사흘 전 지원만 주황', td.old === true && td.fresh === false, JSON.stringify(td))
    await dt.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [P, X, PA, PB]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`signed_docs?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    for (const c of [C2, C3, C4]) await rest(`companies?id=eq.${c}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
