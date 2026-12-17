# Phase 1 — Foundation

Status: ACTIVE

## Goal
Establish the initial application, domain model, repository conventions, modular-monolith architecture, and production foundation.

## Milestones
- Repository and frontend foundation.
- Core domain model and persistence.
- Backend and Prisma foundation.
- Authentication, sessions, ADMIN bootstrap, account management, and role authorization.
- Production frontend/API/database connectivity and owner-side acceptance.

## Current state
The Phase 1 implementation milestones are complete. The roadmap remains ACTIVE only for the unfinished production acceptance work: production account/session checks (two-user isolation, password change/reset, refresh rotation/reuse detection, logout revocation, and last-ADMIN protection) and confirmation of the current production migration state. The owner has confirmed production Worker availability, Render API connectivity, first ADMIN setup/login, ADMIN-created USER accounts, USER role restrictions, and Appearance persistence; these confirmations do not establish the remaining acceptance items. See [The Opened](../The_Opened.md) and [Development History](../Development_History.md).

## Remaining validation
Production account/session acceptance and current migration-state confirmation remain in [The Opened](../The_Opened.md).

## Related documents
- [Product overview](../Overview.md)
- [Technical architecture](../technical/01_architecture.md)
- [Database schema](../technical/02_database_schema.md)
- [Core data model](../features/01_core_data_model.md)
