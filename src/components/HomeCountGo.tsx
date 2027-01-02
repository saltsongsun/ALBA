'use client'

// ✏️ 정기 개선 2027-01-02 08:35 (새 파일): 회사 홈 '오늘 진행 행사' 카드의 '근무 중 n명 · 미출근 n명' 숫자 한 칸
//   카드 전체는 이미 출퇴근 탭으로 가는 링크라서 그 안에 링크를 또 넣을 수 없어요 → 숫자 칸만 눌렀을 때 카드 대신 '그 상태만' 화면으로 (?st= · 지난 회차 공고 위 숫자와 같은 주소)
//   1명 이상일 때만 누름 (점선 밑줄 + 누를 때 살짝 눌림 0.15초) / 0명이면 흐리게 (글자는 그대로) · 움직임 줄이기면 눌림 없음
//   숫자(LiveNumber)는 늘 같은 span 안에 있어서 0↔1로 바뀌어도 새로 그려지지 않아요 ('톡'이 그대로)
import type { KeyboardEvent, MouseEvent, ReactNode } from 'react'
import { useRouter } from 'next/navigation'

export default function HomeCountGo({ st, n, href, className = '', children }: { st: 'working' | 'absent'; n: number; href: string; className?: string; children: ReactNode }) {
  const router = useRouter()
  const go = n > 0
  const label = st === 'working' ? '근무 중' : '미출근'
  const open = (e: MouseEvent | KeyboardEvent) => {
    // 바깥 카드 링크(출퇴근 탭 전체)로 가지 않게 막고 그 상태만 보기로
    e.preventDefault()
    e.stopPropagation()
    router.push(href)
  }
  return (
    <span
      // ✏️ 숫자(LiveNumber)는 inline-block이라 밑줄이 안 이어져서 숫자에도 같은 점선 밑줄 ([&_[data-value]]) — 가운데 숫자만 빠져 보이던 것
      // ✏️ -mx-1 px-1 빼고 누를 때 바탕은 그림자(4px)로 — 음수 여백 때문에 칸 밖으로 4px 삐져나왔어요 (audit SPILL). 예전: '-mx-1 inline-block rounded-lg px-1 … active:bg-bg'
      className={`inline-block rounded-md transition duration-150 motion-reduce:transition-none ${go ? 'cursor-pointer underline decoration-dotted underline-offset-4 [&_[data-value]]:underline [&_[data-value]]:decoration-dotted [&_[data-value]]:underline-offset-4 active:scale-95 active:bg-bg active:shadow-[0_0_0_4px_var(--color-bg)] motion-reduce:active:scale-100' : 'opacity-45'} ${className}`}
      role={go ? 'link' : undefined}
      tabIndex={go ? 0 : undefined}
      aria-label={go ? `${label} ${n}명만 보기` : undefined}
      data-home-count={go ? st : undefined}
      data-home-count-zero={go ? undefined : st}
      onClick={go ? open : undefined}
      onKeyDown={go ? (e) => { if (e.key === 'Enter' || e.key === ' ') open(e) } : undefined}
    >
      {children}
    </span>
  )
}
