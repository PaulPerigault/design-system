variable "account_id" {
  description = "Identifiant du compte Cloudflare."
  type        = string
}

variable "zone_id" {
  description = "Identifiant de la zone DNS du domaine."
  type        = string
}

variable "domain" {
  description = "Domaine public du site, par exemple exemple.fr."
  type        = string
}

variable "project_name" {
  description = "Nom du projet Cloudflare Pages."
  type        = string
  default     = "site"
}

variable "production_branch" {
  description = "Branche déployée en production."
  type        = string
  default     = "main"
}

variable "worker_name" {
  description = "Nom du Worker de contact (voir worker/wrangler.toml)."
  type        = string
  default     = "contact-worker"
}
