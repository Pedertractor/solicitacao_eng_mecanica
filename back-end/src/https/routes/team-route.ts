import type { FastifyInstance } from 'fastify';
import {
  listTeams,
  updateTeamMember,
  updateTeamSetting,
} from '../controllers/team-controller.js';
import { AREA_ADMIN_ROLES } from '../../auth/access-policy.js';
import { authMiddleware } from '../../middlewares/auth-middleware.js';
import { roleMiddleware } from '../../middlewares/auth-role-middleware.js';

const departmentEnum = [
  'COMERCIAL',
  'PCP',
  'ENG_MECANICA',
  'DESENVOLVIMENTO_PROCESSOS',
  'FERRAMENTARIA',
  'QUALIDADE',
  'AMOSTRA',
  'DEP_TECNICO_SOLDA',
] as const;

const teamMemberSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string' },
    cardNumber: { type: 'string' },
    unit: { type: 'string', enum: ['PEDERTRACTOR', 'TRACTOR'] },
    role: { type: 'string', enum: ['SUPER_ADMIN', 'ADMIN', 'USER'] },
    department: { anyOf: [{ type: 'string', enum: departmentEnum }, { type: 'null' }] },
    active: { type: 'boolean' },
    notificationEmail: { type: ['string', 'null'] },
    notifyNewSolicitation: {
      type: 'boolean',
      description: 'Recebe e-mail quando um novo chamado é criado para o time',
    },
  },
} as const;

const teamSettingSchema = {
  type: 'object',
  properties: {
    department: { type: 'string', enum: departmentEnum },
    notifyNewSolicitation: {
      type: 'boolean',
      description: 'Liga/desliga o e-mail de novo chamado para todo o time',
    },
  },
} as const;

const errorResponseSchema = {
  type: 'object',
  properties: { error: { type: 'string' } },
} as const;

export async function teamRoutes(app: FastifyInstance) {
  const preHandler = [authMiddleware, roleMiddleware(AREA_ADMIN_ROLES)];

  app.get(
    '/',
    {
      preHandler,
      schema: {
        tags: ['teams'],
        summary: 'Listar equipes gerenciáveis',
        description:
          'Lista os times que o administrador gerencia, com membros e configuração do e-mail de novo chamado.',
        security: [{ bearerAuth: [] }],
        response: {
          200: {
            type: 'object',
            properties: {
              teams: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    ...teamSettingSchema.properties,
                    members: { type: 'array', items: teamMemberSchema },
                  },
                },
              },
            },
          },
          403: errorResponseSchema,
        },
      },
    },
    listTeams,
  );

  app.patch(
    '/:department',
    {
      preHandler,
      schema: {
        tags: ['teams'],
        summary: 'Configurar e-mail de novo chamado do time',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['department'],
          properties: { department: { type: 'string', enum: departmentEnum } },
        },
        body: {
          type: 'object',
          required: ['notifyNewSolicitation'],
          properties: { notifyNewSolicitation: { type: 'boolean' } },
        },
        response: {
          200: { type: 'object', properties: { setting: teamSettingSchema } },
          403: errorResponseSchema,
        },
      },
    },
    updateTeamSetting,
  );

  app.patch(
    '/members/:userId',
    {
      preHandler,
      schema: {
        tags: ['teams'],
        summary: 'Atualizar e-mail / aviso de novo chamado de um membro',
        security: [{ bearerAuth: [] }],
        params: {
          type: 'object',
          required: ['userId'],
          properties: { userId: { type: 'string', format: 'uuid' } },
        },
        body: {
          type: 'object',
          properties: {
            notificationEmail: {
              type: ['string', 'null'],
              description: 'Null ou string vazia remove o e-mail (e desliga o aviso).',
            },
            notifyNewSolicitation: { type: 'boolean' },
          },
        },
        response: {
          200: { type: 'object', properties: { member: teamMemberSchema } },
          400: errorResponseSchema,
          403: errorResponseSchema,
          404: errorResponseSchema,
        },
      },
    },
    updateTeamMember,
  );
}
