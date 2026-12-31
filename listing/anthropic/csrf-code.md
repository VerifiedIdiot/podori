# VERSION CSRF configuration case code

These are excerpts to read. They are not complete files, and they do not compile, parse, or run.
Each place where something is missing has a comment that starts with `Omitted`.
The complete files are in `skills/podori-egov/references/versions/VERSION/cases/csrf/code.md` in the podori GitHub repository.

## Excerpt of vulnerable.xml

```xml
<!-- Intentionally vulnerable example for comparison. Do not deploy. -->
<!-- Omitted: the beans root element with its namespace declarations and schema locations. -->
<!-- Omitted: the attributes csrfAccessDeniedUrl and jdbcMapClass, which are the same in both files. -->
    <egov-security:config csrf="false"
        requestMatcherType="regex" xssProtection="true" />
```

## Excerpt of fixed.xml

```xml
<!-- Omitted: the same parts as in vulnerable.xml. -->
    <egov-security:config csrf="true"
        requestMatcherType="regex" xssProtection="true" />
```

Only the value of `csrf` differs. A fix must keep every other attribute.

## Excerpts of CsrfConfigTest.java

The parser that reads the configuration:

```java
        var f = DocumentBuilderFactory.newInstance();
        f.setNamespaceAware(true);
        f.setValidating(false);
        f.setXIncludeAware(false);
        f.setExpandEntityReferences(false);
        f.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        // Omitted: four features that forbid DOCTYPE, external general entities, external parameter entities, and external DTDs.
        f.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        f.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
        var b = f.newDocumentBuilder();
        b.setEntityResolver((publicId, systemId) -> { throw new SAXException("External access forbidden"); });
```

The checks:

```java
        // Omitted: the checks of the beans namespace, the schema locations, and the single config element.
        // Omitted: the check that the attributes other than csrf keep their values.
        rejects("internal entities forbidden", "<!DOCTYPE beans [<!ENTITY x 'value'>]><beans/>");
        rejects("external DTD forbidden", "<!DOCTYPE beans SYSTEM 'urn:blocked'><beans/>");
        check("csrf must be enabled", "true".equals(config.getAttribute("csrf")));
```
