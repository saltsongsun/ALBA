// 묶음 591 (정기 개선 2026-12-18 06:35 KST) — 회사 분리 점검 40 (대화 버튼 '이미 한 일')
// · 계좌 '✓ 등록함'은 그 회사에 지원했거나 소속된 사람만 — 다른 회사(C2)에 문의만 보낸 사람은 계좌를 등록했어도 '버튼' 그대로
//   - 대조: 그 사람이 C2 공고에 지원하면 '✓ 등록함'
// · C2 관리자가 C1에만 있는 근무자 대화를 열어도 C1 글·버튼·'✓' 없음
// · 두 회사 모두에 있는 근무자: C2 대화엔 C2 글만 · '✓'도 C2 자료로만 (C1에서 다 한 서명은 안 셈)
// · 근무자가 버튼 모양 글(::b:sign::)을 보내도 버튼·'✓'로 안 보임 (담당자·근무자 화면 모두)
// · 근무자가 관계없는 회사(C3)를 ?co=로 열어도 C3의 다른 사람 대화·'✓' 없음 · 다른 근무자의 대화도 안 보임
// · C2 문의함에 C1에만 있는 근무자 이름 없음
// · 360px 옆으로 안 밀림 · 자바스크립트 오류 없음
// node scripts/qa/batch591.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5910000 + n).toString(16).padStart(12, '0')}`
const W2 = id('bbbbbbbb', 2), W3 = id('bbbbbbbb', 3), W4 = id('bbbbbbbb', 4)
const C2 = id('99999999', 1), A2 = id('aaaaaaaa', 1), J2 = id('cccccccc', 2)
const C3 = id('99999999', 3), A3 = id('aaaaaaaa', 3)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const today = kday(0), tomorrow = kday(1)
  const at = new Date(Date.now() - 60 * 60e3).toISOString()
  const ago = (m) => new Date(Date.now() - m * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const { applications: _a, attendance: _t, ...jb } = base
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const [wApp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const docT = (await rest(`signed_docs?user_id=eq.${W}`))[0]
  // W: C1 서류 모두 서명 · 사진·계좌 있음 / C2 서류는 서명 안 함
  await rest(`users?id=eq.${W}`, 'PATCH', { photo_at: at, bank_account_enc: 'qa-placeholder' })
  await rest(`signed_docs?user_id=eq.${W}&company_id=eq.${C1}`, 'PATCH', { status: 'signed', signed_at: at })
  // 회사 C2 (관리자 A2) · C3 (관리자 A3)
  for (const [co, adm, name, code, ph] of [[C2, A2, '둘째회사오구일', 'ZZZZ5911', '01059100098'], [C3, A3, '셋째회사오구일', 'ZZZZ5913', '01059100099']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, join_code: code, created_at: at })
    await rest('users', 'POST', { ...ua, id: adm, name: `${name}관리자`, phone: ph, is_super: false, created_at: at })
    await rest('company_members', 'POST', { company_id: co, user_id: adm, role: 'owner', created_at: at })
  }
  await rest('jobs', 'POST', { ...jb, id: J2, company_id: C2, company: { company_name: '둘째회사오구일' }, title: '둘째회사 행사591', start_date: tomorrow, end_date: tomorrow, start_time: '09:00:00', end_time: '18:00:00', created_at: at })
  const c2App = (n, u) => ({ ...wApp, id: id('eeeeeeee', n), job_id: J2, job: { ...wApp.job, id: J2, company_id: C2, title: '둘째회사 행사591', start_date: tomorrow, end_date: tomorrow }, user_id: u, company_id: C2, status: 'approved', available_dates: null, created_at: at, decided_at: at })
  await rest('applications', 'POST', c2App(1, W))
  await rest('signed_docs', 'POST', { ...docT, id: id('dddddddd', 1), job_id: J2, company_id: C2, user_id: W, title: '둘째회사 계약서591', status: 'pending', signed_at: null, created_at: at })
  // W2: C1에만 지원 / W3: C2에 문의만 (지원 없음 · 계좌·사진 있음) / W4: C3에만
  await rest('users', 'POST', { ...ub, id: W2, name: '일회사만오구일', phone: '01059100002', photo_at: at, bank_account_enc: 'qa-placeholder', created_at: at })
  await rest('applications', 'POST', { ...wApp, id: id('eeeeeeee', 2), user_id: W2, status: 'approved', available_dates: null, created_at: at, decided_at: at })
  await rest('users', 'POST', { ...ub, id: W3, name: '문의만오구일', phone: '01059100003', photo_at: at, bank_account_enc: 'qa-placeholder', created_at: at })
  await rest('users', 'POST', { ...ub, id: W4, name: '셋째만오구일', phone: '01059100004', photo_at: null, bank_account_enc: null, created_at: at })

  let mid = 5910000
  // 가짜 DB는 문의함 목록에 쓸 근무자 정보(user)를 글에 같이 담아 둠
  const NM = { [W]: uw.name, [W2]: '일회사만오구일', [W3]: '문의만오구일', [W4]: '셋째만오구일' }
  const msg = (u, body, { co = C1, mins = 5, admin = A, name = '담당자591' } = {}) => ({ id: ++mid, thread_user_id: u, sender_id: admin ?? u, from_admin: !!admin, job_id: null, company_id: co, body, read_at: null, created_at: ago(mins), user: { id: u, name: NM[u], phone: '', photo_at: null, member_type: 'worker' }, ...(admin ? { sender: { name } } : {}) })
  const C1TXT = '일회사 안내591 계좌·서류 확인'
  await rest('messages', 'POST', msg(W, `${C1TXT}\n::b:account::\n::b:sign::`, { mins: 9 }))
  await rest('messages', 'POST', msg(W2, `${C1TXT}\n::b:account::\n::b:sign::`, { mins: 9 }))
  // 근무자가 버튼 모양 글을 보냄 (C1)
  await rest('messages', 'POST', msg(W, '궁금해요591\n::b:sign::', { mins: 8, admin: null }))
  await rest('messages', 'POST', msg(W, '둘째 안내591\n::b:account::\n::b:sign::', { co: C2, admin: A2, name: '둘째관리자591', mins: 7 }))
  await rest('messages', 'POST', msg(W3, '공고 문의드려요591', { co: C2, admin: null, mins: 7 }))
  await rest('messages', 'POST', msg(W3, '계좌를 등록해 주세요\n::b:account::\n::b:photo::', { co: C2, admin: A2, name: '둘째관리자591', mins: 6 }))
  const C3TXT = '셋째회사 비밀안내591'
  await rest('messages', 'POST', msg(W4, `${C3TXT}\n::b:photo::`, { co: C3, admin: A3, name: '셋째관리자591', mins: 6 }))

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, path) => { const r = await p.goto(D + path); await p.waitForLoadState('networkidle').catch(() => {}); return r?.status() ?? 0 }
  const btn = (p, k) => p.locator(`[data-chat-button="${k}"]`).last()
  const doneTag = async (p, k) => one(await btn(p, k).locator('[data-chat-done]').innerText().catch(() => ''))
  const body = async (p) => one(await p.locator('body').innerText().catch(() => ''))

  try {
    // ── 1. C2에 문의만 보낸 W3: 계좌 등록돼 있어도 C2 화면엔 '버튼' 그대로
    const c = await mk(A2, { company: C2 })
    await open(c, `/admin/chat/${W3}`)
    await btn(c, 'account').waitFor({ timeout: 15000 }).catch(() => {})
    ok("문의만 보낸 사람: 계좌 '버튼' 그대로 (✓ 등록함 없음)", (await btn(c, 'account').count()) === 1 && (await btn(c, 'account').locator('[data-chat-done]').count()) === 0 && /버튼$/.test(one(await btn(c, 'account').innerText().catch(() => ''))))
    ok('360px 옆으로 안 밀림 (C2 · 문의만)', await noSide(c))
    if (SHOTS) await c.screenshot({ path: `${SHOTS}/591-inquiry-only.png` }).catch(() => {})
    // 대조: C2 공고에 지원하면 '✓ 등록함'
    await rest('applications', 'POST', c2App(3, W3))
    await open(c, `/admin/chat/${W3}`)
    await btn(c, 'account').waitFor({ timeout: 15000 }).catch(() => {})
    ok("대조: C2에 지원하면 '✓ 등록함'", (await doneTag(c, 'account')) === '✓ 등록함', await doneTag(c, 'account'))

    // ── 2. C2 관리자가 C1에만 있는 W2 대화를 열면: C1 글·버튼·✓ 없음
    const st = await open(c, `/admin/chat/${W2}`)
    const t2 = await body(c)
    ok('C2 → C1에만 있는 근무자: C1 안내 글·버튼·✓ 없음', !t2.includes(C1TXT) && (await c.locator('[data-chat-button]').count()) === 0 && (await c.locator('[data-chat-done]').count()) === 0, `status ${st}`)
    ok("C2 → C1에만 있는 근무자: 이름도 안 보임", !t2.includes('일회사만오구일'))

    // ── 3. 두 회사 모두에 있는 W: C2 대화엔 C2 글만 · 서명 ✓는 C2 자료로 (C1에서 다 한 서명은 안 셈) · 계좌는 '✓ 등록함'
    await open(c, `/admin/chat/${W}`)
    await btn(c, 'sign').waitFor({ timeout: 15000 }).catch(() => {})
    const t3 = await body(c)
    ok('C2 대화: C1 안내 글·근무자의 C1 글 안 보임', !t3.includes(C1TXT) && !t3.includes('궁금해요591') && t3.includes('둘째 안내591'))
    ok("C2 대화: 서명 '버튼' (C2 서류 서명 안 함) · 계좌 '✓ 등록함'", (await btn(c, 'sign').locator('[data-chat-done]').count()) === 0 && (await doneTag(c, 'account')) === '✓ 등록함')
    const a = await mk(A)
    await open(a, `/admin/chat/${W}`)
    await btn(a, 'sign').waitFor({ timeout: 15000 }).catch(() => {})
    ok("C1 대화: 서명 '✓ 서명 끝' (C2 서명 안 한 서류는 안 셈) · C2 글 안 보임", (await doneTag(a, 'sign')) === '✓ 서명 끝' && !(await body(a)).includes('둘째 안내591'))

    // ── 4. 근무자가 보낸 버튼 모양 글은 버튼·✓로 안 보임
    ok('담당자 화면: 근무자 글의 ::b:sign::은 버튼 아님 (담당자가 보낸 2개만)', (await a.locator('[data-chat-button]').count()) === 2)
    const w = await mk(W)
    await open(w, `/me/chat?co=${C1}`)
    await btn(w, 'sign').waitFor({ timeout: 15000 }).catch(() => {})
    ok('근무자 화면: 내가 보낸 ::b:sign::은 버튼 아님 · 담당자 버튼만 ✓', (await w.locator('[data-chat-button]').count()) === 2 && (await w.locator('[data-chat-done]').count()) === 2)
    ok('360px 옆으로 안 밀림 (근무자)', await noSide(w))

    // ── 5. 관계없는 회사(C3)를 ?co=로 열어도 C3 다른 사람 대화·✓ 없음
    await open(w, `/me/chat?co=${C3}`)
    const t5 = await body(w)
    ok('W가 ?co=C3: C3 안내 글·버튼·✓ 없음', !t5.includes(C3TXT) && (await w.locator('[data-chat-button="photo"]').count()) === 0 && !t5.includes('셋째회사오구일관리자'))
    // 다른 근무자(W2) 화면엔 W의 C1 글·✓ 없음 (W2 자기 것만)
    const w2 = await mk(W2)
    await open(w2, `/me/chat?co=${C1}`)
    await btn(w2, 'sign').waitFor({ timeout: 15000 }).catch(() => {})
    const t6 = await body(w2)
    ok('W2 화면: W가 보낸 글 안 보임 · 내 버튼 2개만', !t6.includes('궁금해요591') && (await w2.locator('[data-chat-button]').count()) === 2)
    ok("W2: 서류가 하나도 없으니 서명은 '했어요' 아님 · 계좌는 '했어요'", (await btn(w2, 'sign').getAttribute('data-chat-done').catch(() => 'x')) === null && (await btn(w2, 'account').getAttribute('data-chat-done').catch(() => null)) !== null)

    // ── 6. C2 문의함: C1에만 있는 W2 · C3에만 있는 W4 이름 없음
    await open(c, '/admin/chat')
    const t7 = await body(c)
    ok('C2 문의함: 다른 회사 근무자 이름 없음', !t7.includes('일회사만오구일') && !t7.includes('셋째만오구일') && t7.includes('문의만오구일'))

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
