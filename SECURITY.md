# Security / 安全说明

Local Portal is for a single owner or trusted household network. It is not an internet-facing multi-user authorization system. Bind to the loopback by default, initialize the PIN locally, use a private network or HTTPS reverse proxy with additional authentication for remote access, and avoid direct public port mapping. The PIN is a convenience lock, not a strong account password. The server rejects unapproved Host headers for the default loopback listener. Use PORTAL_ALLOWED_HOSTS to enforce a comma-separated hostname allowlist in reverse-proxy deployments.

Runtime data is private, not encrypted at rest: config.json, auth.json, auth-secret.key, user-provided interfaces, bookmarks, uploads and backups must stay in a dedicated data directory accessible only to the service account. Windows uses the directory's inherited ACLs; choose a private writable folder. Do not share your data directory, even if the regular config export redacts credential fields. Do not use one data directory for multiple running processes.

External endpoints and embeds are owner-configured, explicit trust choices. Authentication headers are not forwarded to a different-origin fallback by default. AI never executes plans automatically; check full parameters, never enter sensitive credentials in generated widgets. API keys are retained on the server, and optional AI context has explicit consent controls. A remote provider receives your prompts and authorized context only when called, and may apply its own retention policy.

Please report suspected vulnerabilities privately to the repository owner, not via a public issue that includes secrets or personal data. Reproduce against a disposable data directory. No real credentials, URLs or data in reports.
