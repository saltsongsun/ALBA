// 묶음 521 (정기 개선 2026-12-09 11:35 KST)
// 기능 · 서식 편집 '꼭 넣을 칸' 점검 — 근로계약서(이름·기간·시간·휴게·임금·지급일·장소·업무) · 용역계약서(이름·기간·업무·대금·지급일)
//   · 빠진 칸만 '+ 휴게'처럼 → 누르면 알맞은 조항 끝에 한 줄 (항목별·글 전체 모두) · 그 줄로 내려가 테두리 한 번 · 다 채우면 초록 '다 있어요' 톡
//   · 서약서·동의서·기타는 점검 없음 · 저장은 막지 않음 · 같은 뜻 칸(성명↔근로자명, 임금↔용역대금)도 쳐 줌
// 디자인 · 자리채움 단추: 이미 넣은 칸은 파란 단추 · 누르면 0.2초 톡 · 넣을 줄을 안 고르고 누르면 '넣을 줄을 먼저 누른 뒤…' 안내 (예전엔 아무 일도 없었음)
// node scripts/qa/batch521.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const TPL = 'ffffffff-0000-4000-8000-000000000007'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5210000 + n).toString(16).padStart(12, '0')}`
const TB = id('77777777', 1), TF = id('77777777', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const anim = (loc) => loc.evaluate((el) => `${getComputedStyle(el).animationName} ${getComputedStyle(el).animationDuration}`).catch(() => '?')
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()

// 휴게·지급일만 빠진 근로계약서 (조항 5개)
const BASIC = [
  '# 근로계약서',
  '',
  '{{회사명}}과 {{근로자명}}은 다음과 같이 근로계약을 체결한다.',
  '',
  '## 1. 근로계약기간',
  '- {{근무기간}}',
  '',
  '## 2. 근로시간 및 휴게',
  '- 근로시간: {{근무시간}}',
  '',
  '## 3. 임금',
  '- {{임금}}',
  '',
  '## 4. 근무장소 및 업무',
  '- 근무장소: {{근무장소}}',
  '- 업무내용: {{업무내용}}',
  '',
  '## 5. 기타',
  '- 이 계약에 정하지 않은 사항은 관계 법령에 따른다.',
].join('\n')
// 다 들어 있는 서식 (처음부터 초록)
const FULL = BASIC.replace('- 근로시간: {{근무시간}}', '- 근로시간: {{근무시간}}\n- 휴게시간: {{휴게시간}}').replace('- {{임금}}', '- {{임금}}\n- 임금지급일: {{지급일}}')

;(async () => {
  const [tpl] = await rest(`doc_templates?id=eq.${TPL}`)
  ok('준비: 기본 서식 있음', tpl?.kind === 'contract' && tpl?.body === '# 계약서\n\n{{근로자명}}', JSON.stringify(tpl?.body))
  await rest('doc_templates', 'POST', { ...tpl, id: TB, title: '빠진 서식', body: BASIC, is_default: false })
  await rest('doc_templates', 'POST', { ...tpl, id: TF, title: '다 있는 서식', body: FULL, is_default: false })

  const b = await chromium.launch()
  const errs = []
  const mk = async (reduce = false) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message))
    return p
  }
  const a = await mk()
  const open = async (p, t) => {
    await p.goto(`${D}/admin/docs/${t}`, { waitUntil: 'networkidle' })
    await p.locator('[data-tpl-mode]').waitFor({ timeout: 15000 }).catch(() => {})
  }
  const bodyVal = (p) => p.locator('input[name="body"]').inputValue()
  const box = (p) => p.locator('[data-tpl-needs]')
  const needChips = (p) => p.locator('[data-tpl-need]').evaluateAll((els) => els.map((e) => e.getAttribute('data-tpl-need') + '|' + e.textContent.trim()))

  // ── 1) 기본 서식(이름만 있음): 빠진 칸 7개 ──
  await open(a, TPL)
  ok("빠짐: 노란 칸 '꼭 넣을 칸 7개가 빠졌어요 · 누르면 넣어요'", (await box(a).getAttribute('data-tpl-needs')) === 'missing' && one(await box(a).locator('p').first().innerText()) === '꼭 넣을 칸 7개가 빠졌어요 · 누르면 넣어요', one(await box(a).innerText().catch(() => '')))
  ok('빠진 칸 단추 7개 (이름은 있으니 없음) · 짧은 말', JSON.stringify(await needChips(a)) === JSON.stringify(['근무기간|+ 기간', '근무시간|+ 시간', '휴게시간|+ 휴게', '임금|+ 임금', '지급일|+ 지급일', '근무장소|+ 장소', '업무내용|+ 업무']), JSON.stringify(await needChips(a)))
  const why = a.locator('[data-tpl-needs] details')
  ok("'왜 필요해요?'는 접혀 있음", (await why.getAttribute('open')) === null && !(await a.locator('[data-tpl-needs-why]').isVisible()))
  await why.locator('summary').click()
  await a.waitForTimeout(400) // 접힘 칸이 열리는 0.28초 전환이 끝난 뒤 읽기
  ok('펼치면 근거 (기간제법·근로기준법 제17조 · 서명 전 확인 칸)', /기간제법·근로기준법 제17조/.test(await a.locator('[data-tpl-needs-why]').innerText()) && /서명 전에 확인해요/.test(await a.locator('[data-tpl-needs-why]').innerText()))
  await why.locator('summary').click()
  // 저장 버튼 바로 위
  const boxB = await box(a).boundingBox(), saveB = await a.getByRole('button', { name: '서식 저장' }).boundingBox()
  ok('점검 칸은 저장 버튼 위', boxB && saveB && boxB.y < saveB.y && saveB.y - (boxB.y + boxB.height) < 120, `${Math.round(boxB?.y)} → ${Math.round(saveB?.y)}`)
  ok('360px: 옆으로 밀림 없음 · 단추가 칸 안', (await noSide(a)) && (await a.locator('[data-tpl-need]').evaluateAll((els) => els.every((e) => { const r = e.getBoundingClientRect(); return r.right <= innerWidth - 16 && r.left >= 16 }))))

  // 자리채움 단추: 이미 넣은 칸은 파란색
  const ph = (k) => a.locator(`[data-ph="${k}"]`)
  ok('자리채움: 넣은 {{근로자명}}은 파란 단추 · 안 넣은 {{임금}}은 회색', (await ph('근로자명').getAttribute('data-ph-used')) === '' && /bg-brand-50/.test(await ph('근로자명').getAttribute('class')) && (await ph('임금').getAttribute('data-ph-used')) === null && /\bbg-bg\b/.test(await ph('임금').getAttribute('class')))
  const used0 = await a.locator('[data-ph-used]').count()
  ok('파란 단추는 들어 있는 칸 수만큼 (1개)', used0 === 1, String(used0))

  // ── 2) 줄을 안 고르고 자리채움 단추 → 안내 (글은 그대로) ──
  const before = await bodyVal(a)
  await ph('회사명').click()
  await a.waitForTimeout(80)
  const hint = a.locator('[data-ph-nofocus]')
  ok("줄을 안 고르고 누르면 '넣을 줄을 먼저 누른 뒤 단추를 눌러요' (톡 0.2초)", (await hint.isVisible()) && one(await hint.innerText()) === '넣을 줄을 먼저 누른 뒤 단추를 눌러요' && (await anim(hint)) === 'pop 0.2s', await anim(hint))
  ok('글은 그대로 · 단추 톡 없음', (await bodyVal(a)) === before && !/animate-pop/.test(await ph('회사명').getAttribute('class')))
  await a.waitForTimeout(3200)
  ok('안내는 3초 뒤 사라짐', (await hint.count()) === 0)

  // ── 3) 줄을 누르고 자리채움 단추 → 그 자리에 들어가고 파랗게 + 톡 ──
  const row0 = a.locator('textarea[data-row]').first()
  await row0.click()
  await row0.press('End')
  await ph('회사명').click()
  await a.waitForTimeout(120)
  ok('줄을 고른 뒤 누르면 그 줄에 {{회사명}} 들어감', (await row0.inputValue()) === '{{근로자명}}{{회사명}}' && (await bodyVal(a)).includes('{{근로자명}}{{회사명}}'), await row0.inputValue())
  ok('그 단추는 파랗게 + 0.2초 톡 · 안내 없음', (await ph('회사명').getAttribute('data-ph-used')) === '' && (await anim(ph('회사명'))) === 'pop 0.2s' && (await hint.count()) === 0, await anim(ph('회사명')))
  if (SHOTS) {
    await a.getByText('자리채움:').scrollIntoViewIfNeeded()
    await a.screenshot({ path: `${SHOTS}/521-palette.png` })
  }

  // ── 4) 조항 있는 서식: '+ 휴게' → '근로시간 및 휴게' 조항 끝 · 그 줄로 내려가 테두리 ──
  await open(a, TB)
  ok('조항 있는 서식: 빠진 칸 2개 (휴게·지급일)', JSON.stringify(await needChips(a)) === JSON.stringify(['휴게시간|+ 휴게', '지급일|+ 지급일']) && one(await a.locator('[data-tpl-needs-left]').innerText()) === '2개')
  if (SHOTS) {
    await box(a).evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await a.waitForTimeout(150)
    await a.screenshot({ path: `${SHOTS}/521-missing.png` })
  }
  await a.locator('[data-tpl-need="휴게시간"]').click()
  await a.waitForTimeout(350)
  const added = a.locator('[data-need-added]')
  const fill = await added.evaluate((el) => el.hasAttribute('data-filled') && getComputedStyle(el).animationName).catch(() => '?')
  ok("'+ 휴게' → 새 줄 '휴게시간: {{휴게시간}}' · 도착한 뒤 테두리 한 번 (flash-ring)", (await added.count()) === 1 && (await added.inputValue()) === '휴게시간: {{휴게시간}}' && fill === 'flash-ring', String(fill))
  const inView = await added.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight })
  ok('그 줄이 화면 안으로 내려옴', inView)
  const secOf = await added.evaluate((el) => el.closest('section')?.querySelector('input')?.value)
  ok("넣은 곳은 '근로시간 및 휴게' 조항", secOf === '근로시간 및 휴게', secOf)
  let bv = await bodyVal(a)
  ok("글: '- 근로시간' 바로 아래 '- 휴게시간: {{휴게시간}}'", bv.includes('- 근로시간: {{근무시간}}\n- 휴게시간: {{휴게시간}}'), bv.slice(0, 200))
  ok("남은 칸 1개 (숫자 톡 0.2초) · '+ 휴게' 사라짐", one(await a.locator('[data-tpl-needs-left]').innerText()) === '1개' && (await anim(a.locator('[data-tpl-needs-left]'))) === 'pop 0.2s' && (await a.locator('[data-tpl-need="휴게시간"]').count()) === 0)
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/521-added.png` })
  await a.waitForTimeout(500)
  ok('테두리는 잠깐만 (0.7초 뒤 표시 뗌)', !(await added.evaluate((el) => el.hasAttribute('data-filled'))))

  await a.locator('[data-tpl-need="지급일"]').click()
  await a.waitForTimeout(350)
  bv = await bodyVal(a)
  ok("'+ 지급일' → '임금' 조항 끝 '- 임금지급일: {{지급일}}'", bv.includes('## 3. 임금\n- {{임금}}\n- 임금지급일: {{지급일}}'), bv)
  const okLine = a.locator('[data-tpl-needs="ok"]')
  ok("다 채우면 초록 '꼭 넣을 칸 8개가 다 있어요' + 0.25초 톡", (await okLine.isVisible()) && one(await okLine.innerText()) === '✓ 꼭 넣을 칸 8개가 다 있어요' && (await anim(okLine)) === 'pop 0.25s', `${one(await okLine.innerText().catch(() => ''))} ${await anim(okLine)}`)
  ok('빠진 칸 단추 없음', (await a.locator('[data-tpl-need]').count()) === 0)
  if (SHOTS) {
    await okLine.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await a.waitForTimeout(300)
    await a.screenshot({ path: `${SHOTS}/521-ok.png` })
  }
  // 저장: 넣은 줄 그대로 저장 (저장은 막지 않음 — 빠진 채로도 되는지는 아래에서)
  await a.getByRole('button', { name: '서식 저장' }).click()
  await a.waitForTimeout(1500)
  const saved = (await rest(`doc_templates?id=eq.${TB}`))[0]?.body ?? ''
  ok('저장: 넣은 두 줄이 서식에 저장됨', saved.includes('- 휴게시간: {{휴게시간}}') && saved.includes('- 임금지급일: {{지급일}}') && saved.includes('## 5. 기타'), saved.slice(-160))

  // ── 5) 글 전체로 고치기: 빈 줄·모양 그대로, 알맞은 조항 끝에 ──
  await rest(`doc_templates?id=eq.${TB}`, 'PATCH', { body: BASIC })
  await open(a, TB)
  await a.getByRole('button', { name: '글 전체로 고치기' }).click()
  await a.waitForTimeout(250)
  const raw = a.locator('textarea.font-mono')
  const raw0 = await raw.inputValue()
  await a.locator('[data-tpl-need="휴게시간"]').click()
  await a.waitForTimeout(150)
  const raw1 = await raw.inputValue()
  ok("글 전체: '+ 휴게' → '- 근로시간' 다음 줄에만 한 줄 (빈 줄 그대로)", raw1 === raw0.replace('- 근로시간: {{근무시간}}\n', '- 근로시간: {{근무시간}}\n- 휴게시간: {{휴게시간}}\n'), JSON.stringify(raw1.slice(0, 160)))
  await a.locator('[data-tpl-need="지급일"]').click()
  await a.waitForTimeout(150)
  ok("글 전체: '+ 지급일' → '임금' 조항 끝 · 초록 '다 있어요'", (await raw.inputValue()).includes('- {{임금}}\n- 임금지급일: {{지급일}}\n\n## 4.') && (await box(a).getAttribute('data-tpl-needs')) === 'ok')
  // 이름이 빠진 글: 첫 조항 앞(첫 문단 끝)에 문장으로
  await raw.fill(BASIC.replace('{{회사명}}과 {{근로자명}}은 다음과 같이 근로계약을 체결한다.', '사업주와 근로자는 다음과 같이 근로계약을 체결한다.'))
  await a.waitForTimeout(100)
  await a.locator('[data-tpl-need="근로자명"]').click()
  await a.waitForTimeout(150)
  ok("글 전체: '+ 이름' → 첫 문단 끝에 '근로자: {{근로자명}}' (목록표 없이)", (await raw.inputValue()).includes('다음과 같이 근로계약을 체결한다.\n근로자: {{근로자명}}\n\n## 1. 근로계약기간'), JSON.stringify((await raw.inputValue()).slice(0, 120)))

  // ── 6) 종류 바꾸기: 서약서 → 점검 없음 · 용역계약서 → 그 기준 (성명↔근로자명, 대금↔임금) ──
  await open(a, TB)
  const sel = a.locator('select[name="kind"]')
  await sel.selectOption('pledge')
  await a.waitForTimeout(100)
  ok('서약서로 바꾸면 점검 칸 없음', (await box(a).count()) === 0)
  await sel.selectOption('consent')
  await a.waitForTimeout(100)
  ok('동의서도 점검 칸 없음', (await box(a).count()) === 0)
  await sel.selectOption('service')
  await a.waitForTimeout(100)
  ok("용역계약서: 이름(근로자명)·대금(임금)은 같은 뜻으로 쳐 줌 → '+ 지급일'만", JSON.stringify(await needChips(a)) === JSON.stringify(['지급일|+ 지급일']), JSON.stringify(await needChips(a)))
  await why.locator('summary').click()
  await a.waitForTimeout(400)
  ok('용역계약서 근거 문구', /용역계약서에 기간·업무·대금·지급일이 없으면/.test(await a.locator('[data-tpl-needs-why]').innerText()))
  await sel.selectOption('contract')
  await a.waitForTimeout(100)
  ok('다시 근로계약서: 휴게·지급일', JSON.stringify(await needChips(a)) === JSON.stringify(['휴게시간|+ 휴게', '지급일|+ 지급일']))

  // ── 7) 빠진 채로도 저장은 됨 ──
  const t2 = '빠진 채 저장 ' + Date.now()
  await a.locator('input[name="title"]').fill(t2)
  await a.getByRole('button', { name: '서식 저장' }).click()
  await a.waitForTimeout(1500)
  ok('빠진 칸이 있어도 저장은 막지 않음', (await rest(`doc_templates?id=eq.${TB}`))[0]?.title === t2)

  // ── 8) 처음부터 다 있는 서식: 초록 한 줄 (톡 없음) ──
  await open(a, TF)
  ok("다 있는 서식: 초록 한 줄 · 처음 열 땐 톡 없음", (await box(a).getAttribute('data-tpl-needs')) === 'ok' && !/animate-pop/.test(await box(a).getAttribute('class')))
  ok('다 있는 서식: 파란 자리채움 단추 9개 (회사명 포함)', (await a.locator('[data-ph-used]').count()) === 9, String(await a.locator('[data-ph-used]').count()))

  // ── 9) 움직임 줄이기: 톡·테두리 없음, 그래도 넣고 내려감 ──
  const r = await mk(true)
  await open(r, TB)
  await r.locator('[data-tpl-need="휴게시간"]').click()
  await r.waitForTimeout(150)
  ok('움직임 줄이기: 남은 숫자 톡 없음 · 넣은 줄은 있음', (await anim(r.locator('[data-tpl-needs-left]'))).startsWith('none') && (await r.locator('[data-need-added]').inputValue()) === '휴게시간: {{휴게시간}}')
  ok('움직임 줄이기: 테두리 애니메이션 없음', (await r.locator('[data-need-added]').evaluate((el) => getComputedStyle(el).animationName)) === 'none')
  await r.locator('[data-ph="회사명"]').click()
  await r.waitForTimeout(80)
  ok('움직임 줄이기: 안내는 나오되 톡 없음', (await r.locator('[data-ph-nofocus]').isVisible()) && (await anim(r.locator('[data-ph-nofocus]'))).startsWith('none'))

  // 되돌리기
  await rest(`doc_templates?id=eq.${TB}`, 'DELETE')
  await rest(`doc_templates?id=eq.${TF}`, 'DELETE')
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
