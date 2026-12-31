// ✏️ 정기 개선 2026-12-31 15:35 새 파일
// 기능(여러 회사 · 현장 연락) · 한 사람에게 보내는 '문자' 버튼이 '[회사 · 공고]' 첫 줄을 채운 채로 문자 앱을 엶
//   출석 체크(미출근이면 출근 확인 글) · 지원자 탭·관리자 홈 대기 카드(이미 시작한 오늘 근무면 '지금 오실 수 있나요?')
//   근무자 공고 화면·내 근무 오늘 카드 담당자 문자 → '[회사 · 공고] 이름입니다. ' · 손님·다른 화면은 예전 그대로 sms:번호
// 디자인 · 누르면 '💬 문자 앱을 열었어요 · 공고 이름을 넣었어요' 토스트 (버튼 글자·줄 그대로) · 컴퓨터는 번호와 글을 복사
// 360px 옆으로 넘침 없음 · 움직임 줄이기면 움직임 없음 · 서버·DB 그대로
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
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
const P = 'aaaaaaaa-0000-4000-8000-000000007201' // 대표720 (문자720 회사 대표)
const CB = '99999999-0000-4000-8000-000000007201'
const wk = (n) => `bbbbbbbb-0000-4000-8000-00000000720${n}`
const WK = [1, 2, 3].map(wk)
const JB = 'cccccccc-0000-4000-8000-000000007201' // 현장 담당 번호 있는 공고 (오늘 00:00 시작)
const JB2 = 'cccccccc-0000-4000-8000-000000007202' // 현장 담당 번호 없음 → 회사 문의 번호
// 가짜 번호 (화면·기록에 번호를 찍지 않음 · 자릿수·같은지만 봄)
const PH = WK.map((_, i) => `010720000${i + 1}0`)
const MGR = '01072009990'
const COP = '01072008880'
const HEAD = '[문자720 · 문자720 행사]'
const kst = (d = 0) => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const bodyOf = (href) => { const m = (href ?? '').split('body=')[1]; try { return m ? decodeURIComponent(m) : '' } catch { return '' } }

