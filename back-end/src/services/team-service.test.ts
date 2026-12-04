import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TeamService, normalizeNotificationEmail } from './team-service.js';
import { DepartmentSettingPrismaRepository } from '../repositories/prisma/department-setting-repository.js';
import {
  UserPrismaRepository,
  type UserWithoutPassword,
} from '../repositories/prisma/user-repository.js';
import type { AccessActor } from '../auth/access-policy.js';

function user(overrides: Partial<UserWithoutPassword> = {}): UserWithoutPassword {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    employeeId: '1',
    name: 'Fulano',
    unit: 'PEDERTRACTOR',
    cardNumber: '123',
    role: 'USER',
    department: 'ENG_MECANICA',
    approvalStatus: 'APPROVED',
    active: true,
    mustChangePassword: false,
    notificationEmail: 'fulano@example.com',
    notifyNewSolicitation: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

const engAdmin: AccessActor = {
  id: 'admin', role: 'ADMIN', department: 'ENG_MECANICA', cardNumber: '9', unit: 'PEDERTRACTOR',
};

describe('TeamService', () => {
  const service = new TeamService();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('getNewSolicitationRecipients', () => {
    it('não envia para ninguém quando o time está desligado', async () => {
      vi.spyOn(DepartmentSettingPrismaRepository.prototype, 'findOne')
        .mockResolvedValue({ department: 'ENG_MECANICA', notifyNewSolicitation: false });
      const find = vi.spyOn(UserPrismaRepository.prototype, 'findNewSolicitationRecipients');

      await expect(service.getNewSolicitationRecipients('ENG_MECANICA')).resolves.toEqual([]);
      expect(find).not.toHaveBeenCalled();
    });

    it('considera o time ligado quando não há configuração salva', async () => {
      vi.spyOn(DepartmentSettingPrismaRepository.prototype, 'findOne').mockResolvedValue(null);
      vi.spyOn(UserPrismaRepository.prototype, 'findNewSolicitationRecipients')
        .mockResolvedValue([user(), user({ name: 'Sem e-mail', notificationEmail: '  ' })]);

      await expect(service.getNewSolicitationRecipients('ENG_MECANICA'))
        .resolves.toEqual([{ name: 'Fulano', email: 'fulano@example.com' }]);
    });
  });

  describe('updateMember', () => {
    it('bloqueia admin de outro time', async () => {
      vi.spyOn(UserPrismaRepository.prototype, 'findById')
        .mockResolvedValue(user({ department: 'DEP_TECNICO_SOLDA' }));
      const update = vi.spyOn(UserPrismaRepository.prototype, 'updateTeamMember');

      await expect(service.updateMember(engAdmin, 'x', { notifyNewSolicitation: true }))
        .rejects.toMatchObject({ statusCode: 403 });
      expect(update).not.toHaveBeenCalled();
    });

    it('não ativa o aviso sem e-mail', async () => {
      vi.spyOn(UserPrismaRepository.prototype, 'findById')
        .mockResolvedValue(user({ notificationEmail: null, notifyNewSolicitation: false }));

      await expect(service.updateMember(engAdmin, 'x', { notifyNewSolicitation: true }))
        .rejects.toMatchObject({ statusCode: 400 });
    });

    it('remover o e-mail desliga o aviso', async () => {
      vi.spyOn(UserPrismaRepository.prototype, 'findById').mockResolvedValue(user());
      const update = vi.spyOn(UserPrismaRepository.prototype, 'updateTeamMember')
        .mockResolvedValue(user({ notificationEmail: null, notifyNewSolicitation: false }));

      await service.updateMember(engAdmin, 'x', { notificationEmail: '' });
      expect(update).toHaveBeenCalledWith('x', { notificationEmail: null, notifyNewSolicitation: false });
    });

    it('normaliza o e-mail', async () => {
      vi.spyOn(UserPrismaRepository.prototype, 'findById')
        .mockResolvedValue(user({ notificationEmail: null, notifyNewSolicitation: false }));
      const update = vi.spyOn(UserPrismaRepository.prototype, 'updateTeamMember')
        .mockResolvedValue(user());

      await service.updateMember(engAdmin, 'x', {
        notificationEmail: '  Fulano@Example.com ', notifyNewSolicitation: true,
      });
      expect(update).toHaveBeenCalledWith('x', {
        notificationEmail: 'fulano@example.com', notifyNewSolicitation: true,
      });
    });
  });

  describe('updateTeamSetting', () => {
    it('bloqueia time que o admin não gerencia', async () => {
      await expect(service.updateTeamSetting(engAdmin, 'DEP_TECNICO_SOLDA', false))
        .rejects.toMatchObject({ statusCode: 403 });
    });
  });

  it('normalizeNotificationEmail rejeita formato inválido', () => {
    expect(() => normalizeNotificationEmail('sem-arroba')).toThrow('E-mail inválido');
    expect(normalizeNotificationEmail('')).toBeNull();
  });
});
