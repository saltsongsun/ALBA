// 묶음 512 (정기 개선 2026-12-08 08:35 KST)
// 기능 · 여러 회사 (근무자 휴대폰 가입): 공고를 보다가 온 가입·로그인 칸에 제목 아래 '회사 · 날짜 시간' 한 줄
//   회사 이름은 부르는 이름만 화면에 ('주식회사'는 1px 안쪽 · 읽어 주기·길게 누르기는 전체 이름) · 하루짜리는 '12/10(목) 10:00~19:00', 며칠짜리는 날짜만
//   그 공고를 올린 회사 이름만 (다른 회사 이름 안 섞임) · 공개 전 공고는 여전히 아무것도 안 보임
// 기능 · 회사별 설정: 회사 설정 '근무자에게 이렇게 보여요' 아래 '근무자 목록·칩에는 ‘테스트’로 짧게 보여요' (법인 표시가 있을 때만 · 고치는 대로 바뀜)
// 디자인: 가입·로그인 칸 0.25초 살짝 올라옴 · 짧은 이름 줄은 바뀔 때 0.2초 톡 (움직임 줄이기면 없음) · 360px 옆으로 안 밀림
// node scripts/qa/batch512.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5120000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2), C4 = id('99999999', 3)
const N2 = '주식회사 오일이일기획', N3 = '봄날512', N4 = '(주)아주아주긴이름의행사기획서비스오일이'
const JA = id('cccccccc', 1), JB = id('cccccccc', 2), JD = id('cccccccc', 3), JL = id('cccccccc', 4)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const WD = ['일', '월', '화', '수', '목', '금', '토']
const md = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}(${WD[new Date(d + 'T00:00:00Z').getUTCDay()]})` }
const still = (s) => s && (s.n === 'none' || parseFloat(s.d) < 0.001)

;(async () => {
  const at = new Date(Date.now() - 30 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${base.company_id}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  for (const [cid, name, code] of [[C2, N2, 'ZZZZ5121'], [C3, N3, 'ZZZZ5122'], [C4, N4, 'ZZZZ5123']]) {
    await rest('companies', 'POST', { ...c1, id: cid, company_name: name, verified: true, join_code: code, contact_phone: '01051200000', created_at: at })
  }
  const jobs = [
    [JA, C2, N2, '가입칸512 하루 행사', kday(2), kday(2), '10:00:00', '19:00:00', 'open'],
    [JB, C3, N3, '가입칸512 이틀 행사', kday(3), kday(4), '09:00:00', '18:00:00', 'open'],
    [JD, C2, N2, '가입칸512 공개 전 행사', kday(5), kday(5), '09:00:00', '18:00:00', 'draft'],
    [JL, C4, N4, '가입칸512 긴 이름 회사 행사', kday(6), kday(6), '08:30:00', '17:30:00', 'open'],
  ]
  for (const [jid, co, name, title, s, e, st, et, status] of jobs) {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: name }, title, status, start_date: s, end_date: e, start_time: st, end_time: et, applications: [], attendance: [], created_at: at })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const chipInfo = (loc) => loc.evaluate((el) => {
    const meta = el.querySelector('[data-return-meta]')
    const co = el.querySelector('[data-return-co]')
    const cs = getComputedStyle(el)
    return {
      text: el.innerText.replace(/\n+/g, ' / ').trim(),
      h: el.getBoundingClientRect().height,
      metaText: meta?.innerText.trim() ?? null,
      metaH: meta ? meta.getBoundingClientRect().height : 0,
      metaCut: meta ? meta.scrollWidth > meta.clientWidth + 1 : null,
      metaNowrap: meta ? getComputedStyle(meta).whiteSpace === 'nowrap' : null,
      co: co?.getAttribute('data-return-co') ?? null,
      title: co?.getAttribute('title') ?? null,
      coText: co?.textContent ?? null,
      legal: [...el.querySelectorAll('[data-legal]')].map((s) => ({ t: s.textContent, w: s.getBoundingClientRect().width })),
      when: el.querySelector('[data-return-when]')?.textContent ?? null,
      n: cs.animationName,
      d: cs.animationDuration,
    }
  }).catch((e) => ({ err: e.message.slice(0, 120) }))

  // ── 1. 가입 화면: 하루짜리 · '주식회사' 회사
  const g = await mk(null)
  await g.goto(`${D}/signup?type=worker&next=${encodeURIComponent(`/jobs/${JA}`)}`, { waitUntil: 'networkidle' })
  const sf = g.locator(`[data-signup-for="${JA}"]`)
  await sf.waitFor({ timeout: 15000 }).catch(() => {})
  const s1 = await chipInfo(sf)
  const wA = `${md(kday(2))} 10:00~19:00`
  ok("가입 칸: 제목 / '오일이일기획 · 날짜 10:00~19:00' / '가입하면 이 공고로 돌아가요'", s1.text === `가입칸512 하루 행사 / ${N2} · ${wA} / 가입하면 이 공고로 돌아가요`, s1.text)
  ok("회사 이름은 부르는 이름만 화면에 ('주식회사 '는 1px 안쪽) · 길게 누르기는 전체 이름", s1.co === '오일이일기획' && s1.title === N2 && s1.coText === N2 && s1.legal.length === 1 && s1.legal[0].t === '주식회사 ' && s1.legal[0].w <= 1.01, JSON.stringify({ co: s1.co, title: s1.title, legal: s1.legal }))
  ok('날짜 시간은 하루짜리면 시작~끝 시각까지', s1.when === wA, s1.when)
  ok('회사·날짜 줄은 한 줄 · 칸은 세 줄 (84px 미만)', s1.metaH > 0 && s1.metaH < 20 && s1.h < 84, `meta ${s1.metaH} · chip ${s1.h}`)
  ok('나타날 때 0.25초 살짝 올라옴', s1.n === 'rise' && s1.d === '0.25s', `${s1.n} ${s1.d}`)
  ok('360px: 옆으로 안 밀림 (가입)', await noSide(g))
  ok("원래 안내 문구는 겹쳐 나오지 않음", (await g.getByText('한 번만 가입하면').count()) === 0)
  if (SHOTS) {
    await g.waitForTimeout(400)
    await g.screenshot({ path: `${SHOTS}/512-signup.png`, clip: { x: 0, y: 0, width: 360, height: 420 } }).catch(() => {})
  }

  // ── 2. 로그인 화면도 같은 한 줄
  await g.goto(`${D}/login?next=${encodeURIComponent(`/jobs/${JA}`)}`, { waitUntil: 'networkidle' })
  const lf = g.locator(`[data-login-for="${JA}"]`)
  await lf.waitFor({ timeout: 15000 }).catch(() => {})
  const l1 = await chipInfo(lf)
  ok("로그인 칸: 제목 / '오일이일기획 · 날짜 시간' / '로그인하면 이 공고로 돌아가요'", l1.text === `가입칸512 하루 행사 / ${N2} · ${wA} / 로그인하면 이 공고로 돌아가요` && l1.co === '오일이일기획', l1.text)
  ok('360px: 옆으로 안 밀림 (로그인)', await noSide(g))
  if (SHOTS) {
    await g.waitForTimeout(400)
    await g.screenshot({ path: `${SHOTS}/512-login.png`, clip: { x: 0, y: 0, width: 360, height: 420 } }).catch(() => {})
  }

  // ── 3. 며칠짜리 · 법인 표시 없는 회사: 날짜만 · 1px 칸 없음
  await g.goto(`${D}/signup?type=worker&next=${encodeURIComponent(`/jobs/${JB}`)}`, { waitUntil: 'networkidle' })
  const sb = g.locator(`[data-signup-for="${JB}"]`)
  await sb.waitFor({ timeout: 15000 }).catch(() => {})
  const s2 = await chipInfo(sb)
  ok("며칠짜리: '봄날512 · 시작 ~ 끝 날짜' (시각 없음) · 1px 칸 없음", s2.metaText === `${N3} · ${md(kday(3))} ~ ${md(kday(4))}` && s2.legal.length === 0 && s2.co === N3, JSON.stringify({ m: s2.metaText, legal: s2.legal }))
  ok('자료 분리: 이 공고를 올린 회사 이름만 (다른 회사 이름 안 섞임)', !s2.text.includes('오일이일기획') && !s2.text.includes('테스트') && !s1.text.includes(N3) && !s1.text.includes('테스트'), `${s1.text} | ${s2.text}`)

  // ── 4. 아주 긴 회사 이름: 한 줄로 줄임 (두 줄로 안 넘어감)
  await g.goto(`${D}/signup?type=worker&next=${encodeURIComponent(`/jobs/${JL}`)}`, { waitUntil: 'networkidle' })
  const sl = g.locator(`[data-signup-for="${JL}"]`)
  await sl.waitFor({ timeout: 15000 }).catch(() => {})
  const s3 = await chipInfo(sl)
  ok("긴 회사 이름: '(주)'는 1px 안쪽 · 한 줄로 줄임(…) · 칸 높이 그대로", s3.co === '아주아주긴이름의행사기획서비스오일이' && s3.legal.length === 1 && s3.legal[0].t === '(주)' && s3.metaH < 20 && s3.metaNowrap === true && s3.h < 84, JSON.stringify({ co: s3.co, legal: s3.legal, metaH: s3.metaH, cut: s3.metaCut, h: s3.h }))
  ok('360px: 옆으로 안 밀림 (긴 이름)', await noSide(g))

  // ── 5. 공개 전 공고: 여전히 아무것도 안 보임 (제목·회사 이름 모두)
  await g.goto(`${D}/signup?type=worker&next=${encodeURIComponent(`/jobs/${JD}`)}`, { waitUntil: 'networkidle' })
  await g.getByRole('heading', { name: '간편 가입' }).waitFor({ timeout: 15000 }).catch(() => {})
  const body5 = await g.locator('main').innerText().catch(() => '')
  ok('공개 전 공고: 가입 칸 없음 · 제목·회사 이름 안 보임', (await g.locator('[data-signup-for]').count()) === 0 && !body5.includes('공개 전 행사') && !body5.includes('오일이일기획'))
  await g.goto(`${D}/login?next=${encodeURIComponent(`/jobs/${JD}`)}`, { waitUntil: 'networkidle' })
  ok('공개 전 공고: 로그인 칸도 없음', (await g.locator('[data-login-for]').count()) === 0 && !(await g.locator('main').innerText().catch(() => '')).includes('오일이일기획'))

  // ── 6. 움직임 줄이기: 올라오는 움직임 없음
  const gr = await mk(null, { reduce: true })
  await gr.goto(`${D}/signup?type=worker&next=${encodeURIComponent(`/jobs/${JA}`)}`, { waitUntil: 'networkidle' })
  const sr = gr.locator(`[data-signup-for="${JA}"]`)
  await sr.waitFor({ timeout: 15000 }).catch(() => {})
  const r1 = await chipInfo(sr)
  ok('움직임 줄이기: 가입 칸 바로 보임 (움직임 없음)', still(r1), `${r1.n} ${r1.d}`)

  // ── 7. 회사 설정: '근무자 목록·칩에는 ‘테스트’로 짧게 보여요'
  const a = await mk(A)
  await a.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  const pv = a.locator('[data-worker-preview]')
  await pv.waitFor({ timeout: 15000 }).catch(() => {})
  const short = pv.locator('[data-preview-short]')
  const sh = async () => short.evaluate((el) => ({ v: el.getAttribute('data-preview-short'), t: el.textContent.replace(/\s+/g, ' ').trim(), h: el.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(el).lineHeight), n: getComputedStyle(el).animationName, d: getComputedStyle(el).animationDuration })).catch(() => null)
  const t0 = await sh()
  ok("'주식회사 테스트' → '근무자 목록·칩에는 ‘테스트’로 짧게 보여요'", t0 && t0.v === '테스트' && t0.t === '근무자 목록·칩에는 ‘테스트’로 짧게 보여요', JSON.stringify(t0))
  ok('처음 열 때는 톡 없음 · 한 줄 (360px)', t0 && t0.n === 'none' && t0.h <= t0.lh * 1.5, JSON.stringify(t0))
  ok('360px: 옆으로 안 밀림 (설정)', await noSide(a))
  if (SHOTS) {
    await pv.scrollIntoViewIfNeeded().catch(() => {})
    await a.waitForTimeout(300)
    await a.locator('section:has([data-worker-preview])').screenshot({ path: `${SHOTS}/512-settings.png` }).catch(() => {})
  }
  const name = a.locator('input[name=company_name]')
  const typeName = async (v) => { await name.fill(''); if (v) await name.pressSequentially(v, { delay: 8 }); await a.waitForTimeout(120) }
  await typeName('봄날기획')
  ok("법인 표시 없는 이름('봄날기획')이면 짧은 이름 줄 없음", (await short.count()) === 0)
  await typeName('(주)봄날기획')
  const t1 = await sh()
  ok("'(주)봄날기획' → ‘봄날기획’ 줄이 다시 나옴 · 0.2초 톡", t1 && t1.v === '봄날기획' && t1.t === '근무자 목록·칩에는 ‘봄날기획’로 짧게 보여요' && t1.n === 'pop' && t1.d === '0.2s', JSON.stringify(t1))
  await typeName('봄날기획 주식회사')
  const t2 = await sh()
  ok("뒤에 붙은 '주식회사'도 빼고 ‘봄날기획’", t2 && t2.v === '봄날기획', JSON.stringify(t2))
  await typeName('주식회사')
  ok("'주식회사'만 있으면 나누지 않음 (줄 없음)", (await short.count()) === 0)
  await typeName('')
  ok('상호를 비우면 줄 없음', (await short.count()) === 0)
  ok('저장 안 함: 회사 이름 그대로 (가짜 DB)', ((await rest(`companies?id=eq.${base.company_id}`))?.[0]?.company_name) === c1.company_name)

  // 움직임 줄이기: 짧은 이름 줄 톡 없음
  const ar = await mk(A, { reduce: true })
  await ar.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  const nr = ar.locator('input[name=company_name]')
  await nr.waitFor({ timeout: 15000 }).catch(() => {})
  await nr.fill('')
  await nr.pressSequentially('(주)봄날기획', { delay: 8 })
  await ar.waitForTimeout(120)
  const rs = await ar.locator('[data-preview-short]').evaluate((el) => ({ n: getComputedStyle(el).animationName, d: getComputedStyle(el).animationDuration })).catch(() => null)
  ok('움직임 줄이기: 짧은 이름 줄 톡 없음', still(rs), JSON.stringify(rs))

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  // 정리
  for (const [jid] of jobs) await rest(`jobs?id=eq.${jid}`, 'DELETE')
  for (const c of [C2, C3, C4]) await rest(`companies?id=eq.${c}`, 'DELETE')
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); console.log('1 FAILED'); process.exit(1) })
