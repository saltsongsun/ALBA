// 묶음 525 (정기 개선 2026-12-10 00:35 KST)
// 기능 · 관리자 현장 운영 (실수 막기): 공고 출퇴근 탭에 이날 명단 중 만 18세 미만 한 칸
//   · '만 18세 미만 n명' + 이날 근무 시간(동의받은 변경·연장 포함)에 걸리는 제한 칩 ('밤 10시~아침 6시 포함' · '7시간 넘음') — 있으면 빨강, 없으면 노랑
//   · 이름(만 n세) 칩 → 아래 그 사람 줄로 (테두리) · 근무 중이면 초록 점 · 얼굴 명단에서 누르면 자세히 목록으로 옮기며 그 줄로
//   · 오늘 밤 9시 30분~아침 6시에 아직 근무 중이면 '밤 10시 전에 끝내 주세요 / 지금은 밤 시간(22~06시)이에요 · 근무 중 n명'
//   · 줄마다 '만 n세' 배지 (9명 넘어 접힌 한 줄에도) · 확정 안 된 지원자는 세지 않음 · 성인만 있으면 없음
// 디자인: 지원자 탭의 긴 빨간 글 → '확정자 중 만 18세 미만 n명' + 이름 칩(누르면 그 카드로, 접힌 묶음이면 펼침) + 받을 서류 한 줄 · 예전 글은 '자세히'에 그대로
//   · 0.25초 톡 (움직임 줄이기면 바로) · 360px 옆으로 안 밀림
// node scripts/qa/batch525.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const APPLICANT = '33333333-0000-4000-8000-000000000011'
let fails = 0
let restore = async () => {}
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
// 그날(day) 기준 만 age세가 되는 생일 (한 달 앞 생일)
const birthFor = (age, day = kday()) => {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() - 1)
  d.setUTCFullYear(d.getUTCFullYear() - age)
  return d.toISOString().slice(0, 10)
}
const nowMin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }

