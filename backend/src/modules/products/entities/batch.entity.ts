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
import { Product } from './product.entity';

@Entity('batches')
export class Batch {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 50, nullable: true, name: 'batchNumber' })
    batchNumber!: string | null;

    @Column({ type: 'int' })
    quantity!: number;

    @Index()
    @Column({ type: 'date', name: 'expirationDate' })
    expirationDate!: Date;

    @Column({ type: 'boolean', default: false, name: 'is_external' })
    isExternal!: boolean;

    @Column({ type: 'date', nullable: true, name: 'arrival_date' })
    arrivalDate!: Date | null;

    @Column({ type: 'varchar', nullable: true, name: 'origin_store_name' })
    originStoreName!: string | null;

    @Column({ type: 'uuid', name: 'productId' })
    productId!: string;

    @ManyToOne(() => Product)
    @JoinColumn({ name: 'productId' })
    product!: Product;

    // Multi-tenant fields (adicionados na Fase 1)
    @Index()
    @Column({ type: 'uuid', name: 'tenant_id' })
    tenantId!: string;

    @Index()
    @Column({ type: 'uuid', name: 'store_id' })
    storeId!: string;

    // Campo para isolamento por usuário (colaboradores veem apenas seus dados)
    @Index()
    @Column({ type: 'uuid', name: 'created_by_user_id', nullable: true })
    createdByUserId!: string | null;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;

    @DeleteDateColumn({ name: 'deleted_at' })
    deletedAt?: Date;

    /**
     * DOMAIN LOGIC
     */

    getDaysRemaining(): number {
        const expDate = new Date(this.expirationDate);
        const now = new Date();
        const diffTime = expDate.getTime() - now.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    getStatus(): 'safe' | 'warning' | 'danger' | 'expired' {
        const diffDays = this.getDaysRemaining();
        if (diffDays < 0) return 'expired';
        if (diffDays <= 30) return 'danger';
        if (diffDays <= 90) return 'warning';
        return 'safe';
    }

    isAtRisk(): boolean {
        const diffDays = this.getDaysRemaining();
        const totalUnits = this.product?.unitsPerPackage
            ? this.quantity * this.product.unitsPerPackage
            : this.quantity;

        // Lógica de "embalagem grande": pacotes com muitos comprimidos/unidades
        // que demoram a ser consumidos se o vencimento for curto.
        const descriptionMatch = this.product?.description?.match(/(\d+)\s*(cps|cp|cpr|comp|comprimidos|caps|capsulas|ml|un|unidades)/i);
        const unitsInPackage = descriptionMatch ? parseInt(descriptionMatch[1] as string, 10) : null;
        const isLargePackage = !!(unitsInPackage && unitsInPackage > 30 && diffDays < 30);

        return totalUnits > Math.max(0, diffDays) || isLargePackage;
    }
}
