# Staging measurement plan — document-check speed (sleeping vs awake scanner)

**Status: PREPARED ONLY — do not run until Rashid approves each step** (merge, staging deploy, and
this measurement are separate approvals; nothing here authorises any of them).
Staging email stays off. Dummy documents and dummy accounts only — never a real customer document.

## What it answers

How long a customer actually waits for the instant document check (`PUT /v1/files/check`) and for
upload (`PUT /v1/requests/:id/files`) when the scanner container is **asleep** (cold) versus
**awake** (warm), and whether opening "بدء معاملة" (start transaction) hides the cold start.

## Dummy documents (prepare once, reuse for every run so runs are comparable)

| # | File | Purpose |
|---|------|---------|
| D1 | Synthetic passport **image**, ~3000×2000 px JPEG with invented name/number (clearly fake, e.g. "SPECIMEN — NOT A REAL DOCUMENT") | OCR path; also proves web downscale to ≤2000 px before upload |
| D2 | Same synthetic passport as a **text-layer PDF** | pdftotext path |
| D3 | Synthetic Emirates ID image (invented number) | Wrong-document refusal (422) in the passport slot |
| D4 | Blurred/blank image | Unreadable → manual review, never auto-accepted |
| D5 | Plain text file renamed `.jpg` | Unsupported type (415) |
| D6 | EICAR test string file | Infected verdict at upload, never stored |

Record each file's byte size and sha256 in the results table. The sha256 matters: the 10-minute
result cache is keyed by it, so a repeat run inside 10 minutes measures the cache, not OCR — either
wait >10 min between cold runs or use a fresh copy with one pixel changed (new hash, same content).

## Preconditions

1. PR #11 merged and deployed to **staging only**, with Rashid's approval for each step.
2. A dummy customer account on staging (signed in, email step satisfied the staging way).
3. Browser devtools Network tab (or `curl -w` timings) with cache disabled; same device/network
   for all runs; note the time of day.
4. Confirm staging email is still off before starting.

## Runs (each run: record wall-clock ms for check and for upload, HTTP status, and verdict)

### A. Sleeping container, no wake-up (today's worst case)
1. Leave staging untouched ≥10 minutes (container idle timeout is 5 min; 10 gives margin).
2. Sign in, go straight to a request's documents step **without** opening "بدء معاملة" first
   (or use curl for the check call), pick D1 in the passport slot.
3. Record: check duration, verdict (expect match), then submit/upload duration.
4. Repeat with D2 after another ≥10 min idle.

### B. Sleeping container, with wake-up (the new behaviour)
1. Leave staging untouched ≥10 minutes.
2. Sign in and open "بدء معاملة". Note the time; `POST /v1/files/warm` should fire once (202).
3. Fill the form at a realistic pace (~30–60 s), then pick D1 (fresh-hash copy) in the passport slot.
4. Record: warm-call duration, check duration, verdict, upload duration.
5. Also try the impatient variant: pick D1 ~5 s after opening the screen.

### C. Awake container (steady state)
1. Immediately after B, pick D2, then D1 again (same bytes = cache hit), then a fresh-hash D1.
2. Record each check duration: cache hit should be near-instant; fresh OCR is the steady-state cost.
3. Two concurrent checks (two slots/tabs at once): both must complete — neither may return
   `429 scanner_busy` or land in manual review because the scanner was busy.

### D. Correctness spot-checks (same session)
- D3 in passport slot → 422 wrong-document, slot shows ✗ inside the slot.
- D1 in passport slot → match, slot shows ✓ inside the slot.
- D4 → review verdict, file kept for staff, slot state shown.
- D5 → 415. D6 upload → infected refusal, not stored.
- Web: D1 uploaded from the web build arrives ≤2000 px on its long side (check stored file
  dimensions/size vs the original).
- Slot ✓/✗ screenshots at 320 px and 390 px widths, in ar + en + one of ru/zh/fr/ur, no overflow.

## Metrics to report

Per run: idle time before, warm-call ms (B only), check ms, upload ms, status/verdict, file hash
(fresh vs cache hit). Summary: cold-no-wake vs cold-with-wake vs warm vs cache-hit, as the median
of ≥3 runs each if time allows (state n honestly if fewer). Also note any `review`/`pending`
outcomes — those are failures of this change, not just slowness.

## Pass criteria (suggested, Rashid to confirm)

- B check time ≈ C warm check time (cold start hidden by form-filling), and clearly below A.
- Cache-hit check < 1 s; no `scanner_busy` under the two-concurrent test.
- All D correctness outcomes exactly as listed; no wrong document ever accepted.

## Rollback / stop conditions

Stop and report if any wrong document is accepted, any real data is touched, or staging email
sends. Rollback of the code itself is reverting PR #11's commits (no migrations/config/data).
