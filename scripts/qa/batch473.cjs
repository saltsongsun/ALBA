// 묶음 473 (정기 개선 2026-12-03 10:36 KST)
// 기능 · 여러 회사 (새 회사 시작 · 회사별 설정): 회사 설정 '운영 기본값'에서 문의 담당자·연락처가 비었으면
//   '내 이름·번호로 채우기' + 옆에 '김새봄 · 010-5555-7777' — 누르면 두 칸이 채워지고(저장은 '설정 저장') 위 체크리스트 '문의 연락처'도 ✓
//   · 최고 관리자가 들러 본 회사(소속 아님)·담당자가 이미 있는 회사에선 안 보임 · 둘 중 하나만 비어도 보임
//   · 채운 칸 초록 테두리 0.25초 · '✓ 내 이름·번호로 채웠어요' 0.25초 톡 (움직임 줄이기면 없음)
// 디자인 · '근무자에게 이렇게 보여요'의 연락처 없음 줄: 360px에서 '근무자가 연락할 곳이 …'로 잘리던 것 → 주황 글씨로 끝까지 (두 덩어리로 줄바꿈)
//   · 고치다가 없음↔있음이 바뀌면 그 줄이 0.2초 톡 (처음 열 때·움직임 줄이기면 없음)
// node scripts/qa/batch473.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
// 새 회사 NC (담당자·연락처 없음) · 그 회사 대표 ADM2 (최고 관리자 아님 · C1 소속 아님)
const NC = '99999999-0000-4000-8000-0000004730c1'
const ADM2 = 'aaaaaaaa-0000-4000-8000-000000047302'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: NC, company_name: '새봄회사', verified: false, business_no: null, seal_image: null, contact_name: null, contact_phone: null, created_at: new Date(Date.now() - 2 * 3600e3).toISOString() })
  await rest('users', 'POST', { id: ADM2, role: 'admin', is_super: false, name: '김새봄', phone: '01055557777', pin_hash: 'x', member_type: 'worker' })
  await rest('company_members', 'POST', { company_id: NC, user_id: ADM2, role: 'owner' })

  const b = await chromium.launch()
  const errs = []
  const open = async (uid, company, reduce = false) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    await p.locator('#settings-form').waitFor({ timeout: 20000 }).catch(() => {})
    return p
  }

  // ── 1. 새 회사 대표: 버튼 + 내 이름·번호 · 미리 보기는 주황 '연락처가 없어요' (잘리지 않음)
  const p = await open(ADM2, NC)
  const me = p.locator('[data-fill-me]')
  ok("'내 이름·번호로 채우기' 보임", (await me.count()) === 1 && one(await me.locator('[data-fill-me-button]').textContent().catch(() => '')) === '내 이름·번호로 채우기')
  ok("옆에 '김새봄 · 010-5555-7777'", one(await me.locator('[data-fill-me-who]').textContent().catch(() => '')) === '김새봄 · 010-5555-7777', one(await me.locator('[data-fill-me-who]').textContent().catch(() => '')))
  ok("다른 회사(C1) 값 채우기는 안 보임 (그 회사 관리자가 아님)", (await p.locator('[data-fill-from]').count()) === 0)
  const pv = p.locator('[data-preview-contact]')
  const pvInfo = () =>
    pv.evaluate((el) => ({
      text: el.textContent.replace(/\s+/g, ' ').trim(),
      amber: el.classList.contains('text-amber-700'),
      truncate: el.classList.contains('truncate'),
      fits: el.scrollWidth <= el.clientWidth + 1 && [...el.children].every((c) => c.getBoundingClientRect().right <= el.getBoundingClientRect().right + 1),
      missing: el.hasAttribute('data-preview-missing'),
      anim: getComputedStyle(el).animationName,
    }))
  const before = await pvInfo()
  ok("미리 보기 '문의 연락처가 없어요 · 근무자가 연락할 곳이 없어요' (글은 그대로)", before.text === '문의 연락처가 없어요 · 근무자가 연락할 곳이 없어요', before.text)
  ok('주황 글씨 · 잘리지 않음 (360px에서 끝까지 보임)', before.amber && !before.truncate && before.fits && before.missing, JSON.stringify(before))
  ok('처음 열 때는 톡 없음', before.anim === 'none', before.anim)
  ok("위 체크리스트 '문의 연락처'는 아직 안 됨", (await p.locator('[data-setup-item=contact_phone]').getAttribute('data-done').catch(() => 'x')) === null)
  if (SHOTS) {
    await p.locator('section:has([data-worker-preview])').scrollIntoViewIfNeeded().catch(() => {})
    await p.waitForTimeout(300)
    await p.locator('section:has([data-worker-preview])').screenshot({ path: `${SHOTS}/473-before.png` }).catch(() => {})
  }

  // ── 2. 누르면 두 칸이 채워지고 초록 테두리(0.25초) · 미리 보기·체크리스트도 바로
  const glow = await p.evaluate(() => {
    document.querySelector('[data-fill-me-button]').click()
    return document.getAnimations().filter((a) => a.constructor.name === 'Animation' && ['contact_name', 'contact_phone'].includes(a.effect?.target?.name)).map((a) => a.effect.getTiming().duration)
  })
  await p.waitForTimeout(80)
  ok('두 칸에 초록 테두리 0.25초', glow.length === 2 && glow.every((d) => d === 250), JSON.stringify(glow))
  ok("담당자 '김새봄' · 연락처 '010-5555-7777'", (await p.locator('input[name=contact_name]').inputValue()) === '김새봄' && (await p.locator('input[name=contact_phone]').inputValue()) === '010-5555-7777')
  const done = p.locator('[data-fill-me-done]')
  ok("'✓ 내 이름·번호로 채웠어요 · 저장해야 바뀌어요' 0.25초 톡", one(await done.textContent().catch(() => '')) === '✓ 내 이름·번호로 채웠어요 · 저장해야 바뀌어요' && (await done.evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration].join()).catch(() => '')) === 'pop,0.25s')
  const after = await pvInfo()
  ok("미리 보기 '문의 김새봄 · 010-5555-7777' · 주황 없어짐 · 0.2초 톡", after.text === '문의 김새봄 · 010-5555-7777' && !after.amber && !after.missing && after.anim === 'pop' && (await pv.evaluate((el) => getComputedStyle(el).animationDuration)) === '0.2s', JSON.stringify(after))
  ok("체크리스트 '문의 연락처' ✓", (await p.locator('[data-setup-item=contact_phone]').getAttribute('data-done').catch(() => null)) === '')
  ok("저장 바 '저장하지 않은 변경이 있어요' (저장은 따로)", (await p.locator('[data-unsaved]').count()) === 1)
  ok('360px 옆으로 안 밀림', await noSide(p))
  if (SHOTS) {
    await p.waitForTimeout(400)
    await p.locator('section:has([data-worker-preview])').screenshot({ path: `${SHOTS}/473-fill-me.png` }).catch(() => {})
  }

  // ── 3. 연락처를 지우면 다시 주황 · 그 줄 톡
  await p.locator('input[name=contact_phone]').fill('')
  await p.locator('input[name=contact_phone]').dispatchEvent('input')
  await p.waitForTimeout(80)
  const again = await pvInfo()
  ok('연락처를 지우면 다시 주황 줄 (톡)', again.amber && again.missing && again.anim === 'pop' && again.fits, JSON.stringify(again))

  // ── 4. 저장하면 회사에 들어가고, 다 채워진 회사에선 버튼이 사라짐
  await p.locator('[data-fill-me-button]').click()
  await p.locator('#settings-form button[type=submit]').last().click()
  await p.waitForTimeout(2500)
  const [nc] = await rest(`companies?id=eq.${NC}`)
  ok("저장 → 새봄회사 담당 '김새봄' · '01055557777'", nc?.contact_name === '김새봄' && String(nc?.contact_phone).replace(/\D/g, '') === '01055557777', `${nc?.contact_name} ${nc?.contact_phone}`)
  const c1After = (await rest(`companies?id=eq.${C1}`))[0]
  ok('다른 회사(C1) 담당자는 그대로', c1After?.contact_name === c1.contact_name && c1After?.contact_phone === c1.contact_phone)
  await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  ok('담당자·연락처가 다 있으면 버튼 없음', (await p.locator('#settings-form').count()) === 1 && (await p.locator('[data-fill-me]').count()) === 0)

  // ── 5. 둘 중 하나만 비어도 보임 (담당자 이름 없음)
  await rest(`companies?id=eq.${NC}`, 'PATCH', { contact_name: null })
  await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  ok('담당자 이름만 비어도 버튼 보임', (await p.locator('[data-fill-me]').count()) === 1)

  // ── 6. 최고 관리자가 들러 본 회사(소속 아님)엔 안 보임 · 담당자가 있는 우리 회사(C1)도 안 보임
  const s = await open(A, NC)
  ok('최고 관리자가 들러 본 새봄회사: 버튼 없음 (운영자 번호가 들어가지 않게)', (await s.locator('#settings-form').count()) === 1 && (await s.locator('[data-fill-me]').count()) === 0)
  const c = await open(A, C1)
  ok('담당자가 있는 회사: 버튼 없음', (await c.locator('#settings-form').count()) === 1 && (await c.locator('[data-fill-me]').count()) === 0)

  // ── 7. 움직임 줄이기: 테두리·톡 없이 글만
  await rest(`companies?id=eq.${NC}`, 'PATCH', { contact_name: null, contact_phone: null })
  const r = await open(ADM2, NC, true)
  const glowR = await r.evaluate(() => {
    document.querySelector('[data-fill-me-button]').click()
    return document.getAnimations().filter((a) => a.constructor.name === 'Animation' && ['contact_name', 'contact_phone'].includes(a.effect?.target?.name)).length
  })
  await r.waitForTimeout(80)
  ok('움직임 줄이기: 초록 테두리 없음', glowR === 0, String(glowR))
  ok("움직임 줄이기: '채웠어요' 글은 보이고 톡 없음", one(await r.locator('[data-fill-me-done]').textContent().catch(() => '')).startsWith('✓ 내 이름·번호로 채웠어요') && (await r.locator('[data-fill-me-done]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '')) === 'none')
  ok('움직임 줄이기: 미리 보기 줄 톡 없음', (await r.locator('[data-preview-contact]').evaluate((el) => getComputedStyle(el).animationName)) === 'none')

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails === 0 ? 'ALL PASSED' : `${fails} FAILED`)
  process.exit(fails === 0 ? 0 : 1)
})()
