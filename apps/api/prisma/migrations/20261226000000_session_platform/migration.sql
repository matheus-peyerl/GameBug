-- AlterTable: de onde veio o login da sessão (site ou app). As sessões existentes são do site.
ALTER TABLE "test_sessions" ADD COLUMN     "platform" TEXT NOT NULL DEFAULT 'web';
ALTER TABLE "test_sessions" ADD CONSTRAINT "test_sessions_platform_valid" CHECK ("platform" IN ('web', 'mobile'));
