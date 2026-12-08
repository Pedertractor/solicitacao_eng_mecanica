import type { FastifyInstance } from 'fastify';
import { userRoutes } from './user-route.js';
import { teamRoutes } from './team-route.js';
import { solicitationRoutes } from './solicitation-route.js';
import { kairoRoutes } from './kairo-route.js';
import { ofRoutes } from './of-route.js';
import { kairoWebhookRoutes } from './kairo-webhook-route.js';

export async function mainRoutes(app: FastifyInstance) {
  app.register(kairoWebhookRoutes, { prefix: '/webhooks' });
  app.register(userRoutes, { prefix: '/users' });
  app.register(teamRoutes, { prefix: '/teams' });
  app.register(solicitationRoutes, { prefix: '/solicitations' });
  app.register(kairoRoutes, { prefix: '/me/kairo' });
  app.register(ofRoutes, { prefix: '/of' });
}
