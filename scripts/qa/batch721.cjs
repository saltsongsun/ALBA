// ✏️ 정기 개선 2026-12-31 16:35 새 파일
// 기능(근무자 휴대폰 · 서명) · 서식에 {{주소}} 칸이 있는데 내 주소가 비었으면 서명 전 '계약서의 내 주소 칸이 비어 있어요 · 채우고 돌아오기 ›'
//   → 내 정보 ?doc=서류#address → 주소 저장 뒤 위 '✓ 주소 등록 끝 · 서류로 →' → 서류 ?addr=1 '✓ 내 주소가 계약서에 들어갔어요'
//   본인 · 서명 전 서류만 (남의 서류 번호 · 서명한 서류 번호면 알약 없음) · {{주소}} 없는 서식이면 줄 없음 · 관리자 화면 없음
// 디자인 · 출석 체크 '여러 명 시간 한 번에 고치기' 제목 오른쪽 작은 '이날' 표 (::after · 제목 글자 그대로)
// 360px 옆으로 넘침 없음 · 움직임 줄이기면 움직임 없음 · 서버 규칙·DB 그대로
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

const T1 = 'eeeeeeee-0000-4000-8000-000000007211' // {{주소}} 칸 있는 서식
const DA = 'dddddddd-0000-4000-8000-000000007211' // 근무자(W) 서명 전 · 주소 칸 서식
const DB = 'dddddddd-0000-4000-8000-000000007212' // 남의 서류 (W2)
const DOC_PLAIN = 'dddddddd-0000-4000-8000-000000000004' // 주소 칸 없는 seed 서식 · 서명 전
const DOC_SIGNED = 'dddddddd-0000-4000-8000-000000000005' // 서명한 서류
const W2 = 'bbbbbbbb-0000-4000-8000-000000007211'
const ADDR = '경남 진주시 남강로 123'
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  const [uw] = await rest(`users?id=eq.${W}`)
  const addr0 = uw.address
  const [d0] = await rest(`signed_docs?id=eq.${DOC_PLAIN}`)
  const [t0] = await rest(`doc_templates?id=eq.${d0.template_id}`)
  const emb = (a) => ({ ...(d0.worker ?? {}), address: a })
  await rest('doc_templates', 'POST', { ...t0, id: T1, title: '근로계약서 721', body: '# 근로계약서\n\n근로자: {{근로자명}}\n\n주소: {{주소}}', is_default: false, company_id: C1 })
  const now = new Date().toISOString()
  await rest('signed_docs', 'POST', { ...d0, id: DA, company_id: C1, template_id: T1, title: '근로계약서 721', status: 'pending', signed_at: null, body: null, worker: emb(''), created_at: now })
  await rest('users', 'POST', { ...uw, id: W2, name: '남의721', phone: '01072119999', address: '' })
  await rest('signed_docs', 'POST', { ...d0, id: DB, company_id: C1, user_id: W2, template_id: T1, title: '남의 계약서 721', status: 'pending', signed_at: null, body: null, worker: emb(''), created_at: now })
  await rest(`users?id=eq.${W}`, 'PATCH', { address: '' })
  await rest(`signed_docs?id=eq.${DOC_PLAIN}`, 'PATCH', { worker: emb('') })

  const b = await chromium.launch()
  const errs = []
  const page = async (who, { reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.setItem('photo-prompt-later', '1') } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  try {
    // ── 1. 서명 전 서류: 주소 칸 서식 + 내 주소 비어 있음 → 한 줄 ──
    const p = await page(W)
    await p.goto(`${D}/docs/${DA}`, { waitUntil: 'networkidle' })
    const blank = p.locator('[data-doc-addr-blank]')
    ok("서류: '계약서의 내 주소 칸이 비어 있어요' 한 줄", (await blank.count()) === 1)
    ok("서류: 글자 '계약서의 내 주소 칸이 비어 있어요 · 채우고 돌아오기 ›'", sp(await blank.innerText().catch(() => '')) === '! 계약서의 내 주소 칸이 비어 있어요 채우고 돌아오기 ›', sp(await blank.innerText().catch(() => '')))
    ok('서류: 누르면 내 정보 주소 칸으로 (?doc=서류#address)', (await blank.getAttribute('href').catch(() => '')) === `/me/profile?doc=${DA}#address`)
    const a1 = await anim(blank)
    ok('서류: 톡 0.25초', /pop/.test(a1) && /0\.25s/.test(a1), a1)
    ok("서류: 아직 '들어갔어요' 줄 없음", (await p.locator('[data-doc-addr-in]').count()) === 0)
    ok('서류: 360px 옆으로 넘침 없음', await noSide(p))
    const tl = await blank.evaluate((e) => [...e.querySelectorAll('b, span > span')].map((x) => Math.round(x.getBoundingClientRect().height)))
    ok('서류: 줄마다 한 줄 (두 줄로 안 꺾임)', tl.every((h) => h > 0 && h <= 22), JSON.stringify(tl))
    if (SHOTS) await blank.screenshot({ path: `${SHOTS}/721-doc-blank.png` }).catch(() => {})

    // ── 2. 주소 칸 없는 서식이면 줄 없음 ──
    await p.goto(`${D}/docs/${DOC_PLAIN}`, { waitUntil: 'networkidle' })
    ok('주소 칸 없는 서식: 줄 없음', (await p.locator('[data-doc-addr-blank]').count()) === 0)

    // ── 3. 눌러서 내 정보로 → 주소가 비어 있는 동안 알약 없음 ──
    await p.goto(`${D}/docs/${DA}`, { waitUntil: 'networkidle' })
    await p.locator('[data-doc-addr-blank]').click()
    await p.waitForURL(/\/me\/profile\?doc=/)
    await p.waitForLoadState('networkidle')
    await p.waitForTimeout(1200) // 접힌 칸은 화면이 준비된 뒤 그려짐
    ok('내 정보: 주소 칸이 있음', (await p.locator('input#address[name="address"]').count()) === 1, String(await p.locator('input#address').count()))
    ok('내 정보: 주소가 빈 동안 돌아가기 알약 없음', (await p.locator('[data-profile-return]').count()) === 0)
    const box = await p.locator('input#address').boundingBox().catch(() => null)
    ok('내 정보: 주소 칸이 화면 안에 보임', !!box && box.y >= 0 && box.y + box.height <= 740, JSON.stringify(box))

    // ── 4. 주소 쓰고 저장 → '✓ 주소 등록 끝 · 서류로 →' ──
    await p.locator('input#address').fill(ADDR)
    await p.locator('form:has(input#address)').getByRole('button', { name: '저장', exact: true }).first().click()
    const pill = p.locator('[data-profile-return]')
    await pill.waitFor({ timeout: 10000 }).catch(() => {})
    ok("저장 뒤: 위 '주소 등록 끝' 알약", (await pill.count()) === 1)
    const go = pill.locator('[data-profile-return-go]')
    ok('저장 뒤: 서류로 돌아가는 주소 (?addr=1)', (await go.getAttribute('href').catch(() => '')) === `/docs/${DA}?addr=1`)
    const pt = sp(await pill.innerText().catch(() => ''))
    ok("저장 뒤: '주소 등록 끝 · 근로계약서 721 · 서류로 →'", pt.includes('주소 등록 끝') && pt.includes('근로계약서 721') && pt.includes('서류로 →'), pt)
    ok('저장 뒤: 360px 옆으로 넘침 없음', await noSide(p))
    if (SHOTS) await pill.screenshot({ path: `${SHOTS}/721-profile-pill.png` }).catch(() => {})
    const [u1] = await rest(`users?id=eq.${W}`)
    ok('저장 뒤: 주소가 실제로 저장됨', u1.address === ADDR)
    // 실제 DB는 서명할 때 users를 다시 읽음 · 가짜 DB는 서류에 넣어 둔 worker를 그대로 돌려주므로 같이 맞춤
    await rest(`signed_docs?id=eq.${DA}`, 'PATCH', { worker: emb(ADDR) })

    // ── 5. 서류로 돌아오면 '✓ 내 주소가 계약서에 들어갔어요' ──
    await go.click()
    await p.waitForURL(/\/docs\/.+addr=1/)
    await p.waitForLoadState('networkidle')
    const inn = p.locator('[data-doc-addr-in]')
    ok("돌아온 서류: '✓ 내 주소가 계약서에 들어갔어요'", sp(await inn.innerText().catch(() => '')) === '✓ 내 주소가 계약서에 들어갔어요')
    ok('돌아온 서류: 비어 있다는 줄은 없음', (await p.locator('[data-doc-addr-blank]').count()) === 0)
    ok('돌아온 서류: 본문에 주소가 들어감', (await p.locator('body').innerText()).includes(ADDR))
    const a2 = await anim(inn.locator('span').first())
    ok('돌아온 서류: ✓ 톡 0.25초', /pop/.test(a2) && /0\.25s/.test(a2), a2)
    if (SHOTS) await inn.screenshot({ path: `${SHOTS}/721-doc-in.png` }).catch(() => {})
    await p.goto(`${D}/docs/${DA}`, { waitUntil: 'networkidle' })
    ok("?addr=1 없이 열면 '들어갔어요' 줄 없음", (await p.locator('[data-doc-addr-in]').count()) === 0)

    // ── 6. 남의 서류 번호 · 서명한 서류 번호 · 이상한 번호 → 알약 없음 ──
    for (const [l, id] of [['남의 서류', DB], ['서명한 서류', DOC_SIGNED], ['이상한 번호', 'abc']]) {
      await p.goto(`${D}/me/profile?doc=${id}`, { waitUntil: 'networkidle' })
      ok(`내 정보 ?doc=${l}: 알약 없음`, (await p.locator('[data-profile-return]').count()) === 0)
    }
    await p.goto(`${D}/docs/${DB}`, { waitUntil: 'networkidle' })
    ok('남의 서류 화면: 열리지 않음 (주소 줄 없음)', (await p.locator('[data-doc-addr-blank], [data-doc-addr-in]').count()) === 0)

    // ── 7. 움직임 줄이기 ──
    await rest(`users?id=eq.${W}`, 'PATCH', { address: '' })
    await rest(`signed_docs?id=eq.${DA}`, 'PATCH', { worker: emb('') })
    const r = await page(W, { reduce: true })
    await r.goto(`${D}/docs/${DA}`, { waitUntil: 'networkidle' })
    const a3 = await anim(r.locator('[data-doc-addr-blank]'))
    ok('움직임 줄이기: 톡 없음', a3.startsWith('none'), a3)

    // ── 8. 관리자가 같은 서류를 보면 줄 없음 ──
    const ad = await page(A)
    await ad.goto(`${D}/docs/${DA}`, { waitUntil: 'networkidle' })
    ok('관리자 화면: 주소 줄 없음', (await ad.locator('[data-doc-addr-blank], [data-doc-addr-in]').count()) === 0)

    // ── 9. 디자인: 출석 체크 '여러 명 시간 한 번에 고치기' 오른쪽 '이날' ──
    const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
    await ad.goto(`${D}/admin/jobs/${J}?tab=att&date=${att.work_date}`, { waitUntil: 'networkidle' })
    const sum = ad.locator('[data-bulk-adjust] > summary')
    await sum.waitFor({ timeout: 10000 }).catch(() => {})
    ok("출석 체크: 제목 글자 그대로 '여러 명 시간 한 번에 고치기'", sp(await sum.innerText().catch(() => '')) === '여러 명 시간 한 번에 고치기', sp(await sum.innerText().catch(() => '')))
    const after = await sum.evaluate((e) => { const s = getComputedStyle(e, '::after'); return { c: s.content, fs: s.fontSize, ml: s.marginLeft } }).catch(() => ({}))
    ok("출석 체크: 오른쪽 작은 '이날' 표", after.c === '"이날"' && after.fs === '11px', JSON.stringify(after))
    const fit = await sum.evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 0)
    ok('출석 체크: 제목 줄 한 줄 높이 그대로', fit > 0 && fit <= 52, String(fit))
    ok('출석 체크: 360px 옆으로 넘침 없음', await noSide(ad))
    if (SHOTS) await sum.screenshot({ path: `${SHOTS}/721-att-sum.png` }).catch(() => {})

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    await rest(`signed_docs?id=eq.${DA}`, 'DELETE')
    await rest(`signed_docs?id=eq.${DB}`, 'DELETE')
    await rest(`doc_templates?id=eq.${T1}`, 'DELETE')
    await rest(`users?id=eq.${W2}`, 'DELETE')
    await rest(`users?id=eq.${W}`, 'PATCH', { address: addr0 })
    await rest(`signed_docs?id=eq.${DOC_PLAIN}`, 'PATCH', { worker: d0.worker })
    console.log(fails ? `FAILS ${fails}` : 'ALL PASS')
    process.exit(fails ? 1 : 0)
  }
})()
