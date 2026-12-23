# CyberSense: Synthetic Reference-Priority Review Rubric

## Purpose

This review asks an independent reviewer to assess the urgency of
each synthetic SOC alert using the evidence provided in the review
pack.

The cases are synthetic educational scenarios. The resulting labels
must not be described as real-world incident outcomes.

## Priority categories

Choose exactly one category for each case.

- **P1 - Critical:** Evidence indicates a credible possibility of
  active compromise or urgent, potentially severe business impact.
  Immediate security-team attention is warranted.

- **P2 - High:** There is substantial evidence of a serious security
  concern, or a plausible threat with potentially material impact.
  Prompt investigation is warranted.

- **P3 - Medium:** The alert presents a plausible concern but evidence
  or impact is inconclusive. Further investigation is appropriate
  through the normal triage workflow.

- **P4 - Low:** Evidence is weak, isolated, or insufficient to justify
  urgent action based on the supplied information. Routine review or
  monitoring may be appropriate.

These categories express urgency and potential impact, not whether an
alert is necessarily a true positive.

## Instructions for reviewers

1. Review each case independently.
2. Do not infer a priority mechanically from one field.
3. Consider the reported severity, observed behavior, asset context,
   and any matched CTI information together.
4. Do not invent missing evidence. When evidence is insufficient,
   choose a priority based on the available information and explain
   the uncertainty in the rationale.
5. Do not assume that a matched IOC proves compromise.
6. Do not assume that high asset criticality alone proves an attack.
7. Do not assign a priority based on an alert's original identifier.
8. Do not view model scores, ranks, true-positive labels, analyst
   feedback labels, or decisions before completing the review.
9. Provide a brief rationale and name the evidence fields supporting
   the decision.
10. Use a reviewer identifier and review date. Do not include personal
    or confidential information in the rationale.

## Evidence limitations

The dataset is synthetic. Its CTI indicator links are generated
associations; direct source/destination IP matching has not been
established for these alerts.

The supplied files do not establish a verified CVE/CVSS relationship
for each alert. Do not infer one.

## Independent review and adjudication

Ideally, two reviewers should complete separate copies without
consulting each other. Keep their original decisions unchanged.

After both reviews are returned:
- measure exact agreement;
- report agreement by priority category;
- resolve disagreements using a documented adjudication discussion;
- preserve the original reviewer labels and record the final adjudicated
  priority separately.

Do not show either reviewer the model scores before the independent
labels are finalized.

## Reporting limitation

This process yields human-assessed reference priorities for synthetic
scenarios only. It can evaluate consistency and workflow feasibility,
but it cannot establish operational effectiveness in a real SOC.
