# N2SF baseline

## When to read

Read this file and the [N2SF controls](n2sf-controls.md) only on one of these conditions.

- The user asks for an N2SF (국가 망 보안체계) check.
- Project instructions, documents, or configuration name N2SF, an N2SF control ID, or a C/S/O grade that the institution assigned.

An eGovFrame project, a public institution, or personal data is not such evidence.
Otherwise, do not mention N2SF as a missing check.
Read only the control rows whose `Applies to` condition can exist in the approved scope.

## Source

Profile: `N2SF-1.0-A1/r1`.

| Item | Value |
|---|---|
| Document | 국가 망 보안체계 보안 가이드라인, version 1.0, 2025.9. |
| Control source | Appendix 1, 보안통제 항목 해설서, version 1.0, 103 PDF pages. Printed page = PDF page - 1. |
| Main volume | 88 PDF pages, used only for the grade and selection rules on printed pages 40-43 and 52-53. |
| Publisher | National Intelligence Service (국가정보원). The page that supplied the copy names the National Security Research Institute (국가보안기술연구소) as author. |
| Copy | From the data room (자료실) of the Korea Smart Village Association (한국스마트빌리지협회), post "[가이드라인] 국가 망 보안체계(N2SF) 보안가이드라인 1.0", dated 2025-10-14. |
| SHA-256, Appendix 1 | `808930e4b48d270967939c7c04b4b9a0cbf14f705d0b5e129d10e5a8d58a3d83` |
| SHA-256, main volume | `8702ca53d94ae226365b16b19e71a445a94e2f8237b801c1b4dbd96db689aad7` |

**This copy was not compared with the official file of the National Cyber Security Center (국가사이버안보센터).**
State this in every N2SF result. The institution must check its official copy before it relies on an ID, name, or page.
Appendix 2, the information service models, is not included.
The PDF files are not in this package and are not required review inputs.

Control IDs, names, and marks follow the control tables on printed pages 25-100 of Appendix 1, not the summary table on pages 5-24.
The two tables differ in the spelling of some names. The copy also has these defects:

- `N2SF-DA-2`: page 43 marks only C. The summary on page 8 marks C and S.
- `N2SF-MD-7`: page 93 repeats the description of `N2SF-MD-6`. The check follows the summary on page 21.
- `N2SF-MD-8`: the name on page 94 ends with the name of `N2SF-MD-5`.
- `N2SF-IN-1`: page 99 repeats the description of `N2SF-IN-1(1)`.

## Coverage of the 274 controls

| Class | Rule | Count |
|---|---|---|
| `full` | Source, configuration, and tests in the project can show the main control. The institution can still have to supply a value. | 39 |
| `partial` | They show a part. Operation, equipment, or an institution decision holds the rest. | 92 |
| Not visible in code | The control needs people, procedures, equipment, networks, or operation records. | 143 |

This classification belongs to this skill, not to the publisher.
Never report a `partial` control as satisfied without the part that code cannot show. Name that part.

## Grades

The institution assigns the grades C (기밀), S (민감), and O (공개) to its information and systems.
Never derive, estimate, or suggest a grade from data, names, personal data, network location, or missing controls.
Use a grade only when the user or an institution document in scope gives it. Record its source and the boundary it covers.
Different modules can have different grades.

Appendix 1 marks controls for priority review by grade. The institution can exclude or adjust them.
Do not call a marked control required.

| Situation | Result |
|---|---|
| No grade, and the row marks C, S, and O | Assess it. No mark depends on the grade. |
| No grade, and the row does not mark all three | Record what the code shows as evidence. Keep the result `needs_validation` with the gap "grade not supplied". |
| No grade, and the check itself depends on the grade | Keep that part `needs_validation`, also when the row marks all three. |
| Grade supplied, and the row marks it | Assess it. |
| Grade supplied, and the row does not mark it | Assess it only when the user or the institution selected the control. Otherwise, use `out_of_scope` with the grade source as the reason. |

If the institution supplies its own control selection, follow that selection instead of the marks.
A separate MOIS criterion or a confirmed vulnerability does not wait for a grade.

## Assessment

1. Record the profile, the grade source or its absence, the control selection if supplied, and the scope.
2. Use the result definitions and evidence rules of the [government baseline](government-baseline.md).
3. Add one row for each applicable N2SF control to the [coverage record](../templates/criteria-coverage.md), with the same columns.
   For a requested full N2SF check, include every row of the control tables.
4. Reuse the evidence of the MOIS criteria in the last column. Check only what the N2SF control adds.
5. Add one line for the controls that code cannot show, with their count and a link to their list.
6. In `.podori/review.md`, add `N2SF-1.0-A1/r1` to the `Criteria` line and `N2SF-1.0-A1/r1 = <project or part>` to the `Scope` line.

If the user asks for N2SF and no `N2SF-1.0-A1/r1` entry in `Scope` covers the request, it is a missing part: continue after `NO CHANGED FILE` and check only the N2SF controls once.
Without such a request, N2SF is not a missing part.

## One defect, one finding

- Report one root cause at one boundary once, even when several criteria cover it.
- If a MOIS criterion covers the defect, that criterion names the finding. Add the N2SF IDs to its criterion IDs.
- Point the coverage rows of both sets to the same finding ID. Count findings, not criteria.
- Create an N2SF finding only for a gap that no MOIS criterion covers.
- The mapping shows overlap, not equality. A satisfied MOIS criterion does not make the N2SF control satisfied.

## Gaps and fixes

An absent feature, such as a sign-in notice or a second factor, is a gap in an institution requirement, not by itself a vulnerability.
Record it with severity `unrated`, unless an executed check shows an attack.
Do not build such a feature, and do not choose its values, unless the user asks for that control by name.
Fix confirmed vulnerabilities under the normal repair rules.

## Limits

An N2SF result describes source and configuration in the stated scope.
It is not a certification, a passed security review, or an approval, and it does not replace the security review of the National Intelligence Service.
Do not state or imply otherwise in reports, commits, or pull requests.
Do not report a compliance rate or an overall pass.
