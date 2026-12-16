# Site statique sur Cloudflare Pages, domaine personnalisé, route du Worker de contact.
# Le contenu du site (dist/) et le code du Worker se déploient avec wrangler, pas ici.

resource "cloudflare_pages_project" "site" {
  account_id        = var.account_id
  name              = var.project_name
  production_branch = var.production_branch
}

resource "cloudflare_pages_domain" "site" {
  account_id   = var.account_id
  project_name = cloudflare_pages_project.site.name
  name         = var.domain
}

resource "cloudflare_dns_record" "site" {
  zone_id = var.zone_id
  name    = var.domain
  type    = "CNAME"
  content = "${cloudflare_pages_project.site.name}.pages.dev"
  ttl     = 1
  proxied = true
}

# Limitation de débit du plan gratuit : une règle, fenêtre de 10 s, comptage par IP.
resource "cloudflare_ruleset" "contact_rate_limit" {
  zone_id = var.zone_id
  name    = "Limite des formulaires (contact et lettre d'information)"
  kind    = "zone"
  phase   = "http_ratelimit"

  rules = [{
    action      = "block"
    description = "Au plus 3 envois du formulaire par 10 s et par IP"
    expression  = "starts_with(http.request.uri.path, \"/api/\")"
    enabled     = true
    ratelimit = {
      characteristics     = ["ip.src"]
      period              = 10
      requests_per_period = 3
      mitigation_timeout  = 10
    }
  }]
}

# Le formulaire envoie vers le même domaine : pas de CORS ouvert, pas d'adresse workers.dev.
resource "cloudflare_workers_route" "contact" {
  zone_id = var.zone_id
  pattern = "${var.domain}/api/*"
  script  = var.worker_name
}
