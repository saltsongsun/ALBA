// ✏️ 정기 개선 2027-01-02 04:35 — 새 파일: 정산 화면 '12월분 신고' (월초에 지난달 신고 기한을 놓치지 않게)
//   정산 화면은 늘 이번 달로 열림 → 1/2에 열면 '1월'만 보여서, 1/10 원천세·1/15 근로내용확인신고·1/31 일용근로소득 지급명세 (모두 12월분) 기한이 안 보였음
//   - 이번 달을 볼 때만 · 지난달에 이 회사가 지급한 돈이 있을 때만 (monthlyRows(지난달, 이 회사 company_id) — 신고 파일과 같은 기준)
//   - 줄: 원천세 신고·납부 (지급액이 있으면) · 근로내용확인신고·일용근로소득 지급명세 (일용근로가 있으면) — 기한이 지난 줄은 뺌
//   - 지난달 파일을 이미 받았으면 그 줄은 '✓ 받음' (이 회사 company_id의 내려받기 기록 중 그 달 것만 · 원천세는 파일이 없어 늘 D-n)
//   - 기한 날짜·세금 규칙은 아래 '신고자료 내려받기'와 같음 (10일 · 15일 · 말일) · 계산·서버·DB는 그대로 · 읽기만
//   - 누르면 지난달 정산 화면의 '신고자료 내려받기' 칸으로 (?land=downloads → LandOn: 그 칸 가운데로 + 둘레 한 번 반짝)
//   - 못 읽으면 칸 없음 · 카드 0.25초 올라옴 · '✓ 받음' 0.25초 톡 · 누를 때 살짝 눌림 0.15초 · 움직임 줄이기면 없음
// ✏️ 정기 개선 2027-01-02 05:35 — 더함 (위 설명·아래 본래 카드는 그대로):
//   ① '내 다른 회사 · 12월분 신고' 칸: 내가 대표·관리자로 있는 다른 회사도 같은 기준으로 남은 신고가 있으면 회사별 한 줄
//      (지금 보는 회사 · 최고 관리자 권한으로만 보이는 회사는 뺌 — '내 다른 회사 · 지급 전'과 같은 기준 · 회사마다 그 회사 company_id로만 읽음)
//      회사 이름 · 남은 신고 n건 · 가장 가까운 기한만 (금액·사람·파일 내용은 안 보여 줌) · 누르면 그 회사로 바꾸고 그 회사 지난달 '신고자료 내려받기' 칸으로
//      (switchCompany가 내 회사인지 다시 확인 · 갈 곳은 정해 둔 주소 모양만) · 이 회사 칸이 없어도(지난달 지급 없음) 다른 회사 칸은 뜸 · 못 읽은 회사는 조용히 뺌
//   ② 기한 막대: 이 회사 칸 제목 아래 얇은 줄 — 이번 달 1일~말일 중 오늘까지 채움 · 기한 날짜마다 점 (받음 초록 · 3일 안 빨강 · 7일 안 주황 · 그 밖 파랑)
//      채움 0.25초 자라남 · 점 0.25초 톡 (차례로) · 움직임 줄이기면 없음 · 글로 된 줄이 같은 내용이라 읽기 도구에는 숨김
//   계산·세금 규칙·서버·DB는 그대로 · 읽기만
//   예전: 본문 안에서 rows·got을 읽고 items를 바로 만들었음 → 같은 내용을 dueItems()로 옮겨 다른 회사에도 같은 기준을 씀 (기준·글자 그대로)
import Link from 'next/link'
import { switchCompany } from '@/app/actions/company'
import CompanyMark, { companyParts } from '@/components/CompanyMark'
import Icon from '@/components/Icon'
import { SubmitButton } from '@/components/ui'
import { db } from '@/lib/db'
import { monthlyRows } from '@/lib/reports'
import type { AdminUser } from '@/lib/session'
import { DdayChip } from '@/components/ReportDownloads'

type Due = { key: string; label: string; day: number; done: boolean; dday: number }

