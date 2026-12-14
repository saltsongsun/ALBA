// ✏️ 새 파일 · 묶음 563 (정기 개선 2026-12-14 07:35)
// ① 여러 날 행사에서 확정 인원은 다 찼지만 자리가 남은 날 — 근무자에게도 보이게
//    · 공고 화면 인원 줄 '자리 남은 날 · M/D(요일) 1자리 · 외 n일' (지원할 수 있으면 누르면 지원 칸 #apply · 이미 지원했으면 '근무 가능한 날 바꾸기' #change-dates — ✏️ 2026-12-14 10:35, 예전: 이미 지원했으면 링크 없음)
//    · 지원 칸 날짜 칩 '1자리'(파랑) / '다 참'(흐리게) · 다 찬 날을 고르면 'M/D 자리가 다 찼어요' + '자리 남은 날만'
//    · 홈 공고 카드 '일부 날 모집중' + '내일 1자리 남음 +1일' (예전: '2/2명 확정' · '정원 마감 · 대기 접수') · '지원 가능만'에도 남음
//    · 안 보이는 경우: 덜 찬 공고(예전 '마감 임박') · 다 찬 공고 · 하루짜리 · 인원 미정 · 마감 · 지난 날만 빈 공고
// ② 관리자 지원자 탭 그날만 보기 '· n명 부족' (모자란 날만)
// ③ 톡 0.25초 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림 · 화면 오류 없음
// node scripts/qa/batch563.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5630000 + n).toString(16).padStart(12, '0')}`
const N = id('aaaaaaaa', 1), WK = id('bbbbbbbb', 90), WK2 = id('bbbbbbbb', 91)
const U = (n) => id('bbbbbbbb', n)
const JD = (n) => id('cccccccc', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kMin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }
const label = (d) => { const t = new Date(d + 'T00:00:00Z'); return `${t.getUTCMonth() + 1}/${t.getUTCDate()}(${'일월화수목금토'[t.getUTCDay()]})` }
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  // 자정 근처면 '오늘·내일'이 바뀌어 기록이 엇갈림 → 잠깐 기다림 (공고는 23:55에 끝남)
  while (kMin() < 20 || kMin() > 23 * 60 + 40) await new Promise((r) => setTimeout(r, 30000))
  const Y = kday(-1), T = kday(0), T1 = kday(1), T2 = kday(2), T3 = kday(3)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const nowIso = new Date().toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [], users = [], apps = []

  // 근무자 둘 (새 계정 · 다른 근무가 없어 겹침 거르기에 안 걸림) · 보통 관리자 N (C1)
  await rest('users', 'POST', { ...ub, id: WK, name: '자리보기563', phone: '01056300090', photo_at: nowIso, careers: [], created_at: '2026-09-01T00:00:00Z' })
  await rest('users', 'POST', { ...ub, id: WK2, name: '지원함563', phone: '01056300091', photo_at: nowIso, careers: [], created_at: '2026-09-01T00:00:00Z' })
  users.push(WK, WK2)
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자563', phone: '01056300001', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })

  // 가짜 DB는 지원을 함께 읽어 오지 않아서 공고에 applications(status, available_dates)를 넣어 둠 (홈) · 공고 화면은 지원 기록을 따로 읽음
  let un = 0
  const job = async (n, title, { start, end, headcount = 2, status = 'open', list = [], hidden = ['headcount_shown'] }) => {
    const jid = JD(n)
    const embed = list.map(([s, days]) => ({ status: s, available_dates: days }))
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: C1, company: { company_name: '주식회사 테스트' }, title, audience: 'worker', created_by: A, status, start_date: start, end_date: end, start_time: '00:10:00', end_time: '23:55:00', headcount, hidden_fields: hidden, pay_day: null, required_docs: [], applications: embed, attendance: [], created_at: at })
    jobs.push(jid)
    const [row] = await rest(`jobs?id=eq.${jid}`)
    for (const [s, days, who] of list) {
      const uid = who ?? U(++un)
      if (!who) {
        await rest('users', 'POST', { ...ub, id: uid, name: `지원자${un}`, phone: `010563001${String(un).padStart(2, '0')}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
        users.push(uid)
      }
      const aid = id('eeeeeeee', n * 10 + apps.length)
      await rest('applications', 'POST', { id: aid, job_id: jid, user_id: uid, company_id: C1, status: s, available_dates: days, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: row, user: { id: uid, name: `지원자${un}`, phone: '01000000000', photo_at: null, member_type: 'worker' } })
      apps.push(aid)
    }
    return row
  }
  const J1 = await job(1, '사흘 하루참563', { start: T1, end: T3, list: [['approved', null], ['approved', [T1]]] }) // T1 다 참 · T2·T3 1자리 → 'M/D 1자리 · 외 1일'
  const J2 = await job(2, '이틀 내일빔563', { start: T1, end: T2, list: [['approved', null], ['approved', [T2]]] }) // 내일만 1자리
  const JNF = await job(3, '사흘 덜참563', { start: T1, end: T3, headcount: 3, list: [['approved', null], ['approved', null]] }) // 전체로 1자리 남음 (예전 그대로)
  const JALL = await job(4, '사흘 다참563', { start: T1, end: T3, list: [['approved', null], ['approved', null]] }) // 모든 날 다 참
  const JONE = await job(5, '하루 다참563', { start: T1, end: T1, headcount: 1, list: [['approved', null]] }) // 하루짜리
  const JTBD = await job(6, '인원미정563', { start: T1, end: T3, hidden: ['headcount_shown', 'headcount_tbd'], list: [['approved', [T1]], ['approved', [T1]]] })
  const JCL = await job(7, '마감 하루참563', { start: T1, end: T3, status: 'closed', list: [['approved', null], ['approved', [T1]]] })
  const JPAST = await job(8, '지난날만 빔563', { start: Y, end: T1, list: [['approved', null], ['approved', [T, T1]]] }) // 어제만 빔 → 안 보임
  const JHID = await job(9, '인원숨김 하루참563', { start: T1, end: T3, hidden: [], list: [['approved', null], ['approved', [T1]]] }) // 인원을 안 보이게 한 공고 → 숫자는 안 보임 (지원 가능만에는 남음)
  // WK2는 J1에 이미 지원해 둠 (확정 인원 그대로)
  const apW2 = id('eeeeeeee', 999)
  await rest('applications', 'POST', { id: apW2, job_id: J1.id, user_id: WK2, company_id: C1, status: 'applied', available_dates: [T2, T3], position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: null, created_at: nowIso, job: J1, user: { id: WK2, name: '지원함563', phone: '01056300091', photo_at: nowIso, member_type: 'worker' } })
  apps.push(apW2)
  // 홈 카드의 내 지원 표시용 (가짜 DB는 공고에 넣어 둔 지원만 셈 → 확정 인원은 그대로 2)
  await rest(`jobs?id=eq.${J1.id}`, 'PATCH', { applications: [{ status: 'approved', available_dates: null }, { status: 'approved', available_dates: [T1] }, { status: 'applied', available_dates: [T2, T3] }] })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const seatLine = (p) => p.locator('[data-seat-open]')
  const card = (p, jid) => p.locator(`a.card-link[href="/jobs/${jid}"]`)

  try {
    // ── 1. 공고 화면: 사흘 하루참 ──
    const p = await mk(WK)
    await p.goto(`${D}/jobs/${J1.id}`, { waitUntil: 'networkidle' })
    await seatLine(p).waitFor({ timeout: 15000 }).catch(() => {})
    const sl = one(await seatLine(p).innerText().catch(() => ''))
    ok(`인원 줄 '자리 남은 날 · ${label(T2)} 1자리 · 외 1일'`, sl === `자리 남은 날 · ${label(T2)} 1자리 · 외 1일` && (await seatLine(p).getAttribute('data-seat-open')) === '2', sl)
    ok("'외 1일'은 한 덩어리 (줄 안 바뀜)", (await p.locator('[data-seat-more="1"].whitespace-nowrap').count()) === 1)
    ok('지원할 수 있으면 누르면 지원 칸 (#apply)', (await seatLine(p).getAttribute('href')) === '#apply')
    ok("예전 '2명 모집 · 2명 확정'은 그대로", one(await p.getByText('2명 모집 · 2명 확정').first().innerText().catch(() => '')).startsWith('2명 모집 · 2명 확정'))
    ok('인원 줄 톡 0.25초', (await anim(seatLine(p))) === 'pop 0.25s', await anim(seatLine(p)))
    // 지원 칸 날짜 칩
    const seatOf = (d) => p.locator(`[data-day="${d}"] [data-day-seats]`)
    const chips = [one(await seatOf(T1).innerText().catch(() => '')), one(await seatOf(T2).innerText().catch(() => '')), one(await seatOf(T3).innerText().catch(() => ''))]
    ok("날짜 칩: '다 참' · '1자리' · '1자리'", chips.join('/') === '다 참/1자리/1자리', chips.join('/'))
    ok("'1자리' 파랑 굵게 · '다 참' 흐리게", (await p.locator(`[data-day="${T2}"] [data-day-seats="1"].text-brand-600.font-bold`).count()) === 1 && (await p.locator(`[data-day="${T1}"] [data-day-seats="0"].text-mute`).count()) === 1)
    const picked = () => p.locator('input[name=dates]').evaluateAll((els) => els.filter((e) => e.checked).map((e) => e.value))
    ok('처음 고른 날은 예전처럼 모두', same(await picked(), [T1, T2, T3]), JSON.stringify(await picked()))
    const full = p.locator('[data-seat-full]')
    ok(`'${label(T1)} 자리가 다 찼어요' + '자리 남은 날만'`, one(await full.innerText().catch(() => '')) === `${label(T1)} 자리가 다 찼어요 자리 남은 날만` && (await full.getAttribute('data-seat-full')) === '1', one(await full.innerText().catch(() => '')))
    ok('안내 줄 톡 0.25초', (await anim(full)) === 'pop 0.25s', await anim(full))
    if (SHOTS) {
      await p.locator('#apply').scrollIntoViewIfNeeded()
      await p.waitForTimeout(400)
      await p.locator('#apply form').screenshot({ path: `${SHOTS}/563-apply-days.png` }).catch(() => {})
    }
    await p.locator('[data-seat-pick]').click()
    await p.waitForTimeout(150)
    ok("'자리 남은 날만' → 자리 남은 날만 골라짐 · 안내 줄 사라짐", same(await picked(), [T2, T3]) && (await full.count()) === 0, JSON.stringify(await picked()))
    await p.locator(`[data-day="${T1}"]`).click()
    await p.waitForTimeout(150)
    ok('다 찬 날을 다시 고르면 안내 줄 다시 (막지는 않음)', same(await picked(), [T1, T2, T3]) && (await full.count()) === 1)
    ok('360px: 옆으로 밀리지 않음 (공고 화면)', await noSide(p))
    // 인원 줄 누르면 지원 칸으로
    await p.evaluate(() => scrollTo(0, 0))
    await seatLine(p).scrollIntoViewIfNeeded()
    if (SHOTS) {
      const rowBox = seatLine(p).locator('xpath=ancestor::div[1]')
      await rowBox.screenshot({ path: `${SHOTS}/563-seat-line.png` }).catch(() => {})
    }
    await seatLine(p).click()
    await p.waitForTimeout(600)
    ok('인원 줄 누르면 #apply', await p.evaluate(() => location.hash === '#apply'))

    // 이틀 내일빔: 외 n일 없음
    await p.goto(`${D}/jobs/${J2.id}`, { waitUntil: 'networkidle' })
    const sl2 = one(await seatLine(p).innerText().catch(() => ''))
    ok(`이틀 내일빔: '자리 남은 날 · ${label(T1)} 1자리' (외 n일 없음)`, sl2 === `자리 남은 날 · ${label(T1)} 1자리` && (await p.locator('[data-seat-more]').count()) === 0, sl2)
    ok('이틀짜리는 다 찬 날만 고르지 않았으니 처음엔 안내 줄 있음', (await p.locator('[data-seat-full="1"]').count()) === 1)

    // 안 보이는 경우
    for (const [row, why, chipsWant] of [
      [JNF, '덜 찬 공고 (전체로 1자리 남음)', 0],
      [JALL, '모든 날 다 찬 공고', 3],
      [JONE, '하루짜리', 0],
      [JTBD, '인원 미정', 0],
      [JCL, '마감 공고', 0],
      [JPAST, '지난 날만 빈 공고', 2],
      [JHID, '인원을 안 보이게 한 공고', 0],
    ]) {
      await p.goto(`${D}/jobs/${row.id}`, { waitUntil: 'networkidle' })
      const n = await seatLine(p).count()
      const c = await p.locator('[data-day-seats]').count()
      const allFull = chipsWant ? (await p.locator('[data-day-seats="0"]').count()) === chipsWant : true
      ok(`${why}: 자리 남은 날 줄 없음 · 칩 숫자 ${chipsWant ? `'다 참' ${chipsWant}개` : '없음'} · '자리 남은 날만' 없음`, n === 0 && c === chipsWant && allFull && (await p.locator('[data-seat-full]').count()) === 0, `${n}/${c}`)
    }
    await p.context().close()

    // ── 2. 이미 지원한 사람: 링크 없이 보이기만 ──
    const q = await mk(WK2)
    await q.goto(`${D}/jobs/${J1.id}`, { waitUntil: 'networkidle' })
    // ✏️ 정기 개선 2026-12-14 10:35: 지원하고 기다리는 여러 날 근무면 '근무 가능한 날 바꾸기' 칸으로 (batch564) — 예전: '이미 지원했으면 인원 줄은 보이되 링크 없음' (href === null)
    ok("이미 지원했으면 인원 줄은 '근무 가능한 날 바꾸기'로 (#change-dates)", (await seatLine(q).count()) === 1 && (await seatLine(q).getAttribute('href')) === '#change-dates')
    await q.goto(`${D}/?avail=1&n=500`, { waitUntil: 'networkidle' })
    ok("'지원 가능만': 내가 지원한 공고는 예전처럼 빠짐", (await card(q, J1.id).count()) === 0 && (await card(q, J2.id).count()) === 1)
    await q.context().close()

    // ── 3. 홈 공고 카드 ──
    const h = await mk(WK)
    await h.goto(`${D}/?n=500`, { waitUntil: 'networkidle' })
    await card(h, J1.id).waitFor({ timeout: 15000 }).catch(() => {})
    const c1 = card(h, J1.id)
    const seat1 = c1.locator('[data-card-seat]')
    // '+1일'은 ml-1 간격이라 글자 사이 띄어쓰기가 없을 수 있음
    ok(`사흘 하루참 카드: '${label(T2)} 1자리 남음 +1일'`, one(await seat1.innerText().catch(() => '')).replace(' +', '+') === `${label(T2)} 1자리 남음+1일` && (await seat1.getAttribute('data-card-seat')) === T2, one(await seat1.innerText().catch(() => '')))
    ok("'일부 날 모집중' 배지 · '정원 마감'·'명 확정' 없음", one(await c1.locator('[data-card-seat-badge]').innerText().catch(() => '')) === '일부 날 모집중' && !(await c1.innerText()).includes('정원 마감') && !(await c1.innerText()).includes('명 확정'))
    ok('카드 남은 자리 톡 0.25초 · 한 줄', (await anim(seat1)) === 'pop 0.25s' && (await seat1.evaluate((e) => e.getClientRects().length === 1 && e.getBoundingClientRect().height < 24)), await anim(seat1))
    const seat2 = card(h, J2.id).locator('[data-card-seat]')
    ok("이틀 내일빔 카드: '내일 1자리 남음' (+n일 없음)", one(await seat2.innerText().catch(() => '')) === '내일 1자리 남음', one(await seat2.innerText().catch(() => '')))
    const all = one(await card(h, JALL.id).innerText().catch(() => ''))
    ok("다 찬 공고 카드: 예전처럼 '정원 마감 · 대기 접수' · '2/2명 확정'", all.includes('정원 마감 · 대기 접수') && all.includes('2/2명 확정') && (await card(h, JALL.id).locator('[data-card-seat]').count()) === 0, all)
    ok("덜 찬 공고 카드: 예전처럼 '마감 임박 · 1자리'", one(await card(h, JNF.id).innerText().catch(() => '')).includes('마감 임박 · 1자리') && (await card(h, JNF.id).locator('[data-card-seat]').count()) === 0)
    for (const [row, why] of [[JONE, '하루짜리'], [JTBD, '인원 미정'], [JCL, '마감'], [JPAST, '지난 날만 빈 공고'], [JHID, '인원을 안 보이게 한 공고']])
      ok(`${why} 카드: 자리 남은 날 없음`, (await card(h, row.id).locator('[data-card-seat], [data-card-seat-badge]').count()) === 0)
    ok('360px: 옆으로 밀리지 않음 (홈)', await noSide(h))
    if (SHOTS) {
      await c1.scrollIntoViewIfNeeded()
      await h.waitForTimeout(400)
      await c1.screenshot({ path: `${SHOTS}/563-home-card.png` })
    }
    // '지원 가능만'
    await h.goto(`${D}/?avail=1&n=500`, { waitUntil: 'networkidle' })
    const inAvail = async (row) => (await card(h, row.id).count()) === 1
    ok("'지원 가능만': 자리 남은 날 있는 다 찬 공고는 남음 (인원을 안 보이게 한 공고도)", (await inAvail(J1)) && (await inAvail(J2)) && (await inAvail(JHID)))
    ok("'지원 가능만': 덜 찬 공고는 예전처럼 남음", await inAvail(JNF))
    ok("'지원 가능만': 다 찬 공고 · 마감 · 지난 날만 빈 공고 · 하루짜리 다 참은 예전처럼 빠짐", !(await inAvail(JALL)) && !(await inAvail(JCL)) && !(await inAvail(JPAST)) && !(await inAvail(JONE)))
    await h.context().close()

    // ── 4. 관리자 지원자 탭 그날만 '· 1명 부족' ──
    const a = await mk(N, { company: C1 })
    await a.goto(`${D}/admin/jobs/${J1.id}?tab=apps&day=${T2}`, { waitUntil: 'networkidle' })
    const short = a.locator('[data-day-short]')
    const banner = one(await a.getByText('에 근무할 수 있는 사람만 보는 중').first().innerText().catch(() => ''))
    ok(`그날만 보기 (${label(T2)}): '· 1명 부족' (빨강)`, one(await short.innerText().catch(() => '')) === '· 1명 부족' && (await short.getAttribute('data-day-short')) === '1' && (await a.locator('[data-day-short].text-rose-600').count()) === 1, banner)
    ok('부족 표시 톡 0.25초', (await anim(short)) === 'pop 0.25s', await anim(short))
    ok('360px: 옆으로 밀리지 않음 (지원자 탭)', await noSide(a))
    if (SHOTS) await a.getByText('에 근무할 수 있는 사람만 보는 중').first().locator('xpath=ancestor::p[1]').screenshot({ path: `${SHOTS}/563-admin-day.png` }).catch(() => {})
    await a.goto(`${D}/admin/jobs/${J1.id}?tab=apps&day=${T1}`, { waitUntil: 'networkidle' })
    ok(`다 찬 날 (${label(T1)})은 부족 표시 없음`, (await a.getByText('에 근무할 수 있는 사람만 보는 중').count()) >= 1 && (await a.locator('[data-day-short]').count()) === 0)
    await a.goto(`${D}/admin/jobs/${JTBD.id}?tab=apps&day=${T2}`, { waitUntil: 'networkidle' })
    ok('인원 미정 공고는 부족 표시 없음', (await a.locator('[data-day-short]').count()) === 0)
    await a.context().close()

    // ── 5. 움직임 줄이기 ──
    const r = await mk(WK, { reducedMotion: 'reduce' })
    await r.goto(`${D}/jobs/${J1.id}`, { waitUntil: 'networkidle' })
    const rm1 = [await r.locator('[data-seat-open]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?'), await r.locator('[data-seat-full]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')]
    await r.goto(`${D}/?n=500`, { waitUntil: 'networkidle' })
    rm1.push(await card(r, J1.id).locator('[data-card-seat]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?'))
    await r.context().close()
    const ra = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await ra.goto(`${D}/admin/jobs/${J1.id}?tab=apps&day=${T2}`, { waitUntil: 'networkidle' })
    rm1.push(await ra.locator('[data-day-short]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?'))
    await ra.context().close()
    ok('움직임 줄이기: 인원 줄·안내 줄·카드·부족 표시 톡 없음', rm1.every((x) => x === 'none'), rm1.join(' '))
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [...users, N]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`company_members?user_id=eq.${N}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch563: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
