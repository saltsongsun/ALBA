// 정기 개선 2026-12-30 13:35 새 파일
'use client'
// 주소 칸에 번지·건물 번호(숫자)가 없으면 바로 아래 한 줄 (막지는 않음 · 서버 그대로)
// 회사 주소는 근로계약서·임금명세서·근무확인서에, 근무자 주소는 계약서 {{주소}} 칸에 적힌 그대로 들어가서
// '서울'처럼 짧게 적으면 서류가 불완전해지는 실수를 막으려고. 같은 form의 name 칸을 봄 (HolderHint와 같은 방식)
// 움직임: 안내 pop 0.2초 · 안내가 떴다가 숫자를 적으면 '✓ 번호까지 적었어요' pop 0.25초 (3초 뒤 사라짐) · 움직임 줄이기면 모두 없음

import { useEffect, useRef, useState } from 'react'
import { addrLacksNumber } from '@/lib/addrNum'

const COPY = {
  company: { title: '번지·건물 번호가 없어요', line: '근로계약서·임금명세서에 이 주소 그대로 들어가요' },
  worker: { title: '동·번지까지 적어 주세요', line: '계약서에 이 주소 그대로 들어가요' },
} as const

export default function AddrHint({ name, kind, className = '' }: { name: string; kind: keyof typeof COPY; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [bad, setBad] = useState(false)
  const [fixed, setFixed] = useState(false)
  const wasBad = useRef(false)
  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!form) return
    let t: ReturnType<typeof setTimeout> | undefined
    const check = () => {
      const v = (form.elements.namedItem(name) as HTMLInputElement | null)?.value
      const now = addrLacksNumber(v)
      setBad(now)
      if (now) {
        wasBad.current = true
        setFixed(false)
      } else if (wasBad.current && (v ?? '').trim()) {
        // 안내를 본 뒤 번호를 적었을 때만 한 번 (처음부터 번호가 있던 주소는 아무것도 안 보임)
        wasBad.current = false
        setFixed(true)
        clearTimeout(t)
        t = setTimeout(() => setFixed(false), 3000)
      } else if (!(v ?? '').trim()) {
        // 빈 칸이면 아무것도 안 보임
        wasBad.current = false
        setFixed(false)
      }
      // 번호가 있는 채로 더 적는 중이면 ✓ 줄은 그대로 두고 3초 뒤 저절로 사라짐
    }
    check()
    form.addEventListener('input', check)
    return () => {
      form.removeEventListener('input', check)
      clearTimeout(t)
    }
  }, [name])
  const c = COPY[kind]
  return (
    <span ref={ref} aria-live="polite" className={`block empty:hidden ${className}`} data-addr-hint={name}>
      {bad && (
        <span className="block animate-pop rounded-xl bg-amber-50 px-3 py-1.5 text-xs break-keep text-amber-900 [animation-duration:200ms] motion-reduce:animate-none" data-addr-nonum>
          {/* 제목 줄 오른쪽에 짧은 예시 (두 줄로 끝 · 360px에서 '예)'만 끝에 남지 않게 한 덩어리) */}
          <span className="flex items-baseline justify-between gap-2">
            <b className="font-semibold">{c.title}</b>
            <span className="shrink-0 whitespace-nowrap text-amber-700" data-addr-ex>예) 남강로 123</span>
          </span>
          <span className="block">{c.line}</span>
        </span>
      )}
      {fixed && (
        <span className="block animate-pop rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none" data-addr-fixed>
          ✓ 번호까지 적었어요
        </span>
      )}
    </span>
  )
}
