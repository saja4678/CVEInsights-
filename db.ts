import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, vulnerabilities, analyses, organizationSettings, chatMessages, InsertVulnerability, InsertAnalysis, InsertOrganizationSettings, InsertChatMessage } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// CVE and Vulnerability Functions
export async function getOrCreateVulnerability(cveData: InsertVulnerability) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await db
    .select()
    .from(vulnerabilities)
    .where(eq(vulnerabilities.cveId, cveData.cveId))
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  await db.insert(vulnerabilities).values(cveData);
  const inserted = await db
    .select()
    .from(vulnerabilities)
    .where(eq(vulnerabilities.cveId, cveData.cveId))
    .limit(1);

  return inserted[0];
}

export async function getVulnerabilityByCveId(cveId: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(vulnerabilities)
    .where(eq(vulnerabilities.cveId, cveId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Analysis Functions
export async function createAnalysis(analysisData: InsertAnalysis) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(analyses).values(analysisData);
  const inserted = await db
    .select()
    .from(analyses)
    .where(eq(analyses.cveId, analysisData.cveId))
    .limit(1);

  return inserted[0];
}

export async function getUserAnalyses(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(analyses)
    .where(eq(analyses.userId, userId))
    .orderBy(desc(analyses.createdAt))
    .limit(limit);
}

export async function getAnalysisById(analysisId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(analyses)
    .where(eq(analyses.id, analysisId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function updateAnalysis(analysisId: number, updates: Partial<InsertAnalysis>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(analyses).set(updates).where(eq(analyses.id, analysisId));
  return getAnalysisById(analysisId);
}

// Organization Settings Functions
export async function getOrganizationSettings(userId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(organizationSettings)
    .where(eq(organizationSettings.userId, userId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function createOrganizationSettings(settingsData: InsertOrganizationSettings) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(organizationSettings).values(settingsData);
  return getOrganizationSettings(settingsData.userId);
}

export async function updateOrganizationSettings(userId: number, updates: Partial<InsertOrganizationSettings>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(organizationSettings)
    .set(updates)
    .where(eq(organizationSettings.userId, userId));

  return getOrganizationSettings(userId);
}

// Chat Functions
export async function saveChatMessage(messageData: InsertChatMessage) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.insert(chatMessages).values(messageData);
}

export async function getUserChatHistory(userId: number, limit: number = 50) {
  const db = await getDb();
  if (!db) return [];

  return db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.userId, userId))
    .orderBy(desc(chatMessages.createdAt))
    .limit(limit);
}
