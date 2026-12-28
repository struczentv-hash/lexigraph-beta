import { randomUUID } from "node:crypto";
import { Client } from "pg";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to verify database constraints.");
}

const client = new Client({ connectionString });
const now = new Date();
const id = () => randomUUID();

async function expectSqlState(expectedCode, operation, label) {
  await client.query("SAVEPOINT expected_constraint_failure");
  let actualError;
  try {
    await operation();
  } catch (error) {
    actualError = error;
  }
  await client.query("ROLLBACK TO SAVEPOINT expected_constraint_failure");
  await client.query("RELEASE SAVEPOINT expected_constraint_failure");

  if (!actualError) {
    throw new Error(`Expected ${label} to fail with SQLSTATE ${expectedCode}.`);
  }
  if (actualError.code !== expectedCode) {
    throw new Error(
      `${label} failed with ${actualError.code ?? "unknown"} instead of ${expectedCode}: ${actualError.message}`,
    );
  }
}

async function insertUser(userId, username, role = "USER") {
  const workspaceId = id();
  await client.query(
    `INSERT INTO "User" ("id", "username", "passwordHash", "role", "createdAt", "updatedAt", "defaultWorkspaceId")
     VALUES ($1, $2, 'test-only-hash', $4, $3, $3, $5)`,
    [userId, username, now, role, workspaceId],
  );
  await client.query(
    `INSERT INTO "Workspace" ("id", "userId", "name", "createdAt", "updatedAt")
     VALUES ($1, $2, 'Constraint Test Workspace', $3, $3)`,
    [workspaceId, userId, now],
  );
}

async function insertProfile(profileId, userId, headword) {
  await client.query(
    `INSERT INTO "WordProfile" ("id", "userId", "headword", "lexicalType", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, 'WORD', $4, $4)`,
    [profileId, userId, headword, now],
  );
}

async function insertSense(senseId, profileId) {
  await client.query(
    `INSERT INTO "SenseNode" ("id", "wordProfileId", "partOfSpeech", "vietnameseMeaning", "createdAt", "updatedAt")
     VALUES ($1, $2, 'NOUN', 'test meaning', $3, $3)`,
    [senseId, profileId, now],
  );
}

async function countRows(table, where, value) {
  const result = await client.query(
    `SELECT count(*)::int AS count FROM "${table}" WHERE "${where}" = $1`,
    [value],
  );
  return result.rows[0].count;
}

await client.connect();
await client.query("BEGIN");

