// 묶음 638 (정기 개선 2026-12-25 06:35 UTC · 12/25 15:35 KST)
// 기능(근무자 휴대폰 · 가입) · 가입 중 적던 내용 이어 쓰기 — 은행 앱 등에 다녀와 화면이 새로 떠도 적던 칸이 남음
//   · 이 탭 저장소(sessionStorage)에 정해 둔 칸만: 이름·휴대폰·주소·은행·예금주 (회사: 회사 이름·사업자번호·대표·담당자·휴대폰)
//   · 주민번호·비밀번호·계좌번호·사진·동의는 안 남김 · 3시간 지나면 버림 · 고를 수 없는 은행 값·정해 두지 않은 칸은 무시
//   · 다시 열면 빈 칸에만 채움 + '아까 적던 내용을 불러왔어요 · 지우기' · 휴대폰 칸이 다 차도 비밀번호 칸으로 커서가 튀지 않음
//   · '지우기' → 불러온 칸만 비움 (직접 고친 칸은 그대로) + '불러온 내용을 지웠어요 · 되돌리기' 5초
//   · 다른 화면으로 가면 지움 · 기존 회사에 합류 화면도 (코드·이름·휴대폰 · 초대 링크로 채워진 코드는 그대로)
// 디자인·움직임 · 줄 0.25초 톡 · 불러온 칸 테두리 한 번 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림 · 한 줄
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch638.cjs <default 앱> <default 가짜> <shots>
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, , SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const val = (p, n) => p.evaluate((n) => document.querySelector(`form [name="${n}"]`)?.value ?? null, n)
const store = (p, k) => p.evaluate((k) => sessionStorage.getItem(k), k)
const pill = (p) => p.evaluate(() => {
  const b = document.querySelector('[data-form-draft]')
  if (!b) return null
  return { state: b.getAttribute('data-form-draft'), hidden: b.hidden, text: one(b.textContent) }
  function one(s) { return (s ?? '').replace(/\s+/g, ' ').trim() }
})

