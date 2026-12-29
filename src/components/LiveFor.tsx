'use client'

// ✏️ 정기 개선 2026-12-29 15:35 (새 부품): 오늘 근무 중인 근무 — 시작한 지 얼마나 됐는지 'n시간 n분째' (30초마다 다시 셈)
//   '지난 근무' 카드의 '끝나면 계산돼요'(맨 위 합계 칸 '오늘 근무는 끝나면 더해져요'와 같은 말) 자리에 씀 — 같은 말 두 번 대신 새 정보 하나
//   처음엔 서버가 센 시각으로 그려 서버·브라우저 화면이 같게 · 분이 바뀌면 숫자만 0.25초 톡 · 움직임 줄이기면 톡 없음
//   시작 시각은 화면의 '날짜별 기록'과 같은 값 (담당자가 고친 시각이 있으면 그 시각) · 계산 규칙은 건드리지 않음 (보여 주기만)
import { useEffect, useState } from 'react'

export function liveForText(fromMs: number, now: number): string {
  const min = Math.max(0, Math.floor((now - fromMs) / 60_000))
  if (min < 1) return '방금 시작'
  const h = Math.floor(min / 60)
  return h ? `${h}시간 ${min % 60}분째` : `${min}분째`
}

export default function LiveFor({ from, serverNow, className = '' }: { from: string; serverNow: number; className?: string }) {
  const start = Date.parse(from)
  const [now, setNow] = useState(serverNow)
  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  if (!Number.isFinite(start)) return null
  const text = liveForText(start, now)
  return (
    <span key={text} className={`inline-block animate-pop tabular-nums [animation-duration:250ms] motion-reduce:animate-none ${className}`} data-live-for>
      {text}
    </span>
  )
}
