// ✏️ 정기 개선 2027-01-01 19:35 새 파일
// 기능(여러 회사 함께 쓰기) · 관리자 대화창 — 회사를 여러 곳 맡은 관리자가 '본사748' 화면에서 쓰다 둔 답장이
//   '둘째748' 화면에서 다시 채워지면 주황 '‘본사748’ 화면에서 쓰던 글이에요 · 지우기' (아래 '‘둘째748’ 이름으로 보내요'와 함께)
//   · 그대로 고쳐 쓰면 그 뒤로는 지금 회사 글로 보관 · 글을 다 지우면 사라짐 · 예전 모양으로 보관된 글({t, v})은 그냥 '불러왔어요'
// 디자인 · 쓰던 글을 다시 채우면 '↩ 쓰던 글을 불러왔어요 · 지우기' (근무자·관리자 모두 · 직접 쓰기 시작하면 닫힘)
//   '지우기' → '쓰던 글을 지웠어요 · 되돌리기' 5초 줄어드는 막대 → 되돌리기면 글·보관 다시 · 5초 지나면 사라지고 글은 빈 채로
//   0.2초 톡 · 움직임 줄이기면 없음(막대도 숨김) · 360px 한 줄 · 옆으로 안 밀림
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 줄들은 batch714와 같은 로그인 도우미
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
const OW = 'aaaaaaaa-0000-4000-8000-000000007481' // 주식회사 본사748 대표 + 둘째748 관리자
const CH = '99999999-0000-4000-8000-000000007481' // 본사748
const CS = '99999999-0000-4000-8000-000000007482' // 둘째748 (소속된 다른 회사)
const U8 = 'bbbbbbbb-0000-4000-8000-000000007481' // 문의자748
const USERS = [OW, U8]
const COS = [CH, CS]
const DRAFT_W = '내일 집결 장소가 어디인가요 주차도 되나요'
const DRAFT_A = '본사748 지난주 근무는 금요일에 정산돼요'

