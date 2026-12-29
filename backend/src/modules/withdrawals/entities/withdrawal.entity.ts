import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    ManyToOne,
    JoinColumn,
    Index
} from 'typeorm';
import { Batch } from '../../products/entities/batch.entity';

@Entity('withdrawals')
export class Withdrawal {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'uuid', name: 'batchId' })
    batchId!: string;

    @ManyToOne(() => Batch)
    @JoinColumn({ name: 'batchId' })
    batch!: Batch;

    @Column({ type: 'int', name: 'withdrawnQuantity' })
    withdrawnQuantity!: number;

    @Index()
    @Column({ type: 'date', name: 'withdrawnDate' })
    withdrawnDate!: string; // yyyy-MM-dd

    @Column({ type: 'varchar', length: 100, name: 'withdrawnBy' })
    withdrawnBy!: string;

    @Column({ type: 'varchar', length: 50 })
    reason!: string;

    // Campos de retorno (nullable)
    @Column({ type: 'date', nullable: true, name: 'returnedDate' })
    returnedDate?: string;

    @Column({ type: 'int', nullable: true, name: 'returnedQuantity' })
    returnedQuantity?: number;

    @Column({ type: 'varchar', length: 100, nullable: true, name: 'returnedBy' })
    returnedBy?: string;

    @Column({ type: 'varchar', length: 255, nullable: true, name: 'returnReason' })
    returnReason?: string;

    @Index()
    @Column({
        type: 'varchar',
        length: 20,
        default: 'withdrawn'
    })
    status!: 'withdrawn' | 'returned' | 'discarded';

    // Multi-tenant fields (adicionados na Fase 1)
    @Index()
    @Column({ type: 'uuid', name: 'tenant_id' })
    tenantId!: string;

    @Index()
    @Column({ type: 'uuid', name: 'store_id' })
    storeId!: string;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;

    @DeleteDateColumn({ name: 'deleted_at' })
    deletedAt?: Date;
}
