// Employee entity
export interface Employee {
    id: string;
    name: string;
    role: 'employee' | 'manager';
    avatar?: string;
    productsCheckedToday: number;
    productsCheckedWeek: number;
}
