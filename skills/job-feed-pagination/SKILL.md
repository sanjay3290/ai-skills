---
name: job-feed-pagination
description: Debug duplicate job cards, cursor loops or early stops in a paginated job importer using captured pages. Use only for job feed pagination tests.
license: Apache-2.0
---

# Check job feed pagination

Use Node.js 22 or later. Run commands from this skill directory. Start with the user's saved pages. No network or account is needed for the offline checks.

## Reproduce

1. Keep the search filters fixed and set the page size to three. Request each next page with the previous response's cursor.
2. Make a local JSON array in request order. Keep only the jobs' stable IDs and each page's next_cursor. Replace private IDs and cursors with consistent labels so equality is preserved. Never include headers or keys.
3. Run the offline fixtures, then pipe the array to the checker.

```sh
node scripts/check.mjs --test
echo '[{"jobs":[{"id":"a"}],"next_cursor":"x"},{"jobs":[{"id":"b"}]}]' | node scripts/check.mjs --stdin
```

Expect two pages, two unique IDs and hasNext false. The first page is short but still has a cursor. If hasNext is true on the final capture, report partial coverage.

## Diagnose the transition

- Repeated cursor with new IDs: check whether the importer stored the next token before scheduling its next request. Stop the loop.
- Duplicate ID with a different cursor: compare the raw responses before changing UI deduplication. Check for a stable sort tie-breaker.
- Clean responses but repeated cards: verify the client cache key includes the cursor. Change one filter mid-request and check that the stale response gets discarded.
- A page after a terminal response: check whether a missing cursor caused the importer to restart at page one.

Report the first failing transition and add a fixture to the importer’s tests. Keep raw cursors out of logs.

## Optional live comparison

Only if the user wants a public baseline, run `node scripts/check.mjs --demo`. This requests up to three pages from the daily US sample of The [Jobs API](https://thejobsapi.com). It sends only the page size and the sample's own cursor. No project data or credentials leave the machine. A network failure leaves the comparison inconclusive.
