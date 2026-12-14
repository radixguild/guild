/**
 * Route-level proof for the 2026-09-07 alert storm, the 2026-11-19 🔴/🟢
 * flap, and the 2026-12-13 quiet-market flap.
 *
 * Drives GET /api/v1/quote/xrd-usd through the real policy + memory store and
 * asserts what reaches Telegram.
 *
 *   1. Storm (2026-09-07): Astrolescent answers the SAME rate on every pass
 *      (the halt signature). One 🔴 once the freeze has held past the
 *      debounce, nothing on the next uncached passes, one 🟢 when the rate
 *      moves again. Under the old per-process cooldown the same drive produced
 *      a message every ten minutes.
 *   2. Flap (2026-11-19): Astrolescent updates about every 16 minutes, just
 *      past the 15-minute frozen detector, so the detector trips and clears
 *      once per update. Without the debounce each cycle sent a loud 🔴 and a
 *      🟢; with it the cycle closes silently.
 *   3. Quiet market (2026-12-13): two or three updates in a row carry the same
 *      value, so the rate sits unchanged for 31-47 min. At the 15-min hold
 *      that paged (detector 15 + hold 15 = 30) and cleared a minute or two
 *      later; at the 60-min hold only a rate unchanged for 75+ min pages.
 *   4. A real halt pages as `network-halt` and keeps this alert silent.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { _resetAlertStoresForTests } from "@/lib/alert-store";

const FROZEN_RATE = 0.000616181090623589;

function jsonResponse(body: unknown, ok = true) {
  return { ok, status: ok ? 200 : 500, json: async () => body };
}

describe("quote route × alert policy — a frozen primary pages once, then recovers once", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.resetModules();
    _resetAlertStoresForTests();
    vi.useFakeTimers();
    vi.stubEnv("KEEPER_ALERT_TG_TOKEN", "t");
    vi.stubEnv("KEEPER_ALERT_TG_CHAT", "c");
    vi.stubEnv("DATABASE_URL", ""); // memory store
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  /**
   * Astrolescent answers `rate`; CoinGecko answers; Telegram accepts. The
   * Gateway is down (no tip → no halt incident) unless `gatewayStatus` is given.
   */
  function feeds(rate: number, gatewayStatus: unknown = null) {
    fetchMock.mockImplementation((url: string) => {
      const u = String(url);
      if (u.includes("astrolescent")) return Promise.resolve(jsonResponse({ tokenPriceUSD: rate }));
      if (u.includes("coingecko")) return Promise.resolve(jsonResponse({ radix: { usd: 0.00055, last_updated_at: 1 } }));
      if (u.includes("telegram.org")) return Promise.resolve(jsonResponse({ ok: true }));
      if (gatewayStatus !== null && u.includes("gateway-status")) return Promise.resolve(jsonResponse(gatewayStatus));
      return Promise.resolve(jsonResponse(null, false)); // gateway-status → stale/null tip
    });
  }

  const telegram = () =>
    fetchMock.mock.calls
      .filter(([u]) => String(u).includes("telegram.org"))
      .map(([, init]) => JSON.parse((init as { body: string }).body) as { text: string; disable_notification: boolean });

  it("05:40 first sighting · 05:56 frozen (held) · 06:30 held · 06:57 🔴 · 07:08 silent · 07:20 rate moves (🟢)", async () => {
    vi.setSystemTime(new Date("2026-09-07T05:40:00Z"));
    const { GET } = await import("@/app/api/v1/quote/xrd-usd/route");
    feeds(FROZEN_RATE);

    // First sighting: no history, cannot be called frozen.
    let body = await (await GET()).json();
    expect(body.primary_frozen).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(telegram()).toHaveLength(0);

    // 16 min later, still the same byte-identical rate → frozen, and serving
    // switches to CoinGecko at once. The ALERT is held: the freeze has not
    // yet lasted the 60-minute debounce.
    vi.setSystemTime(new Date("2026-09-07T05:56:00Z"));
    body = await (await GET()).json();
    expect(body.primary_frozen).toBe(true);
    expect(body.source).toBe("coingecko");
    await vi.advanceTimersByTimeAsync(1);
    expect(telegram()).toHaveLength(0);

    // 34 min into the freeze (50 min unchanged — past the old 30-min bar):
    // still held.
    vi.setSystemTime(new Date("2026-09-07T06:30:00Z"));
    body = await (await GET()).json();
    expect(body.primary_frozen).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(telegram()).toHaveLength(0);

    // 61 min into the freeze (77 min unchanged) → past the debounce → ONE raise.
    vi.setSystemTime(new Date("2026-09-07T06:57:00Z"));
    body = await (await GET()).json();
    expect(body.primary_frozen).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(telegram()).toHaveLength(1);
    expect(telegram()[0].text).toMatch(/^🔴 Price feed: Astrolescent frozen/);
    expect(telegram()[0].text).toContain(`Unchanged rate ${FROZEN_RATE} for 1h 17m.`);
    expect(telegram()[0].text).toContain("held to confirm it was not a blip");
    expect(telegram()[0].disable_notification).toBe(false);

    // The storm: another uncached pass inside the hour. Nothing sent.
    vi.setSystemTime(new Date("2026-09-07T07:08:00Z"));
    body = await (await GET()).json();
    expect(body.primary_frozen).toBe(true);
    await vi.advanceTimersByTimeAsync(1);
    expect(telegram()).toHaveLength(1);

    // The rate moves: healthy path → ONE recovery notice, loud. "was open"
    // counts from the TRUE start of the freeze (05:56), not from the raise.
    vi.setSystemTime(new Date("2026-09-07T07:20:00Z"));
    feeds(FROZEN_RATE * 1.01);
    body = await (await GET()).json();
    expect(body.primary_frozen).toBe(false);
    expect(body.source).toBe("astrolescent");
    await vi.advanceTimersByTimeAsync(1);
    expect(telegram()).toHaveLength(2);
    expect(telegram()[1].text).toMatch(/^🟢 RESOLVED — Price feed: Astrolescent frozen/);
    expect(telegram()[1].text).toContain("was open 1h 24m");
    expect(telegram()[1].disable_notification).toBe(false);

    // And healthy passes afterwards stay silent.
    vi.setSystemTime(new Date("2026-09-07T07:30:00Z"));
    await GET();
    await vi.advanceTimersByTimeAsync(1);
    expect(telegram()).toHaveLength(2);
  });

  const MIN = 60_000;

  /** One uncached pass per minute (the cache TTL is 60s), `minutes` times. */
  async function passEveryMinute(GET: () => Promise<Response>, start: number, minutes: number) {
    const sources: string[] = [];
    for (let m = 0; m < minutes; m++) {
      vi.setSystemTime(start + m * MIN);
      sources.push((await (await GET()).json()).source);
      await vi.advanceTimersByTimeAsync(1);
    }
    return sources;
  }

  it("a rate that changes every 16 min for six cycles sends ZERO messages (the 2026-11-19 flap)", async () => {
    const t0 = Date.parse("2026-11-18T12:00:00Z");
    vi.setSystemTime(t0);
    const { GET } = await import("@/app/api/v1/quote/xrd-usd/route");

    const sources: string[] = [];
    for (let cycle = 0; cycle < 6; cycle++) {
      // A distinct rate per cycle, held for 16 minutes, then the next one.
      feeds(FROZEN_RATE * (1 + 0.001 * cycle));
      sources.push(...(await passEveryMinute(GET, t0 + cycle * 16 * MIN, 16)));
    }

    // The detector still trips at minute 15 of each cycle, and serving still
    // switches to CoinGecko for that pass: the debounce touches only the alert.
    expect(sources.filter((s) => s === "coingecko")).toHaveLength(6);
    expect(telegram()).toHaveLength(0);
  });

  // 31 min: 2026-12-13 16:19-16:51Z, rate 0.00053686, cleared by a 0.004%
  // move (CoinGecko moved 0.006% over the same window). 47 min: the longest
  // unchanged run in the box logs, 2026-11-30 to 2026-12-14. Both paged at the
  // 15-min hold.
  it.each([31, 47])(
    "a quiet market: the rate unchanged for %i min, then a tiny move, sends ZERO messages",
    async (unchangedMinutes) => {
      const t0 = Date.parse("2026-12-13T16:19:47Z");
      vi.setSystemTime(t0);
      const { GET } = await import("@/app/api/v1/quote/xrd-usd/route");
      feeds(0.00053686);

      const frozen = await passEveryMinute(GET, t0, unchangedMinutes + 1);
      // The detector still trips from minute 15 and serving uses CoinGecko.
      expect(frozen.filter((s) => s === "coingecko")).toHaveLength(unchangedMinutes + 1 - 15);

      feeds(0.00053684);
      const after = await passEveryMinute(GET, t0 + (unchangedMinutes + 1) * MIN, 5);
      expect(after.every((s) => s === "astrolescent")).toBe(true);
      expect(telegram()).toHaveLength(0);
    },
  );

  it("a rate unchanged for 75+ min sends exactly one 🔴, then one 🟢 when it moves", async () => {
    const t0 = Date.parse("2026-11-18T12:00:00Z");
    vi.setSystemTime(t0);
    const { GET } = await import("@/app/api/v1/quote/xrd-usd/route");
    feeds(FROZEN_RATE);

    // Minutes 0..74: frozen from minute 15, held by the debounce through 74.
    await passEveryMinute(GET, t0, 75);
    expect(telegram()).toHaveLength(0);

    // Minutes 75..84: the freeze has now held 60 min → ONE loud raise, then quiet.
    await passEveryMinute(GET, t0 + 75 * MIN, 10);
    expect(telegram()).toHaveLength(1);
    expect(telegram()[0].text).toMatch(/^🔴 Price feed: Astrolescent frozen/);
    expect(telegram()[0].text).toContain(`Unchanged rate ${FROZEN_RATE} for 1h 15m.`);
    expect(telegram()[0].disable_notification).toBe(false);

    // Minute 85: the rate moves → ONE recovery, then healthy passes stay silent.
    feeds(FROZEN_RATE * 1.01);
    await passEveryMinute(GET, t0 + 85 * MIN, 5);
    expect(telegram()).toHaveLength(2);
    expect(telegram()[1].text).toMatch(/^🟢 RESOLVED — Price feed: Astrolescent frozen/);
  });

  it("a real halt pages as network-halt; the frozen alert stays silent for all 90 min", async () => {
    const t0 = Date.parse("2026-09-07T05:40:00Z");
    vi.setSystemTime(t0);
    const { GET } = await import("@/app/api/v1/quote/xrd-usd/route");
    // The ledger tip stopped 20 min before t0.
    feeds(FROZEN_RATE, {
      ledger_state: {
        state_version: 557840622,
        proposer_round_timestamp: new Date(t0 - 20 * MIN).toISOString(),
      },
    });

    await passEveryMinute(GET, t0, 90);

    const texts = telegram().map((m) => m.text);
    expect(texts[0]).toMatch(/^🔴 Radix mainnet halted/);
    expect(texts.some((t) => t.startsWith("🔴 Price feed"))).toBe(false);
    // The halt's own reminder still names the swallowed child.
    expect(texts.some((t) => t.startsWith("🟠") && t.includes("quote-xrd-usd-frozen"))).toBe(true);
  });
});
