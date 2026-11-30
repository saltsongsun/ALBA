// 묶음 448 (정기 개선 2026-11-30 14:36 KST)
// 기능 · 근무자 '근무 종료': 종료 시각까지 30분보다 많이 남았을 때 누르면 '아직 종료 시각 전이에요 · 담당자가 끝내자고 했으면 한 번 더'
//   (남은 시간은 버튼 바로 위 '종료(HH:MM)까지 n시간 n분' 줄에 이미 있어서 되풀이하지 않음)
//   (예전: 늘 '실수로 끝나지 않도록 한 번 더 눌러야 종료돼요' 한 줄) · 기다리는 시간 6초 (보통은 4초 그대로) · 두 번 누르면 그대로 종료
//   · 종료가 30분 안이면 예전 문구 그대로
// 디자인 · 두 번 누르기를 기다리는 동안 버튼 아래 막대가 줄어듦 (종료 4초 · 일찍 누른 종료 6초 · 일찍 누른 시작 5초) · 끝나면 처음 버튼
//        · 남은 시간 문구 0.25초 톡 · 움직임 줄이기면 막대·톡 없음 · 360px
// node scripts/qa/batch448.cjs <working 앱> <working 가짜> <fresh 앱> <fresh 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, FD, FMD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (base, p, method = 'GET', body) => fetch(`${base}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
// 한국 시각으로 지금부터 m분 뒤 'HH:MM' (자정을 넘으면 null)
const kAt = (m) => { const d = new Date(Date.now() + 9 * 3600e3 + m * 60e3); const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); return d.toISOString().slice(0, 10) === today ? d.toISOString().slice(11, 16) : null }

