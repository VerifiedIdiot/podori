# eGovFrame 3.x

Source baseline: runtime `v3.10.0`, common components `v3.10.0`.
Read [XML rules](../xml-security.md).

The runtime security module has the group ID `egovframework.rte` and version `3.10.0`. It declares `javax.servlet-api:3.1.0`.
The common configuration uses `egov-security-3.10.0.xsd` and `spring-security-4.2.xsd`.
Its eGov namespace URI ends in `/schema/egov-security`. Take the full URI from the `targetNamespace` of the XSD in the local runtime JAR. If the JAR is absent, mark X04 unverified.

Keep runtime imports under `egovframework.rte` for this baseline.
Do not apply 4.x coordinates or 5.x helper calls without a separately verified migration.
Preserve application classes of the common components, such as `EgovSessionMapping`.

## Code case: CSRF configuration

This case applies to changes that a session or cookie authenticates, without an equivalent CSRF protection elsewhere (X01).

- **Vulnerable:** The eGov security configuration element has its `csrf` attribute set to `false`.
- **Fixed:** The attribute is `true`. Every other attribute stays as it is, such as the denial page, the matcher type, the XSS protection, and the session mapping class.
- **Test the configuration:** There is one such element in the eGov namespace, the schema locations are those of this baseline, the other attributes did not change, and `csrf` is `true`. The parser of the test must reject document type declarations and external entities.
- **Test in the project:** requests with a missing, a forged, and a valid token, sessions, login and logout, AJAX, and multipart requests. The configuration test does not prove that the filter chain works.

## Sources

These exact revisions establish the baseline, not all 3.x releases.

- Runtime security POM: eGovFramework `egovframe-runtime`, commit `a4b35d692ab1289d3f28b82afa43ed12a29497cb`, `pom.xml`
- Common security configuration: eGovFramework `egovframe-common-components`, commit `aaebaa524baef45e391c54506a316b614a09f99d`, `context-security.xml`
