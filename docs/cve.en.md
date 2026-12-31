# CVE data

[한국어](cve.md) | English

Call `podori-cve` to update the public CVE data at once. This is not a plugin update, and no other skill calls it.

```text
Update the CVE data with podori-cve
```

`podori`, `podori-egov`, and `podori-doubt` compare dependency versions with the stored data and use no network for it. Every result states the date of the data and the dependencies that were not checked. If there is no data, or the last check is more than 7 days ago, the review continues and tells you to run `podori-cve`. The environment variable `PODORI_CVE_MAX_AGE_DAYS` changes the number of days.

| Item | Details |
|---|---|
| Finds affected versions | Complete [OSV](https://google.github.io/osv.dev/data/) exports for npm, Maven, and PyPI (`https://osv-vulnerabilities.storage.googleapis.com/`). Google operates OSV, and the OpenSSF maintains the data format |
| Official evidence | [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) (US government, `https://www.cisa.gov/`) for use in real attacks, and two [KISA KNVD](https://knvd.krcert.or.kr/footer/rss) feeds (Korean public agency, `https://knvd.krcert.or.kr/`) for notice titles and fixed versions. They are connected by CVE number and never make a version affected by themselves |
| Size | npm 226 MB, PyPI 39 MB, Maven 11 MB, KEV 2 MB, KISA less than 0.1 MB (measured on 2026-12-31). It downloads only the ecosystems that the project uses, and does not download an unchanged OSV file again |
| Location | `.podori/cve` in the home directory. The environment variable `PODORI_CVE_DIR` changes it |
| Data sent | No code, package names, or versions. The complete files are compared only on your computer. The sources see the IP address and the requested ecosystems |
| Tools | Python 3.9 or later, and `curl` for updates. podori does not install them |

The KISA feeds hold only the 10 newest entries each. No KISA mark in a result does not mean that KISA has no notice, so look up the CVE number in KNVD if you need to know. If CISA or KISA fails, only that source keeps its earlier data, and the result states the reason and the date of the data.

Versions come from `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml`, `gradle.lockfile`, `pom.xml`, `poetry.lock`, `uv.lock`, `pdm.lock`, `Pipfile.lock`, and `requirements.txt`. A `pom.xml` does not name indirect dependencies, so the result lists them as unchecked. With a file that holds the output of `mvn dependency:list`, the comparison uses that list. Other ecosystems, such as Go and Rust, and the OS packages in container images are not compared.

## Transfer to a closed network

1. On a connected computer, open a directory outside a project and call `podori-cve`. It downloads the data for all ecosystems.
2. Ask `Export the CVE data with podori-cve to the folder cve-export`, and note the printed SHA-256 of `manifest.json`.
3. Move all files in that folder by your approved method to `.podori/cve/import` in the home directory of the closed computer.
4. Call `podori-cve` there. It checks the files and stores them in the same location. The comparison and the result format are the same as on a connected computer.

To prevent any connection attempt, set the environment variable `PODORI_CVE_OFFLINE=1`.
