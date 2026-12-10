import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PrismaModule } from "../prisma/prisma.module.js";
import { BondController } from "./bond.controller.js";
import { BondService } from "./bond.service.js";
import { DomainController } from "./domain.controller.js";
import { DomainService } from "./domain.service.js";

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [DomainController, BondController],
  providers: [DomainService, BondService],
})
export class DomainModule {}
