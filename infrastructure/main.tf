locals {
  name_prefix = "${var.project_name}-${var.environment}"
}

# Add provider blocks and resources only when you have real cloud resources to manage.
# Example Cloudflare DNS record (after uncommenting required_providers in versions.tf):
#
# resource "cloudflare_dns_record" "app" {
#   zone_id = var.cloudflare_zone_id
#   name    = var.environment == "production" ? "app" : "${var.environment}-app"
#   type    = "CNAME"
#   content = "${local.name_prefix}.pages.dev"
#   proxied = true
#   ttl     = 1
# }
