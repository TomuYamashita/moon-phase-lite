# moon-phase-lite

Moon phase, moon age, illumination and the times of new moon, first quarter, full moon and last quarter — in plain JavaScript with no dependencies.

It uses the main terms of the standard lunar and solar theories (truncated from Jean Meeus, *Astronomical Algorithms*, chapters 25 and 47) and finds each phase by Newton iteration on the Sun–Moon elongation. The tests compare 28 phases in 2026–2027 against NASA's table; the worst difference is **about 5 minutes**.

This is the calculation behind the [Moon phase simulator](https://j-sounds.com/astronomy/en/tools/moon/) ([日本語: 月の満ち欠けシミュレーター](https://j-sounds.com/astronomy/tools/moon/)) on TOMU'S SOUND LIBRARY, which adds an animated Sun–Earth–Moon diagram, a monthly lunar calendar and a list of the year's new and full moons.

## Usage

```js
import { moonInfo, phasesBetween, phaseTime, julian, fromJulian } from 'moon-phase-lite';

const m = moonInfo(new Date('2026-12-05T11:00Z'));
// { elongation: 320.0, illumination: 0.118, age: 26.2, distanceKm: 395735, waxing: false } (rounded)

// All phases in 2026 (dates are UTC instants; format them in any time zone)
for (const p of phasesBetween(new Date('2026-01-01T00:00Z'), new Date('2027-01-01T00:00Z'))) {
  console.log(p.name, p.date.toISOString());
}

// Next full moon after now
const full = fromJulian(phaseTime(julian(new Date()), 180));
```

| Function | Returns |
|---|---|
| `moonInfo(dateOrJd)` | elongation (0–360°), illumination (0–1), age in days since the last new moon, distance in km, waxing |
| `phasesBetween(from, to)` | `[{ jd, date, phase, name }]` sorted, `name` is `new` / `firstQuarter` / `full` / `lastQuarter` |
| `phaseTime(t, angle, dir = 1)` | Julian Day of the next (`dir = 1`) or previous (`dir = -1`) time the elongation equals `angle` |
| `elongation(t)`, `moonPosition(jd)`, `sunLongitude(jd)` | the underlying positions |
| `moonTransitHour(elongation)` | rough local solar time when the Moon is highest (full moon ≈ 0 h). Ignores declination and location |

`Date` objects and Julian Days are both accepted where noted.

## How it works

1. The Sun's apparent longitude and the Moon's longitude, latitude and distance come from a handful of periodic terms.
2. The phase is the elongation *E* = λ<sub>Moon</sub> − λ<sub>Sun</sub>. New moon is *E* = 0°, full moon *E* = 180°.
3. The lit fraction is (1 − cos β cos *E*) / 2, where β is the Moon's latitude.
4. To find a phase time, start from the mean motion (360° per 29.53 days) and correct with Newton's method: the Moon gains about 12.19° a day on the Sun, so `t -= (E(t) − target) / 12.19` converges in a few steps.

## Accuracy and limits

- Phase times are within a few minutes of NASA in the tests (2026–2027). Outside 1900–2100, ΔT and the truncated series make errors grow.
- ΔT (TT − UT) is fixed at 69 s.
- `moonTransitHour` is a teaching approximation; real moonrise/moonset depends on the Moon's declination and your latitude.
- For official times, use your national observatory or NASA.

## Test

```
npm test
```

Open `demo/index.html` through a local web server to try it in the browser.

## Related

Other small parts from the same site: [mpm-pitch-detect](https://github.com/TomuYamashita/mpm-pitch-detect) (tuner pitch detection), [web-audio-metronome](https://github.com/TomuYamashita/web-audio-metronome), [audio-bpm-detect](https://github.com/TomuYamashita/audio-bpm-detect), [colored-noise](https://github.com/TomuYamashita/colored-noise), [chord-sheet-transposer](https://github.com/TomuYamashita/chord-sheet-transposer).

## References

- Jean Meeus, *Astronomical Algorithms*, 2nd ed., Willmann-Bell, 1998.
- NASA GSFC, [Phases of the Moon: 2001 to 2100](https://eclipse.gsfc.nasa.gov/phase/phases2001.html) (Fred Espenak).

## License

MIT
