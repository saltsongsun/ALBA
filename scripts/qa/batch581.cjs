// ✏️ 묶음 581 (정기 개선 2026-12-17 02:35 KST) — 새 파일
// 기능 · 근무자 '내 근무' 확정 대기 카드: 내 확정 근무(모든 회사)와 시간이 겹치면 빨간 줄 '확정 근무와 n시간 겹쳐요'
//   + 둘째 줄 'M/D(요) (외 n일) · HH:MM~HH:MM · 다른 회사 짧은 이름 · 제목'
//   + 오른쪽 '날 빼기 ›'(여러 날 · 겹치지 않는 날이 남음 → ?skip=그날#change-dates) / '지원 취소 ›'(#apply)
//   · 취소된 확정 공고·지원끼리·이미 지난 겹침·다른 근무자의 확정은 안 셈
// 디자인 · 여러 날 행사에서 일부 날만 골랐으면 '고른 날' 칩 (토 하늘 · 일 빨강 · 겹치는 날 빨간 칩 · 3일 넘으면 2일 + '외 n일')
//   · 0.25초 톡 (움직임 줄이기면 없음) · 360px 한 줄 · 옆 밀림 없음
// 자료 분리 · 다른 근무자에겐 안 보임 · 다른 근무자가 억지로 그 지원 취소 → 막힘 (대기 그대로)
// node scripts/qa/batch581.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5810000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const P = id('bbbbbbbb', 1), Q = id('bbbbbbbb', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const md = (d) => d.slice(5).split('-').map(Number).join('/')
const dowOf = (d) => new Date(d + 'T00:00:00Z').getUTCDay()
const fmt = (d) => `${md(d)}(${'일월화수목금토'[dowOf(d)]})`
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
  // 자정 전후엔 '오늘'이 바뀌므로 잠깐 기다림
  for (;;) { const m = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3); if (m >= 2 && m <= 1437) break; await new Promise((r) => setTimeout(r, 20e3)) }
  const kMin = Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째581', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5811', created_at: at })
  for (const [u, n] of [[P, '오팔일'], [Q, '오팔일둘']]) await rest('users', 'POST', { ...uw, id: u, name: n, phone: `0105810000${[P, Q].indexOf(u) + 1}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const coName = { [C1]: '주식회사 테스트', [C2]: '주식회사 둘째581' }
  const jobs = [], apps = []
  const job = async (n, co, title, s, e, st, et, extra = {}) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: s, end_date: e, start_time: st, end_time: et, lat: null, lng: null, gps_required: false, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at, ...extra })
    jobs.push(jid)
    return jid
  }
  const app = async (n, jid, u, status, dates = null) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jid, company_id: full.company_id, user_id: u, status, available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: status === 'approved' ? at : null, held_at: null, created_at: at, job: full, user: { id: u, name: 'x', phone: '0' } })
    apps.push(aid)
    return aid
  }
  // ① 하루 행사: 우리 회사(테스트) 확정 10~18 ↔ 둘째 회사 대기 14~20 → 4시간 겹침 · '지원 취소 ›'
  const JA1 = await job(1, C1, '테스트 확정 낮581', kday(3), kday(3), '10:00:00', '18:00:00')
  await app(1, JA1, P, 'approved')
  const JW1 = await job(2, C2, '둘째 대기 저녁581', kday(3), kday(3), '14:00:00', '20:00:00')
  const W1 = await app(2, JW1, P, 'applied')
  // ② 여러 날 행사(5일 중 4일 고름): 둘째날만 우리 회사 확정 09~13과 12~17 → 1시간 겹침 · '날 빼기 ›' · 칩 2개 + '외 2일'
  const JA2 = await job(3, C1, '테스트 확정 오전581', kday(5), kday(5), '09:00:00', '13:00:00')
  await app(3, JA2, P, 'approved')
  const W2days = [kday(4), kday(5), kday(6), kday(7)]
  const JW2 = await job(4, C2, '둘째 여러날 행사581', kday(4), kday(8), '12:00:00', '17:00:00')
  const W2 = await app(4, JW2, P, 'applied', W2days)
  // ③ 여러 날(5일 중 3일 고름) · 겹침 없음 → 칩 3개만 (외 없음) · 같은 날 취소된 확정 공고는 안 셈
  const W3days = [kday(10), kday(12), kday(13)]
  const JW3 = await job(5, C1, '테스트 여러날 조용581', kday(10), kday(14), '10:00:00', '18:00:00')
  await app(5, JW3, P, 'applied', W3days)
  await app(6, await job(6, C2, '둘째 취소된 확정581', kday(12), kday(12), '10:00:00', '18:00:00', { status: 'cancelled' }), P, 'approved')
  // ④ 지원끼리 겹침 (확정 아님) → 줄 없음 · Q의 확정 근무(같은 시간)도 P에겐 안 셈
  const JW4 = await job(7, C1, '테스트 지원끼리581', kday(20), kday(20), '10:00:00', '18:00:00')
  await app(7, JW4, P, 'applied')
  const JW5 = await job(8, C2, '둘째 지원끼리581', kday(20), kday(20), '10:00:00', '18:00:00')
  await app(8, JW5, P, 'applied')
  await app(9, await job(9, C1, '큐 확정581', kday(20), kday(20), '09:00:00', '19:00:00'), Q, 'approved')
  // ⑤ 오늘 이미 끝난 대기(끝난 지원)와 오늘 확정이 겹쳤던 시간 → 지난 겹침이라 줄 없음 (01:00 뒤에만)
  let JW6 = null
  if (kMin >= 60) {
    JW6 = await job(10, C2, '둘째 끝난 대기581', kday(0), kday(0), '00:00:00', '00:30:00')
    await app(10, JW6, P, 'applied')
    await app(11, await job(11, C1, '테스트 새벽 확정581', kday(0), kday(0), '00:00:00', '00:45:00'), P, 'approved')
  }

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
  const card = (p, jid) =>
    p.evaluate((jid) => {
      const c = document.querySelector(`[data-waiting-app="${jid}"]`)
      if (!c) return null
      const cr = c.getBoundingClientRect()
      const l = c.querySelector('[data-waiting-clash]')
      const row = c.querySelector('[data-wait-days]')
      const st = (e) => e && { anim: getComputedStyle(e).animationName, dur: getComputedStyle(e).animationDuration }
      const lr = l?.getBoundingClientRect()
      const act = l?.lastElementChild
      return {
        cardRight: Math.round(cr.right),
        clash: l && {
          of: l.getAttribute('data-waiting-clash'), act: l.getAttribute('data-waiting-clash-act'), href: l.getAttribute('href'),
          text: l.querySelector('[data-waiting-clash-text]')?.textContent.replace(/\s+/g, ' ').trim(),
          what: l.querySelector('[data-waiting-clash-what]')?.textContent.replace(/\s+/g, ' ').trim(),
          co: l.querySelector('[data-waiting-clash-co]')?.textContent.trim(), coTitle: l.querySelector('[data-waiting-clash-co]')?.getAttribute('title'),
          actText: act?.textContent.trim(), actH: act && Math.round(act.getBoundingClientRect().height),
          left: Math.round(lr.left), right: Math.round(lr.right), h: Math.round(lr.height), ...st(l),
        },
        days: row && {
          n: row.getAttribute('data-wait-days'), h: Math.round(row.getBoundingClientRect().height), right: Math.round(row.getBoundingClientRect().right), sw: row.scrollWidth, cw: row.clientWidth,
          chips: [...row.querySelectorAll('[data-wait-day]')].map((x) => ({ d: x.getAttribute('data-wait-day'), t: x.textContent.trim(), hit: x.hasAttribute('data-wait-day-hit'), cls: x.className, label: x.getAttribute('aria-label'), ...st(x), delay: getComputedStyle(x).animationDelay })),
          more: row.querySelector('[data-wait-days-more]')?.textContent.trim() ?? null,
          label: row.firstElementChild?.textContent.trim(),
        },
      }
    }, jid)

  try {
    // ── 1. P: 대기 카드 ──
    const p = await mk(P)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const c1 = await card(p, JW1)
    ok("① 다른 회사 대기 ↔ 우리 회사 확정 4시간: 빨간 줄 '확정 근무와 4시간 겹쳐요'", c1?.clash?.of === JA1 && c1.clash.text === '!확정 근무와 4시간 겹쳐요', JSON.stringify(c1?.clash && [c1.clash.of === JA1, c1.clash.text]))
    ok(`① 둘째 줄 '${fmt(kday(3))} · 10:00~18:00 · 테스트 테스트 확정 낮581' (짧은 회사 이름 · 전체 이름은 title)`, c1?.clash?.what === `${fmt(kday(3))} · 10:00~18:00 · 테스트 테스트 확정 낮581` && c1.clash.co === '테스트' && c1.clash.coTitle === '주식회사 테스트', JSON.stringify([c1?.clash?.what, c1?.clash?.co, c1?.clash?.coTitle]))
    ok("① 하루 행사 → '지원 취소 ›' · 공고의 지원 칸(#apply)으로", c1?.clash?.act === 'cancel' && c1.clash.actText === '지원 취소 ›' && c1.clash.href === `/jobs/${JW1}#apply`, JSON.stringify([c1?.clash?.act, c1?.clash?.actText, c1?.clash?.href]))
    ok('① 하루 행사라 고른 날 칩 없음', c1 && !c1.days)
    ok('① 0.25초 톡 · 360px 카드 안 (16~344px) · 오른쪽 글 한 줄', c1?.clash?.anim === 'pop' && c1.clash.dur === '0.25s' && c1.clash.left >= 16 && c1.clash.right <= 344 && c1.clash.actH <= 20 && c1.clash.h <= 64, JSON.stringify(c1?.clash && [c1.clash.anim, c1.clash.dur, c1.clash.left, c1.clash.right, c1.clash.actH, c1.clash.h]))
    const c2 = await card(p, JW2)
    ok("② 여러 날 · 둘째날만 1시간 겹침: '확정 근무와 1시간 겹쳐요'", c2?.clash?.of === JA2 && c2.clash.text === '!확정 근무와 1시간 겹쳐요', JSON.stringify(c2?.clash && [c2.clash.of === JA2, c2.clash.text]))
    ok(`② 둘째 줄 '${fmt(kday(5))} · 09:00~13:00 · 테스트 …' (외 n일 없음)`, c2?.clash?.what === `${fmt(kday(5))} · 09:00~13:00 · 테스트 테스트 확정 오전581`, c2?.clash?.what)
    ok(`② 겹치지 않는 날이 남음 → '날 빼기 ›' · ?skip=${kday(5)}#change-dates`, c2?.clash?.act === 'skip' && c2.clash.actText === '날 빼기 ›' && c2.clash.href === `/jobs/${JW2}?skip=${kday(5)}#change-dates`, JSON.stringify([c2?.clash?.act, c2?.clash?.href]))
    ok(`② 고른 날 칩: '고른 날 ${md(kday(4))} ${md(kday(5))} 외 2일' (4일 중 2일 + 외)`, c2?.days?.n === '4' && c2.days.label === '고른 날' && JSON.stringify(c2.days.chips.map((x) => x.t)) === JSON.stringify([md(kday(4)), md(kday(5))]) && c2.days.more === '외 2일', JSON.stringify(c2?.days && [c2.days.n, c2.days.chips.map((x) => x.t), c2.days.more]))
    const hit = c2?.days?.chips.find((x) => x.d === kday(5)), plain = c2?.days?.chips.find((x) => x.d === kday(4))
    ok('② 겹치는 날 칩만 빨간 칩 (data-wait-day-hit · 읽어 주기 \'확정된 근무와 겹침\')', hit?.hit && hit.cls.includes('ring-rose-300') && hit.label === `${fmt(kday(5))} 확정된 근무와 겹침` && plain && !plain.hit && !plain.cls.includes('ring-rose-300'), JSON.stringify([hit?.hit, hit?.label, plain?.hit]))
    ok('② 칩 0.25초 차례로 톡 (0ms · 40ms)', c2?.days?.chips.every((x) => x.anim === 'pop' && x.dur === '0.25s') && JSON.stringify(c2.days.chips.map((x) => x.delay)) === JSON.stringify(['0s', '0.04s']), JSON.stringify(c2?.days?.chips.map((x) => [x.anim, x.dur, x.delay])))
    ok('② 360px 칩 줄 한 줄 · 넘침 없음 · 카드 안', c2?.days && c2.days.h <= 22 && c2.days.sw <= c2.days.cw + 1 && c2.days.right <= 344, JSON.stringify(c2?.days && [c2.days.h, c2.days.sw, c2.days.cw, c2.days.right]))
    const c3 = await card(p, JW3)
    ok('③ 겹침 없음 (같은 날 확정은 취소된 공고) → 빨간 줄 없음', c3 && !c3.clash)
    ok(`③ 고른 날 3일 → 칩 3개 다 · '외' 없음`, c3?.days?.n === '3' && JSON.stringify(c3.days.chips.map((x) => x.d)) === JSON.stringify(W3days) && c3.days.more === null, JSON.stringify(c3?.days && [c3.days.n, c3.days.chips.map((x) => x.d), c3.days.more]))
    const colorOk = (x) => { const w = dowOf(x.d); return w === 6 ? x.cls.includes('text-sky-700') : w === 0 ? x.cls.includes('text-rose-600') : x.cls.includes('text-sub') && x.cls.includes('ring-line') }
    ok('③ 요일 색: 토 하늘 · 일 빨강 · 평일 회색', c3?.days?.chips.every(colorOk), JSON.stringify(c3?.days?.chips.map((x) => [dowOf(x.d), x.cls.match(/text-(sky|rose|sub)\S*/)?.[0]])))
    ok('③ 360px 칩 3개 한 줄 · 넘침 없음', c3?.days && c3.days.h <= 22 && c3.days.sw <= c3.days.cw + 1 && c3.days.right <= 344, JSON.stringify(c3?.days && [c3.days.h, c3.days.sw, c3.days.cw, c3.days.right]))
    const c4 = await card(p, JW4), c5 = await card(p, JW5)
    ok('④ 지원끼리 겹침 · 다른 근무자(Q)의 확정 → 빨간 줄 없음 (둘 다)', c4 && c5 && !c4.clash && !c5.clash)
    if (JW6) {
      const c6 = await card(p, JW6)
      ok('⑤ 이미 끝난 대기 · 지난 겹침 → 빨간 줄 없음', c6 && !c6.clash, JSON.stringify(c6?.clash))
    } else console.log('SKIP  ⑤ 01:00 전이라 지난 겹침 확인은 건너뜀')
    ok('화면 옆 밀림 없음 (360px)', await noSide(p))
    if (SHOTS) {
      await p.locator(`[data-waiting-app="${JW2}"]`).scrollIntoViewIfNeeded()
      await p.waitForTimeout(400)
      await p.locator(`[data-waiting-app="${JW1}"]`).screenshot({ path: `${SHOTS}/581-clash-one.png` })
      await p.locator(`[data-waiting-app="${JW2}"]`).screenshot({ path: `${SHOTS}/581-clash-skip.png` })
      await p.locator(`[data-waiting-app="${JW3}"]`).screenshot({ path: `${SHOTS}/581-days.png` })
      await p.locator(`[data-waiting-app="${JW1}"]`).evaluate((e) => e.scrollIntoView({ block: 'start' }))
      await p.evaluate(() => scrollBy(0, -70))
      await p.waitForTimeout(400)
      await p.screenshot({ path: `${SHOTS}/581-combo.png` })
    }
    // ② '날 빼기 ›' 누르면 → 근무 가능한 날 바꾸기가 열리고 그날 체크가 풀려 있음
    await p.locator(`[data-waiting-app="${JW2}"] [data-waiting-clash]`).click()
    await p.waitForURL((u) => u.pathname === `/jobs/${JW2}`, { timeout: 15000 })
    await p.waitForSelector('[data-date-change]', { state: 'visible', timeout: 15000 })
    await p.waitForTimeout(600)
    const dc = await p.evaluate((d) => {
      const det = document.getElementById('change-dates')
      const s = (x) => document.querySelector(`[data-dc-day="${x}"]`)?.getAttribute('data-dc-state')
      const r = det?.getBoundingClientRect()
      return { open: det?.open, off: s(d), others: [...document.querySelectorAll('[data-dc-day]')].map((e) => [e.getAttribute('data-dc-day'), e.getAttribute('data-dc-state')]), top: r && Math.round(r.top), vh: innerHeight }
    }, kday(5))
    ok(`② 누르면 '근무 가능한 날 바꾸기' 열림 + ${md(kday(5))}만 빠진 채 (나머지 고른 날 그대로)`, dc.open && dc.off === 'off' && dc.others.filter(([, s]) => s === 'on').map(([d]) => d).join() === [kday(4), kday(6), kday(7)].join() && dc.top < dc.vh, JSON.stringify(dc))
    if (SHOTS) await p.locator('#change-dates').screenshot({ path: `${SHOTS}/581-skip-land.png` })
    // ① '지원 취소 ›' 누르면 → 공고 지원 칸 (지원 취소 버튼이 보임)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await p.locator(`[data-waiting-app="${JW1}"] [data-waiting-clash]`).click()
    await p.waitForURL((u) => u.pathname === `/jobs/${JW1}`, { timeout: 15000 })
    await p.waitForTimeout(900)
    const ap = await p.evaluate(() => {
      const a = document.getElementById('apply'), r = a?.getBoundingClientRect()
      const btn = [...(a?.querySelectorAll('button') ?? [])].find((x) => x.textContent.includes('지원 취소'))
      return { hash: location.hash, top: r && Math.round(r.top), vh: innerHeight, btn: !!btn, anim: a && getComputedStyle(a).animationName, focus: a?.hasAttribute('data-hash-focus') }
    })
    ok("① 누르면 공고 지원 칸(#apply) 머리가 화면 위쪽에 · '지원 취소' 버튼 있음", ap.hash === '#apply' && ap.top >= 0 && ap.top < 200 && ap.btn, JSON.stringify(ap))
    ok('① 지원 칸 테두리 한 번 (flash-ring · 다른 화면에서 왔을 때만)', ap.focus && ap.anim === 'flash-ring', JSON.stringify([ap.focus, ap.anim]))
    await p.context().close()

    // ── 2. 움직임 줄이기 ──
    const pr = await mk(P, { reducedMotion: 'reduce' })
    await pr.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const r1 = await card(pr, JW1), r2 = await card(pr, JW2)
    ok('움직임 줄이기: 빨간 줄·칩 톡 없음', r1?.clash?.anim === 'none' && r2?.clash?.anim === 'none' && r2?.days?.chips.every((x) => x.anim === 'none'), JSON.stringify([r1?.clash?.anim, r2?.clash?.anim, r2?.days?.chips.map((x) => x.anim)]))
    await pr.locator(`[data-waiting-app="${JW1}"] [data-waiting-clash]`).click()
    await pr.waitForURL((u) => u.pathname === `/jobs/${JW1}`, { timeout: 15000 })
    await pr.waitForTimeout(900)
    const apr = await pr.evaluate(() => { const a = document.getElementById('apply'); return { top: Math.round(a.getBoundingClientRect().top), focus: a.hasAttribute('data-hash-focus'), anim: getComputedStyle(a).animationName } })
    ok('움직임 줄이기: 지원 칸으로 내려가되 테두리 없음', apr.focus && apr.anim === 'none' && apr.top >= 0 && apr.top < 200, JSON.stringify(apr))
    // 같은 화면 안 #apply 링크는 예전처럼 (HashFocus가 다시 잡지 않음 · loadOnly)
    await pr.evaluate(() => { scrollTo(0, 0); document.getElementById('apply').removeAttribute('data-hash-focus'); location.hash = 'top-x'; location.hash = 'apply' })
    await pr.waitForTimeout(500)
    ok('같은 화면 안에서 #apply로 바꾸면 HashFocus 표시 안 붙음 (브라우저가 하던 대로)', await pr.evaluate(() => !document.getElementById('apply').hasAttribute('data-hash-focus')))
    await pr.context().close()

    // ── 3. 자료 분리 ──
    const q = await mk(Q)
    await q.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const qt = await q.evaluate(() => document.body.textContent)
    ok("Q: 겹침 줄·고른 날 칩 없음 · P의 지원 안 보임", (await q.locator('[data-waiting-clash], [data-wait-days]').count()) === 0 && !/둘째 대기 저녁581|둘째 여러날 행사581/.test(qt))
    const f1 = await call(q, 'worker', 'cancelApplication', [W1])
    const [w1] = await rest(`applications?id=eq.${W1}`)
    ok("Q가 억지로 P의 대기 지원 취소: '지원 내역을 찾을 수 없습니다' · 대기 그대로", f1.redirect.includes('지원 내역을 찾을 수 없습니다') && w1.status === 'applied', JSON.stringify([f1.redirect.slice(-40), w1.status]))
    await q.context().close()
    const w = await mk(W)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('W(기본 근무자): 겹침 줄 없음 · 이 근무들 안 보임', (await w.locator('[data-waiting-clash]').count()) === 0 && !/581/.test(await w.evaluate(() => document.body.textContent)))
    await w.context().close()
    // 대조: P가 직접 하면 취소됨 → 그 카드도 사라짐
    const p2 = await mk(P)
    await p2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await call(p2, 'worker', 'cancelApplication', [W1])
    const [w1b] = await rest(`applications?id=eq.${W1}`)
    ok('대조: 본인이 취소하면 취소됨', w1b.status === 'cancelled', w1b.status)
    await p2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('대조: 취소한 지원 카드의 겹침 줄 없음', (await p2.locator(`[data-waiting-app="${JW1}"] [data-waiting-clash]`).count()) === 0)
    await p2.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [P, Q]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`signed_docs?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    await rest(`companies?id=eq.${C2}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