;(async () => {
  const today = kst(0)
  const at = new Date(Date.now() - 864e5 * 30).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  await rest('companies', 'POST', { ...c1, id: CB, company_name: '문자720', verified: true, active: true, seal_image: null, business_no: null, contact_phone: COP, contact_name: null, join_code: 'SM7201ZQ', created_at: at })
  await rest('users', 'POST', { ...ua, id: P, name: '대표720', phone: null, is_super: false, active: true })
  await rest('company_members', 'POST', { company_id: CB, user_id: P, role: 'owner', created_at: at })
  const WN = ['가문자720', '나문자720', '다문자720']
  const UR = {}
  for (const [i, u] of WK.entries()) { UR[u] = { ...uw, id: u, name: WN[i], phone: PH[i], emergency_phone: null, bank_account: null, photo_at: null }; await rest('users', 'POST', UR[u]) }
  const co = { ...(_c ?? {}), id: CB, company_name: '문자720', contact_phone: COP }
  const JR = {
    [JB]: { ...base, id: JB, company_id: CB, company: co, title: '문자720 행사', status: 'open', start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00', hourly_wage: 10700, manager_phone: MGR, manager_name: '현장720', contract_method: 'paper' },
    [JB2]: { ...base, id: JB2, company_id: CB, company: co, title: '문자720 둘째', status: 'open', start_date: kst(3), end_date: kst(3), start_time: '09:00:00', end_time: '18:00:00', hourly_wage: 10700, manager_phone: null, manager_name: null, contract_method: 'paper' },
  }
  for (const j of [JB, JB2]) await rest('jobs', 'POST', JR[j])
  const ST = ['approved', 'approved', 'applied']
  for (const [i, u] of WK.entries()) await rest('applications', 'POST', { id: `dddddddd-0000-4000-8000-0000007200${i + 10}`, job: JR[JB], user: UR[u], job_id: JB, company_id: CB, user_id: u, status: ST[i], available_dates: null, created_at: at })
  await rest(`jobs?id=eq.${JB}`, 'PATCH', { applications: ST.map((s) => ({ status: s, available_dates: null })) })

  const b = await chromium.launch()
  const errs = []
  const page = async (who, { company = null, reduce = false, desk = false, ios = false } = {}) => {
    const ctx = await b.newContext(desk
      ? { viewport: { width: 1280, height: 800 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' }
      : { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference', ...(ios ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.setItem('photo-prompt-later', '1') } catch {} })
    if (desk) await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: D })
    if (who) {
      const ck = [{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }]
      if (company) ck.push({ name: 'hw_company', value: company, url: D })
      await ctx.addCookies(ck)
    }
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const hrefs = (loc) => loc.evaluateAll((els) => els.map((e) => e.getAttribute('href') ?? ''))
  try {
    // ── 1. 출석 체크: 미출근 근무자 한 명 '문자' → 출근 확인 글 + 토스트 ──
    {
      const p = await page(P, { company: CB })
      await p.goto(`${D}/admin/jobs/${JB}?tab=att&date=${today}`, { waitUntil: 'networkidle' })
      const one = p.locator('a[data-sms-body]')
      await one.first().waitFor({ timeout: 15000 }).catch(() => {})
      const hs = await hrefs(one)
      ok('출석 체크: 확정 2명 각자 문자 버튼에 글이 들어감', hs.length === 2, String(hs.length))
      const want = `${HEAD} 출근 확인 부탁드립니다. 현장에 도착하면 앱에서 '근무 시작'을 눌러 주세요.`
      ok("출석 체크: 미출근 → '[문자720 · 문자720 행사] 출근 확인 부탁드립니다. …'", hs.length > 0 && hs.every((h) => bodyOf(h) === want))
      ok('출석 체크: 받는 번호는 그 사람 번호 하나', hs.length === 2 && hs.every((h) => h.startsWith('sms:')) && PH.slice(0, 2).every((n) => hs.some((h) => h.includes(n))) && hs.every((h) => !h.includes(',')))
      const first = one.first()
      ok("출석 체크: 버튼 글자 '문자' 그대로", sp(await first.innerText().catch(() => '')) === '문자')
      ok('출석 체크: 소리 내 읽는 이름 그대로 (…에게 문자)', /에게 문자$/.test((await first.getAttribute('aria-label')) ?? ''))
      const group = p.locator('a[href^="sms:"]', { hasText: '미출근 2명 문자' })
      ok("출석 체크: '미출근 2명 문자'는 예전 그대로 (글 칸 없음)", (await group.count()) >= 1 && (await group.first().getAttribute('data-sms-body')) === null)
      const row = first.locator('xpath=..')
      const before = sp(await row.innerText())
      await first.click()
      const t = p.locator('[data-sms-one-ack]')
      await t.waitFor({ timeout: 3000 }).catch(() => {})
      ok("출석 체크: 누르면 '💬 문자 앱을 열었어요 · 공고 이름을 넣었어요'", sp(await t.innerText().catch(() => '')) === '💬 문자 앱을 열었어요 · 공고 이름을 넣었어요')
      ok('출석 체크: 토스트 휴대폰 쪽 (sms)', (await t.getAttribute('data-sms-one-ack').catch(() => '')) === 'sms')
      ok('출석 체크: 살짝 올라옴 (rise 0.2s)', /^rise 0\.2s/.test(await anim(t)), await anim(t))
      ok('출석 체크: 토스트는 누를 수 없음 (뒤 버튼 가리지 않음)', (await t.evaluate((e) => getComputedStyle(e.parentElement).pointerEvents).catch(() => '')) === 'none')
      ok('출석 체크: 버튼 줄 글자 그대로 (토스트는 바깥)', sp(await row.innerText()) === before)
      ok('출석 체크: 360px 옆으로 넘침 없음', await noSide(p))
      if (SHOTS) {
        const bb = await t.boundingBox()
        if (bb) await p.screenshot({ path: `${SHOTS}/att-toast.png`, clip: { x: 0, y: Math.max(0, bb.y - 8), width: 360, height: bb.height + 16 } })
      }
      await p.waitForTimeout(2700)
      ok('출석 체크: 2.4초 뒤 사라짐', (await p.locator('[data-sms-one-ack]').count()) === 0)
      await p.context().close()
      const r = await page(P, { company: CB, reduce: true })
      await r.goto(`${D}/admin/jobs/${JB}?tab=att&date=${today}`, { waitUntil: 'networkidle' })
      await r.locator('a[data-sms-body]').first().click()
      const rt = r.locator('[data-sms-one-ack]')
      await rt.waitFor({ timeout: 3000 }).catch(() => {})
      ok('출석 체크: 움직임 줄이기 → 움직임 없음', (await anim(rt)).startsWith('none'), await anim(rt))
      await r.context().close()
    }
    // ── 2. 지원자 탭: 이미 시작한 오늘 근무 대기자 → '지금 오실 수 있나요?' · 확정자 → 첫 줄만 ──
    {
      const p = await page(P, { company: CB })
      await p.goto(`${D}/admin/jobs/${JB}?tab=apps`, { waitUntil: 'networkidle' })
      // 확정 칸은 접혀 있음 → 화면이 다 붙은 뒤 펼쳐서 봄 (처음 펼칠 때 안을 그림)
      const fold = p.locator('[data-app-group="확정"] > summary').first()
      await fold.waitFor({ timeout: 15000 }).catch(() => {})
      await p.waitForTimeout(1200)
      await fold.click().catch(() => {})
      await p.locator('[data-app-group="확정"] a[data-sms-body]').first().waitFor({ timeout: 5000 }).catch(() => {})
      const one = p.locator('a[data-sms-body]:visible')
      await one.first().waitFor({ timeout: 15000 }).catch(() => {})
      const hs = await hrefs(one)
      const late = hs.filter((h) => h.includes(PH[2]))
      ok('지원자: 대기 1명 · 확정 2명 모두 글이 들어감', hs.length >= 3 && late.length >= 1, String(hs.length))
      ok("지원자: 시작한 오늘 근무 대기자 → '[문자720 · 문자720 행사] 오늘 00:00에 시작했어요. 지금 오실 수 있나요?'", late.length > 0 && late.every((h) => bodyOf(h) === `${HEAD} 오늘 00:00에 시작했어요. 지금 오실 수 있나요?`))
      const done = hs.filter((h) => !h.includes(PH[2]))
      ok("지원자: 확정자 → 첫 줄 '[문자720 · 문자720 행사] '만", done.length >= 2 && done.every((h) => bodyOf(h) === `${HEAD} `))
      ok('지원자: 360px 옆으로 넘침 없음', await noSide(p))
      await p.context().close()
    }
    // ── 3. 관리자 홈 대기 카드: 같은 글 ──
    {
      const p = await page(P, { company: CB })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const one = p.locator('a[data-sms-body]:visible')
      await one.first().waitFor({ timeout: 15000 }).catch(() => {})
      const hs = (await hrefs(one)).filter((h) => h.includes(PH[2]))
      ok("관리자 홈 대기 카드: '… 오늘 00:00에 시작했어요. 지금 오실 수 있나요?'", hs.length >= 1 && hs.every((h) => bodyOf(h) === `${HEAD} 오늘 00:00에 시작했어요. 지금 오실 수 있나요?`), String(hs.length))
      ok('관리자 홈: 360px 옆으로 넘침 없음', await noSide(p))
      await p.context().close()
    }
    // ── 4. 컴퓨터: 지원자 탭 표에서 누르면 번호와 글을 복사 ──
    {
      const p = await page(P, { company: CB, desk: true })
      await p.goto(`${D}/admin/jobs/${JB}?tab=apps`, { waitUntil: 'networkidle' })
      const one = p.locator('a[data-sms-body]:visible').first()
      await one.waitFor({ timeout: 15000 }).catch(() => {})
      await one.click()
      const t = p.locator('[data-sms-one-ack]')
      await t.waitFor({ timeout: 3000 }).catch(() => {})
      ok("컴퓨터: '📋 번호와 글을 복사했어요 · 휴대폰 문자에 붙여 넣으세요'", sp(await t.innerText().catch(() => '')) === '📋 번호와 글을 복사했어요 · 휴대폰 문자에 붙여 넣으세요')
      // 번호는 찍지 않고 자릿수·첫 줄만 봄
      const clip = await p.evaluate(async () => { try { const s = await navigator.clipboard.readText(); const [a, b] = s.split('\n'); return { len: (a ?? '').replace(/\D/g, '').length, second: b ?? '' } } catch { return { len: 0, second: '' } } })
      ok('컴퓨터: 첫 줄 번호(11자리) · 둘째 줄 글', clip.len === 11 && clip.second.startsWith(HEAD), `${clip.len}`)
      await p.context().close()
    }
    // ── 5. 근무자 공고 화면: 현장 담당 문자 → '[회사 · 공고] 이름입니다. ' ──
    {
      const p = await page(WK[0])
      await p.goto(`${D}/jobs/${JB}`, { waitUntil: 'networkidle' })
      const a = p.locator('[data-manager-contact] a[data-sms-body]')
      await a.first().waitFor({ timeout: 15000 }).catch(() => {})
      const h = (await a.first().getAttribute('href').catch(() => '')) ?? ''
      ok("근무자 공고: 현장 담당 문자 → '[문자720 · 문자720 행사] 가문자720입니다. '", bodyOf(h) === `${HEAD} 가문자720입니다. ` && h.includes(MGR))
      await a.first().scrollIntoViewIfNeeded().catch(() => {})
      await a.first().click({ timeout: 5000 }).then(() => ok('근무자 공고: 문자 버튼 누를 수 있음', true), (e) => ok('근무자 공고: 문자 버튼 누를 수 있음', false, String(e).split('\n').slice(-5).join(' / ').slice(0, 400)))
      const t = p.locator('[data-sms-one-ack]')
      await t.waitFor({ timeout: 3000 }).catch(() => {})
      ok('근무자 공고: 누르면 같은 토스트', sp(await t.innerText().catch(() => '')) === '💬 문자 앱을 열었어요 · 공고 이름을 넣었어요')
      ok('근무자 공고: 360px 옆으로 넘침 없음', await noSide(p))
      await p.goto(`${D}/jobs/${JB2}`, { waitUntil: 'networkidle' })
      const c = p.locator('[data-manager-contact="company"] a[data-sms-body]')
      await c.first().waitFor({ timeout: 15000 }).catch(() => {})
      ok("근무자 공고: 회사 문의 번호 문자도 '[문자720 · 문자720 둘째] 가문자720입니다. '", bodyOf((await c.first().getAttribute('href').catch(() => '')) ?? '') === '[문자720 · 문자720 둘째] 가문자720입니다. ')
      await p.context().close()
      const i = await page(WK[0], { ios: true })
      await i.goto(`${D}/jobs/${JB}`, { waitUntil: 'networkidle' })
      const ia = i.locator('[data-manager-contact] a[data-sms-body]').first()
      await ia.waitFor({ timeout: 15000 }).catch(() => {})
      await i.waitForTimeout(400)
      const ih = (await ia.getAttribute('href').catch(() => '')) ?? ''
      ok('아이폰: sms:/open?addresses=번호&body=글 (아이폰 방식)', ih.startsWith(`sms:/open?addresses=${MGR}&body=`) && bodyOf(ih) === `${HEAD} 가문자720입니다. `)
      await i.context().close()
    }
    // ── 6. 손님: 글 넣은 문자 버튼 없음 (번호는 예전처럼 로그인한 사람에게만) ──
    {
      const g = await page(null)
      for (const j of [JB, JB2]) {
        await g.goto(`${D}/jobs/${j}`, { waitUntil: 'networkidle' })
        const hs = await hrefs(g.locator('a[href^="sms:"]'))
        ok(`손님 ${j === JB ? '현장 담당' : '회사 문의'} 공고: 글 넣은 문자 없음`, (await g.locator('a[data-sms-body]').count()) === 0 && hs.every((h) => !h.includes('body=')), String(hs.length))
      }
      await g.context().close()
    }
    // ── 7. 근무자 내 근무 오늘 카드: 담당자 문자 ──
    {
      const p = await page(WK[0])
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const a = p.locator(`[id="contact-${JB}"] a[data-sms-body]`)
      await a.first().waitFor({ timeout: 15000 }).catch(() => {})
      ok("내 근무 오늘 카드: '[문자720 · 문자720 행사] 가문자720입니다. '", bodyOf((await a.first().getAttribute('href').catch(() => '')) ?? '') === `${HEAD} 가문자720입니다. `)
      ok('내 근무: 360px 옆으로 넘침 없음', await noSide(p))
      await p.context().close()
    }
    // ── 8. 다른 화면(근무자 목록)은 예전 그대로 sms:번호 ──
    {
      const p = await page(P, { company: CB })
      await p.goto(`${D}/admin/workers?q=${encodeURIComponent('가문자720')}`, { waitUntil: 'networkidle' })
      const a = p.locator('a[href^="sms:"]')
      await a.first().waitFor({ timeout: 15000 }).catch(() => {})
      const hs = await hrefs(a)
      ok('근무자 목록: 문자 버튼 글 없음 (href = sms:번호)', hs.length >= 1 && hs.includes(`sms:${PH[0]}`) && (await p.locator('a[data-sms-body]').count()) === 0, String(hs.length))
      await p.context().close()
    }
    // ── 9. 서버 값 그대로 ──
    {
      const apps = await rest(`applications?job_id=eq.${JB}`)
      ok('지원 3건 그대로 (상태 안 바뀜)', apps.length === 3 && apps.filter((a) => a.status === 'approved').length === 2 && apps.filter((a) => a.status === 'applied').length === 1)
    }
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('실행 오류 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const j of [JB, JB2]) { await rest(`applications?job_id=eq.${j}`, 'DELETE'); await rest(`jobs?id=eq.${j}`, 'DELETE') }
    await rest(`company_members?company_id=eq.${CB}`, 'DELETE')
    for (const u of [P, ...WK]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${CB}`, 'DELETE')
    console.log(fails ? `FAIL ${fails}` : 'ALL PASS')
    process.exit(fails ? 1 : 0)
  }
})()
