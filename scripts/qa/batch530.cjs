// 묶음 530 (✏️ 정기 개선 2026-12-10 15:35 KST)
// ① 공고 수정 — 저장 전에 '바뀐 내용 · 누구에게 알림이 가는지' 미리 보기 (관리자)
//   · 알리기 체크 아래: 날짜·시간·장소·집결·급여·복장·준비물 중 바뀐 줄만 '이전 → 변경' (안 바뀌면 '아직 바뀐 내용이 없어요')
//   · '저장하면 확정 n명 · 지원 n명에게 알려요' · 시간이 바뀌면 '확정 n명에게는 바뀐 시간으로 계속할지 물어봐요'
//   · 체크를 끄면 '알리지 않고 저장해요' · 확정·지원자가 없거나 임시저장·끝난 공고면 '알림은 안 가요' (서버 조건과 같게)
//   · 저장 버튼 위 한 줄 '📣 바뀐 것 n개 · n명에게 알려요 ›' / '🔕 바뀐 것 n개 · 알리지 않아요' — 숫자가 바뀌면 톡 · 누르면 미리 보기 칸으로
//   · 실제 저장: '확정·지원자 n명에게 바뀐 내용을 알렸어요.' + 시간이 바뀌면 '동의를 요청했어요'도 함께 (예전엔 덮어써서 빠졌음)
//   · 새 공고·취소된 공고에는 없음 · 움직임 줄이기면 톡 없음 · 360px 옆으로 안 밀림 · 한 줄
// ② 확정자에게 공지 — 첫머리만 보내려 할 때 노란 테두리가 초점(파란 테두리)에 가려지지 않음 (batch529에서 확인)
// node scripts/qa/batch530.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const J2 = 'cccccccc-0000-4000-8000-000000005300'
const U1 = 'bbbbbbbb-0000-4000-8000-000000005301'
const AP1 = '11111111-0000-4000-8000-000000005301', AP2 = '11111111-0000-4000-8000-000000005302'
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const today = kday(0)
const WD = ['일', '월', '화', '수', '목', '금', '토']
const label = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}(${WD[new Date(`${d}T12:00:00Z`).getUTCDay()]})` }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const b = await chromium.launch()
  const errs = []
  const pg = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  // 공고 J를 복사해 이 묶음만 쓰는 공고 J2 (다른 묶음의 J를 건드리지 않게)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, ...seed } = base
  await rest('jobs', 'POST', { ...seed, id: J2, title: '변경 미리보기 공고', start_date: today, end_date: today, start_time: '09:00:00', end_time: '18:00:00', meeting_point: '정문 A게이트 앞', dress_code: '검은 바지', supplies: '신분증', status: 'open', pay_type: 'hourly', hourly_wage: 10800 }) // 2027-01-01부터 최저 10,700원 — 오늘 공고는 그 위 시급으로 (예전 10320)
  const open = async (p, id = J2) => {
    await p.goto(`${D}/admin/jobs/${id}/edit`)
    await p.locator('#job-form').waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(150)
    // 접힌 칸을 모두 펼침 (입력칸을 바로 고칠 수 있게)
    await p.evaluate(() => document.querySelectorAll('#job-form details').forEach((d) => (d.open = true)))
    await p.waitForTimeout(350)
  }
  const ad = await pg(A)
  const prev = ad.locator('[data-change-preview]')
  const pill = ad.locator('[data-change-pill]')
  const to = ad.locator('[data-change-to]')
  const field = (n) => ad.locator(`#job-form [name="${n}"]`).first()

  // ── 0. 아무것도 안 고쳤으면 ──
  await open(ad)
  ok("처음: '아직 바뀐 내용이 없어요' · 저장 버튼 위 한 줄 없음", one(await prev.innerText().catch(() => '')) === '아직 바뀐 내용이 없어요' && (await pill.count()) === 0)
  ok("체크 문구: '바뀐 내용을 확정자·지원자에게 알리기'", (await ad.locator('label', { hasText: '바뀐 내용을 확정자·지원자에게 알리기' }).count()) === 1)

  // ── 1. 확정·지원자가 없으면: 바뀐 줄은 보이고 '알림은 안 가요' · 한 줄 없음 ──
  await field('meeting_point').fill('후문 B게이트')
  await ad.waitForTimeout(120)
  ok("집결을 고치면 '집결 정문 A게이트 앞 → 후문 B게이트'", one(await ad.locator('[data-change-row="meeting"]').innerText().catch(() => '')) === '집결 정문 A게이트 앞 → 후문 B게이트')
  ok("확정·지원자 없음: '아직 확정·지원자가 없어 알림은 안 가요' · 한 줄 없음", one(await to.innerText().catch(() => '')) === '아직 확정·지원자가 없어 알림은 안 가요' && (await pill.count()) === 0 && (await prev.getAttribute('data-change-preview')) === 'none')

  // ── 2. 확정 1명(근무자) + 지원 1명 ──
  const [w] = await rest(`users?id=eq.${W}`)
  await rest('users', 'POST', { ...w, id: U1, name: '지원자오', phone: '01053005301', attendance: [], ratings: [] })
  const lite = (u, name) => ({ id: u, name, phone: '010', birth_date: '1990-01-01', address: '서울', bank_name: '국민', bank_account_enc: null, account_holder: name, photo_at: null })
  await rest('applications', 'POST', { id: AP1, job_id: J2, user_id: W, status: 'approved', position: null, available_dates: null, created_at: new Date().toISOString(), user: lite(W, '근무자') })
  await rest('applications', 'POST', { id: AP2, job_id: J2, user_id: U1, status: 'applied', position: null, available_dates: null, created_at: new Date().toISOString(), user: lite(U1, '지원자오') })
  await open(ad)
  await field('meeting_point').fill('후문 B게이트')
  await ad.waitForTimeout(150)
  ok("'저장하면 확정 1명 · 지원 1명에게 알려요'", one(await to.innerText().catch(() => '')) === '저장하면 확정 1명 · 지원 1명에게 알려요')
  ok("저장 버튼 위: '📣 바뀐 것 1개 · 2명에게 알려요 ›' · 톡 (pop)", one(await pill.innerText().catch(() => '')) === '📣 바뀐 것 1개 · 2명에게 알려요 ›' && (await pill.getAttribute('data-change-pill')) === 'send' && (await pill.evaluate((el) => getComputedStyle(el).animationName)) === 'pop')
  ok('한 줄은 한 줄 (360px · 높이 32px 아래)', await pill.evaluate((el) => el.getBoundingClientRect().height < 32 && el.getBoundingClientRect().right <= innerWidth))
  ok('바뀐 줄도 톡 (pop 0.2s)', (await ad.locator('[data-change-row="meeting"]').evaluate((el) => `${getComputedStyle(el).animationName} ${getComputedStyle(el).animationDuration}`)) === 'pop 0.2s')

  // 시간을 바꾸면 2개 · 동의 안내
  await field('start_time').fill('10:00')
  await ad.waitForTimeout(150)
  ok("시간 '09:00~18:00 → 10:00~18:00'", one(await ad.locator('[data-change-row="time"]').innerText().catch(() => '')) === '시간 09:00~18:00 → 10:00~18:00')
  ok("확정자에게 계속할지 묻는다는 안내", one(await to.innerText()) === '저장하면 확정 1명 · 지원 1명에게 알려요 확정 1명에게는 바뀐 시간으로 계속할지 물어봐요')
  ok("한 줄 숫자 2개로 · 다시 톡", one(await pill.innerText()) === '📣 바뀐 것 2개 · 2명에게 알려요 ›' && (await pill.evaluate((el) => getComputedStyle(el).animationName)) === 'pop')

  // 급여·복장·준비물·장소·날짜
  await field('hourly_wage').fill('11000')
  await field('dress_code').fill('')
  await field('supplies').fill('신분증, 보조배터리')
  await field('location_name').fill('체육관')
  await field('end_date').fill(kday(1))
  await ad.waitForTimeout(150)
  const rowText = async (k) => one(await ad.locator(`[data-change-row="${k}"]`).innerText().catch(() => ''))
  ok("급여 '시급 10,800원 → 시급 11,000원'", (await rowText('pay')) === '급여 시급 10,800원 → 시급 11,000원', await rowText('pay'))
  ok("복장을 비우면 '검은 바지 → 없음'", (await rowText('dress')) === '복장 검은 바지 → 없음', await rowText('dress'))
  ok("준비물 '신분증 → 신분증, 보조배터리'", (await rowText('supplies')) === '준비물 신분증 → 신분증, 보조배터리')
  ok("장소 '광장 서울 중구 → 체육관 서울 중구'", (await rowText('place')) === '장소 광장 서울 중구 → 체육관 서울 중구', await rowText('place'))
  ok(`날짜 '${label(today)} → ${label(today)}~${label(kday(1))}'`, (await rowText('date')) === `날짜 ${label(today)} → ${label(today)}~${label(kday(1))}`, await rowText('date'))
  ok('바뀐 줄 7개 · 순서: 날짜·시간·장소·집결·급여·복장·준비물', (await ad.locator('[data-change-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-change-row')).join(','))) === 'date,time,place,meeting,pay,dress,supplies')
  ok('이전 값은 줄 긋고 흐리게, 새 값은 굵게', await ad.locator('[data-change-row="meeting"]').evaluate((el) => getComputedStyle(el.querySelector('s')).textDecorationLine.includes('line-through') && getComputedStyle(el.querySelector('b')).fontWeight >= 700))
  ok('긴 값도 한 줄 (줄 높이 그대로) · 360px 옆으로 안 밀림', (await ad.locator('[data-change-row]').evaluateAll((els) => els.every((e) => e.getBoundingClientRect().height < 22))) && (await noSide(ad)))

  // 되돌리면 그 줄이 빠짐
  await field('end_date').fill('')
  await field('location_name').fill('광장')
  await field('hourly_wage').fill('10800')
  await field('dress_code').fill('검은 바지')
  await field('supplies').fill('신분증')
  await ad.waitForTimeout(150)
  ok('되돌린 칸은 빠짐 (시간·집결만)', (await ad.locator('[data-change-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-change-row')).join(','))) === 'time,meeting')

  // 화면 캡처 (미리 보기 칸 + 저장 버튼 위 한 줄)
  if (SHOTS) {
    await ad.locator('#change-preview').scrollIntoViewIfNeeded()
    await ad.waitForTimeout(250)
    await ad.screenshot({ path: `${SHOTS}/530-change-preview.png` })
  }

  // 한 줄을 누르면 미리 보기 칸으로 (반짝)
  await ad.evaluate(() => scrollTo(0, 0))
  await ad.waitForTimeout(200)
  await pill.click()
  // ✏️ 정기 개선 2026-12-18 10:35: 긴 화면은 부드러운 스크롤이 1초쯤 걸려서, 칸이 화면 안에 들어올 때까지 최대 2초 기다림 (예전: await ad.waitForTimeout(700) — 0.7초에 칸 위치가 화면 끝 바로 위라 가끔 실패)
  await ad.waitForFunction(() => { const el = document.getElementById('change-preview'); if (!el) return false; const r = el.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight }, null, { timeout: 2000 }).catch(() => {})
  ok('한 줄을 누르면 미리 보기 칸이 화면 안으로 · 반짝', await ad.locator('#change-preview').evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight && el.hasAttribute('data-filled') }))

  // 알리기 끄기
  await ad.locator('#job-form input[name="notify_change"]').uncheck()
  await ad.waitForTimeout(150)
  ok("끄면: '🔕 바뀐 것 2개 · 알리지 않아요' (노란색)", one(await pill.innerText()) === '🔕 바뀐 것 2개 · 알리지 않아요 ›' && (await pill.getAttribute('data-change-pill')) === 'off')
  ok("끄면: '알리지 않고 저장해요 · 근무자는 공고를 열어야 알 수 있어요'", one(await to.innerText()) === '알리지 않고 저장해요 · 근무자는 공고를 열어야 알 수 있어요')
  await ad.locator('#job-form input[name="notify_change"]').check()

  // 임시저장으로 바꾸면 알림 안 감
  await field('status').selectOption('draft')
  await ad.waitForTimeout(150)
  ok("임시저장: '끝났거나 임시저장인 공고라 알림은 안 가요' · 한 줄 없음", one(await to.innerText()) === '끝났거나 임시저장인 공고라 알림은 안 가요' && (await pill.count()) === 0)
  await field('status').selectOption('open')
  await ad.waitForTimeout(150)

  // ── 3. 실제 저장: 알림 + 동의 요청 문구가 둘 다 ──
  const msgsBefore = ((await rest(`messages?job_id=eq.${J2}`)) ?? []).length
  await ad.locator('#job-form button[type="submit"]').click()
  await ad.waitForURL(new RegExp(`/admin/jobs/${J2}\\?m=`), { timeout: 20000 }).catch(() => {})
  const flash = decodeURIComponent(new URL(ad.url()).searchParams.get('m') ?? '')
  ok("저장 알림: '확정·지원자 2명에게 바뀐 내용을 알렸어요.' + '동의를 요청했어요' 둘 다", flash.includes('확정·지원자 2명에게 바뀐 내용을 알렸어요.') && flash.includes('확정자에게 바뀐 시간으로 계속할지 동의를 요청했어요.'), flash)
  const msgs = ((await rest(`messages?job_id=eq.${J2}`)) ?? []).slice(msgsBefore)
  ok('두 사람에게 바뀐 내용이 감 (시간·집결 줄)', msgs.length >= 2 && msgs.every((m) => /시간: 09:00~18:00 → 10:00~18:00/.test(m.body) && /집결: 정문 A게이트 앞 → 후문 B게이트/.test(m.body)), String(msgs.length))

  // 저장 후 다시 열면 바뀐 내용 없음
  await open(ad)
  ok("저장 뒤 다시 열면 '아직 바뀐 내용이 없어요'", one(await prev.innerText().catch(() => '')) === '아직 바뀐 내용이 없어요' && (await pill.count()) === 0)

  // ── 4. 끝난 공고 ──
  await rest(`jobs?id=eq.${J2}`, 'PATCH', { start_date: kday(-2), end_date: kday(-1) })
  await open(ad)
  await field('meeting_point').fill('운영본부')
  await ad.waitForTimeout(150)
  ok("끝난 공고: '끝났거나 임시저장인 공고라 알림은 안 가요' · 한 줄 없음", one(await to.innerText().catch(() => '')) === '끝났거나 임시저장인 공고라 알림은 안 가요' && (await pill.count()) === 0)

  // ── 5. 새 공고 · 취소된 공고에는 없음 ──
  await ad.goto(`${D}/admin/jobs/new`)
  await ad.locator('#job-form').waitFor().catch(() => {})
  await ad.waitForTimeout(200)
  ok('새 공고: 미리 보기·한 줄 없음', (await prev.count()) === 0 && (await pill.count()) === 0)
  await rest(`jobs?id=eq.${J2}`, 'PATCH', { status: 'cancelled', start_date: today, end_date: today })
  await open(ad)
  ok('취소된 공고: 미리 보기·한 줄 없음', (await prev.count()) === 0 && (await pill.count()) === 0)
  await rest(`jobs?id=eq.${J2}`, 'PATCH', { status: 'open' })

  // ── 6. 움직임 줄이기 ──
  const rm = await pg(A, { reducedMotion: 'reduce' })
  await open(rm)
  await rm.locator('#job-form [name="meeting_point"]').first().fill('후문')
  await rm.waitForTimeout(150)
  ok('움직임 줄이기: 한 줄·바뀐 줄 톡 없음', (await rm.locator('[data-change-pill]').evaluate((el) => getComputedStyle(el).animationName)) === 'none' && (await rm.locator('[data-change-row="meeting"]').evaluate((el) => getComputedStyle(el).animationName)) === 'none')
  await rm.locator('[data-change-pill]').click()
  await rm.waitForTimeout(300)
  ok('움직임 줄이기: 눌러도 반짝 없이 바로 그 칸으로', await rm.locator('#change-preview').evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight && !el.hasAttribute('data-filled') }))
  ok('움직임 줄이기: 360px 옆으로 안 밀림', await noSide(rm))

  // 정리 (이 묶음이 만든 것만)
  for (const t of ['messages', 'shift_changes', 'signed_docs', 'attendance', 'audit_log']) await rest(`${t}?job_id=eq.${J2}`, 'DELETE').catch(() => {})
  await rest(`applications?job_id=eq.${J2}`, 'DELETE')
  await rest(`jobs?id=eq.${J2}`, 'DELETE')
  await rest(`users?id=eq.${U1}`, 'DELETE')
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
