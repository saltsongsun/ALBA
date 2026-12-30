import type { Metadata } from 'next'
import Link from 'next/link'
import { SetupForm } from '@/components/AuthForms'
import { db } from '@/lib/db'
// ✏️ 정기 개선 2026-12-31 02:35: 처음 설정이 끝난 뒤 열면 '새 회사 등록 · 회사 코드로 합류 · 지금 맡은 회사' 길을 같이 보여 주려고 (새로 추가)
import Icon, { type IconName } from '@/components/Icon'
import { OwnCompanyChip } from '@/components/OwnCompanySwitch'
import { adminCompanies, getUser } from '@/lib/session'

export const metadata: Metadata = { title: '처음 설정' }

/**
 * ✏️ 정기 개선 2026-12-31 02:35: 처음 설정이 끝난 뒤의 길 (새로 추가)
 * 해피워크는 여러 회사가 함께 쓰는데, 예전 주소(/setup)로 들어온 새 회사는 '이미 관리자 계정이 있습니다 · 관리자 로그인'만 보고 막혔음
 * · 로그인 안 함 / 근무자 계정: 새 회사 등록(/start) · 기존 회사에 합류(/start?tab=join)
 * · 관리자 계정: 지금 맡은 회사 칩(눌러서 그 회사 관리자 화면 · 서버가 다시 확인) + 회사 하나 더 만들기 · 합류
 * 소속(company_members)된 회사만 — 최고 관리자 권한으로 들어갈 수 있는 남의 회사는 넣지 않음 (/start의 '지금 맡은 회사'와 같은 기준)
 */
function SetupPaths({ admin, own }: { admin: boolean; own: { id: string; name: string }[] }) {
  const paths: { key: string; href: string; icon: IconName; title: string; sub: string }[] = [
    admin
      ? { key: 'new', href: '/start', icon: 'building', title: '회사 하나 더 만들기', sub: '지금 계정에 회사를 더해요' }
      : { key: 'new', href: '/start', icon: 'building', title: '새 회사 등록', sub: '우리 회사가 처음 써요' },
    { key: 'join', href: '/start?tab=join', icon: 'users', title: '기존 회사에 합류', sub: '회사 코드를 받았어요' },
  ]
  return (
    <section className="mt-5 space-y-2" aria-labelledby="setup-paths-title" data-setup-paths={admin ? 'admin' : 'guest'}>
      <h2 id="setup-paths-title" className="px-1 text-sm font-bold text-sub">
        해피워크는 여러 회사가 함께 써요
      </h2>
      {/* 지금 맡은 회사 (3곳까지 · 나머지는 '외 n곳') · 0.25초 올라옴 (움직임 줄이기면 바로) */}
      {own.length > 0 && (
        <div className="flex animate-[rise_0.25s_var(--ease-spring)_both] flex-wrap items-center gap-1.5 px-1 text-sm motion-reduce:animate-none" data-setup-own={own.length}>
          <span className="shrink-0 text-xs font-semibold text-mute">지금 맡은 회사</span>
          {own.slice(0, 3).map((c) => (
            <OwnCompanyChip key={c.id} id={c.id} name={c.name} />
          ))}
          {own.length > 3 && <span className="shrink-0 text-xs font-semibold text-sub">외 {own.length - 3}곳</span>}
        </div>
      )}
      {/* 길 두 줄: 하나씩 0.25초 올라옴(0.06초 차이) · 누르면 살짝 눌림(card-link) · › 가 살짝 밀림 0.15초 · 움직임 줄이기면 바로 */}
      {paths.map((p, i) => (
        <div key={p.key} className="animate-[rise_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" style={{ animationDelay: `${(i + (own.length ? 1 : 0)) * 60}ms` }}>
          <Link href={p.href} className="card-link group flex items-center gap-3 p-4" data-setup-path={p.key}>
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
              <Icon name={p.icon} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{p.title}</span>
              <span className="block truncate text-sm text-sub">{p.sub}</span>
            </span>
            <span aria-hidden className="shrink-0 text-xl font-bold text-brand-600 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none">
              ›
            </span>
          </Link>
        </div>
      ))}
    </section>
  )
}

export default async function SetupPage() {
  const { count } = await db().from('users').select('id', { count: 'exact', head: true }).eq('role', 'admin')
  if ((count ?? 0) > 0) {
    // ✏️ 정기 개선 2026-12-31 02:35: 누가 열었는지에 따라 아래 길이 달라짐 (못 읽으면 로그인 안 한 사람처럼 · 예전: 아래 길 없음)
    const user = await getUser().catch(() => null)
    const admin = user?.role === 'admin'
    const own = admin && user ? (await adminCompanies(user.id, false).catch(() => [])).filter((c) => c.role !== 'super') : []
    return (
      // ✏️ 정기 개선 2026-12-31 02:35: 바깥 묶음(div)만 더함 — 안의 카드·글·버튼은 그대로 (예전: 카드 하나만)
      <div data-setup-done>
        <div className="card mt-6 text-center">
          <p className="font-semibold">이미 관리자 계정이 있습니다.</p>
          <Link href="/login?next=/admin" className="btn-primary mt-4">
            관리자 로그인
          </Link>
        </div>
        <SetupPaths admin={admin} own={own.map((c) => ({ id: c.id, name: c.name }))} />
      </div>
    )
  }
  return (
    <div className="pt-4">
      <h1 className="mb-1 text-2xl font-extrabold">처음 설정</h1>
      <p className="mb-5 text-sub">첫 관리자 계정을 만들고 기본 근로계약서 서식을 준비합니다.</p>
      <SetupForm />
    </div>
  )
}
