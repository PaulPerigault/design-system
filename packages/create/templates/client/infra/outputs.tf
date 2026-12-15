output "pages_subdomain" {
  description = "Adresse de secours du site, avant le domaine personnalisé."
  value       = cloudflare_pages_project.site.subdomain
}

output "contact_endpoint" {
  description = "Adresse publique du Worker (le formulaire poste sur /api/contact, même domaine)."
  value       = "https://${var.domain}/api/contact"
}
