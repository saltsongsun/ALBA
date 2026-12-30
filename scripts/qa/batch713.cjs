// ✏️ 정기 개선 2026-12-31 08:35 새 파일
// 기능(여러 회사 함께 쓰기 · 새 회사 시작) · 관리자 홈 '해피워크 시작하기' ④ '함께 일할 관리자 초대' 아래 '내 다른 회사 관리자 n명 · 문자로 바로 초대해요 ›'
//   대표만 · 최고 관리자(둘러보는 회사)는 없음 · 내 소속 회사만 · 휴대폰 없는 사람·쓰지 않는 계정·가입 신청한 사람·이미 이 회사 관리자는 뺌 · 이름·수만 (번호 안 보임)
//   누르면 회사 설정 '내 다른 회사 관리자 · 문자로 초대' 칸(#sib-invite)에 내려가 테두리 한 번 · 설정 칸과 같은 수
// 디자인 · 새 회사(공고 0개)이고 시작하기가 떠 있으면 '진행·예정 공고' 빈 칸을 한 줄로 ('진행 중인 공고가 없어요' + '+ 새 공고') · 다른 때는 예전 칸 그대로
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'

const uid = (n) => `aaaaaaaa-0000-4000-8000-00000000713${n}`
const O = uid(1) // 본사713 대표 · 둘째713 대표 · 셋째713 관리자(대표 아님)
const U = { ok1: uid(2), nophone: uid(3), off: uid(4), joined: uid(5), asked: uid(6), other: uid(7), ok2: uid(8), sup: uid(9) }
const NAME = { [U.ok1]: '김본사713', [U.nophone]: '이번호713', [U.off]: '박쉼713', [U.joined]: '최합류713', [U.asked]: '정신청713', [U.other]: '한남의713', [U.ok2]: '강둘713', [U.sup]: '최고713' }
// 가짜 번호 (사진·출력에 안 나옴)
const PHONE = { [U.ok1]: '01000007131', [U.nophone]: null, [U.off]: '01000007133', [U.joined]: '01000007134', [U.asked]: '01000007135', [U.other]: '01000007136', [U.ok2]: '01000007137', [U.sup]: null }
const USERS = [O, ...Object.values(U)]
const co = (n) => `99999999-0000-4000-8000-00000000713${n}`
const CH = co(1) // 오래된 회사 · 관리자 여럿 · 끝난 공고 1개
const CS = co(2) // 새 회사 (공고 없음 · 관리자는 나만)
const CN = co(3) // 새 회사인데 나는 대표가 아님
const CX = co(4) // 소속 안 된 회사 — 그 회사 관리자는 안 셈
const COS = [CH, CS, CN, CX]
const JH = 'cccccccc-0000-4000-8000-000000007131'
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  const at = new Date(Date.now() - 864e5 * 5).toISOString()
  const ymd = (d) => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  for (const [id, name, code, created] of [[CH, '주식회사 본사713', 'HQ7131ZQ', at], [CS, '둘째713', 'SB7132ZQ', new Date().toISOString()], [CN, '셋째713', 'TH7133ZQ', new Date().toISOString()], [CX, '남의713', 'OT7134ZQ', at]]) {
    await rest('companies', 'POST', { ...c1, id, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: created })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표713', phone: null, is_super: false, active: true })
  for (const u of Object.values(U)) await rest('users', 'POST', { ...ua, id: u, name: NAME[u], phone: PHONE[u], is_super: u === U.sup, active: u !== U.off })
  for (const [c, r] of [[CH, 'owner'], [CS, 'owner'], [CN, 'admin']]) await rest('company_members', 'POST', { company_id: c, user_id: O, role: r, created_at: at })
  for (const u of [U.ok1, U.nophone, U.off, U.joined, U.asked, U.ok2]) await rest('company_members', 'POST', { company_id: CH, user_id: u, role: 'admin', created_at: at })
  await rest('company_members', 'POST', { company_id: CX, user_id: U.other, role: 'owner', created_at: at })
  await rest('company_join_requests', 'POST', { company_id: CS, user_id: U.asked, created_at: at })
  // 본사713: 끝난 공고 1개 (공고를 올린 적 있음 → 빈 칸은 예전 모양)
  await rest('jobs', 'POST', { ...base, id: JH, company_id: CH, title: '지난713', status: 'done', start_date: ymd(-20), end_date: ymd(-20), created_at: at, applications: [], conditions: [] })

  const b = await chromium.launch()
  const errs = []
  const page = async (company, who = O, { reduce = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const home = async (p) => {
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await p.locator('h2.section-title', { hasText: '진행·예정 공고' }).waitFor()
  }
  const row = (p) => p.locator('[data-start-team]')
  const sibNames = (p) => p.locator('[data-sib-invites] li').evaluateAll((ls) => ls.map((l) => (l.querySelector('b, strong, .font-bold, .font-semibold')?.textContent ?? l.textContent).trim()))
  const OK3 = [NAME[U.ok1], NAME[U.ok2], NAME[U.joined]]

  try {
    // ── ① 새 회사 둘째713 · 대표 → 한 줄 '내 다른 회사 관리자 3명' ──
    let p = await page(CS)
    await home(p)
    const r = row(p)
    ok('새 회사(대표): 시작하기 ④ 아래 한 줄이 하나', (await r.count()) === 1)
    const n = await r.getAttribute('data-start-team')
    ok('수 = 3 (휴대폰 없음·쓰지 않음·가입 신청·소속 안 된 회사 관리자 뺌)', n === '3', String(n))
    const head = sp(await r.locator('b').first().textContent())
    ok("굵은 줄 '내 다른 회사 관리자 3명'", head === '내 다른 회사 관리자 3명', head)
    const names = sp(await r.locator('[data-start-team-names]').textContent())
    const first = names.split(' 외 ')[0]
    ok("이름 줄 '○○ 외 2명 · 문자로 바로 초대해요'", OK3.includes(first) && names === `${first} 외 2명 · 문자로 바로 초대해요`, names)
    const txt = (await r.textContent()) ?? '', html = await r.evaluate((e) => e.outerHTML)
    ok('번호는 안 보임 (숫자 4자리 이상 없음 · 링크에도 없음)', !/\d{4,}/.test(txt) && !html.includes('0100000713'), txt)
    ok('뺀 사람 이름은 없음', ![U.nophone, U.off, U.asked, U.other].some((u) => html.includes(NAME[u])))
    ok("'함께 일할 관리자 초대' 칸 안에 있음", (await p.locator('li[data-step-key="team"] [data-start-team]').count()) === 1)
    ok('누르면 회사 설정 #sib-invite', (await r.getAttribute('href')) === '/admin/settings#sib-invite')
    ok('0.25초 올라옴 (rise)', (await anim(r)).startsWith('rise 0.25s'), await anim(r))
    // 빈 칸 한 줄
    const cpt = p.locator('[data-dash-jobs-empty-compact]')
    ok("새 회사 + 시작하기: '진행·예정 공고' 빈 칸 한 줄", (await cpt.count()) === 1 && sp(await cpt.innerText()).startsWith('진행 중인 공고가 없어요'), sp(await cpt.innerText().catch(() => '')))
    ok('새 공고 버튼 하나 (/admin/jobs/new · 예전 칸 글 반복 없음)', (await p.locator('[data-dash-jobs-empty] a[href="/admin/jobs/new"]').count()) === 1 && sp(await cpt.locator('a').innerText()) === '+ 새 공고' && !(await p.content()).includes('시간·시급·장소만 넣으면 바로 모집을 시작해요'))
    ok('빈 칸 0.2초 페이드 (pt-fade)', (await anim(cpt)).startsWith('pt-fade 0.2s'), await anim(cpt))
    const ch = await cpt.evaluate((e) => Math.round(e.getBoundingClientRect().height))
    ok('빈 칸 낮음 (80px 이하)', ch <= 80, String(ch))
    ok('360px 옆으로 안 밀림', await noSide(p))
    if (SHOTS) {
      await p.addStyleTag({ content: '.fixed, .sticky, nav { visibility: hidden !important }' })
      const card = p.locator('li[data-step-key="team"]')
      await card.scrollIntoViewIfNeeded()
      await p.waitForTimeout(400)
      await p.locator('ol:has(li[data-step-key="team"])').screenshot({ path: `${SHOTS}/713-start.png` }).catch(() => {})
      await cpt.scrollIntoViewIfNeeded()
      await p.locator('section:has([data-dash-jobs-empty-compact])').screenshot({ path: `${SHOTS}/713-empty.png` }).catch(() => {})
      await p.reload({ waitUntil: 'networkidle' })
    }
    // 누르기 → 회사 설정 칸
    await row(p).click()
    await p.waitForURL(/\/admin\/settings#sib-invite$/)
    const box = p.locator('#sib-invite')
    await box.waitFor()
    await p.waitForTimeout(250)
    // 앱 안 이동은 :target이 안 바뀜 → HashFocus 표시(data-hash-focus)로 같은 테두리 0.3초 (주소로 바로 열면 :target)
    const land = await box.evaluate((e) => ({ hf: e.hasAttribute('data-hash-focus'), tl: e.hasAttribute('data-target-land'), a: `${getComputedStyle(e).animationName} ${getComputedStyle(e).animationDuration} ${getComputedStyle(e).animationDelay}` }))
    ok('설정 칸 도착: 테두리 한 번 (flash-ring 0.3초 · 0.3초 뒤)', land.hf && land.tl && land.a === 'flash-ring 0.3s 0.3s', JSON.stringify(land))
    await p.waitForTimeout(500)
    const top = await box.evaluate((e) => Math.round(e.getBoundingClientRect().top))
    ok('그 칸이 화면 안에 보임', top >= 0 && top < 600, String(top))
    ok('설정 칸 수 = 홈 수 (3)', (await box.getAttribute('data-sib-invites')) === '3')
    const sn = await sibNames(p)
    const boxTxt = (await box.innerText()) ?? ''
    ok('설정 칸 이름 = 같은 3명 · 첫 사람도 같음', OK3.every((x) => boxTxt.includes(x)) && ![U.nophone, U.off, U.asked, U.other].some((u) => boxTxt.includes(NAME[u])) && boxTxt.indexOf(first) === Math.min(...OK3.map((x) => boxTxt.indexOf(x))), JSON.stringify(sn))
    ok('설정 칸 글에 번호 없음', !boxTxt.replace(/\D/g, '').includes('0100000713'))
    ok('360px 옆으로 안 밀림 (설정)', await noSide(p))
    if (SHOTS) {
      await p.addStyleTag({ content: '.fixed, .sticky, nav { visibility: hidden !important }' })
      await box.screenshot({ path: `${SHOTS}/713-settings.png` }).catch(() => {})
    }
    await p.context().close()

    // ── ② 움직임 줄이기 · 320px ──
    p = await page(CS, O, { reduce: true })
    await home(p)
    ok('움직임 줄이기: 한 줄·빈 칸 움직임 없음', (await anim(row(p))).startsWith('none') && (await anim(p.locator('[data-dash-jobs-empty-compact]'))).startsWith('none'), `${await anim(row(p))} / ${await anim(p.locator('[data-dash-jobs-empty-compact]'))}`)
    await p.goto(`${D}/admin/settings#sib-invite`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(300)
    ok('움직임 줄이기: 설정 칸 테두리 없음', (await anim(p.locator('#sib-invite'))).startsWith('none'), await anim(p.locator('#sib-invite')))
    await p.context().close()
    p = await page(CS, O, { width: 320 })
    await home(p)
    ok('320px 옆으로 안 밀림 · 한 줄 그대로', (await noSide(p)) && (await row(p).count()) === 1)
    const nb = await row(p).evaluate((e) => { const r = e.getBoundingClientRect(); return r.right <= innerWidth && r.left >= 0 })
    ok('320px 한 줄이 화면 안', nb)
    await p.context().close()
    // 주소로 바로 열기 (#sib-invite) → :target 테두리 · 화면 안
    p = await page(CS)
    await p.goto(`${D}/admin/settings#sib-invite`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(300)
    const dl = await p.locator('#sib-invite').evaluate((e) => ({ t: e.matches(':target'), a: getComputedStyle(e).animationName, top: Math.round(e.getBoundingClientRect().top) }))
    ok('주소로 바로 열어도 그 칸 · 테두리 (flash-ring)', dl.t && dl.a === 'flash-ring' && dl.top >= 0 && dl.top < 600, JSON.stringify(dl))
    await p.context().close()

    // ── ③ 대표가 아닌 새 회사 · 최고 관리자가 둘러본 새 회사 → 없음 ──
    p = await page(CN)
    await home(p)
    ok('대표 아님(셋째713): 한 줄 없음', (await row(p).count()) === 0)
    await p.context().close()
    p = await page(CS, U.sup)
    await home(p)
    ok('최고 관리자가 둘러본 둘째713: 한 줄 없음', (await row(p).count()) === 0)
    ok('최고 관리자 화면에도 그 이름 없음', !(await p.content()).includes(NAME[U.ok1]))
    await p.context().close()

    // ── ④ 공고를 올린 적 있는 회사(본사713) → 예전 빈 칸 그대로 · 한 줄 없음(관리자 여럿) ──
    p = await page(CH)
    await home(p)
    const old = p.locator('[data-dash-jobs-empty]')
    ok('본사713: 예전 빈 칸 (📋 · 안내 글 · + 새 공고 등록)', (await old.count()) === 1 && (await p.locator('[data-dash-jobs-empty-compact]').count()) === 0 && sp(await old.innerText()).includes('시간·시급·장소만 넣으면 바로 모집을 시작해요') && (await old.locator('a[href="/admin/jobs/new"]').count()) === 1, sp(await old.innerText().catch(() => '')))
    ok('본사713: 한 줄 없음', (await row(p).count()) === 0)
    await p.context().close()

    // ── ⑤ 누가 둘째713에 들어오면 (관리자 2명) → ④ 끝 · 한 줄 없음 · 설정 칸은 그 사람 빼고 2명 ──
    await rest('company_members', 'POST', { company_id: CS, user_id: U.joined, role: 'admin', created_at: new Date().toISOString() })
    p = await page(CS)
    await home(p)
    ok('관리자 2명이 되면 한 줄 없음', (await row(p).count()) === 0)
    ok('빈 칸은 여전히 한 줄 (아직 공고 없음 · 시작하기 떠 있음)', (await p.locator('[data-dash-jobs-empty-compact]').count()) === 1)
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    ok('설정 칸: 들어온 사람 빼고 2명', (await p.locator('#sib-invite').getAttribute('data-sib-invites')) === '2' && !((await p.locator('#sib-invite').innerText()) ?? '').includes(NAME[U.joined]))
    await p.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    await rest(`jobs?id=eq.${JH}`, 'DELETE')
    await rest(`company_join_requests?company_id=eq.${CS}`, 'DELETE')
    for (const c of COS) await rest(`company_members?company_id=eq.${c}`, 'DELETE')
    for (const u of USERS) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of COS) await rest(`companies?id=eq.${c}`, 'DELETE')
    const left = [
      ...((await rest(`jobs?id=eq.${JH}`)) ?? []),
      ...((await rest(`company_members?company_id=in.(${COS.join(',')})`)) ?? []),
      ...((await rest(`company_join_requests?company_id=eq.${CS}`)) ?? []),
      ...((await rest(`users?id=in.(${USERS.join(',')})`)) ?? []),
      ...((await rest(`companies?id=in.(${COS.join(',')})`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})()
