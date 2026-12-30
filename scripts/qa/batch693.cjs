// 기능 · 여러 회사 함께 쓰기 — 회사 설정 '가입 신청' 줄에 '함께한 기록' 칩: 승인 전에 아는 사람인지 확인하기 쉽게
//   이 회사 근무 n일 (출근한 날만 · 같은 날 한 번 · 오늘까지) · 내 다른 회사 관리자 (한 곳 이름 / 'n곳') · 내 다른 회사 근무 (지원자 탭과 같은 배지)
//   기록이 하나도 없으면 회색 '앱에서 함께한 기록 없음' + 승인 두 번째 누름 글자 '그래도 승인?' (서버 승인 규칙은 그대로)
//   다른 회사는 내가 소속된 곳만 (소속 안 된 회사의 관리자·근무는 안 셈) · 최고 관리자로 둘러보면 다른 회사 기록 없음 · 대표 아닌 관리자는 예전처럼 신청 칸 없음
// 디자인 · 칩 톡 0.2초 · 방금(10분 안) 합류한 관리자 줄 '✓ 방금 합류' 톡 + 테두리 한 번 퍼짐(0.3초) · 어제 합류는 예전처럼 '새로'
//   움직임 줄이기: 움직임 없음 · 360px 옆으로 안 밀림 · 칩 줄은 버튼 아래 한 줄
// 정기 개선 2026-12-30 12:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').replace(/\s*·\s*/g, ' · ').trim()

const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const O = 'aaaaaaaa-0000-4000-8000-000000000693' // 대표 관리자 (본사693 대표 · 둘째693·셋째693 관리자)
const M1 = 'aaaaaaaa-0000-4000-8000-000000006935' // 방금 합류한 관리자
const M2 = 'aaaaaaaa-0000-4000-8000-000000006936' // 어제 합류한 관리자
const R1 = 'bbbbbbbb-0000-4000-8000-000000006931' // 이 회사에서 일함
const R2 = 'bbbbbbbb-0000-4000-8000-000000006932' // 둘째693 관리자
const R3 = 'bbbbbbbb-0000-4000-8000-000000006933' // 둘째693에서 일함 (+ 남의693에서도 — 안 보여야)
const R4 = 'bbbbbbbb-0000-4000-8000-000000006934' // 기록 없음 (남의693 관리자·근무 — 안 보여야)
const R5 = 'bbbbbbbb-0000-4000-8000-000000006937' // 둘째693·셋째693 관리자 + 셋째693에서 일함
const CH = '99999999-0000-4000-8000-000000006931' // 지금 회사 (본사693)
const CS = '99999999-0000-4000-8000-000000006932' // 내 다른 회사 (둘째693)
const CT = '99999999-0000-4000-8000-000000006934' // 내 다른 회사 (셋째693)
const CX = '99999999-0000-4000-8000-000000006933' // 내가 소속 안 된 회사 (남의693)
const J = 'cccccccc-0000-4000-8000-000000000003'
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const USERS = [O, M1, M2, R1, R2, R3, R4, R5]
const COS = [CH, CS, CT, CX]