/** ✏️ 정기 개선 2027-01-02 05:35: 그 회사(company_id)의 지난달분 남은 신고 줄 — 지난달 지급액이 없거나 못 읽으면 null (예전 본문의 기준 그대로) */
async function dueItems(companyId: string, prev: string, today: string): Promise<Due[] | null> {
  const [rows, got] = await Promise.all([
    monthlyRows(prev, companyId).catch(() => null),
    db()
      .from('audit_logs')
      .select('action, detail')
      .eq('company_id', companyId)
      .in('action', ['export.daily_income', 'export.employment'])
      .ilike('detail', `${prev} %`)
      .limit(50)
      .then(
        (r) => (r.error ? [] : ((r.data ?? []) as { action: string; detail: string | null }[]).filter((l) => (l.detail ?? '').startsWith(`${prev} `))),
        () => [] as { action: string; detail: string | null }[],
      ),
  ])
  if (!rows) return null
  const gross = rows.reduce((t, r) => t + r.gross, 0)
  if (gross <= 0) return null
  const daily = rows.filter((r) => r.byTax.daily.gross > 0).length
  const { y, m, last } = ymOf(today)
  const dday = (d: number) => Math.round((Date.UTC(y, m - 1, d) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
  const has = (a: string) => got.some((l) => l.action === a)
  return [
    { key: 'tax', label: '원천세 신고·납부', day: 10, done: false, on: true },
    { key: 'employment', label: '근로내용확인신고', day: 15, done: has('export.employment'), on: daily > 0 },
    { key: 'daily', label: '일용근로소득 지급명세', day: last, done: has('export.daily_income'), on: daily > 0 },
  ]
    .filter((i) => i.on && dday(i.day) >= 0)
    .map(({ key, label, day, done }) => ({ key, label, day, done, dday: dday(day) }))
}

const ymOf = (today: string) => {
  const y = Number(today.slice(0, 4))
  const m = Number(today.slice(5, 7))
  return { y, m, last: new Date(Date.UTC(y, m, 0)).getUTCDate() }
}
// ✏️ 정기 개선 2027-01-02 05:35: 기한 점 색 (DdayChip과 같은 문턱 · 받음은 초록)
const dotTone = (i: Due) => (i.done ? 'bg-emerald-500' : i.dday <= 3 ? 'bg-rose-500' : i.dday <= 7 ? 'bg-amber-500' : 'bg-brand-500')
const SIB_SHOW = 3

// ✏️ 정기 개선 2027-01-02 05:35: admin(선택) 추가 — 주면 '내 다른 회사' 칸도 (예전: { companyId, prev, today }만 · 이 회사 칸은 그대로)
export default async function PrevDue({ companyId, prev, today, admin }: { companyId: string; prev: string; today: string; admin?: AdminUser }) {
  const sibs = (admin?.companies ?? []).filter((c) => c.id !== companyId && c.role !== 'super').slice(0, 6)
  const [items, sibDue] = await Promise.all([
    dueItems(companyId, prev, today).catch(() => null),
    Promise.all(
      sibs.map(async (c) => {
        const list = await dueItems(c.id, prev, today).catch(() => null)
        const left = (list ?? []).filter((i) => !i.done)
        if (!left.length) return null
        const near = left.reduce((a, b) => (b.dday < a.dday ? b : a))
        return { id: c.id, name: c.name, left: left.length, near }
      }),
    ),
  ])
  const { m, last } = ymOf(today)
  const pm = Number(prev.slice(5, 7))
  const sibRows = sibDue
    .filter((r): r is NonNullable<typeof r> => !!r)
    .sort((a, b) => a.near.dday - b.near.dday || b.left - a.left || a.name.localeCompare(b.name, 'ko'))
  // 남은 줄이 모두 '받음'이면 칸 없음 (원천세 기한이 지나고 두 파일을 다 받은 뒤)
  // ✏️ 예전: if (!items.some((i) => !i.done)) return null — 이 회사 칸만 숨기고 다른 회사 칸은 따로 (둘 다 없으면 아무것도 없음)
  const own = !!items && items.some((i) => !i.done)
  if (!own && !sibRows.length) return null
  // 기한 막대 자리: 1일 = 0% · 말일 = 100% (점은 양 끝에서 반쯤 삐져나오지 않게 clamp)
  const pct = (d: number) => ((d - 1) / Math.max(1, last - 1)) * 100
  const todayDay = Number(today.slice(8, 10))
  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
  return (
    <>
    {own && items && (
    <Link
      href={`/admin/reports?month=${prev}&land=downloads`}
      className="card block animate-[rise_0.25s_var(--ease-spring)_both] space-y-2 transition-transform duration-150 active:scale-[0.99] motion-reduce:animate-none motion-reduce:transition-none"
      data-prev-due={prev}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">{pm}월분 신고</h2>
        <span className="shrink-0 text-xs font-semibold text-brand-600">{pm}월 자료 보기 ›</span>
      </div>
      {/* ✏️ 정기 개선 2027-01-02 05:35 — 새로 추가: 기한 막대 (오늘까지 채움 · 기한마다 점 · 아래 줄과 같은 내용이라 읽기 도구에는 숨김) */}
      <div aria-hidden className="relative mx-1 h-1.5 rounded-full bg-bg" data-prev-due-track>
        <span
          className="absolute inset-y-0 left-0 origin-left animate-[grow_0.25s_var(--ease-spring)_both] rounded-full bg-brand-200 motion-reduce:animate-none"
          style={{ width: `${pct(todayDay)}%` }}
          data-prev-due-fill
        />
        {items.map((i, n) => (
          <span
            key={i.key}
            className={`absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white ${dotTone(i)}`}
            style={{ left: `clamp(5px, ${pct(i.day)}%, calc(100% - 5px))` }}
            data-prev-due-dot={i.key}
          >
            <span className="block size-full animate-[pop_0.25s_var(--ease-spring)_both] rounded-full motion-reduce:animate-none" style={{ animationDelay: `${120 + n * 60}ms` }} />
          </span>
        ))}
      </div>
      <ul className="space-y-1.5 text-sm">
        {items.map((i) => (
          <li key={i.key} className="flex min-w-0 items-center gap-2" data-prev-due-item={i.key}>
            <span className={`min-w-0 flex-1 truncate ${i.done ? 'text-mute' : 'font-semibold text-ink'}`}>{i.label}</span>
            <span className="shrink-0 text-xs text-mute tabular-nums">
              {m}/{i.day}까지
            </span>
            {/* 오른쪽 칸 너비를 맞춰 날짜 글자가 줄마다 같은 자리에 (D-8 · 오늘까지 · ✓ 받음) */}
            <span className="w-14 shrink-0 text-right">
              {i.done ? (
                <span className="inline-block animate-[pop_0.25s_var(--ease-spring)_both] text-[11px] font-bold text-emerald-600 motion-reduce:animate-none" data-prev-due-done>
                  ✓ 받음
                </span>
              ) : (
                <DdayChip n={i.dday} prev />
              )}
            </span>
          </li>
        ))}
      </ul>
    </Link>
    )}
    {/* ✏️ 정기 개선 2027-01-02 05:35 — 새로 추가: 내 다른 회사 · 지난달분 남은 신고 (회사별 한 줄 · 누르면 그 회사 지난달 신고자료 칸으로 · 없으면 칸 없음) */}
    {sibRows.length > 0 && (
      <section className="card animate-[rise_0.25s_var(--ease-spring)_both] space-y-1 motion-reduce:animate-none" aria-labelledby="prev-due-other-h" data-prev-due-other={prev}>
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="prev-due-other-h" className="min-w-0 truncate font-bold">
            <Icon name="building" /> 내 다른 회사 · {pm}월분 신고
          </h2>
          <span className="shrink-0 text-xs text-sub">회사 {sibRows.length}곳</span>
        </div>
        <ul className="-mx-2 divide-y divide-line">
          {sibRows.slice(0, SIB_SHOW).map((r) => {
            const p = companyParts(r.name)
            return (
              <li key={r.id} data-prev-due-other-row={p.core.trim()}>
                <form action={switchCompany}>
                  <input type="hidden" name="company" value={r.id} />
                  <input type="hidden" name="back" value={`/admin/reports?month=${prev}&land=downloads`} />
                  <SubmitButton
                    className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors duration-150 active:bg-bg"
                    pendingText="그 회사 신고자료로 바꾸는 중…"
                    track="다른 회사 지난달 신고자료로 바꾸기"
                  >
                    <CompanyMark name={r.name} className="size-8 rounded-lg text-sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-bold" title={r.name}>
                        {p.pre && <span className={legal}>{p.pre}</span>}
                        {p.core}
                        {p.post && <span className={legal}>{p.post}</span>}
                      </span>
                      <span className="block truncate text-xs text-sub tabular-nums" title={r.near.label} data-prev-due-other-sub>
                        남은 신고 {r.left}건 · {m}/{r.near.day}까지
                      </span>
                    </span>
                    <DdayChip n={r.near.dday} prev />
                    <span aria-hidden className="shrink-0 text-mute">
                      ›
                    </span>
                  </SubmitButton>
                </form>
              </li>
            )
          })}
        </ul>
        {sibRows.length > SIB_SHOW && <p className="text-xs text-mute">외 {sibRows.length - SIB_SHOW}곳</p>}
      </section>
    )}
    </>
  )
}
