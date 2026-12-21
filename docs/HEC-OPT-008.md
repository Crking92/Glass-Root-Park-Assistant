# HEC-OPT-008 — Consolidation

Permanent user entry: `index.html`. Stable: `assistant.html`. Permanent preview entry: `preview.html` redirects to the current experimental application, initially `hecate-science-preview-002.html`. Update this alias rather than adding new user-facing bookmarks. No production promotion.

Full pre-consolidation snapshot: `archive/hec-opt-008-pre-consolidation` at 5014c9a85f3f2ae3c7ddc767c6059609de61a896.

Dependency audit: stable and current preview reference `assistant-v0130.html`, `voice-test.html`, and `index.html`. Calculator preview manifest starts `hecate-luna-calculator.html`; voice standard references pacing and conversation pages. Retain these. Other historical routes remain pending complete dependency and external bookmark/link-watch review. No route removed in this commit. Private laboratory stays independent.

## First retirement batch

Ten superseded voice/hardware experiment HTML routes retired from main; original files and dependencies remain in the archival branch. No active assistant or manifest changed. Static reference review of assistant versions, current previews, voice experiments, benchmark runners and principal documentation found no inbound references from retained HTML to this batch. External bookmarks and link monitoring are not verified. Restore individual original blobs from archive if needed.

- `hecate-audio-output.html`
- `hecate-kitten-voice.html`
- `hecate-luna-intro.html`
- `hecate-luna-name-refine.html`
- `hecate-luna-name.html`
- `hecate-voice-benchmark.html`
- `hecate-voice-chunks.html`
- `hecate-voice-playback.html`
- `hecate-voice-stability.html`
- `nova-hardware-check.html`

## Historical assistant chain

Retained V0130 as the linked recovery application. Its previous-version footer now links to the complete archive. Retired 15 earlier assistant HTML routes after checking their exact blob hashes against the archive. Stable and current preview unchanged. External bookmarks and live deployment remain unverified.

## Redundant preview retirement

Retired four superseded previews without distinct manifest launch addresses: hecate-rc1-preview.html, hecate-rc1-speed-preview.html, hecate-luna-calculator-v004.html, hecate-science-preview-001.html. Original blobs verified against archive. Retained ID001, Luna conversation and calculator launch pages pending owner installed-app migration; retained pacing for voice-standard reference. Current scientific preview uses calculator manifest whose start_url is the older calculator page; correction requires isolated mobile validation. No active assistant or manifest changed. External links and live Pages remain unverified.

## Legacy installed-app migration

Five legacy installed-app launch HTML files replaced by static migration pages with original manifest links, explicit homepage/preview links, and immutable archived source links. No automatic redirects, scripts, storage access, API calls or manifest changes. Original application blobs verified in archive. Existing installed-app behavior and preview manifest correction remain pending mobile validation. Scientific preview and production unchanged.

## Cloud research navigation

Archived benchmark runner 001 after exact archive blob verification. Runner 002 and refinement laboratory retained unchanged as separate protocols, grouped in a nested Cloud research workspace on the homepage. No execution code, fixtures, request budgets or report formats changed. No model requests made. Live deployment and external links unverified.

## Preview installation identity

Current scientific preview now links to hecate-preview.webmanifest, with distinct id and permanent start_url ./preview.html. Only the manifest link changed in the experimental assistant; reverse substitution exactly restores original source. Production and legacy manifests untouched. Mobile installation and live deployment require owner validation. No model requests.

## Stable identity correction

Owner reported stable identifies as Nova; preview identifies as Hecate. Owner authorized targeted correction. Updated visible standalone name references, greeting heading and both identity prompts. Retained Kokoro af_nova worker, internal identifiers, storage and authentication. Stable voice is not yet Luna; audio validation deferred by owner. Original stable source preserved at commit 1a04a012bb42565a0ebc75fe6212b2e0fa955f4e. Live identity and audio not tested.
