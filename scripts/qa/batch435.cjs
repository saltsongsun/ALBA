// 묶음 435 (정기 개선 2026-11-29 10:36 KST)
// 기능 · 회사 간 자료 분리 점검 (여러 회사가 함께 쓰기)
//   · 최고 관리자가 아닌 관리자가 회사 확인·사용 중지를 몰래 보내도(서버 동작 직접 호출) 아무것도 안 바뀜 — 대조: 최고 관리자는 바뀜(되돌려 둠)
//   · 최고 관리자가 아닌 관리자는 회사 관리 화면에 못 들어감 (관리자 홈으로) · 다른 회사 이름이 안 보임
//   · 확인 전 회사 대표가 다른 회사 쿠키(hw_company)를 넣어도 자기 회사만 보임 (다른 회사 공고 제목 없음 · 확인 중 안내 그대로)
//   · '근무 종료 버튼 보냄 · 읽음 n/m': 같은 근무자가 다른 회사 공고에서 같은 안내를 받고 읽었어도 안 셈 → 우리 회사 것만 '읽음 0/1'
// 디자인 · 회사 관리를 여는 동안 그 화면 모양 (제목 · 노란 안내 · 회사 카드 둘 · 새 회사 만들기 = 카드 셋) · 360px 옆으로 안 밀림 · 다 열리면 실제 화면
// node scripts/qa/batch435.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C9 = '99999999-0000-4000-8000-000000043509'
const N = 'aaaaaaaa-0000-4000-8000-000000043501', U9 = 'aaaaaaaa-0000-4000-8000-000000043509'
const J9 = 'cccccccc-0000-4000-8000-000000043509'
const HEAD = '🏁 근무 종료 확인'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(11, 16)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || '') }
    },
    { id: idOf(file, name), args },
  )
const co = async (id) => (await rest(`companies?id=eq.${id}`))?.[0] ?? {}

