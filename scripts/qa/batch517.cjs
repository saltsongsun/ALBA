// 묶음 517 (정기 개선 2026-12-08 23:35 KST)
// 기능 · 현장 QR '바로 합류하기' 전에 시간이 겹치는 내 다른 근무를 한 줄로 (확정 → 빨강 · 지원만 → 주황 · 다른 회사면 부르는 이름만)
//   내 지원만 (남의 근무·취소된 공고 빼고) · 합류하면 남은 날 모두 확정되므로 오늘~마지막 날까지 봄 · 오늘이 아닌 날이면 날짜 · 여러 건이면 '외 n건'
//   확정된 근무와 겹치면 두 번 눌러야 합류 ('겹쳐도 합류하려면 한 번 더') · 지원만이면 예전처럼 한 번에 · 겹침 없으면 줄 없음
//   ✏️ 사용자 요청 2026-12-12 "확정이 되어있는 근무가 있을때 다른 근무에 투입안되도록": 확정된 근무와 겹치면 버튼 대신 '합류할 수 없어요' 안내 · 억지로 보내도 막힘
//      (예전: 두 번 눌러 합류) · 두 번 누르는 버튼 막대는 관리자 '행사 종료하기'로 확인
//   여러 날 행사면 '오늘부터 M/D까지 n일 모두 확정돼요'
// 디자인 · 두 번 눌러야 하는 버튼(ConfirmSubmit): 한 번 누르면 버튼 아래 얇은 막대가 4초 동안 줄어듦 → 끝나면 처음 글자로 (움직임 줄이기면 막대 없음)
// node scripts/qa/batch517.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const joinCode = (jobId, date) => createHmac('sha256', SECRET).update(`join|${jobId}|${date}`).digest('base64url').slice(0, 12)
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5170000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2)
const P = id('bbbbbbbb', 1), Q = id('bbbbbbbb', 2), R = id('bbbbbbbb', 3), S = id('bbbbbbbb', 4)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
// ✏️ 2026-12-12: 서버 동작 직접 부르기 (합류 막힘 확인용 · batch480과 같은 방식)
const path = require('node:path')
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname + location.search, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text: await r.text() }
    },
    { id: idOf(file, name), args },
  )
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const fmt = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}(${'일월화수목금토'[new Date(`${d}T12:00:00Z`).getUTCDay()]})` }

;(async () => {
  const today = kday(0), tm = kday(1), d2 = kday(2)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째517', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5171', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째517', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5172', created_at: at })
  for (const [u, n] of [[P, '오일칠'], [Q, '오일칠둘'], [R, '오일칠셋'], [S, '오일칠넷']]) await rest('users', 'POST', { ...uw, id: u, name: n, phone: `0105170000${[P, Q, R, S].indexOf(u) + 1}`, nickname: null, photo_at: u === S ? (uw.photo_at ?? at) : null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const coName = { [C1]: '주식회사 테스트', [C2]: '주식회사 둘째517', [C3]: '셋째517' }
  const jobs = [], apps = []
  const job = async (n, co, title, start, end, st, et, status = 'open') => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status, start_date: start, end_date: end, start_time: `${st}:00`, end_time: `${et}:00`, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
    jobs.push(jid)
    return jid
  }
  const app = async (n, jid, u, status = 'approved', dates = null) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jid, company_id: full.company_id, user_id: u, status, available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: u, name: 'x', phone: '0' } })
    apps.push(aid)
    return aid
  }
  // 합류할 공고: 오늘 하루 (하루 종일 — 언제 돌려도 남은 겹침이 있게) · 사흘 행사 (오늘~모레 10:00~16:00)
  const JA = await job(1, C1, '오늘 긴급517', today, today, '00:00', '23:59')
  const JM = await job(2, C1, '사흘 긴급517', today, d2, '10:00', '16:00')
  // P: 오늘 둘째 회사 확정(하루 종일) · 오늘 우리 회사 지원만 · 오늘 둘째 취소된 공고(확정) · 남(W)의 오늘 근무 → 빨강 '확정된 근무와 … 겹쳐요' + '둘째517 · …' + '외 1건'
  const PB = await job(3, C2, '둘째 오늘517', today, today, '00:00', '23:59')
  const PC = await job(4, C1, '우리 지원만517', today, today, '00:00', '23:59')
  const PD = await job(5, C2, '둘째 취소517', today, today, '00:00', '23:59', 'cancelled')
  const PE = await job(6, C3, '남의 오늘517', today, today, '00:00', '23:59')
  await app(1, PB, P)
  await app(2, PC, P, 'applied')
  await app(3, PD, P)
  await app(4, PE, W)
  // Q: 내일 셋째 회사 12:00~20:00 확정 → 사흘 행사에 합류하면 내일 4시간 겹침 (날짜 붙음)
  const QB = await job(7, C3, '셋째 내일517', tm, tm, '12:00', '20:00')
  await app(5, QB, Q)
  // R: 모레 우리 회사 15:00~18:00 지원만 → 주황 '지원한 근무와 M/D 1시간 겹쳐요' (회사 이름 없음) · 한 번에 합류
  const RB = await job(8, C1, '우리 모레517', d2, d2, '15:00', '18:00')
  await app(6, RB, R, 'applied')
  // S: 내일 확정 근무만 → 오늘 하루짜리 합류엔 겹침 없음
  const SB = await job(9, C2, '둘째 내일517', tm, tm, '00:00', '23:59')
  await app(7, SB, S)
  // 지원 화면 막대 확인용: 모레 우리 회사 모집 중 (S는 아직 지원 안 함)
  const JF = await job(10, C1, '모레 모집517', d2, d2, '09:00', '18:00')
  const JE = await job(11, C1, '어제 행사517', kday(-1), kday(-1), '09:00', '18:00', 'closed') // 시드 공고는 시각에 따라 '행사 종료하기'가 없어서 (새벽엔 행사 전) 어제 끝난 공고로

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
  const line = (p) =>
    p.$$eval('[data-join-clash]', (els) =>
      els.map((e) => {
        const r = e.getBoundingClientRect(), sub = e.querySelector('[data-join-clash-sub]')
        return {
          kind: e.getAttribute('data-join-clash'), job: e.getAttribute('data-join-clash-job'),
          text: e.querySelector('[data-join-clash-text]')?.textContent.replace(/\s+/g, ' ').trim(),
          sub: sub?.textContent.replace(/\s+/g, ' ').trim(), co: e.querySelector('[data-join-clash-co]')?.textContent.replace(/\s+/g, ' ').trim() ?? null,
          bg: e.className, anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration,
          right: Math.round(r.right), fit: sub ? sub.scrollWidth <= sub.clientWidth + 1 : true,
        }
      }),
    )
  const btn = (p) => p.locator('button[type=submit]').filter({ hasText: /바로 합류하기|겹쳐도 합류하려면|처리 중|합류 중/ }).first()
  const drain = (p) =>
    p.$$eval('[data-confirm-drain]', (els) =>
      els.map((e) => {
        const cs = getComputedStyle(e), r = e.getBoundingClientRect(), pr = e.parentElement.getBoundingClientRect()
        return { name: cs.animationName, dur: cs.animationDuration, dir: cs.animationDirection, fn: cs.animationTimingFunction, display: cs.display, h: Math.round(r.height), w: Math.round(r.width), pw: Math.round(pr.width), bottom: Math.round(pr.bottom - r.bottom), pos: getComputedStyle(e.parentElement).position, ov: getComputedStyle(e.parentElement).overflow }
      }),
    )

  try {
    // ── 1. P: 오늘 하루짜리 합류 · 오늘 둘째 회사 확정과 겹침 → 빨강 줄 + 두 번 눌러야 합류 ──
    const p = await mk(P)
    await p.goto(`${D}/join/${JA}?c=${joinCode(JA, today)}`, { waitUntil: 'networkidle' })
    const l1 = await line(p)
    const x1 = l1[0]
    ok('겹침 줄 하나 (확정된 둘째 회사 근무가 먼저)', l1.length === 1 && x1.kind === 'approved' && x1.job === PB, JSON.stringify(l1.map((x) => [x.kind, x.job])))
    ok("'확정된 근무와 n시간 … 겹쳐요' (오늘이라 날짜 없음)", /^확정된 근무와 ((\d+시간( \d+분)?|\d+분) )?겹쳐요$/.test(x1?.text ?? ''), x1?.text)
    ok("'둘째517 · 둘째 오늘517 · 00:00~23:59 외 1건' (부르는 이름만 · 취소된 공고·남의 근무 빼고 지원만 한 것 1건)", x1?.sub === '둘째517 · 둘째 오늘517 · 00:00~23:59 외 1건' && x1?.co === '둘째517 ·', x1?.sub)
    ok('빨간 바탕 · 0.2초 톡', /\bbg-rose-50\b/.test(x1?.bg ?? '') && x1?.anim === 'pop' && x1?.dur === '0.2s', `${x1?.bg} ${x1?.anim} ${x1?.dur}`)
    ok('하루짜리 공고엔 며칠 확정 안내 없음', (await p.locator('[data-join-days]').count()) === 0)
    ok('360px: 옆으로 밀리지 않고 줄 안에 들어감', (await noSide(p)) && x1?.right <= 360 && x1?.fit, JSON.stringify([x1?.right, x1?.fit]))
    if (SHOTS) {
      await p.locator('[data-join-clash]').scrollIntoViewIfNeeded()
      await p.waitForTimeout(300)
      await p.screenshot({ path: `${SHOTS}/517-join-clash.png` })
    }
    // ✏️ 2026-12-12 (예전: 한 번 누르면 '겹쳐도 합류하려면 한 번 더' → 두 번째 누름으로 합류) → 버튼 대신 안내 · 서버도 막음
    const blk = await p.locator('[data-join-blocked]').evaluate((e) => ({ t: e.querySelector('[data-join-blocked-text]')?.textContent.replace(/\s+/g, ' ').trim(), me: e.querySelector('[data-join-blocked-me]')?.getAttribute('href') })).catch(() => null)
    ok("합류 버튼 대신 '같은 시간에 확정된 근무가 있어 합류할 수 없어요' + '내 근무 보기' (/me)", blk?.t === '같은 시간에 확정된 근무가 있어 합류할 수 없어요. 그 근무를 먼저 취소하거나 담당자에게 알려 주세요.' && blk?.me === '/me', JSON.stringify(blk))
    ok("'바로 합류하기' 버튼 없음", (await btn(p).count()) === 0)
    ok('360px: 안내도 옆으로 밀리지 않음', await noSide(p))
    if (SHOTS) {
      await p.locator('[data-join-blocked]').scrollIntoViewIfNeeded()
      await p.waitForTimeout(300)
      await p.screenshot({ path: `${SHOTS}/517-join-blocked.png` })
    }
    const r1 = await call(p, 'worker', 'joinNow', [JA, joinCode(JA, today)])
    await p.waitForTimeout(200)
    const apps1 = await rest(`applications?job_id=eq.${JA}&user_id=eq.${P}`)
    ok('억지로 합류를 보내도 막힘 · 지원 안 생김 · 안내 글', (apps1 ?? []).length === 0 && r1.redirect.includes('확정돼 있어 합류할 수 없어요') && r1.redirect.includes('둘째 오늘517'), `${JSON.stringify(apps1?.map((a) => a.status))} ${r1.redirect.slice(0, 120)}`)
    for (const a of apps1 ?? []) apps.push(a.id)
    await p.context().close()

    // ── 2. Q: 사흘 행사 합류 · 내일 셋째 회사 확정과 4시간 겹침 → 날짜 붙음 + 'n일 모두 확정돼요' ──
    const q = await mk(Q)
    await q.goto(`${D}/join/${JM}?c=${joinCode(JM, today)}`, { waitUntil: 'networkidle' })
    const x2 = (await line(q))[0]
    ok(`'확정된 근무와 ${fmt(tm)} 4시간 겹쳐요' (내일이라 날짜)`, x2?.kind === 'approved' && x2?.text === `확정된 근무와 ${fmt(tm)} 4시간 겹쳐요`, x2?.text)
    ok("'셋째517 · 셋째 내일517 · 12:00~20:00' (법인 표시 없는 이름은 그대로)", x2?.sub === '셋째517 · 셋째 내일517 · 12:00~20:00', x2?.sub)
    const days2 = await q.locator('[data-join-days]').evaluate((e) => ({ n: e.getAttribute('data-join-days'), t: e.textContent.replace(/\s+/g, ' ').trim() })).catch(() => null)
    ok(`여러 날 행사: '오늘부터 ${fmt(d2)}까지 3일 모두 확정돼요'`, days2?.n === '3' && days2?.t === `오늘부터 ${fmt(d2)}까지 3일 모두 확정돼요`, JSON.stringify(days2))
    ok('360px: 옆으로 밀리지 않음', (await noSide(q)) && x2?.right <= 360 && x2?.fit)
    if (SHOTS) {
      await q.locator('[data-join-days]').scrollIntoViewIfNeeded()
      await q.waitForTimeout(300)
      await q.screenshot({ path: `${SHOTS}/517-join-days.png` })
    }
    await q.context().close()

    // ── 3. R: 지원만 한 근무와 겹침 → 주황 · 회사 이름 없음 · 한 번에 합류 ──
    const r = await mk(R)
    await r.goto(`${D}/join/${JM}?c=${joinCode(JM, today)}`, { waitUntil: 'networkidle' })
    const x3 = (await line(r))[0]
    ok(`주황 '지원한 근무와 ${fmt(d2)} 1시간 겹쳐요' + '우리 모레517 · 15:00~18:00' (같은 회사라 이름 없음)`, x3?.kind === 'applied' && x3?.text === `지원한 근무와 ${fmt(d2)} 1시간 겹쳐요` && x3?.sub === '우리 모레517 · 15:00~18:00' && x3?.co === null && /\bbg-amber-50\b/.test(x3?.bg ?? ''), JSON.stringify(x3))
    await Promise.all([r.waitForURL(/\/me/, { timeout: 20000 }).catch(() => {}), btn(r).click()])
    await r.waitForTimeout(300)
    const apps3 = await rest(`applications?job_id=eq.${JM}&user_id=eq.${R}`)
    ok('지원만 겹치면 예전처럼 한 번에 합류', r.url().includes('/me') && apps3?.[0]?.status === 'approved', `${r.url()} ${JSON.stringify(apps3?.map((a) => a.status))}`)
    for (const a of apps3 ?? []) apps.push(a.id)
    await r.context().close()

    // ── 4. S: 겹침 없음 → 줄 없음 · 한 번 누르는 버튼 그대로 ──
    const s = await mk(S)
    await s.goto(`${D}/join/${JA}?c=${joinCode(JA, today)}`, { waitUntil: 'networkidle' })
    ok('겹치는 근무가 없으면 줄 없음', (await line(s)).length === 0)
    ok("버튼은 예전 그대로 '바로 합류하기' (두 번 누르는 버튼 아님)", (await btn(s).getAttribute('data-confirm')) === null && (await btn(s).textContent())?.trim() === '바로 합류하기')
    // 지원 화면의 두 번 누르는 '지원하기'도 같은 막대 (근무자 화면)
    await s.goto(`${D}/jobs/${JF}`, { waitUntil: 'networkidle' })
    const ap = await s.locator('button[data-confirm]').filter({ hasText: '지원하기' }).first().elementHandle({ timeout: 5000 }).catch(() => null)
    if (ap) {
      await ap.scrollIntoViewIfNeeded()
      await ap.click()
      await s.waitForTimeout(250)
      const dr4 = await drain(s)
      ok('공고 지원하기도 한 번 누르면 막대가 줄어듦 (4초)', dr4.length === 1 && dr4[0].dur === '4s' && dr4[0].w > 200, JSON.stringify(dr4))
      await s.waitForTimeout(4300)
      ok('4초가 지나면 막대가 사라지고 처음 글자로', (await drain(s)).length === 0 && (await ap.getAttribute('data-confirm')) === 'idle', await ap.textContent())
    } else ok('공고 지원하기 버튼이 있음', false, JSON.stringify(await s.$$eval('button', (els) => els.map((e) => e.textContent.trim().slice(0, 30)).filter(Boolean))))
    await s.context().close()

    // ── 5. 관리자 화면의 두 번 누르는 큰 버튼도 같은 막대 · 움직임 줄이기면 막대 없음 ──
    const a = await mk(A)
    await a.goto(`${D}/admin/jobs/${JE}?tab=att`, { waitUntil: 'networkidle' })
    const end = await a.locator('button[data-confirm]').filter({ hasText: '행사 종료하기' }).first().elementHandle({ timeout: 5000 }).catch(() => null)
    if (end) {
      await end.click()
      await a.waitForTimeout(250)
      const dr5 = await drain(a)
      ok("'행사 종료하기' 첫 누름: 막대 (아직 종료 안 됨)", dr5.length === 1 && dr5[0].dur === '4s' && (await end.getAttribute('data-confirm')) === 'armed', JSON.stringify(dr5))
      // ✏️ 2026-12-12: 합류 버튼에서 보던 막대 모양 확인을 여기로 옮김 (합류는 이제 막힘)
      ok('버튼 아래 얇은 막대가 4초 동안 줄어듦 (거꾸로 자람 · 일정한 속도)', dr5[0]?.name === 'grow' && dr5[0]?.dir === 'reverse' && dr5[0]?.fn === 'linear' && dr5[0]?.h === 3 && dr5[0]?.bottom === 0 && dr5[0]?.pos === 'relative' && dr5[0]?.ov === 'hidden', JSON.stringify(dr5))
      if (SHOTS) await a.screenshot({ path: `${SHOTS}/517-admin-confirm.png` })
    } else ok("'행사 종료하기' 버튼이 있음", false)
    await a.context().close()

    const rm = await mk(Q, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/join/${JM}?c=${joinCode(JM, today)}`, { waitUntil: 'networkidle' })
    const xr = (await line(rm))[0]
    // Q: 내일 셋째 회사 확정과 겹침 (언제 돌려도 앞으로의 겹침)
    ok('움직임 줄이기: 겹침 줄은 바로 (톡 없음)', !!xr && xr.anim === 'none', JSON.stringify(xr))
    // ✏️ 2026-12-12 (예전: 두 번 누르는 글자 확인) → Q도 내일 확정과 겹쳐 버튼 대신 안내 (움직임 없이 바로)
    const bmb = await rm.locator('[data-join-blocked]').count()
    ok('움직임 줄이기: 확정과 겹치면 버튼 대신 안내 · 버튼 없음', bmb === 1 && (await btn(rm).count()) === 0, String(bmb))
    await rm.context().close()
    // ✏️ 2026-12-12: 움직임 줄이기 막대 확인도 관리자 '행사 종료하기'로
    const ra = await mk(A, { reducedMotion: 'reduce' })
    await ra.goto(`${D}/admin/jobs/${JE}?tab=att`, { waitUntil: 'networkidle' })
    const re = await ra.locator('button[data-confirm]').filter({ hasText: '행사 종료하기' }).first().elementHandle({ timeout: 5000 }).catch(() => null)
    if (re) {
      await re.click()
      await ra.waitForTimeout(250)
      const drr = await drain(ra)
      ok('움직임 줄이기: 두 번 누르는 버튼은 그대로 · 막대는 안 보임', (await re.getAttribute('data-confirm')) === 'armed' && drr.every((x) => x.display === 'none'), JSON.stringify(drr))
    } else ok("움직임 줄이기: '행사 종료하기' 버튼이 있음", false)
    await ra.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const jid of jobs) for (const a of (await rest(`applications?job_id=eq.${jid}`)) ?? []) if ([P, Q, R, S, W].includes(a.user_id) && !apps.includes(a.id)) apps.push(a.id)
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [P, Q, R, S]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
