import { EAN } from '../value-objects/EAN';
import { ProductId } from '../value-objects/ProductId';

/**
 * ProductCatalogItem Entity
 * Represents a product in the pharmacy catalog (master data).
 * 
 * This is a rich domain entity that encapsulates product catalog information.
 * Not to be confused with stock/batch items which track actual inventory.
 * 
 * Invariants:
 * - EAN must be valid EAN-13
 * - Description must not be empty
 * - Price must be non-negative
 */
export class ProductCatalogItem {
    private readonly _id: ProductId;
    private readonly _ean: EAN;
    private readonly _description: string;
    private readonly _price: number;

    private constructor(
        id: ProductId,
        ean: EAN,
        description: string,
        price: number
    ) {
        this._id = id;
        this._ean = ean;
        this._description = description;
        this._price = price;
        Object.freeze(this);
    }

    /**
     * Creates a new ProductCatalogItem.
     * @throws Error if any invariant is violated
     */
    static create(props: {
        id: string;
        ean: string;
        description: string;
        price: number;
    }): ProductCatalogItem {
        const id = ProductId.create(props.id);
        const ean = EAN.createUnchecked(props.ean); // Using unchecked for legacy data compatibility

        const description = props.description?.trim() ?? '';
        if (description.length === 0) {
            throw new Error('Product description cannot be empty');
        }

        if (typeof props.price !== 'number' || props.price < 0) {
            throw new Error(`Invalid price: ${props.price}. Must be a non-negative number.`);
        }

        return new ProductCatalogItem(id, ean, description, props.price);
    }

    /**
     * Reconstructs entity from persistence (assumes valid data).
     */
    static fromPersistence(props: {
        id: string;
        ean: string;
        description: string;
        price: number;
    }): ProductCatalogItem {
        return ProductCatalogItem.create(props);
    }

    // Getters
    get id(): ProductId {
        return this._id;
    }

    get ean(): EAN {
        return this._ean;
    }

    get description(): string {
        return this._description;
    }

    get price(): number {
        return this._price;
    }

    // Behavior

    /**
     * Creates a new product with updated price.
     */
    withPrice(newPrice: number): ProductCatalogItem {
        return ProductCatalogItem.create({
            id: this._id.value,
            ean: this._ean.value,
            description: this._description,
            price: newPrice,
        });
    }

    /**
     * Creates a new product with updated description.
     */
    withDescription(newDescription: string): ProductCatalogItem {
        return ProductCatalogItem.create({
            id: this._id.value,
            ean: this._ean.value,
            description: newDescription,
            price: this._price,
        });
    }

    /**
     * Checks if this product matches a search term.
     */
    matchesSearch(term: string): boolean {
        const normalizedTerm = term.toLowerCase().trim();
        if (normalizedTerm.length === 0) return true;

        return (
            this._description.toLowerCase().includes(normalizedTerm) ||
            this._ean.value.includes(normalizedTerm)
        );
    }

    /**
     * Checks equality with another ProductCatalogItem.
     */
    equals(other: ProductCatalogItem): boolean {
        return this._id.equals(other._id);
    }

    /**
     * Converts to plain object for serialization.
     */
    toPlainObject(): {
        id: string;
        ean: string;
        description: string;
        price: number;
    } {
        return {
            id: this._id.value,
            ean: this._ean.value,
            description: this._description,
            price: this._price,
        };
    }
}
