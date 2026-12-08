-- CreateEnum
CREATE TYPE "WeldingPriority" AS ENUM ('EXTREMA', 'URGENTE', 'NORMAL', 'BAIXA', 'PREPARACAO');

-- AlterTable
ALTER TABLE "Solicitation" ADD COLUMN     "weldingPriority" "WeldingPriority";
