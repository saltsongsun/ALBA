// 묶음 522 (정기 개선 2026-12-09 14:35 KST)
// 기능 · 공고 서류 탭: 앱으로 받는 계약서 서식에 꼭 넣을 칸이 빠졌으면 '서식에 휴게·지급일 칸이 없어요 · 고치기 ›'
//   · 누르면 서식 편집의 빠진 칸 상자로 내려가 테두리 한 번 · 저장하면 그 공고 서류 탭으로 돌아옴 (이 회사 공고일 때만)
//   · 끝난·취소·종이 계약 공고, 다 있는 서식은 안 보임
// 기능 · 공고 쓰기·고치기: 필요 서류 체크 칸 아래 '! 서식에 … 칸이 없어요 · 서류 메뉴에서 고쳐요' (서식 글은 화면에 안 보냄)
// 디자인 · 줄 0.25초 톡, 편집 화면 '저장하면 공고 서류 탭으로 돌아가요' 0.25초 올라옴 · 움직임 줄이기면 끔 · 360px 옆 밀림 없음
// node scripts/qa/batch522.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const J = 'cccccccc-0000-4000-8000-000000000003'
const TPL = 'ffffffff-0000-4000-8000-000000000007'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5220000 + n).toString(16).padStart(12, '0')}`
const OJ = id('cccccccc', 1) // 다른 회사 공고
const OC = id('eeeeeeee', 2) // 다른 회사
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const anim = (loc) => loc.evaluate((el) => `${getComputedStyle(el).animationName} ${getComputedStyle(el).animationDuration}`).catch(() => '?')
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()

// 휴게·지급일만 빠진 근로계약서
const BASIC = [
  '# 근로계약서',
  '',
  '{{회사명}}과 {{근로자명}}은 다음과 같이 근로계약을 체결한다. 서식표시522',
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
].join('\n')

;(async () => {
  const [tpl] = await rest(`doc_templates?id=eq.${TPL}`)
  const [job] = await rest(`jobs?id=eq.${J}`)
  ok('준비: 공고는 앱 계약 · 기본 서식(이름만) 씀', job?.contract_method === 'app' && job?.required_docs?.includes(TPL) && tpl?.body === '# 계약서\n\n{{근로자명}}', JSON.stringify([job?.contract_method, tpl?.body]))
  await rest('jobs', 'POST', { ...job, id: OJ, company_id: OC, title: '다른 회사 공고 522' })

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
  const docsTab = async (p) => {
    await p.goto(`${D}/admin/jobs/${J}?tab=docs`, { waitUntil: 'networkidle' })
    await p.locator('[data-signed-bar]').first().waitFor({ timeout: 15000 }).catch(() => {})
  }
  const gap = (p) => p.locator(`[data-tpl-gap="${TPL}"]`)

  // ── 1) 이름만 있는 서식: 7개 빠짐 ──
  await docsTab(a)
  ok("서류 탭: '서식에 꼭 넣을 칸 7개가 없어요'", one(await gap(a).locator('[data-tpl-gap-head]').innerText().catch(() => '')) === '서식에 꼭 넣을 칸 7개가 없어요', one(await gap(a).innerText().catch(() => '')))
  ok('7개면 아래 줄에 칸 이름 (근로계약서 · 기간·시간·…)', one(await gap(a).locator('[data-tpl-gap-sub]').innerText().catch(() => '')) === '근로계약서 · 기간·시간·휴게·임금·지급일·장소·업무', one(await gap(a).locator('[data-tpl-gap-sub]').innerText().catch(() => '')))
  ok("'고치기 ›' → 그 서식 편집 (공고·빠진 칸 표시)", (await gap(a).getAttribute('href')) === `/admin/docs/${TPL}?job=${J}&need=1` && one(await gap(a).innerText()).endsWith('고치기 ›'), await gap(a).getAttribute('href'))
  ok('줄이 0.25초 톡', /pop 0\.25s/.test(await anim(gap(a))), await anim(gap(a)))
  ok('360px 옆 밀림 없음', await noSide(a))
  if (SHOTS) await gap(a).screenshot({ path: `${SHOTS}/522-gap7.png` })

  // ── 2) 휴게·지급일만 빠짐: 칸 이름을 한 줄에 · 기다리는 서류 있음 문구 ──
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: BASIC })
  await docsTab(a)
  const head = gap(a).locator('[data-tpl-gap-head]')
  ok("둘이면 '서식에 휴게·지급일 칸이 없어요'", one(await head.innerText().catch(() => '')) === '서식에 휴게·지급일 칸이 없어요', one(await head.innerText().catch(() => '')))
  ok('360px에서 첫 줄이 잘리지 않음', await head.evaluate((el) => el.scrollWidth <= el.clientWidth + 1).catch(() => false))
  ok("서명 기다리는 서류가 있으면 '고치면 서명 기다리는 서류에도 들어가요'", one(await gap(a).locator('[data-tpl-gap-sub]').innerText()) === '근로계약서 · 고치면 서명 기다리는 서류에도 들어가요', one(await gap(a).locator('[data-tpl-gap-sub]').innerText()))
  ok('제목에 전체 칸 이름 (길게 누르면)', (await head.getAttribute('title')) === '근로계약서 서식에 없는 칸: 휴게, 지급일', await head.getAttribute('title'))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/522-docs-tab.png` })

  // ── 3) 공고 고치기 화면: 체크 칸 아래 노란 한 줄 · 서식 글은 화면에 없음 ──
  await a.goto(`${D}/admin/jobs/${J}/edit`, { waitUntil: 'networkidle' })
  const warn = a.locator(`[data-tpl-gap-warn="${TPL}"]`)
  ok("공고 고치기: '! 서식에 휴게·지급일 칸이 없어요 · 서류 메뉴에서 고쳐요'", one(await warn.textContent().catch(() => '')) === '! 서식에 휴게·지급일 칸이 없어요 · 서류 메뉴에서 고쳐요', one(await warn.textContent().catch(() => '')))
  ok('서식 글(body)은 화면으로 안 보냄', !(await a.content()).includes('서식표시522'))
  await a.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
  ok('새 공고에도 같은 한 줄', one(await a.locator(`[data-tpl-gap-warn="${TPL}"]`).textContent().catch(() => '')) === '! 서식에 휴게·지급일 칸이 없어요 · 서류 메뉴에서 고쳐요')
  ok('새 공고: 서식 글은 화면으로 안 보냄', !(await a.content()).includes('서식표시522'))
  ok('새 공고 360px 옆 밀림 없음', await noSide(a))

  // ── 4) '고치기' → 편집: 빠진 칸 상자로 내려가 테두리 한 번 + '저장하면 공고 서류 탭으로 돌아가요' ──
  await docsTab(a)
  await gap(a).click()
  await a.waitForURL(/\/admin\/docs\//, { timeout: 15000 })
  const land = a.locator('[data-tpl-needs="missing"]')
  await land.waitFor({ timeout: 15000 })
  let flashed = false
  for (let i = 0; i < 20 && !flashed; i++) {
    flashed = (await land.getAttribute('data-filled')) !== null
    if (!flashed) await a.waitForTimeout(50)
  }
  ok('도착하면 빠진 칸 상자에 테두리 한 번 (data-filled)', flashed)
  await a.waitForTimeout(700)
  ok('빠진 칸 상자가 화면 안에 보임', await land.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight }), await land.evaluate((el) => JSON.stringify(el.getBoundingClientRect())))
  ok('테두리는 0.7초 뒤 사라짐', (await land.getAttribute('data-filled')) === null && (await land.getAttribute('data-need-land')) !== null)
  const from = a.locator('[data-tpl-from-job]')
  ok("'저장하면 공고 서류 탭으로 돌아가요 · 그냥 돌아가기'", one(await from.innerText().catch(() => '')) === '저장하면 공고 서류 탭으로 돌아가요 그냥 돌아가기', one(await from.innerText().catch(() => '')))
  ok('한 줄이 0.25초 올라옴', /rise 0\.25s/.test(await anim(from)), await anim(from))
  ok("'그냥 돌아가기' → 공고 서류 탭", (await a.locator('[data-tpl-back-job]').getAttribute('href')) === `/admin/jobs/${J}?tab=docs`)
  ok('편집 360px 옆 밀림 없음', await noSide(a))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/522-editor-land.png` })

  // 넣고 저장 → 공고 서류 탭으로 돌아옴 · 줄 사라짐
  await a.locator('[data-tpl-need="휴게시간"]').click()
  await a.locator('[data-tpl-need="지급일"]').click()
  await a.locator('[data-tpl-needs="ok"]').waitFor({ timeout: 5000 }).catch(() => {})
  await a.getByRole('button', { name: '서식 저장' }).click()
  await a.waitForURL(new RegExp(`/admin/jobs/${J}\\?tab=docs`), { timeout: 15000 }).catch(() => {})
  ok('저장하면 공고 서류 탭으로 돌아옴', a.url().includes(`/admin/jobs/${J}?tab=docs`), a.url())
  await a.locator('[data-signed-bar]').first().waitFor({ timeout: 15000 }).catch(() => {})
  ok("돌아오면 안내 '서식을 고쳤어요…'", (await a.getByText('서식을 고쳤어요. 서명 기다리는 서류와 앞으로 보내는 서류에 들어가요.').count()) > 0)
  ok('다 채우면 줄이 사라짐', (await gap(a).count()) === 0)
  const [saved] = await rest(`doc_templates?id=eq.${TPL}`)
  ok('저장된 서식에 휴게·지급일', /\{\{휴게시간\}\}/.test(saved.body) && /\{\{지급일\}\}/.test(saved.body))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/522-back.png` })

  // ── 5) 회사 분리: 다른 회사 공고 번호를 붙여도 그 공고로 안 감 (서식 화면으로) ──
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: BASIC })
  await a.goto(`${D}/admin/docs/${TPL}?job=${OJ}`, { waitUntil: 'networkidle' })
  await a.locator('[data-tpl-from-job]').waitFor({ timeout: 10000 }).catch(() => {})
  await a.getByRole('button', { name: '서식 저장' }).click()
  await a.waitForURL(new RegExp(`/admin/docs/${TPL}\\?m=`), { timeout: 15000 }).catch(() => {})
  ok('다른 회사 공고 번호는 무시하고 서식 화면으로', a.url().includes(`/admin/docs/${TPL}?m=`) && !a.url().includes(OJ), a.url())
  // 이상한 번호 (uuid 아님)는 한 줄도 안 보임
  await a.goto(`${D}/admin/docs/${TPL}?job=abc`, { waitUntil: 'networkidle' })
  await a.locator('[data-tpl-mode]').waitFor({ timeout: 10000 }).catch(() => {})
  ok('번호 모양이 아니면 돌아가기 줄 없음', (await a.locator('[data-tpl-from-job]').count()) === 0)
  ok('need 없이 열면 테두리 없음', (await a.locator('[data-need-land]').count()) === 0)

  // ── 6) 안 보이는 때: 종이 계약 · 끝난 공고 · 취소 ──
  await rest(`jobs?id=eq.${J}`, 'PATCH', { contract_method: 'paper' })
  await docsTab(a)
  ok('종이로 받는 공고는 줄 없음', (await gap(a).count()) === 0)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { contract_method: 'app', status: 'done' })
  await docsTab(a)
  ok('종료한 공고는 줄 없음', (await gap(a).count()) === 0)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { status: 'open' })
  await docsTab(a)
  ok('다시 모집 중이면 보임 (대조)', (await gap(a).count()) === 1)

  // ── 7) 움직임 줄이기: 톡·올라옴·테두리 없음 ──
  const r = await mk(true)
  await docsTab(r)
  ok('움직임 줄이기: 줄 톡 없음', (await anim(gap(r))).startsWith('none'), await anim(gap(r)))
  await gap(r).click()
  await r.waitForURL(/\/admin\/docs\//, { timeout: 15000 })
  await r.locator('[data-tpl-needs="missing"]').waitFor({ timeout: 15000 })
  await r.waitForTimeout(500)
  ok('움직임 줄이기: 올라옴 없음', (await anim(r.locator('[data-tpl-from-job]'))).startsWith('none'), await anim(r.locator('[data-tpl-from-job]')))
  ok('움직임 줄이기: 바로 내려가고 테두리 없음', (await r.locator('[data-need-land]').count()) === 1 && (await r.locator('[data-filled]').count()) === 0)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()

  // 되돌리기
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { body: tpl.body })
  await rest(`jobs?id=eq.${J}`, 'PATCH', { contract_method: job.contract_method, status: job.status })
  await rest(`jobs?id=eq.${OJ}`, 'DELETE')
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
