'use client'

// ✏️ 정기 개선 2026-12-20 04:35 — 새 파일: 오늘 근무 시간 막대 (시작 ─ 지금 점 ─ 끝)
//   관리자 홈 '오늘 진행 행사' 카드 · 공고 목록 '내 다른 회사 · 행사' 줄에서, 근무가 얼마나 지났고 끝까지 얼마나 남았는지 한눈에
//   - 시작·끝 시각은 서버가 정한 그대로 받음 (밤샘 근무는 다음 날 끝나는 시각 · 근무 시간 계산 규칙은 그대로) · 30초마다 점이 움직임
//   - 처음 보일 때 채운 부분이 0.25초 왼쪽부터 차오르고 점이 톡 · 그 뒤 값이 바뀌면 0.3초 부드럽게 · 움직임 줄이기면 모두 없음
//   - 글자: 왼쪽 '09:00' · 오른쪽 '종료까지 3시간 20분 · 18:00' (끝나면 '18:00 끝') · compact면 막대만 (줄 안에 시간이 이미 있을 때)
//   - 보여 주기만 (저장·출퇴근 규칙은 그대로)
import { useEffect, useState } from 'react'
import { minutesText } from '@/lib/time'
import type { BreakAt } from '@/lib/breakAt' // ✏️ 정기 개선 2026-12-24 00:35 (새로 더함): 쉬는 시간 칸

