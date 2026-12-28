import getMongoClientPromise, { vectorSearch } from "@/lib/mongodb";

export const PROTECTED_FIELDS = new Set([
  "_id",
  "productId",
  "annualDollarUsage",
  "averageUnitCost",
  "totalAnnualUsage",
  "leadTime",
]);

const BASELINE_CRITERIA_FIELDS = [
  "annualDollarUsage",
  "averageUnitCost",
  "totalAnnualUsage",
  "leadTime",
];

class DataLayerValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "DataLayerValidationError";
    this.statusCode = 400;
  }
}

function loadDataLayerEnv() {
  const databaseName = process.env.DATABASE_NAME?.trim();
  if (!databaseName) {
    throw new Error('Invalid/Missing environment variable: "DATABASE_NAME"');
  }

  return {
    databaseName,
    coreDatabaseName: process.env.CORE_DATABASE_NAME?.trim() || null,
    coreProductsCollection:
      process.env.CORE_PRODUCTS_COLLECTION?.trim() || "product",
    criteriaScoresCollection:
      process.env.CRITERIA_SCORES_COLLECTION?.trim() || "criteria_scores",
    fallbackDatasetCollection:
      process.env.FALLBACK_DATASET_COLLECTION?.trim() || "dataset",
  };
}

const FORBIDDEN_FIELD_NAMES = new Set([
  "__proto__",
  "constructor",
  "prototype",
]);

function validateCriteriaField(field) {
  if (typeof field !== "string" || !field.trim()) {
    throw new DataLayerValidationError("Criteria field name is required.");
  }

  const normalized = field.trim();
  if (
    normalized.startsWith("$") ||
    normalized.includes(".") ||
    normalized.includes("\0") ||
    FORBIDDEN_FIELD_NAMES.has(normalized)
  ) {
    throw new DataLayerValidationError(
      `Invalid criteria field name: "${normalized}".`
    );
  }

  if (PROTECTED_FIELDS.has(normalized)) {
    throw new DataLayerValidationError(
      `Field "${normalized}" is protected and cannot be modified.`
    );
  }

  return normalized;
}

function collectCoreFieldNames(coreProducts) {
  const fieldNames = new Set();
  for (const product of coreProducts || []) {
    for (const key of Object.keys(product)) {
      fieldNames.add(key);
    }
  }
  return fieldNames;
}

export function validateCriteriaFieldForWrite(field, coreFieldNames = null) {
  const normalized = validateCriteriaField(field);
  if (coreFieldNames instanceof Set && coreFieldNames.has(normalized)) {
    throw new DataLayerValidationError(
      `Field "${normalized}" belongs to the read-only core product catalog and cannot be used as a criteria name.`
    );
  }
  return normalized;
}

async function loadCoreProducts(client, env) {
  if (!env.coreDatabaseName) {
    return { source: "fallback", products: null };
  }

  try {
    const coreProducts = await client
      .db(env.coreDatabaseName)
      .collection(env.coreProductsCollection)
      .find({})
      .toArray();

    if (coreProducts.length > 0) {
      return { source: "core", products: coreProducts };
    }

    console.warn(
      `Core collection ${env.coreDatabaseName}.${env.coreProductsCollection} returned 0 products; falling back to ${env.databaseName}.${env.fallbackDatasetCollection}.`
    );
    return { source: "fallback", products: null };
  } catch (error) {
    console.warn(
      `Failed to read core products from ${env.coreDatabaseName}.${env.coreProductsCollection}; falling back to ${env.databaseName}.${env.fallbackDatasetCollection}:`,
      error.message
    );
    return { source: "fallback", products: null };
  }
}

function buildScoresByProductId(scoreDocs) {
  const scoresByProductId = new Map();
  for (const doc of scoreDocs) {
    if (!doc.productId) continue;
    const { _id, productId, ...criteriaAttrs } = doc;
    void _id;
    scoresByProductId.set(productId, criteriaAttrs);
  }
  return scoresByProductId;
}

export async function getProducts() {
  const env = loadDataLayerEnv();
  const client = await getMongoClientPromise();
  const demoDb = client.db(env.databaseName);
  const { source, products: coreProducts } = await loadCoreProducts(
    client,
    env
  );

  if (source === "fallback") {
    return demoDb.collection(env.fallbackDatasetCollection).find({}).toArray();
  }

  const scoreDocs = await demoDb
    .collection(env.criteriaScoresCollection)
    .find({})
    .toArray();
  const scoresByProductId = buildScoresByProductId(scoreDocs);

  return coreProducts.map((product) => {
    const extraScores = scoresByProductId.get(product.productId);
    if (!extraScores) return product;

    // Never let demo-managed criteria attributes overwrite read-only core fields
    const safeScores = {};
    for (const [key, value] of Object.entries(extraScores)) {
      if (!Object.prototype.hasOwnProperty.call(product, key)) {
        safeScores[key] = value;
      }
    }

    return { ...product, ...safeScores };
  });
}

