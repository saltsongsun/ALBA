// ✏️ 사용자 요청 2026-12-22 (새 파일 · #187): 관리자 공고 화면 위쪽 '한 행사 역할' 줄 + '＋ 역할 추가'
//   · 같은 행사(같은 회사 · 같은 행사명 · 역할 줄 있음)의 역할 공고를 칩으로 (역할 · 시간 · 확정 n/m) — 누르면 그 역할 공고로
//   · 지금 보는 역할은 진하게 · '＋ 역할 추가'를 누르면 이름·시간·시급·인원만 적는 작은 칸이 열림 (나머지는 이 공고 그대로 복사)
//   · 역할이 없는 공고엔 '＋ 역할 나누기' 한 줄만 (예전 공고 화면은 그대로) · 끝났거나 취소된 공고엔 추가 버튼 없음
//   · 움직임: 칩 0.25초 톡 · 열릴 때 0.25초 내려옴 · 움직임 줄이기면 없음
//   ✏️ 정기 개선 2026-12-23 11:35: 칩 바탕이 확정 비율만큼 차오름 (0.25초 · 다 차면 초록 · 움직임 줄이기면 바로) + 제목 줄 끝 '확정 7/12명' (예전: 숫자만)
import Link from 'next/link'
import { addRole } from '@/app/actions/roles'
import { SubmitButton } from '@/components/ui'
import { DayTimesMark } from '@/components/DayTimesNote' // ✏️ 정기 개선 2026-12-27 00:35: 날짜마다 시간이 다른 역할 표시 (새로 추가)
import RoleWage27 from '@/components/RoleWage27' // ✏️ 정기 개선 2026-12-30 21:35: 2027년 최저임금 미리 알림 (새 파일)
import { roleOf, ROLE_MAX, ROLE_SUGGEST } from '@/lib/roles'
import { hhmm } from '@/lib/time'
import { won } from '@/lib/format'
import type { Job } from '@/lib/types'

const payOf = (j: Job) => (j.pay_type === 'daily' ? `일급 ${won(j.daily_wage)}` : `시급 ${won(j.hourly_wage)}`)

