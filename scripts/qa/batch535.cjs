// 묶음 535 (✏️ 정기 개선 2026-12-11 06:35 KST)
// 디자인 · 관리자 홈 '곧 시작하는데 인원이 모자라요' 줄마다 정원만큼 칸 막대
//   · 확정(진한 칸) · 대기 지원자(연한 칸 + 안쪽 테두리 = 확정하면 찰 자리, 남은 자리까지만) · 빈 칸
//   · 대기가 있으면 오른쪽에 '✓ 대기로 다 채워요'(초록) / '대기 다 확정해도 n명 부족' · 대기 0이면 글 없음
//   · 인원 미정 공고는 막대 없음 · 예전 글('n명 부족' · '확정 n/m명 · 대기 n명')은 그대로
//   · 대기 칸·글 0.25초 톡 (확정 칸이 다 찬 뒤) · 움직임 줄이기면 없음 · 어두운 화면에서도 세 칸 색이 다름 · 360px 한 줄
// 기능 · 회사 간 자료 분리 점검 28 (지난 회차 99~105 기능): 우리 회사(C1)에 속하지 않은 관리자·다른 근무자에게
//   · 홈 '모자라요' 막대·'일정 변경 안 읽음' 줄 · 공고 고치기 화면(바뀐 것 미리 보기) · 출근 확인(이름 찾기) 칸이 안 보임
//   · 공고 고치기(saveJob → '🔔 일정 변경' 알림) · 확정자 공지(announceToJob)를 서버에 직접 불러도 막힘 (알림 글 안 생김)
//   · 여러 회사 관리자(C2·C3): '다른 회사' 칩에 제 회사(C3) '변경 안 읽음 1'만 · C1 것은 없음
//   · 다른 근무자 홈 '지원 가능만': W의 확정 근무와 겹치는 공고를 남에게서 빼지 않음 (대조: W에게선 빠짐)
//   · 대조: 우리 회사 대표는 '일정 변경 확인 0/1명' 그대로
// node scripts/qa/batch535.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const AP = '33333333-0000-4000-8000-000000000011'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5350000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2)
const M2 = id('aaaaaaaa', 1), M3 = id('aaaaaaaa', 2), U3 = id('bbbbbbbb', 1)
const J2 = id('cccccccc', 1), J3 = id('cccccccc', 2), JX = id('cccccccc', 3)
const WAPP = id('eeeeeeee', 1), APAPP = id('eeeeeeee', 2), U3APP = id('eeeeeeee', 3)
const T2 = '모자람 막대535', PLACE = '광장535'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (form: FormData 인자)
const call = (p, file, name, args, form) =>
  p.evaluate(
    async ({ id, args, form }) => {
      const body = new FormData()
      for (const [k, v] of Object.entries(form)) for (const x of [].concat(v)) body.append(`_1_${k}`, x)
      body.append('0', JSON.stringify([...args, '$K1']))
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component' }, body })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text: await r.text() }
    },
    { id: idOf(file, name), args, form },
  )

