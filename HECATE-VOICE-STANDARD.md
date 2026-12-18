# HECATE — Shared voice and pronunciation standard
**Standard:** HEC-VOICE-STD-001 v1.0.0  
**Date:** December 18, 2026  
**Decision:** Owner-selected shared implementation target for Hecate Cloud Intelligence, Offline Intelligence, R&D, Knowledge & Memory, and Main Coordination. Conversation preview authorized; production promotion is separate.

## Identity and voice
- Official written name: **Hecate**. Hekate is a recognized spelling; Nova is a legacy address alias, not her official name.
- Female neural voice: **Luna** (`luna`), Kitten TTS Nano INT8 (`KittenML/kitten-tts-nano-0.8-int8`).
- Cloud browser speech uses local WASM CPU synthesis, one inference worker, one configured runtime thread, no voice-service API, no analytics. Web SDK revision: `c846fe92858f3447f4912226471f5a63983b3f94`.
- Default requested speech speed: **1.0** (Luna's model-specific speed prior remains unchanged; earlier test reported effective 0.8).
- Audio format: mono 24 kHz PCM, encoded to 16-bit WAV. Reject non-finite, silent, malformed or failed output rather than substituting a different voice.
- Greeting: **Hecate here. Ready when you are.** When introducing herself in other contexts, prefer Hecate here or I am Hecate rather than I'm Hecate.
- Personality and speaking style remain the established intelligent, natural, friendly scientific companion; a dry sense of humor where appropriate.

## Name pronunciation
Owner selected **sample 1 of HEC-LUNA-PACING-1.0.0** as “pretty much right on.” This is the original B separated-syllable pronunciation from HEC-LUNA-NAME-1.1.0, not the later comma-separated variants. Middle syllable is stressed: heh-KAH-teh.
- Exact selected speech-only phoneme override: `he ˈkaː tɛː`.
- Apply it contextually to whole-word Hecate and Hekate, case-insensitively. Preserve ordinary text and display the canonical name Hecate; do not print phonetic spellings or insert commas into the written name.
- Keep a controlled mapping, confirm the number of mapped occurrences, and reject ambiguous phoneme substitutions. Words outside the intended name are unchanged.
- Reference listening page: [HEC-LUNA-PACING-1.0.0](https://crking92.github.io/Glass-Root-Park-Assistant/hecate-luna-pacing.html?v=1.0.0), sample 1.
- Offline platforms should match the selected voice and listening target, not assume different phonemizers or model builds produce identical sound. Validate locally before rollout.

## Evidence and rollout policy
- HEC-KITTEN-VOICE-1.0.0 on owner's iPhone: Luna generated the matched greeting in 1.122 s, compared with 6.525 s in the earlier Kokoro q8 CPU run (roughly 5.8× lower synthesis time, not full turn latency). Luna's first/soil clips rated clear; all three Luna clips valid.
- Kokoro GPU FP16 was faster on short clips but produced non-finite samples, timeouts, crashes/reloads and garbled playback on the phone. It is not the recommended production path.
- New isolated preview: [Hecate Luna conversation preview](https://crking92.github.io/Glass-Root-Park-Assistant/hecate-luna-conversation.html?v=1.0.0). The existing production app and previous previews are preserved.
- Test greeting, normal reply quality, multi-segment speech, conversational turn-taking/resume, phone speaker and AirPods, restart/pause behavior, and actual end-of-speech to first audible speech. Waveform validity is not a subjective listening rating.
- Local speech remains free of paid speech APIs. Cloud reasoning still uses the owner's existing Gemini/Firebase free-tier configuration and quota. No extra accounts, paid plans, or keys are required for the voice.
- Retain the previous production voice/build as rollback until Main Coordination approves migration after device-level validation. Do not modify production, change model weights, automatically synchronize memories, or switch other environments solely because of this document. All Hecate development chats should use this as their shared target going forward; independently validate each environment.
