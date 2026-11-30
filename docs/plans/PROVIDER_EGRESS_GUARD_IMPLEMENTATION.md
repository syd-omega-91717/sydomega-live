# Provider egress guard implementation

**Status:** source hardening authored; live provider activation remains blocked.  
**Scope:** `omega-provider-worker`, `omega-knowledge-embedding-worker`, and their shared outbound-request helper.

## Enforced by this change

- Provider endpoints must use HTTPS.
- The URL host must exactly match an owner-controlled allowlist entry; wildcard hosts are rejected.
- IP literals, local/reserved hostnames, userinfo, query strings, fragments, and non-443 ports are rejected.
- Provider worker host policy is keyed by the exact `provider_key` in `OMEGA_PROVIDER_HOST_ALLOWLIST`, a JSON object mapping provider keys to arrays of exact DNS hostnames.
- Embedding gateway hosts must be explicitly listed in `OMEGA_EMBEDDING_GATEWAY_ALLOWED_HOSTS`, a comma-separated exact hostname list.
- Redirects are rejected (`redirect: 'error'`).
- Responses must have JSON content type and are streamed with strict byte ceilings: 256 KiB for provider jobs and 1 MiB for embedding responses.
- Embedding dimensions are bounded to 8,192.
- Raw provider error bodies are not persisted or returned; failure details are normalized.
- Success metadata is allowlisted instead of persisting the complete provider response body.

## Required owner configuration

The two allowlist variables are configuration, not secrets. Do not populate them with wildcard domains, customer-controlled domains, dynamic DNS services, IP literals, or endpoints that have not been reviewed against the provider's official documentation.

Example shape only; this is not an approved provider hostname:

```json
{
  "provider_key_from_registry": ["api.vendor.example"]
}
```

No allowlist values were added to the repository or Supabase environment.

## Important residual risk

Provider-returned `source_uri` remains untrusted metadata. This worker does not fetch it; any downstream consumer that later dereferences it must apply an independent egress policy rather than trusting the provider response.

Exact hostname allowlisting, HTTPS validation, and redirect rejection reduce the configurable-destination SSRF surface, but they do **not** pin DNS resolution to the validated address. DNS rebinding or a compromised allowlisted provider domain is not fully prevented by this helper.

Before any provider is moved to READY, the platform still needs an owner-approved controlled egress/DNS policy that prevents private, loopback, link-local, multicast, reserved, and cloud-metadata destinations at connection time. The source-level allowlist must not be represented as a complete DNS-rebinding defense.

## Verification

`scripts/tests/test_provider_egress_guard.py` exercises the shared helper in Node and checks that both workers use the guard, reject redirects, enforce response limits, and do not persist raw response bodies.

No provider was contacted. No provider registry row, URL, secret, or production environment variable was read or changed. No Edge Function was deployed.
