// 묶음 520 (정기 개선 2026-12-09 08:35 KST)
// 기능 · 서명할 서류 맨 위 '서명 전에 확인해요' 카드 — 서식에 들어 있는 기간·시간·임금(대금)·지급일만, 본문에 채운 값 그대로
//   · 줄을 누르면 본문의 그 줄로 내려가 노란 바탕이 한 번 (움직임 줄이기면 바로 이동 · 노란 바탕만)
//   · 여러 날 공고에서 일부 날만 골랐으면 기간 아래 '내 근무 날 M/D(요일) · …'
//   · 핵심 칸이 2개 미만인 서류(서약서 등) · 이미 서명한 서류 · 담당자 화면에는 없음 · 다른 회사 서류는 그 회사 공고 값
// 디자인 · 서류 화면 '회사 · 공고' 줄: 건물 그림 + 전체 이름 → 첫 글자 표시 + 부르는 이름 (법인 표시 1px · 길게 누르면 전체 이름 · 표시는 열 때 톡 0.25초)
// node scripts/qa/batch520.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const DOC = 'dddddddd-0000-4000-8000-000000000004', DOC_SIGNED = 'dddddddd-0000-4000-8000-000000000005'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5200000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), J2 = id('cccccccc', 1), AP2 = id('eeeeeeee', 1), TPL2 = id('77777777', 1), DC2 = id('dddddddd', 1), TPL3 = id('77777777', 2), DC3 = id('dddddddd', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const anim = (loc) => loc.evaluate((el) => `${getComputedStyle(el).animationName} ${getComputedStyle(el).animationDuration}`).catch(() => '?')
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const WD = ['일', '월', '화', '수', '목', '금', '토']
const md = (d) => { const [y, m, dd] = d.split('-').map(Number); return `${m}/${dd}(${WD[new Date(Date.UTC(y, m - 1, dd)).getUTCDay()]})` }
const long = (d) => { const [y, m, dd] = d.split('-').map(Number); return `${y}년 ${m}월 ${dd}일` }

