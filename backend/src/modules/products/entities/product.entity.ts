import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    Index
} from 'typeorm';

@Entity('products')
export class Product {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', unique: true, length: 13 })
    ean!: string;

    @Column({ type: 'varchar', length: 255 })
    description!: string;

    @Column({ type: 'decimal', precision: 10, scale: 2, name: 'averageCost' })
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
