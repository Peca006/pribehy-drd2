// Úsporný tvar pozvánky a odpovědi WebRTC (PLAN-WEBRTC.md). Celé textové SDP má přes 600 znaků (po stlačení stále
// stovky), ale pro datový kanál se v něm mění jen málo: přihlašovací údaje ICE, otisk certifikátu DTLS a adresy
// kandidátů. Zbytek je pro všechna spojení stejný, proto se přenáší jen to proměnlivé (asi 80–140 bajtů) a druhá
// strana SDP ze šablony složí zpět. Co se do úsporného tvaru nevejde (jiný otisk, další média, neznámé adresy),
// vrátí `packSdp` `undefined` a volající pošle celé SDP jako dřív.

const MAGIC = [0xd2, 0x5d]
const PREFIX = 'DRD2:'
const MAX_CANDIDATES = 4

export type SdpType = 'offer' | 'answer'

interface Candidate {
  kind: 0 | 1 | 2 | 3 // host, srflx, prflx, relay
  /** `ipv4` (4 bajty), `ipv6` (16 bajtů), `mdns` (16 bajtů UUID) */
  family: 'ipv4' | 'ipv6' | 'mdns'
  bytes: number[]
  port: number
}

const TYPES = ['host', 'srflx', 'prflx', 'relay'] as const
const SETUPS = ['actpass', 'active', 'passive'] as const
const FAMILIES = ['ipv4', 'ipv6', 'mdns'] as const
const TYPE_PREF = [126, 100, 110, 0]
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.local$/i

const hex = (b: number[]) => b.map((x) => x.toString(16).padStart(2, '0')).join('')

function parseIpv4(a: string): number[] | undefined {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(a)
  if (!m) return undefined
  const b = m.slice(1).map(Number)
  return b.every((x) => x <= 255) ? b : undefined
}

function parseIpv6(a: string): number[] | undefined {
  if (!/^[0-9a-f:]+$/i.test(a) || a.split('::').length > 2) return undefined
  const [head, tail] = a.split('::')
  const h = head ? head.split(':') : []
  const t = tail !== undefined && tail ? tail.split(':') : []
  const fill = a.includes('::') ? 8 - h.length - t.length : 0
  if (fill < 0 || (!a.includes('::') && h.length !== 8)) return undefined
  const groups = [...h, ...Array<string>(fill).fill('0'), ...t]
  if (groups.length !== 8 || groups.some((g) => !g || g.length > 4)) return undefined
  return groups.flatMap((g) => {
    const n = parseInt(g, 16)
    return [n >> 8, n & 255]
  })
}

function formatIpv6(b: number[]): string {
  const g: string[] = []
  for (let i = 0; i < 16; i += 2) g.push(((b[i] << 8) | b[i + 1]).toString(16))
  return g.join(':')
}

function parseCandidates(sdp: string): Candidate[] | undefined {
  const all: Candidate[] = []
  for (const line of sdp.split(/\r?\n/)) {
    const m = /^a=candidate:\S+ (\d+) (\w+) \d+ (\S+) (\d+) typ (\w+)/.exec(line)
    if (!m) continue
    const [, component, protocol, address, port, type] = m
    // jen UDP a jen první složka (datový kanál nic jiného nepotřebuje)
    if (component !== '1' || protocol.toLowerCase() !== 'udp') continue
    const kind = TYPES.indexOf(type as (typeof TYPES)[number]) as 0 | 1 | 2 | 3
    if (kind < 0 || Number(port) > 65535) continue
    if (UUID.test(address)) {
      all.push({ kind, family: 'mdns', bytes: [...address.slice(0, -6).replace(/-/g, '').matchAll(/../g)].map((x) => parseInt(x[0], 16)), port: Number(port) })
      continue
    }
    const v4 = parseIpv4(address)
    if (v4) {
      all.push({ kind, family: 'ipv4', bytes: v4, port: Number(port) })
      continue
    }
    const v6 = parseIpv6(address)
    // místní adresy fe80:: se přes hotspot ani síť k druhému zařízení nedostanou
    if (v6 && !(v6[0] === 0xfe && (v6[1] & 0xc0) === 0x80)) all.push({ kind, family: 'ipv6', bytes: v6, port: Number(port) })
  }
  // IPv6 jen když není nic lepšího; jména mDNS nelze od IPv6 odlišit, zůstávají
  const better = all.filter((c) => c.family !== 'ipv6')
  const chosen = (better.length ? better : all).filter(
    (c, i, arr) => arr.findIndex((x) => x.family === c.family && x.port === c.port && hex(x.bytes) === hex(c.bytes)) === i,
  )
  return chosen.length ? chosen.slice(0, MAX_CANDIDATES) : undefined
}

const line = (sdp: string, re: RegExp) => re.exec(sdp)?.[1]

