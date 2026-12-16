// 묶음 580 (정기 개선 2026-12-16 22:35 KST)
// 기능 · 근무자 '내 근무' 맨 위 '새로 확정된 근무 n건' (최근 24시간 안에 담당자가 확정한 예정 근무 · 취소된 공고 뺌)
//   + '회사(부르는 이름 · 법인 표시 1px) M/D(요)' 2건까지 · '외 n건' → 누르면 그 근무 카드로 (테두리 한 번)
//   + 카드마다 '✓ 새로 확정 · 방금 / 오늘 HH:MM / 어제 HH:MM'
// 디자인 · '이번 주' 칸 오른쪽 위 초록 점 + 머리 줄 '· 새 확정 n일' · 0.25초 올라옴/톡 (움직임 줄이기면 없음) · 360px 옆 밀림 없음
// 자료 분리 점검 38 · 다른 근무자에겐 안 보임 · 다른 근무자가 억지로 남의 확정 근무 취소 → 막힘 (확정 그대로)
//   · 다른 회사 관리자가 억지로 확정 → 막힘 (대기 그대로 · '새로 확정' 안 생김) · 대조: 우리 회사 관리자가 확정하면 그 근무자에게 '방금'
// node scripts/qa/batch580.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5800000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const P = id('bbbbbbbb', 1), Q = id('bbbbbbbb', 2), R = id('bbbbbbbb', 3)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kdate = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10)
const ktime = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(11, 16)
const md = (d) => d.slice(5).split('-').map(Number).join('/')
const fmt = (d) => { const [, m, day] = d.split('-').map(Number); return `${m}/${day}(${'일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()]})` }
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || '') }
    },
    { id: idOf(file, name), args },
  )

