import type { Metadata } from 'next'
import Link from 'next/link'
import { db, must } from '@/lib/db'
import { won } from '@/lib/format'
import { monthlyRows } from '@/lib/reports'
import { requireAdmin } from '@/lib/session'
import { fmtDate, kstDate, kstDateTime, minutesText } from '@/lib/time' // ✏️ 2026-12-03 01:36 fmtDate
import Empty from '@/components/Empty'
import Icon from '@/components/Icon'
import Flash from '@/components/Flash'
// ✏️ 정기 개선 2026-11-29 22:36: 신고 기한 남은 날 칩(DdayChip)도 함께
import ReportDownloads, { DdayChip } from '@/components/ReportDownloads'
import { isLedgerCompany } from '@/lib/ledger'
import { SwipeHint } from '@/components/SwipeHint'
import RosterLock, { RosterOpenBar } from '@/components/RosterLock'
import { ROSTER_MINUTES, rosterUnlockedFor } from '@/lib/rosterLock'
import SettleNow from './SettleNow' // ✏️ 사용자 요청 2026-12-02
import { SwipePeriod } from '@/components/SwipePeriod' // ✏️ 정기 개선 2026-12-06 08:35: 달 칸 옆으로 밀기
import { Suspense } from 'react' // ✏️ 정기 개선 2026-12-19 11:35: 다른 회사 칸은 따로 늦게 와도 화면이 먼저 뜨게
import OtherCoUnpaid from './OtherCoUnpaid' // ✏️ 정기 개선 2026-12-19 11:35: '내 다른 회사 · 지급 전'
import PrevDue from './PrevDue' // ✏️ 정기 개선 2027-01-02 04:35: 이번 달을 볼 때 '12월분 신고' 남은 기한 (새 파일)
import LandOn from '@/components/LandOn' // ✏️ 정기 개선 2027-01-02 04:35: 그 카드를 누르고 오면 '신고자료 내려받기' 칸으로

export const metadata: Metadata = { title: '정산 · 신고자료' }

const ACTIONS: Record<string, string> = {
  'rrn.view': '주민번호 열람',
  'pin.reset': '비밀번호 초기화',
  'user.edit': '근무자 정보 수정',
  'attendance.edit': '출퇴근 보정',
  'attendance.add': '출퇴근 수기 등록',
  'attendance.delete': '출퇴근 삭제',
  'pay.mark_paid': '지급 처리',
  'pay.unmark_paid': '지급 취소',
  'doc.void': '서류 무효',
  'doc.rerequest': '재서명 요청',
  'job.delete': '공고 삭제',
  'export.settlement': '정산표 내려받기',
  'export.workers': '근로자 명부 내려받기',
  'export.daily_income': '일용근로소득 자료 내려받기',
  'export.business_income': '사업소득 자료 내려받기',
  'export.other_income': '기타소득 자료 내려받기',
  'export.employment': '근로내용확인신고 자료 내려받기',
  // 대금 시트(거래장부)로 근무자의 주민번호·계좌를 보낸 것 (개인정보 제공) — 나머지 장부 연동 기록은 연동 화면에
  'ledger.worker': '거래장부에 근무자 등록',
}

/** 대금 시트 연동의 일상 기록(맞춤·장부 줄·입금확인·프로젝트) — 개인정보 처리 기록이 아니라 연동 화면(/admin/ledger)에서 봄 */
const LEDGER_ROUTINE = ['ledger.sync', 'ledger.export', 'ledger.paid', 'ledger.project']
/** 기록 글의 기계용 조각(job=… · user=… · run=…)은 빼고 보여 줌 */
const cleanDetail = (d: string) => d.replace(/ · [a-z]+=\S+/g, '').trim()

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + delta, 1))
  return d.toISOString().slice(0, 7)
}

