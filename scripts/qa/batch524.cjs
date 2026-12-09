// 묶음 524 (정기 개선 2026-12-09 21:35 KST)
// 기능 · 근무자 휴대폰 (실수 막기): 만 18세 미만 근무자가 공고에 지원하려 하면 지원 버튼 위에 한 줄 (지원은 막지 않음)
//   · 밤 근무(22~06시)가 있거나 하루 7시간 넘는 공고 → 빨강 '만 n세는 이 근무에 제한이 있어요' + 제한 칩 + '지원 전에 담당자에게 먼저 물어봐 주세요' / '친권자 동의서도 필요해요' (두 줄)
//   · 그 밖 → 주황 '만 n세 · 친권자 동의서가 필요해요' + '가족관계증명서와 함께 담당자에게 내 주세요'
//   · 만 15세 미만 → '만 15세 미만은 취직인허증도 있어야 해요' · 근무 첫날 나이 · 관리자 확정 화면과 같은 기준
//   · 0.25초 톡 (움직임 줄이기면 바로) · 성인·관리자(자기 회사 공고)·로그인 전에는 없음
// 디자인: 일정 칸 아래 '하루 시간 띠' (0~24시 · 근무 파랑 · 밤 시간 바탕 어둡게 · 밤에 걸친 근무 남색 · '🌙 밤 시간(22~06시) n 포함')
//   · 막대 0.25초 늘어남 (움직임 줄이기면 바로) · 다음날 끝나는 근무는 두 토막 · 360px 옆으로 안 밀림
// node scripts/qa/batch524.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const APPLICANT = '33333333-0000-4000-8000-000000000011'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5240000 + n).toString(16).padStart(12, '0')}`
const [T1, T2, T3, T4] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
let fails = 0
let restore = async () => {}
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
// 근무 첫날(day) 기준 만 age세가 되는 생일 (첫날보다 한 달 앞 생일 → 그날 막 age세)
const birthFor = (age, day) => {
  const d = new Date(`${kday(day)}T00:00:00Z`)
  d.setUTCMonth(d.getUTCMonth() - 1)
  d.setUTCFullYear(d.getUTCFullYear() - age)
  return d.toISOString().slice(0, 10)
}

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, ...jb } = base
  const job = (jid, title, day, st, et) => rest('jobs', 'POST', { ...jb, id: jid, title, status: 'open', start_date: kday(day), end_date: kday(day), start_time: st, end_time: et, applications: [], attendance: [], created_at: at, headcount: 9 })
  // T1 짧은 낮 (09~13) · T2 저녁~밤 (18~23 · 밤 1시간) · T3 긴 낮 (09~18 · 7시간 넘음) · T4 밤샘 (22~다음날 06)
  await job(T1, '짧은낮524', 2, '09:00:00', '13:00:00')
  await job(T2, '저녁밤524', 2, '18:00:00', '23:00:00')
  await job(T3, '긴낮524', 3, '09:00:00', '18:00:00')
  await job(T4, '밤샘524', 4, '22:00:00', '06:00:00')
  // 사진이 없으면 지원 칸 대신 사진 올리기가 나옴 → 잠깐 사진 있음으로 · 생일은 테스트마다 바꾸고 끝나면 되돌림
  const [uw] = await rest(`users?id=eq.${W}`)
  const photo0 = uw?.photo_at ?? null
  const birth0 = uw?.birth_date ?? null
  await rest(`users?id=eq.${W}`, 'PATCH', { photo_at: new Date().toISOString() })
  const setBirth = (b) => rest(`users?id=eq.${W}`, 'PATCH', { birth_date: b })
  // 중간에 멈춰도 W의 생일·사진·가짜 공고가 남지 않게
  restore = async () => {
    for (const t of [T1, T2, T3, T4]) await rest(`applications?job_id=eq.${t}&user_id=eq.${W}`, 'DELETE')
    for (const t of [T1, T2, T3, T4]) await rest(`jobs?id=eq.${t}`, 'DELETE')
    await rest(`users?id=eq.${W}`, 'PATCH', { photo_at: photo0, birth_date: birth0 })
  }

  const b = await chromium.launch()
  const errs = []
  const mkCtx = async ({ reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    return ctx
  }
  const as = async (ctx, uid) => {
    await ctx.clearCookies()
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
  }
  const page = async (ctx) => {
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }
  const go = (p, path) => p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
  const note = (p) => p.locator('[data-apply-minor]')
  const applyBtn = (p) => p.locator('form button[data-confirm]').last()
  const info = (p) =>
    note(p).evaluate((el) => ({
      kind: el.getAttribute('data-apply-minor'),
      title: el.querySelector('[data-apply-minor-title]')?.textContent.replace(/\s+/g, ' ').trim(),
      chips: [...el.querySelectorAll('[data-apply-minor-limits] > span')].map((s) => s.textContent.trim()),
      sub: el.querySelector('[data-apply-minor-sub]')?.innerText.replace(/\s+/g, ' ').trim(),
      cls: el.className,
      anim: `${getComputedStyle(el).animationName} ${getComputedStyle(el).animationDuration}`,
    }))
  const bar = (p) =>
    p.locator('[data-day-bar]').evaluate((el) => {
      const track = el.firstElementChild.getBoundingClientRect()
      const pos = (s) => { const r = s.getBoundingClientRect(); return [Math.round(((r.left - track.left) / track.width) * 1000) / 10, Math.round((r.width / track.width) * 1000) / 10] }
      return {
        segs: [...el.querySelectorAll('[data-day-seg]')].map(pos),
        nights: [...el.querySelectorAll('[data-day-night-seg]')].map(pos),
        text: el.querySelector('[data-day-night]')?.textContent.replace(/\s+/g, ' ').trim() ?? null,
        ticks: el.lastElementChild?.matches('[data-day-night]') ? el.children[1].textContent : el.lastElementChild.textContent,
        anim: (() => { const s = el.querySelector('[data-day-seg]'); const c = getComputedStyle(s); return `${c.animationName} ${c.animationDuration} ${c.transformOrigin.split(' ')[0]}` })(),
        inRow: (() => { const r = el.getBoundingClientRect(), dd = el.closest('dd').getBoundingClientRect(); return r.left >= dd.left - 0.5 && r.right <= dd.right + 0.5 && r.width <= 241 })(),
      }
    })
  const near = (a, b) => Math.abs(a - b) <= 0.6

  // ── 1. 성인: 안내 없음 · 하루 시간 띠는 보임 ──
  await setBirth('1990-01-01')
  const ctx = await mkCtx()
  await as(ctx, W)
  const w = await page(ctx)
  await go(w, `/jobs/${T2}`)
  ok('성인: 만 18세 미만 안내 없음 (밤 근무 공고여도)', (await note(w).count()) === 0 && (await applyBtn(w).count()) === 1)
  const b2 = await bar(w)
  ok("일정 칸에 하루 시간 띠 · 근무 18~23시 한 토막 (75%~95.8%)", b2.segs.length === 1 && near(b2.segs[0][0], 75) && near(b2.segs[0][1], 20.8), JSON.stringify(b2.segs))
  ok('밤에 걸친 22~23시는 남색 토막 (91.7%~95.8%)', b2.nights.length === 1 && near(b2.nights[0][0], 91.7) && near(b2.nights[0][1], 4.2), JSON.stringify(b2.nights))
  ok("띠 아래 '🌙 밤 시간(22~06시) 1시간 포함'", b2.text === '🌙 밤 시간(22~06시) 1시간 포함', b2.text)
  ok("눈금 '0시 6시 12시 18시 24시'", b2.ticks === '0시6시12시18시24시', b2.ticks)
  ok('막대가 왼쪽부터 0.25초 늘어남', b2.anim === 'grow 0.25s 0px', b2.anim)
  ok('띠는 일정 칸 안 (240px 이하)', b2.inRow)
  ok('360px 옆으로 안 밀림 (성인)', await noSide(w))
  if (SHOTS) {
    await w.locator('[data-day-bar]').evaluate((el) => el.closest('dl').scrollIntoView({ block: 'start' }))
    await w.evaluate(() => window.scrollBy(0, -80))
    await w.waitForTimeout(350)
    await w.screenshot({ path: `${SHOTS}/524-day-bar-night.png` })
  }

  // ── 2. 만 17세 · 짧은 낮 근무: 주황 '친권자 동의서' ──
  await setBirth(birthFor(17, 2))
  await go(w, `/jobs/${T1}`)
  const i1 = await info(w).catch(() => null)
  ok("만 17세 · 짧은 낮: 주황 안내 '만 17세 · 친권자 동의서가 필요해요'", i1?.kind === 'basic' && i1.title === '만 17세 · 친권자 동의서가 필요해요' && i1.chips.length === 0 && /bg-amber-50/.test(i1.cls), JSON.stringify(i1))
  ok("작은 말 '가족관계증명서와 함께 담당자에게 내 주세요' (취직인허증 말 없음)", i1?.sub === '가족관계증명서와 함께 담당자에게 내 주세요', i1?.sub)
  ok('안내가 0.25초 톡 나타남', i1?.anim === 'pop 0.25s', i1?.anim)
  ok('지원 버튼 바로 위 (안내 다음이 지원 버튼)', await note(w).evaluate((el) => el.nextElementSibling?.matches('button[data-confirm]') ?? false))
  const b1 = await bar(w)
  ok('짧은 낮 띠: 09~13시 한 토막 (37.5%~54.2%) · 남색·밤 말 없음', b1.segs.length === 1 && near(b1.segs[0][0], 37.5) && near(b1.segs[0][1], 16.7) && b1.nights.length === 0 && b1.text === null, JSON.stringify(b1))
  const g1 = await note(w).evaluate((el) => { const r = el.getBoundingClientRect(), f = el.closest('form').getBoundingClientRect(); return r.left >= f.left - 0.5 && r.right <= f.right + 0.5 })
  ok('360px: 안내가 지원 칸 안 · 옆으로 안 밀림', g1 && (await noSide(w)))
  if (SHOTS) {
    await note(w).scrollIntoViewIfNeeded()
    await w.evaluate(() => window.scrollBy(0, 160))
    await w.waitForTimeout(350)
    await w.screenshot({ path: `${SHOTS}/524-minor-basic.png` })
  }

  // ── 3. 만 17세 · 저녁~밤 근무: 빨강 + '밤 10시~아침 6시 근무' ──
  await go(w, `/jobs/${T2}`)
  const i2 = await info(w).catch(() => null)
  ok("밤 근무 공고: 빨강 '만 17세는 이 근무에 제한이 있어요' + 칩 '밤 10시~아침 6시 근무'", i2?.kind === 'limit' && i2.title === '만 17세는 이 근무에 제한이 있어요' && JSON.stringify(i2.chips) === JSON.stringify(['밤 10시~아침 6시 근무']) && /bg-rose-50/.test(i2.cls), JSON.stringify(i2))
  ok("작은 말 두 줄 '지원 전에 담당자에게 먼저 물어봐 주세요' / '친권자 동의서도 필요해요'", i2?.sub === '지원 전에 담당자에게 먼저 물어봐 주세요 친권자 동의서도 필요해요', i2?.sub)
  const subLines = await note(w).evaluate((el) => [...el.querySelectorAll('[data-apply-minor-sub] > span')].map((s) => s.getClientRects().length))
  ok('작은 말 두 줄이 각각 한 줄 (360px · 어색하게 안 끊김)', JSON.stringify(subLines) === '[1,1]', JSON.stringify(subLines))
  const chipGeo = await note(w).evaluate((el) => [...el.querySelectorAll('[data-apply-minor-limits] > span')].map((s) => s.getClientRects().length))
  ok('칩 글자가 한 줄 (360px)', chipGeo.every((n) => n === 1), JSON.stringify(chipGeo))
  ok('360px 옆으로 안 밀림 (빨강 안내)', await noSide(w))
  if (SHOTS) {
    await note(w).scrollIntoViewIfNeeded()
    await w.evaluate(() => window.scrollBy(0, 160))
    await w.waitForTimeout(350)
    await w.screenshot({ path: `${SHOTS}/524-minor-limit.png` })
  }

  // ── 4. 긴 낮 근무: '하루 7시간 넘게' ──
  await setBirth(birthFor(17, 3))
  await go(w, `/jobs/${T3}`)
  const i3 = await info(w).catch(() => null)
  ok("09~18시 공고: 칩 '하루 7시간 넘게' (밤 칩 없음)", i3?.kind === 'limit' && JSON.stringify(i3.chips) === JSON.stringify(['하루 7시간 넘게']), JSON.stringify(i3))

  // ── 5. 밤샘 근무: 띠 두 토막 · 밤 8시간 ──
  await setBirth(birthFor(16, 4))
  await go(w, `/jobs/${T4}`)
  const i4 = await info(w).catch(() => null)
  ok("밤샘 공고 (만 16세): 빨강 · '만 16세는…' · 밤 칩 있음", i4?.kind === 'limit' && i4.title === '만 16세는 이 근무에 제한이 있어요' && i4.chips.includes('밤 10시~아침 6시 근무'), JSON.stringify(i4))
  const b4 = await bar(w)
  ok('밤샘 띠: 22~24시 + 0~06시 두 토막 · 둘 다 남색', b4.segs.length === 2 && b4.nights.length === 2 && near(b4.segs[0][0], 91.7) && near(b4.segs[1][0], 0) && near(b4.segs[1][1], 25), JSON.stringify(b4))
  ok("'🌙 밤 시간(22~06시) 8시간 포함'", b4.text === '🌙 밤 시간(22~06시) 8시간 포함', b4.text)

  // ── 6. 만 14세: 취직인허증 말 ──
  await setBirth(birthFor(14, 2))
  await go(w, `/jobs/${T1}`)
  const i5 = await info(w).catch(() => null)
  ok("만 14세: '만 14세 · 친권자 동의서가 필요해요' + '만 15세 미만은 취직인허증도 있어야 해요'", i5?.title === '만 14세 · 친권자 동의서가 필요해요' && /만 15세 미만은 취직인허증도 있어야 해요$/.test(i5.sub ?? ''), JSON.stringify(i5))

  // ── 7. 안내가 있어도 지원은 그대로 (두 번 누르면 지원됨) ──
  await setBirth(birthFor(17, 2))
  await go(w, `/jobs/${T2}`)
  await applyBtn(w).click()
  await w.waitForTimeout(150)
  ok("첫 누름: 확인 말 예전 그대로 '한 번 더 누르면 지원돼요'", one(await applyBtn(w).innerText()) === '한 번 더 누르면 지원돼요', one(await applyBtn(w).innerText()))
  await Promise.all([w.waitForLoadState('networkidle').catch(() => {}), applyBtn(w).click()])
  let applied = []
  for (let i = 0; i < 20 && !applied.length; i++) {
    applied = (await rest(`applications?job_id=eq.${T2}&user_id=eq.${W}`)) ?? []
    if (!applied.length) await w.waitForTimeout(250)
  }
  ok('두 번 누르면 지원됨 (막지 않음)', applied.length === 1 && applied[0].status === 'applied', JSON.stringify(applied.map((a) => a.status)))
  await w.waitForTimeout(400)
  await go(w, `/jobs/${T2}`)
  ok('지원한 뒤엔 안내 없음 (지원 칸이 없어서) · 띠는 그대로', (await note(w).count()) === 0 && (await w.locator('[data-day-bar]').count()) === 1)
  await ctx.close()

  // ── 8. 다른 사람: 관리자(자기 회사 공고) · 다른 근무자(성인) · 로그인 전 ──
  const c2 = await mkCtx()
  await as(c2, A)
  const ad = await page(c2)
  await go(ad, `/jobs/${T1}`)
  ok('관리자: 자기 회사 공고엔 안내 없음 (W 나이 안 보임) · 띠는 보임', (await note(ad).count()) === 0 && (await ad.locator('[data-day-bar]').count()) === 1 && !/만 1[0-7]세/.test(await ad.locator('main').innerText()))
  await as(c2, APPLICANT)
  await go(ad, `/jobs/${T1}`)
  ok('다른 근무자(성인): 안내 없음 · W 나이 안 보임', (await note(ad).count()) === 0 && !/만 1[0-7]세/.test(await ad.locator('main').innerText()))
  await as(c2, null)
  await go(ad, `/jobs/${T4}`)
  ok('로그인 전: 안내 없음 · 띠·밤 말은 보임', (await note(ad).count()) === 0 && (await ad.locator('[data-day-bar] [data-day-night]').count()) === 1)
  ok('로그인 전 360px 옆으로 안 밀림', await noSide(ad))
  await c2.close()

  // ── 9. 움직임 줄이기 ──
  const c3 = await mkCtx({ reduce: true })
  await as(c3, W)
  const r = await page(c3)
  await go(r, `/jobs/${T1}`)
  ok('움직임 줄이기: 안내 톡 없음', (await note(r).evaluate((e) => getComputedStyle(e).animationName)) === 'none')
  ok('움직임 줄이기: 띠 막대 늘어남 없음', (await r.locator('[data-day-seg]').first().evaluate((e) => getComputedStyle(e).animationName)) === 'none')
  await c3.close()

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()

  // 정리
  await restore()
  console.log(fails ? `FAILS=${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch(async (e) => {
  console.error(e)
  await restore().catch(() => {})
  console.log('FAILS=crash')
  process.exit(1)
})
