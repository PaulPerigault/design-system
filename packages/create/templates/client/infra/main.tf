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

# Le formulaire envoie vers le même domaine : pas de CORS ouvert, pas d'adresse workers.dev.
resource "cloudflare_workers_route" "contact" {
  zone_id = var.zone_id
  pattern = "${var.domain}/api/contact"
  script  = var.worker_name
}
