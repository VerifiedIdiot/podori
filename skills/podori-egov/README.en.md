# podori-egov · eGovFrame security

[한국어 안내](README.md) | English

**Connect government security criteria to code and verification evidence.**

An independent skill for eGovFrame security reviews, fixes, and regression checks.
Each criterion defines what to inspect and which evidence to record.
The package includes version-specific rules and code examples.

## Same invocation, same baseline

For agents with slash-command support, invoke the skill in the target project:

```text
/podori-egov
```

Like every podori skill, it uses the bundled baseline and approved local evidence on connected and isolated hosts.
Both compare dependencies with stored CVE data in the same format.
The default scope includes necessary fixes and verification.
A review-only request leaves the code unchanged.
Other podori skills and MCP servers are not required.

## Bundled material

| Material | Scope |
|---|---|
| MOIS Notice 2025-1, Appendix 3 | Applicability, local checks, and verification targets for 20 design and 49 implementation criteria. |
| Software Development Security Guide, revision 2021.11 | Criterion-level chapter, section, page, and source-revision references. |
| National Intelligence Service N2SF Security Guideline 1.0, Appendix 1 | Local checks and verification targets for the 131 of 274 controls that code and configuration can show. Used only on request or with evidence in the project. |
| eGovFrame 3.x, 4.x, and 5.x rules | Additional checks and local code cases for actual versions and configurations. |
| Report and criterion coverage templates | Evidence, unresolved items, mandatory checks, and completion conditions. |

The [source record](references/source-baseline.json) contains document revisions and source attachment hashes.
The [government baseline](references/government-baseline.md) links the English assessment instructions.
Source links and original PDFs are not required review inputs.

## N2SF check

Ask for a check against the National Network Security Framework (N2SF, 국가 망 보안체계) like this.
The skill also checks related controls when project documents or configuration name N2SF, a control ID, or a C/S/O grade that the institution assigned.
Other reviews do not read the N2SF criteria.

```text
Check this project against N2SF with podori-egov. The institution classified this system as grade S. Do not change code.
```

| Class | Count | Meaning |
|---|---|---|
| Visible in code and configuration | 39 | Source, configuration, and tests can show the main control. |
| Partly visible | 92 | They can show the implementation, but not the operated state, equipment, or institution decisions. |
| Not visible in code | 143 | Operation, infrastructure, and organization controls. The package lists only their IDs. |

- **Grade:** The institution assigns the C/S/O grade. Without it, every result that depends on the grade stays unverified (`needs_validation`). The skill does not estimate a grade from data or screens.
- **Overlap with the MOIS criteria:** The criteria are linked, and one defect is reported once.
- **Absent features:** A missing feature, such as a sign-in history notice, is recorded separately from vulnerabilities. The skill builds it only when you ask for that control by name.
- **Source:** Appendix 1 of the N2SF Security Guideline 1.0 (2025.9.). **We could not compare this copy with the official file of the National Cyber Security Center.** The [N2SF baseline](references/n2sf-baseline.md) records the origin and hash of the copy and the errors in its tables. The [control tables](references/n2sf-controls.md) give the page of each control. Appendix 2, the information service models, is not covered.
- **Limits:** A result is not a certification or an approval of the National Intelligence Service, and it does not replace its security review.

## Transfer to an isolated environment

1. Transfer the complete `podori-egov` directory through an approved method.
2. Verify the file set and integrity before use.
3. Provide an approved internal agent/model, target source, local tools, and required dependencies.
4. Invoke the skill in the target project through the host's documented syntax.

A copy of `SKILL.md` alone lacks required references.
The skill does not provide or fetch prerequisites.
The skill location and invocation syntax depend on the host.

The [offline procedure](references/offline-execution.md) defines execution and missing-capability behavior.
Reviews do not automatically refresh official sources, CVE data, or dependencies.
The user updates or imports CVE data separately with `podori-cve`. Other maintenance requires a separate approved task.

## Read the result

- Each criterion records applicability, observed controls, and actual verification results or a specific evidence gap.
- Unexecuted required tests and missing advisory data do not establish safety.
- Supported local checks continue.
- If mandatory verification is blocked, the skill returns verified partial results and the blocker.
- A test command that the project declares runs on the host when it adds no software, fetches nothing, and needs no external network. Other target code runs in an approved sandbox.
- The task ends after its required fixes and checks pass.
- Separate new defects remain follow-up items.

The same package, source, evidence, approvals, and tools support the same procedure and result definitions.
This does not guarantee identical model wording or findings.
An internal model and actual isolation controls remain environment prerequisites.

This skill does not replace official certification or legal compliance assessment.
Bundled case tests do not replace target-project verification.
