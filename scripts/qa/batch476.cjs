// 묶음 476 (정기 개선 2026-12-03 19:36 KST)
// 기능 · 여러 회사 (다른 회사 합류): 관리자 승인 기다리는 화면(/start/wait)
//   · 초록 '관리자로 승인됐어요'는 내 신청이 승인된 회사만 (예전: 원래 쓰던 회사까지 '승인됐어요' — A 회사 관리자가 B에 신청하면
//     'A 승인됐어요'가 뜨고, B가 거절해도 그대로) · 한 곳이면 누르면 그 회사 화면으로 바로 (회사가 바뀜)
//   · 원래 쓰던 회사는 회색 '내 회사 · ○○ 외 n곳 · 관리자 화면 →' (0.25초 올라옴)
//   · 받아들여지지 않은 신청 (지난 7일): '승인 안 됨 · 시각' + '다시 신청' · 다시 신청하면 사라짐 · 남의 기록·8일 전 기록은 안 보임
// 기능 · 회사 코드 넣기 미리보기: 이미 내 회사 코드면 '✓ 테스트 · 이미 관리자예요 · 관리자 화면 →',
//   이미 신청한 회사면 '⏳ 가을빛 · 이미 신청했어요 · 기다리는 화면 →' (신청을 누르기 전에) · 로그인 안 했으면 예전처럼 이름만
// node scripts/qa/batch476.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const C1 = '99999999-0000-4000-8000-000000000099'
// NB: 신청했다가 거절당하는 회사 · NA: 승인해 주는 회사 · NR: 8일 전/3일 전 거절 기록만 있는 회사
const NB = '99999999-0000-4000-8000-0000004760b1'
const NA = '99999999-0000-4000-8000-0000004760b2'
const NR = '99999999-0000-4000-8000-0000004760b3'
const NO = '99999999-0000-4000-8000-0000004760b4'
// U: C1 관리자(최고 관리자 아님) · U2: 소속 없는 새 관리자 계정 · O: NB·NA 대표
const U = 'aaaaaaaa-0000-4000-8000-000000047601'
const U2 = 'aaaaaaaa-0000-4000-8000-000000047602'
const O = 'aaaaaaaa-0000-4000-8000-000000047603'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const see = (p, t, ms = 8000) => p.getByText(t).first().waitFor({ timeout: ms }).then(() => true, () => false)
const kstMD = (ms) => { const d = new Date(ms + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}` }

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest(`companies?id=eq.${C1}`, 'PATCH', { join_code: 'TESTC1AB' })
  await rest('companies', 'POST', { ...c1, id: NB, company_name: '주식회사 가을빛', join_code: 'GAEUL234', verified: true, seal_image: null, created_at: '2026-10-10T00:00:00Z' })
  await rest('companies', 'POST', { ...c1, id: NA, company_name: '봄바람기획', join_code: 'BOMBA234', verified: true, seal_image: null, created_at: '2026-10-11T00:00:00Z' })
  await rest('companies', 'POST', { ...c1, id: NR, company_name: '겨울상회', join_code: 'GYEOU234', verified: true, seal_image: null, created_at: '2026-10-12T00:00:00Z' })
  await rest('companies', 'POST', { ...c1, id: NO, company_name: '여름상사', join_code: 'YEOREUM2', verified: true, seal_image: null, created_at: '2026-10-13T00:00:00Z' })
  await rest('users', 'POST', { id: U, role: 'admin', is_super: false, name: '정합류', phone: '01076761111', pin_hash: 'x', member_type: 'worker' })
  await rest('users', 'POST', { id: U2, role: 'admin', is_super: false, name: '한새로', phone: '01076762222', pin_hash: 'x', member_type: 'worker' })
  await rest('users', 'POST', { id: O, role: 'admin', is_super: false, name: '오대표', phone: '01076763333', pin_hash: 'x', member_type: 'worker' })
  await rest('company_members', 'POST', { company_id: C1, user_id: U, role: 'admin', created_at: new Date(Date.now() - 30 * 864e5).toISOString() })
  await rest('company_members', 'POST', { company_id: NB, user_id: O, role: 'owner' })
  await rest('company_members', 'POST', { company_id: NA, user_id: O, role: 'owner' })
  // U2: NR에 3일 전 거절 · NO에 8일 전 거절 (7일이 지나 안 보여야 함)
  await rest('audit_logs', 'POST', { actor_id: O, action: 'company.join_reject', target_user_id: U2, detail: null, ip: '1.1.1.1', company_id: NR, created_at: new Date(Date.now() - 3 * 864e5).toISOString() })
  await rest('audit_logs', 'POST', { actor_id: O, action: 'company.join_reject', target_user_id: U2, detail: null, ip: '1.1.1.1', company_id: NO, created_at: new Date(Date.now() - 8 * 864e5).toISOString() })

  const b = await chromium.launch()
  const errs = []
  const open = async (uid, path, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, deviceScaleFactor: SHOTS ? 2 : 1, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    return p
  }
  const twice = async (loc) => { await loc.click(); await loc.page().waitForTimeout(150); await loc.click() }
  const anim = (loc) => loc.evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration].join()).catch(() => '')

  // ── 1. C1 관리자 U: 신청 없이 기다리는 화면 → 초록 '승인됐어요' 없음 · 회색 '내 회사'
  const u = await open(U, '/start/wait')
  ok("신청 없음: 초록 '관리자로 승인됐어요' 안 보임 (예전엔 C1이 '승인됐어요')", (await u.locator('[data-join-approved]').count()) === 0 && !(await see(u, '관리자로 승인됐어요', 800)))
  const mine = u.locator('[data-wait-mine]')
  ok("회색 '내 회사 · 주식회사 테스트 · 관리자 화면 →'", (await mine.count()) === 1 && one(await mine.innerText().catch(() => '')) === '내 회사 주식회사 테스트 관리자 화면 →', one(await mine.innerText().catch(() => '')))
  ok('→ 관리자 화면 링크', (await mine.getAttribute('href')) === '/admin')
  ok('내 회사 줄 0.25초 올라옴', (await anim(mine)) === 'rise,0.25s', await anim(mine))
  ok("'다른 회사에도 합류하나요? 회사 코드 넣기' (내 회사가 있으면)", await see(u, '다른 회사에도 합류하나요?', 3000))

  // ── 2. 회사 코드 미리보기: 내 회사 코드 → '이미 관리자예요'
  await u.goto(`${D}/start?tab=join`, { waitUntil: 'networkidle' })
  await u.locator('#code').fill('TESTC1AB')
  const already = u.locator('[data-join-already]')
  await already.waitFor({ timeout: 8000 }).catch(() => {})
  ok("내 회사 코드: '✓ 테스트 · 이미 관리자예요 관리자 화면 →'", (await already.getAttribute('data-join-already').catch(() => '')) === 'mine' && one(await already.innerText().catch(() => '')) === '✓ 테스트 · 이미 관리자예요 관리자 화면 →', one(await already.innerText().catch(() => '')))
  ok('→ /admin 링크', (await already.locator('[data-join-already-go]').getAttribute('href').catch(() => '')) === '/admin')
  ok('길게 누르면 전체 회사 이름', (await already.locator('[title]').getAttribute('title').catch(() => '')) === '주식회사 테스트')
  ok('미리보기 0.25초 톡', (await anim(already)) === 'pop,0.25s', await anim(already))
  const fit = (loc) => loc.evaluate((el) => { const r = el.closest('p').getBoundingClientRect(); return [...el.querySelectorAll('*')].every((x) => x.getBoundingClientRect().right <= r.right + 1) && el.getClientRects().length === 1 && el.getBoundingClientRect().height < 30 }).catch(() => false)
  ok('360px: 한 줄 · 칸 밖으로 안 나감', await fit(already))
  if (SHOTS) await u.waitForTimeout(400), await u.locator('form section').first().screenshot({ path: `${SHOTS}/476-code-mine.png` }).catch(() => {})
  // 새 회사 코드 → 예전처럼 '✓ 주식회사 가을빛에 합류 신청해요'
  await u.locator('#code').fill('GAEUL234')
  await u.locator('[data-join-check="found"]').waitFor({ timeout: 8000 }).catch(() => {})
  await u.waitForTimeout(300)
  ok("처음 신청하는 회사: '✓ 주식회사 가을빛에 합류 신청해요' (그대로)", (await already.count()) === 0 && one(await u.locator('[data-join-company]').textContent().catch(() => '')) === '✓ 주식회사 가을빛에 합류 신청해요', one(await u.locator('[data-join-company]').textContent().catch(() => '')))
  await u.getByRole('button', { name: '관리자 가입 신청' }).click()
  await u.waitForURL(/\/start\/wait/, { timeout: 15000 }).catch(() => {})
  // ✏️ 정기 개선 2026-12-07 14:35: 승인 대기 화면에 불러오는 중 모양이 생겨 주소가 먼저 바뀜 → 모양이 사라질 때까지 기다림 (예전: 주소만 기다림)
  await u.locator('[data-skeleton="join-wait"]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {})
  ok('신청 → 기다리는 화면 · 가을빛 카드', (await u.locator(`[data-join-wait="${NB}"]`).count()) === 1)
  ok("가을빛을 기다리는 중에도 초록 '승인됐어요' 없음 · 회색 '내 회사'는 있음", (await u.locator('[data-join-approved]').count()) === 0 && (await u.locator('[data-wait-mine]').count()) === 1)
  ok('360px 옆으로 안 밀림 (기다리는 화면)', await noSide(u))
  if (SHOTS) await u.waitForTimeout(700), await u.screenshot({ path: `${SHOTS}/476-wait-pending.png` }).catch(() => {})
  // 이미 신청한 회사 코드 → '이미 신청했어요'
  await u.goto(`${D}/start?tab=join`, { waitUntil: 'networkidle' })
  await u.locator('#code').fill('GAEUL234')
  await already.waitFor({ timeout: 8000 }).catch(() => {})
  ok("이미 신청한 회사: '⏳ 가을빛 · 이미 신청했어요 기다리는 화면 →'", (await already.getAttribute('data-join-already').catch(() => '')) === 'asked' && one(await already.innerText().catch(() => '')) === '⏳ 가을빛 · 이미 신청했어요 기다리는 화면 →', one(await already.innerText().catch(() => '')))
  ok('→ /start/wait 링크', (await already.locator('[data-join-already-go]').getAttribute('href').catch(() => '')) === '/start/wait')
  ok('360px: 한 줄 · 칸 밖으로 안 나감 (이미 신청)', await fit(already))
  ok('360px 옆으로 안 밀림 (코드 넣기)', await noSide(u))

  // 로그인 안 한 사람: 이름만 (내 소속·신청은 알 수 없음)
  const anon = await open(null, '/start?tab=join')
  await anon.locator('#code').fill('TESTC1AB')
  await anon.locator('[data-join-check="found"]').waitFor({ timeout: 8000 }).catch(() => {})
  await anon.waitForTimeout(300)
  ok("로그인 안 함: '✓ 주식회사 테스트에 합류 신청해요' (예전 그대로)", (await anon.locator('[data-join-already]').count()) === 0 && one(await anon.locator('[data-join-company]').textContent().catch(() => '')) === '✓ 주식회사 테스트에 합류 신청해요', one(await anon.locator('[data-join-company]').textContent().catch(() => '')))

  // ── 3. 가을빛 대표 O가 거절 → U의 기다리는 화면에 '승인 안 됨'
  const o = await open(O, '/admin/settings', { company: NB })
  ok('대표: 가입 신청 1명 · 정합류', (await see(o, '가입 신청 1명')) && (await see(o, '정합류')))
  await twice(o.getByRole('button', { name: '거절' }).first())
  ok('거절 안내', await see(o, '정합류님의 신청을 거절했어요', 15000))
  await u.goto(`${D}/start/wait`, { waitUntil: 'networkidle' })
  const rej = u.locator(`[data-join-rejected="${NB}"]`)
  const rejText = one(await rej.innerText().catch(() => ''))
  ok("'가을빛 승인 안 됨 · 오늘 시각 다시 신청'", (await rej.count()) === 1 && /^✕ 가을빛 승인 안 됨 · \d{2}:\d{2} 다시 신청$/.test(rejText), rejText)
  ok("'다시 신청' → 회사 코드 넣기", (await rej.getByRole('link', { name: '다시 신청' }).getAttribute('href').catch(() => '')) === '/start?tab=join')
  ok("거절 뒤에도 초록 '승인됐어요' 없음 (예전: C1이 '승인됐어요')", (await u.locator('[data-join-approved]').count()) === 0 && !(await see(u, '관리자로 승인됐어요', 800)))
  ok('거절 카드 0.25초 올라옴', (await anim(rej)) === 'rise,0.25s', await anim(rej))
  const rejFit = await rej.evaluate((el) => [...el.querySelectorAll('.truncate')].every((s) => s.scrollWidth <= s.clientWidth + 1)).catch(() => false)
  ok('360px: 거절 카드 글이 안 잘림', rejFit)
  if (SHOTS) await u.waitForTimeout(700), await u.screenshot({ path: `${SHOTS}/476-wait-rejected.png` }).catch(() => {})

  // ── 4. 봄바람기획에 신청 → O가 승인 → 초록 '승인됐어요'는 봄바람기획만 · 누르면 그 회사 화면으로
  await u.goto(`${D}/start?tab=join&code=BOMBA234`, { waitUntil: 'networkidle' })
  await u.locator('[data-join-check="found"]').waitFor({ timeout: 8000 }).catch(() => {})
  await u.getByRole('button', { name: '관리자 가입 신청' }).click()
  await u.waitForURL(/\/start\/wait/, { timeout: 15000 }).catch(() => {})
  await o.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  // 회사를 봄바람기획으로
  await o.context().addCookies([{ name: 'hw_company', value: NA, url: D }])
  await o.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  await twice(o.getByRole('button', { name: '승인' }).first())
  ok('승인 안내', await see(o, '정합류님을 관리자로 승인했어요', 15000))
  await u.goto(`${D}/start/wait`, { waitUntil: 'networkidle' })
  const appr = u.locator('[data-join-approved]')
  ok("초록 '관리자로 승인됐어요 · 봄바람기획' (C1은 안 들어감)", (await appr.count()) === 1 && (await appr.getAttribute('data-join-approved')) === NA && one(await appr.innerText().catch(() => '')) === '✓ 관리자로 승인됐어요 봄바람기획 관리자 화면 →', one(await appr.innerText().catch(() => '')))
  ok("승인된 곳이 있으면 회색 '내 회사' 줄은 안 보임 (같은 말 두 번 안 함)", (await u.locator('[data-wait-mine]').count()) === 0)
  ok('가을빛 거절 기록은 그대로 (7일 안)', (await u.locator(`[data-join-rejected="${NB}"]`).count()) === 1)
  if (SHOTS) await u.waitForTimeout(700), await u.screenshot({ path: `${SHOTS}/476-wait-approved.png` }).catch(() => {})
  await appr.click()
  await u.waitForURL(/\/admin(\?|$)/, { timeout: 15000 }).catch(() => {})
  // 운영 설정이라 Secure 쿠키 → 주소를 빼고 전부 읽음
  const cks = await u.context().cookies()
  ok('누르면 봄바람기획 화면으로 바뀜 (회사 쿠키)', new URL(u.url()).pathname === '/admin' && cks.find((c) => c.name === 'hw_company')?.value === NA, u.url())
  ok("'봄바람기획 화면으로 바꿨어요' 안내", await see(u, '봄바람기획 화면으로 바꿨어요', 8000))

  // ── 5. 가을빛에 다시 신청 → '승인 안 됨' 줄 사라지고 기다리는 카드
  await u.goto(`${D}/start?tab=join&code=GAEUL234`, { waitUntil: 'networkidle' })
  await u.locator('[data-join-check="found"]').waitFor({ timeout: 8000 }).catch(() => {})
  await u.getByRole('button', { name: '관리자 가입 신청' }).click()
  await u.waitForURL(/\/start\/wait/, { timeout: 15000 }).catch(() => {})
  // ✏️ 정기 개선 2026-12-07 14:35: 불러오는 중 모양이 사라질 때까지 (위와 같은 까닭)
  await u.locator('[data-skeleton="join-wait"]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {})
  ok("다시 신청: 가을빛 '승인 안 됨' 사라지고 기다리는 카드", (await u.locator(`[data-join-rejected="${NB}"]`).count()) === 0 && (await u.locator(`[data-join-wait="${NB}"]`).count()) === 1)

  // ── 6. 소속 없는 U2: 3일 전 거절만 (8일 전은 안 보임) · 남의 기록(U의 가을빛) 안 보임 · '아직 소속된 회사가 없어요'
  const u2 = await open(U2, '/start/wait')
  const r2 = u2.locator('[data-join-rejected]')
  const r2Text = one(await r2.first().innerText().catch(() => ''))
  ok(`3일 전 거절: '겨울상회 승인 안 됨 · ${kstMD(Date.now() - 3 * 864e5)}'`, (await r2.count()) === 1 && (await r2.getAttribute('data-join-rejected')) === NR && r2Text === `✕ 겨울상회 승인 안 됨 · ${kstMD(Date.now() - 3 * 864e5)} 다시 신청`, r2Text)
  ok('8일 전 거절(여름상사)·남의 거절(가을빛)은 안 보임', (await u2.locator(`[data-join-rejected="${NO}"]`).count()) === 0 && (await u2.locator(`[data-join-rejected="${NB}"]`).count()) === 0)
  ok("'아직 소속된 회사가 없어요' 그대로 · 회색 '내 회사'·초록 없음", (await see(u2, '아직 소속된 회사가 없어요', 3000)) && (await u2.locator('[data-wait-mine]').count()) === 0 && (await u2.locator('[data-join-approved]').count()) === 0)
  ok('360px 옆으로 안 밀림 (소속 없음)', await noSide(u2))

  // ── 7. 움직임 줄이기: 올라오는 움직임 없음
  const still = await open(U2, '/start/wait', { reduce: true })
  ok('움직임 줄이기: 거절 카드 움직임 없음', (await still.locator('[data-join-rejected]').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '')) === 'none')
  // 두 회사 대표 O (가입 신청을 한 적 없음): '내 회사 · 주식회사 가을빛 외 1곳' · 움직임 없음
  const stillO = await open(O, '/start/wait', { reduce: true })
  const om = stillO.locator('[data-wait-mine]')
  ok("두 회사: '내 회사 주식회사 가을빛 외 1곳 관리자 화면 →'", one(await om.innerText().catch(() => '')) === '내 회사 주식회사 가을빛 외 1곳 관리자 화면 →', one(await om.innerText().catch(() => '')))
  ok('움직임 줄이기: 내 회사 줄 움직임 없음', (await om.evaluate((el) => getComputedStyle(el).animationName).catch(() => '')) === 'none')
  ok('두 회사 대표: 초록 승인 카드 없음', (await stillO.locator('[data-join-approved]').count()) === 0)

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})()
