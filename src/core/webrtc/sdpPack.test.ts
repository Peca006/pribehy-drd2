import { describe, expect, it } from 'vitest'
import { summarizeSdp } from './probe'
import { codeToSdp, packSdp, sdpToCode, unpackSdp } from './sdpPack'

const FP =
  '3C:0A:5E:41:9B:77:D2:10:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:12:34:56:78:9A:BC:DE:F0'

const chrome = (setup = 'actpass', extra: string[] = []) =>
  [
    'v=0',
    'o=- 8190733291128423131 2 IN IP4 127.0.0.1',
    's=-',
    't=0 0',
    'a=group:BUNDLE 0',
    'a=extmap-allow-mixed',
    'a=msid-semantic: WMS',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
    'c=IN IP4 0.0.0.0',
    'a=candidate:1 1 udp 2113937151 3f2a7c1e-9b0d-4c4e-8b6b-0a1b2c3d4e5f.local 54321 typ host generation 0 network-cost 999',
    'a=candidate:2 1 udp 2113939711 9a8b7c6d-1111-4222-8333-444455556666.local 54322 typ host generation 0 network-cost 999',
    'a=candidate:3 1 tcp 1518280447 192.168.43.1 9 typ host tcptype active generation 0 network-cost 999',
    'a=candidate:4 1 udp 1677729535 203.0.113.7 54321 typ srflx raddr 0.0.0.0 rport 0 generation 0 network-cost 999',
    ...extra,
    'a=ice-ufrag:AbCd',
    'a=ice-pwd:0123456789abcdefABCDEF',
    'a=ice-options:trickle',
    `a=fingerprint:sha-256 ${FP}`,
    `a=setup:${setup}`,
    'a=mid:0',
    'a=sctp-port:5000',
    'a=max-message-size:262144',
    '',
  ].join('\r\n')

describe('úsporná pozvánka WebRTC', () => {
  it('složené SDP má stejné přihlašovací údaje, otisk a použitelné kandidáty (bez tcp)', () => {
    const packed = packSdp('offer', chrome())!
    const r = unpackSdp(packed)!
    expect(r.type).toBe('offer')
    expect(r.sdp).toContain('a=ice-ufrag:AbCd')
    expect(r.sdp).toContain('a=ice-pwd:0123456789abcdefABCDEF')
    expect(r.sdp).toContain(`a=fingerprint:sha-256 ${FP}`)
    expect(r.sdp).toContain('a=setup:actpass')
    expect(r.sdp).toContain('m=application 9 UDP/DTLS/SCTP webrtc-datachannel')
    expect(summarizeSdp(r.sdp).candidates).toEqual([
      { protocol: 'udp', address: '3f2a7c1e-9b0d-4c4e-8b6b-0a1b2c3d4e5f.local', type: 'host', mdns: true },
      { protocol: 'udp', address: '9a8b7c6d-1111-4222-8333-444455556666.local', type: 'host', mdns: true },
      { protocol: 'udp', address: '203.0.113.7', type: 'srflx', mdns: false },
    ])
    expect(r.sdp).toMatch(/a=candidate:3 1 udp \d+ 203\.0\.113\.7 54321 typ srflx raddr 0\.0\.0\.0 rport 0/)
  })

  it('odpověď si pamatuje roli a je krátká', () => {
    const code = sdpToCode('answer', chrome('active'))!
    expect(code.startsWith('DRD2:')).toBe(true)
    expect(code.length).toBeLessThan(220)
    const r = codeToSdp(code)!
    expect(r.type).toBe('answer')
    expect(r.sdp).toContain('a=setup:active')
  })

  it('pořadí kandidátů zůstane a priorita klesá', () => {
    const sdp = unpackSdp(packSdp('offer', chrome())!)!.sdp
    const prio = [...sdp.matchAll(/a=candidate:\d+ 1 udp (\d+) /g)].map((m) => Number(m[1]))
    expect(prio[0]).toBeGreaterThan(prio[1])
    expect(prio[1]).toBeGreaterThan(prio[2])
  })

  it('IPv6 se vynechá, když je lepší adresa; místní fe80 nikdy; samotná IPv6 se ponechá', () => {
    const mixed = chrome(
      'actpass',
      [
        'a=candidate:5 1 udp 2113937150 2001:db8::1 40000 typ host generation 0',
        'a=candidate:6 1 udp 2113937149 fe80::1ff:fe23:4567:890a 40001 typ host generation 0',
      ],
    )
    expect(unpackSdp(packSdp('offer', mixed)!)!.sdp).not.toContain('2001:db8')
    const only6 = chrome('actpass', ['a=candidate:5 1 udp 2113937150 2001:db8::1 40000 typ host'])
      .split('\r\n')
      .filter((l) => !/^a=candidate:[1-4] /.test(l))
      .join('\r\n')
    const r = unpackSdp(packSdp('offer', only6)!)!
    expect(r.sdp).toContain(' 2001:db8:0:0:0:0:0:1 40000 ')
  })

  it('co se do úsporného tvaru nevejde, vrátí undefined (pošle se celé SDP)', () => {
    expect(packSdp('offer', chrome().replace('sha-256', 'sha-1'))).toBeUndefined()
    expect(packSdp('offer', chrome() + 'm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n')).toBeUndefined()
    expect(packSdp('offer', chrome().replace('a=sctp-port:5000', 'a=sctp-port:5001'))).toBeUndefined()
    expect(packSdp('offer', chrome().replace(/a=candidate:.*\r\n/g, ''))).toBeUndefined()
    expect(packSdp('offer', 'v=0')).toBeUndefined()
  })

  it('cizí a poškozené kódy se nepřečtou jako SDP', () => {
    expect(codeToSdp('DRD2:eyJ0IjoiZHJkMiJ9')).toBeUndefined()
    expect(codeToSdp('nic')).toBeUndefined()
    const code = sdpToCode('offer', chrome())!
    expect(codeToSdp(code.slice(0, -4))).toBeUndefined()
    expect(codeToSdp(code + 'AAAA')).toBeUndefined()
  })

  it('kód nabídky se vejde do jediného QR (méně než 200 znaků)', () => {
    expect(sdpToCode('offer', chrome())!.length).toBeLessThan(200)
  })
})
