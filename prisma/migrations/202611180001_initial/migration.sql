CREATE TABLE "Analysis" ("id" TEXT NOT NULL, "owner" TEXT NOT NULL, "symbol" TEXT NOT NULL, "hash" TEXT NOT NULL, "payload" JSONB NOT NULL, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "Analysis_pkey" PRIMARY KEY ("id"));
CREATE INDEX "Analysis_owner_createdAt_idx" ON "Analysis"("owner", "createdAt");
