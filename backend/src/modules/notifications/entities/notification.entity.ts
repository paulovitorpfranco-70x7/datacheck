import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn
} from 'typeorm';
import { UserOrmEntity } from '../../../infrastructure/auth/persistence/user.orm-entity';

@Entity('notifications')
export class Notification {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'uuid', name: 'tenant_id' })
    tenantId!: string;

    @Column({ type: 'uuid', name: 'user_id', nullable: true })
    userId!: string | null;

    // Relacionamento opcional se quisermos join
    @ManyToOne(() => UserOrmEntity)
    @JoinColumn({ name: 'user_id' })
    user!: UserOrmEntity;

    @Column({ type: 'varchar', length: 255 })
    title!: string;

    @Column({ type: 'text' })
    message!: string;

    @Column({ type: 'boolean', default: false, name: 'is_read' })
    isRead!: boolean;

    @Column({ type: 'enum', enum: ['expired', 'warning', 'info'], default: 'info' })
    type!: 'expired' | 'warning' | 'info';

    @Column({ type: 'jsonb', nullable: true })
    metadata?: Record<string, unknown>; // Para guardar batchId, productId etc

    @CreateDateColumn({ name: 'created_at' })
    createdAt!: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt!: Date;
}
