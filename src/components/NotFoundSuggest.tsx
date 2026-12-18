'use client'

// ✏️ 정기 개선 2026-12-18 08:35: 새 파일 — '찾는 화면이 없어요'에서 주소를 보고 비슷한 화면 한 곳을 알려 줌
//   (예: /chat → 문의 · /mypage → 내 정보 · 관리자 /admin/worker → 근무자). 화면마다 들어갈 수 있는 곳만 (근무자·전문가·외주 업체·관리자)
//   주소 글자만 봄 — 서버에 묻지 않고, 다른 사람·다른 회사 자료는 전혀 읽지 않음
import Link from 'next/link'
import { usePathname } from 'next/navigation'

/** 누가 보는 '없는 화면'인지 (로그인 안 한 사람은 worker로) */
export type NotFoundWho = 'admin' | 'expert' | 'vendor' | 'worker'
type Hit = { href: string; label: string }
type Topic = 'chat' | 'profile' | 'work' | 'history' | 'jobs' | 'workers' | 'reports' | 'settings' | 'vendors' | 'money' | 'weekly'

/** 주소 조각(소문자) → 뜻 — 자주 잘못 치는 말·예전 앱에서 쓰던 말 */
const WORDS: [RegExp, Topic][] = [
  [/^(chats?|messages?|msgs?|inbox|talks?|ask|qna|문의|채팅|대화)$/, 'chat'],
  [/^(profiles?|mypage|my|account|myinfo|info|내정보)$/, 'profile'],
  [/^(works?|mywork|schedules?|today|attend|attendance|근무|내근무|출근)$/, 'work'],
  [/^(history|payslips?|salary|wages?|급여|지난근무)$/, 'history'],
  [/^(jobs?|list|alba|recruit|공고|알바)$/, 'jobs'],
  [/^(workers?|members?|staffs?|crew|people|roster|근무자|명단)$/, 'workers'],
  [/^(reports?|settle|settlement|정산)$/, 'reports'],
  [/^(settings?|config|setup|teams?|admins?|회사설정|설정)$/, 'settings'],
  [/^(vendors?|외주)$/, 'vendors'],
  [/^(money|pay|pays|quotes?|invoices?|견적|대금)$/, 'money'],
  [/^(weekly|week|주휴)$/, 'weekly'],
]

/** 사람마다 갈 수 있는 화면 (없는 뜻은 안내하지 않음) */
const ROUTES: Record<NotFoundWho, Partial<Record<Topic, Hit>>> = {
  worker: {
    chat: { href: '/me/chat', label: '문의' },
    profile: { href: '/me/profile', label: '내 정보' },
    settings: { href: '/me/profile', label: '내 정보' },
    work: { href: '/me', label: '내 근무' },
    history: { href: '/me/history', label: '지난 근무' },
    money: { href: '/me/history', label: '지난 근무' },
    jobs: { href: '/', label: '모집 중인 알바' },
  },
  expert: {
    chat: { href: '/me/chat', label: '문의' },
    profile: { href: '/me/profile', label: '내 정보' },
    settings: { href: '/me/profile', label: '내 정보' },
    work: { href: '/me', label: '내 일' },
    history: { href: '/me/history', label: '지난 일' },
    jobs: { href: '/pro', label: '의뢰 찾기' },
    money: { href: '/pro/money', label: '견적·대금' },
  },
  vendor: {
    chat: { href: '/me/chat', label: '문의' },
    profile: { href: '/me/profile', label: '내 정보' },
    settings: { href: '/me/profile', label: '내 정보' },
    jobs: { href: '/pro', label: '홈' },
    money: { href: '/pro/money', label: '견적·대금' },
  },
  admin: {
    chat: { href: '/admin/chat', label: '문의' },
    jobs: { href: '/admin/jobs', label: '공고' },
    workers: { href: '/admin/workers', label: '근무자' },
    reports: { href: '/admin/reports', label: '정산' },
    money: { href: '/admin/reports', label: '정산' },
    history: { href: '/admin/reports', label: '정산' },
    settings: { href: '/admin/settings', label: '회사 설정' },
    vendors: { href: '/admin/vendors', label: '외주 관리' },
    weekly: { href: '/admin/weekly', label: '주간 근무' },
  },
}

/** 없는 주소에서 가려던 화면 짐작 — 첫 조각(관리자는 /admin 다음, 근무자는 /me·/pro 다음)을 봄. 모르면 null */
export function suggestFor(path: string, who: NotFoundWho): Hit | null {
  let p = path
  try {
    p = decodeURIComponent(path)
  } catch {}
  const segs = p.toLowerCase().split(/[/?#]/).filter(Boolean)
  // 관리자 화면 안: /admin 다음 조각 · 근무자 화면: /me · /pro 다음 조각 (없으면 첫 조각)
  const word = (['admin', 'me', 'pro'].includes(segs[0] ?? '') ? segs[1] : segs[0]) ?? ''
  const topic = WORDS.find(([re]) => re.test(word.replace(/[-_\s]/g, '')))?.[1]
  return (topic && ROUTES[who][topic]) || null
}

/**
 * '혹시 ‘문의’ 화면을 찾나요? 가기 →' 한 줄 (아래 버튼과 같은 곳이면 안 보임 — 같은 버튼 두 번 안 보이게).
 * 톡 떠오름 0.25초 · 움직임 줄이기면 없음
 */
export default function NotFoundSuggest({ who, skip = [] }: { who: NotFoundWho; skip?: string[] }) {
  const path = usePathname() ?? ''
  const hit = suggestFor(path, who)
  if (!hit || skip.includes(hit.href) || hit.href === path) return null
  return (
    <Link
      href={hit.href}
      className="mt-4 flex min-h-11 w-full animate-pop items-center justify-between gap-2 rounded-xl bg-brand-50 px-3.5 py-2 text-left text-sm transition [animation-duration:250ms] active:scale-[0.98] motion-reduce:animate-none motion-reduce:transition-none"
      data-404-suggest={hit.href}
    >
      <span className="min-w-0 truncate text-sub">
        혹시 <b className="font-bold text-ink">‘{hit.label}’</b> 화면을 찾나요?
      </span>
      <span className="shrink-0 font-bold text-brand-600">가기 →</span>
    </Link>
  )
}
