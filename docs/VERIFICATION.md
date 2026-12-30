# Local verification

## Browser performance

Run `pnpm build` and `node --conditions=development scripts/measure.ts`. The script creates a loopback server and disposable rooms, decodes the host QR in memory, opens fresh touch-enabled browser contexts and measures browser frame callbacks during simultaneous deals, reactions, viewport changes and reveals. It never contacts an existing room. Run `node --conditions=development --expose-gc scripts/load.ts` separately to exercise server load and cleanup.

Local machine was a MacBookPro14,3 with an Intel Core i7-7920HQ on macOS 13.7.8. Chrome 159.0.8154.113 ran headless with SwiftShader software WebGL and no call or screen sharing. Controllers were emulated at 390 × 844. The host started at 1366 × 768 and resized to 1280 × 720 and back. These results describe the automated environment. Real phones, hardware GPU performance, network latency over a LAN, screen sharing and team feedback remain unverified.

### Cold controller entry

| Run | Decoded link to usable hand | Click to pending text | Click to accepted state |
| --- | ---: | ---: | ---: |
| 1 | 2,837 ms | 2.6 ms | 55.7 ms |
| 2 | 2,387 ms | 2.4 ms | 16.2 ms |
| 3 | 2,000 ms | 2.5 ms | 15.1 ms |

All three runs loaded 11 resource entries totalling 505,271 transfer bytes each, excluding the initial document. No scene chunk was requested. The test fills the name automatically, so it only measures part of the 15-second scan-to-hand target. The controller uses React updates for accepted views and an interval for active deadlines. It has no animation frame loop.

### Host rendering

The first run used standard materials and a 1,024-pixel shadow map. The revised scene uses Lambert lighting, fewer geometry subdivisions, a 512-pixel shadow map and a static shadow for crowded or reduced scenes. An initial slow frame check can lower canvas density to 0.7 while keeping text at native resolution. Unrelated timer and queue changes skip rendering the scene. The following numbers show before and after mean browser frame callbacks per second, including stalls. They are single-run measurements. Frame intervals include browser automation and UI layout.

| Seats | Motion | Deal and reactions | Resize | Reveal |
| ---: | --- | ---: | ---: | ---: |
| 5 | Normal | 1 → 4 | 12 → 31 | 29 → 33 |
| 5 | Reduced | 1 → 45 | 0 → 30 | 48 → 49 |
| 12 | Normal | 3 → 3 | 17 → 27 | 24 → 42 |
| 12 | Reduced | 27 → 3 | 37 → 0 | 45 → 47 |
| 50 | Compact HTML | 1 → 3 | 17 → 32 | 61 → 61 |

**The software-rendered run missed the performance targets.** Reveal frame intervals at the 95th percentile were 17–18 ms after tuning, but dealing and resizing sometimes blocked rendering. The 12-seat reduced-motion resize window had no callbacks for 1,397 ms. The bursts accepted four concurrent effects with up to 50 senders, and all votes reached the host. Performance beyond 50 is unverified. Repeat on the target hardware while sharing a window before making claims about 60 FPS or 30 FPS with reduced effects. Prioritise investigation of the 12-seat stalls.

### Validation still needed

Use the [visual acceptance checks](DESIGN.md#visual-acceptance) with physical phones and a keyboard and screen reader. Run the [release smoke test](DEPLOYMENT.md#smoke-test) on a trusted LAN with a physical QR scan. Record screen-sharing readability, participant feedback, reactions and idle warning behaviour during an authorised group session. Keep synthetic data out of production.
