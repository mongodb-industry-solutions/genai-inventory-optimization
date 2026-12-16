import { NextResponse } from "next/server";
import {
  getProductIds,
  getScoringContext,
  saveCriteriaScores,
} from "@/lib/dataLayer";
import { generateEmbedding, getCriteriaScore } from "@/lib/bedrock";

export async function POST(req) {
  try {
    const { criteriaField, criteriaDefinition } = await req.json();

    if (!criteriaField || !criteriaDefinition) {
      return NextResponse.json(
        { error: "Missing criteria details" },
        { status: 400 }
      );
    }

    // Step 1: Fetch all products via the unified Data Layer (core-first with fallback)
    const { source, products } = await getProductIds();

    // Step 2: Generate embedding for the criteria definition
    const criteriaEmbedding = await generateEmbedding(criteriaDefinition);

    // Step 3: Process each product in parallel
    const scoreEntries = await Promise.all(
      products.map(async (product) => {
        try {
          const { _id, inventoryOptimization, ...coreFields } = product;
          void _id;
          const baselineMetrics =
            inventoryOptimization && typeof inventoryOptimization === "object"
              ? Object.fromEntries(
                  [
                    "annualDollarUsage",
                    "averageUnitCost",
                    "totalAnnualUsage",
                    "leadTime",
                  ]
                    .filter((k) => k in inventoryOptimization)
                    .map((k) => [k, inventoryOptimization[k]])
                )
              : {};
          const productProfile = { ...coreFields, ...baselineMetrics };

          // Step 3.1: Perform vector search to find top N relevant field notes / reviews
          const context = await getScoringContext(
            criteriaEmbedding,
            product.productId,
            productProfile
          );

          // Step 3.2: Use LLM to score the product based on criteria, product profile, and notes
          const criteriaScore = await getCriteriaScore(
            criteriaDefinition,
            context
          );

          return [product.productId, criteriaScore];
        } catch (error) {
          console.error(
            `Error processing product ${product.productId}:`,
            error
          );
          return null;
        }
      })
    );

    const scoresByProductId = Object.fromEntries(
      scoreEntries.filter((entry) => entry !== null)
    );

    // Step 4: Persist custom criteria scores under core product.inventoryOptimization (or fallback dataset)
    await saveCriteriaScores(criteriaField, scoresByProductId, source);

    return NextResponse.json({
      message: "Criteria scores updated successfully!",
      criteriaField,
      scores: scoresByProductId,
    });
  } catch (error) {
    const status = error.statusCode || 500;
    console.error("API Error:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status }
    );
  }
}
