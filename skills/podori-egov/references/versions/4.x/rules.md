# eGovFrame 4.x

Source baseline: runtime `v4.0.0-Final`, common components `v4.0.0`.
Read [XML rules](../xml-security.md).

The runtime security module has the group ID `org.egovframe.rte` and version `4.0.0`. It declares `javax.servlet-api:3.1.0`.
The common configuration uses `egov-security-4.0.0.xsd` and `spring-security.xsd`.
Its eGov namespace URI is the same as in 3.x and ends in `/schema/egov-security`. Take the full URI from the `targetNamespace` of the XSD in the local runtime JAR. If the JAR is absent, mark X04 unverified.

For approved 3.x migrations, reconcile runtime coordinates/imports without blanket `egovframework.*` replacement.
Preserve application classes of the common components, such as `EgovSessionMapping`.
Do not infer Jakarta compatibility or active CSRF protection from the 4.x label.

## Code case: CSRF configuration

This case applies to changes that a session or cookie authenticates, without an equivalent CSRF protection elsewhere (X01).

- **Vulnerable:** The eGov security configuration element has its `csrf` attribute set to `false`.
- **Fixed:** The attribute is `true`. Every other attribute stays as it is, such as the denial page, the matcher type, the XSS protection, and the session mapping class.
- **Test the configuration:** There is one such element in the eGov namespace, the schema locations are those of this baseline, the other attributes did not change, and `csrf` is `true`. The parser of the test must reject document type declarations and external entities.
- **Test in the project:** requests with a missing, a forged, and a valid token, sessions, login and logout, AJAX, and multipart requests. The configuration test does not prove that the filter chain works.

## Sources

These exact revisions establish the baseline, not all 4.x releases.

- Runtime security POM: eGovFramework `egovframe-runtime`, commit `ab5bef1981abbff9ebd31929602e6f44b98d8932`, `pom.xml`
- Common security configuration: eGovFramework `egovframe-common-components`, commit `33edbb547e47f3d69bbc415d3f31fd1cba3f44f8`, `context-security.xml`
