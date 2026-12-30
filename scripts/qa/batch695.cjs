// 정기 개선 2026-12-30 14:35 새 파일
// 기능(여러 회사 함께 쓰기 · 관리자 현장) · 새 공고 '최근 시간' 칩 — 시작·종료 칸 바로 아래
//   이 회사 지난 공고의 시작~종료 시각 (겹치지 않게 최근 3개 · 밤샘은 '다음날 06:00' · 끝날 때까지 공고는 '끝날 때까지')
//   누르면 두 칸에 넣고 초록 테두리(data-filled) · '끝나는 시간을 몰라요'도 그 공고대로 켜짐/꺼짐 · 공고 수정에는 없음
//   이 회사에 지난 공고가 없으면 내 다른 회사(소속 회사만) 시각 2개 '내 다른 회사' · 취소된 공고·소속 안 된 회사 시각은 안 섞임
// 디자인 · 칩 ✓ 0.2초 톡 · '휴게 빼고 n시간'이 바뀌면 시간 글자 0.2초 톡 (같으면 그대로) · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림
// 정기 개선 2026-12-30 12:35 새 파일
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))


const J = 'cccccccc-0000-4000-8000-000000000003' // 기본 공고 (복사 틀)
const O = 'aaaaaaaa-0000-4000-8000-000000006951' // 본사695 대표 + 둘째695·셋째695 관리자
const CH = '99999999-0000-4000-8000-000000006951' // 지난 공고 있음
const CS = '99999999-0000-4000-8000-000000006952' // 새 회사 (공고 없음)
const CT = '99999999-0000-4000-8000-000000006953' // 내 다른 회사 — 취소된 공고만 (안 섞여야)
const CX = '99999999-0000-4000-8000-000000006954' // 소속 안 된 회사 — 안 보여야
const COS = [CH, CS, CT, CX]
const jid = (n) => `cccccccc-0000-4000-8000-00000069510${n}`
const JOBS = [1, 2, 3, 4, 5, 6, 7].map(jid)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  const at = new Date(Date.now() - 864e5 * 5).toISOString()
  const ago = (s) => new Date(Date.now() - s * 1000).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  for (const [co, name, code] of [[CH, '본사695', 'HQ6951ZZ'], [CS, '둘째695', 'SB6952ZZ'], [CT, '셋째695', 'TH6953ZZ'], [CX, '남의695', 'OT6954ZZ']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표695', phone: null, is_super: false })
  for (const [co, role] of [[CH, 'owner'], [CS, 'admin'], [CT, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: O, role, created_at: at })
  const EO = [{ label: '종료 시각', value: '행사 끝날 때까지' }]
  const mk = (n, co, st, et, created, extra = {}) =>
    rest('jobs', 'POST', { ...base, id: jid(n), company_id: co, title: `시간695-${n}`, start_time: st, end_time: et, conditions: [], status: 'closed', meeting_point: null, created_at: created, applications: [], ...extra })
  await mk(1, CH, '10:00:00', '20:00:00', ago(10))
  await mk(2, CH, '22:00:00', '06:00:00', ago(20))
  await mk(3, CH, '18:00:00', '23:00:00', ago(30), { conditions: EO })
  await mk(4, CH, '10:00:00', '20:00:00', ago(40)) // 1과 같음 → 한 번만
  await mk(5, CH, '08:00:00', '17:00:00', ago(50)) // 넷째 → 안 보임 (3개까지)
  await mk(6, CX, '07:07:00', '15:15:00', ago(1)) // 소속 안 된 회사 (가장 최근)
  await mk(7, CT, '05:05:00', '13:13:00', ago(2), { status: 'cancelled' }) // 내 다른 회사지만 취소됨

  const b = await chromium.launch()
  const errs = []
  const page = async (company, reduce = false) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(O), url: D }, { name: 'alba_roster', value: roster(O), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const row = (p) => p.locator('[data-recent="times"]')
  const chips = (p) => row(p).locator('button')
  const val = (p, n) => p.locator(`input[name="${n}"]`).inputValue()
  const eo = (p) => p.locator('input[name="end_open"]')

  try {
    // ── ① 이 회사 지난 공고 시각 3개 ──
    let p = await page(CH)
    await p.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    await p.locator('input[name="start_time"]').waitFor()
    ok("새 공고: '최근 시간' 칩 줄 보임", (await row(p).count()) === 1)
    const label = one(await row(p).locator('span').first().innerText().catch(() => ''))
    const texts = (await chips(p).allInnerTexts()).map(one)
    ok("이름 '최근' · 칩 3개 (최근 공고부터 · 같은 시각은 한 번 · 밤샘 '다음날' · 끝날 때까지)", label === '최근' && JSON.stringify(texts) === JSON.stringify(['10:00~20:00', '22:00~다음날 06:00', '18:00~끝날 때까지']), `${label} ${JSON.stringify(texts)}`)
    const html = await p.content()
    ok('소속 안 된 회사·넷째 공고 시각은 없음', !html.includes('07:07~') && !texts.includes('08:00~17:00'))
    const pos = await p.evaluate(() => {
      const e = document.querySelector('input[name="end_time"]').parentElement.getBoundingClientRect()
      const r = document.querySelector('[data-recent="times"]').getBoundingClientRect()
      const o = document.querySelector('[data-end-open-row]').getBoundingClientRect()
      const row = document.querySelector('[data-recent="times"]')
      return { below: r.top >= e.bottom - 8 && r.top - e.bottom < 24, aboveEO: r.bottom <= o.top + 1, inside: r.right <= innerWidth, oneLine: r.height < 48, scrolls: getComputedStyle(row).overflowX === 'auto' && row.classList.contains('fade-x') }
    })
    ok("칩 줄은 종료 칸(힌트 포함) 바로 아래 · '끝나는 시간을 몰라요' 위 · 한 줄로 옆으로 밀기(.fade-x)", pos.below && pos.aboveEO && pos.inside && pos.oneLine && pos.scrolls, JSON.stringify(pos))
    ok('360px 옆으로 안 밀림', await noSide(p))
    const before = one(await p.locator('[data-pop-change]').count().then(String))
    // 시간이 바뀌는 칩(9시간 → 10시간) → 두 칸 + 초록 테두리 + 휴게 빼고 시간 글자 톡
    await chips(p).nth(0).click()
    await p.waitForTimeout(80)
    ok('첫 칩: 시작 10:00 · 종료 20:00', (await val(p, 'start_time')) === '10:00' && (await val(p, 'end_time')) === '20:00')
    const filled = await p.evaluate(() => ['start_time', 'end_time'].map((n) => !!document.querySelector(`input[name="${n}"]`).dataset.filled))
    ok('두 칸 모두 data-filled (초록 테두리)', filled.every(Boolean), JSON.stringify(filled))
    const ck = row(p).locator('[data-recent-check]')
    ok('고른 칩 ✓ 0.2초 톡 · aria-pressed', (await ck.count()) === 1 && (await anim(ck)).startsWith('pop 0.2s') && (await chips(p).nth(0).getAttribute('aria-pressed')) === 'true', await anim(ck))
    const pc = p.locator('[data-pop-change]')
    ok("'휴게 빼고 n시간'이 바뀌면 시간 글자 0.2초 톡 (처음엔 없음)", before === '0' && (await pc.count()) === 1 && (await anim(pc)).startsWith('pop 0.2s'), `${before} ${await anim(pc)}`)
    const hint = one(await pc.locator('xpath=..').innerText().catch(() => ''))
    ok("힌트 글자는 그대로 '휴게 빼고 …'", hint.startsWith('휴게 빼고 '), hint)
    if (SHOTS) {
      const box = await p.evaluate(() => {
        const a = document.querySelector('input[name="start_time"]').closest('label, div').getBoundingClientRect()
        const o = document.querySelector('[data-end-open-row]').getBoundingClientRect()
        return { x: 0, y: a.top + scrollY - 34, width: innerWidth, height: o.bottom - a.top + 46 }
      })
      await p.screenshot({ path: `${SHOTS}/695-times.png`, clip: box, fullPage: true }).catch(() => {})
    }
    // 밤샘 칩
    await chips(p).nth(1).click()
    await p.waitForTimeout(80)
    ok("밤샘 칩: 22:00 · 06:00 · '끝나는 시간을 몰라요' 꺼짐", (await val(p, 'start_time')) === '22:00' && (await val(p, 'end_time')) === '06:00' && !(await eo(p).isChecked()))
    // 끝날 때까지 칩 → 체크 켜짐 · 칸 이름 '예정 종료'
    await chips(p).nth(2).click()
    await p.waitForTimeout(120)
    const eoLabel = one(await p.locator('input[name="end_time"]').locator('xpath=preceding-sibling::label[1]').innerText().catch(() => ''))
    const v3 = [await val(p, 'start_time'), await val(p, 'end_time'), await eo(p).isChecked()]
    ok("끝날 때까지 칩: 18:00 · 예정 23:00 · 체크 켜짐 · '예정 종료'", v3[0] === '18:00' && v3[1] === '23:00' && v3[2] && eoLabel.includes('예정 종료'), `${JSON.stringify(v3)} ${eoLabel.slice(0, 40)}`)
    if (SHOTS) {
      const box = await p.evaluate(() => {
        const a = document.querySelector('input[name="start_time"]').closest('label, div').getBoundingClientRect()
        const o = document.querySelector('[data-end-open-row]').getBoundingClientRect()
        return { x: 0, y: a.top + scrollY - 34, width: innerWidth, height: o.bottom - a.top + 46 }
      })
      await p.screenshot({ path: `${SHOTS}/695-times-open.png`, clip: box, fullPage: true }).catch(() => {})
    }
    await chips(p).nth(0).click()
    await p.waitForTimeout(80)
    ok('다시 보통 칩: 체크 꺼짐', !(await eo(p).isChecked()) && (await val(p, 'end_time')) === '20:00')
    ok('360px 옆으로 안 밀림 (누른 뒤)', await noSide(p))
    await p.context().close()

    // ── ② 공고 수정에는 없음 ──
    p = await page(CH)
    await p.goto(`${D}/admin/jobs/${jid(1)}/edit`, { waitUntil: 'networkidle' })
    await p.locator('input[name="start_time"]').waitFor({ state: 'attached' })
    ok("공고 수정: '최근 시간' 칩 없음", (await row(p).count()) === 0)
    await p.context().close()

    // ── ③ 새 회사(공고 없음) → 내 다른 회사 시각 2개 (소속 회사만 · 취소 공고 빼고) ──
    p = await page(CS)
    await p.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    await p.locator('input[name="start_time"]').waitFor()
    const l3 = one(await row(p).locator('span').first().innerText().catch(() => ''))
    const t3 = (await chips(p).allInnerTexts()).map(one)
    ok("새 회사: 이름 '내 다른 회사' · 본사695 시각 2개", l3 === '내 다른 회사' && JSON.stringify(t3) === JSON.stringify(['10:00~20:00', '22:00~다음날 06:00']), `${l3} ${JSON.stringify(t3)}`)
    const h3 = await p.content()
    const rowHtml = await row(p).innerHTML()
    ok('취소된 공고(셋째695)·소속 안 된 회사(남의695) 시각 없음 · 칩에는 다른 회사 이름·공고 제목 없음', !h3.includes('05:05~') && !h3.includes('07:07~') && !rowHtml.includes('시간695-') && !rowHtml.includes('본사695'), [h3.includes('05:05~'), h3.includes('07:07~'), rowHtml.includes('시간695-')].join(','))
    await chips(p).nth(1).click()
    await p.waitForTimeout(80)
    ok('누르면 두 칸에 들어감', (await val(p, 'start_time')) === '22:00' && (await val(p, 'end_time')) === '06:00')
    ok('360px 옆으로 안 밀림 (새 회사)', await noSide(p))
    if (SHOTS) await row(p).screenshot({ path: `${SHOTS}/695-other.png` }).catch(() => {})
    await p.context().close()

    // ── ④ 소속 안 된 회사 공고만 있는 경우: 내 회사로 안 넘어옴 (CX 쿠키 위조 → 원래 회사 화면) ──
    p = await page(CX)
    await p.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    const h4 = await p.content()
    ok('맡지 않은 회사 쿠키: 그 회사 시각(07:07) 안 보임', !h4.includes('07:07~'))
    await p.context().close()

    // ── ⑤ 움직임 줄이기 ──
    p = await page(CH, true)
    await p.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    await p.locator('input[name="start_time"]').waitFor()
    await chips(p).nth(0).click()
    await p.waitForTimeout(80)
    ok('움직임 줄이기: 칸은 채워지고 ✓·시간 글자 톡 없음', (await val(p, 'start_time')) === '10:00' && (await anim(row(p).locator('[data-recent-check]'))).startsWith('none') && (await anim(p.locator('[data-pop-change]'))).startsWith('none'))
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
