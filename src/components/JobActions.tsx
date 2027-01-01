import Link from 'next/link'
import { bulkClockOut, duplicateJob, endEvent, setJobStatus } from '@/app/actions/admin'
import StartsIn from '@/components/StartsIn'
import LiveNumber from '@/components/LiveNumber'
import { ConfirmSubmit, SubmitButton } from '@/components/ui'
import { jobPhase } from '@/lib/jobPhase'
import { shiftOf } from '@/lib/pay'
import { dateList, fmtDate, hhmm, kstAt } from '@/lib/time'
import type { Job } from '@/lib/types'
import type { ReactNode } from 'react' // ✏️ 정기 개선 2027-01-02 07:35 (새로 추가): CountGo 글자 칸 타입

/** 근무자 화면의 '근무 시작·종료'처럼 크게 (지금 할 일 하나) */
const BIG = 'flex w-full items-center justify-center gap-2 rounded-2xl font-extrabold text-white transition active:scale-[0.98] disabled:opacity-60'

type Props = {
  job: Pick<Job, 'id' | 'status' | 'start_date' | 'end_date' | 'start_time' | 'end_time'>
  today: string
  /** 그날(행사가 지났으면 남은 기록 전체) 아직 근무 중 · 퇴근 · 안 온 사람 */
  working: number
  finished?: number
  absent?: number
  /** 확정을 기다리는 지원자 */
  waiting?: number
  /** 확정 인원 · 모집 인원 (다 찼으면 '모집 마감'을 크게) */
  approved?: number
  headcount?: number
  /** 모집을 마감하면 서명 서류가 갈 확정자 수 (있으면 '모집 마감'을 한 번 누를 때 알려 줌) */
  docsTo?: number
  /** 대시보드 카드 안: 작게, 숫자 줄 없이 */
  compact?: boolean
}

/**
 * 관리자 공고의 '지금 할 일' 큰 버튼 (사용자 요청 2026-11-06 "관리자도 근무자처럼 버튼들 만들어줘 · 행사 종료하기 등등").
 * 행사 전: 지원자 확인·모집 마감 / 당일 근무 시간: 출석 체크 / 중간 날 끝: 오늘 근무 마무리 / 마지막 날 끝: 행사 종료하기 / 끝남: 정산하러 가기
 */
