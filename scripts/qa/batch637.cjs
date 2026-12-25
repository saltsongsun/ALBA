// 묶음 637 (정기 개선 2026-12-25 02:35 UTC · 12/25 11:35 KST)
// 기능(여러 회사 · 근무자 휴대폰) · 회사별 근무확인서 묶음 /print/certs/[회사] — 한 회사에서 한 해 동안 일한 행사를 한 장으로
//   · 행사마다 한 줄 (날짜 · 행사 · 업무 · 일수·시간) · 숫자는 공고 하나짜리 확인서와 같은 기준 (종료까지 찍힌 날 · 인정 시간)
//   · 두 해 이상이면 해 칩 (고른 해 ✓ 0.2초 톡) · 용도 칸 · 오늘 근무 중인 날은 빠짐 · 지난 근무 화면의 '이 회사 근무확인서' 줄 (그해 행사 2개 이상일 때)
// 디자인·움직임 · 공고 화면 '하루 시간 띠'에 '지금' 바늘 (오늘 열리는 행사만 · 0.25초 솟음 · 움직임 줄이기면 없음) · 360px 옆으로 안 밀림
// 회사별 자료 분리 점검 49: 본인 기록만 (다른 근무자·관리자에겐 없는 화면) · 다른 회사 기록이 섞이지 않음 · 그 회사 기록이 없으면 없는 화면
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 1월 1~3일엔 '올해' 행사를 만들 수 없어 건너뜀
// node scripts/qa/batch637.cjs <default 앱> <default 가짜> <shots>
// (도움 줄 4개는 다른 묶음과 같음)
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6370000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const P1 = id('bbbbbbbb', 1), P2 = id('bbbbbbbb', 2)
const PS = [P1, P2]
const NAME = { [P1]: '묶음637', [P2]: '혼자637' }
const [JA, JB, JL, JC, JE, JX, JY] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('cccccccc', n))
const TITLE = { [JA]: '이틀 행사637', [JB]: '어제 행사637', [JL]: '지난해 행사637', [JC]: '남의회사 행사637', [JE]: '오늘 행사637', [JX]: '혼자 첫637', [JY]: '혼자 둘637' }
const TASK = { [JA]: '무대 설치637', [JB]: '', [JL]: '안내637', [JC]: '주차637', [JE]: '오늘637', [JX]: '안내637', [JY]: '안내637' }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const fmt = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}(${'일월화수목금토'[new Date(`${d}T12:00:00+09:00`).getUTCDay()]})`
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)

;(async () => {
  for (;;) { const m = kmin(); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const Y = kday(0).slice(0, 4), LY = String(Number(Y) - 1)
  if (kday(-3).slice(0, 4) !== Y) { console.log('SKIP  1월 1~3일 (올해 지난 날 3일이 없음)'); console.log('ALL PASSED'); process.exit(0) }
  const at = new Date(Date.now() - 6 * 864e5).toISOString()
  // JA: 이틀(3일 전~2일 전) · JB: 어제 · JL: 지난해 6/10 · JC: 남의 회사 어제 · JE: 오늘 (P1 근무 중) · JX/JY: P2 혼자 (C1)
  const DAYS = { [JA]: [kday(-3), kday(-2)], [JB]: [kday(-1)], [JL]: [`${LY}-06-10`], [JC]: [kday(-1)], [JE]: [kday(0)], [JX]: [kday(-2)], [JY]: [kday(-1)] }
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], jobs = []
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사637', verified: true, seal_image: null, join_code: null, created_at: at })
  for (const [n, uid] of PS.entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `010637001${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, bank_account_enc: null, careers: [], created_at: '2026-01-01T00:00:00Z' })
  const coName = { [C1]: c1.company_name, [C3]: '남의회사637' }
  const coOf = { [JA]: C1, [JB]: C1, [JL]: C1, [JC]: C3, [JE]: C1, [JX]: C1, [JY]: C1 }
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300 }
  for (const jid of [JA, JB, JL, JC, JE, JX, JY]) {
    const ds = DAYS[jid]
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: coOf[jid], company: { company_name: coName[coOf[jid]] }, title: TITLE[jid], event_name: null, task: TASK[jid] || null, created_by: A, status: jid === JE ? 'open' : 'closed', start_date: ds[0], end_date: ds[ds.length - 1], start_time: '10:00:00', end_time: '18:00:00' })
    jobs.push(jid)
  }
  const fullJob = {}
  for (const j of jobs) fullJob[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0, tn = 0
  const pairs = [[P1, JA], [P1, JB], [P1, JL], [P1, JC], [P1, JE], [P2, JX], [P2, JY]]
  for (const [uid, job] of pairs) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: coOf[job], job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: fullJob[job], user: { id: uid, name: NAME[uid], phone: '0106370000', photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } })
    apps.push(aid)
    for (const d of DAYS[job]) {
      const live = job === JE
      await rest('attendance', 'POST', {
        id: id('dddddddd', ++tn), company_id: coOf[job], job_id: job, user_id: uid, work_date: d, clock_in: live ? new Date(Date.now() - 60e3).toISOString() : kst(d, '10:00'), clock_out: live ? null : kst(d, job === JB ? '14:00' : '18:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
        confirmed: true, paid: true, paid_at: at, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
        job: fullJob[job],
      })
    }
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const CERTS = (co, q = '') => `${D}/print/certs/${co}${q}`
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
  const sheet = (p) => p.evaluate(() => {
    const s = document.querySelector('[data-certs-sheet]')
    if (!s) return null
    const rows = [...s.querySelectorAll('[data-certs-row]')].map((r) => ({ id: r.getAttribute('data-certs-row'), cells: [...r.children].map((c) => c.innerText.replace(/\s+/g, ' ').trim()) }))
    const t = s.querySelector('[data-certs-rows]')
    return {
      y: s.getAttribute('data-certs-sheet'),
      total: s.querySelector('[data-certs-total]')?.innerText.replace(/\s+/g, ' ').trim() ?? null,
      span: s.querySelector('[data-certs-span]')?.innerText.replace(/\s+/g, ' ').trim() ?? null,
      empty: !!s.querySelector('[data-certs-empty]'),
      rows,
      text: s.innerText.replace(/\s+/g, ' '),
      fit: t ? t.getBoundingClientRect().right <= s.getBoundingClientRect().right + 0.5 && t.scrollWidth <= t.clientWidth + 1 : null,
      seal: !!s.querySelector('[data-seal], img, svg'),
    }
  })
  const status = async (p, url) => (await p.goto(url, { waitUntil: 'domcontentloaded' }))?.status() ?? 0

  try {
    // ── 1. P1: 이 회사(C1) 올해 확인서 ──
    const p = await mk(P1)
    await status(p, CERTS(C1))
    const s1 = await sheet(p)
    ok('올해 해가 기본으로 열림', s1?.y === Y, s1?.y)
    ok('올해 C1 행사만 2줄 (이틀 행사 · 어제 행사 · 오래된 순)', JSON.stringify(s1?.rows.map((r) => r.id)) === JSON.stringify([JA, JB]), JSON.stringify(s1?.rows.map((r) => r.id)))
    ok('다른 회사 행사(남의회사)·지난해 행사·오늘 근무 중 행사는 없음', s1 && !/남의회사 행사637|지난해 행사637|오늘 행사637/.test(s1.text))
    ok('줄 1: 날짜 범위 · 행사 · 업무 · 2일', s1?.rows[0] && s1.rows[0].cells[0] === `${fmt(DAYS[JA][0])} ~ ${fmt(DAYS[JA][1])}` && s1.rows[0].cells[1] === `${TITLE[JA]} ${TASK[JA]}` && /^2일/.test(s1.rows[0].cells[2]), JSON.stringify(s1?.rows[0]))
    ok("줄 2: 업무 비어 있으면 '행사 운영 보조' · 하루면 날짜 하나", s1?.rows[1] && s1.rows[1].cells[0] === fmt(DAYS[JB][0]) && s1.rows[1].cells[1] === `${TITLE[JB]} 행사 운영 보조` && /^1일/.test(s1.rows[1].cells[2]), JSON.stringify(s1?.rows[1]))
    ok("합계 '3일 · 총 …' + '행사 2개'", /^3일 · 총 .+ 행사 2개$/.test(s1?.total ?? ''), s1?.total)
    ok('근무기간: 첫날 ~ 마지막 날 (그해 안)', s1?.span?.startsWith(`${Number(Y)}년 ${Number(DAYS[JA][0].slice(5, 7))}월 ${Number(DAYS[JA][0].slice(8, 10))}일 ~ ${Number(Y)}년 ${Number(DAYS[JB][0].slice(5, 7))}월 ${Number(DAYS[JB][0].slice(8, 10))}일`), s1?.span)
    ok('근무처·대표 줄은 이 회사 이름', s1?.text.includes(c1.company_name) && s1?.text.includes('위 사람은 위와 같이 근무하였음을 확인합니다.'))
    ok('표가 카드 안에 맞음 (360px · 옆으로 안 밀림)', s1?.fit === true && (await noSide(p)))
    ok('인쇄 버튼 있음', (await p.getByRole('button', { name: /인쇄/ }).count()) >= 1)
    // 같은 기준: 공고 하나짜리 확인서의 '근무일수 · 시간'과 줄 숫자가 같음
    for (const jid of [JA, JB]) {
      const q = await mk(P1)
      await q.goto(`${D}/print/cert/${jid}/${P1}`, { waitUntil: 'domcontentloaded' })
      const single = one(await q.locator('tr', { has: q.locator('th', { hasText: '근무일수 · 시간' }) }).locator('td').textContent().catch(() => ''))
      const row = s1?.rows.find((r) => r.id === jid)
      const [dd, mm] = (row?.cells[2] ?? '').split('일 ')
      ok(`공고 확인서와 같은 숫자 (${TITLE[jid]}: ${single})`, single === `${dd}일 · 총 ${mm}`, `${single} | ${row?.cells[2]}`)
      await q.context().close()
    }
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/637-certs-year.png`, fullPage: true })

    // ── 2. 해 칩 · 지난해 ──
    const chips = await p.locator('[data-certs-year]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-certs-year'), e.getAttribute('aria-current'), e.innerText.replace(/\s+/g, ' ').trim()]))
    ok('해 칩 2개 (올해 · 지난해, 최근 해 먼저) · 고른 해 aria-current', JSON.stringify(chips.map((c) => c[0])) === JSON.stringify([Y, LY]) && chips[0][1] === 'page' && chips[1][1] === null, JSON.stringify(chips))
    ok("칩에 '✓ 2026년 2'처럼 행사 수", chips[0]?.[2].replace(/\s/g, '') === `✓${Y}년2` && chips[1]?.[2].replace(/\s/g, '') === `${LY}년1`, JSON.stringify(chips))
    ok('고른 해 ✓ 0.2초 톡', (await anim(p.locator(`[data-certs-year="${Y}"] span[aria-hidden]`))) === 'pop 0.2s')
    await p.locator(`[data-certs-year="${LY}"]`).click()
    await p.waitForURL((u) => u.searchParams.get('y') === LY)
    await p.waitForFunction((y) => document.querySelector('[data-certs-sheet]')?.getAttribute('data-certs-sheet') === y, LY)
    const s2 = await sheet(p)
    ok('지난해 칩 → 지난해 행사 1줄만', JSON.stringify(s2?.rows.map((r) => r.id)) === JSON.stringify([JL]) && /^1일 · 총 .+ 행사 1개$/.test(s2?.total ?? ''), JSON.stringify([s2?.rows.map((r) => r.id), s2?.total]))
    ok('지난해 근무기간은 그날 하나', s2?.span?.startsWith(`${LY}년 6월 10일`) && !s2.span.includes('~'), s2?.span)
    ok('잘못된 ?y= 는 올해로', (await status(p, CERTS(C1, '?y=20x6'))) === 200 && (await sheet(p))?.y === Y)
    ok('없는 해 ?y=1999 도 올해로', (await status(p, CERTS(C1, '?y=1999'))) === 200 && (await sheet(p))?.y === Y)

    // ── 3. 용도 ──
    await p.goto(CERTS(C1, `?y=${LY}`), { waitUntil: 'domcontentloaded' })
    await p.locator('[data-cert-purpose] input[name="purpose"]').fill('실업급여 제출용')
    await p.locator('[data-cert-purpose] button').click()
    await p.waitForURL((u) => u.searchParams.get('purpose') === '실업급여 제출용')
    const pv = await p.locator('[data-cert-purpose-value]').textContent().catch(() => null)
    ok("용도 넣으면 '용도' 줄 · 고른 해 그대로", pv === '실업급여 제출용' && new URL(p.url()).searchParams.get('y') === LY && (await sheet(p))?.y === LY, `${pv} ${p.url()}`)
    const keep = await p.locator(`[data-certs-year="${Y}"]`).getAttribute('href')
    ok('해 칩 주소에 용도 유지', keep?.includes(`y=${Y}`) && keep.includes('purpose='), keep)
    await p.context().close()

    // ── 4. 지난 근무 '이 회사 근무확인서' 줄 ──
    const h = await mk(P1)
    await h.goto(`${D}/me/history`, { waitUntil: 'domcontentloaded' })
    ok("회사 두 곳이면 '전체'에선 줄 없음", (await h.locator('[data-certs-link]').count()) === 0)
    await h.goto(`${D}/me/history?co=${C1}`, { waitUntil: 'domcontentloaded' })
    const link = h.locator('[data-certs-link]')
    const li = (await link.count()) ? await link.evaluate((e) => ({ y: e.getAttribute('data-certs-link'), href: e.getAttribute('href'), head: e.querySelector('b')?.textContent.replace(/\s+/g, ' ').trim(), line: e.querySelector('[data-certs-link-line]')?.textContent.replace(/\s+/g, ' ').trim() })) : null
    ok('C1 고르면 줄 보임 → /print/certs/C1', li?.y === Y && li?.href === `/print/certs/${C1}`, JSON.stringify(li))
    ok("줄 글: '이 회사 근무확인서 · 한 장으로' / '회사 · 올해 행사 2개 · 3일'", li?.head === '이 회사 근무확인서 · 한 장으로' && li?.line?.endsWith(`· ${Y}년 행사 2개 · 3일`), JSON.stringify(li))
    ok('아이콘 0.25초 톡', (await anim(link.locator('span[aria-hidden]').first())) === 'pop 0.25s')
    ok('360px 옆으로 안 밀림 (지난 근무)', await noSide(h))
    if (SHOTS) { await link.scrollIntoViewIfNeeded(); await h.screenshot({ path: `${SHOTS}/637-history-link.png` }) }
    await link.click()
    await h.waitForURL((u) => u.pathname === `/print/certs/${C1}`)
    ok('줄 누르면 확인서 화면', (await h.locator('[data-certs-sheet]').getAttribute('data-certs-sheet')) === Y)
    await h.goto(`${D}/me/history?co=${C3}`, { waitUntil: 'domcontentloaded' })
    ok('행사 1개뿐인 회사(남의회사)는 줄 없음', (await h.locator('[data-certs-link]').count()) === 0)
    await h.context().close()

    // P2: 한 회사만 · 행사 2개 → '전체'에서도 줄
    const h2 = await mk(P2)
    await h2.goto(`${D}/me/history`, { waitUntil: 'domcontentloaded' })
    ok('회사 한 곳뿐이면 바로 줄 보임 (P2)', (await h2.locator(`[data-certs-link] >> nth=0`).getAttribute('href').catch(() => null)) === `/print/certs/${C1}`)

    // ── 5. 회사별 자료 분리 ──
    await status(h2, CERTS(C1))
    const s5 = await sheet(h2)
    ok('P2가 C1을 열면 P2 줄만 (P1 행사 없음)', JSON.stringify(s5?.rows.map((r) => r.id)) === JSON.stringify([JX, JY]) && !/이틀 행사637|어제 행사637/.test(s5?.text ?? ''), JSON.stringify(s5?.rows.map((r) => r.id)))
    ok('P2 이름으로 나옴', s5?.text.includes(NAME[P2]) && !s5.text.includes(NAME[P1]))
    ok('P2가 기록 없는 회사(남의회사) → 없는 화면 404', (await status(h2, CERTS(C3))) === 404)
    ok('형식이 틀린 주소 → 404', (await status(h2, `${D}/print/certs/not-a-uuid`)) === 404)
    ok('없는 회사 → 404', (await status(h2, CERTS(id('99999999', 77)))) === 404)
    await h2.context().close()
    const ad = await mk(A)
    ok('관리자(자기 기록 없음) → 404 (남의 확인서 못 봄)', (await status(ad, CERTS(C1))) === 404)
    await ad.context().close()
    const g = await mk(null)
    await g.goto(CERTS(C1), { waitUntil: 'domcontentloaded' })
    ok('로그인 전엔 로그인 화면으로', new URL(g.url()).pathname === '/login' && (await g.locator('[data-certs-sheet]').count()) === 0, g.url())
    // 오늘 근무 중인 날만 있는 회사(W·C1)는 '마친 근무가 아직 없어요'
    await g.context().close()
    const w = await mk(W)
    await status(w, CERTS(C1))
    const sw = await sheet(w)
    ok("오늘 근무 중인 날만 있으면 '마친 근무가 아직 없어요' (인쇄 버튼 없음)", sw?.empty === true && sw.rows.length === 0 && (await w.getByRole('button', { name: /인쇄/ }).count()) === 0, JSON.stringify(sw && { empty: sw.empty, rows: sw.rows.length }))

    // ── 6. 공고 화면 '지금' 바늘 ──
    await w.goto(`${D}/jobs/${J}`, { waitUntil: 'domcontentloaded' })
    const nd = w.locator('[data-day-bar] [data-now-needle]')
    await nd.waitFor({ state: 'attached', timeout: 8000 }).catch(() => {})
    const ni = (await nd.count()) ? await nd.evaluate((e) => {
      const bar = e.closest('[data-day-bar]').querySelector('[data-day-seg]').parentElement.getBoundingClientRect()
      const r = e.getBoundingClientRect()
      const [hh, mm] = e.getAttribute('data-now-needle').split(':').map(Number)
      return { hm: e.getAttribute('data-now-needle'), pct: ((r.left + r.width / 2 - bar.left) / bar.width) * 100, want: ((hh * 60 + mm) / 1440) * 100, taller: r.height > bar.height, sr: e.querySelector('.sr-only')?.textContent ?? '' }
    }) : null
    const nowM = kmin()
    ok("오늘 행사엔 '지금' 바늘 (지금 시각 자리)", ni && Math.abs(ni.pct - ni.want) <= 0.8 && Math.abs((Number(ni.hm.slice(0, 2)) * 60 + Number(ni.hm.slice(3))) - nowM) <= 2, JSON.stringify(ni))
    ok('바늘은 띠보다 길게 · 읽어 주기 \'지금 HH:MM\'', ni?.taller === true && ni?.sr === `지금 ${ni?.hm}`, JSON.stringify(ni))
    ok('머리 점 0.25초 솟음', (await anim(nd.locator('span').first())) === 'pop 0.25s')
    ok('띠 모양·시각 줄은 그대로 (조각 1개 · 0/6/12/18/24)', (await w.locator('[data-day-bar] [data-day-seg]').count()) >= 1 && one(await w.locator('[data-day-bar] > span').nth(1).textContent()).startsWith('0'))
    ok('360px 옆으로 안 밀림 (공고)', await noSide(w))
    if (SHOTS) { await w.locator('[data-day-bar]').evaluate((e) => e.closest('dl').scrollIntoView({ block: 'start' })); await w.evaluate(() => window.scrollBy(0, -80)); await wait(350); await w.screenshot({ path: `${SHOTS}/637-now-needle.png` }) }
    await w.goto(`${D}/jobs/${JB}`, { waitUntil: 'domcontentloaded' })
    await wait(600)
    ok('끝난 행사(어제)엔 바늘 없음 · 띠는 그대로', (await w.locator('[data-now-needle]').count()) === 0 && (await w.locator('[data-day-bar]').count()) === 1)
    await w.context().close()
    const g2 = await mk(null)
    await g2.goto(`${D}/jobs/${J}`, { waitUntil: 'domcontentloaded' })
    await g2.locator('[data-now-needle]').waitFor({ state: 'attached', timeout: 8000 }).catch(() => {})
    ok('로그인 전에도 오늘 행사엔 바늘', (await g2.locator('[data-now-needle]').count()) === 1)
    await g2.context().close()

    // ── 7. 움직임 줄이기 ──
    const r = await mk(P1, { reducedMotion: 'reduce' })
    await r.goto(CERTS(C1), { waitUntil: 'domcontentloaded' })
    const rChip = await anim(r.locator(`[data-certs-year="${Y}"] span[aria-hidden]`))
    await r.goto(`${D}/me/history?co=${C1}`, { waitUntil: 'domcontentloaded' })
    const rIcon = await anim(r.locator('[data-certs-link] span[aria-hidden]').first())
    await r.goto(`${D}/jobs/${JE}`, { waitUntil: 'domcontentloaded' })
    await r.locator('[data-now-needle]').waitFor({ state: 'attached', timeout: 8000 }).catch(() => {})
    const rNd = await anim(r.locator('[data-now-needle] span').first())
    const rTr = await r.locator('[data-now-needle]').evaluate((e) => getComputedStyle(e).transitionDuration).catch(() => '?')
    ok('움직임 줄이기: ✓·아이콘·바늘 톡 없음 · 바늘 미끄러짐 없음', /^none /.test(rChip) && /^none /.test(rIcon) && /^none /.test(rNd) && parseFloat(rTr) <= 0.001, `${rChip} | ${rIcon} | ${rNd} | ${rTr}`)
    await r.context().close()

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close().catch(() => {})
    for (const jid of jobs) for (const y of ((await rest(`attendance?job_id=eq.${jid}`)) ?? [])) await rest(`attendance?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of apps) await rest(`applications?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const u of PS) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  }
  console.log(fails === 0 ? 'ALL PASSED' : `${fails} FAILED`)
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
