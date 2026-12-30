// ✏️ 정기 개선 2026-12-30 19:35 새 파일
// 기능(여러 회사 함께 쓰기) · 문의함 위 '다른 회사 새 문의' 칩 — 가장 오래된 새 문의가 1시간 넘게 기다렸으면 '3시간째'/'2일째' (주황) + 그런 회사를 앞으로
//   그 회사 company_id 글의 시각만 읽음(내용 안 읽음) · 소속 안 된 회사는 예전처럼 안 나옴 · 회사 바꾸기는 서버가 다시 확인
// 디자인 · 회사 첫 글자 표시(::before라 화면 글에 안 섞임) + 짧은 이름(주식회사는 1px) · 수 0.25초 톡 · 움직임 줄이기면 없음 · 한 줄 · 360px 옆으로 안 밀림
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

const O = 'aaaaaaaa-0000-4000-8000-000000007001' // 본사700 대표 + 새문의700·셋째700·넷째700 관리자
const CH = '99999999-0000-4000-8000-000000007001' // 지금 보는 회사
const CN = '99999999-0000-4000-8000-000000007002' // 새 문의 10분 전 — 기다림 표시 없음
const CS = '99999999-0000-4000-8000-000000007003' // '주식회사 셋째700' — 새 문의 2건(3시간 전 · 30분 전)
const CD = '99999999-0000-4000-8000-000000007004' // 넷째700 — 새 문의 2일 전 (한 사람)
const CX = '99999999-0000-4000-8000-000000007005' // 소속 안 된 회사 — 새 문의가 있어도 안 보임
const U = (n) => `bbbbbbbb-0000-4000-8000-00000000700${n}`
const USERS = [O, U(1), U(2), U(3), U(4)]
const WORKERS = [U(1), U(2), U(3), U(4)]
const COS = [CH, CN, CS, CD, CX]
const BODIES = ['새문의700비밀글', '셋째700오래된비밀글', '셋째700새비밀글', '넷째700비밀글', '남의700비밀글']

