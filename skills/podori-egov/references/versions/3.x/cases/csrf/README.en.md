# 3.x CSRF configuration case

[한국어 안내](README.md) | English

Applies to session/cookie-authenticated mutations without equivalent external CSRF protection.
Common-components baseline: `v3.10.0`, `aaebaa524baef45e391c54506a316b614a09f99d`.
Runtime baseline: `v3.10.0`, `a4b35d692ab1289d3f28b82afa43ed12a29497cb`.
Sources: `context-security.xml` and `EgovSecurityConfigBeanDefinitionParser.java`.
These original fragments are incomplete configurations, not deployment templates.
Seven configuration assertions cover namespaces, baseline XSD strings, unchanged attributes, DTD rejection, and CSRF.
These are not schema-validation or Spring/filter-chain tests.
The parser rejects DTDs and external entities. It does not fetch XSD URLs.

Use Java 17 or later, with its compiler, that is already on the host.
Create the directory `3.x` in an approved temporary directory outside the project. Save each code block of the [case code](code.md) there, unchanged, in a file named after its heading.
In that directory, compile `CsrfConfigTest.java` for Java 17 as UTF-8, with all compiler warnings on and treated as errors.
Then run the class `CsrfConfigTest` there twice with a heap limit of 64 MB: first with the argument `vulnerable`, then with `fixed`.

Expected: vulnerable RED, 6/7 passing, exit 1. Fixed GREEN, 7/7 passing, exit 0.
Project integration tests remain required for missing/forged/valid tokens, sessions, login/logout, AJAX, and multipart requests.
