// ✏️ 정기 개선 2026-12-15 22:35 — 새 파일
// 공고 작성 '위도' 칸에 붙여 넣은 글에서 좌표 찾기 (브라우저에서만 · 서버 저장·출근 위치 확인 규칙은 그대로)
//   · '35.1890, 128.0814' (예전부터 되던 것) · 구글 지도 링크 (@위도,경도 / !3d위도!4d경도 / ?q=위도,경도)
//   · 카카오맵 링크 (/link/map/이름,위도,경도) · lat=…&lng=… 주소 · 도분초 35°11'20.4"N 128°04'53.0"E
//   · 위도·경도 순서가 뒤바뀐 글(128.08, 35.18)은 한국 범위로 보고 바로잡음
//   · 좌표가 없는 짧은 링크(naver.me · maps.app.goo.gl · place.map.kakao.com …)는 '좌표 없음'으로 알려 줌

export type LatLng = { lat: number; lng: number }

/** 한국(제주·울릉·독도 포함) 대략 범위 */
export const inKorea = (c: LatLng) => c.lat >= 33 && c.lat <= 39 && c.lng >= 124 && c.lng <= 132

export type Parsed =
  | { ok: true; lat: string; lng: string; from: 'pair' | 'link' | 'dms'; swapped: boolean }
  | { ok: false; reason: 'link' | 'none' }

const NUM = '-?\\d{1,3}\\.\\d+'

const dms = (d: string, m: string, s: string, h: string) => {
  const v = Number(d) + Number(m) / 60 + Number(s) / 3600
  return h === 'S' || h === 'W' ? -v : v
}

/** 붙여 넣은 글에서 위도·경도 찾기 (못 찾으면 ok:false) */
export function parseCoords(raw: string): Parsed {
  const text = (raw ?? '').trim()
  if (!text) return { ok: false, reason: 'none' }
  const isLink = /^(https?:\/\/|[a-z]+:\/\/)/i.test(text) || /\b(naver\.me|goo\.gl|kakao\.com|naver\.com|google\.[a-z.]+)\//i.test(text)
  let a: string | null = null
  let b: string | null = null
  let from: 'pair' | 'link' | 'dms' = isLink ? 'link' : 'pair'
  // 1) 구글 장소 링크의 정확한 핀 위치 (!3d위도!4d경도) — 화면 가운데(@)보다 먼저
  const g = text.match(new RegExp(`!3d(${NUM})!4d(${NUM})`))
  if (g) [a, b] = [g[1], g[2]]
  // 2) 주소 속 lat=…, lng=… (순서 상관없이)
  if (a == null) {
    const la = text.match(new RegExp(`[?&#](?:lat|latitude)=(${NUM})`, 'i'))
    const ln = text.match(new RegExp(`[?&#](?:lng|lon|long|longitude)=(${NUM})`, 'i'))
    if (la && ln) [a, b] = [la[1], ln[1]]
  }
  // 3) 도분초 35°11'20.4"N 128°04'53.0"E
  if (a == null) {
    const m = text.match(/(\d{1,3})\s*°\s*(\d{1,2})\s*['′]\s*(\d{1,2}(?:\.\d+)?)\s*(?:"|″|'')?\s*([NS])[\s,]+(\d{1,3})\s*°\s*(\d{1,2})\s*['′]\s*(\d{1,2}(?:\.\d+)?)\s*(?:"|″|'')?\s*([EW])/i)
    if (m) {
      a = dms(m[1], m[2], m[3], m[4].toUpperCase()).toFixed(6)
      b = dms(m[5], m[6], m[7], m[8].toUpperCase()).toFixed(6)
      from = 'dms'
    }
  }
  // 4) 숫자 두 개 '35.1890, 128.0814' · '@35.1890,128.0814,17z' · '35.1890 128.0814' (정수 1~3자리만 — 지도 내부 좌표 같은 큰 수는 빼려고)
  if (a == null) {
    const p = text.match(new RegExp(`(?:^|[^\\d.])(${NUM})\\s*(?:,|\\s)\\s*(${NUM})(?![\\d.])`))
    if (p) [a, b] = [p[1], p[2]]
  }
  if (a == null || b == null) return { ok: false, reason: isLink ? 'link' : 'none' }
  const c = { lat: Number(a), lng: Number(b) }
  if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng)) return { ok: false, reason: isLink ? 'link' : 'none' }
  // 순서가 뒤바뀐 글: 그대로는 한국 밖인데 바꾸면 한국 안이면 바로잡음
  if (!inKorea(c) && inKorea({ lat: c.lng, lng: c.lat })) return { ok: true, lat: b, lng: a, from, swapped: true }
  return { ok: true, lat: a, lng: b, from, swapped: false }
}

