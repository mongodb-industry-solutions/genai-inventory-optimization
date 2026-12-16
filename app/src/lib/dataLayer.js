import getMongoClientPromise, { vectorSearch } from "@/lib/mongodb";

export const PROTECTED_FIELDS = new Set([
  "_id",
  "productId",
  "inventoryOptimization",
  "annualDollarUsage",
  "averageUnitCost",
  "totalAnnualUsage",
  "leadTime",
]);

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
    coreCriteriaField:
      process.env.CORE_CRITERIA_FIELD?.trim() || "inventoryOptimization",
    fallbackDatasetCollection:
      process.env.FALLBACK_DATASET_COLLECTION?.trim() || "dataset",
  };
}

function validateCriteriaField(field) {
  if (typeof field !== "string" || !field.trim()) {
    throw new DataLayerValidationError("Criteria field name is required.");
  }

  const normalized = field.trim();
  if (
    normalized.startsWith("$") ||
    normalized.includes(".") ||
    normalized.includes("\0")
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

export async function getProducts() {
  const env = loadDataLayerEnv();
  const client = await getMongoClientPromise();
  const { source, products: coreProducts } = await loadCoreProducts(
    client,
    env
  );

  if (source === "core") {
    return coreProducts;
  }

  return client
    .db(env.databaseName)
    .collection(env.fallbackDatasetCollection)
    .find({})
    .toArray();
}

export async function getProductIds() {
  const env = loadDataLayerEnv();
  const client = await getMongoClientPromise();
  const { source, products: coreProducts } = await loadCoreProducts(
    client,
    env
  );

  if (source === "core") {
    return {
      source: "core",
      products: coreProducts.filter((p) => Boolean(p.productId)),
      productIds: coreProducts.map((p) => p.productId).filter(Boolean),
    };
  }

  const docs = await client
    .db(env.databaseName)
    .collection(env.fallbackDatasetCollection)
    .find({})
    .toArray();

  return {
    source: "fallback",
    products: docs.filter((d) => Boolean(d.productId)),
    productIds: docs.map((d) => d.productId).filter(Boolean),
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
  source
) {
  const field = validateCriteriaField(criteriaField);
  const env = loadDataLayerEnv();
  const client = await getMongoClientPromise();

  const effectiveSource =
    source === "core" || source === "fallback"
      ? source
      : (await loadCoreProducts(client, env)).source;

  const entries = Object.entries(scoresByProductId || {}).filter(
    ([productId, score]) => Boolean(productId) && typeof score === "number"
  );

  if (entries.length === 0) {
    return { matchedCount: 0, modifiedCount: 0, upsertedCount: 0 };
  }

  if (effectiveSource === "core" && env.coreDatabaseName) {
    // Write strictly inside the namespaced nested subdocument on existing core products
    const nestedPath = `${env.coreCriteriaField}.${field}`;
    const bulkOperations = entries.map(([productId, score]) => ({
      updateOne: {
        filter: { productId },
        update: { $set: { [nestedPath]: score } },
        upsert: false,
      },
    }));

    return client
      .db(env.coreDatabaseName)
      .collection(env.coreProductsCollection)
      .bulkWrite(bulkOperations);
  }

  const bulkOperations = entries.map(([productId, score]) => ({
    updateOne: {
      filter: { productId },
      update: { $set: { [field]: score } },
      upsert: false,
    },
  }));

  return client
    .db(env.databaseName)
    .collection(env.fallbackDatasetCollection)
    .bulkWrite(bulkOperations);
}

export async function deleteCriteriaField(criteriaField) {
  const field = validateCriteriaField(criteriaField);
  const env = loadDataLayerEnv();
  const client = await getMongoClientPromise();

  const { source } = await loadCoreProducts(client, env);

  if (source === "core" && env.coreDatabaseName) {
    // Only unset fields inside the namespaced nested subdocument; never touch top-level core fields
    const nestedPath = `${env.coreCriteriaField}.${field}`;
    return client
      .db(env.coreDatabaseName)
      .collection(env.coreProductsCollection)
      .updateMany({}, { $unset: { [nestedPath]: "" } });
  }

  return client
    .db(env.databaseName)
    .collection(env.fallbackDatasetCollection)
    .updateMany({}, { $unset: { [field]: "" } });
}
