import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Role } from '@prisma/client';

@Injectable()
export class OrganizationsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Get current user's organization details.
   * Tenant isolation: user can only see their own org.
   */
  async getMyOrganization(organizationId: string) {
    return this.prisma.organization.findUnique({
      where: { id: organizationId },
      include: {
        users: {
          select: { id: true, email: true, role: true, createdAt: true },
        },
      },
    });
  }

  /**
   * List all members in the organization — Admin only.
   */
  async getMembers(organizationId: string, role: Role) {
    if (role !== Role.ADMIN) {
      throw new ForbiddenException('Only admins can list members');
    }

    return this.prisma.user.findMany({
      where: { organizationId },
      select: { id: true, email: true, role: true, createdAt: true },
    });
  }
}
