  id: int("id").autoincrement().primaryKey(),
  cveId: varchar("cveId", { length: 20 }).notNull().unique(),
  description: text("description"),
  cvssScore: decimal("cvssScore", { precision: 3, scale: 1 }),
  cvssVector: varchar("cvssVector", { length: 255 }),
  cvssVersion: varchar("cvssVersion", { length: 10 }), // "2.0" or "3.0" or "3.1"
  severity: varchar("severity", { length: 20 }), // CRITICAL, HIGH, MEDIUM, LOW, NONE
  publishedDate: timestamp("publishedDate"),
  lastModifiedDate: timestamp("lastModifiedDate"),
  affectedProducts: text("affectedProducts"), // JSON array of affected products
  references: text("references"), // JSON array of reference URLs
  nvdFetchedAt: timestamp("nvdFetchedAt").defaultNow(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});