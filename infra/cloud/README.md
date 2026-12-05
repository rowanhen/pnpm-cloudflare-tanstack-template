# Infrastructure

Template showcase domain, canonical redirect list and application database. Application deployments run separately through Wrangler.

This root uses local state. On another checkout restore the current private `terraform.tfstate` before planning. An empty state will propose creating existing resources. Export `TF_VAR_cloudflare_account_id` and `TF_VAR_cloudflare_api_token`.

From this directory run:

```sh
terraform init -lockfile=readonly
terraform validate
terraform plan -out=reviewed.tfplan
terraform show reviewed.tfplan
```

Apply a reviewed plan with `terraform apply reviewed.tfplan`. Keep state, saved plans and credentials private.

The account-wide Cloudflare redirect entry point in cf-infra references the list by name.
