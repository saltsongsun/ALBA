// ✏️ 정기 개선 2026-12-31 03:35 새 파일
// 기능(여러 회사 함께 쓰기) · 회사 설정 저장 바에 지금 고치는 회사 (첫 글자 동그라미 + '‘본사708’ 설정') · '저장했어요 · 본사708'
//   여러 회사를 맡은 관리자만 · 한 회사 관리자는 예전 그대로(회사 표시 없음) · 소속 안 된 회사 이름은 어디에도 안 나옴
// 디자인 · 둘째 줄 '바뀐 칸 n개 ›' (누르면 첫 번째 바뀐 칸으로 가서 커서 + 테두리 한 번) · 숫자 0.2초 톡 · 동그라미 0.25초 톡
//   움직임 줄이기면 없음 · 360px 옆으로 안 밀림 · 바의 '저장' 버튼은 그대로 하나
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').replace(/\s*·\s*/g, ' · ').trim()
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

const O = 'aaaaaaaa-0000-4000-8000-000000007081' // 본사708 대표 + 둘째708 관리자 (여러 회사)
const P = 'aaaaaaaa-0000-4000-8000-000000007082' // 남의708만 맡은 관리자 (한 회사)
const CH = '99999999-0000-4000-8000-000000007081'
const CS = '99999999-0000-4000-8000-000000007082'
const CX = '99999999-0000-4000-8000-000000007083'
const USERS = [O, P]
const COS = [CH, CS, CX]

let pass = 0
let fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('ok', m) } else { fail++; console.log('FAIL', m) } }

