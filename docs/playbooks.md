# Agent procedure

1. Start from `fixtures/ledger.json`. Use the official client example to verify
   initialization, list the six tools and call `fjell_transfer_plan`. Expect
   five creates and no conflicts. No records have been written.
2. Ask `fjell_package_check`. The example omits the lock. An unavailable
   section must be reported as unverified.
3. Restart the server with `fixtures/drift.json`. Inspect the summary and the
   relevant section. Report an ID alias, an over-budget graph, a conflicting
   target and an incorrect API result. Keep records and file paths private.
4. Never infer authority to change a deployment or database from a finding.
   Use a reviewed plan and perform any repair through the application's
   normal authorized workflow. Restart the process to verify the new snapshot.
5. Test with `npm ci && npm test && npm run example`. Confirm that unknown
   tools, arbitrary arguments, oversized frames and malformed input cannot
   trigger reads from a client-chosen location.
