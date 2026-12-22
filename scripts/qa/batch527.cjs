// 묶음 527 (정기 개선 2026-12-10 06:35 KST)
// 디자인 · 관리자 홈 '확인할 일' 합계 바로잡기
//   · '서식에 빠진 칸' 줄은 칸 수(예: 7칸) 대신 서식 1개로 셈 (사람·건과 칸을 그냥 더해 할 일이 부풀어 보이던 것)
//   · 합계 동그라미 색이 가장 급한 줄을 따라감 (빨강 줄 있으면 빨강 · 주황만 있으면 옅은 주황) · 바뀌면 0.2초 색 바뀜 · 톡 0.25초 그대로
//   · 움직임 줄이기면 톡·색 바뀜 없음 · 360px 옆으로 안 밀림
// 자료 분리 점검 27 (지난 회차 91~97 기능): 다른 회사만 맡은 관리자·다른 근무자에게
//   · 출퇴근 탭 '만 18세 미만' 칸 · 지원자 탭 '확정자 중 만 18세 미만' · 홈 '서식에 빠진 칸' · 서식 편집(빠진 칸 상자) · 서식 저장 뒤 '공고로 돌아가기'
//   · 근무자 서류 '계약서에 … 안 보여요' · 공고 지원 칸 '만 18세 미만' (내 생년월일만) — 남의 것이 안 보이고, 제 회사·본인에겐 그대로 (대조)
// node scripts/qa/batch527.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const DOC = 'dddddddd-0000-4000-8000-000000000004'
const APPLICANT = '33333333-0000-4000-8000-000000000011'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5270000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2)
const M1 = id('aaaaaaaa', 1), M2 = id('aaaaaaaa', 2), M3 = id('aaaaaaaa', 3), U3 = id('bbbbbbbb', 1)
const J2 = id('cccccccc', 1), J3 = id('cccccccc', 2), J4 = id('cccccccc', 3)
const T2 = id('ffffffff', 1), T3 = id('ffffffff', 2)
const DW = id('dddddddd', 1)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const SECRET_TITLE = '남의회사 비밀행사527', SECRET_TPL = '남의서식527', SECRET_BODY = '남의서식본문527'

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  // 저녁에 돌려도 같은 결과: 오늘 공고들을 23:59까지 (끝난 근무는 '서식에 빠진 칸'·출퇴근 칸에서 빠져서)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { end_time: '23:59:00' })
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [d1] = await rest(`signed_docs?id=eq.${DOC}`)
  const [tpl] = await rest(`doc_templates?id=eq.${d1.template_id}`)
  const birthW = uw?.birth_date ?? null
  // 만 16세 (올해 1월 2일생 기준 16년 전) · 다른 근무자(APPLICANT)는 어른 그대로
  const minorBirth = `${Number(kday().slice(0, 4)) - 16}-01-02`
  const setBirth = (u, b) => Promise.all([rest(`users?id=eq.${u}`, 'PATCH', { birth_date: b }), rest(`applications?user_id=eq.${u}`, 'GET').then(async (rows) => { for (const r of rows ?? []) if (r.user) await rest(`applications?id=eq.${r.id}`, 'PATCH', { user: { ...r.user, birth_date: b } }) })])
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const job = async (jid, co, coName, title, day, extra = {}) => {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName }, title, status: 'open', start_date: kday(day), end_date: kday(day), end_time: '23:59:00', applications: [], attendance: [], created_at: at, ...extra })
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const app = (n, jobRow, uid, name, status, birth) => rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: jobRow.id, user_id: uid, company_id: jobRow.company_id, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: jobRow, user: { id: uid, name, phone: '01000000000', birth_date: birth } })

  // 둘째 회사(C2): 오늘 공고 J2 — 근무자 W(만 16세) 확정 · 빠진 칸이 많은 계약서 서식 T2를 앱으로 받음 · W의 서명 전 서류 DW
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 남의오이칠', verified: true, join_code: 'ZZZZ5271', created_at: at })
  await rest('doc_templates', 'POST', { ...tpl, id: T2, company_id: C2, kind: 'contract', title: SECRET_TPL, body: `${SECRET_BODY} {{근로자명}}`, active: true, is_default: false })
  const j2 = await job(J2, C2, '주식회사 남의오이칠', SECRET_TITLE, 0, { required_docs: [T2], contract_method: 'app' })
  await app(1, j2, W, '근무자', 'approved', minorBirth)
  await app(2, j2, APPLICANT, '지원자', 'approved', null)
  await rest('signed_docs', 'POST', { ...d1, id: DW, job_id: J2, user_id: W, company_id: C2, template_id: T2, status: 'pending', signed_at: null, signature: null, created_at: at })
  // 둘째 회사 내일 공고 J3 (아무도 지원 안 함 — 지원 칸의 만 18세 미만 안내 확인용) · W는 지원해 둠 (남의 나이가 섞이지 않는지)
  const j3 = await job(J3, C2, '주식회사 남의오이칠', '남의회사 내일행사527', 1)
  await app(3, j3, W, '근무자', 'applied', minorBirth)
  // 셋째 회사(C3): 닷새 뒤 공고만 (오늘·내일 근무 없음) · 빠진 칸 서식 T3 → '확인할 일'이 주황 줄뿐
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '주식회사 셋째오이칠', verified: true, join_code: 'ZZZZ5272', created_at: at })
  await rest('doc_templates', 'POST', { ...tpl, id: T3, company_id: C3, kind: 'contract', title: '셋째서식527', body: '셋째서식본문527 {{근로자명}}', active: true, is_default: false })
  await job(J4, C3, '주식회사 셋째오이칠', '셋째회사 닷새뒤527', 5, { required_docs: [T3], contract_method: 'app', meeting_point: '정문' })
  // 회사마다 그 회사만 맡은 관리자 (최고 관리자 아님) · 지원 안 한 만 16세 근무자 U3
  await rest('users', 'POST', { ...ua, id: M1, name: '첫째대표527', phone: '01052700001', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: M1, role: 'owner', created_at: at })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘째대표527', phone: '01052700002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M2, role: 'owner', created_at: at })
  await rest('users', 'POST', { ...ua, id: M3, name: '셋째대표527', phone: '01052700003', is_super: false })
  await rest('company_members', 'POST', { company_id: C3, user_id: M3, role: 'owner', created_at: at })
  await rest('users', 'POST', { ...uw, id: U3, name: '새근무자527', phone: '01052700009', role: 'worker', is_super: false, birth_date: minorBirth, photo_at: at })
  const [uap] = await rest(`users?id=eq.${APPLICANT}`)
  const photoAp = uap?.photo_at ?? null
  await rest(`users?id=eq.${APPLICANT}`, 'PATCH', { photo_at: at })
  await setBirth(W, minorBirth)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    // ✏️ 사용자 요청 2026-12-22: 대시보드 '확인할 일'이 상황 버튼 4개로 묶여서 닫힌 상황의 줄은 안 보임 → 이 시험은 줄 내용을 보므로 상황을 모두 펼친 채로 봄 (묶음·버튼 자체는 batch620이 봄)
    //   예전: 이 줄 없음 (모든 줄이 한 목록으로 늘 보였음)
    await ctx.addInitScript(() => { const all = () => document.querySelectorAll('details[data-todo-sit]').forEach((d) => { if (d.hasAttribute('name')) d.removeAttribute('name'); if (!d.open) d.open = true }); new MutationObserver(all).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'name'] }) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }
  const go = async (p, path) => {
    const r = await p.goto(`${D}${path}`, { waitUntil: 'networkidle' }).catch(() => null)
    await p.waitForTimeout(300)
    return r?.status() ?? 0
  }
  const text = (p) => p.evaluate(() => document.body.innerText)
  const todoSum = (p) => p.locator('[data-todo]').evaluateAll((els) => els.reduce((t, el) => { const b = ([...el.querySelectorAll('b')].pop()?.textContent ?? '0').trim(); return t + (/칸$/.test(b) ? 1 : Number(b.replace(/\D/g, '') || 0)) }, 0))
  const total = (p) => p.locator('[data-todo-total]')

  // ── 1. 디자인: 합계 바로잡기 (둘째 회사 홈 — 빨강 줄 있음) ──
  const m2 = await mk(M2)
  await go(m2, '/admin')
  const gap2 = m2.locator(`[data-todo="tplgap-${T2}"]`)
  ok("대조: 둘째 회사 홈에 제 서식 '서식에 꼭 넣을 칸 없음'", (await gap2.count()) === 1, one(await gap2.innerText().catch(() => '')))
  const gapN = Number(one(await gap2.locator('b').last().innerText().catch(() => '0')).replace(/\D/g, ''))
  ok('줄에는 빠진 칸 수 그대로 (n칸)', gapN >= 5 && /칸$/.test(one(await gap2.locator('b').last().innerText().catch(() => ''))), String(gapN))
  const t2 = Number(one(await total(m2).innerText().catch(() => '0')))
  const s2 = await todoSum(m2)
  ok('합계 = 줄 숫자 더한 값, 서식 칸 줄은 1 (칸 수로 안 부풀림)', t2 === s2 && t2 < s2 - 1 + gapN, `${t2} / ${s2} / 칸 ${gapN}`)
  ok('오늘 근무 확정자가 있는 서식 줄은 빨강 → 합계도 빨강', (await total(m2).getAttribute('data-todo-total-tone')) === 'rose' && ((await total(m2).getAttribute('class')) ?? '').includes('bg-rose-500'))
  ok('합계에 마우스를 올리면 셈 방법 (서식 1개로 셌어요)', ((await total(m2).getAttribute('title')) ?? '').includes('서식 1개로 셌어요'), await total(m2).getAttribute('title'))
  const motion = await total(m2).evaluate((el) => { const s = getComputedStyle(el); return [s.animationName, s.animationDuration, s.transitionProperty.includes('color') || s.transitionProperty === 'all', s.transitionDuration] })
  ok('합계 톡 0.25초 그대로 · 색 바뀜 0.2초', motion[0] === 'pop' && motion[1] === '0.25s' && motion[2] && motion[3].split(',')[0].trim() === '0.2s', JSON.stringify(motion))
  ok('360px 옆으로 안 밀림 (둘째 회사 홈)', await noSide(m2))
  if (SHOTS) await m2.locator('[data-todo-total]').locator('xpath=ancestor::section[1]').screenshot({ path: `${SHOTS}/527-todo-rose.png` }).catch(() => {})

  // 셋째 회사 홈 — 빨강 줄 없음 (닷새 뒤 공고의 서식만) → 옅은 주황 합계
  const m3 = await mk(M3)
  await go(m3, '/admin')
  const gap3 = m3.locator(`[data-todo="tplgap-${T3}"]`)
  ok("셋째 회사: '서식에 꼭 넣을 칸 없음' 줄은 주황", (await gap3.count()) === 1 && ((await gap3.locator('b').last().getAttribute('class')) ?? '').includes('text-amber-700'), one(await gap3.innerText().catch(() => '')))
  const rows3 = await m3.locator('[data-todo] b:last-of-type').evaluateAll((els) => els.map((e) => e.className))
  const rose3 = await m3.locator('[data-todo]').evaluateAll((els) => els.filter((el) => ([...el.querySelectorAll('b')].pop()?.className ?? '').includes('text-rose-600')).length)
  ok('빨강 줄이 없으면 합계는 옅은 주황 (빨강 아님)', rose3 === 0 && (await total(m3).getAttribute('data-todo-total-tone')) === 'amber' && ((await total(m3).getAttribute('class')) ?? '').includes('bg-amber-100') && !((await total(m3).getAttribute('class')) ?? '').includes('bg-rose-500'), `${rose3} ${rows3.length}`)
  ok('셋째 회사 합계 = 줄 숫자 더한 값 (서식 칸 줄은 1)', Number(one(await total(m3).innerText())) === (await todoSum(m3)), `${await total(m3).innerText()} / ${await todoSum(m3)}`)
  if (SHOTS) await m3.locator('[data-todo-total]').locator('xpath=ancestor::section[1]').screenshot({ path: `${SHOTS}/527-todo-amber.png` }).catch(() => {})
  ok('셋째 회사 홈에 다른 회사 서식·공고 없음', !(await text(m3)).includes(SECRET_TPL) && !(await text(m3)).includes(SECRET_TITLE))

  // 움직임 줄이기: 톡·색 바뀜 없음
  const m2r = await mk(M2, { reduce: true })
  await go(m2r, '/admin')
  const rm = await total(m2r).evaluate((el) => { const s = getComputedStyle(el); return [parseFloat(s.animationDuration) || 0, s.transitionProperty, parseFloat(s.transitionDuration) || 0] })
  ok('움직임 줄이기: 합계 톡·색 바뀜 없음', rm[0] < 0.05 && (rm[1] === 'none' || rm[2] < 0.05), JSON.stringify(rm))

  // ── 2. 자료 분리: 첫째 회사만 맡은 관리자(M1) ──
  const m1 = await mk(M1)
  await go(m1, '/admin')
  const home1 = await text(m1)
  ok('M1 홈: 둘째 회사 서식 줄 없음', (await m1.locator(`[data-todo="tplgap-${T2}"]`).count()) === 0 && !home1.includes(SECRET_TPL))
  ok('M1 홈: 둘째 회사 공고 이름 없음', !home1.includes(SECRET_TITLE) && !home1.includes('남의회사 내일행사527'))
  if (await total(m1).count()) ok('M1 홈 합계도 같은 셈', Number(one(await total(m1).innerText())) === (await todoSum(m1)))
  // 둘째 회사 공고의 출퇴근·지원자 탭 (만 18세 미만 칸)
  const st1 = await go(m1, `/admin/jobs/${J2}?tab=att`)
  const att1 = await text(m1)
  ok('M1 → 둘째 회사 공고 출퇴근 탭: 만 18세 미만 칸 없음', (await m1.locator('[data-att-minor]').count()) === 0 && (await m1.locator('[data-att-minor-badge]').count()) === 0, `status ${st1}`)
  ok('M1 → 둘째 회사 공고: 공고 이름·나이 안 보임', !att1.includes(SECRET_TITLE) && !/만 1[0-7]세/.test(att1))
  await go(m1, `/admin/jobs/${J2}?tab=apps`)
  ok('M1 → 둘째 회사 공고 지원자 탭: 만 18세 미만 칩 없음', (await m1.locator('[data-apps-minor]').count()) === 0 && !(await text(m1)).includes(SECRET_TITLE))
  // 둘째 회사 서식 편집 (빠진 칸 상자)
  const st2 = await go(m1, `/admin/docs/${T2}?need=1&job=${J2}`)
  const ed1 = await text(m1)
  ok('M1 → 둘째 회사 서식 편집: 서식 이름·본문·빠진 칸 상자 안 보임', !ed1.includes(SECRET_TPL) && !(await m1.content()).includes(SECRET_BODY) && (await m1.locator('[data-tpl-needs]').count()) === 0, `status ${st2}`)

  // ── 3. 대조: 둘째 회사 관리자(M2)는 제 공고에서 그대로 ──
  await go(m2, `/admin/jobs/${J2}?tab=att`)
  ok('대조: M2 출퇴근 탭에 만 18세 미만 칸', (await m2.locator('[data-att-minor]').count()) === 1, one(await m2.locator('[data-att-minor]').innerText().catch(() => '')).slice(0, 60))
  await go(m2, `/admin/jobs/${J2}?tab=apps`)
  ok("대조: M2 지원자 탭에 '확정자 중 만 18세 미만'", (await m2.locator('[data-apps-minor]').count()) === 1)

  // ── 4. 서식 저장 뒤 돌아가기: 다른 회사 공고 번호를 넣으면 그 공고로 안 감 (서버가 회사 확인) ──
  await go(m2, `/admin/docs/${T2}?need=1&job=${J}`)
  const ed2 = await text(m2)
  ok('M2 서식 편집 (?job=첫째 회사 공고): 첫째 회사 공고 이름 안 보임', !ed2.includes(base.title), base.title)
  await m2.getByRole('button', { name: '서식 저장' }).click()
  await m2.waitForURL((u) => !u.search.includes('need=1'), { timeout: 15000 }).catch(() => {})
  await m2.waitForLoadState('networkidle').catch(() => {})
  const u1 = new URL(m2.url())
  ok('저장해도 첫째 회사 공고로 안 감 → 서식 화면에 그대로', u1.pathname === `/admin/docs/${T2}` && !u1.pathname.includes(J), m2.url())
  ok('첫째 회사 공고 이름은 저장 뒤에도 안 보임', !(await text(m2)).includes(base.title))
  // 대조: 제 회사 공고면 저장 뒤 그 공고 서류 탭으로
  await go(m2, `/admin/docs/${T2}?need=1&job=${J2}`)
  await m2.getByRole('button', { name: '서식 저장' }).click()
  await m2.waitForURL((u) => u.pathname.startsWith('/admin/jobs/'), { timeout: 15000 }).catch(() => {})
  const u2 = new URL(m2.url())
  ok('대조: 제 회사 공고면 저장 뒤 그 공고 서류 탭으로', u2.pathname === `/admin/jobs/${J2}` && u2.searchParams.get('tab') === 'docs', m2.url())

  // ── 5. 근무자 쪽: 서류 '계약서에 … 안 보여요' · 지원 칸 '만 18세 미만' ──
  const w = await mk(W)
  await go(w, `/docs/${DW}`)
  ok("대조: W 제 서류에 '계약서에 … 안 보여요'", (await w.locator('[data-doc-missing-terms]').count()) === 1, one(await w.locator('[data-doc-missing-head]').innerText().catch(() => '')))
  const ap = await mk(APPLICANT)
  const st3 = await go(ap, `/docs/${DW}`)
  const dtxt = await text(ap)
  ok('다른 근무자 → W의 서류: 안내·서식 본문 안 보임', (await ap.locator('[data-doc-missing-terms]').count()) === 0 && !(await ap.content()).includes(SECRET_BODY) && !dtxt.includes('서명 전에 확인해요'), `status ${st3}`)
  // 지원 칸 안내는 내 생년월일만: 어른(APPLICANT)은 만 16세 W가 지원해 둔 공고에서도 안 뜸 · 지원 안 한 만 16세(U3)에겐 뜸
  await go(ap, `/jobs/${J3}`)
  ok('어른 근무자: 지원 칸은 보이고 만 18세 미만 안내는 없음 (남의 나이 안 씀)', (await ap.locator('textarea#message, input#message').count()) === 1 && (await ap.locator('[data-apply-minor]').count()) === 0)
  const u3 = await mk(U3)
  await go(u3, `/jobs/${J3}`)
  ok('대조: 만 16세 근무자 본인에겐 지원 칸 안내', (await u3.locator('[data-apply-minor]').count()) === 1)
  ok('360px 옆으로 안 밀림 (근무자 공고)', await noSide(u3))

  // 첫째 회사 관리자(M1)는 W의 둘째 회사 서류를 못 봄
  await go(m1, `/admin/docs?tab=docs`)
  ok('M1 서류 목록: 둘째 회사 서류·서식 없음', !(await text(m1)).includes(SECRET_TPL) && !(await text(m1)).includes(SECRET_TITLE))

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  await setBirth(W, birthW)
  await rest(`users?id=eq.${APPLICANT}`, 'PATCH', { photo_at: photoAp })
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
