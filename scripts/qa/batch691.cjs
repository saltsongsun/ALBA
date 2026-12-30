// 기능 · 여러 회사 함께 쓰기 — 이미 관리자로 회사를 맡고 있으면 '회사로 시작하기'의 대표자 이름 칸 아래 '내 다른 회사와 같은 대표면' 칩
//   내 소속 회사 대표 이름만 (남의 회사 없음) · 같은 이름은 한 칩 + '외 n곳' · 2개까지 · 법인 표시 뺀 짧은 이름 · 누르면 칸만 채움 (제출 안 함)
//   칩으로 넣었거나 같게 쓰면 '✓ ○○와/과 같은 대표예요' · 지우면 칩 다시 · 근무자 계정·합류 칸·로그아웃에는 없음
// 디자인 · 칩 톡 0.2초 · 채운 칸 테두리 한 번 퍼짐 0.3초 (대표자 칸 + 예전 '대표자와 같아요' 담당자 칸) · ✓ 줄 톡 0.25초
//   움직임 줄이기: 움직임 없음 · 360px 옆으로 안 밀림
// 정기 개선 2026-12-30 10:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').replace(/\s*·\s*/g, ' · ').trim()

const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const N = 'aaaaaaaa-0000-4000-8000-000000000691'
const C2 = '99999999-0000-4000-8000-000000000691'
const C4 = '99999999-0000-4000-8000-000000000692'
const C5 = '99999999-0000-4000-8000-000000000693'
const C3 = '99999999-0000-4000-8000-000000000694'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const cos = [
    [C2, '주식회사 둘째691', '김대표', 'ZZZZ6911'],
    [C4, '셋째691', '김대표', 'ZZZZ6912'],
    [C5, '(주)넷째691', '박대표', 'ZZZZ6913'],
    [C3, '남의회사691', '이대표', 'ZZZZ6914'],
  ]
  for (const [id, name, ceo, code] of cos) await rest('companies', 'POST', { ...c1, id, company_name: name, ceo_name: ceo, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '여러회사691', phone: null, is_super: false })
  const members = [[C2, N, 'owner'], [C4, N, 'admin'], [C5, N, 'admin']]
  for (const [co, uid, role] of members) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    if (uid) {
      const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
      if (company) cks.push({ name: 'hw_company', value: company, url: D })
      await ctx.addCookies(cks)
    }
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  try {
    // 1) 로그아웃: 칩 없음 · '대표자와 같아요'로 담당자 칸을 채우면 테두리 한 번 퍼짐
    {
      const p = await mk(null)
      await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
      ok('로그아웃: 같은 대표 칩 없음', (await p.locator('[data-ceo-own]').count()) === 0)
      await p.fill('#ceo_name', '홍길동')
      await p.locator('[data-same-ceo="off"]').click()
      const ring = await p.locator('#name').getAttribute('data-filled')
      ok('담당자 칸: 칩으로 채우면 data-filled (테두리 퍼짐)', ring !== null)
      ok('담당자 칸: 값 그대로 홍길동', (await p.inputValue('#name')) === '홍길동')
      await sleep(500)
      ok('담당자 칸: 0.4초 뒤 표시 지움', (await p.locator('#name').getAttribute('data-filled')) === null)
      ok('담당자 칸: 예전 ✓ 대표자와 같아요 그대로', (await p.locator('[data-same-ceo="on"]').count()) === 1)
      await p.context().close()
    }
    // 2) 여러 회사 관리자: 칩 두 개 (같은 이름은 한 칩 + 외 n곳) · 남의 회사 대표는 없음
    {
      const p = await mk(N, { company: C2 })
      await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
      const row = p.locator('[data-ceo-own="chips"]')
      ok('관리자: 같은 대표 칩 줄 보임', await row.isVisible())
      const picks = await p.locator('[data-ceo-pick]').evaluateAll((els) => els.map((e) => e.getAttribute('data-ceo-pick')))
      ok('칩: 김대표·박대표 두 개 (같은 이름은 한 칩)', JSON.stringify(picks) === JSON.stringify(['김대표', '박대표']) || JSON.stringify([...picks].sort()) === JSON.stringify(['김대표', '박대표']), JSON.stringify(picks))
      ok('칩: 남의 회사 대표(이대표) 없음', !picks.includes('이대표'))
      const kim = one(await p.locator('[data-ceo-pick="김대표"]').textContent())
      ok('칩 글: 김대표 · 둘째691 외 1곳 (또는 셋째691 외 1곳)', /^김대표 · (둘째691|셋째691) 외 1곳$/.test(kim), kim)
      const park = one(await p.locator('[data-ceo-pick="박대표"]').textContent())
      ok('칩 글: 법인 표시 빼고 짧은 이름 (박대표 · 넷째691)', park === '박대표 · 넷째691', park)
      ok('설명 글: 내 다른 회사와 같은 대표면', one(await row.textContent()).startsWith('내 다른 회사와 같은 대표면'))
      ok('360px: 옆으로 안 밀림', await noSide(p))
      const anim = await p.locator('[data-ceo-pick]').first().evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
      ok('칩: 톡 0.2초', anim[0] !== 'none' && anim[1] === '0.2s', anim.join(' '))
      if (SHOTS) await row.evaluate((e) => e.closest('section').scrollIntoView({ block: 'center' }))
      if (SHOTS) await sleep(400)
      if (SHOTS) await p.locator('#ceo_name').locator('xpath=ancestor::section[1]').screenshot({ path: `${SHOTS}/691-chips.png` })
      // 누르면 칸 채움 + 테두리 + ✓ 줄
      await p.locator('[data-ceo-pick="박대표"]').click()
      ok('누르면: 대표자 칸 = 박대표', (await p.inputValue('#ceo_name')) === '박대표')
      ok('누르면: data-filled (테두리 퍼짐)', (await p.locator('#ceo_name').getAttribute('data-filled')) !== null)
      const same = p.locator('[data-ceo-own="same"]')
      await same.waitFor({ timeout: 3000 }).catch(() => {})
      ok('누르면: ✓ 넷째691과 같은 대표예요 (끝 숫자 1(일) → 과)', one(await same.textContent().catch(() => '')) === '✓ 넷째691과 같은 대표예요', one(await same.textContent().catch(() => '')))
      ok('누르면: 칩 줄 사라짐', (await p.locator('[data-ceo-own="chips"]').count()) === 0)
      if (SHOTS) await sleep(450)
      if (SHOTS) await p.locator('#ceo_name').locator('xpath=ancestor::section[1]').screenshot({ path: `${SHOTS}/691-same.png` })
      // 지우면 칩 다시 · 다른 이름이면 아무것도 없음 · 같게 쓰면 ✓
      await p.fill('#ceo_name', '')
      ok('지우면: 칩 다시 보임', await p.locator('[data-ceo-own="chips"]').isVisible())
      await p.fill('#ceo_name', '최사장')
      ok('다른 이름: 칩·✓ 없음', (await p.locator('[data-ceo-own]').count()) === 0)
      await p.fill('#ceo_name', '김대표')
      const t2 = one(await p.locator('[data-ceo-own="same"]').textContent().catch(() => ''))
      ok('같게 쓰면: ✓ … 외 1곳과 같은 대표예요', /^✓ (둘째691|셋째691) 외 1곳과 같은 대표예요$/.test(t2), t2)
      ok('담당자 칸 없음 (로그인한 관리자)', (await p.locator('#name').count()) === 0)
      ok('제출 안 함: 회사 수 그대로', ((await rest(`companies?ceo_name=eq.김대표`)) ?? []).length === 2)
      await p.context().close()
    }
    // 3) 받침 없는 회사 이름 → '와'
    {
      await rest(`company_members?company_id=eq.${C4}&user_id=eq.${N}`, 'DELETE')
      await rest(`companies?id=eq.${C2}`, 'PATCH', { company_name: '주식회사 둘째692' })
      const p = await mk(N, { company: C2 })
      await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
      ok('한 회사만 김대표: 외 n곳 없음', one(await p.locator('[data-ceo-pick="김대표"]').textContent()) === '김대표 · 둘째692')
      await p.locator('[data-ceo-pick="김대표"]').click()
      ok('끝 숫자 2(이) → 와: ✓ 둘째692와 같은 대표예요', one(await p.locator('[data-ceo-own="same"]').textContent()) === '✓ 둘째692와 같은 대표예요', one(await p.locator('[data-ceo-own="same"]').textContent()))
      await p.context().close()
      await rest('company_members', 'POST', { company_id: C4, user_id: N, role: 'admin', created_at: at })
    }
    // 4) 움직임 줄이기: 칩·테두리 움직임 없음
    {
      const p = await mk(N, { company: C2, reduce: true })
      await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
      const an = await p.locator('[data-ceo-pick]').first().evaluate((e) => getComputedStyle(e).animationName)
      ok('움직임 줄이기: 칩 움직임 없음', an === 'none', an)
      await p.locator('[data-ceo-pick="박대표"]').click()
      const fa = await p.locator('#ceo_name').evaluate((e) => getComputedStyle(e).animationName)
      ok('움직임 줄이기: 채운 칸 테두리 움직임 없음', fa === 'none', fa)
      const sa = await p.locator('[data-ceo-own="same"]').evaluate((e) => getComputedStyle(e).animationName)
      ok('움직임 줄이기: ✓ 줄 움직임 없음', sa === 'none', sa)
      await p.context().close()
    }
    // 5) 근무자 계정: 회사 칸 자체가 없음 (예전 로그아웃 안내 그대로)
    {
      const p = await mk('bbbbbbbb-0000-4000-8000-000000000002')
      await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
      ok('근무자: 같은 대표 칩 없음', (await p.locator('[data-ceo-own]').count()) === 0)
      ok('근무자: 예전 로그아웃 안내 그대로', (await p.locator('[data-start-logout="worker"]').count()) === 1)
      await p.context().close()
    }
    // 6) 합류 칸: 칩 없음
    {
      const p = await mk(N, { company: C2 })
      await p.goto(`${D}/start?tab=join`, { waitUntil: 'networkidle' })
      ok('합류 칸: 같은 대표 칩 없음', (await p.locator('[data-ceo-own]').count()) === 0)
      await p.context().close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    await rest(`users?id=eq.${N}`, 'DELETE')
    for (const [id] of cos) await rest(`companies?id=eq.${id}`, 'DELETE')
    const left = [
      ...((await rest(`companies?id=in.(${cos.map((c) => c[0]).join(',')})`)) ?? []),
      ...((await rest(`company_members?user_id=eq.${N}`)) ?? []),
      ...((await rest(`users?id=eq.${N}`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})()
