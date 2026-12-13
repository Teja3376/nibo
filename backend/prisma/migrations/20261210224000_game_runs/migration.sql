-- CreateTable
CREATE TABLE "GameRun" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "game" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "seconds" INTEGER NOT NULL,
    "stars" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GameRun_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GameRun_userId_game_idx" ON "GameRun"("userId", "game");

-- AddForeignKey
ALTER TABLE "GameRun" ADD CONSTRAINT "GameRun_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
