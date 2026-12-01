// 묶음 460 (정기 개선 2026-12-01 23:36 KST)
// 기능 · 관리자 현장 운영 (연락): 근무자가 '어디로 가요? · 몇 시까지? · 뭐 입어요? · 준비물?'을 물으면
//   그 공고에 적힌 대로 답장 제안 (예: '집결 장소: 촉석문 앞 운영본부 천막 · 12/1(화) 09:00 시작 · 복장: 검은 바지 · 운동화') — 한 번 눌러 답장
//   · 물어본 것만 · 공고에 없는 칸(준비물 등)은 넣지 않음 · 이미 답했으면(대화 끝이 담당자 글) 제안 없음 · 정산 문의 답장이 있으면 그쪽 먼저
//   · 이 회사 공고만 읽음 (다른 회사 관리자 화면엔 안 보임)
// 디자인 · 제안 위에 '📌 공고에 적힌 대로' 한마디 (0.25초 올라옴 · 움직임 줄이기면 없음) · 짧아도 위 한 줄 버튼으로 · 360px
// node scripts/qa/batch460.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000046002', M = 'aaaaaaaa-0000-4000-8000-000000046002'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
let mid = 46000
const ask = (body, min = 0) =>
  rest('messages', 'POST', { id: ++mid, thread_user_id: W, sender_id: W, from_admin: false, company_id: C1, job_id: J, body, read_at: null, created_at: new Date(Date.now() - min * 60e3).toISOString(), job: { id: J, title: '경상남도 생활체육대축전 행사장 안내 스태프' }, sender: { name: '근무자' }, user: { id: W, name: '근무자', phone: '01033334444' } })

;(async () => {
  await rest(`jobs?id=eq.${J}`, 'PATCH', { meeting_point: '촉석문 앞 운영본부 천막', dress_code: '검은 바지 · 운동화', supplies: null })
  const [j] = await rest(`jobs?id=eq.${J}`)
  await ask('내일 몇 시까지 어디로 가면 돼요? 복장은요?')

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const lead = (p) => p.locator('[data-quick-lead]')
  const note = (p) => p.locator('[data-quick-lead-note]')

  // ── 1. 장소·시간·복장 문의 → 공고에 적힌 대로 ──
  const a = await page(A)
  await a.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  const t = one(await lead(a).innerText().catch(() => ''))
  const hm = (j.start_time ?? '').slice(0, 5)
  ok(`제안: '집결 장소: 촉석문 앞 운영본부 천막 · … ${hm} 시작 · 복장: 검은 바지 · 운동화' (준비물은 공고에 없어 빠짐)`, t.startsWith('집결 장소: 촉석문 앞 운영본부 천막 · ') && t.includes(`${hm} 시작`) && t.endsWith('복장: 검은 바지 · 운동화') && !t.includes('준비물'), t)
  ok("위에 '공고에 적힌 대로' 한마디", one(await note(a).innerText().catch(() => '')) === '공고에 적힌 대로')
  const an = await note(a).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok('한마디 0.25초 올라옴', an[0] === 'rise' && an[1] === '0.25s', JSON.stringify(an))
  ok('기존 빠른 답장 칩은 그대로 (확인했습니다.)', (await a.locator('[data-quick-replies] button', { hasText: '확인했습니다.' }).count()) === 1)
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) {
    await lead(a).scrollIntoViewIfNeeded().catch(() => {})
    await a.screenshot({ path: `${SHOTS}/460-chat-info-reply.png` }).catch(() => {})
  }
  await lead(a).click()
  const typed = await a.locator('textarea').first().inputValue()
  ok('누르면 입력 칸에 그대로 · ✓ 표시', typed === t && (await lead(a).getAttribute('data-quick-on')) === '', typed)

  // ── 2. 보내면(이미 답함) 제안 없음 ──
  await a.getByRole('button', { name: '보내기', exact: true }).click()
  for (let i = 0; i < 20 && !((await rest(`messages?thread_user_id=eq.${W}`)) ?? []).some((m) => m.from_admin && m.body === t); i++) await a.waitForTimeout(300)
  ok('답장이 대화에 들어감', ((await rest(`messages?thread_user_id=eq.${W}`)) ?? []).some((m) => m.from_admin && m.body === t))
  await a.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  ok('이미 답했으면 제안·한마디 없음', (await note(a).count()) === 0 && !one(await lead(a).innerText().catch(() => '')).startsWith('집결 장소'))

  // ── 3. 물어본 것만: 준비물만 물었는데 공고에 준비물이 없으면 제안 없음 · 시간만 물으면 시간만 ──
  await ask('준비물 있나요?')
  await a.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  ok('준비물이 공고에 없으면 제안 없음', (await note(a).count()) === 0)
  await ask('몇 시까지 가면 돼요?')
  await a.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  const t3 = one(await lead(a).innerText().catch(() => ''))
  ok(`시간만 물으면 '… ${hm} 시작'만 (장소·복장 없음)`, t3.endsWith(`${hm} 시작`) && !t3.includes('집결') && !t3.includes('복장') && (await note(a).count()) === 1, t3)

  // ── 4. 정산 문의면 정산 답장이 먼저 (공고 정보 제안 없음) ──
  await ask('급여는 언제 들어와요? 어디서 확인해요?')
  await a.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  ok('정산 문의: 공고 정보 한마디 없음 (정산 답장 쪽)', (await note(a).count()) === 0 && !one(await lead(a).innerText().catch(() => '')).startsWith('집결'), one(await lead(a).innerText().catch(() => '')))

  // ── 5. 다른 회사 관리자에게는 우리 공고 정보가 안 보임 ──
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째460', seal_image: null })
  const [ua] = await rest(`users?id=eq.${A}`)
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표460', phone: '01046000002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: new Date().toISOString() })
  await ask('어디로 가면 돼요?')
  const m = await page(M)
  await m.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  const mb = await m.locator('body').innerText()
  ok('다른 회사 대표 화면: 우리 집결 장소·제안 없음', !mb.includes('촉석문 앞 운영본부 천막') && (await note(m).count()) === 0)

  // ── 6. 움직임 줄이기 ──
  const r = await page(A, { reducedMotion: 'reduce' })
  await r.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
  const ra = await note(r).evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 한마디 움직임 없음 (제안은 그대로)', ra === 'none' && one(await lead(r).innerText().catch(() => '')).startsWith('집결 장소: 촉석문'), ra)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch460: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
