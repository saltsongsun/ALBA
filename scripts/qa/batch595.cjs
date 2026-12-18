// 묶음 595 (정기 개선 2026-12-18 12:35 KST)
// 기능 · 근무자 명단(관리자): 내가 함께 맡은 다른 회사에서 일한 사람 — 거르기 칩 '내 다른 회사에서 일함' + 줄 배지
//   '다른 회사 둘째595 2일' / '내 다른 회사 2곳 · 4일' (출근한 날만 · 오늘까지 · 안 온 날·앞날은 안 셈 · 회사는 짧은 이름)
// 자료 분리 점검 42:
//   이 회사만 맡은 관리자 · 최고 관리자(소속 아닌 회사)에겐 칩·배지·회사 이름이 안 보임 · ?f=sib 를 직접 넣어도 무시(전체 명단 그대로)
//   두 회사만 함께 맡은 관리자는 그 회사만 (같은 사람이 일한 셋째 회사는 안 보임) · 회사를 바꿔 보면 지금 회사는 빠짐
// 디자인 · 관리자 '더보기': 칸마다 한 줄 설명 · 홀수 묶음 마지막 칸은 두 칸 너비(빈 칸 없음) · 칸이 0.025초씩 차례로 0.2초 올라옴
//   가입 신청이 있으면 회사 설정 줄은 빨간 '가입 신청 n명 기다려요' · 움직임 줄이기면 그대로 나타남
// node scripts/qa/batch595.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5950000 + n).toString(16).padStart(12, '0')}`
// C2·C3: 둘째·셋째 회사 · N: C1·C2·C3 관리자 · M: C1·C2 관리자(둘째 대표) · K: C1만 · P·Q·R: 근무자 · X: C2 가입 신청자
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const [N, M, K, X] = [1, 2, 3, 4].map((n) => id('aaaaaaaa', n))
const [P, Q, R] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const [JB, JC] = [1, 2].map((n) => id('cccccccc', n))
const APPS = [1, 2, 3].map((n) => id('11111111', n))
const ATT = Array.from({ length: 9 }, (_, i) => id('eeeeeeee', i + 1))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  for (const [co, name, code] of [[C2, '주식회사 둘째595', 'ZZZZ5951'], [C3, '셋째595', 'ZZZZ5952']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  for (const [uid, name, phone] of [[N, '세회사595', '01059500001'], [M, '두회사595', '01059500002'], [K, '한회사595', '01059500003'], [X, '신청자595', '01059500004']]) {
    await rest('users', 'POST', { ...ua, id: uid, name, phone, is_super: false })
  }
  const members = [[C1, N, 'admin'], [C2, N, 'admin'], [C3, N, 'owner'], [C1, M, 'admin'], [C2, M, 'owner'], [C1, K, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  await rest('company_join_requests', 'POST', { company_id: C2, user_id: X, created_at: at })
  for (const [uid, name, phone] of [[P, '오구오가', '01059500011'], [Q, '오구오나', '01059500012'], [R, '오구오다', '01059500013']]) {
    await rest('users', 'POST', { ...uw, id: uid, name, phone, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], created_at: new Date(Date.now() - 60e3).toISOString() })
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  const jobs = [
    [JB, C2, '주식회사 둘째595', '둘째회사 행사595', addDays(today, -20), addDays(today, 3)],
    [JC, C3, '셋째595', '셋째회사 행사595', addDays(today, -12), addDays(today, -12)],
  ]
  for (const [jid, co, cname, title, start, end] of jobs) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: cname }, title, status: 'open', start_date: start, end_date: end, start_time: '10:00:00', end_time: '14:00:00', headcount: 3, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
  }
  const [fb] = await rest(`jobs?id=eq.${JB}`)
  const [fc] = await rest(`jobs?id=eq.${JC}`)
  for (const [aid, jid, co, uid, full] of [[APPS[0], JB, C2, P, fb], [APPS[1], JC, C3, P, fc], [APPS[2], JB, C2, Q, fb]]) {
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: uid, name: uid === P ? '오구오가' : '오구오나' } })
  }
  // P: 둘째 3일(출근) + 1일(안 옴: 출근 기록 없음) + 앞날 1일(출근 시각이 있어도 안 셈) · 셋째 1일 → '내 다른 회사 2곳 · 4일'
  // Q: 둘째 2일 → '다른 회사 둘째595 2일' · R: 없음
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
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const seeRoster = async (p, qs = '') => {
    await p.goto(`${D}/admin/workers${qs}`, { waitUntil: 'networkidle' })
    const h1 = one(await p.locator('h1').first().innerText().catch(() => ''))
    const chip = p.locator('[data-filter-row] a', { hasText: '내 다른 회사에서 일함' })
    // 휴대폰 카드 목록의 줄 배지 (이름 → 배지 글)
    const badges = await p.locator('.lg\\:hidden .card').evaluateAll((cards) =>
      cards.map((c) => ({ name: (c.querySelector('a[href^="/admin/workers/"]')?.textContent ?? '').trim(), sib: (c.querySelector('[data-roster-sib]')?.textContent ?? '').replace(/\s+/g, ' ').trim(), title: c.querySelector('[data-roster-sib]')?.getAttribute('title') ?? '' })),
    )
    const of = (n) => badges.find((x) => x.name === n)
    return { h1, chip: await chip.count(), chipOn: (await chip.first().getAttribute('aria-current').catch(() => null)) === 'page', of, names: badges.map((x) => x.name), html: await p.content() }
  }

  try {
    // ── 1. 세 회사를 맡은 관리자 N · 지금 C1 ──
    const n1 = await mk(N, { company: C1 })
    const r1 = await seeRoster(n1)
    ok("N(C1): 거르기 칩 '내 다른 회사에서 일함'", r1.chip === 1)
    ok("N(C1): P 배지 '내 다른 회사 2곳 · 4일' (안 온 날·앞날 빼고)", r1.of('오구오가')?.sib === '내 다른 회사 2곳 · 4일', JSON.stringify(r1.of('오구오가')))
    ok("N(C1): Q 배지 '다른 회사 둘째595 2일' (짧은 이름)", r1.of('오구오나')?.sib === '다른 회사 둘째595 2일', JSON.stringify(r1.of('오구오나')))
    ok('N(C1): R(다른 회사 근무 없음)은 배지 없음', r1.of('오구오다') && r1.of('오구오다').sib === '', JSON.stringify(r1.of('오구오다')))
    ok('N(C1): 배지 설명(title)에 회사 전체 이름 · 날 수', /주식회사 둘째595 3일/.test(r1.of('오구오가')?.title ?? '') && /셋째595 1일/.test(r1.of('오구오가')?.title ?? ''), r1.of('오구오가')?.title)
    const anim = await n1.locator('[data-roster-sib]').first().evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('배지 0.25초 톡', anim[0] === 'pop' && anim[1] === '0.25s', anim.join(' '))
    ok('360px: 옆으로 안 밀림 (명단)', await noSide(n1))
    const fit = await n1.locator('.lg\\:hidden [data-roster-sib]').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); const card = e.closest('.card').getBoundingClientRect(); return r.height <= 24 && r.right <= card.right + 0.5 }))
    ok('360px: 배지 한 줄 · 카드 안', fit.length >= 2 && fit.every(Boolean), JSON.stringify(fit))
    if (SHOTS) await n1.screenshot({ path: `${SHOTS}/roster-sib.png` })

    // ?f=sib → P·Q만 · 칩 고름 표시
    const r2 = await seeRoster(n1, '?f=sib')
    ok('N(C1) ?f=sib: P·Q 두 사람만', r2.names.length === 2 && r2.names.includes('오구오가') && r2.names.includes('오구오나'), r2.names.join(','))
    ok("N(C1) ?f=sib: 제목 '근무자 2명' · 칩 고름(aria-current)", r2.h1.includes('근무자 2명') && r2.chipOn, r2.h1)
    ok('360px: 옆으로 안 밀림 (?f=sib)', await noSide(n1))
    if (SHOTS) await n1.screenshot({ path: `${SHOTS}/roster-sib-filter.png` })
    // 정렬을 바꿔도 거르기 유지
    const sortHref = await n1.locator('[data-filter-row] a', { hasText: '내 다른 회사에서 일함' }).first().getAttribute('href')
    ok('칩 주소: /admin/workers?f=sib', sortHref === '/admin/workers?f=sib', sortHref)
    const r2s = await seeRoster(n1, '?f=sib&s=name')
    ok('?f=sib&s=name: 이름 순으로도 두 사람', r2s.names.join(',') === '오구오가,오구오나', r2s.names.join(','))

    // ── 2. 회사를 둘째(C2)로 바꿔 보면: 지금 회사(C2)는 빠지고 셋째만 ──
    const n2 = await mk(N, { company: C2 })
    const r3 = await seeRoster(n2)
    ok("N(C2): P 배지 '다른 회사 셋째595 1일'", r3.of('오구오가')?.sib === '다른 회사 셋째595 1일', JSON.stringify(r3.of('오구오가')))
    ok('N(C2): Q(둘째에서만 일함)는 배지 없음', r3.of('오구오나') && r3.of('오구오나').sib === '', JSON.stringify(r3.of('오구오나')))

    // ── 3. 자료 분리 ──
    // K: C1만 맡은 관리자 → 칩·배지·다른 회사 이름 없음 · ?f=sib 무시
    const k = await mk(K, { company: C1 })
    const rk = await seeRoster(k)
    ok('K(C1만): 칩 없음 · 배지 없음', rk.chip === 0 && !rk.html.includes('data-roster-sib'))
    ok('K(C1만): 다른 회사 이름(둘째595·셋째595) 안 보임', !rk.html.includes('둘째595') && !rk.html.includes('셋째595'))
    const rk2 = await seeRoster(k, '?f=sib')
    ok('K(C1만): ?f=sib 직접 넣어도 무시 (전체 명단 그대로)', rk2.h1 === rk.h1 && rk2.names.length === rk.names.length && rk2.names.includes('오구오다'), `${rk2.h1} / ${rk.h1}`)
    // K가 다른 회사 쿠키(hw_company=C2)를 넣어도 같음
    const k2 = await mk(K, { company: C2 })
    const rk3 = await seeRoster(k2, '?f=sib')
    ok('K + 다른 회사 쿠키: 칩·배지·이름 없음', rk3.chip === 0 && !rk3.html.includes('data-roster-sib') && !rk3.html.includes('셋째595'))
    // M: C1·C2 관리자 → 둘째만 (셋째는 안 보임)
    const m = await mk(M, { company: C1 })
    const rm = await seeRoster(m)
    ok("M(C1·C2): P 배지 '다른 회사 둘째595 3일' (셋째 빼고)", rm.of('오구오가')?.sib === '다른 회사 둘째595 3일', JSON.stringify(rm.of('오구오가')))
    ok('M(C1·C2): 셋째595 이름 어디에도 없음', !rm.html.includes('셋째595'))
    // 최고 관리자 A: 소속 회사만 (둘러보는 회사는 'super' → 칩·배지 없음)
    const a = await mk(A, { company: C1 })
    const ra = await seeRoster(a)
    // (최고 관리자는 회사 고르기에 모든 회사 이름이 원래 보임 → 명단 칸만 봄)
    const listText = async (p) => p.locator('.lg\\:hidden.stagger, table').evaluateAll((els) => els.map((e) => e.textContent).join(' '))
    ok('최고 관리자(C1): 둘러보기 회사(둘째·셋째) 근무는 칩·배지 없음 · 명단에 그 회사 이름 없음', ra.chip === 0 && !ra.html.includes('data-roster-sib') && !(await listText(a)).includes('셋째595'))
    const a2 = await mk(A, { company: C2 })
    const ra2 = await seeRoster(a2, '?f=sib')
    // 둘러보는 회사(둘째)에서도 '다른 회사'는 본인이 소속된 회사(C1)만 — 둘러보기 회사(셋째)는 이름도 안 나옴 · P·Q는 C1 근무가 없어 배지 없음
    const lt2 = await listText(a2)
    // ?f=sib → 본인 소속 회사(C1)에서 일한 사람만 (P·Q는 C1 근무 없음 → 안 보임) · 배지는 C1 한 곳만
    const sibTexts = await a2.locator('.lg\\:hidden [data-roster-sib]').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()))
    ok('최고 관리자(둘째 둘러보기) ?f=sib: 소속 회사(C1)에서 일한 사람만 · 배지는 그 회사 한 곳 · 둘러보기 회사(셋째) 없음', ra2.chipOn && ra2.names.length >= 1 && !ra2.names.includes('오구오가') && !ra2.names.includes('오구오나') && sibTexts.length === ra2.names.length && sibTexts.every((t) => t.startsWith('다른 회사 ') && !t.includes('595')) && !lt2.includes('셋째595'), `${ra2.names.length}명 ${sibTexts.join(' / ')}`)

    // ── 4. 더보기: 한 줄 설명 · 두 칸 너비 · 차례로 올라옴 ──
    const more = async (p) => {
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      await p.locator('[data-admin-tabbar] button').last().click()
      await p.locator('[data-admin-more] li').first().waitFor({ timeout: 5000 }).catch(() => {})
      await p.waitForTimeout(400)
      return p.locator('[data-admin-more] li').evaluateAll((els) =>
        els.map((e) => ({
          text: e.innerText.trim(),
          group: e.hasAttribute('data-super-group'),
          worker: !!e.querySelector('[data-to-worker]'),
          wide: e.hasAttribute('data-more-wide'),
          w: Math.round(e.getBoundingClientRect().width),
          hint: e.querySelector('[data-more-hint]')?.textContent ?? null,
          hintFits: (() => { const h = e.querySelector('[data-more-hint]'); return !h || (h.scrollWidth <= h.clientWidth + 1 && h.getBoundingClientRect().height <= 18) })(),
          hintColor: e.querySelector('[data-more-hint]')?.className.match(/text-(rose|mute|brand)-?[0-9]*/)?.[0] ?? '',
          anim: getComputedStyle(e).animationName,
          dur: getComputedStyle(e).animationDuration,
          delay: getComputedStyle(e).animationDelay,
        })),
      )
    }
    const tiles = (list) => list.filter((x) => !x.group && !x.worker)
    const mN = await more(n1)
    const tN = tiles(mN)
    ok('N 더보기: 기본 메뉴 5칸 모두 한 줄 설명', tN.length === 5 && tN.every((x) => x.hint), tN.map((x) => x.hint).join(' / '))
    ok("N 더보기: 설명 글 ('이번 주 시간 보기' · '급여 지급 · 원천세' · '견적 · 대금 · 계산서' · '계약서 · 서명 현황' · '회사 정보 · 관리자')", tN.map((x) => x.hint).join('|') === '이번 주 시간 보기|급여 지급 · 원천세|견적 · 대금 · 계산서|계약서 · 서명 현황|회사 정보 · 관리자', tN.map((x) => x.hint).join('|'))
    ok('N 더보기: 360px에서 설명이 잘리지 않고 한 줄', tN.every((x) => x.hintFits), JSON.stringify(tN.map((x) => x.hintFits)))
    ok("N 더보기: 마지막 '회사 설정'만 두 칸 너비 (빈 칸 없음)", tN[4].wide && tN.slice(0, 4).every((x) => !x.wide) && tN[4].w > tN[0].w * 1.8, tN.map((x) => x.w).join(','))
    ok('N 더보기: 칸 0.2초 올라옴 · 0.025초씩 차례로', tN.every((x) => x.anim === 'rise' && x.dur === '0.2s') && tN.map((x) => x.delay).join(',') === '0s,0.025s,0.05s,0.075s,0.1s', tN.map((x) => `${x.anim} ${x.dur} ${x.delay}`).join(' | '))
    ok('N 더보기: 첫 줄은 메뉴 이름 그대로', tN.map((x) => x.text.split('\n')[0]).join(',') === '주간 근무 · 주휴,정산 · 신고자료,외주,서류,회사 설정', tN.map((x) => x.text.split('\n')[0]).join(','))
    ok('360px: 더보기 옆으로 안 밀림', await noSide(n1))
    if (SHOTS) await n1.screenshot({ path: `${SHOTS}/more.png` })

    // M: 둘째 대표 + 가입 신청 1명 → 회사 설정 줄 '가입 신청 1명 기다려요' (빨간 글씨)
    const m2 = await mk(M, { company: C2 })
    const mM = tiles(await more(m2))
    const set = mM.find((x) => x.text.startsWith('회사 설정'))
    ok("M(둘째 대표): 회사 설정 줄 '가입 신청 1명 기다려요' · 빨간 글씨", set?.hint === '가입 신청 1명 기다려요' && set?.hintColor === 'text-rose-600', `${set?.hint} ${set?.hintColor}`)
    ok('M(둘째 대표): 넓은 칸이라 설명이 잘리지 않음', set?.wide && set?.hintFits)
    if (SHOTS) await m2.screenshot({ path: `${SHOTS}/more-join.png` })
    // M이 C1(대표 아님)으로 보면 가입 신청 수 없음 (회사마다 따로)
    const mC1 = tiles(await more(m))
    ok("M(C1·대표 아님): 회사 설정 줄은 '회사 정보 · 관리자' (둘째 가입 신청 안 보임)", mC1.find((x) => x.text.startsWith('회사 설정'))?.hint === '회사 정보 · 관리자')

    // 최고 관리자: 운영 묶음 — 묶음마다 홀수면 마지막 칸만 두 칸 너비
    const mA = await more(a)
    const gi = mA.findIndex((x) => x.group)
    const g1 = mA.slice(0, gi).filter((x) => !x.worker), g2 = mA.slice(gi + 1).filter((x) => !x.worker)
    const wideOk = (g) => g.every((x, i) => x.wide === (i === g.length - 1 && g.length % 2 === 1))
    ok('최고 관리자 더보기: 묶음마다 홀수일 때만 마지막 칸 두 칸 너비', gi > 0 && wideOk(g1) && wideOk(g2), `${g1.length}/${g2.length} ${mA.map((x) => (x.wide ? 'W' : '.')).join('')}`)
    ok('최고 관리자 더보기: 운영 묶음 칸도 한 줄 설명', g2.length >= 3 && g2.every((x) => x.hint && x.hintFits), g2.map((x) => x.hint).join(' / '))
    ok("최고 관리자 더보기: 이름표 '운영 · 최상위 관리자' 그대로 (설명 없음)", mA[gi].text === '운영 · 최상위 관리자')
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/more-super.png` })

    // 움직임 줄이기: 올라옴 없음
    const rd = await mk(N, { company: C1, reduce: true })
    const mR = tiles(await more(rd))
    ok('움직임 줄이기: 칸 올라옴 없음', mR.length === 5 && mR.every((x) => x.anim === 'none'), mR.map((x) => x.anim).join(','))
    const rr = await seeRoster(rd)
    const ra3 = await rd.locator('[data-roster-sib]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '')
    ok('움직임 줄이기: 명단 배지 톡 없음 (글은 그대로)', ra3 === 'none' && rr.of('오구오가')?.sib === '내 다른 회사 2곳 · 4일', ra3)

    // 어두운 화면: 더보기 설명 글이 배경과 구분됨
    const dk = await mk(N, { company: C1 })
    await dk.emulateMedia({ colorScheme: 'dark' })
    await more(dk)
    ok('어두운 화면: 더보기 옆으로 안 밀림', await noSide(dk))
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    // 치우기
    for (const x of ATT) await rest(`attendance?id=eq.${x}`, 'DELETE')
    for (const x of APPS) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of [JB, JC]) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    await rest(`company_join_requests?company_id=eq.${C2}&user_id=eq.${X}`, 'DELETE')
    for (const u of [N, M, K, X, P, Q, R]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const co of [C2, C3]) await rest(`companies?id=eq.${co}`, 'DELETE')
    const left = [
      ...((await rest(`jobs?id=in.(${JB},${JC})`)) ?? []),
      ...((await rest(`users?id=in.(${N},${M},${K},${X},${P},${Q},${R})`)) ?? []),
      ...((await rest(`companies?id=in.(${C2},${C3})`)) ?? []),
      ...((await rest(`attendance?id=in.(${ATT.join(',')})`)) ?? []),
      ...((await rest(`applications?id=in.(${APPS.join(',')})`)) ?? []),
      ...((await rest(`company_join_requests?company_id=eq.${C2}`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
