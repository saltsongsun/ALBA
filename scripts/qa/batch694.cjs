// 정기 개선 2026-12-30 13:35 새 파일
// 기능 · 주소에 번지·건물 번호가 없으면 바로 아래 한 줄 (막지는 않음, 서버 그대로)
//   회사 설정 '회사 주소' (근로계약서·임금명세서에 그대로) · 내 정보 '주소' · 가입 '주소(선택)' — 같은 부품 AddrHint
//   여러 회사 함께 쓰기: '내 회사 n곳 한눈에' 회사마다 '주소 번지 없음' 칩 (주소 글자는 안 보냄 · 확인할 곳 수는 그대로 · 소속 회사만)
// 디자인 · 안내 톡 0.2초 · 안내를 본 뒤 숫자를 적으면 '✓ 번호까지 적었어요' 톡 0.25초 → 3초 뒤 사라짐 · 칩 톡 0.25초
//   움직임 줄이기: 움직임 없음 · 360px 옆으로 안 밀림 · 처음부터 번호가 있으면 아무것도 안 보임
// 정기 개선 2026-12-30 12:35 새 파일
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))


const O = 'aaaaaaaa-0000-4000-8000-000000006941' // 본사694 대표 + 둘째694·셋째694 관리자
const WK = 'bbbbbbbb-0000-4000-8000-000000006942' // 주소 '서울' (번지 없음)
const WK2 = 'bbbbbbbb-0000-4000-8000-000000006943' // 주소에 번지 있음
const CH = '99999999-0000-4000-8000-000000006941' // 지금 회사 — 주소 '서울'
const CS = '99999999-0000-4000-8000-000000006942' // 내 다른 회사 — 주소 '부산 해운대구'
const CT = '99999999-0000-4000-8000-000000006943' // 내 다른 회사 — 주소에 번지 있음
const CX = '99999999-0000-4000-8000-000000006944' // 소속 안 된 회사 — 안 보여야
const USERS = [O, WK, WK2]
const COS = [CH, CS, CT, CX]

