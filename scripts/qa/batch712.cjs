// ✏️ 정기 개선 2026-12-31 07:35 새 파일
// 기능(여러 회사 함께 쓰기 · 새 회사 시작) · 새 공고 '지급일 안내'·'복장'·'준비물' 칩 — 이 회사 지난 공고에 그 값이 없으면 내 다른 회사(소속 회사만) 공고 값 2개를 '내 다른 회사' 칩으로
//   칸마다 따로 (이 회사 지급일이 있으면 지급일은 '최근' 그대로) · 취소된 공고·소속 안 된 회사 값은 안 섞임 · 현장 담당자(사람 정보)는 안 가져옴
//   접힌 '근무 안내' 요약 끝에 '· 내 다른 회사 값 있음' (펼치기 전에 보이게)
// 디자인 · 공고 쓰기 화면의 접힌 칸 요약: 360px에서 '…'로 잘리던 것을 두 줄까지 (글은 그대로) · 펼치면 요약 숨김 · 옆으로 안 밀림
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').replace(/\s*·\s*/g, ' · ').trim()
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003' // 기본 공고 (복사 틀)

const O = 'aaaaaaaa-0000-4000-8000-000000007121' // 본사712 대표 + 둘째712·셋째712·넷째712 관리자
const CH = '99999999-0000-4000-8000-000000007121' // 지급일·복장·준비물 있는 지난 공고 3개
const CS = '99999999-0000-4000-8000-000000007122' // 새 회사 (공고 없음)
const CT = '99999999-0000-4000-8000-000000007123' // 내 다른 회사 — 취소된 공고만 (안 섞여야)
const CQ = '99999999-0000-4000-8000-000000007124' // 내 다른 회사 — 지급일만 있는 공고 (복장·준비물 없음)
const CX = '99999999-0000-4000-8000-000000007125' // 소속 안 된 회사 — 안 보여야
const COS = [CH, CS, CT, CQ, CX]
const jid = (n) => `cccccccc-0000-4000-8000-00000071210${n}`
const JOBS = [1, 2, 3, 4, 5, 6].map(jid)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  const at = new Date(Date.now() - 864e5 * 5).toISOString()
  const ago = (s) => new Date(Date.now() - s * 1000).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  for (const [co, name, code] of [[CH, '주식회사 본사712', 'HQ7121ZQ'], [CS, '둘째712', 'SB7122ZQ'], [CT, '셋째712', 'TH7123ZQ'], [CQ, '넷째712', 'FO7124ZQ'], [CX, '남의712', 'OT7125ZQ']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표712', phone: null, is_super: false })
  for (const [co, role] of [[CH, 'owner'], [CS, 'admin'], [CT, 'admin'], [CQ, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: O, role, created_at: at })
  const mk = (n, co, v, created, extra = {}) =>
    rest('jobs', 'POST', {
      ...base, id: jid(n), company_id: co, title: `안내712-${n}`, start_time: '10:00:00', end_time: '19:00:00', conditions: [], status: 'closed', meeting_point: null, created_at: created, applications: [],
      location_name: '', address: '', lat: null, lng: null, manager_name: null, manager_phone: null,
      pay_day: v?.pay ?? null, dress_code: v?.dress ?? null, supplies: v?.sup ?? null, ...extra,
    })
  await mk(1, CH, { pay: '끝나고 5일 안 입금712', dress: '검정 상하의712', sup: '신분증712' }, ago(30), { manager_name: '김담당712' })
  await mk(2, CH, { pay: '매주 금요일 입금712', dress: '흰 셔츠712', sup: '보조배터리712' }, ago(40))
  await mk(3, CH, { pay: '월말 입금712', dress: '정장712', sup: '우산712' }, ago(50)) // 셋째 → 새 회사엔 안 보임 (2개까지)
  await mk(4, CT, { pay: '취소지급712', dress: '취소복장712', sup: '취소준비712' }, ago(5), { status: 'cancelled' })
  await mk(5, CX, { pay: '남의지급712', dress: '남의복장712', sup: '남의준비712' }, ago(1))
  await mk(6, CQ, { pay: '이 회사 지급712' }, ago(60)) // 지급일만 · 복장·준비물 없음 (본사712 공고보다 오래됨)

  const b = await chromium.launch()
  const errs = []
  const page = async (company, { reduce = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(O), url: D }, { name: 'alba_roster', value: roster(O), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p) => {
    await p.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    await p.locator('input[name="pay_day"]').waitFor({ state: 'attached' })
  }
  // 접힌 카드 안 칩도 읽게 textContent (✓ 표시 빼고)
  const chipTexts = (p, name) => p.locator(`[data-recent="${name}"] button`).evaluateAll((bs) => bs.map((b) => b.textContent.replace('✓', '').replace(/\s+/g, ' ').trim()))
  const label = async (p, name) => sp(await p.locator(`[data-recent="${name}"] > span`).first().textContent().catch(() => ''))
  const val = (p, n) => p.locator(`[name="${n}"]`).first().inputValue()
  // 그 칸이 든 접힌 카드를 펼침 (제목 줄 누르기)
  const unfold = async (p, n) => {
    const d = p.locator(`details:has([name="${n}"])`).first()
    if (!(await d.evaluate((e) => e.open))) await d.locator(':scope > summary').click()
    await p.waitForTimeout(350)
  }
  const foldSum = (p, title) => p.locator('details.fold-card', { has: p.locator(':scope > summary', { hasText: title }) }).first().locator(':scope > summary [data-fold-summary]')
  const sumBox = (loc) => loc.evaluate((e) => {
    const s = getComputedStyle(e)
    const lh = parseFloat(s.lineHeight) || 20
    return { lines: Math.round(e.getBoundingClientRect().height / lh), clip: e.scrollHeight > e.clientHeight + 1, ws: s.whiteSpace, clamp: s.webkitLineClamp, disp: s.display, text: e.textContent }
  })

  try {
    // ── ① 새 회사(공고 없음) → 내 다른 회사 지급일·복장·준비물 2개씩 ──
    let p = await page(CS)
    await open(p)
    const want = {
      pay_day: ['끝나고 5일 안 입금712', '매주 금요일 입금712'],
      dress_code: ['검정 상하의712', '흰 셔츠712'],
      supplies: ['신분증712', '보조배터리712'],
    }
    for (const [n, w] of Object.entries(want)) {
      const l = await label(p, n), t = await chipTexts(p, n)
      ok(`새 회사: ${n} 칩 이름 '내 다른 회사' · 본사712 값 2개 (최근 공고부터)`, l === '내 다른 회사' && JSON.stringify(t) === JSON.stringify(w), `${l} ${JSON.stringify(t)}`)
    }
    const h1 = await p.content()
    ok('취소된 공고(셋째712)·소속 안 된 회사(남의712) 값 없음 · 셋째 값(월말·정장·우산) 없음', !/취소지급712|취소복장712|취소준비712|남의지급712|남의복장712|남의준비712|월말 입금712|정장712|우산712/.test(h1))
    ok('현장 담당자(사람 정보)는 안 가져옴: 담당 칩 없음 · 이름 없음', (await p.locator('[data-recent="manager"]').count()) === 0 && !h1.includes('김담당712'))
    const rowsHtml = (await p.locator('[data-recent="pay_day"], [data-recent="dress_code"], [data-recent="supplies"]').evaluateAll((es) => es.map((e) => e.innerHTML).join(''))) ?? ''
    ok('칩에는 회사 이름·공고 제목 없음', !rowsHtml.includes('본사712') && !rowsHtml.includes('안내712-'))
    // 접힌 '근무 안내' 요약
    const ws = foldSum(p, '근무 안내')
    const wsText = sp(await ws.innerText())
    ok("접힌 '근무 안내' 요약 끝에 '내 다른 회사 값 있음'", wsText === '복장·준비물·현장 담당자 · 내 다른 회사 값 있음', wsText)
    const m1 = await sumBox(ws)
    ok('360px: 그 요약이 다 보임 (두 줄까지 · … 없이)', m1.lines <= 2 && !m1.clip && m1.ws === 'normal' && String(m1.clamp) === '2', JSON.stringify({ ...m1, text: undefined }))
    // 공고 쓰기 화면 접힌 요약 전체: 두 줄까지 · 잘림 없음 or 두 줄 넘으면 두 줄에서 멈춤
    const all = await p.locator('form#job-form details:not([open]) > summary [data-fold-summary]').evaluateAll((es) => es.map((e) => {
      const s = getComputedStyle(e)
      const lh = parseFloat(s.lineHeight) || 20
      return { lines: Math.round(e.getBoundingClientRect().height / lh), ws: s.whiteSpace, clamp: String(s.webkitLineClamp) }
    }))
    ok(`접힌 요약 ${all.length}개 모두 두 줄까지 (한 줄 '…' 아님)`, all.length >= 3 && all.every((x) => x.ws === 'normal' && x.clamp === '2' && x.lines >= 1 && x.lines <= 2), JSON.stringify(all))
    ok('360px 옆으로 안 밀림 (새 회사 · 접힌 상태)', await noSide(p))
    if (SHOTS) {
      await p.addStyleTag({ content: '.fixed, .sticky, nav { visibility: hidden !important }' }) // 사진에서만: 아래 고정 버튼·메뉴 가림
      await ws.evaluate((e) => e.closest('details').scrollIntoView({ block: 'center' }))
      await p.locator('details.fold-card', { has: p.locator(':scope > summary', { hasText: '근무 안내' }) }).first().screenshot({ path: `${SHOTS}/712-fold-closed.png` }).catch(() => {})
    }

    // 지급일 칩 누르기 (급여 카드 펼침)
    await unfold(p, 'pay_day')
    await p.locator('[data-recent="pay_day"] button').nth(1).click()
    await p.waitForTimeout(120)
    ok('지급일 칩 누르면 칸이 채워짐', (await val(p, 'pay_day')) === '매주 금요일 입금712', await val(p, 'pay_day'))
    const ck = p.locator('[data-recent="pay_day"] [data-recent-check]')
    ok('고른 칩 ✓ 0.2초 톡 · aria-pressed', (await ck.count()) === 1 && (await anim(ck)).startsWith('pop 0.2s') && (await p.locator('[data-recent="pay_day"] button').nth(1).getAttribute('aria-pressed')) === 'true', await anim(ck))
    // 근무 안내 펼치기 → 요약 숨김 · 칩 누르기
    await unfold(p, 'dress_code')
    ok('펼치면 요약은 숨김', !(await ws.isVisible()))
    await p.locator('[data-recent="dress_code"] button').nth(0).click()
    await p.locator('[data-recent="supplies"] button').nth(1).click()
    await p.waitForTimeout(120)
    ok('복장·준비물 칩 누르면 칸이 채워짐', (await val(p, 'dress_code')) === '검정 상하의712' && (await val(p, 'supplies')) === '보조배터리712', `${await val(p, 'dress_code')} / ${await val(p, 'supplies')}`)
    const filled = await p.evaluate(() => ['pay_day', 'dress_code', 'supplies'].map((n) => !!document.querySelector(`input[name="${n}"]`).dataset.filled))
    ok('채운 칸 data-filled (초록 테두리)', filled.every(Boolean), JSON.stringify(filled))
    ok('현장 담당자 칸은 비어 있음', (await val(p, 'manager_name')) === '')
    // 긴 복장 글 → 접으면 요약이 두 줄로 다 보임 (예전 한 줄 '…'이면 잘렸을 길이)
    await p.locator('input[name="dress_code"]').fill('검정 긴바지·운동화, 상의는 현장 스태프 티712')
    await p.locator('details:has([name="dress_code"]) > summary').first().click()
    await p.waitForTimeout(400)
    const m2 = await sumBox(ws)
    const wasCut = await ws.evaluate((e) => {
      const c = document.createElement('span')
      c.className = 'block truncate text-sm'
      c.style.width = e.getBoundingClientRect().width + 'px'
      c.textContent = e.textContent
      e.parentElement.appendChild(c)
      const cut = c.scrollWidth > c.clientWidth + 1
      c.remove()
      return cut
    })
    ok('360px: 긴 요약은 두 줄로 다 보임 (예전 한 줄이면 잘렸을 글 · 글자 그대로)', m2.lines === 2 && !m2.clip && wasCut && sp(m2.text) === '복장 검정 긴바지·운동화, 상의는 현장 스태프 티712 · 준비물 보조배터리712', JSON.stringify({ ...m2, wasCut }))
    if (SHOTS) await p.locator('details.fold-card', { has: p.locator(':scope > summary', { hasText: '근무 안내' }) }).first().screenshot({ path: `${SHOTS}/712-fold-long.png` }).catch(() => {})
    await p.locator('details:has([name="dress_code"]) > summary').first().click()
    await p.waitForTimeout(350)
    if (SHOTS) {
      const box = await p.evaluate(() => {
        const a = document.querySelector('input[name="dress_code"]').closest('details').getBoundingClientRect()
        const r = document.querySelector('[data-recent="supplies"]').getBoundingClientRect()
        return { x: 0, y: a.top + scrollY - 6, width: innerWidth, height: r.bottom - a.top + 18 }
      })
      await p.screenshot({ path: `${SHOTS}/712-dress-other.png`, clip: box, fullPage: true }).catch(() => {})
    }
    ok('360px 옆으로 안 밀림 (펼친 상태)', await noSide(p))
    await p.context().close()

    // ── ② 값 있는 회사 → 예전 그대로 '최근' (이 회사 것) · 요약에 '내 다른 회사' 없음 ──
    p = await page(CH)
    await open(p)
    const l2 = [await label(p, 'pay_day'), await label(p, 'dress_code'), await label(p, 'supplies')]
    const t2 = await chipTexts(p, 'pay_day')
    ok("값 있는 회사: 세 칸 모두 '최근' · 지급일은 이 회사 값 2개 그대로", l2.every((x) => x === '최근') && JSON.stringify(t2) === JSON.stringify(['끝나고 5일 안 입금712', '매주 금요일 입금712']), `${JSON.stringify(l2)} ${JSON.stringify(t2)}`)
    const s2 = sp(await foldSum(p, '근무 안내').innerText())
    ok("값 있는 회사: '근무 안내' 요약은 예전 글 그대로", s2 === '복장·준비물·현장 담당자', s2)
    ok('값 있는 회사: 이 회사 담당 칩은 그대로 (김담당712)', (await p.locator('[data-recent="manager"]').count()) === 1 && (await chipTexts(p, 'manager')).some((x) => x.includes('김담당712')))
    await p.context().close()

    // ── ③ 지급일만 있는 회사 → 지급일 '최근'(이 회사 것) · 복장·준비물 '내 다른 회사' ──
    p = await page(CQ)
    await open(p)
    const l3 = [await label(p, 'pay_day'), await label(p, 'dress_code'), await label(p, 'supplies')]
    const t3 = await chipTexts(p, 'pay_day')
    const d3 = await chipTexts(p, 'dress_code')
    ok("지급일만 있는 회사: 지급일 '최근'(이 회사 값만) · 복장·준비물 '내 다른 회사'", JSON.stringify(l3) === JSON.stringify(['최근', '내 다른 회사', '내 다른 회사']) && JSON.stringify(t3) === JSON.stringify(['이 회사 지급712']) && JSON.stringify(d3) === JSON.stringify(['검정 상하의712', '흰 셔츠712']), `${JSON.stringify(l3)} ${JSON.stringify(t3)} ${JSON.stringify(d3)}`)
    await p.context().close()

    // ── ④ 맡지 않은 회사 쿠키 → 그 회사 값 안 보임 ──
    p = await page(CX)
    await open(p)
    const h4 = await p.content()
    ok('맡지 않은 회사 쿠키: 남의712 값 안 보임', !/남의지급712|남의복장712|남의준비712/.test(h4))
    await p.context().close()

    // ── ⑤ 320px ──
    p = await page(CS, { width: 320 })
    await open(p)
    const m5 = await sumBox(foldSum(p, '근무 안내'))
    ok('320px: 요약 두 줄까지 · 옆으로 안 밀림', m5.lines <= 2 && m5.ws === 'normal' && (await noSide(p)), JSON.stringify({ ...m5, text: undefined }))
    await p.context().close()

    // ── ⑥ 움직임 줄이기 ──
    p = await page(CS, { reduce: true })
    await open(p)
    await unfold(p, 'supplies')
    await p.locator('[data-recent="supplies"] button').nth(0).click()
    await p.waitForTimeout(80)
    ok('움직임 줄이기: 칸은 채워지고 ✓ 톡 없음', (await val(p, 'supplies')) === '신분증712' && (await anim(p.locator('[data-recent="supplies"] [data-recent-check]'))).startsWith('none'))
    await p.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const id of JOBS) await rest(`jobs?id=eq.${id}`, 'DELETE')
    await rest(`company_members?user_id=eq.${O}`, 'DELETE')
    await rest(`users?id=eq.${O}`, 'DELETE')
    for (const co of COS) await rest(`companies?id=eq.${co}`, 'DELETE')
    const left = [
      ...((await rest(`jobs?id=in.(${JOBS.join(',')})`)) ?? []),
      ...((await rest(`company_members?user_id=eq.${O}`)) ?? []),
      ...((await rest(`users?id=eq.${O}`)) ?? []),
      ...((await rest(`companies?id=in.(${COS.join(',')})`)) ?? []),
    ]
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})()
