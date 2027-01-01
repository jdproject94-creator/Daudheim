# Manual source reconciliation

The v279 source checkout and the authoritative Library manual had already diverged before the Wardbore hand and icon correction. Preserve both sets of approved additions. Do not replace the Library document with an unmerged output from `build.mjs`.

The retrieved Library baseline is **Edition 109**, dated 31 December 2026, Library version 91. It contains three introductory world guides, the 2050 setting, Oswin Kessler, Messel Blade terminology, expanded faction foundations, the nine-day approved canon alongside the unchanged eight-day live threshold, and the standing inventory portrait standard. The source checkout still contains earlier lore wording and lacks those world guides. Its v279 Ninth Horn reference frames and some implementation chapters contain additional material not present in the Library document.

For the bounded Wardbore release, retain the complete Library document and apply only the matching weapon-hand, inventory-icon and revision notes. Add those same notes to `design.md`. The approved inventory portrait standard is now also copied into `design.md`. This does not reconcile the remaining lore or runtime chapters and changes no game behavior.

Before a later full rebuild replaces the Library item, read the current Library revision, reconcile its approved additions with these sources, preserve its embedded reference assets and world-guide navigation, and verify the resulting document. Keep the historical `dossier.json` unchanged. Use the expected-current-version check when replacing the existing Library item.

The retrieved Edition 109 baseline has 819,713 bytes and SHA-256 `719b56e953bf065a6dc1c2770294bde4a4c908905574db33ac82f8df6727de1b`. These identify the comparison snapshot; retrieve the current revision again before a future write.
