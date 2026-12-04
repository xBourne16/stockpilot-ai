CREATE TABLE "MarketSnapshot" ("symbol" TEXT NOT NULL, "payload" JSONB NOT NULL, CONSTRAINT "MarketSnapshot_pkey" PRIMARY KEY ("symbol"));
CREATE TABLE "DemoUsage" ("id" TEXT NOT NULL, "count" INTEGER NOT NULL DEFAULT 0, CONSTRAINT "DemoUsage_pkey" PRIMARY KEY ("id"));
