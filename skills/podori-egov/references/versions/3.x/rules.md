# eGovFrame 3.x

Source baseline: runtime `v3.10.0`, common components `v3.10.0`.
Read [XML rules](../xml-security.md).

For a confirmed X01 defect, set the `csrf` attribute of the eGov security configuration element to `true`. Keep every other attribute as it is.
A parser that a test uses to read the configuration must reject document type declarations and external entities.
Test requests with a missing, a forged, and a valid token in the project.

The runtime security module has the group ID `egovframework.rte` and version `3.10.0`. It declares `javax.servlet-api:3.1.0`.
The common configuration uses `egov-security-3.10.0.xsd` and `spring-security-4.2.xsd`.
Its eGov namespace URI ends in `/schema/egov-security`. Take the full URI from the `targetNamespace` of the XSD in the local runtime JAR. If the JAR is absent, mark X04 unverified.

Keep runtime imports under `egovframework.rte` for this baseline.
Do not apply 4.x coordinates or 5.x helper calls without a separately verified migration.
Preserve application classes of the common components, such as `EgovSessionMapping`.

## Sources

These exact revisions establish the baseline, not all 3.x releases.

- Runtime security POM: eGovFramework `egovframe-runtime`, commit `a4b35d692ab1289d3f28b82afa43ed12a29497cb`, `pom.xml`
- Common security configuration: eGovFramework `egovframe-common-components`, commit `aaebaa524baef45e391c54506a316b614a09f99d`, `context-security.xml`