try {
  const userId = id();
  const otherUserId = id();
  const profileA = id();
  const profileB = id();
  const profileC = id();
  const senseA = id();
  const senseB = id();
  const senseC = id();

  await insertUser(userId, `constraint-test-${userId}`);
  await insertUser(otherUserId, `ownership-test-${otherUserId}`);
  const adminId = id();
  await insertUser(adminId, `single-admin-test-${adminId}`, "ADMIN");
  await expectSqlState("23505", () =>
    insertUser(id(), `second-admin-test-${id()}`, "ADMIN"),
    "second ADMIN account",
  );
  await expectSqlState("23505", () =>
    client.query('UPDATE "User" SET "role" = \'ADMIN\' WHERE "id" = $1', [userId]),
    "promotion to a second ADMIN",
  );

  await expectSqlState("23514", () =>
    client.query('UPDATE "User" SET "role" = \'USER\' WHERE "id" = $1', [adminId]),
    "demotion of the sole ADMIN",
  );
  await expectSqlState("23514", () =>
    client.query('DELETE FROM "User" WHERE "id" = $1', [adminId]),
    "deletion of the sole ADMIN",
  );
  const preservedAdmin = await client.query(
    'SELECT "role" FROM "User" WHERE "id" = $1',
    [adminId],
  );
  if (preservedAdmin.rows[0]?.role !== "ADMIN") {
    throw new Error("The sole ADMIN was not preserved after rejected demotion/deletion.");
  }

  await insertProfile(profileA, userId, "alpha");
  await insertProfile(profileB, userId, "beta");
  await insertProfile(profileC, userId, "gamma");
  await insertSense(senseA, profileA);
  await insertSense(senseB, profileB);
  await insertSense(senseC, profileC);

  const otherProfile = id();
  const otherSense = id();
  await insertProfile(otherProfile, otherUserId, "other-user-word");
  await insertSense(otherSense, otherProfile);

  const defaultWorkspaceResult = await client.query(
    'SELECT "defaultWorkspaceId" FROM "User" WHERE "id" = $1',
    [userId],
  );
  const defaultWorkspaceId = defaultWorkspaceResult.rows[0]?.defaultWorkspaceId;
  if (!defaultWorkspaceId) throw new Error("User was not provisioned with a Default Workspace.");

  // Workspace camera is an isolated presentation record with its own revision
  // stream and a composite ownership FK. It must never share spatial layout rows.
  await client.query(
    `INSERT INTO "WorkspaceGraphCamera" ("workspaceId", "userId", "x", "y", "scale", "revision", "createdAt", "updatedAt")
     VALUES ($1, $2, 125, -45, 1.5, 1, $3, $3)`,
    [defaultWorkspaceId, userId, now],
  );
  await expectSqlState("23505", () =>
    client.query(
      `INSERT INTO "WorkspaceGraphCamera" ("workspaceId", "userId", "x", "y", "scale", "revision", "createdAt", "updatedAt")
       VALUES ($1, $2, 0, 0, 1, 1, $3, $3)`,
      [defaultWorkspaceId, userId, now],
    ), "second camera record for one Workspace");
  const otherDefaultWorkspaceResult = await client.query(
    'SELECT "defaultWorkspaceId" FROM "User" WHERE "id" = $1',
    [otherUserId],
  );
  await expectSqlState("23503", () =>
    client.query(
      `INSERT INTO "WorkspaceGraphCamera" ("workspaceId", "userId", "x", "y", "scale", "revision", "createdAt", "updatedAt")
       VALUES ($1, $2, 0, 0, 1, 1, $3, $3)`,
      [otherDefaultWorkspaceResult.rows[0]?.defaultWorkspaceId, userId, now],
    ), "camera ownership mismatch");
  await expectSqlState("23514", () =>
    client.query('UPDATE "WorkspaceGraphCamera" SET "scale" = 3.1 WHERE "workspaceId" = $1', [defaultWorkspaceId]),
    "camera scale outside 0.45–3");
  await expectSqlState("23514", () =>
    client.query('UPDATE "WorkspaceGraphCamera" SET "x" = $2 WHERE "workspaceId" = $1', [defaultWorkspaceId, Infinity]),
    "non-finite camera coordinate");
  const staleCameraWrite = await client.query(
    `UPDATE "WorkspaceGraphCamera" SET "x" = 200, "revision" = "revision" + 1
     WHERE "workspaceId" = $1 AND "revision" = 0 RETURNING "revision"`,
    [defaultWorkspaceId],
  );
  if (staleCameraWrite.rowCount !== 0) throw new Error("A stale camera revision was allowed to write.");
  const acceptedCameraWrite = await client.query(
    `UPDATE "WorkspaceGraphCamera" SET "x" = 200, "revision" = "revision" + 1
     WHERE "workspaceId" = $1 AND "revision" = 1 RETURNING "revision"`,
    [defaultWorkspaceId],
  );
  if (acceptedCameraWrite.rows[0]?.revision !== 2) throw new Error("Camera compare-and-swap did not increment the revision.");

  // Exercise Graph Canvas scope keys against PostgreSQL itself; Prisma mocks cannot
  // detect a narrower BackgroundPreference CHECK constraint.
  const graphBackgroundAssetId = id();
  await client.query(
    `INSERT INTO "MediaAsset" ("id", "ownerUserId", "category", "source", "status", "visibility", "objectKey", "contentType", "byteSize", "width", "height", "sha256", "verifiedAt", "createdAt", "updatedAt")
     VALUES ($1, $2, 'BACKGROUND', 'USER_UPLOAD', 'ACTIVE', 'AUTHENTICATED', $3, 'image/png', 1024, 1, 1, repeat('a', 64), $4, $4, $4)`,
    [graphBackgroundAssetId, userId, `users/${userId}/backgrounds/${graphBackgroundAssetId}`, now],
  );
  const insertGraphBackgroundPreference = (scopeKey) => client.query(
    `INSERT INTO "BackgroundPreference" ("id", "userId", "scope", "scopeKey", "mediaAssetId", "createdAt", "updatedAt")
     VALUES ($1, $2, 'WORKSPACE', $3, $4, $5, $5)`,
    [id(), userId, scopeKey, graphBackgroundAssetId, now],
  );
  await insertGraphBackgroundPreference("GRAPH_CANVAS");
  await insertGraphBackgroundPreference(`GRAPH_CANVAS:${defaultWorkspaceId}`);
  await expectSqlState("23514", () =>
    insertGraphBackgroundPreference("GRAPH_CANVAS:not-a-uuid"),
    "malformed Graph Canvas Workspace background key",
  );
  await client.query('DELETE FROM "BackgroundPreference" WHERE "mediaAssetId" = $1', [graphBackgroundAssetId]);
  await client.query('DELETE FROM "MediaAsset" WHERE "id" = $1', [graphBackgroundAssetId]);
  await expectSqlState("23514", () =>
    client.query('UPDATE "User" SET "defaultWorkspaceId" = $1 WHERE "id" = $2', [id(), userId]),
    "Default Workspace reassignment");
  await expectSqlState("23503", async () => {
    await client.query('DELETE FROM "Workspace" WHERE "id" = $1', [defaultWorkspaceId]);
    await client.query('SET CONSTRAINTS "User_defaultWorkspaceId_id_fkey" IMMEDIATE');
  }, "deletion of the Default Workspace");

  const membershipResult = await client.query(
    'SELECT "id", "inclusionMode" FROM "WorkspaceWordProfile" WHERE "workspaceId" = $1 AND "wordProfileId" = $2',
    [defaultWorkspaceId, profileA],
  );
  const membershipId = membershipResult.rows[0]?.id;
  if (!membershipId || membershipResult.rows[0]?.inclusionMode !== "ALL") {
    throw new Error("A new canonical WordProfile was not automatically added to Default Workspace in ALL mode.");
  }
  await expectSqlState("23505", () =>
    client.query(
      `INSERT INTO "WorkspaceWordProfile" ("id", "workspaceId", "userId", "wordProfileId", "inclusionMode", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, 'ALL', $5, $5)`,
      [id(), defaultWorkspaceId, userId, profileA, now],
    ), "duplicate Workspace membership");
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "WorkspaceSenseNode" ("id", "workspaceId", "userId", "wordProfileId", "senseNodeId")
       VALUES ($1, $2, $3, $4, $5)`,
      [id(), defaultWorkspaceId, userId, profileA, senseA],
    ), "explicit selection under ALL mode");
  await client.query('UPDATE "WorkspaceWordProfile" SET "inclusionMode" = \'CUSTOM\' WHERE "id" = $1', [membershipId]);
  await client.query(
    `INSERT INTO "WorkspaceSenseNode" ("id", "workspaceId", "userId", "wordProfileId", "senseNodeId")
     VALUES ($1, $2, $3, $4, $5)`,
    [id(), defaultWorkspaceId, userId, profileA, senseA],
  );
  await expectSqlState("23503", () =>
    client.query(
      `INSERT INTO "WorkspaceSenseNode" ("id", "workspaceId", "userId", "wordProfileId", "senseNodeId")
       VALUES ($1, $2, $3, $4, $5)`,
      [id(), defaultWorkspaceId, userId, profileA, senseB],
    ), "SenseNode selected under the wrong WordProfile");
  await expectSqlState("23503", () =>
    client.query(
      `INSERT INTO "WorkspaceWordProfile" ("id", "workspaceId", "userId", "wordProfileId", "inclusionMode", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, 'ALL', $5, $5)`,
      [id(), defaultWorkspaceId, userId, otherProfile, now],
    ), "cross-user Workspace membership");
  await expectSqlState("23514", () =>
    client.query('UPDATE "WorkspaceWordProfile" SET "inclusionMode" = \'ALL\' WHERE "id" = $1', [membershipId]),
    "CUSTOM to ALL while explicit selections remain");
  await client.query('DELETE FROM "WorkspaceSenseNode" WHERE "workspaceId" = $1 AND "wordProfileId" = $2', [defaultWorkspaceId, profileA]);
  await client.query('UPDATE "WorkspaceWordProfile" SET "inclusionMode" = \'ALL\' WHERE "id" = $1', [membershipId]);
  if (await countRows("WordProfile", "id", profileA) !== 1) {
    throw new Error("Workspace membership operations changed canonical WordProfile data.");
  }

  const additionalWorkspaceId = id();
  await client.query(
    `INSERT INTO "Workspace" ("id", "userId", "name", "createdAt", "updatedAt")
     VALUES ($1, $2, 'Temporary Workspace', $3, $3)`,
    [additionalWorkspaceId, userId, now],
  );
  await client.query(
    `INSERT INTO "WorkspaceWordProfile" ("id", "workspaceId", "userId", "wordProfileId", "inclusionMode", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, $4, 'ALL', $5, $5)`,
    [id(), additionalWorkspaceId, userId, profileA, now],
  );
  await client.query(
    `INSERT INTO "WorkspaceGraphCamera" ("workspaceId", "userId", "x", "y", "scale", "revision", "createdAt", "updatedAt")
     VALUES ($1, $2, 15, 25, 1.2, 1, $3, $3)`,
    [additionalWorkspaceId, userId, now],
  );
  await client.query('DELETE FROM "Workspace" WHERE "id" = $1', [additionalWorkspaceId]);
  if (await countRows("WorkspaceGraphCamera", "workspaceId", additionalWorkspaceId) !== 0) {
    throw new Error("Deleting a Workspace did not cascade to its camera record.");
  }
  if (await countRows("WordProfile", "id", profileA) !== 1) {
    throw new Error("Deleting a non-default Workspace deleted canonical vocabulary.");
  }

  const deletionUserId = id();
  await insertUser(deletionUserId, `workspace-delete-${deletionUserId}`);
  const deletionWorkspace = await client.query(
    'SELECT "defaultWorkspaceId" FROM "User" WHERE "id" = $1',
    [deletionUserId],
  );
  await client.query('DELETE FROM "User" WHERE "id" = $1', [deletionUserId]);
  if (await countRows("Workspace", "id", deletionWorkspace.rows[0].defaultWorkspaceId) !== 0) {
    throw new Error("Deleting an account did not cascade through its Default Workspace.");
  }

  await expectSqlState("23514", () =>
    client.query('UPDATE "WordProfile" SET "userId" = $1 WHERE "id" = $2', [otherUserId, profileA]),
    "WordProfile owner change");
  await expectSqlState("23514", () =>
    client.query('UPDATE "SenseNode" SET "wordProfileId" = $1 WHERE "id" = $2', [otherProfile, senseA]),
    "cross-user SenseNode move");

  await expectSqlState("23503", () =>
    insertSense(id(), id()), "SenseNode with a missing WordProfile");

  await expectSqlState("23505", () => insertProfile(id(), userId, "alpha"), "duplicate WordProfile");

  const wordformBondId = id();
  await client.query(
    `INSERT INTO "WordformBond" ("id", "wordProfileAId", "wordProfileBId", "level", "evidence", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, 3, 'verified derivational evidence', $4, $4)`,
    [wordformBondId, profileA, profileB, now],
  );
  await expectSqlState("23505", () =>
    client.query(
      `INSERT INTO "WordformBond" ("id", "wordProfileAId", "wordProfileBId", "level", "evidence", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 3, 'reversed duplicate', $4, $4)`,
      [id(), profileB, profileA, now],
    ), "reversed WordformBond pair");
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "WordformBond" ("id", "wordProfileAId", "wordProfileBId", "level", "evidence", "createdAt", "updatedAt")
       VALUES ($1, $2, $2, 3, 'self link', $3, $3)`,
      [id(), profileA, now],
    ), "WordformBond self-link");
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "WordformBond" ("id", "wordProfileAId", "wordProfileBId", "level", "evidence", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 0, 'invalid level', $4, $4)`,
      [id(), profileA, profileC, now],
    ), "WordformBond level zero");
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "WordformBond" ("id", "wordProfileAId", "wordProfileBId", "level", "evidence", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 3, '   ', $4, $4)`,
      [id(), profileA, profileC, now],
    ), "empty WordformBond evidence");

  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "WordformBond" ("id", "wordProfileAId", "wordProfileBId", "level", "evidence", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 3, 'cross-user link', $4, $4)`,
      [id(), profileA, otherProfile, now],
    ), "cross-user WordformBond");

  const meaningBondId = id();
  await client.query(
    `INSERT INTO "MeaningBond" ("id", "senseNodeAId", "senseNodeBId", "type", "strength", "antonymMode", "directionalAttributes", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, 'SIMILARITY', 65, NULL, $4::jsonb, $5, $5)`,
    [
      meaningBondId,
      senseA,
      senseB,
      JSON.stringify([{ dimension: "INTENSITY", relation: "A_LESS_THAN_B" }]),
      now,
    ],
  );
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "MeaningBond" ("id", "senseNodeAId", "senseNodeBId", "type", "strength", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'SIMILARITY', 50, $4, $4)`,
      [id(), senseA, otherSense, now],
    ), "cross-user MeaningBond");

  await expectSqlState("23505", () =>
    client.query(
      `INSERT INTO "MeaningBond" ("id", "senseNodeAId", "senseNodeBId", "type", "strength", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'SIMILARITY', 65, $4, $4)`,
      [id(), senseB, senseA, now],
    ), "reversed MeaningBond pair");
  // AI activation relies on ON CONFLICT DO NOTHING covering the unordered-pair index.
  const skipped = await client.query(
    `INSERT INTO "MeaningBond" ("id", "senseNodeAId", "senseNodeBId", "type", "strength", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, 'SIMILARITY', 10, NOW(), NOW()) ON CONFLICT DO NOTHING RETURNING "id"`,
    [id(), senseB, senseA],
  );
  if (skipped.rowCount !== 0) throw new Error("Duplicate MeaningBond pair was not skipped.");
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "MeaningBond" ("id", "senseNodeAId", "senseNodeBId", "type", "strength", "createdAt", "updatedAt")
       VALUES ($1, $2, $2, 'SIMILARITY', 50, $3, $3)`,
      [id(), senseA, now],
    ), "MeaningBond self-link");
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "MeaningBond" ("id", "senseNodeAId", "senseNodeBId", "type", "strength", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'SIMILARITY', 101, $4, $4)`,
      [id(), senseA, senseC, now],
    ), "Similarity strength outside 0–100");
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "MeaningBond" ("id", "senseNodeAId", "senseNodeBId", "type", "strength", "antonymMode", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'ANTONYM', 1, 'GRADABLE', $4, $4)`,
      [id(), senseA, senseC, now],
    ), "Antonym strength not fixed at zero");
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "MeaningBond" ("id", "senseNodeAId", "senseNodeBId", "type", "strength", "directionalAttributes", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'SIMILARITY', 20, $4::jsonb, $5, $5)`,
      [id(), senseA, senseC, JSON.stringify([{ dimension: "GENERALITY", relation: "A_LESS_THAN_B" }]), now],
    ), "unsupported directional dimension");
  await client.query(
    `INSERT INTO "MeaningBond" ("id", "senseNodeAId", "senseNodeBId", "type", "strength", "directionalAttributes", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, 'SIMILARITY', 20, $4::jsonb, $5, $5)`,
    [
      id(),
      senseB,
      senseC,
      JSON.stringify([
        { dimension: "FORMALITY", relation: "A_EQUAL_TO_B" },
        { dimension: "SPECIFICITY", relation: "A_LESS_THAN_B" },
      ]),
      now,
    ],
  );
  for (const dimension of ["CONNOTATION", "CONTEXTUAL_SCOPE"]) {
    await expectSqlState("23514", () =>
      client.query(
        `INSERT INTO "MeaningBond" ("id", "senseNodeAId", "senseNodeBId", "type", "strength", "directionalAttributes", "createdAt", "updatedAt")
         VALUES ($1, $2, $3, 'SIMILARITY', 20, $4::jsonb, $5, $5)`,
        [id(), senseA, senseC, JSON.stringify([{ dimension, relation: "A_LESS_THAN_B" }]), now],
      ), `unapproved ${dimension} directional dimension`);
  }
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "MeaningBond" ("id", "senseNodeAId", "senseNodeBId", "type", "strength", "directionalAttributes", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'SIMILARITY', 20, $4::jsonb, $5, $5)`,
      [
        id(),
        senseA,
        senseC,
        JSON.stringify([
          { dimension: "SPECIFICITY", relation: "A_LESS_THAN_B" },
          { dimension: "SPECIFICITY", relation: "A_GREATER_THAN_B" },
        ]),
        now,
      ],
    ), "contradictory duplicate directional dimension");

  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "CalibrationExample" ("id", "leftItem", "rightItem", "score", "createdAt", "updatedAt")
       VALUES ($1, 'a', 'b', 101, $2, $2)`,
      [id(), now],
    ), "CalibrationExample score outside 0–100");
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "AIJob" ("id", "userId", "jobType", "payload", "attemptCount", "idempotencyKey", "createdAt", "updatedAt")
       VALUES ($1, $2, 'TEST', '{}'::jsonb, -1, $3, $4, $4)`,
      [id(), userId, id(), now],
    ), "negative AIJob attempt count");

  const clusterId = id();
  await client.query(
    `INSERT INTO "Cluster" ("id", "userId", "name", "createdAt", "updatedAt")
     VALUES ($1, $2, 'constraint test', $3, $3)`,
    [clusterId, userId, now],
  );
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "Cluster" ("id", "userId", "name", "parentClusterId", "createdAt", "updatedAt")
       VALUES ($1, $2, 'self parent', $1, $3, $3)`,
      [id(), userId, now],
    ), "Cluster self-parent");

  const otherClusterId = id();
  await client.query(
    `INSERT INTO "Cluster" ("id", "userId", "name", "createdAt", "updatedAt")
     VALUES ($1, $2, 'other user cluster', $3, $3)`,
    [otherClusterId, otherUserId, now],
  );
  await expectSqlState("23503", () =>
    client.query(
      `UPDATE "Cluster" SET "parentClusterId" = $1 WHERE "id" = $2`,
      [otherClusterId, clusterId],
    ), "cross-user Cluster parent");
  await expectSqlState("23514", () =>
    client.query('UPDATE "Cluster" SET "userId" = $1 WHERE "id" = $2', [otherUserId, clusterId]),
    "Cluster owner change");
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "ClusterMembership" ("id", "clusterId", "senseNodeId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $4)`,
      [id(), clusterId, otherSense, now],
    ), "cross-user ClusterMembership");

  const cycleA = id();
  const cycleB = id();
  const cycleC = id();
  for (const [cluster, name] of [[cycleA, "cycle A"], [cycleB, "cycle B"], [cycleC, "cycle C"]]) {
    await client.query(
      `INSERT INTO "Cluster" ("id", "userId", "name", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $4)`,
      [cluster, userId, name, now],
    );
  }
  await client.query('UPDATE "Cluster" SET "parentClusterId" = $1 WHERE "id" = $2', [cycleA, cycleB]);
  await client.query('UPDATE "Cluster" SET "parentClusterId" = $1 WHERE "id" = $2', [cycleB, cycleC]);
  await expectSqlState("23514", () =>
    client.query('UPDATE "Cluster" SET "parentClusterId" = $1 WHERE "id" = $2', [cycleC, cycleA]),
    "multi-level Cluster cycle");

  await client.query(
    `INSERT INTO "SenseExample" ("id", "senseNodeId", "sentence", "createdAt")
     VALUES ($1, $2, 'Example sentence.', $3)`,
    [id(), senseA, now],
  );
  await client.query(
    `INSERT INTO "ClusterMembership" ("id", "clusterId", "senseNodeId", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, $4, $4)`,
    [id(), clusterId, senseA, now],
  );
  await client.query(
    `INSERT INTO "ChangeHistory" ("id", "userId", "entityType", "entityId", "action", "createdAt")
     VALUES ($1, $2, 'WORD_PROFILE', $3, 'DELETED', $4)`,
    [id(), userId, profileA, now],
  );

  const proposalId = id();
  await client.query(
    `INSERT INTO "AIProposal" ("id", "userId", "type", "payload", "createdAt", "updatedAt")
     VALUES ($1, $2, 'TEST', '{}'::jsonb, $3, $3)`,
    [proposalId, userId, now],
  );
  const otherProposalId = id();
  await client.query(
    `INSERT INTO "AIProposal" ("id", "userId", "type", "payload", "createdAt", "updatedAt")
     VALUES ($1, $2, 'TEST', '{}'::jsonb, $3, $3)`,
    [otherProposalId, otherUserId, now],
  );
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "ChangeHistory" ("id", "userId", "entityType", "entityId", "action", "aiProposalId", "createdAt")
       VALUES ($1, $2, 'WORD_PROFILE', $3, 'ACTIVATED', $4, $5)`,
      [id(), userId, profileB, otherProposalId, now],
    ), "cross-user ChangeHistory proposal reference");

  const proposalHistoryId = id();
  await client.query(
    `INSERT INTO "ChangeHistory" ("id", "userId", "entityType", "entityId", "action", "aiProposalId", "createdAt")
     VALUES ($1, $2, 'WORD_PROFILE', $3, 'ACTIVATED', $4, $5)`,
    [proposalHistoryId, userId, profileB, proposalId, now],
  );

  const recursiveRoot = id();
  const recursiveChild = id();
  const recursiveGrandchild = id();
  for (const [cluster, name, parent] of [
    [recursiveRoot, "recursive root", null],
    [recursiveChild, "recursive child", recursiveRoot],
    [recursiveGrandchild, "recursive grandchild", recursiveChild],
  ]) {
    await client.query(
      `INSERT INTO "Cluster" ("id", "userId", "name", "parentClusterId", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $5)`,
      [cluster, userId, name, parent, now],
    );
  }
  await client.query(
    `INSERT INTO "ClusterMembership" ("id", "clusterId", "senseNodeId", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, $4, $4)`,
    [id(), recursiveGrandchild, senseB, now],
  );
  await client.query(
    `INSERT INTO "ChangeHistory" ("id", "userId", "entityType", "entityId", "action", "createdAt")
     VALUES ($1, $2, 'CLUSTER', $3, 'DELETED', $4)`,
    [id(), userId, recursiveGrandchild, now],
  );
  await client.query('DELETE FROM "Cluster" WHERE "id" = $1', [recursiveRoot]);
  for (const deletedClusterId of [recursiveRoot, recursiveChild, recursiveGrandchild]) {
    if (await countRows("Cluster", "id", deletedClusterId) !== 0) {
      throw new Error("Recursive Cluster deletion did not remove every descendant.");
    }
  }
  if (await countRows("ClusterMembership", "clusterId", recursiveGrandchild) !== 0) {
    throw new Error("Recursive Cluster deletion did not cascade to descendant memberships.");
  }
  if (await countRows("ChangeHistory", "entityId", recursiveGrandchild) !== 1) {
    throw new Error("ChangeHistory did not survive recursive Cluster deletion.");
  }

  await client.query('DELETE FROM "WordProfile" WHERE "id" = $1', [profileA]);
  if (await countRows("SenseNode", "id", senseA) !== 0) throw new Error("SenseNode was not cascaded with WordProfile.");
  if (await countRows("WordformBond", "id", wordformBondId) !== 0) throw new Error("WordformBond was not cascaded.");
  if (await countRows("MeaningBond", "id", meaningBondId) !== 0) throw new Error("MeaningBond was not cascaded.");
  if (await countRows("SenseExample", "senseNodeId", senseA) !== 0) throw new Error("SenseExample was not cascaded.");
  if (await countRows("ClusterMembership", "senseNodeId", senseA) !== 0) throw new Error("ClusterMembership was not cascaded.");
  if (await countRows("ChangeHistory", "entityId", profileA) !== 1) throw new Error("ChangeHistory did not survive entity deletion.");

  await client.query('DELETE FROM "AIProposal" WHERE "id" = $1', [proposalId]);
  const proposalHistory = await client.query(
    'SELECT "aiProposalId" FROM "ChangeHistory" WHERE "id" = $1',
    [proposalHistoryId],
  );
  if (proposalHistory.rows[0]?.aiProposalId !== null) {
    throw new Error("ChangeHistory.aiProposalId was not set to NULL after proposal deletion.");
  }

  const calibrationId = id();
  await client.query(
    `INSERT INTO "CalibrationExample" ("id", "leftItem", "rightItem", "score", "createdAt", "updatedAt")
     VALUES ($1, 'shared calibration left', 'shared calibration right', 50, $2, $2)`,
    [calibrationId, now],
  );
  await client.query(
    `UPDATE "User" SET "deletionRequestedAt" = $1, "deletionScheduledAt" = $2 WHERE "id" = $3`,
    [now, new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), userId],
  );
  await expectSqlState("23514", () =>
    client.query(
      `UPDATE "User" SET "deletionRequestedAt" = $1, "deletionScheduledAt" = $2 WHERE "id" = $3`,
      [new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000), new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000), userId],
    ), "deletionScheduledAt before deletionRequestedAt");

  await client.query(
    `INSERT INTO "AccountDeletionJob" ("id", "userId", "createdAt", "updatedAt") VALUES ($1, $2, $3, $3)`,
    [id(), userId, now],
  );
  const recoveryId = id();
  await client.query(
    `INSERT INTO "AccountRecoveryRequest" ("id", "userId", "createdByAdminId", "reason", "expiresAt", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, 'verified recovery audit', $4, $5, $5)`,
    [recoveryId, userId, adminId, new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), now],
  );
  await expectSqlState("23505", () =>
    client.query(
      `INSERT INTO "AccountRecoveryRequest" ("id", "userId", "createdByAdminId", "reason", "expiresAt", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'duplicate pending recovery audit', $4, $5, $5)`,
      [id(), userId, adminId, new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), now],
    ), "second PENDING recovery request for the same USER");
  await expectSqlState("23514", () =>
    client.query(
      `INSERT INTO "AccountRecoveryRequest" ("id", "userId", "createdByAdminId", "reason", "status", "expiresAt", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'missing decision timestamp', 'REJECTED', $4, $5, $5)`,
      [id(), userId, adminId, new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), now],
    ), "decided recovery request without decidedAt");

  await expectSqlState("23514", () =>
    client.query(
      `UPDATE "User" SET "deletionRequestedAt" = $1, "deletionScheduledAt" = $2 WHERE "id" = $3`,
      [now, new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000), adminId],
    ), "ADMIN account deletion schedule");

  await client.query('DELETE FROM "User" WHERE "id" = $1', [userId]);
  if (await countRows("WorkspaceGraphCamera", "workspaceId", defaultWorkspaceId) !== 0) {
    throw new Error("Deleting a User did not cascade through the Workspace camera record.");
  }
  if (await countRows("ChangeHistory", "userId", userId) !== 0) {
    throw new Error("User deletion did not cascade to owned ChangeHistory.");
  }
  if (await countRows("AccountDeletionJob", "userId", userId) !== 0) {
    throw new Error("Account deletion job did not cascade with the deleted USER.");
  }
  const recoveryAudit = await client.query('SELECT "status" FROM "AccountRecoveryRequest" WHERE "id" = $1', [recoveryId]);
  if (recoveryAudit.rows[0]?.status !== "PENDING") {
    throw new Error("Recovery audit record did not survive account purge.");
  }
  const preservedCalibration = await client.query('SELECT "id" FROM "CalibrationExample" WHERE "id" = $1', [calibrationId]);
  if (preservedCalibration.rowCount !== 1) {
    throw new Error("Global CalibrationExample was deleted with a USER account.");
  }
  const reusedUserId = id();
  await insertUser(reusedUserId, `constraint-test-${userId}`);
  await client.query('DELETE FROM "User" WHERE "id" = $1', [reusedUserId]);

  const importUserId = id();
  await insertUser(importUserId, `import-test-${importUserId}`);
  const importWorkspaceResult = await client.query('SELECT "defaultWorkspaceId" FROM "User" WHERE "id" = $1', [importUserId]);
  const importWorkspaceId = importWorkspaceResult.rows[0].defaultWorkspaceId;
  const importBatchId = id();
  await client.query(
    `INSERT INTO "ImportBatch" ("id", "userId", "workspaceId", "fingerprint", "idempotencyKey", "totalRows", "readyRows", "invalidRows", "createdAt", "updatedAt")
     VALUES ($1, $2, $3, 'test-fingerprint', 'test-import-key', 1, 1, 0, $4, $4)`,
    [importBatchId, importUserId, importWorkspaceId, now],
  );
  const importRowId = id();
  await client.query(
    `INSERT INTO "ImportBatchRow" ("id", "batchId", "rowNumber", "normalizedInput", "status", "createdAt", "updatedAt")
     VALUES ($1, $2, 2, $3::jsonb, 'READY', $4, $4)`,
    [importRowId, importBatchId, JSON.stringify({ headword: "imported", partOfSpeech: "NOUN", vietnameseMeaning: "được nhập" }), now],
  );
  await expectSqlState("23505", () =>
    client.query(
      `INSERT INTO "ImportBatch" ("id", "userId", "workspaceId", "fingerprint", "idempotencyKey", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'another-fingerprint', 'test-import-key', $4, $4)`,
      [id(), importUserId, importWorkspaceId, now],
    ), "duplicate import idempotency key");
  const otherDefaultWorkspace = await client.query('SELECT "defaultWorkspaceId" FROM "User" WHERE "id" = $1', [otherUserId]);
  await expectSqlState("23503", () =>
    client.query(
      `INSERT INTO "ImportBatch" ("id", "userId", "workspaceId", "fingerprint", "idempotencyKey", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, 'foreign-workspace', 'foreign-key-test', $4, $4)`,
      [id(), importUserId, otherDefaultWorkspace.rows[0].defaultWorkspaceId, now],
    ), "cross-user import Workspace");
  if (await countRows("ImportBatchRow", "id", importRowId) !== 1) {
    throw new Error("Import preview provenance row was not persisted.");
  }


  console.log("Database constraints, single-ADMIN enforcement, same-user ownership, acyclic Cluster hierarchy, recursive cascades, ChangeHistory retention, and TSV import provenance verified.");
} finally {


  await client.query("ROLLBACK");
  await client.end();
}
