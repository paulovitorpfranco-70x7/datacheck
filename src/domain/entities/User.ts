// User entity - for authentication and authorization
export interface User {
    id: string;
    email: string;
    name: string;
    role: 'employee' | 'manager' | 'admin';
    avatar?: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