;(async () => {
  const browser = await chromium.launch()
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 })
  const p = await ctx.newPage()
  const errs = []
  p.on('pageerror', (e) => errs.push(String(e)))

  // ── 1) 근무자 가입: 적고 → 저장소에 정해 둔 칸만 ──
  await p.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
  ok('가입 화면 · 처음엔 불러온 줄 없음', (await pill(p))?.hidden === true, JSON.stringify(await pill(p)))
  await p.fill('form [name="name"]', '가입638')
  await p.fill('form [name="rrn1"]', '990101')
  await p.fill('form [name="rrn2"]', '1234567')
  await p.fill('form [name="phone"]', '01063800001')
  await p.fill('form [name="pin"]', '638638')
  const hasPin2 = await p.locator('form [name="pin2"]').count()
  if (hasPin2) await p.fill('form [name="pin2"]', '638638')
  const bank = await p.evaluate(() => [...document.querySelectorAll('form select[name="bank_name"] option')].map((o) => o.value).find((v) => v) ?? '')
  await p.selectOption('form select[name="bank_name"]', bank)
  await p.fill('form [name="bank_account"]', '3333123456789')
  await p.fill('form [name="account_holder"]', '가입638')
  await p.fill('form [name="address"]', '서울 마포구 638')
  await wait(600)
  const raw = await store(p, 'signup-draft')
  const d = raw ? JSON.parse(raw) : null
  ok('저장소에 남음 (signup-draft)', !!d && typeof d.at === 'number' && Math.abs(Date.now() - d.at) < 60e3, raw ? `keys=${Object.keys(d.v).join(',')}` : 'none')
  const keys = d ? Object.keys(d.v) : []
  ok('남긴 칸 = 이름·휴대폰·주소·은행·예금주', ['name', 'phone', 'address', 'bank_name', 'account_holder'].every((k) => keys.includes(k)), keys.join(','))
  ok('주민번호·비밀번호·계좌번호·동의는 안 남김', !keys.some((k) => /rrn|pin|bank_account|agree|photo|website|careers/.test(k)) && !/990101|1234567|638638|3333123456789/.test(raw ?? ''), keys.join(','))
  ok('남긴 값 그대로', d?.v.name === '가입638' && d?.v.phone === '010-6380-0001' && d?.v.address === '서울 마포구 638' && d?.v.bank_name === bank, JSON.stringify({ n: d?.v.name, a: d?.v.address }))

  // ── 2) 다시 열기 (휴대폰이 화면을 새로 띄운 것처럼) → 빈 칸에만 채움 ──
  // 브라우저가 다시 열 때 예전 스크롤 자리로 돌려놓으므로, 맨 위에서 다시 열어 '불러오기 때문에' 화면이 움직이는지만 봄
  await p.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0) })
  await wait(300)
  await p.reload({ waitUntil: 'networkidle' })
  await wait(400)
  ok('다시 열면 이름·휴대폰·주소·은행·예금주가 돌아옴', (await val(p, 'name')) === '가입638' && (await val(p, 'phone')) === '010-6380-0001' && (await val(p, 'address')) === '서울 마포구 638' && (await val(p, 'bank_name')) === bank && (await val(p, 'account_holder')) === '가입638')
  ok('주민번호·비밀번호·계좌번호는 빈 칸 그대로', (await val(p, 'rrn1')) === '' && (await val(p, 'rrn2')) === '' && (await val(p, 'pin')) === '' && (await val(p, 'bank_account')) === '')
  const pl = await pill(p)
  ok("'아까 적던 내용을 불러왔어요 · 지우기' 줄", pl?.state === 'restored' && !pl.hidden && pl.text.includes('아까 적던 내용을 불러왔어요') && pl.text.includes('지우기'), JSON.stringify(pl))
  const focus = await p.evaluate(() => ({ name: document.activeElement?.getAttribute('name') ?? null, tag: document.activeElement?.tagName, y: Math.round(scrollY) }))
  ok('불러와도 커서가 비밀번호 칸으로 튀지 않음 · 화면 그대로', focus.name !== 'pin' && focus.name !== 'pin2' && focus.y <= 2, JSON.stringify(focus))
  const look = await p.evaluate(() => {
    const b = document.querySelector('[data-form-draft] > div')
    const s = b?.querySelector('span.truncate')
    const cs = b && getComputedStyle(b)
    const r = b?.getBoundingClientRect()
    return { anim: cs?.animationName, dur: cs?.animationDuration, h: Math.round(r?.height ?? 0), fit: s ? s.scrollWidth <= s.clientWidth + 1 : false, right: Math.round(r?.right ?? 0) }
  })
  ok('줄 0.25초 톡', look.anim === 'pop' && parseFloat(look.dur) === 0.25, JSON.stringify(look))
  ok('360px 한 줄 · 글자 안 잘림 · 화면 안', look.h <= 44 && look.fit && look.right <= 360, JSON.stringify(look))
  ok('360px 옆으로 안 밀림', await noSide(p))
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/b638-restored.png` })

  // ── 3) 지우기 → 불러온 칸만 비움 (직접 고친 칸은 그대로) + 되돌리기 ──
  await p.fill('form [name="address"]', '부산 해운대구 638')
  await p.click('[data-draft-clear]')
  await wait(200)
  ok('지우기 → 불러온 칸 비움', (await val(p, 'name')) === '' && (await val(p, 'phone')) === '' && (await val(p, 'bank_name')) === '' && (await val(p, 'account_holder')) === '')
  ok('불러온 뒤 직접 고친 주소는 그대로', (await val(p, 'address')) === '부산 해운대구 638')
  const pc = await pill(p)
  ok("'불러온 내용을 지웠어요 · 되돌리기'", pc?.state === 'cleared' && pc.text.includes('불러온 내용을 지웠어요') && pc.text.includes('되돌리기'), JSON.stringify(pc))
  const bar = await p.evaluate(() => { const b = document.querySelector('[data-form-draft] .flash-timer'); const cs = b && getComputedStyle(b); return { name: cs?.animationName, dur: cs?.animationDuration } })
  ok('5초 줄어드는 막대', bar.name === 'flash-timer' && parseFloat(bar.dur) === 5, JSON.stringify(bar))
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/b638-cleared.png` })
  await wait(500)
  const left = await store(p, 'signup-draft')
  ok('지운 뒤 저장소엔 남은 칸(주소)만', !!left && JSON.stringify(Object.keys(JSON.parse(left).v)) === '["address"]', left ? Object.keys(JSON.parse(left).v).join(',') : 'none')
  await p.click('[data-draft-undo]')
  await wait(200)
  ok('되돌리기 → 다시 채움', (await val(p, 'name')) === '가입638' && (await val(p, 'phone')) === '010-6380-0001' && (await val(p, 'bank_name')) === bank)
  ok('되돌리면 다시 불러온 줄', (await pill(p))?.state === 'restored')
  await p.click('[data-draft-clear]')
  await wait(5600)
  ok('되돌리기 줄은 5초 뒤 사라짐', (await pill(p))?.hidden === true, JSON.stringify(await pill(p)))

  // ── 4) 이상한 저장 값은 무시 (오래됨 · 고를 수 없는 은행 · 정해 두지 않은 칸) ──
  await p.evaluate(() => sessionStorage.setItem('signup-draft', JSON.stringify({ at: Date.now() - 4 * 3600e3, v: { name: '오래된638' } })))
  await p.reload({ waitUntil: 'networkidle' })
  await wait(300)
  ok('3시간 넘은 건 안 채우고 지움', (await val(p, 'name')) === '' && (await store(p, 'signup-draft')) === null)
  await p.evaluate(() => sessionStorage.setItem('signup-draft', JSON.stringify({ at: Date.now(), v: { name: '바른638', bank_name: '없는은행638', rrn1: '990101', bank_account: '1111' } })))
  await p.reload({ waitUntil: 'networkidle' })
  await wait(300)
  ok('정해 두지 않은 칸(주민번호·계좌번호)은 안 채움', (await val(p, 'rrn1')) === '' && (await val(p, 'bank_account')) === '')
  ok('고를 수 없는 은행 값은 안 고름 · 이름은 채움', (await val(p, 'bank_name')) === '' && (await val(p, 'name')) === '바른638')

  // ── 5) 업체로 바꿔도 같은 이름·휴대폰 이어 씀 ──
  await p.fill('form [name="phone"]', '01063800003')
  await wait(500)
  await p.goto(`${D}/signup?type=vendor`, { waitUntil: 'networkidle' })
  await wait(300)
  ok('업체 가입 화면에서도 이름·휴대폰 이어 씀', (await val(p, 'name')) === '바른638' && (await val(p, 'phone')) === '010-6380-0003')
  await p.fill('form [name="biz_name"]', '업체638')
  await wait(500)
  ok('업체 이름도 남김', JSON.parse((await store(p, 'signup-draft')) ?? '{"v":{}}').v.biz_name === '업체638')

  // ── 6) 다른 화면으로 가면 지움 ──
  const loginLink = p.locator('a[href^="/login"]').first()
  if (await loginLink.count()) {
    await loginLink.click()
    await p.waitForURL(/\/login/, { timeout: 15000 })
    await wait(400)
    ok('로그인 화면으로 가면 지움', (await store(p, 'signup-draft')) === null)
  } else ok('로그인 링크 있음', false)
  await p.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
  await wait(300)
  ok('돌아와도 빈 가입 화면', (await val(p, 'name')) === '' && (await pill(p))?.hidden === true)

  // ── 7) 회사로 시작하기 (/start): 따로 남기고 · 비밀번호는 안 남김 ──
  await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
  const hasCo = await p.locator('form [name="company_name"]').count()
  ok('회사 가입 칸 있음', hasCo > 0)
  if (hasCo) {
    await p.fill('form [name="company_name"]', '회사638')
    await p.fill('form [name="business_no"]', '1234567891')
    await p.fill('form [name="ceo_name"]', '대표638')
    if (await p.locator('form [name="name"]').count()) await p.fill('form [name="name"]', '담당638')
    if (await p.locator('form [name="phone"]').count()) await p.fill('form [name="phone"]', '01063800002')
    if (await p.locator('form [name="pin"]').count()) await p.fill('form [name="pin"]', '638638')
    await wait(600)
    const cr = await store(p, 'company-draft')
    const cd = cr ? JSON.parse(cr) : null
    ok('회사 가입은 따로 남김 (company-draft)', !!cd && cd.v.company_name === '회사638' && cd.v.ceo_name === '대표638' && cd.v.business_no === '123-45-67891', cr ? Object.keys(cd.v).join(',') : 'none')
    ok('회사 가입도 비밀번호는 안 남김', !!cr && !/pin|638638/.test(cr))
    await p.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0) })
    await wait(300)
    await p.reload({ waitUntil: 'networkidle' })
    await wait(400)
    ok('다시 열면 회사 이름·사업자번호·대표 돌아옴', (await val(p, 'company_name')) === '회사638' && (await val(p, 'business_no')) === '123-45-67891' && (await val(p, 'ceo_name')) === '대표638')
    if (await p.locator('form [name="pin"]').count()) ok('회사 가입 비밀번호는 빈 칸', (await val(p, 'pin')) === '')
    const cp = await pill(p)
    ok('회사 가입도 불러온 줄', cp?.state === 'restored' && cp.text.includes('아까 적던 내용을 불러왔어요'), JSON.stringify(cp))
    const cf = await p.evaluate(() => ({ name: document.activeElement?.getAttribute('name') ?? null, y: Math.round(scrollY) }))
    ok('회사 가입도 커서·화면 그대로', cf.name !== 'pin' && cf.name !== 'pin2' && cf.y <= 2, JSON.stringify(cf))
    ok('회사 가입 360px 옆으로 안 밀림', await noSide(p))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/b638-company.png` })
  }
  // ── 7b) 기존 회사에 합류 (/start?tab=join): 코드·이름·휴대폰만 · 초대 링크로 채워진 코드는 그대로 ──
  await p.click('a[href="/start?tab=join"]')
  await p.waitForURL(/tab=join/, { timeout: 15000 })
  await p.waitForSelector('form [name="code"]', { timeout: 15000 })
  await wait(300)
  ok('합류 탭으로 가도 회사 가입 내용은 남음 (같은 화면)', JSON.parse((await store(p, 'company-draft')) ?? '{"v":{}}').v.company_name === '회사638')
  await p.fill('form [name="code"]', 'abcd2345')
  if (await p.locator('form [name="name"]').count()) await p.fill('form [name="name"]', '합류638')
  if (await p.locator('form [name="phone"]').count()) await p.fill('form [name="phone"]', '01063800004')
  if (await p.locator('form [name="pin"]').count()) await p.fill('form [name="pin"]', '638638')
  await wait(600)
  const jr = await store(p, 'join-draft')
  ok('합류는 따로 남김 (join-draft) · 비밀번호 없음', !!jr && JSON.parse(jr).v.code === 'ABCD-2345' && !/pin|638638/.test(jr), jr ? Object.keys(JSON.parse(jr).v).join(',') : 'none')
  await p.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0) })
  await wait(300)
  await p.reload({ waitUntil: 'networkidle' })
  await wait(400)
  ok('다시 열면 코드·이름 돌아옴', (await val(p, 'code')) === 'ABCD-2345' && ((await p.locator('form [name="name"]').count()) === 0 || (await val(p, 'name')) === '합류638'))
  ok('합류도 불러온 줄', (await pill(p))?.state === 'restored')
  await p.goto(`${D}/start?tab=join&code=WXYZ6789`, { waitUntil: 'networkidle' })
  await wait(400)
  const inv = await val(p, 'code')
  ok('초대 링크로 채워진 코드는 안 바꿈', inv !== 'ABCD-2345' && inv.replace(/-/g, '') === 'WXYZ6789', inv)
  ok('화면 오류 없음', errs.length === 0, errs.slice(0, 2).join(' | '))

  // ── 8) 움직임 줄이기 ──
  const rctx = await browser.newContext({ viewport: { width: 360, height: 740 }, reducedMotion: 'reduce' })
  const r = await rctx.newPage()
  await r.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
  await r.evaluate(() => sessionStorage.setItem('signup-draft', JSON.stringify({ at: Date.now(), v: { name: '줄임638' } })))
  await r.reload({ waitUntil: 'networkidle' })
  await wait(300)
  const rm = await r.evaluate(() => {
    const b = document.querySelector('[data-form-draft] > div')
    const cs = b && getComputedStyle(b)
    const f = document.querySelector('form [name="name"]')
    return { v: f?.value, name: cs?.animationName, dur: cs ? parseFloat(cs.animationDuration) : -1 }
  })
  ok('움직임 줄이기: 채우되 톡 없음', rm.v === '줄임638' && (rm.name === 'none' || rm.dur <= 0.001), JSON.stringify(rm))
  await r.click('[data-draft-clear]')
  await wait(150)
  const rb = await r.evaluate(() => { const b = document.querySelector('[data-form-draft] .flash-timer'); return b ? getComputedStyle(b).display : 'gone' })
  ok('움직임 줄이기: 줄어드는 막대 안 보임', rb === 'none' || rb === 'gone', rb)
  await rctx.close()

  await browser.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
