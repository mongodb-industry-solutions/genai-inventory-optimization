import { NextResponse } from "next/server";
import {
  getProductIds,
  getScoringContext,
  saveCriteriaScores,
  validateCriteriaFieldForWrite,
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
    const { source, products, coreFieldNames } = await getProductIds();

    // Validate the criteria field name before running Bedrock embeddings/scoring
    const normalizedCriteriaField = validateCriteriaFieldForWrite(
      criteriaField,
      coreFieldNames
    );

    // Step 2: Generate embedding for the criteria definition
    const criteriaEmbedding = await generateEmbedding(criteriaDefinition);

    // Step 3: Process each product in parallel
    const scoreEntries = await Promise.all(
      products.map(async (productProfile) => {
        try {
          // Step 3.1: Perform vector search to find top N relevant field notes / reviews
          const context = await getScoringContext(
            criteriaEmbedding,
            productProfile.productId,
            productProfile
          );

          // Step 3.2: Use LLM to score the product based on criteria, product profile, and notes
          const criteriaScore = await getCriteriaScore(
            criteriaDefinition,
            context
          );

          return [productProfile.productId, criteriaScore];
        } catch (error) {
          console.error(
            `Error processing product ${productProfile.productId}:`,
            error
          );
          return null;
        }
      })
    );

    const scoresByProductId = Object.fromEntries(
      scoreEntries.filter((entry) => entry !== null)
    );

    // Step 4: Persist custom criteria scores in the demo database (never writes to core DB)
    await saveCriteriaScores(
      normalizedCriteriaField,
      scoresByProductId,
      source,
      coreFieldNames
    );

    return NextResponse.json({
      message: "Criteria scores updated successfully!",
      criteriaField: normalizedCriteriaField,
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
