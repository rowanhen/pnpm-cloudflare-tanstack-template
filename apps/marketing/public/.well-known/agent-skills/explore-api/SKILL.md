---
name: explore-api
description: Find the public API contract, documentation, and health endpoint for this starter.
---

# Explore the API

Fetch `/.well-known/api-catalog` on the site that published this skill, requesting `application/linkset+json`. Use the first link set's `service-desc` URL to read the OpenAPI contract and its `service-doc` URL for the API guide. For an availability check, send a GET request to the `status` URL. Inspect the contract for authentication requirements before using an operation.
