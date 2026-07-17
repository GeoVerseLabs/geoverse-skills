# Changelog

[中文版](CHANGELOG.zh-CN.md)

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/), and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Multi-skill repository structure with `skills/` directory
- Shared validation tooling (`shared/check-skill-package.mjs`)
- Skill and eval JSON schemas (`shared/skill-schema.json`, `shared/eval-schema.json`)
- New skill template (`templates/`)
- Unified CI workflow with automatic skill discovery
- Repository documentation (EN/ZH): README, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, CHANGELOG
- GitHub templates: issue templates (bug, feature, new skill), PR template
- Developer documentation: `docs/skill-spec.md`, `docs/engine-discovery.md`, `docs/eval-guide.md`
- Business Source License 1.1 for commercial protection

### Changed

- Moved `generate-region-layout` skill into `skills/generate-region-layout/`
- Updated CI to dynamically discover and validate all skills

## [0.6.0] - 2024-xx-xx

### Initial Release

- `generate-region-layout` skill with full region plan orchestration
- Facility grid, selection, exclusion support
- WISE legacy adapter
- MCP and CLI execution paths
