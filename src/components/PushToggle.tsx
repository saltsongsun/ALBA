'use client'

import { useEffect, useRef, useState } from 'react' // ✏️ 정기 개선 2026-12-13 10:35: 새로 추가 (막혔던 알림이 풀린 걸 알려 줌)
import Icon from '@/components/Icon'
import { usePush } from './usePush'
import PushDenyHelp from './PushDenyHelp' // ✏️ 정기 개선 2026-12-13 10:35: 새로 추가 (다시 켜는 법)

/**
 * 휴대폰 알림(푸시) 켜기·끄기.
 * card: 아직 안 켠 사람에게만 보이는 안내 카드 / row: 내 정보·관리자 화면의 설정 줄 (항상 보임)
 * reason: 카드에 보일 이유 (예: 지원한 뒤 '확정되면 바로 알려 드려요')
 */
export default function PushToggle({
  publicKey,
  variant = 'row',
  admin = false,
  reason,
}: {
  publicKey: string | null
  variant?: 'card' | 'row'
  admin?: boolean
  reason?: string
}) {
  const { state, busy, turnOn, turnOff, recheck } = usePush(publicKey) // ✏️ 정기 개선 2026-12-13 10:35: recheck 추가 (예전: state, busy, turnOn, turnOff)
  // ✏️ 정기 개선 2026-12-13 10:35: 설정에서 막혀 있던 알림이 풀리면(다시 확인·화면 돌아옴) 한 줄로 알려 줌 (새로 추가)
  const prevState = useRef(state)
  const [unblocked, setUnblocked] = useState(false)
  useEffect(() => {
    if (prevState.current === 'denied' && (state === 'off' || state === 'on')) setUnblocked(true)
    prevState.current = state
  }, [state])

  const what = admin ? '새 지원·문의·확정 취소·연장 확인 요청' : '근무 확정·공지·모집·답장'

  if (variant === 'card') {
    // 아직 안 켠 사람에게만 (켰거나, 지원이 안 되는 기기면 안 보임)
    if (state !== 'off' && state !== 'error') return null
    return (
      <div className="card flex animate-pop items-center gap-3 p-4">
        <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-full bg-brand-50 text-xl">
          🔔
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">휴대폰 알림 받기</span>
          <span className="block text-sm text-sub">
            {state === 'error' ? '알림을 켜지 못했어요. 다시 눌러 주세요.' : (reason ?? `${what} 소식을 바로 알려 드려요`)}
          </span>
        </span>
        <button type="button" onClick={turnOn} disabled={busy} className="btn-primary btn-sm shrink-0">
          {busy ? '켜는 중…' : '알림 켜기'}
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      {/* 제목 한 줄 + 상태 한 줄 (한 문장에 이어 붙여 어색하게 꺾이지 않게 · UI 정리 2026-11-26) */}
      <span className="min-w-0 flex-1 text-sm">
        <span className="block font-semibold">
          <Icon name="bell" className="text-mute" /> 휴대폰 알림
        </span>{' '}
        <span className="block text-xs text-sub">
          {/* ✏️ 정기 개선 2026-12-13 10:35: 막혀 있다가 풀린 직후 '꺼짐 · …' 대신 초록 한 줄 (0.25초 톡 · 움직임 줄이기면 없음) */}
          {state === 'off' && unblocked ? (
            <span className="inline-block animate-pop font-semibold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none" data-push-unblocked>
              {/* 좁은 화면에서는 '풀렸어요' 뒤에서 줄이 바뀌게 두 덩어리로 */}
              <span className="inline-block">✓ 알림이 풀렸어요</span> <span className="inline-block">· ‘알림 켜기’를 눌러 주세요</span>
            </span>
          ) : state === 'on'
            ? `켜짐 · ${what}`
            : state === 'denied'
              ? '휴대폰 설정에서 이 사이트 알림이 꺼져 있어요'
              : state === 'ios-install'
                ? '아이폰은 홈 화면에 앱을 추가한 뒤 켤 수 있어요'
                : state === 'inapp'
                  ? '카카오톡 안에서는 못 받아요 · 크롬·사파리로 열어 주세요'
                : state === 'unsupported'
                  ? '이 브라우저는 알림을 지원하지 않아요'
                  : state === 'error'
                    ? '알림을 켜지 못했어요'
                    : state === 'loading'
                      ? ''
                      : `꺼짐 · 켜면 ${what} 소식을 바로 받아요`}
        </span>
      </span>
      {/* ✏️ 정기 개선 2026-12-13 10:35: 설정에서 막혀 있으면 아래에 '다시 켜는 법' (새로 추가) */}
      {state === 'denied' && <PushDenyHelp recheck={recheck} />}
      {(state === 'off' || state === 'error') && (
        // ✏️ 정기 개선 2026-12-13 10:35: 막혔다 풀린 직후엔 버튼도 0.25초 톡 (예전: className="btn-primary btn-sm")
        <button type="button" onClick={turnOn} disabled={busy} className={`btn-primary btn-sm ${unblocked ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`} data-push-on>
          {busy ? '켜는 중…' : '알림 켜기'}
        </button>
      )}
      {state === 'on' && (
        <button type="button" onClick={turnOff} disabled={busy} className="btn-gray btn-sm">
          끄기
        </button>
      )}
    </div>
  )
}
