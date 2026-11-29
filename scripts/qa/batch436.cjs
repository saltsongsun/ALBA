// 묶음 436 (정기 개선 2026-11-29 12:36 KST)
// 기능 · 근무자 명단이 비었을 때 다음 할 일 (예전: 거르기 줄 아래가 그냥 빈 칸)
//   · 새 회사(아직 지원자 없음): '아직 우리 회사에 지원한 사람이 없어요'
//     - 공고가 하나도 없으면 '공고를 올리면 지원한 사람이 여기 모여요' + '+ 첫 공고 올리기'
//     - 지원받는 공고가 있으면 '공고 모음 링크에 지금 n개 · 단톡방에 올려 보세요' + '공고 모음 링크 공유'(누르면 이 회사 링크 복사)
//     - 공고는 있지만 지원받는 게 없으면 '지금 지원받는 공고가 없어요' + '공고 보기'
//     - 다른 회사의 모집 중 공고는 안 셈 (회사 간 자료 분리)
//   · 검색 결과 없음 → '‘검색어’ 검색 결과가 없어요' + '검색 지우기' · 거르기 결과 없음 → '이 조건에 맞는 사람이 없어요' + '전체 보기'
//   · 확인 전 회사 안내 문구는 그대로 · 사람이 있으면 안내 없음 (대조)
// 디자인 · 안내 카드 0.25초 떠오름(움직임 줄이기면 없음) · 넓은 화면에서 빈 표 머리줄 숨김 · 360px 옆으로 안 밀림
// node scripts/qa/batch436.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C = '99999999-0000-4000-8000-000000043601'
const U = 'aaaaaaaa-0000-4000-8000-000000043601', JC = 'cccccccc-0000-4000-8000-000000043601'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const at = new Date(Date.now() - 3600e3).toISOString()
  // 막 가입한 확인 전 회사 + 그 대표 (공고·지원자 없음) · 기본 회사에는 모집 중 공고가 있음 (안 세야 함)
  await rest('companies', 'POST', { ...c1, id: C, company_name: '새봄이벤트', business_no: '220-81-62517', seal_image: null, verified: false, active: true, created_at: at })
  await rest('users', 'POST', { ...ua, id: U, name: '김새봄', phone: '01043600001', is_super: false })
  await rest('company_members', 'POST', { company_id: C, user_id: U, role: 'owner', created_at: at })
  await rest(`jobs?id=eq.${J}`, 'PATCH', { status: 'open', start_date: kday(1), end_date: kday(2) })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion, wide } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: wide ? { width: 1280, height: 900 } : { width: 360, height: 740 }, ...(wide ? { isMobile: false, hasTouch: false } : {}), locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: D })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const u = await mk(U)
  const empty = () => u.locator('[data-roster-empty]')
  const go = async (page, path = '/admin/workers') => { await page.goto(`${D}${path}`, { waitUntil: 'networkidle' }); await page.waitForTimeout(300) }

  // ── 1. 새 회사 · 공고 없음 ──
  await go(u)
  ok("새 회사: 빈 명단 안내 (start)", (await empty().getAttribute('data-roster-empty').catch(() => '')) === 'start')
  const t1 = one(await empty().innerText().catch(() => ''))
  ok("'아직 우리 회사에 지원한 사람이 없어요' · '공고를 올리면 지원한 사람이 여기 모여요'", t1.startsWith('아직 우리 회사에 지원한 사람이 없어요') && t1.includes('공고를 올리면 지원한 사람이 여기 모여요'), t1)
  ok("다른 회사(기본 회사)의 모집 중 공고는 안 셈 (0개)", (await u.locator('[data-roster-empty-jobs]').getAttribute('data-roster-empty-jobs')) === '0')
  const first = empty().getByRole('link', { name: '+ 첫 공고 올리기' })
  ok("'+ 첫 공고 올리기' → 새 공고 화면", (await first.getAttribute('href').catch(() => '')) === '/admin/jobs/new')
  const note = one(await u.locator('main').innerText())
  ok('확인 전 회사 안내 문구는 그대로', note.includes('지금은 우리 회사에 지원한 회원만 보여요. 해피워크 전체 회원 명단은 회사 확인을 마친 뒤에 열려요. 그동안은 공고 링크를 보내 지원을 받아 주세요.'))
  const anim = await empty().evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration]).catch(() => [])
  ok('안내 카드 떠오름 0.25초 (rise)', anim[0] === 'rise' && anim[1] === '0.25s', JSON.stringify(anim))
  ok('360px 옆으로 안 밀림', await noSide(u))
  if (SHOTS) await u.screenshot({ path: `${SHOTS}/436-empty-first.png` })

  // ── 2. 지원받는 공고가 생김 → 링크 공유 ──
  const [job] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _b, ...jl } = job
  await rest('jobs', 'POST', { ...jl, id: JC, company_id: C, company: { company_name: '새봄이벤트' }, title: '새봄 축제 안내 스태프', created_by: U, status: 'open', audience: 'worker', start_date: kday(3), end_date: kday(3), created_at: new Date().toISOString() })
  await go(u)
  const t2 = one(await empty().innerText().catch(() => ''))
  ok("'공고 모음 링크에 지금 1개 · 단톡방에 올려 보세요'", t2.includes('공고 모음 링크에 지금 1개 · 단톡방에 올려 보세요'), t2)
  const share = empty().getByRole('button', { name: '공고 모음 링크 공유' })
  ok("'공고 모음 링크 공유' 버튼 (첫 공고 버튼은 없음)", (await share.count()) === 1 && (await empty().getByRole('link', { name: '+ 첫 공고 올리기' }).count()) === 0)
  await share.click()
  await u.waitForTimeout(200)
  const clip = await u.evaluate(() => navigator.clipboard.readText()).catch(() => '')
  ok('누르면 이 회사 공고 모음 링크가 복사됨 (?co=이 회사)', clip.includes(`/?co=${C}`) && clip.includes('새봄이벤트 모집 공고 모음'), clip.slice(0, 120))
  ok("누르면 '링크 복사됨 ✓'", one(await empty().innerText()).includes('링크 복사됨 ✓'))
  if (SHOTS) await u.screenshot({ path: `${SHOTS}/436-empty-share.png` })

  // ── 3. 공고는 있지만 지원받는 게 없음 ──
  await rest(`jobs?id=eq.${JC}`, 'PATCH', { status: 'closed' })
  await go(u)
  const t3 = one(await empty().innerText().catch(() => ''))
  ok("마감만 있으면 '지금 지원받는 공고가 없어요' + '공고 보기'", t3.includes('지금 지원받는 공고가 없어요') && (await empty().getByRole('link', { name: '공고 보기' }).getAttribute('href').catch(() => '')) === '/admin/jobs', t3)

  // ── 4. 검색·거르기 결과 없음 (확인된 회사 · 사람 있음) ──
  const a = await mk(A)
  await go(a)
  ok('대조: 사람이 있으면 빈 명단 안내 없음', (await a.locator('[data-roster-empty]').count()) === 0 && (await a.locator('.lg\\:hidden .card').count()) > 0)
  await go(a, '/admin/workers?q=' + encodeURIComponent('없는사람xyz'))
  const ea = a.locator('[data-roster-empty]')
  ok("검색 결과 없음: '‘없는사람xyz’ 검색 결과가 없어요'", (await ea.getAttribute('data-roster-empty').catch(() => '')) === 'search' && one(await ea.innerText()).startsWith('‘없는사람xyz’ 검색 결과가 없어요'))
  await ea.getByRole('link', { name: '검색 지우기' }).click()
  await a.waitForURL((x) => !x.search.includes('q='), { timeout: 10000 }).catch(() => {})
  await a.waitForTimeout(400)
  ok("'검색 지우기' → 검색어 없이 명단이 다시 보임", !a.url().includes('q=') && (await a.locator('[data-roster-empty]').count()) === 0, a.url())
  await go(a, '/admin/workers?f=new&s=name')
  ok("거르기 결과 없음: '이 조건에 맞는 사람이 없어요' + '전체 보기'(정렬은 그대로)", (await ea.getAttribute('data-roster-empty').catch(() => '')) === 'filter' && (await ea.getByRole('link', { name: '전체 보기' }).getAttribute('href')) === '/admin/workers?s=name')
  ok('360px 옆으로 안 밀림 (거르기)', await noSide(a))

  // ── 5. 넓은 화면 · 움직임 줄이기 ──
  const w = await mk(U, { wide: true })
  await go(w)
  ok('넓은 화면: 빈 표 머리줄 숨김 · 안내 카드만', (await w.locator('[data-roster-empty]').isVisible()) && !(await w.locator('table.table').isVisible()))
  const aw = await mk(A, { wide: true })
  await go(aw)
  ok('대조: 넓은 화면에 사람이 있으면 표가 보임', await aw.locator('table.table').isVisible())
  const rm = await mk(U, { reducedMotion: 'reduce' })
  await go(rm)
  const anim2 = await rm.locator('[data-roster-empty]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 애니메이션 없음', anim2 === 'none', anim2)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch436: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
