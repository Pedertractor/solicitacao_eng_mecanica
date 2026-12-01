import { env } from '../env/index.js';

export type OrionEventBody = {
  userId: string;
  userName?: string;
  cardNumberUser?: string;
  metadata?: Record<string, unknown>;
};

/**
 * Registra um evento de usuário no Orion (painel de autenticação/atividade).
 * Nunca lança: falhas do Orion são apenas logadas para não afetar a rota.
 * Desativado quando ORION_URL ou ORION_APP_TOKEN não estão configurados.
 */
export async function notifyOrion(body: OrionEventBody): Promise<void> {
  if (!env.ORION_URL || !env.ORION_APP_TOKEN) {
    return;
  }

  if (!body.userId) {
    return;
  }

  try {
    const res = await fetch(env.ORION_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.ORION_APP_TOKEN}`,
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      console.error('[orion]', res.status, err);
    }
  } catch (error) {
    console.error('[orion]', error);
  }
}
