# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-17

### Added

- First version of the Jablotron 100+ integration, created from the Gladys JavaScript template.
- Sections (full/partial arming and alarm state), PG outputs and sensors as Gladys devices, read from and driven through a local TCP bridge (JSON lines).
- Scene triggers: alarm triggered, section arming changed, alert reported.
- Scene actions: arm or disarm a section, switch a PG output, refresh the states.
- Dashboard widget "Alarm status" with a "Disarm all" button.
- Documentation, manifest texts and cover image in English, French, German and Spanish.

### Removed

- The demo devices, actions and weather provider of the template.

[Unreleased]: https://github.com/gboulvin/gladys-jablotron-100/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-jablotron-100/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-jablotron-100/releases/tag/v1.1.0
