-- CreateTable
CREATE TABLE "_AdToAdsStore" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_AdToAdsStore_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_AdToAdsStore_B_index" ON "_AdToAdsStore"("B");

-- AddForeignKey
ALTER TABLE "_AdToAdsStore" ADD CONSTRAINT "_AdToAdsStore_A_fkey" FOREIGN KEY ("A") REFERENCES "ads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_AdToAdsStore" ADD CONSTRAINT "_AdToAdsStore_B_fkey" FOREIGN KEY ("B") REFERENCES "ads_stores"("id") ON DELETE CASCADE ON UPDATE CASCADE;
