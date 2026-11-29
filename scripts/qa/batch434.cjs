// 묶음 434 (정기 개선 2026-11-29 08:36 KST)
// 기능 · 근무자 어느 화면에서든 맨 위 '⏰ 종료 시각(HH:MM)이 지났어요' 안내:
//   담당자가 그 공고로 '🏁 근무 종료 확인'을 보냈으면 '담당자가 근무 종료를 기다려요 · HH:MM' (출근한 뒤에 온 것 · 가장 최근 것)
//   · 출근 전 옛 안내 · 다른 회사 공고 안내는 안 셈 · 안내가 없으면 줄 없음
//   · '나중에'로 숨겼어도 그 뒤에 담당자가 새로 보내면 다시 보임 (그 전에 온 안내로는 다시 안 보임)
//   · 내 근무(/me)에는 원래대로 이 안내 없음 (그 화면 근무 카드에 같은 줄)
// 디자인 · 줄 톡 0.25초 · 담당자가 기다리면 테두리 조금 진하게 (움직임 줄이기면 애니메이션 없음) · 360px 옆으로 안 밀림
// node scripts/qa/batch434.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000043402'
const J2 = 'cccccccc-0000-4000-8000-000000043402'
const HEAD = '🏁 근무 종료 확인'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(11, 16)
const msg = (over) => rest('messages', 'POST', { id: crypto.randomUUID(), thread_user_id: W, sender_id: A, from_admin: true, company_id: C1, job_id: J, read_at: null, ...over })

;(async () => {
  const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
  while (kHM() < '00:15') await new Promise((r) => setTimeout(r, 15000))
  const today = kday(0)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: '00:01:00', status: 'open' })
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { clock_in: new Date(Date.now() - 10 * 60e3).toISOString(), clock_out: null, adj_in: null, sched_start: null, sched_end: null })
  await rest('signed_docs?status=eq.pending', 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(W), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const w = await mk()
  const banner = () => w.locator('[data-clockout-prompt]')
  const asked = () => w.locator('[data-clockout-prompt] [data-clockout-asked]')
  const open = async (path = '/community') => {
    await w.goto(`${D}${path}`, { waitUntil: 'networkidle' })
    await w.waitForTimeout(300)
  }

  // ── 1. 안내가 없으면 줄 없음 ──
  await open()
  ok('종료 시각 지남 안내가 보임 (준비)', (await banner().count()) === 1, one(await banner().innerText().catch(() => '')))
  ok("담당자 안내가 없으면 '기다려요' 줄 없음 · 테두리 기본", (await asked().count()) === 0 && (await banner().evaluate((el) => el.className.includes('ring-rose-200'))))

  // 출근 전 옛 안내 · 다른 회사 공고 안내 (안 셈)
  await msg({ body: `${HEAD}\n옛 안내\n::b:clock-out::`, created_at: new Date(Date.now() - 60 * 60e3).toISOString() })
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '남의회사434', seal_image: null, created_at: new Date().toISOString() })
  const [job] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _b, ...jl } = job
  await rest('jobs', 'POST', { ...jl, id: J2, company_id: C2, company: { company_name: '남의회사434' }, title: '남의행사434', created_at: new Date().toISOString() })
  await msg({ company_id: C2, job_id: J2, body: `${HEAD}\n남의 회사 안내\n::b:clock-out::`, created_at: new Date(Date.now() - 60e3).toISOString() })
  await open()
  ok('출근 전 옛 안내 · 다른 회사 공고 안내는 안 셈 (줄 없음)', (await asked().count()) === 0)

  // ── 2. 이 공고 · 출근 뒤 안내 ──
  const at1 = new Date(Date.now() - 5 * 60e3).toISOString()
  await msg({ body: `${HEAD}\n이 공고 안내\n::b:clock-out::`, created_at: at1 })
  await open()
  const t = one(await asked().innerText().catch(() => ''))
  ok(`'담당자가 근무 종료를 기다려요 · ${hm(at1)}'`, t === `담당자가 근무 종료를 기다려요 · ${hm(at1)}`, t)
  ok('기존 두 줄 문구는 그대로', /종료 시각\(00:01\)이 지났어요/.test(await banner().innerText()) && /일이 끝났으면 근무 종료를 눌러 주세요/.test(await banner().innerText()))
  ok('담당자가 기다리면 테두리가 조금 진하게', await banner().evaluate((el) => el.className.includes('ring-rose-300')))
  const anim = await asked().evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  ok('줄이 톡 나타남 (pop)', anim === 'pop', anim)
  ok('360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) await banner().screenshot({ path: `${SHOTS}/434-banner-asked.png` }).catch(() => {})

  // ── 3. '나중에' 뒤에 새로 온 안내면 다시 보임 ──
  await banner().getByRole('button', { name: '나중에' }).click()
  await w.waitForTimeout(200)
  ok("'나중에'를 누르면 숨김", (await banner().count()) === 0)
  await open('/me/history')
  ok('그 전에 온 안내로는 다시 안 보임 (20분 동안 숨김 그대로)', (await banner().count()) === 0)
  const at2 = new Date().toISOString()
  await msg({ body: `${HEAD}\n다시 보냄\n::b:clock-out::`, created_at: at2 })
  await open('/me/history')
  const t2 = one(await asked().innerText().catch(() => ''))
  ok(`'나중에' 뒤에 담당자가 다시 보내면 다시 보임 · ${hm(at2)}`, (await banner().count()) === 1 && t2 === `담당자가 근무 종료를 기다려요 · ${hm(at2)}`, t2)

  // ── 4. 내 근무 화면에는 이 안내 없음 (원래대로) ──
  await open('/me')
  ok('내 근무(/me)에는 맨 위 안내 없음 (근무 카드에 같은 줄)', (await banner().count()) === 0 && (await w.locator('[data-end-over] [data-out-asked]').count()) === 1)

  // ── 5. 움직임 줄이기 ──
  const rm = await mk({ reducedMotion: 'reduce' })
  await rm.goto(`${D}/community`, { waitUntil: 'networkidle' })
  await rm.waitForTimeout(300)
  const anim2 = await rm.locator('[data-clockout-prompt] [data-clockout-asked]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 줄 애니메이션 없음', anim2 === 'none', anim2)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch434: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
