# 18 — Card-Free Media Storage Assessment

**Updated at:** 17 December 2026  
**Vers:** 1.1  
**Status:** Provider selected by owner: Neon Object Storage. This is not approval to provision a bucket, create credentials, migrate code/data, or deploy; none of those actions has been performed.  
**Documented by:** The Grand Prophet

## 1. Binding cost constraint

The owner selected policy **A**:

- Do not use any service that requires a payment card or other payment method, even if it advertises a free tier.
- Do not enable pay-as-you-go, automatic billing, automatic upgrades, paid overage, trials that convert to paid plans, or any paid add-on.
- A free-tier limit must fail closed or suspend service rather than silently create a charge.
- Cloudflare R2 must remain unactivated. Do not add a payment method, create a bucket, or configure production R2 credentials.
- If no suitable provider remains, redesign the Media System to fit the available no-card resources.

This policy overrides the previous R2 provisioning path. The existing R2 implementation is retained only as unconfigured historical code until a replacement is explicitly approved.

## 2. Candidate comparison

| Candidate | Card/payment requirement | Free allowance and over-limit behavior | Fit |
|---|---|---|---|
| **Neon Object Storage** | Neon states its Free plan requires no credit card. Object Storage is included in the Free plan; no separate storage subscription is documented. | 5 GB Object Storage per project. The Free plan has 5 GB public network transfer per project shared across Postgres, Object Storage and Functions. Exceeding free network transfer suspends project compute and returns HTTP 402 until the next billing period or upgrade. Neon says Free-plan overages are not billed. | **Recommended candidate.** Native S3-style API, Singapore region supported, private buckets and presigned PUT/GET; core operations used by Lexigraph are supported. |
| **Cloudinary Free** | Explicitly no credit card required. | 25 credits/month shared across storage, transformations and bandwidth. Soft quota: warnings, upgrade prompts, and possible account disablement after repeated over-limit use. | Technically capable, but shared credit pool and account-disable behavior are less predictable. Not preferred for private user media without additional access-control review. |
| **ImageKit Forever Free** | Official signup documentation describes free signup, but the reviewed official sources do not explicitly establish that no payment method is ever required. | 3 GB DAM storage and 20 GB monthly bandwidth; free-plan features stop when the applicable limit is reached. | Not approved as a candidate until the no-payment-method condition is confirmed in official terms or by the provider. |
| **Neon Postgres BYTEA** | Uses the existing Neon Free database account; no new storage vendor. | The existing Free database has a 1 GB Postgres storage limit and 5 GB project network transfer. Media would compete with application data and database backups/restore capacity. | Fallback only. Less suitable than Neon Object Storage because it couples binary media to the relational database. |

## 3. Owner-selected provider: Neon Object Storage

The owner has selected Neon Object Storage as Lexigraph's target media provider. It is a strong fit because it is a native object-storage service in the existing database provider, supports the Singapore region, provides an S3-style API, and includes 5 GB per project on the Free plan. Provider selection does not authorize provisioning or implementation.

The existing Lexigraph project has previously been configured in the Singapore region. Before provisioning, verify the actual Neon project region and confirm Object Storage is enabled/available for its branch. Do not infer availability solely from the database connection string.

### Compatibility with current Media System

The official Neon S3 compatibility documentation lists support for the operations used by the current implementation:

- Presigned GET and PUT.
- GetObject, HeadObject, PutObject and DeleteObject.
- ListObjectsV2 with prefix and continuation token.
- CopyObject.
- CORS configuration.

The current Media System already uses S3-style presigned upload/download/delete requests and a ListObjectsV2 orphan sweep. This makes a provider adapter migration plausible without redesigning the media metadata model or user-facing workflows.

### Required technical differences

- Neon requires path-style addressing (forcePathStyle: true).
- Use the actual Neon S3 endpoint and region, not the Cloudflare endpoint and R2's auto signing region.
- Use AWS SDK v3 request signing/presigning or a tested Neon-compatible SigV4 implementation.
- Neon bucket access is configured as private or public_read at bucket level; S3 ACL/policy writes are not supported.
- Keep the bucket private. Continue to authorize every read through NestJS and issue short-lived presigned GET URLs only after the existing ownership/role checks.
- Configure CORS to the exact production Cloudflare Worker origin; do not retain the permissive wildcard default.
- Neon Object Storage has no edge CDN and serves requests from the project's region. Singapore is a supported region and is geographically suitable for the current deployment.
- Neon may return 503 SlowDown under heavy request rates; implement bounded retry/backoff.
- Neon object storage logs and project usage must be monitored.

