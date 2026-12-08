import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { BellOff, Loader2, Mail, Pencil, Search, UsersRound } from 'lucide-react';
import {
  FilterPanel,
  ListErrorState,
  ListLoadingState,
  PageSectionHeader,
} from '@/components/layout';
import { teamApi, type UpdateTeamMemberPayload } from '@/services/team';
import type { Team, TeamMember, UserDepartment } from '@/types/auth';
import { useAuth } from '@/contexts/useAuth';
import { DEPARTMENT_LABELS, roleLabel } from '@/utils/roles';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { surfaceStyles } from '@/lib/surface-styles';
import { cn } from '@/lib/utils';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TEAMS_KEY = ['teams'] as const;

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

function patchTeams(
  teams: Team[] | undefined,
  update: (team: Team) => Team,
): Team[] | undefined {
  return teams?.map(update);
}

export function TeamsPage() {
  const queryClient = useQueryClient();
  const { user: authUser, refreshUser } = useAuth();
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<TeamMember | null>(null);

  const {
    data: teams = [],
    isLoading,
    isError,
    error,
  } = useQuery({ queryKey: TEAMS_KEY, queryFn: () => teamApi.list() });

  const sortedTeams = useMemo(
    () =>
      [...teams].sort((a, b) =>
        DEPARTMENT_LABELS[a.department].localeCompare(
          DEPARTMENT_LABELS[b.department],
          'pt-BR',
        ),
      ),
    [teams],
  );

  const afterMemberChange = (memberId: string) => {
    void queryClient.invalidateQueries({ queryKey: TEAMS_KEY });
    void queryClient.invalidateQueries({ queryKey: ['users'] });
    if (memberId === authUser?.id) void refreshUser();
  };

  const settingMutation = useMutation({
    mutationFn: (vars: { department: UserDepartment; notify: boolean }) =>
      teamApi.updateSetting(vars.department, vars.notify),
    onMutate: async ({ department, notify }) => {
      await queryClient.cancelQueries({ queryKey: TEAMS_KEY });
      const previous = queryClient.getQueryData<Team[]>(TEAMS_KEY);
      queryClient.setQueryData<Team[]>(TEAMS_KEY, (old) =>
        patchTeams(old, (team) =>
          team.department === department
            ? { ...team, notifyNewSolicitation: notify }
            : team,
        ),
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      queryClient.setQueryData(TEAMS_KEY, ctx?.previous);
    },
    onSuccess: (_data, { department, notify }) => {
      toast.success(
        notify
          ? `E-mail de novo chamado ligado para ${DEPARTMENT_LABELS[department]}.`
          : `E-mail de novo chamado desligado para ${DEPARTMENT_LABELS[department]}.`,
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: TEAMS_KEY });
    },
  });

  const memberMutation = useMutation({
    mutationFn: (vars: { member: TeamMember; payload: UpdateTeamMemberPayload }) =>
      teamApi.updateMember(vars.member.id, vars.payload),
    onMutate: async ({ member, payload }) => {
      await queryClient.cancelQueries({ queryKey: TEAMS_KEY });
      const previous = queryClient.getQueryData<Team[]>(TEAMS_KEY);
      queryClient.setQueryData<Team[]>(TEAMS_KEY, (old) =>
        patchTeams(old, (team) => ({
          ...team,
          members: team.members.map((m) =>
            m.id === member.id ? { ...m, ...payload } as TeamMember : m,
          ),
        })),
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      queryClient.setQueryData(TEAMS_KEY, ctx?.previous);
    },
    onSuccess: (_data, { member, payload }) => {
      if (payload.notificationEmail !== undefined) {
        toast.success(`E-mail de ${member.name} salvo.`);
        setEditing(null);
      }
    },
    onSettled: (_data, _err, { member }) => afterMemberChange(member.id),
  });

  const query = search.trim().toLowerCase();
  const totalMembers = teams.reduce((sum, t) => sum + t.members.length, 0);

  return (
    <div className='space-y-4'>
      <EditEmailDialog
        member={editing}
        saving={memberMutation.isPending}
        onClose={() => setEditing(null)}
        onSave={(member, email) =>
          memberMutation.mutate({
            member,
            payload: { notificationEmail: email },
          })
        }
      />

      <PageSectionHeader
        icon={UsersRound}
        title='Equipes'
        description='Membros de cada time, e-mails e aviso de novo chamado'
        badge={
          !isLoading && !isError
            ? `${totalMembers} ${totalMembers === 1 ? 'membro' : 'membros'}`
            : undefined
        }
      />

      <FilterPanel
        description='Busque membros pelo nome ou e-mail'
        activeCount={query ? 1 : 0}
        onClear={() => setSearch('')}
      >
        <div className='relative max-w-md'>
          <Search className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
          <Input
            type='search'
            placeholder='Procurar por nome ou e-mail...'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={cn(surfaceStyles.field, 'pl-9')}
            aria-label='Procurar membros'
          />
        </div>
      </FilterPanel>

      {isLoading ? (
        <ListLoadingState count={3} heightClass='h-40' />
      ) : isError ? (
        <ListErrorState>
          {error instanceof Error ? error.message : 'Erro ao carregar equipes.'}
        </ListErrorState>
      ) : (
        sortedTeams.map((team) => (
          <TeamCard
            key={team.department}
            team={team}
            query={query}
            onToggleTeam={(notify) =>
              settingMutation.mutate({ department: team.department, notify })
            }
            onToggleMember={(member, notify) =>
              memberMutation.mutate({
                member,
                payload: { notifyNewSolicitation: notify },
              })
            }
            onEditEmail={setEditing}
          />
        ))
      )}
    </div>
  );
}

function TeamCard({
  team,
  query,
  onToggleTeam,
  onToggleMember,
  onEditEmail,
}: {
  team: Team;
  query: string;
  onToggleTeam: (notify: boolean) => void;
  onToggleMember: (member: TeamMember, notify: boolean) => void;
  onEditEmail: (member: TeamMember) => void;
}) {
  const label = DEPARTMENT_LABELS[team.department];
  const teamCheckboxId = `team-notify-${team.department}`;
  const members = query
    ? team.members.filter(
        (m) =>
          m.name.toLowerCase().includes(query) ||
          (m.notificationEmail ?? '').toLowerCase().includes(query),
      )
    : team.members;
  const receiving = team.members.filter(
    (m) => m.active && m.notifyNewSolicitation && m.notificationEmail,
  ).length;

  if (query && members.length === 0) return null;

  return (
    <Card className={cn('gap-0 overflow-hidden py-0', surfaceStyles.card)}>
      <div className='flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 sm:px-5'>
        <div className='min-w-0'>
          <h3 className='text-base font-semibold'>{label}</h3>
          <p className='text-xs text-muted-foreground'>
            {team.members.length}{' '}
            {team.members.length === 1 ? 'membro' : 'membros'} ·{' '}
            {team.notifyNewSolicitation
              ? `${receiving} ${receiving === 1 ? 'recebe' : 'recebem'} e-mail de novo chamado`
              : 'Ninguém deste time recebe e-mail de novo chamado'}
          </p>
        </div>
        <label
          htmlFor={teamCheckboxId}
          className='flex cursor-pointer items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-sm font-medium'
        >
          <Checkbox
            id={teamCheckboxId}
            checked={team.notifyNewSolicitation}
            onCheckedChange={(v) => onToggleTeam(v === true)}
          />
          Enviar e-mail de novo chamado para este time
        </label>
      </div>

      {members.length === 0 ? (
        <p className='p-6 text-center text-sm text-muted-foreground'>
          Nenhum membro aprovado neste time.
        </p>
      ) : (
        <>
          <div className='hidden md:block'>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cartão / Unidade</TableHead>
                  <TableHead>Função</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead className='w-44 text-center'>
                    Recebe novo chamado
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {members.map((member) => (
                  <TableRow
                    key={member.id}
                    className={member.active ? undefined : 'opacity-60'}
                  >
                    <TableCell>
                      <MemberName member={member} />
                    </TableCell>
                    <TableCell className='text-sm'>
                      {member.cardNumber}
                      <span className='text-muted-foreground'> · {member.unit}</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant={member.role === 'USER' ? 'outline' : 'secondary'}>
                        {roleLabel(member.role, member.department)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <MemberEmail member={member} onEdit={onEditEmail} />
                    </TableCell>
                    <TableCell className='text-center'>
                      <MemberNotifyCheckbox
                        member={member}
                        teamEnabled={team.notifyNewSolicitation}
                        onToggle={onToggleMember}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className='divide-y md:hidden'>
            {members.map((member) => (
              <div
                key={member.id}
                className={cn('space-y-3 p-4', !member.active && 'opacity-60')}
              >
                <div className='flex items-start justify-between gap-2'>
                  <MemberName member={member} />
                  <MemberNotifyCheckbox
                    member={member}
                    teamEnabled={team.notifyNewSolicitation}
                    onToggle={onToggleMember}
                    withLabel
                  />
                </div>
                <div className='flex flex-wrap items-center gap-2 text-xs text-muted-foreground'>
                  <Badge variant={member.role === 'USER' ? 'outline' : 'secondary'}>
                    {roleLabel(member.role, member.department)}
                  </Badge>
                  Cartão {member.cardNumber} · {member.unit}
                </div>
                <MemberEmail member={member} onEdit={onEditEmail} />
              </div>
            ))}
          </div>
        </>
      )}
    </Card>
  );
}

function MemberName({ member }: { member: TeamMember }) {
  return (
    <div className='flex min-w-0 items-center gap-2.5'>
      <div
        className='flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground'
        aria-hidden
      >
        {getInitials(member.name)}
      </div>
      <div className='min-w-0'>
        <p className='truncate text-sm font-medium'>{member.name}</p>
        {!member.active ? (
          <p className='text-xs text-muted-foreground'>Inativo</p>
        ) : null}
      </div>
    </div>
  );
}

function MemberEmail({
  member,
  onEdit,
}: {
  member: TeamMember;
  onEdit: (member: TeamMember) => void;
}) {
  return (
    <div className='flex min-w-0 items-center gap-1.5'>
      {member.notificationEmail ? (
        <span className='truncate text-sm'>{member.notificationEmail}</span>
      ) : (
        <span className='text-sm text-muted-foreground'>Sem e-mail</span>
      )}
      <Button
        type='button'
        variant='ghost'
        size='icon'
        className='size-7 shrink-0'
        onClick={() => onEdit(member)}
        aria-label={
          member.notificationEmail
            ? `Editar e-mail de ${member.name}`
            : `Adicionar e-mail de ${member.name}`
        }
      >
        {member.notificationEmail ? (
          <Pencil className='size-3.5' />
        ) : (
          <Mail className='size-3.5' />
        )}
      </Button>
    </div>
  );
}

function MemberNotifyCheckbox({
  member,
  teamEnabled,
  onToggle,
  withLabel = false,
}: {
  member: TeamMember;
  teamEnabled: boolean;
  onToggle: (member: TeamMember, notify: boolean) => void;
  withLabel?: boolean;
}) {
  const reason = !teamEnabled
    ? 'Aviso desligado para o time'
    : !member.notificationEmail
      ? 'Cadastre um e-mail primeiro'
      : !member.active
        ? 'Usuário inativo'
        : null;
  const id = `member-notify-${member.id}`;

  return (
    <div
      className='inline-flex items-center gap-2'
      title={reason ?? undefined}
    >
      {!teamEnabled ? (
        <BellOff className='size-3.5 text-muted-foreground' aria-hidden />
      ) : null}
      <Checkbox
        id={id}
        checked={teamEnabled && member.notifyNewSolicitation}
        disabled={reason !== null}
        onCheckedChange={(v) => onToggle(member, v === true)}
        aria-label={`${member.name} recebe e-mail de novo chamado`}
      />
      {withLabel ? (
        <Label htmlFor={id} className='text-xs font-normal'>
          Recebe novo chamado
        </Label>
      ) : null}
    </div>
  );
}

function EditEmailDialog({
  member,
  saving,
  onClose,
  onSave,
}: {
  member: TeamMember | null;
  saving: boolean;
  onClose: () => void;
  onSave: (member: TeamMember, email: string | null) => void;
}) {
  return (
    <Dialog open={member !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        {member ? (
          <EditEmailForm
            key={member.id}
            member={member}
            saving={saving}
            onClose={onClose}
            onSave={onSave}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function EditEmailForm({
  member,
  saving,
  onClose,
  onSave,
}: {
  member: TeamMember;
  saving: boolean;
  onClose: () => void;
  onSave: (member: TeamMember, email: string | null) => void;
}) {
  const [email, setEmail] = useState(member.notificationEmail ?? '');
  const [error, setError] = useState<string | null>(null);
  const trimmed = email.trim().toLowerCase();
  const isDirty = trimmed !== (member.notificationEmail ?? '').toLowerCase();

  return (
    <form
      className='space-y-4'
      onSubmit={(e) => {
        e.preventDefault();
        if (trimmed && !EMAIL_PATTERN.test(trimmed)) {
          setError('E-mail inválido.');
          return;
        }
        onSave(member, trimmed || null);
      }}
    >
      <DialogHeader>
        <DialogTitle>E-mail de {member.name}</DialogTitle>
        <DialogDescription>
          Usado para avisar sobre novos chamados do time. Deixe em branco para
          remover. Sem e-mail, o aviso é desligado.
        </DialogDescription>
      </DialogHeader>
      <div className='grid gap-2'>
        <Label htmlFor='team-member-email'>E-mail</Label>
        <Input
          id='team-member-email'
          type='email'
          autoComplete='off'
          placeholder='nome@empresa.com'
          className={surfaceStyles.field}
          value={email}
          onChange={(e) => {
            setError(null);
            setEmail(e.target.value);
          }}
          aria-invalid={!!error}
          autoFocus
        />
        {error ? <p className='text-sm text-destructive'>{error}</p> : null}
      </div>
      <DialogFooter>
        <Button type='button' variant='outline' onClick={onClose}>
          Cancelar
        </Button>
        <Button type='submit' disabled={saving || !isDirty}>
          {saving ? (
            <>
              <Loader2 className='mr-2 size-4 animate-spin' />
              Salvando…
            </>
          ) : (
            'Salvar'
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}
