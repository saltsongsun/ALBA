// 묶음 477 (정기 개선 2026-12-03 22:36 KST)
// 기능 · 근무자 휴대폰: 오늘 끝난 행사에 지원했는데 확정되지 않은 것 — 홈에서도 '확정 대기'가 아니라 '지원 결과'
//   (공고 화면·내 근무는 이미 '행사가 끝나 이번에는 확정되지 않았어요'인데 홈 인사 카드만 '확정 대기 1건',
//    회사 공고 모음은 '내 지원 · 대기 1건', 공고 카드는 주황 '지원완료'라 계속 기다리는 줄 알았음)
//   · 인사 카드 '지원 결과 1건' · 회사 공고 모음 '내 지원 · 결과 1건' (문의 버튼 그대로) · 공고 카드 회색 '미확정'
//   · 아직 안 끝난 행사는 예전 그대로 '확정 대기 1건' · '대기 1건' · '지원완료'
//   · 오늘 근무 문구도 위 오늘 카드와 같은 때를 말함: 근무 중인데 종료 시각이 지났으면 '오늘 근무 종료 전' (예전: '오늘 근무 중')
// 디자인 · 인사 카드 한 줄: 항목마다 작은 색 점 (초록 확정 · 주황 대기 · 회색 결과 · 빨강 종료 전) · 근무 중이면 초록 점이 살짝 깜빡임
//   (움직임 줄이기면 깜빡임 없음) · '·'는 글자에 그대로 남아 복사·읽어 주기는 예전과 같음 · 360px 한 줄
// node scripts/qa/batch477.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'
const J2 = 'cccccccc-0000-4000-8000-000000004772'
// W: 오늘 J 확정 · 근무 중(출근 기록) · AP: J에 지원만 (확정 대기)
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const AP = '33333333-0000-4000-8000-000000000011'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
// 계산된 색(lab()·oklch() 포함)을 캔버스에 칠해 [r,g,b]로 읽음
const rgbOf = (loc) => loc.evaluate((e) => { const c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.fillStyle = getComputedStyle(e).backgroundColor; x.fillRect(0, 0, 1, 1); return [...x.getImageData(0, 0, 1, 1).data].slice(0, 3) }).catch(() => [0, 0, 0])
const isGray = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b) < 24 && r > 120 && r < 200
const isRed = ([r, g, b]) => r > 200 && g < 110 && b < 130
const isAmber = ([r, g, b]) => r > 220 && g > 130 && g < 210 && b < 90
const kst = (days = 0) => new Date(Date.now() + 9 * 3600e3 + days * 86400e3).toISOString().slice(0, 10)

