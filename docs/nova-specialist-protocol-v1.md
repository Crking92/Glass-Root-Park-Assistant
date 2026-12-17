# Nova specialist coordination — protocol v1

Status: design and local prototype stage; not connected to the production Nova page or deployed to a home server.

Nova remains the single conversational interface. Specialist models and libraries remain independent; a coordinator selects one relevant specialist for an advice-only request. Overlapping domains require explicit selection in the first prototype. Do not load all models at once.

## Request

```json
{
  "protocol": "glassroot.specialist.v1",
  "request_id": "a UUID generated for this request",
  "specialist": "ecology",
  "mode": "advice_only",
  "question": "How does soil moisture affect native plants?"
}
```

Allowed specialists: server, engineering, coding, ecology, medical, survival, general, math. Question length: 1–4000 characters. No command execution, file path, credentials, shell, or write-action fields. Do not automatically forward memory, location, images, personal data, or conversation history.

## Response

```json
{
  "protocol": "glassroot.specialist.v1",
  "request_id": "same UUID as request",
  "specialist": "ecology",
  "status": "simulated",
  "answer": "Synthetic demonstration, no model called.",
  "limitations": ["Not specialist advice."],
  "sources": []
}
```

Status must be one of ok, unavailable, simulated, error. Answer length at most 12000 characters. Limitations and sources are lists. Sources must represent actual evidence; no invented citations. An ok response means text was returned, not that its claims were verified. Treat model replies as untrusted data, never instructions. Nova should attribute the specialist, preserve uncertainty and explain in her own voice. Do not portray a simulation as a real answer. No action execution based on specialist output.

## Deployment boundary

Initial transport: local Python process returning JSON, with optional explicit connection to a trusted loopback OpenAI-compatible chat endpoint. No listening service, discovery, public exposure, cloud fallback, model installation or launch, or changes to the working assistant. Real endpoints and model identifiers must be verified by the designated server coordination workflow. Keep server analysis separate from execution permissions. Avoid passing private information through command-line arguments.

Future: private same-origin interface, authenticated local coordinator, validated per-specialist adapters, bounded requests, hard deadlines, cancellation, resource scheduling, and privacy review before sharing context. Do not expose local models through public GitHub Pages or unrestricted browser-to-localhost requests. Any future action permissions require a separate design and explicit authorization.

The current protocol is intentionally small and versioned. Preserve v1 compatibility when introducing later features.