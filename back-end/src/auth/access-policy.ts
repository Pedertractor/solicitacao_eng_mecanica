import { $Enums, type Prisma } from '../generated/prisma/client.js';

export type AccessActor = {
  id: string;
  role: $Enums.UserRole;
  department: $Enums.UserDepartment | null;
  cardNumber: string;
  unit: $Enums.Unit;
};

/** Roles allowed through Fastify roleMiddleware for solicitation admin routes. */
export const AREA_ADMIN_ROLES: $Enums.UserRole[] = [
  $Enums.UserRole.SUPER_ADMIN,
  $Enums.UserRole.ADMIN,
];

const PROCESSOS_ORG_DEPARTMENTS: $Enums.UserDepartment[] = [
  $Enums.UserDepartment.DESENVOLVIMENTO_PROCESSOS,
  $Enums.UserDepartment.FERRAMENTARIA,
  $Enums.UserDepartment.QUALIDADE,
  $Enums.UserDepartment.AMOSTRA,
  $Enums.UserDepartment.COMERCIAL,
  $Enums.UserDepartment.PCP,
];

export function isSuperAdmin(role: $Enums.UserRole): boolean {
  return role === $Enums.UserRole.SUPER_ADMIN;
}

export function isAreaAdmin(role: $Enums.UserRole): boolean {
  return role === $Enums.UserRole.ADMIN;
}

export function isAdminOf(
  actor: Pick<AccessActor, 'role' | 'department'>,
  department: $Enums.UserDepartment,
): boolean {
  return isAreaAdmin(actor.role) && actor.department === department;
}

/** Admins who manage solicitations for their department (Eng / Processos / Dep. Tec. Solda). */
export function isSolicitationAreaAdmin(
  actor: Pick<AccessActor, 'role' | 'department'>,
): boolean {
  return (
    isAdminOf(actor, $Enums.UserDepartment.ENG_MECANICA) ||
    isAdminOf(actor, $Enums.UserDepartment.DESENVOLVIMENTO_PROCESSOS) ||
    isAdminOf(actor, $Enums.UserDepartment.DEP_TECNICO_SOLDA)
  );
}

/** Areas whose admin manages only users of the same department. */
const SELF_MANAGED_DEPARTMENTS: $Enums.UserDepartment[] = [
  $Enums.UserDepartment.ENG_MECANICA,
  $Enums.UserDepartment.DEP_TECNICO_SOLDA,
];

function selfManagedDepartmentOf(
  actor: Pick<AccessActor, 'role' | 'department'>,
): $Enums.UserDepartment | null {
  if (!isAreaAdmin(actor.role) || !actor.department) return null;
  return SELF_MANAGED_DEPARTMENTS.includes(actor.department) ? actor.department : null;
}

const ALL_DEPARTMENTS = Object.values($Enums.UserDepartment) as $Enums.UserDepartment[];

/** Times (departamentos) cujos membros o ator pode gerenciar. */
export function manageableDepartments(
  actor: Pick<AccessActor, 'role' | 'department'>,
): $Enums.UserDepartment[] {
  if (isSuperAdmin(actor.role)) return [...ALL_DEPARTMENTS];
  if (isAdminOf(actor, $Enums.UserDepartment.DESENVOLVIMENTO_PROCESSOS)) {
    return [...PROCESSOS_ORG_DEPARTMENTS];
  }
  const ownDepartment = selfManagedDepartmentOf(actor);
  return ownDepartment ? [ownDepartment] : [];
}

/** Platform admins who manage users / approvals for an area. */
export function isPlatformAdmin(
  actor: Pick<AccessActor, 'role' | 'department'>,
): boolean {
  return isSuperAdmin(actor.role) || isSolicitationAreaAdmin(actor);
}

export function canManageSolicitations(
  actor: Pick<AccessActor, 'role' | 'department'>,
): boolean {
  return isSuperAdmin(actor.role) || isSolicitationAreaAdmin(actor);
}