export default async function ReportsPage(props: PageProps<'/admin/reports'>) {
  const admin = await requireAdmin()
  const sp = await props.searchParams
  const thisMonth = kstDate().slice(0, 7)
  const month = typeof sp.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(sp.month) ? sp.month : thisMonth
  // 신고 파일에는 주민등록번호 전체 → 명단 잠금을 푼 10분 안에만 받음. 잠긴 채 파일을 누르면 여기 잠금 화면으로 (풀면 이 달 신고자료로 · 보안 점검 2026-11-25)
  const filesLeft = await rosterUnlockedFor(admin.id)
  const filesOpen = filesLeft > 0
  if (sp.unlock && !filesOpen)
    return <RosterLock next={`/admin/reports?month=${month}`} minutes={ROSTER_MINUTES} /* ✏️ 정기 개선 2026-12-31 04:35: others — 내가 관리자인 다른 회사도 같이 열린다는 줄 (예전: others 없음) */ others={admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').map((c) => c.name)} title="신고 파일 잠금" desc="파일에 주민등록번호가 있어 한 번 더 확인해요." button="잠금 풀기" />
  const [rows, logs, ledgerOn] = await Promise.all([
    monthlyRows(month, admin.companyId),
    db()
      .from('audit_logs')
      .select('id, action, detail, ip, created_at, actor:users!audit_logs_actor_id_fkey(name), target:users!audit_logs_target_user_id_fkey(name)').eq('company_id', admin.companyId)
      .not('action', 'in', `(${LEDGER_ROUTINE.map((a) => `"${a}"`).join(',')})`)
      .order('created_at', { ascending: false })
      .limit(40)
      .then(
        (r) =>
          (must(r) as unknown as {
            id: number
            action: string
            detail: string | null
            ip: string | null
            created_at: string
            actor: { name: string } | null
            target: { name: string } | null
          }[]
          ).filter((l) => !LEDGER_ROUTINE.includes(l.action)),
      ),
    isLedgerCompany(admin.companyId).catch(() => false),
  ])
  // 이 달 기록이 없으면: 기록이 있는 가장 최근 달 (월초에 열면 늘 비어 있어 지난달로 넘겨야 했음)
  const latestMonth =
    rows.length === 0
      ? await db()
          .from('attendance')
          .select('work_date').eq('company_id', admin.companyId)
          .order('work_date', { ascending: false })
          .limit(1)
          .then(
            (r) => (r.error ? undefined : ((r.data ?? []) as { work_date: string }[]).map((a) => a.work_date).sort().pop()?.slice(0, 7) ?? null),
            () => undefined,
          )
      : undefined
  const total = rows.reduce(
    (t, r) => ({
      gross: t.gross + r.gross,
      incomeTax: t.incomeTax + r.incomeTax,
      localTax: t.localTax + r.localTax,
      insurance: t.insurance + r.insurance,
      net: t.net + r.net,
    }),
    { gross: 0, incomeTax: 0, localTax: 0, insurance: 0, net: 0 },
  )
  const eightPlus = rows.filter((r) => r.dates.length >= 8)
  // ✏️ 정기 개선 2026-11-29 22:36: 0인 칸 흐리게
  const z = (n: number) => (n === 0 ? 'text-mute' : '')
  // 신고 파일마다 들어가는 사람 수 (내려받기 파일과 같은 기준: 그 소득 지급액이 있는 사람 · 근로내용확인신고는 일용근로와 같음)
  const inFile = (k: 'daily' | 'business' | 'other') => rows.filter((r) => r.byTax[k].gross > 0).length
  const [y, m] = month.split('-').map(Number)
  const dueY = m === 12 ? y + 1 : y
  const dueM = m === 12 ? 1 : m + 1
  // 신고 기한은 다음 달 (올해가 아니면 연도까지)
  const due = dueY === Number(thisMonth.slice(0, 4)) ? `${dueM}월` : `${dueY}년 ${dueM}월`
  // ✏️ 정기 개선 2026-11-29 22:36: 기한까지 남은 날 (원천세 10일 · 근로내용확인신고 15일 · 일용근로소득 지급명세 말일 — 위 글과 같은 날짜)
  const ddayTo = (day: number | 'end') => {
    const d = day === 'end' ? new Date(Date.UTC(dueY, dueM, 0)).getUTCDate() : day
    return Math.round((Date.UTC(dueY, dueM - 1, d) - Date.parse(`${kstDate()}T00:00:00Z`)) / 86_400_000)
  }
  // ✏️ 정기 개선 2026-12-08 17:35: 내려받기 줄 아래 기한 글자는 '다가오는 다음 해 1월'이면 연도를 빼고 '1월'만 (12월을 볼 때 360px 폰에서 '…고용·산재 토…'로 잘리던 것)
  //   지난 기한·다른 해는 예전 그대로 연도까지 · 아래 '원천세 신고·납부' 줄은 그대로 연도까지 (예전: 줄 아래도 '2027년 1월 15일까지 · …')
  const dueRow = dueY === Number(thisMonth.slice(0, 4)) + 1 && ddayTo('end') >= 0 ? `${dueM}월` : due
  // 아직 안 끝난 근무: 오늘 근무 중 · 퇴근 기록 없음 (금액·신고자료에 아직 안 들어감)
  const today = kstDate()
  const open = rows.flatMap((r) => r.open.map((o) => ({ ...o, user: r.user })))
  const live = open.filter((o) => o.date === today)
  const missing = open.filter((o) => o.date !== today).sort((a, b) => a.date.localeCompare(b.date))
  const fix = missing[0]
  const fixHref = fix ? `/admin/jobs/${fix.jobId}?tab=att&date=${fix.date}&fix=${fix.user.id}#att-${fix.user.id}` : null
  const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
  const isThisMonth = month === thisMonth
  // 근무 기록이 한 번도 없는 회사 (새 회사): 0원·0명 칸과 빈 신고 파일 대신 어떻게 모이는지 한 줄 + 공고로 (못 읽었으면 그대로)
  const never = rows.length === 0 && latestMonth === null

  return (
    <div className="space-y-5">
      <Flash m={sp.m} />
      <h1 className="text-2xl font-extrabold">정산 · 신고자료</h1>
      {/* ✏️ 사용자 요청 2026-12-02: 맨 위 '지금 정산할 일' (끝난 행사 미지급 · 바로 지급 완료·이체 목록 · 대금 시트 연동) — 근무 기록이 있는 회사만 */}
      {!never && <SettleNow companyId={admin.companyId} today={today} ledgerOn={ledgerOn} filesOpen={filesOpen} />}
      {/* ✏️ 정기 개선 2026-12-19 11:35 — 새로 추가: 내가 대표·관리자로 있는 다른 회사에 끝난 행사 지급 전이 있으면 회사별 한 줄 (누르면 그 회사 정산으로 · 없으면 칸 없음)
          따로 읽어서 늦게 와도 이 화면은 먼저 뜸 (못 읽으면 칸 없음) · 회사가 하나뿐이면 아무것도 안 읽음 */}
      {admin.companies.length > 1 && (
        <Suspense fallback={null}>
          <OtherCoUnpaid admin={admin} today={today} />
        </Suspense>
      )}

      {never ? (
        <section className="card flex flex-col items-center gap-3 py-8 text-center" data-report-first>
          <span aria-hidden className="animate-float text-4xl">
            🧾
          </span>
          <div className="space-y-1">
            <p className="font-semibold text-sub">아직 끝난 근무가 없어요</p>
            <p className="text-sm text-balance text-mute">근무가 끝나면 지급액과 신고 파일이 여기에 모여요</p>
          </div>
          {/* ✏️ 정기 개선 2026-12-03 01:36: 공고가 없으면 '+ 첫 공고 올리기' (서류 빈 화면과 같게) · 있으면 다음에 끝나는 행사 한 줄 + 공고 보기 */}
          <FirstReportNext companyId={admin.companyId} today={today} />
        </section>
      ) : (
      <>
      {/* ✏️ 정기 개선 2027-01-02 04:35 — 새로 추가: 이번 달을 볼 때 지난달분 신고 기한이 남았으면 한 칸 (원천세 10일 · 근로내용확인신고 15일 · 일용근로소득 지급명세 말일)
          따로 읽어서 늦게 와도 이 화면은 먼저 뜸 · 지난달 지급액이 없거나 못 읽으면 칸 없음 (PrevDue.tsx 설명) */}
      {isThisMonth && (
        <Suspense fallback={null}>
          {/* ✏️ 정기 개선 2027-01-02 05:35: admin 넘김 — 내 다른 회사도 남은 신고가 있으면 아래에 회사별 한 줄 (예전: <PrevDue companyId={admin.companyId} prev={shiftMonth(thisMonth, -1)} today={today} />) */}
          <PrevDue companyId={admin.companyId} prev={shiftMonth(thisMonth, -1)} today={today} admin={admin} />
        </Suspense>
      )}
      {/* 달 고르기: 양쪽 화살표 칸 · 가운데 '2026년 11월' (주간 화면과 같은 모양 · 영어 달 이름 없음) */}
      {/* ✏️ 정기 개선 2026-12-06 08:35: 이 칸을 손가락으로 옆으로 밀어도 지난 달·다음 달로 (오른쪽 → 지난 달 · 왼쪽 → 다음 달 · ← → 키도) — 화살표·달 버튼은 예전 그대로 (예전: 감싸는 칸 없음) */}
      <SwipePeriod prev="[data-month-prev]" next="[data-month-next]" label="[data-month-label]">
      <nav className="flex items-center gap-1.5 rounded-2xl bg-white p-1.5 ring-1 ring-line" aria-label="달 고르기" data-month-nav>
        <Link href={`/admin/reports?month=${shiftMonth(month, -1)}`} className="grid size-10 shrink-0 place-items-center rounded-xl text-lg font-bold text-sub active:bg-bg" aria-label="지난 달" data-month-prev>
          ‹
        </Link>
        {/* 달을 바꾸면 가운데 달 이름이 톡 (0.25초 · 어느 달로 바뀌었는지 눈에 · 움직임 줄이기면 바로) — 정기 개선 2026-11-23 03:35 */}
        <Link
          key={month}
          href="/admin/reports"
          className="min-w-0 flex-1 animate-[pop_0.25s_var(--ease-spring)_both] text-center text-sm leading-tight font-bold whitespace-nowrap"
          data-month-label
        >
          <span className={`block text-[11px] font-semibold ${isThisMonth ? 'text-brand-600' : 'text-mute'}`}>{isThisMonth ? '이번 달' : '이번 달로'}</span>
          {y}년 {m}월
        </Link>
        <Link href={`/admin/reports?month=${shiftMonth(month, 1)}`} className="grid size-10 shrink-0 place-items-center rounded-xl text-lg font-bold text-sub active:bg-bg" aria-label="다음 달" data-month-next>
          ›
        </Link>
      </nav>
      </SwipePeriod>

      {/* 한눈에: 지급총액만 크게 · 세금·보험은 아래 작은 세 칸 */}
      {/* 달을 바꾸면 합계 카드가 살짝 올라오며 새 숫자로 (0.25초 · 같은 자리 숫자만 바뀌어 못 알아채지 않게) */}
      <section key={month} className="card animate-[rise_0.25s_var(--ease-spring)_both] space-y-3" data-report-summary>
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-mute">지급총액</p>
            {/* ✏️ 정기 개선 2026-11-29 22:36: 0원이면 흐리게 (값은 그대로) */}
            <p className={`truncate text-2xl font-extrabold tabular-nums ${total.gross === 0 ? 'text-mute' : ''}`} data-report-gross>
              {won(total.gross)}
            </p>
          </div>
          <p className="shrink-0 pb-1 text-sm text-sub">
            근무자 <b className="text-ink">{rows.length}명</b>
          </p>
        </div>
        {/* ✏️ 정기 개선 2026-12-19 11:35 — 새로 추가: 지급총액을 '실지급 · 공제' 두 칸 막대로 (이미 구한 합계 total.net만 보여 줌 · 계산 규칙은 그대로)
            이체할 돈(실지급)이 숫자로 바로 보이게 · 0원인 달은 없음 · 달을 바꾸면 막대가 0.25초 차오름 (공제 칸은 살짝 뒤에) · 움직임 줄이기면 바로 */}
        {total.gross > 0 &&
          (() => {
            const net = Math.max(0, Math.min(total.net, total.gross))
            const cut = total.gross - net
            // 공제가 아주 적어도 공제 칸이 보이게 실지급 칸은 98%까지
            const pct = Math.max(1, Math.min(98, Math.round((net / total.gross) * 100)))
            return (
              <div className="space-y-1.5" data-report-split>
                <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-bg" aria-hidden>
                  <span
                    className="h-full shrink-0 origin-left animate-[grow_0.25s_ease-out_both] rounded-full bg-brand-500 motion-reduce:animate-none"
                    style={{ width: cut > 0 ? `calc(${pct}% - 2px)` : '100%' }}
                    data-split-net
                  />
                  {cut > 0 && <span className="h-full min-w-1 flex-1 origin-left animate-[grow_0.25s_ease-out_0.08s_both] rounded-full bg-amber-400 motion-reduce:animate-none" data-split-cut />}
                </div>
                <p className="flex items-center justify-between gap-2 text-xs text-sub">
                  <span className="flex min-w-0 items-center gap-1 whitespace-nowrap">
                    <i aria-hidden className="size-2 shrink-0 rounded-full bg-brand-500" />
                    실지급 <b className="truncate text-ink tabular-nums" data-report-net>{won(net)}</b>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 whitespace-nowrap">
                    <i aria-hidden className="size-2 shrink-0 rounded-full bg-amber-400" />
                    공제 <b className={`tabular-nums ${cut === 0 ? 'text-mute' : 'text-ink'}`} data-report-cut>{won(cut)}</b>
                  </span>
                </p>
              </div>
            )
          })()}
        <dl className="grid grid-cols-3 gap-2 border-t border-line pt-3 text-center">
          {(
            [
              ['소득세', total.incomeTax, undefined],
              ['지방소득세', total.localTax, undefined],
              ['고용보험', total.insurance, '근로자 부담분'],
            ] as const
          ).map(([k, v, t]) => (
            <div key={k} className="min-w-0" title={t}>
              <dt className="truncate text-[11px] font-semibold text-mute">{k}</dt>
              <dd className={`truncate text-sm font-bold tabular-nums ${v === 0 ? 'text-mute' : ''}`}>{won(v)}</dd>
            </div>
          ))}
        </dl>
      </section>

      {missing.length > 0 && (
        <div className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800" data-report-missing>
          <b className="block">퇴근 기록이 없는 근무 {missing.length}건</b>
          <span className="block truncate text-xs">
            {missing
              .slice(0, 3)
              .map((o) => `${o.user.name} ${md(o.date)}`)
              .join(' · ')}
            {missing.length > 3 && ` 외 ${missing.length - 3}건`}
          </span>
          <span className="mt-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span>금액·신고자료에서 빠져 있어요</span>
            {fixHref && (
              <Link href={fixHref} className="font-bold whitespace-nowrap underline-offset-2 hover:underline" data-report-fix>
                출퇴근에서 고치기 →
              </Link>
            )}
          </span>
        </div>
      )}
      {live.length > 0 && (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800" data-report-live>
          오늘 근무 중 {live.length}건은 퇴근하면 들어가요.
        </p>
      )}

      {/* ✏️ 정기 개선 2027-01-02 04:35: id="report-downloads" 더함 ('12월분 신고' 카드에서 오면 이 칸으로 · 예전: id 없음) */}
      <section id="report-downloads" className="card space-y-3" data-report-downloads>
        {sp.land === 'downloads' && <LandOn id="report-downloads" />}
        <h2 className="font-bold">신고자료 내려받기</h2>
        {/* 잠금을 푼 동안: 남은 시간 한 줄 + 줄어드는 막대 (다 되면 자물쇠로 · 정기 개선 2026-11-26 01:35) */}
        {filesOpen && <RosterOpenBar seconds={filesLeft} label="파일 열림" lockable={false} />}
        <ReportDownloads
          locked={!filesOpen}
          incomplete={open.length}
          files={[
            // ✏️ 정기 개선 2026-12-08 17:35: 아래 두 줄 note의 due → dueRow (위 dueRow 설명 · 예전: `${due} 말일까지`·`${due} 15일까지`)
            { key: 'daily', href: `/admin/export/daily-income?month=${month}`, label: '일용근로소득 지급명세', note: `${dueRow} 말일까지 · 홈택스`, count: inFile('daily'), dday: ddayTo('end') },
            { key: 'employment', href: `/admin/export/employment?month=${month}`, label: '근로내용확인신고 (고용·산재)', note: `${dueRow} 15일까지 · 고용·산재 토탈서비스`, count: inFile('daily'), dday: ddayTo(15) },
            { key: 'business', href: `/admin/export/business-income?month=${month}`, label: '사업소득 간이지급명세', count: inFile('business') },
            { key: 'other', href: `/admin/export/other-income?month=${month}`, label: '기타소득 지급명세', count: inFile('other') },
          ]}
        />
        <ul className="space-y-0.5 text-xs text-sub" data-report-notes>
          {/* ✏️ 정기 개선 2026-11-29 22:36: 이 달에 지급한 돈이 있고 기한 전이면 남은 날 (글은 그대로) */}
          <li className="flex flex-wrap items-center gap-1" data-report-tax-due>
            <span>원천세 신고·납부: {due} 10일까지 · 홈택스</span>
            {total.gross > 0 && ddayTo(10) >= 0 && <DdayChip n={ddayTo(10)} />}
          </li>
          <li className="flex items-start gap-1">
            <Icon name="shield" className="mt-px shrink-0 text-[13px] text-mute" />
            <span>파일에 주민등록번호가 있어요. 신고 후 바로 지워 주세요 (받은 기록은 아래에 남아요).</span>
          </li>
        </ul>
      </section>

      {eightPlus.length > 0 && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800" data-report-eight>
          <b className="block">이번 달 8일 이상: {eightPlus.map((r) => `${r.user.name}(${r.dates.length}일)`).join(', ')}</b>
          <span className="block text-xs">월 8일(또는 60시간) 이상이면 일용근로자도 국민연금·건강보험 가입 대상일 수 있어요.</span>
        </p>
      )}

      <section>
        <h2 className="section-title">근무자별 합계</h2>
        {rows.length === 0 ? (
          <Empty icon="🧾" title="이 달의 근무 기록이 없어요">
            {latestMonth && latestMonth !== month ? (
              <Link href={`/admin/reports?month=${latestMonth}`} className="font-semibold text-brand-600" data-report-latest>
                기록이 있는 {latestMonth.slice(0, 4) === month.slice(0, 4) ? '' : `${Number(latestMonth.slice(0, 4))}년 `}
                {Number(latestMonth.slice(5))}월 보기 →
              </Link>
            ) : (
              '근무가 끝나면 여기에 모여요'
            )}
          </Empty>
        ) : (
          <>
          {/* 휴대폰: 세금·보험 열은 옆으로 밀어야 보임 → 안내 (표가 넘칠 때만 · 한 번 밀면 접힘 — 정기 개선 2026-11-22 02:35) */}
          <SwipeHint className="mb-1.5 sm:hidden">성명은 그대로 두고 옆으로 밀면 세금·실지급액이 보여요</SwipeHint>
          <div className="card overflow-hidden p-0">
          <div className="fade-r overflow-x-auto" data-report-table>
            {/* 옆으로 밀어도 성명 칸은 왼쪽에 남게 */}
            <table className="table table-pin text-[13px]">
              <thead>
                <tr>
                  <th>성명</th>
                  <th>근무일</th>
                  <th>인정시간</th>
                  <th className="text-right">지급총액</th>
                  <th className="text-right">소득세</th>
                  <th className="text-right">지방세</th>
                  <th className="text-right">고용보험</th>
                  <th className="text-right">실지급액</th>
                  <th>행사</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.user.id}>
                    <td className="font-semibold whitespace-nowrap">
                      <Link href={`/admin/workers/${r.user.id}`}>{r.user.name}</Link>
                    </td>
                    <td className="whitespace-nowrap">
                      {r.dates.length}일
                      {r.dates.length > 0 && <div className="text-[11px] text-mute">{r.dates.map((d) => Number(d.slice(8))).join(', ')}일</div>}
                      {/* 아직 안 끝난 근무 (금액에 안 들어간 날) */}
                      {r.open.some((o) => o.date !== today) ? (
                        <div className="text-[11px] font-semibold text-amber-700" data-row-open>
                          퇴근 기록 없음 {r.open.filter((o) => o.date !== today).length}
                        </div>
                      ) : (
                        r.open.length > 0 && (
                          <div className="text-[11px] font-semibold text-emerald-700" data-row-open>
                            오늘 근무 중
                          </div>
                        )
                      )}
                    </td>
                    {/* ✏️ 정기 개선 2026-11-29 22:36: 0분·0원 칸은 흐리게 (공고 정산 표와 같게 · 값은 그대로) */}
                    <td className={`whitespace-nowrap ${z(r.paidMin)}`}>{minutesText(r.paidMin)}</td>
                    <td className={`text-right ${z(r.gross)}`}>{won(r.gross)}</td>
                    <td className={`text-right ${z(r.incomeTax)}`}>{won(r.incomeTax)}</td>
                    <td className={`text-right ${z(r.localTax)}`}>{won(r.localTax)}</td>
                    <td className={`text-right ${z(r.insurance)}`}>{won(r.insurance)}</td>
                    <td className={`text-right font-bold ${z(r.net)}`}>{won(r.net)}</td>
                    <td className="max-w-56 truncate text-xs text-sub">{[...new Set(r.jobs)].join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
          </>
        )}
      </section>

      </>
      )}

      {/* 개인정보 처리 기록: 접어 두기 (필요할 때 펼쳐 보기) · 새 회사는 기록이 생기면 */}
      {(!never || logs.length > 0 || ledgerOn) && (
      <details className="group" data-audit-log>
        <summary className="section-title cursor-pointer">
          개인정보 처리 기록 <span className="text-xs font-semibold text-mute">· 최근 {logs.length}건</span>
        </summary>
        {/* 휴대폰: 표 대신 한 건에 두 줄 (내용 · 대상 / 시각 · 처리자 · IP) — 좁은 칸에서 글자가 여러 줄로 꺾이지 않게 */}
        <div className="sm:hidden">
        <ul className="card divide-y divide-line p-0" data-audit-list>
          {logs.length === 0 && <li className="px-4 py-3 text-center text-sm text-mute">기록 없음</li>}
          {logs.map((l) => (
            <li key={l.id} className="px-4 py-2.5" data-audit-item>
              <p className="flex min-w-0 items-baseline gap-1.5 text-[13px]">
                <b className="min-w-0 truncate font-semibold">{ACTIONS[l.action] ?? l.action}</b>
                {l.target?.name && <span className="shrink-0 text-sub">· {l.target.name}</span>}
              </p>
              <p className="mt-0.5 truncate text-xs text-mute">
                {kstDateTime(l.created_at)} · {l.actor?.name ?? '-'}
                {l.action === 'ledger.worker' ? ' · 주민번호·계좌' : l.detail ? ` · ${cleanDetail(l.detail)}` : ''}
              </p>
            </li>
          ))}
        </ul>
        </div>
        <div className="hidden sm:block">
        <div className="card overflow-hidden p-0">
        <div className="fade-r overflow-x-auto">
          <table className="table text-[13px]">
            <thead>
              <tr>
                <th>시각</th>
                <th>처리자</th>
                <th>내용</th>
                <th>대상</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center text-mute">
                    기록 없음
                  </td>
                </tr>
              )}
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap">{kstDateTime(l.created_at)}</td>
                  <td>{l.actor?.name ?? '-'}</td>
                  <td>
                    {ACTIONS[l.action] ?? l.action}
                    {/* 장부 근무자 등록: 무엇을 보냈는지만 짧게 (이름은 '대상' 칸에 있음) */}
                    {l.action === 'ledger.worker' ? (
                      <span className="ml-1 text-mute">주민번호·계좌</span>
                    ) : (
                      l.detail && <span className="ml-1 text-mute">{cleanDetail(l.detail)}</span>
                    )}
                  </td>
                  <td>{l.target?.name ?? ''}</td>
                  <td className="text-mute">{l.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
        </div>
        <p className="hint">개인정보의 안전성 확보조치 기준에 따라 접속·처리 기록은 1년 이상 보관하세요.</p>
        {/* 대금 시트 연동의 매일 기록(맞춤·장부 줄·입금확인)은 여기 대신 연동 화면에 */}
        {ledgerOn && (
          <Link href="/admin/ledger" className="tap mt-1 inline-block text-sm font-semibold text-brand-600" data-audit-ledger-link>
            📒 대금 시트 연동 기록은 연동 화면에서 →
          </Link>
        )}
      </details>
      )}
    </div>
  )
}

