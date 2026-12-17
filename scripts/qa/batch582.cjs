// ✏️ 묶음 582 (정기 개선 2026-12-17 06:35 KST) — 새 파일
// 기능 · 관리자 지원자 탭: 여러 날 행사 지원자의 가능일을 날짜 칩으로 (행사 날 모두 · 고른 날 진하게 · 안 고른 날 줄 긋기)
//   · '가능일 n/m일' / '모든 날 n일' · 대기자는 이미 모집 인원이 다 찬 날 주황 '· 참' + '다 찬 날 n일' (확정자는 안 셈)
//   · 칩을 누르면 그날 근무할 수 있는 사람만 (위 날짜 칩과 같은 ?day= 거르기 · 그 칩 굵은 테두리 · 다시 누르면 풀기)
//   · 하루짜리 행사는 위 공고 날짜와 같은 말이라 가능일 줄을 빼고, 한마디·경력이 없으면 빈 회색 상자도 안 남김
//   · 아주 긴 행사(10일 넘음)는 고른 날만 6개 + '외 n일' · 모든 날이면 칩 없이 '모든 날 n일'
// 디자인 · 관리자 홈 '확정 기다리는 지원' 카드도 여러 날 행사는 같은 칩 (누르면 그 공고 지원자 탭 그날 보기) · 하루짜리는 예전 글 그대로
//   · 칩 0.25초 차례로 톡 (움직임 줄이기면 없음) · 토 하늘 · 일 빨강 · 360px 옆 밀림 없음
// 자료 분리 · 다른 회사 대표는 이 공고 지원자 탭(?day=)·홈에서 이 칩·이름을 못 봄
// node scripts/qa/batch582.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5820000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3), O = id('aaaaaaaa', 2)
const U = (n) => id('bbbbbbbb', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const md = (d) => d.slice(5).split('-').map(Number).join('/')
const dowOf = (d) => new Date(d + 'T00:00:00Z').getUTCDay()
const fmt = (d) => `${md(d)}(${'일월화수목금토'[dowOf(d)]})`
const range = (a, b) => { const out = []; for (let n = a; n <= b; n++) out.push(kday(n)); return out }

;(async () => {
  // 자정 전후엔 '오늘'이 바뀌므로 잠깐 기다림
  for (;;) { const m = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3); if (m >= 2 && m <= 1437) break; await new Promise((r) => setTimeout(r, 20e3)) }
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [], apps = [], users = []
  // 다른 회사 대표 O (C3만)
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사582', verified: true, seal_image: null, business_no: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표582', phone: '01058200002', is_super: false })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  const NAME = { 1: '오팔이일', 2: '오팔이둘', 3: '오팔이확정', 4: '오팔이하루', 5: '오팔이긴', 6: '오팔이모두' }
  for (const n of Object.keys(NAME).map(Number)) {
    await rest('users', 'POST', { ...ub, id: U(n), name: NAME[n], phone: `0105820000${n}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
    users.push(U(n))
  }
  // 가짜 DB는 지원을 함께 읽어 오지 않아서 공고에 applications(status, available_dates)를 넣어 둠
  const job = async (n, title, s, e, headcount, list) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: C1, company: { company_name: '주식회사 테스트' }, title, audience: 'worker', created_by: A, status: 'open', start_date: s, end_date: e, start_time: '10:00:00', end_time: '18:00:00', headcount, hidden_fields: [], lat: null, lng: null, gps_required: false, pay_day: null, required_docs: [], applications: list.map(([st, days]) => ({ status: st, available_dates: days })), attendance: [], created_at: at })
    jobs.push(jid)
    return jid
  }
  let k = 0
  const app = async (jid, n, status, dates, message = '') => {
    const u = U(n)
    const [row] = await rest(`jobs?id=eq.${jid}`)
    const aid = id('eeeeeeee', ++k)
    const created = new Date(Date.now() - k * 60e3).toISOString()
    await rest('applications', 'POST', { id: aid, job_id: jid, company_id: C1, user_id: u, status, available_dates: dates, position: null, contract_received_at: null, message, admin_memo: null, held_at: null, decided_at: status === 'approved' ? at : null, created_at: created, job: row, user: { ...ub, id: u, name: NAME[n], phone: `0105820000${n}`, photo_at: null, careers: [], member_type: 'worker' } })
    apps.push(aid)
    return aid
  }
  // ① 4일 행사 · 모집 1명 · 확정 R(첫 두 날) → 대기 P(1·2·4째 날)는 다 찬 날 2일 · 대기 Q(모든 날)도 다 찬 날 2일
  const MD4 = range(2, 5)
  const JM = await job(1, '여러날 칩582', MD4[0], MD4[3], 1, [['approved', [MD4[0], MD4[1]]], ['applied', [MD4[0], MD4[1], MD4[3]]], ['applied', null]])
  const AR = await app(JM, 3, 'approved', [MD4[0], MD4[1]])
  const AP = await app(JM, 1, 'applied', [MD4[0], MD4[1], MD4[3]])
  const AQ = await app(JM, 2, 'applied', null)
  // ② 하루 행사 · 한마디·경력 없음 → 가능일 줄·빈 상자 없음 (홈은 예전 글 '가능일 M/D(요)')
  const JS = await job(2, '하루 칩없음582', kday(3), kday(3), 3, [['applied', [kday(3)]]])
  const AS = await app(JS, 4, 'applied', [kday(3)])
  // ③ 12일 행사 · 8일 고름 → 칩 6개 + '외 2일' · 모든 날 → 칩 없이 '모든 날 12일'
  const L12 = range(10, 21)
  const T8 = [L12[0], L12[1], L12[3], L12[4], L12[6], L12[7], L12[9], L12[11]]
  const JL = await job(3, '긴 행사582', L12[0], L12[11], 5, [['applied', T8], ['applied', null]])
  const AT = await app(JL, 5, 'applied', T8)
  const AU = await app(JL, 6, 'applied', null)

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
  // 칩 줄 읽기 (root: 지원자 탭은 #app-아이디 카드 · 홈은 그 사람 링크가 든 카드)
  const rowOf = (p, sel) =>
    p.evaluate((sel) => {
      const root = typeof sel === 'string' ? document.querySelector(sel) : null
      const card = root ?? null
      if (!card) return { card: false }
      const row = card.querySelector('[data-avail-days]')
      const grey = [...card.querySelectorAll('div.rounded-xl.bg-bg')].filter((e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0 && !e.textContent.trim()).length
      if (!row) return { card: true, row: null, grey, text: card.textContent.replace(/\s+/g, ' ') }
      const r = row.getBoundingClientRect(), cr = card.getBoundingClientRect()
      const st = (e) => ({ anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration, delay: getComputedStyle(e).animationDelay })
      return {
        card: true, grey,
        row: {
          n: row.getAttribute('data-avail-days'), of: row.getAttribute('data-avail-of'),
          count: row.querySelector('[data-avail-count]')?.textContent.trim(),
          full: row.querySelector('[data-avail-full]')?.textContent.trim() ?? null,
          more: row.querySelector('[data-avail-more]')?.textContent.trim() ?? null,
          right: Math.round(r.right), cardRight: Math.round(cr.right), left: Math.round(r.left), sw: row.scrollWidth, cw: row.clientWidth,
          chips: [...row.querySelectorAll('[data-avail-day]')].map((x) => ({ d: x.getAttribute('data-avail-day'), t: x.textContent.trim(), yes: x.hasAttribute('data-avail-yes'), full: x.hasAttribute('data-avail-day-full'), href: x.getAttribute('href'), cls: x.className, label: x.getAttribute('aria-label'), ...st(x) })),
        },
      }
    }, sel)

  try {
    // ── 1. 관리자 지원자 탭 (A · 우리 회사) ──
    const a = await mk(A)
    await a.goto(`${D}/admin/jobs/${JM}?tab=apps`, { waitUntil: 'networkidle' })
    const p1 = await rowOf(a, `#app-${AP}`)
    ok(`① 대기 P: '가능일 3/4일 · 다 찬 날 2일' · 칩 4개(행사 날 모두)`, p1.row?.count === '3/4일' && p1.row.full === '· 다 찬 날 2일' && JSON.stringify(p1.row.chips.map((x) => x.d)) === JSON.stringify(MD4), JSON.stringify(p1.row && [p1.row.count, p1.row.full, p1.row.chips.map((x) => x.d)]))
    const ch = (r, d) => r?.row?.chips.find((x) => x.d === d)
    const c0 = ch(p1, MD4[0]), c2 = ch(p1, MD4[2]), c3 = ch(p1, MD4[3])
    ok(`① 다 찬 날(${md(MD4[0])}) 주황 '· 참' · 읽어 주기 '가능 · 이미 다 참'`, c0?.yes && c0.full && c0.cls.includes('bg-amber-50') && c0.t === `${md(MD4[0])} · 참` && c0.label === `${fmt(MD4[0])} · 가능 · 이미 다 참`, JSON.stringify(c0 && [c0.full, c0.t, c0.label]))
    ok(`① 안 고른 날(${md(MD4[2])}) 흐리게 줄 긋기 · '안 됨'`, c2 && !c2.yes && c2.cls.includes('line-through') && c2.label === `${fmt(MD4[2])} · 안 됨`, JSON.stringify(c2 && [c2.yes, c2.label]))
    const dayCls = (x) => { const w = dowOf(x.d); return w === 6 ? x.cls.includes('text-sky-700') : w === 0 ? x.cls.includes('text-rose-600') : x.cls.includes('text-ink') }
    ok(`① 고른 날·자리 있는 날(${md(MD4[3])}) 보통 칩 (토 하늘 · 일 빨강 · 평일 검정)`, c3?.yes && !c3.full && dayCls(c3), JSON.stringify(c3 && [dowOf(c3.d), c3.cls.match(/text-(sky|rose|ink)\S*/)?.[0]]))
    ok('① 칩 링크 → 같은 화면 그날 거르기 (&day=)', c3?.href === `/admin/jobs/${JM}?tab=apps&day=${MD4[3]}`, c3?.href)
    ok('① 칩 0.25초 차례로 톡 (0 · 30 · 60 · 90ms)', p1.row?.chips.every((x) => x.anim === 'pop' && x.dur === '0.25s') && JSON.stringify(p1.row.chips.map((x) => x.delay)) === JSON.stringify(['0s', '0.03s', '0.06s', '0.09s']), JSON.stringify(p1.row?.chips.map((x) => [x.anim, x.dur, x.delay])))
    ok('① 360px 칩 줄 카드 안 · 넘침 없음', p1.row && p1.row.right <= p1.row.cardRight - 12 && p1.row.left >= 16 && p1.row.sw <= p1.row.cw + 1, JSON.stringify(p1.row && [p1.row.left, p1.row.right, p1.row.cardRight, p1.row.sw, p1.row.cw]))
    const q1 = await rowOf(a, `#app-${AQ}`)
    ok(`① 대기 Q(고른 날 없음 = 모든 날): '모든 날 4일 · 다 찬 날 2일' · 칩 4개 모두 진하게`, q1.row?.count === '모든 날 4일' && q1.row.full === '· 다 찬 날 2일' && q1.row.chips.length === 4 && q1.row.chips.every((x) => x.yes), JSON.stringify(q1.row && [q1.row.count, q1.row.full, q1.row.chips.map((x) => x.yes)]))
    // 확정자 R: 자리 차지한 날을 '다 참'으로 세지 않음 (확정 카드는 접힌 칸 · #app-로 오면 펼쳐짐)
    await a.goto(`${D}/admin/jobs/${JM}?tab=apps#app-${AR}`, { waitUntil: 'networkidle' })
    await a.waitForSelector(`#app-${AR} [data-avail-days]`, { timeout: 15000 }).catch(() => {})
    const r1 = await rowOf(a, `#app-${AR}`)
    ok(`① 확정 R: '2/4일' · 다 찬 날 표시 없음 (본인이 차지한 자리)`, r1.row?.count === '2/4일' && r1.row.full === null && r1.row.chips.every((x) => !x.full), JSON.stringify(r1.row && [r1.row.count, r1.row.full]))
    ok('① 화면 옆 밀림 없음 (360px)', await noSide(a))
    if (SHOTS) {
      await a.locator(`#app-${AP}`).scrollIntoViewIfNeeded()
      await a.waitForTimeout(400)
      await a.locator(`#app-${AP}`).screenshot({ path: `${SHOTS}/582-apps-card.png` })
    }
    // 칩 누르면 → 그날 근무할 수 있는 사람만 (R은 그날 안 됨 → 빠짐) · 그 칩 굵은 테두리 · 다시 누르면 풀림
    await a.locator(`#app-${AP} [data-avail-day="${MD4[3]}"]`).click()
    await a.waitForURL((u) => u.searchParams.get('day') === MD4[3], { timeout: 15000 })
    await a.waitForTimeout(700)
    const f = await a.evaluate(({ AP, AQ, AR, d }) => ({
      p: !!document.getElementById(`app-${AP}`), q: !!document.getElementById(`app-${AQ}`), r: !!document.getElementById(`app-${AR}`),
      on: document.querySelector(`#app-${AP} [data-avail-day="${d}"]`)?.className.includes('ring-2'),
      href: document.querySelector(`#app-${AP} [data-avail-day="${d}"]`)?.getAttribute('href'),
    }), { AP, AQ, AR, d: MD4[3] })
    ok(`① ${md(MD4[3])} 칩 누름 → P·Q만 (R은 그날 안 돼서 빠짐) · 그 칩 굵은 테두리 · 다시 누르면 풀기 링크`, f.p && f.q && !f.r && f.on && f.href === `/admin/jobs/${JM}?tab=apps`, JSON.stringify(f))
    if (SHOTS) await a.locator(`#app-${AP}`).screenshot({ path: `${SHOTS}/582-apps-day.png` })
    await a.locator(`#app-${AP} [data-avail-day="${MD4[3]}"]`).click()
    await a.waitForURL((u) => !u.searchParams.get('day'), { timeout: 15000 })
    ok('① 다시 누르면 거르기 풀림', !(await a.evaluate(() => new URL(location.href).searchParams.get('day'))))
    // ② 하루짜리: 가능일 줄 없음 · 빈 회색 상자 없음
    await a.goto(`${D}/admin/jobs/${JS}?tab=apps`, { waitUntil: 'networkidle' })
    const s1 = await rowOf(a, `#app-${AS}`)
    ok('② 하루 행사: 가능일 칩·글 없음 (위 공고 날짜와 같은 말) · 빈 회색 상자 없음', s1.card && s1.row === null && !/가능일/.test(s1.text) && s1.grey === 0, JSON.stringify([s1.card, s1.row, s1.grey]))
    // ③ 긴 행사: 고른 날 6개 + '외 2일' · 모든 날은 칩 없이
    await a.goto(`${D}/admin/jobs/${JL}?tab=apps`, { waitUntil: 'networkidle' })
    const t1 = await rowOf(a, `#app-${AT}`)
    ok(`③ 12일 행사 8일 고름: '8/12일' · 고른 날 칩 6개만 + '외 2일'`, t1.row?.count === '8/12일' && JSON.stringify(t1.row.chips.map((x) => x.d)) === JSON.stringify(T8.slice(0, 6)) && t1.row.more === '외 2일', JSON.stringify(t1.row && [t1.row.count, t1.row.chips.map((x) => x.d), t1.row.more]))
    const u1 = await rowOf(a, `#app-${AU}`)
    ok(`③ 12일 행사 모든 날: '모든 날 12일' · 칩 없음`, u1.row?.count === '모든 날 12일' && u1.row.chips.length === 0 && u1.row.more === null, JSON.stringify(u1.row && [u1.row.count, u1.row.chips.length]))
    ok('③ 360px 칩 줄 넘침 없음 · 화면 옆 밀림 없음', t1.row && t1.row.sw <= t1.row.cw + 1 && t1.row.right <= t1.row.cardRight - 12 && (await noSide(a)), JSON.stringify(t1.row && [t1.row.sw, t1.row.cw, t1.row.right, t1.row.cardRight]))

    // ── 2. 관리자 홈 '확정 기다리는 지원' 카드 ──
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const homeCard = async (aid) => {
      await a.evaluate((aid) => {
        document.querySelectorAll('[data-home582]').forEach((e) => e.removeAttribute('data-home582'))
        const box = document.querySelector(`input[name="app"][value="${aid}"]`)
        const c = box?.closest('.card')
        if (c && c.getBoundingClientRect().height > 0) c.setAttribute('data-home582', '')
      }, aid)
      return rowOf(a, '[data-home582]')
    }
    const hp = await homeCard(AP)
    ok(`홈 P 카드: '가능일 3/4일' 칩 4개 · 칩 → 그 공고 지원자 탭 그날 보기`, hp.row?.count === '3/4일' && hp.row.chips.length === 4 && ch(hp, MD4[3])?.href === `/admin/jobs/${JM}?tab=apps&day=${MD4[3]}`, JSON.stringify(hp.row && [hp.row.count, hp.row.chips.length, ch(hp, MD4[3])?.href]))
    ok('홈 칩: 다 찬 날 표시는 안 함 (지원자 탭에서 봄) · 0.25초 톡', hp.row?.full === null && hp.row.chips.every((x) => !x.full && x.anim === 'pop' && x.dur === '0.25s'), JSON.stringify(hp.row?.chips.map((x) => [x.full, x.anim])))
    const hq = await homeCard(AQ)
    ok(`홈 Q 카드(고른 날 없음): '모든 날 4일' 칩 4개 (예전엔 가능일 줄이 아예 없었음)`, hq.row?.count === '모든 날 4일' && hq.row.chips.length === 4, JSON.stringify(hq.row && [hq.row.count, hq.row.chips.length]))
    const hs = await homeCard(AS)
    ok(`홈 하루 행사 S 카드: 예전 글 '가능일 ${fmt(kday(3))}' 그대로 · 칩 없음`, hs.card && hs.row === null && hs.text.includes(`가능일 ${fmt(kday(3))}`), JSON.stringify([hs.card, hs.row, hs.text?.match(/가능일 \S+/)?.[0]]))
    const ht = await homeCard(AT)
    ok(`홈 긴 행사 T 카드: '8/12일' 칩 6개 + '외 2일'`, ht.row?.count === '8/12일' && ht.row.chips.length === 6 && ht.row.more === '외 2일', JSON.stringify(ht.row && [ht.row.count, ht.row.chips.length, ht.row.more]))
    ok('홈 360px 칩 줄 카드 안 · 화면 옆 밀림 없음', hp.row && hp.row.right <= hp.row.cardRight - 12 && hp.row.sw <= hp.row.cw + 1 && (await noSide(a)), JSON.stringify(hp.row && [hp.row.right, hp.row.cardRight, hp.row.sw, hp.row.cw]))
    if (SHOTS) {
      await a.locator('[data-home582]').count() // keep last marked
      await homeCard(AP)
      await a.locator('[data-home582]').scrollIntoViewIfNeeded()
      await a.waitForTimeout(400)
      await a.locator('[data-home582]').screenshot({ path: `${SHOTS}/582-home-card.png` })
    }
    // 홈 칩 누르면 → 지원자 탭 그날 보기
    await homeCard(AP)
    await a.locator(`[data-home582] [data-avail-day="${MD4[1]}"]`).click()
    await a.waitForURL((u) => u.pathname === `/admin/jobs/${JM}` && u.searchParams.get('day') === MD4[1], { timeout: 15000 })
    await a.waitForTimeout(600)
    ok(`홈 칩 누름 → 지원자 탭 ${md(MD4[1])} 보기 · 그 칩 굵은 테두리`, await a.evaluate(({ AP, d }) => document.querySelector(`#app-${AP} [data-avail-day="${d}"]`)?.className.includes('ring-2'), { AP, d: MD4[1] }))
    await a.context().close()

    // ── 3. 움직임 줄이기 ──
    const ar = await mk(A, { reducedMotion: 'reduce' })
    await ar.goto(`${D}/admin/jobs/${JM}?tab=apps`, { waitUntil: 'networkidle' })
    const pr = await rowOf(ar, `#app-${AP}`)
    ok('움직임 줄이기: 칩 톡 없음', pr.row?.chips.length === 4 && pr.row.chips.every((x) => x.anim === 'none'), JSON.stringify(pr.row?.chips.map((x) => x.anim)))
    await ar.context().close()

    // ── 4. 자료 분리: 다른 회사 대표 O ──
    const o = await mk(O)
    const res = await o.goto(`${D}/admin/jobs/${JM}?tab=apps&day=${MD4[3]}`, { waitUntil: 'networkidle' })
    const ot = await o.evaluate(() => document.body.textContent)
    ok('O: 남의 회사 공고 지원자 탭(?day=) → 칩·이름 안 보임', (await o.locator('[data-avail-days]').count()) === 0 && !/오팔이/.test(ot), JSON.stringify([res?.status(), o.url().replace(D, '')]))
    await o.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const oh = await o.evaluate(() => document.body.textContent)
    ok('O: 홈에 이 지원자 카드·칩 없음', (await o.locator('[data-avail-days]').count()) === 0 && !/오팔이|여러날 칩582|긴 행사582/.test(oh))
    await o.context().close()
    // W(근무자)는 관리자 화면 자체가 막힘
    const w = await mk(W)
    await w.goto(`${D}/admin/jobs/${JM}?tab=apps`, { waitUntil: 'networkidle' })
    ok('W(근무자): 관리자 지원자 탭 안 열림 · 칩 없음', (await w.locator('[data-avail-days]').count()) === 0 && !/오팔이/.test(await w.evaluate(() => document.body.textContent)), w.url().replace(D, ''))
    await w.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of users) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    await rest(`company_members?user_id=eq.${O}`, 'DELETE')
    await rest(`users?id=eq.${O}`, 'DELETE')
    await rest(`companies?id=eq.${C3}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
