'use client'

// ✏️ 정기 개선 2026-12-20 04:35 — 새 파일: 오늘 근무 시간 막대 (시작 ─ 지금 점 ─ 끝)
//   관리자 홈 '오늘 진행 행사' 카드 · 공고 목록 '내 다른 회사 · 행사' 줄에서, 근무가 얼마나 지났고 끝까지 얼마나 남았는지 한눈에
//   - 시작·끝 시각은 서버가 정한 그대로 받음 (밤샘 근무는 다음 날 끝나는 시각 · 근무 시간 계산 규칙은 그대로) · 30초마다 점이 움직임
//   - 처음 보일 때 채운 부분이 0.25초 왼쪽부터 차오르고 점이 톡 · 그 뒤 값이 바뀌면 0.3초 부드럽게 · 움직임 줄이기면 모두 없음
//   - 글자: 왼쪽 '09:00' · 오른쪽 '종료까지 3시간 20분 · 18:00' (끝나면 '18:00 끝') · compact면 막대만 (줄 안에 시간이 이미 있을 때)
//   - 보여 주기만 (저장·출퇴근 규칙은 그대로)
import { useEffect, useState } from 'react'
import { minutesText } from '@/lib/time'

export default function DayTrack({
  startAt,
  endAt,
  start,
  end,
  serverNow,
  compact = false,
  className = '',
}: {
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
  return (
    <span className={`block ${className}`} data-day-track={state}>
      <span className="relative block h-1 rounded-full bg-bg" aria-hidden>
        <span
          className={`absolute inset-y-0 left-0 origin-left animate-[grow_0.25s_ease-out_both] rounded-full transition-[width] duration-300 ease-out motion-reduce:animate-none motion-reduce:transition-none ${
            state === 'over' ? 'bg-gray-300' : 'bg-brand-300'
          }`}
          style={{ width: `${pct}%` }}
        />
        {state === 'live' && (
          <span
            className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-300 ease-out motion-reduce:transition-none"
            style={{ left: `${pct}%` }}
          >
            {/* 색·테두리는 안쪽 점에 (바깥은 자리 잡기만 · 톡 커지는 움직임이 보이게) */}
            <span className="block size-full animate-[pop_0.25s_var(--ease-spring)_0.2s_both] rounded-full bg-brand-600 ring-2 ring-white motion-reduce:animate-none" />
          </span>
        )}
      </span>
      {compact ? (
        <span className="sr-only">{state === 'live' ? `종료까지 ${minutesText(left)}` : state === 'over' ? `${end} 끝` : `${start} 시작`}</span>
      ) : (
        <span className="mt-1 flex items-baseline justify-between gap-2 text-[11px] text-mute tabular-nums">
          <span className="shrink-0">{start}</span>
          <span className="min-w-0 truncate text-right" data-day-track-left>
            {state === 'live' ? (
              <>
                종료까지 <b className="font-semibold text-sub">{minutesText(left)}</b> · {end}
              </>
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