/** 입력칸 두 개의 지금 값 확인 — 비었으면 'empty', 숫자가 아니면 'bad', 한국 밖이면 'out' (바꾸면 한국 안이면 'swap') */
export function checkCoords(latText: string, lngText: string): 'empty' | 'ok' | 'bad' | 'out' | 'swap' {
  const la = latText.trim()
  const ln = lngText.trim()
  if (!la && !ln) return 'empty'
  if (!la || !ln) return 'empty' // 한쪽만 — 저장할 때 서버 안내 · 위치 확인 켠 경우 노란 상자가 이미 알려 줌
  const c = { lat: Number(la), lng: Number(ln) }
  if (!Number.isFinite(c.lat) || !Number.isFinite(c.lng)) return 'bad'
  if (inKorea(c)) return 'ok'
  return inKorea({ lat: c.lng, lng: c.lat }) ? 'swap' : 'out'
}

/** 허용 반경 → 걸어서 몇 분 (분속 80m · 1분보다 짧으면 1분) */
export const walkMin = (m: number) => Math.max(1, Math.round(m / 80))

/** ✏️ 정기 개선 2026-12-16 06:35 (새로 추가): 거리 글자 — 1km 미만은 m, 넘으면 km (10km 미만은 소수 한 자리) */
export const distText = (m: number) => (m < 1000 ? `${Math.round(m).toLocaleString('ko-KR')}m` : `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)}km`)

/**
 * ✏️ 정기 개선 2026-12-16 06:35 (새로 추가): 근무자가 '출근 확인 요청'을 보낼 때 잡힌 거리 → 담당자가 볼 판단 (화면 안내만 · 출근 처리 규칙은 그대로)
 *  none: 위치를 못 읽음 · in: 반경 안 · near: 반경 밖이지만 반경(최소 300m)만큼 안 — 실내·지하에서 흔함
 *  mid: 그보다 멀고 반경 밖 2km 안 · far: 반경 밖 2km 넘게 — 출근 처리 전에 전화로 확인
 */
export type ArriveFar = 'none' | 'in' | 'near' | 'mid' | 'far'
export function arriveFar(dist: number | null | undefined, radius: number): ArriveFar {
  if (dist == null || !Number.isFinite(dist)) return 'none'
  const over = dist - radius
  if (over <= 0) return 'in'
  if (over <= Math.max(radius, 300)) return 'near'
  return over > 2000 ? 'far' : 'mid'
}

/**
 * ✏️ 정기 개선 2026-12-16 14:35 (새로 추가): 근무자 본인 기록에서 현장에서 많이 먼 곳(반경 밖 mid·far)에서 누른 쪽
 *  정산 탭 '먼 곳에서 누른 출퇴근'과 같은 기준 · 담당자가 이미 고친 쪽(adj_)은 뺌 · 위치 없는 공고는 없음
 *  둘 다 멀면 더 먼 쪽 하나만 (화면 안내만 · 출퇴근 기록·급여 계산은 그대로)
 */
export function farPunch(
  a: { in_distance_m: number | null; out_distance_m: number | null; clock_out: string | null; adj_in: string | null; adj_out: string | null },
  job: { lat: number | null; lng: number | null; gps_radius_m: number },
): { side: 'in' | 'out'; m: number } | null {
  if (job.lat == null || job.lng == null) return null
  const bad = (m: number) => {
    const k = arriveFar(m, job.gps_radius_m)
    return k === 'mid' || k === 'far'
  }
  const sides: { side: 'in' | 'out'; m: number }[] = []
  if (!a.adj_in && a.in_distance_m != null && bad(a.in_distance_m)) sides.push({ side: 'in', m: a.in_distance_m })
  if (a.clock_out && !a.adj_out && a.out_distance_m != null && bad(a.out_distance_m)) sides.push({ side: 'out', m: a.out_distance_m })
  return sides.sort((x, y) => y.m - x.m)[0] ?? null
}