;(async () => {
  const at = new Date(Date.now() - 864e5 * 5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  for (const [co, name, code, addr] of [
    [CH, '주식회사 본사694', 'HQ6941ZZ', '서울'],
    [CS, '둘째694', 'SB6942ZZ', '부산 해운대구'],
    [CT, '셋째694', 'TH6943ZZ', '진주시 남강로 626'],
    [CX, '남의694', 'OT6944ZZ', '대구'],
  ]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, company_address: addr, created_at: at })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표694', phone: null, is_super: false })
  for (const [uid, name, addr, ph] of [[WK, '서울694', '서울', '01000000000'], [WK2, '번지694', '진주시 남강로 123', '01000000001']]) {
    await rest('users', 'POST', { ...uw, id: uid, name, phone: ph, address: addr, emergency_phone: null, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], is_super: false, created_at: at })
  }
  for (const [co, role] of [[CH, 'owner'], [CS, 'admin'], [CT, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: O, role, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = []
    if (uid) cks.push({ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D })
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    if (cks.length) await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const hint = (p, name) => p.locator(`[data-addr-hint="${name}"]`)
  const anim = (loc) => loc.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
  // 칸 끝에 글자 더하기 (실제 입력처럼 input 이벤트)
  const typeEnd = async (inp, text) => { await inp.click(); await inp.press('End'); await inp.pressSequentially(text, { delay: 20 }) }

  try {
    // ── ① 회사 설정: 회사 주소 '서울' → 안내 · 숫자 적으면 ✓ · 막지 않음 ──
    let p = await mk(O, { company: CH })
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    const inp = p.locator('input[name="company_address"]')
    await inp.waitFor()
    const h = hint(p, 'company_address')
    await h.locator('[data-addr-nonum]').waitFor({ timeout: 8000 }).catch(() => {})
    const t1 = one(await h.innerText().catch(() => ''))
    ok("회사 주소 '서울': '번지·건물 번호가 없어요' + 서류에 그대로 들어간다는 줄", t1.startsWith(one('번지·건물 번호가 없어요')) && t1.includes(one('근로계약서·임금명세서에 이 주소 그대로 들어가요')), t1)
    const a1 = await anim(h.locator('[data-addr-nonum]'))
    ok('안내 톡 0.2초', a1[0] === 'pop' && a1[1] === '0.2s', a1.join(' '))
    const box = await p.evaluate(() => {
      const i = document.querySelector('input[name="company_address"]').getBoundingClientRect()
      const n = document.querySelector('[data-addr-nonum]').getBoundingClientRect()
      return { below: n.top >= i.bottom - 0.5 && n.top - i.bottom < 16, inside: n.left >= i.left - 0.5 && n.right <= i.right + 0.5 }
    })
    ok('안내는 주소 칸 바로 아래 · 칸 폭 안', box.below && box.inside, JSON.stringify(box))
    ok('막지 않음: 번지 없는 주소도 폼은 그대로 낼 수 있음', await inp.evaluate((e) => e.form.checkValidity() && !e.required && !e.pattern))
    ok('360px 옆으로 안 밀림 (회사 설정)', await noSide(p))
    const ex = await h.locator('[data-addr-ex]').evaluate((e) => {
      const r = e.getBoundingClientRect(), b = e.closest('[data-addr-nonum]').getBoundingClientRect(), t = e.previousElementSibling.getBoundingClientRect()
      return { t: e.innerText.trim(), oneLine: Math.round(r.height / parseFloat(getComputedStyle(e).lineHeight)) === 1, sameRow: Math.abs(r.top - t.top) < 4, inside: r.right <= b.right + 0.5, lines: Math.round(b.height / 16) }
    })
    ok("예시는 제목 줄 오른쪽 한 덩어리 '예) 남강로 123' · 안내는 두 줄 (360px)", ex.t === '예) 남강로 123' && ex.oneLine && ex.sameRow && ex.inside && ex.lines <= 3, JSON.stringify(ex))
    await h.screenshot({ path: `${SHOTS}/694-settings-nonum.png` }).catch(() => {})
    await typeEnd(inp, ' 중구 세종대로 110')
    const fx = h.locator('[data-addr-fixed]')
    await fx.waitFor({ timeout: 3000 }).catch(() => {})
    ok("숫자 적으면: 안내 사라지고 '✓ 번호까지 적었어요'", (await h.locator('[data-addr-nonum]').count()) === 0 && one(await fx.innerText().catch(() => '')) === '✓ 번호까지 적었어요')
    const a2 = await anim(fx).catch(() => ['?', '?'])
    ok('✓ 줄 톡 0.25초', a2[0] === 'pop' && a2[1] === '0.25s', a2.join(' '))
    await fx.screenshot({ path: `${SHOTS}/694-settings-fixed.png` }).catch(() => {})
    await p.waitForTimeout(3300)
    ok('✓ 줄은 3초 뒤 사라짐', (await fx.count()) === 0)
    await inp.fill('')
    await inp.dispatchEvent('input')
    await p.waitForTimeout(150)
    ok('빈 칸이면 아무것도 안 보임', (await h.locator('[data-addr-nonum], [data-addr-fixed]').count()) === 0)
    await typeEnd(inp, '대구')
    await p.waitForTimeout(150)
    ok("다시 '대구'만 적으면 안내가 다시 보임", (await h.locator('[data-addr-nonum]').count()) === 1)

    // ── ② 내 회사 n곳 한눈에: 회사마다 '주소 번지 없음' 칩 (소속 회사만 · 확인할 곳 수 그대로) ──
    const cosBox = p.locator('[data-my-cos]')
    ok('내 회사 3곳 한눈에 보임', (await cosBox.count()) === 1 && (await cosBox.getAttribute('data-my-cos')) === '3')
    await cosBox.locator('summary').click()
    await p.waitForTimeout(400)
    const chip = (co) => p.locator(`[data-my-co="${co}"] [data-my-co-addr-nonum]`)
    ok("본사694('서울')·둘째694('부산 해운대구'): '주소 번지 없음' 칩", (await chip(CH).count()) === 1 && (await chip(CS).count()) === 1 && one(await chip(CS).innerText()) === '주소 번지 없음')
    ok('셋째694(번지 있음): 칩 없음', (await chip(CT).count()) === 0 && (await p.locator(`[data-my-co="${CT}"]`).count()) === 1)
    ok('소속 안 된 회사(남의694)는 목록·화면에 없음', (await p.locator(`[data-my-co="${CX}"]`).count()) === 0 && !(await p.locator('body').innerText()).includes('남의694'))
    const needs = await p.evaluate(([a, c]) => [a, c].map((id) => document.querySelector(`[data-my-co="${id}"]`)?.getAttribute('data-my-co-need')), [CH, CT])
    ok("'확인할 곳' 수는 그대로 (번지 칩은 알려 주기만)", needs[0] != null && needs[0] === needs[1], JSON.stringify(needs))
    const a3 = await anim(chip(CS))
    ok('칩 톡 0.25초', a3[0] === 'pop' && a3[1] === '0.25s', a3.join(' '))
    const html = await p.content()
    ok('주소 글자는 화면에 안 보냄 (다른 회사 주소 없음)', !html.includes('부산 해운대구') && !html.includes('진주시 남강로 626'))
    ok('360px 옆으로 안 밀림 (한눈에 펼침)', await noSide(p))
    await p.locator(`[data-my-co="${CS}"]`).screenshot({ path: `${SHOTS}/694-mycos.png` }).catch(() => {})
    await p.context().close()

    // ── ③ 내 정보 (근무자): '서울' → 안내 · 숫자 → ✓ / 번지 있는 사람은 아무것도 없음 ──
    p = await mk(WK)
    await p.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
    const wi = p.locator('input#address[name="address"]')
    await wi.waitFor()
    const wh = hint(p, 'address')
    await wh.locator('[data-addr-nonum]').waitFor({ timeout: 8000 }).catch(() => {})
    const t3 = one(await wh.innerText().catch(() => ''))
    ok("내 정보 주소 '서울': '동·번지까지 적어 주세요' + 계약서 줄", t3.startsWith(one('동·번지까지 적어 주세요')) && t3.includes('계약서에 이 주소 그대로 들어가요'), t3)
    ok('360px 옆으로 안 밀림 (내 정보)', await noSide(p))
    await wh.screenshot({ path: `${SHOTS}/694-profile-nonum.png` }).catch(() => {})
    await typeEnd(wi, ' 종로구 1')
    await wh.locator('[data-addr-fixed]').waitFor({ timeout: 3000 }).catch(() => {})
    ok('내 정보: 숫자 적으면 ✓ 줄', (await wh.locator('[data-addr-fixed]').count()) === 1 && (await wh.locator('[data-addr-nonum]').count()) === 0)
    await p.context().close()
    p = await mk(WK2)
    await p.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
    await p.locator('input#address').waitFor()
    await p.waitForTimeout(300)
    ok('번지 있는 주소: 안내·✓ 둘 다 없음', (await p.locator('[data-addr-nonum], [data-addr-fixed]').count()) === 0)
    await p.context().close()

    // ── ④ 가입 (근무자): 주소(선택) 칸 ──
    p = await mk(null)
    await p.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
    const si = p.locator('input#address')
    await si.waitFor()
    ok('가입: 처음엔 아무것도 안 보임', (await p.locator('[data-addr-nonum], [data-addr-fixed]').count()) === 0)
    await typeEnd(si, '진주시')
    await p.locator('[data-addr-nonum]').waitFor({ timeout: 3000 }).catch(() => {})
    ok("가입: '진주시'만 적으면 안내", (await p.locator('[data-addr-hint="address"] [data-addr-nonum]').count()) === 1)
    ok('360px 옆으로 안 밀림 (가입)', await noSide(p))
    await typeEnd(si, ' 남강로 123')
    await p.locator('[data-addr-fixed]').waitFor({ timeout: 3000 }).catch(() => {})
    ok('가입: 번지 적으면 ✓ 줄', (await p.locator('[data-addr-fixed]').count()) === 1)
    await p.context().close()

    // ── ⑤ 움직임 줄이기 ──
    {
      const q = await mk(O, { company: CH, reduce: true })
      await q.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
      const qi = q.locator('input[name="company_address"]')
      await qi.waitFor()
      const n = hint(q, 'company_address').locator('[data-addr-nonum]')
      await n.waitFor({ timeout: 8000 }).catch(() => {})
      const r1 = await anim(n).catch(() => ['?'])
      await q.locator('[data-my-cos] summary').click()
      await q.waitForTimeout(300)
      const r2 = await anim(q.locator(`[data-my-co="${CS}"] [data-my-co-addr-nonum]`)).catch(() => ['?'])
      await typeEnd(qi, ' 1')
      const f = hint(q, 'company_address').locator('[data-addr-fixed]')
      await f.waitFor({ timeout: 3000 }).catch(() => {})
      const r3 = await anim(f).catch(() => ['?'])
      ok('움직임 줄이기: 안내·칩·✓ 줄 움직임 없음 (글자는 그대로)', r1[0] === 'none' && r2[0] === 'none' && r3[0] === 'none' && one(await f.innerText().catch(() => '')) === '✓ 번호까지 적었어요', [r1[0], r2[0], r3[0]].join(' '))
      await q.context().close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const co of COS) await rest(`company_members?company_id=eq.${co}`, 'DELETE')
    for (const uid of USERS) {
      await rest(`company_members?user_id=eq.${uid}`, 'DELETE')
      await rest(`users?id=eq.${uid}`, 'DELETE')
    }
    for (const co of COS) await rest(`companies?id=eq.${co}`, 'DELETE')
    const left = [
      ...((await rest(`company_members?user_id=in.(${USERS.join(',')})`)) ?? []),
      ...((await rest(`users?id=in.(${USERS.join(',')})`)) ?? []),
      ...((await rest(`companies?id=in.(${COS.join(',')})`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})()
