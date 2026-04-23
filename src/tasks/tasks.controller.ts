import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Role } from '@prisma/client';

// All task routes require a valid JWT
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tasks')
export class TasksController {
  constructor(private tasksService: TasksService) {}

  /** POST /api/tasks */
  @Post()
  create(@Body() dto: CreateTaskDto, @CurrentUser() user: any) {
    return this.tasksService.create(dto, user.id, user.organizationId);
  }

  /** GET /api/tasks */
  @Get()
  findAll(@CurrentUser() user: any) {
    return this.tasksService.findAll(user.id, user.organizationId, user.role as Role);
  }

  /** GET /api/tasks/:id */
  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: any) {
    return this.tasksService.findOne(id, user.id, user.organizationId, user.role as Role);
  }

  /** PUT /api/tasks/:id */
  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateTaskDto, @CurrentUser() user: any) {
    return this.tasksService.update(id, dto, user.id, user.organizationId, user.role as Role);
  }

  /** DELETE /api/tasks/:id */
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id') id: string, @CurrentUser() user: any) {
    return this.tasksService.remove(id, user.id, user.organizationId, user.role as Role);
  }

  /** GET /api/tasks/:id/logs */
  @Get(':id/logs')
  getLogs(@Param('id') id: string, @CurrentUser() user: any) {
    return this.tasksService.getLogs(id, user.id, user.organizationId, user.role as Role);
  }
}
