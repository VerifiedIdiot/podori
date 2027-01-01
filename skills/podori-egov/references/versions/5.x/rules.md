# eGovFrame 5.x

Source baseline: runtime `v5.0.2-Final`, common components `v5.0.7`.
Do not infer resolved runtime versions from the common-component parent POM.

| ID | Inspect and correct | Required project tests |
|---|---|---|
| V51 | Trace the effective `egov-security-config` properties file, overrides, authentication mode, and filter registration. | Verify loaded values. For automatically authenticated browser mutations, verify CSRF rejection and valid requests. |
| V52 | Trace `permitAllList`, its actual matcher types, DB roles, rule order, and every active authorization filter. | Deny unauthorized direct requests while preserving public routes. A public matcher alone does not prove complete bypass. |
| V53 | For the `RequireAdmin` annotation, verify the aspect, controller context, proxy interception, and role check before the action. | Deny anonymous and ordinary users. Allow authorized administrators. Do not require this annotation where equivalent protection exists. |
| V54 | Authorize the stored target before mutation. Keep the verified ID and stored attachment identity bound to downstream operations. | Reject forged owners, alternate target IDs, and foreign attachments without side effects. Preserve owner updates. |
| V55 | Match `EgovAuthorizationHelper` methods to the intended policy. Enforce predicate results or use the corresponding assertion. | Test absent users/targets/owners and identifier types. Preserve owner-only denial for other-user administrators. |

For owner-only updates whose stored owner is a unique ID, compare the unique ID of the authenticated user with that owner (V54).
Write only to the stored record. Do not use an owner, write target, or attachment ID from the request in place of the stored value.
Test both the denials and a normal owner update in the project, through its real authentication, HTTP, and database layers.

The common configuration sets `csrf` to `true`, but the runtime reader's fallback sets it false.
Inspect actual configuration load failures rather than assume the packaged value applies.
`assertOwner` uses the unique ID. `assertOwnerById` uses the login ID.
`assertAdminOrOwner` permits administrators. Owner-only assertions do not grant that exception.
Check helper availability and implementation before use on another patch level.
Seed SQL or a version label does not prove deployed DB permissions.

## Sources

These revisions establish the inspected controls, not all 5.x releases.

- Common properties: eGovFramework `egovframe-common-components`, commit `7912e13ca5a064a4dc81d5772582f928e985e653`, the `egov-security-config` properties file
- Authorization helper: eGovFramework `egovframe-common-components`, commit `7912e13ca5a064a4dc81d5772582f928e985e653`, class `EgovAuthorizationHelper`
- MVC aspect: eGovFramework `egovframe-common-components`, commit `7912e13ca5a064a4dc81d5772582f928e985e653`, the Spring MVC configuration file of the login aspect
- Article update: eGovFramework `egovframe-common-components`, commit `7912e13ca5a064a4dc81d5772582f928e985e653`, class `EgovArticleController`
- Filter configuration: eGovFramework `egovframe-runtime`, commit `8f47a567ec4a8d3969f423c195115648cf562ae0`, class `EgovSecurityConfiguration`
- Configuration reader: eGovFramework `egovframe-runtime`, commit `8f47a567ec4a8d3969f423c195115648cf562ae0`, class `EgovSecurityConfigReader`
