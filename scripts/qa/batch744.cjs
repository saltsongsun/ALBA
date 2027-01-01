// ✏️ 정기 개선 2027-01-01 15:35 새 파일
// 기능(새 회사 시작 · 실수 막기) · 공고 쓰기 '근무 안내'의 현장 담당자 이름·번호가 둘 다 비면 '바로 넣기 · 🙋 나 · 이름 번호' 칩
//   누르면 두 칸에 내 이름·번호를 넣기만 (저장은 그대로) · '✓ 내 이름·번호를 넣었어요' 한 줄 · 다시 다 지우면 칩이 다시 나옴
//   이 회사 관리자(대표·관리자)로 들어온 경우만 · 운영자가 둘러볼 때·내 번호가 없을 때·최근 담당에 내 번호가 있을 때는 없음 · 수정 화면도 같음
// 디자인 · 현장 담당 번호가 비었고 대신 보일 회사 번호도 없으면 접힌 '근무 안내' 제목 옆 '📞 연락처 없음' (채우면 사라짐 · 움직임 줄이기면 애니메이션 없음)
//   360px 옆 넘침 없음
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 줄들은 batch715와 같은 로그인 도우미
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
const C2 = '99999999-0000-4000-8000-000000007441' // 새회사744 (연락처 없음)
const M = 'aaaaaaaa-0000-4000-8000-000000007441' // 새회사744 대표 (번호 있음)
const N = 'aaaaaaaa-0000-4000-8000-000000007442' // 새회사744 관리자 (번호 없음)
const SU = 'aaaaaaaa-0000-4000-8000-000000007443' // 운영자 (소속 아님)
const JE = 'cccccccc-0000-4000-8000-000000007441' // 새회사744 공고 (담당자 비어 있음)
const JF = 'cccccccc-0000-4000-8000-000000007442' // 새회사744 공고 (담당자 있음)
const JR = 'cccccccc-0000-4000-8000-000000007443' // 새회사744 공고 (담당 = 나 · 최근 담당 확인용)
const MPH = '010' + '5555' + '7441'
;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j] = await rest(`jobs?id=eq.${J}`)
  const clean = async () => {
    await rest(`jobs?company_id=eq.${C2}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C2}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    for (const u of [M, N, SU]) { await rest(`company_members?user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
  }
  await clean()
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '새회사744', verified: true, seal_image: null, business_no: null, contact_name: null, contact_phone: null, company_phone: null, join_code: 'ZZZZ7441', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '담당744', phone: MPH, is_super: false, active: true })
  await rest('users', 'POST', { ...ua, id: N, name: '번호없음744', phone: null, is_super: false, active: true })
  await rest('users', 'POST', { ...ua, id: SU, name: '운영744', phone: '010' + '5555' + '7443', is_super: true, active: true })
  for (const [u, role] of [[M, 'owner'], [N, 'admin']]) await rest('company_members', 'POST', { company_id: C2, user_id: u, role, created_at: at })
  const d7 = new Date(Date.now() + 9 * 3600e3 + 7 * 864e5).toISOString().slice(0, 10)
  await rest('jobs', 'POST', { ...j, id: JE, company_id: C2, title: '빈담당744', status: 'draft', start_date: d7, end_date: d7, manager_name: null, manager_phone: null, created_at: at })
  await rest('jobs', 'POST', { ...j, id: JF, company_id: C2, title: '찬담당744', status: 'draft', start_date: d7, end_date: d7, manager_name: '김현장', manager_phone: '010' + '4444' + '7442', created_at: at })

  const b = await chromium.launch()
  const errs = []
  const open = async (who, company, path, { reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    return { ctx, p }
  }
  const fold = (p) => p.locator('details').filter({ has: p.locator('summary', { hasText: '근무 안내' }) }).first()
  const openFold = async (p) => {
    const d = fold(p)
    if (!(await d.evaluate((e) => e.open).catch(() => true))) { await d.locator('summary').first().click(); await p.waitForTimeout(400) }
  }
  const badge = (p) => fold(p).locator('summary [data-contact-badge]')
  const chip = (p) => p.locator('[data-me-fill] button')
  const val = (p, n) => p.locator(`[name="${n}"]`).first().inputValue()
  try {
    // 1) 새 회사 대표 · 새 공고
    let { ctx, p } = await open(M, C2, '/admin/jobs/new')
    ok('새 공고 화면 열림', /공고/.test(await p.title()) || (await p.locator('form').count()) > 0)
    ok('접힌 근무 안내 제목에 📞 연락처 없음', (await badge(p).count()) === 1 && (await badge(p).isVisible()), sp(await badge(p).textContent().catch(() => '')))
    ok('배지는 요약 글(data-fold-summary) 밖', (await fold(p).locator('[data-fold-summary] [data-contact-badge]').count()) === 0)
    const anim = await badge(p).evaluate((e) => getComputedStyle(e).animationName)
    ok('배지 톡 애니메이션', anim && anim !== 'none', anim)
    if (SHOTS) await fold(p).locator('summary').screenshot({ path: `${SHOTS}/744-badge.png` })
    await openFold(p)
    ok('나로 채우기 칩 보임', (await chip(p).count()) === 1 && (await chip(p).isVisible()))
    const ct = sp(await chip(p).textContent())
    ok('칩 글: 🙋 나 · 이름 · 번호', ct.startsWith('🙋 나 · 담당744') && ct.replace(/\D/g, '').endsWith(MPH.slice(-4)))
    ok('칩 옆 이름표 바로 넣기', sp(await p.locator('[data-me-fill] > span').first().textContent()) === '바로 넣기')
    ok('넣기 전 두 칸 비어 있음', (await val(p, 'manager_name')) === '' && (await val(p, 'manager_phone')) === '')
    ok('360px 옆 넘침 없음 (칩 있을 때)', await noSide(p))
    if (SHOTS) { await p.locator('[data-me-fill]').scrollIntoViewIfNeeded(); await p.waitForTimeout(300) }
    await chip(p).click()
    await p.waitForTimeout(350)
    ok('누르면 이름 칸 = 내 이름', (await val(p, 'manager_name')) === '담당744')
    ok('누르면 번호 칸 = 내 번호', (await val(p, 'manager_phone')).replace(/\D/g, '') === MPH)
    ok('두 칸 반짝임 표시(data-filled)', (await p.locator('[name="manager_name"][data-filled]').count()) === 1 && (await p.locator('[name="manager_phone"][data-filled]').count()) === 1)
    ok('칩은 사라짐', (await chip(p).count()) === 0)
    const done = p.locator('[data-me-filled]')
    ok('✓ 내 이름·번호를 넣었어요 한 줄', (await done.count()) === 1 && /내 이름·번호를 넣었어요/.test(sp(await done.textContent())))
    ok('연락처 없음 배지 사라짐', (await badge(p).count()) === 0)
    ok('경고 안내(번호 없음)도 바뀜', (await p.locator('text=비우면 근무 날 근무자가 연락할 번호가 없어요').count()) === 0)
    ok('360px 옆 넘침 없음 (넣은 뒤)', await noSide(p))
    if (SHOTS) await p.locator('[data-me-filled]').evaluate((e) => e.closest('details').scrollIntoView({ block: 'start', behavior: 'instant' }))
    if (SHOTS) { await p.waitForTimeout(300); await p.screenshot({ path: `${SHOTS}/744-filled-view.png` }) }
    // 다 지우면 다시
    await p.locator('[name="manager_name"]').first().fill('')
    await p.locator('[name="manager_phone"]').first().fill('')
    await p.waitForTimeout(300)
    ok('다 지우면 칩 다시 나옴', (await chip(p).count()) === 1)
    ok('다 지우면 ✓ 줄 사라짐', (await p.locator('[data-me-filled]').count()) === 0)
    ok('다 지우면 배지 다시 나옴', (await badge(p).count()) === 1)
    // 이름만 적으면 칩 없음
    await p.locator('[name="manager_name"]').first().fill('박현장')
    await p.waitForTimeout(250)
    ok('이름만 적어도 칩 없음', (await chip(p).count()) === 0)
    ok('이름만 있고 번호 없으면 배지는 그대로', (await badge(p).count()) === 1)
    await ctx.close()

    // 2) 움직임 줄이기
    ;({ ctx, p } = await open(M, C2, '/admin/jobs/new', { reduce: true }))
    const an2 = await badge(p).evaluate((e) => getComputedStyle(e).animationName).catch(() => 'x')
    ok('움직임 줄이기: 배지 애니메이션 없음', an2 === 'none', an2)
    await openFold(p)
    await chip(p).click(); await p.waitForTimeout(200)
    const an3 = await p.locator('[data-me-filled] span').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => 'x')
    ok('움직임 줄이기: ✓ 애니메이션 없음', an3 === 'none', an3)
    await ctx.close()

    // 3) 번호 없는 관리자 → 칩 없음
    ;({ ctx, p } = await open(N, C2, '/admin/jobs/new'))
    await openFold(p)
    ok('내 번호 없는 관리자: 칩 없음', (await p.locator('[data-me-fill]').count()) === 0)
    ok('내 번호 없는 관리자: 배지는 보임', (await badge(p).count()) === 1)
    await ctx.close()

    // 4) 운영자가 둘러볼 때 → 칩 없음
    ;({ ctx, p } = await open(SU, C2, '/admin/jobs/new'))
    await openFold(p)
    ok('운영자 둘러보기: 칩 없음', (await p.locator('[data-me-fill]').count()) === 0)
    ok('운영자 둘러보기: 운영자 번호가 화면에 없음', !(await p.content()).replace(/\D/g, ' ').includes(('010' + '5555' + '7443')))
    await ctx.close()

    // 5) 수정 화면: 담당자 빈 공고 → 칩 · 찬 공고 → 없음
    ;({ ctx, p } = await open(M, C2, `/admin/jobs/${JE}/edit`))
    ok('수정(빈 담당): 배지 보임', (await badge(p).count()) === 1)
    await openFold(p)
    ok('수정(빈 담당): 칩 보임', (await chip(p).count()) === 1)
    await chip(p).click(); await p.waitForTimeout(300)
    ok('수정(빈 담당): 누르면 두 칸 채움', (await val(p, 'manager_name')) === '담당744' && (await val(p, 'manager_phone')).replace(/\D/g, '') === MPH)
    ok('수정(빈 담당): 저장 전이라 DB 그대로', ((await rest(`jobs?id=eq.${JE}`))[0] || {}).manager_phone == null)
    await ctx.close()
    ;({ ctx, p } = await open(M, C2, `/admin/jobs/${JF}/edit`))
    ok('수정(찬 담당): 배지 없음', (await badge(p).count()) === 0)
    await openFold(p)
    ok('수정(찬 담당): 칩 없음', (await p.locator('[data-me-fill]').count()) === 0)
    await ctx.close()

    // 6) 최근 담당에 내 번호가 있으면 칩 없음 (최근 칩으로 충분)
    await rest('jobs', 'POST', { ...j, id: JR, company_id: C2, title: '내담당744', status: 'open', start_date: d7, end_date: d7, manager_name: '담당744', manager_phone: MPH, created_at: new Date().toISOString() })
    ;({ ctx, p } = await open(M, C2, '/admin/jobs/new'))
    await openFold(p)
    const recentHasMe = (await p.locator('[data-recent]').filter({ hasText: '담당744' }).count()) > 0
    ok('최근 담당에 내 번호 → 나로 채우기 칩 없음', (await p.locator('[data-me-fill]').count()) === 0, recentHasMe ? '최근 칩 있음' : '최근 칩 없음')
    await ctx.close()

    // 7) 본사(연락처 있음) → 배지 없음
    const hasContact = !!(c1.contact_phone || c1.company_phone)
    ;({ ctx, p } = await open(A, C1, '/admin/jobs/new'))
    ok('회사 번호가 있는 회사: 배지 없음', !hasContact || (await badge(p).count()) === 0)
    await ctx.close()

    ok('페이지 오류 없음', errs.length === 0, errs.slice(0, 2).join(' | '))
  } finally {
    await clean()
    await b.close()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
