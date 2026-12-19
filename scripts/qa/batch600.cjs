// 묶음 600 (정기 개선 2026-12-19 07:35 KST)
// 기능 · 관리자 '행사 n일 모두 달력에 넣기' (여러 회사를 맡은 관리자 · 진행·예정 행사를 휴대폰 달력에 한 번에)
//   - /admin/calendar: 지금 회사 + 내가 대표·관리자로 있는 다른 회사 · 모집 중·마감만 · 오늘부터 120일 · 지난 날 뺌
//   - 회사 두 곳 이상이면 제목 앞에 부르는 이름 · 날마다 확정 인원(고른 날 기준) · 숫자만 (근무자 이름·번호 없음)
//   - 최고 관리자 권한으로만 보이는 회사 · 소속 아닌 회사 · 임시저장·취소·종료 공고 · 다른 회사로 적힌 지원은 안 들어감
// 디자인 · 진행·예정 공고 날짜 묶음 (오늘 · 내일 · 이번 주 · 다음 주 · 그 뒤 · 공고 n개 · 확정 n명) · 3개 이상 · 묶음 2개 이상일 때만
//   - 묶음 제목 0.25초 올라옴 · 맨 아래 달력 줄 누르면 '✓ n일 달력 여는 중' 0.25초 톡 · 움직임 줄이기면 없음 · 360px 한 줄 · 옆 밀림 없음
// node scripts/qa/batch600.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6000000 + n).toString(16).padStart(12, '0')}`
// C2: N이 대표(지금 보는 회사) · C3: N·K가 관리자 · C4: 아무도 소속 아님 (N은 최고 관리자라 보이기만 함)
const [C2, C3, C4] = [1, 2, 3].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const [P, Q, R, S] = [1, 2, 3, 4].map((n) => id('bbbbbbbb', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const WD = '일월화수목금토'
const fmt = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}(${WD[new Date(`${d}T00:00:00Z`).getUTCDay()]})`
const get = async (path, uid, company) => {
  const ck = uid ? [`alba_session=${cookie(uid)}`, `alba_roster=${roster(uid)}`, ...(company ? [`hw_company=${company}`] : [])].join('; ') : ''
  const r = await fetch(`${D}${path}`, { headers: ck ? { cookie: ck } : {}, redirect: 'manual' })
  return { status: r.status, type: r.headers.get('content-type') || '', loc: r.headers.get('location') || '', text: await r.text() }
}
// 달력 파일: 접힌 줄 펴기 → 일정마다 { uid, start, summary, desc }
const unesc = (s) => (s ?? '').trim().replace(/\\n/g, '\n').replace(/\\,/g, ',').replace(/\\;/g, ';')
const icsEvents = (t) =>
  t.replace(/\r\n /g, '').split('BEGIN:VEVENT').slice(1).map((b) => ({
    uid: b.match(/^UID:(.*)$/m)?.[1]?.trim(),
    start: b.match(/^DTSTART:(.*)$/m)?.[1]?.trim(),
    summary: unesc(b.match(/^SUMMARY:(.*)$/m)?.[1]),
    desc: unesc(b.match(/^DESCRIPTION:(.*)$/m)?.[1]),
  }))
const calName = (t) => unesc(t.replace(/\r\n /g, '').match(/^X-WR-CALNAME:(.*)$/m)?.[1])

;(async () => {
  // 자정 2분 전후엔 '오늘'이 바뀌므로 잠깐 기다림
  for (;;) { const m = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const today = kday(0), T1 = kday(1)
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName = { [C2]: '주식회사 둘째600', [C3]: '셋째600', [C4]: '넷째600' }
  for (const [co, code] of [[C2, 'ZZZZ6001'], [C3, 'ZZZZ6002'], [C4, 'ZZZZ6003']])
    await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, active: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '세회사600', phone: '01060000001', is_super: true })
  await rest('users', 'POST', { ...ua, id: K, name: '한회사600', phone: '01060000002', is_super: false })
  for (const [co, uid, role] of [[C2, N, 'owner'], [C3, N, 'admin'], [C3, K, 'owner']]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  for (const [k, [u, n]] of [[P, '육공공가'], [Q, '육공공나'], [R, '육공공다'], [S, '육공공라']].entries())
    await rest('users', 'POST', { ...uw, id: u, name: n, phone: `0106000001${k}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const jobs = [], apps = []
  const job = async (n, co, title, s, e, extra = {}) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: s, end_date: e, start_time: '10:00:00', end_time: '18:00:00', headcount: 3, hidden_fields: [], meeting_point: null, manager_name: null, manager_phone: null, lat: null, lng: null, gps_required: false, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at, ...extra })
    jobs.push(jid)
    return jid
  }
  const app = async (n, jid, u, status, days = null, co = null) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jid, company_id: co ?? full.company_id, user_id: u, status, available_dates: days, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, held_at: null, created_at: at, job: full, user: { id: u, name: 'x', phone: '0' } })
    apps.push(aid)
    return aid
  }
  // C2 (N이 보는 회사)
  const JI = await job(1, C2, '이어지는 행사600', kday(-1), T1) // 어제 시작 → 오늘·내일만
  const JA = await job(2, C2, '오늘 행사600', today, T1)
  const JB = await job(3, C2, '내일 행사600', T1, T1, { meeting_point: '정문 앞', manager_name: '김현장', manager_phone: '01060009999', headcount: 2 })
  const JN = await job(4, C2, '여드레 행사600', kday(8), kday(8))
  const JC = await job(5, C2, '스무날 행사600', kday(20), kday(20), { status: 'closed' })
  const JH = await job(6, C2, '먼 행사600', kday(150), kday(150)) // 120일 넘음 → 목록엔 있고 달력엔 없음
  const JD = await job(7, C2, '임시 행사600', T1, T1, { status: 'draft' })
  const JE = await job(8, C2, '취소 행사600', T1, T1, { status: 'cancelled' })
  const JF = await job(9, C2, '종료 행사600', T1, T1, { status: 'done' })
  const JG = await job(10, C2, '지난 행사600', kday(-3), kday(-2))
  // C3 (N·K 함께) · C4 (소속 아님) · C1 (N 소속 아님)
  const JK = await job(11, C3, '셋째 행사600', kday(2), kday(2), { hidden_fields: ['headcount_tbd'] })
  const JL = await job(12, C4, '넷째 행사600', T1, T1)
  const JM = await job(13, C1, '테스트회사 행사600', T1, T1)
  // 확정 인원: JA 오늘 P(모든 날) · 내일 P+Q(내일만) / R 대기 → 안 셈 · JI P 확정(오늘만) · JB Q 확정
  await app(1, JA, P, 'approved')
  await app(2, JA, Q, 'approved', [T1])
  await app(3, JA, R, 'applied')
  await app(5, JI, P, 'approved', [today])
  await app(6, JB, Q, 'approved')
  await app(7, JK, R, 'approved')
  // 가짜 DB는 공고 목록의 지원 수를 공고 줄에 담아 둠 → 목록 '확정 n'과 같게 맞춤
  const embed = (...xs) => xs.map(([status, available_dates = null]) => ({ status, available_dates }))
  await rest(`jobs?id=eq.${JA}`, 'PATCH', { applications: embed(['approved'], ['approved', [T1]], ['applied']) })
  await rest(`jobs?id=eq.${JI}`, 'PATCH', { applications: embed(['approved', [today]]) })
  await rest(`jobs?id=eq.${JB}`, 'PATCH', { applications: embed(['approved']) })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, wide = false } = {}) => {
    const ctx = await b.newContext(wide ? { viewport: { width: 1280, height: 900 }, locale: 'ko-KR' } : { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    // 달력 파일은 실제로 열지 않음 (204 → 화면 그대로)
    await ctx.route('**/admin/calendar', (r) => r.fulfill({ status: 204 }))
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const groups = (p) =>
    p.$$eval('[data-jobs-day-group]', (els) =>
      els.map((g) => {
        const head = g.firstElementChild
        const cards = [...g.querySelectorAll('.lg\\:hidden > a')]
        return {
          key: g.getAttribute('data-jobs-day-group'),
          head: head.textContent.replace(/\s+/g, ' ').trim(),
          sum: (g.querySelector('[data-jobs-day-sum]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
          titles: cards.map((a) => a.textContent),
          anim: getComputedStyle(head).animationName,
          dur: getComputedStyle(head).animationDuration,
          h: Math.round(head.getBoundingClientRect().height),
          fit: [...head.children].every((c) => { const a = c.getBoundingClientRect(), r = head.getBoundingClientRect(); return a.left >= r.left - 0.5 && a.right <= r.right + 0.5 }),
        }
      }),
    )
  try {
    // ── 1. 달력 파일 (N · 지금 C2 · 다른 회사 C3) ──
    const fn = await get('/admin/calendar', N, C2)
    const ev = icsEvents(fn.text)
    ok('달력 파일 200 · text/calendar', fn.status === 200 && fn.type.startsWith('text/calendar'), `${fn.status} ${fn.type}`)
    const want = [[JI, today], [JI, T1], [JA, today], [JA, T1], [JB, T1], [JK, kday(2)], [JN, kday(8)], [JC, kday(20)]].map(([j, d]) => `job-${j}-${d}@socket-alba`)
    ok('일정 8개 (어제 시작 행사는 오늘부터 · 회사 두 곳)', ev.length === 8 && want.every((u) => ev.some((e) => e.uid === u)), JSON.stringify(ev.map((e) => e.uid?.slice(-28))))
    ok('날짜·시간 순서 · 10:00 시작', ev.every((e, i) => i === 0 || e.start >= ev[i - 1].start) && ev[0].start === `${today.replace(/-/g, '')}T010000Z`, JSON.stringify(ev.map((e) => e.start)))
    ok("회사 두 곳 → 제목 앞 부르는 이름 ('둘째600 · ' / '셋째600 · ') · '주식회사' 없음", ev.filter((e) => e.uid?.includes(JA)).every((e) => e.summary === '둘째600 · 오늘 행사600') && ev.find((e) => e.uid?.includes(JK))?.summary === '셋째600 · 셋째 행사600' && !ev.some((e) => /주식회사/.test(e.summary)), JSON.stringify(ev.map((e) => e.summary)))
    ok("달력 이름 '내 회사 행사'", calName(fn.text) === '내 회사 행사', calName(fn.text))
    const dsc = (j, d) => ev.find((e) => e.uid === `job-${j}-${d}@socket-alba`)?.desc ?? ''
    ok('날마다 확정 인원 (오늘 1명 · 내일 2명 · 대기 지원은 안 셈)', /인원: 확정 1명 \/ 모집 3명/.test(dsc(JA, today)) && /인원: 확정 2명 \/ 모집 3명/.test(dsc(JA, T1)), JSON.stringify([dsc(JA, today), dsc(JA, T1)]))
    ok('고른 날만 셈 (이어지는 행사: 오늘 1명 · 내일 0명)', /확정 1명/.test(dsc(JI, today)) && /확정 0명/.test(dsc(JI, T1)))
    ok('회사·집결·현장 담당·관리 링크 줄', /회사: 주식회사 둘째600/.test(dsc(JB, T1)) && /집결: 정문 앞/.test(dsc(JB, T1)) && /현장 담당: 김현장 010-6000-9999/.test(dsc(JB, T1)) && new RegExp(`관리: .*/admin/jobs/${JB}`).test(dsc(JB, T1)) && /확정 1명 \/ 모집 2명/.test(dsc(JB, T1)), dsc(JB, T1).replace(/01[0-9]-?[0-9]{3,4}-?[0-9]{4}/g, '[phone]'))
    ok("인원 미정 공고는 '모집 n명' 없이", /인원: 확정 1명$/m.test(dsc(JK, kday(2))) && !/모집/.test(dsc(JK, kday(2))), dsc(JK, kday(2)))
    ok('근무자 이름·번호는 파일에 없음', !/육공공|0106000001/.test(fn.text))
    ok('임시저장·취소·종료·지난·120일 넘은 공고 없음', ![JD, JE, JF, JG, JH].some((x) => fn.text.includes(x)) && !/임시 행사600|취소 행사600|종료 행사600|지난 행사600|먼 행사600/.test(fn.text))
    ok('최고 관리자로만 보이는 회사(C4 · C1) 공고 없음', ![JL, JM].some((x) => fn.text.includes(x)) && !/넷째|테스트회사/.test(fn.text))
    // K (C3만) · A (C1 · 최고 관리자) · 근무자 · 로그인 안 함
    const fk = await get('/admin/calendar', K)
    const ek = icsEvents(fk.text)
    ok("한 회사만(K): 일정 1개 · 제목 앞 회사 이름 없음 · 달력 이름 '셋째600 행사'", fk.status === 200 && ek.length === 1 && ek[0].summary === '셋째 행사600' && calName(fk.text) === '셋째600 행사', JSON.stringify([fk.status, ek.map((e) => e.summary), calName(fk.text)]))
    ok('K 파일에 C2 공고 없음', ![JI, JA, JB, JN, JC].some((x) => fk.text.includes(x)) && !/둘째/.test(fk.text))
    const fa = await get('/admin/calendar', A, C1)
    ok('다른 회사 관리자(A · C1)에게 C2·C3·C4 공고 없음', (fa.status === 200 || fa.status === 404) && ![JI, JA, JB, JK, JL].some((x) => fa.text.includes(x)) && !/둘째600|셋째600|넷째600/.test(fa.text), String(fa.status))
    const fw = await get('/admin/calendar', W)
    ok('근무자는 열 수 없음 (돌려보냄)', fw.status >= 300 && fw.status < 400 && !fw.text.includes('BEGIN:VCALENDAR'), `${fw.status} ${fw.loc}`)
    const f0 = await get('/admin/calendar')
    ok('로그인 안 하면 로그인으로', f0.status >= 300 && f0.status < 400 && /login/.test(f0.loc) && !f0.text.includes('BEGIN:VCALENDAR'), `${f0.status} ${f0.loc}`)
    const fc4 = await get('/admin/calendar', N, C4)
    ok('N이 C4(최고 관리자로만)를 보고 있어도 C4는 지금 회사로만 · C2·C3 포함', fc4.status === 200 && icsEvents(fc4.text).length === 9 && fc4.text.includes(JL) && fc4.text.includes(JA) && fc4.text.includes(JK) && !fc4.text.includes(JM), String(icsEvents(fc4.text).length))

    // 가짜 DB는 날짜 범위(gte·lte)를 거르지 않아 지난 공고가 진행 탭에 섞임 → 달력 확인(날짜로 다시 거름) 뒤 화면 보기 전에 지움
    await rest(`jobs?id=eq.${JG}`, 'DELETE')
    // ── 2. N 화면: 날짜 묶음 + 맨 아래 달력 줄 ──
    const p = await mk(N, { company: C2 })
    await p.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    const g = await groups(p)
    const thisSun = addDays(today, (7 - new Date(`${today}T00:00:00Z`).getUTCDay()) % 7)
    const nextSun = addDays(thisSun, 7)
    const k8 = kday(8) <= thisSun ? 'week' : kday(8) <= nextSun ? 'next' : 'later'
    const wantKeys = k8 === 'later' ? ['today', 'tomorrow', 'later'] : ['today', 'tomorrow', k8, 'later']
    ok(`묶음 ${wantKeys.join('·')}`, JSON.stringify(g.map((x) => x.key)) === JSON.stringify(wantKeys), JSON.stringify(g.map((x) => x.key)))
    const gt = g.find((x) => x.key === 'today')
    ok(`'오늘 ${fmt(today)}' · '공고 2개 · 확정 3명'`, gt?.head.startsWith(`오늘 ${fmt(today)}`) && gt?.sum === '공고 2개 · 확정 3명', JSON.stringify(gt))
    ok('오늘 묶음 = 이어지는 행사 · 오늘 행사', gt?.titles.length === 2 && /이어지는 행사600/.test(gt.titles[0]) && /오늘 행사600/.test(gt.titles[1]))
    const gm = g.find((x) => x.key === 'tomorrow')
    ok(`'내일 ${fmt(T1)}' · 공고 1개 · 확정 1명`, gm?.head.startsWith(`내일 ${fmt(T1)}`) && gm?.sum === '공고 1개 · 확정 1명' && /내일 행사600/.test(gm.titles[0] ?? ''), JSON.stringify(gm))
    const gl = g.find((x) => x.key === 'later')
    ok("'그 뒤 M/D부터' · 스무날·먼 행사 (확정 0명 흐리게)", gl?.head.startsWith('그 뒤') && /부터/.test(gl.head) && gl?.titles.length === (k8 === 'later' ? 3 : 2) && gl?.sum.endsWith('확정 0명'), JSON.stringify(gl))
    ok('묶음 제목 0.25초 올라옴', g.every((x) => x.anim !== 'none' && x.dur === '0.25s'), JSON.stringify(g.map((x) => [x.anim, x.dur])))
    ok('360px 묶음 제목 한 줄 (상자 밖 안 나감)', g.every((x) => x.h <= 26 && x.fit), JSON.stringify(g.map((x) => [x.h, x.fit])))
    ok('임시저장·취소·종료 공고는 목록에 없음', !/임시 행사600|취소 행사600|종료 행사600/.test(await p.locator('main').innerText()))
    const cal = p.locator('[data-admin-cal]')
    ok('달력 줄 하나', (await cal.count()) === 1)
    const ci = await cal.evaluate((e) => ({ n: e.getAttribute('data-admin-cal'), cos: e.getAttribute('data-admin-cal-cos'), text: e.textContent.replace(/\s+/g, ' ').trim(), href: e.getAttribute('href'), h: e.getBoundingClientRect().height, fit: [...e.children].every((c) => { const a = c.getBoundingClientRect(), r = e.getBoundingClientRect(); return a.left >= r.left - 0.5 && a.right <= r.right + 0.5 }), last: !e.nextElementSibling }))
    ok("글자 '행사 8일 모두 달력에 넣기 · 회사 2곳' · /admin/calendar", ci.n === '8' && ci.cos === '2' && ci.text === '행사 8일 모두 달력에 넣기 · 회사 2곳' && ci.href === '/admin/calendar', JSON.stringify(ci))
    // 누르는 자리를 넓히는 .tap::after(옆 6px)는 안 보여서 scrollWidth 대신 글자 칸이 상자 안에 있는지 봄
    ok('360px 한 줄 · 목록 맨 아래', ci.h <= 48 && ci.fit && ci.last, JSON.stringify([ci.h, ci.fit, ci.last]))
    ok('360px 옆 밀림 없음', await noSide(p))
    if (SHOTS) {
      await p.screenshot({ path: `${SHOTS}/600-groups.png` })
      await cal.scrollIntoViewIfNeeded()
      await wait(400)
      await p.screenshot({ path: `${SHOTS}/600-cal.png` })
    }
    await cal.click()
    await wait(60)
    const c0 = await cal.evaluate((e) => ({ on: e.getAttribute('data-calendar-link'), text: e.textContent.replace(/\s+/g, ' ').trim(), anim: getComputedStyle(e.querySelector('span')).animationName, dur: getComputedStyle(e.querySelector('span')).animationDuration }))
    ok("누르면 '8일 달력 여는 중' · 0.25초 톡", c0.on === 'on' && c0.text === '8일 달력 여는 중' && c0.anim !== 'none' && c0.dur === '0.25s', JSON.stringify(c0))
    if (SHOTS) { await wait(300); await p.screenshot({ path: `${SHOTS}/600-cal-on.png` }) }
    await wait(2700)
    ok('2.5초 뒤 원래대로', one(await cal.textContent()) === '행사 8일 모두 달력에 넣기 · 회사 2곳')
    // 찾는 중 · 임시저장 · 지난 공고 탭: 묶음·달력 줄 없음
    await p.goto(`${D}/admin/jobs?q=${encodeURIComponent('행사600')}`, { waitUntil: 'networkidle' })
    ok('찾는 중: 묶음 없음 · 달력 줄 없음 (예전처럼 한 줄)', (await p.locator('[data-jobs-day-group]').count()) === 0 && (await p.locator('[data-admin-cal]').count()) === 0 && (await p.locator('.lg\\:hidden > a').count()) >= 5)
    await p.goto(`${D}/admin/jobs?tab=draft`, { waitUntil: 'networkidle' })
    ok('임시저장 탭: 묶음·달력 줄 없음', (await p.locator('[data-jobs-day-group]').count()) === 0 && (await p.locator('[data-admin-cal]').count()) === 0)
    await p.goto(`${D}/admin/jobs?tab=past`, { waitUntil: 'networkidle' })
    ok('지난 공고 탭: 달별 묶음 그대로 · 날짜 묶음·달력 줄 없음', (await p.locator('[data-jobs-day-group]').count()) === 0 && (await p.locator('[data-admin-cal]').count()) === 0 && (await p.locator('[data-jobs-month]').count()) >= 1)
    await p.context().close()

    // ── 3. 움직임 줄이기: 올라옴·톡 없음 ──
    const pr = await mk(N, { company: C2, reduce: true })
    await pr.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    const gr = await groups(pr)
    await pr.locator('[data-admin-cal]').click()
    await wait(80)
    const rc = await pr.locator('[data-admin-cal]').evaluate((e) => getComputedStyle(e.querySelector('span')).animationName)
    ok('움직임 줄이기: 묶음 제목·달력 줄 움직임 없음', gr.length >= 3 && gr.every((x) => x.anim === 'none') && rc === 'none', JSON.stringify([gr.map((x) => x.anim), rc]))
    await pr.context().close()

    // ── 4. K (공고 1개): 묶음 없음 · 달력 줄 '행사 1일' (회사 n곳 없음) ──
    const pk = await mk(K)
    await pk.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    const kt = one(await pk.locator('[data-admin-cal]').textContent().catch(() => ''))
    ok("K: 묶음 없음 · '행사 1일 모두 달력에 넣기'", (await pk.locator('[data-jobs-day-group]').count()) === 0 && kt === '행사 1일 모두 달력에 넣기', kt)
    ok('K 화면에 C2 공고 없음', !/둘째|오늘 행사600|내일 행사600/.test(await pk.locator('main').innerText()))
    ok('K 화면 옆 밀림 없음', await noSide(pk))
    await pk.context().close()

    // ── 5. 넓은 화면(1280): 묶음마다 표 · 옆 밀림 없음 ──
    const pw = await mk(N, { company: C2, wide: true })
    await pw.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
    const tables = await pw.$$eval('[data-jobs-day-group] table', (t) => t.length)
    ok('넓은 화면: 묶음마다 표 · 옆 밀림 없음', tables === (await pw.locator('[data-jobs-day-group]').count()) && tables >= 3 && (await noSide(pw)), String(tables))
    if (SHOTS) await pw.screenshot({ path: `${SHOTS}/600-wide.png` })
    await pw.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [N, K]) await rest(`company_members?user_id=eq.${u}`, 'DELETE')
    for (const u of [P, Q, R, S, N, K]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    for (const c of [C2, C3, C4]) await rest(`companies?id=eq.${c}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
