'use client'

// ✏️ 정기 개선 2026-12-12 05:35: 여러 날 행사 '근무 가능한 날 바꾸기 / 이날은 못 가요' 폼을 이 부품으로 옮김 · 새 파일
// (예전: 공고 화면 안에 체크 칩 + 사유 칸 + '바꾼 날로 저장' 버튼만 — 누른 뒤에야 서버가 '바뀐 날이 없어요' 등으로 돌려보냄)
// - 누르는 대로 '빼는 날 · 더하는 날 · 남는 날'을 바로 보여 줌 → 저장 전에 무엇이 바뀌는지 확인
// - 바뀐 게 없거나 남는 날이 없으면 보내지 않고 그 줄을 살짝 흔듦 (서버와 같은 말 · 서버 확인은 그대로)
// - 확정 근무에서 체크를 푼 날은 빨간 줄 긋기 칩, 지원 중에 새로 고른 날은 ✓가 톡 (0.2초 · 움직임 줄이기면 없음)

import { useState } from 'react'
import { haptic, SubmitButton } from '@/components/ui'
import DayChipLabel from '@/components/DayChipLabel'
import { fmtDate } from '@/lib/time'
import { openFold } from '@/components/CancelWork' // ✏️ 정기 개선 2026-12-12 08:35: 새로 추가 (남은 날이 없으면 '취소 칸 열기')

/** 날짜 여러 개를 짧게: '12/13(토), 12/14(일)' · 셋 넘으면 '12/13(토) 외 2일' (ApplyDays와 같은 모양) */
function daysText(ds: string[]) {
  const l = ds.map(fmtDate)
  return l.length > 2 ? `${l[0]} 외 ${l.length - 1}일` : l.join(', ')
}

