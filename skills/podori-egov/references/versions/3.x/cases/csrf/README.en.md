# 3.x CSRF configuration case

[한국어 안내](README.md) | English

Applies to session/cookie-authenticated mutations without equivalent external CSRF protection.
Common-components baseline: `v3.10.0`, `aaebaa524baef45e391c54506a316b614a09f99d`.
Runtime baseline: `v3.10.0`, `a4b35d692ab1289d3f28b82afa43ed12a29497cb`.
Sources: `context-security.xml` and `EgovSecurityConfigBeanDefinitionParser.java`.
These original fragments are incomplete configurations, not deployment templates.
In the complete case, seven configuration assertions cover namespaces, baseline XSD strings, unchanged attributes, DTD rejection, and CSRF.
These are not schema-validation or Spring/filter-chain tests.
The parser rejects DTDs and external entities. It does not fetch XSD URLs.

The [case code](code.md) in this package holds only excerpts, without the namespace declarations and most of the test.
Do not compile or run them, and do not report a test result for them.
The complete files and the commands are in `skills/podori-egov/references/versions/3.x/cases/csrf` in the podori GitHub repository.

Expected result of the complete case: vulnerable RED, 6/7 passing, exit 1. Fixed GREEN, 7/7 passing, exit 0.
Project integration tests remain required for missing/forged/valid tokens, sessions, login/logout, AJAX, and multipart requests.
