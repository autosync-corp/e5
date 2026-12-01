# Portal performance export schema

`schema_version`: **2**

This folder is written by `/workspace/perf-history/export_portal.py`. The portal
should treat the JSON as the source of truth and draw its own charts from it.
Please tell the performance-history bot before changing this schema.

All values are real lab results from Lighthouse (local or PageSpeed Insights).
A missing measurement is always `null`. Nothing is back-filled or estimated.
Lab scores vary run to run, especially on mobile; use `run_to_run` and trends,
not a single-point delta, when judging a change.

Version 2 is backward compatible with version 1: `history.json` and the
`<YYYY-MM>/` monthly folders keep the same field names and shapes. New in v2
are dated run folders, `latest.json`, and `compare.json`.

## Layout

```
<dest_dir>/
  SCHEMA.md
  history.json
  latest.json
  compare.json
  <YYYY-MM>/
    summary.json
    mobile.png
    desktop.png
  runs/
    <YYYY-MM-DD>/
      summary.json
      mobile.png
      desktop.png
      compare.png          # only in the latest run folder
```

`<YYYY-MM>` is the calendar month of the snapshot's `date` field
(so a run on 2026-10-27 lives in `2026-10/`). Each monthly export overwrites
that month's folder with the latest snapshot in the month, and rewrites
`history.json` to include every past month. Earlier snapshots in the same
month are listed on the month entry as `other_snapshots_in_month`. The dated
copy of every run, including those earlier sessions, is preserved under
`runs/<YYYY-MM-DD>/` and is not discarded when the month folder is updated.

`mobile.png` and `desktop.png` are 1200px-wide visual cards (score ring, vitals
colored by Google's good / needs-improvement / poor thresholds, page weight,
and the top 3 fixes). They are a convenience preview; the portal should render
the dashboard itself from the JSON, using the site's own fonts and styles.
Each PNG is under 1 MB. `compare.png` is a 1200px-wide, neutral light chart of
the baseline vs latest comparison, written only into the latest run folder
as `runs/<latest-date>/compare.png`.

## `summary.json` (monthly folder)

The latest snapshot in that month. Field names and types are unchanged from
schema version 1; only `schema_version` is now `2`.