;(async () => {
  const now = Date.now()
  const iso = (t) => new Date(t).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  for (const [co, name, code] of [[CH, '주식회사 본사748', 'HQ7481ZY'], [CS, '둘째748', 'SB7482ZY']]) await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, contact_phone: null, join_code: code, created_at: iso(now - 864e5 * 20) })
  await rest('users', 'POST', { ...ua, id: OW, name: '대표748', phone: null, is_super: false })
  for (const [co, role] of [[CH, 'owner'], [CS, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: OW, role, created_at: iso(now - 864e5 * 19) })
  await rest('users', 'POST', { id: U8, name: '문의자748', phone: null, birth_date: '1995-05-05', photo_at: null, careers: [], role: 'worker', active: true })
  let mid = 748000
  for (const co of COS) await rest('messages', 'POST', { id: mid++, company_id: co, thread_user_id: U8, sender_id: U8, from_admin: false, body: `${co === CH ? '본사' : '둘째'}748 문의`, job_id: null, read_at: iso(now - 3000e3), created_at: iso(now - (co === CH ? 3600e3 : 7200e3)), user: { id: U8, name: '문의자748', photo_url: null } })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, company, { reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const ck = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) ck.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(ck)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const box = (p) => p.locator('textarea[name=body]')
  const line = (p) => p.locator('[data-chat-draft]')
  const kind = (p) => line(p).getAttribute('data-chat-draft').catch(() => '')
  const anim = (l) => l.evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  const dur = (l) => l.evaluate((e) => getComputedStyle(e).animationDuration).catch(() => '?')
  const store = (p, k) => p.evaluate((k) => { try { return JSON.parse(sessionStorage.getItem(k) ?? 'null') } catch { return 'x' } }, k)
  const reopen = async (p) => { await p.reload({ waitUntil: 'networkidle' }).catch(() => {}); await box(p).waitFor(); await p.waitForTimeout(400) }
  const typeMore = async (p, t) => { await box(p).click(); await box(p).press('End'); await p.keyboard.type(t); await p.waitForTimeout(250) }
  const shot = async (p, name) => {
    if (!SHOTS) return
    const l = p.locator('[data-vv="end"]')
    await l.scrollIntoViewIfNeeded().catch(() => {})
    await p.waitForTimeout(350)
    const r = await l.boundingBox()
    if (r) await p.screenshot({ path: `${SHOTS}/${name}.png`, clip: { x: 0, y: Math.max(0, r.y - 12), width: 360, height: Math.min(320, r.height + 24) } }).catch(() => {})
  }
  try {
    // ── 1. 근무자: 쓰던 글을 다시 채우면 '불러왔어요' 줄
    const CHAT = `/me/chat?co=${C1}`
    const KW = `chat-draft:${CHAT}`
    const w = await mk(W)
    await w.goto(`${D}${CHAT}`, { waitUntil: 'networkidle' }).catch(() => {})
    await box(w).waitFor()
    await box(w).fill(DRAFT_W)
    await w.waitForTimeout(250)
    ok('처음 쓰는 중에는 줄 없음', (await line(w).count()) === 0, String(await line(w).count()))
    ok('근무자 보관 글에는 회사 이름 없음 (예전 모양 그대로)', (await store(w, KW))?.v === DRAFT_W && !('co' in ((await store(w, KW)) || {})), JSON.stringify(await store(w, KW)))
    await reopen(w)
    ok('다시 열면 쓰던 글이 채워짐', (await box(w).inputValue()) === DRAFT_W)
    ok('‘쓰던 글을 불러왔어요 · 지우기’ 줄', (await kind(w)) === 'restored' && /쓰던 글을 불러왔어요/.test(await line(w).innerText()) && (await w.locator('[data-chat-draft-clear]').innerText()).trim() === '지우기', await kind(w))
    ok('줄 톡 나타남 (pop 0.2s)', (await anim(line(w))) === 'pop' && (await dur(line(w))) === '0.2s', `${await anim(line(w))} ${await dur(line(w))}`)
    const h = await line(w).evaluate((e) => e.getBoundingClientRect().height)
    ok('줄은 한 줄 (360px)', h > 0 && h <= 30, String(h))
    const below = await w.evaluate(() => { const l = document.querySelector('[data-chat-draft]').getBoundingClientRect(); const t = document.querySelector('textarea[name=body]').getBoundingClientRect(); return l.bottom <= t.top + 2 })
    ok('줄은 입력칸 바로 위', below)
    ok('360px 옆으로 안 밀림', await noSide(w))
    await shot(w, 'draft-restored')
    await typeMore(w, ' 감사합니다')
    ok('직접 쓰기 시작하면 줄이 닫힘', (await line(w).count()) === 0)
    ok('쓴 글은 그대로', (await box(w).inputValue()) === DRAFT_W + ' 감사합니다')

    // ── 2. 지우기 → 되돌리기
    await reopen(w)
    ok('다시 열면 또 불러왔어요 줄', (await kind(w)) === 'restored')
    await w.locator('[data-chat-draft-clear]').click()
    await w.waitForTimeout(250)
    ok('지우기: 입력칸이 비워짐', (await box(w).inputValue()) === '')
    ok('지우기: 보관 글도 지움', (await store(w, KW)) === null, JSON.stringify(await store(w, KW)))
    ok('‘쓰던 글을 지웠어요 · 되돌리기’ 줄', (await kind(w)) === 'cleared' && /쓰던 글을 지웠어요/.test(await line(w).innerText()) && /되돌리기/.test(await line(w).innerText()))
    const bar = line(w).locator('.flash-timer')
    ok('5초 줄어드는 막대', (await bar.count()) === 1 && (await dur(bar)) === '5s', await dur(bar))
    ok('보내기 버튼은 다시 연함', (await w.locator('[data-send-ready]').getAttribute('data-send-ready')) === '0')
    ok('360px 옆으로 안 밀림 (지운 줄)', await noSide(w))
    await shot(w, 'draft-cleared')
    await w.locator('[data-chat-draft-undo]').click()
    await w.waitForTimeout(250)
    ok('되돌리기: 글이 다시 채워짐', (await box(w).inputValue()) === DRAFT_W + ' 감사합니다')
    ok('되돌리기: 보관 글도 다시', (await store(w, KW))?.v === DRAFT_W + ' 감사합니다')
    ok('되돌리기: 불러왔어요 줄이 다시', (await kind(w)) === 'restored')
    ok('되돌리기: 보내기 버튼 진함', (await w.locator('[data-send-ready]').getAttribute('data-send-ready')) === '1')

    // ── 3. 지우고 5초가 지나면 되돌리기 줄은 사라지고 글은 빈 채로
    await w.locator('[data-chat-draft-clear]').click()
    await w.waitForTimeout(5600)
    ok('5초 지나면 되돌리기 줄 사라짐', (await line(w).count()) === 0)
    ok('글은 빈 채로', (await box(w).inputValue()) === '')
    await reopen(w)
    ok('다시 열어도 빈 칸 · 줄 없음', (await box(w).inputValue()) === '' && (await line(w).count()) === 0)

    // ── 4. 지운 뒤 새로 쓰기 시작하면 되돌리기로 덮지 않음
    await box(w).fill('처음 글')
    await reopen(w)
    await w.locator('[data-chat-draft-clear]').click()
    await w.waitForTimeout(150)
    await box(w).fill('새 글')
    await w.waitForTimeout(150)
    if (await w.locator('[data-chat-draft-undo]').count()) await w.locator('[data-chat-draft-undo]').click()
    await w.waitForTimeout(200)
    ok('새로 쓴 글이 있으면 되돌리기가 덮지 않음', (await box(w).inputValue()) === '새 글', await box(w).inputValue())
    await box(w).fill('')
    await w.waitForTimeout(150)
    await w.context().close()

    // ── 5. 여러 회사 관리자: 본사748에서 쓰던 답장 → 둘째748 화면에서 다시 채워짐
    const KA = `chat-draft:/admin/chat/${U8}`
    const a = await mk(OW, CH)
    await a.goto(`${D}/admin/chat/${U8}`, { waitUntil: 'networkidle' }).catch(() => {})
    await box(a).waitFor()
    ok('관리자 대화가 열림 (본사748)', new URL(a.url()).pathname === `/admin/chat/${U8}`, a.url())
    await box(a).fill(DRAFT_A)
    await a.waitForTimeout(250)
    ok('보관 글에 쓰던 회사 이름', (await store(a, KA))?.co === '주식회사 본사748', JSON.stringify(await store(a, KA)))
    ok('처음 쓰는 중에는 주황 줄 없음', (await line(a).count()) === 0)
    await reopen(a)
    ok('같은 회사에서 다시 열면 그냥 ‘불러왔어요’', (await kind(a)) === 'restored')
    await a.context().addCookies([{ name: 'hw_company', value: CS, url: D }])
    await reopen(a)
    ok('둘째748 화면에서 쓰던 글이 채워짐', (await box(a).inputValue()) === DRAFT_A)
    ok('주황 줄: ‘본사748’ 화면에서 쓰던 글이에요', (await kind(a)) === 'elsewhere' && /‘(주식회사 )?본사748’ 화면에서 쓰던 글이에요/.test((await line(a).innerText()).replace(/\s+/g, ' ')) && (await line(a).locator('b').innerText()) === '본사748', (await line(a).innerText().catch(() => '')).replace(/\s+/g, ' '))
    ok('주황 줄 title = 전체 이름 · 주황 글자', (await line(a).getAttribute('title')) === '주식회사 본사748' && /text-amber-700/.test((await line(a).getAttribute('class')) || ''))
    ok('아래에 ‘둘째748 이름으로 보내요’ 줄도', (await a.locator('[data-send-as]').getAttribute('data-send-as').catch(() => '')) === '둘째748')
    const lh = await line(a).evaluate((e) => e.getBoundingClientRect().height)
    ok('주황 줄 한 줄 (360px)', lh > 0 && lh <= 30, String(lh))
    ok('360px 옆으로 안 밀림 (주황 줄)', await noSide(a))
    await shot(a, 'draft-elsewhere')
    // 지우기 → 되돌리기: 주황 줄과 보관 회사 이름이 그대로
    await a.locator('[data-chat-draft-clear]').click()
    await a.waitForTimeout(200)
    ok('주황 줄에서 지우기', (await box(a).inputValue()) === '' && (await kind(a)) === 'cleared')
    await a.locator('[data-chat-draft-undo]').click()
    await a.waitForTimeout(250)
    ok('되돌리면 주황 줄이 다시', (await kind(a)) === 'elsewhere' && (await box(a).inputValue()) === DRAFT_A)
    ok('되돌려도 보관 회사 이름은 본사748 그대로', (await store(a, KA))?.co === '주식회사 본사748', JSON.stringify(await store(a, KA)))
    // 고쳐 쓰면 주황 줄은 남고, 보관은 지금 회사로
    await typeMore(a, ' 확인했어요')
    ok('고쳐 써도 주황 줄은 남음', (await kind(a)) === 'elsewhere')
    ok('고쳐 쓰면 지금 회사 글로 보관', (await store(a, KA))?.co === '둘째748', JSON.stringify(await store(a, KA)))
    await reopen(a)
    ok('고쳐 쓴 뒤 다시 열면 그냥 ‘불러왔어요’', (await kind(a)) === 'restored')
    // 예전 모양({t, v})으로 보관된 글
    await a.evaluate((k) => sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), v: '예전 모양 글' })), KA)
    await box(a).fill('')
    await a.evaluate((k) => sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), v: '예전 모양 글' })), KA)
    await reopen(a)
    ok('예전 모양 보관 글은 그냥 ‘불러왔어요’', (await box(a).inputValue()) === '예전 모양 글' && (await kind(a)) === 'restored', `${await box(a).inputValue()} ${await kind(a)}`)
    // 다른 회사 글인데 다 지우면 주황 줄 사라짐
    await box(a).fill('')
    await a.evaluate(([k, v]) => sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), v, co: '주식회사 본사748' })), [KA, DRAFT_A])
    await reopen(a)
    ok('다시 주황 줄', (await kind(a)) === 'elsewhere')
    await box(a).fill('')
    await a.waitForTimeout(250)
    ok('글을 다 지우면 주황 줄 사라짐', (await line(a).count()) === 0)
    // 보내면 줄 닫힘
    await a.evaluate(([k, v]) => sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), v, co: '주식회사 본사748' })), [KA, '둘째748에서 보내는 답 748'])
    await reopen(a)
    ok('보내기 전 주황 줄', (await kind(a)) === 'elsewhere')
    await a.getByRole('button', { name: '보내기', exact: true }).click()
    let sent = 0
    for (let i = 0; i < 30 && !sent; i++) { await a.waitForTimeout(300); sent = ((await rest(`messages?company_id=eq.${CS}&thread_user_id=eq.${U8}&from_admin=eq.true`)) ?? []).filter((m) => m.body === '둘째748에서 보내는 답 748').length }
    await a.waitForTimeout(500)
    ok('보냄 · 지금 보는 회사(둘째748) 대화로', sent === 1, String(sent))
    ok('보내면 줄 닫힘 · 입력칸 비움', (await line(a).count()) === 0 && (await box(a).inputValue()) === '')
    await a.context().close()

    // ── 6. 움직임 줄이기
    const r = await mk(W, null, { reduce: true })
    await r.goto(`${D}${CHAT}`, { waitUntil: 'networkidle' }).catch(() => {})
    await box(r).waitFor()
    await box(r).fill(DRAFT_W)
    await reopen(r)
    ok('움직임 줄이기: 불러왔어요 줄 움직임 없음', (await kind(r)) === 'restored' && (await anim(line(r))) === 'none', await anim(line(r)))
    await r.locator('[data-chat-draft-clear]').click()
    await r.waitForTimeout(200)
    ok('움직임 줄이기: 지운 줄 움직임 없음 · 막대 숨김', (await anim(line(r))) === 'none' && !(await line(r).locator('.flash-timer').isVisible()))
    await r.locator('[data-chat-draft-undo]').click()
    await r.waitForTimeout(200)
    await box(r).fill('')
    await r.waitForTimeout(150)
    await r.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const co of COS) { await rest(`messages?company_id=eq.${co}`, 'DELETE'); await rest(`audit_logs?company_id=eq.${co}`, 'DELETE'); await rest(`company_members?company_id=eq.${co}`, 'DELETE') }
    await rest(`messages?thread_user_id=eq.${U8}`, 'DELETE')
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
