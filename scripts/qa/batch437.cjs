// 묶음 437 (정기 개선 2026-11-29 14:36 KST)
// 기능 · 관리자 명부(근무자 → 관리자 명부)에서 대표 관리자가 바로:
//   · 혼자 관리 중이면 '혼자 관리하고 있어요 · 초대 코드 XXXX-XXXX' + '직원 초대하기'(회사 설정과 같은 초대 글·링크)
//   · 관리자 가입 신청이 기다리면 '관리자 가입 신청 n명이 기다려요 · 승인하기 ›' → 회사 설정 관리자 칸
//   · 관리자가 둘이 되면 초대 줄은 사라짐 · 일반 관리자에게는 둘 다 없음 · 다른 회사 가입 신청은 안 셈
//   · 아래 '관리자 초대·빼기는 회사 설정에서 →' 링크는 그대로
// 디자인 · 초대 카드 떠오름 0.25초 · 신청 줄 톡 (움직임 줄이기면 없음) · 360px 옆으로 안 밀림
// node scripts/qa/batch437.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099', C = '99999999-0000-4000-8000-000000043701'
const U = 'aaaaaaaa-0000-4000-8000-000000043701', M = 'aaaaaaaa-0000-4000-8000-000000043702', R = 'aaaaaaaa-0000-4000-8000-000000043703'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const fmt = (c) => `${c.slice(0, 4)}-${c.slice(4)}`

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const at = new Date(Date.now() - 3600e3).toISOString()
  // 막 가입한 회사 + 대표 U (혼자) · 나중에 합류할 관리자 M · 가입 신청자 R
  await rest('companies', 'POST', { ...c1, id: C, company_name: '새봄이벤트', join_code: null, seal_image: null, verified: false, active: true, created_at: at })
  await rest('users', 'POST', { ...ua, id: U, name: '김새봄', phone: '01043700001', is_super: false })
  await rest('users', 'POST', { ...ua, id: M, name: '이도움', phone: '01043700002', is_super: false })
  await rest('users', 'POST', { ...ua, id: R, name: '박신청', phone: '01043700003', is_super: false })
  await rest('company_members', 'POST', { company_id: C, user_id: U, role: 'owner', created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: D })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const go = async (p, path = '/admin/workers?view=admins') => { await p.goto(`${D}${path}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(300) }
  const u = await mk(U)
  const invite = () => u.locator('[data-admin-roster-invite]')
  const reqs = () => u.locator('[data-admin-roster-requests]')

  // ── 1. 혼자인 대표 관리자: 초대 카드 ──
  await go(u)
  const [co] = await rest(`companies?id=eq.${C}`)
  const code = co?.join_code ?? ''
  ok('준비: 회사 초대 코드가 생김', /^[A-Z0-9]{8}$/.test(code), code)
  const t1 = one(await invite().innerText().catch(() => ''))
  ok(`'혼자 관리하고 있어요 · 초대 코드 ${fmt(code)}' + '직원 초대하기'`, t1 === `혼자 관리하고 있어요 초대 코드 ${fmt(code)} 직원 초대하기`, t1)
  ok('가입 신청이 없으면 신청 줄 없음', (await reqs().count()) === 0)
  ok("기존 '관리자 초대·빼기는 회사 설정에서 →' 링크 그대로", (await u.getByRole('link', { name: '관리자 초대·빼기는 회사 설정에서 →' }).getAttribute('href')) === '/admin/settings#admins')
  const anim = await invite().evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
  ok('초대 카드 떠오름 0.25초 (rise)', anim[0] === 'rise' && anim[1] === '0.25s', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림', await noSide(u))
  await invite().getByRole('button', { name: '직원 초대하기' }).click()
  await u.waitForTimeout(200)
  const clip = await u.evaluate(() => navigator.clipboard.readText()).catch(() => '')
  ok('누르면 회사 설정과 같은 초대 글·링크가 복사됨', clip.includes(`새봄이벤트 관리자로 가입해 주세요.\n회사 코드: ${fmt(code)}`) && clip.includes(`/start?tab=join&code=${code}`), clip.slice(0, 140))
  ok("누르면 '링크 복사됨 ✓'", one(await invite().innerText()).includes('링크 복사됨 ✓'))
  if (SHOTS) await u.screenshot({ path: `${SHOTS}/437-roster-invite.png` })
  await go(u, '/admin/settings')
  ok('회사 설정의 초대 코드와 같음', one(await u.locator('[data-join-code]').innerText().catch(() => '')) === fmt(code))

  // ── 2. 가입 신청이 기다리면 (다른 회사 신청은 안 셈) ──
  await rest('company_join_requests', 'POST', { company_id: C, user_id: R, created_at: new Date().toISOString() })
  await rest('company_join_requests', 'POST', { company_id: C1, user_id: M, created_at: new Date().toISOString() })
  await go(u)
  const t2 = one(await reqs().innerText().catch(() => ''))
  ok("'관리자 가입 신청 1명이 기다려요 · 승인하기 ›' (다른 회사 신청은 안 셈)", (await reqs().getAttribute('data-admin-roster-requests').catch(() => '')) === '1' && t2 === '관리자 가입 신청 1명이 기다려요 승인하기 ›', t2)
  ok('누르면 회사 설정 관리자 칸으로', (await reqs().getAttribute('href')) === '/admin/settings#admins')
  const anim2 = await reqs().evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  ok('신청 줄 톡 (pop)', anim2 === 'pop', anim2)
  ok('360px 옆으로 안 밀림 (신청 줄)', await noSide(u))
  if (SHOTS) await u.screenshot({ path: `${SHOTS}/437-roster-requests.png` })

  // ── 3. 관리자가 둘이 되면 · 일반 관리자 ──
  await rest('company_members', 'POST', { company_id: C, user_id: M, role: 'admin', created_at: new Date().toISOString() })
  await go(u)
  ok('관리자가 둘이면 초대 카드 없음 (신청 줄은 그대로)', (await invite().count()) === 0 && (await reqs().count()) === 1)
  const m = await mk(M)
  await m.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await go(m)
  ok('일반 관리자: 초대 카드·신청 줄 없음 (대표 관리자만)', (await m.locator('[data-admin-roster-invite]').count()) === 0 && (await m.locator('[data-admin-roster-requests]').count()) === 0 && (await m.locator('[data-admin-row]').count()) === 2)

  // ── 4. 움직임 줄이기 ──
  await rest(`company_members?company_id=eq.${C}&user_id=eq.${M}`, 'DELETE')
  const rm = await mk(U, { reducedMotion: 'reduce' })
  await go(rm)
  const a3 = await rm.locator('[data-admin-roster-invite]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  const a4 = await rm.locator('[data-admin-roster-requests]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 애니메이션 없음', a3 === 'none' && a4 === 'none', `${a3} ${a4}`)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch437: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
