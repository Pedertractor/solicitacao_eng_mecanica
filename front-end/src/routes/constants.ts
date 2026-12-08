/**
 * Constantes de rotas. Arquivo separado para evitar dependência circular
 * (config/sidebar e outros podem importar ROUTES sem carregar o router).
 */
export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  SOLICITACAO: '/solicitacao',
  SOLICITACAO_ACOMPANHAR: '/solicitacao/acompanhar/:trackingCode',
  CADASTRO: '/cadastro',
  SOLICITACOES: '/solicitacoes',
  INDICADORES: '/indicadores',
  SOLICITACAO_DETALHE: '/solicitacoes/:id',
  WORKFLOW: '/workflow',
  AMOSTRAS_PROTOTIPOS: '/amostras-prototipos',
  RASTREIO: '/rastreio',
  USUARIOS: '/usuarios',
  USUARIOS_SOLICITACOES: '/usuarios/solicitacoes',
  USUARIOS_EQUIPES: '/usuarios/equipes',
  USUARIOS_NOVO: '/usuarios/novo',
  PERFIL: '/perfil',
  NOT_FOUND: '*',
} as const;

export function solicitationDetailPath(id: string) {
  return `/solicitacoes/${id}`;
}

export function solicitationTrackPath(trackingCode: string) {
  return `/solicitacao/acompanhar/${encodeURIComponent(trackingCode)}`;
}
