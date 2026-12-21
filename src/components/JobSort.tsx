'use client'
// ✏️ 정기 개선 2026-12-21 01:35 (새 파일): 홈 공고 정렬 '날짜순 · 💰 일당순'
//   누르면 손잡이(진한 칸)가 바로 옮겨 가고 (0.2초 · 동작 줄이기면 바로), 목록은 서버에서 새로 정렬해 옴
//   링크라서 주소(?sort=pay)를 그대로 공유할 수 있음 · 다른 거르기(날짜·지역 …)는 그대로
import Link from 'next/link'
import { useState } from 'react'

type Sort = 'pay' | null

export default function JobSort({ on, dateHref, payHref }: { on: Sort; dateHref: string; payHref: string }) {
  // 누른 쪽을 먼저 보여 줌 (서버 답이 오기 전에도 손잡이가 움직이게) — 서버 값이 바뀌면 그 값을 따름
  const [tap, setTap] = useState<{ v: Sort; at: Sort } | null>(null)
  const pick: Sort = tap && tap.at === on ? tap.v : on
  const opts = [
    [null, '날짜순', dateHref],
    ['pay', '💰 일당순', payHref],
  ] as const
  return (
    <div
      role="group"
      aria-label="공고 정렬"
      // 제목(h2#jobs) 바로 앞에 놓고 오른쪽으로 띄움 → 제목과 같은 줄 (높이 28px = 제목 한 줄 높이라 아래 칩 줄을 밀지 않음)
      className="relative float-right ml-2 grid grid-cols-2 rounded-full bg-white p-0.5 text-xs font-semibold ring-1 ring-line"
      data-job-sort={on ?? 'date'}
    >
      <span
        aria-hidden
        className={`absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-ink transition-transform duration-200 ease-out motion-reduce:transition-none ${
          pick === 'pay' ? 'translate-x-full' : ''
        }`}
        data-job-sort-thumb
      />
      {opts.map(([v, label, href]) => (
        <Link
          key={label}
          href={href}
          scroll={false}
          aria-pressed={pick === v}
          onClick={() => setTap({ v, at: on })}
          data-sort-opt={v ?? 'date'}
          data-track={`홈 정렬: ${label}`}
          className={`relative z-10 rounded-full px-2.5 py-1 text-center whitespace-nowrap transition-colors duration-200 active:scale-95 motion-reduce:transition-none ${
            pick === v ? 'text-white' : 'text-sub'
          }`}
        >
          {label}
        </Link>
      ))}
    </div>
  )
}
