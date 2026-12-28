"use client";

import { useState, useEffect, useCallback } from "react";
import LeafyGreenProvider from "@leafygreen-ui/leafygreen-provider";
import { H1 } from "@leafygreen-ui/typography";
import { MongoDBLogo } from "@leafygreen-ui/logo";
import Table from "@/components/table/Table";
import Sidebar from "@/components/sidebar/Sidebar";
import styles from "./page.module.css";
import InfoWizard from "@/components/infoWizard/InfoWizard";
import { TALK_TRACK } from "@/lib/const";

export default function HomePage() {
  const [products, setProducts] = useState([]);
  const [criteria, setCriteria] = useState(["annualDollarUsage"]);
  const [availableCriteria, setAvailableCriteria] = useState([]);
  const [openHelpModal, setOpenHelpModal] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      const res = await fetch("/api/products", { cache: "no-store" });
      if (!res.ok) {
        console.error("Failed to fetch products");
        return;
      }
      const data = await res.json();
      setProducts(data);

      // Only expose numeric attributes as toggleable MCIC criteria so master
      // metadata fields (name, ndc, gtin, storage, etc.) stay out of the sidebar.
      const numericFields = [
        ...new Set(
          data.flatMap((doc) =>
            Object.keys(doc).filter(
              (field) =>
                field !== "_id" &&
                field !== "productId" &&
                typeof doc[field] === "number" &&
                Number.isFinite(doc[field])
            )
          )
        ),
      ];

      setAvailableCriteria(numericFields);
      setCriteria((prev) => {
        const valid = prev.filter((c) => numericFields.includes(c));
        if (valid.length > 0) return valid;
        return numericFields.length > 0 ? [numericFields[0]] : [];
      });
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  }, []);

  const handleCriteriaCreated = useCallback(
    async ({ criteriaField, scores } = {}) => {
      if (criteriaField && scores && typeof scores === "object") {
        setProducts((prev) =>
          prev.map((doc) => {
            const score = scores[doc.productId];
            if (typeof score !== "number") return doc;
            return { ...doc, [criteriaField]: score };
          })
        );
        setAvailableCriteria((prev) =>
          prev.includes(criteriaField) ? prev : [...prev, criteriaField]
        );
      }

      await loadProducts();
    },
    [loadProducts]
  );

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  return (
    <div className={styles.pageContainer}>
      <LeafyGreenProvider>
        <Sidebar
          criteria={criteria}
          setCriteria={setCriteria}
          availableCriteria={availableCriteria}
          onCriteriaChange={loadProducts}
          onCriteriaCreated={handleCriteriaCreated}
        />
        <div className={styles.mainContent}>
          <MongoDBLogo />
          <H1 className={styles.title}>Inventory Optimization</H1>
          <InfoWizard
            open={openHelpModal}
            setOpen={setOpenHelpModal}
            tooltipText="Tell me more!"
            iconGlyph="Wizard"
            sections={TALK_TRACK}
          />
          <Table
            products={products}
            criteria={criteria}
            setCriteria={setCriteria}
          />
        </div>
      </LeafyGreenProvider>
    </div>
  );
}
