# Public beta releases

Beta builds are for testing. Android APKs are signed with the studio beta key. Keep the signing key and its password outside source control and back them up securely. Updates must use the same key. Existing debug installations use a different key and cannot be updated in place. Back up local data before uninstalling a debug build.

Desktop ZIPs are unsigned and macOS builds are not notarized. Operating systems may warn or block execution. Verify the published SHA-256 checksums and inspect source before running. A signed and notarized distribution remains future work.

iOS source is provided for development. An iOS binary has not been built or tested for this beta.

Report ordinary bugs in Issues with the version, platform and reproduction steps. Use private vulnerability reporting for security issues. Never attach secrets or private project files.
