resource "cloudflare_workers_custom_domain" "template_api" {
  account_id = var.cloudflare_account_id
  zone_id    = data.cloudflare_zone.leitware.zone_id
  hostname   = "api.devtemplate.leitware.com"
  service    = "starter-showcase-18d8b58f"
}

resource "cloudflare_pages_domain" "template_dashboard" {
  account_id   = var.cloudflare_account_id
  project_name = "starter-showcase-18d8b58f-dashboard"
  name         = "dashboard.devtemplate.leitware.com"
}

resource "cloudflare_dns_record" "template_dashboard" {
  zone_id = data.cloudflare_zone.leitware.zone_id
  name    = "dashboard.devtemplate.leitware.com"
  content = "starter-showcase-18d8b58f-dashboard.pages.dev"
  type    = "CNAME"
  proxied = true
  ttl     = 1
}

import {
  to = cloudflare_pages_domain.template_dashboard
  id = "bcd8d0c8bfe6f55abadc59ab3bd06177/starter-showcase-18d8b58f-dashboard/dashboard.devtemplate.leitware.com"
}

import {
  to = cloudflare_dns_record.template_dashboard
  id = "851649e28ea8011d10870d308d2ec984/0a8da58c74d736c5339e37a168df489b"
}

resource "cloudflare_d1_database" "template" {
  account_id       = var.cloudflare_account_id
  name             = "starter-showcase-18d8b58f-application"
  read_replication = { mode = "disabled" }

  lifecycle {
    prevent_destroy = true
  }
}

output "template_database" {
  description = "Single showcase database consumed by the template Worker after data cutover."
  value = {
    binding        = "DB"
    database_id    = cloudflare_d1_database.template.id
    database_name  = cloudflare_d1_database.template.name
    migrations_dir = "migrations"
  }
}
