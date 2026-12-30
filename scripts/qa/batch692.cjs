// 기능 · 여러 회사 함께 쓰기 — 회사 합류 칸(/start?tab=join)에 대표 관리자가 보낸 초대 글·링크를 통째로 붙여 넣어도 코드 8자리만 골라 넣기
//   링크의 code= · '회사 코드: ABCD-EFGH' · '코드는 ABCD EFGH' · 코드만(띄어쓰기·소문자) · 전화번호는 코드로 안 고름 · 코드 없는 글은 칸 그대로 + 안내
//   9자 이하 일부 코드는 예전처럼 기본 붙여 넣기 · 회사 확인(이미 관리자/없는 코드)·적던 칸 이어 쓰기는 예전 그대로 · 제출 안 함
// 디자인 · 붙여 넣기 줄 톡 0.2초 · 칸 테두리 한 번 퍼짐 · 코드가 회사와 맞으면 위 세 단계 ① 초록 + ✓ 톡(0.25초) · ② 진하게
//   움직임 줄이기: 움직임 없음 · 360px 옆으로 안 밀림
// 정기 개선 2026-12-30 11:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').replace(/\s*·\s*/g, ' · ').trim()

const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const N = 'aaaaaaaa-0000-4000-8000-000000000692'
const C2 = '99999999-0000-4000-8000-000000000692'
const C4 = '99999999-0000-4000-8000-000000000692'
const C5 = '99999999-0000-4000-8000-000000000693'
const C3 = '99999999-0000-4000-8000-000000000694'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const CODE = 'JNPQ6923'
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 합류692', ceo_name: '김대표', verified: true, seal_image: null, business_no: null, join_code: CODE, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '합류관리자692', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'owner', created_at: at })
  // 코드 확인은 한 시간 20번까지라 (같은 테스트 서버 IP) 시작할 때 지난 기록을 비움
  const clearPeek = async () => {
    const evs = ((await rest('rate_events')) ?? []).filter((e) => String(e.bucket).startsWith('join-peek'))
    for (const bk of [...new Set(evs.map((e) => e.bucket))]) await rest(`rate_events?bucket=eq.${encodeURIComponent(bk)}`, 'DELETE')
  }
  await clearPeek()
  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    if (uid) {
      const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
      if (company) cks.push({ name: 'hw_company', value: company, url: D })
      await ctx.addCookies(cks)
    }
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  // 붙여 넣기 흉내: 칸에 초점 → paste 이벤트 (기본 동작을 막았으면 false)
  const paste = (p, text) =>
    p.locator('#code').evaluate((el, t) => {
      el.focus()
      const dt = new DataTransfer()
      dt.setData('text/plain', t)
      return el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true }))
    }, text)
  const step1 = (p) => p.locator('[data-join-steps] > li').first().evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e, '::after').content])
  const step2w = (p) => p.locator('[data-join-steps] > li').nth(1).evaluate((e) => getComputedStyle(e).fontWeight)
  const INVITE = `해피워크에서 주식회사 합류692 관리자로 가입해 주세요.\n회사 코드: JNPQ-6923\nhttps://happywork.example/start?tab=join&code=${CODE}`
  try {
    // 1) 로그아웃: 초대 글 통째로 붙여 넣기 → 코드만 · ✓ 줄 · 회사 확인 · 단계 ①✓ ②진하게
    {
      const p = await mk(null)
      await p.goto(`${D}/start?tab=join`, { waitUntil: 'networkidle' })
      const s0 = await step1(p)
      ok('처음: ① 줄 ✓ 없음', s0[1] === 'none' || s0[1] === 'normal', s0.join(' '))
      const allowed = await paste(p, INVITE)
      ok('초대 글: 기본 붙여 넣기 막음 (9자 잘림 없음)', allowed === false)
      ok('초대 글: 칸 = JNPQ-6923', (await p.inputValue('#code')) === 'JNPQ-6923', await p.inputValue('#code'))
      const line = p.locator('[data-code-paste]')
      ok('초대 글: ✓ 붙여 넣은 글에서 코드만 골라 넣었어요', one(await line.textContent()) === '✓ 붙여 넣은 글에서 코드만 골라 넣었어요' && (await line.getAttribute('data-code-paste')) === 'ok')
      ok('초대 글: 칸 테두리 퍼짐 (data-filled)', (await p.locator('#code').getAttribute('data-filled')) !== null)
      const anim = await line.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
      ok('✓ 줄: 톡 0.2초', anim[0] !== 'none' && anim[1] === '0.2s', anim.join(' '))
      await p.locator('[data-join-company]').waitFor({ timeout: 5000 }).catch(() => {})
      const found = one(await p.locator('#code-check').textContent())
      ok('회사 확인: ✓ 주식회사 합류692에 합류 신청해요', found === '✓ 주식회사 합류692에 합류 신청해요', found)
      await sleep(350)
      const s1 = await step1(p)
      ok('단계 ①: 초록 + ✓', s1[0] === 'rgb(4, 120, 87)' && s1[1] === '"✓"', s1.join(' '))
      ok('단계 ②: 진하게 (700)', (await step2w(p)) === '700', await step2w(p))
      const a1 = await p.locator('[data-join-steps] > li').first().evaluate((e) => getComputedStyle(e, '::after').animationName)
      ok('단계 ① ✓: 톡 (pop)', a1 === 'pop', a1)
      ok('360px: 옆으로 안 밀림', await noSide(p))
      const draft = await p.evaluate(() => sessionStorage.getItem('join-draft') || '')
      await sleep(900)
      const draft2 = await p.evaluate(() => sessionStorage.getItem('join-draft') || '')
      ok('적던 칸 이어 쓰기: 코드가 남음', (draft + draft2).includes('JNPQ-6923'), draft2.slice(0, 80))
      if (SHOTS) await sleep(200)
      if (SHOTS) await p.locator('[data-start-body]').screenshot({ path: `${SHOTS}/692-paste.png`, clip: undefined })
      // 다시 고쳐 치면 안내 줄 닫힘
      await p.fill('#code', 'JNPQ-692')
      ok('고쳐 치면: 붙여 넣기 줄 닫힘', (await p.locator('[data-code-paste]').count()) === 0)
      const s2 = await step1(p)
      ok('코드가 모자라면: ① ✓ 사라짐', s2[1] !== '"✓"', s2.join(' '))
      // 링크만
      await paste(p, `https://happywork.example/start?tab=join&code=${CODE}`)
      ok('링크만: 칸 = JNPQ-6923', (await p.inputValue('#code')) === 'JNPQ-6923')
      ok('링크만: ✓ 줄', (await p.locator('[data-code-paste="ok"]').count()) === 1)
      // 코드만 (앞뒤 띄어쓰기·소문자) → 칸만 채우고 줄 없음
      await p.fill('#code', '')
      const al2 = await paste(p, '  jnpq-6923 ')
      ok('코드만(띄어쓰기·소문자): 칸 = JNPQ-6923', (await p.inputValue('#code')) === 'JNPQ-6923' && al2 === false)
      ok('코드만: 붙여 넣기 줄 없음', (await p.locator('[data-code-paste]').count()) === 0)
      // '코드는 JNPQ 6923' 꼴
      await p.fill('#code', '')
      await paste(p, '대표님이 알려 준 코드는 JNPQ 6923 입니다')
      ok("'코드' 뒤 띄어 쓴 코드: 칸 = JNPQ-6923", (await p.inputValue('#code')) === 'JNPQ-6923')
      // 코드 없는 글 → 칸 그대로 · 못 찾음 줄
      await p.fill('#code', 'AB')
      const al3 = await paste(p, '안녕하세요 내일 현장에서 뵐게요 감사합니다')
      ok('코드 없는 글: 붙여 넣기 막고 칸 그대로', al3 === false && (await p.inputValue('#code')) === 'AB')
      const miss = p.locator('[data-code-paste="miss"]')
      ok('코드 없는 글: 못 찾았어요 줄', one(await miss.textContent().catch(() => '')).startsWith('붙여 넣은 글에서 코드를 못 찾았어요'))
      ok('못 찾음 줄: 노란 글씨', /amber/.test((await miss.getAttribute('class')) || ''))
      // 전화번호만 든 글 → 전화번호를 코드로 잘못 고르지 않음
      await p.fill('#code', '')
      await paste(p, '담당자 번호는 010-1234-5678 이에요. 문자 주세요')
      ok('전화번호 글: 코드로 안 고름 (칸 빈 채)', (await p.inputValue('#code')) === '')
      ok('전화번호 글: 못 찾았어요 줄', (await p.locator('[data-code-paste="miss"]').count()) === 1)
      // 일부만 (4자) → 예전처럼 기본 붙여 넣기 (막지 않음)
      const al4 = await paste(p, 'JNPQ')
      ok('일부 코드(4자): 예전처럼 기본 붙여 넣기', al4 === true)
      // 없는 코드 → 칸은 채우되 단계 ① ✓ 없음
      await p.fill('#code', '')
      await paste(p, '회사 코드: ZZZZ-9999 입니다')
      ok('없는 코드 글: 칸 = ZZZZ-9999', (await p.inputValue('#code')) === 'ZZZZ-9999')
      await p.locator('#code-check[data-join-check="none"]').waitFor({ timeout: 5000 }).catch(() => {})
      ok('없는 코드: 회사 없음 안내 (예전 그대로)', (await p.locator('#code-check[data-join-check="none"]').count()) === 1)
      const s3 = await step1(p)
      ok('없는 코드: ① ✓ 없음', s3[1] !== '"✓"' && s3[0] !== 'rgb(4, 120, 87)', s3.join(' '))
      ok('제출 안 함: 가입 신청 없음', ((await rest(`company_join_requests?company_id=eq.${C2}`)) ?? []).length === 0)
      await p.context().close()
    }
    // 2) 초대 링크로 바로 왔을 때: 열자마자 ① ✓
    {
      const p = await mk(null)
      await p.goto(`${D}/start?tab=join&code=${CODE}`, { waitUntil: 'networkidle' })
      await p.locator('[data-join-company]').waitFor({ timeout: 5000 }).catch(() => {})
      await sleep(350)
      const s = await step1(p)
      ok('초대 링크: ① 초록 + ✓', s[0] === 'rgb(4, 120, 87)' && s[1] === '"✓"', s.join(' '))
      ok('초대 링크: 붙여 넣기 줄 없음', (await p.locator('[data-code-paste]').count()) === 0)
      if (SHOTS) await p.locator('[data-join-steps]').screenshot({ path: `${SHOTS}/692-steps.png` })
      await p.context().close()
    }
    // 3) 이미 이 회사 관리자: '이미 관리자예요' (예전 그대로) · ① ✓ 없음
    {
      const p = await mk(N, { company: C2 })
      await p.goto(`${D}/start?tab=join`, { waitUntil: 'networkidle' })
      await paste(p, INVITE)
      await p.locator('[data-join-already]').waitFor({ timeout: 5000 }).catch(() => {})
      ok('이미 관리자: 예전 안내 그대로 (mine)', (await p.locator('[data-join-already="mine"]').count()) === 1)
      const s = await step1(p)
      ok('이미 관리자: ① ✓ 없음', s[1] !== '"✓"', s.join(' '))
      ok('이미 관리자: ✓ 붙여 넣기 줄은 보임', (await p.locator('[data-code-paste="ok"]').count()) === 1)
      await p.context().close()
    }
    // 4) 움직임 줄이기: 줄·✓ 움직임 없음
    {
      const p = await mk(null, { reduce: true })
      await p.goto(`${D}/start?tab=join`, { waitUntil: 'networkidle' })
      await paste(p, INVITE)
      await p.locator('[data-join-company]').waitFor({ timeout: 5000 }).catch(() => {})
      const la = await p.locator('[data-code-paste]').evaluate((e) => getComputedStyle(e).animationName)
      ok('움직임 줄이기: 붙여 넣기 줄 움직임 없음', la === 'none', la)
      const sa = await p.locator('[data-join-steps] > li').first().evaluate((e) => [getComputedStyle(e, '::after').content, getComputedStyle(e, '::after').animationName])
      ok('움직임 줄이기: ① ✓ 보이되 움직임 없음', sa[0] === '"✓"' && sa[1] === 'none', sa.join(' '))
      const fa = await p.locator('#code').evaluate((e) => getComputedStyle(e).animationName)
      ok('움직임 줄이기: 칸 테두리 움직임 없음', fa === 'none', fa)
      await p.context().close()
    }
    // 5) 새 회사 등록 칸에는 단계 표시 없음 (합류 칸만)
    {
      const p = await mk(null)
      await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
      ok('새 회사 등록 칸: 단계 표시·붙여 넣기 줄 없음', (await p.locator('[data-join-steps], [data-code-paste]').count()) === 0)
      await p.context().close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    await clearPeek()
    await rest(`company_join_requests?company_id=eq.${C2}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C2}&user_id=eq.${N}`, 'DELETE')
    await rest(`users?id=eq.${N}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    const left = [...((await rest(`companies?id=eq.${C2}`)) ?? []), ...((await rest(`company_members?user_id=eq.${N}`)) ?? []), ...((await rest(`users?id=eq.${N}`)) ?? [])]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})()
