/**
 * User Management Page
 * 
 * Página para gestores gerenciarem usuários do sistema.
 */

import { useState, useEffect } from 'react';
import { useAuth, UserRole } from '../contexts/AuthContext';
import AppLayout from '../components/layout/AppLayout';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Label } from '@/shared/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/shared/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/shared/ui/table';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/shared/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';
import { Badge } from '@/shared/ui/badge';
import { Users, Plus, Pencil, UserCheck, UserX, Loader2, Search, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { FetchHttpClient } from '@/infrastructure/http/FetchHttpClient';
import { AuthenticatedHttpClient } from '@/infrastructure/http/AuthenticatedHttpClient';
import { Store, StoreService } from '../../application/services/StoreService';

interface User {
    id: string;
    name: string;
    cpf: string | null;
    matricula?: string | null;
    role: UserRole;
    roleLabel: string;
    active: boolean;
    createdAt: string;
    storeId?: string | null;
}

const allRoleOptions = [
    { value: 'employee', label: 'Colaborador' },
    { value: 'store_manager', label: 'Gerente de Loja' },
    { value: 'supervisor', label: 'Supervisor' },
];

const UserManagement = () => {
    const { token, isAdmin } = useAuth();

    // A API recusa outros perfis para o gerente; a tela só mostra o que ele pode escolher
    const roleOptions = isAdmin() ? allRoleOptions : allRoleOptions.filter((option) => option.value === 'employee');
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [formData, setFormData] = useState({
        name: '',
        cpf: '',
        matricula: '',
        password: '',
        role: 'employee' as UserRole,
        storeId: '' as string,
    });
    const [stores, setStores] = useState<Store[]>([]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState('');

    // HTTP Client com autenticação JWT
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';
    const httpClient = new AuthenticatedHttpClient(
        new FetchHttpClient(API_BASE_URL),
        () => localStorage.getItem('datacheck_token')
    );

    const storeService = new StoreService(httpClient);

    const fetchUsers = async () => {
        try {
            const response = await httpClient.request<{ success: boolean; data: User[] }>({
                method: 'GET',
                url: '/users'
            });
            if (response.data.success) {
                setUsers(response.data.data);
            }
        } catch (err) {
            console.error('Erro ao carregar usuários:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
        loadStores();
    }, [token]);

    const loadStores = async () => {
        try {
            const data = await storeService.list();
            setStores(data);
        } catch (error) {
            console.error('Erro ao carregar lojas:', error);
        }
    };

    const formatCpf = (value: string | null | undefined) => {
        if (!value) return '';
        const numbers = value.replace(/\D/g, '');
        if (numbers.length <= 3) return numbers;
        if (numbers.length <= 6) return `${numbers.slice(0, 3)}.${numbers.slice(3)}`;
        if (numbers.length <= 9) return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6)}`;
        return `${numbers.slice(0, 3)}.${numbers.slice(3, 6)}.${numbers.slice(6, 9)}-${numbers.slice(9, 11)}`;
    };

    const handleOpenModal = (user?: User) => {
        if (user) {
            setEditingUser(user);
            setFormData({
                name: user.name,
                cpf: formatCpf(user.cpf),
                matricula: user.matricula || '',
                password: '',
                role: user.role,
                storeId: user.storeId || '',
            });
        } else {
            setEditingUser(null);
            setFormData({ name: '', cpf: '', matricula: '', password: '', role: 'employee', storeId: '' });
        }
        setError('');
        setIsModalOpen(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError('');

        // Validação Frontend: CPF OU Matrícula obrigatório
        if (!formData.cpf && !formData.matricula) {
            setError('É obrigatório informar o CPF ou a Matrícula.');
            setIsSubmitting(false);
            return;
        }

        try {
            const url = editingUser
                ? `/users/${editingUser.id}`
                : `/users`;

            const body = editingUser
                ? {
                    name: formData.name,
                    role: formData.role,
                    matricula: formData.matricula || undefined,
                    ...(formData.password && { newPassword: formData.password }),
                    storeId: formData.storeId || undefined,
                }
                : {
                    name: formData.name,
                    cpf: formData.cpf.replace(/\D/g, '') || undefined,
                    matricula: formData.matricula || undefined,
                    password: formData.password,
                    role: formData.role,
                    storeId: formData.storeId || undefined,
                };

            await httpClient.request({
                method: editingUser ? 'PATCH' : 'POST',
                url,
                body,
            });

            setIsModalOpen(false);
            fetchUsers();
        } catch (err: any) {
            setError(err.message || 'Erro ao salvar usuário');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleToggleActive = async (user: User) => {
        try {
            await httpClient.request({
                method: 'PATCH',
                url: `/users/${user.id}`,
                body: { active: !user.active },
            });
            fetchUsers();
        } catch (err) {
            console.error('Erro ao alterar status:', err);
        }
    };

    const handleDeleteUser = async (user: User) => {
        if (!window.confirm(`Tem certeza que deseja excluir permanentemente o usuário ${user.name}? Esta ação não pode ser desfeita.`)) {
            return;
        }

        try {
            await httpClient.request({
                method: 'DELETE',
                url: `/users/${user.id}`,
            });
            fetchUsers();
        } catch (err: any) {
            console.error('Erro ao excluir usuário:', err);
            setError(err.message || 'Erro ao excluir usuário');
            // Timeout para limpar erro após 5 segundos
            setTimeout(() => setError(''), 5000);
        }
    };

    const searchDigits = searchTerm.replace(/\D/g, '');
    const filteredUsers = users.filter(
        (user) =>
            user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (!!searchDigits && !!user.cpf?.includes(searchDigits))
    );

    const getRoleBadgeVariant = (role: UserRole) => {
        switch (role) {
            case 'supervisor':
                return 'default';
            case 'store_manager':
                return 'secondary';
            default:
                return 'outline';
        }
    };

    return (
        <AppLayout title="Gerenciar Usuários">
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                            <Users className="w-6 h-6" />
                            Gerenciamento de Usuários
                        </h1>
                        <p className="text-muted-foreground">
                            Cadastre e gerencie usuários do sistema
                        </p>
                    </div>
                    <Button onClick={() => handleOpenModal()} className="gap-2">
                        <Plus className="w-4 h-4" />
                        Novo Usuário
                    </Button>
                </div>

                {/* Search */}
                <Card>
                    <CardContent className="pt-6">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                            <Input
                                placeholder="Buscar por nome ou CPF..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Users Table */}
                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">
                            Usuários ({filteredUsers.length})
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {isLoading ? (
                            <div className="flex justify-center py-8">
                                <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
                            </div>
                        ) : (
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Nome</TableHead>
                                        <TableHead>Matrícula</TableHead>
                                        <TableHead>CPF</TableHead>
                                        <TableHead>Perfil</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Cadastrado em</TableHead>
                                        <TableHead className="text-right">Ações</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {filteredUsers.map((user) => (
                                        <TableRow key={user.id}>
                                            <TableCell className="font-medium">{user.name}</TableCell>
                                            <TableCell>{user.matricula || '-'}</TableCell>
                                            <TableCell>{formatCpf(user.cpf)}</TableCell>
                                            <TableCell>
                                                <Badge variant={getRoleBadgeVariant(user.role)}>
                                                    {user.roleLabel}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={user.active ? 'default' : 'destructive'}>
                                                    {user.active ? 'Ativo' : 'Inativo'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                {format(new Date(user.createdAt), "dd/MM/yyyy", { locale: ptBR })}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleOpenModal(user)}
                                                    >
                                                        <Pencil className="w-4 h-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleToggleActive(user)}
                                                    >
                                                        {user.active ? (
                                                            <UserX className="w-4 h-4 text-destructive" />
                                                        ) : (
                                                            <UserCheck className="w-4 h-4 text-green-500" />
                                                        )}
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDeleteUser(user)}
                                                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                                        title="Excluir Permanentemente"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Modal Criar/Editar */}
            <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>
                            {editingUser ? 'Editar Usuário' : 'Novo Usuário'}
                        </DialogTitle>
                        <DialogDescription>
                            {editingUser
                                ? 'Atualize as informações do usuário'
                                : 'Preencha os dados para criar um novo usuário'}
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit} className="space-y-4">
                        {error && (
                            <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                                {error}
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="name">Nome completo</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                required
                            />
                        </div>



                        <div className="space-y-2">
                            <Label htmlFor="matricula">Matrícula (Opcional)</Label>
                            <Input
                                id="matricula"
                                value={formData.matricula}
                                onChange={(e) => setFormData({ ...formData, matricula: e.target.value })}
                                placeholder="Digite a matrícula"
                            />
                        </div>

                        {!editingUser && (
                            <div className="space-y-2">
                                <Label htmlFor="cpf">CPF</Label>
                                <Input
                                    id="cpf"
                                    value={formData.cpf}
                                    onChange={(e) => {
                                        const formatted = formatCpf(e.target.value);
                                        if (formatted.length <= 14) {
                                            setFormData({ ...formData, cpf: formatted });
                                        }
                                    }}
                                    placeholder="000.000.000-00"
                                />
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="password">
                                {editingUser ? 'Nova senha (deixe em branco para manter)' : 'Senha'}
                            </Label>
                            <Input
                                id="password"
                                type="password"
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                required={!editingUser}
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="role">Perfil</Label>
                            <Select
                                value={formData.role}
                                onValueChange={(value) => setFormData({ ...formData, role: value as UserRole })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {roleOptions.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {formData.role !== 'supervisor' && (
                            <div className="space-y-2">
                                <Label htmlFor="store">Loja</Label>
                                <Select
                                    value={formData.storeId}
                                    onValueChange={(value) => setFormData({ ...formData, storeId: value })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Selecione a loja" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {stores.map((store) => (
                                            <SelectItem key={store.id} value={store.id}>
                                                {store.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={isSubmitting}>
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                        Salvando...
                                    </>
                                ) : (
                                    'Salvar'
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout >
    );
};

export default UserManagement;
