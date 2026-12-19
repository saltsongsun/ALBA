// 묶음 596 (정기 개선 2026-12-18 17:35 KST)
// 기능 · 공고 지원자 탭(관리자): 내가 함께 맡은 다른 회사에서 일한 지원자 배지
//   '다른 회사 둘째596 2일' / '내 다른 회사 2곳 · 4일' (출근한 날만 · 오늘까지 · 안 온 날·앞날은 안 셈 · 회사는 짧은 이름)
//   휴대폰 카드: 기록 줄('근무 n일 · 지원 …') 옆 · 넓은 화면 표: 기록 칸 아래
// 자료 분리 점검 42:
//   이 회사만 맡은 관리자 · 최고 관리자(소속 아닌 회사)에겐 배지·회사 이름이 안 보임
//   두 회사만 함께 맡은 관리자는 그 회사만 (같은 사람이 일한 셋째 회사는 안 보임)
// 디자인 · 지원자 카드 머리 두 줄: 1줄 이름 ··· 상태(확정 대기·보류) / 2줄 레벨·나이·배지 (360px에서 상태만 홀로 둘째 줄로 밀리지 않게)
//   방금(1분 안) 확정·미선발·보류로 바꾼 카드만 상태 0.25초 톡 · 접힌 칸이면 칸 제목에 '방금 n명' 톡 · 움직임 줄이기면 없음
// node scripts/qa/batch596.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5960000 + n).toString(16).padStart(12, '0')}`
// C2·C3: 둘째·셋째 회사 · N: C1·C2·C3 관리자 · M: C1·C2 관리자 · K: C1만 · P·Q·R: 근무자 (모두 C1 공고 J에 지원)
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const [N, M, K] = [1, 2, 3].map((n) => id('aaaaaaaa', n))
const [P, Q, R] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const [JB, JC] = [1, 2].map((n) => id('cccccccc', n))
const APPS = [1, 2, 3, 4, 5, 6].map((n) => id('11111111', n))
const ATT = Array.from({ length: 9 }, (_, i) => id('eeeeeeee', i + 1))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  for (const [co, name, code] of [[C2, '주식회사 둘째596', 'ZZZZ5961'], [C3, '셋째596', 'ZZZZ5962']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  for (const [uid, name, phone] of [[N, '세회사596', '01059600001'], [M, '두회사596', '01059600002'], [K, '한회사596', '01059600003']]) {
    await rest('users', 'POST', { ...ua, id: uid, name, phone, is_super: false })
  }
  const members = [[C1, N, 'admin'], [C2, N, 'admin'], [C3, N, 'owner'], [C1, M, 'admin'], [C2, M, 'owner'], [C1, K, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const people = [[P, '구육오가', '01059600011'], [Q, '구육오나', '01059600012'], [R, '구육오다', '01059600013']]
  const userRow = {}
  for (const [uid, name, phone] of people) {
    userRow[uid] = { ...uw, id: uid, name, phone, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], birth_date: '1999-05-05', member_type: 'worker', photo_at: null, created_at: new Date(Date.now() - 60e3).toISOString() }
    await rest('users', 'POST', userRow[uid])
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  for (const [jid, co, cname, title, start, end] of [
    [JB, C2, '주식회사 둘째596', '둘째회사 행사596', addDays(today, -20), addDays(today, 3)],
    [JC, C3, '셋째596', '셋째회사 행사596', addDays(today, -12), addDays(today, -12)],
  ]) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: cname }, title, status: 'open', start_date: start, end_date: end, start_time: '10:00:00', end_time: '14:00:00', headcount: 3, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
  }
  const [fb] = await rest(`jobs?id=eq.${JB}`)
  const [fc] = await rest(`jobs?id=eq.${JC}`)
  // 다른 회사 확정 (지난 근무 · 같은 시간 겹침 없음)
  for (const [aid, jid, co, uid, full] of [[APPS[0], JB, C2, P, fb], [APPS[1], JC, C3, P, fc], [APPS[2], JB, C2, Q, fb]]) {
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: uid, status: 'approved', available_dates: ['2000-01-01'], position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: userRow[uid] })
  }
  // C1 공고 J에 세 사람 지원 (대기)
  for (const [i, uid] of [P, Q, R].entries()) {
    await rest('applications', 'POST', { id: APPS[3 + i], company_id: C1, job_id: J, user_id: uid, status: 'applied', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: null, held_at: null, created_at: new Date(Date.now() - (10 - i) * 60e3).toISOString(), job: base, user: userRow[uid] })
  }
  // P: 둘째 3일(출근) + 1일(안 옴) + 앞날 1일(출근 시각이 있어도 안 셈) · 셋째 1일 → '내 다른 회사 2곳 · 4일'
  // Q: 둘째 2일 → '다른 회사 둘째596 2일' · R: 없음
  const rows = [
    [JB, C2, P, addDays(today, -20), true], [JB, C2, P, addDays(today, -19), true], [JB, C2, P, addDays(today, -6), true], [JB, C2, P, addDays(today, -5), false], [JB, C2, P, addDays(today, 2), true],
    [JC, C3, P, addDays(today, -12), true],
    [JB, C2, Q, addDays(today, -19), true], [JB, C2, Q, addDays(today, -18), true],
  ]
  for (const [i, [jid, co, uid, date, came]] of rows.entries()) {
    await rest('attendance', 'POST', {
      id: ATT[i], company_id: co, job_id: jid, user_id: uid, work_date: date, clock_in: came ? kst(date, '10:00') : null, clock_out: came ? kst(date, '14:00') : null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
    })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, wide = false } = {}) => {
    const ctx = await b.newContext(wide ? { viewport: { width: 1280, height: 900 }, locale: 'ko-KR' } : { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  // 지원자 탭: 휴대폰 카드(이름 → 배지 글 · 설명) / 넓은 화면 표(이름 → 배지 글)
  const seeApps = async (p, jobId = J) => {
    await p.goto(`${D}/admin/jobs/${jobId}?tab=apps`, { waitUntil: 'networkidle' })
    const cards = await p.locator('[id^="app-"].card').evaluateAll((cs) =>
      cs.map((c) => ({ name: (c.querySelector('a[href^="/admin/workers/"]')?.textContent ?? '').trim(), sib: (c.querySelector('[data-app-sib]')?.textContent ?? '').replace(/\s+/g, ' ').trim(), title: c.querySelector('[data-app-sib]')?.getAttribute('title') ?? '' })),
    )
    const rowsT = await p.locator('table tr').evaluateAll((trs) =>
      trs.map((t) => ({ name: (t.querySelector('a[href^="/admin/workers/"]')?.textContent ?? '').trim(), sib: (t.querySelector('[data-app-sib]')?.textContent ?? '').replace(/\s+/g, ' ').trim() })).filter((x) => x.name),
    )
    return { cards, rows: rowsT, of: (n) => cards.find((x) => x.name === n), row: (n) => rowsT.find((x) => x.name === n), html: await p.content() }
  }

  try {
    // ── 1. 세 회사를 맡은 관리자 N · 지금 C1 ──
    const n1 = await mk(N, { company: C1 })
    const r1 = await seeApps(n1)
    ok('N(C1): 지원자 세 사람 카드', ['구육오가', '구육오나', '구육오다'].every((n) => r1.of(n)), r1.cards.map((c) => c.name).join(','))
    ok("N(C1): P 배지 '내 다른 회사 2곳 · 4일' (안 온 날·앞날 빼고)", r1.of('구육오가')?.sib === '내 다른 회사 2곳 · 4일', JSON.stringify(r1.of('구육오가')))
    ok("N(C1): Q 배지 '다른 회사 둘째596 2일' (짧은 이름)", r1.of('구육오나')?.sib === '다른 회사 둘째596 2일', JSON.stringify(r1.of('구육오나')))
    ok('N(C1): R(다른 회사 근무 없음)은 배지 없음', r1.of('구육오다') && r1.of('구육오다').sib === '', JSON.stringify(r1.of('구육오다')))
    ok('N(C1): 배지 설명(title)에 회사 전체 이름 · 날 수', /주식회사 둘째596 3일/.test(r1.of('구육오가')?.title ?? '') && /셋째596 1일/.test(r1.of('구육오가')?.title ?? ''), r1.of('구육오가')?.title)
    const anim = await n1.locator('[id^="app-"] [data-app-sib]').first().evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('배지 0.25초 톡', anim[0] === 'pop' && anim[1] === '0.25s', anim.join(' '))
    // 기록 줄 안 ('근무 … · 지원 …' 바로 옆)
    const inLine = await n1.locator('[id^="app-"] [data-app-sib]').first().evaluate((e) => { const p = e.parentElement; return p.tagName === 'P' && /지원/.test(p.textContent) })
    ok("휴대폰 카드: 배지가 기록 줄('· 지원 …') 안에", inLine)
    ok('360px: 옆으로 안 밀림 (지원자 탭)', await noSide(n1))
    const fit = await n1.locator('[id^="app-"] [data-app-sib]').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); const card = e.closest('.card').getBoundingClientRect(); return r.height <= 24 && r.right <= card.right + 0.5 }))
    ok('360px: 배지 한 줄 · 카드 안', fit.length === 2 && fit.every(Boolean), JSON.stringify(fit))
    if (SHOTS) {
      await n1.locator('[id^="app-"] [data-app-sib]').first().scrollIntoViewIfNeeded()
      await n1.waitForTimeout(300)
      await n1.screenshot({ path: `${SHOTS}/apps-sib.png` })
    }
    // 움직임 줄이기: 톡 없음
    const n1r = await mk(N, { company: C1, reduce: true })
    await seeApps(n1r)
    const animR = await n1r.locator('[id^="app-"] [data-app-sib]').first().evaluate((e) => getComputedStyle(e).animationName)
    ok('움직임 줄이기: 배지 톡 없음', animR === 'none', animR)
    // 넓은 화면 표: 기록 칸 아래
    const nw = await mk(N, { company: C1, wide: true })
    const rw = await seeApps(nw)
    ok("넓은 화면 표: P '내 다른 회사 2곳 · 4일' · Q '다른 회사 둘째596 2일' · R 없음", rw.row('구육오가')?.sib === '내 다른 회사 2곳 · 4일' && rw.row('구육오나')?.sib === '다른 회사 둘째596 2일' && rw.row('구육오다')?.sib === '', JSON.stringify(rw.rows.slice(0, 6)))

    // ── 2. 회사를 둘째(C2)로 바꿔 보면: 둘째 공고 JB에서 P 지원 → 지금 회사(C2)는 빠지고 셋째만 (C1 근무 없음) ──
    const n2 = await mk(N, { company: C2 })
    const r2 = await seeApps(n2, JB)
    ok("N(C2) 둘째 공고: P 배지 '다른 회사 셋째596 1일' (지금 회사 빼고)", r2.of('구육오가')?.sib === '다른 회사 셋째596 1일', JSON.stringify(r2.cards))
    ok('N(C2) 둘째 공고: Q(둘째에서만 일함)는 배지 없음', r2.of('구육오나') && r2.of('구육오나').sib === '', JSON.stringify(r2.of('구육오나')))

    // ── 3. 자료 분리 ──
    // K: C1만 맡은 관리자 → 배지·다른 회사 이름 없음
    const k = await mk(K, { company: C1 })
    const rk = await seeApps(k)
    ok('K(C1만): 지원자 카드는 보임 · 배지 없음', rk.cards.length >= 3 && !rk.html.includes('data-app-sib'), rk.cards.length)
    ok('K(C1만): 다른 회사 이름(둘째596·셋째596) 안 보임', !rk.html.includes('둘째596') && !rk.html.includes('셋째596'))
    // K가 다른 회사 쿠키(hw_company=C2)를 넣어도 같음
    const k2 = await mk(K, { company: C2 })
    const rk2 = await seeApps(k2)
    ok('K + 다른 회사 쿠키: 배지·이름 없음', !rk2.html.includes('data-app-sib') && !rk2.html.includes('둘째596') && !rk2.html.includes('셋째596'))
    // M: C1·C2 관리자 → 둘째만 (셋째는 안 보임)
    const m = await mk(M, { company: C1 })
    const rm = await seeApps(m)
    ok("M(C1·C2): P 배지 '다른 회사 둘째596 3일' (셋째 빼고)", rm.of('구육오가')?.sib === '다른 회사 둘째596 3일', JSON.stringify(rm.of('구육오가')))
    ok('M(C1·C2): 셋째596 이름 어디에도 없음', !rm.html.includes('셋째596'))
    // 최고 관리자 A: 소속 회사만 (둘러보는 회사는 'super' → 배지 없음)
    const a = await mk(A, { company: C1 })
    const ra = await seeApps(a)
    const listText = await a.locator('[id^="app-"]').evaluateAll((els) => els.map((e) => e.textContent).join(' '))
    ok('최고 관리자(C1): 둘러보기 회사(둘째·셋째) 근무 배지 없음 · 카드에 그 회사 이름 없음', !ra.html.includes('data-app-sib') && !listText.includes('596 ') && !listText.includes('셋째596') && !listText.includes('둘째596'))
    // 최고 관리자가 둘째 공고(둘러보기)를 보면: 소속 회사(C1) 근무만 셈 → P·Q는 C1 근무 없음 → 배지 없음
    const a2 = await mk(A, { company: C2 })
    const ra2 = await seeApps(a2, JB)
    ok('최고 관리자(둘째 둘러보기): 셋째(둘러보기) 근무 배지 없음 · 이름 없음', !(ra2.of('구육오가')?.sib ?? '').includes('셋째') && !(await a2.locator('[id^="app-"]').evaluateAll((els) => els.map((e) => e.textContent).join(' '))).includes('셋째596'), JSON.stringify(ra2.cards))
    // 근무자 본인 화면에는 배지 없음 (지원 화면)
    const w = await mk(P)
    await w.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
    const wHtml = await w.content()
    ok('근무자 P 공고 화면: 배지·다른 회사 근무 안내 없음', !wHtml.includes('data-app-sib') && !wHtml.includes('내 다른 회사'))

    // ── 4. 디자인 · 지원자 카드 머리 두 줄: 1줄 이름 ··· 상태 / 2줄 레벨·나이·배지 ──
    await seeApps(n1)
    const heads = await n1.locator('[id^="app-"].card').evaluateAll((cs) =>
      cs.map((c) => {
        const head = c.querySelector('[data-app-head]')
        const name = head?.querySelector('a[href^="/admin/workers/"]')
        const st = head?.querySelector('.badge')
        if (!head || !name || !st) return { ok: false, why: 'no head' }
        const n = name.getBoundingClientRect(), b = st.getBoundingClientRect(), h = head.getBoundingClientRect(), card = c.getBoundingClientRect()
        const meta = c.querySelector('[data-app-meta]')
        return {
          name: name.textContent.trim(),
          status: st.textContent.trim(),
          ok: Math.abs((n.top + n.bottom) / 2 - (b.top + b.bottom) / 2) < 6 && h.height <= 30 && b.right <= card.right - 8 && b.right > card.right - 40,
          meta: meta ? meta.textContent.replace(/\s+/g, ' ').trim() : '',
          metaBelow: !meta || getComputedStyle(meta).display === 'none' || meta.getBoundingClientRect().top >= h.bottom - 1,
        }
      }),
    )
    ok('360px: 모든 카드에서 상태 배지가 이름과 같은 줄 · 카드 오른쪽 끝', heads.length >= 4 && heads.every((x) => x.ok), JSON.stringify(heads.filter((x) => !x.ok)))
    ok("360px: 레벨·나이는 둘째 줄 ('Lv.1 만 27세')", heads.filter((x) => x.name.startsWith('구육')).every((x) => x.metaBelow && /Lv\.\d/.test(x.meta) && /만 \d+세/.test(x.meta)), JSON.stringify(heads.map((x) => x.meta)))
    ok('지원자 카드 상태 글 그대로 (확정 대기)', heads.filter((x) => x.name.startsWith('구육')).every((x) => x.status === '확정 대기'), heads.map((x) => x.status).join(','))
    ok('처음 볼 때는 상태 톡 없음 (방금 바꾼 카드만)', (await n1.locator('[data-app-status="new"]').count()) === 0)
    if (SHOTS) {
      await n1.locator('[id^="app-"].card', { hasText: '구육오가' }).first().scrollIntoViewIfNeeded()
      await n1.screenshot({ path: `${SHOTS}/apps-head.png` })
    }
    // 확정을 누르면 그 카드 상태만 0.25초 톡
    const rCard = n1.locator('[id^="app-"].card', { hasText: '구육오다' }).first()
    const rId = await rCard.getAttribute('id')
    const btn = rCard.locator('form button', { hasText: /^확정/ }).first()
    // 움직임 줄이기 화면은 미리 열어 둠 (방금 = 1분 안이라 늦지 않게)
    const r1r = await mk(N, { company: C1, reduce: true })
    const t0 = Date.now()
    // ✏️ 정기 개선 12/18 21:35: 같은 버튼을 손잡이로 잡아 둠 — 오전 9시가 지나 '이미 시작 · 확정?'으로 글이 바뀌면
    //    /^확정/ 찾기가 버튼을 놓쳐 두 번째 누름을 못 했음 (예전: btn.click() → btn.innerText() → btn.click())
    const bh = await btn.elementHandle()
    await bh.click()
    await n1.waitForTimeout(400)
    // 인원이 다 찬 공고면 한 번 더 확인 (같은 버튼)
    if (/다 찼|확정\?/.test(await bh.innerText().catch(() => ''))) await bh.click()
    // 대기가 남아 있으면 '확정' 칸은 접혀 있음 → 칸 제목에 '방금 1명' 톡
    await n1.waitForFunction(() => !!document.querySelector('details[data-app-group="확정"] [data-app-group-new]'), null, { timeout: 15000 }).catch(() => {})
    const gNew = await n1.locator('details[data-app-group="확정"] [data-app-group-new]').first().evaluate((e) => ({ t: e.textContent.replace(/\s+/g, ' ').trim(), anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration, cls: e.className })).catch(() => null)
    ok("확정 누름 → 접힌 '확정' 칸 제목에 '방금 1명' (초록 · 0.25초 톡)", gNew && gNew.t === '방금 1명' && gNew.anim === 'pop' && gNew.dur === '0.25s' && /emerald/.test(gNew.cls), JSON.stringify(gNew))
    ok("'대기' 칸에서는 그 카드가 빠짐", (await n1.locator(`[data-app-group="대기"] #${rId}`).count()) === 0)
    if (SHOTS) {
      await n1.locator('details[data-app-group="확정"]').first().scrollIntoViewIfNeeded()
      await n1.screenshot({ path: `${SHOTS}/apps-group-new.png` })
    }
    // 칸을 펼치면 그 카드 상태가 톡
    await n1.locator('details[data-app-group="확정"] > summary').first().click()
    await n1.waitForFunction((id) => document.querySelector(`#${id} [data-app-head] .badge`)?.textContent.trim() === '확정', rId, { timeout: 15000 }).catch(() => {})
    const rSt = await n1.locator(`#${rId} [data-app-head] .badge`).first().evaluate((e) => ({ t: e.textContent.trim(), mark: e.getAttribute('data-app-status'), anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration }))
    ok("확정 누름 → 그 카드 상태 '확정' · 0.25초 톡", rSt.t === '확정' && rSt.mark === 'new' && rSt.anim === 'pop' && rSt.dur === '0.25s', JSON.stringify(rSt))
    ok('다른 카드 상태는 톡 없음', (await n1.locator('[data-app-status="new"]').count()) === 1)
    await seeApps(r1r)
    console.log(`(확정 누른 뒤 ${Math.round((Date.now() - t0) / 1000)}초)`)
    const gR = await r1r.locator('details[data-app-group="확정"] [data-app-group-new]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => 'missing')
    ok("움직임 줄이기: '방금 1명'은 보이고 톡 없음", gR === 'none', gR)
    await r1r.locator('details[data-app-group="확정"] > summary').first().click()
    await r1r.locator(`#${rId} [data-app-head] .badge`).first().waitFor({ timeout: 10000 }).catch(() => {})
    const rStR = await r1r.locator(`#${rId} [data-app-head] .badge`).first().evaluate((e) => [e.getAttribute('data-app-status'), getComputedStyle(e).animationName]).catch(() => ['missing', ''])
    ok('움직임 줄이기: 방금 확정한 카드도 톡 없음', rStR[0] === 'new' && rStR[1] === 'none', rStR.join(' '))
    ok('360px: 옆으로 안 밀림 (확정 뒤)', await noSide(n1))
    if (SHOTS) {
      await n1.locator(`#${rId}`).scrollIntoViewIfNeeded()
      await n1.screenshot({ path: `${SHOTS}/apps-decided.png` })
    }

    ok('자바스크립트 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, e.message.slice(0, 300))
  } finally {
    await b.close()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})()
