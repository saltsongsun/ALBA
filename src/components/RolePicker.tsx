// ✏️ 사용자 요청 2026-12-22 (새 파일 · #187): 근무자 공고 화면 '이 행사 역할' 고르기 + 지원 칸의 '다른 역할도 가능 · 다른 일 제안'
//   · 같은 행사(같은 회사 · 같은 행사명)의 역할 공고만 · 모집 중/마감 공고만 (임시 저장·취소 공고는 안 보임)
//   · 칩: 역할 · 시간 · 시급/일급 — 지금 보는 역할은 진하게, 다른 역할을 누르면 그 공고로
//   · 움직임: 0.25초 톡 (차례로) · 움직임 줄이기면 없음
import Link from 'next/link'
import { DayTimesMark } from '@/components/DayTimesNote' // ✏️ 정기 개선 2026-12-27 00:35: 역할 공고가 날짜마다 시간이 다르면 표시 (새로 추가)
import { won } from '@/lib/format'
import { roleOf } from '@/lib/roles'
import { hhmm } from '@/lib/time'
import type { Job } from '@/lib/types'

const payShort = (j: Job) => (j.pay_type === 'daily' ? `일급 ${won(j.daily_wage)}` : `시급 ${won(j.hourly_wage)}`)

export function RolePicker({ job, roles }: { job: Job; roles: Job[] }) {
  if (roles.length < 2) return null
  return (
    <div className="mt-3" data-role-picker>
      <p className="text-xs font-semibold text-mute">
        이 행사는 <b className="text-ink">역할마다 따로</b> 뽑아요 · 시간·급여가 달라요
      </p>
      <div className="mt-1.5 grid gap-1.5" role="list">
        {roles.map((r, i) => {
          const here = r.id === job.id
          return (
            <Link
              key={r.id}
              role="listitem"
              href={`/jobs/${r.id}`}
              aria-current={here ? 'page' : undefined}
              data-role-option={roleOf(r) ?? ''}
              className={`flex min-w-0 items-center gap-2 rounded-xl px-3 py-2 text-sm tabular-nums transition active:scale-[0.99] animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none ${
                here ? 'bg-ink text-white' : 'bg-white ring-1 ring-line hover:ring-ink'
              }`}
              style={{ animationDelay: `${i * 50}ms` }}
            >
              <b className="shrink-0">{roleOf(r)}</b>
              <span className={`min-w-0 flex-1 truncate ${here ? 'text-white/80' : 'text-sub'}`}>
                {hhmm(r.start_time)}~{hhmm(r.end_time)} · {payShort(r)}
              </span>
              {/* ✏️ 정기 개선 2026-12-27 00:35 (새로 더함): 위 시간은 기본 시간 — 날짜마다 다른 역할이면 짧은 칩 (없으면 안 보임) */}
              <DayTimesMark job={r} short dark={here} className="shrink-0 px-1.5 text-[11px]" />
              <span className={`shrink-0 text-xs ${here ? 'text-white/90' : 'text-brand-600'}`}>{here ? '보는 중' : r.status === 'closed' ? '마감' : '보기 ›'}</span>
            </Link>
          )
        })}
      </div>
    </div>
  )
}

/** 지원 칸: '다른 역할도 할 수 있어요' 칩 (여러 개) + '다른 일 제안' 한 줄 — 담당자 지원자 카드에 칩으로 보임 */
export function ApplyRoleExtras({ job, roles }: { job: Job; roles: Job[] }) {
  const others = roles.filter((r) => r.id !== job.id && roleOf(r))
  if (!others.length) return null
  return (
    <div className="space-y-2" data-apply-roles>
      <div>
        <p className="label">다른 역할도 할 수 있어요 (선택)</p>
        <div className="flex flex-wrap gap-1.5">
          {others.map((r) => (
            <label key={r.id} className="cursor-pointer">
              <input type="checkbox" name="also_roles" value={roleOf(r) ?? ''} className="peer sr-only" />
              <span className="inline-flex items-center gap-1 rounded-full bg-bg px-3 py-1.5 text-sm text-sub ring-1 ring-line transition-colors duration-200 peer-checked:bg-brand-600 peer-checked:text-white peer-checked:ring-brand-600 peer-focus-visible:outline-2 peer-focus-visible:outline-brand-600">
                {roleOf(r)} <span className="text-xs opacity-80">{hhmm(r.start_time)}~{hhmm(r.end_time)}</span>
              </span>
            </label>
          ))}
        </div>
        <p className="hint">담당자가 자리가 비면 이 역할을 제안할 수 있어요. 바꿀지는 내가 정해요.</p>
      </div>
      <div>
        <label className="label" htmlFor="idea">
          다른 일 제안 (선택)
        </label>
        <input id="idea" name="idea" className="input" maxLength={80} placeholder="예) 설치 끝나고 운영도 이어서 할 수 있어요" />
      </div>
    </div>
  )
}