;(async () => {
  // 자정 바로 앞이면 '내일'이 테스트 중에 바뀜 → 넘어갈 때까지 기다림
  while (kHM() >= '23:55') await new Promise((r) => setTimeout(r, 15000))
  const tomorrow = kday(1)
  const at = new Date(Date.now() - 5 * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const C1 = base.company_id
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { attendance: _ua, ratings: _ur, ...ub } = uw

  // 우리 회사(C1) 내일 공고 J2: 5명 모집 · 확정 1(W) · 대기 2 — 'W에게 🔔 일정 변경' 안 읽음
  const embed = (approved, applied) => [...Array(approved).fill({ status: 'approved' }), ...Array(applied).fill({ status: 'applied' })]
  const j2 = { ...jb, id: J2, company_id: C1, title: T2, start_date: tomorrow, end_date: tomorrow, start_time: '09:00:00', end_time: '18:00:00', location_name: PLACE, address: null, status: 'open', headcount: 5, hidden_fields: [], required_docs: [], applications: embed(1, 2), attendance: [], created_at: at }
  await rest('jobs', 'POST', j2)
  const [wApp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  await rest('applications', 'POST', { ...wApp, id: WAPP, job_id: J2, company_id: C1, status: 'approved', position: null, available_dates: null, job: j2 })
  await rest('applications', 'POST', { ...wApp, id: APAPP, job_id: J2, company_id: C1, user_id: AP, status: 'applied', position: null, available_dates: null, message: '', job: j2, user: { id: AP, name: '김지원', phone: '01011112222' } })
  const CHG = '🔔 일정 변경\n장소: 체육관 → 광장535'
  await rest('messages', 'POST', { id: 5350001, thread_user_id: W, sender_id: A, from_admin: true, job_id: J2, company_id: C1, body: CHG, read_at: null, created_at: at })

  // 다른 회사 C2(대표 M2 · 관리자 M3) · C3(M3) — C3 내일 공고 J3(19~22시)에 U3 확정 + 🔔 안 읽음 · C2 내일 공고 JX(10~15시, W의 J2와 겹침)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째오삼오', verified: true, seal_image: null, join_code: 'ZZZZ5351', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째오삼오', verified: true, seal_image: null, join_code: 'ZZZZ5352', created_at: at })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘째대표535', phone: '01053500001', is_super: false })
  await rest('users', 'POST', { ...ua, id: M3, name: '두회사관리자535', phone: '01053500002', is_super: false })
  await rest('users', 'POST', { ...ub, id: U3, name: '셋째근무자535', phone: '01053500003' })
  await rest('company_members', 'POST', { company_id: C2, user_id: M2, role: 'owner', created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: M3, role: 'admin', created_at: at })
  await rest('company_members', 'POST', { company_id: C3, user_id: M3, role: 'owner', created_at: at })
  const j3 = { ...jb, id: J3, company_id: C3, company: { company_name: '셋째오삼오' }, title: '셋째 행사535', start_date: tomorrow, end_date: tomorrow, start_time: '19:00:00', end_time: '22:00:00', status: 'open', headcount: 1, hidden_fields: [], required_docs: [], applications: embed(1, 0), attendance: [], created_at: at }
  await rest('jobs', 'POST', j3)
  await rest('applications', 'POST', { id: U3APP, job_id: J3, user_id: U3, company_id: C3, status: 'approved', available_dates: null, position: null, message: '', created_at: at, job: j3, user: { id: U3, name: '셋째근무자535', phone: '01053500003' } })
  await rest('messages', 'POST', { id: 5350002, thread_user_id: U3, sender_id: M3, from_admin: true, job_id: J3, company_id: C3, body: '🔔 일정 변경\n시작 시간이 19:00으로 바뀌었어요', read_at: null, created_at: at })
  await rest('jobs', 'POST', { ...jb, id: JX, company_id: C2, company: { company_name: '주식회사 둘째오삼오' }, title: '둘째 겹침 행사535', start_date: tomorrow, end_date: tomorrow, start_time: '10:00:00', end_time: '15:00:00', status: 'open', headcount: 3, hidden_fields: [], required_docs: [], applications: [], attendance: [], created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion, dark } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript((dk) => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); if (dk) localStorage.setItem('theme', 'dark') } catch {} }, !!dark)
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const anim = (l) => l.evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName} ${s.animationDuration}` }).catch(() => '')
  const home = async (p) => {
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await p.locator('[data-shortage]').waitFor({ timeout: 15000 }).catch(() => {})
  }

  try {
    // ── 1. 관리자 홈 막대: 확정 1 · 대기 2 · 빈 2 ──
    const a = await mk(A)
    await home(a)
    const row = a.locator('[data-shortage] li', { hasText: T2 }).first()
    const bar = row.locator('[data-short-bar] [role="img"]')
    const cover = row.locator('[data-short-cover]')
    ok('모자란 공고 줄에 막대 하나', (await row.locator('[data-short-bar]').count()) === 1 && (await bar.count()) === 1)
    ok('정원 5칸 · 확정 1칸 · 대기 2칸', (await bar.getAttribute('data-slots').catch(() => '')) === '5' && (await bar.getAttribute('data-filled').catch(() => '')) === '1' && (await bar.getAttribute('data-wait').catch(() => '')) === '2' && (await bar.locator('[data-wait-slot]').count()) === 2)
    ok("읽어 주는 글 '5명 중 1명 · 대기 2명'", (await bar.getAttribute('aria-label').catch(() => '')) === '5명 중 1명 · 대기 2명', await bar.getAttribute('aria-label').catch(() => ''))
    ok("오른쪽 글 '대기 다 확정해도 2명 부족'", one(await cover.textContent().catch(() => '')) === '대기 다 확정해도 2명 부족' && (await cover.getAttribute('data-short-cover').catch(() => '')) === '2', one(await cover.textContent().catch(() => '')))
    ok("예전 글 그대로: '4명 부족' · '확정 1/5명 · 대기 2명'", one(await row.locator('[data-short-gap]').textContent().catch(() => '')) === '4명 부족' && one(await row.locator('p.text-xs').first().textContent().catch(() => '')).endsWith('확정 1/5명 · 대기 2명'), one(await row.locator('p.text-xs').first().textContent().catch(() => '')))
    // 세 칸 색이 서로 다름 (확정 · 대기 · 빈)
    const colors = async (p) => p.locator('[data-shortage] li', { hasText: T2 }).first().locator('[data-short-bar] [role="img"] > span').evaluateAll((s) => s.map((e) => getComputedStyle(e).backgroundColor))
    const cs = await colors(a)
    ok('확정 · 대기 · 빈 칸 색이 서로 다름 (밝은 화면)', cs.length === 5 && new Set([cs[0], cs[1], cs[4]]).size === 3 && cs[1] === cs[2] && cs[3] === cs[4], JSON.stringify(cs))
    const ring = await bar.locator('[data-wait-slot]').first().evaluate((el) => getComputedStyle(el).boxShadow).catch(() => '')
    ok('대기 칸은 안쪽 테두리 (inset)', ring.includes('inset'), ring.slice(0, 60))
    ok("움직임: 대기 칸 톡 0.25초 (확정 칸 뒤) · 오른쪽 글 톡 0.25초 · 확정 칸은 예전처럼 차오름", (await anim(bar.locator('[data-wait-slot]').first())) === 'pop 0.25s' && (await anim(cover)) === 'pop 0.25s' && (await anim(bar.locator('> span').first())).startsWith('grow'), `${await anim(bar.locator('[data-wait-slot]').first())} / ${await anim(cover)}`)
    const delays = await bar.locator('> span').evaluateAll((s) => s.map((e) => parseFloat(e.style.animationDelay || '0')))
    ok('대기 칸은 확정 칸보다 늦게 나타남', delays[1] > delays[0] && delays[2] > delays[1], JSON.stringify(delays))
    const geo = await row.locator('[data-short-bar]').evaluate((el) => { const r = el.getBoundingClientRect(), c = el.querySelector('[data-short-cover]')?.getBoundingClientRect(); return { h: Math.round(r.height), right: Math.round(c?.right ?? 0), vw: innerWidth, barW: Math.round(el.querySelector('[role="img"]').getBoundingClientRect().width) } }).catch(() => null)
    ok('막대 줄은 한 줄 · 글이 화면 안 · 막대 폭 넉넉 (120px+)', !!geo && geo.h <= 18 && geo.right <= geo.vw && geo.barW >= 120, JSON.stringify(geo))
    ok('360px 옆으로 안 밀림 (관리자 홈)', await noSide(a))
    if (SHOTS) {
      await row.evaluate((el) => el.closest('[data-shortage]').scrollIntoView({ block: 'center' }))
      await a.waitForTimeout(900)
      await a.locator('[data-shortage]').screenshot({ path: `${SHOTS}/535-shortage-bar.png` }).catch(() => {})
    }

    // ── 2. 대기로 다 채울 수 있으면 초록 · 넘치는 대기는 남은 자리까지만 ──
    await rest(`jobs?id=eq.${J2}`, 'PATCH', { applications: embed(1, 4) })
    await home(a)
    ok("대기 4 = 모자란 4: '✓ 대기로 다 채워요' 초록 · 대기 4칸", one(await cover.textContent().catch(() => '')) === '✓ 대기로 다 채워요' && (await cover.getAttribute('data-short-cover').catch(() => '')) === 'full' && (await cover.getAttribute('class').catch(() => '')).includes('text-emerald-700') && (await bar.locator('[data-wait-slot]').count()) === 4)
    ok("예전 버튼 글 그대로 '대기 4명 확정하러 가기'", (await row.getByRole('link', { name: '대기 4명 확정하러 가기' }).count()) === 1)
    if (SHOTS) {
      await row.evaluate((el) => el.closest('[data-shortage]').scrollIntoView({ block: 'center' }))
      await a.waitForTimeout(900)
      await a.locator('[data-shortage]').screenshot({ path: `${SHOTS}/535-shortage-full.png` }).catch(() => {})
    }
    await rest(`jobs?id=eq.${J2}`, 'PATCH', { applications: embed(1, 7) })
    await home(a)
    ok('대기 7 > 모자란 4: 대기 칸은 4칸까지 · 정원 5칸 그대로 (넘치지 않음)', (await bar.getAttribute('data-slots').catch(() => '')) === '5' && (await bar.locator('[data-wait-slot]').count()) === 4 && (await bar.getAttribute('data-wait').catch(() => '')) === '4')
    // 대기 0: 글·대기 칸 없음
    await rest(`jobs?id=eq.${J2}`, 'PATCH', { applications: embed(1, 0) })
    await home(a)
    ok('대기 0: 오른쪽 글·대기 칸 없음 (확정 1 · 빈 4)', (await cover.count()) === 0 && (await bar.locator('[data-wait-slot]').count()) === 0 && (await bar.getAttribute('data-wait').catch(() => 'x')) === null && (await bar.getAttribute('aria-label').catch(() => '')) === '5명 중 1명')
    // 인원 미정: 막대 없음
    await rest(`jobs?id=eq.${J2}`, 'PATCH', { applications: embed(0, 2), hidden_fields: ['headcount_tbd'] })
    await home(a)
    ok("인원 미정 공고: 막대 없음 · '확정 0명' 그대로", (await row.count()) === 1 && (await row.locator('[data-short-bar]').count()) === 0 && one(await row.locator('[data-short-gap]').textContent().catch(() => '')) === '확정 0명')
    await rest(`jobs?id=eq.${J2}`, 'PATCH', { applications: embed(1, 2), hidden_fields: [] })

    // ── 3. 움직임 줄이기 · 어두운 화면 ──
    const rm = await mk(A, { reducedMotion: 'reduce' })
    await home(rm)
    const rrow = rm.locator('[data-shortage] li', { hasText: T2 }).first()
    const ra = [await anim(rrow.locator('[data-wait-slot]').first()), await anim(rrow.locator('[data-short-cover]'))]
    ok('움직임 줄이기: 대기 칸·글 움직임 없음 (칸은 그대로 보임)', ra.every((x) => x.startsWith('none')) && (await rrow.locator('[data-wait-slot]').count()) === 2, JSON.stringify(ra))
    await rm.context().close()
    const dk = await mk(A, { dark: true })
    await home(dk)
    const dcs = await colors(dk)
    ok('어두운 화면: 확정 · 대기 · 빈 칸 색이 서로 다름', dcs.length === 5 && new Set([dcs[0], dcs[1], dcs[4]]).size === 3 && dcs[1] !== cs[1], JSON.stringify(dcs))
    if (SHOTS) {
      await dk.locator('[data-shortage] li', { hasText: T2 }).first().evaluate((el) => el.closest('[data-shortage]').scrollIntoView({ block: 'center' }))
      await dk.waitForTimeout(900)
      await dk.locator('[data-shortage]').screenshot({ path: `${SHOTS}/535-shortage-dark.png` }).catch(() => {})
    }
    await dk.context().close()

    // ── 4. 자료 분리 28: 다른 회사 대표 M2 ──
    const m2 = await mk(M2)
    await m2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    let html = await m2.content()
    ok('M2 홈: 우리 공고 이름·막대·일정 변경 줄 없음', !html.includes(T2) && (await m2.locator(`[data-todo="change-${J2}"]`).count()) === 0 && (await m2.locator('[data-shortage] li', { hasText: T2 }).count()) === 0)
    await m2.goto(`${D}/admin/jobs/${J2}/edit`, { waitUntil: 'networkidle' })
    html = await m2.content()
    ok('M2 공고 고치기 화면: 우리 공고 칸·장소·이름 없음 (바뀐 것 미리 보기 바탕 없음)', !html.includes(T2) && !html.includes(PLACE) && (await m2.locator('#job-form [name="location_name"]').evaluate((el) => el.value).catch(() => '')) !== PLACE)
    await m2.goto(`${D}/admin/jobs/${J}?tab=att`, { waitUntil: 'networkidle' })
    html = await m2.content()
    ok('M2 우리 공고 출근 확인: 이름 찾기·확인 칸·근무자 번호 없음', (await m2.locator('[data-roll]').count()) === 0 && (await m2.locator('[data-roll-search]').count()) === 0 && !html.includes('01033334444'))
    // 서버 동작 직접: 공고 고치기 (장소 바꿔 '🔔 일정 변경' 보내기) · 확정자 공지
    await m2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const msgsBefore = ((await rest(`messages?job_id=eq.${J2}`)) ?? []).length
    const r1 = await call(m2, 'admin', 'saveJob', [J2, null], { title: '해킹535', start_date: tomorrow, end_date: tomorrow, start_time: '09:00', end_time: '18:00', hourly_wage: '10700' /* ✏️ 정기 개선 2027-01-01 20:35 — 예전 '10320': 내일(2027년) 근무라 최저임금 검사에 먼저 걸려서 (테스트 자료만) */, status: 'open', location_name: '해킹장소535', notify: 'on' })
    const [j2now] = await rest(`jobs?id=eq.${J2}`)
    ok("M2가 우리 공고 고치기를 직접 불러도 막힘 ('공고를 찾을 수 없습니다' · 제목·장소 그대로)", r1.text.includes('공고를 찾을 수 없습니다') && j2now.title === T2 && j2now.location_name === PLACE, `${r1.status} ${j2now.title} ${j2now.location_name}`)
    const r2 = await call(m2, 'chat', 'announceToJob', [J2, null], { body: '위조535 공지\n■ 시간: 09:00~18:00', target: 'all' })
    const msgsAfter = (await rest(`messages?job_id=eq.${J2}`)) ?? []
    ok('M2가 우리 공고 확정자 공지를 직접 불러도 막힘', r2.text.includes('공고를 찾을 수 없습니다'), `${r2.status} ${r2.text.slice(0, 80)}`)
    ok("위조 뒤 우리 공고 문의함에 새 글 없음 ('🔔 일정 변경'·'📢 공지' 모두)", msgsAfter.length === msgsBefore && !msgsAfter.some((m) => /해킹|위조535/.test(m.body)), `${msgsBefore} → ${msgsAfter.length}`)
    await m2.context().close()

    // ── 5. 여러 회사 관리자 M3 (C2에서 봄): '다른 회사' 칩에 C3 '변경 안 읽음 1'만 ──
    const m3 = await mk(M3, { company: C2 })
    await m3.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const c3chip = m3.locator('[data-other-companies] form').filter({ hasText: '셋째오삼오' })
    ok("M3: 제 회사(C3) 칩 '변경 안 읽음 1' (대조)", one(await c3chip.locator('[data-other-change]').textContent().catch(() => '')) === '변경 안 읽음 1', one(await c3chip.innerText().catch(() => '(칩 없음)')))
    html = await m3.content()
    ok('M3: 속하지 않은 C1의 이름·공고·근무자 번호 없음', !html.includes(c1.company_name) && !html.includes(T2) && !html.includes('01033334444') && (await m3.locator('[data-other-companies] form').count()) === 1, `${await m3.locator('[data-other-companies] form').count()}개 칩`)
    ok('M3 홈 360px 옆으로 안 밀림', await noSide(m3))
    await m3.context().close()

    // ── 6. 근무자 홈 '지원 가능만': 남(W)의 확정 근무로 내 목록이 줄지 않음 ──
    const cards = (p) => p.evaluate(() => [...new Set([...document.querySelectorAll('a[href^="/jobs/"]')].map((x) => x.getAttribute('href').slice(6).split(/[?#]/)[0]))])
    const w = await mk(W)
    await w.goto(`${D}/?avail=1&n=500`, { waitUntil: 'networkidle' })
    await w.waitForTimeout(300)
    ok("대조 W: 제 확정 근무(J2)와 겹치는 JX는 '지원 가능만'에서 빠짐 · 안내 줄 있음", !(await cards(w)).includes(JX) && (await w.locator('[data-filter-clash]').count()) === 1)
    await w.context().close()
    const u3 = await mk(U3)
    await u3.goto(`${D}/?avail=1&n=500`, { waitUntil: 'networkidle' })
    await u3.waitForTimeout(300)
    ok("다른 근무자 U3: 남의 확정 근무와 겹치는 JX가 그대로 보임 · '뺐어요' 안내 없음", (await cards(u3)).includes(JX) && (await u3.locator('[data-filter-clash]').count()) === 0)
    await u3.context().close()

    // ── 7. 대조: 우리 회사 대표는 '일정 변경 확인 0/1명' 그대로 ──
    await a.goto(`${D}/admin/jobs/${J2}`, { waitUntil: 'networkidle' })
    const card = a.locator('#change-reads')
    await card.waitFor({ timeout: 15000 }).catch(() => {})
    ok("대조 A: '일정 변경 확인 0/1명' (위조 시도 뒤에도 그대로)", one(await card.locator('p').first().locator('span').first().textContent().catch(() => '')) === '일정 변경 확인 0/1명', one(await card.locator('p').first().textContent().catch(() => '')))
    await a.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    // 정리 (이 묶음이 만든 것만)
    for (const jid of [J2, J3, JX]) {
      await rest(`messages?job_id=eq.${jid}`, 'DELETE').catch(() => {})
      await rest(`applications?job_id=eq.${jid}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${jid}`, 'DELETE').catch(() => {})
    }
    for (const u of [M2, M3]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [M2, M3, U3]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