export default function JobActions({ job, today, working, finished = 0, absent = 0, waiting = 0, approved = 0, headcount = 0, docsTo = 0, compact = false }: Props) {
  const phase = jobPhase(job, today)
  if (phase === 'cancelled') return null
  const size = compact ? 'py-3 text-base' : 'py-4 text-lg'
  const base = `/admin/jobs/${job.id}`
  // 당일이라도 시작 시각 전에는 '미출근'·'대신 확정'·'일찍 끝내기'를 보이지 않음 (사용자 지적 2026-11-07: 19:30 행사인데 낮에 '미출근 13')
  // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간으로 (예전: shiftOf(job))
  const startText = hhmm(shiftOf(job, null, today).start_time)
  const startAt = kstAt(today, shiftOf(job, null, today).start_time)
  const serverNow = Date.now()
  const started = phase !== 'live' || today > job.end_date || working + finished > 0 || serverNow >= startAt.getTime()
  // ✏️ 정기 개선 2027-01-02 07:35 (새로 추가): 숫자 줄 → 출퇴근 탭 그 상태만 (오늘이 행사 기간일 때만 · 지난 행사는 날짜가 없어 누르지 않음)
  const countHref = (st: 'working' | 'done' | 'absent') => (today >= job.start_date && today <= job.end_date ? `${base}?tab=att&date=${today}&st=${st}#att-stats` : null)
  const counts = !compact && (phase === 'live' || phase === 'dayOver' || phase === 'lastOver') && (!started ? (
    <p className="text-center text-sm font-semibold text-sub" data-job-counts data-before-start>
      오늘 {startText} 시작 · 아직 출근 전이에요
      <StartsIn startAt={startAt.toISOString()} serverNow={serverNow} />
    </p>
  ) : (
    <p className="flex items-center justify-center gap-3 text-sm font-semibold tabular-nums" data-job-counts>
      {/* 자동 새로 고침으로 숫자가 바뀌면 톡 (LiveNumber) */}
      {/* ✏️ 정기 개선 2027-01-02 07:35: 숫자를 누르면 출퇴근 탭에서 그 상태인 사람만 보기 (출퇴근 탭 위 칸과 같은 ?st= 거름 · 행사 기간 안 · 1명 이상일 때만 누름)
          + 0명 칸은 흐리게 (글자는 그대로 · 숫자가 있는 칸이 먼저 보이게). 예전:
          <span className="text-emerald-700">근무 중 <LiveNumber value={working} /></span>
          <span>퇴근 <LiveNumber value={finished} /></span>
          <span className="text-rose-600">미출근 {absent}</span> */}
      <CountGo st="working" n={working} href={countHref('working')} className="text-emerald-700">
        근무 중 <LiveNumber value={working} />
      </CountGo>
      <span className="text-line">|</span>
      <CountGo st="done" n={finished} href={countHref('done')}>
        퇴근 <LiveNumber value={finished} />
      </CountGo>
      {absent > 0 && (
        <>
          <span className="text-line">|</span>
          <CountGo st="absent" n={absent} href={countHref('absent')} className="text-rose-600">
            미출근 {absent}
          </CountGo>
        </>
      )}
    </p>
  ))
  const endText = hhmm(shiftOf(job, null, today).end_time) // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 오늘 시간으로 (예전: shiftOf(job))
  // '모집 마감'을 한 번 누르면: 마감하면 무엇이 일어나는지 (확정자에게 서명 서류가 감 — 근로계약서는 모집 마감 후 · 사용자 요청 2026-11-24)
  const closeAsk = docsTo > 0 ? `마감하면 확정 ${docsTo}명에게 서류가 가요` : '한 번 더 누르면 모집 마감'
  return (
    <div data-job-actions={phase} className="space-y-2">
      {counts}
      {phase === 'draft' && (
        <>
          <p className="text-center text-sm text-sub">임시 저장이에요 · 공개해야 지원을 받아요</p>
          <form action={setJobStatus.bind(null, job.id, 'open')}>
            <SubmitButton className={`${BIG} ${size} bg-brand-600 hover:bg-brand-700`} pendingText="공개하는 중…" track="공고 공개하기">
              공개하기
            </SubmitButton>
          </form>
        </>
      )}
      {phase === 'before' &&
        // 시나리오: 인원이 다 찼는데 지원이 계속 들어옴 → '모집 마감'을 크게
        (job.status === 'open' && headcount > 0 && approved >= headcount ? (
          <>
            <form action={setJobStatus.bind(null, job.id, 'closed')}>
              <ConfirmSubmit className={`${BIG} ${size} bg-brand-600 hover:bg-brand-700`} confirmText={closeAsk} track="인원 다 참 · 모집 마감">
                인원이 다 찼어요 · 모집 마감
              </ConfirmSubmit>
            </form>
            {waiting > 0 && !compact && (
              <Link href={`${base}?tab=apps`} className="btn-gray w-full" data-track="지원자 확인">
                대기 지원자 {waiting}명 보기
              </Link>
            )}
          </>
        ) : (
          <>
            {waiting > 0 && (
              <Link href={`${base}?tab=apps`} className={`${BIG} ${size} bg-brand-600 hover:bg-brand-700`} data-track="지원자 확인">
                지원자 확인 · 대기 {waiting}명
              </Link>
            )}
            {job.status === 'open' && (
              <form action={setJobStatus.bind(null, job.id, 'closed')}>
                <ConfirmSubmit className="btn-gray w-full" confirmText={closeAsk} track="모집 마감하기">
                  모집 마감하기
                </ConfirmSubmit>
              </form>
            )}
          </>
        ))}
      {phase === 'live' && (
        <>
          <Link href={`${base}?tab=att&date=${today}&view=check`} className={`${BIG} ${size} bg-emerald-500 hover:bg-emerald-600`} data-track="출석 체크">
            {/* ✏️ 정기 개선 2026-12-24 08:35: 대시보드 카드(compact)는 바로 위에 '근무 중 n명'이 이미 크게 있어서 버튼에서는 뺌 (같은 숫자 두 번 안 보이게)
                예전: 출석 체크{compact && working > 0 ? ` · 근무 중 ${working}명` : ''} */}
            출석 체크
          </Link>
          {/* 시나리오: 당일 결원 → 대기 지원자로 바로 대신 확정 */}
          {!compact && started && absent > 0 && waiting > 0 && (
            <Link href={`${base}?tab=apps`} className="btn-soft w-full" data-substitute data-track="대기자로 대신 확정">
              미출근 {absent}명 · 대기자 {waiting}명 대신 확정
            </Link>
          )}
          {/* 시나리오: 비·사고로 마지막 날 일찍 끝냄 → 근무 중인 사람은 지금 시각으로 종료하고 행사 종료 */}
          {!compact && started && today === job.end_date && (
            <form action={endEvent.bind(null, job.id)}>
              <ConfirmSubmit className="btn-gray w-full" confirmText="한 번 더 누르면 지금 모두 종료" track="행사 일찍 끝내기">
                행사 일찍 끝내기
              </ConfirmSubmit>
            </form>
          )}
        </>
      )}
      {phase === 'dayOver' &&
        (working > 0 ? (
          <form action={bulkClockOut.bind(null, job.id, today)}>
            <ConfirmSubmit className={`${BIG} ${size} bg-rose-500 shadow-rose-200 hover:bg-rose-600`} confirmText={`한 번 더 누르면 ${working}명 종료`} track="오늘 근무 마무리">
              오늘 근무 마무리 · {working}명 종료
            </ConfirmSubmit>
          </form>
        ) : (
          <p className="rounded-xl bg-emerald-50 px-4 py-3 text-center text-sm font-semibold text-emerald-800">
            ✓ 오늘 근무 끝
            {(() => {
              const next = dateList(job.start_date, job.end_date).find((d) => d > today)
              return next ? ` · 다음 근무일 ${fmtDate(next)}` : ''
            })()}
          </p>
        ))}
      {(phase === 'lastOver' || phase === 'after') && (
        <>
          <form action={endEvent.bind(null, job.id)}>
            <ConfirmSubmit className={`${BIG} ${size} bg-rose-500 shadow-rose-200 hover:bg-rose-600`} confirmText="한 번 더 누르면 행사 종료" track="행사 종료하기">
              🏁 행사 종료하기
            </ConfirmSubmit>
          </form>
          {!compact && (
            <p className="text-center text-xs text-sub" data-job-end-hint>
              {working > 0
                ? `근무 중 ${working}명은 종료 시각(${endText})으로 함께 근무 종료돼요`
                : absent > 0
                  ? `미출근 ${absent}명은 기록 없이 끝나요 · 누르면 정산으로 넘어가요`
                  : '모두 퇴근했어요 · 누르면 행사가 끝나고 정산으로 넘어가요'}
            </p>
          )}
        </>
      )}
      {phase === 'done' && (
        <>
          {!compact && <p className="text-center text-sm font-semibold text-emerald-700">🏁 행사가 끝났어요</p>}
          <Link href={`${base}?tab=pay`} className={`${BIG} ${size} bg-brand-600 hover:bg-brand-700`} data-track="정산하러 가기">
            정산하러 가기
          </Link>
          {/* 시나리오: 다음 행사도 같은 팀으로 → 복사해서 새 공고 (새 공고의 지원자 탭에서 이번 근무자 부르기) */}
          {!compact && (
            <form action={duplicateJob.bind(null, job.id)}>
              <SubmitButton className="btn-gray w-full" pendingText="복사하는 중…" track="복사해서 다음 행사">
                복사해서 다음 행사 만들기
              </SubmitButton>
            </form>
          )}
        </>
      )}
    </div>
  )
}

