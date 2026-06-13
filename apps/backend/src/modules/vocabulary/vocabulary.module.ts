import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ClientModule } from "../client/client.module";
import { VocabularyController } from "./vocabulary.controller";
import { VocabularyPublicController } from "./vocabulary-public.controller";
import { VocabularyService } from "./vocabulary.service";

@Module({
  imports: [ConfigModule, ClientModule],
  controllers: [VocabularyController, VocabularyPublicController],
  providers: [VocabularyService, JwtAuthGuard]
})
export class VocabularyModule {}
