// ✏️ 정기 개선 2026-12-31 06:35 새 파일
// 기능(여러 회사 함께 쓰기 · 새 회사 시작) · 새 공고 '장소' 칩 — 이 회사에 장소가 적힌 지난 공고가 없으면 내 다른 회사(소속 회사만) 공고 장소 2개를 '내 다른 회사' 칩으로
//   누르면 장소명·주소·좌표·반경이 한 번에 · 칩에는 장소 이름만 (회사 이름·공고 제목 없음) · 취소된 공고·소속 안 된 회사 장소는 안 섞임
//   이 회사에 장소가 있으면 예전 그대로 '최근 장소' (이 회사 것만) · 시간과 장소는 따로 (이 회사 시간이 있으면 시간은 '최근')
// 디자인 · 허용 반경 칩 줄: 360px에서 '반경' + 100m·300m·500m·1km가 한 줄 (예전엔 1km가 둘째 줄) · 320px에서도 한 줄 · 옆으로 안 밀림 · ✓ 0.2초 톡 (움직임 줄이기면 없음)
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
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003' // 기본 공고 (복사 틀)

const O = 'aaaaaaaa-0000-4000-8000-000000007111' // 본사711 대표 + 둘째711·셋째711·넷째711 관리자
const CH = '99999999-0000-4000-8000-000000007111' // 장소 있는 지난 공고 3개
const CS = '99999999-0000-4000-8000-000000007112' // 새 회사 (공고 없음)
const CT = '99999999-0000-4000-8000-000000007113' // 내 다른 회사 — 취소된 공고만 (안 섞여야)
const CQ = '99999999-0000-4000-8000-000000007114' // 내 다른 회사 — 장소 없는 공고 하나 (시간은 이 회사 것)
const CX = '99999999-0000-4000-8000-000000007115' // 소속 안 된 회사 — 안 보여야
const COS = [CH, CS, CT, CQ, CX]
const jid = (n) => `cccccccc-0000-4000-8000-00000071110${n}`
const JOBS = [1, 2, 3, 4, 5, 6].map(jid)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  const at = new Date(Date.now() - 864e5 * 5).toISOString()
  const ago = (s) => new Date(Date.now() - s * 1000).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  for (const [co, name, code] of [[CH, '주식회사 본사711', 'HQ7111ZQ'], [CS, '둘째711', 'SB7112ZQ'], [CT, '셋째711', 'TH7113ZQ'], [CQ, '넷째711', 'FO7114ZQ'], [CX, '남의711', 'OT7115ZQ']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표711', phone: null, is_super: false })
  for (const [co, role] of [[CH, 'owner'], [CS, 'admin'], [CT, 'admin'], [CQ, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: O, role, created_at: at })
  const mk = (n, co, place, created, extra = {}) =>
    rest('jobs', 'POST', {
      ...base, id: jid(n), company_id: co, title: `장소711-${n}`, start_time: '10:00:00', end_time: '19:00:00', conditions: [], status: 'closed', meeting_point: null, created_at: created, applications: [],
      location_name: place?.name ?? '', address: place?.address ?? '', lat: place?.lat ?? null, lng: place?.lng ?? null, gps_radius_m: place?.radius ?? 300, ...extra,
    })
  await mk(1, CH, { name: '가람홀711', address: '경남 진주시 남강로 711', lat: 35.1901, lng: 128.0811, radius: 500 }, ago(30))
  await mk(2, CH, { name: '나루광장711', address: '경남 진주시 진주대로 712', lat: 35.1802, lng: 128.0722, radius: 300 }, ago(40))
  await mk(3, CH, { name: '다솜센터711', address: '경남 진주시 동진로 713', lat: 35.1703, lng: 128.0633, radius: 100 }, ago(50)) // 셋째 → 새 회사엔 안 보임 (2개까지)
  await mk(4, CT, { name: '취소장소711', address: '서울 중구 세종대로 714', lat: 37.56, lng: 126.97, radius: 300 }, ago(5), { status: 'cancelled' })
  await mk(5, CX, { name: '남의장소711', address: '부산 해운대구 715', lat: 35.16, lng: 129.16, radius: 300 }, ago(1))
  await mk(6, CQ, null, ago(20), { start_time: '07:30:00', end_time: '16:30:00' }) // 장소 없음 · 시간만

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
    await p.locator('input[name="location_name"]').waitFor({ state: 'attached' })
  }
  const row = (p) => p.locator('[data-recent="place"]')
  const chips = (p) => row(p).locator('button')
  const label = async (p, name) => one(await p.locator(`[data-recent="${name}"] > span`).first().innerText().catch(() => ''))
  const val = (p, n) => p.locator(`input[name="${n}"]`).inputValue()
  const radiusRow = (p) => p.evaluate(() => {
    const q = document.querySelector('[data-radius-quick]')
    if (!q) return null
    const lab = q.querySelector(':scope > span:not([data-radius-walk])').getBoundingClientRect()
    const bs = [...q.querySelectorAll('button[data-radius]')].map((x) => x.getBoundingClientRect())
    const w = q.querySelector('[data-radius-walk]').getBoundingClientRect()
    const tops = bs.map((r) => Math.round(r.top))
    const r = q.getBoundingClientRect()
    return {
      oneLine: Math.max(...tops) - Math.min(...tops) <= 1 && Math.abs(Math.round(lab.top + lab.height / 2) - Math.round(bs[0].top + bs[0].height / 2)) <= 2,
      walkBelow: w.top >= Math.max(...bs.map((x) => x.bottom)) - 1,
      inside: bs.every((x) => x.right <= r.right + 0.5 && x.left >= r.left - 0.5),
      noCut: [...q.querySelectorAll('button[data-radius]')].every((x) => x.scrollWidth <= x.clientWidth + 1),
      texts: [...q.querySelectorAll('button[data-radius]')].map((x) => x.textContent.trim()).join(','),
      tops: tops.join(','),
    }
  })

  try {
    // ── ① 새 회사(공고 없음) → 내 다른 회사 장소 2개 ──
    let p = await page(CS)
    await open(p)
    const l1 = await label(p, 'place')
    const t1 = (await chips(p).allInnerTexts()).map(one)
    ok("새 회사: 장소 칩 이름 '내 다른 회사' · 본사711 최근 장소 2개 (최근 공고부터)", l1 === '내 다른 회사' && JSON.stringify(t1) === JSON.stringify(['가람홀711', '나루광장711']), `${l1} ${JSON.stringify(t1)}`)
    const h1 = await p.content()
    const rh = await row(p).innerHTML()
    ok('취소된 공고(셋째711)·소속 안 된 회사(남의711) 장소 없음 · 셋째 장소(다솜센터) 없음', !h1.includes('취소장소711') && !h1.includes('남의장소711') && !t1.includes('다솜센터711'))
    ok('칩에는 회사 이름·공고 제목 없음', !rh.includes('본사711') && !rh.includes('장소711-'))
    ok("시간 칩도 예전처럼 '내 다른 회사'", (await label(p, 'times')) === '내 다른 회사', await label(p, 'times'))
    await chips(p).nth(0).click()
    await p.waitForTimeout(120)
    const v = [await val(p, 'location_name'), await val(p, 'address'), await val(p, 'lat'), await val(p, 'lng'), await val(p, 'gps_radius_m')]
    ok('누르면 장소명·주소·좌표·반경이 한 번에', v[0] === '가람홀711' && v[1] === '경남 진주시 남강로 711' && v[2] === '35.1901' && v[3] === '128.0811' && v[4] === '500', JSON.stringify(v))
    const filled = await p.evaluate(() => ['location_name', 'address'].map((n) => !!document.querySelector(`input[name="${n}"]`).dataset.filled))
    ok('채운 칸 data-filled (초록 테두리)', filled.every(Boolean), JSON.stringify(filled))
    const ck = row(p).locator('[data-recent-check]')
    ok('고른 칩 ✓ 0.2초 톡 · aria-pressed', (await ck.count()) === 1 && (await anim(ck)).startsWith('pop 0.2s') && (await chips(p).nth(0).getAttribute('aria-pressed')) === 'true', await anim(ck))
    const pressed = await p.locator('[data-radius-quick] button[aria-pressed=true]').evaluateAll((bs) => bs.map((x) => x.getAttribute('data-radius')).join(','))
    ok('반경 칩도 500m가 진하게 (넣은 값 따라)', pressed === '500', pressed)
    ok('360px 옆으로 안 밀림 (새 회사)', await noSide(p))
    if (SHOTS) {
      await p.addStyleTag({ content: '.fixed, .sticky, nav { visibility: hidden !important }' }) // 사진에서만: 아래 고정 버튼·메뉴 가림
      const box = await p.evaluate(() => {
        const a = document.querySelector('[data-recent="place"]').getBoundingClientRect()
        const r = document.querySelector('[data-radius-walk]').getBoundingClientRect()
        return { x: 0, y: a.top + scrollY - 14, width: innerWidth, height: r.bottom - a.top + 28 }
      })
      await p.screenshot({ path: `${SHOTS}/711-place-other.png`, clip: box, fullPage: true }).catch(() => {})
    }
    await p.context().close()

    // ── ② 장소 있는 회사 → 예전 그대로 '최근 장소' (이 회사 것 3개) ──
    p = await page(CH)
    await open(p)
    const l2 = await label(p, 'place')
    const t2 = (await chips(p).allInnerTexts()).map(one)
    ok("장소 있는 회사: '최근 장소' · 이 회사 장소 3개 그대로", l2 === '최근 장소' && JSON.stringify(t2) === JSON.stringify(['가람홀711', '나루광장711', '다솜센터711']), `${l2} ${JSON.stringify(t2)}`)
    await p.context().close()

    // ── ③ 장소 없는 공고만 있는 회사 → 장소는 '내 다른 회사', 시간은 이 회사 것 '최근' ──
    p = await page(CQ)
    await open(p)
    const l3 = await label(p, 'place'), lt3 = await label(p, 'times')
    const tt3 = (await p.locator('[data-recent="times"] button').allInnerTexts()).map(one)
    ok("장소 없는 회사: 장소 '내 다른 회사' · 시간 '최근' (이 회사 07:30~16:30)", l3 === '내 다른 회사' && lt3 === '최근' && JSON.stringify(tt3) === JSON.stringify(['07:30~16:30']), `${l3} ${lt3} ${JSON.stringify(tt3)}`)
    await p.context().close()

    // ── ④ 맡지 않은 회사 쿠키 → 그 회사 장소 안 보임 ──
    p = await page(CX)
    await open(p)
    ok('맡지 않은 회사 쿠키: 남의711 장소 안 보임', !(await p.content()).includes('남의장소711'))
    await p.context().close()

    // ── ⑤ 반경 칩 줄: 360px·320px 한 줄 ──
    for (const width of [360, 320]) {
      p = await page(CH, { width })
      await open(p)
      const m = await radiusRow(p)
      ok(`${width}px: '반경' + 칩 4개 한 줄 · 걸어서 줄은 아래 · 칩 글자 안 잘림`, m && m.oneLine && m.walkBelow && m.inside && m.noCut && m.texts === '100m,300m,500m,1km', JSON.stringify(m))
      await p.locator('[data-radius-quick] button[data-radius="1000"]').click()
      await p.waitForTimeout(120)
      const m2 = await radiusRow(p)
      ok(`${width}px: 1km 누르면 ✓ 붙어도 한 줄 · 안 잘림 · 칸 값 1000`, m2 && m2.oneLine && m2.noCut && (await val(p, 'gps_radius_m')) === '1000' && m2.texts.includes('✓ 1km'), JSON.stringify(m2))
      ok(`${width}px 옆으로 안 밀림`, await noSide(p))
      if (SHOTS && width === 360) await p.locator('[data-radius-quick]').screenshot({ path: `${SHOTS}/711-radius-360.png` }).catch(() => {})
      await p.context().close()
    }

    // ── ⑥ 움직임 줄이기 ──
    p = await page(CS, { reduce: true })
    await open(p)
    await chips(p).nth(1).click()
    await p.waitForTimeout(80)
    ok('움직임 줄이기: 칸은 채워지고 ✓ 톡 없음', (await val(p, 'location_name')) === '나루광장711' && (await anim(row(p).locator('[data-recent-check]'))).startsWith('none'))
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
