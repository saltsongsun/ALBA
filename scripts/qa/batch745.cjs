// ✏️ 정기 개선 2027-01-01 16:35 새 파일
// 기능(새 회사 시작 · 실수 막기) · 새 공고 급여 칸 '최근 급여' 칩 — 이 회사 지난 공고의 급여 형태·금액·1일 수당 (겹치지 않게 3개까지)
//   누르면 급여 형태·시급(또는 일급)·1일 수당과 이름을 한 번에 채움 (저장은 그대로) · 2027년 최저보다 낮은 시급은 칩으로 안 나옴
//   기본 시급과 같은 값(수당 0)은 칩으로 안 나옴 · 새 회사면 내 다른 회사(소속 회사만 · 취소된 공고·소속 안 된 회사 빼고) 값 2개 '내 다른 회사'
//   수정 화면에는 없음
// 디자인 · 칩·맞추기 버튼으로 '하루 약' 금액이 바뀌면 상자 오른쪽 위에 '▲ n원'/'▼ n원' (0.25초 톡 · 2.6초 뒤 사라짐 · 손으로 고치면 바로 사라짐 · 움직임 줄이기면 애니메이션 없음)
//   상자 글(innerText)은 그대로 · 360px/320px 옆 넘침 없음
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 줄들은 batch715와 같은 로그인 도우미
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
const OW = 'aaaaaaaa-0000-4000-8000-000000007451' // 본사745 대표 + 새회사745·셋째745 관리자
const CH = '99999999-0000-4000-8000-000000007451' // 급여 있는 지난 공고 여러 개
const CS = '99999999-0000-4000-8000-000000007452' // 새 회사 (공고 없음)
const CT = '99999999-0000-4000-8000-000000007453' // 내 다른 회사 — 취소된 공고만 (안 섞여야)
const CX = '99999999-0000-4000-8000-000000007454' // 소속 안 된 회사 — 안 보여야
const jid = (n) => `cccccccc-0000-4000-8000-0000007451${String(n).padStart(2, '0')}`
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
;(async () => {
  const at = new Date(Date.now() - 864e5 * 5).toISOString()
  const ago = (d) => new Date(Date.now() - d * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const clean = async () => {
    for (const co of [CH, CS, CT, CX]) { await rest(`jobs?company_id=eq.${co}`, 'DELETE'); await rest(`company_members?company_id=eq.${co}`, 'DELETE'); await rest(`companies?id=eq.${co}`, 'DELETE') }
    await rest(`company_members?user_id=eq.${OW}`, 'DELETE'); await rest(`users?id=eq.${OW}`, 'DELETE')
  }
  await clean()
  for (const [co, name, code] of [[CH, '주식회사 본사745', 'HQ7451ZQ'], [CS, '새회사745', 'SB7452ZQ'], [CT, '셋째745', 'TH7453ZQ'], [CX, '남의745', 'OT7454ZQ']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, default_hourly_wage: 10700, created_at: at })
  }
  await rest('users', 'POST', { ...ua, id: OW, name: '대표745', phone: null, is_super: false, active: true })
  for (const [co, role] of [[CH, 'owner'], [CS, 'admin'], [CT, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: OW, role, created_at: at })
  const mk = (n, co, pay, created, extra = {}) =>
    rest('jobs', 'POST', {
      ...base, id: jid(n), company_id: co, title: `급여745-${n}`, start_time: '09:00:00', end_time: '18:00:00', conditions: [], status: 'closed', created_at: created,
      pay_type: pay.t ?? 'hourly', hourly_wage: pay.h ?? 10700, daily_wage: pay.d ?? 0, allowance: pay.a ?? 0, allowance_label: pay.l ?? '교통비', ...extra,
    })
  await mk(1, CH, { h: 11000, a: 10000, l: '교통비' }, ago(1))
  await mk(2, CH, { t: 'daily', d: 130000 }, ago(2))
  await mk(3, CH, { h: 11000, a: 10000, l: '교통비' }, ago(3)) // 1번과 같음 → 한 번만
  await mk(4, CH, { h: 10500 }, ago(4)) // 2027년 최저보다 낮음 → 칩 없음
  await mk(5, CH, { h: 10700 }, ago(5)) // 기본 시급과 같음 · 수당 0 → 칩 없음
  await mk(6, CH, { h: 12000 }, ago(6))
  await mk(7, CH, { h: 13000 }, ago(7)) // 넷째 → 3개까지만
  await mk(8, CT, { h: 15500, a: 7000, l: '식대745' }, ago(0.5), { status: 'cancelled' })
  await mk(9, CX, { h: 16600, a: 8000, l: '남의수당745' }, ago(0.2))

  const b = await chromium.launch()
  const errs = []
  const page = async (company, { reduce = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); sessionStorage.setItem('photo-prompt-later', '1') } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(OW), url: D }, { name: 'alba_roster', value: roster(OW), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, path = '/admin/jobs/new') => {
    await p.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    await p.locator('input[name="hourly_wage"]').waitFor({ state: 'attached' })
  }
  const chips = (p) => p.locator('[data-recent="pays"] button').evaluateAll((bs) => bs.map((b) => b.textContent.replace('✓', '').replace(/\s+/g, ' ').trim()))
  const label = async (p) => sp(await p.locator('[data-recent="pays"] > span').first().textContent().catch(() => ''))
  const val = (p, n) => p.locator(`[name="${n}"]`).first().inputValue()
  const gross = (p) => p.locator('[data-est-gross]').first().textContent().then((t) => Number(t.replace(/\D/g, '')))
  const diff = (p) => p.locator('[data-est-diff]')
  try {
    // ── ① 급여 있는 회사 → '최근' 3개 (같은 값 한 번 · 최저 미달·기본 시급 같은 값 빠짐) ──
    let p = await page(CH)
    await open(p)
    const t1 = await chips(p)
    ok("이 회사: 칩 이름 '최근'", (await label(p)) === '최근', await label(p))
    ok('이 회사: 최근 공고부터 급여가 다른 것 3개 (같은 값 한 번 · 10,500원·기본 시급 10,700원 빠짐 · 넷째 없음)', JSON.stringify(t1) === JSON.stringify(['시급 11,000원 · 교통비 1만원', '일급 130,000원', '시급 12,000원']), JSON.stringify(t1))
    ok('급여 칸은 새 공고에서 펼쳐져 있고 칩 줄이 그 안 맨 위', await p.locator('details:has([data-recent-pays-row])').first().evaluate((d) => d.open && d.querySelector('[data-recent-pays-row]').compareDocumentPosition(d.querySelector('select[name="pay_type"]')) & 4))
    const rowH = await p.locator('[data-recent="pays"]').evaluate((e) => ({ h: e.getBoundingClientRect().height, ws: getComputedStyle(e).flexWrap, ox: getComputedStyle(e).overflowX }))
    ok('360px: 칩 줄은 한 줄 (옆으로 밀기 · 두 줄로 안 흔들림)', rowH.h < 44 && rowH.ws === 'nowrap' && rowH.ox === 'auto', JSON.stringify(rowH))
    const cut = await p.locator('[data-recent="pays"] button').evaluateAll((bs) => bs.filter((b) => b.scrollWidth > b.clientWidth + 1).length)
    ok('칩 글자가 잘리지 않음 (… 없음)', cut === 0, String(cut))
    ok('360px 옆으로 안 밀림', await noSide(p))
    if (SHOTS) {
      const r0 = await p.evaluate(() => { const a = document.querySelector('[data-recent-pays-row]'); a.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = a.getBoundingClientRect(); return { x: 0, y: r.top + scrollY - 10, width: innerWidth, height: 150 } })
      await p.addStyleTag({ content: '.fixed, .sticky, nav { visibility: hidden !important }' })
      await p.screenshot({ path: `${SHOTS}/745-pays-first.png`, clip: r0, fullPage: true }).catch(() => {})
    }
    const g0 = await gross(p)
    // 일급 칩
    await p.locator('[data-recent="pays"] button').nth(1).click()
    await p.waitForTimeout(150)
    ok("일급 칩: 급여 형태 '일급제' · 일급 130000 · 수당 0", (await val(p, 'pay_type')) === 'daily' && (await val(p, 'daily_wage')) === '130000' && (await val(p, 'allowance')) === '0', `${await val(p, 'pay_type')} ${await val(p, 'daily_wage')} ${await val(p, 'allowance')}`)
    ok('일급 칸이 보이고 시급 칸은 숨김', (await p.locator('input[name="daily_wage"]').isVisible()) && !(await p.locator('input[name="hourly_wage"]').isVisible()))
    const g1 = await gross(p)
    ok("'하루 약'이 새 일급으로 바로 다시 계산됨", g1 !== g0 && g1 > 0, `${g0} → ${g1}`)
    const d1 = diff(p)
    ok("상자 오른쪽 위 '▲/▼ n원' 표시 (바뀐 만큼)", (await d1.count()) === 1 && (await d1.getAttribute('data-diff')) === `${g1 > g0 ? '▲' : '▼'} ${Math.abs(g1 - g0).toLocaleString('ko-KR')}원` && (await d1.getAttribute('data-est-diff')) === (g1 > g0 ? 'up' : 'down'), `${await d1.getAttribute('data-diff').catch(() => '')}`)
    ok('▲/▼ 표시 0.25초 톡 · 글자는 ::before라 상자 글 그대로', (await anim(d1)).startsWith('pop 0.25s') && !(await p.locator('[data-est-gross]').first().evaluate((e) => e.closest('.relative').innerText)).includes('▲') && !(await p.locator('[data-est-gross]').first().evaluate((e) => e.closest('.relative').innerText)).includes('▼'), await anim(d1))
    const dBox = await d1.evaluate((e) => { const r = e.getBoundingClientRect(), b = e.parentElement.getBoundingClientRect(); return { pos: getComputedStyle(e).position, top: r.top < b.top + 4, inside: r.right <= b.right + 1 && r.left >= b.left - 1, pe: getComputedStyle(e).pointerEvents } })
    ok('표시는 상자 위 모서리에 떠 있음 (줄 안 밀림 · 눌리지 않음)', dBox.pos === 'absolute' && dBox.top && dBox.inside && dBox.pe === 'none', JSON.stringify(dBox))
    const ck = p.locator('[data-recent="pays"] [data-recent-check]')
    ok('고른 칩 ✓ 0.2초 톡 · aria-pressed', (await ck.count()) === 1 && (await anim(ck)).startsWith('pop 0.2s') && (await p.locator('[data-recent="pays"] button').nth(1).getAttribute('aria-pressed')) === 'true')
    if (SHOTS) {
      await p.addStyleTag({ content: '.fixed, .sticky, nav { visibility: hidden !important }' })
      const box = await p.evaluate(() => {
        const a = document.querySelector('[data-recent-pays-row]').getBoundingClientRect()
        return { x: 0, y: a.top + scrollY - 10, width: innerWidth, height: 230 }
      })
      await p.screenshot({ path: `${SHOTS}/745-pays-row.png`, clip: box, fullPage: true }).catch(() => {})
      await p.locator('[data-est-gross]').first().evaluate((e) => e.closest('.relative').scrollIntoView({ block: 'center', behavior: 'instant' }))
      const box2 = await p.evaluate(() => { const r = document.querySelector('[data-est-gross]').closest('.relative').getBoundingClientRect(); return { x: 0, y: r.top + scrollY - 18, width: innerWidth, height: r.height + 30 } })
      await p.screenshot({ path: `${SHOTS}/745-est-diff.png`, clip: box2, fullPage: true }).catch(() => {})
    }
    await p.waitForTimeout(2800)
    ok('▲/▼ 표시는 2.6초 뒤 사라짐', (await diff(p).count()) === 0)
    // 시급 + 수당 칩
    const g2a = await gross(p)
    await p.locator('[data-recent="pays"] button').nth(0).click()
    await p.waitForTimeout(150)
    ok("시급 칩: '시급제' · 11000 · 교통비 10000", (await val(p, 'pay_type')) === 'hourly' && (await val(p, 'hourly_wage')) === '11000' && (await val(p, 'allowance')) === '10000' && (await val(p, 'allowance_label')) === '교통비', `${await val(p, 'pay_type')} ${await val(p, 'hourly_wage')} ${await val(p, 'allowance')} ${await val(p, 'allowance_label')}`)
    const filled = await p.evaluate(() => ['hourly_wage', 'allowance', 'allowance_label'].map((n) => !!document.querySelector(`input[name="${n}"]`).dataset.filled))
    ok('채운 칸 data-filled (초록 테두리)', filled.every(Boolean), JSON.stringify(filled))
    const g2 = await gross(p)
    ok('시급 칩 뒤 ▲/▼ 표시 다시 (바뀐 만큼)', (await diff(p).count()) === 1 && (await diff(p).getAttribute('data-diff')) === `${g2 > g2a ? '▲' : '▼'} ${Math.abs(g2 - g2a).toLocaleString('ko-KR')}원`, `${g2a} → ${g2} ${await diff(p).getAttribute('data-diff').catch(() => '')}`)
    // 손으로 고치면 바로 사라짐
    await p.locator('input[name="hourly_wage"]').fill('11500')
    await p.locator('input[name="hourly_wage"]').dispatchEvent('change')
    await p.waitForTimeout(150)
    ok('손으로 고치면 ▲/▼ 표시 바로 사라짐', (await diff(p).count()) === 0)
    ok('저장은 안 됨 (칸만 채움 · 아직 공고 수 그대로)', ((await rest(`jobs?company_id=eq.${CH}`)) ?? []).length === 7)
    ok('360px 옆으로 안 밀림 (고른 뒤)', await noSide(p))
    await p.context().close()

    // ── ② 새 회사 → 내 다른 회사 급여 2개 '내 다른 회사' (취소된 공고·소속 안 된 회사 값 없음) ──
    p = await page(CS)
    await open(p)
    const t2 = await chips(p)
    ok("새 회사: 칩 이름 '내 다른 회사' · 본사745 급여 2개", (await label(p)) === '내 다른 회사' && JSON.stringify(t2) === JSON.stringify(['시급 11,000원 · 교통비 1만원', '일급 130,000원']), `${await label(p)} ${JSON.stringify(t2)}`)
    const row2 = (await p.locator('[data-recent-pays-row]').innerHTML()) ?? ''
    ok('취소된 공고(셋째745)·소속 안 된 회사(남의745) 값 없음', !/15,500|식대745|16,600|남의수당745/.test(row2))
    ok('칩에는 회사 이름·공고 제목 없음', !row2.includes('본사745') && !row2.includes('급여745-'))
    await p.context().close()

    // ── ③ 맡지 않은 회사 쿠키 → 그 회사 값 안 보임 ──
    p = await page(CX)
    await open(p)
    ok('맡지 않은 회사 쿠키: 남의745 급여 안 보임', !/16,600|남의수당745/.test(await p.content()))
    await p.context().close()

    // ── ④ 수정 화면 → 칩 없음 ──
    p = await page(CH)
    await open(p, `/admin/jobs/${jid(1)}/edit`)
    ok('수정 화면: 최근 급여 칩 없음', (await p.locator('[data-recent-pays-row]').count()) === 0)
    // 수정 화면도 맞추기 버튼 등으로 '하루 약'이 바뀌면 같은 표시 (put 공통) — 시간 칩 없이 급여 형태만 손으로 → 표시 없음
    await p.context().close()

    // ── ⑤ 움직임 줄이기 · 320px ──
    p = await page(CH, { reduce: true, width: 320 })
    await open(p)
    await p.locator('[data-recent="pays"] button').nth(2).click()
    await p.waitForTimeout(150)
    ok('움직임 줄이기: ▲/▼ 표시는 나오되 애니메이션 없음', (await diff(p).count()) === 1 && (await anim(diff(p))).startsWith('none'), await anim(diff(p)))
    ok("320px: 12,000원 칩 누르면 시급 12000 · 수당 0", (await val(p, 'hourly_wage')) === '12000' && (await val(p, 'allowance')) === '0')
    ok('320px 옆으로 안 밀림', await noSide(p))
    await p.context().close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    await clean()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
