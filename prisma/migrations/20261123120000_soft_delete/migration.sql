CREATE TYPE "AppointmentStatus" AS ENUM ('SCHEDULED', 'DONE', 'CANCELLED', 'NO_SHOW');

ALTER TABLE "User"
    ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ADD COLUMN "deletedAt" TIMESTAMP(3),
  ADD COLUMN "anonymizedAt" TIMESTAMP(3);
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");
CREATE INDEX "User_deletedAt_idx" ON "User"("deletedAt");

ALTER TABLE "Admin" ADD COLUMN "deactivatedAt" TIMESTAMP(3);
ALTER TABLE "Plan" ADD COLUMN "archivedAt" TIMESTAMP(3);
ALTER TABLE "Subscription" ADD COLUMN "endDate" TIMESTAMP(3);

ALTER TABLE "Pet" ADD COLUMN "deletedAt" TIMESTAMP(3);
CREATE INDEX "Pet_userId_idx" ON "Pet"("userId");

ALTER TABLE "Appointment"
    ADD COLUMN "status" "AppointmentStatus" NOT NULL DEFAULT 'SCHEDULED',
  ADD COLUMN "deletedAt" TIMESTAMP(3);
CREATE INDEX "Appointment_petId_idx" ON "Appointment"("petId");

-- CASCADE / SET NULL devin RESTRICT (nimic nu se mai șterge în lanț)
ALTER TABLE "Subscription" DROP CONSTRAINT IF EXISTS "Subscription_userId_fkey";
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Pet" DROP CONSTRAINT IF EXISTS "Pet_userId_fkey";
ALTER TABLE "Pet" ADD CONSTRAINT "Pet_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Appointment" DROP CONSTRAINT IF EXISTS "Appointment_userId_fkey";
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Appointment" DROP CONSTRAINT IF EXISTS "Appointment_petId_fkey";
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_petId_fkey"
    FOREIGN KEY ("petId") REFERENCES "Pet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Appointment" DROP CONSTRAINT IF EXISTS "Appointment_adminId_fkey";
ALTER TABLE "Appointment" ADD CONSTRAINT "Appointment_adminId_fkey"
    FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;