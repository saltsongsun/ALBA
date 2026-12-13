'use client'

// ✏️ 정기 개선 2026-12-13 10:35: 새 부품 — '내 회사 n곳 한눈에'의 '설정 보기' 버튼 (그 회사 설정 화면으로 바꾸기)
// 아래 회사 설정에 저장하지 않은 내용이 있으면 위 회사 고르기와 똑같이 한 번 멈추고 알림 → 4초 안에 다시 누르면 바꿈
// 누를 때 0.15초 살짝 눌림 (움직임 줄이기면 없음)
import { useRef } from 'react'
import { companyParts } from '@/components/CompanyMark'

/** form: 회사 id를 실어 보내는 빈 폼의 id (MyCompanies 안에 한 번만 둠) */
export default function MyCompanySwitch({ id, name, form }: { id: string; name: string; form: string }) {
  const armedUntil = useRef(0)
  return (
    <button
      type="submit"
      form={form}
      name="company"
      value={id}
      aria-label={`${companyParts(name).core.trim()} 설정 보기`}
      onClick={(e) => {
        if (document.documentElement.dataset.unsavedForm === '1' && Date.now() > armedUntil.current) {
          e.preventDefault()
          armedUntil.current = Date.now() + 4000
          window.dispatchEvent(new Event('unsaved:switch'))
        }
      }}
      className="tap shrink-0 rounded-full border border-line bg-white px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-brand-700 transition duration-150 hover:border-brand-500 active:scale-95 motion-reduce:transition-none"
      data-my-co-switch={id}
    >
      설정 보기 ›
    </button>
  )
}