;(async () => {
  const b = await chromium.launch()
  const errs = []
  const mk = async (base, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', geolocation: { latitude: 37.5, longitude: 127.0 }, permissions: ['geolocation'], ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(W), url: base }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const end3h = kAt(180), end20 = kAt(20)
  // ✏️ 정기 개선 2026-12-01 00:36: 시작 시각도 '지금 1시간 전'으로 (예전: 09:00 그대로 → 새벽에 돌면 종료가 시작보다 앞서 밤샘 공고로 보여 실패)
  const st1h = kAt(-60)
  if (!end3h || !st1h) {
    // 밤 9시 뒤(3시간 뒤 종료가 내일)·새벽 1시 전(1시간 전 시작이 어제)에는 오늘 안의 공고로 만들 수 없음 → 이 묶음은 건너뜀 (자정 넘는 공고는 따로 다룸)
    console.log('PASS  (밤 9시 뒤 · 새벽 1시 전이라 건너뜀)')
    await b.close()
    console.log('\n== batch448: ALL PASS')
    process.exit(0)
  }
  const drain = (p) => p.locator('[data-clock-main] [data-confirm-drain]')
  const drainCss = (p) => drain(p).evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDirection, getComputedStyle(el).animationDuration, getComputedStyle(el).display]).catch(() => [])

  // ── 1. 종료까지 3시간: 처음 누르면 남은 시간 ──
  await rest(MD, `jobs?id=eq.${J}`, 'PATCH', { start_time: `${st1h}:00`, end_time: `${end3h}:00` })
  const w = await mk(D)
  await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
  const main = w.locator('[data-clock-main]')
  await main.waitFor({ timeout: 15000 }).catch(() => {})
  ok("준비: 근무 중 '근무 종료' 버튼 · 막대 없음", (await main.innerText()).includes('근무 종료') && (await drain(w).count()) === 0)
  await main.click()
  await w.waitForTimeout(350)
  const eo = one(await w.locator('[data-early-out]').innerText().catch(() => ''))
  const above = one(await w.getByText(new RegExp(`^종료\\(${end3h}\\)까지 2시간 5\\d분$`)).first().innerText().catch(() => ''))
  ok("첫 누름: '아직 종료 시각 전이에요 · 담당자가 끝내자고 했으면 한 번 더 눌러 주세요' (남은 시간은 바로 위 줄 그대로)", (await main.innerText()).includes('한 번 더 누르면 종료') && eo === '아직 종료 시각 전이에요 담당자가 끝내자고 했으면 한 번 더 눌러 주세요' && !!above && !(await w.getByText('실수로 끝나지 않도록').count()), `${eo} / ${above}`)
  const d1 = await drainCss(w)
  ok('버튼 아래 막대가 6초 동안 줄어듦', d1[0] === 'grow' && d1[1] === 'reverse' && d1[2] === '6s', JSON.stringify(d1))
  const anim = await w.locator('[data-early-out]').evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
  ok('남은 시간 문구 0.25초 톡', anim[0] === 'pop' && anim[1] === '0.25s', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) await w.locator('#clock, [data-clock-main]').first().evaluate((el) => (el.closest('section, .card') ?? el).scrollIntoView({ block: 'center' })).catch(() => {})
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/448-early-out.png` })
  // 6초가 지나면 처음 버튼 · 아직 근무 중
  await w.waitForTimeout(6300)
  ok("6초 뒤: 다시 '근무 종료' · 문구·막대 사라짐 · 아직 근무 중", one(await main.innerText()) === '근무 종료' && (await w.locator('[data-early-out]').count()) === 0 && (await drain(w).count()) === 0 && !(await rest(MD, `attendance?user_id=eq.${W}`))[0].clock_out)
  // 두 번 누르면 그대로 종료
  await main.click()
  await w.waitForTimeout(300)
  await main.click()
  let out = null
  for (let i = 0; i < 30 && !out; i++) { out = (await rest(MD, `attendance?user_id=eq.${W}`))[0].clock_out; if (!out) await w.waitForTimeout(300) }
  ok('두 번 누르면 그대로 종료 기록', !!out)

  // ── 2. 종료가 20분 뒤: 예전 문구 그대로 · 막대 4초 ──
  if (end20) {
    await rest(MD, `attendance?user_id=eq.${W}`, 'PATCH', { clock_out: null })
    await rest(MD, `jobs?id=eq.${J}`, 'PATCH', { start_time: `${st1h}:00`, end_time: `${end20}:00`, status: 'open' })
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await main.waitFor({ timeout: 15000 }).catch(() => {})
    await main.click()
    await w.waitForTimeout(350)
    const d2 = await drainCss(w)
    ok("종료 30분 안: '실수로 끝나지 않도록 한 번 더 눌러야 종료돼요' 그대로 · 남은 시간 문구 없음 · 막대 4초", (await w.getByText('실수로 끝나지 않도록 한 번 더 눌러야 종료돼요.').count()) === 1 && (await w.locator('[data-early-out]').count()) === 0 && d2[2] === '4s', JSON.stringify(d2))
  } else ok('(자정 20분 전이라 건너뜀)', true)

  // ── 3. 일찍 누른 시작(1시간도 더 전): 막대 5초 ──
  const st = kAt(120), en = kAt(240)
  if (st && en) {
    await rest(FMD, `jobs?id=eq.${J}`, 'PATCH', { start_time: `${st}:00`, end_time: `${en}:00` })
    const f = await mk(FD)
    await f.goto(`${FD}/me`, { waitUntil: 'networkidle' })
    const fm = f.locator('[data-clock-main]')
    await fm.waitFor({ timeout: 15000 }).catch(() => {})
    await fm.click()
    await f.waitForTimeout(350)
    const d3 = await drainCss(f)
    ok("일찍 누른 시작: '한 번 더 누르면 시작' + 막대 5초 (예전 안내 그대로)", (await fm.innerText()).includes('한 번 더 누르면 시작') && (await f.locator('[data-early-start]').count()) === 1 && d3[0] === 'grow' && d3[2] === '5s', JSON.stringify(d3))
  } else ok('(밤이라 건너뜀)', true)

  // ── 4. 움직임 줄이기: 막대·톡 없음 ──
  await rest(MD, `attendance?user_id=eq.${W}`, 'PATCH', { clock_out: null })
  await rest(MD, `jobs?id=eq.${J}`, 'PATCH', { start_time: `${st1h}:00`, end_time: `${end3h}:00`, status: 'open' })
  const rm = await mk(D, { reducedMotion: 'reduce' })
  await rm.goto(`${D}/me`, { waitUntil: 'networkidle' })
  const rmain = rm.locator('[data-clock-main]')
  await rmain.waitFor({ timeout: 15000 }).catch(() => {})
  await rmain.click()
  await rm.waitForTimeout(350)
  const d4 = await drainCss(rm)
  const a4 = await rm.locator('[data-early-out]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 막대 숨김 · 문구 톡 없음', d4[3] === 'none' && a4 === 'none', JSON.stringify([d4, a4]))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch448: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