;(async () => {
  const today = kst(0)
  // 오늘 하루짜리 · 0시~0시 1분 (테스트를 언제 돌려도 '오늘 근무 시간까지 끝난 행사')
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: '00:01:00', status: 'open' })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, reduced = false) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduced ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const hello = (p) => p.locator('a[href="/me"]', { hasText: '안녕하세요' })
  const cardOf = (p, id) => p.locator(`a[href="/jobs/${id}"]`).first()

  // ── 1. 오늘 끝난 행사에 지원만 한 사람 (AP): 홈 인사 카드 '지원 결과 1건' · 공고 카드 '미확정'
  const ap = await mk(AP)
  await ap.goto(`${D}/`, { waitUntil: 'networkidle' })
  await hello(ap).waitFor({ timeout: 15000 }).catch(() => {})
  const h1 = one(await hello(ap).textContent().catch(() => ''))
  ok("인사 카드: '지원 결과 1건' (확정 대기 아님)", h1.includes('지원 결과 1건') && !h1.includes('확정 대기') && !h1.includes('지원해 보세요'), h1)
  const dot1 = await rgbOf(hello(ap).locator('[data-hello-part="result"] span[aria-hidden] > span').last())
  ok('결과 앞 작은 회색 점', isGray(dot1) && (await hello(ap).locator('[data-hello-live]').count()) === 0, dot1.join(','))
  const c1 = cardOf(ap, J)
  ok("공고 카드: 회색 '미확정' · '지원완료' 없음", one(await c1.locator('[data-card-lapsed]').textContent().catch(() => '')) === '미확정' && !one(await c1.textContent().catch(() => '')).includes('지원완료'), one(await c1.locator('.badge').allTextContents().then((a) => a.join('|')).catch(() => '')))
  ok('360px 옆으로 안 밀림', await noSide(ap))
  if (SHOTS) {
    await ap.waitForTimeout(500)
    await ap.screenshot({ path: `${SHOTS}/477-home-result.png`, clip: { x: 0, y: 0, width: 360, height: 560 } }).catch(() => {})
  }
  // 내 근무 화면과 같은 말
  await ap.goto(`${D}/me`, { waitUntil: 'networkidle' })
  ok("내 근무: '행사가 끝나 이번에는 확정되지 않았어요' (같은 지원)", await ap.getByText('행사가 끝나 이번에는 확정되지 않았어요').first().isVisible({ timeout: 8000 }).catch(() => false))

  // ── 2. 회사 공고 모음: '내 지원 · 결과 1건' + 문의 버튼 그대로
  await ap.goto(`${D}/?co=${C1}`, { waitUntil: 'networkidle' })
  const mine = ap.locator('[data-company-mine]')
  await mine.waitFor({ timeout: 15000 }).catch(() => {})
  ok("회사 공고 모음: '내 지원 · 결과 1건 내 근무 →'", one(await mine.innerText().catch(() => '')) === '내 지원 · 결과 1건 내 근무 →', one(await mine.innerText().catch(() => '')))
  ok('결과는 흐린 글씨 · 옆에 문의 버튼', (await mine.locator('[data-company-lapsed]').count()) === 1 && (await ap.locator('[data-company-ask]').count()) === 1)
  const fit = await mine.evaluate((el) => { const t = el.querySelector('span'); return t.scrollWidth <= t.clientWidth + 1 }).catch(() => false)
  ok('한 줄에 다 보임 (잘리지 않음) · 옆으로 안 밀림', fit && (await noSide(ap)))
  ok('공고 카드도 회색 미확정', one(await cardOf(ap, J).locator('[data-card-lapsed]').textContent().catch(() => '')) === '미확정')
  if (SHOTS) {
    await ap.waitForTimeout(500)
    await ap.screenshot({ path: `${SHOTS}/477-company-result.png`, clip: { x: 0, y: 0, width: 360, height: 520 } }).catch(() => {})
  }

  // ── 3. 근무 중인데 종료 시각(00:01)이 지난 사람 (W): '오늘 근무 종료 전' · 빨간 점 · 깜빡임 없음
  const w = await mk(W)
  await w.goto(`${D}/`, { waitUntil: 'networkidle' })
  await hello(w).waitFor({ timeout: 15000 }).catch(() => {})
  const hw = one(await hello(w).textContent().catch(() => ''))
  ok("종료 시각 지난 근무 중: '오늘 근무 종료 전' (예전: '오늘 근무 중')", hw.includes('오늘 근무 종료 전') && !hw.includes('오늘 근무 중'), hw)
  const dotW = await rgbOf(hello(w).locator('[data-hello-part="today"] span[aria-hidden] > span').last())
  ok('빨간 점 · 깜빡임 없음', isRed(dotW) && (await hello(w).locator('[data-hello-live]').count()) === 0, dotW.join(','))

  // ── 4. 아직 안 끝난 오늘 행사로 바꾸면: W '오늘 근무 중' (초록 점이 깜빡임) · AP 예전 그대로 '확정 대기 1건' · '지원완료'
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_time: '00:00:00', end_time: '23:59:00' })
  // AP가 다른(내일) 공고에도 지원 + 오늘 끝난 J는 그대로 '대기' → 인사 카드 두 항목
  const [j] = await rest(`jobs?id=eq.${J}`)
  await rest('jobs', 'POST', { ...j, id: J2, title: '내일 주차 안내 477', start_date: kst(1), end_date: kst(1), start_time: '10:00:00', end_time: '17:00:00', applications: [] })
  await w.goto(`${D}/`, { waitUntil: 'networkidle' })
  const hw2 = one(await hello(w).textContent().catch(() => ''))
  ok("종료 시각 전 근무 중: '오늘 근무 중'", hw2.includes('오늘 근무 중') && !hw2.includes('종료 전'), hw2)
  const live = hello(w).locator('[data-hello-live]')
  ok('초록 점이 살짝 깜빡임 (근무 중일 때만)', (await live.count()) === 1 && (await live.evaluate((e) => getComputedStyle(e).animationName).catch(() => '')) !== 'none', await live.evaluate((e) => getComputedStyle(e).animationName).catch(() => ''))

  await ap.goto(`${D}/`, { waitUntil: 'networkidle' })
  const h2 = one(await hello(ap).textContent().catch(() => ''))
  ok("안 끝난 행사: 예전 그대로 '확정 대기 1건' (결과 없음)", h2.includes('확정 대기 1건') && !h2.includes('지원 결과'), h2)
  const dot2 = await rgbOf(hello(ap).locator('[data-hello-part="waiting"] span[aria-hidden] > span').last())
  ok('대기 앞 주황 점', isAmber(dot2), dot2.join(','))
  ok("공고 카드 예전 그대로 '지원완료' · 미확정 없음", (await cardOf(ap, J).locator('[data-card-lapsed]').count()) === 0 && one(await cardOf(ap, J).textContent().catch(() => '')).includes('지원완료'))
  await ap.goto(`${D}/?co=${C1}`, { waitUntil: 'networkidle' })
  ok("회사 공고 모음 예전 그대로 '내 지원 · 대기 1건'", one(await ap.locator('[data-company-mine]').innerText().catch(() => '')) === '내 지원 · 대기 1건 내 근무 →', one(await ap.locator('[data-company-mine]').innerText().catch(() => '')))

  // ── 5. 대기 하나 + 오늘 끝난 결과 하나: 한 줄 '확정 대기 1건 · 지원 결과 1건' (글자의 '·'는 그대로)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_time: '00:00:00', end_time: '00:01:00' })
  const [j2] = await rest(`jobs?id=eq.${J2}`)
  await rest('applications', 'POST', { id: '11111111-0000-4000-8000-000000004772', job_id: J2, user_id: AP, status: 'applied', available_dates: null, position: null, contract_received_at: null, message: null, admin_memo: null, decided_at: null, created_at: new Date().toISOString(), company_id: C1, job: (({ applications, ...x }) => x)(j2), user: { id: AP, name: '김지원' } })
  await ap.goto(`${D}/`, { waitUntil: 'networkidle' })
  const line = hello(ap).locator('[data-hello-part]').first().locator('..')
  const h3 = one(await line.textContent().catch(() => ''))
  ok("두 항목: '확정 대기 1건 · 지원 결과 1건' (순서·글자 그대로)", h3 === '확정 대기 1건 · 지원 결과 1건', h3)
  const box = await line.evaluate((e) => ({ h: e.getBoundingClientRect().height, cut: e.scrollWidth > e.clientWidth + 1 })).catch(() => ({ h: 99, cut: true }))
  ok('360px 한 줄 · 잘리지 않음', box.h < 26 && !box.cut, JSON.stringify(box))
  ok("새 공고 카드는 '지원완료' · 끝난 J 카드는 '미확정'", one(await cardOf(ap, J2).textContent().catch(() => '')).includes('지원완료') && one(await cardOf(ap, J).locator('[data-card-lapsed]').textContent().catch(() => '')) === '미확정')
  if (SHOTS) {
    await ap.waitForTimeout(500)
    await ap.screenshot({ path: `${SHOTS}/477-home-two.png`, clip: { x: 0, y: 0, width: 360, height: 200 } }).catch(() => {})
  }

  // ── 6. 움직임 줄이기: 근무 중 초록 점이 깜빡이지 않음
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_time: '00:00:00', end_time: '23:59:00' })
  const wr = await mk(W, true)
  await wr.goto(`${D}/`, { waitUntil: 'networkidle' })
  await hello(wr).waitFor({ timeout: 15000 }).catch(() => {})
  const lr = hello(wr).locator('[data-hello-live]')
  ok('움직임 줄이기: 깜빡이는 점 숨김 (점 자체는 그대로)', (await lr.count()) === 1 && (await lr.evaluate((e) => getComputedStyle(e).display).catch(() => '')) === 'none' && (await hello(wr).locator('[data-hello-part="today"] span[aria-hidden] > span').count()) === 2)
  if (SHOTS) {
    await w.goto(`${D}/`, { waitUntil: 'networkidle' })
    await w.waitForTimeout(600)
    await w.screenshot({ path: `${SHOTS}/477-home-working.png`, clip: { x: 0, y: 0, width: 360, height: 420 } }).catch(() => {})
  }

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
