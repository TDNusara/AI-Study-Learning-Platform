import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { AdminService } from '../services/adminService';
import { Role, DocumentStatus } from '@prisma/client';
import { z } from 'zod';

const updateRoleSchema = z.object({
  role: z.enum(['STUDENT', 'ADMIN']),
});

export class AdminController {
  static async getMetrics(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const data = await AdminService.getPlatformMetrics();
      return res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  static async listUsers(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const search = req.query.search as string | undefined;

      const data = await AdminService.getUsers(page, limit, search);
      return res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  static async updateRole(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { role } = updateRoleSchema.parse(req.body);
      const data = await AdminService.updateUserRole(req.params.id as string, role as Role);
      return res.json({
        success: true,
        message: 'User role updated successfully',
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  static async deleteUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const data = await AdminService.deleteUser(req.params.id as string);
      return res.json({
        success: true,
        message: data.message,
      });
    } catch (err) {
      next(err);
    }
  }

  static async listDocuments(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
      const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
      const status = req.query.status as DocumentStatus | undefined;

      const data = await AdminService.getAllDocuments(page, limit, status);
      return res.json({
        success: true,
        data,
      });
    } catch (err) {
      next(err);
    }
  }

  static async reindexDocument(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const data = await AdminService.reindexDocument(req.params.id as string);
      return res.json({
        success: true,
        message: 'Document reindexing completed',
        data,
      });
    } catch (err) {
      next(err);
    }
  }
}
