'use client'

// ✏️ 정기 개선 2026-12-13 10:35: 새 부품 — 휴대폰 알림이 설정에서 막혀 있을 때(‘휴대폰 설정에서 이 사이트 알림이 꺼져 있어요’) '다시 켜는 법'
// 이 휴대폰에 맞는 순서 3단계만 (안드로이드 크롬·삼성 인터넷 / 홈 화면에 추가한 앱 / 아이폰 앱 / 컴퓨터)
// '다 바꿨어요 · 다시 확인' 또는 설정에서 돌아오면 저절로 다시 확인 → 풀렸으면 위 줄이 '알림 켜기' 버튼으로 바뀜, 아직이면 '아직 꺼져 있어요'가 0.25초 흔들림
// 움직임: 펼치면 단계가 0.2초씩 차례로 올라옴 · › 0.2초 돌아감 (움직임 줄이기면 모두 없음)
import { useEffect, useState } from 'react'
import type { PushState } from './usePush'

type Kind = 'android' | 'android-app' | 'iphone' | 'pc'

function kindOf(): Kind {
  const ua = navigator.userAgent
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  if (/iPhone|iPad|iPod/.test(ua)) return 'iphone'
  if (/Android/i.test(ua)) return standalone ? 'android-app' : 'android'
  return 'pc'
}

const WHERE: Record<Kind, string> = {
  android: '크롬·삼성 인터넷에서',
  'android-app': '홈 화면에 추가한 앱이라면',
  iphone: '아이폰(홈 화면에 추가한 앱)에서',
  pc: '컴퓨터 브라우저에서',
}

const STEPS: Record<Kind, string[]> = {
  android: ['주소창 왼쪽 자물쇠(🔒)나 ⓘ 누르기', '‘권한’ 또는 ‘사이트 설정’ → ‘알림’', '‘허용’으로 바꾸기'],
  'android-app': ['휴대폰 ‘설정’ → ‘애플리케이션’', '‘해피워크’(없으면 ‘Chrome’) → ‘알림’', '알림 켜기'],
  iphone: ['아이폰 ‘설정’ → ‘알림’', '‘해피워크’ 누르기', '‘알림 허용’ 켜기'],
  pc: ['주소창 왼쪽 자물쇠(🔒) 누르기', '‘알림’ 찾기', '‘허용’으로 바꾸기'],
}

export default function PushDenyHelp({ recheck }: { recheck: () => Promise<PushState> }) {
  // 알림 상태를 읽은 뒤(화면에서만) 그려지므로 처음부터 이 휴대폰 기준
  const [kind] = useState<Kind>(kindOf)
  const [busy, setBusy] = useState(false)
  const [still, setStill] = useState(0)

  // 설정 앱에서 바꾸고 이 화면으로 돌아오면 저절로 다시 확인
  useEffect(() => {
    const on = () => {
      if (document.visibilityState === 'visible') void recheck()
    }
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [recheck])

  const check = async () => {
    setBusy(true)
    const s = await recheck()
    setBusy(false)
    if (s === 'denied') setStill((n) => n + 1)
  }

  return (
    <details className="group basis-full" data-push-help={kind}>
      <summary className="tap inline-flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-brand-700 before:hidden [&::-webkit-details-marker]:hidden">
        다시 켜는 법
        <span aria-hidden className="inline-block transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none">
          ›
        </span>
      </summary>
      <div className="mt-2 space-y-2.5 rounded-xl bg-gray-50 p-3" data-push-help-body>
        <p className="text-[11px] font-semibold text-mute">{WHERE[kind]}</p>
        <ol className="space-y-1.5 text-[13px]">
          {STEPS[kind].map((t, i) => (
            <li
              key={t}
              className="flex animate-[rise_0.2s_ease-out_both] items-start gap-2 motion-reduce:animate-none"
              style={{ animationDelay: `${i * 50}ms` }}
              data-push-help-step
            >
              <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full bg-brand-600 text-[11px] font-bold text-white">
                {i + 1}
              </span>
              <span className="min-w-0 break-keep">{t}</span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={check} disabled={busy} className="btn-gray btn-sm" data-push-recheck>
            {busy ? '확인 중…' : '다 바꿨어요 · 다시 확인'}
          </button>
          {still > 0 && (
            <span key={still} role="status" className="animate-shake text-xs font-semibold text-amber-700 [animation-duration:250ms] motion-reduce:animate-none" data-push-still>
              아직 꺼져 있어요
            </span>
          )}
        </div>
      </div>
    </details>
  )
}
