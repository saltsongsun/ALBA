import SlotBar from '@/components/SlotBar'
import Link from 'next/link'
import { NewBadge } from './NewJobs'
import { scheduleText } from '@/lib/docs'
import { won } from '@/lib/format'
import { headcountTbd, shows } from '@/lib/jobFields'
import { estimateDay, workOver } from '@/lib/pay'
import { fmtDate, fmtDateRange, kstAt, kstDate, minutesText } from '@/lib/time' // ✏️ 정기 개선 2026-12-07 17:35: minutesText 추가 (예전: fmtDateRange, kstAt, kstDate) · ✏️ 2026-12-14 07:35: fmtDate 추가
import type { Job } from '@/lib/types'
import { splitTraits } from '@/lib/traits' // ✏️ 사용자 요청 2026-12-22: 공고 '일 특징' 칩
import { CompanyLabel } from '@/components/CompanyMark' // ✏️ 정기 개선 2026-12-09 02:35: 회사 줄 첫 글자 + 부르는 이름 (예전: 없음)
import { DayTimesMark } from './DayTimesNote' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): '날짜마다 시간 다름' 칩 (새 부품)
import { roleOf } from '@/lib/roles' // ✏️ 정기 개선 2026-12-22 19:35 (새로 추가): 한 행사 역할 공고의 '역할' 칩
import HolidayMark from './HolidayMark' // ✏️ 정기 개선 2026-12-31 13:35: 새로 추가 (날짜 옆 '🎌 신정' 칩)

export function wageBadge(job: Job): string {
  return job.pay_type === 'daily' ? `일급 ${won(job.daily_wage)}` : `시급 ${won(job.hourly_wage)}`
}

export const APP_STATUS: Record<string, { label: string; cls: string }> = {
  applied: { label: '지원완료', cls: 'bg-amber-50 text-amber-700' },
  approved: { label: '확정', cls: 'bg-emerald-50 text-emerald-700' },
  rejected: { label: '미선발', cls: 'bg-gray-100 text-mute' },
  cancelled: { label: '취소', cls: 'bg-gray-100 text-mute' },
}

/** 시작까지 남은 날: 오늘·내일·D-n, 이미 시작했으면 진행 중 (한 달 넘게 남았으면 표시 안 함) */
function dday(job: Job, today: string): string | null {
  if (job.start_date === today) return '오늘'
  if (job.start_date < today && job.end_date >= today) return '진행 중'
  const n = Math.round((Date.parse(job.start_date) - Date.parse(today)) / 86_400_000)
  if (n === 1) return '내일'
  return n > 1 && n <= 30 ? `D-${n}` : null
}

