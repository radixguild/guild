# guild-marketplace-escrow-v2

Source for the next version of the Guild task escrow and NFT swap blueprints.
It fixes the findings from the 13 October 2026 review (F-001 to F-005, F-008,
F-010, N-1, L-2, I-1) in a NEW package directory. The live package's source,
`../guild-marketplace-escrow/`, is unchanged.

**Status: source only. Not published, not instantiated, not deployed.** The
components running on mainnet today were built from the v1 source and still
carry these findings. Whether and when v2 replaces them is a separate decision
(a migration), not part of this package.

The first commit of this directory is a verbatim copy of the v1 source (only
the crate name differs), so `git diff` against that commit shows every v2
change.

## What changed, finding by finding

| Finding | v1 behaviour | v2 change | Test |
|---|---|---|---|
| F-001 | `resolve_dispute` checked only `state == Disputed`. One transaction signed by the arbiter could claim (naming a second account as worker), submit, raise and rule. | A minimum wait between `raise_dispute` and `resolve_dispute` (`dispute_min_resolve_wait_secs`, a new last `instantiate` argument, 1 hour to 7 days, shorter than the auto-resolve window). `DisputeRaisedEvent.resolvable_from` shows the earliest ruling time. Claim-side check: `claim_task` refuses a worker account that holds an arbiter badge. Against an arbiter claiming through a second account, the wait slows the route and makes it visible on the ledger; it does not stop it (see below). There is no ruling-side badge check: the claimant could create that state and block every ruling. | `test_u2a_*` (4 tests) |
| F-002 | `set_dispute_auto_resolve_secs` checked only `> 0`; the value was cast `as i64`, so ≥ 2^63 turned negative. | Bounded to 1–90 days in `instantiate` and the setter (one shared validator), and kept longer than the arbiter's wait. All four `u64 → i64` conversions use `i64::try_from`. | `test_u2b_*`, `test_v2_no_unchecked_cast_to_i64_in_source` |
| F-003 | `set_expire_grace_secs` had no check, and `expire_claim` read the grace live, so one call could make every claim in flight expirable. | Bounded to 0–24 h in both places. The grace is pinned onto the task at `claim_task` (`TaskInfo.claim_expire_grace_secs`, also in `TaskClaimedEvent`); `expire_claim` reads the pin. | `test_f003_*`, `test_u2b_*` |
| N-1 | Both submit-deadline setters checked only `> 0`, with the same cast. | Bounded to 1 hour – 90 days in both places. | `test_u2b_*` |
| L-2 | `set_max_arbiter_fee_pct` allowed up to 1.0; `instantiate` capped at 0.5. | Both use the same 0.5 cap. | `test_l2_*` |
| F-004 | Code comments said the auto-resolve ruling governs "the reward only". The code also splits the worker's claim bond by that ruling. | Comments corrected; behaviour unchanged (it was already documented in the auditor guide). | — |
| F-010 | Doc comments on money paths described pre-PULL behaviour: `submit_task` "Returns claim_bond to caller" (it returns nothing; the bond stays in its vault until settlement); `approve_and_release` "Burns the poster receipt" and "Returns (reward_for_worker, insurance_for_poster)" (it takes a Proof, burns nothing and returns nothing); `auto_resolve_dispute` "buckets are returned to the caller" (it credits both shares and returns nothing). The setter section said pure config writes stay "out of the audit's hot path", which F-002 and F-003 contradict. | Comments corrected; behaviour unchanged. The v1 source keeps the old comments byte for byte, because it is the published source of the live package; `docs/AUDITOR-GUIDE.md` lists them. | — |
| F-005 | NftSwap `fill` returned whatever the asset vault held. After an issuer recalled the listed NFT, a buyer could pay for an empty bucket. | `fill` asserts the listed NFT is in the vault before taking any payment, then takes that NFT by id. `list` records whether the asset's recall and burn roles are locked to `deny_all` (`Listing.asset_recallable`, `asset_burnable`, also in `ListedEvent`). Conservation checks the listed id, and runs after `extend_listing` too. | `test_u2c_recall_then_fill_is_refused`, `test_v2_list_records_recall_and_burn_roles` |
| F-008 | NftSwap `cancel` returned the NFT to whoever presented the listing receipt, so a stolen, phished or resold receipt yielded the NFT. | `cancel` deposits the NFT to the seller account pinned at `list` (`try_deposit_or_abort`) and returns nothing. A refused deposit reverts the cancel and the listing stays `Listed`. A hollow listing (NFT recalled) deposits nothing. `CancelledEvent.destination` names the pin. **Breaking for callers:** `cancel` no longer returns a bucket. | `test_f008_cancel_by_receipt_holder_delivers_to_the_pinned_seller`, `test_cancel_deposit_refusal_then_retry_after_rule_lifted`, `test_cancel_hollow_listing_succeeds_even_when_seller_refuses_deposits` |
| F-008 follow-up (seller owner check) | `list` checked only that `seller` was a global account address. After F-008, a valid but wrong `seller` (a typo, someone else's account) would receive the NFT on `cancel` as well as the proceeds on `fill`. | `list` reads the `seller` account's owner role and asserts it with `Runtime::assert_access_rule`, which checks the global caller's auth zone. A manifest that calls `list` directly passes when it is signed by the account's key (allocated, or preallocated Secp256k1/Ed25519, including an address no transaction has touched yet). A securified account passes with a proof of its owner badge in the manifest's auth zone. Its original key alone, another account's owner badge, or the right badge's proof popped off the auth zone into a named proof is refused. A component calling `list` must hold the owner proof in its own auth zone: the transaction's signatures and proofs do not reach through it, and a component holding the owner badge itself (it makes its own proof; a proof handed to a component is restricted and cannot enter its auth zone) passes. An Access Controller account passes with the controller's `create_proof` (its primary key alone is refused), and a securified seller receives fill proceeds. An `allow_all`-owner account passes for any caller; only the lister, who gives up their own NFT, is exposed. A wrong account fails with `AssertAccessRuleFailed`. `list`'s signature is unchanged. | `test_owner_check_*` (13 tests; the component tests use the test-only `tests/assets/owner_check_caller` package) |
| Payee owner check (escrow) | `create_task` and `claim_task` checked only that `poster` / `worker` was a global account address. A valid but wrong account (a typo, someone else's account) received every poster-side refund, or the worker's reward and bond. | Both methods assert the pinned account's owner role with `Runtime::assert_access_rule` (the same check as NftSwap `list`), before any component state changes. A manifest that calls them directly passes when it is signed by the account's key; a caller may pin a second account it controls. A securified account passes with a proof of its owner badge in the manifest's auth zone; its original key alone, or another account's owner badge, is refused. A component caller must hold the owner proof in its own auth zone: the transaction's signatures do not reach through it (tested on both methods), and a component holding the owner badge itself (it makes its own proof; a proof handed to a component is restricted and cannot enter its auth zone) passes (tested on `claim_task`; `create_task` runs the same `assert_caller_controls_account` helper). Not covered by an escrow test, though each is tested on NftSwap `list`, which makes the same check: an `allow_all`-owner account, an Access Controller account, a badge proof popped off the auth zone into a named proof, and a securified account's badge proof left in the transaction's auth zone when the call goes through a component. Not covered by any test: a component passing `create_task` with the owner badge, and a claim with the agent badge (the suite has no agent-badge fixture). The self-claim gate is unchanged in what it can stop: a caller can still control a second account, so it is not a sybil defence. For the same reason `resolve_dispute` still does not compare the arbiter with the poster: a second account would defeat that comparison, so none is added. Method signatures are unchanged. | `test_payee_owner_check_*` (10 tests; the component tests use the test-only `tests/assets/owner_check_caller` package); `test_self_claim_rejects` and `test_u2a_account_holding_an_arbiter_badge_cannot_claim` now co-sign with the pinned account's key |
| I-1 | `extend_listing` added 30 days per call with no cap. | An extension sets the expiry to `now + 30 days`, the same ceiling `list` enforces, and refuses when that would not move it. | `test_extend_listing_resets_to_the_30_day_ceiling_and_no_further` |

Comments the v1 source got wrong are corrected where they stand, each marked
"CORRECTED in v2" with the v1 wording quoted.

## What v2 does not close

- **An arbiter with a second account.** The ledger cannot tell that two
  accounts share an owner. An arbiter who claims through a second account
  that holds no arbiter badge (any member badge will do) can still rule for
  it. v2 makes that route take at least the minimum wait and puts the
  dispute on the ledger for that long before any ruling. It remains a trust
  placed in the arbiter.
- **An arbiter who is also the poster** can rule `RefundPoster`. Settlement
  still credits only the accounts pinned at create and claim.
- **NFT payments in a swap.** If a buyer pays with a recallable NFT, its
  issuer could recall it from the proceeds vault before the seller withdraws.
  v2 records the listed asset's roles, not the payment's. A fungible payment
  token with a recall role has the same exposure
  (`test_recalled_proceeds_still_let_the_listing_terminate`: nothing strands,
  but the seller can be paid zero).
- **Clawback after a sale.** `fill`'s presence check protects the buyer only
  while the NFT is in escrow. An issuer with a recall or freeze role can still
  recall or freeze the NFT in the buyer's account afterwards. v2 records
  recall and burn roles; it does not record the freeze role. A frozen asset
  vault blocks both `fill` and `cancel` until the issuer unfreezes it
  (`test_frozen_asset_vault_blocks_fill_and_cancel_until_unfrozen`).
- **Ask validation.** `list` does not cap the number of asks (`fill` takes a
  `u8` index, so asks past the 256th cannot be filled) and does not check that
  a `NonFungible` ask names a non-fungible resource. Both only make the
  seller's own listing partly unfillable; tests pin today's behaviour.

## Values that are not decided here

- `dispute_min_resolve_wait_secs` has no default in the blueprint: it is an
  `instantiate` argument. `DISPUTE_MIN_RESOLVE_WAIT_SECS_PLACEHOLDER`
  (24 hours) is what the tests use. It is a placeholder, not a decision.
- The bound values (1 hour – 90 days for submit deadlines, 1–90 days for the
  auto-resolve window, 0–24 hours for the grace, 1 hour – 7 days for the
  wait) are engineering choices that contain the values used so far.

## Build and test

Same toolchain as the v1 package (Rust 1.92.0, `scrypto` / `scrypto-test`
1.3.1, see `rust-toolchain.toml` and `Cargo.lock`). The ledger-simulator tests
need Linux (CI runs them on `ubuntu-latest`):

```bash
cargo build --locked --release --target wasm32-unknown-unknown
cargo test --locked
```

## Licence

Apache-2.0, as the v1 package (see `LICENSE`).