;(async () => {
  // 오늘 00:00~00:01 근무가 끝난 뒤에 (자정 바로 뒤면 잠깐 기다림)
  const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
  while (kHM() < '00:05') await new Promise((r) => setTimeout(r, 15000))
  const today = kday(0)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const at = new Date(Date.now() - 3600e3).toISOString()
  // 확인 전 회사 C9 + 그 대표 U9 · 기본 회사의 보통 관리자 N
  await rest('companies', 'POST', { ...c1, id: C9, company_name: '확인전435', business_no: null, contact_phone: null, seal_image: null, verified: false, active: true, created_at: at })
  await rest('users', 'POST', { ...ua, id: U9, name: '새대표435', phone: '01043500009', is_super: false })
  await rest('company_members', 'POST', { company_id: C9, user_id: U9, role: 'owner', created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자435', phone: '01043500001', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: at })
  const [job] = await rest(`jobs?id=eq.${J}`)
  const jobTitle = job.title

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }

  // ── 1. 보통 관리자가 회사 확인·사용 중지를 몰래 보냄 → 안 바뀜 ──
  const n = await mk(N)
  await n.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok('준비: 서버 동작 id를 찾음', !!idOf('company', 'setCompanyVerified') && !!idOf('company', 'setCompanyActive'))
  const r1 = await call(n, 'company', 'setCompanyVerified', [C9, true])
  ok("보통 관리자 '회사 확인' 몰래 보냄 → 확인 안 됨 (관리자 홈으로 돌려보냄)", (await co(C9)).verified === false && r1.redirect.startsWith('/admin'), JSON.stringify(r1))
  const r2 = await call(n, 'company', 'setCompanyActive', [C9, false])
  ok("보통 관리자 '사용 중지' 몰래 보냄 → 그대로 사용 중", (await co(C9)).active === true, JSON.stringify(r2))
  await call(n, 'company', 'setCompanyActive', [C1, false])
  ok('자기 회사(기본 회사)도 보통 관리자는 못 멈춤', (await co(C1)).active !== false)

  // 대조: 최고 관리자는 바뀜 (그리고 되돌려 둠)
  const a = await mk(A)
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await call(a, 'company', 'setCompanyVerified', [C9, true])
  const v1 = (await co(C9)).verified
  await call(a, 'company', 'setCompanyVerified', [C9, false])
  ok('대조: 최고 관리자가 보내면 확인됨 (곧바로 되돌림)', v1 === true && (await co(C9)).verified === false, String(v1))

  // ── 2. 보통 관리자는 회사 관리 화면에 못 들어감 ──
  await n.goto(`${D}/admin/companies`, { waitUntil: 'networkidle' })
  const nHtml = await n.content()
  ok('보통 관리자: 회사 관리 → 관리자 홈으로 · 다른 회사 이름 안 보임', new URL(n.url()).pathname === '/admin' && !nHtml.includes('확인전435'), n.url())

  // ── 3. 확인 전 회사 대표가 다른 회사 쿠키를 넣어도 자기 회사만 ──
  const u = await mk(U9, { company: C1 })
  await u.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const uMain = await u.locator('main').innerText().catch(() => '')
  ok('다른 회사 쿠키를 넣어도 자기 회사 홈 (확인 중 안내 그대로 · 기본 회사 공고 없음)', (await u.locator('[data-unverified]').count()) === 1 && !uMain.includes(jobTitle), jobTitle)
  await u.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  ok('공고 목록에도 기본 회사 공고 없음', !(await u.locator('main').innerText().catch(() => '')).includes(jobTitle))
  ok('360px 옆으로 안 밀림', await noSide(u))

  // ── 4. '읽음 n/m': 다른 회사 이름으로 온 같은 안내는 안 셈 ──
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: '00:01:00', status: 'open' })
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: today, clock_in: new Date(Date.now() - 30 * 60e3).toISOString(), clock_out: null, sched_start: null, sched_end: null })
  const body = `${HEAD}\n일이 끝났으면 근무 종료를 눌러 주세요\n::b:clock-out::`
  const ours = new Date(Date.now() - 3 * 60e3).toISOString()
  await rest('messages', 'POST', { id: crypto.randomUUID(), thread_user_id: W, sender_id: A, from_admin: true, company_id: C1, job_id: J, read_at: null, body, created_at: ours })
  // 같은 근무자가 다른 회사(C9) 공고에서도 일함 → 그 회사가 같은 글을 보냄 · 읽음 · 더 늦게
  // (공고에 딸린 글의 회사는 DB가 공고 회사로 맞춤 — 가짜 DB도 같음 · '우리 공고 id + 남의 회사'인 글은 생길 수 없음)
  const { applications: _a, attendance: _b, ...jl } = job
  await rest('jobs', 'POST', { ...jl, id: J9, company_id: C9, company: { company_name: '확인전435' }, title: '남의행사435', created_by: U9, created_at: new Date().toISOString() })
  await rest('messages', 'POST', { id: crypto.randomUUID(), thread_user_id: W, sender_id: U9, from_admin: true, company_id: C9, job_id: J9, read_at: new Date().toISOString(), body, created_at: new Date(Date.now() - 60e3).toISOString() })
  const theirs = ((await rest(`messages?job_id=eq.${J9}`)) ?? []).filter((m) => m.from_admin && m.body === body)
  ok('준비: 다른 회사 글은 그 회사 이름으로 저장됨', theirs.length === 1 && theirs[0].company_id === C9, JSON.stringify(theirs.map((m) => m.company_id)))
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const card = a.locator(`#today-${J}`)
  const sent = one(await card.locator('[data-over-nudged]').innerText().catch(() => ''))
  const read = one(await card.locator('[data-over-read]').innerText().catch(() => ''))
  ok(`우리 회사가 보낸 시각만 '✓ ${hm(ours)} 근무 종료 버튼 보냄'`, sent === `✓ ${hm(ours)} 근무 종료 버튼 보냄`, sent)
  ok("다른 회사가 보낸 같은 안내의 읽음은 안 셈 → '· 읽음 0/1'", read === '· 읽음 0/1', read)
  ok('우리 관리자 홈 오늘 행사에 다른 회사 공고 없음', !(await a.locator('main').innerText().catch(() => '')).includes('남의행사435'))

  // ── 5. 디자인: 회사 관리를 여는 동안 그 화면 모양 ──
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await a.evaluate(() => window.next?.router?.prefetch('/admin/companies'))
  await a.waitForTimeout(800)
  const slow = async (route) => {
    const h = route.request().headers()
    if (h['rsc'] === '1' && !h['next-router-prefetch']) await new Promise((res) => setTimeout(res, 1500))
    await route.continue().catch(() => {})
  }
  await a.route('**/admin/companies**', slow)
  await a.evaluate(() => window.next?.router?.push('/admin/companies'))
  const sk = a.locator('[data-skeleton="companies"]')
  const shown = await sk.waitFor({ timeout: 1400 }).then(() => true, () => false)
  ok('여는 동안 회사 관리 모양 (회사 카드 둘 · 새 회사 만들기 = 카드 셋)', shown && (await sk.locator('.card').count()) === 3, `shown=${shown}`)
  ok('360px 옆으로 안 밀림 (불러오는 중)', await noSide(a))
  if (SHOTS && shown) await a.screenshot({ path: `${SHOTS}/435-companies-skeleton.png` })
  await a.getByRole('heading', { name: '회사 관리' }).waitFor({ timeout: 15000 }).catch(() => {})
  ok('다 열리면 실제 화면 (불러오기 모양은 사라짐)', (await a.getByRole('heading', { name: '회사 관리' }).count()) === 1 && (await sk.count()) === 0)
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/435-companies-loaded.png` })
  await a.unroute('**/admin/companies**')

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch435: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
