# 4.x CSRF configuration case

[한국어 안내](README.md) | English

Applies to session/cookie-authenticated mutations without equivalent external CSRF protection.
Common-components baseline: `v4.0.0`, `33edbb547e47f3d69bbc415d3f31fd1cba3f44f8`.
Runtime baseline: `v4.0.0-Final`, `ab5bef1981abbff9ebd31929602e6f44b98d8932`.
Sources: `context-security.xml` and `EgovSecurityConfigBeanDefinitionParser.java`.
These original fragments are incomplete configurations, not deployment templates.
In the complete case, seven configuration assertions cover namespaces, baseline XSD strings, unchanged attributes, DTD rejection, and CSRF.
These are not schema-validation or Spring/filter-chain tests.
The parser rejects DTDs and external entities. It does not fetch XSD URLs.

The [case code](code.md) in this package holds only excerpts, without the namespace declarations and most of the test.
Do not compile or run them, and do not report a test result for them.
The complete files and the commands are in `skills/podori-egov/references/versions/4.x/cases/csrf` in the podori GitHub repository.

Expected result of the complete case: vulnerable RED, 6/7 passing, exit 1. Fixed GREEN, 7/7 passing, exit 0.
Project integration tests remain required for missing/forged/valid tokens, sessions, login/logout, AJAX, and multipart requests.
