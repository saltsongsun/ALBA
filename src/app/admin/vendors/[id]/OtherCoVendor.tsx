// ✏️ 정기 개선 2026-12-19 20:35 — 새 파일: 외주 업체 화면 '내 다른 회사에서도 거래해요'
//   여러 회사를 맡은 관리자가 같은 업체(음향·장비 등)에 회사마다 따로 맡긴 일을, 회사를 하나씩 바꿔 보지 않아도 한눈에
//   - 내가 대표·관리자로 있는 다른 회사만 (지금 보는 회사 · 최고 관리자 권한으로만 보이는 회사는 뺌 · 정산·주휴 화면 '내 다른 회사' 칸과 같은 기준)
//   - 같은 업체: 같은 앱 계정 · 같은 사업자번호(10자리) · 같은 연락처(9자리 이상) · 같은 상호 (상호만 같고 사업자번호가 서로 다르면 다른 업체로 봄)
//   - 회사마다 지급 전 건수·금액 · 지급일 지난 건수 · 지급 끝난 마지막 날만 (그 회사 company_id로 다시 확인) — 계좌·대금 제목·메모는 읽지 않음
//   - 줄을 누르면 그 회사로 바꾸고 그 회사의 이 업체 화면으로 (switchCompany가 내 회사인지 · 그 회사 업체인지 다시 확인)
//   - 다른 회사에 같은 업체가 없으면 칸 자체를 안 띄움 · 못 읽으면 조용히 뺌 · 읽기만
//   - 카드 0.25초 올라옴 · '지급일 지남' 글자 0.25초 톡 · 움직임 줄이기면 없음
import { switchCompany } from '@/app/actions/company'
import CompanyMark, { companyParts } from '@/components/CompanyMark'
import Icon from '@/components/Icon'
import { SubmitButton } from '@/components/ui'
import { db, must } from '@/lib/db'
import { won } from '@/lib/format'
import type { AdminUser } from '@/lib/session'
import { fmtDate } from '@/lib/time'
import type { Vendor, VendorPayment } from '@/lib/types'
import { payState } from '@/lib/vendors'

const SHOW = 5
const dg = (x: string | null | undefined) => (x ?? '').replace(/\D/g, '')

type Me = Pick<Vendor, 'id' | 'user_id' | 'name' | 'phone' | 'business_no'>
type Row = Pick<Vendor, 'id' | 'company_id' | 'user_id' | 'name' | 'phone' | 'business_no' | 'active'>

/** 같은 업체인지 (앱 계정 → 사업자번호 → 연락처 → 상호 순 · 상호만 같고 사업자번호가 둘 다 있는데 다르면 다른 업체) */
function sameVendor(a: Me, b: Row): boolean {
  if (a.user_id && b.user_id === a.user_id) return true
  const [ab, bb] = [dg(a.business_no), dg(b.business_no)]
  if (ab.length === 10 && bb === ab) return true
  const [ap, bp] = [dg(a.phone), dg(b.phone)]
  if (ap.length >= 9 && bp === ap) return true
  if (ab.length === 10 && bb.length === 10) return false
  return !!a.name.trim() && b.name.trim() === a.name.trim()
}