/** ✏️ 정기 개선 2027-01-02 07:35 (새로 추가): 공고 위 '근무 중 · 퇴근 · 미출근' 숫자 한 칸
 *  1명 이상 + 갈 곳이 있으면 누름 (출퇴근 탭에서 그 상태만 · 누를 때 살짝 눌림 0.15초) / 0명이면 흐리게 (글자는 그대로) */
function CountGo({ st, n, href, className = '', children }: { st: 'working' | 'done' | 'absent'; n: number; href: string | null; className?: string; children: ReactNode }) {
  const label = { working: '근무 중', done: '퇴근', absent: '미출근' }[st]
  const go = n > 0 && !!href
  // 숫자는 늘 같은 span 안에 두고 링크는 그 위에 덮어요 — 0↔1로 바뀌어도 숫자(LiveNumber)가 새로 그려지지 않아 '톡'이 그대로예요
  return (
    <span
      className={`relative -mx-1 inline-block rounded-lg px-1 transition duration-150 motion-reduce:transition-none ${go ? 'underline decoration-dotted underline-offset-4 has-[a:active]:scale-95 has-[a:active]:bg-bg' : ''} ${n === 0 ? 'opacity-45' : ''} ${className}`}
      data-job-count-zero={n === 0 ? st : undefined}
    >
      {children}
      {go && <Link href={href!} className="absolute inset-0 rounded-lg transition duration-150 motion-reduce:transition-none" data-job-count={st} aria-label={`${label} ${n}명만 보기`} />}
    </span>
  )
}
