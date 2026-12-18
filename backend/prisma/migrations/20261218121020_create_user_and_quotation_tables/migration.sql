-- CreateTable
CREATE TABLE "companies" (
    "id" SERIAL NOT NULL,
    "email" VARCHAR(150) NOT NULL,
    "password_hash" TEXT NOT NULL,
    "company_name" VARCHAR(150) NOT NULL,
    "registration_number" VARCHAR(50) NOT NULL,
    "contact_name" VARCHAR(150) NOT NULL,
    "phone" VARCHAR(30) NOT NULL,
    "address" TEXT NOT NULL,
    "bank_name" VARCHAR(100) NOT NULL,
    "account_holder" VARCHAR(150) NOT NULL,
    "account_number" VARCHAR(50) NOT NULL,
    "branch_code" VARCHAR(20) NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(6) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quotations" (
    "id" SERIAL NOT NULL,
    "company_id" INTEGER NOT NULL,
    "quote_reference" VARCHAR(50) NOT NULL,
    "client_name" VARCHAR(150) NOT NULL,
    "client_email" VARCHAR(150) NOT NULL,
    "client_phone" VARCHAR(30) NOT NULL,
    "pdf_filename" VARCHAR(255) NOT NULL,
    "pdf_data" BYTEA NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quotations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "companies_email_key" ON "companies"("email");

-- CreateIndex
CREATE UNIQUE INDEX "quotations_company_id_quote_reference_key" ON "quotations"("company_id", "quote_reference");

-- AddForeignKey
ALTER TABLE "quotations" ADD CONSTRAINT "quotations_company_id_fkey" FOREIGN KEY ("company_id") REFERENCES "companies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
