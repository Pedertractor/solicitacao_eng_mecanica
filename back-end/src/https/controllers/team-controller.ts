import z from 'zod';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { actorFromSession } from '../../auth/access-policy.js';
import { TeamService } from '../../services/team-service.js';
import { $Enums } from '../../generated/prisma/client.js';

export async function listTeams(request: FastifyRequest, reply: FastifyReply) {
  const teams = await new TeamService().listTeams(actorFromSession(request.user));
  return reply.status(200).send({ teams });
}

export async function updateTeamSetting(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { department } = z
    .object({ department: z.enum($Enums.UserDepartment) })
    .parse(request.params);
  const { notifyNewSolicitation } = z
    .object({ notifyNewSolicitation: z.boolean() })
    .parse(request.body);

  const setting = await new TeamService().updateTeamSetting(
    actorFromSession(request.user),
    department,
    notifyNewSolicitation,
  );
  return reply.status(200).send({ setting });
}

export async function updateTeamMember(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { userId } = z.object({ userId: z.uuid() }).parse(request.params);
  const body = z
    .object({
      // Formato validado em TeamService (após trim/lowercase).
      notificationEmail: z.string().max(254).nullable().optional(),
      notifyNewSolicitation: z.boolean().optional(),
    })
    .refine(
      (value) =>
        value.notificationEmail !== undefined ||
        value.notifyNewSolicitation !== undefined,
      { message: 'Nada para atualizar' },
    )
    .parse(request.body);

  const member = await new TeamService().updateMember(
    actorFromSession(request.user),
    userId,
    body,
  );
  return reply.status(200).send({ member });
}