;(async () => {
  const at = new Date(Date.now() - 864e5 * 5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  for (const [co, name, code] of [
    [CH, '주식회사 본사708', 'HQ7081ZY'],
    [CS, '둘째708', 'SB7082ZY'],
    [CX, '남의708', 'OT7083ZY'],
  ]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, join_code: code, company_address: '서울 중구 세종대로 110', default_hourly_wage: 11000, created_at: at })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표708', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: P, name: '혼자708', phone: null, is_super: false })
  for (const [co, uid, role] of [[CH, O, 'owner'], [CS, O, 'admin'], [CX, P, 'owner']]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = []
    if (uid) cks.push({ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D })
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    if (cks.length) await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const bar = (p) => p.locator('[data-unsaved]')
  const jump = (p) => p.locator('[data-unsaved-jump]')
  const field = (p, n) => p.locator(`#settings-form [name="${n}"]`).first()
  const setVal = async (p, n, v) => { await field(p, n).fill(v); await sleep(250) }
  const jumpText = async (p) => one(await jump(p).innerText().catch(() => ''))
  const open = async (p) => { await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' }); await p.locator('#settings-form').waitFor(); await sleep(600) }
  const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}.png` }) }

  try {
    // ── 1. 한 회사 관리자: 회사 표시 없음 · '바뀐 칸 n개 ›'만
    {
      const p = await mk(P)
      await open(p)
      ok((await bar(p).count()) === 0, '처음엔 저장 바 없음')
      const addr0 = await field(p, 'company_address').inputValue()
      const wage0 = await field(p, 'default_hourly_wage').inputValue()
      await setVal(p, 'company_address', addr0 + ' 2층')
      ok((await bar(p).count()) === 1, '고치면 저장 바')
      ok((await jumpText(p)) === '바뀐 칸 1개 ›', `한 회사: 둘째 줄 '바뀐 칸 1개 ›' (${await jumpText(p)})`)
      ok((await p.locator('[data-unsaved-co]').count()) === 0, '한 회사: 회사 동그라미 없음')
      const t1 = one(await bar(p).innerText())
      ok(t1.includes('저장하지 않은 변경이 있어요'), '예전 글 그대로')
      ok(!/본사708|둘째708|남의708/.test(t1), `한 회사: 회사 이름 안 나옴 (${t1})`)
      ok((await bar(p).getByRole('button', { name: '저장' }).count()) === 1, "바의 '저장' 버튼 하나 그대로")
      await setVal(p, 'default_hourly_wage', String(Number(wage0 || 11000) + 100))
      ok((await jumpText(p)) === '바뀐 칸 2개 ›', `두 칸 고치면 2개 (${await jumpText(p)})`)
      const anim = await jump(p).locator('b').evaluate((e) => getComputedStyle(e).animationName + ' ' + parseFloat(getComputedStyle(e).animationDuration))
      ok(/pop/.test(anim) && Math.abs(parseFloat(anim.split(' ')[1]) - 0.2) < 0.02, `숫자 톡 0.2초 (${anim})`)
      await setVal(p, 'company_address', addr0)
      ok((await jumpText(p)) === '바뀐 칸 1개 ›', '되돌리면 1개')
      // 바뀐 칸으로 가기: 맨 아래로 내린 뒤 누르면 급여 칸이 화면 안 + 커서 + 테두리
      await p.evaluate(() => { window.__filled = []; new MutationObserver((ms) => { for (const m of ms) if (m.attributeName === 'data-filled' && m.target.hasAttribute('data-filled')) window.__filled.push(m.target.getAttribute('name') || m.target.tagName) }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['data-filled'] }) })
      await p.evaluate(() => window.scrollTo(0, document.scrollingElement.scrollHeight))
      await sleep(400)
      const before = await field(p, 'default_hourly_wage').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight })
      await jump(p).click()
      await sleep(900)
      const after = await field(p, 'default_hourly_wage').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 56 && r.bottom <= innerHeight - 90 })
      const act = await p.evaluate(() => document.activeElement?.getAttribute('name') || '')
      const filled = await p.evaluate(() => window.__filled)
      ok(!before || after, '누르기 전엔 화면 밖이었거나 이미 보임')
      ok(after, '누르면 바뀐 칸이 화면 가운데쯤')
      ok(act === 'default_hourly_wage', `커서가 바뀐 칸에 (${act})`)
      ok(filled.includes('default_hourly_wage'), `테두리 한 번 (data-filled: ${filled.join(',')})`)
      await sleep(500)
      ok((await field(p, 'default_hourly_wage').getAttribute('data-filled')) === null, '테두리는 잠깐 뒤 사라짐')
      ok(await noSide(p), '360px 옆으로 안 밀림 (한 회사)')
      await setVal(p, 'default_hourly_wage', wage0)
      ok((await bar(p).count()) === 0, '다 되돌리면 바 사라짐')
      await p.context().close()
    }

    // ── 2. 여러 회사 관리자: 동그라미 + '‘본사708’ 설정' · 저장하면 '저장했어요 · 본사708'
    {
      const p = await mk(O, { company: CH })
      await open(p)
      ok((await bar(p).count()) === 0, '여러 회사: 처음엔 바 없음')
      const name0 = await field(p, 'contact_name').inputValue()
      await setVal(p, 'contact_name', (name0 || '') + '팀장')
      const jt = await jumpText(p)
      ok(jt === '‘본사708’ 설정 · 바뀐 칸 1개 ›', `여러 회사: 둘째 줄 (${jt})`)
      const mark = p.locator('[data-unsaved-co]')
      ok((await mark.count()) === 1, '회사 동그라미 보임')
      ok(one(await mark.innerText()) === '본', `동그라미 첫 글자 '본' (${one(await mark.innerText())})`)
      ok((await mark.getAttribute('title')) === '주식회사 본사708', '동그라미 title = 정식 이름')
      const ma = await mark.evaluate((e) => getComputedStyle(e).animationName + ' ' + parseFloat(getComputedStyle(e).animationDuration))
      ok(/pop/.test(ma) && Math.abs(parseFloat(ma.split(' ')[1]) - 0.25) < 0.02, `동그라미 톡 0.25초 (${ma})`)
      const t2 = one(await bar(p).innerText())
      ok(!t2.includes('남의708') && !t2.includes('둘째708'), `다른 회사·소속 안 된 회사 이름 안 나옴 (${t2})`)
      ok((await bar(p).getByRole('button', { name: '저장' }).count()) === 1, "여러 회사: '저장' 버튼 하나")
      // 360px 맞춤: 바가 화면 안, 둘째 줄 한 줄, 옆으로 안 밀림
      const fit = await bar(p).evaluate((e) => { const g = e.firstElementChild.getBoundingClientRect(); const j = e.querySelector('[data-unsaved-jump]').getBoundingClientRect(); return { l: g.left, r: g.right, jh: j.height, h: g.height } })
      ok(fit.l >= 0 && fit.r <= 360, `바가 화면 안 (${Math.round(fit.l)}~${Math.round(fit.r)})`)
      ok(fit.jh <= 20, `둘째 줄 한 줄 (${fit.jh}px)`)
      ok(fit.h <= 72, `바 높이 알맞음 (${fit.h}px)`)
      ok(await noSide(p), '360px 옆으로 안 밀림 (여러 회사)')
      await shot(p, 'bar-multi')
      // 저장 → '저장했어요 · 본사708'
      await bar(p).getByRole('button', { name: '저장' }).click()
      const toast = p.locator('[data-saved-toast]')
      await toast.waitFor({ timeout: 10000 }).catch(() => {})
      const tt = one(await toast.innerText().catch(() => ''))
      ok(tt.includes('저장했어요') && tt.includes('본사708'), `저장 토스트에 회사 (${tt})`)
      ok(!tt.includes('주식회사'), '토스트는 짧은 이름')
      await shot(p, 'toast-multi')
      await sleep(2000)
      const [row] = await rest(`companies?id=eq.${CH}`)
      ok(row?.contact_name === (name0 || '') + '팀장', '저장은 지금 회사(본사708)에만')
      const [rowS] = await rest(`companies?id=eq.${CS}`)
      ok(rowS?.contact_name !== (name0 || '') + '팀장', '다른 회사(둘째708)는 안 바뀜')
      await p.context().close()
    }

    // ── 3. 회사를 바꾸면 그 회사 이름 · 소속 안 된 회사 쿠키는 무시
    {
      const p = await mk(O, { company: CS })
      await open(p)
      await setVal(p, 'company_phone', '02-123-4567')
      ok((await jumpText(p)).startsWith('‘둘째708’ 설정'), `둘째708로 바꾸면 그 이름 (${await jumpText(p)})`)
      ok(one(await p.locator('[data-unsaved-co]').innerText()) === '둘', '동그라미 첫 글자 둘')
      await p.context().close()
      const q = await mk(O, { company: CX })
      await open(q)
      await setVal(q, 'company_phone', '02-765-4321')
      const jx = await jumpText(q)
      ok(!jx.includes('남의708') && jx.includes('설정'), `소속 안 된 회사 쿠키 → 내 회사 이름만 (${jx})`)
      ok(!one(await bar(q).innerText()).includes('남의708'), '바 어디에도 남의708 없음')
      await q.context().close()
    }

    // ── 4. 움직임 줄이기: 동그라미·숫자 톡 없음 · 바뀐 칸으로 바로 감
    {
      const p = await mk(O, { company: CH, reduce: true })
      await open(p)
      await setVal(p, 'ceo_name', '새대표')
      const d1 = await p.locator('[data-unsaved-co]').evaluate((e) => parseFloat(getComputedStyle(e).animationDuration))
      const d2 = await jump(p).locator('b').evaluate((e) => parseFloat(getComputedStyle(e).animationDuration))
      ok(d1 < 0.01 && d2 < 0.01, `움직임 줄이기: 톡 없음 (${d1}/${d2})`)
      await p.evaluate(() => window.scrollTo(0, document.scrollingElement.scrollHeight))
      await sleep(300)
      await jump(p).click()
      await sleep(150)
      const vis = await field(p, 'ceo_name').evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight })
      ok(vis, '움직임 줄이기: 바로 그 칸으로')
      await p.context().close()
    }
  } catch (e) {
    fail++
    console.log('FAIL exception', String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const co of COS) {
      await rest(`company_members?company_id=eq.${co}`, 'DELETE')
      await rest(`companies?id=eq.${co}`, 'DELETE')
    }
    for (const u of USERS) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  if (errs.length) console.log('pageerrors', errs.slice(0, 3))
  console.log(`batch708: ${pass} ok, ${fail} fail`)
  process.exit(fail || errs.length ? 1 : 0)
})()
