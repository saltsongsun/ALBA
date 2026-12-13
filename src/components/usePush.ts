'use client'

import { useEffect, useState } from 'react'
import { removePushSubscription, savePushSubscription } from '@/app/actions/push'
import { haptic } from './ui'

/**
 * 휴대폰 알림 상태와 켜기·끄기 (알림 줄·알림 켜기 권유 창이 함께 씀)
 * inapp: 카카오톡 등 앱 안 브라우저 (알림을 못 받으니 크롬·사파리로 열어야 함)
 */
export type PushState = 'loading' | 'unsupported' | 'inapp' | 'ios-install' | 'denied' | 'off' | 'on' | 'error'

const toKey = (b64: string) => {
  const s = atob(b64.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64.length % 4)) % 4))
  return Uint8Array.from(s, (c) => c.charCodeAt(0))
}

export function usePush(publicKey: string | null) {
  const [state, setState] = useState<PushState>('loading')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    ;(async () => {
      const ua = navigator.userAgent
      const ios = /iPhone|iPad|iPod/.test(ua)
      const inapp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|BAND\/|DaumApps|; wv\)/i.test(ua)
      const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
      if (!publicKey || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
        setState(inapp ? 'inapp' : ios && !standalone ? 'ios-install' : 'unsupported')
        return
      }
      if (Notification.permission === 'denied') return setState('denied')
      const reg = await navigator.serviceWorker.ready
      setState((await reg.pushManager.getSubscription()) ? 'on' : 'off')
    })().catch(() => setState('unsupported'))
  }, [publicKey])

  const turnOn = async (): Promise<boolean> => {
    setBusy(true)
    try {
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') {
        setState(perm === 'denied' ? 'denied' : 'off')
        return false
      }
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toKey(publicKey!) })
      const j = sub.toJSON()
      const r = await savePushSubscription({ endpoint: j.endpoint!, keys: { p256dh: j.keys!.p256dh, auth: j.keys!.auth } })
      setState(r.error ? 'error' : 'on')
      if (!r.error) haptic(15)
      return !r.error
    } catch {
      setState('error')
      return false
    } finally {
      setBusy(false)
    }
  }

  /**
   * ✏️ 정기 개선 2026-12-13 10:35: 휴대폰·브라우저 설정에서 알림을 다시 허용했는지 다시 확인 (새로 추가)
   * 아직 막혀 있으면 'denied' 그대로 · 풀렸으면 이미 받는 중인지 보고 'on' / 'off'(→ '알림 켜기' 버튼)
   * 서비스 워커를 3초 안에 못 찾으면 'off' (켜기 버튼에서 다시 시도)
   */
  const recheck = async (): Promise<PushState> => {
    if (!('Notification' in window)) return state
    if (Notification.permission === 'denied') {
      setState('denied')
      return 'denied'
    }
    try {
      const reg = await Promise.race([navigator.serviceWorker.ready, new Promise<null>((r) => setTimeout(() => r(null), 3000))])
      const next: PushState = reg && (await reg.pushManager.getSubscription()) ? 'on' : 'off'
      setState(next)
      return next
    } catch {
      setState('off')
      return 'off'
    }
  }

  const turnOff = async () => {
    setBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      const sub = await reg.pushManager.getSubscription()
      if (sub) {
        await removePushSubscription(sub.endpoint)
        await sub.unsubscribe()
      }
      setState('off')
    } finally {
      setBusy(false)
    }
  }

  return { state, busy, turnOn, turnOff, recheck } // ✏️ 정기 개선 2026-12-13 10:35: recheck 추가 (예전: state, busy, turnOn, turnOff)
}