### Cost and availability safeguards

- Treat 5 GB as the hard provider allowance, not as a target. Keep an application-level storage ceiling materially below it to reserve headroom.
- The project's 5 GB monthly public network transfer is shared with Postgres and Functions. Media downloads can therefore affect API/database availability if the project exhausts its free transfer.
- Add a conservative media egress/transfer guard and short-lived signed URLs. The current R2 Class A/Class B counters are not equivalent to Neon egress accounting and must not be reused as if they measure bandwidth.
- Presigned URLs remain bearer capabilities until expiry and can be replayed. A URL-issuance meter is not a hard egress cap. Evaluate proxy delivery or other enforcement if a hard transfer ceiling is required.
- Never upgrade the Neon project to a paid plan to recover from a quota restriction. If the Free limit is reached, pause media writes/reads safely and wait for the allowance reset or reduce usage.
- Do not promise uninterrupted availability at the Free-tier boundary. Neon documents that exceeding Free public network transfer suspends project compute and returns HTTP 402 until the next billing period or an upgrade.
- No paid CDN, image transformation add-on, or third-party storage fallback is permitted.

## 4. Proposed implementation sequence (provider selected; execution not yet approved)

1. Bucket `lexigraph` has been created and owner-confirmed valid. The supplied endpoint is `https://br-jolly-moon-bidbh34v.storage.c-5.ap-southeast-1.aws.neon.tech`; region is `ap-southeast-1`. Verify the actual project Free plan status, current usage, bucket privacy, and credential scope before implementation. No payment method should be added.
2. A storage credential has been created by the owner. Its key material was not shared and must remain in a secret manager. Verify that it has only the required storage read/write permissions and is scoped as narrowly as Neon supports. Do not recreate or expose it unless verification shows a problem.
3. Implement a provider-neutral storage interface and Neon adapter. Keep current media authorization, metadata verification, quarantine/staging, quotas, retention, deletion fencing, and orphan cleanup semantics.
4. Replace R2-specific signing with Neon-compatible AWS SDK v3 presigning; enforce path-style addressing and the actual region.
5. Add integration tests for signed PUT/GET/DELETE, HEAD, ListObjectsV2 pagination, CORS, expiry/replay, object verification, and orphan cleanup against a non-production bucket.
6. Add provider-specific storage and egress monitoring with fail-closed application limits.
7. Complete exact-head CI and rendered USER/ADMIN browser QA.
8. Only after owner approval, configure Render secrets and deploy. No production migration or rollout is authorized by this assessment.

## 5. Explicitly not done

- Neon bucket `lexigraph` has been created and owner-confirmed valid; the owner supplied its S3 endpoint and Singapore region. A storage credential has also been created. Its secret values were not shared. Bucket privacy and exact credential scope still require verification.
- No R2 subscription was activated and no payment method was added.
- No provider secrets were added to Render, GitHub, or Cloudflare.
- No application code, Prisma schema, migration, or production deployment was changed.
- No existing media was moved or deleted.

## 6. Official references

- Neon Object Storage overview: https://neon.com/docs/storage/overview
- Neon S3 compatibility: https://neon.com/docs/storage/s3-compatibility
- Neon plans and pricing: https://neon.com/docs/introduction/plans
- Neon Free plan no-card statement: https://neon.com/faster
- Cloudinary Free plan and billing behavior: https://cloudinary.com/documentation/billing_and_plans
- ImageKit pricing: https://imagekit.io/plans/
- ImageKit Free plan limit behavior: https://imagekit.io/docs/how-pricing-works


## 7. Actual Neon setup checkpoint — 17 December 2026

- Bucket: `lexigraph`; creation and validity confirmed by the owner.
- S3 endpoint: `https://br-jolly-moon-bidbh34v.storage.c-5.ap-southeast-1.aws.neon.tech`.
- Region: `ap-southeast-1` (Singapore).
- Storage credential: created by the owner; no Access Key ID or Secret Access Key is recorded in this document.
- Remaining pre-implementation verification: confirm bucket is private; confirm credential grants only the required storage read/write permissions and is appropriately scoped; confirm Neon project plan and current shared network-transfer usage; design fail-closed egress safeguards.
- This checkpoint records resources already created by the owner. It is not authorization to configure Render/GitHub secrets, modify code, move media, apply migrations, or deploy.
