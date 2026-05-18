import { Shield, BarChart3, Eye, Lock } from 'lucide-react'
import { Card, CardHeader, Badge, SectionHeader } from '@/components/ui'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Usuários' }

const MOCK_USERS = [
  { id: '1', name: 'Admin IFAL DataHub', email: 'admin@ifal.edu.br',   role: 'admin',   lastLogin: '2026-05-14T12:30:00Z', active: true  },
  { id: '2', name: 'Maria Santos',       email: 'maria@ifal.edu.br',   role: 'analyst', lastLogin: '2026-05-14T09:15:00Z', active: true  },
  { id: '3', name: 'João Ferreira',      email: 'joao@ifal.edu.br',    role: 'viewer',  lastLogin: '2026-05-13T17:42:00Z', active: true  },
  { id: '4', name: 'Ana Rodrigues',      email: 'ana@ifal.edu.br',     role: 'analyst', lastLogin: '2026-05-12T08:00:00Z', active: false },
]

const ROLE_CONFIG = {
  admin:   { label: 'Administrador', icon: Shield,    variant: 'danger'  as const },
  analyst: { label: 'Analista',      icon: BarChart3, variant: 'info'    as const },
  viewer:  { label: 'Visualizador',  icon: Eye,       variant: 'default' as const },
}

export default function UsuariosPage() {
  const counts = {
    admin:   MOCK_USERS.filter((u) => u.role === 'admin').length,
    analyst: MOCK_USERS.filter((u) => u.role === 'analyst').length,
    viewer:  MOCK_USERS.filter((u) => u.role === 'viewer').length,
  }

  return (
    <div className="mx-auto max-w-screen-lg space-y-5">
      <SectionHeader
        title="Usuários"
        subtitle="Gerenciamento de acesso e permissões"
      />

      {/* Role summary */}
      <div className="grid grid-cols-3 gap-3">
        {(Object.entries(ROLE_CONFIG) as [keyof typeof ROLE_CONFIG, typeof ROLE_CONFIG[keyof typeof ROLE_CONFIG]][]).map(([role, cfg]) => {
          const IconComponent = cfg.icon
          return (
            <Card key={role} className="flex items-center gap-3 p-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-panel">
                <IconComponent size={15} className="text-secondary" />
              </div>
              <div>
                <p className="text-xs font-medium text-primary">{cfg.label}</p>
                <p className="text-2xs text-tertiary">{counts[role]} usuário{counts[role] !== 1 ? 's' : ''}</p>
              </div>
            </Card>
          )
        })}
      </div>

      {/* Users table */}
      <Card>
        <CardHeader title="Todos os usuários" badge={<Badge variant="default">{MOCK_USERS.length}</Badge>} />
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-surface-border bg-surface-panel">
                {['Usuário', 'E-mail', 'Papel', 'Último acesso', 'Status'].map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left text-2xs font-semibold uppercase tracking-wide text-tertiary">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {MOCK_USERS.map((user) => {
                const roleCfg = ROLE_CONFIG[user.role as keyof typeof ROLE_CONFIG]
                const RoleIcon = roleCfg.icon
                return (
                  <tr key={user.id} className="transition-colors hover:bg-surface-panel">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-brand text-2xs font-semibold text-white">
                          {user.name.charAt(0)}
                        </div>
                        <span className="text-xs font-medium text-primary">{user.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-secondary">{user.email}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        <RoleIcon size={12} className="text-tertiary" />
                        <Badge variant={roleCfg.variant}>{roleCfg.label}</Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-secondary">
                        {new Date(user.lastLogin).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={user.active ? 'brand' : 'default'} dot>
                        {user.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Auth info */}
      <Card className="p-4">
        <div className="mb-3 flex items-center gap-2">
          <Lock size={14} className="text-brand" />
          <p className="text-sm font-semibold text-primary">Autenticação</p>
        </div>
        <div className="grid grid-cols-1 gap-2 text-xs text-secondary sm:grid-cols-3">
          <div className="rounded-lg bg-surface-panel p-3">
            <p className="font-medium text-primary">JWT + Refresh Token</p>
            <p className="mt-1 text-tertiary">Access: 15 min · Refresh: 7 dias</p>
          </div>
          <div className="rounded-lg bg-surface-panel p-3">
            <p className="font-medium text-primary">Argon2id</p>
            <p className="mt-1 text-tertiary">Hash de senhas com salt único</p>
          </div>
          <div className="rounded-lg bg-surface-panel p-3">
            <p className="font-medium text-primary">RBAC</p>
            <p className="mt-1 text-tertiary">admin › analyst › viewer</p>
          </div>
        </div>
        <p className="mt-3 text-2xs text-tertiary">
          ⚠ Autenticação real implementada no backend (NestJS). Esta página exibe dados mockados.
        </p>
      </Card>
    </div>
  )
}
