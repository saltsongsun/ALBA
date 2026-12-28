// 묶음 664 (✏️ 정기 개선 2026-12-28 11:35 KST)
// 기능 · 여러 회사 — 문의함 찾기 '내 다른 회사 대화에서도 찾았어요' (회사를 바꿔 가며 다시 찾지 않아도)
//   · 내가 대표·관리자로 있는 다른 회사만 · 지금 회사 · 최고 관리자 권한으로만 보이는 회사는 안 나옴
//   · 이름·전화번호로만 찾음 (메시지 내용은 안 읽음) · 화면엔 이름·회사·시각·안 읽음 수만 (번호 없음)
//   · 안 읽음 먼저 · 줄 누르면 그 회사로 바꾸고 그 대화 열기 · 결과 줄 '· 내 다른 회사 n명 ↓'
// 디자인 · 문의 줄 이름·찾은 말에서 맞은 글자 노란 표시 · 긴 메시지는 찾은 말 근처부터 ('…')
//   · 표시 0.25초 톡 · 카드 0.25초 올라옴 · 안 읽음 칩 0.2초 톡 · 움직임 줄이기면 모두 없음 · 360px 옆으로 안 밀림
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const anim = (loc) => loc.evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
const id = (p, n) => `${p}-0000-4000-8000-${(0x6640000 + n).toString(16).padStart(12, '0')}`
// C2: N 대표(지금 보는 회사) · C3: N 관리자·K 대표 · C4: 소속 아님 (N은 최고 관리자라 보이기만)
const [C2, C3, C4] = [1, 2, 3].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const [W1, W2, W3] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const T = '찾기664'
const NAMES = { [W1]: `가${T}`, [W2]: `나${T}`, [W3]: '셋째만664' }
// W2만 번호로 찾기 시험용 가짜 번호 (화면 사진에는 안 씀)
const PHONES = { [W1]: null, [W2]: '01000006642', [W3]: null }

