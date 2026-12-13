-- AlterTable: two new optional columns, existing rows are unchanged
ALTER TABLE "User" ADD COLUMN "email" TEXT,
ADD COLUMN "googleSub" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "User_googleSub_key" ON "User"("googleSub");
