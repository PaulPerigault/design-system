output "pages_subdomain" {
  description = "Adresse de secours du site, avant le domaine personnalisé."
  value       = cloudflare_pages_project.site.subdomain
}

output "contact_endpoint" {
  description = "Adresse à reporter dans src/site.ts (contactEndpoint)."
  value       = "https://${var.domain}/api/contact"
}
