// 묶음 501 (정기 개선 2026-12-06 23:35 KST)
// 기능 · 새 회사 시작 · 회사 설정 '계약서·명세서에 들어가는 정보' 체크 목록: 사업자등록번호를 채웠어도 숫자가 맞지 않으면
//   (10자리가 아니거나 끝자리 검증 숫자가 다름 · 아래 칸 '번호를 다시 확인해 주세요'와 같은 기준) ✓ 대신 주황 '!' + '숫자 확인 →'
//   · 몇 칸 채웠는지(n/4)는 예전처럼 채운 칸 수 · 맞는 번호로 고치면 바로 ✓ (아이콘이 0.25초 톡 · 처음 화면에서는 가만히 · 움직임 줄이기면 없음)
//   · 다 채웠는데 번호만 틀리면 '모두 채웠어요' 밑에 위 항목과 같은 모양 '! 사업자등록번호 · 숫자 확인 →' 한 줄 (누르면 그 칸에 커서)
//   · 처음부터 다 채운 회사는 예전처럼 목록이 안 보임 · 360px 안에
// 디자인 · 글자 크게 보기: 서류 화면 '회사 · 공고 이름' 줄에서 공고 이름이 잘리면 아랫줄로 (두 줄까지) — 보통 글자 크기는 예전처럼 한 줄
// node scripts/qa/batch501.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099', DOC = 'dddddddd-0000-4000-8000-000000000004'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5010000 + n).toString(16).padStart(12, '0')}`
const [CN, CM, CV] = [1, 2, 3].map((n) => id('99999999', n))
const [AN, AM, AV] = [1, 2, 3].map((n) => id('aaaaaaaa', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const anim = (loc) => loc.evaluate((el) => `${getComputedStyle(el).animationName} ${getComputedStyle(el).animationDuration}`).catch(() => '?')
const fits = (loc) => loc.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1).catch(() => false)
const lines = (loc) => loc.evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight || '20'))).catch(() => 0)

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [a1] = await rest(`users?id=eq.${A}`)
  // CN: 번호가 틀림(123-45-67890) · 주소만 있음 · 직인·연락처 없음
  // CM: 직인·주소·번호(틀림) 있고 연락처만 없음 → 연락처를 채우면 '모두 채웠어요' + 번호 확인 줄
  // CV: 번호가 맞음(220-81-62517) · 연락처만 없음 → 번호 ✓ 그대로
  const co = (cid, name, extra) => rest('companies', 'POST', { ...c1, id: cid, company_name: name, join_code: `JC501${cid.slice(-2)}`, verified: true, created_at: new Date().toISOString(), ...extra })
  await co(CN, '새싹오공일', { business_no: '123-45-67890', company_address: '서울 중구 세종대로 1', seal_image: null, contact_name: null, contact_phone: null })
  await co(CM, '둘째오공일', { business_no: '123-45-67890', company_address: '서울 중구 세종대로 2', contact_name: null, contact_phone: null })
  await co(CV, '셋째오공일', { business_no: '220-81-62517', company_address: '서울 중구 세종대로 3', contact_name: null, contact_phone: null })
  for (const [uid, cid, n] of [[AN, CN, 1], [AM, CM, 2], [AV, CV, 3]]) {
    await rest('users', 'POST', { ...a1, id: uid, name: `대표${n}`, phone: `0105010000${n}`, is_super: false })
    await rest('company_members', 'POST', { company_id: cid, user_id: uid, role: 'owner' })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false, big = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript((lg) => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); if (lg) localStorage.setItem('text-size', 'lg'); else localStorage.removeItem('text-size') } catch {} }, big)
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }
  const list = (p) => p.locator('[data-setup-checklist]')
  const biz = (p) => p.locator('[data-setup-item=business_no]')
  const icon = (p) => biz(p).locator('span').first()
  const count = (p) => list(p).locator('span.tabular-nums').innerText().catch(() => '')
  const typeBiz = async (p, v) => {
    const inp = p.locator('input[name=business_no]')
    await inp.fill('')
    await inp.pressSequentially(v.replace(/\D/g, ''), { delay: 5 })
  }

  // ── 1. 번호가 틀린 새 회사: 처음부터 '숫자 확인' ──
  const p = await mk(AN)
  await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  await list(p).waitFor({ timeout: 15000 }).catch(() => {})
  ok('체크 목록이 보임', (await list(p).count()) === 1)
  ok("사업자등록번호: 채운 칸(data-done) + '숫자 확인' 표시", (await biz(p).getAttribute('data-done').catch(() => null)) === '' && (await biz(p).getAttribute('data-check').catch(() => null)) === '', one(await biz(p).innerText().catch(() => '')))
  ok("'!' 아이콘 + '숫자 확인 →' 글", one(await icon(p).innerText().catch(() => '')) === '!' && one(await biz(p).innerText().catch(() => '')).includes('숫자 확인 →') && !one(await biz(p).innerText().catch(() => '')).includes('채우기'))
  ok('주황 바탕 (초록 아님)', /amber/.test((await biz(p).getAttribute('class')) ?? '') && !/emerald/.test((await biz(p).getAttribute('class')) ?? ''))
  ok('n/4는 예전처럼 채운 칸 수 (번호·주소 → 2/4)', (await count(p)) === '2/4', await count(p))
  ok('처음 화면에서는 아이콘이 가만히', (await anim(icon(p))).startsWith('none'), await anim(icon(p)))
  ok('주소는 그대로 ✓', (await p.locator('[data-setup-item=company_address][data-done]:not([data-check])').count()) === 1 && one(await p.locator('[data-setup-item=company_address] span').first().innerText()) === '✓')
  ok('아래 칸 안내도 같은 판단 (번호를 다시 확인해 주세요)', await p.getByText('번호를 다시 확인해 주세요').first().isVisible().catch(() => false))
  ok('360px 옆으로 안 밀림', await noSide(p))
  await list(p).scrollIntoViewIfNeeded().catch(() => {})
  if (SHOTS) await list(p).screenshot({ path: `${SHOTS}/501-settings-check.png` }).catch(() => {})

  // 맞는 번호로 고치면 바로 ✓ + 톡
  await typeBiz(p, '220-81-62517')
  await p.waitForFunction(() => !document.querySelector('[data-setup-item=business_no]')?.hasAttribute('data-check'), null, { timeout: 5000 }).catch(() => {})
  ok('맞는 번호로 고치면 바로 ✓ (숫자 확인 사라짐)', (await biz(p).getAttribute('data-check').catch(() => 'x')) === null && one(await icon(p).innerText().catch(() => '')) === '✓' && /emerald/.test((await biz(p).getAttribute('class')) ?? ''))
  ok('바뀔 때 아이콘이 톡 (0.25초)', /^pop 0\.25s/.test(await anim(icon(p))), await anim(icon(p)))
  ok('n/4 그대로 2/4', (await count(p)) === '2/4')
  ok('바탕색이 0.2초에 걸쳐 바뀜', (await biz(p).evaluate((el) => getComputedStyle(el).transitionDuration).catch(() => '')).split(',')[0].trim() === '0.2s', await biz(p).evaluate((el) => getComputedStyle(el).transitionDuration).catch(() => ''))
  // 9자리 (쓰는 중) → 다시 '숫자 확인'
  await typeBiz(p, '220816251')
  await p.waitForFunction(() => document.querySelector('[data-setup-item=business_no]')?.hasAttribute('data-check'), null, { timeout: 5000 }).catch(() => {})
  ok('9자리면 다시 숫자 확인', (await biz(p).getAttribute('data-check').catch(() => null)) === '' && one(await icon(p).innerText()) === '!')
  // 지우면 예전처럼 '채우기 →'
  await p.locator('input[name=business_no]').fill('')
  await p.waitForFunction(() => !document.querySelector('[data-setup-item=business_no]')?.hasAttribute('data-done'), null, { timeout: 5000 }).catch(() => {})
  ok("비우면 예전처럼 '채우기 →' (숫자 확인 아님)", (await biz(p).getAttribute('data-check').catch(() => 'x')) === null && one(await biz(p).innerText()).includes('채우기 →') && (await count(p)) === '1/4', `${one(await biz(p).innerText())} ${await count(p)}`)
  // 항목을 누르면 그 칸으로 (예전과 같음)
  await typeBiz(p, '123-45-67890')
  await p.locator('input[name=company_address]').focus()
  await biz(p).click()
  await p.waitForFunction(() => document.activeElement?.getAttribute('name') === 'business_no', null, { timeout: 5000 }).catch(() => {})
  ok("'숫자 확인' 항목을 누르면 사업자등록번호 칸에 커서", (await p.evaluate(() => document.activeElement?.getAttribute('name'))) === 'business_no')

  // ── 2. 다 채웠는데 번호만 틀림: '모두 채웠어요' 밑에 한 줄 ──
  const m = await mk(AM)
  await m.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  await list(m).waitFor({ timeout: 15000 }).catch(() => {})
  ok('연락처만 비었을 때: 3/4 + 번호 숫자 확인', (await count(m)) === '3/4' && (await biz(m).getAttribute('data-check').catch(() => null)) === '', await count(m))
  await m.locator('input[name=contact_phone]').fill('010-5010-2222')
  const done = m.locator('[data-setup-complete]')
  await done.waitFor({ timeout: 5000 }).catch(() => {})
  const bc = m.locator('[data-setup-bizcheck]')
  ok("다 채우면 '모두 채웠어요' (예전과 같음)", await done.isVisible().catch(() => false))
  ok("그 밑에 '! 사업자등록번호 · 숫자 확인 →' 한 줄", (await bc.count()) === 1 && one(await bc.innerText().catch(() => '')) === '! 사업자등록번호 숫자 확인 →' && (await bc.evaluate((el) => Math.round(el.getBoundingClientRect().height)).catch(() => 99)) <= 48, one(await bc.innerText().catch(() => '')))
  ok('0.2초 동안 내려오며 나타남', /^slide-down 0\.2s/.test(await anim(bc)), await anim(bc))
  ok('한 줄이 360px 안에 (글이 잘리지 않음)', (await fits(bc.locator('span').nth(1))) && (await noSide(m)))
  if (SHOTS) await list(m).screenshot({ path: `${SHOTS}/501-settings-complete.png` }).catch(() => {})
  await m.locator('input[name=company_name]').focus()
  await bc.click()
  await m.waitForFunction(() => document.activeElement?.getAttribute('name') === 'business_no', null, { timeout: 5000 }).catch(() => {})
  ok('누르면 사업자등록번호 칸에 커서', (await m.evaluate(() => document.activeElement?.getAttribute('name'))) === 'business_no')
  await typeBiz(m, '220-81-62517')
  await m.waitForFunction(() => !document.querySelector('[data-setup-bizcheck]'), null, { timeout: 5000 }).catch(() => {})
  ok('맞는 번호로 고치면 그 줄은 사라지고 모두 채웠어요만', (await bc.count()) === 0 && (await done.isVisible().catch(() => false)))

  // 움직임 줄이기: 톡·내려오기 없음
  const r = await mk(AM, { reduce: true })
  await r.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  await list(r).waitFor({ timeout: 15000 }).catch(() => {})
  await r.locator('input[name=contact_phone]').fill('010-5010-2222')
  await r.locator('[data-setup-bizcheck]').waitFor({ timeout: 5000 }).catch(() => {})
  ok('움직임 줄이기: 확인 줄이 바로 (움직임 없음)', (await anim(r.locator('[data-setup-bizcheck]'))).startsWith('none'), await anim(r.locator('[data-setup-bizcheck]')))
  await r.locator('input[name=contact_phone]').fill('')
  await typeBiz(r, '220-81-62517')
  await r.waitForFunction(() => !document.querySelector('[data-setup-item=business_no]')?.hasAttribute('data-check'), null, { timeout: 5000 }).catch(() => {})
  ok('움직임 줄이기: 아이콘 톡 없음', (await anim(icon(r))).startsWith('none'), await anim(icon(r)))

  // ── 3. 대조: 맞는 번호 회사 · 처음부터 다 채운 회사 ──
  const v = await mk(AV)
  await v.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  await list(v).waitFor({ timeout: 15000 }).catch(() => {})
  ok('맞는 번호면 예전처럼 ✓ (숫자 확인 없음)', (await biz(v).getAttribute('data-check').catch(() => 'x')) === null && (await biz(v).getAttribute('data-done').catch(() => null)) === '' && one(await icon(v).innerText().catch(() => '')) === '✓')
  const a = await mk(A)
  await a.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  await a.locator('input[name=business_no]').waitFor({ timeout: 15000 }).catch(() => {})
  ok('처음부터 다 채운 회사(번호가 틀려도)는 예전처럼 목록 안 보임', (await list(a).count()) === 0 && (await a.locator('[data-setup-bizcheck]').count()) === 0)

  // ── 4. 글자 크게 보기: 서류 화면 회사·공고 줄 ──
  const w = await mk(W, { big: true })
  await w.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  const row = w.locator('[data-doc-for]')
  await row.waitFor({ timeout: 15000 }).catch(() => {})
  const title = w.locator('[data-doc-for-title]')
  const tText = one(await title.innerText().catch(() => ''))
  ok('큰 글씨: 회사·공고 줄이 아랫줄로 넘어갈 수 있음', (await row.evaluate((el) => getComputedStyle(el).flexWrap).catch(() => '?')) === 'wrap')
  ok('큰 글씨: 공고 이름이 잘리지 않고 다 보임 (두 줄까지)', tText.length > 0 && (await fits(title)) && (await lines(title)) <= 2, `${tText} lines=${await lines(title)}`)
  ok('큰 글씨: 회사 이름도 보임', one(await row.locator('b').innerText().catch(() => '')).length > 0)
  ok('큰 글씨: 360px 옆으로 안 밀림', await noSide(w))
  await row.scrollIntoViewIfNeeded().catch(() => {})
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/501-lg-doc.png` }).catch(() => {})
  const n = await mk(W)
  await n.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  await n.locator('[data-doc-for]').waitFor({ timeout: 15000 }).catch(() => {})
  ok('보통 글씨: 예전처럼 한 줄 (줄바꿈 없음 · 공고 이름은 …)', (await n.locator('[data-doc-for]').evaluate((el) => getComputedStyle(el).flexWrap).catch(() => '?')) === 'nowrap' && (await n.locator('[data-doc-for-title]').evaluate((el) => getComputedStyle(el).whiteSpace).catch(() => '?')) === 'nowrap')
  ok('보통 글씨: 글이 예전과 같음 (회사 · 공고)', one(await n.locator('[data-doc-for]').innerText().catch(() => '')) === `${one(await n.locator('[data-doc-for] b').innerText().catch(() => 'x'))} · ${tText}`, one(await n.locator('[data-doc-for]').innerText().catch(() => '')))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
