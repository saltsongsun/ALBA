// ✏️ 묶음 575 (정기 개선 2026-12-16 02:35 KST) — 새 파일
// 기능 · 근무자 '내 근무' 근무 시작이 현장 위치 확인에 '멀어서' 막혔을 때 (components/worker.tsx ClockPanel · GpsGauge · app/actions/worker.ts clockIn)
//   빨간 글(예전 그대로) 바로 아래 거리 막대: 왼쪽 초록 칸 = 행사장 허용 반경 · 빨간 점 = 지금 잡힌 내 위치 · '📍 행사장 · 반경 300m' / '나 · 약 1.2km'
//   다음에 할 일 (360px에서 길찾기 옆 한 줄): 위치 오차가 남은 거리보다 크면 '📶 위치 오차가 ±250m로 커요' + '창가나 건물 밖에서 다시 눌러 보세요' (두 줄 · 길찾기 없음)
//                       300m 이내 '약 n m만 더 가면 돼요' · 3km 이내 '걸어서 약 n분 거리예요' · 더 멀면 '약 n km 더 가야 해요'
//   '길찾기 ›' = 카카오맵 길찾기 (위 연락처 줄과 같은 링크 · 새 창)
//   반경 안이면 그대로 근무 시작 (막대 없음) · 위치 확인을 안 쓰는 공고도 막대 없음 · 두 번 막히면 큰 버튼이 출근 확인 요청으로 (예전 그대로) + 막대는 그대로
// 디자인 · 상자 톡 0.25초 · 점이 반경 끝에서 제자리로 0.25초 미끄러짐 · 아래 탭 줄에 가려 있으면 살짝 올라옴 · 움직임 줄이기면 바로 · 360px 옆으로 안 밀림 · 한 줄 안 넘침
// 서버 규칙은 그대로: 반경 밖이면 막고 같은 오류 문구 (거리·반경 숫자만 함께 돌려줌)
// node scripts/qa/batch575.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003', A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5750000 + n).toString(16).padStart(12, '0')}`
const P = Array.from({ length: 10 }, (_, i) => id('bbbbbbbb', i + 1)) // P[1]..P[9]
const NAME = Object.fromEntries(P.map((u, i) => [u, `거리${i}575`]))
const [JG, JF] = [1, 2].map((n) => id('cccccccc', n)) // JG: 현장에서만 · JF: 위치 확인 안 씀
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const until = async (fn, ms = 10000) => { for (let t = 0; t < ms; t += 200) { const v = await fn(); if (v) return v; await new Promise((r) => setTimeout(r, 200)) } return null }
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
// 서버와 같은 거리 계산 (haversine · m 반올림)
const distanceM = (lat1, lng1, lat2, lng2) => {
  const R = 6_371_000, rad = (d) => (d * Math.PI) / 180
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(a)))
}
const meters = (m) => (m < 1000 ? `${m.toLocaleString('en-US')}m` : `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)}km`)
const walkMin = (m) => Math.max(1, Math.round(m / 80))
const V = { lat: 37.5, lng: 127.0 }, R = 300

