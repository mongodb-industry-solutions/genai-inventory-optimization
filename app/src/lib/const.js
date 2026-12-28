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
          "Step 1 — Agentic Demand Forecasting (Previous): A competing pharmacy opens 30m from Harborview Pharmacy Nashville (ph-nashville) on April 3, causing weekly sales for metformin-500mg to drop sharply. The agentic forecast adapts weeks faster than the static baseline—preventing months of bad orders—but pre-shock replenishment already in transit (compounded by June roadworks outside Harborview) leaves an adjustment overhang of 64 days of supply across ph-nashville and Memphis DC (dc-mem) entering July.",
          "Step 2 — Inventory Optimization (You Are Here): Under traditional dollar-only ABC analysis, a low-unit-cost generic like metformin-500mg sits in Class B or C. Using GenAI + Atlas Vector Search over unstructured field notes and local market news, planners turn slowdown/overstock risk into a quantitative criterion, elevate metformin-500mg into Class A priority, pause Nashville reorders, and rebalance excess dc-mem stock to fulfill network demand—starting with Riverbend Regional Hospital (hosp-riverbend).",
          "Step 3 — Warehouse Management (Next): As dc-mem fulfills a 750-unit outbound rebalance order for hosp-riverbend, a Zone AMBIENT_B3 temperature excursion (82.4°F vs. 77°F USP limit) triggers an automated QA hold on 250 units of lot metformin-500mg-L2606-0431—leaving the order 250 units short while incoming lot metformin-500mg-L2611-0432 is still inProcess (DSCSA pending), handing directly into agentic warehouse exception handling.",
        ],
      },
      {
        heading: "Live Transition Script",
        body: [
          "Bridge from Step 1: 'Our agentic forecast caught the metformin-500mg drop in Nashville weeks earlier than the static model, stopping months of bad orders. Still, pre-shock shipments already in transit—plus June roadworks slowing walk-in pickup—left us entering July with 64 days of excess supply across Nashville and Memphis DC. Forecasting tells us demand shifted—not which drugs deserve Class A action right now.'",
          "Run Baseline ABC: Click 'Run Analysis' with annualDollarUsage only and point out that metformin-500mg sits in Class B or C, behind higher-dollar drugs.",
          "Trigger GenAI Criteria: Click 'Add New Criteria' and enter 'Inventory levels from low to high taking news into account'—this pulls the pharma field notes and competitor news stored in the reviews collection via Atlas Vector Search. Click 'Autofill', then 'Generate', toggle the new criterion on in the left menu, and click 'Run Analysis' to watch metformin-500mg jump up into Class A.",
          "Bridge to Step 3: Click the metformin-500mg row to show the shared core productId and manufacturer fields alongside the newly written score, then transition: 'Now that Metformin is under Class A control, we pause Nashville reorders and rebalance excess Memphis DC stock to Riverbend Regional Hospital. Let's move to Step 3 to see what happens when a Zone B3 temperature excursion puts lot L2606-0431 on QA hold right as that hospital order is being fulfilled.'",
        ],
      },
      {
        heading: "Shared Data Layer Across Demos",
        body: [
          "Core product master data (productId, name, NDC, GTIN, storage) is read strictly read-only from the shared core catalog (scm_core_dev.product), with automatic fallback to this demo's dataset collection if the core database is unavailable.",
          "Inventory criteria attributes (baseline metrics and AI-generated criteria scores) are stored in this demo's own database (criteria_scores) keyed by productId and merged in the application's unified data layer—so the shared core is never mutated.",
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
          "A unified data layer reads master product records from the shared core catalog (read-only, with fallback to the local dataset collection) and merges them with criteria attributes stored in this demo's criteria_scores collection.",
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
