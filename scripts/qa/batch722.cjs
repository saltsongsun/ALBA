// ✏️ 정기 개선 2026-12-31 17:35 새 파일
// 기능(관리자 현장 운영 · 서명) · 공고 서류 탭 '서명 안 한 n명' 칸에 '📍 계약서 주소 빈 사람 n명 · 주소 안내 문자'
//   서식에 {{주소}} 칸이 있는 서명 전 서류 + 근무자 주소가 비었을 때만 · 이 회사·이 공고 서류만 · 주소 값은 안 보임
//   전화 칩(5명까지)에는 이름 뒤 작은 '주소' 표 (::after · 칩 글자 그대로) · 다른 회사 관리자는 못 봄
// 디자인 · '서식에 빠진 칸' 줄과 근무자 서류 '안 보이는 것' 줄: 넘치면 칸 이름 사이에서만 줄 바꿈 ('·'는 앞 칸에 붙음 · 글자 그대로)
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

const T1 = 'eeeeeeee-0000-4000-8000-000000007221' // {{주소}} 칸 있는 서식
const DA = 'dddddddd-0000-4000-8000-000000007221' // 근무자(W) 서명 전 · 주소 칸 서식 · 이 공고
const DOC_PLAIN = 'dddddddd-0000-4000-8000-000000000004' // 주소 칸 없는 seed 서식 · 서명 전
const CX = '99999999-0000-4000-8000-000000007221' // 남의 회사
const X = 'aaaaaaaa-0000-4000-8000-000000007221' // 남의 회사 대표
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const addr0 = uw.address
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [d0] = await rest(`signed_docs?id=eq.${DOC_PLAIN}`)
  const [t0] = await rest(`doc_templates?id=eq.${d0.template_id}`)
  const [app] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const appUser0 = app?.user ?? null
  const emb = (a) => ({ ...(d0.worker ?? {}), address: a })
  ok('준비: seed 서류가 이 공고 서류', d0.job_id === J && !!app, `${d0.job_id} ${!!app}`)
  const setAddr = async (a) => {
    await rest(`users?id=eq.${W}`, 'PATCH', { address: a })
    if (app && appUser0) await rest(`applications?id=eq.${app.id}`, 'PATCH', { user: { ...appUser0, address: a } })
  }
  await rest('doc_templates', 'POST', { ...t0, id: T1, title: '근로계약서 722', body: '# 근로계약서\n\n근로자: {{근로자명}}\n\n주소: {{주소}}', is_default: false, company_id: C1 })
  const now = new Date().toISOString()
  await rest('signed_docs', 'POST', { ...d0, id: DA, company_id: C1, job_id: J, template_id: T1, title: '근로계약서 722', status: 'pending', signed_at: null, body: null, worker: emb(''), created_at: now })
  await rest(`signed_docs?id=eq.${DOC_PLAIN}`, 'PATCH', { worker: emb('') })
  await setAddr('')
  await rest('companies', 'POST', { ...c1, id: CX, company_name: '남의722', join_code: 'HD7221ZQ', business_no: null, seal_image: null, created_at: now })
  await rest('users', 'POST', { ...ua, id: X, name: '남대표722', phone: null, is_super: false, active: true })
  await rest('company_members', 'POST', { company_id: CX, user_id: X, role: 'owner', created_at: now })

  const b = await chromium.launch()
  const errs = []
  const page = async (who, { reduce = false, company = null } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.setItem('photo-prompt-later', '1') } catch {} })
    const ck = [{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }]
    if (company) ck.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(ck)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const docsTab = async (p) => {
    const r = await p.goto(`${D}/admin/jobs/${J}?tab=docs`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(400)
    return r
  }
  try {
    // ── 1. 주소 칸 서식 + 주소 빈 근무자 → 한 줄 ──
    const p = await page(A)
    await docsTab(p)
    const line = p.locator('#unsigned [data-unsigned-addr]')
    ok("서류 탭: '서명 안 한' 칸에 '계약서 주소 빈 사람' 한 줄", (await line.count()) === 1)
    ok('서류 탭: 사람 수 1', (await line.getAttribute('data-unsigned-addr').catch(() => '')) === '1')
    const head = sp(await line.locator('b').first().innerText().catch(() => ''))
    ok("서류 탭: 글자 '📍 계약서 주소 빈 사람 1명'", head === '📍 계약서 주소 빈 사람 1명', head)
    ok('서류 탭: 칩이 있으면(5명까지) 이름 되풀이 없음', (await line.locator('[data-unsigned-addr-names]').count()) === 0)
    const sms = line.locator('a[href^="sms:"]')
    ok("서류 탭: '주소 안내 문자' 버튼", (await sms.count()) === 1 && sp(await sms.innerText().catch(() => '')) === '주소 안내 문자')
    const href = decodeURIComponent((await sms.getAttribute('href').catch(() => '')) || '')
    ok('서류 탭: 문자에 공고 이름 · 주소 안내 · 내 정보 주소 칸 링크', /\[.+ · .+\]/.test(href) && href.includes('근로계약서에 주소가 들어가요') && href.includes('/me/profile#address'), href.replace(/01[0-9]-?[0-9]{3,4}-?[0-9]{4}/g, '[phone]').slice(0, 160))
    const a1 = await anim(line)
    ok('서류 탭: 톡 0.25초', /pop/.test(a1) && /0\.25s/.test(a1), a1)
    const lh = await line.evaluate((e) => Math.round(e.getBoundingClientRect().height))
    const bh = await line.locator('b').first().evaluate((e) => Math.round(e.getBoundingClientRect().height))
    ok('서류 탭: 360px 한 줄 (두 줄로 안 꺾임)', lh <= 44 && bh <= 20, `${lh} ${bh}`)
    // 칩 '주소' 표
    const chip = p.locator('#unsigned [data-unsigned-call] a[data-unsigned-call-addr]')
    ok("서류 탭: 그 사람 전화 칩에 '주소' 표", (await chip.count()) === 1)
    const after = await chip.evaluate((e) => getComputedStyle(e, '::after').content).catch(() => '')
    ok("서류 탭: 표는 ::after '주소'", after === '"주소"', after)
    const ct = sp(await chip.evaluate((e) => e.textContent).catch(() => ''))
    ok('서류 탭: 칩 글자 그대로 (이름만)', ct === uw.name, ct)
    ok('서류 탭: 칩 aria 그대로', (await chip.getAttribute('aria-label').catch(() => '')) === `${uw.name}에게 전화`)
    ok('서류 탭: 360px 옆으로 넘침 없음', await noSide(p))
    if (SHOTS) {
      const bb = await line.boundingBox()
      if (bb) await p.screenshot({ path: `${SHOTS}/722-addr-line.png`, fullPage: true, clip: { x: Math.max(0, bb.x - 6), y: bb.y - 6, width: Math.min(360, bb.width + 12), height: bb.height + 12 } }).catch(() => {})
    }
    // 누르면 토스트 (버튼 줄 글자 그대로)
    const rowText = sp(await line.innerText().catch(() => ''))
    await sms.click()
    const t = p.locator('[data-sms-ack]')
    await t.waitFor({ timeout: 3000 }).catch(() => {})
    ok("서류 탭: 누르면 '💬 문자 앱을 열었어요 · 받는 사람 1명'", sp(await t.innerText().catch(() => '')) === '💬 문자 앱을 열었어요 · 받는 사람 1명', sp(await t.innerText().catch(() => '')))
    ok('서류 탭: 줄 글자 그대로 (토스트는 body로)', sp(await line.innerText().catch(() => '')) === rowText && (await line.locator('[data-sms-ack]').count()) === 0)

    // ── 2. 움직임 줄이기 ──
    const r = await page(A, { reduce: true })
    await docsTab(r)
    const a2 = await anim(r.locator('#unsigned [data-unsigned-addr]'))
    ok('움직임 줄이기: 움직임 없음', /^none/.test(a2), a2)
    await r.context().close()

    // ── 3. 주소를 채우면 줄·표 없음 ──
    await setAddr('경남 진주시 남강로 722')
    await docsTab(p)
    ok('주소 채움: 줄 없음', (await p.locator('[data-unsigned-addr]').count()) === 0)
    ok("주소 채움: 칩 '주소' 표 없음", (await p.locator('[data-unsigned-call-addr]').count()) === 0)
    ok('주소 채움: 서명 안 한 칸은 그대로', (await p.locator('#unsigned [data-unsigned-call] a').count()) >= 1)
    await setAddr('')

    // ── 4. 서명한 서류면 줄 없음 (주소 칸 서식이어도) ──
    await rest(`signed_docs?id=eq.${DA}`, 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
    await docsTab(p)
    ok('서명한 주소 칸 서류: 줄 없음', (await p.locator('[data-unsigned-addr]').count()) === 0)

    // ── 5. 주소 칸 없는 서식이면 줄 없음 + 디자인: 빠진 칸 줄바꿈 ──
    await rest(`signed_docs?id=eq.${DA}`, 'PATCH', { status: 'pending', signed_at: null, template_id: t0.id })
    await docsTab(p)
    ok('주소 칸 없는 서식: 줄 없음', (await p.locator('[data-unsigned-addr]').count()) === 0)
    const gap = p.locator('[data-tpl-gap-sub]').first()
    const gt = await gap.innerText().catch(() => '')
    ok("빠진 칸 줄: 글자 그대로 '근로계약서 · 기간·시간·휴게·임금·지급일·장소·업무'", gt === '근로계약서 · 기간·시간·휴게·임금·지급일·장소·업무', gt)
    const parts = await gap.evaluate((e) => [...e.querySelectorAll('span.whitespace-nowrap')].map((s) => ({ t: s.textContent, n: s.getClientRects().length, y: Math.round(s.getBoundingClientRect().top) })))
    ok('빠진 칸 줄: 칸 이름 7개를 묶음으로', parts.length === 7 && parts.map((x) => x.t).join('') === '기간·시간·휴게·임금·지급일·장소·업무', JSON.stringify(parts.map((x) => x.t)))
    ok("빠진 칸 줄: 이름 안에서 안 끊김 · '·'는 앞 이름에 붙음", parts.every((x, i) => x.n === 1 && (i === parts.length - 1 ? !x.t.endsWith('·') : x.t.endsWith('·')) && !x.t.startsWith('·')), JSON.stringify(parts.map((x) => x.n)))
    const lines = new Set(parts.map((x) => x.y)).size
    ok('빠진 칸 줄: 두 줄 이내', lines <= 2, String(lines))
    ok('빠진 칸 줄: 360px 옆으로 넘침 없음', await noSide(p))
    if (SHOTS) {
      const card = gap.locator('xpath=ancestor::a[1]')
      const bb = (await card.count()) ? await card.boundingBox() : await gap.boundingBox()
      if (bb) await p.screenshot({ path: `${SHOTS}/722-gap.png`, fullPage: true, clip: { x: Math.max(0, bb.x - 4), y: bb.y - 4, width: Math.min(360, bb.width + 8), height: bb.height + 8 } }).catch(() => {})
    }
    await rest(`signed_docs?id=eq.${DA}`, 'PATCH', { template_id: T1 })

    // ── 6. 다른 회사 관리자: 이 공고·줄 못 봄 ──
    const o = await page(X, { company: CX })
    const ro = await o.goto(`${D}/admin/jobs/${J}?tab=docs`, { waitUntil: 'networkidle' })
    await o.waitForTimeout(300)
    ok('다른 회사 관리자: 이 공고 서류 탭 못 봄', (await o.locator('#unsigned').count()) === 0 && (await o.locator('[data-tpl-gap-sub]').count()) === 0, String(ro?.status()))
    ok('다른 회사 관리자: 주소 줄 없음', (await o.locator('[data-unsigned-addr]').count()) === 0 && (await o.locator('[data-unsigned-call-addr]').count()) === 0)
    await o.context().close()

    // ── 7. 근무자 서류 '안 보이는 것' 줄도 이름 사이에서만 줄 바꿈 ──
    const w = await page(W)
    await w.goto(`${D}/docs/${DOC_PLAIN}`, { waitUntil: 'networkidle' })
    const miss = w.locator('span', { hasText: /^안 보이는 것:/ }).first()
    const mt = await miss.innerText().catch(() => '')
    ok("근무자 서류: '안 보이는 것: 기간·시간·휴게·임금·지급일·장소·업무' 글자 그대로", mt.includes('안 보이는 것: 기간·시간·휴게·임금·지급일·장소·업무'), mt.slice(0, 80))
    const mp = await miss.evaluate((e) => [...e.querySelectorAll('span.whitespace-nowrap')].map((s) => s.getClientRects().length)).catch(() => [])
    ok('근무자 서류: 이름 안에서 안 끊김', mp.length >= 4 && mp.every((n) => n === 1), JSON.stringify(mp))
    ok('근무자 서류: 360px 옆으로 넘침 없음', await noSide(w))
    // 근무자 화면에 관리자 줄 없음
    ok('근무자 서류: 관리자 주소 줄 없음', (await w.locator('[data-unsigned-addr]').count()) === 0)
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    ok('실행 오류 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    await rest(`signed_docs?id=eq.${DA}`, 'DELETE')
    await rest(`doc_templates?id=eq.${T1}`, 'DELETE')
    await rest(`signed_docs?id=eq.${DOC_PLAIN}`, 'PATCH', { worker: d0.worker })
    await rest(`users?id=eq.${W}`, 'PATCH', { address: addr0 })
    if (app && appUser0) await rest(`applications?id=eq.${app.id}`, 'PATCH', { user: appUser0 })
    await rest(`company_members?company_id=eq.${CX}`, 'DELETE')
    await rest(`users?id=eq.${X}`, 'DELETE')
    await rest(`companies?id=eq.${CX}`, 'DELETE')
    console.log(fails ? `FAIL ${fails}` : 'ALL PASS')
    process.exit(fails ? 1 : 0)
  }
})()
