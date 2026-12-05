data "cloudflare_zone" "leitware" {
  filter = {
    account_id = var.cloudflare_account_id
    name       = "leitware.com"
  }
}
