// 묶음 639 (정기 개선 2026-12-25 10:35 UTC · 12/25 19:35 KST)
// 기능 · 회사 설정 '관리자' 칸 '내 다른 회사 관리자 · 문자로 초대': 여러 회사를 맡은 대표가 이 회사엔 아직 없는 내 다른 회사 관리자에게
//   초대 코드 글 + 합류 주소를 문자로 (sms: 링크 · 아이폰은 /open?addresses=) · 누르면 '✓ 문자 열었어요' 0.2초 톡 · 오늘 다시 열면 '다시 보내기'
//   이 회사 관리자 · 가입 신청자 · 나 · 쉬는 계정 · 번호 없는 사람은 빠짐 · 5명까지 + '외 n명'
// 자료 분리(점검 50): 대표가 아닌 관리자 · 최고 관리자(둘러보는 회사) · 회사 하나만 맡은 대표에겐 없음 · 내가 소속 안 된 회사 관리자는 안 보임
// 디자인: 홈 '지금 지원할 수 있는 공고가 없어요' 줄 앞 달력 동그라미 + 0.25초 올라옴 (글은 그대로)
// 움직임: 줄 0.25초 올라옴 · 톡 0.2초 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림 · 버튼 한 줄
// node scripts/qa/batch639.cjs <default 앱> <default 가짜> <shots>
// (도움 줄 4개는 다른 묶음과 같음)
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6390000 + n).toString(16).padStart(12, '0')}`
// C2: 둘째(M 대표) · C3: 셋째(M 대표 · 새 회사) · C4: 넷째(M 소속 아님 · Q 대표)
// M: C2·C3 대표 · X1: C2 관리자(C3엔 없음 → 초대 대상) · X2: C2·C3 관리자(이미 있음 → 빠짐) · X3: C2 관리자 + C3 가입 신청(빠짐)
// X5: C2 관리자 · 쉬는 계정(빠짐) · X6~X10: C2 관리자(초대 대상 · 5명 넘김 확인) · Z1: C3 관리자만(C2 화면에서 초대 대상) · Y1: C4 관리자(안 보임)
const [C2, C3, C4] = [1, 2, 3].map((n) => id('99999999', n))
const [M, X1, X2, X3, X5, Z1, Y1, Q] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('aaaaaaaa', n))
const XS = [9, 10, 11, 12, 13].map((n) => id('aaaaaaaa', n))
const NAMES = { [M]: '두회사대표639', [X1]: '초대할사람639', [X2]: '이미있음639', [X3]: '신청함639', [X5]: '쉬는계정639', [Z1]: '셋째만639', [Y1]: '남의회사639', [Q]: '넷째대표639' }
XS.forEach((u, i) => (NAMES[u] = `더있음${i + 1}번639`))
const CODE3 = 'ZZZZ6392', CODE2 = 'ZZZZ6391'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kstNow = () => new Date(Date.now() + 9 * 3600e3)
const today = kstNow().toISOString().slice(0, 10)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()

;(async () => {
  const t0 = Date.now()
  const at = (n) => new Date(t0 - 86400e3 * 10 + n * 1000).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [jOrig] = await rest(`jobs?id=eq.${J}`)
  // 회사 3곳 (둘째가 셋째보다 먼저 만든 회사)
  for (const [i, [co, name, code]] of [[C2, '주식회사 둘째639', CODE2], [C3, '셋째639', CODE3], [C4, '넷째639', 'ZZZZ6393']].entries()) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at(i) })
  }
  let pn = 10
  for (const uid of [M, X1, X2, X3, X5, Z1, Y1, Q, ...XS]) {
    await rest('users', 'POST', { ...ua, id: uid, name: NAMES[uid], phone: `0106391${String(pn++).padStart(3, '0')}`, is_super: false, active: uid !== X5 })
  }
  const mem = [[C2, M, 'owner'], [C3, M, 'owner'], [C2, X1, 'admin'], [C2, X2, 'admin'], [C3, X2, 'admin'], [C2, X3, 'admin'], [C2, X5, 'admin'], [C3, Z1, 'admin'], [C4, Y1, 'admin'], [C4, Q, 'owner'], ...XS.map((u) => [C2, u, 'admin'])]
  for (const [i, [co, uid, role]] of mem.entries()) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at(10 + i) })
  await rest('company_join_requests', 'POST', { company_id: C3, user_id: X3, created_at: at(50) })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, wide = false } = {}) => {
    const ctx = await b.newContext(wide ? { viewport: { width: 1280, height: 900 }, locale: 'ko-KR' } : { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    // sms: 링크를 실제로 열지 않게 (누름 처리·저장은 그대로 일어남)
    await ctx.addInitScript(() => { addEventListener('click', (e) => { const a = e.target && e.target.closest && e.target.closest('a[href^="sms:"]'); if (a) e.preventDefault() }, true) })
    const cks = uid ? [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }] : []
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    if (cks.length) await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = (p, name, sel) => (SHOTS ? (sel ? p.locator(sel).first().screenshot({ path: `${SHOTS}/${name}.png` }) : p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false })).catch(() => {}) : null)
  const settings = async (p) => { await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' }); await p.locator('#admins').waitFor({ timeout: 15000 }).catch(() => {}) }
  const box = (p) => p.locator('#admins [data-sib-invites]')
  // 링크 글(body)만 꺼냄 (번호는 보지 않음)
  const bodyOf = (href) => { const m = (href ?? '').match(/body=(.*)$/); return m ? decodeURIComponent(m[1]) : '' }
  const toOf = (href) => ((href ?? '').match(/^sms:(?:\/open\?addresses=)?(\d+)/) ?? [])[1] ?? ''

  try {
    // ── 1. 두 회사 대표 M · 지금 셋째(새 회사) ──
    const m3 = await mk(M, { company: C3 })
    await settings(m3)
    ok("셋째 설정: '내 다른 회사 관리자' 칸 있음", (await box(m3).count()) === 1)
    const total = Number(await box(m3).getAttribute('data-sib-invites').catch(() => 0))
    ok('초대 대상 6명 (X1 + 더있음 5명) · 이미 있는 사람·가입 신청자·쉬는 계정·나 빠짐', total === 6, String(total))
    const rows = box(m3).locator('[data-sib-invite]')
    ok('줄은 5명까지', (await rows.count()) === 5, String(await rows.count()))
    ok("'외 1명은 위 ‘공유’로 알려 주세요'", one(await box(m3).locator('[data-sib-invite-more]').innerText().catch(() => '')) === '외 1명은 위 ‘공유’로 알려 주세요')
    const txt = one(await box(m3).innerText())
    ok('첫 줄: 초대할사람639 · 둘째639 · 관리자', one(await rows.first().innerText()).startsWith('초대할사람639') && one(await rows.first().innerText()).includes('둘째639 · 관리자'), one(await rows.first().innerText()).slice(0, 60))
    ok('이미 관리자(X2)·가입 신청자(X3)·쉬는 계정(X5)·남의 회사(Y1)·나(M)는 안 보임', ![X2, X3, X5, Y1, Q, M].some((u) => txt.includes(NAMES[u])), txt.slice(0, 120))
    ok('셋째 화면 어디에도 넷째 회사 관리자 이름 없음', !(await m3.content()).includes(NAMES[Y1]))
    // 문자 링크: 받는 사람 = 그 사람 번호 · 글 = 초대 코드 + 합류 주소 (화면이 뜬 뒤 전체 주소)
    const link = rows.first().locator('a[data-sib-invite-sms]')
    await m3.waitForFunction(() => (document.querySelector('[data-sib-invite] a[data-sib-invite-sms]')?.getAttribute('href') ?? '').includes('http'), null, { timeout: 8000 }).catch(() => {})
    const href = await link.getAttribute('href')
    const body = bodyOf(href)
    const x1 = (await rest(`users?id=eq.${X1}`))[0]
    ok('받는 사람 = 초대할사람639 번호', toOf(href) === String(x1?.phone ?? '').replace(/\D/g, '') && toOf(href).length >= 10)
    ok("글: '해피워크에서 셋째639 관리자로 가입해 주세요.' + 회사 코드", body.startsWith('해피워크에서 셋째639 관리자로 가입해 주세요.\n회사 코드: ') && body.replace(/\W/g, '').includes(CODE3), body.split('\n').slice(0, 2).join(' / '))
    ok('글 끝: 코드가 채워진 합류 주소 (전체 주소)', body.trim().endsWith(`${D}/start?tab=join&code=${CODE3}`), body.split('\n').pop())
    ok("버튼 '문자로 초대'", one(await link.innerText()) === '문자로 초대' && (await link.getAttribute('data-sib-invite-sms')) === 'idle')
    // 모양: 줄 0.25초 올라옴 · 360px 버튼 한 줄 · 이름 줄 안 밀림
    const anim = await rows.first().evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
    ok('줄 0.25초 올라옴', anim[0] === 'rise' && anim[1] === '0.25s', anim.join(' '))
    const delay2 = await rows.nth(1).evaluate((e) => getComputedStyle(e).animationDelay)
    ok('둘째 줄은 조금 늦게 (차례로)', delay2 === '0.05s', delay2)
    const geo = await box(m3).evaluate((bx) => {
      const r = bx.getBoundingClientRect()
      const as = [...bx.querySelectorAll('a[data-sib-invite-sms]')].map((a) => a.getBoundingClientRect())
      const lines = [...bx.querySelectorAll('[data-sib-invite]')].map((li) => li.getBoundingClientRect())
      return { inBox: as.every((a) => a.left >= r.left - 0.5 && a.right <= r.right + 0.5), btnOne: as.every((a) => a.height <= 40), rowsIn: lines.every((l) => l.right <= r.right + 0.5), h: as.map((a) => Math.round(a.height)) }
    })
    ok('360px: 버튼이 칸 안 · 한 줄', geo.inBox && geo.btnOne && geo.rowsIn, JSON.stringify(geo))
    ok('360px: 옆으로 안 밀림 (회사 설정)', await noSide(m3))
    await box(m3).scrollIntoViewIfNeeded()
    await m3.waitForTimeout(500)
    await shot(m3, '639-1-invite', '#admins [data-sib-invites]')
    // 누르면 '✓ 문자 열었어요' 0.2초 톡
    await link.click()
    await m3.waitForTimeout(120)
    ok("누르면 '✓ 문자 열었어요'", one(await link.innerText()) === '✓ 문자 열었어요' && (await link.getAttribute('data-sib-invite-sms')) === 'now', one(await link.innerText()))
    const pop = await link.locator('[data-sib-invite-opened]').evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => ['?', '?'])
    ok('톡 0.2초', pop[0] === 'pop' && pop[1] === '0.2s', pop.join(' '))
    ok('다른 줄은 그대로', one(await rows.nth(1).locator('a[data-sib-invite-sms]').innerText()) === '문자로 초대')
    await m3.waitForTimeout(300)
    await shot(m3, '639-2-opened', '#admins [data-sib-invites]')
    // 이 휴대폰에 기억: 회사·사람 id와 시각만 (번호·이름 없음)
    const stored = await m3.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('sib-invite:')).map((k) => k + '=' + localStorage.getItem(k)))
    ok('저장: sib-invite:회사:사람 = 시각 (번호·이름 없음)', stored.length === 1 && stored[0].startsWith(`sib-invite:${C3}:${X1}=`) && /=\d{13}$/.test(stored[0]), stored.join(','))
    // 다시 열면 '다시 보내기' (회색)
    await settings(m3)
    const again = box(m3).locator(`[data-sib-invite="${X1}"] a[data-sib-invite-sms]`)
    await m3.waitForFunction((u) => document.querySelector(`[data-sib-invite="${u}"] a[data-sib-invite-sms]`)?.getAttribute('data-sib-invite-sms') === 'today', X1, { timeout: 6000 }).catch(() => {})
    ok("다시 열면 '다시 보내기'", one(await again.innerText()) === '다시 보내기' && (await again.getAttribute('data-sib-invite-sms')) === 'today', one(await again.innerText()))

    // ── 2. 같은 M · 지금 둘째: 셋째에만 있는 Z1이 대상 (X2는 둘째에도 있으니 빠짐) ──
    const m2 = await mk(M, { company: C2 })
    await settings(m2)
    const t2 = one(await box(m2).innerText().catch(() => ''))
    ok('둘째 설정: 셋째만639 한 명 · 셋째639 · 관리자', (await box(m2).locator('[data-sib-invite]').count()) === 1 && t2.includes('셋째만639') && t2.includes('셋째639 · 관리자'), t2.slice(0, 100))
    ok('둘째 설정: 외 n명 줄 없음', (await box(m2).locator('[data-sib-invite-more]').count()) === 0)
    const href2 = await box(m2).locator('a[data-sib-invite-sms]').first().getAttribute('href')
    ok('둘째에서 보낸 글은 둘째 코드', bodyOf(href2).includes('둘째639 관리자로') && bodyOf(href2).replace(/\W/g, '').includes(CODE2))
    ok('둘째: 셋째에서 누른 기억은 섞이지 않음 (회사별)', (await box(m2).locator('a[data-sib-invite-sms]').first().getAttribute('data-sib-invite-sms')) === 'idle')

    // ── 3. 자료 분리 (점검 50) ──
    const x2 = await mk(X2, { company: C3 })
    await settings(x2)
    ok('두 회사 관리자지만 대표 아님(X2): 칸 없음', (await x2.locator('#admins').count()) === 1 && (await box(x2).count()) === 0)
    const sup = await mk(A, { company: C3 })
    await settings(sup)
    ok('최고 관리자(셋째 둘러보기): 칸 없음', (await sup.locator('#admins').count()) === 1 && (await box(sup).count()) === 0)
    const q = await mk(Q, { company: C4 })
    await settings(q)
    ok('회사 하나만 맡은 대표(Q · 넷째): 칸 없음 · 다른 회사 이름 없음', (await box(q).count()) === 0 && !(await q.content()).includes('셋째639'))
    const q3 = await mk(Q, { company: C3 })
    await settings(q3)
    ok('Q + 남의 회사(셋째) 쿠키: 칸 없음 · 셋째 관리자 이름 안 보임', (await box(q3).count()) === 0 && !(await q3.content()).includes(NAMES[X1]))

    // ── 4. 움직임 줄이기 ──
    const mr = await mk(M, { company: C3, reduce: true })
    await settings(mr)
    const rowR = box(mr).locator('[data-sib-invite]').nth(1)
    ok('움직임 줄이기: 줄 올라옴 없음', (await rowR.evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')) === 'none')
    const linkR = rowR.locator('a[data-sib-invite-sms]')
    await linkR.click()
    await mr.waitForTimeout(100)
    ok('움직임 줄이기: 톡 없음 (글은 바뀜)', one(await linkR.innerText()) === '✓ 문자 열었어요' && (await linkR.locator('[data-sib-invite-opened]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')) === 'none')

    // ── 5. 넓은 화면 ──
    const mw = await mk(M, { company: C3, wide: true })
    await settings(mw)
    ok('넓은 화면: 같은 칸 · 5줄', (await box(mw).locator('[data-sib-invite]').count()) === 5)

    // ── 6. 디자인: 홈 '지금 지원할 수 있는 공고가 없어요' 줄 (오늘 공고가 모두 끝났을 때) ──
    const hm = kstNow().getUTCHours() * 60 + kstNow().getUTCMinutes()
    if (hm < 3) console.log('SKIP  00:03 전이라 홈 빈 줄 확인 생략')
    else {
      await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: '00:01:00', status: 'open' })
      const g = await mk(null)
      await g.goto(`${D}/`, { waitUntil: 'networkidle' })
      const nl = g.locator('[data-no-live]')
      ok("홈: 글은 그대로 '지금 지원할 수 있는 공고가 없어요'", one(await nl.innerText().catch(() => '')) === '지금 지원할 수 있는 공고가 없어요', one(await nl.innerText().catch(() => '')))
      ok('홈: 앞에 달력 동그라미 (읽어 주지 않음)', (await nl.locator('[data-no-live-icon][aria-hidden] svg').count()) === 1)
      const na = await nl.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
      ok('홈: 줄 0.25초 올라옴', na[0] === 'rise' && na[1] === '0.25s', na.join(' '))
      const ng = await nl.evaluate((e) => { const r = e.getBoundingClientRect(); const i = e.querySelector('[data-no-live-icon]').getBoundingClientRect(); return { one: r.height <= 56, mid: Math.abs(i.top + i.height / 2 - (r.top + r.height / 2)) <= 2, h: Math.round(r.height) } })
      ok('홈: 한 줄 · 아이콘 가운데 맞춤', ng.one && ng.mid, JSON.stringify(ng))
      ok('360px: 옆으로 안 밀림 (홈)', await noSide(g))
      await nl.scrollIntoViewIfNeeded()
      await g.waitForTimeout(400)
      await shot(g, '639-3-home-nolive', '[data-no-live]')
      const gr = await mk(null, { reduce: true })
      await gr.goto(`${D}/`, { waitUntil: 'networkidle' })
      ok('움직임 줄이기: 홈 줄 올라옴 없음', (await gr.locator('[data-no-live]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')) === 'none')
    }

    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
    await b.close()
  } catch (e) {
    fails++
    console.log('FAIL  예외', e && e.message)
    await b.close().catch(() => {})
  } finally {
    // ── 정리 ──
    if (jOrig) {
      const { applications: _a, attendance: _t, company: _c, ...keep } = jOrig
      await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: keep.start_date, end_date: keep.end_date, start_time: keep.start_time, end_time: keep.end_time, status: keep.status }).catch(() => {})
    }
    await rest(`company_join_requests?user_id=eq.${X3}`, 'DELETE').catch(() => {})
    for (const u of [M, X1, X2, X3, X5, Z1, Y1, Q, ...XS]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [M, X1, X2, X3, X5, Z1, Y1, Q, ...XS]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const co of [C2, C3, C4]) await rest(`audit_logs?company_id=eq.${co}`, 'DELETE').catch(() => {})
    for (const co of [C2, C3, C4]) await rest(`companies?id=eq.${co}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
