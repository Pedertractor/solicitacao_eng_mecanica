-- AlterTable
ALTER TABLE "User" ADD COLUMN "notifyNewSolicitation" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "DepartmentSetting" (
    "department" "UserDepartment" NOT NULL,
    "notifyNewSolicitation" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedByUserId" TEXT,

    CONSTRAINT "DepartmentSetting_pkey" PRIMARY KEY ("department")
);

-- Backfill: mantém o comportamento anterior (admins com e-mail recebiam o aviso de novo chamado)
UPDATE "User" SET "notifyNewSolicitation" = true
WHERE "role" = 'ADMIN' AND "notificationEmail" IS NOT NULL;
