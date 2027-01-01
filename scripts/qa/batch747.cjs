// ✏️ 정기 개선 2027-01-01 18:35 새 파일
// 기능(여러 회사 함께 쓰기) · 관리자 대화창 — 회사를 여러 곳 맡은 관리자가 글을 쓰면 입력칸 위에 '‘본사747’ 이름으로 보내요' 한 줄
//   (쓰는 중이거나 버튼 보내기를 열었을 때만 · 회사 하나면 없음) + 이 사람의 가장 최근 문의가 '내 다른 회사'로 왔으면(7일 안 · 여기 문의보다 새것)
//   '최근 문의는 ‘둘째747’로 왔어요 · 그 회사로 답하기 ›' (회사 바꾸기는 서버가 다시 확인 · 소속 안 된 회사 문의는 안 봄 · 글 내용은 안 보임)
// 디자인 · 한 줄 0.2초 톡 · 주황 줄 0.25초 톡 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 4줄은 batch714와 같은 로그인 도우미
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)
const OW = 'aaaaaaaa-0000-4000-8000-000000007471' // 주식회사 본사747 대표 + 둘째747 관리자
const OS = 'aaaaaaaa-0000-4000-8000-000000007472' // 혼자747만 맡은 관리자
const CH = '99999999-0000-4000-8000-000000007471' // 지금 보는 회사
const CS = '99999999-0000-4000-8000-000000007472' // 소속된 다른 회사
const CX = '99999999-0000-4000-8000-000000007473' // 소속 안 된 회사
const CO = '99999999-0000-4000-8000-000000007474' // 회사 하나
const U = (n) => `bbbbbbbb-0000-4000-8000-00000000747${n}`
const WORKERS = [1, 2, 3, 4, 5].map(U)
const USERS = [OW, OS, ...WORKERS]
const COS = [CH, CS, CX, CO]
const HIDDEN_BODY = '둘째747비밀문의글'