;(async () => {
  const now = Date.now()
  const iso = (t) => new Date(t).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const cos = [
    [CH, '주식회사 본사700', 'HQ7001ZY', 5],
    [CN, '새문의700', 'NW7002ZY', 4],
    [CS, '주식회사 셋째700', 'SB7003ZY', 3],
    [CD, '넷째700', 'FT7004ZY', 2],
    [CX, '남의700', 'OT7005ZY', 1],
  ]
  for (const [co, name, code, d] of cos) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, contact_phone: null, join_code: code, created_at: iso(now - 864e5 * d) })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표700', phone: null, is_super: false })
  for (const [co, role] of [[CH, 'owner'], [CN, 'admin'], [CS, 'admin'], [CD, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: O, role, created_at: iso(now - 864e5 * 6) })
  for (const n of [1, 2, 3, 4]) await rest('users', 'POST', { id: U(n), name: `문의자70${n}`, phone: null, birth_date: '1995-05-05', photo_at: null, careers: [], role: 'worker', active: true })
  let mid = 700000
  const msg = (company_id, uid, body, ago, readAt = null) =>
    rest('messages', 'POST', { id: mid++, company_id, thread_user_id: uid, sender_id: uid, from_admin: false, body, job_id: null, read_at: readAt, created_at: iso(now - ago), user: { id: uid, name: `문의자70${uid.slice(-1)}`, phone: null, photo_at: null, member_type: 'worker' } })
  await msg(CH, U(1), '본사700읽은글', 3600e3, iso(now - 1800e3)) // 지금 회사 문의함에 대화 하나 (읽음)
  await msg(CN, U(1), BODIES[0], 10 * 60e3)
  await msg(CS, U(2), BODIES[1], 185 * 60e3)
  await msg(CS, U(3), BODIES[2], 30 * 60e3)
  await msg(CD, U(4), BODIES[3], 2 * 864e5 + 3600e3)
  await msg(CX, U(1), BODIES[4], 5 * 3600e3)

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
  const strip = (p) => p.locator('[data-inbox-others]')
  const chip = (p, co) => p.locator(`[data-inbox-other="${co}"]`)
  const company = (p) => p.locator('header select[name=company]').inputValue().catch(() => '')
  const openChat = async (p) => {
    await p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' }).catch(() => {})
    await strip(p).waitFor({ timeout: 15000 }).catch(() => {})
    await sleep(400)
  }
  const waitOf = async (p, co) => {
    const l = chip(p, co).locator('[data-inbox-other-wait]')
    const n = await l.count()
    // 글자는 ::after(data-wait-text) — 칩의 원래 글은 그대로
    return { n, t: n ? await l.evaluate((e) => (getComputedStyle(e, '::after').content === `"${e.dataset.waitText}"` && e.textContent === '' ? e.dataset.waitText : `?${e.textContent}|${getComputedStyle(e, '::after').content}`)) : '', v: n ? Number(await l.getAttribute('data-inbox-other-wait')) : 0 }
  }

  try {
    // ── 1. 네 회사 관리자 · 본사 문의함
    const p = await mk(O, { company: CH })
    await openChat(p)
    const order = await p.locator('[data-inbox-other]').evaluateAll((els) => els.map((e) => e.getAttribute('data-inbox-other')))
    ok('칩 순서: 오래 기다린 회사 먼저 (넷째 2일째 → 셋째 3시간째 → 새문의)', JSON.stringify(order) === JSON.stringify([CD, CS, CN]), order.map((x) => x.slice(-4)).join(','))
    ok('소속 안 된 회사(남의700)는 예전처럼 안 나옴', (await chip(p, CX).count()) === 0 && !(await strip(p).innerText()).includes('남의700'))
    ok('지금 회사(본사700)는 줄에 없음', (await chip(p, CH).count()) === 0)
    const wd = await waitOf(p, CD), ws = await waitOf(p, CS), wn = await waitOf(p, CN)
    ok("넷째700: '2일째'", wd.n === 1 && wd.t === '2일째' && wd.v >= 2880, JSON.stringify(wd))
    ok("셋째700: 가장 오래된 글 기준 '3시간째'", ws.n === 1 && ws.t === '3시간째' && ws.v >= 180 && ws.v < 240, JSON.stringify(ws))
    ok('새문의700: 1시간 안이면 기다림 표시 없음 (예전 모양)', wn.n === 0, JSON.stringify(wn))
    ok('기다림 글자는 주황 · 한 줄', await chip(p, CS).locator('[data-inbox-other-wait]').evaluate((e) => e.classList.contains('text-amber-700') && getComputedStyle(e).whiteSpace === 'nowrap'))
    ok('기다림 title: 가장 오래된 새 문의가 3시간째 기다리고 있어요', (await chip(p, CS).locator('[data-inbox-other-wait]').getAttribute('title')) === '가장 오래된 새 문의가 3시간째 기다리고 있어요')

    const csText = one(await chip(p, CS).innerText())
    ok('셋째 칩 글은 예전처럼 \'주식회사 셋째700 2\' (첫 글자·기다림 표시는 글에 안 섞임)', csText === '주식회사 셋째700 2', csText)
    ok('새문의 칩 글: 새문의700 1', one(await chip(p, CN).innerText()) === '새문의700 1', one(await chip(p, CN).innerText()))
    ok('짧은 이름: data-inbox-other-name=셋째700 · title 전체 이름', (await chip(p, CS).locator('[data-inbox-other-name]').getAttribute('data-inbox-other-name')) === '셋째700' && (await chip(p, CS).locator('[data-inbox-other-name]').getAttribute('title')) === '주식회사 셋째700')
    const legal = await chip(p, CS).locator('[data-inbox-other-name] .size-px').evaluateAll((els) => els.map((e) => [e.textContent, Math.round(e.getBoundingClientRect().width)]))
    ok("'주식회사'는 1px로 숨김 (읽기 프로그램은 그대로)", legal.length === 1 && legal[0][0].trim() === '주식회사' && legal[0][1] <= 1, JSON.stringify(legal))
    const nameFit = await chip(p, CS).locator('[data-inbox-other-name] .truncate').evaluate((e) => ({ w: Math.round(e.getBoundingClientRect().width), cut: e.scrollWidth > e.clientWidth + 1 }))
    ok('짧은 이름은 안 잘림', !nameFit.cut && nameFit.w >= 30, JSON.stringify(nameFit))
    const marks = await p.locator('[data-inbox-other] [data-company-mark]').evaluateAll((els) => els.map((e) => ({ i: e.getAttribute('data-initial'), b: getComputedStyle(e, '::before').content, t: e.textContent, h: e.getAttribute('aria-hidden'), a: getComputedStyle(e).animationName, w: Math.round(e.getBoundingClientRect().width) })))
    ok('첫 글자 표시: 넷 · 셋 · 새 (::before · 글자 없음 · aria-hidden)', marks.map((m) => m.i).join('') === '넷셋새' && marks.every((m) => m.b === `"${m.i}"` && m.t === '' && m.h === 'true' && m.w === 20), JSON.stringify(marks))
    ok('첫 글자 표시 0.25초 톡', marks.every((m) => m.a === 'pop'), marks.map((m) => m.a).join(','))
    const ns = await p.locator('[data-inbox-other] [data-inbox-other-n]').evaluateAll((els) => els.map((e) => [e.textContent, getComputedStyle(e).animationName]))
    ok('수: 1 · 2 · 1 (톡)', ns.map((x) => x[0]).join(',') === '1,2,1' && ns.every((x) => x[1] === 'pop'), JSON.stringify(ns))
    ok('한 사람뿐인 넷째는 그 대화로 · 두 사람인 셋째는 문의함으로', (await chip(p, CD).locator('input[name=open]').getAttribute('value').catch(() => '')) === `/admin/chat/${U(4)}` && (await chip(p, CS).locator('input[name=open]').count()) === 0)
    const bodyText = await p.locator('body').innerText()
    ok('다른 회사 글 내용은 안 보임', BODIES.every((x) => !bodyText.includes(x)))
    const sh = await strip(p).evaluate((e) => ({ h: Math.round(e.getBoundingClientRect().height), tops: [...e.querySelectorAll('[data-inbox-other]')].map((c) => Math.round(c.getBoundingClientRect().top)) }))
    ok('줄은 한 줄 (36px 이하 · 칩 높이 같음)', sh.h <= 36 && new Set(sh.tops).size === 1, JSON.stringify(sh))
    ok('360px 옆으로 안 밀림', await noSide(p))
    if (SHOTS) {
      await p.evaluate(() => scrollTo(0, 0))
      await strip(p).screenshot({ path: `${SHOTS}/strip.png` }).catch(() => {})
      await strip(p).evaluate((e) => { e.scrollLeft = e.scrollWidth })
      await sleep(300)
      await strip(p).screenshot({ path: `${SHOTS}/strip-end.png` }).catch(() => {})
      await strip(p).evaluate((e) => { e.scrollLeft = 0 })
    }

    // ── 2. 움직임 줄이기: 톡 없음
    const r = await mk(O, { company: CH, reduce: true })
    await openChat(r)
    const ra = await chip(r, CS).evaluate((c) => [...c.querySelectorAll('[data-company-mark],[data-inbox-other-n],[data-inbox-other-wait]')].map((e) => getComputedStyle(e).animationName))
    ok('움직임 줄이기면 첫 글자·수·기다림 톡 없음', ra.length === 3 && ra.every((a) => a === 'none'), ra.join(','))
    ok("움직임 줄이기여도 '3시간째'는 그대로", (await waitOf(r, CS)).t === '3시간째')
    await r.context().close()

    // ── 3. 바꿔 달라는 회사를 소속 안 된 회사로 바꿔 보내도 안 바뀜 (서버가 다시 확인)
    const f = await mk(O, { company: CH })
    await openChat(f)
    await chip(f, CN).locator('input[name=company]').evaluate((el, v) => { el.value = v }, CX)
    await chip(f, CN).locator('button[type=submit]').click()
    await f.waitForLoadState('networkidle').catch(() => {})
    await sleep(800)
    ok('소속 안 된 회사로는 안 바뀜 · 그 회사 글도 안 보임', (await company(f)) !== CX && !(await f.locator('body').innerText()).includes('남의700비밀글'), `${new URL(f.url()).pathname} ${(await company(f)).slice(-4)}`)
    await f.context().close()

    // ── 4. 칩을 누르면 그 회사로 · 한 사람이면 그 대화
    await chip(p, CD).locator('button[type=submit]').click()
    await p.waitForFunction((c) => document.querySelector('header select[name=company]')?.value === c, CD, { timeout: 15000 }).catch(() => {})
    await p.waitForLoadState('networkidle').catch(() => {})
    ok('넷째 칩 → 넷째700으로 바뀌고 그 대화가 열림', (await company(p)) === CD && new URL(p.url()).pathname === `/admin/chat/${U(4)}`, `${new URL(p.url()).pathname} ${(await company(p)).slice(-4)}`)

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const co of COS) { await rest(`messages?company_id=eq.${co}`, 'DELETE'); await rest(`audit_logs?company_id=eq.${co}`, 'DELETE'); await rest(`company_members?company_id=eq.${co}`, 'DELETE') }
    for (const uid of WORKERS) await rest(`messages?thread_user_id=eq.${uid}`, 'DELETE')
    for (const uid of USERS) {
      await rest(`company_members?user_id=eq.${uid}`, 'DELETE')
      await rest(`users?id=eq.${uid}`, 'DELETE')
    }
    for (const co of COS) await rest(`companies?id=eq.${co}`, 'DELETE')
    const left = [
      ...((await rest(`messages?company_id=in.(${COS.join(',')})`)) ?? []),
      ...((await rest(`company_members?user_id=in.(${USERS.join(',')})`)) ?? []),
      ...((await rest(`users?id=in.(${USERS.join(',')})`)) ?? []),
      ...((await rest(`companies?id=in.(${COS.join(',')})`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})()