// 기본 근로계약서처럼 핵심 칸이 줄마다 있는 서식 (아래 조항이 길어서 핵심 줄이 첫 화면 밖으로)
const LABOR = [
  '# 근로계약서',
  '',
  '{{회사명}}(이하 "사업주")과 {{근로자명}}(이하 "근로자")은 다음과 같이 근로계약을 체결한다.',
  '',
  '## 1. 근로계약기간',
  '- {{근무기간}}',
  '',
  '## 2. 근무장소 및 업무',
  '- 근무장소: {{근무장소}}',
  '- 업무내용: {{업무내용}}',
  '',
  '## 3. 근로시간 및 휴게',
  '- 근로시간: {{근무시간}}',
  '- 휴게시간: {{휴게시간}}',
  '',
  '## 4. 임금',
  '- {{임금}}',
  '- 임금지급일: {{지급일}}',
  '',
  ...Array.from({ length: 14 }, (_, i) => `## ${5 + i}. 기타 조항 ${i + 1}\n- 이 계약에 정하지 않은 사항은 근로기준법 등 관계 법령에 따른다. 근로자는 성실히 근무한다.`),
].join('\n')
// 서약서: 기간 한 칸뿐 → 카드 없음
const PLEDGE = '# 서약서\n\n본인 {{근로자명}}은 {{근무기간}} {{행사명}} 행사 근무와 관련하여 다음 사항을 지킬 것을 서약합니다.\n- 안전 수칙을 지킵니다.'

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [d1] = await rest(`signed_docs?id=eq.${DOC}`)
  const [tpl] = await rest(`doc_templates?id=eq.${d1.template_id}`)
  await rest(`doc_templates?id=eq.${d1.template_id}`, 'PATCH', { body: LABOR })
  // 둘째 회사 · 그 회사 공고(오후 13~22시 · 일급)에 W 확정 · 그 회사 서류 1건 (같은 서식)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째오이공', verified: true, join_code: 'ZZZZ5201', created_at: at })
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('jobs', 'POST', { ...jb, id: J2, company_id: C2, company: { company_name: '주식회사 둘째오이공' }, title: '둘째회사 행사520', status: 'open', start_date: kday(3), end_date: kday(3), start_time: '13:00:00', end_time: '22:00:00', pay_type: 'daily', daily_wage: 120000, pay_day: '근무 다음 주 금요일', applications: [], attendance: [], created_at: at })
  const [j2] = await rest(`jobs?id=eq.${J2}`)
  await rest('applications', 'POST', { id: AP2, job_id: J2, user_id: W, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: j2, user: { id: W, name: '근무자', phone: '01033334444' } })
  await rest('doc_templates', 'POST', { ...tpl, id: TPL2, company_id: C2, body: LABOR })
  await rest('signed_docs', 'POST', { ...d1, id: DC2, job_id: J2, company_id: C2, template_id: TPL2, status: 'pending', created_at: '2026-10-02T00:00:00Z' })
  ok('준비: 둘째 회사 서류 · 서식 바꿈', (await rest(`signed_docs?id=eq.${DC2}`))[0]?.company_id === C2 && (await rest(`doc_templates?id=eq.${d1.template_id}`))[0]?.body === LABOR)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }
  const card = (p) => p.locator('[data-doc-facts]')
  const rows = (p) => p.locator('[data-doc-fact]').evaluateAll((l) => l.map((e) => ({ key: e.dataset.docFact, label: e.children[0]?.textContent?.trim(), value: e.children[1]?.firstElementChild?.textContent?.trim() })))
  const bodyLines = (p) => p.locator('[data-doc-body]').evaluate((el) => [...el.querySelectorAll('p, li, h1, h2')].map((e) => (e.textContent ?? '').trim()))
  const hit = (p) => p.locator('[data-fact-hit]')

  // ── 1. 우리 회사 서류: 카드 · 값이 본문과 같음 ──
  const w = await mk(W)
  await w.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  await card(w).waitFor({ timeout: 15000 }).catch(() => {})
  const r1 = await rows(w)
  ok("카드 '서명 전에 확인해요' 보임", (await card(w).count()) === 1 && one(await card(w).locator('h2').innerText().catch(() => '')) === '서명 전에 확인해요')
  ok('줄: 기간 · 시간 · 임금 · 지급일 (대금 없음)', JSON.stringify(r1.map((r) => r.label)) === '["기간","시간","임금","지급일"]', JSON.stringify(r1.map((r) => r.label)))
  const v = Object.fromEntries(r1.map((r) => [r.key, r.value]))
  ok(`기간 = '${long(base.start_date)}'`, v['근무기간'] === long(base.start_date), v['근무기간'])
  ok("시간 = '09:00 ~ 18:00'", v['근무시간'] === '09:00 ~ 18:00', v['근무시간'])
  ok("임금 = '시급 10,320원 (실제 근로시간 × 시급)'", v['임금'] === '시급 10,320원 (실제 근로시간 × 시급)', v['임금'])
  ok("지급일 = '익월 10일'", v['지급일'] === '익월 10일', v['지급일'])
  const lines1 = await bodyLines(w)
  ok('모든 값이 본문 줄에 그대로 있음', r1.every((r) => lines1.some((l) => l.includes(r.value))), JSON.stringify(r1.map((r) => r.value)))
  ok("하루짜리: '내 근무 날' 없음", (await w.locator('[data-doc-fact-mydays]').count()) === 0)
  const order = await w.evaluate(() => {
    const t = (s) => document.querySelector(s)?.getBoundingClientRect().top ?? -1
    return { forLine: t('[data-doc-for]'), card: t('[data-doc-facts]'), sheet: t('article.print-sheet') }
  })
  ok('자리: 회사·공고 줄 아래 · 서류 위 · 첫 화면 안', order.forLine < order.card && order.card < order.sheet && order.card < 300, JSON.stringify(order))
  ok('카드 열 때 살짝 올라옴 (rise 0.25초)', (await anim(card(w))) === 'rise 0.25s', await anim(card(w)))
  const ask = w.locator('[data-doc-facts-ask]')
  ok("'담당자에게 문의 →' → 이 공고 문의", (await ask.getAttribute('href')) === `/me/chat?job=${J}`)
  ok('카드 안 글이 넘치지 않음 · 360px 옆으로 안 밀림', (await card(w).evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.getBoundingClientRect().right <= innerWidth)) && (await noSide(w)))
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/520-facts.png` }).catch(() => {})

  // ── 2. '임금' 줄을 누르면 본문의 그 줄로 · 노란 바탕 ──
  const y0 = await w.evaluate(() => scrollY)
  await w.locator('[data-doc-fact="임금"]').click()
  await w.waitForTimeout(250)
  const h = hit(w)
  ok('본문의 임금 줄에 표시', (await h.count()) === 1 && (await h.getAttribute('data-fact-hit')) === '임금' && one(await h.innerText()) === v['임금'])
  ok('노란 바탕이 한 번 (acc-flash 1.2초)', (await anim(h)) === 'acc-flash 1.2s', await anim(h))
  await w.waitForTimeout(700)
  const box = await h.evaluate((el) => { const r = el.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom) } }).catch(() => null)
  ok('그 줄이 화면 안으로 내려옴', !!box && box.top > 0 && box.bottom < 740 && (await w.evaluate(() => scrollY)) > y0 + 100, JSON.stringify(box))
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/520-hit.png` }).catch(() => {})
  await w.waitForTimeout(1200)
  ok('1.7초 뒤 표시가 사라짐', (await hit(w).count()) === 0)
  // 다른 줄을 이어 누르면 앞 표시는 떼고 새 줄만
  await w.evaluate(() => scrollTo(0, 0))
  await w.locator('[data-doc-fact="근무시간"]').click()
  await w.waitForTimeout(150)
  await w.evaluate(() => scrollTo(0, 0))
  await w.locator('[data-doc-fact="지급일"]').click()
  await w.waitForTimeout(150)
  ok('이어 누르면 표시는 마지막 줄 하나만', (await hit(w).count()) === 1 && (await hit(w).getAttribute('data-fact-hit')) === '지급일')

  // ── 3. 회사 줄: 첫 글자 표시 + 부르는 이름 ──
  const lbl = w.locator('[data-doc-for] [data-company-label]')
  const li = await lbl.evaluate((el) => ({ core: el.dataset.companyLabel, title: el.title, mark: el.querySelector('[data-company-mark]')?.textContent?.trim(), legal: [...el.querySelectorAll('[data-legal]')].map((x) => x.getBoundingClientRect().width), text: el.textContent })).catch(() => null)
  ok("회사 줄: 첫 글자 '테' + 부르는 이름 '테스트' · 전체 이름은 title", !!li && li.core === '테스트' && li.title === '주식회사 테스트' && li.mark === '테' && one(li.text) === '테주식회사 테스트', JSON.stringify(li))
  ok("'주식회사'는 1px 안쪽", !!li && li.legal.length === 1 && li.legal[0] <= 1)
  ok('건물 그림 없음 (첫 글자 표시가 대신)', (await w.locator('[data-doc-for] svg').count()) === 0)
  ok('첫 글자 표시 열 때 톡 (pop 0.25초)', (await anim(w.locator('[data-doc-for] [data-company-mark]'))) === 'pop 0.25s', await anim(w.locator('[data-doc-for] [data-company-mark]')))
  ok("줄 글은 '테 주식회사 테스트 · 공고'", one(await w.locator('[data-doc-for]').innerText()) === `테 주식회사 테스트 · ${base.title}`, one(await w.locator('[data-doc-for]').innerText()))
  ok('회사 줄 한 줄 · 360px', await w.locator('[data-doc-for]').evaluate((el) => el.getBoundingClientRect().height < 26))

  // ── 4. 다른 회사 서류: 그 회사 공고 값 · 그 회사 첫 글자 ──
  await w.goto(`${D}/docs/${DC2}`, { waitUntil: 'networkidle' })
  await card(w).waitFor({ timeout: 15000 }).catch(() => {})
  const v2 = Object.fromEntries((await rows(w)).map((r) => [r.key, r.value]))
  ok("둘째 회사 서류: 시간 '13:00 ~ 22:00' · 임금 '일급 120,000원' · 지급일 그 공고 것", v2['근무시간'] === '13:00 ~ 22:00' && v2['임금'] === '일급 120,000원' && v2['지급일'] === '근무 다음 주 금요일' && v2['근무기간'] === long(kday(3)), JSON.stringify(v2))
  const li2 = await w.locator('[data-doc-for] [data-company-label]').evaluate((el) => ({ core: el.dataset.companyLabel, mark: el.querySelector('[data-company-mark]')?.textContent?.trim() })).catch(() => null)
  ok("둘째 회사 줄: '둘' + '둘째오이공'", li2?.core === '둘째오이공' && li2?.mark === '둘', JSON.stringify(li2))
  ok('둘째 회사 서류도 360px 옆으로 안 밀림', await noSide(w))

  // ── 5. 여러 날 공고에서 일부 날만: '내 근무 날' ──
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: kday(0), end_date: kday(4) })
  await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`, 'PATCH', { available_dates: [kday(2), kday(0), kday(9)] })
  await w.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  await card(w).waitFor({ timeout: 15000 }).catch(() => {})
  const myd = one(await w.locator('[data-doc-fact-mydays]').innerText().catch(() => ''))
  ok(`'내 근무 날 ${md(kday(0))} · ${md(kday(2))}' (기간 밖 날짜는 뺌 · 날짜 순)`, myd === `내 근무 날 ${md(kday(0))} · ${md(kday(2))}`, myd)
  ok(`기간 = '${long(kday(0))} ~ ${long(kday(4))}'`, (await rows(w)).find((r) => r.key === '근무기간')?.value === `${long(kday(0))} ~ ${long(kday(4))}`)
  ok('여러 날: 360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) { await card(w).scrollIntoViewIfNeeded().catch(() => {}); await card(w).screenshot({ path: `${SHOTS}/520-mydays.png` }).catch(() => {}) }
  await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`, 'PATCH', { available_dates: [kday(0), kday(1), kday(2), kday(3), kday(4)] })
  await w.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  await card(w).waitFor({ timeout: 15000 }).catch(() => {})
  ok("모든 날을 골랐으면 '내 근무 날' 없음", (await w.locator('[data-doc-fact-mydays]').count()) === 0)
  await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`, 'PATCH', { available_dates: [kday(0), kday(1), kday(2), kday(3)] })
  await w.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  await card(w).waitFor({ timeout: 15000 }).catch(() => {})
  ok("4일이면 '… 외 1일'", one(await w.locator('[data-doc-fact-mydays]').innerText().catch(() => '')) === `내 근무 날 ${md(kday(0))} · ${md(kday(1))} · ${md(kday(2))} 외 1일`, one(await w.locator('[data-doc-fact-mydays]').innerText().catch(() => '')))
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: base.start_date, end_date: base.end_date })
  await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`, 'PATCH', { available_dates: null })

  // ── 6. 카드가 없는 경우: 서약서 · 서명한 서류 · 담당자 화면 · 예전 서식 ──
  await rest('doc_templates', 'POST', { ...tpl, id: TPL3, body: PLEDGE, title: '서약서' })
  await rest('signed_docs', 'POST', { ...d1, id: DC3, template_id: TPL3, title: '서약서', status: 'pending', created_at: '2026-10-03T00:00:00Z' })
  await w.goto(`${D}/docs/${DC3}`, { waitUntil: 'networkidle' })
  await w.locator('[data-doc-body]').waitFor({ timeout: 15000 }).catch(() => {})
  ok('서약서(기간 한 칸뿐): 카드 없음 · 서명 칸은 그대로', (await card(w).count()) === 0 && (await w.locator('#sign').count()) === 1)
  await w.goto(`${D}/docs/${DOC_SIGNED}`, { waitUntil: 'networkidle' })
  await w.locator('[data-doc-body]').waitFor({ timeout: 15000 }).catch(() => {})
  ok('서명한 서류: 카드 없음', (await card(w).count()) === 0)
  const a = await mk(A)
  await a.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  await a.locator('[data-doc-body]').waitFor({ timeout: 15000 }).catch(() => {})
  ok('담당자가 연 서명 대기 서류: 카드 없음', (await card(a).count()) === 0 && (await a.locator('[data-doc-body]').count()) === 1)
  await rest(`doc_templates?id=eq.${d1.template_id}`, 'PATCH', { body: tpl.body })
  await w.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  await w.locator('[data-doc-body]').waitFor({ timeout: 15000 }).catch(() => {})
  ok('핵심 칸이 없는 서식(예전 가짜 서식): 카드 없음', (await card(w).count()) === 0)
  await rest(`doc_templates?id=eq.${d1.template_id}`, 'PATCH', { body: LABOR })

  // ── 7. 움직임 줄이기: 카드·첫 글자 톡 없음 · 누르면 바로 이동 + 노란 바탕만 ──
  const r = await mk(W, { reduce: true })
  await r.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  await card(r).waitFor({ timeout: 15000 }).catch(() => {})
  ok('움직임 줄이기: 카드 올라옴 없음', (await anim(card(r))).startsWith('none'), await anim(card(r)))
  ok('움직임 줄이기: 첫 글자 톡 없음', (await anim(r.locator('[data-doc-for] [data-company-mark]'))).startsWith('none'))
  await r.locator('[data-doc-fact="근무시간"]').click()
  await r.waitForTimeout(120)
  const rh = hit(r)
  const rs = await rh.evaluate((el) => ({ an: getComputedStyle(el).animationName, bg: getComputedStyle(el).backgroundColor, top: el.getBoundingClientRect().top })).catch(() => null)
  ok('움직임 줄이기: 움직임 없이 노란 바탕 · 바로 화면 안', !!rs && rs.an === 'none' && rs.bg === 'rgb(254, 243, 199)' && rs.top > 0 && rs.top < 740, JSON.stringify(rs))

  // ── 8. 카드가 있어도 서명은 예전 그대로 ──
  await w.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  await w.locator('canvas').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  const cb = await w.locator('canvas').boundingBox()
  await w.mouse.move(cb.x + 30, cb.y + 100)
  await w.mouse.down()
  for (let i = 1; i <= 12; i++) await w.mouse.move(cb.x + 30 + i * 18, cb.y + 100 + (i % 2 ? -30 : 30))
  await w.mouse.up()
  await w.locator('input[name=agree]').check()
  await w.getByRole('button', { name: '서명하고 제출하기' }).click()
  await w.waitForURL((u) => !u.pathname.endsWith(DOC) || u.search.includes('m='), { timeout: 15000 }).catch(() => {})
  await w.waitForTimeout(800)
  ok('서명 제출됨 (서류 상태 signed)', (await rest(`signed_docs?id=eq.${DOC}`))[0]?.status === 'signed')
  await w.goto(`${D}/docs/${DOC}`, { waitUntil: 'networkidle' })
  ok('서명한 뒤 그 서류: 카드 없음', (await card(w).count()) === 0)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
