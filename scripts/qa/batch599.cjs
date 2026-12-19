// 묶음 599 (정기 개선 2026-12-19 04:35 KST)
// 기능 · 근무자 '확정 근무 모두 달력에 넣기' (여러 회사 근무를 휴대폰 달력에 한 번에)
//   - /me/calendar/all: 본인 확정 근무만 · 오늘부터 · 고른 날만 · 취소 공고·지난 근무·대기 지원 뺌
//   - 일정 번호(UID)는 근무 하나씩 넣을 때와 같음 (다시 넣어도 두 번 안 생김) · 회사 두 곳 이상이면 제목 앞에 회사 부르는 이름
//   - 로그인 안 하면 401 · 넣을 근무가 없으면 404 · 다른 사람 근무는 안 들어감
// 디자인 · '예정된 근무' 맨 아래 '근무 n일 모두 달력에 넣기 · 회사 n곳' 한 줄 (확정 근무 두 건 이상일 때만)
//   - 누르면 '✓ n일 달력 여는 중' + 같이 들어가는 근무 칸 '✓ 같이 넣는 중' (0.25초 톡 · 차례로) · 2.5초 뒤 원래대로
//   - 근무 칸 하나만 누르면 예전처럼 그 칸만 · 움직임 줄이기면 톡 없음 · 360px 한 줄 · 옆 밀림 없음
// node scripts/qa/batch599.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5990000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const P = id('bbbbbbbb', 1), Q = id('bbbbbbbb', 2), S = id('bbbbbbbb', 3), R = id('bbbbbbbb', 4)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const get = async (path, uid) => {
  const r = await fetch(`${D}${path}`, { headers: uid ? { cookie: `alba_session=${cookie(uid)}` } : {}, redirect: 'manual' })
  return { status: r.status, type: r.headers.get('content-type') || '', text: await r.text() }
}
// 달력 파일: 접힌 줄 펴기 → 일정마다 { uid, start, summary }
const icsEvents = (t) =>
  t.replace(/\r\n /g, '').split('BEGIN:VEVENT').slice(1).map((b) => ({
    uid: b.match(/^UID:(.*)$/m)?.[1]?.trim(),
    start: b.match(/^DTSTART:(.*)$/m)?.[1]?.trim(),
    summary: (b.match(/^SUMMARY:(.*)$/m)?.[1] ?? '').trim().replace(/\\,/g, ',').replace(/\\;/g, ';'),
  }))
const utc10 = (d) => `${d.replace(/-/g, '')}T010000Z` // 한국 10:00 = UTC 01:00

