"""
Code Tutor - Vercel Deployment IaC (Pulumi Python)

This script provisions and manages:
- Vercel Project configured for Nuxt 4 (pnpm build)
- Project Git repository integration (GitHub)
- Project Environment Variables with secure sensitivity handling
- Custom Project Domains (optional)
"""

from typing import Dict, List, Optional
import pulumi
import pulumiverse_vercel as vercel

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------
config = pulumi.Config()

# Basic Project Settings
project_name = config.get("project_name") or f"code-tutor-{pulumi.get_stack()}"
framework = config.get("framework") or "nuxtjs"
build_command = config.get("build_command") or "pnpm build"
install_command = config.get("install_command") or "pnpm install"
github_repo = config.get("github_repo")  # e.g., "organization/code-tutor"
custom_domain = config.get("custom_domain")  # e.g., "code-tutor.example.com"

# Git repository configuration (optional)
git_repository_args = None
if github_repo:
    git_repository_args = vercel.ProjectGitRepositoryArgs(
        type="github",
        repo=github_repo,
    )

# -----------------------------------------------------------------------------
# Vercel Project
# -----------------------------------------------------------------------------
project = vercel.Project(
    "code-tutor-project",
    name=project_name,
    framework=framework,
    build_command=build_command,
    install_command=install_command,
    git_repository=git_repository_args,
)

# -----------------------------------------------------------------------------
# Environment Variables Specification
# -----------------------------------------------------------------------------
# Define variable mappings with key, secret flag, sensitive attribute, and optional default values
env_definitions = [
    # Database (Vercel Serverless requires Turso / LibSQL)
    {
        "key": "DATABASE_TYPE",
        "config_key": "database_type",
        "default": "turso",
        "is_secret": False,
        "sensitive": False,
        "targets": ["production", "preview", "development"],
    },
    {
        "key": "TURSO_DATABASE_URL",
        "config_key": "turso_database_url",
        "default": None,
        "is_secret": True,
        "sensitive": True,
        "targets": ["production", "preview", "development"],
    },
    {
        "key": "TURSO_AUTH_TOKEN",
        "config_key": "turso_auth_token",
        "default": None,
        "is_secret": True,
        "sensitive": True,
        "targets": ["production", "preview", "development"],
    },
    # AI Tutor / OpenAI API
    {
        "key": "OPENAI_API_KEY",
        "config_key": "openai_api_key",
        "default": None,
        "is_secret": True,
        "sensitive": True,
        "targets": ["production", "preview", "development"],
    },
    {
        "key": "OPENAI_MODEL",
        "config_key": "openai_model",
        "default": "gpt-6-luna",
        "is_secret": False,
        "sensitive": False,
        "targets": ["production", "preview", "development"],
    },
    # Email Delivery (Resend) & Application URL
    {
        "key": "RESEND_API_KEY",
        "config_key": "resend_api_key",
        "default": None,
        "is_secret": True,
        "sensitive": True,
        "targets": ["production", "preview", "development"],
    },
    {
        "key": "EMAIL_FROM",
        "config_key": "email_from",
        "default": "Code Tutor <onboarding@resend.dev>",
        "is_secret": False,
        "sensitive": False,
        "targets": ["production", "preview", "development"],
    },
    {
        "key": "APP_URL",
        "config_key": "app_url",
        "default": None,
        "is_secret": False,
        "sensitive": False,
        "targets": ["production", "preview", "development"],
    },
    # Stripe Payment & Subscriptions
    {
        "key": "STRIPE_SECRET_KEY",
        "config_key": "stripe_secret_key",
        "default": None,
        "is_secret": True,
        "sensitive": True,
        "targets": ["production", "preview", "development"],
    },
    {
        "key": "STRIPE_WEBHOOK_SECRET",
        "config_key": "stripe_webhook_secret",
        "default": None,
        "is_secret": True,
        "sensitive": True,
        "targets": ["production", "preview", "development"],
    },
    {
        "key": "NUXT_PUBLIC_STRIPE_PUBLISHABLE_KEY",
        "config_key": "stripe_publishable_key",
        "default": None,
        "is_secret": False,
        "sensitive": False,
        "targets": ["production", "preview", "development"],
    },
    # Note: Phase 0 gap-fill for existing runtimeConfig; replace with one-time pack Price ID in Phase 3
    {
        "key": "STRIPE_PRICE_BASIC_ID",
        "config_key": "stripe_price_basic_id",
        "default": None,
        "is_secret": False,
        "sensitive": False,
        "targets": ["production", "preview", "development"],
    },
    # Feature flag to pause in-app billing during initial validation (default: false)
    {
        "key": "ENABLE_BILLING",
        "config_key": "enable_billing",
        "default": "false",
        "is_secret": False,
        "sensitive": False,
        "targets": ["production", "preview", "development"],
    },
    # Analytics (PostHog - cookie-less, non-PII, no-op when unset)
    {
        "key": "NUXT_PUBLIC_POSTHOG_KEY",
        "config_key": "posthog_key",
        "default": None,
        "is_secret": False,
        "sensitive": False,
        "targets": ["production", "preview", "development"],
    },
    {
        "key": "NUXT_PUBLIC_POSTHOG_HOST",
        "config_key": "posthog_host",
        "default": "https://us.i.posthog.com",
        "is_secret": False,
        "sensitive": False,
        "targets": ["production", "preview", "development"],
    },
    # Paid Pack WTP Validation Links (external links only; hidden in UI when unset)
    {
        "key": "NUXT_PUBLIC_ZENN_BOOK_URL",
        "config_key": "zenn_book_url",
        "default": None,
        "is_secret": False,
        "sensitive": False,
        "targets": ["production", "preview", "development"],
    },
    {
        "key": "NUXT_PUBLIC_WAITLIST_URL",
        "config_key": "waitlist_url",
        "default": None,
        "is_secret": False,
        "sensitive": False,
        "targets": ["production", "preview", "development"],
    },
    # Public APIs / Miscellaneous
    {
        "key": "NUXT_PUBLIC_API_KEY",
        "config_key": "public_api_key",
        "default": None,
        "is_secret": False,
        "sensitive": False,
        "targets": ["production", "preview", "development"],
    },
]

