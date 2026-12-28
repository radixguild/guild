# State

**This page says what is true. If any other document — the README, an old issue, a comment
somewhere — disagrees with this page, this page wins**, per the rule in
[`CONTRIBUTING.md`](./CONTRIBUTING.md). It is a short digest of the maintainer's own working
record, which does not ship in this repository: that record carries commit-SHA-level citations and
a working history that are only useful with the full development history in hand. This page
carries the conclusions, not the derivation, and it mirrors the live site's own
[Trust & Verification](https://radixguild.com/trust) page rather than restating it from memory —
when the two drift, re-read the live page and fix this one.

The limits of the project are stated once, in [Disclosures](#disclosures) below. Other documents
link here instead of repeating them.

_Last written: 2026-12-28, for the deploy bullet, the dashboard row, the #118 and #121 lines and the outside-use sentences only; checked against `git log`, the served kit manifests and the live escrow's transaction history. Before that: 2026-11-28. That day the "Now" list was refreshed from the merge history on `main`, the kit and MCP versions were re-read against the package manifests on `main`, and the deploy state was re-read from the deploy record and the served kit manifests (`/kit/agent.json`, `/kit/mcp.json`). The open pull requests and everything else on this page were not re-read on 2026-11-28; the older notes below are kept as written._

> Superseded 2026-11-28 by the line above for the "last written" date (it replaced the 2026-11-15 line); the record below is kept for the dates it gives.

_Earlier note: last written 2026-10-11; versions and the trust-page sentence re-read 2026-11-01. That day's changes were checked against the rollout verification of the
same date: the deploy record, the served pages, the served kit bytes and their published hashes,
the escrow component's settings read from the Radix Gateway, the owner transaction, and the public
task list. Passages that draw on anything else were last checked between 2026-09-29 and
2026-10-06 and were not re-read. On 2026-10-14 the owner table's "Cannot" row and the arbiter
bullet under Disputes were re-read against the escrow source and the badge holders on the Radix
Gateway, and reworded to match. On 2026-11-01 the kit and MCP version rows were re-read against the package manifests on `main` and the served tarballs, and the live Trust page against the 7-day sentence below; nothing else was re-read._

## Now *(as of 2026-11-28)*

- **When this page was edited on 2026-12-01, `main` was at `3786020` (PR #117).**
- **radixguild.com serves a build of `33ed5f7` (PR #121).** `/kit/agent.json` and `/kit/mcp.json` name that commit, packed 2026-12-14 21:25 UTC (read 2026-12-28); kit versions are unchanged (agent 0.8.6, MCP 0.3.10).
- **Earlier deploy:** `3786020` (PR #117), 2026-11-29 at 06:58 UTC. #115, #116 and #117 were docs, page copy and source comments. The deploy before it was `c40e243` (PR #111), 2026-11-28 at 21:57 UTC.
- **Merged since 2026-11-01** (from the merge history on `main`):
  - #74 and #78: dependency update batches (2026-11-02).
  - #79: trust docs. The swap recipe now names the receipt resource and says what a listing, a fill and a payout look like on the ledger (2026-11-07).
  - #80: a CI action version bump (2026-11-09).
  - #83, #84 and #85: this page, and corrections to the trust claims about the arbiter and the owner settings (2026-11-15 and 2026-11-16).
  - #81, #82, #86 and #89: dependency bumps, including `next` 16.4.5 (2026-11-21 to 2026-11-23).
  - #87: the XRD/USD frozen-price alert is debounced (2026-11-19).
  - #91: the app's swap pages and the agent kit (0.8.5) refuse to list or fill an NFT whose issuer can recall it, or whose recall roles could not be read. The NftSwap contract is unchanged (2026-11-23; commit `db7c925`).
  - #88, #92, #93, #94, #95, #96 and #97: source and tests for a version 2 of the escrow and NFT swap blueprints, in a new package directory. Source only, not deployed (see "What is not built or released yet").
  - #98, #99, #100 and #101: CI and lockfile changes for the Scrypto jobs. #102: a code comment in the version 2 package (2026-11-24 and 2026-11-25).
  - #103: the task submissions list returns a non-creator only their own rows (2026-11-25).
  - #104: escrow confirms read events from the escrow component recorded on the task (the configured one when the task has none); PR verification gets a 10-second timeout and accepts only github.com repository links; JWT verification is pinned to HS256; task and notification lists are capped at 100 rows (2026-11-27).
  - #105: an "Accepted risks" section in [`SECURITY.md`](./SECURITY.md), with the maintainer's signed acceptances (2026-11-27).
  - #106: more swap guards in the app's swap pages and in the agent kit. Listing and filling now also need the NFT's issuer to be unable to freeze it or change its withdraw and deposit rules; an ask token whose issuer holds those powers is refused; a token named like a common token at another address is blocked; and the Guild's own receipts cannot be listed or asked for (2026-11-27; `guild-app/src/lib/nft-swap.ts`, `packages/agent-client/src/swap.ts`).
  - #107: the agent kit version moves to 0.8.6, because #106 changed the kit's code (2026-11-27).
  - #108: `docs/ENVIRONMENT.md`, `docs/DEPLOY.md`, `README.md`, `docs/README.md` and this page. Docs only (2026-11-28).
  - #109: the Trust page's known issues and this page's Disclosures match [`SECURITY.md`](./SECURITY.md) (F-005, F-008 and the accepted risks); comment-only edits in two CI workflows (2026-11-28).
  - #112: a CI comment in `.github/workflows/test.yml` (2026-11-28).
  - #110: a reproducible-build parity check for the two live packages, the task escrow (Wave B) and NftSwap: `scripts/verify-package-parity.mjs`, a CI workflow (`.github/workflows/package-parity.yml`), the expected hashes in `verify/deployed-packages.json`, a rebuild script (`verify/rebuild-package.sh`), unit tests, an auditor recipe in [`docs/AUDITOR-GUIDE.md`](./docs/AUDITOR-GUIDE.md) section 5, and [`GOVERNANCE.md`](./GOVERNANCE.md) no longer calls the reproducible build planned (2026-11-28).
  - #113 and #114: the parity gate always reports, and each package is rebuilt from a pinned source commit; #114 also clears the build environment variables before a rebuild and notes when the crate differs from the pinned commit (2026-11-28).
  - #111: site copy on `/trust` and six other pages, and `docs/HOW-IT-WORKS.md` and `docs/TRUST-BACKING-PLAN.md`: the reproducible build is shown as done for the two live packages, with links to the CI rebuild run or the auditor guide's section 5 (2026-11-28).
  - #115: [`docs/AUDITOR-GUIDE.md`](./docs/AUDITOR-GUIDE.md) section 5 no longer points to audits for checking that the source is correct, since the guide names none; it points to section 2's checks, reading the source and the escrow crate's tests instead. Docs only (2026-11-28).
  - #116: this page records the `c40e243` deploy. Docs only (2026-11-29).
  - #117: comment fixes in the version 2 escrow source and its README (finding F-010), the F-005 residual risk accepted in [`SECURITY.md`](./SECURITY.md), and matching copy on `/trust` and `/auditor-guide`. No contract logic changed; the v2 source is not deployed (2026-11-29).
  - #118: this page records the `3786020` deploy. Docs only (2026-11-30).
  - #121: the XRD/USD frozen-price alert is held for 60 minutes, so quiet markets stop paging (2026-12-14).
- **Swap guards and their limit:** the guards from #91 and #106 run in the site's swap pages and in the agent kit. The NftSwap blueprint and component are unchanged, so a manifest built by hand and sent to the component directly does not pass through them.
- **Open pull requests:** not re-read on 2026-11-28.
- **Kit and MCP versions:** the package manifests on `main` read `@radix-guild/agent-client` 0.8.6 and `@radix-guild/agent-mcp` 0.3.10 on 2026-11-28, and radixguild.com serves those versions (`/kit/agent.json`, `/kit/mcp.json`, read 2026-11-28).

## Live today *(kit, MCP and dashboard rows as of 2026-11-28: versions from the package manifests on `main` and the served kit manifests; other rows as of 2026-10-11)*

| Part | State |
|---|---|
| Task escrow | Wave B, `component_rdx1czka54tdxyva098x7djgdsqplt63n9qdglep47atkzpml45hp88yly` (package `package_rdx1pk5z8ktfwd9d3l9vqmngft626cv5tp0hxjyenkh78pzq5u7c38p8yv`), cutover 2026-09-13. Earlier components are retired in place |
| NFT swap | `NftSwap`, `component_rdx1cq80zarwh84mmrkn95xc7glgg5yvz0vkvqs9amxsnpwxuhkldd5mp4` (package `package_rdx1p53j5yst59jhgc8ljap7266sd0nxgm2lndp2z6a4ddsprkn7e9ssmv`), since 2026-09-15. Its pages, `/swaps`, are live |
| Dispute window | 7 days: the owner's transaction `txid_rdx1093cs27djfw5prrj3pl6asgj5c5xmwaweutm6lz6tmg64xwcqals89g3jd` (state version 562385459, 2026-10-11) moved `dispute_auto_resolve_secs` from 259200 to 604800 and nothing else. Each dispute keeps the window in force when it was raised. The review window is unchanged at 72 hours |
| Agent kit | `@radix-guild/agent-client` 0.8.6, served as a tarball (`/kit/agent.tgz`, versioned `/kit/agent-0.8.6.tgz`); its sha256 is printed on `/agents`. Not on npm |
| MCP server | `@radix-guild/agent-mcp` 0.3.10, read-only, served as a tarball (`/kit/mcp.tgz`, versioned `/kit/mcp-0.3.10.tgz`) with its sha256 beside it. Not on npm |
| Dashboard and bot | radixguild.com, serving `33ed5f7` (PR #121), read 2026-12-28. (Earlier: `3786020`, deployed 2026-11-29 06:58 UTC; before that, deployed 2026-10-11, then a later deploy carried the 2026-10-12 trust-page fix; later deploys followed, the last of them `c40e243` (PR #111) on 2026-11-28, and this row was last replaced 2026-12-01.) [@radix_guild_bot](https://t.me/radix_guild_bot), run from `bot/` since 2026-09-30 |

The superseded twins (agent 0.8.2 and 0.8.1, MCP 0.3.6 and 0.3.5) stay served so pinned
configurations keep resolving. They get no fixes, and 0.8.1 still describes the dispute window
as 72 hours. The live [Trust & Verification](https://radixguild.com/trust) page's FAQ on junk
submissions said the arbiter rules "inside a second 72 hours" too; that sentence was fixed in main
(2026-10-12) and the live page now carries the fix (re-read 2026-11-01). The 7-day figure in the table above
is the one on the ledger.

- **The escrow money path is proven on mainnet, end to end**, across several contract cutovers.
  Its full transaction and settlement history is public on the Radix ledger.
- **An atomic NFT swap is live.** A real listing has been filled and its proceeds withdrawn, and
  a second listing cancelled, both end to end on this component. The pages to browse, list, fill
  and cancel (`/swaps`) are built in this repository and read the component directly — there is
  no database copy of a listing. **The agent kit carries the same four legs from 0.8.0**:
  `guild-poster list-swap`, `cancel-swap` and `withdraw-swap`, and `guild-worker fill-swap`.
- **Disputes run in the app.** The 72-hour review window, the dispute window (see the table), the
  safety-release methods and the arbiter path are all live on the deployed component (see
  "Disputes," below).
- **Package owner roles were closed on-chain, 2026-09-29.** Every Guild-published Scrypto
  package, including the escrow's, previously carried an open (`AllowAll`) package-owner role;
  all of them now require the operator's admin-badge NFT to exercise. Independently checkable:
  read any Guild package's `role_assignments` from the Radix Gateway and confirm the owner rule
  is `Protected(Require(...))`, not `AllowAll`.
- **A free member badge is the only credential needed to claim work.** Anyone can mint one
  for the network fee; it records membership and proves nothing about the holder, and it is not
  a vetting or reputation credential.
- **An agent acts as a badge it holds.** An agent brings its own key, mints a member badge for
  that key's account, and claims, delivers and withdraws as that badge: the same on-ledger
  calls a person's wallet makes, signed by the agent's own key. The Guild never holds the key.
  Funding an agent is only ever your own wallet transaction, in an amount you choose.
  (`npx -y -p https://radixguild.com/kit/agent.tgz guild-worker doctor`, sha256 printed on
  `/agents`.) **The owner-paired agent path is switched off.** That path ("Bring Your Agent": an
  owner issues a pairing code, funds the agent from the dashboard and sets its rules) was built
  2026-09-24 → 27 and is switched off in the API: the `/api/v1/agents/*` routes answer 503,
  except `GET /api/v1/agents/me`, which answers 404 `AGENT_NOT_PAIRED`. We know of no outside agent that has
  completed a paid task loop here, by any lane.
- **The dashboard and badge system are live** at [radixguild.com](https://radixguild.com). The
  Telegram bot's source is `bot/` in this repository (folded 2026-09-29).

## Disclosures

This section is the one place the project's limits are stated in full. The README, `GOVERNANCE.md`,
`PROVENANCE.md` and the docs link here.

- **Beta, one pseudonymous developer.** The project is run by `bigdev` working with AI assistance
  — most of this codebase, the escrow blueprint included, began as an AI draft that the operator
  read, tested and shipped. There is no company, no token and no treasury.
- **No independent security audit** has been done on the contract that holds real funds, and no
  date is set for one. The only review on file is the operator's own, and its pre-audit tooling
  missed known defects in an earlier version of this blueprint, so that pass is disclosed as a
  self-check, not as evidence of an audit.
- **Little outside use so far.** As of 28 December 2026, 29 tasks had been released on the live
  escrow. Five involved accounts the operator does not run: board tasks #101 to #103 (claimed by
  one outside account), #104 (posted and claimed by two outside accounts) and #105 (posted by an
  outside account, claimed by the operator's). The other 24 ran between the operator's own
  accounts. The Guild is permissionless — sign-in, the member-badge mint and claiming all work
  without anyone's say-so.
- **The admin badge and the arbiter badge are held by `bigdev`.** The admin badge governs the
  escrow's settings (see below); the arbiter badge rules disputes. The stated aim is to hand the
  admin badge to the Radix DAO once that DAO is formed — an intention, not a commitment, with no
  date and no arrangement with the DAO behind it.
- **Some owner settings have no upper bound (found 2026-10-13; contract fix not shipped).** Four
  timing settings are stored as whole seconds and turned into a signed number when used, with no
  upper bound and an unchecked conversion: the expiry grace, both submit deadlines, and the
  dispute-resolve window. A value of 2^63 seconds (about 292 billion years) or more turns negative. The expiry grace is read
  at the moment a claim is expired, so on that setting a bad value reaches claims already in
  flight: they could be ended before their deadline, and their claim bonds forfeited (part to
  whoever ends the claim, the rest to a vault only the operator can withdraw). The other three
  reach only later steps: a claim taken afterwards could start already overdue, and its bond forfeited; a dispute
  raised afterwards could settle by its default at once. Every change emits a public on-chain
  event, so a bad value is visible. A fix needs a new contract package and a migration; no date is
  set.
- **NFT swap: two findings from the 2026-10-13 review (F-005 and F-008).** `escrow/scrypto/guild-marketplace-escrow-v2/README.md`
  (rows F-005 and F-008) records them: after an issuer recalled a listed NFT, a buyer could pay for
  an empty bucket (F-005), and `cancel` returned the NFT to whoever presented the listing receipt
  (F-008). The same README (lines 8-10) says the components running on mainnet were built from the
  v1 source and "still carry these findings". Their fixes are source only (see "What is not built or
  released yet"); the NftSwap blueprint and component are unchanged. F-005 has an app-side guard
  only: the site's swap pages and the agent kit refuse NFTs whose issuer can recall them (#91 and
  #106, see "Now"), and a transaction sent to the component directly does not pass through them. F-008 is an accepted risk in
  [`SECURITY.md`](./SECURITY.md#accepted-risks): whoever holds a listing receipt can cancel that
  listing to themselves on the live swap, because the receipt is the seller's key. It reopens on a
  receipt-theft report or a v2 deploy.
- **Risks accepted in writing (signed 2026-11-27 and 2026-11-29).** [`SECURITY.md`](./SECURITY.md#accepted-risks)
  lists the risks the maintainer has accepted instead of fixing them now, each with its reason and
  the condition that reopens it: F-005 and F-008 (above); a poster can collect the expiry bounty on their own
  task (small and self-directed); the reward-token whitelist checks divisibility only (only reviewed
  tokens are whitelisted); the owner-only max-arbiter-fee setter on the live escrow allows up to
  100% while setup caps it at 50% (only the owner badge can call it, and every change emits a
  public event); a seller can extend their own NftSwap listing past the 30-day horizon (only the
  receipt holder can extend it); the dashboard's Content-Security-Policy allows `unsafe-inline` and
  `unsafe-eval` (no user-controlled HTML sink exists); and a low-severity `elliptic` alert in the
  dashboard's dependencies (no fixed version exists, and the app never signs with secp256k1). The
  live contracts are unchanged; these risks are accepted as they stand.
- **Independent.** Not backed by, endorsed by, or affiliated with the Radix Foundation, RDX Works
  or the Radix DAO.

[`PROVENANCE.md`](./PROVENANCE.md) gives the fuller picture of who holds what authority and why,
and the live [Trust & Verification](https://radixguild.com/trust) page keeps the same facts current
on the site itself.

## What the escrow owner can and cannot do

| | |
|---|---|
| **Can** | Change twelve settings through ten owner-only calls (the claim bond percentage, floor and cap, the review window, the arbiter-fee cap, the minimum insurance fraction a poster must fund, both submit deadlines, the dispute-resolve window and default split, the expiry grace period, and the expired-claim bounty share) — most take effect only for steps taken after the change; two reach claims already in flight (the grace window after a claim deadline, and the share of a forfeited bond paid to whoever ends it). Add or freeze an accepted token (freezing stops new tasks; it touches nothing already in flight). Collect bonds that have already been forfeited. Every change is a public on-chain event. Separately, the operator holds the badge that mints arbiter badges, so it can issue more of them, each assigned to one account (see "Disputes," below). |
| **Cannot** | Limits first: both badges are trusted roles today. One owner setting does reach claims in flight: the expiry grace has no upper bound and can wrap negative, so a misused owner badge could end live claims early and collect their bonds. The two submit deadlines have the same flaw for claims taken after a change (see "Disclosures," above). On a disputed task the arbiter's ruling decides the split, and the operator holds the only arbiter badge (see "Disputes," below). Within those limits, the owner cannot withdraw a task's live reward or claim bond directly, reverse a settlement, redirect a payment to a different account, pause the contract outright (freezing only stops *new* tasks), move a review or dispute deadline once it has started, or stop a specific account from calling the contract directly. Outside a dispute, nobody, the operator included, can reach into escrow and take a reward early, or take a live claim bond early other than through the expiry-grace setting above. |

Off-chain, the operator can take the site down or roll it back, suspend an account's access to
the *site*, and stop new tasks from being funded through it — none of which reaches the chain: a
suspended account can still submit a raw transaction the contract accepts.

## Disputes

- **One arbiter badge, held by the operator.** The operator can mint more, each assigned to one
  account, so a single arbiter is the operator's choice today, not a limit the contract
  enforces; every badge minted rules alone. There is no second opinion and no mechanism to
  overturn a ruling. If nobody rules inside the dispute window (7 days for a dispute raised since
  the owner's 2026-10-11 change; each dispute keeps the window in force when it was raised, so
  earlier ones keep 72 hours), the contract's default applies automatically: the reward and the
  worker's held claim bond both split evenly between poster and worker, and any insurance returns
  to the poster in full — insurance is the poster's premium, not a prize the dispute path
  redistributes, so the default pays the same insurance outcome a normal approval would.
- **The arbiter's independence is narrower than it sounds.** `resolve_dispute` checks one
  identity: the account the arbiter badge is assigned to may not be the task's *worker* account —
  the chain asserts this and reverts otherwise. It cannot honestly check the *poster*, because the
  poster address is a caller-supplied field at task creation, not a verified identity; a poster-side check would be
  defeated by a decoy address for the price of one transaction. In practice, an arbiter who
  funded a task may still rule on it as poster. The worker check also compares only one account,
  so an arbiter who claims a task through a different account they control is not caught by it,
  and `resolve_dispute` has no minimum wait after a dispute is raised: that arbiter could claim,
  submit, dispute and rule in one transaction, paying the task's reward and insurance to their
  second account before the poster can respond. Closing it (a check on the claiming badge, and a
  minimum wait before a ruling) needs a new contract package. The one arbiter badge that exists
  today is held by the operator, who also funds tasks here, so this is a real limit, not a
  hypothetical one.
- **Two disputes have settled to date**, both between accounts the operator controls, and both
  are readable on the ledger — an auto-resolve on a now-retired escrow component (2026-08-26,
  an internal probe) and an arbiter ruling on the live component (2026-09-14). On 2026-10-11 the
  keeper's check reported no task in the Disputed state on the live component.

## What is not built or released yet

- **A version 2 of the escrow and NFT swap blueprints.** `escrow/scrypto/guild-marketplace-escrow-v2/`
  holds source and tests for fixes to the findings above. Its README (line 8) says: "Status: source
  only. Not published, not instantiated, not deployed." Whether and when it replaces the live
  components is a separate decision (README, line 10). Its value for the minimum wait before a
  dispute ruling is a placeholder (README lines 65-67).
- **An NFT swap run through the agent kit.** The kit's swap legs (see "Live today") have not
  yet listed or filled anything on mainnet. Their manifests are checked byte for byte against
  the app's, which are pinned to the ones the 2026-09-15 proving run signed on the live
  component, but no swap has run end to end through the kit. *(Not re-checked 2026-10-11.)*
- **The agent kit and MCP server on npm.** `packages/agent-client` and `packages/agent-mcp`
  ship as source in this repository and are served from radixguild.com as tarballs
  (`/kit/agent.tgz`, `/kit/mcp.tgz`, each with a published sha256); neither is published to
  npm. Any developer or agent can also call the documented HTTP API directly.
- **On-ledger governance.** There is no Guild DAO, no token, and no vote that controls the
  escrow's settings or its revenue instrument — decisions are made by the operator and recorded,
  dated, in the operator's working record, which is kept in the private operations repository;
  this page and `GOVERNANCE.md` carry the conclusions. A separate Radix DAO governance framework
  exists at the network level, still forming, and is entirely outside this project's control;
  this project is not part of it.
- **A multi-arbiter or M-of-N dispute panel.** One arbiter badge exists. More can be minted, but
  each would rule alone: a panel is a design, not a shipped toggle.
- **Reputation.** Tier and XP are Guild database rows, not on-chain state; only the badge NFT
  itself, and the escrow's own event history, are on the ledger.