export default function DayTrack({
  startAt,
  endAt,
  start,
  end,
  serverNow,
  compact = false,
  className = '',
  brk = null,
  endOpen = false,
}: {
  /**
   * ✏️ 정기 개선 2026-12-29 17:35 (새로 추가): '행사 끝날 때까지' 공고 (끝 시각은 예정일 뿐)
   * 근무 중 오른쪽 글 앞에 '예정 ' · 예정 시각이 지나도 채운 막대를 회색으로 바꾸지 않고 '⏳ 예정 18:00 지남 · +n분' (행사가 아직 이어지는 중일 수 있어서)
   * 예전: 이런 공고도 '18:00 끝' 회색 · 없으면(false) 예전과 똑같음
   */
  endOpen?: boolean
  /**
   * ✏️ 정기 개선 2026-12-24 00:35 (새로 추가): 공고에 적힌 휴게 시간 (서버가 그날 시각으로 바꿔 줌 · 근무 시간 안일 때만)
   * 막대 위에 주황 칸 (0.25초 왼쪽부터 차오름) · 가운데 글 — 쉬는 중 '☕ 쉬는 중 · 13:00까지' / 쉬기 전 '☕ 휴게 12:00~13:00' (양쪽 '시작'·'종료까지' 글은 그대로)
   * 예전: 휴게 표시 없이 시작 ─ 지금 ─ 끝만 · 없으면(null) 예전과 똑같음
   */
  brk?: BreakAt | null
  /** 그날 시작 시각 (ISO) */
  startAt: string
  /** 그날 끝 시각 (ISO · 밤샘이면 다음 날) */
  endAt: string
  /** 글자로 보일 시작·끝 'HH:MM' (서버가 KST로 만든 글자 · 브라우저 시간대와 상관없이 같게) */
  start: string
  end: string
  serverNow: number
  compact?: boolean
  className?: string
}) {
  const [now, setNow] = useState(serverNow)
  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  const s = Date.parse(startAt)
  const e = Date.parse(endAt)
  const span = Math.max(1, e - s)
  const pct = Math.min(100, Math.max(0, ((now - s) / span) * 100))
  const state = now >= e ? 'over' : now < s ? 'before' : 'live'
  const left = Math.max(0, Math.ceil((e - now) / 60_000))
  // ✏️ 정기 개선 2026-12-29 17:35 (새로 추가): 예정 시각이 지난 뒤 흐른 분 ('행사 끝날 때까지' 공고만 씀)
  const past = Math.max(0, Math.floor((now - e) / 60_000))
  // ✏️ 정기 개선 2026-12-24 00:35 (새로 추가): 쉬는 시간 칸의 자리 · 지금 쉬는 중인지 (근무 중일 때만)
  const bs = brk ? Date.parse(brk.startAt) : 0
  const be = brk ? Date.parse(brk.endAt) : 0
  const brkLeft = brk ? Math.min(100, Math.max(0, ((bs - s) / span) * 100)) : 0
  const brkWidth = brk ? Math.max(0, Math.min(100, ((be - s) / span) * 100) - brkLeft) : 0
  const brkNow = !!brk && state === 'live' && now >= bs && now < be
  const brkSoon = !!brk && state === 'live' && now < bs
  return (
    // ✏️ 정기 개선 2026-12-29 17:35: data-day-track-end-open 더함 ('행사 끝날 때까지' 공고일 때만) — 예전: data-day-track만
    <span className={`block ${className}`} data-day-track={state} data-day-track-end-open={endOpen ? '' : undefined}>
      <span className="relative block h-1 rounded-full bg-bg" aria-hidden>
        <span
          className={`absolute inset-y-0 left-0 origin-left animate-[grow_0.25s_ease-out_both] rounded-full transition-[width] duration-300 ease-out motion-reduce:animate-none motion-reduce:transition-none ${
            // ✏️ 정기 개선 2026-12-29 17:35: '행사 끝날 때까지' 공고는 예정 시각이 지나도 brand 색 그대로 (예전: 끝나면 회색)
            state === 'over' && !endOpen ? 'bg-gray-300' : 'bg-brand-300'
          }`}
          style={{ width: `${pct}%` }}
        />
        {state === 'live' && (
          // ✏️ 정기 개선 2026-12-24 00:35: z-[1] 더함 (뒤에 그리는 쉬는 시간 칸보다 점이 위에 보이게) — 예전: z-index 없음
          <span
            className="absolute top-1/2 z-[1] size-2.5 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-300 ease-out motion-reduce:transition-none"
            // ✏️ 정기 개선 2026-12-27 08:35: 점 가운데를 양 끝에서 5px(점 반지름) 안쪽으로 잡아 둠 — 끝나기 직전·막 시작했을 때 점 반쪽이 막대 밖(360px 화면 오른쪽)으로 삐져나오던 것 고침 (예전: left `${pct}%` 그대로)
            style={{ left: `clamp(5px, ${pct}%, calc(100% - 5px))` }}
          >
            {/* 색·테두리는 안쪽 점에 (바깥은 자리 잡기만 · 톡 커지는 움직임이 보이게) */}
            <span className="block size-full animate-[pop_0.25s_var(--ease-spring)_0.2s_both] rounded-full bg-brand-600 ring-2 ring-white motion-reduce:animate-none" />
          </span>
        )}
        {/* ✏️ 정기 개선 2026-12-24 00:35 (새로 추가): 쉬는 시간 칸 — 막대 안 맨 뒤에 그림 (채운 막대·지금 점 순서는 예전 그대로) · 주황 반투명 (채운 부분 위에서도 보이게) · 0.25초 차오름 · 움직임 줄이기면 없음 */}
        {brk && brkWidth > 0 && (
          <span
            className={`absolute inset-y-0 origin-left animate-[grow_0.25s_ease-out_0.1s_both] rounded-full motion-reduce:animate-none ${brkNow ? 'bg-amber-500' : 'bg-amber-400/70'}`}
            style={{ left: `${brkLeft}%`, width: `${brkWidth}%` }}
            data-day-track-break={brkNow ? 'now' : brkSoon ? 'soon' : 'done'}
          />
        )}
      </span>
      {compact ? (
        // ✏️ 정기 개선 2026-12-24 00:35: 쉬는 중이면 끝에 ' · 쉬는 시간 · 13:00까지' 를 더함 (앞 글은 예전 그대로) — 예전: '종료까지 …' 만
        // ✏️ 정기 개선 2026-12-29 17:35: '행사 끝날 때까지' 공고는 '예정 종료까지 …' / '예정 18:00 지남' (예전: '종료까지 …' / '18:00 끝')
        <span className="sr-only">{state === 'live' ? `${endOpen ? '예정 ' : ''}종료까지 ${minutesText(left)}` : state === 'over' ? (endOpen ? `예정 ${end} 지남` : `${end} 끝`) : `${start} 시작`}{brkNow ? ` · 쉬는 시간 · ${brk!.end}까지` : ''}</span>
      ) : (
        <span className="mt-1 flex items-baseline justify-between gap-2 text-[11px] text-mute tabular-nums">
          <span className="shrink-0">{start}</span>
          {/* ✏️ 정기 개선 2026-12-24 00:35 (새로 추가): 가운데 휴게 글 — 쉬기 전 '☕ 휴게 12:00~13:00' / 쉬는 중 '☕ 쉬는 중 · 13:00까지' (굵게)
              좁으면 이 글자부터 줄어듦 · 0.25초 톡 · 양쪽 '시작'·'종료까지' 글은 예전 그대로 */}
          {(brkSoon || brkNow) && (
            <span
              key={brkNow ? 'now' : 'soon'}
              className={`min-w-0 shrink-[4] animate-pop truncate text-amber-700 [animation-duration:250ms] motion-reduce:animate-none ${brkNow ? 'font-bold' : 'font-semibold'}`}
              data-day-track-break-label={brkNow ? 'now' : 'soon'}
            >
              {brkNow ? `☕ 쉬는 중 · ${brk!.end}까지` : `☕ 휴게 ${brk!.start}~${brk!.end}`}
            </span>
          )}
          <span className="min-w-0 truncate text-right" data-day-track-left>
            {state === 'live' ? (
              <>
                {/* ✏️ 정기 개선 2026-12-29 17:35: '행사 끝날 때까지' 공고면 앞에 '예정 ' (예전: '종료까지 …' 만) */}
                {endOpen && <span data-day-track-end-open-left>예정 </span>}종료까지 <b className="font-semibold text-sub">{minutesText(left)}</b> · {end}
              </>
            ) : state === 'over' && endOpen ? (
              // ✏️ 정기 개선 2026-12-29 17:35 (새로 추가): '행사 끝날 때까지' 공고 — '⏳ 예정 18:00 지남 · +n분' (brand 글 · 1분마다 +n 0.25초 톡 · 움직임 줄이기면 없음)
              <span className="font-semibold text-brand-700" data-day-track-end-open-over>
                ⏳ 예정 {end} 지남
                {past > 0 && (
                  <>
                    {' · '}
                    <b key={past} className="inline-block animate-pop font-semibold [animation-duration:250ms] motion-reduce:animate-none">
                      +{minutesText(past)}
                    </b>
                  </>
                )}
              </span>
            ) : state === 'over' ? (
              `${end} 끝`
            ) : (
              end
            )}
          </span>
        </span>
      )}
    </span>
  )
}
