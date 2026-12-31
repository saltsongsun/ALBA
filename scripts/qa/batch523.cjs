// 묶음 523 (정기 개선 2026-12-09 17:35 KST)
// 기능 · 관리자 홈 '확인할 일': 진행·예정 공고가 앱으로 받는 계약서 서식에 꼭 넣을 칸이 빠졌으면 서식마다 한 줄
//   '서식에 휴게·지급일 칸 없음 2칸' / '서식에 꼭 넣을 칸 없음 7칸' · 아래 '근로계약서 · 공고 이름' (공고 여럿이면 '공고 n개에 씀')
//   · 누르면 서식의 빠진 칸 상자로 (공고가 하나면 &job=) · 오늘·내일 근무 확정자가 있으면 빨강, 아니면 주황
//   · 이 회사 서식만 (다른 회사 서식·다른 회사 공고 안 섞임) · 종이 계약·종료·취소·끝난 공고·확정자 없는 마감 공고는 빼고
// 기능 · 근무자 서명 화면: 계약서에 꼭 적을 내용이 서식에도 글에도 없으면 '계약서에 휴게·지급일이 안 보여요 · 서명 전에 담당자에게 물어보기 ›'
//   · 서식에 글로 직접 적었으면 그 칸은 안 셈 · 서약서·관리자 화면·서명한 서류는 없음
// 디자인 · '확인할 일' 아이콘 동그라미를 숫자 색에 맞춰 옅게 (빨강·주황·보라·파랑) · 누르는 동안 0.15초 작아짐
//   · 서명 화면 줄 0.25초 톡 · 움직임 줄이기면 끔 · 360px 옆 밀림 없음
// node scripts/qa/batch523.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const J = 'cccccccc-0000-4000-8000-000000000003'
const DOC = 'dddddddd-0000-4000-8000-000000000004'
const TPL = 'ffffffff-0000-4000-8000-000000000007'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5230000 + n).toString(16).padStart(12, '0')}`
const J2 = id('cccccccc', 1) // 같은 회사 · 5일 뒤 모집 중 (같은 서식)
const J3 = id('cccccccc', 2) // 같은 회사 · 5일 뒤 · 다른 서식 TPL2 (확정자 없음 → 주황)
const OJ = id('cccccccc', 3) // 다른 회사 공고 (다른 회사 서식 OT)
const PJ = id('cccccccc', 4) // 같은 회사 · 종이 계약 (TPL3)
const XJ = id('cccccccc', 5) // 같은 회사 공고인데 다른 회사 서식 번호를 넣음 (OT)
const TPL2 = id('ffffffff', 1)
const TPL3 = id('ffffffff', 2)
const OT = id('ffffffff', 3)
const PLEDGE = id('ffffffff', 4)
const PDOC = id('dddddddd', 1)
const OC = id('eeeeeeee', 9)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const anim = (loc) => loc.evaluate((el) => `${getComputedStyle(el).animationName} ${getComputedStyle(el).animationDuration}`).catch(() => '?')
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 86400e3).toISOString().slice(0, 10)

const BASIC = ['# 근로계약서', '', '{{근로자명}}과 회사는 다음과 같이 근로계약을 맺는다.', '', '## 1. 기간', '- {{근무기간}}', '', '## 2. 근로시간', '- {{근무시간}}', '', '## 3. 임금', '- {{임금}}', '', '## 4. 장소·업무', '- {{근무장소}}', '- {{업무내용}}'].join('\n')
// 휴게는 칸 없이 글로 직접 적음 (점심) → 근무자 화면에는 '지급일'만
const WRITTEN = BASIC.replace('- {{근무시간}}', '- {{근무시간}}\n- 휴게시간: 12:00~13:00 점심')
const FULL = `${BASIC}\n- 휴게시간: {{휴게시간}}\n- 임금지급일: {{지급일}}`

;(async () => {
  const [tpl] = await rest(`doc_templates?id=eq.${TPL}`)
  const [job] = await rest(`jobs?id=eq.${J}`)
  const [doc] = await rest(`signed_docs?id=eq.${DOC}`)
  ok('준비: 공고는 앱 계약 · 이름만 있는 서식 · 근무자 서명 대기', job?.contract_method === 'app' && job?.required_docs?.includes(TPL) && tpl?.body === '# 계약서\n\n{{근로자명}}' && doc?.status === 'pending', JSON.stringify([job?.contract_method, tpl?.body, doc?.status]))
  // 저녁(18시 넘어)에 돌리면 오늘 공고 근무가 끝난 것으로 빠지므로, 테스트 동안만 오늘 공고 끝 시각을 23:59로 (끝나면 되돌림)
  const jobEnd = job?.end_time
  await rest(`jobs?id=eq.${J}`, 'PATCH', { end_time: '23:59:00' })
  const base = { ...job, end_time: '23:59:00' }
  delete base.applications
  delete base.company
  await rest('doc_templates', 'POST', { ...tpl, id: TPL2, title: '단기 계약서', body: BASIC })
  await rest('doc_templates', 'POST', { ...tpl, id: TPL3, title: '종이용 계약서', body: '# 계약서' })
  await rest('doc_templates', 'POST', { ...tpl, id: OT, company_id: OC, title: '다른회사서식523', body: '# 계약서' })
  await rest('doc_templates', 'POST', { ...tpl, id: PLEDGE, kind: 'pledge', title: '서약서523', body: '# 서약서\n\n{{근로자명}}' })
  await rest('jobs', 'POST', { ...base, id: OJ, company_id: OC, title: '다른 회사 공고 523', required_docs: [OT] })
  await rest('jobs', 'POST', { ...base, id: PJ, title: '종이 계약 공고 523', contract_method: 'paper', required_docs: [TPL3], start_date: kday(5), end_date: kday(5) })
  await rest('jobs', 'POST', { ...base, id: XJ, title: '섞인 번호 공고 523', required_docs: [OT], start_date: kday(6), end_date: kday(6) })

  const b = await chromium.launch()
  const errs = []
  const mk = async (who, reduce = false) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    // ✏️ 사용자 요청 2026-12-22: 대시보드 '확인할 일'이 상황 버튼 4개로 묶여서 닫힌 상황의 줄은 안 보임 → 이 시험은 줄 내용을 보므로 상황을 모두 펼친 채로 봄 (묶음·버튼 자체는 batch620이 봄)
    //   예전: 이 줄 없음 (모든 줄이 한 목록으로 늘 보였음)
    await ctx.addInitScript(() => { const all = () => document.querySelectorAll('details[data-todo-sit]').forEach((d) => { if (d.hasAttribute('name')) d.removeAttribute('name'); if (!d.open) d.open = true }); new MutationObserver(all).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'name'] }) })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message))
    return p
  }
  const a = await mk(A)
  const home = async (p) => {
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    await p.locator('[data-todo]').first().waitFor({ timeout: 15000 }).catch(() => {})
  }
  const row = (p, t = TPL) => p.locator(`[data-todo="tplgap-${t}"]`)

  // ── 1) 이름만 있는 서식 (7칸 빠짐) · 오늘 근무 확정자 → 빨강 ──
  await home(a)
  const r1 = row(a)
  ok("'서식에 꼭 넣을 칸 없음 · 7칸'", one(await r1.innerText().catch(() => '')).startsWith('서식에 꼭 넣을 칸 없음') && one(await r1.locator('b').last().innerText().catch(() => '')) === '7칸', one(await r1.innerText().catch(() => '')))
  ok("아래 줄 '근로계약서 · 공고 이름'", one(await r1.innerText().catch(() => '')).includes(`근로계약서 · ${job.title}`), one(await r1.innerText().catch(() => '')))
  ok('공고가 하나면 → 서식 편집의 빠진 칸 + 돌아올 공고', (await r1.locator('a').first().getAttribute('href')) === `/admin/docs/${TPL}?need=1&job=${J}`, await r1.locator('a').first().getAttribute('href'))
  ok('오늘 근무 확정자가 있으면 빨강', ((await r1.locator('b').last().getAttribute('class')) ?? '').includes('text-rose-600'))
  const total = Number(one(await a.locator('[data-todo-total]').innerText()))
  // ✏️ 정기 개선 2026-12-10 06:35: 서식에 빠진 칸 줄은 칸 수(7) 대신 서식 1개로 셈 · 예전: '합계 = 줄 숫자 더한 값 (7칸 포함)' total >= 7
  const sum = await a.locator('[data-todo]').evaluateAll((els) => els.reduce((t, el) => { const b = ([...el.querySelectorAll('b')].pop()?.textContent ?? '0').trim(); return t + (/칸$/.test(b) ? 1 : Number(b.replace(/\D/g, '') || 0)) }, 0))
  ok('합계 = 줄 숫자 더한 값 (서식 칸 줄은 1)', total === sum && total >= 1, `${total} / ${sum}`)
  // 회사 분리 · 빼는 공고
  // ✏️ 정기 개선 2026-12-30 06:35: 새 '2027년 최저임금보다 낮은 공고' 할 일 줄은 공고 이름(1/4 근무 · 시급 10,320원인 '종이 계약 공고 523')을 보여 줘서 이 서식 검사에서는 뺌
  //   예전: const all = (await a.locator('[data-todo]').allInnerTexts()).join(' ')
  // ✏️ 정기 개선 2026-12-31 09:35: 새 '공휴일 근무' 할 일 줄도 공고 이름을 보여 줘서(1/1 신정에 확정자가 있는 공고) 이 서식 검사에서는 뺌
  //   예전: const all = (await a.locator('[data-todo]:not([data-todo="wage27"])').allInnerTexts()).join(' ')
  const all = (await a.locator('[data-todo]:not([data-todo="wage27"]):not([data-todo="holiday"])').allInnerTexts()).join(' ')
  ok('다른 회사 서식·공고는 안 섞임', (await row(a, OT).count()) === 0 && !all.includes('다른회사서식523') && !all.includes('다른 회사 공고 523'))
  ok('우리 공고에 다른 회사 서식 번호를 넣어도 안 읽음', !all.includes('섞인 번호 공고 523'))
  ok('종이로 받는 공고의 계약서는 안 셈', (await row(a, TPL3).count()) === 0 && !all.includes('종이 계약 공고 523'))
  ok('서식 글(body)은 화면으로 안 보냄', !(await a.content()).includes('{{근로자명}}과 회사는'))

  // ── 2) 디자인: 아이콘 동그라미 색 · 누를 때 0.15초 ──
  const tint = r1.locator('[data-todo-tint]')
  ok('빨간 줄 아이콘은 옅은 빨강 (data-todo-tint=rose)', (await tint.getAttribute('data-todo-tint')) === 'rose' && ((await tint.getAttribute('class')) ?? '').includes('bg-rose-50'))
  const tints = await a.locator('[data-todo-tint]').evaluateAll((els) => els.map((e) => e.getAttribute('data-todo-tint')))
  const bnums = await a.locator('[data-todo]').evaluateAll((els) => els.map((e) => ([...e.querySelectorAll('b')].pop()?.className ?? '').match(/text-(rose|amber|violet|brand)-\d+/)?.[1] ?? 'none'))
  ok('모든 줄: 아이콘 색 = 숫자 색', tints.length > 0 && tints.every((t, i) => t === bnums[i]), JSON.stringify([tints, bnums]))
  const tr = await tint.evaluate((el) => `${getComputedStyle(el).transitionProperty} ${getComputedStyle(el).transitionDuration}`)
  ok('누르는 동안 작아짐 0.15초', /transform/.test(tr) && /0\.15s/.test(tr), tr)
  const bgs = await tint.evaluate((el) => {
    const ref = document.createElement('span')
    ref.className = 'bg-bg'
    document.body.append(ref)
    const gray = getComputedStyle(ref).backgroundColor
    ref.remove()
    return [getComputedStyle(el).backgroundColor, gray]
  })
  ok('바탕이 예전 회색(bg-bg)과 다름 (옅은 빨강)', bgs[0] !== bgs[1] && bgs[0] !== 'rgba(0, 0, 0, 0)', JSON.stringify(bgs))
  ok('360px 옆 밀림 없음 (홈)', await noSide(a))
  if (SHOTS) await a.locator('[data-todo]').first().locator('xpath=ancestor::section[1]').screenshot({ path: `${SHOTS}/523-home-todo.png` })

  // 누르면 서식 편집 · 빠진 칸 상자
  await r1.locator('a').first().click()
  await a.waitForURL(/\/admin\/docs\//, { timeout: 15000 }).catch(() => {})
  await a.locator('[data-tpl-needs="missing"]').waitFor({ timeout: 15000 }).catch(() => {})
  ok('누르면 서식 편집의 빠진 칸 상자로', a.url().includes(`/admin/docs/${TPL}?need=1&job=${J}`) && (await a.locator('[data-tpl-needs="missing"]').count()) === 1 && (await a.locator('[data-tpl-from-job]').count()) === 1, a.url())

  // ── 3) 휴게·지급일만 빠짐 → '서식에 휴게·지급일 칸 없음 2칸' · 공고 2개 ──
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: BASIC })
  await rest('jobs', 'POST', { ...base, id: J2, title: '두 번째 공고 523', start_date: kday(5), end_date: kday(5) })
  await home(a)
  ok("'서식에 휴게·지급일 칸 없음 · 2칸'", one(await row(a).innerText().catch(() => '')).startsWith('서식에 휴게·지급일 칸 없음') && one(await row(a).locator('b').last().innerText()) === '2칸', one(await row(a).innerText().catch(() => '')))
  ok("공고 2개면 '근로계약서 · 공고 2개에 씀' + 돌아올 공고 없음", one(await row(a).innerText()).includes('근로계약서 · 공고 2개에 씀') && (await row(a).locator('a').first().getAttribute('href')) === `/admin/docs/${TPL}?need=1`, one(await row(a).innerText()))
  // 다른 서식 · 5일 뒤 · 확정자 없음 → 주황
  await rest('jobs', 'POST', { ...base, id: J3, title: '다른 서식 공고 523', required_docs: [TPL2], start_date: kday(5), end_date: kday(5) })
  await home(a)
  const r3 = row(a, TPL2)
  ok("서식마다 한 줄: '단기 계약서 · 다른 서식 공고 523'", one(await r3.innerText().catch(() => '')).includes('단기 계약서 · 다른 서식 공고 523'), one(await r3.innerText().catch(() => '')))
  ok('오늘·내일 근무 확정자 없으면 주황 (아이콘도 주황)', ((await r3.locator('b').last().getAttribute('class')) ?? '').includes('text-amber-700') && (await r3.locator('[data-todo-tint]').getAttribute('data-todo-tint')) === 'amber')
  if (SHOTS) await a.locator('[data-todo]').first().locator('xpath=ancestor::section[1]').screenshot({ path: `${SHOTS}/523-home-two.png` })
  // 마감했는데 확정자 없음 · 취소 → 빠짐
  await rest(`jobs?id=eq.${J3}`, 'PATCH', { status: 'closed' })
  await home(a)
  ok('마감 + 확정자 없음이면 빠짐', (await row(a, TPL2).count()) === 0)
  await rest(`jobs?id=eq.${J3}`, 'PATCH', { status: 'cancelled' })
  await home(a)
  ok('취소한 공고도 빠짐', (await row(a, TPL2).count()) === 0)

  // ── 4) 다 채우면 줄이 사라짐 ──
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: FULL })
  await home(a)
  ok('다 채운 서식은 줄 없음', (await row(a).count()) === 0)

  // ── 5) 근무자 서명 화면 ──
  const w = await mk(W)
  const docPage = async (p, d = DOC) => {
    await p.goto(`${D}/docs/${d}`, { waitUntil: 'networkidle' })
    await p.locator('[data-doc-body]').first().waitFor({ timeout: 15000 }).catch(() => {})
  }
  const note = (p) => p.locator('[data-doc-missing-terms]')
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: tpl.body })
  await docPage(w)
  ok("이름만 있는 계약서: '계약서에 근무 조건이 거의 없어요'", one(await note(w).locator('[data-doc-missing-head]').innerText().catch(() => '')) === '계약서에 근무 조건이 거의 없어요', one(await note(w).innerText().catch(() => '')))
  ok("'안 보이는 것: 기간·시간·휴게·임금·지급일·장소·업무'", one(await note(w).innerText().catch(() => '')).includes('안 보이는 것: 기간·시간·휴게·임금·지급일·장소·업무'))
  ok("'서명 전에 담당자에게 물어보기 ›' → 이 공고 문의", one(await note(w).locator('[data-doc-missing-ask]').innerText().catch(() => '')) === '서명 전에 담당자에게 물어보기 ›' && (await note(w).getAttribute('href')) === `/me/chat?job=${J}`, await note(w).getAttribute('href'))
  ok('줄이 0.25초 톡', /pop 0\.25s/.test(await anim(note(w))), await anim(note(w)))
  ok('360px 옆 밀림 없음 (서명 화면)', await noSide(w))
  ok('서명 칸은 그대로 (막지 않음)', (await w.getByRole('button', { name: '서명하고 제출하기' }).count()) === 1)
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/523-doc-many.png` })
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: BASIC })
  await docPage(w)
  const h2 = note(w).locator('[data-doc-missing-head]')
  ok("휴게·지급일만 빠짐: '계약서에 휴게·지급일이 안 보여요'", one(await h2.innerText().catch(() => '')) === '계약서에 휴게·지급일이 안 보여요', one(await h2.innerText().catch(() => '')))
  ok('첫 줄이 잘리지 않음', await h2.evaluate((el) => el.scrollWidth <= el.clientWidth + 1).catch(() => false))
  if (SHOTS) await note(w).screenshot({ path: `${SHOTS}/523-doc-two.png` })
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: WRITTEN })
  await docPage(w)
  ok("휴게를 글로 적었으면 안 셈: '계약서에 지급일이 안 보여요'", one(await note(w).locator('[data-doc-missing-head]').innerText().catch(() => '')) === '계약서에 지급일이 안 보여요', one(await note(w).innerText().catch(() => '')))
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: FULL })
  await docPage(w)
  ok('다 있는 계약서는 줄 없음', (await note(w).count()) === 0)
  // 서약서는 점검 안 함
  await rest('signed_docs', 'POST', { ...doc, id: PDOC, template_id: PLEDGE, kind: 'pledge', title: '서약서523' })
  await docPage(w, PDOC)
  ok('서약서는 줄 없음', (await w.locator('[data-doc-body]').count()) > 0 && (await note(w).count()) === 0)
  // 관리자가 근무자 서류를 열 때는 없음
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: BASIC })
  await docPage(a)
  ok('관리자 화면에는 없음', (await a.locator('[data-doc-body]').count()) > 0 && (await note(a).count()) === 0)
  // 받침 확인: 장소만 빠짐
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: FULL.replace('## 4. 장소·업무', '## 4. 하는 일').replace('- {{근무장소}}\n', '') })
  await docPage(w)
  ok("받침 없는 말은 '가': '계약서에 장소가 안 보여요'", one(await note(w).locator('[data-doc-missing-head]').innerText().catch(() => '')) === '계약서에 장소가 안 보여요', one(await note(w).innerText().catch(() => '')))

  // ── 6) 움직임 줄이기 ──
  const rw = await mk(W, true)
  await docPage(rw)
  ok('움직임 줄이기: 서명 화면 줄 톡 없음', (await anim(note(rw))).startsWith('none'), await anim(note(rw)))
  const ra = await mk(A, true)
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: tpl.body })
  await home(ra)
  const rt = await row(ra).locator('[data-todo-tint]').evaluate((el) => [getComputedStyle(el).transitionProperty, getComputedStyle(el).transitionDuration]).catch(() => ['?', '?'])
  ok('움직임 줄이기: 아이콘 작아짐 없음', rt[0] === 'none' || parseFloat(rt[1]) < 0.01, JSON.stringify(rt))

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()

  // 되돌리기
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: tpl.body })
  await rest(`jobs?id=eq.${J}`, 'PATCH', { end_time: jobEnd })
  for (const j of [J2, J3, OJ, PJ, XJ]) await rest(`jobs?id=eq.${j}`, 'DELETE')
  for (const t of [TPL2, TPL3, OT, PLEDGE]) await rest(`doc_templates?id=eq.${t}`, 'DELETE')
  await rest(`signed_docs?id=eq.${PDOC}`, 'DELETE')
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
