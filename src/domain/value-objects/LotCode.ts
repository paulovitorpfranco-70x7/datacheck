/**
 * LotCode Value Object
 * Represents a batch/lot code identifier.
 * 
 * Invariants:
 * - Value must be a non-empty string
 * - Value must be trimmed (no leading/trailing whitespace)
 * - Value must contain only alphanumeric characters, hyphens, or underscores
 * - Maximum length of 50 characters
 */
export class LotCode {
    private readonly _value: string;

    private static readonly MAX_LENGTH = 50;
    private static readonly VALID_PATTERN = /^[a-zA-Z0-9\-_]+$/;

    private constructor(value: string) {
        this._value = value;
        Object.freeze(this);
    }

    /**
     * Creates a new LotCode value object.
     * @param value - The lot code string
     * @throws Error if value is invalid
     */
    static create(value: string): LotCode {
        const trimmed = value?.trim().toUpperCase() ?? '';

        if (!LotCode.isValid(trimmed)) {
            throw new Error(
                `Invalid LotCode: "${value}". Must be 1-${LotCode.MAX_LENGTH} alphanumeric characters, hyphens, or underscores.`
            );
        }

        return new LotCode(trimmed);
    }

    /**
     * Validates if a value can be a valid LotCode.
     * @param value - The value to validate
     * @returns true if valid, false otherwise
     */
    static isValid(value: string): boolean {
        if (typeof value !== 'string') return false;
        if (value.length === 0) return false;
        if (value.length > LotCode.MAX_LENGTH) return false;
        return LotCode.VALID_PATTERN.test(value);
    }

    /**
     * Returns the string value.
     */
    get value(): string {
        return this._value;
    }

    /**
     * Returns the length of the lot code.
     */
    get length(): number {
        return this._value.length;
    }

    /**
     * Checks if this lot code starts with a given prefix.
     */
    startsWith(prefix: string): boolean {
        return this._value.startsWith(prefix.toUpperCase());
    }

    /**
     * Checks if this lot code contains a given substring.
     */
    contains(substring: string): boolean {
        return this._value.includes(substring.toUpperCase());
    }

    /**
     * Checks equality with another LotCode.
     */
    equals(other: LotCode): boolean {
        return this._value === other._value;
    }

    /**
     * Returns string representation.
     */
    toString(): string {
        return this._value;
    }
}