export default function RoleStrip({ job, roles, counts, canAdd }: { job: Job; roles: Job[]; counts: Record<string, number>; canAdd: boolean }) {
  const mine = roleOf(job)
  const multi = roles.length >= 2
  if (!multi && !canAdd) return null
  const used = new Set(roles.map((r) => roleOf(r)))
  const suggest = ROLE_SUGGEST.filter((r) => !used.has(r)).slice(0, 4)
  // ✏️ 정기 개선 2026-12-23 11:35 (새로 추가): 행사 전체 확정 합계 (임시 저장 역할은 모집 전이라 뺌)
  const live = roles.filter((r) => r.status !== 'draft')
  const sumN = live.reduce((t, r) => t + Math.min(counts[r.id] ?? 0, r.headcount), 0)
  const sumH = live.reduce((t, r) => t + r.headcount, 0)
  return (
    <div className="mt-2" data-role-strip>
      {multi && (
        <>
          <p className="text-xs font-semibold text-mute">
            이 행사 역할 <b className="text-ink">{roles.length}개</b> · 역할마다 시간·급여·인원이 따로예요
            {/* ✏️ 정기 개선 2026-12-23 11:35 (새로 추가): 행사 전체 확정 합계 (모두 차면 초록 ✓) */}
            {sumH > 0 && (
              <span className={`whitespace-nowrap ${sumN >= sumH ? 'text-emerald-700' : ''}`} data-role-total={`${sumN}/${sumH}`}>
                {' '}· 확정 <b className="tabular-nums">{sumN}/{sumH}명</b>
                {sumN >= sumH && ' ✓'}
              </span>
            )}
          </p>
          <div className="mt-1 flex flex-wrap gap-1.5" role="list">
            {roles.map((r, i) => {
              const here = r.id === job.id
              const n = counts[r.id] ?? 0
              const pct = r.headcount > 0 ? Math.min(100, Math.round((n / r.headcount) * 100)) : 0 // ✏️ 정기 개선 2026-12-23 11:35 (새로 추가)
              return (
                <Link
                  key={r.id}
                  role="listitem"
                  href={`/admin/jobs/${r.id}`}
                  aria-current={here ? 'page' : undefined}
                  data-role-chip={roleOf(r) ?? ''}
                  // ✏️ 정기 개선 2026-12-23 11:35: relative isolate overflow-hidden 더함 (안쪽 채움 막대 · 예전: 없음)
                  className={`relative isolate inline-flex min-w-0 max-w-full items-center gap-1.5 overflow-hidden rounded-full border px-2.5 py-1 text-xs tabular-nums transition-colors duration-200 animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none ${
                    here ? 'border-ink bg-ink text-white' : 'border-line bg-white text-ink hover:border-ink'
                  } ${r.status === 'draft' ? 'border-dashed' : ''}`}
                  style={{ animationDelay: `${i * 40}ms` }}
                >
                  {/* ✏️ 정기 개선 2026-12-23 11:35 (새로 추가): 확정 비율만큼 바탕이 왼쪽부터 차오름 (0.25초 · 다 차면 초록 · 지금 보는 칩은 흰빛 · 움직임 줄이기면 바로) */}
                  {pct > 0 && (
                    <span
                      aria-hidden
                      data-role-fill={pct}
                      className={`absolute inset-y-0 left-0 -z-10 origin-left animate-[grow_0.25s_ease-out_both] motion-reduce:animate-none ${
                        here ? 'bg-white/20' : n >= r.headcount ? 'bg-emerald-100' : 'bg-sky-100'
                      }`}
                      style={{ width: `${pct}%`, animationDelay: `${120 + i * 40}ms` }}
                    />
                  )}
                  <b className="truncate">{roleOf(r)}</b>
                  <span className={here ? 'text-white/80' : 'text-mute'}>
                    {hhmm(r.start_time)}~{hhmm(r.end_time)}
                  </span>
                  {/* ✏️ 정기 개선 2026-12-27 00:35 (새로 더함): 날짜마다 시간이 다른 역할이면 짧은 칩 (없으면 안 보임) */}
                  <DayTimesMark job={r} short dark={here} className="px-1.5 text-[11px]" />
                  <span className={`font-semibold ${here ? 'text-white' : n >= r.headcount ? 'text-emerald-700' : 'text-sub'}`}>
                    {n}/{r.headcount}
                  </span>
                  {r.status === 'draft' && <span className={here ? 'text-white/80' : 'text-mute'}>· 임시</span>}
                </Link>
              )
            })}
          </div>
        </>
      )}
      {canAdd && (
        <details id="add-role" className="group mt-1.5 scroll-mt-24" data-add-role>
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 rounded-full px-1 py-0.5 text-sm font-semibold text-brand-700 before:hidden [&::-webkit-details-marker]:hidden">
            ＋ {mine ? '역할 추가 (같은 행사)' : '역할 나누기 (설치 · 운영처럼 따로 뽑기)'}
            <span aria-hidden className="text-xs transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none">
              ›
            </span>
          </summary>
          <form action={addRole.bind(null, job.id)} className="mt-2 grid gap-2 rounded-xl bg-bg p-3 animate-[slide-down_0.25s_var(--ease-spring)_both] motion-reduce:animate-none sm:grid-cols-2">
            <p className="text-xs text-sub sm:col-span-2">
              이 공고를 그대로 복사해 <b>역할만 다른 공고</b>를 하나 더 만들어요. 지원·확정·출퇴근·정산은 역할마다 따로예요.
            </p>
            {!mine && (
              <label className="block">
                <span className="label">지금 공고의 역할</span>
                <input name="base_role" className="input" required maxLength={ROLE_MAX} placeholder="예) 설치" list="role-add-suggest" data-base-role />
              </label>
            )}
            <label className="block">
              <span className="label">새 역할 이름</span>
              <input name="role" className="input" required maxLength={ROLE_MAX} placeholder={suggest[0] ? `예) ${suggest[0]}` : '예) 운영'} list="role-add-suggest" data-new-role />
            </label>
            <datalist id="role-add-suggest">
              {ROLE_SUGGEST.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="label">시작</span>
                <input name="role_start" type="time" className="input" required defaultValue={hhmm(job.start_time)} />
              </label>
              <label className="block">
                <span className="label">끝</span>
                <input name="role_end" type="time" className="input" required defaultValue={hhmm(job.end_time)} />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="label">{job.pay_type === 'daily' ? '일급 (원)' : '시급 (원)'}</span>
                <input name="role_wage" type="number" inputMode="numeric" min={0} step={10} className="input" required defaultValue={job.pay_type === 'daily' ? job.daily_wage : job.hourly_wage} />
              </label>
              <label className="block">
                <span className="label">인원</span>
                <input name="role_headcount" type="number" inputMode="numeric" min={1} max={999} className="input" required defaultValue={job.headcount} />
              </label>
            </div>
            {/* ✏️ 정기 개선 2026-12-30 21:35: 2027년 근무일이 있으면 적은 시급·일급을 바로 확인 + '…원으로 맞추기' (새로 추가 · 서버 확인·저장 규칙은 그대로) */}
            <RoleWage27
              rule={{
                pay_type: job.pay_type,
                hourly_wage: job.hourly_wage,
                daily_wage: job.daily_wage,
                break_mode: job.break_mode,
                break_minutes: job.break_minutes,
                round_unit: job.round_unit,
                early_clamp: job.early_clamp,
                start_time: job.start_time,
                end_time: job.end_time,
                day_times: job.day_times ?? null,
                premium_enabled: job.premium_enabled,
                allowance: job.allowance,
                tax_type: job.tax_type,
                employment_insurance: job.employment_insurance,
                conditions: job.conditions ?? null,
                start_date: job.start_date,
                end_date: job.end_date,
              }}
            />
            <p className="text-xs text-mute sm:col-span-2">
              지금: {hhmm(job.start_time)}~{hhmm(job.end_time)} · {payOf(job)} · {job.headcount}명 · 장소·서류·안내는 그대로 복사돼요
            </p>
            <SubmitButton className="btn-primary sm:col-span-2" pendingText="만드는 중…">
              역할 공고 만들기
            </SubmitButton>
          </form>
        </details>
      )}
    </div>
  )
}
