-- AlterTable
ALTER TABLE "patients" ADD COLUMN     "commissionId" INTEGER;

-- AddForeignKey
ALTER TABLE "patients" ADD CONSTRAINT "patients_commissionId_fkey" FOREIGN KEY ("commissionId") REFERENCES "commissions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
