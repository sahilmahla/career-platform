terraform {
  required_version = ">= 1.8.0"

  # Configure a remote encrypted backend before managing real staging/production state.
  # Example (Cloudflare R2 S3-compatible backend — verify current free-tier limits first):
  # backend "s3" {
  #   bucket                      = "replace-with-state-bucket"
  #   key                         = "project/staging/terraform.tfstate"
  #   region                      = "auto"
  #   skip_credentials_validation = true
  #   skip_metadata_api_check     = true
  #   skip_region_validation      = true
  #   skip_requesting_account_id  = true
  #   use_path_style              = true
  # }

  # Uncomment when ready to manage Cloudflare resources:
  # required_providers {
  #   cloudflare = {
  #     source  = "cloudflare/cloudflare"
  #     version = "~> 5.0"
  #   }
  # }
}
