// ✏️ 정기 개선 2026-12-31 05:35 새 파일
// 기능(여러 회사 함께 쓰기) · 회사 설정 '관리자' 목록에 '○○도 관리' / '내 다른 회사 n곳도 관리' 칩 (내가 함께 맡은 다른 회사에서도 관리자인 사람)
//   내가 소속된 다른 회사만 · 내가 관리자가 아닌 회사는 안 나옴 · 내 줄엔 없음 · 한 회사만 맡은 관리자는 예전 그대로
//   인터랙션: 그런 사람의 '빼기'를 한 번 누르면 '이 회사만 빼요' + 칩에 테두리·짧은 흔들림 (움직임 줄이기면 테두리만) · 두 번 누르면 이 회사에서만 빠짐 (빼는 규칙은 그대로)
//   0.25초 톡 (움직임 줄이기면 없음) · 360px 옆으로 안 밀림
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').replace(/\s*·\s*/g, ' · ').trim()
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const O = 'aaaaaaaa-0000-4000-8000-000000007101' // 본사710 대표 + 둘째710·셋째710 관리자
const Q = 'aaaaaaaa-0000-4000-8000-000000007102' // 본사710 + 둘째710 + 셋째710 관리자 → '내 다른 회사 2곳도 관리'
const R2 = 'aaaaaaaa-0000-4000-8000-000000007103' // 본사710 + 둘째710 관리자 → '둘째710도 관리'
const R = 'aaaaaaaa-0000-4000-8000-000000007104' // 본사710만 → 칩 없음
const X = 'aaaaaaaa-0000-4000-8000-000000007105' // 본사710 + 남의710 (O는 남의710 관리자가 아님) → 칩 없음
const P = 'aaaaaaaa-0000-4000-8000-000000007106' // 남의710 대표 (한 회사)
const CH = '99999999-0000-4000-8000-000000007101'
const CS = '99999999-0000-4000-8000-000000007102'
const CT = '99999999-0000-4000-8000-000000007103'
const CX = '99999999-0000-4000-8000-000000007104'
const USERS = [O, Q, R2, R, X, P]
const COS = [CH, CS, CT, CX]

let pass = 0
let fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('ok', m) } else { fail++; console.log('FAIL', m) } }