export function canManageToolingStage(
  actor: Pick<AccessActor, 'role' | 'department'>,
): boolean {
  return (
    isSuperAdmin(actor.role) ||
    isAdminOf(actor, $Enums.UserDepartment.FERRAMENTARIA)
  );
}

export function canManageSampleStage(
  actor: Pick<AccessActor, 'role' | 'department'>,
): boolean {
  return (
    isSuperAdmin(actor.role) ||
    isAdminOf(actor, $Enums.UserDepartment.AMOSTRA)
  );
}

export function canManageQualityStage(actor: Pick<AccessActor, 'role' | 'department'>): boolean {
  return isSuperAdmin(actor.role) || isAdminOf(actor, $Enums.UserDepartment.QUALIDADE);
}

export function canManagePcpStage(actor: Pick<AccessActor, 'role' | 'department'>): boolean {
  return isSuperAdmin(actor.role) || isAdminOf(actor, $Enums.UserDepartment.PCP);
}

/** Líder de Desenvolvimento de Processos: acompanha só a etapa de Engenharia. */
export function isProcessEngineeringLead(
  actor: Pick<AccessActor, 'role' | 'department'>,
): boolean {
  return isAdminOf(actor, $Enums.UserDepartment.DESENVOLVIMENTO_PROCESSOS);
}

export function visibleWorkflowStages(
  actor: Pick<AccessActor, 'role' | 'department'>,
): $Enums.WorkflowStage[] {
  if (isProcessEngineeringLead(actor)) {
    return [$Enums.WorkflowStage.ENGENHARIA];
  }
  return [
    $Enums.WorkflowStage.ENGENHARIA,
    $Enums.WorkflowStage.PCP_FERRAMENTARIA,
    $Enums.WorkflowStage.FERRAMENTARIA,
    $Enums.WorkflowStage.PCP_AMOSTRA,
    $Enums.WorkflowStage.QUALIDADE,
    $Enums.WorkflowStage.AMOSTRA,
  ];
}

/** Indicadores de pedidos para administradores de Processos e Comercial. */
export function canAccessProcessCharts(
  actor: Pick<AccessActor, 'role' | 'department'>,
): boolean {
  return isAdminOf(actor, $Enums.UserDepartment.DESENVOLVIMENTO_PROCESSOS)
    || isAdminOf(actor, $Enums.UserDepartment.COMERCIAL);
}

export function canAccessWorkflow(
  actor: Pick<AccessActor, 'role' | 'department'>,
): boolean {
  return (
    isSuperAdmin(actor.role) ||
    isAdminOf(actor, $Enums.UserDepartment.COMERCIAL) ||
    isAdminOf(actor, $Enums.UserDepartment.PCP) ||
    isAdminOf(actor, $Enums.UserDepartment.DESENVOLVIMENTO_PROCESSOS) ||
    isAdminOf(actor, $Enums.UserDepartment.FERRAMENTARIA) ||
    isAdminOf(actor, $Enums.UserDepartment.AMOSTRA) ||
    isAdminOf(actor, $Enums.UserDepartment.QUALIDADE)
  );
}

export function isWorkflowOperator(
  actor: Pick<AccessActor, 'role' | 'department'>,
): boolean {
  return (
    isAdminOf(actor, $Enums.UserDepartment.COMERCIAL) ||
    isAdminOf(actor, $Enums.UserDepartment.PCP) ||
    isAdminOf(actor, $Enums.UserDepartment.FERRAMENTARIA) ||
    isAdminOf(actor, $Enums.UserDepartment.AMOSTRA) ||
    isAdminOf(actor, $Enums.UserDepartment.QUALIDADE)
  );
}