;(async () => {
  // 자정 1분 전후엔 '오늘'이 바뀌므로 잠깐 기다림
  for (;;) { const m = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3); if (m >= 2 && m <= 1437) break; await new Promise((r) => setTimeout(r, 20e3)) }
  const today = kday(0)
  const now = Date.now()
  const at = new Date(now - 5 * 864e5).toISOString()
  const ago = (min) => new Date(now - min * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째580', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5801', created_at: at })
  for (const [u, n] of [[P, '오팔공'], [Q, '오팔공둘'], [R, '오팔공셋']]) await rest('users', 'POST', { ...uw, id: u, name: n, phone: `0105800000${[P, Q, R].indexOf(u) + 1}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const coName = { [C1]: '주식회사 테스트', [C2]: '주식회사 둘째580' }
  const jobs = [], apps = []
  const job = async (n, co, title, d, extra = {}) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: d, end_date: d, start_time: '10:00:00', end_time: '18:00:00', lat: null, lng: null, gps_required: false, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at, ...extra })
    jobs.push(jid)
    return jid
  }
  const app = async (n, jid, u, status, decided) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jid, company_id: full.company_id, user_id: u, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: decided, held_at: null, created_at: at, job: full, user: { id: u, name: 'x', phone: '0' } })
    apps.push(aid)
    return aid
  }
  // P: 방금 확정(우리 회사 +2) · 3시간 전 확정(둘째 회사 +4) · 30시간 전 확정(+3 · 새로 아님) · 1시간 전 확정이지만 취소된 공고(+5) · 대기(둘째 회사 +6)
  const P1 = await app(1, await job(1, C1, '테스트 확정 행사580', kday(2)), P, 'approved', ago(5))
  const P2 = await app(2, await job(2, C2, '둘째 확정 행사580', kday(4)), P, 'approved', ago(180))
  const P3 = await app(3, await job(3, C1, '예전 확정 행사580', kday(3)), P, 'approved', ago(30 * 60))
  const P4 = await app(4, await job(4, C1, '취소된 행사580', kday(5), { status: 'cancelled' }), P, 'approved', ago(60))
  const P5 = await app(5, await job(5, C2, '둘째 대기 행사580', kday(6)), P, 'applied', null)
  // Q: 30시간 전 확정 하나 (새로 아님) + 우리 회사 대기 하나 (대조: 담당자가 확정하면 '방금')
  const Q1 = await app(6, await job(6, C1, '큐 예전 행사580', kday(2)), Q, 'approved', ago(30 * 60))
  const Q2 = await app(7, await job(7, C1, '큐 대기 행사580', kday(3)), Q, 'applied', null)
  // R: 오늘 근무 + 새로 확정된 예정 근무 하나(+1) → '예정된 근무' 목록 카드로
  await app(8, await job(8, C1, '알 오늘 행사580', today, { start_time: '00:00:00', end_time: '23:59:00' }), R, 'approved', ago(3 * 24 * 60))
  const R2 = await app(9, await job(9, C2, '알 내일 행사580', kday(1)), R, 'approved', ago(20))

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
  const SEEN = `(e) => { if (!e) return null; const c = e.cloneNode(true); c.querySelectorAll('.size-px').forEach((x) => x.remove()); return c.textContent.replace(/\\s+/g, ' ').trim() }`
  const pill = (p) =>
    p.$$eval('[data-fresh-ok-top]', (els, seen) =>
      els.map((e) => {
        const r = e.getBoundingClientRect(), what = e.querySelector('[data-fresh-ok-what]'), icon = e.querySelector('[aria-hidden]')
        return {
          n: e.getAttribute('data-fresh-ok-top'), href: e.getAttribute('href'), head: e.querySelector('.font-bold')?.textContent.trim(),
          what: eval(seen)(what), whatFull: what?.textContent.replace(/\s+/g, ' ').trim(), sw: what?.scrollWidth, cw: what?.clientWidth,
          items: [...e.querySelectorAll('[data-fresh-ok-item]')].map((x) => x.getAttribute('data-fresh-ok-item')),
          legal: [...e.querySelectorAll('.size-px')].map((x) => Math.round(x.getBoundingClientRect().width)),
          anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration,
          ianim: icon && getComputedStyle(icon).animationName, idur: icon && getComputedStyle(icon).animationDuration,
          left: Math.round(r.left), right: Math.round(r.right), h: Math.round(r.height),
        }
      }),
    SEEN)
  const lines = (p) =>
    p.$$eval('[data-fresh-ok]', (els) =>
      els.map((e) => ({
        id: e.getAttribute('data-fresh-ok'), card: e.closest('[id^="work-"]')?.id, text: [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim(),
        anim: getComputedStyle(e.querySelector('span')).animationName, dur: getComputedStyle(e.querySelector('span')).animationDuration,
        right: Math.round(e.getBoundingClientRect().right), h: Math.round(e.getBoundingClientRect().height),
      })),
    )
  const dots = (p) =>
    p.$$eval('[data-week-fresh]', (els) =>
      els.map((e) => {
        const a = e.closest('a'), r = e.getBoundingClientRect()
        return { d: e.getAttribute('data-week-fresh'), label: a?.getAttribute('aria-label'), anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration, right: Math.round(r.right), w: Math.round(r.width) }
      }),
    )
  const weekCount = (p) => p.$eval('[data-week-fresh-count]', (e) => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => null)

  try {
    // ── 1. P: 맨 위 '새로 확정된 근무 2건' ──
    const p = await mk(P)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const x = (await pill(p))[0]
    const when2 = `${kdate(now - 180 * 60e3) === today ? '오늘' : '어제'} ${ktime(now - 180 * 60e3)}`
    ok("맨 위 한 줄 '새로 확정된 근무 2건' (취소된 공고·30시간 전·대기 뺌)", x?.n === '2' && x?.head === '새로 확정된 근무 2건' && JSON.stringify(x?.items) === JSON.stringify([P1, P2]), JSON.stringify([x?.n, x?.head, x?.items]))
    ok(`'테스트 ${md(kday(2))} · 둘째580 ${md(kday(4))}' (부르는 이름 · 첫 근무 날 순 · 2건이면 요일 없이)`, x?.what === `테스트 ${md(kday(2))} · 둘째580 ${md(kday(4))}` && x?.whatFull.includes('주식회사 테스트') && x?.whatFull.includes('주식회사 둘째580'), x?.what)
    ok('법인 표시는 1px 안쪽 (2개)', x?.legal.length === 2 && x.legal.every((w) => w <= 1), JSON.stringify(x?.legal))
    ok('누르면 가장 빠른 새 확정 근무 카드로 (#work-…)', x?.href === `#work-${P1}`, x?.href)
    ok('0.25초 올라옴 (rise) + ✓ 톡 (pop 0.25초)', x?.anim === 'rise' && x?.dur === '0.25s' && x?.ianim === 'pop' && x?.idur === '0.25s', JSON.stringify([x?.anim, x?.dur, x?.ianim, x?.idur]))
    ok('360px: 둘째 줄 넘침 없음 · 카드 안 (16~344px)', x && x.sw <= x.cw + 1 && x.left >= 16 && x.right <= 344, JSON.stringify(x && [x.sw, x.cw, x.left, x.right]))
    const l = await lines(p)
    const l1 = l.find((y) => y.id === P1), l2 = l.find((y) => y.id === P2)
    ok("카드 줄은 새로 확정된 두 근무에만 (예전 확정·취소·대기 없음)", l.length === 2 && !!l1 && !!l2, JSON.stringify(l.map((y) => y.id)))
    ok("방금 확정 → '새로 확정 · 방금' (큰 다음 근무 카드)", l1?.text === '새로 확정 · 방금' && l1?.card === `work-${P1}`, JSON.stringify([l1?.text, l1?.card]))
    ok(`3시간 전 확정 → '✓ 새로 확정 · ${when2}' (예정된 근무 목록)`, l2?.text === `새로 확정 · ${when2}` && l2?.card === `work-${P2}`, l2?.text)
    ok('카드 ✓ 0.25초 톡 · 한 줄 · 칸 안', [l1, l2].every((y) => y && y.anim === 'pop' && y.dur === '0.25s' && y.h <= 20 && y.right <= 344), JSON.stringify([l1, l2].map((y) => y && [y.anim, y.dur, y.h, y.right])))
    const d = await dots(p)
    ok(`이번 주 칸 초록 점: ${fmt(kday(2))}·${fmt(kday(4))}만`, JSON.stringify(d.map((y) => y.d).sort()) === JSON.stringify([kday(2), kday(4)]), JSON.stringify(d.map((y) => y.d)))
    ok("점 있는 칸 읽어 주기에 ' · 새로 확정'", d.length === 2 && d.every((y) => y.label?.endsWith(' · 새로 확정')), JSON.stringify(d.map((y) => y.label)))
    ok('점 0.25초 톡 · 화면 안 (12px)', d.every((y) => y.anim === 'pop' && y.dur === '0.25s' && y.right <= 360 && y.w === 12), JSON.stringify(d.map((y) => [y.anim, y.dur, y.right, y.w])))
    ok("이번 주 머리 줄 '· 새 확정 2일'", (await weekCount(p)) === '· 새 확정 2일', await weekCount(p))
    ok('화면 옆 밀림 없음 (360px)', await noSide(p))
    if (SHOTS) {
      await p.locator('[data-fresh-ok-top]').screenshot({ path: `${SHOTS}/580-fresh-top.png` })
      await p.locator('[data-week-fresh]').first().evaluate((e) => e.closest('section, div.card, ol')?.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(400)
      await p.screenshot({ path: `${SHOTS}/580-fresh-week.png` })
    }
    // 누르면 그 카드로 + 테두리 한 번
    await p.locator('[data-fresh-ok-top]').click()
    await p.waitForTimeout(800)
    const land = await p.evaluate((aid) => { const e = document.getElementById(`work-${aid}`); const r = e?.getBoundingClientRect(); return { hash: location.hash, top: r && Math.round(r.top), anim: e && getComputedStyle(e).animationName, vh: innerHeight } }, P1)
    ok('누르면 그 근무 카드가 화면에 + 테두리 한 번 (flash-ring)', land.hash === `#work-${P1}` && land.top >= 0 && land.top < land.vh - 80 && land.anim === 'flash-ring', JSON.stringify(land))
    if (SHOTS) await p.locator(`#work-${P1}`).screenshot({ path: `${SHOTS}/580-fresh-card.png` })
    await p.context().close()

    // ── 2. 움직임 줄이기 ──
    const pr = await mk(P, { reducedMotion: 'reduce' })
    await pr.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const xr = (await pill(pr))[0], lr = await lines(pr), dr = await dots(pr)
    ok('움직임 줄이기: 올라옴·톡·점 톡 없음', xr?.anim === 'none' && xr?.ianim === 'none' && lr.every((y) => y.anim === 'none') && dr.every((y) => y.anim === 'none'), JSON.stringify([xr?.anim, xr?.ianim, lr.map((y) => y.anim), dr.map((y) => y.anim)]))
    await pr.context().close()

    // ── 3. R: 오늘 근무가 있으면 → '예정된 근무' 목록 카드로 ──
    const r = await mk(R)
    await r.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const xr3 = (await pill(r))[0]
    ok(`오늘 근무가 있어도 '새로 확정된 근무 1건' · '둘째580 ${fmt(kday(1))}'`, xr3?.n === '1' && xr3?.what === `둘째580 ${fmt(kday(1))}` && xr3?.href === `#work-${R2}`, JSON.stringify([xr3?.n, xr3?.what, xr3?.href]))
    const lr3 = await lines(r)
    ok("목록 카드에 '새로 확정 · 방금'은 20분 전이라 '오늘/어제 HH:MM'", lr3.length === 1 && lr3[0].card === `work-${R2}` && lr3[0].text === `새로 확정 · ${kdate(now - 20 * 60e3) === today ? '오늘' : '어제'} ${ktime(now - 20 * 60e3)}`, JSON.stringify(lr3.map((y) => [y.card, y.text])))
    await r.locator('[data-fresh-ok-top]').click()
    await r.waitForTimeout(800)
    const land3 = await r.evaluate((aid) => { const e = document.getElementById(`work-${aid}`); const rr = e?.getBoundingClientRect(); return { hash: location.hash, top: rr && Math.round(rr.top), anim: e && getComputedStyle(e).animationName, vh: innerHeight } }, R2)
    ok('누르면 아래 목록 카드가 화면에 + 테두리 한 번', land3.hash === `#work-${R2}` && land3.top >= 0 && land3.top < land3.vh - 80 && land3.anim === 'flash-ring', JSON.stringify(land3))
    ok('화면 옆 밀림 없음 (360px)', await noSide(r))
    await r.context().close()

    // ── 4. 자료 분리 점검 38 ──
    // 4-1. 다른 근무자(Q · W)에겐 P의 새 확정이 안 보임
    const q = await mk(Q)
    await q.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const qt = await q.evaluate(() => document.body.textContent)
    ok('Q: 새로 확정 없음 (30시간 전 확정만) · P의 근무 안 보임', (await q.locator('[data-fresh-ok-top], [data-fresh-ok], [data-week-fresh]').count()) === 0 && !/확정 행사580|둘째580/.test(qt))
    // 4-2. Q가 억지로 P의 방금 확정된 근무를 취소 → 막힘
    const [p1a] = await rest(`applications?id=eq.${P1}`)
    const f1 = await call(q, 'worker', 'cancelApplication', [P1])
    const [p1b] = await rest(`applications?id=eq.${P1}`)
    ok("다른 근무자가 억지로 취소: '지원 내역을 찾을 수 없습니다' · 확정·확정 시각 그대로", f1.redirect.includes('지원 내역을 찾을 수 없습니다') && p1b.status === 'approved' && p1b.decided_at === p1a.decided_at, JSON.stringify([f1.redirect.slice(-40), p1b.status]))
    const w = await mk(W)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('W(기본 근무자): 새로 확정 없음 · 이 근무들 안 보임', (await w.locator('[data-fresh-ok-top], [data-fresh-ok], [data-week-fresh]').count()) === 0 && !/580/.test(await w.evaluate(() => document.body.textContent)))
    await w.context().close()
    // 4-3. 우리 회사(테스트) 관리자가 억지로 둘째 회사 대기 지원을 확정 → 막힘
    const a = await mk(A)
    await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await call(a, 'admin', 'decideApplication', [P5, 'approved'])
    const [p5] = await rest(`applications?id=eq.${P5}`)
    ok('다른 회사 관리자가 억지로 확정: 대기 그대로 · 확정 시각 없음', p5.status === 'applied' && p5.decided_at == null, JSON.stringify([p5.status, p5.decided_at]))
    const p2 = await mk(P)
    await p2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok("P: 여전히 '새로 확정된 근무 2건' (억지 확정이 안 늘림)", (await pill(p2))[0]?.n === '2')
    await p2.context().close()
    // 4-4. 대조: 우리 회사 관리자가 Q의 우리 회사 대기 지원을 확정 → Q에게 '방금'
    await call(a, 'admin', 'decideApplication', [Q2, 'approved'])
    const [q2] = await rest(`applications?id=eq.${Q2}`)
    ok('대조: 우리 회사 관리자가 확정하면 확정 + 확정 시각', q2.status === 'approved' && !!q2.decided_at, JSON.stringify([q2.status, q2.decided_at]))
    await a.context().close()
    await q.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const xq = (await pill(q))[0], lq = await lines(q)
    ok(`대조: Q에게 '새로 확정된 근무 1건' · '테스트 ${fmt(kday(3))}' + '새로 확정 · 방금' (예전 확정은 없음)`, xq?.n === '1' && xq?.what === `테스트 ${fmt(kday(3))}` && lq.length === 1 && lq[0].id === Q2 && lq[0].text === '새로 확정 · 방금' && !lq.some((y) => y.id === Q1), JSON.stringify([xq?.n, xq?.what, lq.map((y) => [y.id === Q2, y.text])]))
    await q.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [P, Q, R]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`signed_docs?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    await rest(`companies?id=eq.${C2}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