export default function JobCard({
  job,
  approved,
  myStatus,
  clash = false,
  near = null,
  showNew = false,
  rating,
  pals = 0,
  track,
  hideCompany = false,
  anchorId,
  worked = false,
  myField = [],
  seat,
  payFirst = false,
  roleMates = [], // ✏️ 정기 개선 2026-12-22 19:35 (새로 추가)
  traitOn = null, // ✏️ 정기 개선 2026-12-25 16:35 (새로 추가)
  invited = null, // ✏️ 정기 개선 2027-01-01 05:35 (새로 추가)
}: {
  /** company: 공고를 낸 회사 (여러 회사가 함께 쓰므로 카드에 표시) */
  job: Job & { company?: { company_name: string; verified?: boolean | null } | null }
  approved: number
  myStatus?: string
  /** 확정·지원한 내 일정과 같은 날 같은 시간대 */
  clash?: boolean
  /** ✏️ 정기 개선 2026-12-07 17:35: 시간은 안 겹치지만 내 근무(확정·지원) 앞뒤로 붙은 공고 — 두 근무 사이(분). 3시간 안일 때만 (홈 공고 목록) */
  near?: number | null
  /** 지난번에 본 뒤로 새로 올라온 공고면 '🆕 새 공고' (홈 공고 목록) */
  showNew?: boolean
  /** 근무자 후기 평균 별점 (가입한 회원에게만) */
  rating?: { avg: number; count: number } | null
  /** 이 공고에 지원·확정된 내 동료 수 */
  pals?: number
  /** 행동 기록에 남길 이름 (어느 화면의 공고 카드를 눌렀는지) */
  track?: string
  /** 한 회사 공고만 모은 화면: 회사 이름 줄을 카드마다 되풀이하지 않음 */
  hideCompany?: boolean
  /** 홈 '공고 더 보기'로 새로 붙은 첫 공고 (#more-n으로 내려와 잠깐 테두리) */
  anchorId?: string
  /** 전에 확정돼 일한 회사의 공고 (홈 '일했던 회사' 거르기와 같은 기준) */
  worked?: boolean
  /** ✏️ 정기 개선 2026-12-01 15:36: 전문가 의뢰 홈 — 이 의뢰 글에 들어 있는 내 전문 분야 (있으면 '내 분야 · 음향' 칩 + 카드 둘레) */
  myField?: string[]
  /** ✏️ 정기 개선 2026-12-14 07:35 — 새로 추가: 여러 날 행사에서 확정 인원은 다 찼지만 자리가 남은 가장 이른 날 (more: 그 밖에 자리 남은 날 수 · 홈 공고 목록) */
  seat?: { date: string; seats: number; more: number }
  /** ✏️ 정기 개선 2026-12-21 01:35 — 새로 추가: 홈 '💰 일당순'으로 볼 때 — '하루 약 ○○원'을 연한 칸으로 눈에 띄게 (무엇으로 줄 세웠는지 바로 보이게) */
  payFirst?: boolean
  /** ✏️ 정기 개선 2026-12-22 19:35 — 새로 추가: 같은 행사(같은 회사)에서 함께 모집 중인 다른 역할 이름 (홈 공고 목록 · 이 목록 안에서만 찾음) */
  roleMates?: string[]
  /** ✏️ 정기 개선 2026-12-25 16:35 — 새로 추가: 홈에서 '일 특징' 칩으로 거르는 중이면 그 특징 키 (카드 칩 줄 맨 앞에 진하게 · 3개 밖에 있어도 보이게) */
  traitOn?: string | null
  /** ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: 이 공고를 낸 회사 담당자가 내 대화방으로 '📣 새 모집'을 보낸 때 ('오늘'·'어제'·'M/D' · 지원 안 한 모집 중 공고만 · 홈 공고 목록) */
  invited?: string | null
}) {
  const full = approved >= job.headcount
  const when = dday(job, kstDate())
  // 오늘이 마지막 날이고 근무 시간까지 끝났으면 '오늘 근무 종료' (지원 버튼이 없는 공고)
  const over = job.status === 'open' && job.end_date === kstDate() && workOver(job, job.end_date)
  // 하루짜리 오늘 근무가 이미 시작했으면 '오늘 · 진행 중' (공고 화면 지원 칸 안내와 같은 기준 · 지원은 그대로 받음) — 정기 개선 2026-11-21 09:35
  const startedNow = job.status === 'open' && !over && when === '오늘' && job.end_date === job.start_date && Date.now() >= kstAt(job.start_date, job.start_time).getTime()
  // 인원 미정 공고: 남은 자리·칸 대신 '인원 미정' 한마디
  const tbd = headcountTbd(job)
  const showCount = shows(job, 'headcount') && !tbd
  const traitsAll = splitTraits(job.conditions).traits // ✏️ 사용자 요청 2026-12-22: '일 특징' 칩 (없으면 빈 줄 없음)
  // ✏️ 정기 개선 2026-12-25 16:35: 홈에서 고른 특징(traitOn)이 있으면 그 칩을 맨 앞으로 (나머지 순서는 그대로 · 고른 게 없으면 예전과 똑같음)
  //   예전: const traits = splitTraits(job.conditions).traits
  const traits = traitOn ? [...traitsAll.filter((t) => t.key === traitOn), ...traitsAll.filter((t) => t.key !== traitOn)] : traitsAll
  const role = roleOf(job) // ✏️ 정기 개선 2026-12-22 19:35 (새로 추가): 역할 공고면 '설치' 같은 칩 (예전 공고는 없음 → 카드 그대로)
  const dayEst = job.pay_type !== 'daily' && job.hourly_wage > 0 && shows(job, 'estimate') ? estimateDay(job).gross : null
  // ✏️ 정기 개선 2026-12-14 07:35 — 새로 추가: 다 찬 공고라도 자리 남은 날이 있으면 '정원 마감' 대신 그날을 보여 줌 (지원은 원래도 받고 있음)
  const seatDay = showCount && full && job.status === 'open' && !over && seat && seat.seats > 0 ? seat : null
  const seatWhen = seatDay ? (seatDay.date === kstDate() ? '오늘' : dday({ start_date: seatDay.date, end_date: seatDay.date } as Job, kstDate()) === '내일' ? '내일' : fmtDate(seatDay.date)) : ''
  return (
    <Link
      href={`/jobs/${job.id}`}
      id={anchorId}
      className={`card-link block${anchorId ? ' scroll-mt-24' : ''}${myField.length ? ' ring-2 ring-brand-200' : ''}`}
      data-target-flash={anchorId ? '' : undefined}
      transitionTypes={['nav-forward']}
      data-track={track}
      data-card-mine={myField.length ? '' : undefined}
    >
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {job.audience === 'expert' && <span className="badge bg-violet-50 text-violet-700">🎛️ 전문가 의뢰</span>}
        {/* ✏️ 정기 개선 2026-12-01 15:36: 내 전문 분야가 들어 있는 의뢰 — 짧은 칩 하나 (0.25초 톡 · 움직임 줄이기면 없음) */}
        {myField.length > 0 && (
          <span className="badge animate-pop bg-brand-600 text-white [animation-duration:250ms] motion-reduce:animate-none" data-card-myfield>
            내 분야 · {myField.join(', ')}
          </span>
        )}
        {/* ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: 회사가 나에게 알려 준 모집 (지원 전 · 모집 중일 때만 · 0.25초 톡 · 움직임 줄이기면 없음) */}
        {invited && !myStatus && job.status === 'open' && !over && (
          <span
            className="badge animate-pop bg-brand-50 text-brand-700 ring-1 ring-brand-100 [animation-duration:250ms] motion-reduce:animate-none"
            title="이 회사 담당자가 나에게 이 모집을 알려 줬어요"
            data-card-invited
          >
            📣 나에게 온 모집 · {invited}
          </span>
        )}
        {when &&
          (startedNow ? (
            <span className="badge gap-1 bg-ink text-white" data-card-started>
              {/* 지금 하고 있는 근무: 작은 초록 점 (움직임 줄이기면 깜빡이지 않음) */}
              <span aria-hidden className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-300 opacity-75 motion-reduce:hidden" />
                <span className="relative inline-flex size-1.5 rounded-full bg-emerald-400" />
              </span>
              오늘 · 진행 중
            </span>
          ) : (
            <span className="badge bg-ink text-white">{when}</span>
          ))}
        {/* ✏️ 정기 개선 2026-12-03 22:36: 행사가 끝났는데 확정되지 않은 내 지원은 '지원완료'(주황) 대신 '미확정'(회색) — 공고 화면·내 근무와 같은 말
            예전: 늘 APP_STATUS[myStatus] (오늘 끝난 공고 카드에도 '지원완료'라 아직 기다리는 줄 알았음) */}
        {myStatus === 'applied' && job.status !== 'cancelled' && job.end_date <= kstDate() && workOver(job, job.end_date) ? (
          <span className="badge bg-gray-100 text-mute" data-card-lapsed>
            미확정
          </span>
        ) : (
          myStatus && APP_STATUS[myStatus] && <span className={`badge ${APP_STATUS[myStatus].cls}`}>{APP_STATUS[myStatus].label}</span>
        )}
        {job.status === 'cancelled' ? (
          <span className="badge bg-rose-50 text-rose-600">행사 취소</span>
        ) : job.status !== 'open' ? (
          <span className="badge bg-gray-100 text-mute">마감</span>
        ) : over ? (
          <span className="badge bg-gray-100 text-mute" data-over-today>
            오늘 {job.audience === 'expert' ? '일정' : '근무'} 종료
          </span>
        ) : seatDay ? (
          // ✏️ 정기 개선 2026-12-14 07:35 — 새로 추가: 다 찼지만 자리 남은 날이 있는 여러 날 행사 (예전: 이때도 '정원 마감 · 대기 접수')
          <span className="badge bg-brand-50 text-brand-700" data-card-seat-badge>
            일부 날 모집중
          </span>
        ) : full ? (
          <span className="badge bg-gray-100 text-sub">정원 마감 · 대기 접수</span>
        ) : (
          <span className="badge bg-brand-50 text-brand-700">모집중</span>
        )}
        {showNew && job.status === 'open' && <NewBadge createdAt={job.created_at} />}
        {clash && (
          <span className="badge animate-pop bg-amber-50 text-amber-800 ring-1 ring-amber-200" data-clash>
            ⚠️ 내 일정과 겹쳐요
          </span>
        )}
        {/* ✏️ 정기 개선 2026-12-07 17:35: 내 근무와 이어서 할 수 있는 공고 — '🕑 내 근무와 1시간 간격' (사이가 없으면 '바로 앞뒤') · 겹침 표시가 있으면 안 붙임 */}
        {!clash && near != null && (
          <span className="badge animate-pop whitespace-nowrap bg-sky-50 text-sky-800 ring-1 ring-sky-200 motion-reduce:animate-none" data-near={near}>
            🕑 {near === 0 ? '내 근무 바로 앞뒤' : `내 근무와 ${minutesText(near)} 간격`}
          </span>
        )}
        {/* ✏️ 정기 개선 2026-12-22 19:35 — 새로 추가: 역할 칩 ('설치' · 행사 이름 바로 앞) — 같은 제목의 역할 공고를 카드에서 바로 구별 (0.25초 톡 · 움직임 줄이기면 없음) */}
        {role && (
          <span
            className="badge animate-pop bg-teal-50 text-teal-800 ring-1 ring-teal-200 [animation-duration:250ms] motion-reduce:animate-none"
            data-card-role={role}
            title={`역할: ${role} · 역할마다 시간·급여가 따로예요`}
          >
            {role}
          </span>
        )}
        {job.event_name && <span className="text-xs font-semibold text-mute">{job.event_name}</span>}
      </div>
      <h3 className="text-[17px] leading-snug font-bold">{job.title}</h3>
      {/* ✏️ 정기 개선 2026-12-22 19:35 — 새로 추가: '같은 행사 다른 역할 [운영] [철수]' — 시간·급여가 다른 역할도 뽑는다는 걸 목록에서 바로 (3개까지 + 외 n · 칩 차례로 톡 0.25초 · 움직임 줄이기면 없음) */}
      {role && roleMates.length > 0 && (
        <p className="mt-1 flex flex-wrap items-center gap-1 text-xs text-mute" data-card-role-mates={roleMates.join(' ')}>
          <span className="font-semibold">같은 행사 다른 역할</span>
          {roleMates.slice(0, 3).map((m, i) => (
            <span
              key={m}
              className="inline-flex animate-pop rounded-full bg-teal-50 px-1.5 py-px text-[11px] font-semibold whitespace-nowrap text-teal-800 [animation-duration:250ms] motion-reduce:animate-none"
              style={{ animationDelay: `${(i + 1) * 40}ms` }}
            >
              {m}
            </span>
          ))}
          {roleMates.length > 3 && <span className="font-semibold">외 {roleMates.length - 3}</span>}
        </p>
      )}
      {pals > 0 && (
        <p className="mt-1 inline-flex animate-pop items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-700" data-card-pals>
          🤝 동료 {pals}명 지원
        </p>
      )}
      {!hideCompany && job.company?.company_name && (
        // ✏️ 정기 개선 2026-12-09 02:35: '🏢 주식회사 테스트' → 첫 글자 표시 + 부르는 이름('테스트') · 줄이 길면 이름만 줄고 '✓ 일했던 곳'·별점은 그대로
        //   (회사 설정 미리 보기 '근무자 목록·칩에는 짧게 보여요'와 같게) 예전: <p className="mt-0.5 truncate text-xs font-semibold text-mute">🏢 {job.company.company_name} · 뒤 칩마다 ml-1
        <p className="mt-0.5 flex min-w-0 items-center gap-x-1 text-xs font-semibold whitespace-nowrap text-mute" data-card-company>
          <CompanyLabel name={job.company.company_name} />
          {/* 전에 일한 회사면 '✓ 일했던 곳' (확인된 회사 표시 자리에 · 줄이 길어지지 않게) · 아니면 해피워크가 확인한 회사 (사업자 확인) */}
          {worked ? (
            <span className="shrink-0 text-emerald-600" data-card-worked>
              ✓ 일했던 곳
            </span>
          ) : (
            job.company.verified === true && <span className="shrink-0 text-emerald-600">✓ 확인된 회사</span>
          )}
          {rating && (
            <span className="shrink-0 text-amber-600" data-card-rating aria-label={`근무자 후기 별점 ${rating.avg}점, ${rating.count}개`}>
              ★{rating.avg.toFixed(1)}
              <span className="font-normal text-mute">({rating.count})</span>
            </span>
          )}
        </p>
      )}
      <p className="mt-1 text-sm text-sub">
        {fmtDateRange(job.start_date, job.end_date)}
        {/* ✏️ 정기 개선 2026-12-31 13:35 (새로 추가): 남은 근무 기간에 공휴일이 있으면 날짜 바로 옆 '🎌 신정' 작은 빨간 칩 (이름만 · 줄 글자는 그대로 · 예전: 날짜 뒤 바로 시간) */}
        <HolidayMark from={job.start_date} to={job.end_date} className="mx-1" /> {scheduleText(job)}
        {/* ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 날짜마다 시간이 다르면 작은 칩 (새로 추가) */}
        <DayTimesMark job={job} className="ml-1" />
        {job.location_name && <span className="text-mute"> · {job.location_name}</span>}
      </p>
      {/* ✏️ 사용자 요청 2026-12-22 (새로 추가): '일 특징' 칩 — 어떤 일인지 카드에서 한눈에 (3개까지 + '외 n') · 없으면 줄 없음
          칩이 차례로 톡 (0.25초 · 움직임 줄이기면 없음) · 기술은 분야가 있으면 '기술(음향)' */}
      {traits.length > 0 && (
        <p className="mt-1.5 flex flex-wrap gap-1" data-card-traits={traits.map((t) => t.key).join(' ')}>
          {traits.slice(0, 3).map((t, i) => (
            <span
              key={t.key}
              title={t.hint}
              // ✏️ 정기 개선 2026-12-25 16:35: 고른 특징 칩은 연한 파랑 + 테두리 (data-trait-on) — 예전 className은 그대로, 고른 칩만 색이 바뀜
              data-trait-on={t.key === traitOn ? '' : undefined}
              className={`inline-flex animate-pop items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ring-1 [animation-duration:250ms] motion-reduce:animate-none ${
                t.key === traitOn ? 'bg-brand-50 text-brand-700 ring-brand-300' : 'bg-bg text-sub ring-line'
              }`}
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <span aria-hidden>{t.emoji}</span>
              {t.key === 'skill' && t.detail ? `기술(${t.detail})` : t.label}
            </span>
          ))}
          {traits.length > 3 && <span className="self-center text-[11px] font-semibold text-mute">외 {traits.length - 3}</span>}
        </p>
      )}
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-lg font-extrabold tracking-tight">
            {wageBadge(job)}
            {job.allowance > 0 && (
              <span className="ml-1.5 text-xs font-semibold text-sub">
                + {job.allowance_label || '수당'} {won(job.allowance)}
              </span>
            )}
          </p>
          {/* 시급 공고: 하루에 얼마인지 카드에서 바로 (공고 화면의 '하루 약 ○○원'과 같은 계산 · 일급은 이미 하루 금액) */}
          {/* ✏️ 정기 개선 2026-12-21 01:35: 일당순이면 연한 브랜드 칸 + 0.25초 톡 (동작 줄이기면 끔) · 예전: 늘 같은 회색 줄 (일당순이 아니면 그대로) */}
          {dayEst != null && (
            <p
              className={`text-xs tabular-nums ${payFirst ? 'mt-0.5 inline-block animate-pop rounded-md bg-brand-50 px-1.5 py-0.5 text-brand-700 [animation-duration:250ms] motion-reduce:animate-none' : 'text-sub'}`}
              data-card-day
              data-card-day-first={payFirst ? '' : undefined}
            >
              하루 약 <b className={`font-semibold ${payFirst ? 'text-brand-700' : 'text-ink'}`}>{won(dayEst)}</b>
            </p>
          )}
        </div>
        {showCount &&
          (job.status === 'open' && !full && !over ? (
            // 남은 자리: 2자리 이하면 마감 임박으로 눈에 띄게 (오늘 끝난 근무는 'n/n명 확정'으로)
            job.headcount - approved <= 2 ? (
              <span className="mb-0.5 shrink-0 animate-pop rounded-full bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-600 tabular-nums">
                마감 임박 · {job.headcount - approved}자리
              </span>
            ) : (
              <span className="mb-0.5 shrink-0 text-xs font-semibold text-brand-700 tabular-nums">{job.headcount - approved}자리 남음</span>
            )
          ) : seatDay ? (
            // ✏️ 정기 개선 2026-12-14 07:35 — 새로 추가: '12/16 1자리 남음 +1일' (0.25초 톡 · 움직임 줄이기면 없음) · 예전: 이때도 'n/n명 확정'(회색)
            <span
              className="mb-0.5 shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] text-right text-xs font-semibold whitespace-nowrap text-brand-700 tabular-nums motion-reduce:animate-none"
              data-card-seat={seatDay.date}
            >
              {seatWhen} {seatDay.seats}자리 남음
              {seatDay.more > 0 && <span className="ml-1 font-normal text-mute">+{seatDay.more}일</span>}
            </span>
          ) : (
            <span className="mb-0.5 shrink-0 text-xs font-semibold text-mute tabular-nums">
              {approved}/{job.headcount}명 확정
            </span>
          ))}
        {tbd && shows(job, 'headcount') && job.status === 'open' && !full && !over && (
          <span className="mb-0.5 shrink-0 text-xs font-semibold text-sub" data-card-tbd>
            인원 미정
          </span>
        )}
      </div>
      {/* 모집 인원이 얼마나 찼는지: 모집 인원만큼 칸을 나눠 (처음 보일 때 왼쪽 칸부터 차오름) */}
      {showCount && (
        <SlotBar value={approved} max={job.headcount} color={full ? 'bg-mute' : 'bg-brand-500'} height="h-1.5" className="mt-2" overflow={false} />
      )}
    </Link>
  )
}
