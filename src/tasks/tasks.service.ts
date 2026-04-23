import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Role, LogAction } from '@prisma/client';

@Injectable()
export class TasksService {
  constructor(private prisma: PrismaService) {}

  /**
   * Create a task. organizationId is always taken from the JWT — never from the body.
   */
  async create(dto: CreateTaskDto, userId: string, organizationId: string) {
    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status ?? 'TODO',
        createdById: userId,
        organizationId,
      },
      include: { createdBy: { select: { id: true, email: true, role: true } } },
    });

    // Audit log
    await this.createLog(task.id, userId, LogAction.CREATED);

    return task;
  }

  /**
   * List tasks.
   * - ADMIN: sees all tasks in the organization.
   * - MEMBER: sees only their own tasks.
   * Tenant isolation enforced by always filtering on organizationId.
   */
  async findAll(userId: string, organizationId: string, role: Role) {
    const where: any = { organizationId };

    if (role === Role.MEMBER) {
      where.createdById = userId;
    }

    return this.prisma.task.findMany({
      where,
      include: { createdBy: { select: { id: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Get a single task — enforces tenant isolation + RBAC.
   */
  async findOne(taskId: string, userId: string, organizationId: string, role: Role) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, organizationId }, // tenant isolation
      include: { createdBy: { select: { id: true, email: true } } },
    });

    if (!task) throw new NotFoundException('Task not found');

    // Members can only view their own tasks
    if (role === Role.MEMBER && task.createdById !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return task;
  }

  /**
   * Update a task — enforces tenant isolation + RBAC.
   */
  async update(
    taskId: string,
    dto: UpdateTaskDto,
    userId: string,
    organizationId: string,
    role: Role,
  ) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, organizationId },
    });

    if (!task) throw new NotFoundException('Task not found');

    if (role === Role.MEMBER && task.createdById !== userId) {
      throw new ForbiddenException('Access denied');
    }

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        ...(dto.title && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.status && { status: dto.status }),
      },
      include: { createdBy: { select: { id: true, email: true } } },
    });

    await this.createLog(taskId, userId, LogAction.UPDATED, dto);

    return updated;
  }

  /**
   * Delete a task — enforces tenant isolation + RBAC.
   */
  async remove(taskId: string, userId: string, organizationId: string, role: Role) {
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, organizationId },
    });

    if (!task) throw new NotFoundException('Task not found');

    if (role === Role.MEMBER && task.createdById !== userId) {
      throw new ForbiddenException('Access denied');
    }

    // Log before delete (cascade will remove logs too, so log first if needed)
    await this.createLog(taskId, userId, LogAction.DELETED);

    await this.prisma.task.delete({ where: { id: taskId } });

    return { message: 'Task deleted successfully' };
  }

  /**
   * Get audit logs for a task — enforces tenant isolation.
   */
  async getLogs(taskId: string, userId: string, organizationId: string, role: Role) {
    // Verify task belongs to org
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, organizationId },
    });

    if (!task) throw new NotFoundException('Task not found');

    if (role === Role.MEMBER && task.createdById !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return this.prisma.taskLog.findMany({
      where: { taskId },
      include: { performedBy: { select: { id: true, email: true } } },
      orderBy: { timestamp: 'desc' },
    });
  }

  // ── Private helpers ───────────────────────────────────────────────────────

  private async createLog(taskId: string, performedById: string, action: LogAction, metadata?: any) {
    await this.prisma.taskLog.create({
      data: {
        taskId,
        performedById,
        action,
        metadata: metadata ?? undefined,
      },
    });
  }
}
