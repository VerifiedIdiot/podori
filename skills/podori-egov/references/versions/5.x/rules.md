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

The common configuration sets `csrf` to `true`, but the runtime reader's fallback sets it false.
Inspect actual configuration load failures rather than assume the packaged value applies.
`assertOwner` uses the unique ID. `assertOwnerById` uses the login ID.
`assertAdminOrOwner` permits administrators. Owner-only assertions do not grant that exception.
Check helper availability and implementation before use on another patch level.
Seed SQL or a version label does not prove deployed DB permissions.

## Code case: owner-only update

This case applies to owner-only updates whose stored owner is a unique ID (V54).

- **Vulnerable:** The update compares the unique ID of the user with the owner that the request claims, and lets every administrator pass. It writes to the target ID and attachment ID from the request.
- **Fixed:** The update loads the stored record and compares its owner with the unique ID of the authenticated user, without an exception for administrators. It writes only to that record and keeps the stored owner and attachment. An owner, write target, or attachment ID from the request never replaces a stored value.
- **Test denials, without a write:** a forged owner in the request, another user, an administrator who is not the owner, a missing user or record, a missing or blank ID or stored owner, and a stored ID that differs from the requested one.
- **Test allowed updates:** the owner, and an owner who is also an administrator. With a forged write target or attachment ID in the request, only the stored record changes, and its attachment stays.
- **Test in the project:** the authenticated user, the helper calls, HTTP denials, the IDs that reach the database, transactions, and concurrent updates. The case is a policy model and proves none of these.

## Sources

These revisions establish the inspected controls, not all 5.x releases.

- Common properties: eGovFramework `egovframe-common-components`, commit `7912e13ca5a064a4dc81d5772582f928e985e653`, the `egov-security-config` properties file
- Authorization helper: eGovFramework `egovframe-common-components`, commit `7912e13ca5a064a4dc81d5772582f928e985e653`, class `EgovAuthorizationHelper`
- MVC aspect: eGovFramework `egovframe-common-components`, commit `7912e13ca5a064a4dc81d5772582f928e985e653`, the Spring MVC configuration file of the login aspect
- Article update: eGovFramework `egovframe-common-components`, commit `7912e13ca5a064a4dc81d5772582f928e985e653`, class `EgovArticleController`
- Filter configuration: eGovFramework `egovframe-runtime`, commit `8f47a567ec4a8d3969f423c195115648cf562ae0`, class `EgovSecurityConfiguration`
- Configuration reader: eGovFramework `egovframe-runtime`, commit `8f47a567ec4a8d3969f423c195115648cf562ae0`, class `EgovSecurityConfigReader`
