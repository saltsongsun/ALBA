// ✏️ 정기 개선 2026-12-31 04:35 새 파일
// 기능(여러 회사 함께 쓰기) · 명단 잠금 화면에 '내 다른 회사 ○○(외 n곳)도 같이 열려요' (잠금은 관리자 한 사람 기준이라 회사를 바꿔도 열려 있음)
//   여러 회사를 맡은 관리자만 · 한 회사 관리자는 예전 그대로 · 내가 관리자가 아닌 회사 이름은 안 나옴 · 예전 안내 두 줄 그대로
//   0.25초 톡 (움직임 줄이기면 없음) · 360px 한 줄 · 옆으로 안 밀림
//   (대화 목록 단체방 이름 두 줄 보기는 batch534 '윗줄 한 줄' 규칙과 맞지 않아 이번에 뺌)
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

const O = 'aaaaaaaa-0000-4000-8000-000000007091' // 본사709 대표 + 둘째709 관리자 (여러 회사)
const P = 'aaaaaaaa-0000-4000-8000-000000007092' // 남의709만 맡은 관리자 (한 회사)
const CH = '99999999-0000-4000-8000-000000007091'
const CS = '99999999-0000-4000-8000-000000007092'
const CX = '99999999-0000-4000-8000-000000007093'
const CT = '99999999-0000-4000-8000-000000007094'
const USERS = [O, P]
const COS = [CH, CS, CX, CT]

let pass = 0
let fail = 0
const ok = (c, m) => { if (c) { pass++; console.log('ok', m) } else { fail++; console.log('FAIL', m) } }

;(async () => {
  const at = new Date(Date.now() - 864e5 * 5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  for (const [co, name, code] of [
    [CH, '주식회사 본사709', 'HQ7091ZY'],
    [CS, '둘째709', 'SB7092ZY'],
    [CX, '남의709', 'OT7093ZY'],
    [CT, '셋째709', 'TH7094ZY'],
  ]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, join_code: code, created_at: at })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표709', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: P, name: '혼자709', phone: null, is_super: false })
  for (const [co, uid, role] of [[CH, O, 'owner'], [CS, O, 'admin'], [CX, P, 'owner']]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, open = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }]
    if (open) cks.push({ name: 'alba_roster', value: roster(uid), url: D })
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const lock = (p) => p.locator('[data-roster-lock]')
  const others = (p) => p.locator('[data-roster-others]')
  // 동그라미 글자(읽어 주기에서 빠짐)는 빼고 글 부분만
  const othersText = async (p) => one(await p.locator('[data-roster-others] > span').last().innerText().catch(() => ''))
  const go = async (p, path) => { await p.goto(`${D}${path}`, { waitUntil: 'networkidle' }); await sleep(400) }
  const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: `${SHOTS}/${name}.png` }) }

  try {
    // ── 1. 여러 회사 관리자 (둘째709에서): '내 다른 회사 본사709도 같이 열려요'
    {
      const p = await mk(O, { company: CS })
      await go(p, '/admin/workers')
      ok((await lock(p).count()) === 1, '잠금 화면')
      ok((await others(p).count()) === 1, '여러 회사: 다른 회사 줄 있음')
      const t = await othersText(p)
      ok(t === '내 다른 회사 본사709도 같이 열려요', `부르는 이름 (법인 표시 뺌): ${t}`)
      ok((await others(p).getAttribute('data-roster-others')) === '1', 'data-roster-others=1')
      ok((await others(p).getAttribute('title')) === '주식회사 본사709', '길게 누르면 전체 이름')
      ok(!/남의709|셋째709|둘째709/.test(t), '내가 관리자 아닌 회사·지금 회사는 안 나옴')
      ok(one(await p.locator('[data-roster-note]').innerText()) === '한 번 열면 10분 동안 다시 묻지 않아요. 누가 언제 열었는지 기록돼요.', '예전 안내 두 줄 그대로')
      ok((await p.locator('[data-roster-others] [data-company-mark]').count()) === 1, '첫 글자 동그라미')
      const h = await others(p).evaluate((e) => e.getBoundingClientRect().height)
      ok(h <= 30, `한 줄 (${Math.round(h)}px)`)
      ok(await noSide(p), '360px 옆으로 안 밀림')
      const anim = await others(p).evaluate((e) => getComputedStyle(e).animationName)
      ok(anim && anim !== 'none', `톡 (${anim})`)
      const dur = await others(p).evaluate((e) => getComputedStyle(e).animationDuration)
      ok(dur === '0.25s', `0.25초 (${dur})`)
      await shot(p, 'lock-others')
      // 신고 파일 잠금도 같은 줄
      await go(p, '/admin/reports?unlock=1')
      ok((await lock(p).count()) === 1 && (await othersText(p)) === '내 다른 회사 본사709도 같이 열려요', '신고 파일 잠금에도 같은 줄')
      await p.context().close()
    }
    // ── 2. 세 곳: '외 1곳'
    {
      await rest('company_members', 'POST', { company_id: CT, user_id: O, role: 'admin', created_at: at })
      const p = await mk(O, { company: CH })
      await go(p, '/admin/workers')
      const t = await othersText(p)
      ok(/^내 다른 회사 (둘째709|셋째709) 외 1곳도 같이 열려요$/.test(t), `세 곳: 외 1곳 (${t})`)
      ok((await others(p).getAttribute('data-roster-others')) === '2', 'data-roster-others=2')
      const title = (await others(p).getAttribute('title')) ?? ''
      ok(title.includes('둘째709') && title.includes('셋째709') && !title.includes('본사709') && !title.includes('남의709'), `전체 이름 목록 (${title})`)
      ok(await noSide(p), '세 곳: 360px 옆으로 안 밀림')
      await p.context().close()
    }
    // ── 3. 한 회사 관리자: 예전 그대로 (줄 없음)
    {
      const p = await mk(P, { company: CX })
      await go(p, '/admin/workers')
      ok((await lock(p).count()) === 1, '한 회사: 잠금 화면')
      ok((await others(p).count()) === 0, '한 회사: 다른 회사 줄 없음')
      ok(!/본사709|둘째709|셋째709/.test(await p.locator('main').innerText()), '한 회사: 남의 회사 이름 안 나옴')
      await p.context().close()
    }
    // ── 4. 안내가 맞는지: 한 번 연 잠금(관리자 기준)은 회사를 바꿔도 열려 있음
    {
      for (const co of [CS, CH]) {
        const p = await mk(O, { company: co, open: true })
        await go(p, '/admin/workers')
        ok((await lock(p).count()) === 0, `열린 뒤 ${co === CS ? '둘째709' : '본사709'}: 잠금 없이 명단`)
        await p.context().close()
      }
    }
    // ── 5. 움직임 줄이기: 톡 없음
    {
      const p = await mk(O, { company: CS, reduce: true })
      await go(p, '/admin/workers')
      const anim = await others(p).evaluate((e) => getComputedStyle(e).animationName)
      ok(anim === 'none', `움직임 줄이기: 톡 없음 (${anim})`)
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
  console.log(`batch709: ${pass} ok, ${fail} fail`)
  process.exit(fail || errs.length ? 1 : 0)
})()
