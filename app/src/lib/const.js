export const TALK_TRACK = [
  {
    heading: "Instructions and Talk Track",
    content: [
      {
        heading: "Solution Overview",
        body: "In pharmaceutical distribution and supply chain operations, there's a growing need to make smarter inventory decisions using all available data—but a large portion of valuable context remains hidden in unstructured sources like pharmacy feedback, QA notes, and field service reports. This demo showcases how generative AI, combined with the power and scalability of MongoDB Atlas Vector Search, unlocks that data to enhance traditional ABC inventory classification models. By extracting meaningful insights from unstructured content and integrating them into a unified data layer, teams can enable more accurate multi-criteria inventory strategies with ease and efficiency.",
      },
      {
        heading: "How to Demo",
        body: [
          "Start by pressing 'Run Analysis' to run a basic ABC analysis using only annual dollar usage.",
          "Add more quantitative criteria by toggling options like average unit cost or lead time from the left menu.",
          "Adjust the importance of each criterion by changing the weights above the table columns—make sure they add up to 1.",
          "To include criteria from unstructured data, click the 'Add New Criteria' button on the bottom left.",
          "Describe the new criterion using 'Inventory levels from low to high taking news into account' (which pulls field notes and market news from the reviews collection) and click 'Autofill' to generate its name, definition, and data sources.",
          "Review the generated values and edit them if needed, then click 'Generate' to process the unstructured data in the reviews collection and score each item.",
          "Once generated, the new criterion will immediately appear in the left menu under the previous criteria—toggle it on to include it in the analysis.",
          "Click 'Run Analysis' again to update the classification and see how the new criteria impacted the results.",
          "Click on any product row in the table to view its merged document structure (core master product attributes plus AI-generated criteria scores).",
        ],
      },
    ],
  },
  {
    heading: "Supply Chain Handoff",
    content: [
      {
        heading: "When Presenting the Full Multi-Demo Suite",
        body: "Use this guide when presenting Inventory Optimization as Step 2 in the Meridian Pharma Distribution supply chain suite (between Step 1: Agentic Demand Forecasting and Step 3: Warehouse Management). The demo also works completely standalone.",
      },
      {
        heading: "Story Arc: Step 1 → Step 2 → Step 3",
        body: [
          "Step 1 — Agentic Demand Forecasting (Previous): A competing pharmacy opens near Harborview Pharmacy Nashville (ph-nashville), causing weekly sales for metformin-500mg to drop. The agentic forecast adapts much faster than the static baseline—preventing the shock from propagating—but pre-shock orders already in transit still leave a ~2-month excess-inventory adjustment window.",
          "Step 2 — Inventory Optimization (You Are Here): Under traditional dollar-only ABC analysis, a low-unit-cost generic like metformin-500mg sits in Class B or C. Using GenAI + Atlas Vector Search over unstructured field and service notes, we turn slowdown/overstock risk into a quantitative criterion and elevate metformin-500mg into Class A priority.",
          "Step 3 — Warehouse Management (Next): With metformin-500mg now flagged under Class A scrutiny, a manufacturing QA hold hits lot metformin-500mg-L2606-0431—handing directly into Warehouse exception handling.",
        ],
      },
      {
        heading: "Live Transition Script",
        body: [
          "Bridge from Step 1: 'Our agentic forecast caught the metformin-500mg drop in Nashville weeks earlier than the static model, stopping months of bad orders. Still, orders already in transit leave us with roughly 60 days of excess stock. Forecasting tells us demand shifted—not which drugs deserve Class A protection right now.'",
          "Run Baseline ABC: Click 'Run Analysis' with annualDollarUsage only and point out that metformin-500mg sits in Class B or C, behind higher-dollar drugs.",
          "Trigger GenAI Criteria: Click 'Add New Criteria' and enter 'Inventory levels from low to high taking news into account'—this pulls the pharma field notes and competitor news stored in the reviews collection via Atlas Vector Search. Click 'Autofill', then 'Generate', toggle the new criterion on in the left menu, and click 'Run Analysis' to watch metformin-500mg jump up into Class A.",
          "Bridge to Step 3: Click the metformin-500mg row to show the shared core productId and manufacturer fields alongside the newly written score, then transition: 'Now that Metformin is under Class A watch, let's see what happens when a lot hits a QA hold on the warehouse floor.'",
        ],
      },
      {
        heading: "Shared Data Layer Across Demos",
        body: [
          "Core product master data (productId, name, NDC, GTIN, storage) and this demo's namespaced criteria live on the shared core catalog (scm_core_dev.product under the inventoryOptimization subdocument), with automatic fallback to this demo's dataset collection if the core database is unavailable.",
          "AI-generated criteria scores are saved strictly inside product.inventoryOptimization so top-level master product fields remain untouched across all demos.",
        ],
      },
    ],
  },
  {
    heading: "Behind the Scenes",
    content: [
      {
        heading: "Logical Architecture",
        body: "This demo combines the power of generative AI and MongoDB’s flexible data platform to extract insights from both structured and unstructured data, enabling smarter inventory classification. Here's how it all works under the hood:",
      },
      {
        image: {
          src: "/images/high-level-architecture.svg",
          alt: "Conceptual Architecture",
        },
      },
      {
        heading: " ",
        body: [
          "A unified data layer reads master product records and nested inventoryOptimization criteria from the shared core catalog (with automatic fallback to the local dataset collection).",
          "Vector embeddings for unstructured service notes and reviews are stored directly in MongoDB, enabling fast and accurate semantic search.",
          "MongoDB Atlas Vector Search retrieves relevant context per productId based on the generated criteria definitions.",
          "The frontend and workflows are built using Next.js to deliver a seamless and responsive user experience.",
          "AWS Bedrock provides generative AI capabilities for creating embeddings and generating new evaluation criteria from natural language.",
        ],
      },
    ],
  },
  {
    heading: "Why MongoDB?",
    content: [
      {
        heading: "Unified Data Model",
        body: "MongoDB brings together structured, unstructured, and metadata into a single document model. This makes it easy to manage complex inventory classification logic without the need for separate systems or data pipelines.",
      },
      {
        heading: "AI-Ready with Native Vector Search",
        body: "MongoDB Atlas Vector Search allows seamless semantic retrieval from unstructured sources like product reviews. It's built directly into the database, removing the need for external vector tools and simplifying GenAI-powered applications.",
      },
      {
        heading: "Scalable and High-Performance",
        body: "Whether you're processing a few hundred or millions of SKUs, MongoDB ensures fast, reliable performance with built-in replication, horizontal scaling, and low-latency access to all types of data.",
      },
      {
        heading: "Simplifies Your Stack",
        body: "MongoDB supports documents, time series, and vector data in one place. This reduces the need for additional databases or services, cutting down on complexity and operational overhead.",
      },
      {
        heading: "Secure by Default",
        body: "With features like encryption at rest and in transit, field-level security, and enterprise access controls, MongoDB provides robust protection for sensitive data used across AI and analytics workflows.",
      },
    ],
  },
];
