// 묶음 515 (정기 개선 2026-12-08 17:35 KST)
// 기능 · 근무자 '내 근무' > '서명한 서류': 서명한 서류가 두 곳 이상 회사 것이면 제목 아래 '전체 n · 회사 n' 칩 → 고른 회사 서류만
//   칩 이름은 부르는 이름만 (법인 표시는 1px 안쪽) · 많은 회사부터 · 고른 칩 aria-current + 0.2초 톡 · 목록 0.25초 올라옴 (움직임 줄이기면 없음)
//   누르면 이 화면 그대로 (위치 유지) · 한 회사를 고르면 줄 아래 회사 이름 없이 공고 이름만 · '전체'로 되돌림
//   내 서류에 없는 회사 번호(?docs=)는 무시하고 전체 · 한 회사뿐인 근무자는 칩 없음 (남의 서류는 절대 안 보임)
// 디자인 · 서명한 서류 줄 아래 '회사 · 공고'의 회사는 부르는 이름만 ('주식회사' 1px 안쪽 · 읽어 주기·복사는 전체 이름)
// 디자인 · 관리자 '정산·신고' 내려받기 줄 아래 기한 글: 12월을 볼 때 '2027년 1월 15일까지 · 고용·산재 토…'로 잘리던 것 → '1월 15일까지 · …' (지난 기한·다른 해는 연도까지 · 원천세 줄은 그대로)
// node scripts/qa/batch515.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000005150c2', C3 = '99999999-0000-4000-8000-0000005150c3'
const P = 'bbbbbbbb-0000-4000-8000-0000005150b1', Q = 'bbbbbbbb-0000-4000-8000-0000005150b2'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5150000 + n).toString(16).padStart(12, '0')}`
const NS = [1, 2, 3, 4, 5, 6, 7]
const JS_ = NS.map((n) => id('cccccccc', n))
const DS = NS.map((n) => id('dddddddd', n))
const PS = NS.map((n) => id('11111111', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const monthsAgo = (n, d) => { const t = new Date(Date.now() + 9 * 3600e3); return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() - n, d)).toISOString().slice(0, 10) }

;(async () => {
  const today = kday(0)
  const d1 = monthsAgo(1, 10), d2 = monthsAgo(1, 12), d3 = monthsAgo(1, 14)
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째515', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5151', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째515', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5152', created_at: at })
  await rest('users', 'POST', { ...uw, id: P, name: '오일오', phone: '01051500001', nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  await rest('users', 'POST', { ...uw, id: Q, name: '오일오둘', phone: '01051500002', nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const [doc0] = await rest(`signed_docs?status=eq.signed&user_id=eq.${W}`)
  // P: 우리 회사(C1) 3건 · 둘째(C2) 2건 — 이번 달·지난달 (달 묶음) · Q: 우리 회사 1건뿐 (칩 없음) · 셋째(C3)는 P 서류에 없음 (가짜 ?docs=)
  const rows = [
    [0, P, C1, '테스트 이번달515', today, '계약T1-515', at],
    [1, P, C1, '테스트 지난달515', d1, '계약T2-515', `${d1}T10:00:00+09:00`],
    [2, P, C2, '둘째 지난달 행사515', d2, '계약S1-515', `${d2}T10:00:00+09:00`],
    [3, P, C1, '테스트 지난달 둘515', d3, '계약T3-515', `${d3}T10:00:00+09:00`],
    [4, P, C2, '둘째 이번달 행사515', today, '계약S2-515', at],
    [5, Q, C1, '큐 혼자 행사515', d1, '계약Q-515', `${d1}T10:00:00+09:00`],
    [6, W, C3, '셋째 남의 행사515', d1, '계약W3-515', `${d1}T10:00:00+09:00`],
  ]
  const coName = { [C1]: '주식회사 테스트', [C2]: '주식회사 둘째515', [C3]: '셋째515' }
  for (const [i, u, co, title, date, dtitle, signedAt] of rows) {
    await rest('jobs', 'POST', { ...jb, id: JS_[i], company_id: co, company: { company_name: coName[co] }, title, status: 'closed', start_date: date, end_date: date, pay_day: null, applications: [], attendance: [], created_at: at })
    const [full] = await rest(`jobs?id=eq.${JS_[i]}`)
    await rest('applications', 'POST', { id: PS[i], job_id: JS_[i], user_id: u, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: u, name: '오일오', phone: '0' } })
    await rest('signed_docs', 'POST', { ...doc0, id: DS[i], company_id: co, job_id: JS_[i], user_id: u, title: dtitle, status: 'signed', signed_at: signedAt, created_at: signedAt, job: full, worker: { name: '오일오', phone: '0', birth_date: '1990-01-01', address: '서울' } })
  }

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
  // 화면에 보이는 글자 (1px 안쪽 법인 표시는 빼고)
  const SEEN = `(e) => { const c = e.cloneNode(true); c.querySelectorAll('.size-px').forEach((x) => x.remove()); return c.textContent.replace(/\\s+/g, ' ').trim() }`
  const chips = (p) =>
    p.$$eval('[data-my-doc-co-chip]', (els, seen) =>
      els.map((e) => ({ id: e.getAttribute('data-my-doc-co-chip'), text: [...e.children].map((x) => eval(seen)(x)).join(' ').trim(), legal: [...e.querySelectorAll('.size-px')].map((x) => Math.round(x.getBoundingClientRect().width)), full: e.textContent.replace(/\s+/g, ' ').trim(), on: e.getAttribute('aria-current') === 'true', anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration })),
    SEEN)
  const docRows = (p) => p.$$eval('[data-my-docs] a[data-my-doc-row]', (els, seen) => els.map((e) => ({ co: e.getAttribute('data-my-doc-row'), title: e.querySelector('b')?.textContent.trim(), line: eval(seen)(e.querySelector('b + span')), lineFull: e.querySelector('b + span')?.textContent.replace(/\s+/g, ' ').trim() })), SEEN)
  // 달 묶음·더 보기를 모두 펴고 펼침 움직임(0.28초)이 끝날 때까지
  const openAll = async (p) => { await p.$$eval('[data-my-docs] details', (els) => els.forEach((d) => (d.open = true))); await p.waitForTimeout(400) }

  try {
    // ── 1. P (두 회사): 칩 줄 ──
    const p = await mk(P)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.locator('[data-my-docs]').scrollIntoViewIfNeeded()
    await p.waitForTimeout(400)
    const c0 = await chips(p)
    ok('두 회사 서류 → 칩 3개 (전체 5 · 테스트 3 · 둘째515 2 · 많은 회사부터)', JSON.stringify(c0.map((c) => [c.id, c.text])) === JSON.stringify([['all', '전체 5'], [C1, '테스트 3'], [C2, '둘째515 2']]), JSON.stringify(c0.map((c) => [c.id, c.text])))
    ok('칩 이름 법인 표시는 1px 안쪽 (복사·읽어 주기는 전체 이름)', c0[1]?.full.includes('주식회사 테스트') && c0[2]?.full.includes('주식회사 둘째515') && c0[1]?.legal.every((w) => w <= 1) && c0[1]?.legal.length === 1, JSON.stringify(c0.map((c) => [c.full, c.legal])))
    ok('처음엔 전체 칩이 골라짐 · 톡 없음', c0[0]?.on && !c0[1]?.on && !c0[2]?.on && c0.every((c) => c.anim === 'none'), JSON.stringify(c0.map((c) => [c.on, c.anim])))
    const fit = await p.$eval('[data-my-doc-cos]', (n) => { const r = n.getBoundingClientRect(); return { sw: n.scrollWidth, cw: n.clientWidth, right: Math.round(r.right) } })
    ok('칩 줄이 360px 안에 다 들어감 (옆 밀림 없음)', fit.sw <= fit.cw + 1 && fit.right <= 360, JSON.stringify(fit))
    ok('화면 옆 밀림 없음 (360px)', await noSide(p))
    await openAll(p)
    const r0 = await docRows(p)
    ok('전체: 서류 5건', r0.length === 5, String(r0.length))
    const rt = r0.find((r) => r.title === '계약T1-515')
    ok('줄 아래 회사는 부르는 이름만 ("테스트 · 공고") · 전체 이름은 1px 안쪽', rt?.line === '테스트 · 테스트 이번달515' && rt?.lineFull.includes('주식회사 테스트'), JSON.stringify(rt))
    const rs = r0.find((r) => r.title === '계약S1-515')
    ok('둘째 회사 줄도 "둘째515 · 공고"', rs?.line === '둘째515 · 둘째 지난달 행사515', JSON.stringify(rs))
    const sumFirms = await p.$$eval('[data-my-doc-month-firms]', (els) => els.length)
    ok('전체에서는 달 머리글에 "회사 n곳" 그대로', sumFirms >= 1, String(sumFirms))
    if (SHOTS) await p.locator('[data-my-docs]').screenshot({ path: `${SHOTS}/515-me-docs-all.png` })

    // ── 2. 둘째 칩 → 둘째 서류만 · 위치 유지 · 톡/올라옴 ──
    const inView = () => p.$eval('[data-my-doc-cos]', (n) => { const r = n.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight })
    const v0 = await inView()
    const y0 = await p.evaluate(() => scrollY)
    await p.locator(`[data-my-doc-co-chip="${C2}"]`).click()
    await p.waitForURL((u) => u.search.includes(`docs=${C2}`), { timeout: 10000 })
    await p.waitForSelector(`[data-my-doc-picked="${C2}"]`)
    const c1 = await chips(p)
    const pk = c1.find((c) => c.id === C2)
    ok('고른 칩 aria-current · 0.2초 톡 (pop)', pk?.on && pk.anim === 'pop' && pk.dur === '0.2s' && !c1.find((c) => c.id === 'all')?.on, JSON.stringify(pk))
    const la = await p.$eval('[data-my-doc-picked]', (e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('바뀐 목록 0.25초 올라옴 (rise)', la[0] === 'rise' && la[1] === '0.25s', JSON.stringify(la))
    const y1 = await p.evaluate(() => scrollY)
    ok('누른 뒤에도 칩 줄이 보던 자리에 그대로 (맨 위로 안 감)', v0 && y0 > 200 && y1 > 200 && (await inView()), `${y0} → ${y1}`)
    await openAll(p)
    const r1 = await docRows(p)
    ok('둘째 서류 2건만', r1.length === 2 && r1.every((r) => r.co === C2), JSON.stringify(r1.map((r) => r.title)))
    ok('한 회사를 고르면 줄 아래는 공고 이름만', r1.every((r) => !r.lineFull.includes('둘째515 ·') && /둘째 .*행사515$/.test(r.line)), JSON.stringify(r1.map((r) => r.line)))
    ok('고른 뒤 달 머리글에 "회사 n곳" 없음', (await p.$$eval('[data-my-doc-month-firms]', (els) => els.length)) === 0)
    ok('고른 뒤에도 옆 밀림 없음', await noSide(p))
    if (SHOTS) await p.locator('[data-my-docs]').screenshot({ path: `${SHOTS}/515-me-docs-picked.png` })

    // ── 3. 전체로 되돌림 ──
    await p.locator('[data-my-doc-co-chip="all"]').click()
    await p.waitForURL((u) => !u.search.includes('docs='), { timeout: 10000 })
    await p.waitForFunction(() => !document.querySelector('[data-my-doc-picked]'))
    await openAll(p)
    const r2 = await docRows(p)
    ok('전체 칩 → 다시 5건', r2.length === 5, String(r2.length))
    ok('전체 칩 aria-current', (await chips(p))[0]?.on)

    // ── 4. 누른 뒤 불러오는 동안 숫자 자리에 작은 동그라미 ──
    await p.route((u) => u.search.includes(`docs=${C1}`), async (r) => { await new Promise((res) => setTimeout(res, 1500)); await r.continue() })
    await p.locator(`[data-my-doc-co-chip="${C1}"]`).click()
    const pend = await p.waitForSelector(`[data-my-doc-co-chip="${C1}"] [data-pending]`, { timeout: 1200 }).then(() => true).catch(() => false)
    ok('불러오는 동안 누른 칩 숫자 자리에 동그라미 (data-pending)', pend)
    await p.waitForSelector(`[data-my-doc-picked="${C1}"]`, { timeout: 10000 })
    await openAll(p)
    const r3 = await docRows(p)
    ok('테스트 칩 → 3건 · 끝나면 동그라미 사라짐', r3.length === 3 && r3.every((r) => r.co === C1) && (await p.locator('[data-pending]').count()) === 0, JSON.stringify(r3.map((r) => r.title)))
    await p.unroute(() => true).catch(() => {})
    await p.context().close()

    // ── 5. 가짜 ?docs= (내 서류에 없는 회사) → 전체 ──
    const f = await mk(P)
    await f.goto(`${D}/me?docs=${C3}`, { waitUntil: 'networkidle' })
    await openAll(f)
    const r4 = await docRows(f)
    ok('내 서류에 없는 회사(셋째) → 무시하고 전체 5건 · 셋째 서류 안 보임', r4.length === 5 && !r4.some((r) => r.co === C3) && !(await f.content()).includes('계약W3-515'), JSON.stringify(r4.map((r) => r.title)))
    ok('가짜 회사 칩 없음 · 전체 칩 골라짐', !(await chips(f)).some((c) => c.id === C3) && (await chips(f))[0]?.on)
    await f.goto(`${D}/me?docs=nope`, { waitUntil: 'networkidle' })
    await openAll(f)
    ok('이상한 값(?docs=nope) → 전체 5건', (await docRows(f)).length === 5)
    await f.context().close()

    // ── 6. Q (한 회사뿐): 칩 없음 · 남의 서류 없음 ──
    const q = await mk(Q)
    await q.goto(`${D}/me?docs=${C2}`, { waitUntil: 'networkidle' })
    ok('한 회사뿐인 근무자 → 칩 줄 없음', (await q.locator('[data-my-doc-cos]').count()) === 0)
    const rq = await docRows(q)
    ok('Q는 자기 서류 1건만 (남의 회사 ?docs=로도 남의 서류 안 보임)', rq.length === 1 && rq[0].title === '계약Q-515' && !(await q.content()).includes('계약S1-515'), JSON.stringify(rq))
    ok('한 회사뿐이어도 줄 아래 회사는 부르는 이름 ("테스트 · 공고")', rq[0]?.line === '테스트 · 큐 혼자 행사515', JSON.stringify(rq[0]))
    await q.context().close()

    // ── 7. 기존 근무자 W: 셋째 서류 1건 + 원래 서류 → 두 회사면 칩 · P 서류는 안 보임 ──
    const w = await mk(W)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const cw = await chips(w)
    ok('W 칩에는 W 서류 회사만 (둘째515 없음)', !cw.some((c) => c.id === C2) && (cw.length === 0 || cw.some((c) => c.id === C3)), JSON.stringify(cw.map((c) => c.text)))
    ok('W 화면에 P 서류 없음', !(await w.content()).includes('계약T1-515'))
    await w.context().close()

    // ── 8. 움직임 줄이기 ──
    const rm = await mk(P, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/me?docs=${C2}`, { waitUntil: 'networkidle' })
    const rmc = (await chips(rm)).find((c) => c.id === C2)
    const rml = await rm.$eval('[data-my-doc-picked]', (e) => getComputedStyle(e).animationName)
    ok('움직임 줄이기: 칩 톡·목록 올라옴 없음', rmc?.on && rmc.anim === 'none' && rml === 'none', JSON.stringify([rmc?.anim, rml]))
    await rm.context().close()

    // ── 9. 관리자 정산·신고: 내려받기 줄 기한 글 ──
    const a = await mk(A)
    const month = today.slice(0, 7)
    const [y, m] = month.split('-').map(Number)
    const dueY = m === 12 ? y + 1 : y, dueM = m === 12 ? 1 : m + 1
    await a.goto(`${D}/admin/reports?month=${month}`, { waitUntil: 'networkidle' })
    const notes = await a.$$eval('[data-report-file="daily"], [data-report-file="employment"]', (els) =>
      els.map((e) => { const n = [...e.querySelectorAll('span')].find((s) => /까지 · /.test(s.textContent) && !s.querySelector('span')); return n ? { t: n.textContent.trim(), sw: n.scrollWidth, cw: n.clientWidth } : null }),
    )
    ok(`이번 달 기한 글은 '${dueM}월 …까지' (연도 없이)`, notes.length === 2 && notes[0]?.t === `${dueM}월 말일까지 · 홈택스` && notes[1]?.t === `${dueM}월 15일까지 · 고용·산재 토탈서비스`, JSON.stringify(notes))
    ok('360px에서 기한 글이 안 잘림', notes.every((n) => n && n.sw <= n.cw + 1), JSON.stringify(notes))
    const tax = one(await a.locator('[data-report-tax-due]').innerText())
    ok(`원천세 줄은 그대로 (${dueY === y ? '' : `${dueY}년 `}${dueM}월 10일까지)`, tax.includes(`원천세 신고·납부: ${dueY === y ? '' : `${dueY}년 `}${dueM}월 10일까지 · 홈택스`), tax)
    if (SHOTS) await a.locator('[data-report-file="employment"]').screenshot({ path: `${SHOTS}/515-reports-note.png` })
    // 지난해 11월 (기한이 지난해 12월) → 예전 그대로 연도까지
    const lastNov = `${y - 1}-11`
    await a.goto(`${D}/admin/reports?month=${lastNov}`, { waitUntil: 'networkidle' })
    const old = one(await a.locator('[data-report-file="employment"]').innerText())
    ok(`다른 해 기한(${lastNov})은 예전 그대로 연도까지 ('${y - 1}년 12월 15일까지')`, old.includes(`${y - 1}년 12월 15일까지`), old)
    ok('정산·신고 옆 밀림 없음', await noSide(a))
    await a.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of DS) await rest(`signed_docs?id=eq.${x}`, 'DELETE')
    for (const x of PS) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of JS_) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [P, Q]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE')
    const logs = ((await rest('audit_logs')) ?? []).filter((l) => [...DS, P, Q].some((x) => JSON.stringify(l).includes(x)))
    for (const l of logs) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE')
    const left = [
      ...((await rest(`signed_docs?id=in.(${DS.join(',')})`)) ?? []),
      ...((await rest(`applications?id=in.(${PS.join(',')})`)) ?? []),
      ...((await rest(`jobs?id=in.(${JS_.join(',')})`)) ?? []),
      ...((await rest(`users?id=in.(${P},${Q})`)) ?? []),
      ...((await rest(`companies?id=in.(${C2},${C3})`)) ?? []),
    ]
    ok('정리: 만든 자료가 남지 않음', left.length === 0, String(left.length))
  }
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED')
  process.exit(fails ? 1 : 0)
})()
