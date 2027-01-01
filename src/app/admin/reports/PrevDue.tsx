// ✏️ 정기 개선 2027-01-02 04:35 — 새 파일: 정산 화면 '12월분 신고' (월초에 지난달 신고 기한을 놓치지 않게)
//   정산 화면은 늘 이번 달로 열림 → 1/2에 열면 '1월'만 보여서, 1/10 원천세·1/15 근로내용확인신고·1/31 일용근로소득 지급명세 (모두 12월분) 기한이 안 보였음
//   - 이번 달을 볼 때만 · 지난달에 이 회사가 지급한 돈이 있을 때만 (monthlyRows(지난달, 이 회사 company_id) — 신고 파일과 같은 기준)
//   - 줄: 원천세 신고·납부 (지급액이 있으면) · 근로내용확인신고·일용근로소득 지급명세 (일용근로가 있으면) — 기한이 지난 줄은 뺌
//   - 지난달 파일을 이미 받았으면 그 줄은 '✓ 받음' (이 회사 company_id의 내려받기 기록 중 그 달 것만 · 원천세는 파일이 없어 늘 D-n)
//   - 기한 날짜·세금 규칙은 아래 '신고자료 내려받기'와 같음 (10일 · 15일 · 말일) · 계산·서버·DB는 그대로 · 읽기만
//   - 누르면 지난달 정산 화면의 '신고자료 내려받기' 칸으로 (?land=downloads → LandOn: 그 칸 가운데로 + 둘레 한 번 반짝)
//   - 못 읽으면 칸 없음 · 카드 0.25초 올라옴 · '✓ 받음' 0.25초 톡 · 누를 때 살짝 눌림 0.15초 · 움직임 줄이기면 없음
import Link from 'next/link'
import { db } from '@/lib/db'
import { monthlyRows } from '@/lib/reports'
import { DdayChip } from '@/components/ReportDownloads'

export default async function PrevDue({ companyId, prev, today }: { companyId: string; prev: string; today: string }) {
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
  const y = Number(today.slice(0, 4))
  const m = Number(today.slice(5, 7))
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const dday = (d: number) => Math.round((Date.UTC(y, m - 1, d) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
  const has = (a: string) => got.some((l) => l.action === a)
  const items = [
    { key: 'tax', label: '원천세 신고·납부', day: 10, done: false, on: true },
    { key: 'employment', label: '근로내용확인신고', day: 15, done: has('export.employment'), on: daily > 0 },
    { key: 'daily', label: '일용근로소득 지급명세', day: last, done: has('export.daily_income'), on: daily > 0 },
  ].filter((i) => i.on && dday(i.day) >= 0)
  // 남은 줄이 모두 '받음'이면 칸 없음 (원천세 기한이 지나고 두 파일을 다 받은 뒤)
  if (!items.some((i) => !i.done)) return null
  const pm = Number(prev.slice(5, 7))
  return (
    <Link
      href={`/admin/reports?month=${prev}&land=downloads`}
      className="card block animate-[rise_0.25s_var(--ease-spring)_both] space-y-2 transition-transform duration-150 active:scale-[0.99] motion-reduce:animate-none motion-reduce:transition-none"
      data-prev-due={prev}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">{pm}월분 신고</h2>
        <span className="shrink-0 text-xs font-semibold text-brand-600">{pm}월 자료 보기 ›</span>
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
                <DdayChip n={dday(i.day)} prev />
              )}
            </span>
          </li>
        ))}
      </ul>
    </Link>
  )
}
