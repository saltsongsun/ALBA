// 묶음 462 (정기 개선 2026-12-02 05:36 KST)
// 기능 · 근무자 휴대폰 사용성 (출근 준비 · 문의 줄이기): 회사 문의 화면 위에 '공고에 적힌 내 다음 근무 · 12/2(수) 09:00'
//   + 집결 · 복장 · 준비물 (적힌 것만) — '집결 장소가 어디인가요?'를 보내기 전에 바로 보게 · 누르면 그 공고
//   · 내 확정 근무만 (지원만 한 사람·적힌 게 없으면 없음) · 그 회사 근무만 (다른 회사 대화엔 그 회사 것)
// 디자인 · 카드 0.25초 올라옴 · 항목마다 한 줄 (길면 잘림) · 움직임 줄이기면 없음 · 360px
// 함께: batch305(대금 시트) 가짜 DB가 가끔 처음에 안 뜨던 것 → 한 번 더 띄움 (테스트만)
// node scripts/qa/batch462.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', AP = '33333333-0000-4000-8000-000000000011', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000046202', J2 = 'cccccccc-0000-4000-8000-000000046202'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const DOW = ['일', '월', '화', '수', '목', '금', '토']
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}(${DOW[new Date(`${d}T00:00:00Z`).getUTCDay()]})`
// 공고와 지원에 붙은 공고 모양을 함께 고침 (가짜 DB는 지원에 공고를 붙여 둠)
const patchJob = async (id, patch) => {
  await rest(`jobs?id=eq.${id}`, 'PATCH', patch)
  for (const a of (await rest(`applications?job_id=eq.${id}`)) ?? []) await rest(`applications?id=eq.${a.id}`, 'PATCH', { job: { ...a.job, ...patch } })
}

;(async () => {
  await patchJob(J, { meeting_point: '촉석문 앞 운영본부 천막', dress_code: '검은 바지 · 운동화', supplies: '신분증' })
  const [j] = await rest(`jobs?id=eq.${J}`)
  // 둘째 회사 · 모레 근무 (확정)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째462', seal_image: null })
  const { applications: _a, company: _c, ...base } = j
  const j2 = { ...base, id: J2, company_id: C2, company: { company_name: '둘째462' }, title: '둘째462 주차 안내', start_date: day(2), end_date: day(2), start_time: '07:30:00', meeting_point: '둘째 정문 앞', dress_code: null, supplies: null }
  await rest('jobs', 'POST', { ...j2, applications: [{ status: 'approved' }] })
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  await rest('applications', 'POST', { ...wa, id: '11111111-0000-4000-8000-000000046202', job_id: J2, company_id: C2, status: 'approved', available_dates: null, position: null, job: j2 })
  await rest('messages', 'POST', { id: 46201, thread_user_id: W, sender_id: W, from_admin: false, company_id: C2, job_id: null, body: '안녕하세요462', read_at: null, created_at: new Date().toISOString(), job: null, sender: { name: '근무자' }, user: { id: W, name: '근무자', phone: '01033334444' } })

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.setItem('photo-prompt-later', '1') } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const card = (p) => p.locator('[data-chat-next-facts]')
  const facts = (p) => card(p).locator('[data-chat-next-fact]').evaluateAll((els) => els.map((e) => [...e.children].map((c) => c.textContent.trim()).join(' ')))

  // ── 1. 주식회사 테스트 대화: 오늘 근무에 적힌 집결·복장·준비물 ──
  const w = await page(W)
  await w.goto(`${D}/me/chat?co=${C1}`, { waitUntil: 'networkidle' })
  const head = one(await card(w).locator('span').first().innerText().catch(() => ''))
  ok(`'공고에 적힌 내 다음 근무 · ${md(j.start_date)} ${j.start_time.slice(0, 5)}' · '공고 →' (그 공고로)`, head === `공고에 적힌 내 다음 근무 · ${md(j.start_date)} ${j.start_time.slice(0, 5)} 공고 →` && (await card(w).getAttribute('href')) === `/jobs/${J}`, head)
  const f1 = await facts(w)
  ok("집결 · 복장 · 준비물 세 줄", JSON.stringify(f1) === JSON.stringify(['집결 촉석문 앞 운영본부 천막', '복장 검은 바지 · 운동화', '준비물 신분증']), JSON.stringify(f1))
  const an = await card(w).evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok('카드 0.25초 올라옴', an[0] === 'rise' && an[1] === '0.25s', JSON.stringify(an))
  ok('360px 옆으로 안 밀림 · 항목마다 한 줄', (await noSide(w)) && (await card(w).locator('[data-chat-next-fact]').evaluateAll((els) => els.every((e) => e.getBoundingClientRect().height < 28))))
  ok('기존 빠른 답장은 그대로', (await w.locator('[data-quick-replies] button, [data-quick-lead]').count()) > 0)
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/462-chat-next-facts.png` }).catch(() => {})

  // ── 2. 적힌 것만 ──
  await patchJob(J, { supplies: null })
  await w.reload({ waitUntil: 'networkidle' })
  ok('준비물이 없으면 그 줄 없음', JSON.stringify(await facts(w)) === JSON.stringify(['집결 촉석문 앞 운영본부 천막', '복장 검은 바지 · 운동화']))

  // ── 3. 다른 회사 대화엔 그 회사 근무 ──
  await w.goto(`${D}/me/chat?co=${C2}`, { waitUntil: 'networkidle' })
  const h2 = one(await card(w).locator('span').first().innerText().catch(() => ''))
  ok(`둘째462 대화: '${md(day(2))} 07:30' · '집결 둘째 정문 앞'만 (주식회사 테스트 것은 안 섞임)`, h2.includes(`${md(day(2))} 07:30`) && JSON.stringify(await facts(w)) === JSON.stringify(['집결 둘째 정문 앞']) && (await card(w).getAttribute('href')) === `/jobs/${J2}`, h2)

  // ── 4. 지원만 한 사람 · 적힌 게 없으면 없음 ──
  const a = await page(AP)
  await a.goto(`${D}/me/chat?co=${C1}`, { waitUntil: 'networkidle' })
  ok('확정 전(지원만): 카드 없음', (await a.locator('h1, [data-chat-intro]').count()) > 0 && (await card(a).count()) === 0)
  await patchJob(J, { meeting_point: null, dress_code: null, supplies: null })
  await w.goto(`${D}/me/chat?co=${C1}`, { waitUntil: 'networkidle' })
  ok('공고에 집결·복장·준비물이 없으면 카드 없음', (await w.locator('[data-chat-intro]').count()) > 0 && (await card(w).count()) === 0)

  // ── 5. 움직임 줄이기 ──
  const r = await page(W, { reducedMotion: 'reduce' })
  await r.goto(`${D}/me/chat?co=${C2}`, { waitUntil: 'networkidle' })
  const ra = await card(r).evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
  ok('움직임 줄이기: 올라오지 않음 (카드는 그대로)', ra === 'none', ra)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch462: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