;(async () => {
  const at = new Date(Date.now() - 864e5 * 5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  for (const [co, name, code] of [[CH, '주식회사 본사693', 'HQ6931ZZ'], [CS, '둘째693', 'SB6932ZZ'], [CT, '셋째693', 'TH6934ZZ'], [CX, '남의693', 'OT6933ZZ']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  for (const [uid, name] of [[O, '대표693'], [M1, '방금693'], [M2, '어제693']]) await rest('users', 'POST', { ...ua, id: uid, name, phone: null, is_super: false })
  for (const [uid, name] of [[R1, '일한693'], [R2, '관리693'], [R3, '옆회사693'], [R4, '처음693'], [R5, '두곳693']]) {
    await rest('users', 'POST', { ...uw, id: uid, name, phone: null, emergency_phone: null, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], is_super: false, created_at: at })
  }
  const mem = [
    [CH, O, 'owner', at], [CS, O, 'admin', at], [CT, O, 'admin', at],
    [CH, M1, 'admin', new Date(Date.now() - 2 * 60e3).toISOString()], [CH, M2, 'admin', new Date(Date.now() - 864e5).toISOString()],
    [CS, R2, 'admin', at], [CS, R5, 'admin', at], [CT, R5, 'owner', at], [CX, R4, 'owner', at],
  ]
  for (const [co, uid, role, ca] of mem) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: ca })
  for (const [i, uid] of [R1, R2, R3, R4, R5].entries()) await rest('company_join_requests', 'POST', { company_id: CH, user_id: uid, created_at: new Date(Date.now() - (i + 1) * 3600e3).toISOString() })
  // 출근 기록: [회사, 사람, 날(오늘 기준), 출근했나]
  const att = [
    [CH, R1, -5, true], [CH, R1, -5, true], [CH, R1, -12, true], [CH, R1, -2, false], [CH, R1, 3, true], // 이 회사 2일 (같은 날 두 줄 · 출근 안 함 · 앞날은 빼기)
    [CS, R3, -3, true], [CS, R3, -4, true], [CS, R3, -6, true], // 둘째693 3일
    [CX, R3, -1, true], [CX, R3, -2, true], [CX, R4, -1, true], [CX, R4, -2, true], // 남의693 — 안 보여야
    [CT, R5, -7, true], // 셋째693 1일
  ]
  // 출근 기록은 공고의 회사로 묶이니 (실제 DB처럼) 회사마다 지난 공고 하나씩
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const JOB = {}
  for (const [i, [co, cname]] of [[CH, '주식회사 본사693'], [CS, '둘째693'], [CT, '셋째693'], [CX, '남의693']].entries()) {
    JOB[co] = `cccccccc-0000-4000-8000-${String(693000 + i).padStart(12, '0')}`
    await rest('jobs', 'POST', { ...jb, id: JOB[co], company_id: co, company: { company_name: cname }, title: `지난 행사693-${i}`, status: 'closed', start_date: kday(-14), end_date: kday(4), created_at: at })
  }
  const attIds = []
  for (const [i, [co, uid, n, came]] of att.entries()) {
    const id = `dddddddd-0000-4000-8000-${String(693000 + i).padStart(12, '0')}`
    const d = kday(n)
    await rest('attendance', 'POST', { id, company_id: co, job_id: JOB[co], user_id: uid, work_date: d, clock_in: came ? kst(d, '10:00') : null, clock_out: came ? kst(d, '14:00') : null, adj_in: null, adj_out: null, confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null })
    attIds.push(id)
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const row = (p, uid) => p.locator(`[data-join-req="${uid}"]`)
  const known = async (p, uid) =>
    row(p, uid).evaluate((r) => {
      const k = r.querySelector('[data-join-known]')
      const t = (s) => (r.querySelector(s)?.textContent ?? '').replace(/\s+/g, ' ').trim()
      return {
        state: k?.getAttribute('data-join-known') ?? null,
        here: t('[data-join-known-here]'),
        admin: t('[data-join-known-admin]'),
        adminTitle: r.querySelector('[data-join-known-admin]')?.getAttribute('title') ?? '',
        sib: t('[data-app-sib]'),
        none: t('[data-join-known-none]'),
        chips: k ? k.children.length : 0,
      }
    })
  const adminRow = (p, name) => p.locator('[data-admin-row]', { has: p.locator('b', { hasText: name }) })
  const approve = (p, uid) => row(p, uid).locator('form').nth(1).locator('button')
  try {
    // ── ① 대표 관리자 O · 지금 본사693 ──
    const p = await mk(O, { company: CH })
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    await row(p, R1).waitFor()
    const k1 = await known(p, R1)
    ok("이 회사에서 일한 사람: '이 회사 근무 2일' (같은 날 두 줄·출근 안 한 날·앞날 빼고)", k1.state === 'yes' && k1.here === '이 회사 근무 2일' && !k1.admin && !k1.sib && !k1.none, JSON.stringify(k1))
    const k2 = await known(p, R2)
    ok("내 다른 회사 관리자: '다른 회사 둘째693 관리자'", k2.state === 'yes' && k2.admin === '다른 회사 둘째693 관리자' && !k2.here && !k2.sib && !k2.none, JSON.stringify(k2))
    const k3 = await known(p, R3)
    ok("내 다른 회사에서 일함: '다른 회사 둘째693 3일' (남의693 근무는 안 셈)", k3.state === 'yes' && k3.sib === '다른 회사 둘째693 3일' && !k3.here && !k3.admin && !k3.none, JSON.stringify(k3))
    const k4 = await known(p, R4)
    ok("기록 없음: 회색 '앱에서 함께한 기록 없음' (남의693 관리자·근무는 안 보임)", k4.state === 'none' && k4.none === '앱에서 함께한 기록 없음' && !k4.here && !k4.admin && !k4.sib && k4.chips === 1, JSON.stringify(k4))
    const k5 = await known(p, R5)
    ok("두 회사 관리자: '내 다른 회사 2곳 관리자' + 설명에 두 이름 · '다른 회사 셋째693 1일'", k5.admin === '내 다른 회사 2곳 관리자' && k5.adminTitle.includes('둘째693') && k5.adminTitle.includes('셋째693') && k5.sib === '다른 회사 셋째693 1일' && !k5.none, JSON.stringify(k5))
    ok('내가 소속 안 된 회사 이름(남의693)은 화면에 없음', !(await p.locator('body').innerText()).includes('남의693'))
    const pop = await row(p, R1).locator('[data-join-known-here]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('기록 칩 톡 0.2초', pop[0] === 'pop' && pop[1] === '0.2s', pop.join(' '))
    // 줄 모양: 칩 줄은 버튼 아래 · 줄 안에 다 들어감 · 기다린 시간 줄은 그대로 한 줄
    const box = await row(p, R5).evaluate((r) => {
      const rr = r.getBoundingClientRect()
      const k = r.querySelector('[data-join-known]').getBoundingClientRect()
      const btn = r.querySelectorAll('form')[1].getBoundingClientRect()
      const chips = [...r.querySelectorAll('[data-join-known] > *')].map((c) => c.getBoundingClientRect())
      const w = r.querySelector('[data-join-req-waited]').parentElement
      return { below: k.top >= btn.bottom - 1, inside: chips.every((c) => c.left >= rr.left - 0.5 && c.right <= rr.right + 0.5), cut: chips.length && [...r.querySelectorAll('[data-join-known] > *')].some((c) => c.scrollWidth > c.clientWidth + 1), oneLine: w.getBoundingClientRect().height <= parseFloat(getComputedStyle(w).lineHeight) * 1.2 }
    })
    ok('칩 줄: 버튼 아래 · 줄 안 · 안 잘림 · 기다린 시간 한 줄', box.below && box.inside && !box.cut && box.oneLine, JSON.stringify(box))
    ok('360px 옆으로 안 밀림 (회사 설정)', await noSide(p))
    // 승인 두 번째 누름 글자
    await approve(p, R1).click()
    ok("기록 있으면 첫 누름: '승인?'", one(await approve(p, R1).innerText()) === '승인?', one(await approve(p, R1).innerText()))
    await approve(p, R4).click()
    ok("기록 없으면 첫 누름: '그래도 승인?'", one(await approve(p, R4).innerText()) === '그래도 승인?', one(await approve(p, R4).innerText()))
    if (SHOTS) {
      await p.waitForTimeout(400)
      const req = p.locator('[data-join-req]').first().locator('xpath=..')
      await req.scrollIntoViewIfNeeded()
      await p.waitForTimeout(300)
      await req.screenshot({ path: `${SHOTS}/693-join-known.png` })
    }
    // 방금 합류 · 새로
    const j1 = await adminRow(p, '방금693').evaluate((li) => {
      const bd = li.querySelector('[data-admin-new]')
      return { ring: li.hasAttribute('data-ring-once'), anim: getComputedStyle(li).animationName, just: li.hasAttribute('data-admin-just'), attr: bd?.getAttribute('data-admin-new'), text: (bd?.textContent ?? '').trim(), pop: getComputedStyle(bd).animationName }
    })
    ok("10분 안 합류: '✓ 방금 합류' · 줄 테두리 한 번 퍼짐", j1.ring && j1.anim === 'flash-ring' && j1.just && j1.attr === 'just' && j1.text === '✓ 방금 합류' && j1.pop === 'pop', JSON.stringify(j1))
    const j2 = await adminRow(p, '어제693').evaluate((li) => {
      const bd = li.querySelector('[data-admin-new]')
      return { ring: li.hasAttribute('data-ring-once'), just: li.hasAttribute('data-admin-just'), attr: bd?.getAttribute('data-admin-new'), text: (bd?.textContent ?? '').trim() }
    })
    ok("어제 합류: 예전처럼 '새로' · 테두리 없음", !j2.ring && !j2.just && j2.attr === '' && j2.text === '새로', JSON.stringify(j2))
    // 기록 없는 사람 승인 (두 번 누름) → 신청 줄 사라지고 관리자 목록에 '✓ 방금 합류'
    await approve(p, R4).click()
    await row(p, R4).waitFor({ state: 'detached', timeout: 15000 }).catch(() => {})
    const r4 = adminRow(p, '처음693')
    await r4.waitFor({ timeout: 15000 }).catch(() => {})
    ok('두 번 눌러 승인 → 신청 줄 사라짐', (await row(p, R4).count()) === 0)
    ok("승인한 사람 줄: '✓ 방금 합류' + 테두리 퍼짐", (await r4.getAttribute('data-ring-once')) === '' && one(await r4.locator('[data-admin-new]').innerText()) === '✓ 방금 합류')
    const [m4] = await rest(`company_members?company_id=eq.${CH}&user_id=eq.${R4}`)
    ok('(서버 그대로) 본사693 관리자로 들어감', m4?.role === 'admin', JSON.stringify(m4 ?? null))
    if (SHOTS) {
      await r4.scrollIntoViewIfNeeded()
      await p.waitForTimeout(50)
      const ul = r4.locator('xpath=..')
      await ul.screenshot({ path: `${SHOTS}/693-admin-just.png` })
    }
    ok('360px 옆으로 안 밀림 (승인 뒤)', await noSide(p))
    await p.context().close()

    // ── ② 움직임 줄이기 ──
    {
      const q = await mk(O, { company: CH, reduce: true })
      await q.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
      await row(q, R1).waitFor()
      const a1 = await row(q, R1).locator('[data-join-known-here]').evaluate((e) => getComputedStyle(e).animationName)
      const a2 = await adminRow(q, '방금693').evaluate((li) => [getComputedStyle(li).animationName, getComputedStyle(li.querySelector('[data-admin-new]')).animationName])
      ok('움직임 줄이기: 칩·방금 합류 배지·테두리 움직임 없음 (글자는 그대로)', a1 === 'none' && a2[0] === 'none' && a2[1] === 'none' && one(await adminRow(q, '방금693').locator('[data-admin-new]').innerText()) === '✓ 방금 합류', `${a1} ${a2.join(' ')}`)
      await q.context().close()
    }

    // ── ③ 다른 사람 눈: 대표 아닌 관리자는 신청 칸 자체가 없음 · 최고 관리자로 둘러보면 다른 회사 기록은 안 씀 ──
    {
      const q = await mk(M2, { company: CH })
      await q.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
      ok('대표 아닌 관리자: 가입 신청·기록 칩 없음 (예전 그대로)', (await q.locator('[data-join-req], [data-join-known]').count()) === 0)
      await q.context().close()
    }
    if (ua.is_super) {
      const q = await mk(A, { company: CH })
      await q.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
      await row(q, R1).waitFor({ timeout: 15000 }).catch(() => {})
      const s1 = await known(q, R1).catch(() => null)
      const s2 = await known(q, R2).catch(() => null)
      const s5 = await known(q, R5).catch(() => null)
      ok("최고 관리자로 둘러봄: 이 회사 근무는 보임 · 다른 회사 관리자·근무 칩 없음", s1?.here === '이 회사 근무 2일' && s2?.state === 'none' && !s2?.admin && s5 && !s5.admin && !s5.sib && (await q.locator('[data-join-req] [data-app-sib], [data-join-known-admin]').count()) === 0, JSON.stringify({ s1, s2, s5 }))
      await q.context().close()
    } else console.log('PASS  (기본 관리자가 최고 관리자가 아니라 둘러보기 확인 생략)')
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const id of attIds) await rest(`attendance?id=eq.${id}`, 'DELETE')
    for (let i = 0; i < 4; i++) await rest(`jobs?id=eq.cccccccc-0000-4000-8000-${String(693000 + i).padStart(12, '0')}`, 'DELETE')
    for (const co of COS) {
      await rest(`company_join_requests?company_id=eq.${co}`, 'DELETE')
      await rest(`company_members?company_id=eq.${co}`, 'DELETE')
    }
    for (const uid of USERS) {
      await rest(`company_join_requests?user_id=eq.${uid}`, 'DELETE')
      await rest(`company_members?user_id=eq.${uid}`, 'DELETE')
      await rest(`users?id=eq.${uid}`, 'DELETE')
    }
    for (const co of COS) await rest(`companies?id=eq.${co}`, 'DELETE')
    const left = [
      ...((await rest(`attendance?user_id=in.(${USERS.join(',')})`)) ?? []),
      ...((await rest(`company_members?user_id=in.(${USERS.join(',')})`)) ?? []),
      ...((await rest(`users?id=in.(${USERS.join(',')})`)) ?? []),
      ...((await rest(`companies?id=in.(${COS.join(',')})`)) ?? []),
      ...((await rest(`jobs?company_id=in.(${COS.join(',')})`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})()
