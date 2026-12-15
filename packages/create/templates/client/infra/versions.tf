terraform {
  required_version = ">= 1.8"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.0"
    }
  }

  # État local par défaut (non versionné). Pour le partager : backend "s3" sur un bucket R2.
}

# Le jeton se passe par l'environnement : CLOUDFLARE_API_TOKEN. Il n'est jamais écrit ici.
provider "cloudflare" {}
