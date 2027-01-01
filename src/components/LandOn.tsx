'use client'

// ✏️ 정기 개선 2027-01-02 01:35 새 파일: 회사를 바꾸며 넘어온 화면에서 그 칸까지 바로 내려가 한 번 반짝임
//   (회사 바꾸기(switchCompany)는 주소 끝 #이름을 넘기지 못해 ?land=이름으로 받음 · 예: 다른 회사 공지 이어 보내기 → 공지 칸)
// · 화면 가운데로 부드럽게 (움직임 줄이기면 바로) · 도착한 칸은 둘레가 0.3초 한 번 퍼짐 ([data-filled] · 움직임 줄이기면 없음)
// · 칸이 늦게 그려지면 0.05초마다 다시 찾음 (최대 1초) · 주소에 #이름이 이미 있으면 HashFocus에 맡김
import { useEffect } from 'react'

export default function LandOn({ id }: { id: string }) {
  useEffect(() => {
    if (window.location.hash) return
    let tries = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    const go = () => {
      const el = document.getElementById(id)
      if (!el) {
        if (tries++ < 20) timer = setTimeout(go, 50)
        return
      }
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
      el.setAttribute('data-landed', '')
      timer = setTimeout(() => {
        el.setAttribute('data-filled', '')
        // 떼는 건 화면이 다시 그려져 정리 함수가 돌아도 꼭 되게 따로 둠 (정리에서 지우면 data-filled가 남아 있었음)
        window.setTimeout(() => el.removeAttribute('data-filled'), 600)
      }, reduce ? 0 : 320)
    }
    go()
    return () => clearTimeout(timer)
  }, [id])
  return null
}
