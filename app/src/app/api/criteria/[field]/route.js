import { NextResponse } from "next/server";
import { deleteCriteriaField } from "@/lib/dataLayer";

export async function DELETE(_req, { params }) {
  try {
    const { field } = await params;
    await deleteCriteriaField(field);
    return NextResponse.json(
      { message: `Criteria "${field}" deleted successfully.` },
      { status: 200 }
    );
  } catch (error) {
    const status = error.statusCode || 500;
    console.error("Error deleting criteria:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete criteria" },
      { status }
    );
  }
}
