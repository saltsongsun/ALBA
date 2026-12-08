/**
 * 회사 이름 첫 글자 표시 — 여러 회사 일을 하는 근무자가 문의함·목록에서 회사를 한눈에 구분하게
 * ('주식회사'·'(주)'·'㈜' 같은 말은 빼고 · 모든 회사 같은 색이라 화면이 알록달록해지지 않음)
 */
export function companyInitial(name: string): string {
  const s = name
    .trim()
    .replace(/^(주식회사|유한회사|합자회사|합명회사|사단법인|재단법인|협동조합|\(주\)|\(유\)|㈜)\s*/, '')
    .replace(/\s*(주식회사|\(주\)|㈜)$/, '')
    .trim()
  return (Array.from(s || name.trim())[0] ?? '?').toUpperCase()
}

/**
 * ✏️ 정기 개선 2026-12-03 13:36: 회사 이름을 '법인 표시(주식회사·㈜ 등)'와 '부르는 이름'으로 나눔
 * 좁은 칩에서 '주식회사 테...'처럼 정작 이름이 잘리지 않게 — 화면에는 부르는 이름만, 읽어 주기·복사·검색에는 전체 이름 그대로 (pre·post는 1px 안쪽에 숨김)
 * 법인 표시만 있는 이름(예: '주식회사')이면 나누지 않음
 */
export function companyParts(name: string): { pre: string; core: string; post: string } {
  const t = name.trim()
  const pre = t.match(/^(주식회사|유한회사|합자회사|합명회사|사단법인|재단법인|협동조합|\(주\)|\(유\)|㈜)\s*/)?.[0] ?? ''
  const rest = t.slice(pre.length)
  const post = rest.match(/\s*(주식회사|\(주\)|㈜)$/)?.[0] ?? ''
  const core = rest.slice(0, rest.length - post.length)
  return core.trim() ? { pre, core, post } : { pre: '', core: t, post: '' }
}

export default function CompanyMark({ name, className = '' }: { name: string; className?: string }) {
  // 바탕색을 따로 주면 그것만 (두 bg 클래스가 겹치면 어느 쪽이 이길지 모름)
  const bg = /(^|\s)bg-/.test(className) ? '' : 'bg-brand-50'
  return (
    <span aria-hidden data-company-mark className={`grid shrink-0 place-items-center font-extrabold text-brand-700 ${bg} ${className}`}>
      {companyInitial(name)}
    </span>
  )
}

/**
 * ✏️ 정기 개선 2026-12-09 02:35: 근무자 화면의 회사 줄 — 첫 글자 표시 + 부르는 이름 (예전: '🏢 주식회사 테스트'처럼 그림 글자 + 전체 이름)
 * 회사 설정 미리 보기의 약속('근무자 목록·칩에는 ‘테스트’로 짧게 보여요')과 같게 · 360px에서 정작 이름이 잘리지 않게
 * '주식회사'·㈜ 같은 법인 표시는 1px 안쪽 (읽어 주기·복사·검색엔 전체 이름 그대로) · 길게 누르면 전체 이름
 * 이름만 줄어들고(min-w-0 truncate) 옆 칩('✓ 일했던 곳' 등)은 그대로 보이게 — 바깥 줄을 flex로 두고 이 칸 뒤에 칩을 놓을 것
 */
export function CompanyLabel({ name, markClass = 'size-4 rounded text-[10px]', className = '' }: { name: string; markClass?: string; className?: string }) {
  const p = companyParts(name)
  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
  return (
    <span className={`flex min-w-0 items-center gap-1 ${className}`} title={name} data-company-label={p.core.trim()}>
      <CompanyMark name={name} className={markClass} />
      <span className="min-w-0 truncate">
        {p.pre && (
          <span className={legal} data-legal>
            {p.pre}
          </span>
        )}
        {p.core}
        {p.post && (
          <span className={legal} data-legal>
            {p.post}
          </span>
        )}
      </span>
    </span>
  )
}
