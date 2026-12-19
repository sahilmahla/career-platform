variable "project_name" {
  description = "Short project identifier used for naming resources."
  type        = string
}

variable "environment" {
  description = "Target environment: dev, staging, or production."
  type        = string

  validation {
    condition     = contains(["dev", "staging", "production"], var.environment)
    error_message = "environment must be one of: dev, staging, production."
  }
}