export async function getProductIds() {
  const env = loadDataLayerEnv();
  const client = await getMongoClientPromise();
  const demoDb = client.db(env.databaseName);
  const { source, products: coreProducts } = await loadCoreProducts(
    client,
    env
  );

  if (source === "core") {
    const scoreDocs = await demoDb
      .collection(env.criteriaScoresCollection)
      .find({})
      .toArray();
    const scoresByProductId = buildScoresByProductId(scoreDocs);

    const validProducts = coreProducts.filter((p) => Boolean(p.productId));
    const productProfiles = validProducts.map((product) => {
      const { _id, ...coreFields } = product;
      void _id;
      const extraScores = scoresByProductId.get(product.productId) || {};
      const baselineMetrics = Object.fromEntries(
        BASELINE_CRITERIA_FIELDS.filter(
          (k) => !(k in coreFields) && typeof extraScores[k] === "number"
        ).map((k) => [k, extraScores[k]])
      );
      return { ...coreFields, ...baselineMetrics };
    });

    return {
      source: "core",
      products: productProfiles,
      productIds: validProducts.map((p) => p.productId),
      coreFieldNames: collectCoreFieldNames(coreProducts),
    };
  }

  const docs = await demoDb
    .collection(env.fallbackDatasetCollection)
    .find({})
    .toArray();

  const validDocs = docs.filter((d) => Boolean(d.productId));
  const productProfiles = validDocs.map((doc) => {
    const profile = {};
    for (const [key, value] of Object.entries(doc)) {
      if (key === "_id") continue;
      if (
        BASELINE_CRITERIA_FIELDS.includes(key) ||
        typeof value !== "number"
      ) {
        profile[key] = value;
      }
    }
    return profile;
  });

  return {
    source: "fallback",
    products: productProfiles,
    productIds: validDocs.map((d) => d.productId),
    coreFieldNames: null,
  };
}

export async function getScoringContext(
  criteriaEmbedding,
  productId,
  productProfile = null
) {
  const notes = await vectorSearch(criteriaEmbedding, productId);
  return {
    product: productProfile,
    notes,
  };
}

export async function saveCriteriaScores(
  criteriaField,
  scoresByProductId,
  source,
  coreFieldNames = null
) {
  const env = loadDataLayerEnv();
  const client = await getMongoClientPromise();
  const demoDb = client.db(env.databaseName);

  let effectiveSource =
    source === "core" || source === "fallback" ? source : null;
  let resolvedCoreFieldNames =
    coreFieldNames instanceof Set ? coreFieldNames : null;

  if (
    !effectiveSource ||
    (effectiveSource === "core" && !resolvedCoreFieldNames)
  ) {
    const coreResult = await loadCoreProducts(client, env);
    effectiveSource = coreResult.source;
    if (coreResult.source === "core") {
      resolvedCoreFieldNames = collectCoreFieldNames(coreResult.products);
    }
  }

  const field = validateCriteriaFieldForWrite(
    criteriaField,
    effectiveSource === "core" ? resolvedCoreFieldNames : null
  );

  const entries = Object.entries(scoresByProductId || {}).filter(
    ([productId, score]) => Boolean(productId) && typeof score === "number"
  );

  if (entries.length === 0) {
    return { matchedCount: 0, modifiedCount: 0, upsertedCount: 0 };
  }

  // Strictly write to the demo database; never mutate CORE_DATABASE_NAME
  const targetCollectionName =
    effectiveSource === "core"
      ? env.criteriaScoresCollection
      : env.fallbackDatasetCollection;

  const bulkOperations = entries.map(([productId, score]) => ({
    updateOne: {
      filter: { productId },
      update: { $set: { [field]: score } },
      upsert: effectiveSource === "core",
    },
  }));

  return demoDb.collection(targetCollectionName).bulkWrite(bulkOperations);
}

export async function deleteCriteriaField(criteriaField) {
  const field = validateCriteriaField(criteriaField);
  const env = loadDataLayerEnv();
  const client = await getMongoClientPromise();
  const demoDb = client.db(env.databaseName);

  const { source, products: coreProducts } = await loadCoreProducts(
    client,
    env
  );

  if (source === "core") {
    const coreFieldNames = collectCoreFieldNames(coreProducts);
    if (coreFieldNames.has(field)) {
      throw new DataLayerValidationError(
        `Field "${field}" belongs to the read-only core product catalog and cannot be deleted.`
      );
    }

    return demoDb
      .collection(env.criteriaScoresCollection)
      .updateMany({}, { $unset: { [field]: "" } });
  }

  return demoDb
    .collection(env.fallbackDatasetCollection)
    .updateMany({}, { $unset: { [field]: "" } });
}
