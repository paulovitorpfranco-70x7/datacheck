import { EAN } from '../value-objects/EAN';
import { ProductId } from '../value-objects/ProductId';
import { LotCode } from '../value-objects/LotCode';
import { Quantity } from '../value-objects/Quantity';
import { ExpirationDate } from '../value-objects/ExpirationDate';
import type { ProductStatusType } from '../value-objects/ProductStatus';

/**
 * StockItem Entity (also known as Batch/Lot)
 * Represents a specific batch of products in inventory with expiration tracking.
 * 
 * This is the core domain entity for expiration management.
 * Each stock item represents a specific quantity of a product with a specific expiration date.
 * 
 * Invariants:
 * - Quantity must be >= 0
 * - Expiration date must be valid
 * - EAN must be valid format
 * - Status is DERIVED from days remaining (not stored directly)
 */
export class StockItem {
    private readonly _id: ProductId;
    private readonly _productId: ProductId;
    private readonly _ean: EAN;
    private readonly _lotCode: LotCode | null;
    private readonly _description: string;
    private readonly _quantity: Quantity;
    private readonly _expirationDate: ExpirationDate;
    private readonly _registeredById: string;
    private readonly _registeredBy: string | null;
    private readonly _checkedById: string | null;
    private readonly _checkedBy: string | null;
    private readonly _checkedAt: Date | null;
    private readonly _createdAt: Date;
    private readonly _updatedAt: Date;

    private constructor(props: {
        id: ProductId;
        productId: ProductId;
        ean: EAN;
        lotCode: LotCode | null;
        description: string;
        quantity: Quantity;
        expirationDate: ExpirationDate;
        registeredById: string;
        registeredBy: string | null;
        checkedById: string | null;
        checkedBy: string | null;
        checkedAt: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }) {
        this._id = props.id;
        this._productId = props.productId;
        this._ean = props.ean;
        this._lotCode = props.lotCode;
        this._description = props.description;
        this._quantity = props.quantity;
        this._expirationDate = props.expirationDate;
        this._registeredById = props.registeredById;
        this._registeredBy = props.registeredBy;
        this._checkedById = props.checkedById;
        this._checkedBy = props.checkedBy;
        this._checkedAt = props.checkedAt;
        this._createdAt = props.createdAt;
        this._updatedAt = props.updatedAt;
        Object.freeze(this);
    }

    /**
     * Creates a new StockItem.
     * @throws Error if any invariant is violated
     */
    static create(props: {
        id: string;
        productId: string;
        ean: string;
        lotCode?: string | null;
        description: string;
        quantity: number;
        expirationDate: Date | string;
        registeredById: string;
        registeredBy?: string | null;
        checkedById?: string | null;
        checkedBy?: string | null;
        checkedAt?: Date | null;
        createdAt?: Date;
        updatedAt?: Date;
    }): StockItem {
        const id = ProductId.create(props.id);
        const productId = ProductId.create(props.productId);
        const ean = EAN.createUnchecked(props.ean);
        const lotCode = props.lotCode ? LotCode.create(props.lotCode) : null;
        const quantity = Quantity.create(props.quantity);
        const expirationDate = ExpirationDate.create(props.expirationDate);

        const description = props.description?.trim() ?? '';
        if (description.length === 0) {
            throw new Error('Stock item description cannot be empty');
        }

        const now = new Date();

        return new StockItem({
            id,
            productId,
            ean,
            lotCode,
            description,
            quantity,
            expirationDate,
            registeredById: props.registeredById,
            registeredBy: props.registeredBy ?? null,
            checkedById: props.checkedById ?? null,
            checkedBy: props.checkedBy ?? null,
            checkedAt: props.checkedAt ?? null,
            createdAt: props.createdAt ?? now,
            updatedAt: props.updatedAt ?? now,
        });
    }

    /**
     * Reconstructs entity from persistence data.
     */
    static fromPersistence(props: {
        id: string;
        productId: string;
        ean: string;
        lotCode?: string | null;
        description: string;
        quantity: number;
        expirationDate: Date | string;
        registeredById: string;
        registeredBy?: string | null;
        checkedById?: string | null;
        checkedBy?: string | null;
        checkedAt?: Date | null;
        createdAt: Date;
        updatedAt: Date;
    }): StockItem {
        return StockItem.create(props);
    }

    // Getters
    get id(): ProductId {
        return this._id;
    }

    get productId(): ProductId {
        return this._productId;
    }

    get ean(): EAN {
        return this._ean;
    }

    get lotCode(): LotCode | null {
        return this._lotCode;
    }

    get description(): string {
        return this._description;
    }

    get quantity(): Quantity {
        return this._quantity;
    }

    get expirationDate(): ExpirationDate {
        return this._expirationDate;
    }

    get registeredById(): string {
        return this._registeredById;
    }

    get registeredBy(): string | null {
        return this._registeredBy;
    }

    get checkedById(): string | null {
        return this._checkedById;
    }

    get checkedBy(): string | null {
        return this._checkedBy;
    }

    get checkedAt(): Date | null {
        return this._checkedAt;
    }

    get createdAt(): Date {
        return new Date(this._createdAt.getTime());
    }

    get updatedAt(): Date {
        return new Date(this._updatedAt.getTime());
    }

    // Derived Properties (require reference date for determinism)

