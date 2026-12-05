# Starter API guide

Read [the OpenAPI contract](/openapi.json) for HTTP methods, request schemas, response types, and documented errors. [API health](/api/health) is a public GET endpoint. The marketing site proxies health, storefront, and waitlist requests. Other API operations use the dashboard or the configured API Worker and may require authentication.

MCP clients can connect to the API origin at `/mcp` (see the [server card](/mcp/server-card) for the full URL) using Streamable HTTP. Sign in with your email code and approve the workspace connection to manage your todos with generated tools and read the OpenAPI contract through `resources/list` and `resources/read`.
