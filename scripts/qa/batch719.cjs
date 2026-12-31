// ✏️ 정기 개선 2026-12-31 14:35 새 파일
// 기능(근무자 휴대폰 · 가입/내 정보) · 얼굴 사진을 고르면 휴대폰 안에서 밝기를 살펴서 너무 어둡거나·너무 밝거나·렌즈를 가렸으면 한 줄 안내
//   올리기·가입은 막지 않음 · 다시 찍어 괜찮아지면 '✓ 이번 사진은 잘 보여요' 3초 · 처음부터 괜찮으면 아무 줄 없음
// 디자인(관리자 현장 연락) · 출석 체크 '전체 n명 문자'·'미출근 n명 문자' · 지원자 '확정 n명에게 문자'를 누르면
//   '💬 문자 앱을 열었어요 · 받는 사람 n명' 토스트 (body로 나가서 버튼 글자·줄 그대로) · 컴퓨터는 번호를 복사하고 그렇게 알림
// 360px 옆으로 넘침 없음 · 움직임 줄이기면 움직임 없음 · 서버·DB 그대로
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
const path = require('node:path')
const os = require('node:os')
const P = 'aaaaaaaa-0000-4000-8000-000000007191' // 대표719 (사진719 회사 대표)
const CA = '99999999-0000-4000-8000-000000007191'
const wk = (n) => `bbbbbbbb-0000-4000-8000-00000000719${n}`
const WK = [1, 2, 3].map(wk)
const JA = 'cccccccc-0000-4000-8000-000000007191'
const kst = (d = 0) => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  const today = kst(0)
  const at = new Date(Date.now() - 864e5 * 30).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  await rest('companies', 'POST', { ...c1, id: CA, company_name: '사진719', verified: true, active: true, seal_image: null, business_no: null, contact_phone: null, join_code: 'PH7191ZQ', created_at: at })
  await rest('users', 'POST', { ...ua, id: P, name: '대표719', phone: null, is_super: false, active: true })
  await rest('company_members', 'POST', { company_id: CA, user_id: P, role: 'owner', created_at: at })
  const WN = ['가사진719', '나사진719', '다사진719']
  const UR = {}
  // 문자 버튼이 보이도록 가짜 번호 (화면·기록에 번호를 찍지 않음)
  for (const [i, u] of WK.entries()) { UR[u] = { ...uw, id: u, name: WN[i], phone: `010719000${i + 1}0`, emergency_phone: null, bank_account: null, photo_at: null }; await rest('users', 'POST', UR[u]) }
  const JR = { [JA]: { ...base, id: JA, company_id: CA, title: '문자719', status: 'open', start_date: today, end_date: today, start_time: '00:00:00', end_time: '23:59:00', hourly_wage: 10700, manager_phone: null, manager_name: null } }
  await rest('jobs', 'POST', JR[JA])
  let seq = 10
  for (const u of WK) await rest('applications', 'POST', { id: `dddddddd-0000-4000-8000-0000007190${seq++}`, job: JR[JA], user: UR[u], job_id: JA, company_id: CA, user_id: u, status: 'approved', available_dates: null, created_at: at })
  await rest(`jobs?id=eq.${JA}`, 'PATCH', { applications: WK.map(() => ({ status: 'approved', available_dates: null })) })

  const b = await chromium.launch()
  const errs = []
  const page = async (who, { company = null, reduce = false, desk = false } = {}) => {
    const ctx = await b.newContext(desk
      ? { viewport: { width: 1280, height: 800 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' }
      : { viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (desk) await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: D })
    if (who) {
      const ck = [{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }]
      if (company) ck.push({ name: 'hw_company', value: company, url: D })
      await ctx.addCookies(ck)
    }
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  // 시험 사진 (400×500): 어두움 · 괜찮음 · 한 가지 색 · 너무 밝음 — 세로 줄무늬라 정사각형으로 잘라도 밝기 그대로
  const IMG = fs.mkdtempSync(path.join(os.tmpdir(), 'b719-'))
  {
    const g = await page(null)
    for (const kind of ['dark', 'ok', 'flat', 'bright']) {
      const b64 = await g.evaluate((kind) => {
        const c = document.createElement('canvas')
        c.width = 400
        c.height = 500
        const x2 = c.getContext('2d')
        for (let x = 0; x < 400; x++) {
          const v = kind === 'dark' ? Math.round((x / 399) * 80) : kind === 'ok' ? Math.round(30 + (x / 399) * 190) : kind === 'flat' ? 128 : x < 320 ? 255 : 175
          x2.fillStyle = `rgb(${v},${v},${v})`
          x2.fillRect(x, 0, 1, 500)
        }
        return c.toDataURL('image/png').split(',')[1]
      }, kind)
      fs.writeFileSync(path.join(IMG, `${kind}.png`), Buffer.from(b64, 'base64'))
    }
    await g.context().close()
  }
  const pic = (k) => path.join(IMG, `${k}.png`)
  try {
    // ── 1. 가입 화면 사진 칸 ──
    {
      const p = await page(null)
      await p.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
      const box = p.locator('[data-photo-field]')
      const file = box.locator('input[type=file]').last()
      await file.setInputFiles(pic('dark'))
      const dark = box.locator('[data-photo-tone="dark"]')
      await dark.waitFor({ timeout: 8000 }).catch(() => {})
      const t = sp(await dark.innerText().catch(() => ''))
      ok("가입: 어두운 사진 → '사진이 어두워요 · 밝은 곳에서 다시 찍어 주세요'", t === '사진이 어두워요 · 밝은 곳에서 다시 찍어 주세요', t)
      ok('가입: 톡 나타남 (pop 0.25s)', /^pop 0\.25s/.test(await anim(dark)), await anim(dark))
      const v = await box.locator('input[name=photo]').inputValue().catch(() => '')
      ok('가입: 사진은 그대로 담김 (막지 않음)', v.startsWith('data:image/') && v.length > 1000, String(v.length))
      ok('가입: 사진 칸 빨간 표시 없음', (await box.getAttribute('data-invalid')) !== 'true')
      const bb = await dark.boundingBox()
      const hb = await dark.locator('b').boundingBox()
      ok('가입: 안내 두 줄 안 · 제목 한 줄 (360px)', bb && hb && bb.height <= 64 && hb.height <= 22, `${bb?.height}/${hb?.height}`)
      ok('가입: 360px 옆으로 넘침 없음', await noSide(p))
      if (SHOTS) await box.screenshot({ path: `${SHOTS}/sig-dark.png` })
      await file.setInputFiles(pic('ok'))
      const fixed = box.locator('[data-photo-tone="fixed"]')
      await fixed.waitFor({ timeout: 8000 }).catch(() => {})
      ok("가입: 다시 찍어 괜찮으면 '✓ 이번 사진은 잘 보여요'", sp(await fixed.innerText().catch(() => '')) === '✓ 이번 사진은 잘 보여요' && (await box.locator('[data-photo-tone="dark"]').count()) === 0)
      if (SHOTS) await box.screenshot({ path: `${SHOTS}/sig-fixed.png` })
      await p.waitForTimeout(3400)
      ok('가입: 3초 뒤 사라짐', (await box.locator('[data-photo-tone]').count()) === 0)
      await file.setInputFiles(pic('flat'))
      const flat = box.locator('[data-photo-tone="flat"]')
      await flat.waitFor({ timeout: 8000 }).catch(() => {})
      ok("가입: 한 가지 색 → '얼굴이 잘 안 보여요 · 렌즈를…'", sp(await flat.innerText().catch(() => '')).startsWith('얼굴이 잘 안 보여요 · 렌즈를 가리지 않았는지'))
      await file.setInputFiles(pic('bright'))
      const br = box.locator('[data-photo-tone="bright"]')
      await br.waitFor({ timeout: 8000 }).catch(() => {})
      ok("가입: 너무 밝음 → '사진이 너무 밝아요 · …'", sp(await br.innerText().catch(() => '')).startsWith('사진이 너무 밝아요 · '))
      ok('가입: 안내는 한 줄만', (await box.locator('[data-photo-tone]').count()) === 1)
      await p.context().close()
    }
    // ── 2. 처음부터 괜찮은 사진 → 아무 줄 없음 · 움직임 줄이기면 움직임 없음 ──
    {
      const p = await page(null)
      await p.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
      const box = p.locator('[data-photo-field]')
      await box.locator('input[type=file]').last().setInputFiles(pic('ok'))
      await box.locator('img').first().waitFor({ timeout: 8000 }).catch(() => {})
      await p.waitForTimeout(1200)
      ok('가입: 처음부터 괜찮은 사진 → 안내 줄 없음', (await box.locator('[data-photo-tone]').count()) === 0)
      await p.context().close()
      const r = await page(null, { reduce: true })
      await r.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
      const rb = r.locator('[data-photo-field]')
      await rb.locator('input[type=file]').last().setInputFiles(pic('dark'))
      const d2 = rb.locator('[data-photo-tone="dark"]')
      await d2.waitFor({ timeout: 8000 }).catch(() => {})
      ok('가입: 움직임 줄이기 → 움직임 없음', (await anim(d2)).startsWith('none'), await anim(d2))
      await r.context().close()
    }
    // ── 3. 내 정보 사진 (바로 올라감) → 안내 + 올리기는 그대로 ──
    {
      const p = await page(WK[0])
      await p.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
      const box = p.locator('#photo')
      await box.locator('input[type=file]').last().setInputFiles(pic('dark'))
      const dark = box.locator('[data-photo-tone="dark"]')
      await dark.waitFor({ timeout: 8000 }).catch(() => {})
      ok("내 정보: 어두운 사진 → '사진이 어두워요'", sp(await dark.innerText().catch(() => '')).startsWith('사진이 어두워요 · '))
      let up = null
      for (let i = 0; i < 20 && !up; i++) { await p.waitForTimeout(500); [up] = (await rest(`users?id=eq.${WK[0]}`)) ?? []; up = up?.photo_at ?? null }
      ok('내 정보: 사진은 그대로 올라감 (막지 않음)', !!up)
      ok('내 정보: 360px 옆으로 넘침 없음', await noSide(p))
      await p.context().close()
    }
    // ── 4. 출석 체크 '전체 n명 문자' · '미출근 n명 문자' → 토스트 ──
    {
      const p = await page(P, { company: CA })
      await p.goto(`${D}/admin/jobs/${JA}?tab=att&date=${today}`, { waitUntil: 'networkidle' })
      const all = p.locator('a[href^="sms:"]', { hasText: '전체 3명 문자' }).first()
      await all.waitFor({ timeout: 15000 }).catch(() => {})
      const label = sp(await all.innerText().catch(() => ''))
      const href = await all.getAttribute('href').catch(() => '')
      const row = all.locator('xpath=..')
      const rowText = sp(await row.innerText().catch(() => ''))
      const url = p.url()
      await all.click()
      const t = p.locator('[data-sms-ack]')
      await t.waitFor({ timeout: 3000 }).catch(() => {})
      ok("출석 체크: '💬 문자 앱을 열었어요 · 받는 사람 3명'", sp(await t.innerText().catch(() => '')) === '💬 문자 앱을 열었어요 · 받는 사람 3명' && (await t.getAttribute('data-sms-ack').catch(() => '')) === 'sms')
      ok('출석 체크: 버튼 글자·주소 그대로', label === '전체 3명 문자' && sp(await all.innerText()) === label && (await all.getAttribute('href')) === href && href.startsWith('sms:'))
      ok('출석 체크: 버튼 줄 글자 그대로 (토스트는 body로)', sp(await row.innerText()) === rowText && (await row.locator('[data-sms-ack]').count()) === 0)
      ok('출석 체크: 화면 그대로 (이동 없음)', p.url() === url)
      ok('출석 체크: 떠오름 0.2s', /^rise 0\.2s/.test(await anim(t)), await anim(t))
      const tb = await t.boundingBox()
      ok('출석 체크: 아래 메뉴 위 · 화면 안', tb && tb.y > 300 && tb.y + tb.height <= 740 - 56 && tb.x >= 0 && tb.x + tb.width <= 360, JSON.stringify(tb))
      ok('출석 체크: 눌러도 아래 것 안 가림 (pointer-events none)', (await t.evaluate((e) => getComputedStyle(e).pointerEvents)) === 'none')
      ok('출석 체크: 360px 옆으로 넘침 없음', await noSide(p))
      if (SHOTS && tb) await p.screenshot({ path: `${SHOTS}/att-toast.png`, clip: { x: Math.max(0, tb.x - 6), y: tb.y - 6, width: Math.min(360, tb.width + 12), height: tb.height + 12 } })
      await p.waitForTimeout(2800)
      ok('출석 체크: 2.4초 뒤 사라짐', (await t.count()) === 0)
      const abs = p.locator('a[href^="sms:"]', { hasText: '미출근 3명 문자' }).first()
      await abs.click()
      await t.waitFor({ timeout: 3000 }).catch(() => {})
      ok("출석 체크: '미출근 3명 문자'도 같은 토스트", sp(await t.innerText().catch(() => '')) === '💬 문자 앱을 열었어요 · 받는 사람 3명')
      await p.context().close()
    }
    // ── 5. 지원자 '확정 n명에게 문자' → 토스트 (번호 복사 버튼은 그대로) ──
    {
      const p = await page(P, { company: CA })
      await p.goto(`${D}/admin/jobs/${JA}?tab=apps`, { waitUntil: 'networkidle' })
      const a = p.locator('a[href^="sms:"]', { hasText: '확정 3명에게 문자' }).first()
      await a.waitFor({ timeout: 15000 }).catch(() => {})
      const box = p.locator('[data-apps-contact]')
      const boxText = sp(await box.innerText().catch(() => ''))
      await a.click()
      const t = p.locator('[data-sms-ack]')
      await t.waitFor({ timeout: 3000 }).catch(() => {})
      ok("지원자: '💬 문자 앱을 열었어요 · 받는 사람 3명'", sp(await t.innerText().catch(() => '')) === '💬 문자 앱을 열었어요 · 받는 사람 3명')
      ok("지원자: '번호 3개 복사' 칸 글자 그대로", boxText.includes('확정 3명에게 문자') && boxText.includes('번호 3개 복사') && sp(await box.innerText()) === boxText)
      ok('지원자: 360px 옆으로 넘침 없음', await noSide(p))
      await p.context().close()
      const r = await page(P, { company: CA, reduce: true })
      await r.goto(`${D}/admin/jobs/${JA}?tab=apps`, { waitUntil: 'networkidle' })
      await r.locator('a[href^="sms:"]', { hasText: '확정 3명에게 문자' }).first().click()
      const rt = r.locator('[data-sms-ack]')
      await rt.waitFor({ timeout: 3000 }).catch(() => {})
      ok('지원자: 움직임 줄이기 → 움직임 없음', (await anim(rt)).startsWith('none'), await anim(rt))
      await r.context().close()
    }
    // ── 6. 컴퓨터 (손가락 화면 아님) → 번호 복사 + 그렇게 알림 ──
    {
      const p = await page(P, { company: CA, desk: true })
      await p.goto(`${D}/admin/jobs/${JA}?tab=att&date=${today}`, { waitUntil: 'networkidle' })
      const all = p.locator('a[href^="sms:"]', { hasText: '전체 3명 문자' }).first()
      await all.waitFor({ timeout: 15000 }).catch(() => {})
      await all.click()
      const t = p.locator('[data-sms-ack]')
      await t.waitFor({ timeout: 3000 }).catch(() => {})
      ok("컴퓨터: '📋 번호 3개를 복사했어요 · 휴대폰 문자에 붙여 넣으세요'", sp(await t.innerText().catch(() => '')) === '📋 번호 3개를 복사했어요 · 휴대폰 문자에 붙여 넣으세요' && (await t.getAttribute('data-sms-ack').catch(() => '')) === 'copy')
      // 번호는 찍지 않고 개수·자릿수만 봄
      const clip = await p.evaluate(async () => { try { const s = await navigator.clipboard.readText(); const parts = s.split(',').map((x) => x.replace(/\D/g, '')); return { n: parts.length, okLen: parts.every((x) => x.length >= 9) } } catch { return { n: -1, okLen: false } } })
      ok('컴퓨터: 번호 3개가 복사됨', clip.n === 3 && clip.okLen, String(clip.n))
      await p.context().close()
    }
    // ── 7. 서버 값 그대로 ──
    {
      const apps = await rest(`applications?job_id=eq.${JA}`)
      ok('지원 3건 그대로 (상태 안 바뀜)', apps.length === 3 && apps.every((a) => a.status === 'approved'))
    }
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('실행 오류 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    fs.rmSync(IMG, { recursive: true, force: true })
    await rest(`applications?job_id=eq.${JA}`, 'DELETE')
    await rest(`jobs?id=eq.${JA}`, 'DELETE')
    await rest(`company_members?company_id=eq.${CA}`, 'DELETE')
    for (const u of [P, ...WK]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${CA}`, 'DELETE')
    console.log(fails ? `FAIL ${fails}` : 'ALL PASS')
    process.exit(fails ? 1 : 0)
  }
})()
