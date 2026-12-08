import { differenceInCalendarDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  SOLICITATION_CLIENT_LABELS,
  type Solicitation,
  type SolicitationClient,
  type WorkflowStageKind,
} from '@/services/solicitation';

export const ALL = 'ALL';

export type DeadlineTone = 'late' | 'today' | 'soon' | 'normal' | 'none';
export type DeadlineFilter = 'ALL' | 'late' | 'today' | 'soon' | 'none';
export type StageFilter = 'ALL' | WorkflowStageKind;
export type StageStatusFilter = 'ALL' | 'PENDING' | 'READY' | 'IN_PROGRESS';

export type ComercialFilterState = {
  query: string;
  client: 'ALL' | SolicitationClient;
  stage: StageFilter;
  stageStatus: StageStatusFilter;
  deadline: DeadlineFilter;
};

export const EMPTY_COMERCIAL_FILTERS: ComercialFilterState = {
  query: '',
  client: ALL,
  stage: ALL,
  stageStatus: ALL,
  deadline: ALL,
};

export const STAGE_STATUS_OPTIONS: StageStatusFilter[] = [
  'PENDING',
  'READY',
  'IN_PROGRESS',
];

export function deadlineInfo(plannedEndAt: string | null | undefined): {
  label: string;
  date: string | null;
  tone: DeadlineTone;
} {
  if (!plannedEndAt) {
    return { label: 'Sem prazo definido', date: null, tone: 'none' };
  }

  const due = new Date(plannedEndAt);
  const date = format(due, 'dd/MM/yyyy', { locale: ptBR });
  const days = differenceInCalendarDays(due, new Date());

  if (days < 0) {
    const late = Math.abs(days);
    return {
      label: `Atrasado há ${late} ${late === 1 ? 'dia' : 'dias'}`,
      date,
      tone: 'late',
    };
  }
  if (days === 0) return { label: 'Vence hoje', date, tone: 'today' };
  if (days === 1) return { label: 'Vence amanhã', date, tone: 'soon' };
  if (days <= 7) {
    return { label: `Vence em ${days} dias`, date, tone: 'soon' };
  }
  return { label: `Vence em ${days} dias`, date, tone: 'normal' };
}

function engineeringStage(solicitation: Solicitation) {
  return solicitation.workflow?.stages.find(
    (stage) => stage.stage === 'ENGENHARIA',
  );
}

function activeStage(solicitation: Solicitation) {
  const stages = [...(solicitation.workflow?.stages ?? [])].sort(
    (a, b) => a.order - b.order,
  );
  return (
    stages.find(
      (stage) =>
        stage.status === 'IN_PROGRESS' ||
        stage.status === 'READY' ||
        stage.status === 'PENDING',
    ) ?? null
  );
}

function matchesQuery(solicitation: Solicitation, query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const client = solicitation.client
    ? SOLICITATION_CLIENT_LABELS[solicitation.client]
    : '';
  const haystack = [
    solicitation.title,
    solicitation.trackingCode,
    solicitation.requesterName,
    solicitation.partNumbers ?? '',
    client,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(needle);
}

function matchesDeadline(
  solicitation: Solicitation,
  deadline: DeadlineFilter,
  mode: 'engineering' | 'board',
) {
  if (deadline === ALL) return true;
  const stage =
    mode === 'engineering'
      ? engineeringStage(solicitation)
      : activeStage(solicitation);
  return deadlineInfo(stage?.plannedEndAt).tone === deadline;
}

export function filterComercialItems(
  items: Solicitation[],
  filters: ComercialFilterState,
  mode: 'engineering' | 'board',
): Solicitation[] {
  return items.filter((solicitation) => {
    if (!matchesQuery(solicitation, filters.query)) return false;
    if (filters.client !== ALL && solicitation.client !== filters.client) {
      return false;
    }
    if (!matchesDeadline(solicitation, filters.deadline, mode)) return false;

    if (mode === 'engineering') {
      if (filters.stageStatus === ALL) return true;
      return engineeringStage(solicitation)?.status === filters.stageStatus;
    }

    if (filters.stage === ALL) return true;
    return solicitation.workflow?.stages.some((stage) => stage.stage === filters.stage
      && ['PENDING', 'READY', 'IN_PROGRESS'].includes(stage.status)) ?? false;
  });
}