;(async () => {
  // 자정 1분 전후엔 '오늘'이 바뀌므로 잠깐 기다림
  for (;;) { const m = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째599', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5991', created_at: at })
  for (const [k, [u, n]] of [[P, '오구구'], [Q, '오구구둘'], [S, '오구구셋'], [R, '오구구넷']].entries())
    await rest('users', 'POST', { ...uw, id: u, name: n, phone: `0105990000${k + 1}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const coName = { [C1]: '주식회사 테스트', [C2]: '주식회사 둘째599' }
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
  // P: 두 회사 확정 근무 3건(가장 가까운 P1은 위 큰 카드) + 뺄 것: 취소 공고 · 지난 근무 · 대기 지원
  const P1 = await app(1, await job(1, C1, '다음 행사599', kday(2), kday(3)), P, 'approved', [kday(3)])
  const P2 = await app(2, await job(2, C1, '긴 행사599', kday(4), kday(7)), P, 'approved')
  const P3 = await app(3, await job(3, C2, '둘째 하루599', kday(5), kday(5)), P, 'approved')
  const P4 = await app(4, await job(4, C2, '취소된 행사599', kday(6), kday(6), { status: 'cancelled' }), P, 'approved')
  const P5 = await app(5, await job(5, C1, '지난 행사599', kday(-3), kday(-2)), P, 'approved')
  const P6 = await app(6, await job(6, C2, '대기 행사599', kday(8), kday(8)), P, 'applied')
  // Q: 한 회사 확정 2건 → 줄은 나오지만 '회사 n곳' 없음 · 제목 앞 회사 이름 없음
  const Q1 = await app(10, await job(10, C1, '큐 하나599', kday(2), kday(2)), Q, 'approved')
  const Q2 = await app(11, await job(11, C1, '큐 둘599', kday(3), kday(3)), Q, 'approved')
  // S: 확정 1건 → 줄 없음 (근무 칸 '달력에 넣기'만)
  const S1 = await app(20, await job(20, C1, '에스 하나599', kday(2), kday(2)), S, 'approved')
  // R: 다른 근무자 (P 파일에 안 들어감)
  const R1 = await app(30, await job(30, C1, '알 행사599', kday(3), kday(3)), R, 'approved')

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.removeItem('me-up-co') } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    // 달력 파일은 실제로 열지 않음 (204 → 화면 그대로)
    await ctx.route('**/me/calendar/**', (r) => r.fulfill({ status: 204 }))
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const linkState = (p) =>
    p.$$eval('a[data-calendar-link]', (els) => els.map((e) => ({ href: e.getAttribute('href'), on: e.getAttribute('data-calendar-link'), all: e.hasAttribute('data-calendar-with-all'), text: e.textContent.replace(/\s+/g, ' ').trim(), anim: getComputedStyle(e.querySelector('span') ?? e).animationName, dur: getComputedStyle(e.querySelector('span') ?? e).animationDuration })))
  try {
    // ── 1. 달력 파일 (P) ──
    const fp = await get('/me/calendar/all', P)
    const ev = icsEvents(fp.text)
    ok('달력 파일 200 · text/calendar', fp.status === 200 && fp.type.startsWith('text/calendar'), `${fp.status} ${fp.type}`)
    ok('일정 6개 (P1 고른 날 1 + P2 4일 + P3 1)', ev.length === 6, JSON.stringify(ev.map((e) => e.summary)))
    const wantUid = [`${P1}-${kday(3)}`, ...[4, 5, 6, 7].map((n) => `${P2}-${kday(n)}`), `${P3}-${kday(5)}`].map((x) => `${x}@socket-alba`)
    ok('일정 번호 = 근무 하나씩 넣을 때와 같음 (지원 번호-날짜)', wantUid.every((u) => ev.some((e) => e.uid === u)), JSON.stringify(ev.map((e) => e.uid?.slice(-25))))
    ok('P1은 고른 날(내일모레 다음 날)만 · 10:00 시작', ev.filter((e) => e.uid?.startsWith(P1)).length === 1 && ev.find((e) => e.uid?.startsWith(P1))?.start === utc10(kday(3)))
    ok("회사 두 곳 → 제목 앞에 부르는 이름 ('테스트 · ' / '둘째599 · ')", ev.filter((e) => e.uid?.startsWith(P2)).every((e) => e.summary === '테스트 · 긴 행사599') && ev.find((e) => e.uid?.startsWith(P3))?.summary === '둘째599 · 둘째 하루599' && !ev.some((e) => /주식회사/.test(e.summary)), JSON.stringify(ev.map((e) => e.summary)))
    ok('취소 공고 · 지난 근무 · 대기 지원 · 다른 사람 근무는 없음', ![P4, P5, P6, R1].some((x) => fp.text.includes(x)) && !/취소된 행사599|지난 행사599|대기 행사599|알 행사599/.test(fp.text))
    const one1 = await get(`/me/calendar/${P2}`, P)
    ok('근무 하나씩 넣기(예전)는 그대로 (제목에 회사 이름 없음)', one1.status === 200 && icsEvents(one1.text).every((e) => e.summary === '긴 행사599') && icsEvents(one1.text).length === 4)
    // Q (한 회사) · S (1건) · 로그인 안 함 · 근무 없음
    const fq = await get('/me/calendar/all', Q)
    const eq = icsEvents(fq.text)
    ok('한 회사만(Q): 일정 2개 · 제목 앞 회사 이름 없음', fq.status === 200 && eq.length === 2 && eq.map((e) => e.summary).sort().join() === ['큐 둘599', '큐 하나599'].join() && [Q1, Q2].every((x) => eq.some((e) => e.uid?.startsWith(x))), JSON.stringify(eq))
    const fs1 = await get('/me/calendar/all', S)
    ok('확정 1건(S): 파일은 일정 1개', fs1.status === 200 && icsEvents(fs1.text).length === 1 && fs1.text.includes(S1))
    ok('로그인 안 하면 401', (await get('/me/calendar/all')).status === 401)
    await rest(`applications?id=eq.${R1}`, 'PATCH', { status: 'cancelled' })
    ok('넣을 근무가 없으면 404 (R: 확정 근무 없음)', (await get('/me/calendar/all', R)).status === 404)
    await rest(`applications?id=eq.${R1}`, 'PATCH', { status: 'approved' })
    const fr = await get('/me/calendar/all', R)
    ok('R 파일에 P 근무 없음', fr.status === 200 && ![P1, P2, P3].some((x) => fr.text.includes(x)) && icsEvents(fr.text).length === 1)

    // ── 2. P 화면: '예정된 근무' 맨 아래 한 줄 ──
    const p = await mk(P)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const all = p.locator('[data-cal-all]')
    ok('한 줄 있음 (하나만)', (await all.count()) === 1)
    const info = await all.evaluate((e) => ({ n: e.getAttribute('data-cal-all'), cos: e.getAttribute('data-cal-all-cos'), text: e.textContent.replace(/\s+/g, ' ').trim(), h: e.getBoundingClientRect().height, fit: [...e.children].every((c) => { const a = c.getBoundingClientRect(), r = e.getBoundingClientRect(); return a.left >= r.left - 0.5 && a.right <= r.right + 0.5 }), w: Math.round(e.getBoundingClientRect().width), inUp: !!e.closest('section')?.querySelector('[data-up-count]'), href: e.getAttribute('href') }))
    ok("글자 '근무 6일 모두 달력에 넣기 · 회사 2곳'", info.n === '6' && info.cos === '2' && info.text === '근무 6일 모두 달력에 넣기 · 회사 2곳', JSON.stringify(info))
    ok("'예정된 근무' 칸 안 · /me/calendar/all", info.inUp && info.href === '/me/calendar/all')
    // 누르는 자리를 넓히는 .tap::after(옆 6px)는 화면에 안 보여서 scrollWidth 대신 글자 칸이 상자 안에 있는지 봄
    ok('360px 한 줄 (글자가 상자 밖으로 안 나감)', info.h <= 48 && info.fit, JSON.stringify([info.h, info.fit, info.w]))
    ok('360px 옆 밀림 없음', await noSide(p))
    if (SHOTS) {
      await all.scrollIntoViewIfNeeded()
      await p.evaluate(() => scrollBy(0, 160))
      await wait(400)
      await p.screenshot({ path: `${SHOTS}/599-cal-all.png` })
    }

    // ── 3. 누르면: 이 줄 '✓ 6일 달력 여는 중' + 같이 들어가는 근무 칸 '✓ 같이 넣는 중' ──
    await all.click()
    await wait(60)
    const a0 = await all.evaluate((e) => ({ on: e.getAttribute('data-calendar-link'), text: e.textContent.replace(/\s+/g, ' ').trim(), anim: getComputedStyle(e.querySelector('span')).animationName, dur: getComputedStyle(e.querySelector('span')).animationDuration }))
    ok("이 줄 '6일 달력 여는 중' · 0.25초 톡", a0.on === 'on' && a0.text === '6일 달력 여는 중' && a0.anim !== 'none' && a0.dur === '0.25s', JSON.stringify(a0))
    await wait(500)
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/599-cal-all-on.png` })
    let ls = await linkState(p)
    const byHref = (h) => ls.find((x) => x.href === h)
    const cov = [`/me/calendar/${P1}`, `/me/calendar/${P2}`, `/me/calendar/${P3}`]
    ok("같이 들어가는 근무 칸(위 큰 카드 포함) '같이 넣는 중'", cov.every((h) => byHref(h)?.on === 'on' && byHref(h)?.all && byHref(h)?.text === '같이 넣는 중'), JSON.stringify(ls.map((x) => [x.href.slice(-4), x.on, x.text])))
    ok('근무 칸 톡 0.25초', cov.every((h) => byHref(h)?.anim !== 'none' && byHref(h)?.dur === '0.25s'), JSON.stringify(cov.map((h) => [byHref(h)?.anim, byHref(h)?.dur])))
    const p4 = byHref(`/me/calendar/${P4}`)
    ok('취소된 공고 칸(보이면)은 같이 표시 안 됨', !p4 || (p4.on === 'off' && !p4.all), JSON.stringify(p4))
    await wait(2600)
    ls = await linkState(p)
    ok("2.5초 뒤 모두 원래대로 ('달력에 넣기' / '근무 6일 …')", cov.every((h) => byHref(h)?.on === 'off' && byHref(h)?.text === '달력에 넣기') && byHref('/me/calendar/all')?.text === '근무 6일 모두 달력에 넣기 · 회사 2곳', JSON.stringify(ls.map((x) => [x.href.slice(-4), x.on, x.text])))

    // ── 4. 근무 칸 하나만 누르면 예전처럼 그 칸만 ──
    const l2 = p.locator(`a[href="/me/calendar/${P2}"]`).first()
    await l2.scrollIntoViewIfNeeded()
    await l2.click()
    await wait(500)
    ls = await linkState(p)
    ok("하나만 누르면 그 칸만 '달력 여는 중' (예전 그대로 · 다른 칸·모두 줄은 그대로)", byHref(`/me/calendar/${P2}`)?.on === 'on' && byHref(`/me/calendar/${P2}`)?.text === '달력 여는 중' && !byHref(`/me/calendar/${P2}`)?.all && byHref(`/me/calendar/${P3}`)?.on === 'off' && byHref('/me/calendar/all')?.on === 'off', JSON.stringify(ls.map((x) => [x.href.slice(-4), x.on, x.text])))
    ok('예전 톡 길이 그대로 (0.32초)', byHref(`/me/calendar/${P2}`)?.dur === '0.32s', byHref(`/me/calendar/${P2}`)?.dur)
    ok('P 화면에 다른 사람(R) 근무 없음', !(await p.locator('body').innerText()).includes('알 행사599'))
    await p.context().close()

    // ── 5. 움직임 줄이기: 톡 없음 · 한 번에 ──
    const pr = await mk(P, { reducedMotion: 'reduce' })
    await pr.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await pr.locator('[data-cal-all]').click()
    await wait(120)
    ls = await linkState(pr)
    const byH2 = (h) => ls.find((x) => x.href === h)
    ok('움직임 줄이기: 바로 모두 표시 · 톡 없음', cov.every((h) => byH2(h)?.on === 'on' && byH2(h)?.anim === 'none') && byH2('/me/calendar/all')?.anim === 'none', JSON.stringify(ls.map((x) => [x.href.slice(-4), x.on, x.anim])))
    await pr.context().close()

    // ── 6. Q(한 회사 2건): 줄 있음 · '회사 n곳' 없음 / S(1건): 줄 없음 ──
    const q = await mk(Q)
    await q.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const qt = one(await q.locator('[data-cal-all]').textContent().catch(() => ''))
    ok("Q: '근무 2일 모두 달력에 넣기' (회사 n곳 없음)", qt === '근무 2일 모두 달력에 넣기' && (await q.locator('[data-cal-all]').getAttribute('data-cal-all-cos')) === '1', qt)
    ok('Q 화면 옆 밀림 없음', await noSide(q))
    await q.context().close()
    const s = await mk(S)
    await s.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('S(확정 1건): 모두 넣기 줄 없음 · 근무 칸 달력 버튼은 그대로', (await s.locator('[data-cal-all]').count()) === 0 && (await s.locator(`a[href="/me/calendar/${S1}"]`).count()) >= 1)
    await s.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [P, Q, S, R]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`signed_docs?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    await rest(`companies?id=eq.${C2}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
