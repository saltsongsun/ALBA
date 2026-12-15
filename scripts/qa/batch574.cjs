// ✏️ 정기 개선 2026-12-15 22:35 — 새 파일 (묶음 574)
// · 공고 작성 '장소 · 출퇴근 위치 확인' — 위도 칸에 붙여 넣으면 두 칸이 한 번에:
//   - 구글 지도 링크(@위도,경도 · 장소 링크 !3d…!4d…) · 도·분·초(35°11'20.4"N …) · 순서가 바뀐 좌표(128…, 35…)도
//   - 어떻게 넣었는지 초록 한 줄 · 좌표가 없는 짧은 링크(naver.me 등)는 글자를 붙이지 않고 노란 한 줄
//   - 손으로 넣은 좌표가 순서가 바뀐 것 같으면 노란 줄 + '순서 바꾸기' · 한국 밖이면 노란 줄 · 숫자가 아니면 노란 줄
//   - 예전처럼 '35.1234, 128.5678'은 그대로 두 칸에 (안내 줄 없음)
// · 허용 반경 빠른 고르기 100m·300m·500m·1km + '걸어서 약 n분 거리' · 50~5000m 밖이면 노란 글
// · 수정 화면에도 같음 · 움직임 줄이기면 톡 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch574.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, , SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const txt = async (l) => ((await l.innerText().catch(() => '')) ?? '').replace(/\s+/g, ' ').trim()