export function canManageUser(
  actor: Pick<AccessActor, 'role' | 'department'>,
  target: {
    role: $Enums.UserRole;
    department: $Enums.UserDepartment | null;
  },
): boolean {
  if (isSuperAdmin(actor.role)) return true;
  if (target.role === $Enums.UserRole.SUPER_ADMIN) return false;
  if (!target.department) return false;

  if (isAdminOf(actor, $Enums.UserDepartment.DESENVOLVIMENTO_PROCESSOS)) {
    if (isAdminOf(target, $Enums.UserDepartment.ENG_MECANICA)) return false;
    return PROCESSOS_ORG_DEPARTMENTS.includes(target.department);
  }

  const ownDepartment = selfManagedDepartmentOf(actor);
  if (ownDepartment) {
    return target.department === ownDepartment;
  }

  return false;
}

export function canAssignRole(
  actor: Pick<AccessActor, 'role' | 'department'>,
  nextRole: $Enums.UserRole,
): boolean {
  if (isSuperAdmin(actor.role)) return true;

  if (selfManagedDepartmentOf(actor)) {
    return (
      nextRole === $Enums.UserRole.USER || nextRole === $Enums.UserRole.ADMIN
    );
  }

  if (isAdminOf(actor, $Enums.UserDepartment.DESENVOLVIMENTO_PROCESSOS)) {
    return (
      nextRole === $Enums.UserRole.USER ||
      nextRole === $Enums.UserRole.ADMIN
    );
  }

  return false;
}

export function canAssignDepartment(
  actor: Pick<AccessActor, 'role' | 'department'>,
  role: $Enums.UserRole,
  department: $Enums.UserDepartment | null,
): boolean {
  if (role === $Enums.UserRole.SUPER_ADMIN) {
    return isSuperAdmin(actor.role) && department === null;
  }
  if (department === null) return false;

  if (isSuperAdmin(actor.role)) return true;

  const ownDepartment = selfManagedDepartmentOf(actor);
  if (ownDepartment) {
    return department === ownDepartment;
  }

  if (isAdminOf(actor, $Enums.UserDepartment.DESENVOLVIMENTO_PROCESSOS)) {
    return PROCESSOS_ORG_DEPARTMENTS.includes(department);
  }

  return false;
}

export function departmentForAssignedRole(
  role: $Enums.UserRole,
  current: $Enums.UserDepartment | null,
  explicit?: $Enums.UserDepartment,
): $Enums.UserDepartment | null {
  if (role === $Enums.UserRole.SUPER_ADMIN) {
    return null;
  }
  if (role === $Enums.UserRole.ADMIN && explicit) {
    return explicit;
  }
  return explicit ?? current;
}

export function canAccessProductionTracking(actor: Pick<AccessActor, 'role' | 'department'>): boolean {
  return isAdminOf(actor, 'COMERCIAL') || actor.role === 'SUPER_ADMIN'
    || (actor.role === 'ADMIN' && actor.department === 'DESENVOLVIMENTO_PROCESSOS');
}

function comercialWorkflowScope(
  actor: Pick<AccessActor, 'role' | 'department'>,
): Prisma.SolicitationWhereInput {
  const base: Prisma.SolicitationWhereInput = {
    department: isAdminOf(actor, 'COMERCIAL') || isAdminOf(actor, 'FERRAMENTARIA')
      ? { in: ['DESENVOLVIMENTO_PROCESSOS', 'FERRAMENTARIA'] }
      : $Enums.UserDepartment.DESENVOLVIMENTO_PROCESSOS,
    processInstructionRequester: 'Comercial',
    workflowStages: { some: {} },
  };

  if (isAdminOf(actor, $Enums.UserDepartment.FERRAMENTARIA)) {
    return {
      ...base,
      workflowStages: {
        some: { stage: $Enums.WorkflowStage.FERRAMENTARIA },
      },
    };
  }

  if (isAdminOf(actor, $Enums.UserDepartment.AMOSTRA)) {
    return {
      ...base,
      workflowStages: {
        some: { stage: $Enums.WorkflowStage.AMOSTRA },
      },
    };
  }

  if (isAdminOf(actor, $Enums.UserDepartment.QUALIDADE)) {
    return { ...base, workflowStages: { some: { stage: $Enums.WorkflowStage.QUALIDADE } } };
  }

  return base;
}