;(async () => {
  const [base] = await rest(`jobs?id=eq.${J}`)
  const today = kday()
  // 오늘이 J의 근무일이 아니면 (자정 근처) 출퇴근 탭 날짜를 J 첫날로
  const date = base.start_date <= today && today <= base.end_date ? today : base.start_date
  const times0 = { start_time: base.start_time, end_time: base.end_time }
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${APPLICANT}`)
  const birthW = uw?.birth_date ?? null, birthA = ua?.birth_date ?? null
  const setBirth = (u, b) => Promise.all([rest(`users?id=eq.${u}`, 'PATCH', { birth_date: b }), rest(`applications?user_id=eq.${u}`, 'GET').then(async (rows) => { for (const r of rows ?? []) if (r.user) await rest(`applications?id=eq.${r.id}`, 'PATCH', { user: { ...r.user, birth_date: b } }) })])
  const setTimes = (t) => rest(`jobs?id=eq.${J}`, 'PATCH', t)
  const extra = []
  restore = async () => {
    for (const id of extra) {
      await rest(`applications?user_id=eq.${id}`, 'DELETE')
      await rest(`users?id=eq.${id}`, 'DELETE')
    }
    await setTimes(times0)
    await setBirth(W, birthW)
    await setBirth(APPLICANT, birthA)
  }
  const [wApp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)

  const b = await chromium.launch()
  const errs = []
  const mkCtx = async ({ reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }])
    return ctx
  }
  const ctx = await mkCtx()
  const p = await ctx.newPage()
  p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
  const go = (path) => p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
  const att = (extraQ = '') => go(`/admin/jobs/${J}?tab=att&date=${date}${extraQ}`)
  const card = () => p.locator('[data-att-minor]')
  const cardInfo = () =>
    card().evaluate((el) => ({
      kind: el.getAttribute('data-att-minor'),
      title: el.querySelector('[data-att-minor-title]')?.textContent?.replace(/\s+/g, ' ').trim(),
      limits: [...el.querySelectorAll('[data-att-minor-limit]')].map((x) => x.textContent.trim()),
      night: el.querySelector('[data-att-minor-night]')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
      names: [...el.querySelectorAll('[data-att-minor-name]')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()),
      dots: el.querySelectorAll('[data-att-minor-name] [aria-label="근무 중"]').length,
      sub: [...el.querySelectorAll('[data-att-minor-sub] > span')].map((x) => x.textContent.trim()),
      cls: el.className,
    }))

  // ── 1. 성인만: 없음 ──
  await setBirth(W, '1990-01-01')
  await att()
  ok('성인만 있으면 출퇴근 탭에 만 18세 미만 칸 없음', (await card().count()) === 0)
  ok('성인 줄에 나이 배지 없음', (await p.locator('[data-att-minor-badge]').count()) === 0)
  await go(`/admin/jobs/${J}?tab=apps`)
  ok('성인만: 지원자 탭 만 18세 미만 칸 없음', (await p.locator('[data-apps-minor]').count()) === 0)

  // ── 2. W 만 17세 · 공고 09~18 (7시간 넘음 · 밤 없음) ──
  await setBirth(W, birthFor(17, date))
  await setTimes({ start_time: '09:00:00', end_time: '18:00:00' })
  await att()
  await card().waitFor({ timeout: 8000 }).catch(() => {})
  let c = await cardInfo().catch(() => null)
  ok('만 17세 확정자 → 출퇴근 탭에 칸', !!c, JSON.stringify(c))
  ok('제목 "🌙 만 18세 미만 1명"', c?.title === '🌙 만 18세 미만 1명', c?.title)
  ok('09~18 → 제한 칩 "7시간 넘음"만 (밤 없음)', JSON.stringify(c?.limits) === JSON.stringify(['7시간 넘음']), JSON.stringify(c?.limits))
  ok('제한 있으면 빨강 · 밤 줄 없음', c?.kind === 'limit' && /bg-rose-50/.test(c?.cls ?? '') && c?.night === null, c?.kind)
  ok('이름 칩 "근무자 만 17세"', c?.names?.[0] === '근무자 만 17세', JSON.stringify(c?.names))
  const working = (await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}&work_date=eq.${date}`))?.some((a) => !a.clock_out)
  ok('근무 중이면 초록 점 (아니면 없음)', c?.dots === (working ? 1 : 0), `working=${working} dots=${c?.dots}`)
  ok('안내: 7시간 줄 + 친권자 동의서 줄', JSON.stringify(c?.sub) === JSON.stringify(['하루 7시간까지 · 합의하면 1시간 더', '친권자 동의서·가족관계증명서를 받았는지 확인해 주세요']), JSON.stringify(c?.sub))
  const badge = await p.locator(`[data-att-row="${W}"] [data-att-minor-badge]`).first()
  ok('그 사람 줄에 "만 17세" 배지 (빨강)', one(await badge.textContent().catch(() => '')) === '만 17세' && /rose/.test((await badge.getAttribute('class').catch(() => '')) ?? ''))
  ok('360px 옆으로 안 밀림', await noSide(p))
  const nameRects = await card().locator('[data-att-minor-title]').evaluate((el) => el.getClientRects().length)
  ok('제목 한 줄', nameRects === 1, String(nameRects))
  if (SHOTS) await card().screenshot({ path: `${SHOTS}/525-att-minor-limit.png` })

  // 이름 칩 → 그 사람 줄 (같은 화면 #minor-)
  await p.evaluate(() => window.scrollTo(0, 0))
  const href = await card().locator('[data-att-minor-name]').first().getAttribute('href')
  ok('자세히 목록에서는 같은 화면 안 #minor- 링크', href === `#minor-${W}`, href)
  await card().locator('[data-att-minor-name]').first().click()
  await p.waitForTimeout(500)
  const focus = await p.evaluate((w) => {
    const head = document.getElementById(`minor-${w}`)
    const row = document.querySelector(`[data-att-row="${w}"]`)
    const r = head?.getBoundingClientRect()
    return { on: head?.hasAttribute('data-hash-focus'), ring: row ? getComputedStyle(row).boxShadow : '', inView: !!r && r.top >= 0 && r.bottom <= innerHeight }
  }, W)
  ok('누르면 그 사람 줄로 내려가 테두리', focus.on && focus.inView && focus.ring !== 'none', JSON.stringify(focus))

  // ── 3. 밤 근무 (09~23) → 밤 칩 · 지금 시각에 따라 밤 줄 ──
  await setTimes({ start_time: '09:00:00', end_time: '23:00:00' })
  await att()
  await card().waitFor({ timeout: 8000 }).catch(() => {})
  c = await cardInfo().catch(() => null)
  ok('09~23 → 칩 "밤 10시~아침 6시 포함" + "7시간 넘음"', JSON.stringify(c?.limits) === JSON.stringify(['밤 10시~아침 6시 포함', '7시간 넘음']), JSON.stringify(c?.limits))
  ok('밤 안내 줄 (본인 동의·노동부 인가)', c?.sub?.[0] === '밤 근무는 본인 동의와 노동부 인가가 있어야 해요', JSON.stringify(c?.sub))
  const m = nowMin()
  const nightNow = working && date === today && (m >= 21 * 60 + 30 || m < 6 * 60)
  if (nightNow) {
    const want = `${m >= 22 * 60 || m < 6 * 60 ? '지금은 밤 시간(22~06시)이에요' : '밤 10시 전에 끝내 주세요'} · 근무 중 1명`
    ok(`밤 9시 30분~아침 6시 · 근무 중 → 굵은 줄 "${want}"`, c?.kind === 'night' && c?.night === want, `${c?.kind} ${c?.night}`)
    if (SHOTS) await card().screenshot({ path: `${SHOTS}/525-att-minor-night.png` })
  } else {
    ok('낮 시간(또는 근무 중 아님) → 굵은 밤 줄 없음', c?.kind === 'limit' && c?.night === null, `${c?.kind} ${c?.night}`)
  }

  // ── 4. 짧은 낮 (09~13) → 제한 없음: 노랑 · 칩 없음 ──
  await setTimes({ start_time: '09:00:00', end_time: '13:00:00' })
  await att()
  await card().waitFor({ timeout: 8000 }).catch(() => {})
  c = await cardInfo().catch(() => null)
  ok('09~13 → 노랑 "📝 만 18세 미만 1명" · 칩 없음', c?.kind === 'basic' && c?.title === '📝 만 18세 미만 1명' && c?.limits?.length === 0 && /bg-amber-50/.test(c?.cls ?? ''), JSON.stringify(c))
  ok('제한 없으면 친권자 동의서 줄만', JSON.stringify(c?.sub) === JSON.stringify(['친권자 동의서·가족관계증명서를 받았는지 확인해 주세요']), JSON.stringify(c?.sub))
  ok('배지도 노랑', /amber/.test((await p.locator(`[data-att-row="${W}"] [data-att-minor-badge]`).first().getAttribute('class').catch(() => '')) ?? ''))
  if (SHOTS) await card().screenshot({ path: `${SHOTS}/525-att-minor-basic.png` })
  await setTimes({ start_time: '09:00:00', end_time: '18:00:00' })

  // ── 5. 확정 안 된 지원자(만 16세)는 세지 않음 ──
  await setBirth(APPLICANT, birthFor(16, date))
  await att()
  await card().waitFor({ timeout: 8000 }).catch(() => {})
  c = await cardInfo().catch(() => null)
  ok('확정 안 된 만 16세 지원자는 출퇴근 칸에 안 셈 (1명 그대로)', c?.title === '🌙 만 18세 미만 1명' && c?.names?.length === 1, JSON.stringify(c?.names))

  // ── 6. 얼굴 명단에서 이름 칩 → 자세히 목록으로 옮기며 그 줄로 ──
  await att('&view=faces')
  await card().waitFor({ timeout: 8000 }).catch(() => {})
  const fhref = await card().locator('[data-att-minor-name]').first().getAttribute('href')
  ok('얼굴 명단: 칩은 자세히 목록(거르기 없음) + #minor-', fhref === `/admin/jobs/${J}?tab=att&date=${date}#minor-${W}`, fhref)
  await card().locator('[data-att-minor-name]').first().click()
  await p.waitForURL((u) => !u.search.includes('view=faces'), { timeout: 8000 }).catch(() => {})
  await p.waitForTimeout(700)
  const f2 = await p.evaluate((w) => ({ url: location.search + location.hash, on: document.getElementById(`minor-${w}`)?.hasAttribute('data-hash-focus') ?? false, vis: (() => { const r = document.getElementById(`minor-${w}`)?.getBoundingClientRect(); return !!r && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight })() }), W)
  ok('얼굴 명단 → 자세히 목록으로 옮겨 그 줄이 보이고 테두리', !f2.url.includes('view=faces') && f2.vis && f2.on, JSON.stringify(f2))

  // ── 7. 지원자 탭: 짧은 칸 + 이름 칩 + 자세히 (예전 글 그대로) ──
  await go(`/admin/jobs/${J}?tab=apps`)
  const ap = p.locator('[data-apps-minor]')
  await ap.waitFor({ timeout: 8000 }).catch(() => {})
  const ai = await ap.evaluate((el) => ({
    n: el.getAttribute('data-apps-minor'),
    title: el.querySelector('[data-apps-minor-title]')?.textContent?.replace(/\s+/g, ' ').trim(),
    names: [...el.querySelectorAll('[data-apps-minor-name]')].map((x) => ({ t: x.textContent.replace(/\s+/g, ' ').trim(), h: x.getAttribute('href') })),
    sub: el.querySelector('[data-apps-minor-sub]')?.textContent?.replace(/\s+/g, ' ').trim(),
    open: el.querySelector('[data-apps-minor-more]')?.open,
    more: el.querySelector('[data-apps-minor-more] p')?.textContent?.replace(/\s+/g, ' ').trim(),
  })).catch(() => null)
  ok('지원자 탭: "📝 확정자 중 만 18세 미만 1명" (확정 안 된 지원자 빼고)', ai?.n === '1' && ai?.title === '📝 확정자 중 만 18세 미만 1명', JSON.stringify(ai))
  ok('이름 칩 "근무자 만 17세" → #app-<지원 id>', ai?.names?.length === 1 && ai.names[0].t === '근무자 만 17세' && ai.names[0].h === `#app-${wApp.id}`, JSON.stringify(ai?.names))
  ok('받을 서류 한 줄 + 이 공고 제한 (09~18 → 7시간 초과)', ai?.sub === '친권자 동의서·가족관계증명서 받아 두기 · 이 공고는 7시간 초과 근무 제한', ai?.sub)
  ok('예전 글은 "자세히"에 그대로 (처음엔 접힘)', ai?.open === false && ai?.more === '만 18세 미만 근무자는 친권자(후견인) 동의서와 가족관계증명서를 받아 두어야 하며(근로기준법 제66조), 하루 7시간·야간(22~06시) 근로 제한이 있습니다.', ai?.more)
  ok('지원자 탭 360px 옆으로 안 밀림', await noSide(p))
  if (SHOTS) await ap.screenshot({ path: `${SHOTS}/525-apps-minor.png` })
  await ap.locator('[data-apps-minor-name]').first().click()
  await p.waitForTimeout(700)
  const af = await p.evaluate((id) => { const el = document.getElementById(`app-${id}`); const r = el?.getBoundingClientRect(); return { on: el?.hasAttribute('data-hash-focus') ?? false, vis: !!r && r.height > 0 && r.top >= 0 && r.top < innerHeight } }, wApp.id)
  ok('이름 칩 → 확정자 카드로 (접힌 묶음 펼침 · 테두리)', af.on && af.vis, JSON.stringify(af))

  // ── 8. 9명 넘어 접힌 한 줄에도 배지 + 칩으로 그 줄 ──
  const [w0] = await rest(`users?id=eq.${W}`)
  for (let i = 1; i <= 9; i++) {
    const id = `bbbbbbbb-0000-4000-8000-0000005250${String(i).padStart(2, '0')}`
    extra.push(id)
    const name = `근무자525-${i}`
    const birth = i === 9 ? birthFor(16, date) : '1990-01-01'
    await rest('users', 'POST', { ...w0, id, name, birth_date: birth, attendance: [], ratings: [] })
    await rest('applications', 'POST', { id: `11111111-0000-4000-8000-0000005250${String(i).padStart(2, '0')}`, job_id: J, user_id: id, status: 'approved', position: null, available_dates: null, created_at: new Date().toISOString(), user: { id, name, phone: '01012345678', birth_date: birth, address: '서울', bank_name: '국민', bank_account_enc: null, account_holder: name, photo_at: null } })
  }
  const M16 = extra[8]
  await att()
  await card().waitFor({ timeout: 8000 }).catch(() => {})
  c = await cardInfo().catch(() => null)
  ok('9명 넘음: 칸 "만 18세 미만 2명" · 이름 칩 2개', c?.title === '🌙 만 18세 미만 2명' && c?.names?.length === 2, JSON.stringify(c?.names))
  ok('접힌 한 줄(summary)에도 "만 16세" 배지', one(await p.locator(`[data-att-row="${M16}"] [data-att-fold] > summary [data-att-minor-badge]`).textContent().catch(() => '')) === '만 16세')
  await p.evaluate(() => window.scrollTo(0, 0))
  await card().locator(`[data-att-minor-name="${M16}"]`).click()
  await p.waitForTimeout(500)
  const f3 = await p.evaluate((w) => { const el = document.getElementById(`minor-${w}`); const r = el?.getBoundingClientRect(); return { tag: el?.tagName, on: el?.hasAttribute('data-hash-focus') ?? false, vis: !!r && r.top >= 0 && r.bottom <= innerHeight } }, M16)
  ok('접힌 줄로도 내려가 테두리', f3.tag === 'SUMMARY' && f3.on && f3.vis, JSON.stringify(f3))
  ok('사람 많아도 360px 옆으로 안 밀림', await noSide(p))

  // ── 9. 움직임 줄이기: 톡 없음 ──
  const rctx = await mkCtx({ reduce: true })
  const rp = await rctx.newPage()
  rp.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
  await rp.goto(`${D}/admin/jobs/${J}?tab=att&date=${date}`, { waitUntil: 'networkidle' })
  const an = await rp.locator('[data-att-minor]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기면 칸이 톡 튀지 않음', an === 'none', an)
  await rp.goto(`${D}/admin/jobs/${J}?tab=apps`, { waitUntil: 'networkidle' })
  const an2 = await rp.locator('[data-apps-minor-name]').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기면 지원자 탭 칩도 톡 없음', an2 === 'none', an2)
  await rctx.close()

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await restore()
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch(async (e) => {
  console.error(e)
  await restore().catch(() => {})
  console.log('1 FAILED')
  process.exit(1)
})