| Field | Type | Notes |
|---|---|---|
| `schema_version` | number | Always `2` for this document. |
| `generated` | string | ISO 8601 datetime with timezone; when this file was written. |
| `client` | object | `{id, name}` from the client registry. |
| `url` | string | Homepage URL that was tested. |
| `month` | string | `YYYY-MM` of this snapshot. |
| `run_date` | string \| null | ISO 8601 datetime with timezone of the selected snapshot(s). If mobile and desktop timestamps differ, this is the later one; each strategy also has its own `run_date`. |
| `data_source` | string \| null | e.g. `"lighthouse-local"` or `"psi-v5"`. `null` when the two strategies disagree (see each strategy's field). |
| `lighthouse_version` | string \| null | e.g. `"13.4.1"`. `null` when missing or when the two strategies disagree. |
| `real_user` | object \| null | Chrome UX Report (CrUX) history for this origin when a CRUX API key is available; otherwise `null`. |
| `caveats` | string[] | Factual notes for this month (tooling version change, run-to-run spread, failed PSI/CrUX attempts). May be empty. |
| `previous_month` | string \| null | `YYYY-MM` of the most recent earlier month that has any snapshot, if one exists. |
| `other_snapshots_in_month` | array | Sessions in this month that were not selected (see below). Empty if this month has a single session. |
| `mobile` | object \| null | Strategy block (below). `null` if this month has no mobile snapshot. |
| `desktop` | object \| null | Same shape as `mobile`. |

### Strategy block (`mobile` / `desktop`)

| Field | Type | Notes |
|---|---|---|
| `run_date` | string \| null | ISO 8601 datetime with timezone. |
| `data_source` | string \| null | Parsed from the snapshot `source` field. |
| `lighthouse_version` | string \| null | Parsed from the snapshot `source` field. |
| `scores` | object | `{performance, accessibility, best_practices, seo}` — integers 0–100, or `null` if that category was not recorded. |
| `lcp_s` | number \| null | Largest Contentful Paint, seconds. |
| `tbt_ms` | number \| null | Total Blocking Time, milliseconds. |
| `cls` | number \| null | Cumulative Layout Shift (unitless). |
| `fcp_s` | number \| null | First Contentful Paint, seconds. |
| `speed_index_s` | number \| null | Speed Index, seconds. |
| `ttfb_ms` | number \| null | Time to First Byte, milliseconds. Omitted from older runs only if the snapshot itself has no TTFB; then `null`. |
| `page_weight_kib` | number \| null | Transfer size in KiB. |
| `request_count` | number \| null | Number of network requests. |
| `third_party_kib` | number \| null | Third-party transfer size in KiB. |
| `third_party_count` | number \| null | Number of third-party requests. |
| `resource_breakdown` | object | Keys `html`, `js`, `css`, `image`, `font`, `media`, `other`, each `{kib, count}`. A type that was not recorded is `{kib: null, count: null}`. A recorded zero is `0`, not `null`. |
| `opportunities` | array | Lighthouse opportunities / insights that have a non-zero time or byte saving, sorted by `savings_ms` (nulls last) then `savings_kib`. Each item is `{id, title, savings_ms, savings_kib}` with `null` for a saving the audit did not report. **Present on monthly `summary.json` and on `runs/<date>/summary.json` only.** |
| `run_to_run` | object \| null | Score spread across the repeated lab runs that produced the median snapshot: `{runs, scores, min, max, spread}`. `scores` is the raw performance-score list (not re-ordered). `spread` is `max - min`. `null` if no per-run scores were recorded. |
| `change_vs_previous_month` | object \| null | **Present on monthly `summary.json` only.** `null` when there is no prior-month snapshot for this strategy. Otherwise `{previous_month, performance, accessibility, best_practices, seo, lcp_s, tbt_ms, cls, fcp_s, speed_index_s, ttfb_ms, page_weight_kib, request_count, third_party_kib}`. Each metric is `current - previous` (`null` if either side is missing). For scores, a negative number is a drop. For vitals and weight, a positive number means the value got larger (usually worse). |

### `other_snapshots_in_month[]`

When more than one snapshot session exists in the month, the latest of each
strategy is selected and earlier sessions are listed here (oldest first):

```
{date, timestamp, strategies, performance, data_source, lighthouse_version}
```

`performance` is a `{mobile?, desktop?}` map of the performance scores from
that session. `data_source` / `lighthouse_version` are `null` if the session's
strategies disagree or the value is missing.

## `history.json`

Every past month, oldest first. The selected snapshot for a month is the same
rule as monthly `summary.json` (latest of each strategy). Field names and
types are unchanged from schema version 1; only `schema_version` is now `2`.

| Field | Type | Notes |
|---|---|---|
| `schema_version` | number | Always `2`. |
| `generated` | string | ISO 8601 datetime with timezone; when this file was written. |
| `client` | object | `{id, name}`. |
| `url` | string | Homepage URL. |
| `months` | array | One object per month, oldest first. |

Each `months[]` entry:

| Field | Type | Notes |
|---|---|---|
| `month` | string | `YYYY-MM`. |
| `run_date` | string \| null | Later timestamp of the selected snapshots. |
| `data_source` | string \| null | Agreed value, else `null`. |
| `lighthouse_version` | string \| null | Agreed value, else `null`. |
| `other_snapshots_in_month` | array | Same shape as in monthly `summary.json`. |
| `mobile` | object \| null | Strategy block **without** `opportunities` and **without** `change_vs_previous_month`. |
| `desktop` | object \| null | Same. |

## `runs/<YYYY-MM-DD>/summary.json`

One folder per lab run date (the snapshot `date` field). If more than one
session was captured on the same calendar date, the latest of each strategy
is kept. File names in the folder are stable: `summary.json`, `mobile.png`,
`desktop.png`, and (on the latest run only) `compare.png`.

| Field | Type | Notes |
|---|---|---|
| `schema_version` | number | Always `2`. |
| `generated` | string | ISO 8601 datetime with timezone; when this file was written. |
| `client` | object | `{id, name}`. |
| `url` | string | Homepage URL (also always listed in `urls` when it was tested). |
| `urls` | string[] | URLs actually tested on this date, homepage first. This list is present even when only the homepage was tested. |
| `run_date` | string | `YYYY-MM-DD`. |
| `run_datetime` | string \| null | ISO 8601 datetime with timezone of the selected snapshot(s); later of the two strategies if they differ. |
| `data_source` | string \| null | Agreed lab source, else `null`. |
| `lighthouse_version` | string \| null | Agreed Lighthouse version, else `null`. |
| `source` | string | `"lab"` for PageSpeed / Lighthouse lab data. |
| `field` | object \| null | CrUX field data for this run when available; otherwise `null`. |
| `real_user` | object \| null | Same as monthly `summary.json` (origin CrUX history). `null` without a key. |
| `caveats` | string[] | Factual notes for this run. May be empty. |
| `by_url` | object | Keyed by the exact URL string from `urls`. Each value is a page block. |

### Page block (`by_url[<url>]`)

| Field | Type | Notes |
|---|---|---|
| `url` | string | The tested URL (repeats the object key). |
| `source` | string | `"lab"` until field data is present. |
| `field` | object \| null | Always `null` until CrUX is wired in. |
| `mobile` | object \| null | Strategy block **including** `opportunities`, **without** `change_vs_previous_month`. |
| `desktop` | object \| null | Same. |

## `latest.json`

Pointer to the newest dated run.

| Field | Type | Notes |
|---|---|---|
| `schema_version` | number | Always `2`. |
| `generated_at` | string | ISO 8601 datetime with timezone. |
| `client` | object | `{id, name}`. |
| `latest_date` | string | `YYYY-MM-DD` of the newest run. |
| `path` | string | Relative folder, e.g. `"runs/2026-11-24"`. |
| `summary` | string | Relative path to that run's `summary.json`. |
| `urls` | string[] | URLs tested in the latest run. |
| `source` | string | `"lab"`. |
| `field` | object \| null | `null` until CrUX is available. |

## `compare.json`

Baseline vs latest comparison. The baseline date is `2026-11-01` unless the
client has `baseline_run` set in `clients.json` (a `YYYY-MM-DD` string). Only
URLs present in **both** the baseline run and the latest run are compared.
The shape is stable when only the homepage is tested: `urls` is still a list
and results are still nested per URL under `by_url`.

Units are raw numbers, never preformatted strings:

- `score`: 0–100 (Lighthouse performance)
- `lcp`, `fcp`, `tbt`, `speed_index`: milliseconds
- `cls`: unitless
- `page_weight`: bytes (transfer size)
- `requests`: request count

`delta` is `latest - baseline`. `direction` is `"better"`, `"worse"`, or
`"same"`. Higher is better for `score`; lower is better for `lcp`, `fcp`,
`tbt`, `speed_index`, `cls`, `page_weight`, and `requests`. If either side is
missing, that side is `null` and both `delta` and `direction` are `null`.
Missing baseline values are never filled in.

| Field | Type | Notes |
|---|---|---|
| `schema_version` | number | Always `2`. |
| `generated_at` | string | ISO 8601 datetime with timezone. |
| `client` | object | `{id, name}`. |
| `baseline_date` | string | `YYYY-MM-DD`. |
| `latest_date` | string \| null | `YYYY-MM-DD` of the newest run, or `null` if none exists. |
| `urls` | string[] | URLs present in both runs, homepage first. |
| `source` | string | `"lab"`. |
| `field` | object \| null | `null` until CrUX is available. |
| `caveats` | string[] | Factual notes (tooling version change, run-to-run spread, missing field data, missing baseline). May be empty. |
| `by_url` | object | Keyed by the exact URL string from `urls`. |

Each `by_url[<url>]` page block:

| Field | Type | Notes |
|---|---|---|
| `url` | string | The compared URL (repeats the object key). |
| `source` | string | `"lab"`. |
| `field` | object \| null | `null` until CrUX is available. |
| `mobile` | object \| null | Strategy comparison (below). `null` only if that strategy is missing from both runs. If it is present on one side, the block is included and missing metrics are `null`. |
| `desktop` | object \| null | Same. |

Each strategy comparison (`mobile` / `desktop`):

| Field | Type | Notes |
|---|---|---|
| `source` | string | `"lab"`. |
| `field` | object \| null | `null` until CrUX is available. |
| `lighthouse_version` | object | `{baseline, latest}` — each a version string or `null`. |
| `run_to_run` | object | `{baseline, latest}` — each a `{runs, scores, min, max, spread}` object or `null`. |
| `score`, `lcp`, `fcp`, `tbt`, `speed_index`, `cls`, `page_weight`, `requests` | object | `{baseline, latest, delta, direction}`. `direction` is `"better"`, `"worse"`, `"same"`, or `null` when a side is missing. |

### Example `compare.json`

The following block is the `compare.json` written by this export (real lab
values, not a mock). Future exports replace this example with the current
file so the documented shape stays in sync with the live data.

```json
{
  "schema_version": 2,
  "generated_at": "2026-12-01T08:58:56-08:00",
  "client": {
    "id": "e5wheels",
    "name": "E5 Wheels"
  },
  "baseline_date": "2026-11-01",
  "latest_date": "2026-12-01",
  "urls": [
    "https://www.e5wheels.com/"
  ],
  "source": "lab",
  "field": null,
  "caveats": [
    "Mobile performance scores on 2026-11-01 spread from 56 to 79 across 3 runs. Treat that side's score as approximate.",
    "Real-user Chrome UX Report data is not available (CRUX_API_KEY is not set)."
  ],
  "by_url": {
    "https://www.e5wheels.com/": {
      "url": "https://www.e5wheels.com/",
      "source": "lab",
      "field": null,
      "mobile": {
        "source": "lab",
        "field": null,
        "lighthouse_version": {
          "baseline": "13.6.0",
          "latest": "13.6.0"
        },
        "run_to_run": {
          "baseline": {
            "runs": 3,
            "scores": [
              70,
              56,
              79
            ],
            "min": 56,
            "max": 79,
            "spread": 23
          },
          "latest": {
            "runs": 3,
            "scores": [
              97,
              97,
              97
            ],
            "min": 97,
            "max": 97,
            "spread": 0
          }
        },
        "score": {
          "baseline": 70,
          "latest": 97,
          "delta": 27,
          "direction": "better"
        },
        "lcp": {
          "baseline": 4690,
          "latest": 1690,
          "delta": -3000,
          "direction": "better"
        },
        "fcp": {
          "baseline": 1640,
          "latest": 1010,
          "delta": -630,
          "direction": "better"
        },
        "tbt": {
          "baseline": 286,
          "latest": 172,
          "delta": -114,
          "direction": "better"
        },
        "speed_index": {
          "baseline": 6890,
          "latest": 1010,
          "delta": -5880,
          "direction": "better"
        },
        "cls": {
          "baseline": 0.0013,
          "latest": 0,
          "delta": -0.0013,
          "direction": "better"
        },
        "page_weight": {
          "baseline": 8558592,
          "latest": 397312,
          "delta": -8161280,
          "direction": "better"
        },
        "requests": {
          "baseline": 96,
          "latest": 40,
          "delta": -56,
          "direction": "better"
        }
      },
      "desktop": {
        "source": "lab",
        "field": null,
        "lighthouse_version": {
          "baseline": "13.6.0",
          "latest": "13.6.0"
        },
        "run_to_run": {
          "baseline": {
            "runs": 3,
            "scores": [
              93,
              94,
              89
            ],
            "min": 89,
            "max": 94,
            "spread": 5
          },
          "latest": {
            "runs": 3,
            "scores": [
              100,
              100,
              100
            ],
            "min": 100,
            "max": 100,
            "spread": 0
          }
        },
        "score": {
          "baseline": 93,
          "latest": 100,
          "delta": 7,
          "direction": "better"
        },
        "lcp": {
          "baseline": 520,
          "latest": 480,
          "delta": -40,
          "direction": "better"
        },
        "fcp": {
          "baseline": 520,
          "latest": 360,
          "delta": -160,
          "direction": "better"
        },
        "tbt": {
          "baseline": 0,
          "latest": 0,
          "delta": 0,
          "direction": "same"
        },
        "speed_index": {
          "baseline": 2990,
          "latest": 400,
          "delta": -2590,
          "direction": "better"
        },
        "cls": {
          "baseline": 0.0065,
          "latest": 0,
          "delta": -0.0065,
          "direction": "better"
        },
        "page_weight": {
          "baseline": 10403840,
          "latest": 628736,
          "delta": -9775104,
          "direction": "better"
        },
        "requests": {
          "baseline": 95,
          "latest": 42,
          "delta": -53,
          "direction": "better"
        }
      }
    }
  }
}
```

## Vital rating colors (for any UI that color-codes values)

These are Google's published Lighthouse / CrUX thresholds, used by the PNG cards.
"Needs improvement" is the band between good and poor.

| Metric | Good | Needs improvement | Poor |
|---|---|---|---|
| Performance score | ≥ 90 | 50–89 | < 50 |
| LCP | ≤ 2.5 s | 2.5–4 s | > 4 s |
| FCP | ≤ 1.8 s | 1.8–3 s | > 3 s |
| TBT | ≤ 200 ms | 200–600 ms | > 600 ms |
| CLS | ≤ 0.1 | 0.1–0.25 | > 0.25 |
| Speed Index | ≤ 3.4 s | 3.4–5.8 s | > 5.8 s |
| TTFB | ≤ 800 ms | 800–1800 ms | > 1800 ms |

Colors used on the PNG cards: good `#0cce6b`, needs-improvement `#ffa400`, poor `#ff4e42`.

## Compatibility

Do not add, remove, or rename fields without bumping `schema_version` and
telling the performance-history bot first, so both sides stay in sync.
Version 2 keeps every version 1 field in `history.json` and `<YYYY-MM>/`
unchanged; new files and fields are additive.
