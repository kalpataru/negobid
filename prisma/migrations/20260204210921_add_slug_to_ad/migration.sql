/*
  Warnings:

  - A unique constraint covering the columns `[slug]` on the table `Ad` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Ad" ADD COLUMN     "slug" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Ad_slug_key" ON "Ad"("slug");