;(async () => {
  const at = new Date(Date.now() - 864e5 * 5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  for (const [co, name, code] of [
    [CH, '주식회사 본사710', 'HQ7101ZY'],
    [CS, '둘째710', 'SB7102ZY'],
    [CT, '셋째710', 'TH7103ZY'],
    [CX, '남의710', 'OT7104ZY'],
  ]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, join_code: code, created_at: at })
  }
  for (const [uid, name] of [[O, '대표710'], [Q, '겸임710'], [R2, '둘만710'], [R, '혼자710'], [X, '남겸710'], [P, '남대710']]) {
    await rest('users', 'POST', { ...ua, id: uid, name, phone: null, is_super: false })
  }
  for (const [co, uid, role] of [
    [CH, O, 'owner'], [CS, O, 'admin'], [CT, O, 'admin'],
    [CH, Q, 'admin'], [CS, Q, 'admin'], [CT, Q, 'admin'],
    [CH, R2, 'admin'], [CS, R2, 'admin'],
    [CH, R, 'admin'],
    [CH, X, 'admin'], [CX, X, 'admin'],
    [CX, P, 'owner'],
  ]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const row = (p, name) => p.locator('li[data-admin-row]').filter({ hasText: name })
  const chip = (p, name) => row(p, name).locator('[data-admin-also]')
  const chipText = async (p, name) => one(await chip(p, name).innerText().catch(() => ''))
  const go = async (p, path) => { await p.goto(`${D}${path}`, { waitUntil: 'networkidle' }); await sleep(400) }
  const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}.png` }) }

  try {
    // ── 1. 본사710 대표(O)가 본사710 설정에서
    {
      const p = await mk(O, { company: CH })
      await go(p, '/admin/settings')
      ok((await p.locator('li[data-admin-row]').count()) === 5, `관리자 다섯 줄 (${await p.locator('li[data-admin-row]').count()})`)
      ok((await chipText(p, '겸임710')) === '내 다른 회사 2곳도 관리', `두 곳: ${await chipText(p, '겸임710')}`)
      ok((await chip(p, '겸임710').getAttribute('data-admin-also')) === '2', 'data-admin-also=2')
      const t2 = (await chip(p, '겸임710').getAttribute('title')) ?? ''
      ok(t2.includes('둘째710') && t2.includes('셋째710') && !t2.includes('본사710') && !t2.includes('남의710'), `전체 이름 (${t2})`)
      ok((await chipText(p, '둘만710')) === '둘째710도 관리', `한 곳: ${await chipText(p, '둘만710')}`)
      ok((await chip(p, '혼자710').count()) === 0, '이 회사만 맡은 관리자: 칩 없음')
      ok((await chip(p, '남겸710').count()) === 0, '내가 관리자 아닌 회사(남의710)만 겹치면: 칩 없음')
      ok((await chip(p, '대표710').count()) === 0, '내 줄: 칩 없음')
      ok(!(await p.locator('[data-admin-also]').allInnerTexts()).join(' ').includes('남의710'), '남의 회사 이름 안 나옴')
      // 예전 줄 글자 그대로 (이름·배지)
      ok(one(await row(p, '혼자710').locator('b').first().innerText()) === '혼자710', '예전 이름 줄 그대로')
      const anim = await chip(p, '둘만710').evaluate((e) => getComputedStyle(e).animationName)
      ok(anim && anim !== 'none', `톡 (${anim})`)
      const dur = await chip(p, '둘만710').evaluate((e) => getComputedStyle(e).animationDuration)
      ok(dur === '0.25s', `0.25초 (${dur})`)
      const h = await chip(p, '겸임710').evaluate((e) => e.getBoundingClientRect().height)
      ok(h <= 26, `칩 한 줄 (${Math.round(h)}px)`)
      ok(await noSide(p), '360px 옆으로 안 밀림')
      await row(p, '겸임710').scrollIntoViewIfNeeded()
      await shot(p, 'team-also')
      // 빼기 한 번: 다른 회사에서도 관리자 → '이 회사만 빼요' + 칩 테두리·흔들림
      const btnQ = row(p, '겸임710').locator('[data-admin-remove] button')
      await btnQ.click()
      await sleep(80)
      ok(one(await btnQ.innerText()) === '이 회사만 빼요', `두 번째 누름 글자: ${one(await btnQ.innerText())}`)
      const ring = await chip(p, '겸임710').evaluate((e) => getComputedStyle(e).boxShadow)
      ok(ring && ring !== 'none', `칩 테두리 (${ring.slice(0, 40)})`)
      const an2 = await chip(p, '겸임710').evaluate((e) => getComputedStyle(e).animationName)
      ok(/shake/.test(an2), `칩 흔들림 (${an2})`)
      ok(await noSide(p), '누른 뒤에도 360px 옆으로 안 밀림')
      await shot(p, 'team-also-armed')
      // 이 회사만 맡은 사람: 예전 그대로 '뺄까요?' · 칩 없음
      const btnR = row(p, '혼자710').locator('form button')
      await btnR.click()
      await sleep(80)
      ok(one(await btnR.innerText()) === '뺄까요?', `예전 글자 그대로: ${one(await btnR.innerText())}`)
      ok((await row(p, '혼자710').locator('form').getAttribute('data-admin-remove')) === null, '한 회사 관리자 폼: 표시 없음')
      // 4초 뒤 원래대로
      await sleep(4300)
      ok(one(await btnQ.innerText()) === '빼기', '4초 뒤 빼기로 돌아옴')
      const ring2 = await chip(p, '겸임710').evaluate((e) => getComputedStyle(e).boxShadow)
      ok(!ring2 || ring2 === 'none', `4초 뒤 테두리 없음 (${ring2})`)
      // 두 번 눌러 빼기 → 본사710에서만 빠지고 둘째710·셋째710은 그대로 (빼는 규칙은 그대로)
      await btnQ.click()
      await sleep(80)
      await Promise.all([p.waitForLoadState('networkidle'), btnQ.click()])
      await sleep(600)
      const left = await rest(`company_members?user_id=eq.${Q}`)
      const ids = (left ?? []).map((m) => m.company_id).sort()
      ok(!ids.includes(CH) && ids.includes(CS) && ids.includes(CT), `본사710에서만 빠짐 (${ids.length}곳 남음)`)
      await go(p, '/admin/settings')
      ok((await row(p, '겸임710').count()) === 0, '목록에서 빠짐')
      await p.context().close()
    }
    // ── 2. 일반 관리자(R2)가 둘째710 설정에서: 대표710 줄 '본사710도 관리' (법인 표시 뺌) · 빼기 버튼 없음
    {
      const p = await mk(R2, { company: CS })
      await go(p, '/admin/settings')
      ok((await chipText(p, '대표710')) === '본사710도 관리', `짧은 이름: ${await chipText(p, '대표710')}`)
      ok((await chip(p, '대표710').getAttribute('title')) === '내가 함께 맡은 회사에서도 관리자 · 주식회사 본사710', '길게 누르면 전체 이름')
      ok(!(await p.locator('[data-admin-also]').allInnerTexts()).join(' ').includes('셋째710'), 'R2가 관리자 아닌 셋째710 이름 안 나옴')
      ok((await p.locator('[data-admin-remove]').count()) === 0, '일반 관리자: 빼기 없음')
      await p.context().close()
    }
    // ── 3. 남의710 대표(P · 한 회사): 남겸710이 본사710 관리자여도 칩 없음
    {
      const p = await mk(P, { company: CX })
      await go(p, '/admin/settings')
      ok((await row(p, '남겸710').count()) === 1, '남겸710 줄 있음')
      ok((await p.locator('[data-admin-also]').count()) === 0, '한 회사 대표: 칩 하나도 없음')
      ok(!/본사710|둘째710|셋째710/.test(await p.locator('#admins').innerText()), '남의 회사 이름 안 나옴')
      await p.context().close()
    }
    // ── 4. 가짜 회사 쿠키(내가 관리자 아닌 남의710): 남의710 관리자 목록·칩이 안 보임
    {
      const p = await mk(O, { company: CX })
      await go(p, '/admin/settings')
      const txt = await p.locator('#admins').innerText().catch(() => '')
      ok(!txt.includes('남대710'), '가짜 쿠키: 남의710 관리자 안 보임')
      ok(!(await p.locator('[data-admin-also]').evaluateAll((es) => es.map((e) => e.getAttribute('title') ?? ''))).join(' ').includes('남의710'), '가짜 쿠키: 칩에 남의710 없음')
      await p.context().close()
    }
    // ── 5. 움직임 줄이기: 톡 없음 · 누르면 테두리만 (흔들림 없음)
    {
      await rest('company_members', 'POST', { company_id: CH, user_id: Q, role: 'admin', created_at: at })
      const p = await mk(O, { company: CH, reduce: true })
      await go(p, '/admin/settings')
      const anim = await chip(p, '겸임710').evaluate((e) => getComputedStyle(e).animationName)
      ok(anim === 'none', `움직임 줄이기: 톡 없음 (${anim})`)
      await row(p, '겸임710').locator('[data-admin-remove] button').click()
      await sleep(80)
      const ring = await chip(p, '겸임710').evaluate((e) => getComputedStyle(e).boxShadow)
      const an2 = await chip(p, '겸임710').evaluate((e) => getComputedStyle(e).animationName)
      ok(ring && ring !== 'none' && an2 === 'none', `움직임 줄이기: 테두리만 (${an2})`)
      await p.context().close()
    }
  } catch (e) {
    fail++
    console.log('FAIL exception', String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const co of COS) {
      await rest(`company_members?company_id=eq.${co}`, 'DELETE')
      await rest(`companies?id=eq.${co}`, 'DELETE')
    }
    for (const u of USERS) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  if (errs.length) console.log('pageerrors', errs.slice(0, 3))
  console.log(`batch710: ${pass} ok, ${fail} fail`)
  process.exit(fail || errs.length ? 1 : 0)
})()
