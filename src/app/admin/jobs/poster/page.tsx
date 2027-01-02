import type { Metadata } from 'next'
import Link from 'next/link'
import QRCode from 'qrcode'
import { CopyButton, PrintButton } from '@/components/ui'
import QrBig from '@/components/QrBig' // ✏️ 정기 개선 2027-01-02 16:35: '크게 띄우기' (긴급 투입 QR과 같은 부품 · kind='poster')
import PosterCoQr from '@/components/PosterCoQr' // ✏️ 정기 개선 2027-01-02 16:35: '내 다른 회사 QR' 칩 (새 파일)
import Flash from '@/components/Flash' // ✏️ 정기 개선 2027-01-02 16:35: 칩으로 회사를 바꾸면 '○○ 화면으로 바꿨어요' 안내 (다른 관리자 화면과 같은 부품)
import { db } from '@/lib/db'
import { requireAdmin, siteOrigin } from '@/lib/session'
import { kstDate } from '@/lib/time'

export const metadata: Metadata = { title: '모집 QR' }

/**
 * 우리 회사 공고 모음 QR (현장·게시판에 붙이는 모집 안내).
 * 휴대폰으로 찍으면 이 회사 공고만 모인 화면(/?co=회사)으로 — 회사마다 자기 링크
 */
// ✏️ 정기 개선 2027-01-02 16:35: props 받기 (예전: export default async function PosterPage() {) — ?m= 안내 글만 씀
export default async function PosterPage(props: PageProps<'/admin/jobs/poster'>) {
  const sp = await props.searchParams
  const admin = await requireAdmin()
  const url = `${await siteOrigin()}/?co=${admin.companyId}`
  // ✏️ 정기 개선 2027-01-02 16:35 (새로 추가): 내가 대표·관리자로 있는 다른 회사 (최고 관리자 권한으로만 보이는 회사·지금 회사는 빼고) — 그 회사 모집 QR로 바로 가는 칩
  const mine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
  // ✏️ 정기 개선 2027-01-02 16:35: sibOpen 추가 (예전: const [svg, open] = await Promise.all([ … 두 개)
  const [svg, open, sibOpen] = await Promise.all([
    QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#191f28', light: '#ffffff' } }),
    // 지금 모집 중인 공고 수 (0이면 안내)
    db()
      .from('jobs')
      .select('id', { count: 'exact', head: true })
      .eq('company_id', admin.companyId)
      .eq('audience', 'worker')
      .eq('status', 'open')
      .gte('end_date', kstDate())
      .then((r) => r.count ?? 0),
    // ✏️ 정기 개선 2027-01-02 16:35 (새로 추가): 내 다른 회사별 지금 모집 중인 공고 수 — 위와 같은 조건 · 회사 번호만 읽음 (제목·사람 정보 없음) · 못 읽으면 칩 숫자 0
    mine.length
      ? db()
          .from('jobs')
          .select('company_id')
          .in(
            'company_id',
            mine.map((c) => c.id),
          )
          .eq('audience', 'worker')
          .eq('status', 'open')
          .gte('end_date', kstDate())
          .then((r) => {
            const by = new Map<string, number>()
            for (const j of (r.data ?? []) as { company_id: string }[]) {
              if (!mine.some((c) => c.id === j.company_id)) continue // 내 회사인지 한 번 더
              by.set(j.company_id, (by.get(j.company_id) ?? 0) + 1)
            }
            return by
          })
      : Promise.resolve(new Map<string, number>()),
  ])
  // ✏️ 정기 개선 2027-01-02 16:35 (새로 추가): 모집 많은 순 → 원래 순서
  const sibs = mine.map((c, i) => ({ id: c.id, name: c.name, open: sibOpen.get(c.id) ?? 0, i })).sort((a, b) => b.open - a.open || a.i - b.i)
  return (
    <div className="mx-auto max-w-md space-y-4">
      {/* ✏️ 정기 개선 2027-01-02 16:35 (새로 추가): 회사 바꾼 뒤 안내 */}
      <Flash m={sp.m} />
      <Link href="/admin/jobs" className="tap no-print text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
        ← 공고 목록
      </Link>
      <section className="card space-y-4 text-center" data-poster>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-brand-600">함께 일할 분을 찾아요</p>
          <h1 className="text-2xl font-extrabold text-balance">{admin.companyName} 모집 공고</h1>
          <p className="text-sm text-sub">휴대폰 카메라로 찍으면 지금 모집 중인 공고를 보고 바로 지원할 수 있어요</p>
        </div>
        {/* QR은 열 때 살짝 톡 (0.25초 · 움직임 줄이기면 바로) */}
        <div
          className="mx-auto w-full max-w-64 animate-[pop_0.25s_var(--ease-spring)_both] rounded-2xl bg-white p-3 ring-1 ring-line [&_svg]:h-auto [&_svg]:w-full"
          data-poster-qr
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        {/* 주소는 화면에선 한 줄 (회사 번호 중간에서 두 줄로 꺾이던 것 · 전체는 '링크 복사'로) · 인쇄하면 전체 주소 — 정기 개선 2026-11-23 22:35 */}
        <p className="truncate text-xs text-mute print:break-all print:whitespace-normal" title={url} data-poster-url>
          {url.replace(/^https?:\/\//, '')}
        </p>
      </section>
      {open === 0 && (
        <p className="no-print rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-amber-200/70" data-poster-empty>
          지금 모집 중인 공고가 없어요. 찍으면 &lsquo;모집 중인 공고가 없어요&rsquo;로 보여요.{' '}
          <Link href="/admin/jobs/new" className="font-bold whitespace-nowrap underline underline-offset-2">
            새 공고 등록 →
          </Link>
        </p>
      )}
      <div className="no-print flex flex-wrap justify-center gap-2">
        <CopyButton text={url} label="링크 복사" />
        {/* ✏️ 정기 개선 2027-01-02 16:35 (새로 추가): 휴대폰 화면에 QR을 크게 띄워 여러 명에게 보여 주기 (화면 안 꺼지게 · 닫기/Esc) — 긴급 투입 QR과 같은 부품 */}
        <QrBig kind="poster" svg={svg} title={`${admin.companyName} 모집 공고`} sub="찍으면 모집 중인 공고를 보고 바로 지원해요" openCount={open} />
        <PrintButton label="QR 인쇄" />
      </div>
      <p className="no-print text-center text-xs text-mute">새 공고를 올려도 같은 QR이에요 · 한 번 붙여 두면 계속 써요</p>
      {/* ✏️ 정기 개선 2027-01-02 16:35 (새로 추가): 내 다른 회사 QR 칩 (회사 1곳이면 안 보임) */}
      <PosterCoQr companies={sibs.map(({ id, name, open }) => ({ id, name, open }))} />
    </div>
  )
}
