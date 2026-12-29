import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    Index,
    Unique,
} from 'typeorm';

/** O driver do PostgreSQL devolve decimal como texto. */
const decimalAsNumber = { to: (value: number) => value, from: (value: string) => Number(value) };

/**
 * Produto do catálogo de uma empresa.
 *
 * O catálogo não é compartilhado: custo médio e curva ABC são dados de cada
 * empresa. O mesmo EAN pode existir em empresas diferentes.
 */
@Entity('products')
@Unique('UQ_products_tenant_ean', ['tenantId', 'ean'])
export class Product {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'uuid', name: 'tenant_id' })
    tenantId!: string;

    @Column({ type: 'varchar', length: 13 })
    ean!: string;

    @Column({ type: 'varchar', length: 255 })
    description!: string;

    @Column({ type: 'decimal', precision: 10, scale: 2, name: 'averageCost', transformer: decimalAsNumber })
    averageCost!: number;

    @Index()
    @Column({
        type: 'varchar',
        length: 1,
        name: 'stockCurve'
    })
    stockCurve!: 'A' | 'B' | 'C';

    @Column({ type: 'int', nullable: true, name: 'units_per_package' })
    unitsPerPackage?: number | null;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;

    @DeleteDateColumn()
    deletedAt?: Date;
}
