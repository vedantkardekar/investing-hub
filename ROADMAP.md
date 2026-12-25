# Research roadmap

[Replay Lab](README.md) / Research directions

These are proposed experiments, not claims of shipped functionality or investment performance.

## 01 · Reproducibility — available now

One seeded instrument, a transparent rule, next-open execution, fee-aware accounting, an interactive decision log and six regression checks. A reader can reproduce the initial experiment without an account.

## 02 · Compare policies on identical inputs

**Question:** Did a change help, or did it just get an easier scenario?

Run two parameter sets on exactly the same prices. Align their decisions by session, highlight the first disagreement and attribute changes in equity to exposure and cost.

**Acceptance test:** identical configurations must produce zero differences. Changing costs alone must leave signal dates unchanged.

## 03 · Define a trade idea

**Question:** When does repeated activity represent a new decision?

Add synthetic partial fills, staged exits and a persistent idea identifier. Report order count, fill count and independent trade count separately.

**Acceptance test:** splitting a single fill into equivalent smaller fills at the same price and proportional fee must preserve cash and final exposure.

## 04 · Hold out unseen evidence

**Question:** Does a rule selected on one sample generalize?

Separate discovery seeds from evaluation seeds. Freeze each candidate before replaying held-out scenarios. Report all runs, including failures, plus drawdown, turnover and sensitivity to costs.

**Acceptance test:** the evaluation set cannot influence parameter selection. Synthetic results still cannot substantiate real-world profitability.

## 05 · Independent AI review

**Question:** Can a second reviewer find a flawed investment hypothesis before it is tested?

Explore structured research proposals, adversarial review, evidence citations and policy comparisons. Start with deliberately flawed synthetic cases: same-bar fills, omitted fees, cherry-picked windows and mislabeled benchmarks.

**Acceptance test:** reviewers must identify the decision and evidence behind each objection. Measure missed flaws and false alarms against a deterministic baseline. Keep execution access out of the review system.