;(async () => {
  const b = await chromium.launch()
  const errs = []
  const pg = async (extra = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...extra })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const paste = (el, text) => el.evaluate((n, t) => { const dt = new DataTransfer(); dt.setData('text', t); n.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })) }, text)

  // ── 1. 새 공고: 붙여넣기
  const a = await pg()
  await a.goto(`${D}/admin/jobs/new`)
  const lat = a.locator('input[name=lat]'), lng = a.locator('input[name=lng]'), rad = a.locator('input[name=gps_radius_m]')
  await lat.waitFor({ timeout: 20000 }).catch(() => {})
  await a.waitForLoadState('networkidle').catch(() => {})
  const line = a.locator('[data-coord-line]')
  const vals = async () => `${await lat.inputValue()}, ${await lng.inputValue()}`
  ok('처음엔 좌표 줄 없음', (await line.count()) === 0)
  const hint = await txt(a.locator('p.hint', { hasText: '지도 링크를 위도 칸에' }))
  ok("안내 글: 지도 링크도 되고 휴대폰은 길게 누르기", hint === '좌표(예: 35.1890, 128.0814)나 지도 링크를 위도 칸에 붙여 넣으면 두 칸이 한 번에 채워져요. 구글 지도에서 행사장을 길게 누르면(PC는 오른쪽 클릭) 좌표가 나와요.', hint)

  // 구글 지도 @ 링크
  await paste(lat, 'https://www.google.com/maps/@35.1890123,128.0814567,17z?entry=ttu')
  await line.waitFor({ timeout: 5000 }).catch(() => {})
  ok('@ 링크 → 두 칸', (await vals()) === '35.1890123, 128.0814567', await vals())
  ok("'✓ 지도 링크에서 좌표를 찾아 넣었어요' (초록)", (await line.getAttribute('data-coord-line')) === 'link' && (await txt(line)) === '✓ 지도 링크에서 좌표를 찾아 넣었어요' && (await line.evaluate((el) => el.className.includes('emerald'))), await txt(line))
  ok('채워진 칸 표시', !!(await lat.getAttribute('data-filled')) && !!(await lng.getAttribute('data-filled')))
  ok('줄 나올 때 0.2초 톡', (await line.evaluate((el) => getComputedStyle(el).animationName !== 'none' && getComputedStyle(el).animationDuration === '0.2s')))
  if (SHOTS) await a.locator('[data-radius-quick]').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  if (SHOTS) await a.waitForTimeout(350)
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/coord-link.png` }).catch(() => {})

  // 구글 장소 링크 (!3d…!4d… 가 정확한 핀)
  await paste(lat, 'https://www.google.com/maps/place/%EC%A7%84%EC%A3%BC%EC%84%B1/@35.19,128.08,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d35.1891!4d128.0815!16s')
  await a.waitForTimeout(200)
  ok('장소 링크 → 핀 좌표(!3d/!4d)', (await vals()) === '35.1891, 128.0815', await vals())
  ok('장소 링크도 초록 줄', (await line.getAttribute('data-coord-line').catch(() => '')) === 'link')

  // 순서가 바뀐 좌표 붙여넣기 → 바로잡아 넣음
  await paste(lat, '128.0814, 35.1890')
  await a.waitForTimeout(200)
  ok('순서 바뀐 좌표 → 바로잡아 두 칸', (await vals()) === '35.1890, 128.0814', await vals())
  ok("'✓ 위도·경도 순서를 바로잡아 넣었어요'", (await line.getAttribute('data-coord-line').catch(() => '')) === 'swapped' && (await txt(line)) === '✓ 위도·경도 순서를 바로잡아 넣었어요', await txt(line))

  // 도·분·초
  await paste(lat, `35°11'20.4"N 128°04'53.0"E`)
  await a.waitForTimeout(200)
  ok('도·분·초 → 숫자로', (await vals()) === '35.189000, 128.081389', await vals())
  ok("'✓ 도·분·초 좌표를 숫자로 바꿔 넣었어요'", (await line.getAttribute('data-coord-line').catch(() => '')) === 'dms' && (await txt(line)) === '✓ 도·분·초 좌표를 숫자로 바꿔 넣었어요', await txt(line))

  // 좌표 없는 짧은 링크 → 글자를 붙이지 않고 노란 줄
  await paste(lat, 'https://naver.me/xAbC12dE')
  await a.waitForTimeout(200)
  ok('좌표 없는 링크: 칸은 그대로', (await vals()) === '35.189000, 128.081389', await vals())
  ok("'이 링크에는 좌표가 없어요 …' (노란 줄)", (await line.getAttribute('data-coord-line').catch(() => '')) === 'nolink' && (await txt(line)) === '이 링크에는 좌표가 없어요 · 지도에서 행사장을 길게 눌러 좌표를 복사해 주세요' && (await line.evaluate((el) => el.className.includes('amber'))), await txt(line))
  ok('노란 줄 360px 안에 (글이 줄바꿈되어 들어감)', (await line.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth)) && (await noSide(a)))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/coord-nolink.png` }).catch(() => {})
  // 손으로 고치면 붙여넣기 안내 줄은 사라짐
  await lat.fill('35.19')
  ok('손으로 고치면 안내 줄 사라짐', await line.waitFor({ state: 'detached', timeout: 3000 }).then(() => true, () => false))

  // 예전 모양 '35.1234, 128.5678' 그대로 (안내 줄 없음)
  await paste(lat, '35.1234, 128.5678')
  await a.waitForTimeout(200)
  ok("예전처럼 '35.1234, 128.5678' → 두 칸 · 줄 없음", (await vals()) === '35.1234, 128.5678' && (await line.count()) === 0, await vals())
  // 그냥 글은 평소처럼 붙음
  await lat.fill('')
  await paste(lat, '35.1890')
  await a.waitForTimeout(150)
  ok('숫자 하나는 막지 않음 (평소 붙여넣기)', (await line.count()) === 0)

  // ── 2. 손으로 넣은 좌표 확인
  await lat.fill('128.0814')
  await lng.fill('35.1890')
  await line.waitFor({ timeout: 3000 }).catch(() => {})
  ok("순서가 바뀐 것 같으면 노란 줄 + '순서 바꾸기'", (await line.getAttribute('data-coord-line').catch(() => '')) === 'swap' && (await txt(line)) === '위도·경도 순서가 바뀐 것 같아요 순서 바꾸기', await txt(line))
  const sw = a.locator('[data-coord-swap]')
  ok("'순서 바꾸기' 한 줄 · 줄이 360px 안에", (await sw.evaluate((el) => el.getBoundingClientRect().height < 40 && el.getBoundingClientRect().right <= innerWidth - 16)) && (await noSide(a)))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/coord-swap.png` }).catch(() => {})
  await sw.click()
  await a.waitForTimeout(200)
  ok("'순서 바꾸기' → 두 칸이 맞바뀜", (await vals()) === '35.1890, 128.0814', await vals())
  ok("'✓ 위도·경도 순서를 바꿨어요' (초록)", (await line.getAttribute('data-coord-line').catch(() => '')) === 'swap' && (await txt(line)) === '✓ 위도·경도 순서를 바꿨어요' && (await a.locator('[data-coord-swap]').count()) === 0, await txt(line))
  // 한국 밖
  await lat.fill('40.7128')
  await lng.fill('-74.0060')
  await a.waitForTimeout(200)
  ok("한국 밖 → '한국 밖 위치예요 · 좌표를 확인해 주세요' (순서 바꾸기 없음)", (await line.getAttribute('data-coord-line').catch(() => '')) === 'out' && (await txt(line)) === '한국 밖 위치예요 · 좌표를 확인해 주세요' && (await a.locator('[data-coord-swap]').count()) === 0, await txt(line))
  // 숫자가 아님
  await lat.fill('진주성')
  await a.waitForTimeout(200)
  ok("숫자가 아니면 '위도·경도는 35.1890처럼 숫자로 넣어 주세요'", (await line.getAttribute('data-coord-line').catch(() => '')) === 'bad' && (await txt(line)) === '위도·경도는 35.1890처럼 숫자로 넣어 주세요', await txt(line))
  // 한쪽이 비면 줄 없음 · 맞는 좌표면 줄 없음
  await lat.fill('')
  await a.waitForTimeout(150)
  ok('한 칸이 비면 줄 없음', (await line.count()) === 0)
  await lat.fill('35.1890')
  await lng.fill('128.0814')
  await a.waitForTimeout(150)
  ok('맞는 좌표면 줄 없음', (await line.count()) === 0)

  // ── 3. 허용 반경 빠른 고르기
  const quick = a.locator('[data-radius-quick]'), walk = a.locator('[data-radius-walk]')
  const pressed = () => quick.locator('button[aria-pressed=true]').evaluateAll((bs) => bs.map((x) => x.getAttribute('data-radius')))
  const chips = await quick.locator('button[data-radius]').evaluateAll((bs) => bs.map((x) => x.textContent.trim()))
  ok('칩 100m·300m·500m·1km', chips.join(',') === '100m,300m,500m,1km', chips.join(','))
  ok('처음엔 300m가 진하게 · ✓ 없음', (await pressed()).join(',') === '300' && (await quick.locator('[data-radius-check]').count()) === 0, (await pressed()).join(','))
  ok("'300m · 행사장에서 걸어서 약 4분 거리'", (await txt(walk)) === '300m · 행사장에서 걸어서 약 4분 거리', await txt(walk))
  await quick.locator('button[data-radius="500"]').click()
  await a.waitForTimeout(150)
  ok('500m 누르면 칸 값 500', (await rad.inputValue()) === '500' && !!(await rad.getAttribute('data-filled')), await rad.inputValue())
  ok('500m 진하게 + ✓ 톡(0.2초)', (await pressed()).join(',') === '500' && (await quick.locator('button[data-radius="500"] [data-radius-check]').evaluate((el) => getComputedStyle(el).animationDuration === '0.2s').catch(() => false)))
  ok("'500m · 행사장에서 걸어서 약 6분 거리'", (await txt(walk)) === '500m · 행사장에서 걸어서 약 6분 거리', await txt(walk))
  ok('칩 줄 360px 안에 (옆으로 안 밀림)', (await quick.evaluate((el) => [...el.querySelectorAll('button')].every((x) => x.getBoundingClientRect().right <= innerWidth) && el.scrollWidth <= el.clientWidth + 1)) && (await noSide(a)))
  if (SHOTS) { await quick.evaluate((el) => el.scrollIntoView({ block: 'center' })); await a.waitForTimeout(300); await a.screenshot({ path: `${SHOTS}/radius-500.png` }).catch(() => {}) }
  await quick.locator('button[data-radius="1000"]').click()
  await a.waitForTimeout(150)
  ok("1km → 칸 1000 · '1km · 행사장에서 걸어서 약 13분 거리'", (await rad.inputValue()) === '1000' && (await txt(walk)) === '1km · 행사장에서 걸어서 약 13분 거리' && (await pressed()).join(',') === '1000', await txt(walk))
  // 손으로 넣은 값도 따라감 · 범위 밖이면 노란 글
  await rad.fill('250')
  await a.waitForTimeout(150)
  ok("손으로 250 → 칩 진하게 없음 · '250m · … 약 3분 거리'", (await pressed()).length === 0 && (await txt(walk)) === '250m · 행사장에서 걸어서 약 3분 거리', await txt(walk))
  await rad.fill('20')
  await a.waitForTimeout(150)
  ok("20 → '허용 반경은 50~5000m로 넣어 주세요' (노란 글)", (await txt(walk)) === '허용 반경은 50~5000m로 넣어 주세요' && (await walk.evaluate((el) => el.className.includes('amber'))), await txt(walk))
  await rad.fill('100')
  await a.waitForTimeout(150)
  ok('100 → 100m 칩이 진하게 (누르지 않아 ✓ 없음)', (await pressed()).join(',') === '100' && (await quick.locator('[data-radius-check]').count()) === 0)

  // ── 4. 수정 화면 (접힌 '장소' 칸을 펴면 같은 줄)
  const e = await pg()
  await e.goto(`${D}/admin/jobs/${J}/edit`)
  const eq = e.locator('[data-radius-quick]')
  await eq.waitFor({ state: 'attached', timeout: 20000 }).catch(() => {})
  await e.locator('summary', { hasText: '장소 · 출퇴근 위치 확인' }).click().catch(() => {})
  await eq.waitFor({ timeout: 5000 }).catch(() => {})
  ok('수정 화면: 반경 칩 · 지금 값(300m) 진하게', (await eq.locator('button[aria-pressed=true]').evaluateAll((bs) => bs.map((x) => x.getAttribute('data-radius')))).join(',') === '300')
  ok('수정 화면: 저장된 좌표(한국 안)는 줄 없음', (await e.locator('[data-coord-line]').count()) === 0)
  await paste(e.locator('input[name=lat]'), '127.0, 37.5')
  await e.waitForTimeout(200)
  ok('수정 화면에서도 순서 바로잡아 넣음', `${await e.locator('input[name=lat]').inputValue()}, ${await e.locator('input[name=lng]').inputValue()}` === '37.5, 127.0' && (await e.locator('[data-coord-line]').getAttribute('data-coord-line').catch(() => '')) === 'swapped')
  ok('수정 화면 360px 옆으로 안 밀림', await noSide(e))

  // ── 5. 움직임 줄이기: 톡 없음
  const r = await pg({ reducedMotion: 'reduce' })
  await r.goto(`${D}/admin/jobs/new`)
  await r.locator('input[name=lat]').waitFor({ timeout: 20000 }).catch(() => {})
  await r.waitForLoadState('networkidle').catch(() => {})
  await paste(r.locator('input[name=lat]'), 'https://www.google.com/maps/@35.1890,128.0814,17z')
  await r.locator('[data-coord-line]').waitFor({ timeout: 5000 }).catch(() => {})
  await r.locator('[data-radius-quick] button[data-radius="500"]').click()
  await r.waitForTimeout(150)
  ok('움직임 줄이기: 좌표 줄·✓ 톡 없음', (await r.locator('[data-coord-line]').evaluate((el) => getComputedStyle(el).animationName === 'none').catch(() => false)) && (await r.locator('[data-radius-check]').evaluate((el) => getComputedStyle(el).animationName === 'none').catch(() => false)))

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