;(async () => {
  const at = new Date(Date.now() - 30 * 864e5).toISOString()
  const ago = (m) => new Date(Date.now() - m * 60e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const coName = { [C2]: '주식회사 둘째664', [C3]: '셋째회사664', [C4]: '넷째664' }
  for (const [k, co] of [C2, C3, C4].entries())
    await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, active: true, seal_image: null, business_no: null, join_code: `ZZZZ664${k}`, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '여러회사664', phone: '01000006641', is_super: true })
  await rest('users', 'POST', { ...ua, id: K, name: '한회사664', phone: '01000006643', is_super: false })
  for (const w of [W1, W2, W3]) await rest('users', 'POST', { ...ua, id: w, name: NAMES[w], phone: PHONES[w], is_super: false, member_type: 'worker' })
  for (const [co, uid, role] of [[C2, N, 'owner'], [C3, N, 'admin'], [C3, K, 'owner']]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const msgs = []
  const msg = async (n, co, w, fromAdmin, body, min, read = false) => {
    const mid = 6640000 + n
    await rest('messages', 'POST', { id: mid, thread_user_id: w, sender_id: fromAdmin ? N : w, from_admin: fromAdmin, company_id: co, job_id: null, body, read_at: read ? ago(min - 1) : null, created_at: ago(min), user: { id: w, name: NAMES[w], phone: PHONES[w], photo_at: null, member_type: 'worker' } })
    msgs.push(mid)
  }
  // 둘째(지금 회사): W1 문의 (긴 글 끝쪽에 '주차장664')
  await msg(1, C2, W1, false, '안녕하세요 내일 행사 관련해서 여쭤볼 게 있어서 연락드렸어요 혹시 주차장664 어디에 있나요', 30, true)
  // 셋째(내 다른 회사): W1 안 읽음 2 · W2 읽음(우리가 답함) · W3 안 읽음 1
  await msg(11, C3, W1, false, '셋째 문의 하나', 50)
  await msg(12, C3, W1, false, '셋째 문의 둘', 40)
  await msg(13, C3, W2, false, '셋째 지난 문의', 300, true)
  await msg(14, C3, W2, true, '네 답했어요', 200, true)
  await msg(15, C3, W3, false, '셋째만 문의', 20)
  // 넷째(소속 아님): W1 — 나오면 안 됨
  await msg(21, C4, W1, false, '넷째 문의', 10)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, company, reduce = false) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const go = async (p, q) => { await p.goto(`${D}/admin/chat${q ? `?q=${encodeURIComponent(q)}` : ''}`, { waitUntil: 'networkidle' }); await p.waitForTimeout(300) }
  const rows = (p) => p.$$eval('[data-chat-other-co-row]', (els) => els.map((el) => ({
    state: el.getAttribute('data-chat-other-co-row'),
    name: (el.querySelector('[data-chat-other-co-name]')?.textContent ?? '').trim(),
    co: (el.querySelector('[data-chat-other-co-sub] [title]')?.textContent ?? '').trim(),
    unread: (el.querySelector('[data-chat-other-co-unread]')?.textContent ?? '').trim(),
    mark: (el.querySelector('mark[data-hit]')?.textContent ?? '').trim(),
    company: el.querySelector('input[name=company]')?.value, open: el.querySelector('input[name=open]')?.value, back: el.querySelector('input[name=back]')?.value,
  })))
  const inbox = (p) => p.$$eval('[data-inbox-row]', (els) => els.map((el) => ({
    id: el.getAttribute('data-inbox-row'),
    marks: [...el.querySelectorAll('mark[data-hit]')].map((m) => m.textContent.trim()),
    snip: (el.querySelector('[data-chat-snippet]')?.textContent ?? '').trim(),
  })))
  try {
    // ── 1. N이 둘째를 보며 이름으로 찾기 ──
    const p = await mk(N, C2)
    await go(p, T)
    const line = one(await p.textContent('[data-chat-search-result]').catch(() => ''))
    ok("결과 줄 '대화 1개 · 내 다른 회사 2명 ↓'", /대화 1개/.test(line) && /내 다른 회사 2명 ↓/.test(line), line)
    ok('결과 줄 링크는 카드로', (await p.getAttribute('[data-chat-other-co-jump]', 'href').catch(() => '')) === '#chat-search-other-co')
    const ib = await inbox(p)
    ok('이 회사 문의 줄: W1 · 이름에서 맞은 글자 노란 표시', ib.length === 1 && ib[0].id === W1 && ib[0].marks.includes(T), JSON.stringify(ib))
    const r = await rows(p)
    ok('다른 회사 카드: 안 읽음 W1 먼저 → 읽은 W2 (W3·넷째 없음)', JSON.stringify(r.map((x) => [x.name, x.state])) === JSON.stringify([[NAMES[W1], 'unread'], [NAMES[W2], 'read']]), JSON.stringify(r.map((x) => [x.name, x.state])))
    ok("회사 '셋째회사664' · '안 읽음 2' · 이름 노란 표시", r.every((x) => x.co === '셋째회사664') && r[0].unread === '안 읽음 2' && !r[1]?.unread && r.every((x) => x.mark === T), JSON.stringify(r))
    const all = one(await p.textContent('[data-chat-other-co]').catch(() => ''))
    ok('카드에 번호·글 내용 없음 · 지금 회사·넷째 없음', !/\d{3,}-?\d{3,4}-?\d{4}|6642|셋째 문의|넷째|둘째/.test(all), all)
    ok("제목 옆 '2명' (회사 한 곳이면 회사 수 없음) · '외' 없음", one(await p.textContent('[data-chat-other-co-sum]').catch(() => '')) === '2명' && !(await p.$('[data-chat-other-co-more]')))
    ok('줄은 그 회사로 바꾸고 그 대화 열기 (돌아갈 곳 문의함)', r[0].company === C3 && r[0].open === `/admin/chat/${W1}` && r[0].back === '/admin/chat' && r[1].open === `/admin/chat/${W2}`, JSON.stringify(r[0]))
    const mv = [await anim(p.locator('[data-chat-other-co]')), await anim(p.locator('[data-chat-other-co-unread]').first()), await anim(p.locator('[data-inbox-row] mark[data-hit]').first())]
    ok('카드 0.25초 올라옴 · 안 읽음 칩 톡 · 노란 표시 톡', /rise/.test(mv[0]) && /pop/.test(mv[1]) && /pop/.test(mv[2]), JSON.stringify(mv))
    ok('360px 옆 밀림 없음', await noSide(p))
    if (SHOTS) {
      await p.locator('[data-chat-other-co]').scrollIntoViewIfNeeded()
      await p.waitForTimeout(400)
      await p.locator('[data-chat-other-co]').screenshot({ path: `${SHOTS}/664-card.png` }).catch(() => {})
    }

    // ── 2. 번호로 찾기 (숫자 4자리): 이 회사엔 없음 → 빈 화면 아래 카드에 W2만 ──
    await go(p, '6642')
    const r2 = await rows(p)
    ok('번호로 찾으면 그 사람만 (빈 화면 아래 카드)', r2.length === 1 && r2[0].name === NAMES[W2] && (await p.isVisible('text=에 맞는 대화가 없어요')), JSON.stringify(r2))
    ok('번호로 찾아도 카드에 번호 없음', !/6642|010/.test(one(await p.textContent('[data-chat-other-co]').catch(() => ''))))
    ok('이 회사 결과 0이면 결과 줄에도 링크', (await p.getAttribute('[data-chat-other-co-jump]', 'href').catch(() => '')) === '#chat-search-other-co')

    // ── 3. 메시지 내용으로 찾기: 찾은 말 근처부터 + 노란 표시 · 다른 회사는 내용으로 안 찾음 ──
    await go(p, '주차장664')
    const ib3 = await inbox(p)
    ok("긴 글은 '…'로 시작해 찾은 말 근처부터 · 노란 표시", ib3.length === 1 && ib3[0].snip.includes('…') && ib3[0].snip.includes('주차장664') && ib3[0].marks.includes('주차장664') && !ib3[0].snip.includes('안녕하세요'), JSON.stringify(ib3))
    const vis = await p.$eval('[data-inbox-row] [data-chat-snippet]', (el) => { const m = el.querySelector('mark[data-hit]'); if (!m) return null; const a = el.getBoundingClientRect(), b = m.getBoundingClientRect(); return { ok: b.width > 0 && b.right <= a.right + 1, a: Math.round(a.right), b: Math.round(b.right) } }).catch(() => null)
    ok('찾은 말 노란 표시가 360px 한 줄 안에 다 보임', !!vis?.ok, JSON.stringify(vis))
    ok('다른 회사는 내용으로 안 찾음 (카드 없음)', !(await p.$('[data-chat-other-co]')) && !(await p.$('[data-chat-other-co-jump]')))
    const ib3b = await p.$$eval('[data-inbox-row] [data-chat-snippet] span', (s) => s.map((x) => x.textContent.trim()))
    ok("'찾은 말' 표시는 그대로", ib3b.includes('찾은 말'), JSON.stringify(ib3b))
    if (SHOTS) await p.locator('[data-inbox-row]').first().screenshot({ path: `${SHOTS}/664-row.png` }).catch(() => {})
    ok('360px 옆 밀림 없음 (내용 찾기)', await noSide(p))

    // ── 4. 셋째에만 있는 사람: 카드 줄 누르면 셋째로 바꾸고 그 대화 ──
    await go(p, '셋째만664')
    const r4 = await rows(p)
    ok('셋째에만 있는 사람 1줄 (안 읽음 1)', r4.length === 1 && r4[0].open === `/admin/chat/${W3}` && r4[0].unread === '안 읽음 1', JSON.stringify(r4))
    if (SHOTS) {
      await p.locator('main').screenshot({ path: `${SHOTS}/664-empty.png` }).catch(() => {})
    }
    await p.click('[data-chat-other-co-row] button')
    await p.waitForURL(new RegExp(`/admin/chat/${W3}`), { timeout: 15000 }).catch(() => {})
    ok('누르면 셋째로 바꾸고 그 대화가 열림', p.url().includes(`/admin/chat/${W3}`), p.url())
    const ck = (await p.context().cookies()).find((c) => c.name === 'hw_company')?.value
    ok('보는 회사가 셋째로 바뀜', ck === C3, ck)
    // 셋째를 보면: 둘째(내 대표 회사) 대화만 카드에
    await go(p, T)
    const r5 = await rows(p)
    ok('셋째에서 찾으면 카드엔 둘째 대화만 (셋째·넷째 없음)', r5.length === 1 && r5[0].company === C2 && r5[0].co.endsWith('둘째664') && r5[0].name === NAMES[W1], JSON.stringify(r5))
    await p.context().close()

    // ── 5. 한 회사만 맡은 K: 카드 없음 · 문의 줄 노란 표시는 보임 ──
    const pk = await mk(K, C3)
    await go(pk, T)
    ok('한 회사만 맡으면 카드·링크 없음', !(await pk.$('[data-chat-other-co]')) && !(await pk.$('[data-chat-other-co-jump]')))
    const ibk = await inbox(pk)
    ok('K 문의 줄 W1·W2 모두 노란 표시', ibk.length === 2 && ibk.every((x) => x.marks.includes(T)), JSON.stringify(ibk))
    // 찾지 않으면 노란 표시 없음
    await go(pk, '')
    ok('찾지 않으면 노란 표시 없음', (await pk.$$('[data-inbox-row] mark[data-hit]')).length === 0)
    await pk.context().close()

    // ── 6. 움직임 줄이기 ──
    const pr = await mk(N, C2, true)
    await go(pr, T)
    const red = [await anim(pr.locator('[data-chat-other-co]')), await anim(pr.locator('[data-chat-other-co-unread]').first()), await anim(pr.locator('[data-inbox-row] mark[data-hit]').first())]
    ok('움직임 줄이기면 카드·칩·노란 표시 움직임 없음', red.every((x) => x === 'none'), JSON.stringify(red))
    await pr.context().close()
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of msgs) await rest(`messages?id=eq.${x}`, 'DELETE')
    for (const w of [W1, W2, W3]) await rest(`messages?thread_user_id=eq.${w}`, 'DELETE')
    for (const u of [N, K, W1, W2, W3]) { await rest(`company_members?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    for (const c of [C2, C3, C4]) { await rest(`audit_logs?company_id=eq.${c}`, 'DELETE'); await rest(`companies?id=eq.${c}`, 'DELETE') }
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
