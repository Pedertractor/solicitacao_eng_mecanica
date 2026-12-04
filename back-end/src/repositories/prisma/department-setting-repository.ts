import {
  $Enums,
  Prisma,
  PrismaClient,
} from '../../generated/prisma/client.js';

export type DepartmentSettingRow = {
  department: $Enums.UserDepartment;
  notifyNewSolicitation: boolean;
};

export class DepartmentSettingPrismaRepository {
  constructor(private prisma: PrismaClient | Prisma.TransactionClient) {}

  async findMany(
    departments: $Enums.UserDepartment[],
  ): Promise<DepartmentSettingRow[]> {
    return await this.prisma.departmentSetting.findMany({
      where: { department: { in: departments } },
      select: { department: true, notifyNewSolicitation: true },
    });
  }

  async findOne(
    department: $Enums.UserDepartment,
  ): Promise<DepartmentSettingRow | null> {
    return await this.prisma.departmentSetting.findUnique({
      where: { department },
      select: { department: true, notifyNewSolicitation: true },
    });
  }

  async upsertNotifyNewSolicitation(
    department: $Enums.UserDepartment,
    notifyNewSolicitation: boolean,
    updatedByUserId: string,
  ): Promise<DepartmentSettingRow> {
    return await this.prisma.departmentSetting.upsert({
      where: { department },
      create: { department, notifyNewSolicitation, updatedByUserId },
      update: { notifyNewSolicitation, updatedByUserId },
      select: { department: true, notifyNewSolicitation: true },
    });
  }
}
