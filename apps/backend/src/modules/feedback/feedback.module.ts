import { Module } from "@nestjs/common";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { EmailModule } from "../email/email.module";
import { FeedbackController } from "./feedback.controller";
import { FeedbackService } from "./feedback.service";

@Module({
  imports: [EmailModule],
  controllers: [FeedbackController],
  providers: [FeedbackService, JwtAuthGuard]
})
export class FeedbackModule {}
