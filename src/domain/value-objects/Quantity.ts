/**
 * Quantity Value Object
 * Represents a non-negative quantity of items.
 * 
 * Invariants:
 * - Value must be a finite number
 * - Value must be >= 0
 * - Value must be an integer (no fractional quantities)
 */
export class Quantity {
    private readonly _value: number;

    private constructor(value: number) {
        this._value = value;
        Object.freeze(this);
    }

    /**
     * Creates a new Quantity value object.
     * @param value - The numeric quantity value
     * @throws Error if value is invalid
     */
    static create(value: number): Quantity {
        if (!Quantity.isValid(value)) {
            throw new Error(`Invalid quantity: ${value}. Must be a non-negative integer.`);
        }
        return new Quantity(Math.floor(value));
    }

    /**
     * Creates a Quantity with value zero.
     */
    static zero(): Quantity {
        return new Quantity(0);
    }

    /**
     * Validates if a value can be a valid Quantity.
     * @param value - The value to validate
     * @returns true if valid, false otherwise
     */
    static isValid(value: number): boolean {
        return (
            typeof value === 'number' &&
            Number.isFinite(value) &&
            value >= 0 &&
            Number.isInteger(value)
        );
    }

    /**
     * Returns the numeric value.
     */
    get value(): number {
        return this._value;
    }

    /**
     * Checks if quantity is zero.
     */
    isZero(): boolean {
        return this._value === 0;
    }

    /**
     * Checks if quantity is positive (greater than zero).
     */
    isPositive(): boolean {
        return this._value > 0;
    }

    /**
     * Adds another quantity to this one.
     * @param other - The quantity to add
     * @returns A new Quantity with the sum
     */
    add(other: Quantity): Quantity {
        return Quantity.create(this._value + other._value);
    }

    /**
     * Subtracts another quantity from this one.
     * @param other - The quantity to subtract
     * @returns A new Quantity with the difference
     * @throws Error if result would be negative
     */
    subtract(other: Quantity): Quantity {
        const result = this._value - other._value;
        if (result < 0) {
            throw new Error(
                `Cannot subtract ${other._value} from ${this._value}: result would be negative.`
            );
        }
        return Quantity.create(result);
    }

    /**
     * Checks if this quantity is greater than another.
     */
    isGreaterThan(other: Quantity): boolean {
        return this._value > other._value;
    }

    /**
     * Checks if this quantity is greater than or equal to another.
     */
    isGreaterThanOrEqual(other: Quantity): boolean {
        return this._value >= other._value;
    }

    /**
     * Checks if this quantity is less than another.
     */
    isLessThan(other: Quantity): boolean {
        return this._value < other._value;
    }

    /**
     * Checks equality with another Quantity.
     */
    equals(other: Quantity): boolean {
        return this._value === other._value;
    }

    /**
     * Returns string representation.
     */
    toString(): string {
        return String(this._value);
    }
}