# Create ProjectEnvironmentVariable resources
created_env_vars: Dict[str, vercel.ProjectEnvironmentVariable] = {}

for item in env_definitions:
    key_name = item["key"]
    config_key = item["config_key"]
    is_secret = item["is_secret"]
    sensitive = item["sensitive"]
    targets = item["targets"]
    default_val = item["default"]

    # Retrieve from Pulumi config (secret or plain)
    if is_secret:
        val = config.get_secret(config_key)
    else:
        val = config.get(config_key)

    # Fallback to default if not configured in Pulumi
    if val is None and default_val is not None:
        val = pulumi.Output.secret(default_val) if is_secret else pulumi.Output.from_input(default_val)

    if val is not None:
        # Resource name formatted for Pulumi state
        res_name = f"env-{key_name.lower().replace('_', '-')}"
        env_res = vercel.ProjectEnvironmentVariable(
            res_name,
            project_id=project.id,
            key=key_name,
            value=val,
            targets=targets,
            sensitive=sensitive,
        )
        created_env_vars[key_name] = env_res

# -----------------------------------------------------------------------------
# Custom Domain (Optional)
# -----------------------------------------------------------------------------
if custom_domain:
    domain_resource = vercel.ProjectDomain(
        "code-tutor-custom-domain",
        project_id=project.id,
        domain=custom_domain,
    )
    pulumi.export("custom_domain", domain_resource.domain)

# -----------------------------------------------------------------------------
# Stack Outputs
# -----------------------------------------------------------------------------
pulumi.export("project_id", project.id)
pulumi.export("project_name", project.name)
pulumi.export("framework", project.framework)
pulumi.export("managed_env_vars", list(created_env_vars.keys()))
