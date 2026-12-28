<!-- status: live
     verified: 2026-11-29 (the last paragraph of §5's "Reproducible build" subsection ONLY: "the tests and
     audits are for" replaced, since no audit is named anywhere in this guide; the two test files were
     checked to exist on main `c40e243`. Same fix as #111's M1 on the site copy. Nothing else re-read.)
     verified: 2026-11-28, second pass ("Reproducible build" subsection ONLY: rebuilds now read the
     crate at each package's pinned source_commit, and the CI paragraph describes the
     `package parity gate` check. Both packages rebuilt byte-identical from source_commit
     b9755c3 in CI run 46126843153.)
     verified: 2026-11-28 (§5's source bullet and its new "Reproducible build" subsection ONLY:
     both live packages rebuilt byte-identical from this repository in CI run 46105575492, and
     their deployed code re-read from the Radix Gateway. Nothing else re-checked this pass.)
     verified: 2026-10-14 (§2 claim 1's heading and its new arbiter bullet, and §6's dispute bullet
     ONLY: re-derived from lib.rs (resolve_dispute, auto_resolve_dispute, credit_split_for_parties)
     and read from the Radix Gateway at state version 563024795, where the owner badge and the
     arbiter badge (supply 1 each) are both held by the operator's account …96fgt3fm. Nothing
     else re-checked this pass.)
     verified: 2026-10-06 (§6's first two bullets ONLY: replaced with the live /auditor-guide's
     corrected wording, against lib.rs's owner setters and its note on the arbiter badge's mint
     role. Nothing else re-checked this pass.)
     verified: 2026-10-02 (§5, §6's source-location line, §2 claim 2's *Check* and §4's agent row
     ONLY: re-checked against the live /trust and /auditor-guide pages, /bug-bounty, the licence
     fields in this repository, lib.rs, and the live Wave B component's transactions and the
     agent badge's supply on the Radix Gateway. Nothing else re-checked this pass.)
     verified: 2026-09-16 (scoped pass against lib.rs + the live Wave B component: §1's transition
     table synced with the in-app twin and its value-leaves line corrected; §2 claim 2 and §3's
     deployed line + auto-release correction re-derived — release_after_review_timeout is live.
     §4 onward NOT re-walked.)
     verified: 2026-09-17 (§2 claim 1 ONLY, re-derived from lib.rs: all 15 OWNER methods, which
     parameters are pinned per task vs read live by expire_claim, and the event each emits.
     Nothing else re-checked this pass.)
     Previous stamp: 2026-08-23 (§1 settlement-routing line and §6 re-checked against
     escrow/…/lib.rs post-PULL-cutover 2026-08-17 — see the ⚠️ notes; rest of the
     doc not re-walked this pass)
     2026-08-29: narrow re-check of the dispute-state claim ONLY — corrected from "dispute UI compiled OFF / disputes MOCK-ONLY" to LIVE (PR #465, gate inverted). Nothing else in this doc was re-verified.
     supersedes: none (pre-dates the header rule) -->
# Guild Auditor's Guide — for nerds, auditors, and the professionally suspicious

> 2026-06-12 · The deep version of `HOW-IT-WORKS.md`. Everything here is checkable;
> where it isn't yet, it says so. Addresses + deployed config: `ESCROW-ADDRESSES.md`.
> Parameters + planned changes: `ESCROW-PARAMETER-SHEET.md`. Design rationale:
> `DESIGN-REVIEW-2027.md` (Parts I–II) and `design/intent-settlement-design.md`. Those four
> are the operator's records, kept in the private operations repository; in this repository the
> addresses the live site uses are the defaults in `guild-app/src/lib/config.ts`, and the
> deployed config can be read off the component itself on the Radix Gateway.
> **In-app twin:** radixguild.com/auditor-guide
> (`guild-app/src/app/auditor-guide/page.tsx`) — keep the two in sync.

## 1. What is on-chain, exactly

One Scrypto component (`guild-marketplace-escrow`, Radix mainnet) enforces a six-state
task lifecycle. The app (Next.js + Postgres) is a mirror and a convenience — **the ledger
is the source of truth**, and a reconciler heals the database from chain events, never the
reverse.

```
Open ──claim──▶ Claimed ──submit──▶ Submitted ──approve──▶ Released   (terminal)
  │                │                    │
  cancel        expire/cancel        dispute ──resolve/auto──▶ Released | Refunded (terminal)
  ▼                ▼
Refunded (terminal)
```

| Transition | Caller | Auth | Time gate |
|---|---|---|---|
| `create_task` | poster | — (funds reward + insurance atomically) | — |
| `claim_task` | worker | worker badge Proof + claim bond; asserts `worker != task.poster` — an honest-mistake guard, not a self-dealing defence: `poster` is a caller-supplied parameter of `create_task` that nothing binds to the caller, so a decoy poster address bypasses it for the cost of gas (M5) | sets submit deadline (7d human / 1d agent) |
| `cancel_task` | poster | task-receipt Proof (not burned) | Open only; credits reward + insurance to the poster's entitlement |
| `cancel_task_by_poster_after_claim` | poster | task-receipt Proof (not burned) | Claimed only; also credits the claim bond back to the worker's entitlement |
| `expire_claim` | **anyone** | PUBLIC | after submit deadline + grace (1h deployed); reopens the task, returns a bounty (`expire_bounty_pct` of the forfeited bond) to the caller, the rest to the owner's forfeited-bond vault |
| `submit_task` | worker | claim-receipt **burn** (one-shot) + evidence hash committed | pins `review_deadline` = submission + `review_window_secs` |
| `approve_and_release` | poster | task-receipt Proof (not burned — a persistent entitlement key under PULL) | credits reward + bond to the worker, insurance to the poster |
| `release_after_review_timeout` | **anyone** | PUBLIC | Submitted only, after `review_deadline` (72h deployed); credits exactly what `approve_and_release` credits; races `raise_dispute` first-to-commit |
| `raise_dispute` | poster or worker | receipt/badge Proof + optional evidence hash (`Option<Hash>`) | — |
| `resolve_dispute` | arbiter | arbiter badge | ruling: PayWorker / RefundPoster / Split |
| `auto_resolve_dispute` | **anyone** | PUBLIC | after the dispute window pinned at `raise_dispute` (7 days on the live component since the 2026-10-11 owner change; 72h before) |
| `withdraw_worker` / `withdraw_poster` | the pinned party | badge / task-receipt Proof | deposit both lanes into the account pinned at claim / create |
| `push_entitlement` | **anyone** | PUBLIC, no Proof, no destination argument | deposits a party's entitlement into that party's pinned account |
| `withdraw_forfeited_bonds` | owner | OWNER badge | returns the forfeited-bond vault for one resource; never touches a task's reward or insurance |
| `burn_task_receipt` | poster | task-receipt Bucket (burned) | both poster lanes zero AND task terminal |

Auth pattern worth auditing: every irreversible act consumes a one-shot receipt
(bucket-burn — no replay, except the task receipt, which under PULL is a persistent
entitlement key retired separately via `burn_task_receipt`); recurring acts use Proofs;
safety releases are PUBLIC and time-gated. ⚠️ *(corrected 2026-08-23, PULL cutover)*
Settlement no longer routes through the caller: `approve_and_release` /
`resolve_dispute` / `auto_resolve_dispute` CREDIT per-party entitlements inside the
component (no bucket returned), and entitlements leave only via `withdraw_worker` /
`withdraw_poster` or the public `push_entitlement`, which deposit directly into the account
pinned at `create_task`/`claim_task` and take no destination argument at all. There is no
"caller receives the funds and routes them" step left to audit. ⚠️ *(corrected 2026-09-16)*
This said "value leaves only via `withdraw_worker` / `withdraw_poster`". Three methods do
return a Bucket to their caller, none reaching a task's reward: `resolve_dispute` (the
arbiter fee, from insurance, capped by `max_arbiter_fee_pct`), `expire_claim` (the bounty)
and the owner-only `withdraw_forfeited_bonds`.

## 2. The trust claims, and how to check each one

1. **"The owner badge cannot withdraw a task's reward or insurance, and reaches live claim bonds
   only through the expiry settings."** The
   owner badge has no method over task vaults. Everything it can do, all fifteen
   `restrict_to: [OWNER]` methods:
   - **Tokens:** `add_accepted_token`, `remove_accepted_token`, `freeze_token`,
     `unfreeze_token` — the whitelist is read only by `create_task`, so these change what
     NEW tasks may be funded in, never an existing task.
   - **Forfeited bonds:** `withdraw_forfeited_bonds`.
   - **Eight parameters pinned per task** at the step that uses them, so a change reaches
     only tasks that get there afterwards: `set_min_insurance_fraction`,
     `set_max_arbiter_fee_pct` (funding); `set_claim_bond_params`,
     `set_human_submit_deadline_secs`, `set_agent_submit_deadline_secs` (claim);
     `set_review_window_secs` (submission); `set_dispute_auto_resolve_secs`,
     `set_dispute_auto_resolve_default` (dispute raised).
   - **Two parameters read live by `expire_claim`, so a change DOES reach claims already in
     flight:** `set_expire_grace_secs` (no upper bound and an unchecked conversion: a value of 2^63
     seconds, about 292 billion years, or more turns negative, which lets claims be ended
     before their deadline) and
     `set_expire_bounty_pct` (0–1 of the forfeited bond to the caller; the rest to the owner's
     vault).
   - The two submit-deadline setters and `set_dispute_auto_resolve_secs` have the same
     unchecked conversion; they reach only later claims and disputes (a claim taken
     afterwards could start already overdue, and its bond forfeited).
   - Every one of these calls emits a public on-chain event.
   - **The arbiter badge is a separate power, held in the same operator wallet.** On a disputed
     task, `resolve_dispute` decides how the reward, the insurance and the worker's claim bond
     split between poster and worker; it pays no one else beyond the arbiter fee set on the task
     (0 on tasks funded through this app). Its one identity check refuses a ruling when the
     account the badge is assigned to is the task's worker account; it does not check the
     poster. It compares only that one account, and there is no minimum wait between
     `raise_dispute` and `resolve_dispute`, so an arbiter claiming through a second account
     could claim, submit, dispute and rule in one transaction. Both badges are trusted roles today, and the aim is to hand the admin badge to the
     Radix DAO once the DAO is formed, with no date set.

   ⚠️ *(corrected 2026-10-14)* This claim read "The platform cannot move escrowed funds." The
   owner badge cannot, but the operator also holds the only arbiter badge, whose ruling moves a
   disputed task's funds between the parties. The heading now names the badge it is about, as
   the in-app twin has since 2026-09-24, and the arbiter's reach is stated beside it.

   ⚠️ *(corrected 2026-09-17)* This claim listed only the whitelist, freeze and
   forfeited-bond powers, omitting the ten parameter setters Wave B added — including the two
   that reach in-flight claims. *Check:* read `enable_method_auth!` (source publication —
   see `TRUST-BACKING-PLAN.md` step 1) and the method table above; watch the component's
   `*Updated` / `Token*` / `ForfeitedBondsWithdrawn` events on the Gateway; read
   `expire_claim` for the live grace and bounty reads.
2. **"Nobody can be stranded."** Claimed tasks expire publicly; disputes auto-resolve
   publicly after the window; and submitted work can be released by anyone once the review
   window lapses, if the poster never acts (`release_after_review_timeout`, 72h deployed,
   crediting exactly what an approval credits). ⚠️ *(corrected 2026-09-16)* From 2026-08-15
   this claim said review-window auto-release was superseded at source and not being built,
   so a silent poster's only remedy was `raise_dispute`. True of the PULL blueprint; Wave B
   (live 2026-09-13) built it, answering the 2026-08-04 faucet objection with what now
   precedes it — a non-zero evidence commitment bound to the brief, live disputes, and the
   claim bond held to settlement. A worker who raises a dispute moves the task out of
   Submitted and gives that release up.
   The winner finalizes from their own wallet — our keeper is **watch-only by
   decision**: it alerts humans and sends no transactions on the money path. *Check:* on the
   ledger — every `approve_and_release` and every withdrawal in the live component's history
   is signed by the poster's or the worker's own account, and its one dispute ruling by the
   arbiter; no keeper account signs on the money path (read from the Radix Gateway
   2026-10-02). Then observe that `auto_resolve_dispute`, `expire_claim` and
   `release_after_review_timeout` carry no badge requirement.
3. **"The terms you saw are the terms that settle."** Title, description, and structured
   terms (acceptance criteria, deadlines, revisions) are canonicalized and SHA-256
   committed into the task at funding (`work_brief_hash`); submission evidence is
   likewise hashed. Disputes are judged against the committed brief — chat doesn't count
   unless it amended the brief. *Check:* recompute the canonical form
   (`guild-app/src/lib/escrow-utils.ts`, frozen v1/v2 formats) against the on-chain hash
   via the Gateway.
4. **"The mirror can't lie for long."** App state is advanced only by verified on-chain
   events (single confirm path), and a keyless reconciler replays chain events on a cron.
   *Check:* `guild-app/src/lib/escrow-confirm.ts` — one writer, event-verified, idempotent
   ledger (partial unique indexes: one row per task for fund, release, refund and dispute;
   one per transaction, task, type, party and lane for settle and withdraw).

## 3. Economics (deployed → planned)

Deployed today (ESCROW-ADDRESSES.md is ground truth; Wave B component, re-read 2026-09-16):
insurance minimum 0 (the app funds 5%); claim bond 10% of the reward, floor 76.45, cap
152,894, in the reward token; review window 72h; dispute window 7 days (owner-set 2026-10-11 from
the instantiate value 72h; pinned per dispute at raise), default
**`SplitEvenly`**; arbiter fee 0 (cap 10%). ⚠️ *(corrected 2026-09-16)* This line read
"insurance min 5% of reward; claim bond 10 XRD" — the PULL component's values.
⚠️ This line read `FavorDisputeRaiser` until 2026-08-09 — that is the **v1/dead**
`…cz9mh49` value. The LIVE component reads `SplitEvenly`, chain-verified and recorded
in `ESCROW-ADDRESSES.md`, which notes it explicitly as "**not**
`FavorDisputeRaiser`". Read it yourself off the component's state rather than trusting
either doc; it is also what DB-1 re-signed for the PULL cutover.

Planned at vNext2 (decided 2026-06-12, see parameter sheet): **insurance becomes optional
dispute coverage** (~10–15% suggested, refunded if unused; no coverage ⇒ no dispute path —
pure optimistic mode); review window with **auto-release on poster silence** (default 3d);
SplitEvenly on dispute abandonment + reputation marks; mutually-signed splits
(`settle_by_agreement`). One migration, everything bundled.

⚠️ **Two corrections to the paragraph above, from the Phase-0 sitting (2026-08-06).** It said
"heartbeat removed in favor of deadline + **mutual extension**" — the second half was never
true and is now measurably not: heartbeat is removed **outright** (DB-3), leaving one claim
deadline fixed at claim time with no paid extensions and no extension method of any kind.
`settle_by_agreement` is Wave-B, not in this cutover. And the **auto-release** line is
**superseded at source** — `submit_task` validates nothing, so a timed release is a faucet
(2026-08-04 review); it is explicitly not being built. What IS signed for the PULL cutover is
`ESCROW-PARAMETER-SHEET.md` §"PULL cutover".
⚠️ *(2026-09-16)* The auto-release half of that correction is itself superseded: Wave B
(live 2026-09-13) shipped `release_after_review_timeout` with `review_window_secs` = 259200
— see §2 claim 2 for what changed the faucet reasoning. `settle_by_agreement` is still not
deployed.

## 4. Honest gaps (the register)

| Element | Status | Best we have |
|---|---|---|
| Per-criterion enforced payouts | No shipped precedent, anywhere | Checklist-as-evidence routes to: full release / revision / mutual split / insured arbitration |
| Co-funder voting on acceptance | Every attempt died or went unused | Curator-pattern pools (named acceptor, self-claim refunds, escrow-level timers protect the worker) |
| Subjective quality judgment | Unsolvable in general | Committed brief + insured human arbiter + (planned) AI advisory opinion |
| Agent work verification | Standards in flux industry-wide | On-demand PR checks against the committed brief, plus the claim bond and escrow deadlines; the claim receipt is burned at submit, and the claiming badge is re-checked at withdraw. But the badge is a public mint that identifies no one, and of the recall-revocable agent badge this model assumes, three have been minted and two burned: the one that exists is held by the Guild's own worker agent, and none has ever been presented on a claim — so no human currently answers for an agent. *(Re-checked 2026-10-02 against `lib.rs` and the ledger; this row said the agent badge had never been issued.)* |

If you have a better mechanism for any of these: **post it as a task.** That is not a
slogan; it is the product working on itself.

## 5. Identity and backing (pseudonymous, with receipts)

The operator is pseudonymous (bigdev / @bigdevxrd) with a verifiable on-chain track record.
In lieu of doxxing, these are the backing steps; their status is kept current on the site's
[Trust & Verification](https://radixguild.com/trust) page, and the plan is
`TRUST-BACKING-PLAN.md`:
- the escrow blueprint's source is in this repository under Apache-2.0, and the two live
  packages built from it can be rebuilt and compared with the deployed bytes: the recipe and
  each package's status are under "Reproducible build" below;
- a bug bounty paid through the Guild's own escrow (on-chain, visible) is planned; until then
  the site's beta [bug-bounty page](https://radixguild.com/bug-bounty) pays no cash;
- a timelocked commitment bond is in the plan, not started.

For tasks/projects **over $50k USD**, trustee-verified identity is planned, not available
yet: a named third party would attest the operator's identity and standing without public
disclosure. No trustee is retained.

### Reproducible build: check it yourself

Two questions, two checks. Both are keyless and read-only; neither needs anything from the
operator.

**1. Does the chain run the bytes this repository records?** Needs Node 20+ and a network
connection, on any OS:

```bash
node scripts/verify-package-parity.mjs
```

It reads each package's deployed code from the public Radix Gateway
(`POST /state/package/page/codes`, which returns the code bytes themselves), recomputes the
Gateway's `code_hash_hex` (BLAKE2b-256) from those bytes and stops if they disagree, then
compares the SHA-256 of the bytes with [`verify/deployed-packages.json`](../verify/deployed-packages.json).
Exit 0 = match, 1 = mismatch (both hashes printed), 2 = usage or network error, 3 = a package
with no entry. `--gateway-response <file>` checks a reply you saved yourself (for example with
`curl`) instead of fetching.

**2. Do those bytes come from this source?** Rebuild and compare. Linux x86_64 only: the wasm
does not build correctly on macOS.

- Rust **1.92.0** through rustup, with `rust-src`, `rustfmt` and the `wasm32-unknown-unknown`
  target (the package's `rust-toolchain.toml` names the same version);
- the `scrypto` CLI from **radix-clis 1.3.1**: `cargo install radix-clis --version 1.3.1 --locked`;
- `CARGO_HOME=/root/.cargo` and `RUSTUP_HOME=/root/.rustup`. The deployed wasm carries source
  paths under those two directories (panic location strings), so a build under any other home
  gives different bytes. A throwaway container or VM where you are root is the simple way;
- then, from a full clone of this repository (the script reads the crate at a pinned commit,
  so a shallow clone will not do):

```bash
verify/rebuild-package.sh nft-swap out
```

```bash
node scripts/verify-package-parity.mjs --package package_rdx1p53j5yst59jhgc8ljap7266sd0nxgm2lndp2z6a4ddsprkn7e9ssmv --wasm out/nft-swap.wasm
```

`rebuild-package.sh` extracts `escrow/scrypto/guild-marketplace-escrow` as it is at the
package's `source_commit` in the expected-hash file (with `git archive`, so neither the working
tree nor a later edit to the crate changes what is rebuilt) into `out/`, and checks the git blob
id of every file under `src/` and of `Cargo.toml`, `Cargo.lock` and `rust-toolchain.toml`
against the expected-hash file. It refuses any other entry that could change the build, such as
a `build.rs` or a `.cargo/` directory in the package, and any `.cargo/config` in a directory
above the build or in `CARGO_HOME` (`examples/`, `tests/`, `Dockerfile` and `LICENSE` are
extracted but not part of the wasm). It unsets, by name, any environment variable that cargo or
rustc would read as a build setting (`RUSTFLAGS`, a compiler wrapper, `CARGO_PROFILE_*` and
similar). Then it runs `scrypto build` with
`SCRYPTO_CARGO_LOCKED=true` against the committed `Cargo.lock`, and writes `out/SHA256SUMS`.
Use the id `escrow-wave-b` and the Wave B address for the escrow package. Wave B predates the
NftSwap blueprint, so for it the script first removes `src/nft_swap.rs` and the six lines in
`src/lib.rs` that declare that module; the blob check confirms the result is the file Wave B was
built from.

CI repeats both checks in [`package-parity.yml`](../.github/workflows/package-parity.yml) when
a pull request or a push to `main` changes the crate, the expected-hash file, the two verify
scripts, a root `.cargo/` directory or the workflow itself, and keeps the built `.wasm`, `.rpd`
and `SHA256SUMS` as run artifacts for 30 days. Its `package parity gate` check reports on every
pull request (on one that touches none of those paths it passes with the other jobs skipped). On
a run that checks, it fails when the chain check fails, when a pinned source does not hold its
recorded blobs, or when a package marked `"enforce": true` in the expected-hash file (both,
since the run below) rebuilds to different bytes. A package not yet enforced only warns. Because
each package is rebuilt from its own `source_commit`, an edit to the crate does not change these
checks; changed source would need a new package, and a new entry here, before it runs anywhere.
So the source of a live package is the crate **at its `source_commit`**, which can differ from
the crate on `main`. When it does, the CI run says so in a notice naming the package.

The parity check compares the package's code, the `.wasm`. The `.rpd` from the same build (the
blueprint definitions) is recorded in the expected-hash file for reference, not compared.

| Package | What runs from it | Rebuild status |
|---|---|---|
| `package_rdx1pk5z8ktfwd9d3l9vqmngft626cv5tp0hxjyenkh78pzq5u7c38p8yv` (Wave B) | the live task escrow | **matches**: rebuilt byte for byte (401,449 bytes, sha256 `d2a3b3f8…`) in [run 46105575492](https://github.com/radixguild/guild/actions/runs/46105575492), 2026-11-28; matched again with enforcement on in [run 46106731434](https://github.com/radixguild/guild/actions/runs/46106731434), and from the pinned `source_commit` in [run 46126843153](https://github.com/radixguild/guild/actions/runs/46126843153) |
| `package_rdx1p53j5yst59jhgc8ljap7266sd0nxgm2lndp2z6a4ddsprkn7e9ssmv` | the live NftSwap component | **matches**: rebuilt byte for byte (447,882 bytes, sha256 `81ec78e4…`) in [run 46105575492](https://github.com/radixguild/guild/actions/runs/46105575492), 2026-11-28; matched again with enforcement on in [run 46106731434](https://github.com/radixguild/guild/actions/runs/46106731434), and from the pinned `source_commit` in [run 46126843153](https://github.com/radixguild/guild/actions/runs/46126843153) |

A match proves the deployed code is that build of that source, byte for byte. It does not
prove the source is correct; for that, use §2's checks, read the source and run its tests
(`tests/lib.rs`, `tests/nft_swap.rs` in the escrow crate). Earlier,
superseded escrow packages are not covered.

## 6. Known limits — read before relying

- Blueprint upgrades are migrations (a new component and an env swap), never in-place: the
  code behind a component address does not change. Its settings can — the owner badge can move
  the parameters listed under the owner's powers in §2. Most are pinned into a task at the step
  that uses them, so a change reaches only tasks that get there afterwards; the two expiry
  settings apply to claims already in flight. Read the live values per component address, not
  from this page. *(Corrected 2026-10-06: this line said the configuration was fixed per
  instantiation, which has been false since Wave B's ten owner setters.)*
- There is one arbiter badge today (supply 1; the operator can mint more) and the operator
  holds it. The deployed blueprint has no multi-arbiter rule to switch on: a panel with recall
  and assignment is a next-blueprint design, not a setting. *(Corrected 2026-10-06: this line
  described a council rule enforced "when activated"; none exists in the deployed blueprint.)*
- The app, the escrow blueprint and the agent kit are all in this repository under
  Apache-2.0. *(Rewritten 2026-10-02 to say where the code is, the same on both sides of the
  open-source flip decided 2026-08-14.)*
- **Settlement is pull, on the production component, since the 2026-08-17 cutover.** ⚠️
  This line previously said "push … the cutover has not happened" — that was true when
  written (2026-08-15) and has been false since. §1's routing description is corrected
  to match. *(re-checked 2026-08-23)*
- **The dispute UI is LIVE in production** — ⚠️ *inverted 2026-08-29, and the inversion is
  the point:* this line read "compiled OFF" for months and was gated that way. PR #465
  shipped disputes ON (`e36e3df`), and **`scripts/launch-check.sh` (the deploy gate, kept in
  the private operations repository) CHECK 1/2 were INVERTED with it — a disputes-OFF build
  now FAILS the deploy.** The app exposes dispute-raising and
  the arbiter path. What an auditor should check instead: the settled terms are SplitEvenly
  50/50 of the reward, the worker's claim bond split the same way (so half of it is credited to
  the poster), insurance returns whole to the poster, arbiter fee 0, 7-day auto-resolve
  (`auto_resolve_dispute` passes its default ruling to `credit_split_for_parties` for the
  reward, hard-codes `RefundPoster` for the insurance, and that helper splits the claim-bond
  vault by the reward's ruling), and the poster-stonewall asymmetry (worker loses, poster ends
  better off than approving) is stated in the product copy rather than hidden. ⚠️ *(2026-08-23 note kept for
  provenance)* This line previously said
  that meant "BUG-7 remains open" — under the now-superseded PUSH blueprint that was the
  live risk this flag was gating; under PULL, BUG-7's mechanism (a caller receiving and
  routing a settlement bucket) is closed structurally, not by this flag — see §1 and
  `guild-app/src/lib/features.ts`. What the flag actually gates now: `raise_dispute` and
  `auto_resolve_dispute` are **PUBLIC on-chain regardless of this build**, reachable by a
  hand-built manifest with the flag off; the real product gap is that a worker can submit
  garbage, raise a dispute, and take 50% of the reward if nobody rules inside the
  `SplitEvenly` auto-resolve window, for zero work. The arbiter path is an operator script
  (`guild-app/scripts/arbiter-harness.mjs`) with no web UI and no committed turnaround. That
  is a policy gap, not a fund-drain.
- **Stale comments in the live packages' source (F-010).** The v1 crate
  `escrow/scrypto/guild-marketplace-escrow/` is kept byte for byte as it is at its pinned
  `source_commit`, the published source of both live packages (§5, "Reproducible build"), so
  these wrong comments in its `src/lib.rs` are left in place rather than edited. None changes
  what the code does. What the code really does:
  - `submit_task` says it "Returns claim_bond to caller". It returns nothing; the bond stays in
    its vault until a settlement path credits it. (Its "Burns claim_receipt" is true.)
  - `approve_and_release` says it "Burns the poster receipt" and "Returns (reward_for_worker,
    insurance_for_poster)". It takes a Proof, burns nothing and returns nothing: it credits the
    reward and the claim bond to the worker's entitlement and the insurance to the poster's. The
    PULL paragraph under those lines says so.
  - `auto_resolve_dispute` says "Worker + poster buckets are returned to the caller". It credits
    both shares to the parties' entitlements and returns nothing; the PULL paragraph under it
    says so.
  - The comment above the owner setters says they are pure config writes, "which is what keeps
    them out of the audit's hot path". In this source `set_expire_grace_secs` has no bound and
    `expire_claim` reads the grace live, so a change reaches claims already in flight (F-003),
    and `set_dispute_auto_resolve_secs` checks only `> 0` before the value is cast `as i64`
    (F-002). The same comment says every setter re-applies the validation `instantiate`
    applies; `set_max_arbiter_fee_pct` allows up to 1.0 where `instantiate` caps 0.5 (L-2), and
    `set_expire_grace_secs` has no check where `instantiate` caps 24 hours.
  - Inside `auto_resolve_dispute`, a comment says "The ruling governs the REWARD only". The
    worker's claim bond is split by the same ruling (F-004; see the dispute bullet above).

  The v2 source (`escrow/scrypto/guild-marketplace-escrow-v2/`, not deployed) corrects all of
  them.
- This is experimental software on mainnet. The honest-gaps register above is live, not
  historical.
