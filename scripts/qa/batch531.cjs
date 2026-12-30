// 묶음 531 (✏️ 정기 개선 2026-12-10 18:35 KST)
// ① 일정 변경 알림 — 바뀐 것이 5개 이상이면 다섯째부터 소리 없이 숨던 것 고침
//   · 맨 위 칸(공고 화면)·내 근무 칸: 넷까지 '라벨 ~~예전~~ → 새' 줄 + 아래 '+ 복장·준비물도 바뀌었어요' 한 줄
// ② 근무자 공고 화면 — 그 알림에서 바뀐 칸에 '바뀜' 표시 (어디가 바뀐 건지 아래 내용에서 바로 보이게)
//   · 확인 전: 왼쪽 노란 세로줄(0.25초 자람) + 이름 아래 '바뀜' 칩(톡 0.25초) + 값 아래 '예전 ~~…~~'
//   · 날짜·시간 → 일정 · 장소·집결 → 장소 칸(모이는 곳 노란 바탕) · 급여 → 급여 상자 맨 위 '급여 바뀜' · 복장 · 준비물
//   · 알림 뒤에 다시 고쳐져 지금 값이 알림과 다르면 그 칸은 표시 안 함 (틀린 '바뀜' 없음)
//   · '✓ 확인했어요' 뒤: 작은 'M/D 바뀜'만 (줄·예전 값·움직임 없음)
//   · 확정·지원한 본인만 · 지원 안 한 사람·관리자·다른 공고에는 없음 · 움직임 줄이기면 줄·칩 바로 · 360px 옆으로 안 밀림
// node scripts/qa/batch531.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', AP = '33333333-0000-4000-8000-000000000011'
const J = 'cccccccc-0000-4000-8000-000000000003', J2 = 'cccccccc-0000-4000-8000-000000005310'
const WAPP = '11111111-0000-4000-8000-000000005310'
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const WD = ['일', '월', '화', '수', '목', '금', '토']
const label = (d) => { const [, m, dd] = d.split('-').map(Number); return `${m}/${dd}(${WD[new Date(`${d}T12:00:00Z`).getUTCDay()]})` }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  // 준비: 우리 회사 내일 공고 J2 (J 복사) · 근무자 W 확정 · 김지원(AP)은 지원 안 함
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...seed } = base
  const jb = { ...seed, id: J2, title: '바뀜 표시 공고', start_date: kday(1), end_date: kday(1), start_time: '09:00:00', end_time: '18:00:00', location_name: '광장', meeting_point: '정문 A게이트 앞', dress_code: '검은 바지', supplies: '신분증', status: 'open', pay_type: 'hourly', hourly_wage: 10320, required_docs: [], created_at: new Date().toISOString() }
  await rest('jobs', 'POST', jb)
  const [wApp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  await rest('applications', 'POST', { ...wApp, id: WAPP, job_id: J2, status: 'approved', position: null, available_dates: null, job: jb })
  const oldPlace = [jb.location_name, jb.address].filter(Boolean).join(' ')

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
  const w = await pg(W)
  const marked = w.locator('[data-changed-row]')
  const rowOf = (p, k) => p.locator('dl > div', { has: p.locator(`dt:text-matches("^${k}")`) }).first()

  // ── 0. 바뀌기 전: 표시 없음 ──
  await w.goto(`${D}/jobs/${J2}`, { waitUntil: 'networkidle' })
  ok('바뀌기 전: 맨 위 칸·바뀜 표시 없음', (await w.locator('[data-job-change]').count()) === 0 && (await marked.count()) === 0)

  // ── 1. 관리자가 공고 6곳을 고침 (날짜·장소·집결·급여·복장·준비물 · 시간은 그대로) ──
  const ad = await pg(A)
  await ad.goto(`${D}/admin/jobs/${J2}/edit`)
  await ad.locator('#job-form').waitFor({ timeout: 15000 }).catch(() => {})
  await ad.waitForTimeout(150)
  await ad.evaluate(() => document.querySelectorAll('#job-form details').forEach((d) => (d.open = true)))
  await ad.waitForTimeout(350)
  const field = (n) => ad.locator(`#job-form [name="${n}"]`).first()
  await field('start_date').fill(kday(2))
  await field('end_date').fill(kday(2)).catch(() => {})
  await field('location_name').fill('체육관')
  await field('meeting_point').fill('후문 B게이트')
  // ✏️ 사용자 요청 2026-12-30 (2027년 최저임금 서버 확인): 바꾸는 날(kday(2))이 2027년이 될 수 있어 10,700원 이상으로 (예전: fill('10500'))
  await field('hourly_wage').fill('10800')
  await field('dress_code').fill('흰 셔츠')
  await field('supplies').fill('신분증, 보조배터리')
  await ad.waitForTimeout(200)
  await ad.locator('#job-form button[type="submit"]').click()
  await ad.waitForURL(new RegExp(`/admin/jobs/${J2}\\?m=`), { timeout: 20000 }).catch(() => {})
  const flash = decodeURIComponent(new URL(ad.url()).searchParams.get('m') ?? '')
  ok("저장: '확정·지원자 1명에게 바뀐 내용을 알렸어요.'", flash.includes('확정·지원자 1명에게 바뀐 내용을 알렸어요.'), flash)
  const [note] = (await rest(`messages?job_id=eq.${J2}&thread_user_id=eq.${W}`)) ?? []
  ok('알림 글에 6줄 (날짜·장소·집결·급여·복장·준비물)', !!note && ['날짜', '장소', '집결', '급여', '복장', '준비물'].every((k) => new RegExp(`^${k}: `, 'm').test(note.body)) && !/^시간: /m.test(note.body), note?.body?.split('\n').slice(2, 8).join(' | '))

  // ── 2. 맨 위 칸: 넷까지 줄 + '+ 복장·준비물도 바뀌었어요' ──
  await w.goto(`${D}/jobs/${J2}`, { waitUntil: 'networkidle' })
  const box = w.locator('[data-job-change]')
  await box.waitFor({ timeout: 15000 }).catch(() => {})
  const rows = (await box.locator('[data-change-row]').allTextContents()).map(one)
  ok('맨 위 칸: 날짜·장소·집결·급여 네 줄', JSON.stringify(rows.map((r) => r.split(' ')[0])) === JSON.stringify(['날짜', '장소', '집결', '급여']), JSON.stringify(rows))
  const more = box.locator('[data-change-more]')
  ok("다섯째부터: '+ 복장·준비물도 바뀌었어요' (예전엔 표시 없이 빠짐)", one(await more.textContent().catch(() => '')) === '+ 복장·준비물도 바뀌었어요' && (await more.getAttribute('data-change-more').catch(() => '')) === '2', one(await more.textContent().catch(() => '')))
  // ✏️ 사용자 요청 2026-12-30: 위 10,800원에 맞춰 기대 글만 바꿈 (예전: '… → 시급 10,500원')
  ok("급여 줄은 '(실제 근로시간 × 시급)' 빼고 짧게: '급여 시급 10,320원 → 시급 10,800원' (잘리지 않음)", rows[3] === '급여 시급 10,320원 → 시급 10,800원' && (await box.locator('[data-change-row]').nth(3).evaluate((el) => el.scrollWidth <= el.clientWidth + 1).catch(() => false)), rows[3])
  ok('맨 위 칸 줄마다 한 줄 (360px)', await box.locator('a').first().evaluate((el) => [...el.children].every((c) => c.getBoundingClientRect().height < 24)).catch(() => false))

  // ── 3. 아래 칸 '바뀜' ──
  const keys = await marked.evaluateAll((els) => els.map((el) => (el.matches('[data-changed-wage]') ? '급여' : el.querySelector('dt')?.firstChild?.textContent?.trim()) + ':' + el.getAttribute('data-changed-row')))
  ok('바뀐 칸만: 급여 상자·일정·장소·복장·준비물 (모두 확인 전)', JSON.stringify(keys) === JSON.stringify(['급여:new', '일정:new', '장소:new', '복장:new', '준비물:new']), JSON.stringify(keys))
  ok('안 바뀐 칸(인원·업무·담당자)엔 없음', (await w.locator('dl > div:not([data-changed-row]) [data-changed-tag]').count()) === 0)
  const oldOf = async (k) => one(await rowOf(w, k).locator('[data-changed-old]').textContent().catch(() => ''))
  ok(`일정: '예전 날짜 ${label(kday(1))}' (줄 긋기)`, (await oldOf('일정')) === `예전 날짜 ${label(kday(1))}` && (await rowOf(w, '일정').locator('[data-changed-old] s').count()) === 1, await oldOf('일정'))
  ok("장소: '예전 (예전 장소) · 모이는 곳 정문 A게이트 앞'", (await oldOf('장소')) === `예전 ${oldPlace} · 모이는 곳 정문 A게이트 앞`, await oldOf('장소'))
  ok("복장 '예전 검은 바지' · 준비물 '예전 신분증'", (await oldOf('복장')) === '예전 검은 바지' && (await oldOf('준비물')) === '예전 신분증')
  const wage = w.locator('[data-changed-wage]')
  ok("급여 상자 맨 위: '급여 바뀜 · 예전 시급 10,320원' (한 줄)", one(await wage.innerText().catch(() => '')) === '급여 바뀜 예전 시급 10,320원' && (await wage.evaluate((el) => el.getBoundingClientRect().height < 24).catch(() => false)) && (await wage.evaluate((el) => el === el.parentElement.firstElementChild).catch(() => false)), one(await wage.textContent().catch(() => '')))
  ok("이름 아래 '바뀜' 칩 · 칸 안에 한 줄", (await rowOf(w, '준비물').locator('dt [data-changed-tag="new"]').evaluate((el) => { const r = el.getBoundingClientRect(), d = el.parentElement.getBoundingClientRect(); return el.textContent === '바뀜' && r.right <= d.right + 1 && r.height < 22 }).catch(() => false)))
  ok('모이는 곳: 노란 바탕·테두리', await w.locator('[data-meeting-point]').evaluate((el) => el.classList.contains('bg-amber-50') && el.classList.contains('ring-amber-200')).catch(() => false))
  const bar = rowOf(w, '일정').locator(':scope > span[aria-hidden]')
  const anim = (l) => l.evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName} ${s.animationDuration}` }).catch(() => '')
  ok('왼쪽 노란 줄: 0.25초 자람 · 카드 안쪽', (await anim(bar)) === 'grow-up 0.25s' && (await bar.evaluate((el) => el.getBoundingClientRect().left >= el.closest('.card').getBoundingClientRect().left).catch(() => false)), await anim(bar))
  ok("'바뀜' 칩: 톡 0.25초", (await anim(rowOf(w, '복장').locator('[data-changed-tag]'))) === 'pop 0.25s', await anim(rowOf(w, '복장').locator('[data-changed-tag]')))
  ok('360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) {
    await w.evaluate(() => scrollTo(0, 0))
    await w.waitForTimeout(500)
    await w.screenshot({ path: `${SHOTS}/531-change-top.png`, clip: { x: 0, y: 0, width: 360, height: 740 } }).catch(() => {})
    await w.locator('[data-wage-box]').evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 70))
    await w.waitForTimeout(500)
    await w.screenshot({ path: `${SHOTS}/531-changed-rows.png`, clip: { x: 0, y: 0, width: 360, height: 740 } }).catch(() => {})
  }

  // ── 4. 움직임 줄이기: 줄·칩 바로 ──
  const rm = await pg(W, { reducedMotion: 'reduce' })
  await rm.goto(`${D}/jobs/${J2}`, { waitUntil: 'networkidle' })
  ok('움직임 줄이기: 줄·칩 움직임 없음', (await anim(rowOf(rm, '일정').locator(':scope > span[aria-hidden]'))).startsWith('none') && (await anim(rowOf(rm, '복장').locator('[data-changed-tag]'))).startsWith('none'))
  await rm.context().close()

  // ── 5. 알림 뒤에 복장을 또 고쳤으면(알림 없이) 그 칸은 표시 안 함 ──
  await rest(`jobs?id=eq.${J2}`, 'PATCH', { dress_code: '남색 조끼' })
  await w.reload({ waitUntil: 'networkidle' })
  const keys2 = await marked.evaluateAll((els) => els.map((el) => (el.matches('[data-changed-wage]') ? '급여' : el.querySelector('dt')?.firstChild?.textContent?.trim())))
  ok('지금 값이 알림과 다른 복장 칸은 표시 없음 · 나머지 그대로', JSON.stringify(keys2) === JSON.stringify(['급여', '일정', '장소', '준비물']), JSON.stringify(keys2))

  // ── 6. 내 근무 화면 칸에도 '+ …도 바뀌었어요' ──
  await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
  const meNote = w.locator('[data-change-note]')
  if (await meNote.count()) ok("내 근무 칸: '+ 복장·준비물도 바뀌었어요'", one(await meNote.first().locator('[data-change-more]').textContent().catch(() => '')) === '+ 복장·준비물도 바뀌었어요')
  else console.log('INFO  내 근무 화면에 이 공고 칸이 없음 (다음 근무가 다른 공고)')
  ok('내 근무 360px 옆으로 안 밀림', await noSide(w))

  // ── 7. '✓ 확인했어요' 뒤: 작은 'M/D 바뀜'만 ──
  await w.goto(`${D}/jobs/${J2}`, { waitUntil: 'networkidle' })
  await box.getByRole('button', { name: '✓ 확인했어요' }).click()
  await box.locator('[data-notice-acked]').waitFor({ timeout: 15000 }).catch(() => {})
  await w.waitForTimeout(300)
  const md = kday(0).slice(5).split('-').map(Number).join('/')
  const tags = (await w.locator('[data-changed-tag]').allTextContents()).map(one)
  ok(`확인 뒤: 모두 '${md} 바뀜' (급여는 '${md} 급여 바뀜')`, JSON.stringify(tags) === JSON.stringify([`${md} 급여 바뀜`, `${md} 바뀜`, `${md} 바뀜`, `${md} 바뀜`]) && (await w.locator('[data-changed-row="new"]').count()) === 0, JSON.stringify(tags))
  ok('확인 뒤: 노란 줄·예전 값·노란 모이는 곳 없음', (await w.locator('[data-changed-old]').count()) === 0 && (await w.locator('[data-changed-row] > span[aria-hidden]').count()) === 0 && (await w.locator('[data-meeting-point]').evaluate((el) => el.classList.contains('bg-bg')).catch(() => false)))
  ok('확인 뒤 360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) {
    await w.locator('[data-wage-box]').evaluate((el) => scrollTo(0, el.getBoundingClientRect().top + scrollY - 70))
    await w.waitForTimeout(400)
    await w.screenshot({ path: `${SHOTS}/531-changed-read.png`, clip: { x: 0, y: 0, width: 360, height: 600 } }).catch(() => {})
  }

  // ── 8. 다른 사람·다른 공고에는 없음 ──
  const other = await pg(AP)
  await other.goto(`${D}/jobs/${J2}`, { waitUntil: 'networkidle' })
  ok('지원 안 한 근무자: 맨 위 칸·바뀜 표시 없음', (await other.locator('[data-job-change]').count()) === 0 && (await other.locator('[data-changed-row]').count()) === 0)
  await ad.goto(`${D}/jobs/${J2}`, { waitUntil: 'networkidle' })
  ok('관리자가 공고 화면을 봐도 없음', (await ad.locator('[data-changed-row]').count()) === 0)
  await w.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
  ok('내 다른 공고(변경 알림 없음)엔 없음', (await w.locator('[data-changed-row]').count()) === 0)

  // ── 9. 끝난 공고엔 없음 ──
  await rest(`jobs?id=eq.${J2}`, 'PATCH', { start_date: kday(-2), end_date: kday(-1) })
  await w.goto(`${D}/jobs/${J2}`, { waitUntil: 'networkidle' })
  ok('끝난 공고: 바뀜 표시 없음', (await w.locator('[data-changed-row]').count()) === 0 && (await w.locator('[data-job-change]').count()) === 0)

  // 정리 (이 묶음이 만든 것만)
  for (const t of ['messages', 'shift_changes', 'signed_docs', 'attendance', 'audit_log']) await rest(`${t}?job_id=eq.${J2}`, 'DELETE').catch(() => {})
  await rest(`applications?job_id=eq.${J2}`, 'DELETE')
  await rest(`jobs?id=eq.${J2}`, 'DELETE')
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
