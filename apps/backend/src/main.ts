import { NestFactory } from "@nestjs/core";
import cookieParser from "cookie-parser";
import { AppModule } from "./app.module";
import { ConfigService } from "@nestjs/config";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    logger: ["error", "warn", "log"]
  });

  const configService = app.get(ConfigService);
  const httpAdapter = app.getHttpAdapter();

  httpAdapter.getInstance().set("trust proxy", true);
  app.use(cookieParser());
  app.setGlobalPrefix("api");

  const corsOrigin = configService.get<string>("cors");
  app.enableCors({
    origin: corsOrigin ? corsOrigin.split(",").map((origin) => origin.trim()) : [],
    credentials: true
  });

  const port = configService.get<number>("port") || 3000;
  await app.listen(port, () => {
    // eslint-disable-next-line no-console
    console.log(`Server started on port ${port}`);
  });
}
bootstrap();
