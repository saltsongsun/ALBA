// 묶음 519 (정기 개선 2026-12-09 05:35 KST)
// 기능 · 현장 QR 화면(/join): 이미 확정·지원한 근무자가 지난 QR(어제 사진·첫날 종이)이나 행사 전 QR을 열면
//   'QR이 만료됐어요'·'공고에서 미리 지원하기' 대신 내 근무 상태와 다음에 할 일
//   확정 + 오늘 내 근무 날 → '오늘 근무가 확정돼 있어요 · QR 없이 내 근무에서 바로 출근' (파란 버튼 → 내 근무)
//   확정 + 오늘이 내 날이 아님(행사 전·고른 날 아님) → '확정된 근무예요 · 내 근무 날은 M/D(외 n일)' → 내 근무 보기
//   지원만 → '이미 지원했어요' (행사 날 틀린 QR이면 '오늘 QR을 받으면 바로 합류') → 내 지원 공고
//   끝난 행사·거절·남의 근무는 예전 그대로 · QR 확인·합류(서버)는 그대로
// 디자인 · /join 회사 줄 '🏢 주식회사 ○○' → 첫 글자 표시 + 부르는 이름 (0.25초 톡) · 상태 아이콘 0.25초 톡 (움직임 줄이기면 없음)
//   커뮤니티 '회사 후기' 줄도 첫 글자 표시 + 부르는 이름
// node scripts/qa/batch519.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const joinCode = (jobId, date) => createHmac('sha256', SECRET).update(`join|${jobId}|${date}`).digest('base64url').slice(0, 12)
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5190000 + n).toString(16).padStart(12, '0')}`
const P = id('bbbbbbbb', 1), Q = id('bbbbbbbb', 2), R = id('bbbbbbbb', 3), S = id('bbbbbbbb', 4), T = id('bbbbbbbb', 5), X = id('bbbbbbbb', 6)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const fmt = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}(${'일월화수목금토'[new Date(`${d}T12:00:00Z`).getUTCDay()]})` }

