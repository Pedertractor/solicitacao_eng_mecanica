import {
  type AccessActor,
  canManageUser,
  manageableDepartments,
} from '../auth/access-policy.js';
import { HttpError } from '../https/errors/index.js';
import { prisma } from '../lib/prisma.js';
import { DepartmentSettingPrismaRepository } from '../repositories/prisma/department-setting-repository.js';
import {
  UserPrismaRepository,
  type UserWithoutPassword,
} from '../repositories/prisma/user-repository.js';
import { $Enums } from '../generated/prisma/client.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type TeamMemberPatch = {
  notificationEmail?: string | null | undefined;
  notifyNewSolicitation?: boolean | undefined;
};

function mapTeamMember(user: UserWithoutPassword) {
  return {
    id: user.id,
    name: user.name,
    cardNumber: user.cardNumber,
    unit: user.unit,
    role: user.role,
    department: user.department ?? null,
    active: user.active,
    notificationEmail: user.notificationEmail,
    notifyNewSolicitation: user.notifyNewSolicitation,
  };
}

/** trim + lowercase; vazio vira null; formato inválido gera 400. */
export function normalizeNotificationEmail(
  value: string | null | undefined,
): string | null {
  const trimmed = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!trimmed) return null;
  if (!EMAIL_PATTERN.test(trimmed)) {
    throw new HttpError('E-mail inválido', 400);
  }
  return trimmed;
}

export class TeamService {
  async listTeams(actor: AccessActor) {
    const departments = manageableDepartments(actor);
    if (departments.length === 0) {
      throw new HttpError('Sem permissão para gerenciar equipes', 403);
    }

    const userRepository = new UserPrismaRepository(prisma);
    const settingRepository = new DepartmentSettingPrismaRepository(prisma);
    const [members, settings] = await Promise.all([
      userRepository.findTeamMembers(departments),
      settingRepository.findMany(departments),
    ]);

    const notifyByDepartment = new Map(
      settings.map((s) => [s.department, s.notifyNewSolicitation]),
    );

    return departments.map((department) => ({
      department,
      notifyNewSolicitation: notifyByDepartment.get(department) ?? true,
      members: members
        .filter((member) => member.department === department)
        .map(mapTeamMember),
    }));
  }

  async updateTeamSetting(
    actor: AccessActor,
    department: $Enums.UserDepartment,
    notifyNewSolicitation: boolean,
  ) {
    if (!manageableDepartments(actor).includes(department)) {
      throw new HttpError('Sem permissão para gerenciar esta equipe', 403);
    }
    const settingRepository = new DepartmentSettingPrismaRepository(prisma);
    return settingRepository.upsertNotifyNewSolicitation(
      department,
      notifyNewSolicitation,
      actor.id,
    );
  }

  async updateMember(
    actor: AccessActor,
    userId: string,
    patch: TeamMemberPatch,
  ) {
    const userRepository = new UserPrismaRepository(prisma);
    const target = await userRepository.findById(userId);
    if (!target) {
      throw new HttpError('Usuário não encontrado', 404);
    }
    if (!canManageUser(actor, target)) {
      throw new HttpError('Sem permissão para gerenciar este usuário', 403);
    }

    const data: { notificationEmail?: string | null; notifyNewSolicitation?: boolean } = {};
    if (patch.notificationEmail !== undefined) {
      data.notificationEmail = normalizeNotificationEmail(patch.notificationEmail);
    }
    if (patch.notifyNewSolicitation !== undefined) {
      data.notifyNewSolicitation = patch.notifyNewSolicitation;
    }

    const finalEmail =
      data.notificationEmail !== undefined
        ? data.notificationEmail
        : target.notificationEmail;
    if (!finalEmail) {
      if (data.notifyNewSolicitation === true) {
        throw new HttpError(
          'Cadastre um e-mail antes de ativar o aviso de novo chamado',
          400,
        );
      }
      data.notifyNewSolicitation = false;
    }

    const updated = await userRepository.updateTeamMember(userId, data);
    return mapTeamMember(updated);
  }

  /** Destinatários do e-mail de novo chamado de um time (vazio se o time estiver desligado). */
  async getNewSolicitationRecipients(
    department: $Enums.UserDepartment,
  ): Promise<Array<{ name: string; email: string }>> {
    const settingRepository = new DepartmentSettingPrismaRepository(prisma);
    const setting = await settingRepository.findOne(department);
    if (setting && !setting.notifyNewSolicitation) {
      return [];
    }

    const userRepository = new UserPrismaRepository(prisma);
    const users = await userRepository.findNewSolicitationRecipients(department);
    return users
      .map((user) => ({
        name: user.name,
        email: user.notificationEmail?.trim() ?? '',
      }))
      .filter((recipient) => recipient.email.length > 0);
  }
}