/** Úsporný tvar SDP, nebo `undefined`, když se SDP do něj nevejde. */
export function packSdp(type: SdpType, sdp: string): Uint8Array | undefined {
  // jen jediná sekce datového kanálu
  if ((sdp.match(/^m=/gm) ?? []).length !== 1 || !/^m=application \d+ UDP\/DTLS\/SCTP webrtc-datachannel/m.test(sdp)) return undefined
  const ufrag = line(sdp, /^a=ice-ufrag:(\S+)/m)
  const pwd = line(sdp, /^a=ice-pwd:(\S+)/m)
  const fp = /^a=fingerprint:sha-256 ((?:[0-9A-F]{2}:){31}[0-9A-F]{2})\s*$/im.exec(sdp)?.[1]
  const setup = SETUPS.indexOf(line(sdp, /^a=setup:(\w+)/m) as (typeof SETUPS)[number])
  if (!ufrag || !pwd || !fp || setup < 0) return undefined
  if (ufrag.length > 255 || pwd.length > 255 || !/^[\x21-\x7e]+$/.test(ufrag + pwd)) return undefined
  if (line(sdp, /^a=sctp-port:(\d+)/m) !== '5000') return undefined
  const cands = parseCandidates(sdp)
  if (!cands) return undefined
  const out: number[] = [...MAGIC, (type === 'answer' ? 1 : 0) | (setup << 1)]
  out.push(ufrag.length, ...[...ufrag].map((c) => c.charCodeAt(0)))
  out.push(pwd.length, ...[...pwd].map((c) => c.charCodeAt(0)))
  out.push(...fp.split(':').map((h) => parseInt(h, 16)))
  out.push(cands.length)
  for (const c of cands) {
    out.push(c.kind | (FAMILIES.indexOf(c.family) << 2), ...c.bytes, c.port >> 8, c.port & 255)
  }
  return Uint8Array.from(out)
}

/** SDP složené zpět ze šablony, nebo `undefined`, když to není úsporný tvar (nebo je poškozený). */
export function unpackSdp(bytes: Uint8Array): { type: SdpType; sdp: string } | undefined {
  if (bytes.length < 6 || bytes[0] !== MAGIC[0] || bytes[1] !== MAGIC[1]) return undefined
  let i = 2
  const flags = bytes[i++]
  const type: SdpType = flags & 1 ? 'answer' : 'offer'
  const setup = SETUPS[(flags >> 1) & 3]
  if (!setup || flags >> 3) return undefined
  const text = (): string | undefined => {
    const n = bytes[i++]
    if (!n || i + n > bytes.length) return undefined
    const s = String.fromCharCode(...bytes.slice(i, i + n))
    i += n
    return /^[\x21-\x7e]+$/.test(s) ? s : undefined
  }
  const ufrag = text()
  const pwd = text()
  if (!ufrag || !pwd || i + 33 > bytes.length) return undefined
  const fp = [...bytes.slice(i, i + 32)].map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(':')
  i += 32
  const count = bytes[i++]
  if (!count || count > MAX_CANDIDATES * 2) return undefined
  const lines: string[] = []
  for (let n = 0; n < count; n++) {
    const kf = bytes[i++]
    const kind = kf & 3
    const family = FAMILIES[kf >> 2]
    if (!family || kf >> 4) return undefined
    const len = family === 'ipv4' ? 4 : 16
    if (i + len + 2 > bytes.length) return undefined
    const a = [...bytes.slice(i, i + len)]
    i += len
    const port = (bytes[i] << 8) | bytes[i + 1]
    i += 2
    const h = hex(a)
    const address =
      family === 'ipv4'
        ? a.join('.')
        : family === 'ipv6'
          ? formatIpv6(a)
          : `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}.local`
    const priority = TYPE_PREF[kind] * 2 ** 24 + (65535 - n) * 256 + 255
    const related = kind === 0 ? '' : ' raddr 0.0.0.0 rport 0'
    lines.push(`a=candidate:${n + 1} 1 udp ${priority} ${address} ${port} typ ${TYPES[kind]}${related} generation 0`)
  }
  if (i !== bytes.length) return undefined
  const sdp =
    [
      'v=0',
      'o=- 4611731400430051336 2 IN IP4 127.0.0.1',
      's=-',
      't=0 0',
      'a=group:BUNDLE 0',
      'a=msid-semantic: WMS',
      'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
      'c=IN IP4 0.0.0.0',
      ...lines,
      `a=ice-ufrag:${ufrag}`,
      `a=ice-pwd:${pwd}`,
      `a=fingerprint:sha-256 ${fp}`,
      `a=setup:${setup}`,
      'a=mid:0',
      'a=sctp-port:5000',
      'a=max-message-size:262144',
    ].join('\r\n') + '\r\n'
  return { type, sdp }
}

const toB64 = (bytes: Uint8Array) => {
  let s = ''
  for (const b of bytes) s += String.fromCharCode(b)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromB64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

/** Text kódu `DRD2:…` s úsporným SDP (stejný druh kódu jako ostatní zásilky, takže QR i zvuk s ním počítají). */
export function sdpToCode(type: SdpType, sdp: string): string | undefined {
  const b = packSdp(type, sdp)
  return b ? PREFIX + toB64(b) : undefined
}

/** Opak `sdpToCode`; `undefined`, když kód není úsporné SDP (pak jde o starší stlačený JSON). */
export function codeToSdp(code: string): { type: SdpType; sdp: string } | undefined {
  const t = code.trim()
  if (!t.startsWith(PREFIX) || !/^[A-Za-z0-9_-]+$/.test(t.slice(PREFIX.length))) return undefined
  try {
    return unpackSdp(fromB64(t.slice(PREFIX.length)))
  } catch {
    return undefined
  }
}