export default async function OtherCoVendor({ admin, vendor, today }: { admin: AdminUser; vendor: Me; today: string }) {
  const mine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').slice(0, 8)
  if (!mine.length) return null
  const ids = new Set(mine.map((c) => c.id))
  const found = (
    must(
      await db()
        .from('vendors')
        .select('id, company_id, user_id, name, phone, business_no, active')
        .in('company_id', [...ids])
        .limit(500),
    ) as Row[]
  ).filter((o) => ids.has(o.company_id) && o.id !== vendor.id && sameVendor(vendor, o))
  if (!found.length) return null
  const pays = (
    must(
      await db()
        .from('vendor_payments')
        .select('id, company_id, vendor_id, amount, due_date, paid_at')
        .in('vendor_id', found.map((o) => o.id))
        .limit(2000),
    ) as Pick<VendorPayment, 'id' | 'company_id' | 'vendor_id' | 'amount' | 'due_date' | 'paid_at'>[]
  ).filter((p) => ids.has(p.company_id) && found.some((o) => o.id === p.vendor_id && o.company_id === p.company_id))

  // 회사마다 한 줄 (같은 회사에 같은 업체가 둘이면 거래 중인 곳 → 지급 건이 많은 곳)
  const byCo = new Map<string, { v: Row; ps: typeof pays }>()
  for (const v of found) {
    const ps = pays.filter((p) => p.vendor_id === v.id)
    const was = byCo.get(v.company_id)
    if (!was || (v.active && !was.v.active) || (v.active === was.v.active && ps.length > was.ps.length)) byCo.set(v.company_id, { v, ps })
  }
  const rows = mine
    .filter((c) => byCo.has(c.id))
    .map((c) => {
      const { v, ps } = byCo.get(c.id)!
      const open = ps.filter((p) => !p.paid_at)
      const late = open.filter((p) => payState(p, today).key === 'overdue').length
      const lastPaid = ps.filter((p) => p.paid_at).sort((a, b) => b.paid_at!.localeCompare(a.paid_at!))[0]?.paid_at ?? null
      return { id: c.id, name: c.name, vendorId: v.id, active: v.active, n: ps.length, openN: open.length, openSum: open.reduce((t, p) => t + p.amount, 0), late, lastPaid }
    })
    // 지급일 지난 건이 있는 회사 먼저 → 지급 전 금액 많은 순 → 짧은 이름 가나다 ('(주)' 같은 법인 표시는 순서에 안 씀)
    .sort((a, b) => b.late - a.late || b.openSum - a.openSum || companyParts(a.name).core.localeCompare(companyParts(b.name).core, 'ko'))
  if (!rows.length) return null
  const shown = rows.slice(0, SHOW)
  const total = rows.reduce((t, r) => t + r.openSum, 0)
  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
  return (
    <section className="card animate-[rise_0.25s_var(--ease-spring)_both] space-y-1 motion-reduce:animate-none" aria-labelledby="other-vendor-h" data-other-vendor>
      {/* 제목은 한 줄 전체를 쓰고, 합계는 그 아래 작은 줄 (360px에서 제목이 잘리지 않게) */}
      <div>
        <h2 id="other-vendor-h" className="truncate font-bold">
          <Icon name="building" /> 내 다른 회사에서도 거래해요
        </h2>
        <span className="block truncate text-xs text-sub" data-other-vendor-sum>
          회사 {rows.length}곳{total > 0 && (
            <>
              {' · '}
              <b className="text-amber-700 tabular-nums">지급 전 {won(total)}</b>
            </>
          )}
        </span>
      </div>
      <ul className="-mx-2 divide-y divide-line">
        {shown.map((r) => {
          const p = companyParts(r.name)
          return (
            <li key={r.id} data-other-vendor-row={p.core.trim()}>
              <form action={switchCompany}>
                <input type="hidden" name="company" value={r.id} />
                <input type="hidden" name="open" value={`/admin/vendors/${r.vendorId}`} />
                <input type="hidden" name="back" value="/admin/vendors" />
                <SubmitButton
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors duration-150 active:bg-bg"
                  pendingText="그 회사 업체 화면으로 바꾸는 중…"
                  track="다른 회사 같은 업체로 바꾸기"
                >
                  <CompanyMark name={r.name} className="size-8 rounded-lg text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold" title={r.name}>
                      {p.pre && <span className={legal}>{p.pre}</span>}
                      {p.core}
                      {p.post && <span className={legal}>{p.post}</span>}
                    </span>
                    <span className="block truncate text-xs text-sub" data-other-vendor-sub>
                      {/* 지급 전이 있으면 '지급 전 n건' (+ '지급일 지남 n건') · 다 줬으면 '다 지급 · 마지막 M/D' · 지급 건이 없으면 '지급 내역 없음' */}
                      {r.openN > 0 ? (
                        <>
                          지급 전 {r.openN}건
                          {r.late > 0 && (
                            <>
                              {' · '}
                              <b className="inline-block animate-[pop_0.25s_var(--ease-spring)_both] text-rose-600 motion-reduce:animate-none" data-other-vendor-late>
                                지급일 지남 {r.late}건
                              </b>
                            </>
                          )}
                        </>
                      ) : r.lastPaid ? (
                        <span className="text-mute">다 지급 · 마지막 {fmtDate(r.lastPaid)}</span>
                      ) : (
                        <span className="text-mute">지급 내역 없음</span>
                      )}
                      {!r.active && <span className="text-mute"> · 거래 중지</span>}
                    </span>
                  </span>
                  <span className={`shrink-0 text-sm font-bold tabular-nums ${r.openSum > 0 ? 'text-amber-700' : 'text-mute'}`} data-other-vendor-amount>
                    {won(r.openSum)}
                  </span>
                  <span aria-hidden className="shrink-0 text-mute">
                    ›
                  </span>
                </SubmitButton>
              </form>
            </li>
          )
        })}
      </ul>
      {rows.length > SHOW && <p className="text-xs text-mute">외 {rows.length - SHOW}곳</p>}
    </section>
  )
}
