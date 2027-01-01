# eGovFrame 4.x

Source baseline: runtime `v4.0.0-Final`, common components `v4.0.0`.
Read [XML rules](../xml-security.md).

For a confirmed X01 defect, set the `csrf` attribute of the eGov security configuration element to `true`. Keep every other attribute as it is.
A parser that a test uses to read the configuration must reject document type declarations and external entities.
Test requests with a missing, a forged, and a valid token in the project.

The runtime security module has the group ID `org.egovframe.rte` and version `4.0.0`. It declares `javax.servlet-api:3.1.0`.
The common configuration uses `egov-security-4.0.0.xsd` and `spring-security.xsd`.
Its eGov namespace URI is the same as in 3.x and ends in `/schema/egov-security`. Take the full URI from the `targetNamespace` of the XSD in the local runtime JAR. If the JAR is absent, mark X04 unverified.

For approved 3.x migrations, reconcile runtime coordinates/imports without blanket `egovframework.*` replacement.
Preserve application classes of the common components, such as `EgovSessionMapping`.
Do not infer Jakarta compatibility or active CSRF protection from the 4.x label.

## Sources

These exact revisions establish the baseline, not all 4.x releases.

- Runtime security POM: eGovFramework `egovframe-runtime`, commit `ab5bef1981abbff9ebd31929602e6f44b98d8932`, `pom.xml`
- Common security configuration: eGovFramework `egovframe-common-components`, commit `33edbb547e47f3d69bbc415d3f31fd1cba3f44f8`, `context-security.xml`
