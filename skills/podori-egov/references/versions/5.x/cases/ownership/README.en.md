# 5.x ownership policy case

[한국어 안내](README.md) | English

Applies to owner-only updates modeled from common-components `v5.0.7`, commit `7912e13ca5a064a4dc81d5772582f928e985e653`.
Sources: `EgovAuthorizationHelper.java:194–255` and `EgovArticleController.java:625–686`.
This original policy model does not execute `EgovAuthorizationHelper`, Spring, HTTP, or a database.
The same 23 assertions cover denied writes, owner/admin boundaries, invalid identities, normal updates, and stored target/attachment binding.
Immutable records bind authorization and writes to stored identities. Request claims do not select the owner, mutation target, or attachment.

Use Java 17 or later, with its compiler, that is already on the host.
Create the directory `5.x` in an approved temporary directory outside the project. Save each code block of the [case code](code.md) there, unchanged, in a file named after its heading.
In that directory, compile `OwnershipCase.java` and `OwnershipTest.java` for Java 17 as UTF-8, with all compiler warnings on and treated as errors.
Then run the class `OwnershipTest` there twice with a heap limit of 64 MB: first with the argument `vulnerable`, then with `fixed`.

Expected: vulnerable RED, 9/23 passing, exit 1. Fixed GREEN, 23/23 passing, exit 0.
Project integration tests remain required for authenticated principals, helper wiring, HTTP denials, DAO identity, transactions, and concurrent updates.
