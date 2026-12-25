'use client'

// ✏️ 정기 개선 2026-12-25 10:35: 새 부품 — 회사 설정 '관리자' 칸의 '내 다른 회사 관리자 · 문자로 초대'
// 여러 회사를 맡은 대표가 새 회사(또는 다른 회사)에서, 내가 소속된 다른 회사의 관리자 중 이 회사엔 아직 없는 사람에게
// 이 회사 초대 코드를 문자로 바로 보냄 (문자 앱이 받는 사람·내용을 채운 채로 열림 · 보내기는 본인이 누름)
// 권한은 바뀌지 않음: 보내는 건 위 '공유'와 같은 초대 코드 글뿐 · 합류는 그 사람이 코드를 넣고 대표가 승인해야 됨
// 움직임: 줄이 0.25초씩 차례로 올라옴 · 누르면 '✓ 문자 열었어요' 0.2초 톡 (움직임 줄이기면 모두 없음)
// 이 휴대폰에만 '오늘 문자 열었어요'를 기억 (회사 id·사람 id·시각만 · 번호·이름은 저장 안 함)
import { useEffect, useState } from 'react'
import { CompanyLabel } from '@/components/CompanyMark'
import Icon from '@/components/Icon'

export type SibAdmin = {
  id: string
  name: string
  /** 숫자만 */
  phone: string
  /** 그 사람이 관리자인 내 다른 회사 이름 (전체 이름 · 화면엔 짧게) */
  company: string
  owner: boolean
}

const KEY = 'sib-invite:'
const kstDay = (ms: number) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10)

export default function SibInvite({ companyId, list, more, text, path }: { companyId: string; list: SibAdmin[]; more: number; text: string; path: string }) {
  const [ios, setIos] = useState(false)
  const [origin, setOrigin] = useState('')
  /** now: 방금 누름(톡) · today: 오늘 이 휴대폰에서 이미 누름 */
  const [opened, setOpened] = useState<Record<string, 'now' | 'today'>>({})
  const ids = list.map((a) => a.id).join(',')
  useEffect(() => {
    const ua = navigator.userAgent
    // 아이폰은 sms:/open?addresses= 로 받음 (여러 명에게 문자와 같은 방식 · iPadOS는 터치 여부로 구분)
    setIos(/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1))
    setOrigin(window.location.origin)
    try {
      const today = kstDay(Date.now())
      const o: Record<string, 'today'> = {}
      for (const id of ids.split(',')) {
        const t = Number(localStorage.getItem(`${KEY}${companyId}:${id}`))
        if (t && kstDay(t) === today) o[id] = 'today'
      }
      setOpened(o)
    } catch {}
  }, [companyId, ids])

  // 글 끝에 합류 주소 (누르면 코드가 채워진 합류 화면) — 주소를 아직 모르면 경로만 (화면이 뜨면 바로 바뀜)
  const body = encodeURIComponent(`${text}\n${origin ? new URL(path, origin).toString() : path}`)
  const hrefOf = (digits: string) => (ios ? `sms:/open?addresses=${digits}&body=${body}` : `sms:${digits}?body=${body}`)

  return (
    <>
      <ul className="divide-y divide-line">
        {list.map((a, i) => {
          const st = opened[a.id]
          return (
            <li
              key={a.id}
              className="flex items-center gap-2 py-2 animate-[rise_0.25s_ease-out_both] motion-reduce:animate-none"
              style={{ animationDelay: `${i * 50}ms` }}
              data-sib-invite={a.id}
            >
              <span className="min-w-0 flex-1">
                <b className="block truncate">{a.name}</b>
                <span className="flex min-w-0 items-center gap-1 text-xs text-sub">
                  <CompanyLabel name={a.company} />
                  <span className="shrink-0 whitespace-nowrap">· {a.owner ? '대표' : '관리자'}</span>
                </span>
              </span>
              <a
                href={hrefOf(a.phone)}
                onClick={() => {
                  try {
                    localStorage.setItem(`${KEY}${companyId}:${a.id}`, String(Date.now()))
                  } catch {}
                  setOpened((o) => ({ ...o, [a.id]: 'now' }))
                }}
                className={`btn-sm shrink-0 transition active:scale-95 ${st === 'now' ? 'btn-soft text-emerald-700' : st === 'today' ? 'btn-gray' : 'btn-soft'}`}
                data-sib-invite-sms={st ?? 'idle'}
              >
                {st === 'now' ? (
                  <span key="now" className="inline-block animate-[pop_0.2s_var(--ease-spring)_both] motion-reduce:animate-none" data-sib-invite-opened>
                    ✓ 문자 열었어요
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Icon name="chat" />
                    {st === 'today' ? '다시 보내기' : '문자로 초대'}
                  </span>
                )}
              </a>
            </li>
          )
        })}
      </ul>
      {more > 0 && (
        <p className="text-xs text-mute" data-sib-invite-more>
          외 {more}명은 위 ‘공유’로 알려 주세요
        </p>
      )}
    </>
  )
}
