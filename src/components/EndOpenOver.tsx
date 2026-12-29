'use client'

// ✏️ 정기 개선 2026-12-29 18:35 (새 파일): 근무자 홈 '오늘 근무' 카드 — '행사 끝날 때까지' 공고가 예정 종료를 지났을 때 한 줄
//   예) '⏳ 예정 18:00 지남 · +1시간 5분' (내 근무의 종료 상자 '⏳ 예정 18:00 지남 · n 더 일하는 중'과 같은 말)
//   위 시간 줄이 360px에서 잘려 '(예정 18:00)'이 안 보일 수 있어서 예정 시각을 이 줄에 짧게 · 지난 시간은 잘리지 않게 따로
//   30초마다 다시 셈 · serverNow로 처음 그려서 서버·브라우저 화면이 같게 (StartCountdown과 같은 방식)
//   분이 바뀌면 숫자만 0.25초 톡 · 움직임 줄이기면 그대로
import { useEffect, useState } from 'react'
import { minutesText } from '@/lib/time'

export default function EndOpenOver({ end, endText, serverNow }: { end: string; endText: string; serverNow: number }) {
  const [now, setNow] = useState(serverNow)
  useEffect(() => {
    setNow(Date.now())
    const t = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(t)
  }, [])
  const past = Math.max(0, Math.floor((now - Date.parse(end)) / 60_000))
  return (
    <span className="mt-0.5 flex min-w-0 items-center text-xs font-bold text-white" data-end-open-line={past} title={`예정 종료 ${endText}가 지났어요 · 끝나면 근무 종료를 눌러 주세요`}>
      <span className="min-w-0 truncate" data-lg-wrap>
        ⏳ 예정 {endText} 지남
      </span>
      {past > 0 && (
        <span className="shrink-0 whitespace-pre">
          {' · '}
          <b key={past} className="inline-block animate-pop font-bold [animation-duration:250ms] motion-reduce:animate-none" data-end-open-past>
            +{minutesText(past)}
          </b>
        </span>
      )}
    </span>
  )
}
