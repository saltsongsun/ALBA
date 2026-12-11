// 묶음 540 (✏️ 정기 개선 2026-12-11 21:35 KST)
// 기능 · 여러 회사 (근무자 휴대폰): 내 근무 '근무 내역 · 급여' 맨 위 '입금 대기' 요약 (회사별)
//   · 아래 근무 카드는 최근 3개뿐 → 예전 공고의 '정산일 지남'이 안 보이던 것을 위에 모아 보임
//   · 입금 전 공고가 두 건 이상이거나, 카드에 안 보이는 공고가 입금 전일 때만 (한 건이 카드에 보이면 없음)
//   · 회사마다 한 줄: 회사 이름(짧게) · n건 · 받을 돈 · 가장 급한 공고의 정산일 줄 (지났으면 '문의 →' · 지난 근무와 같은 줄)
//   · 순서: 정산일 지남 → 다가오는 순 → 날짜 모름 · 머리: '입금 대기 n건 · 회사 n곳 · 정산일 지남 n곳' + 합계
//   · 금액은 지난 근무 카드의 실수령을 더한 것 (계산 규칙 그대로) · 회사 이름 → 지난 근무 (여러 회사면 ?co=)
//   · 내 기록만 (다른 근무자 것은 안 섞임)
// 기능 · 근무 종료 안내 '나중에' → 그 자리에 '⏰ 20분 뒤에 다시 알려 드려요 · 되돌리기' (2.6초 뒤 접히며 사라짐)
//   · 되돌리기 → 안내가 바로 다시 · 숨김 기록 지움 · 새로 고침하면 20분 숨김 그대로 · 내 근무(/me)에는 없음
// 디자인 · 막대 0.25초 왼쪽부터 차례로 · 지남 칩 0.25초 톡 · 한 줄 0.2초 톡 / 0.25초 접힘 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch540.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5400000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2), C4 = id('99999999', 3)
const N2 = '주식회사 오사공행사', N3 = '해피오사공', N4 = '무날짜오사공'
const U1 = id('bbbbbbbb', 1), U2 = id('bbbbbbbb', 2), U3 = id('bbbbbbbb', 3)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
const num = (s) => Number(String(s ?? '').replace(/[^\d]/g, '') || NaN)
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`

;(async () => {
  // 자정 바로 앞뒤면 '오늘'·정산일 D-n이 테스트 중에 바뀜 · 근무 종료 안내는 00:01 종료 공고라 00:15 뒤에
  while (kHM() >= '23:55' || kHM() < '00:15') await new Promise((r) => setTimeout(r, 15000))
  const at = new Date(Date.now() - 60 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${base.company_id}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [att0] = await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  for (const [co, name, n] of [[C2, N2, 1], [C3, N3, 2], [C4, N4, 3]]) await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, join_code: `ZZZZ540${n}`, created_at: at })
  for (const [u, n] of [[U1, 1], [U2, 2], [U3, 3]]) await rest('users', 'POST', { ...uw, id: u, name: `입금대기${n}`, phone: `0105400000${n}` })
  // 근무 기록: [번호, 사람, 회사, 회사 이름, 며칠 전, 지급 끝?, 지급일 글]
  const plan = [
    [1, U1, C2, N2, -20, false, '종료 후 3일'],
    [2, U1, C2, N2, -25, false, '종료 후 3일'],
    [3, U1, C3, N3, -1, false, '종료 후 5일'],
    [4, U1, C3, N3, -2, true, '종료 후 5일'],
    [5, U1, C3, N3, -3, true, '종료 후 5일'],
    [6, U1, C4, N4, -10, false, null],
    [7, U2, C2, N2, -2, false, '종료 후 3일'],
    [8, U3, C2, N2, -30, false, '종료 후 3일'],
    [9, U3, C2, N2, -1, true, '종료 후 3일'],
    [10, U3, C2, N2, -2, true, '종료 후 3일'],
    [11, U3, C2, N2, -3, true, '종료 후 3일'],
  ]
  const jobOf = {}
  // 가짜 DB는 정렬(order)을 무시하고 넣은 순서대로 돌려줌 → 실제 DB처럼 최근 근무부터 넣음 (내 근무 카드 '최근 3개'가 맞게)
  for (const [n, uid, co, name, off, paid, payDay] of [...plan].sort((a, b) => b[4] - a[4])) {
    const jid = id('cccccccc', n)
    const j = { ...jb, id: jid, company_id: co, company: { company_name: name }, title: `입금대기540 행사${n}`, status: 'open', start_date: kday(off), end_date: kday(off), pay_day: payDay, hidden_fields: [], required_docs: [], applications: [], attendance: [], created_at: at }
    jobOf[n] = { jid, uid, co, off, paid }
    await rest('jobs', 'POST', j)
    await rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: jid, company_id: co, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: j, user: { id: uid, name: 'x', phone: '01000000000' } })
    await rest('attendance', 'POST', { ...att0, id: id('dddddddd', n), job_id: jid, user_id: uid, company_id: co, work_date: kday(off), clock_in: new Date(`${kday(off)}T09:00:00+09:00`).toISOString(), clock_out: new Date(`${kday(off)}T18:00:00+09:00`).toISOString(), paid, paid_at: paid ? at : null, adj_in: null, adj_out: null, job: j })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false, clockLater = true } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript((cl) => { try { sessionStorage.setItem('photo-prompt-later', '1'); if (cl && !sessionStorage.getItem('t540')) { sessionStorage.setItem('t540', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())) } localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} }, clockLater)
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const me = async (p) => {
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(300)
  }
  const owed = (p) => p.locator('[data-owed]')
  // 지난 근무 카드에 적힌 실수령 (요약 금액이 같은 숫자를 더한 것인지 맞춰 봄)
  const histNets = async (p) => {
    await p.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
    const out = {}
    for (const [n, v] of Object.entries(jobOf)) {
      const loc = p.locator(`[data-history-job="${v.jid}"] p.text-lg`)
      if (await loc.count()) out[n] = num(await loc.first().innerText())
    }
    return out
  }

  // ── 1. 여러 회사 · 예전 공고가 카드 밖으로 밀린 근무자 ──
  const p1 = await mk(U1)
  const hn = await histNets(p1)
  await me(p1)
  ok('입금 대기 요약이 보임 (카드에 안 보이는 예전 공고가 입금 전)', (await owed(p1).count()) === 1)
  ok('아래 근무 카드는 그대로 최근 3개', (await p1.locator('[data-history-job]').count()) === 3)
  const rows = await p1.locator('[data-owed-row]').evaluateAll((els) => els.map((el) => ({ co: el.getAttribute('data-owed-row'), st: el.getAttribute('data-owed-state'), net: el.querySelector('[data-owed-net]')?.textContent ?? '', name: el.querySelector('[data-owed-co]')?.textContent ?? '', href: el.querySelector('[data-owed-co]')?.getAttribute('href') ?? '', pay: el.querySelector('[data-payday-line]')?.textContent ?? '', payHref: el.querySelector('a[data-payday-line]')?.getAttribute('href') ?? '', noday: !!el.querySelector('[data-owed-noday]'), left: el.querySelector('[data-payday-left]')?.getAttribute('data-payday-left') ?? null })))
  ok('회사 순서: 정산일 지남 → 다가옴 → 날짜 모름', rows.map((r) => `${r.co}:${r.st}`).join(',') === `${C2}:late,${C3}:soon,${C4}:none`, JSON.stringify(rows.map((r) => r.st)))
  const exp = { [C2]: (hn[1] ?? NaN) + (hn[2] ?? NaN), [C3]: hn[3], [C4]: hn[6] }
  ok('회사별 금액 = 지난 근무 카드의 입금 전 실수령 합 (지급 끝 공고는 안 셈)', rows.length === 3 && rows.every((r) => num(r.net) === exp[r.co]), JSON.stringify({ rows: rows.map((r) => num(r.net)), exp, hn }))
  const total = exp[C2] + exp[C3] + exp[C4]
  const head = one(await owed(p1).locator('p').first().innerText().catch(() => ''))
  ok("머리: '입금 대기 4건 · 회사 3곳 · 정산일 지남 1곳'", /^입금 대기 4건 회사 3곳 정산일 지남 1곳$/.test(head), head)
  ok('합계 = 세 회사 합', num(await owed(p1).locator('[data-owed-sum]').innerText()) === total && Number(await owed(p1).getAttribute('data-owed-total')) === total, `${total}`)
  const c2Due = kday(-25 + 3)
  ok(`지남 회사 줄: 가장 오래 밀린 공고의 '💰 정산일 ${md(c2Due)}(…) 지남 · 문의 →' (그 공고 문의로)`, rows[0] && rows[0].pay.startsWith(`💰 정산일 ${md(c2Due)}(`) && rows[0].pay.endsWith('지남 · 문의 →') && rows[0].payHref === `/me/chat?job=${jobOf[2].jid}&ask=paylate`, `${rows[0]?.pay} ${rows[0]?.payHref}`)
  ok("같은 회사 2건이면 '2건' · 회사 이름은 짧게 ('주식회사' 숨김)", rows[0] && /오사공행사/.test(rows[0].name) && /2건/.test(rows[0].name))
  const legal = await p1.locator(`[data-owed-row="${C2}"] [data-owed-co] [data-legal]`).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width))
  ok("'주식회사 '는 1px 안쪽", legal.length === 1 && legal[0] <= 1.01, JSON.stringify(legal))
  ok("다가오는 회사 줄: '💰 정산 예정 …' + D-4", rows[1] && rows[1].pay.startsWith('💰 정산 예정') && rows[1].left === '4', `${rows[1]?.pay} ${rows[1]?.left}`)
  ok("정산일을 모르는 회사: '정산일은 아직 안내 전이에요'", rows[2]?.noday === true)
  ok('회사 이름 → 지난 근무에서 그 회사만 (?co=)', rows.every((r) => r.href === `/me/history?co=${r.co}`), JSON.stringify(rows.map((r) => r.href)))
  ok('지남 금액은 빨강', await p1.locator(`[data-owed-row="${C2}"] [data-owed-net]`).evaluate((el) => el.className.includes('text-rose-600')))
  // 막대: 회사마다 한 칸 · 색 = 상태 · 비율 = 금액
  const segs = await p1.locator('[data-owed-seg]').evaluateAll((els) => els.map((e) => { const s = getComputedStyle(e); return { st: e.getAttribute('data-owed-seg'), g: Number(e.style.flexGrow), n: s.animationName, d: s.animationDuration, delay: s.animationDelay } }))
  ok('막대: 회사마다 한 칸 · 금액 비율 · 지남/예정/모름 색', segs.length === 3 && segs.map((s) => s.st).join() === 'late,soon,none' && segs[0].g === exp[C2] && segs[1].g === exp[C3], JSON.stringify(segs))
  ok('막대가 0.25초 왼쪽부터 차오름 · 차례로 (0.06초씩)', segs.every((s) => s.n === 'grow' && s.d === '0.25s') && segs.map((s) => s.delay).join() === '0s,0.06s,0.12s', JSON.stringify(segs.map((s) => `${s.n} ${s.d} ${s.delay}`)))
  const chipAnim = await owed(p1).locator('[data-owed-late]').evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName} ${s.animationDuration}` }).catch(() => '')
  ok('지남 칩이 0.25초 톡', chipAnim === 'pop 0.25s', chipAnim)
  ok('요약은 근무 카드 위 (같은 칸 안)', await p1.evaluate(() => { const o = document.querySelector('[data-owed]'), c = document.querySelector('[data-history-job]'); return !!o && !!c && !!(o.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING) }))
  const hRow = await p1.locator('[data-owed-row]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
  ok('줄마다 두 줄 높이 안 (어색하게 길게 안 접힘)', hRow.every((h) => h <= 64), JSON.stringify(hRow))
  ok('360px 옆으로 안 밀림', await noSide(p1))
  if (SHOTS) {
    await owed(p1).scrollIntoViewIfNeeded().catch(() => {})
    await p1.waitForTimeout(400)
    const r = await owed(p1).boundingBox()
    if (r) await p1.screenshot({ path: `${SHOTS}/540-owed.png`, clip: { x: 0, y: Math.max(0, r.y - 44), width: 360, height: Math.min(740, r.height + 220) } }).catch(() => {})
  }
  // 지남 줄을 누르면 그 공고 문의 (기존 기능 그대로)
  await p1.locator(`[data-owed-row="${C2}"] a[data-payday-line]`).click()
  await p1.waitForURL(/\/me\/chat/, { timeout: 10000 }).catch(() => {})
  ok("'문의 →'를 누르면 그 회사 문의함으로", /\/me\/chat/.test(p1.url()), p1.url())

  // ── 2. 한 건이고 카드에 이미 보이면 없음 (같은 말 반복 안 함) ──
  const p2 = await mk(U2)
  await me(p2)
  ok('입금 전 공고 한 건이 카드에 보이면 요약 없음', (await owed(p2).count()) === 0 && (await p2.locator(`[data-history-job="${jobOf[7].jid}"] [data-payday-line]`).count()) === 1)

  // ── 3. 한 회사 · 예전 공고 한 건이 카드 밖 → 한 줄 · 회사 칩이 없는 지난 근무로 ──
  const p3 = await mk(U3)
  const hn3 = await histNets(p3)
  await me(p3)
  const r3 = await p3.locator('[data-owed-row]').evaluateAll((els) => els.map((el) => ({ co: el.getAttribute('data-owed-row'), net: el.querySelector('[data-owed-net]')?.textContent ?? '', href: el.querySelector('[data-owed-co]')?.getAttribute('href') ?? '' })))
  ok('예전 공고 한 건이 카드 밖이면 요약 한 줄 (이 사람 것만: 1건)', (await owed(p3).count()) === 1 && r3.length === 1 && (await owed(p3).getAttribute('data-owed-n')) === '1' && num(r3[0].net) === hn3[8], JSON.stringify({ r3, hn3 }))
  const h3 = one(await owed(p3).locator('p').first().innerText().catch(() => ''))
  ok("한 회사면 '회사 n곳' 없음", /^입금 대기 1건 정산일 지남 1곳$/.test(h3), h3)
  ok('한 회사면 회사 이름 → 지난 근무 (회사 고르기 없음)', r3[0]?.href === '/me/history', r3[0]?.href)
  ok('다른 근무자(U1)의 금액이 안 섞임', Number(await owed(p3).getAttribute('data-owed-total')) === hn3[8])

  // ── 4. 움직임 줄이기 ──
  const rm = await mk(U1, { reduce: true })
  await me(rm)
  const rmA = await rm.evaluate(() => [...document.querySelectorAll('[data-owed-seg],[data-owed-late]')].map((e) => getComputedStyle(e).animationName))
  ok('움직임 줄이기: 막대·칩 애니메이션 없음', rmA.length === 4 && rmA.every((a) => a === 'none'), JSON.stringify(rmA))

  // ── 5. 근무 종료 안내 '나중에' → 한 줄 · 되돌리기 ──
  const today = kday(0)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: '00:01:00', status: 'open' })
  await rest(`attendance?id=eq.${att0.id}`, 'PATCH', { work_date: today, clock_in: new Date(Date.now() - 10 * 60e3).toISOString(), clock_out: null, adj_in: null, sched_start: null, sched_end: null })
  await rest('signed_docs?status=eq.pending', 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
  const w = await mk(W, { clockLater: false })
  const banner = () => w.locator('[data-clockout-prompt]')
  const note = () => w.locator('[data-clockout-later-note]')
  const open = async (path = '/community') => {
    await w.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    await w.waitForTimeout(300)
  }
  await open()
  ok('종료 시각 지남 안내가 보임 (준비)', (await banner().count()) === 1)
  await banner().getByRole('button', { name: '나중에' }).click()
  await w.waitForTimeout(200)
  ok("'나중에'를 누르면 안내는 숨김 (예전 그대로)", (await banner().count()) === 0)
  const nt = one(await note().innerText().catch(() => ''))
  ok("그 자리에 '⏰ 20분 뒤에 다시 알려 드려요 · 되돌리기'", nt === '⏰ 20분 뒤에 다시 알려 드려요 되돌리기' && (await note().locator('[role=status]').count()) === 1, nt)
  const nAnim = await note().locator('[role=status]').evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName} ${s.animationDuration}` }).catch(() => '')
  ok('한 줄이 0.2초 톡', nAnim === 'pop 0.2s', nAnim)
  const nh = await note().evaluate((el) => Math.round(el.getBoundingClientRect().height)).catch(() => 0)
  ok('한 줄 높이 (두 줄로 안 접힘)', nh > 0 && nh <= 44, String(nh))
  ok('360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) {
    const r = await note().boundingBox()
    if (r) await w.screenshot({ path: `${SHOTS}/540-later-note.png`, clip: { x: 0, y: Math.max(0, r.y - 60), width: 360, height: r.height + 160 } }).catch(() => {})
  }
  ok('숨김 기록이 저장됨 (20분)', await w.evaluate(() => !!sessionStorage.getItem('clockout-prompt-later')))
  await note().getByRole('button', { name: '되돌리기' }).click()
  await w.waitForTimeout(250)
  ok("'되돌리기' → 안내가 바로 다시 · 한 줄은 사라짐", (await banner().count()) === 1 && (await note().count()) === 0)
  ok('되돌리면 숨김 기록도 지움', await w.evaluate(() => sessionStorage.getItem('clockout-prompt-later') === null))
  await open('/me/history')
  ok('되돌린 뒤 다른 화면에서도 안내 보임', (await banner().count()) === 1)
  // 다시 '나중에' → 2.6초 뒤 0.25초 접히며 사라짐
  await banner().getByRole('button', { name: '나중에' }).click()
  await w.waitForTimeout(2700)
  const leaving = await note().evaluate((el) => ({ st: el.getAttribute('data-clockout-later-note'), tr: getComputedStyle(el).transitionDuration })).catch(() => null)
  ok('2.6초 뒤 접히기 시작 (0.25초)', leaving?.st === 'leaving' && leaving.tr.split(',').every((t) => t.trim() === '0.25s'), JSON.stringify(leaving))
  await w.waitForTimeout(600)
  ok('조금 뒤 한 줄도 없어짐 · 안내도 숨김 그대로', (await note().count()) === 0 && (await banner().count()) === 0)
  await open('/community')
  ok('새로 고침해도 20분 숨김 그대로 · 한 줄은 다시 안 나옴', (await banner().count()) === 0 && (await note().count()) === 0)
  await open('/me')
  ok('내 근무(/me)에는 안내·한 줄 모두 없음 (원래대로)', (await banner().count()) === 0 && (await note().count()) === 0)

  // 움직임 줄이기: 한 줄 애니메이션·접힘 없음
  const rw = await mk(W, { reduce: true, clockLater: false })
  await rw.goto(`${D}/community`, { waitUntil: 'networkidle' })
  await rw.waitForTimeout(300)
  await rw.locator('[data-clockout-prompt]').getByRole('button', { name: '나중에' }).click()
  await rw.waitForTimeout(150)
  const rwA = await rw.locator('[data-clockout-later-note]').evaluate((el) => ({ a: getComputedStyle(el.querySelector('[role=status]')).animationName, t: getComputedStyle(el).transitionProperty })).catch(() => null)
  ok('움직임 줄이기: 한 줄 톡·접힘 없음', rwA?.a === 'none' && rwA.t === 'none', JSON.stringify(rwA))
  await rw.waitForTimeout(2800)
  ok('움직임 줄이기: 2.6초 뒤 바로 사라짐', (await rw.locator('[data-clockout-later-note]').count()) === 0)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch540: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
