/**
 * ProductId Value Object
 * Represents a unique identifier for a product in the catalog.
 * 
 * Invariants:
 * - Value must be a non-empty string
 * - Value must be trimmed (no leading/trailing whitespace)
 * - Value must have minimum length of 1 character
 */
export class ProductId {
    private readonly _value: string;

    private constructor(value: string) {
        this._value = value;
        Object.freeze(this);
    }

    /**
     * Creates a new ProductId value object.
     * @param value - The product identifier string
     * @throws Error if value is invalid
     */
    static create(value: string): ProductId {
        const trimmed = value?.trim() ?? '';

        if (!ProductId.isValid(trimmed)) {
            throw new Error(`Invalid ProductId: "${value}". Must be a non-empty string.`);
        }

        return new ProductId(trimmed);
    }

    /**
     * Validates if a value can be a valid ProductId.
     * @param value - The value to validate
     * @returns true if valid, false otherwise
     */
    static isValid(value: string): boolean {
        return typeof value === 'string' && value.length > 0;
    }

    /**
     * Returns the string value.
     */
    get value(): string {
        return this._value;
    }

    /**
     * Checks equality with another ProductId.
     */
    equals(other: ProductId): boolean {
        return this._value === other._value;
    }

    /**
     * Returns string representation.
     */
    toString(): string {
        return this._value;
    }
}
