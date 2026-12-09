// 묶음 526: 가입 — 주민등록번호 뒷자리 첫 숫자 실수를 바로 알려 줌 + 미성년 서류 한 줄 + 행사장 지도 뜨기 전 자리
// · 1999년생이 뒷자리를 3으로 시작하면 2099년생 → '오늘보다 뒤예요' + '1900년대생이면 뒷자리 첫 숫자가 1·2예요' (가입 누르면 서버로 안 보내고 그 칸 · 0.25초 흔들기)
// · 2005년생이 1로 시작하면 1905년생 → ✓는 그대로 + '만 121세가 맞나요?' 한 줄 (막지 않음) · 1935년생처럼 진짜 어르신이면 한 줄 없음
// · 알바 가입: 만 18세 미만이면 '친권자 동의서' · 15세 미만이면 '취직인허증'도 · 전문가 가입엔 없음 · 어른은 그대로
// · 움직임 줄이기면 톡/흔들기 없음 · 행사장 지도: 뜨기 전에도 📍 장소 이름이 보임 · 360px
// node scripts/qa/batch526.cjs <default 앱> <default 가짜>
const { chromium, devices } = require('playwright')
const path = require('node:path')
const [D] = process.argv.slice(2)
const J = 'cccccccc-0000-4000-8000-000000000003'
const FACE = path.join(__dirname, 'face.jpg')
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const kstYear = Number(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric' }).format(new Date()))
const yy = (y) => String(y % 100).padStart(2, '0')

;(async () => {
  const b = await chromium.launch()
  const errs = []
  const mk = async (opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const { ctx, p } = await mk()
  let posts = 0
  p.on('request', (r) => { if (r.method() === 'POST' && r.headers()['next-action']) posts++ })
  await p.goto(`${D}/signup?type=worker`)
  await p.locator('input[name=rrn1]').waitFor({ timeout: 10000 })
  const hint = p.locator('[data-rrn-hint]')
  const more = p.locator('[data-rrn-more]')
  const r1 = p.locator('input[name=rrn1]'), r2 = p.locator('input[name=rrn2]')
  const put = async (a, c) => {
    await r1.fill(a); await r1.dispatchEvent('input')
    await r2.fill(c); await r2.dispatchEvent('input')
    await p.waitForTimeout(250)
  }

  // ── 1. 오늘보다 뒤 (1999년생이 3으로) ──
  await put('990315', '3234567')
  ok("1999년생이 3으로 → '2099년생으로 읽혀요 · 오늘보다 뒤예요'", (await hint.getAttribute('data-rrn-hint')) === 'bad' && (await hint.innerText()).includes('2099년생으로 읽혀요 · 오늘보다 뒤예요'), await hint.innerText())
  ok("고치는 법 한 줄 '1900년대생이면 뒷자리 첫 숫자가 1·2예요'", (await more.innerText().catch(() => '')).includes('1900년대생이면 뒷자리 첫 숫자가 1·2예요'))
  ok('뒷칸에 표시 (aria-invalid)', (await r2.getAttribute('aria-invalid')) === 'true' && (await r1.getAttribute('aria-invalid')) === null)
  await put('990315', '7234567')
  ok("외국인(7)이면 '5·6'", (await more.innerText().catch(() => '')).includes('뒷자리 첫 숫자가 5·6예요'))
  ok('360px: 옆으로 안 밀림 (오늘보다 뒤)', await p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1))
  await p.screenshot({ path: path.join(process.env.OUT || '/tmp', 'b526-future.png') }).catch(() => {})

  // ── 2. 만 90세 이상 다시 보기 ──
  await put('050315', '1234567')
  const okText = await hint.innerText()
  ok("2005년생이 1로 → ✓ 1905년 3월 15일생 (막지 않음)", (await hint.getAttribute('data-rrn-hint')) === 'ok' && okText.includes('1905년 3월 15일생') && okText.includes('암호화해서 보관해요'))
  const warn = p.locator('[data-rrn-warn]')
  ok("'만 n세가 맞나요? 2000년대생이면 뒷자리 첫 숫자가 3·4예요'", (await warn.count()) === 1 && /만 \d+세가 맞나요\? 2000년대생이면 뒷자리 첫 숫자가 3·4예요/.test(await warn.innerText()), await warn.innerText().catch(() => ''))
  ok('✓ 줄은 그대로 한 줄 (360px)', await hint.evaluate((el) => el.getClientRects().length === 1 && el.getBoundingClientRect().height < 22))
  await put('350315', '1234567')
  ok('1935년생(진짜 어르신)은 다시 보기 줄 없음', (await hint.getAttribute('data-rrn-hint')) === 'ok' && (await warn.count()) === 0)
  await put('990315', '1234567')
  ok('어른(1999년생)은 ✓ 줄만 (덧붙임 없음)', (await hint.getAttribute('data-rrn-hint')) === 'ok' && (await more.count()) === 0 && (await hint.innerText()).includes('1999년 3월 15일생'))
  const pop = await hint.locator('span').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  ok('✓ 줄이 톡 (pop)', pop.includes('pop'), pop)

  // ── 3. 미성년 서류 (알바 가입) ──
  await put(`${yy(kstYear - 16)}0101`, '4234567')
  const minor = p.locator('[data-rrn-minor]')
  ok("만 16세 → '친권자 동의서가 필요해요'", (await minor.getAttribute('data-rrn-minor')) === 'minor' && /만 16세 · 일할 때 친권자 동의서가 필요해요/.test(await minor.innerText()), await minor.innerText().catch(() => ''))
  ok('· 가족관계증명서도 한 줄', (await minor.innerText()).includes('가족관계증명서'))
  ok('서류 줄은 단어 중간에서 안 끊김 (break-keep)', await minor.evaluate((el) => [...el.querySelectorAll('span')].every((s) => getComputedStyle(s).wordBreak === 'keep-all')))
  ok('360px: 옆으로 안 밀림 (미성년)', await p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1))
  await minor.scrollIntoViewIfNeeded()
  await p.screenshot({ path: path.join(process.env.OUT || '/tmp', 'b526-minor.png') }).catch(() => {})
  await put(`${yy(kstYear - 14)}0101`, '3234567')
  ok("만 14세 → '친권자 동의서와 취직인허증이 필요해요'", (await minor.getAttribute('data-rrn-minor')) === 'under15' && (await minor.innerText()).includes('취직인허증'))
  const slide = await more.evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  ok('덧붙임 줄이 내려옴 (slide-down)', slide.includes('slide-down'), slide)

  // ── 4. 가입을 누르면: 오늘보다 뒤는 서버로 안 보내고 그 칸 + 흔들기 ──
  await p.locator('input[name=name]').fill('주민미래')
  await p.locator('input[name=phone]').fill('010-7777-5261')
  await p.locator('input[name=pin]').fill('583920')
  await p.locator('input[name=pin2]').fill('583920')
  for (const n of ['agree_privacy', 'agree_third', 'agree_rrn']) await p.locator(`input[name=${n}]`).check()
  await p.locator('[data-photo-field] input[type=file]').last().setInputFiles(FACE)
  await p.locator('[data-photo-field] img[alt="내 사진"]').waitFor({ timeout: 8000 }).catch(() => {})
  await put('990315', '3234567')
  await p.evaluate(() => { window.__shook = 0; const el = document.querySelector('input[name=rrn2]'); const a = el.animate.bind(el); el.animate = (...x) => { window.__shook++; return a(...x) } })
  await p.getByRole('button', { name: /가입하기/ }).last().click()
  await p.waitForTimeout(700)
  ok('서버로 안 보냄 · 뒷칸으로', posts === 0 && new URL(p.url()).pathname === '/signup' && (await p.evaluate(() => document.activeElement?.getAttribute('name'))) === 'rrn2', `posts=${posts}`)
  ok('틀린 칸 흔들기 (0.25초)', (await p.evaluate(() => window.__shook)) === 1)
  ok('입력한 칸은 그대로', (await p.locator('input[name=name]').inputValue()) === '주민미래' && (await r1.inputValue()) === '990315')
  await ctx.close()

  // ── 5. 전문가 가입엔 미성년 줄 없음 ──
  {
    const { ctx: c2, p: q } = await mk()
    await q.goto(`${D}/signup?type=expert`)
    await q.locator('input[name=rrn1]').waitFor({ timeout: 10000 })
    await q.locator('input[name=rrn1]').fill(`${yy(kstYear - 16)}0101`)
    await q.locator('input[name=rrn2]').fill('4234567')
    await q.locator('input[name=rrn2]').dispatchEvent('input')
    await q.waitForTimeout(250)
    ok('전문가 가입: ✓만 · 미성년 서류 줄 없음', (await q.locator('[data-rrn-hint]').getAttribute('data-rrn-hint')) === 'ok' && (await q.locator('[data-rrn-minor]').count()) === 0)
    await c2.close()
  }

  // ── 6. 움직임 줄이기 ──
  {
    const { ctx: c3, p: q } = await mk({ reducedMotion: 'reduce' })
    await q.goto(`${D}/signup?type=worker`)
    await q.locator('input[name=rrn1]').waitFor({ timeout: 10000 })
    await q.locator('input[name=rrn1]').fill(`${yy(kstYear - 16)}0101`)
    await q.locator('input[name=rrn2]').fill('4234567')
    await q.locator('input[name=rrn2]').dispatchEvent('input')
    await q.waitForTimeout(250)
    const a1 = await q.locator('[data-rrn-hint] span').first().evaluate((el) => getComputedStyle(el).animationName)
    const a2 = await q.locator('[data-rrn-more]').evaluate((el) => getComputedStyle(el).animationName)
    ok('움직임 줄이기: 톡·내려옴 없음 (글은 그대로)', a1 === 'none' && a2 === 'none' && (await q.locator('[data-rrn-minor]').count()) === 1, `${a1}/${a2}`)
    await q.locator('input[name=rrn1]').fill('990315')
    await q.locator('input[name=rrn2]').fill('3234567')
    await q.locator('input[name=rrn2]').dispatchEvent('input')
    await q.waitForTimeout(200)
    await q.evaluate(() => { window.__shook = 0; const el = document.querySelector('input[name=rrn2]'); const a = el.animate.bind(el); el.animate = (...x) => { window.__shook++; return a(...x) } })
    await q.evaluate(() => document.querySelector('input[name=rrn2]').closest('form').dispatchEvent(new SubmitEvent('submit', { cancelable: true, bubbles: true })))
    await q.waitForTimeout(400)
    ok('움직임 줄이기: 흔들기 없음', (await q.evaluate(() => window.__shook)) === 0)
    await c3.close()
  }

  // ── 7. 행사장 지도: 뜨기 전에도 📍 장소 이름 ──
  {
    const { ctx: c4, p: q } = await mk()
    await c4.route(/maps\.google\.com/, (r) => r.abort())
    await q.goto(`${D}/jobs/${J}`)
    const ph = q.locator('[data-map-placeholder]')
    await ph.waitFor({ state: 'attached', timeout: 10000 })
    const t = await ph.innerText()
    ok("지도 자리에 '📍 광장' + '지도를 불러오는 중…'", t.includes('📍') && t.includes('광장') && t.includes('지도를 불러오는 중'), JSON.stringify(t))
    const fit = await ph.evaluate((el) => { const box = el.parentElement.getBoundingClientRect(); const f = el.parentElement.querySelector('iframe').getBoundingClientRect(); return Math.abs(box.height - f.height) < 1 && Math.abs(box.width - f.width) < 1 && box.height >= 150 })
    ok('지도(iframe)는 같은 자리를 그대로 덮음 (높이 그대로)', fit)
    ok('지도 버튼 줄은 그대로', (await q.locator('[data-map-buttons]').count()) === 1)
    ok('360px: 옆으로 안 밀림 (공고)', await q.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1))
    await q.locator('#venue').scrollIntoViewIfNeeded()
    await q.screenshot({ path: path.join(process.env.OUT || '/tmp', 'b526-map.png') }).catch(() => {})
    await c4.close()
    const { ctx: c5, p: q2 } = await mk({ reducedMotion: 'reduce' })
    await q2.goto(`${D}/jobs/${J}`)
    await q2.locator('[data-map-placeholder]').waitFor({ state: 'attached', timeout: 10000 })
    const an = await q2.locator('[data-map-placeholder] [data-map-pulse]').evaluate((el) => getComputedStyle(el).animationName)
    ok('움직임 줄이기: 지도 자리 숨쉬기 없음', an === 'none', an)
    await c5.close()
  }

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