/**
 * ✏️ 정기 개선 2026-12-03 01:36: 근무 기록이 한 번도 없는 회사 (새 회사)의 정산 화면 — 다음에 할 일 하나
 * · 공고가 하나도 없으면 '+ 첫 공고 올리기' (톡) · 있으면 '다음에 끝나는 행사 · 날짜 · 이름' (그날 지나면 여기 모임) + 공고 보기
 * 이 회사 공고만 읽음 (company_id) · 못 읽으면 예전처럼 '공고 보기'만
 */
async function FirstReportNext({ companyId, today }: { companyId: string; today: string }) {
  const jobs = await db()
    .from('jobs')
    .select('id, title, end_date, status')
    .eq('company_id', companyId)
    .limit(500)
    .then(
      (r) => (r.error ? null : ((r.data ?? []) as { id: string; title: string; end_date: string; status: string }[])),
      () => null,
    )
  if (jobs && jobs.length === 0) {
    return (
      <Link href="/admin/jobs/new" className="btn-primary btn-sm animate-pop [animation-duration:250ms] motion-reduce:animate-none" data-report-first-new>
        + 첫 공고 올리기
      </Link>
    )
  }
  // 아직 안 끝난 공고 중 가장 먼저 끝나는 것 (취소·임시 저장은 빼고 · 정렬에 기대지 않고 직접 고름)
  const next = (jobs ?? [])
    .filter((j) => j.end_date >= today && !['cancelled', 'draft'].includes(j.status))
    .reduce<{ id: string; title: string; end_date: string } | null>((a, j) => (!a || j.end_date < a.end_date ? j : a), null)
  return (
    <>
      {next && (
        <Link
          href={`/admin/jobs/${next.id}`}
          className="flex w-full max-w-xs min-w-0 animate-[rise_0.25s_var(--ease-spring)_both] items-center gap-2 rounded-xl bg-bg px-3 py-2 text-left text-sm active:opacity-70 motion-reduce:animate-none"
          data-report-first-next
        >
          <span className="shrink-0 text-xs text-sub tabular-nums">{next.end_date === today ? '오늘 끝' : `${fmtDate(next.end_date)} 끝`}</span>
          <b className="min-w-0 flex-1 truncate">{next.title}</b>
          <span aria-hidden className="shrink-0 text-mute">
            ›
          </span>
        </Link>
      )}
      <Link href="/admin/jobs" className="btn-gray btn-sm" data-report-first-jobs>
        공고 보기 →
      </Link>
    </>
  )
}