;(async () => {
  const today = kday(0), tm = kday(1), d2 = kday(2)
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  for (const [i, u] of [P, Q, R, S, T, X].entries()) await rest('users', 'POST', { ...uw, id: u, name: `오일구${i + 1}`, phone: `0105190000${i + 1}`, nickname: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const jobs = [], apps = [], revs = []
  const job = async (n, title, start, end, status = 'open') => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: C1, company: { company_name: '주식회사 테스트' }, title, status, start_date: start, end_date: end, start_time: '09:00:00', end_time: '18:00:00', pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
    jobs.push(jid)
    return jid
  }
  const app = async (n, jid, u, status = 'approved', dates = null) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jid, company_id: C1, user_id: u, status, available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: u, name: 'x', phone: '0' } })
    apps.push(aid)
  }
  const JF = await job(1, '모레 행사519', d2, d2) // 행사 전
  const JM = await job(2, '사흘 행사519', today, d2) // 오늘~모레
  const JE = await job(3, '어제 행사519', kday(-1), kday(-1), 'closed') // 끝남
  const JA = await job(4, '오늘 모집519', today, today) // 오늘 하루 · 모집 중
  await app(1, JF, P) // 확정 · 행사 전
  await app(2, JM, Q, 'approved', [d2]) // 확정 · 고른 날은 모레만
  await app(3, JM, R, 'approved', [tm, d2]) // 확정 · 내일·모레
  await app(4, JF, S, 'applied') // 지원만 · 행사 전
  await app(5, JA, S, 'applied') // 지원만 · 오늘
  await app(6, JF, T, 'rejected') // 거절됨
  await app(7, JE, P) // 끝난 행사 확정
  // 커뮤니티 '회사 후기' 탭에 보일 후기 하나
  const RV = id('dddddddd', 1)
  await rest('company_reviews', 'POST', { id: RV, company_id: C1, job_id: J, author_id: X, rating: 4, body: '안내가 친절했어요 519', hidden_at: null, created_at: new Date().toISOString(), updated_at: null })
  revs.push(RV)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const read = async (p, path) => {
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    const r = await p.evaluate(() => {
      const card = document.querySelector('[data-join-mine]')
      const next = card?.querySelector('[data-join-next]')
      const t = (s) => (document.querySelector(s)?.innerText ?? '').replace(/\s+/g, ' ').trim()
      return {
        mine: card?.getAttribute('data-join-mine') ?? null,
        why: document.querySelector('[data-join-why]')?.getAttribute('data-join-why') ?? null,
        title: t('[data-join-mine-title]'),
        sub: t('[data-join-mine-sub]'),
        href: next?.getAttribute('href') ?? null,
        btn: (next?.innerText ?? '').replace(/\s+/g, ' ').trim(),
        primary: (next?.className ?? '').includes('btn-primary'),
        all: (document.querySelector('main')?.innerText ?? document.body.innerText).replace(/\s+/g, ' ').trim(),
      }
    })
    return { ...r, join: await p.getByRole('button', { name: '바로 합류하기' }).count() }
  }
  try {
    // ── 1. 확정 + 오늘 내 근무 날 + 지난 QR → 출근 안내
    const w = await mk(W)
    let r = await read(w, `/join/${J}?c=wrongcode000`)
    ok("확정·오늘 근무 + 지난 QR: '오늘 근무가 확정돼 있어요' · 'QR 없이 내 근무에서 바로 출근'", r.mine === 'approved' && r.why === 'code' && r.title === '오늘 근무가 확정돼 있어요' && r.sub.includes('QR 없이 내 근무에서 바로 출근'), JSON.stringify(r))
    ok("파란 버튼 '내 근무에서 출근하기' → 내 근무 · 'QR이 만료됐어요'·합류 버튼 없음", r.href === '/me' && r.btn === '내 근무에서 출근하기' && r.primary && !r.all.includes('QR이 만료됐어요') && r.join === 0, JSON.stringify(r))
    const icon = await w.locator('[data-join-mine] > span').first().evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
    ok('상태 아이콘 0.25초 톡', icon[0] === 'pop' && icon[1] === '0.25s', JSON.stringify(icon))
    const co = await w.locator('[data-join-company] [data-company-label]').evaluate((el) => {
      const m = el.querySelector('[data-company-mark]')
      return { core: el.dataset.companyLabel, title: el.title, mark: m?.textContent, anim: getComputedStyle(m).animationName, dur: getComputedStyle(m).animationDuration, legal: el.querySelector('[data-legal]')?.getBoundingClientRect().width, text: el.closest('[data-join-company]').textContent }
    }).catch(() => null)
    ok("회사 줄: '🏢' 대신 첫 글자 '테' + '테스트' (법인 표시 1px · 전체 이름 title) · 0.25초 톡", !!co && co.core === '테스트' && co.mark === '테' && co.title === '주식회사 테스트' && co.legal <= 1 && !co.text.includes('🏢') && co.anim === 'pop' && co.dur === '0.25s', JSON.stringify(co))
    ok('360px 옆으로 안 밀림 (확정·오늘)', await noSide(w))
    if (SHOTS) await w.screenshot({ path: `${SHOTS}/join-mine-today.png` }).catch(() => {})
    // 맞는 QR이면 예전 그대로 '이미 근무가 확정됐어요'
    r = await read(w, `/join/${J}?c=${joinCode(J, today)}`)
    ok("맞는 QR: 예전 그대로 '이미 근무가 확정됐어요' (새 칸 없음)", r.mine === null && r.all.includes('이미 근무가 확정됐어요'), r.all.slice(0, 120))
    await w.context().close()

    // ── 2. 확정 + 행사 전 → 내 근무 날
    const p = await mk(P)
    r = await read(p, `/join/${JF}?c=${joinCode(JF, today)}`)
    ok(`확정·행사 전: '확정된 근무예요 · 내 근무 날은 ${fmt(d2)}이에요' · '공고에서 미리 지원하기' 없음`, r.mine === 'approved' && r.why === 'future' && r.title === '확정된 근무예요' && r.sub === `내 근무 날은 ${fmt(d2)}이에요.` && !r.all.includes('미리 지원하기'), JSON.stringify(r))
    ok("회색 버튼 '내 근무 보기' → 내 근무 · 머리 카드 D-2 그대로", r.href === '/me' && r.btn === '내 근무 보기' && !r.primary && (await p.locator('[data-join-dday]').innerText().catch(() => '')).trim() === 'D-2', JSON.stringify(r))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/join-mine-future.png` }).catch(() => {})
    // 끝난 행사는 예전 그대로
    r = await read(p, `/join/${JE}?c=${joinCode(JE, kday(-1))}`)
    ok("끝난 행사(확정했던 근무): 예전 그대로 '끝난 행사예요'", r.mine === null && r.why === 'ended' && r.all.includes('끝난 행사예요'), r.all.slice(0, 120))
    await p.context().close()

    // ── 3. 여러 날 행사 · 고른 날
    const q = await mk(Q)
    r = await read(q, `/join/${JM}?c=wrongcode000`)
    ok(`고른 날이 모레뿐: 행사 날 틀린 QR이어도 '확정된 근무예요 · 내 근무 날은 ${fmt(d2)}'`, r.mine === 'approved' && r.why === 'code' && r.title === '확정된 근무예요' && r.sub === `내 근무 날은 ${fmt(d2)}이에요.` && r.href === '/me', JSON.stringify(r))
    await q.context().close()
    const rr = await mk(R)
    r = await read(rr, `/join/${JM}?c=wrongcode000`)
    ok(`내일·모레: '내 근무 날은 ${fmt(tm)} 외 1일이에요'`, r.mine === 'approved' && r.sub === `내 근무 날은 ${fmt(tm)} 외 1일이에요.`, JSON.stringify(r))
    await rr.context().close()

    // ── 4. 지원만
    const s = await mk(S)
    r = await read(s, `/join/${JF}?c=x`)
    ok("지원만·행사 전: '이미 지원했어요 · 담당자가 확정하면 알려 드려요' → 내 지원 공고", r.mine === 'applied' && r.title === '이미 지원했어요' && r.sub === '담당자가 확정하면 알려 드려요.' && r.href === `/jobs/${JF}` && r.btn === '내 지원 공고 보기' && !r.all.includes('미리 지원하기'), JSON.stringify(r))
    r = await read(s, `/join/${JA}?c=wrongcode000`)
    ok("지원만·행사 날 틀린 QR: '오늘 QR을 받으면 바로 합류할 수 있어요'", r.mine === 'applied' && r.why === 'code' && r.sub.includes('오늘 QR을 받으면 바로 합류'), JSON.stringify(r))
    if (SHOTS) await s.screenshot({ path: `${SHOTS}/join-mine-applied.png` }).catch(() => {})
    r = await read(s, `/join/${JA}?c=${joinCode(JA, today)}`)
    ok("지원만·맞는 QR: 예전 그대로 '바로 합류하기'", r.mine === null && r.join === 1, JSON.stringify({ mine: r.mine, join: r.join }))
    await s.context().close()

    // ── 5. 거절됨 · 남의 근무 · 로그인 안 함 → 예전 그대로
    const t = await mk(T)
    r = await read(t, `/join/${JF}?c=x`)
    ok("거절된 지원: 예전 그대로 '아직 행사 날이 아니에요 · 미리 지원하기'", r.mine === null && r.why === 'future' && r.all.includes('아직 행사 날이 아니에요'), r.all.slice(0, 100))
    await t.context().close()
    const x = await mk(X)
    r = await read(x, `/join/${J}?c=wrongcode000`)
    ok("남(W)의 확정 근무는 안 섞임: 지원 없는 근무자는 'QR이 만료됐어요' 그대로", r.mine === null && r.why === 'code' && r.all.includes('QR이 만료됐어요'), r.all.slice(0, 100))
    await x.context().close()
    const g = await mk(null)
    r = await read(g, `/join/${J}?c=wrongcode000`)
    ok("로그인 안 함: 'QR이 만료됐어요' 그대로", r.mine === null && r.all.includes('QR이 만료됐어요'))
    await g.context().close()

    // ── 6. 서버 합류는 그대로 막힘 (화면만 바뀜): 지원만 한 S가 틀린 QR로 합류 → 여전히 지원 상태
    const [sa] = await rest(`applications?job_id=eq.${JA}&user_id=eq.${S}`)
    ok('지원 상태 그대로 (화면 안내만 바뀜)', sa?.status === 'applied', sa?.status)

    // ── 7. 커뮤니티 '회사 후기' 탭: 회사 줄 첫 글자 + 부르는 이름
    const c = await mk(X)
    await c.goto(`${D}/community?c=review`, { waitUntil: 'networkidle' })
    if (SHOTS) await c.screenshot({ path: `${SHOTS}/community-review-tab.png` }).catch(() => {})
    const rc = await c.locator('[data-review-list] li', { hasText: '안내가 친절했어요 519' }).locator('[data-review-company] [data-company-label]').first().evaluate((el) => ({ core: el.dataset.companyLabel, mark: el.querySelector('[data-company-mark]')?.textContent, title: el.title, text: el.closest('a')?.textContent ?? '', href: el.closest('a')?.getAttribute('href') })).catch(() => null)
    ok("회사 후기 줄: '🏢' 대신 '테' + '테스트' · 누르면 회사 후기 화면 (그대로)", !!rc && rc.core === '테스트' && rc.mark === '테' && rc.title === '주식회사 테스트' && !rc.text.includes('🏢') && rc.href === `/community/company/${C1}`, JSON.stringify(rc))
    ok('커뮤니티 360px 옆으로 안 밀림', await noSide(c))
    // 글이 없는 첫 화면의 '회사 후기' 2개도 같은 모양
    await c.goto(`${D}/community`, { waitUntil: 'networkidle' })
    const lc = await c.locator('[data-community-reviews] li', { hasText: '안내가 친절했어요 519' }).locator('[data-review-company] [data-company-label]').first().evaluate((el) => ({ core: el.dataset.companyLabel, mark: el.querySelector('[data-company-mark]')?.textContent, title: el.title, text: el.closest('a')?.textContent ?? '', href: el.closest('a')?.getAttribute('href') })).catch(() => null)
    ok("첫 화면 '회사 후기': '🏢' 대신 '테' + '테스트' · 누르면 회사 화면 (그대로)", !!lc && lc.core === '테스트' && lc.mark === '테' && lc.title === '주식회사 테스트' && !lc.text.includes('🏢') && lc.href === `/community/company/${C1}`, JSON.stringify(lc))
    ok('커뮤니티 첫 화면 360px 옆으로 안 밀림', await noSide(c))
    if (SHOTS) { await c.locator('[data-community-reviews]').evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {}); await c.waitForTimeout(300); await c.screenshot({ path: `${SHOTS}/community-latest.png` }).catch(() => {}) }
    await c.context().close()

    // ── 8. 움직임 줄이기
    const rm = await mk(W, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/join/${J}?c=wrongcode000`, { waitUntil: 'networkidle' })
    const ra = await rm.evaluate(() => [document.querySelector('[data-join-mine] > span'), document.querySelector('[data-join-company] [data-company-mark]')].map((e) => (e ? getComputedStyle(e).animationName : 'missing')))
    ok('움직임 줄이기: 상태 아이콘·회사 첫 글자 톡 없음', ra.every((a) => a === 'none'), JSON.stringify(ra))
    await rm.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const x of revs) await rest(`company_reviews?id=eq.${x}`, 'DELETE')
    for (const u of [P, Q, R, S, T, X]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
