import { Controller, Get, UseGuards } from '@nestjs/common';
import { OrganizationsService } from './organizations.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('organizations')
export class OrganizationsController {
  constructor(private orgService: OrganizationsService) {}

  /** GET /api/organizations/me */
  @Get('me')
  getMyOrg(@CurrentUser() user: any) {
    return this.orgService.getMyOrganization(user.organizationId);
  }

  /** GET /api/organizations/members — Admin only */
  @Get('members')
  @Roles(Role.ADMIN)
  getMembers(@CurrentUser() user: any) {
    return this.orgService.getMembers(user.organizationId, user.role);
  }
}
