// 묶음 446 (정기 개선 2026-11-30 10:36 KST)
// 기능 · 회사 간 자료 분리 점검 3 (근무자 쪽): 우리 회사(C1) 공고에서만 일한 근무자가 다른 회사(C2) 자료에
//   · 후기: 다른 회사 공고 후기 화면은 '출근 기록이 있는 근무자만' · 몰래 보내기(서버 동작)도 막힘 · 후기가 안 생김
//     (대조: 일한 공고에는 후기를 남길 수 있음)
//   · 서류: 다른 회사 근무자의 서류 주소를 열면 없는 화면 (이름·서류 안 보임)
//   · 단체방: 다른 회사 공고 단체방은 없는 화면 · 글 몰래 보내기도 막힘 (대조: 자기 공고 단체방은 열림)
// 디자인 · '후기 남기기'를 여는 동안 그 화면 모양(제목 · 안내 · 별점·후기 칸 카드) — 예전: 일반 카드 둘 · 360px
// node scripts/qa/batch446.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000044602'
const J2 = 'cccccccc-0000-4000-8000-000000044602', Z = 'bbbbbbbb-0000-4000-8000-000000044609', DZ = 'dddddddd-0000-4000-8000-000000044609'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작을 폼과 함께 직접 보냄 (세 번째 인자가 폼 · 실제 화면이 보내는 모양 그대로: '0'=[인자…,'$K1'] + '_1_이름')
const callForm = (p, file, name, args, fields) =>
  p.evaluate(
    async ({ id, args, fields }) => {
      const body = new FormData()
      body.append('0', JSON.stringify([...args, '$K1']))
      for (const [k, v] of Object.entries(fields)) body.append(`_1_${k}`, v)
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component' }, body })
      return r.text()
    },
    { id: idOf(file, name), args, fields },
  )

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [job] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _b, ...jl } = job
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  const [doc] = await rest(`signed_docs?job_id=eq.${J}&user_id=eq.${W}&status=eq.pending`)
  const at = new Date(Date.now() - 3600e3).toISOString()
  // 다른 회사 C2 · 그 회사 공고 J2 · 그 공고에서 일한 근무자 Z (서류 · 단체방 글)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째446', verified: true, seal_image: null, created_at: at })
  await rest('jobs', 'POST', { ...jl, id: J2, company_id: C2, company: { company_name: '둘째446' }, title: '둘째행사446', created_at: at })
  await rest('users', 'POST', { ...uw, id: Z, name: '둘째근무자446', phone: '01044600009', attendance: [], ratings: [], created_at: '2026-01-01T00:00:00Z' })
  await rest('applications', 'POST', { id: crypto.randomUUID(), job_id: J2, user_id: Z, company_id: C2, status: 'approved', available_dates: null, created_at: at, job: { ...jl, id: J2, title: '둘째행사446' }, user: { id: Z, name: '둘째근무자446', phone: '01044600009' } })
  await rest('attendance', 'POST', { ...att, id: crypto.randomUUID(), job_id: J2, user_id: Z, company_id: C2 })
  await rest('signed_docs', 'POST', { ...doc, id: DZ, job_id: J2, user_id: Z, company_id: C2, title: '둘째계약서446', worker: { name: '둘째근무자446', phone: '01044600009', birth_date: '1990-01-01', address: '부산' } })
  await rest('job_chat', 'POST', { id: crypto.randomUUID(), job_id: J2, company_id: C2, sender_id: Z, body: '둘째방비밀446', created_at: at })

  const b = await chromium.launch()
  const errs = []
  const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
  await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
  await ctx.addCookies([{ name: 'alba_session', value: cookie(W), url: D }])
  const w = await ctx.newPage()
  w.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
  const go = async (p) => { await w.goto(`${D}${p}`, { waitUntil: 'networkidle' }); await w.waitForTimeout(250) }

  // ── 1. 후기 ──
  await go(`/me/review/${J2}`)
  ok("다른 회사 공고 후기 화면: '출근 기록이 있는 근무자만' · 쓰는 칸 없음", (await w.locator('[data-review-blocked]').count()) === 1 && (await w.locator('textarea').count()) === 0)
  ok('준비: 서버 동작 id', !!idOf('community', 'saveReview') && !!idOf('room', 'sendRoom'))
  const r1 = await callForm(w, 'community', 'saveReview', [J2, null], { rating: '5', body: '정말 좋았어요 최고예요' })
  ok("후기 몰래 보내기 → '이 공고에서 일한 근무자만' · 후기 안 생김", r1.includes('이 공고에서 일한 근무자만 후기를 쓸 수 있어요') && ((await rest(`company_reviews?job_id=eq.${J2}`)) ?? []).length === 0, r1.slice(-90))
  // 대조: 일한 공고에는 화면에서 그대로 후기를 남길 수 있음 (별 다섯 · 글 · 남기기)
  await go(`/me/review/${J}`)
  await w.locator('button[aria-label*="5"], [role=radio]').last().click().catch(() => {})
  await w.locator('textarea').fill('담당자가 친절했어요 좋아요')
  await w.getByRole('button', { name: '후기 남기기' }).click()
  await w.getByText(/후기를 남겼어요/).first().waitFor({ timeout: 10000 }).catch(() => {})
  ok('대조: 일한 공고에는 후기를 남길 수 있음', ((await rest(`company_reviews?job_id=eq.${J}&author_id=eq.${W}`)) ?? []).length === 1)

  // ── 2. 서류 ──
  await go(`/docs/${DZ}`)
  const dhtml = await w.content()
  ok('다른 회사 근무자의 서류 주소 → 없는 화면 (이름·서류 안 보임)', (await w.locator('[data-404]').count()) > 0 && !dhtml.includes('둘째근무자446') && !dhtml.includes('둘째계약서446'))

  // ── 3. 단체방 ──
  await go(`/me/chat/room/${J2}`)
  const rhtml = await w.content()
  ok('다른 회사 공고 단체방 → 없는 화면 (글 안 보임)', (await w.locator('[data-404]').count()) > 0 && !rhtml.includes('둘째방비밀446'))
  await go(`/me/chat/room/${J}`)
  ok('대조: 자기 공고 단체방은 열림', (await w.locator('[data-404]').count()) === 0 && (await w.locator('textarea, [contenteditable]').count()) > 0)
  const r3 = await callForm(w, 'room', 'sendRoom', [J2, null], { body: '끼어들기446' })
  ok("단체방 글 몰래 보내기 → '들어갈 수 없어요' · 글 안 생김", r3.includes('이 단체방에 들어갈 수 없어요') && !((await rest(`job_chat?job_id=eq.${J2}`)) ?? []).some((m) => (m.body ?? '').includes('끼어들기446')), r3.slice(-90))

  // ── 4. 디자인: 후기 남기기를 여는 동안 그 화면 모양 ──
  await rest(`company_reviews?job_id=eq.${J}&author_id=eq.${W}`, 'DELETE')
  await go('/me/history')
  await w.evaluate((j) => window.next?.router?.prefetch(`/me/review/${j}`), J)
  await w.waitForTimeout(800)
  await w.route(`**/me/review/${J}**`, async (route) => {
    const h = route.request().headers()
    if (h['rsc'] === '1' && !h['next-router-prefetch']) await new Promise((res) => setTimeout(res, 1500))
    await route.continue().catch(() => {})
  })
  await w.evaluate((j) => window.next?.router?.push(`/me/review/${j}`), J)
  const sk = w.locator('[data-skeleton="review"]')
  const shown = await sk.waitFor({ timeout: 1400 }).then(() => true, () => false)
  ok('여는 동안 후기 남기기 모양 (별점·후기 칸 카드 하나 · 별 다섯)', shown && (await sk.locator('.card').count()) === 1 && (await sk.locator('.card .rounded-full.size-10').count()) === 5, `shown=${shown}`)
  ok('360px 옆으로 안 밀림 (불러오는 중)', await noSide(w))
  if (SHOTS && shown) await w.screenshot({ path: `${SHOTS}/446-review-skeleton.png` })
  await w.locator('textarea').waitFor({ timeout: 15000 }).catch(() => {})
  ok('다 열리면 실제 화면 (불러오기 모양은 사라짐)', (await w.locator('textarea').count()) === 1 && (await sk.count()) === 0)
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/446-review-loaded.png` })
  await w.unroute(`**/me/review/${J}**`)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch446: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
