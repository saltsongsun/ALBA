// ✏️ 정기 개선 2026-12-20 21:35 (새 파일): 공고 주소 → 지역(시·도) 짧은 이름
//   홈 공고 목록의 '지역 칩'(📍 서울 5 · 경기 3 …)에서 씀. 주소의 첫 낱말만 봄 (서울특별시·서울시·서울 → 서울).
//   모르는 주소(장소 이름만 있거나 비어 있음)는 null → 지역 칩 수에 안 들어가고, 지역을 고르면 안 보임.

/** 시·도 짧은 이름 (칩 순서가 아니라 ?area= 값 확인용) */
export const AREAS = ['서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '세종', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'] as const
export type Area = (typeof AREAS)[number]

// 긴 이름 → 짧은 이름 (첫 낱말이 이것으로 시작하면)
const LONG: [string, Area][] = [
  ['충청북', '충북'],
  ['충청남', '충남'],
  ['전라북', '전북'],
  ['전북특별', '전북'],
  ['전라남', '전남'],
  ['경상북', '경북'],
  ['경상남', '경남'],
]

/** 주소 첫 낱말로 시·도를 찾음 (없으면 null) · '대한민국'·우편번호 같은 앞머리는 건너뜀 */
export function areaOf(address: string | null | undefined): Area | null {
  if (!address) return null
  const words = address
    .replace(/[()[\]]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((w) => w && w !== '대한민국' && !/^\d[\d-]*$/.test(w))
  const w = words[0]
  if (!w) return null
  for (const [long, short] of LONG) if (w.startsWith(long)) return short
  return ((AREAS as readonly string[]).find((a) => w.startsWith(a)) as Area | undefined) ?? null
}

/** ?area= 값 확인 (목록에 있는 이름만) */
export function isArea(v: unknown): v is Area {
  return typeof v === 'string' && (AREAS as readonly string[]).includes(v)
}
