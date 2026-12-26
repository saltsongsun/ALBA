'use client'
// ✏️ 정기 개선 2026-12-25 02:35 (새 부품): 공고 화면 '하루 시간 띠' 위 '지금' 바늘
//   행사가 오늘 열리는 공고만 (시작일 ≤ 오늘 ≤ 끝날) · 지금 시각 자리에 세로 바늘 + 머리 점 — 근무 전·중·뒤가 띠에서 바로 보이게
//   서버 시각 대신 휴대폰 시각(한국 시간)으로 그림 · 1분마다 따라감 · 처음 나타날 때 0.25초 솟음 (움직임 줄이기면 바로·안 움직임)
//   화면을 읽어 주는 기능에는 '지금 HH:MM' 한 번만 (글자는 띠 아래 시각 줄과 겹치지 않게 따로 안 씀)
import { useEffect, useState } from 'react'

function kstNow() {
  const k = new Date(Date.now() + 9 * 3_600_000)
  return { date: k.toISOString().slice(0, 10), min: k.getUTCHours() * 60 + k.getUTCMinutes() }
}

export default function NowNeedle({ from, to }: { from: string; to: string }) {
  const [now, setNow] = useState<{ date: string; min: number } | null>(null)
  useEffect(() => {
    setNow(kstNow())
    const t = setInterval(() => setNow(kstNow()), 60_000)
    return () => clearInterval(t)
  }, [])
  if (!now || now.date < from || now.date > to) return null
  const hm = `${String(Math.floor(now.min / 60)).padStart(2, '0')}:${String(now.min % 60).padStart(2, '0')}`
  // 바늘 상자는 머리 점 폭(6px)으로 잡고 그 안에 2px 막대를 가운데 둠 — 점이 상자 밖으로 삐져나가지 않게
  // 맨 끝(00:00·23:59)에서도 띠 밖으로 3px 넘게 나가지 않게 3px 안쪽으로 묶음
  return (
    <span
      className="pointer-events-none absolute -top-2 -bottom-1 z-[1] w-1.5 -translate-x-1/2 transition-[left] duration-300 ease-out motion-reduce:transition-none"
      style={{ left: `clamp(3px, ${(now.min / 1440) * 100}%, calc(100% - 3px))` }}
      title={`지금 ${hm}`}
      data-now-needle={hm}
    >
      <span className="absolute top-0 left-0 block size-1.5 origin-bottom animate-[pop_0.25s_var(--ease-spring)_both] rounded-full bg-rose-500 motion-reduce:animate-none" />
      <span className="absolute top-1 bottom-0 left-1/2 block w-0.5 -translate-x-1/2 rounded-full bg-rose-500 shadow-[0_0_0_1.5px_white]" />
      <span className="sr-only">지금 {hm}</span>
    </span>
  )
}
