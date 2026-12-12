import { Controller, Get, Param, Req, UseGuards, NotFoundException, ForbiddenException } from "@nestjs/common";
import { AuthGuard, AuthenticatedUser } from "../auth/auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { AIProposalsService } from "./ai-proposals.service.js";

interface AuthenticatedRequest { user: AuthenticatedUser }
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

@Controller("ai-proposals")
@UseGuards(AuthGuard, RolesGuard)
export class AIProposalsController {
  constructor(private readonly proposals: AIProposalsService) {}

  @Get()
  list(@Req() req: AuthenticatedRequest) {
    return this.proposals.list(req.user);
  }

  @Get(":id")
  get(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    if (!uuidPattern.test(id)) throw new NotFoundException("AIProposal not found.");
    return this.proposals.get(req.user, id);
  }
}