    /**
     * Calculates days remaining until expiration.
     * @param referenceDate - The current date (typically "today")
     */
    daysRemaining(referenceDate: Date): number {
        return this._expirationDate.daysFrom(referenceDate);
    }

    /**
     * Checks if item is expired.
     * @param referenceDate - The current date
     */
    isExpired(referenceDate: Date): boolean {
        return this._expirationDate.isExpiredOn(referenceDate);
    }

    /**
     * Calculates status based on days remaining.
     * Uses standard pharmacy thresholds:
     * - >= 120 days: SAFE
     * - >= 46 days: WARNING  
     * - >= 30 days: DANGER
     * - < 30 days: EXPIRED
     * 
     * @param referenceDate - The current date
     */
    calculateStatus(referenceDate: Date): ProductStatusType {
        const days = this.daysRemaining(referenceDate);
        if (days >= 120) return 'safe';
        if (days >= 46) return 'warning';
        if (days >= 30) return 'danger';
        return 'expired';
    }

    /**
     * Checks if item needs attention (warning or worse).
     */
    needsAttention(referenceDate: Date): boolean {
        return this.daysRemaining(referenceDate) < 120;
    }

    /**
     * Checks if item should be withdrawn from sales.
     */
    shouldBeWithdrawn(referenceDate: Date): boolean {
        return this.daysRemaining(referenceDate) < 30;
    }

    /**
     * Checks if item has been checked/verified.
     */
    isChecked(): boolean {
        return this._checkedById !== null;
    }

    /**
     * Checks if quantity is zero.
     */
    isEmpty(): boolean {
        return this._quantity.isZero();
    }

    // Immutable Update Methods

    /**
     * Creates a new StockItem with updated quantity.
     */
    withQuantity(newQuantity: number): StockItem {
        return new StockItem({
            ...this.toInternalProps(),
            quantity: Quantity.create(newQuantity),
            updatedAt: new Date(),
        });
    }

    /**
     * Creates a new StockItem with reduced quantity.
     * @throws Error if result would be negative
     */
    withdrawQuantity(amount: number): StockItem {
        const amountQty = Quantity.create(amount);
        const newQuantity = this._quantity.subtract(amountQty);

        return new StockItem({
            ...this.toInternalProps(),
            quantity: newQuantity,
            updatedAt: new Date(),
        });
    }

    /**
     * Creates a new StockItem with added quantity.
     */
    addQuantity(amount: number): StockItem {
        const amountQty = Quantity.create(amount);
        const newQuantity = this._quantity.add(amountQty);

        return new StockItem({
            ...this.toInternalProps(),
            quantity: newQuantity,
            updatedAt: new Date(),
        });
    }

    /**
     * Creates a new StockItem marked as checked.
     */
    markAsChecked(checkedById: string, checkedBy: string, checkedAt: Date): StockItem {
        return new StockItem({
            ...this.toInternalProps(),
            checkedById,
            checkedBy,
            checkedAt,
            updatedAt: new Date(),
        });
    }

    /**
     * Creates a new StockItem with check cleared.
     */
    clearCheck(): StockItem {
        return new StockItem({
            ...this.toInternalProps(),
            checkedById: null,
            checkedBy: null,
            checkedAt: null,
            updatedAt: new Date(),
        });
    }

    // Comparison

    /**
     * Checks equality with another StockItem (by ID).
     */
    equals(other: StockItem): boolean {
        return this._id.equals(other._id);
    }

    /**
     * Compares expiration dates (for sorting).
     * Returns negative if this expires before other.
     */
    compareExpiration(other: StockItem): number {
        return this._expirationDate.timestamp - other._expirationDate.timestamp;
    }

    // Serialization

    /**
     * Converts to plain object for serialization/API compatibility.
     * @param referenceDate - The current date for status calculation
     */
    toPlainObject(referenceDate: Date): {
        id: string;
        productId: string;
        ean: string;
        lotCode: string | null;
        description: string;
        quantity: number;
        expirationDate: string;
        daysRemaining: number;
        status: ProductStatusType;
        registeredById: string;
        registeredBy: string | null;
        checkedById: string | null;
        checkedBy: string | null;
        checkedAt: string | null;
        createdAt: string;
        updatedAt: string;
    } {
        return {
            id: this._id.value,
            productId: this._productId.value,
            ean: this._ean.value,
            lotCode: this._lotCode?.value ?? null,
            description: this._description,
            quantity: this._quantity.value,
            expirationDate: this._expirationDate.toISOString(),
            daysRemaining: this.daysRemaining(referenceDate),
            status: this.calculateStatus(referenceDate),
            registeredById: this._registeredById,
            registeredBy: this._registeredBy,
            checkedById: this._checkedById,
            checkedBy: this._checkedBy,
            checkedAt: this._checkedAt?.toISOString() ?? null,
            createdAt: this._createdAt.toISOString(),
            updatedAt: this._updatedAt.toISOString(),
        };
    }

    /**
     * Helper to get internal props for immutable updates.
     */
    private toInternalProps() {
        return {
            id: this._id,
            productId: this._productId,
            ean: this._ean,
            lotCode: this._lotCode,
            description: this._description,
            quantity: this._quantity,
            expirationDate: this._expirationDate,
            registeredById: this._registeredById,
            registeredBy: this._registeredBy,
            checkedById: this._checkedById,
            checkedBy: this._checkedBy,
            checkedAt: this._checkedAt,
            createdAt: this._createdAt,
            updatedAt: this._updatedAt,
        };
    }
}