export function solicitationScope(
  actor: Pick<AccessActor, 'role' | 'department' | 'cardNumber' | 'unit'>,
): Prisma.SolicitationWhereInput {
  if (isSuperAdmin(actor.role)) return {};

  if (isSolicitationAreaAdmin(actor) && actor.department) {
    return { department: actor.department };
  }

  if (isWorkflowOperator(actor)) {
    return comercialWorkflowScope(actor);
  }

  if (!actor.department) {
    return { id: '__none__' };
  }

  return {
    department: actor.department,
    cardNumber: actor.cardNumber,
    unit: actor.unit,
  };
}

export function canAccessSolicitation(
  actor: Pick<AccessActor, 'role' | 'department' | 'cardNumber' | 'unit'>,
  solicitation: {
    department: $Enums.UserDepartment;
    cardNumber: string;
    unit: $Enums.Unit;
    processInstructionRequester?: string | null;
    workflowStages?: Array<{ stage: $Enums.WorkflowStage }>;
  },
): boolean {
  if (isSuperAdmin(actor.role)) return true;

  if (isWorkflowOperator(actor)) {
    const hasWorkflow = (solicitation.workflowStages?.length ?? 0) > 0;
    if (!hasWorkflow) return false;
    if (
      !(solicitation.department === 'DESENVOLVIMENTO_PROCESSOS'
        || solicitation.department === 'FERRAMENTARIA' && (isAdminOf(actor, 'COMERCIAL') || isAdminOf(actor, 'FERRAMENTARIA'))) ||
      solicitation.processInstructionRequester !== 'Comercial'
    ) {
      return false;
    }
    if (isAdminOf(actor, $Enums.UserDepartment.FERRAMENTARIA)) {
      return solicitation.workflowStages!.some(
        (stage) => stage.stage === $Enums.WorkflowStage.FERRAMENTARIA,
      );
    }
    if (isAdminOf(actor, $Enums.UserDepartment.AMOSTRA)) {
      return solicitation.workflowStages!.some(
        (stage) => stage.stage === $Enums.WorkflowStage.AMOSTRA,
      );
    }
    if (isAdminOf(actor, $Enums.UserDepartment.QUALIDADE)) {
      return solicitation.workflowStages!.some((stage) => stage.stage === $Enums.WorkflowStage.QUALIDADE);
    }
    return true;
  }

  if (!actor.department || solicitation.department !== actor.department) {
    return false;
  }
  if (isSolicitationAreaAdmin(actor)) return true;
  return (
    solicitation.cardNumber === actor.cardNumber &&
    solicitation.unit === actor.unit
  );
}

export function actorFromSession(user: {
  sub: string;
  role: $Enums.UserRole;
  department: $Enums.UserDepartment | null;
  cardNumber: string;
  unit: $Enums.Unit;
}): AccessActor {
  return {
    id: user.sub,
    role: user.role,
    department: user.department,
    cardNumber: user.cardNumber,
    unit: user.unit,
  };
}

export function canDeclineWorkflowStage(actor: Pick<AccessActor, 'role' | 'department'>, stage: $Enums.WorkflowStage): boolean {
  if (isSuperAdmin(actor.role)) return false;
  switch (stage) {
    case 'ENGENHARIA': return isProcessEngineeringLead(actor);
    case 'PCP_FERRAMENTARIA': case 'PCP_AMOSTRA': return canManagePcpStage(actor);
    case 'FERRAMENTARIA': return canManageToolingStage(actor);
    case 'QUALIDADE': return canManageQualityStage(actor);
    case 'AMOSTRA': return canManageSampleStage(actor);
  }
}