export default function DateChange({
  action,
  dates,
  mine,
  today,
  approved,
  skip,
  toCancel,
  worked,
  seats,
}: {
  action: (form: FormData) => void | Promise<void>
  /** 행사 모든 날 */
  dates: string[]
  /** 지금 내가 가능한 날 (지원서에 고른 날 · 없으면 모든 날) */
  mine: string[]
  /** 오늘 (한국 날짜) */
  today: string
  approved: boolean
  /** ✏️ 정기 개선 2026-12-12 08:35: '못 가요'로 온 날 (?skip=날짜) — 처음부터 체크를 풀어 둠 (새로 추가) */
  skip?: string
  /** ✏️ 정기 개선 2026-12-12 08:35: 이 화면에 '근무를 못 하게 됐어요'(확정 근무 취소) 칸이 있음 → 남은 날을 다 빼면 그 칸을 여는 버튼 (새로 추가) */
  toCancel?: boolean
  /** ✏️ 사용자 요청 2026-12-13 (2) "첫날은 왔는데 둘째날에는 아파서 못온경우도": 확정 근무에서 이미 일한 지난 날이 있음 → 남은 날을 모두 빼도 됨 (서버도 같은 기준 · 새로 추가) */
  worked?: boolean
  /** ✏️ 정기 개선 2026-12-14 10:35 — 새로 추가: 지원하고 기다리는 여러 날 근무에서 날마다 남은 자리 (확정 인원이 다 찬 행사 · 인원 공개 공고만 · 지원 칸 ApplyDays와 같은 숫자) */
  seats?: Record<string, number>
}) {
  // ✏️ 정기 개선 2026-12-12 08:35: skip 날은 처음부터 뺀 채로 — 예전: dates.filter((d) => mine.includes(d))
  const [picked, setPicked] = useState<string[]>(dates.filter((d) => mine.includes(d) && d !== skip))
  const [shake, setShake] = useState(0)
  const live = dates.filter((d) => d >= today)
  const removed = live.filter((d) => mine.includes(d) && !picked.includes(d))
  const added = live.filter((d) => !mine.includes(d) && picked.includes(d))
  const left = live.filter((d) => picked.includes(d))
  // ✏️ 사용자 요청 2026-12-13 (2): 일한 날이 있는 확정 근무는 남은 날을 모두 빼도 'changed' — 예전: 남는 날이 없으면 언제나 'empty'
  const state = !left.length && !(approved && worked && removed.length) ? 'empty' : added.length || removed.length ? 'changed' : 'same'
  // ✏️ 정기 개선 2026-12-14 10:35 — 새로 추가: 자리가 다 찬 날을 골라 두었는데 자리 남은 날이 있으면 한 줄 + '자리 남은 날만' (지원 칸 ApplyDays와 같은 말 · 고르는 건 막지 않음)
  const fullPicked = seats ? live.filter((d) => seats[d] === 0 && picked.includes(d)) : []
  const seatFree = seats ? live.filter((d) => (seats[d] ?? 0) > 0) : []
  const toggle = (d: string) => setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]))
  const block = () => {
    haptic([10, 40, 10])
    setShake((n) => n + 1)
  }
  return (
    <form action={action} className="mt-2 space-y-3 rounded-xl bg-bg p-3" data-date-change>
      <p className="text-sub">
        {approved ? '못 오는 날의 체크를 풀고 저장하면 담당자에게 바로 알림이 가요. 확정된 뒤에는 날을 더할 수 없어요.' : '확정되기 전에는 자유롭게 바꿀 수 있어요.'}
      </p>
      <div className="flex flex-wrap gap-2">
        {dates.map((d) => {
          const locked = d < today || (approved && !mine.includes(d))
          const on = picked.includes(d)
          const off = !on && !locked && mine.includes(d) // 원래 가능했는데 이번에 뺀 날
          const fresh = on && !mine.includes(d) // 원래 없었는데 이번에 더한 날
          return (
            <label key={d} className={locked ? 'opacity-40' : 'cursor-pointer'} data-dc-day={d} data-dc-state={off ? 'off' : fresh ? 'add' : on ? 'on' : 'none'}>
              <input type="checkbox" name="dates" value={d} checked={on} disabled={locked} onChange={() => toggle(d)} className="peer sr-only" />
              <span
                className={`inline-flex items-center gap-0.5 rounded-xl border px-3 py-2 text-sm font-semibold transition duration-150 select-none active:scale-95 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-300 ${
                  on
                    ? 'border-brand-500 bg-brand-50 text-brand-700'
                    : off
                      ? approved
                        ? 'border-rose-300 bg-rose-50 text-rose-700 line-through decoration-rose-400 decoration-2'
                        : 'border-line bg-white text-mute line-through decoration-1'
                      : 'border-line bg-white text-mute'
                }`}
              >
                {fresh && (
                  <span aria-hidden className="animate-pop text-[11px] [animation-duration:200ms] motion-reduce:animate-none" data-dc-check>
                    ✓
                  </span>
                )}
                <DayChipLabel value={d} label={fmtDate(d)} />
                {/* ✏️ 정기 개선 2026-12-14 10:35 — 새로 추가: 그날 남은 자리 'n자리'(파랑) / '다 참'(흐리게) — ApplyDays 칩과 같은 모양 */}
                {seats && !locked && seats[d] !== undefined && (
                  <span className={`ml-1 inline-block text-[11px] ${seats[d] > 0 ? 'font-bold text-brand-600' : 'font-medium text-mute'}`} data-dc-seats={seats[d]}>
                    {seats[d] > 0 ? `${seats[d]}자리` : '다 참'}
                  </span>
                )}
              </span>
            </label>
          )
        })}
      </div>
      {/* ✏️ 정기 개선 2026-12-14 10:35 — 새로 추가: 다 찬 날을 골라 두었을 때 한 줄 + '자리 남은 날만' (톡 0.25초 · 움직임 줄이기면 바로) */}
      {fullPicked.length > 0 && seatFree.length > 0 && (
        <p
          key={fullPicked.join()}
          className="flex animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-2 text-xs font-semibold text-sub motion-reduce:animate-none"
          data-dc-seat-full={fullPicked.length}
        >
          <span className="min-w-0 flex-1">{daysText(fullPicked)} 자리가 다 찼어요</span>
          <button
            type="button"
            onClick={() => setPicked(seatFree)}
            className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 whitespace-nowrap text-brand-700 ring-1 ring-brand-100 transition duration-150 active:scale-95"
            data-dc-seat-pick
          >
            자리 남은 날만
          </button>
        </p>
      )}
      {/* 바뀌는 것 한눈에: 바뀔 때마다 톡 (0.2초), 막힐 때는 흔들림 (0.25초) · 움직임 줄이기면 둘 다 없음 */}
      <div
        key={`${state}-${removed.join()}-${added.join()}-${shake}`}
        className={`rounded-lg text-xs leading-relaxed motion-reduce:animate-none ${
          shake && state !== 'changed' ? 'animate-shake [animation-duration:250ms]' : state === 'changed' ? 'animate-pop [animation-duration:200ms]' : ''
        }`}
        data-dc-summary={state}
        role="status"
      >
        {state === 'same' && <p className={shake ? 'font-semibold text-amber-800' : 'text-mute'}>{shake ? '바뀐 날이 없어요 · ' : ''}{approved ? '못 오는 날을 눌러 체크를 풀어 주세요' : '날짜를 눌러 고르거나 빼 주세요'}</p>}
        {state === 'empty' && (
          <p className="font-semibold text-rose-600" data-dc-empty>
            {approved ? '남은 날을 모두 빼려면 아래 ‘근무를 못 하게 됐어요’로 취소해 주세요.' : '근무 가능한 날을 하나 이상 골라 주세요.'}
          </p>
        )}
        {/* ✏️ 정기 개선 2026-12-12 08:35: 확정 근무에서 남은 날을 다 뺐을 때 바로 그 취소 칸으로 (이 칸은 닫고 열어서 테두리 표시) — 새로 추가 */}
        {state === 'empty' && approved && toCancel && (
          <button type="button" onClick={() => openFold('cant', 'change-dates')} className="mt-1 inline-flex min-h-9 items-center font-bold text-brand-700 active:opacity-60" data-dc-to-cancel>
            ‘근무를 못 하게 됐어요’ 열기 ›
          </button>
        )}
        {state === 'changed' && (
          <div className="space-y-0.5">
            {removed.length > 0 && (
              <p className={`font-semibold ${approved ? 'text-rose-700' : 'text-sub'}`} data-dc-removed>
                <span className={`inline-block rounded px-1 py-px text-[11px] ${approved ? 'bg-rose-100' : 'bg-line/60'}`}>빼는 날 {removed.length}일</span>{' '}
                {daysText(removed)}
              </p>
            )}
            {added.length > 0 && (
              <p className="font-semibold text-brand-700" data-dc-added>
                <span className="inline-block rounded bg-brand-100 px-1 py-px text-[11px]">더하는 날 {added.length}일</span>{' '}
                {daysText(added)}
              </p>
            )}
            <p className="text-sub" data-dc-left>
              {/* ✏️ 사용자 요청 2026-12-13 (2): 남는 날이 없으면 '이미 일한 날은 그대로예요' (예전: 날짜 목록만) */}
              {approved ? '남는 근무일' : '가능한 날'} <b className="text-ink">{left.length}일</b> · {left.length ? daysText(left) : '이미 일한 날은 그대로예요'}
            </p>
            {approved && <p className="text-mute">저장하면 담당자에게 바로 알림이 가요</p>}
          </div>
        )}
      </div>
      {approved && <input name="reason" maxLength={100} className="input bg-white text-sm" placeholder="사유 (선택) 예: 둘째 날 학교 일정" />}
      {state === 'changed' ? (
        <SubmitButton className="btn-primary w-full" pendingText="저장 중…">
          바꾼 날로 저장
        </SubmitButton>
      ) : (
        // 보낼 게 없을 때: 버튼은 그대로 보이되 흐리게, 누르면 위 줄을 흔들어 이유를 보여 줌 (서버로 보내지 않음)
        <button type="button" onClick={block} className="btn-primary w-full opacity-50" data-dc-blocked>
          바꾼 날로 저장
        </button>
      )}
    </form>
  )
}