;(async () => {
  const at = new Date(Date.now() - 3 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  for (const [n, uid] of P.entries()) if (n > 0) await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `010575000${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 12, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at }
  const mkJob = (jid, title, gps) =>
    rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C1, company: { company_name: c1.company_name }, title, created_by: A, status: 'open', start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00', location_name: '거리행사장575', address: '서울 어딘가 575', lat: V.lat, lng: V.lng, gps_required: gps, gps_radius_m: R, manager_name: '김현장', manager_phone: '01057509999' })
  await mkJob(JG, '현장에서만575', true)
  await mkJob(JF, '위치 확인 안 씀575', false)
  const full = { [JG]: (await rest(`jobs?id=eq.${JG}`))[0], [JF]: (await rest(`jobs?id=eq.${JF}`))[0] }
  const jobOf = { [P[1]]: JG, [P[2]]: JG, [P[3]]: JG, [P[4]]: JG, [P[5]]: JG, [P[6]]: JF, [P[7]]: JG, [P[8]]: JG, [P[9]]: JG }
  let an = 0
  for (const [uid, job] of Object.entries(jobOf))
    await rest('applications', 'POST', { id: id('eeeeeeee', ++an), company_id: C1, job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[job], user: { id: uid, name: NAME[uid], phone: '0105750000', photo_at: null, member_type: 'worker' } })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, pos, { reducedMotion, accuracy = 20 } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', geolocation: { latitude: pos.lat, longitude: pos.lng, accuracy }, permissions: ['geolocation'], ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); localStorage.setItem('install-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const press = async (p) => {
    const main = p.locator('#today-work button[data-clock-main]').first()
    await main.waitFor({ timeout: 15000 }).catch(() => {})
    await main.scrollIntoViewIfNeeded().catch(() => {})
    await main.click()
    await until(async () => (await p.locator('#today-work [role="status"]').count()) > 0 && !(await main.isDisabled().catch(() => true)))
    await p.waitForTimeout(800)
  }
  const goPress = async (p) => {
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await press(p)
  }
  const gaugeOf = async (p) => {
    const g = p.locator('[data-gps-gauge]').first()
    const n = await g.count()
    if (!n) return { n }
    return {
      n,
      g,
      kind: await g.getAttribute('data-gps-hint'),
      head: one(await g.locator('p').first().innerText()),
      dist: one(await g.locator('[data-gps-dist]').innerText()),
      hint: one(await g.locator('[data-gps-hint-text]').innerText()),
      sub: one(await g.locator('[data-gps-hint-sub]').innerText().catch(() => '')),
      hintH: await g.locator('[data-gps-hint-text]').evaluate((e) => e.getBoundingClientRect().height),
      route: await g.locator('[data-gps-route]').getAttribute('href').catch(() => null),
      routeTarget: await g.locator('[data-gps-route]').getAttribute('target').catch(() => null),
      anim: await g.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }),
      me: await g.locator('[data-gps-me]').evaluate((e) => ({ left: e.style.left, tr: getComputedStyle(e).transitionDuration, prop: getComputedStyle(e).transitionProperty })),
      zone: await g.locator('[aria-hidden] > span').first().evaluate((e) => e.style.width),
      fits: await g.evaluate((e) => [...e.querySelectorAll('p')].every((x) => x.scrollWidth <= x.clientWidth + 1) && e.getBoundingClientRect().right <= innerWidth),
      headH: await g.locator('p').first().evaluate((e) => e.getBoundingClientRect().height),
      // 아래 탭 줄에 가리지 않음 (막혔을 때 막대가 아래에 있으면 살짝 올라옴)
      seen: await g.evaluate((e) => { const r = e.getBoundingClientRect(); const nav = document.querySelector('[data-bottom-nav]')?.getBoundingClientRect().top ?? innerHeight; return r.bottom <= Math.min(nav, innerHeight) + 1 && r.top >= 0 }),
    }
  }
  // 빨간 글 = 거리 막대 바로 위 칸 (근무 시작 안내 상자 등 다른 빨간 칸과 헷갈리지 않게)
  const errText = async (p) => one(await p.evaluate(() => { const e = document.querySelector('[data-gps-gauge]')?.previousElementSibling; return e && e.matches('p[role="status"].bg-rose-50') ? e.innerText : '' }).catch(() => ''))

  try {
    // ── 1. 아주 먼 곳 (약 5km) ──
    const far = { lat: 37.545, lng: 127.0 }
    const dFar = distanceM(far.lat, far.lng, V.lat, V.lng)
    const p1 = await mk(P[1], far)
    await goPress(p1)
    ok(`빨간 글은 예전 그대로 ('행사장에서 약 ${dFar.toLocaleString('en-US')}m 떨어져 있어요…')`, (await errText(p1)) === `행사장에서 약 ${dFar.toLocaleString('en-US')}m 떨어져 있어요. 현장(${R}m 이내)에서 눌러 주세요.`, await errText(p1))
    const g1 = await gaugeOf(p1)
    ok('빨간 글 바로 아래 거리 막대가 보임', g1.n === 1)
    ok(`머리 줄 '📍 행사장 · 반경 300m' / '나 · 약 ${meters(dFar)}'`, g1.head === `📍 행사장 · 반경 300m 나 · 약 ${meters(dFar)}` && g1.dist === `나 · 약 ${meters(dFar)}`, g1.head)
    ok(`멀면 '약 ${meters(dFar - R)} 더 가야 해요'`, g1.kind === 'far' && g1.hint === `약 ${meters(dFar - R)} 더 가야 해요`, `${g1.kind} ${g1.hint}`)
    ok('할 일 줄은 길찾기 옆 한 줄 (360px)', g1.hintH < 24, String(g1.hintH))
    ok("'길찾기 ›' = 카카오맵 길찾기 · 새 창", /^https:\/\/map\.kakao\.com\/link\/to\/.+,37\.5,127$/.test(g1.route ?? '') && g1.routeTarget === '_blank', g1.route)
    ok('상자 톡 나타남 (pop 0.25초)', /^pop 0\.25s/.test(g1.anim), g1.anim)
    ok('점이 미끄러짐 (left 0.25초)', g1.me.prop.includes('left') && g1.me.tr === '0.25s', JSON.stringify(g1.me))
    ok('먼 곳: 반경 칸은 작게(6%) · 점은 오른쪽 끝 근처', g1.zone === '6%' && Math.abs(parseFloat(g1.me.left) - 89.3) < 1, `${g1.zone} ${g1.me.left}`)
    ok('글이 칸을 넘치지 않음 · 머리 줄 한 줄 (360px)', g1.fits && g1.headH < 24, String(g1.headH))
    ok('막대가 아래 탭 줄에 가리지 않게 올라옴', g1.seen)
    ok('360px 옆으로 안 밀림', await noSide(p1))
    if (SHOTS) await p1.screenshot({ path: `${SHOTS}/575-far.png` }).catch(() => {})
    // 한 번 더 막히면: 큰 버튼은 출근 확인 요청 (예전 그대로) + 막대는 그대로
    await p1.locator('#today-work button[data-clock-main]').first().click()
    await until(async () => (await p1.locator('[data-clock-stuck]').count()) > 0)
    await p1.waitForTimeout(450)
    ok("두 번 막힘: 큰 버튼 '담당자에게 출근 확인 요청' (예전 그대로)", (await p1.locator('[data-clock-stuck] button[data-clock-main]').innerText().catch(() => '')).includes('담당자에게 출근 확인 요청'))
    ok('두 번 막혀도 거리 막대는 그대로', (await p1.locator('[data-gps-gauge]').count()) === 1)
    if (SHOTS) await p1.screenshot({ path: `${SHOTS}/575-stuck.png` }).catch(() => {})

    // ── 2. 걸어갈 만한 곳 (약 1.2km) ──
    const walk = { lat: 37.511, lng: 127.0 }
    const dWalk = distanceM(walk.lat, walk.lng, V.lat, V.lng)
    const p2 = await mk(P[2], walk)
    await goPress(p2)
    const g2 = await gaugeOf(p2)
    ok(`3km 안: '걸어서 약 ${walkMin(dWalk - R)}분 거리예요'`, g2.kind === 'walk' && g2.hint === `걸어서 약 ${walkMin(dWalk - R)}분 거리예요`, `${g2.kind} ${g2.hint}`)
    ok('걸어서 n분 줄도 한 줄 (360px)', g2.hintH < 24, String(g2.hintH))
    ok(`'나 · 약 ${meters(dWalk)}'`, g2.dist === `나 · 약 ${meters(dWalk)}`, g2.dist)
    ok('길찾기 있음', !!g2.route)
    ok('막대가 아래 탭 줄에 가리지 않음 (걸어서)', g2.seen)
    const z2 = (R / (dWalk * 1.12)) * 100
    ok(`반경 칸 너비 = 반경/거리 비율 (${z2.toFixed(1)}%)`, Math.abs(parseFloat(g2.zone) - z2) < 0.2, g2.zone)
    if (SHOTS) await p2.screenshot({ path: `${SHOTS}/575-walk.png` }).catch(() => {})

    // ── 3. 바로 앞 (약 400m · 반경 300m) ──
    const near = { lat: 37.5036, lng: 127.0 }
    const dNear = distanceM(near.lat, near.lng, V.lat, V.lng)
    const p3 = await mk(P[3], near)
    await goPress(p3)
    const g3 = await gaugeOf(p3)
    ok(`가까우면 '약 ${dNear - R}m만 더 가면 돼요'`, g3.kind === 'near' && g3.hint === `약 ${dNear - R}m만 더 가면 돼요`, `${g3.kind} ${g3.hint}`)
    ok('가까울 때 줄도 한 줄 (360px)', g3.hintH < 24, String(g3.hintH))
    ok('바로 앞: 반경 칸이 크고(80% 이하) 점은 그 오른쪽', parseFloat(g3.zone) <= 80 && parseFloat(g3.me.left) > parseFloat(g3.zone), `${g3.zone} ${g3.me.left}`)
    if (SHOTS) await p3.screenshot({ path: `${SHOTS}/575-near.png` }).catch(() => {})

    // ── 4. 위치 오차가 큼 (±250m · 남은 거리 약 100m) ──
    const p4 = await mk(P[4], near, { accuracy: 250 })
    await goPress(p4)
    const g4 = await gaugeOf(p4)
    ok("오차가 남은 거리보다 크면 '📶 위치 오차가 ±250m로 커요' + '창가나 건물 밖에서 다시 눌러 보세요'", g4.kind === 'acc' && g4.hint === '위치 오차가 ±250m로 커요' && g4.sub === '창가나 건물 밖에서 다시 눌러 보세요', `${g4.kind} ${g4.hint} / ${g4.sub}`)
    ok('오차 안내 굵은 줄은 한 줄 (360px)', g4.hintH < 24, String(g4.hintH))
    ok('오차 안내엔 길찾기 없음 (이미 거의 도착)', g4.route === null)
    ok('오차 안내 글도 칸 안 (360px)', g4.fits)
    ok('막대가 아래 탭 줄에 가리지 않음 (오차)', g4.seen)
    if (SHOTS) await p4.screenshot({ path: `${SHOTS}/575-acc.png` }).catch(() => {})
    // 오차가 커도 남은 거리가 더 크면 거리 안내
    const p7 = await mk(P[7], walk, { accuracy: 250 })
    await goPress(p7)
    ok('오차(±250m)보다 남은 거리가 크면 걸어서 n분 안내', (await gaugeOf(p7)).kind === 'walk')

    // ── 5. 반경 안이면 그대로 근무 시작 · 막대 없음 ──
    const inside = { lat: 37.5015, lng: 127.0 }
    const p5 = await mk(P[5], inside)
    await goPress(p5)
    await until(async () => (await p5.locator('#today-work [data-elapsed]').count()) > 0)
    ok('반경 안(약 167m): 근무 시작됨 · 막대 없음', (await p5.locator('#today-work [data-elapsed]').count()) > 0 && (await p5.locator('[data-gps-gauge]').count()) === 0)

    // ── 6. 위치 확인을 안 쓰는 공고: 멀어도 시작 · 막대 없음 ──
    const p6 = await mk(P[6], far)
    await goPress(p6)
    await until(async () => (await p6.locator('#today-work [data-elapsed]').count()) > 0)
    ok('위치 확인 안 쓰는 공고: 5km 밖이어도 시작 · 막대 없음', (await p6.locator('#today-work [data-elapsed]').count()) > 0 && (await p6.locator('[data-gps-gauge]').count()) === 0)

    // ── 7. 움직임 줄이기 ──
    const p8 = await mk(P[8], far, { reducedMotion: 'reduce' })
    await goPress(p8)
    const g8 = await gaugeOf(p8)
    ok('움직임 줄이기: 상자 톡 없음', g8.n === 1 && /^none/.test(g8.anim), g8.anim)
    ok('움직임 줄이기: 막대도 바로 보이는 자리 (탭 줄에 안 가림)', g8.seen)
    ok('움직임 줄이기: 점 미끄러짐 없음 (제자리 바로)', (g8.me.prop === 'none' || parseFloat(g8.me.tr) < 0.01) && Math.abs(parseFloat(g8.me.left) - 89.3) < 1, JSON.stringify(g8.me))

    // ── 8. 출근 확인 요청 흐름은 그대로 (막대 아래 요청 상자) ──
    const p9 = await mk(P[9], walk)
    await goPress(p9)
    ok("요청 상자 '현장에 도착했는데 위치가 안 맞나요?' 그대로", one(await p9.locator('[data-arrive-ask]').innerText().catch(() => '')).startsWith('현장에 도착했는데 위치가 안 맞나요?'))
    const order = await p9.evaluate(() => { const g = document.querySelector('[data-gps-gauge]'), a = document.querySelector('[data-arrive-ask]'); return !!g && !!a && !!(g.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING) })
    ok('막대는 빨간 글과 요청 상자 사이', order)
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
