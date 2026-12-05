resource "cloudflare_list" "template_dashboard_redirect" {
  account_id  = var.cloudflare_account_id
  name        = "template_dashboard_canonical"
  description = "Redirect template dashboard Pages aliases to its custom domain"
  kind        = "redirect"
  items = [{
    redirect = {
      source_url            = "starter-showcase-18d8b58f-dashboard.pages.dev/"
      target_url            = "https://dashboard.devtemplate.leitware.com/"
      status_code           = 308
      include_subdomains    = true
      preserve_query_string = true
      subpath_matching      = true
      preserve_path_suffix  = true
    }
  }]
}