;(async () => {
  const now = Date.now()
  const iso = (t) => new Date(t).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const cos = [[CH, '주식회사 본사747', 'HQ7471ZY'], [CS, '둘째747', 'SB7472ZY'], [CX, '남의747', 'OT7473ZY'], [CO, '혼자747', 'SO7474ZY']]
  for (const [co, name, code] of cos) await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, contact_phone: null, join_code: code, created_at: iso(now - 864e5 * 20) })
  await rest('users', 'POST', { ...ua, id: OW, name: '대표747', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: OS, name: '혼자747', phone: null, is_super: false })
  for (const [co, uid, role] of [[CH, OW, 'owner'], [CS, OW, 'admin'], [CO, OS, 'owner']]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: iso(now - 864e5 * 19) })
  for (const n of [1, 2, 3, 4, 5]) await rest('users', 'POST', { id: U(n), name: `문의자74${n}`, phone: null, birth_date: '1995-05-05', photo_at: null, careers: [], role: 'worker', active: true })
  let mid = 747000
  const msg = (company_id, uid, body, ago, fromAdmin = false) =>
    rest('messages', 'POST', { id: mid++, company_id, thread_user_id: uid, sender_id: fromAdmin ? OW : uid, from_admin: fromAdmin, body, job_id: null, read_at: iso(now - ago + 60e3), created_at: iso(now - ago), user: fromAdmin ? { id: OW, name: '대표747', phone: null, photo_at: null, member_type: null } : { id: uid, name: `문의자74${uid.slice(-1)}`, phone: null, photo_at: null, member_type: 'worker' } })
  // 1: 본사 2시간 전 → 둘째 30분 전 (둘째가 새것 → 주황 줄)
  await msg(CH, U(1), '본사747 지난주 근무 물어봐요', 2 * 3600e3)
  await msg(CH, U(1), '네 확인해 볼게요', 2 * 3600e3 - 60e3, true)
  await msg(CS, U(1), HIDDEN_BODY, 30 * 60e3)
  // 2: 둘째 1시간 전 → 본사 10분 전 (여기가 새것 → 없음)
  await msg(CS, U(2), '둘째747 예전 글', 3600e3)
  await msg(CH, U(2), '본사747 새 글', 10 * 60e3)
  // 3: 본사 10일 전 → 둘째 8일 전 (7일 넘음 → 없음)
  await msg(CH, U(3), '본사747 오래된 글', 10 * 864e5)
  await msg(CS, U(3), '둘째747 오래된 글', 8 * 864e5)
  // 4: 본사 1시간 전 → 남의 회사 10분 전 (소속 안 됨 → 없음)
  await msg(CH, U(4), '본사747 글', 3600e3)
  await msg(CX, U(4), '남의747비밀글', 10 * 60e3)
  // 5: 회사 하나 (혼자747)
  await msg(CO, U(5), '혼자747 글', 3600e3)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, company, { reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, uid) => { await p.goto(`${D}/admin/chat/${uid}`, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(400) }
  const sendAs = (p) => p.locator('[data-send-as]')
  const elsewhere = (p) => p.locator('[data-reply-elsewhere]')
  const box = (p) => p.locator('textarea[name=body]')
  const company = (p) => p.locator('header select[name=company]').inputValue().catch(() => '')
  const anim = (l) => l.evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  const shot = async (p, l, name) => {
    if (!SHOTS) return
    await l.scrollIntoViewIfNeeded().catch(() => {})
    await p.waitForTimeout(350)
    const r = await l.boundingBox()
    if (r) await p.screenshot({ path: `${SHOTS}/${name}.png`, clip: { x: 0, y: Math.max(0, r.y - 12), width: 360, height: Math.min(300, r.height + 24) } }).catch(() => {})
  }
  try {
    // ── 1. 여러 회사 관리자 · 본사747에서 문의자741 (최근 문의는 둘째747)
    const p = await mk(OW, CH)
    await open(p, U(1))
    ok('대화가 열림 (본사747)', new URL(p.url()).pathname === `/admin/chat/${U(1)}` && (await company(p)) === CH, p.url())
    ok('주황 줄 보임 · 둘째747', (await elsewhere(p).count()) === 1 && (await elsewhere(p).getAttribute('data-reply-elsewhere')) === '둘째747', String(await elsewhere(p).count()))
    const et = sp(await elsewhere(p).innerText().catch(() => ''))
    ok('주황 줄 글: 최근 문의는 ‘둘째747’로 왔어요 · 그 회사로 답하기', /최근 문의는 ‘둘째747’로 왔어요/.test(et) && /그 회사로 답하기/.test(et), et)
    ok('다른 회사 글 내용은 안 보임', !(await p.content()).includes(HIDDEN_BODY))
    ok('쓰기 전에는 ‘이름으로 보내요’ 줄 없음', (await sendAs(p).count()) === 0)
    // ✏️ 보내기 버튼: 비어 있으면 연한 버튼, 글을 쓰면 진한 버튼 + 화살표 톡
    const sendBtn = (pg) => pg.locator('[data-send-ready]')
    ok('빈 입력칸: 보내기 버튼 연함 (data-send-ready=0)', (await sendBtn(p).getAttribute('data-send-ready')) === '0' && /bg-brand-100/.test((await sendBtn(p).getAttribute('class')) || ''))
    ok('빈 입력칸: 보내기 버튼은 눌 수 있음 (disabled 아님)', !(await sendBtn(p).isDisabled()))
    await box(p).click()
    await box(p).fill('네 알겠어요')
    await p.waitForTimeout(300)
    ok('쓰면 ‘본사747 이름으로 보내요’ 줄이 나옴', (await sendAs(p).count()) === 1 && (await sendAs(p).getAttribute('data-send-as')) === '본사747' && /이름으로 보내요/.test(await sendAs(p).innerText()), String(await sendAs(p).count()))
    ok('줄 title = 회사 전체 이름', (await sendAs(p).getAttribute('title')) === '주식회사 본사747')
    ok('글을 쓰면 보내기 버튼 진함 (data-send-ready=1)', (await sendBtn(p).getAttribute('data-send-ready')) === '1' && /bg-brand-600/.test((await sendBtn(p).getAttribute('class')) || ''))
    ok('보내기 화살표 톡 (pop 200ms)', (await anim(sendBtn(p).locator('svg'))) === 'pop' && (await sendBtn(p).locator('svg').evaluate((e) => getComputedStyle(e).animationDuration)) === '0.2s', await anim(sendBtn(p).locator('svg')))
    const bw = await sendBtn(p).evaluate((e) => [e.getBoundingClientRect().width, e.getBoundingClientRect().height].join('x'))
    ok('보내기 버튼 크기 그대로 44x44', bw === '44x44', bw)
    ok('줄 톡 나타남 (pop)', (await anim(sendAs(p))) === 'pop', await anim(sendAs(p)))
    const lh = await sendAs(p).evaluate((e) => e.getBoundingClientRect().height)
    ok('줄은 한 줄 (360px)', lh > 0 && lh < 24, String(lh))
    ok('360px 옆으로 안 밀림 (쓰는 중)', await noSide(p))
    await shot(p, p.locator('[data-vv="end"]'), 'send-as')
    await box(p).fill('')
    await p.waitForTimeout(250)
    ok('글을 지우면 줄이 사라짐', (await sendAs(p).count()) === 0)
    ok('글을 지우면 보내기 버튼 다시 연함', (await sendBtn(p).getAttribute('data-send-ready')) === '0')
    await shot(p, p.locator('[data-vv="end"]'), 'send-empty')
    await p.locator('[data-button-toggle]').click()
    await p.waitForTimeout(250)
    ok('버튼 보내기를 열면 줄이 나옴', (await sendAs(p).count()) === 1)
    await p.locator('[data-button-toggle]').click()
    await p.waitForTimeout(250)
    ok('버튼 보내기를 닫으면 줄이 사라짐', (await sendAs(p).count()) === 0)
    ok('주황 줄 톡 나타남 (pop)', (await anim(elsewhere(p))) === 'pop', await anim(elsewhere(p)))
    const eh = await elsewhere(p).evaluate((e) => e.getBoundingClientRect().height)
    ok('주황 줄 한 줄 높이 (360px)', eh > 0 && eh <= 48, String(eh))
    ok('360px 옆으로 안 밀림', await noSide(p))
    await shot(p, elsewhere(p), 'reply-elsewhere')
    // 그 회사로 답하기 → 둘째747로 바뀌고 이 대화
    await elsewhere(p).locator('button[type=submit]').click()
    await p.waitForFunction((c) => document.querySelector('header select[name=company]')?.value === c, CS, { timeout: 15000 }).catch(() => {})
    await p.waitForLoadState('networkidle').catch(() => {})
    await p.waitForTimeout(400)
    ok('그 회사로 답하기 → 둘째747 · 같은 사람 대화', (await company(p)) === CS && new URL(p.url()).pathname === `/admin/chat/${U(1)}`, `${new URL(p.url()).pathname} ${await company(p)}`)
    ok('둘째747에서는 주황 줄 없음 (여기가 최근)', (await elsewhere(p).count()) === 0)
    ok('둘째747에서는 그 글이 보임', (await p.content()).includes(HIDDEN_BODY))
    await box(p).fill('확인했어요')
    await p.waitForTimeout(300)
    ok('둘째747에서 쓰면 ‘둘째747 이름으로 보내요’', (await sendAs(p).getAttribute('data-send-as').catch(() => '')) === '둘째747')
    await box(p).fill('')
    await p.context().close()

    // ── 2~4. 주황 줄이 없어야 하는 경우
    const q = await mk(OW, CH)
    await open(q, U(2))
    ok('여기 문의가 더 새것이면 주황 줄 없음', (await elsewhere(q).count()) === 0)
    await box(q).fill('안녕하세요')
    await q.waitForTimeout(300)
    ok('그래도 쓰면 ‘본사747 이름으로 보내요’ 줄 (회사 2곳)', (await sendAs(q).count()) === 1)
    await box(q).fill('')
    await open(q, U(3))
    ok('7일 넘은 다른 회사 문의면 주황 줄 없음', (await elsewhere(q).count()) === 0 && new URL(q.url()).pathname === `/admin/chat/${U(3)}`)
    await open(q, U(4))
    ok('소속 안 된 회사 문의는 안 봄 (주황 줄 없음)', (await elsewhere(q).count()) === 0 && new URL(q.url()).pathname === `/admin/chat/${U(4)}`)
    ok('소속 안 된 회사 글 내용 안 보임', !(await q.content()).includes('남의747비밀글'))
    await q.context().close()

    // ── 5. 회사 하나만 맡은 관리자: 줄 없음
    const s = await mk(OS, CO)
    await open(s, U(5))
    await box(s).fill('네')
    await s.waitForTimeout(300)
    ok('회사 하나면 ‘이름으로 보내요’ 줄 없음', new URL(s.url()).pathname === `/admin/chat/${U(5)}` && (await sendAs(s).count()) === 0 && (await elsewhere(s).count()) === 0, s.url())
    await box(s).fill('')
    await s.context().close()

    // ── 6. 움직임 줄이기
    const r = await mk(OW, CH, { reduce: true })
    await open(r, U(1))
    await box(r).fill('네')
    await r.waitForTimeout(300)
    ok('움직임 줄이기: 줄 움직임 없음', (await anim(sendAs(r))) === 'none', await anim(sendAs(r)))
    ok('움직임 줄이기: 보내기 화살표 움직임 없음 (색만 바뀜)', (await anim(r.locator('[data-send-ready] svg'))) === 'none' && (await r.locator('[data-send-ready]').getAttribute('data-send-ready')) === '1')
    ok('움직임 줄이기: 주황 줄 움직임 없음', (await anim(elsewhere(r))) === 'none', await anim(elsewhere(r)))
    await box(r).fill('')
    await r.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const co of COS) { await rest(`messages?company_id=eq.${co}`, 'DELETE'); await rest(`audit_logs?company_id=eq.${co}`, 'DELETE'); await rest(`company_members?company_id=eq.${co}`, 'DELETE') }
    for (const uid of WORKERS) await rest(`messages?thread_user_id=eq.${uid}`, 'DELETE')
    for (const uid of USERS) { await rest(`company_members?user_id=eq.${uid}`, 'DELETE'); await rest(`users?id=eq.${uid}`, 'DELETE') }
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
