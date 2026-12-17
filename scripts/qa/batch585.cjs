// 묶음 585 (정기 개선 2026-12-17 13:35 KST)
// 기능 · 근무자 '내 근무'의 '확정 대기'(지원하고 결과를 기다리는 근무)를 회사별로 골라 보기 (여러 회사에 지원해 둔 근무자)
//   - 제목 옆 '· n건 · 회사 n곳' · 3건 이상 + 회사 두 곳 이상일 때만 회사 칩 줄 ('전체 n' + 첫 글자 표시 + 부르는 이름 + 개수)
//   - 누르면 그 회사 지원만 · '다른 회사 지원 n건은 숨겨 뒀어요 · 전체 보기' · 이 창에서 기억 (예정된 근무 칩과 따로)
//   - 화면 안에서 #wait-… 카드로 가면 가려진 카드가 숨지 않게 전체로 풀어 줌
//   - 같은 화면의 '예정된 근무' 칩과 서로 거르지 않음
// 디자인 · 대기 카드 오른쪽 배지 아래 '오늘 지원' · '어제 지원' · 'n일 전 지원' (작은 글씨 · 한 줄 · 0.25초 톡 · 움직임 줄이기면 없음)
//   - 끝난 지원('미확정')엔 없음 · 진행 단계가 보이는 첫 카드(배지 없음)엔 날짜만
// 자료 분리: 칩은 내 지원의 회사만 · 다른 근무자 화면엔 안 보임 · 360px 옆 밀림 없음
// node scripts/qa/batch585.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5850000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2)
const P = id('bbbbbbbb', 1), Q = id('bbbbbbbb', 2), R = id('bbbbbbbb', 3)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const ago = (n) => new Date(Date.now() - n * 864e5 - 60e3).toISOString()
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  // 자정 근처엔 '오늘'·'어제'가 바뀌므로 잠깐 기다림
  for (;;) { const m = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3); if (m >= 3 && m <= 1436) break; await wait(20e3) }
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째585', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5851', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째585 주식회사', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5852', created_at: at })
  for (const [k, [u, n]] of [[P, '오팔오'], [Q, '오팔오둘'], [R, '오팔오셋']].entries())
    await rest('users', 'POST', { ...uw, id: u, name: n, phone: `0105850000${k + 1}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const coName = { [C1]: '주식회사 테스트', [C2]: '주식회사 둘째585', [C3]: '셋째585 주식회사' }
  const jobs = [], apps = []
  const job = async (n, co, title, s, e, extra = {}) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: s, end_date: e, start_time: '10:00:00', end_time: '18:00:00', lat: null, lng: null, gps_required: false, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at, ...extra })
    jobs.push(jid)
    return jid
  }
  const app = async (n, jid, u, status, created = at, days = null) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jid, company_id: full.company_id, user_id: u, status, available_dates: days, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: status === 'approved' ? at : null, held_at: null, created_at: created, job: full, user: { id: u, name: 'x', phone: '0' } })
    apps.push(aid)
    return aid
  }
  // P: 확정 근무 4건(다음 근무 큰 카드 + 예정 3건 · 두 회사 → 예정 칩도 나옴) + 대기 지원 5건 (우리 2 · 둘째 2 · 셋째 1)
  await app(1, await job(1, C1, '확정 다음585', kday(2), kday(2)), P, 'approved')
  const U1 = await app(2, await job(2, C1, '확정 우리585', kday(3), kday(3)), P, 'approved')
  const U2 = await app(3, await job(3, C2, '확정 둘째585 a', kday(4), kday(4)), P, 'approved')
  const U3 = await app(4, await job(4, C2, '확정 둘째585 b', kday(5), kday(5)), P, 'approved')
  const W1 = await app(5, await job(5, C1, '대기 우리585 a', kday(6), kday(6)), P, 'applied', ago(0))
  const W2 = await app(6, await job(6, C1, '대기 우리585 b', kday(7), kday(7)), P, 'applied', ago(1))
  const W3 = await app(7, await job(7, C2, '대기 둘째585 a', kday(8), kday(8)), P, 'applied', ago(4))
  const W4 = await app(8, await job(8, C2, '대기 둘째585 b', kday(9), kday(9)), P, 'applied', ago(2))
  const W5 = await app(9, await job(9, C3, '대기 셋째585', kday(10), kday(10)), P, 'applied', ago(3))
  // Q: 확정 근무 없음 → '확정 대기'가 맨 위 (첫 카드는 진행 단계 · 배지 없음) · 한 회사 지원 3건 + 오늘 끝난 지원 1건 → 칩 없음
  const QA = await app(20, await job(20, C1, '큐 대기585 a', kday(2), kday(2)), Q, 'applied', ago(0))
  await app(21, await job(21, C1, '큐 대기585 b', kday(3), kday(3)), Q, 'applied', ago(5))
  await app(22, await job(22, C1, '큐 대기585 c', kday(4), kday(4)), Q, 'applied', ago(1))
  const QL = await app(23, await job(23, C1, '큐 끝난585', kday(0), kday(0), { start_time: '00:00:00', end_time: '00:01:00' }), Q, 'applied', ago(2))
  // R: 두 회사 지원 2건뿐 → 칩 없음 · '· 2건 · 회사 2곳'
  await app(30, await job(30, C1, '알 대기585 a', kday(2), kday(2)), R, 'applied', ago(1))
  await app(31, await job(31, C2, '알 대기585 b', kday(3), kday(3)), R, 'applied', ago(1))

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
  const chips = (p, s = 'wait') =>
    p.$$eval(`[data-${s}-co-chip]`, (els, [seen, s]) => els.map((e) => ({ id: e.getAttribute(`data-${s}-co-chip`), on: e.getAttribute('aria-pressed'), text: eval(seen)(e), full: e.textContent.replace(/\s+/g, ' ').trim(), mark: !!e.querySelector('[data-company-mark]'), anim: getComputedStyle(e).animationName })), [SEEN, s])
  const cards = (p) => p.$$eval('[data-waiting-app]', (els) => els.map((e) => ({ id: e.id.replace('wait-', ''), co: e.getAttribute('data-wait-co'), inList: !!e.closest('[data-wait-list]'), shown: e.getBoundingClientRect().height > 0 })))
  const upCards = (p) => p.$$eval('[data-up-list] [data-up-co]', (els) => els.map((e) => ({ id: e.id.replace('work-', ''), shown: e.getBoundingClientRect().height > 0 })))
  const head = (p) => p.$eval('[data-wait-count]', (e) => ({ n: e.getAttribute('data-wait-count'), text: e.textContent.replace(/\s+/g, ' ').trim(), h2: e.closest('h2').textContent.replace(/\s+/g, ' ').trim() })).catch(() => null)
  const age = (p, aid) =>
    p.evaluate((aid) => {
      const card = document.getElementById(`wait-${aid}`)
      const e = card?.querySelector('[data-wait-age]')
      if (!e) return null
      const r = e.getBoundingClientRect(), c = card.getBoundingClientRect()
      const badge = e.parentElement.querySelector('.badge')
      return { n: e.getAttribute('data-wait-age'), t: e.textContent.trim(), title: e.getAttribute('title'), h: r.height, inside: r.right <= c.right + 0.5 && r.left >= c.left, badge: badge?.textContent.trim() ?? null, below: badge ? r.top >= badge.getBoundingClientRect().bottom - 1 : null, anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration }
    }, aid)
  try {
    // ── 1. P: 제목 옆 개수 + 회사 칩 줄 ──
    const p = await mk(P)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.evaluate(() => { try { sessionStorage.removeItem('me-wait-co'); sessionStorage.removeItem('me-up-co') } catch {} })
    await p.reload({ waitUntil: 'networkidle' })
    const list = await cards(p)
    const hd = await head(p)
    ok("제목 '확정 대기 · 5건 · 회사 3곳'", hd?.n === '5' && hd?.text === '· 5건 · 회사 3곳' && hd?.h2 === '확정 대기 · 5건 · 회사 3곳', JSON.stringify(hd))
    ok('대기 카드 5장 모두 칩 목록 안 · 회사 표시 있음', list.length === 5 && list.every((c) => c.inList && c.co) && [W1, W2, W3, W4, W5].every((x) => list.some((c) => c.id === x)), JSON.stringify(list.map((c) => [c.id.slice(-3), c.co?.slice(-3), c.inList])))
    let cs = await chips(p)
    ok("칩: '전체 5' + 테스트 2 + 둘째585 2 + 셋째585 1 (부르는 이름 · 첫 글자 표시)", cs.length === 4 && cs[0].id === 'all' && cs[0].text === '전체5' && cs[0].on === 'true' && cs.slice(1).every((c) => c.mark) && cs.some((c) => c.id === C1 && c.text === '테테스트2' && c.full.includes('주식회사 테스트')) && cs.some((c) => c.id === C2 && c.text === '둘둘째5852') && cs.some((c) => c.id === C3 && c.text === '셋셋째5851'), JSON.stringify(cs.map((c) => [c.id.slice(-3), c.text, c.on])))
    ok('칩 줄 이름: 회사별 확정 대기 보기', (await p.getAttribute('[data-wait-cos]', 'aria-label')) === '회사별 확정 대기 보기')
    ok("같은 화면 '예정된 근무' 칩도 따로 있음 (전체 3)", (await chips(p, 'up')).find((c) => c.id === 'all')?.text === '전체3')
    ok('처음엔 5장 모두 보임', (await cards(p)).every((c) => c.shown))
    ok('360px 옆 밀림 없음', await noSide(p))

    // ── 2. 지원 며칠째 (디자인) ──
    const a1 = await age(p, W1), a2 = await age(p, W2), a3 = await age(p, W3), a4 = await age(p, W4)
    ok("'오늘 지원' · '어제 지원' · '4일 전 지원' · '2일 전 지원'", a1?.t === '오늘 지원' && a1?.n === '0' && a2?.t === '어제 지원' && a2?.n === '1' && a3?.t === '4일 전 지원' && a3?.n === '4' && a4?.t === '2일 전 지원', JSON.stringify([a1?.t, a2?.t, a3?.t, a4?.t]))
    ok("배지 '지원완료' 아래 · 한 줄 · 카드 안", [a1, a2, a3].every((a) => a?.badge === '지원완료' && a?.below && a?.h < 20 && a?.inside), JSON.stringify([a1, a3]))
    const [y, m, d] = kday(-4).split('-').map(Number)
    ok('길게 누르면 지원한 날 (title)', typeof a3?.title === 'string' && a3.title.startsWith(`${m}/${d}`) && a3.title.endsWith('지원'), a3?.title)
    ok('0.25초 톡', a1?.anim !== 'none' && a1?.dur === '0.25s', JSON.stringify([a1?.anim, a1?.dur]))
    void y

    // ── 3. 둘째 회사 칩 → 그 회사 지원만 · 숨김 안내 · 예정 근무는 그대로 ──
    await p.locator(`[data-wait-co-chip="${C2}"]`).scrollIntoViewIfNeeded()
    await p.locator(`[data-wait-co-chip="${C2}"]`).click()
    await wait(80)
    cs = await chips(p)
    const on2 = cs.find((c) => c.id === C2)
    const picked = await p.$eval('[data-wait-list]', (e) => ({ p: e.getAttribute('data-wait-picked'), anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration }))
    ok('고른 칩 aria-pressed · 톡', on2?.on === 'true' && cs.find((c) => c.id === 'all')?.on === 'false' && on2?.anim !== 'none', JSON.stringify(on2))
    ok('목록 0.25초 올라옴', picked.p === C2 && picked.anim !== 'none' && picked.dur === '0.25s', JSON.stringify(picked))
    await wait(400)
    let now = await cards(p)
    ok('둘째 회사 지원(W3·W4)만 보임', now.filter((c) => c.shown).map((c) => c.id).sort().join() === [W3, W4].sort().join(), JSON.stringify(now.map((c) => [c.id.slice(-3), c.shown])))
    const hid = await p.$eval('[data-wait-hidden]', (e) => ({ n: e.getAttribute('data-wait-hidden'), t: e.textContent.replace(/\s+/g, ' ').trim() })).catch(() => null)
    ok("'다른 회사 지원 3건은 숨겨 뒀어요 · 전체 보기'", hid?.n === '3' && hid?.t === '다른 회사 지원 3건은 숨겨 뒀어요 · 전체 보기', JSON.stringify(hid))
    const up = await upCards(p)
    ok("'예정된 근무' 3건은 그대로 다 보임 (서로 거르지 않음)", up.length === 3 && up.every((c) => c.shown) && [U1, U2, U3].every((x) => up.some((c) => c.id === x)), JSON.stringify(up))
    ok("'예정된 근무' 칩은 여전히 전체 · 기억도 따로", (await chips(p, 'up')).find((c) => c.id === 'all')?.on === 'true' && (await p.evaluate(() => [sessionStorage.getItem('me-wait-co'), sessionStorage.getItem('me-up-co')])).join() === `${C2},`)
    ok('고른 뒤에도 360px 옆 밀림 없음', await noSide(p))
    if (SHOTS) {
      await p.locator('[data-wait-cos]').evaluate((e) => e.closest('section').scrollIntoView({ block: 'start' }))
      await p.evaluate(() => scrollBy(0, -70))
      await wait(400)
      await p.screenshot({ path: `${SHOTS}/585-wait-picked.png` })
    }

    // ── 4. 예정 칩을 골라도 대기 목록은 그대로 ──
    await p.locator(`[data-up-co-chip="${C1}"]`).scrollIntoViewIfNeeded()
    await p.locator(`[data-up-co-chip="${C1}"]`).click()
    await wait(400)
    now = await cards(p)
    ok("예정 칩(우리 회사)을 골라도 대기는 둘째 회사 그대로", now.filter((c) => c.shown).map((c) => c.id).sort().join() === [W3, W4].sort().join() && (await upCards(p)).filter((c) => c.shown).map((c) => c.id).join() === U1)
    await p.locator('[data-up-hidden]').click()
    await wait(200)

    // ── 5. 다시 열어도 그대로 (이 창에서 기억) ──
    await p.reload({ waitUntil: 'networkidle' })
    await wait(300)
    now = await cards(p)
    ok('다시 열어도 둘째 회사만', (await chips(p)).find((c) => c.id === C2)?.on === 'true' && now.filter((c) => c.shown).length === 2 && now.filter((c) => c.shown).every((c) => c.co === C2))

    // ── 6. 화면 안에서 숨은 카드로 (#wait-W1) → 전체로 풀림 ──
    await p.evaluate((x) => { location.hash = `#wait-${x}` }, W1)
    await wait(400)
    now = await cards(p)
    ok('숨은 카드로 가면 전체로 풀림 (W1 보임 · 전체 칩 눌림)', now.every((c) => c.shown) && (await chips(p)).find((c) => c.id === 'all')?.on === 'true', JSON.stringify(now.map((c) => [c.id.slice(-3), c.shown])))
    ok('풀리면 기억도 지움', (await p.evaluate(() => sessionStorage.getItem('me-wait-co'))) === null)

    // ── 7. 기억한 회사가 있어도 #wait-… 로 열면 전체 · '전체 보기' 단추 ──
    await p.locator(`[data-wait-co-chip="${C3}"]`).click()
    await wait(300)
    await p.goto(`${D}/me#wait-${W2}`, { waitUntil: 'networkidle' })
    await wait(400)
    ok('#wait-…로 열면 기억한 셋째 회사 대신 전체', (await cards(p)).every((c) => c.shown) && (await chips(p)).find((c) => c.id === 'all')?.on === 'true')
    await p.locator(`[data-wait-co-chip="${C1}"]`).click()
    await wait(300)
    ok('우리 회사 칩: W1·W2만', (await cards(p)).filter((c) => c.shown).map((c) => c.id).sort().join() === [W1, W2].sort().join())
    await p.locator('[data-wait-hidden]').click()
    await wait(300)
    ok("'전체 보기' → 5장 모두 + 숨김 안내 사라짐", (await cards(p)).every((c) => c.shown) && (await p.locator('[data-wait-hidden]').count()) === 0)
    if (SHOTS) {
      await p.locator(`#wait-${W1}`).scrollIntoViewIfNeeded()
      await p.evaluate(() => scrollBy(0, 160))
      await wait(500)
      await p.screenshot({ path: `${SHOTS}/585-wait-age.png` })
    }
    await p.context().close()

    // ── 8. 움직임 줄이기 ──
    const pr = await mk(P, { reducedMotion: 'reduce' })
    await pr.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await pr.locator(`[data-wait-co-chip="${C2}"]`).click()
    await wait(100)
    const rm = await pr.evaluate((c2) => ({
      chip: getComputedStyle(document.querySelector(`[data-wait-co-chip="${c2}"]`)).animationName,
      list: getComputedStyle(document.querySelector('[data-wait-list]')).animationName,
      age: getComputedStyle(document.querySelector('[data-wait-age]')).animationName,
    }), C2)
    ok('움직임 줄이기: 칩·목록·지원 날짜 움직임 없음', rm.chip === 'none' && rm.list === 'none' && rm.age === 'none', JSON.stringify(rm))
    await pr.evaluate(() => sessionStorage.removeItem('me-wait-co'))
    await pr.context().close()

    // ── 9. Q: 한 회사만 → 칩 없음 · 맨 위 첫 카드는 배지 없이 날짜만 · 끝난 지원엔 날짜 없음 ──
    const q = await mk(Q)
    await q.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const hq = await head(q)
    ok("한 회사(Q): 칩 없음 · '확정 대기 · 4건' (회사 n곳 없음)", (await q.locator('[data-wait-cos]').count()) === 0 && (await q.locator('[data-wait-list]').count()) === 0 && hq?.h2 === '확정 대기 · 4건', JSON.stringify(hq))
    ok("맨 위 칸(data-waiting=first)", (await q.getAttribute('[data-waiting]', 'data-waiting')) === 'first')
    const firstId = (await cards(q))[0]?.id
    const af = await age(q, firstId)
    ok("첫 카드: '지원완료' 배지 없이 지원 날짜만", af && af.badge === null && /지원$/.test(af.t), JSON.stringify(af))
    const al = await age(q, QL)
    const lt = await q.locator(`#wait-${QL}`).innerText().catch(() => '')
    ok("끝난 지원: '미확정' · 지원 날짜 없음", al === null && lt.includes('미확정'), JSON.stringify(al))
    ok("Q 오늘 지원 카드 '오늘 지원'", (await age(q, QA))?.t === '오늘 지원' || firstId === QA)
    ok('Q 화면에 P의 지원·회사 칩 없음', !(await q.locator('body').innerText()).includes('대기 둘째585') && (await q.locator(`#wait-${W3}`).count()) === 0)
    ok('Q 360px 옆 밀림 없음', await noSide(q))
    await q.context().close()

    // ── 10. R: 두 회사 2건뿐 → 칩 없음 ──
    const r = await mk(R)
    await r.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const hr = await head(r)
    ok("2건(두 회사)뿐(R): 칩 없음 · '· 2건 · 회사 2곳'", (await r.locator('[data-wait-cos]').count()) === 0 && hr?.text === '· 2건 · 회사 2곳', JSON.stringify(hr))
    await r.context().close()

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
