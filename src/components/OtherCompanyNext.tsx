/**
 * ✏️ 정기 개선 2026-12-30 01:35 (새로 만든 파일 · 예전: 없음)
 * 근무자 정보(관리자): 내가 함께 맡은 다른 회사에서 이 사람이 확정된 앞으로 14일 근무 — 한 줄씩 (회사 짧은 이름 · 날짜 · 시간)
 * - 회사는 내가 소속된 곳만 (최고 관리자로 둘러보는 회사·지금 보는 회사는 빼고 · 서버에서 거름) → 이 회사만 맡은 관리자에겐 안 보임
 * - 공고 제목·다른 사람 정보는 안 보여 줌 (회사 · 날짜 · 시간만)
 * - 이 회사 확정 근무와 시간이 겹치면 '시간 겹침'(빨강) · 같은 날이지만 안 겹치면 '같은 날'(노랑)
 * - 3줄까지 + '외 n건' · 상자 0.25초 떠오름 · 표시 칩 0.25초 톡 · 움직임 줄이기면 없음
 */
import { companyParts } from './CompanyMark'
import { fmtDate } from '@/lib/time'
import HashFocus from './HashFocus' // ✏️ 정기 개선 2026-12-30 02:35 — 새로 추가 (지원자 탭 '확정과 겹침'에서 오면 이 상자로)
// ✏️ 정기 개선 2026-12-31 01:35 — 새로 추가: 줄을 누르면 그 회사로 바꾸고 그 공고로 (위 '내 다른 회사' 줄과 같은 버튼 RowGo · 서버가 내가 맡은 회사인지·그 회사 공고인지 다시 확인)
import { RowGo } from './OtherCompanyWork'
import { switchCompany } from '@/app/actions/company'

export type OtherNext = {
  id: string
  name: string
  date: string
  start: string
  end: string
  /** '행사 끝날 때까지' 공고 (예정 종료만 있음) */
  open: boolean
  clash: 'time' | 'day' | null
  /** ✏️ 정기 개선 2026-12-31 01:35 — 새로 추가: 그 회사 공고 id (주면 줄을 눌러 그 공고로 · 예전: 없음) */
  job?: string
}

const SHOW = 3

// ✏️ 정기 개선 2026-12-31 01:35: workerId 더함 (주면 줄마다 '›' — 그 회사로 바꾸고 그 공고의 그날 화면: 오늘은 출석 체크 탭 · 다른 날은 지원자 탭 그날만)
//   예전: ({ rows, today }: { rows: OtherNext[]; today: string })
export default function OtherCompanyNext({ rows, today, workerId }: { rows: OtherNext[]; today: string; workerId?: string }) {
  if (!rows.length) return null
  const tomorrow = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
  const shown = rows.slice(0, SHOW)
  const more = rows.length - shown.length
  const clashN = rows.filter((r) => r.clash === 'time').length
  // ✏️ 정기 개선 2026-12-31 01:35 — 새로 추가: 줄을 누르면 열 그 회사 공고 화면 (오늘: 출석 체크 탭 그날 · 다른 날: 지원자 탭 그날만) · 공고 id·사람 id 없으면 버튼 없음
  const go = (r: OtherNext) =>
    workerId && r.job ? (r.date === today ? `/admin/jobs/${r.job}?tab=att&date=${r.date}` : `/admin/jobs/${r.job}?tab=apps&day=${r.date}`) : null
  return (
    // ✏️ 정기 개선 2026-12-30 02:35: 지원자 탭 '○○ 확정과 겹침'을 누르고 오면 이 상자를 가운데로 + 테두리 (HashFocus · data-[hash-focus] 0.2초 · 새로 고침·주소로 오면 data-target-land 한 번 퍼짐 · 움직임 줄이기면 퍼짐 없음)
    //   예전: className="animate-rise rounded-xl bg-bg px-3.5 py-2.5 [animation-duration:250ms] motion-reduce:animate-none" (id·HashFocus 없음)
    <div
      id="other-next"
      className="scroll-mt-24 animate-rise rounded-xl bg-bg px-3.5 py-2.5 transition-shadow duration-200 [animation-duration:250ms] data-[hash-focus]:ring-2 data-[hash-focus]:ring-amber-300 motion-reduce:animate-none"
      data-worker-other-next={rows.length}
      data-target-land
    >
      <HashFocus prefix="other-next" />
      <p className="mb-1 flex items-baseline gap-1.5 text-xs font-bold text-mute">
        <span className="min-w-0 truncate">내 다른 회사 · 앞으로 14일 근무</span>
        <span className="shrink-0 tabular-nums">{rows.length}</span>
        {clashN > 0 && (
          <span className="ml-auto shrink-0 font-bold text-rose-700" data-worker-other-next-clash={clashN}>
            겹침 {clashN}
          </span>
        )}
      </p>
      <ul className="space-y-1">
        {shown.map((r, i) => {
          const day = r.date === today ? '오늘' : r.date === tomorrow ? '내일' : fmtDate(r.date)
          return (
            // ✏️ 정기 개선 2026-12-31 01:35: 누를 수 있는 줄이면 relative + 오른쪽 '›' 자리 14px (pr-3.5 — 겹침 칩이 있어도 짧은 회사 이름이 덜 잘리게) (예전: className="flex items-baseline gap-2 text-sm" · 글자·순서 그대로)
            <li key={`${r.id}-${r.date}-${r.start}-${i}`} className={`flex items-baseline gap-2 text-sm ${go(r) ? 'relative pr-3.5' : ''}`} data-worker-other-next-row>
              <b className="min-w-0 truncate font-semibold" title={r.name}>
                {companyParts(r.name).core}
              </b>
              <span className="shrink-0 whitespace-nowrap tabular-nums text-sub">
                <span className={day === '오늘' || day === '내일' ? 'font-semibold text-ink' : ''}>{day}</span> {r.start}~{r.open ? '끝날 때까지' : r.end}
              </span>
              {r.clash && (
                <span
                  className={`ml-auto shrink-0 animate-pop rounded-md px-1.5 text-xs font-bold [animation-duration:250ms] motion-reduce:animate-none ${
                    r.clash === 'time' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                  }`}
                  data-worker-other-next-mark={r.clash}
                  title={r.clash === 'time' ? '이 회사 확정 근무와 시간이 겹쳐요' : '이 회사 확정 근무와 같은 날이에요 (시간은 안 겹침)'}
                >
                  {r.clash === 'time' ? '시간 겹침' : '같은 날'}
                </span>
              )}
              {/* ✏️ 정기 개선 2026-12-31 01:35: 줄 전체를 누르면 그 회사로 바꾸고 그 공고 화면으로 (RowGo · 저장 안 한 내용 있으면 한 번 멈춤 · 새로 더함) */}
              {go(r) && (
                <form action={switchCompany} className="contents">
                  <input type="hidden" name="company" value={r.id} />
                  <input type="hidden" name="open" value={go(r)!} />
                  <input type="hidden" name="back" value={`/admin/workers/${workerId}`} />
                  <RowGo name={r.name} what={`${day} 근무 보기`} track="다른 회사 앞으로 근무 보기" next />
                </form>
              )}
            </li>
          )
        })}
      </ul>
      {more > 0 && <p className="mt-1 text-xs text-mute">외 {more}건</p>}
    </div>
  )
}
