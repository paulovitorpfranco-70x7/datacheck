/**
 * EAN Value Object
 * Represents an EAN-13 barcode (European Article Number).
 * 
 * Invariants:
 * - Must be exactly 13 digits
 * - All characters must be numeric (0-9)
 * - Check digit (last digit) must be valid per EAN-13 algorithm
 */
export class EAN {
    private readonly _value: string;

    private static readonly LENGTH = 13;

    private constructor(value: string) {
        this._value = value;
        Object.freeze(this);
    }

    /**
     * Creates a new EAN value object.
     * @param value - The EAN-13 barcode string
     * @throws Error if value is invalid
     */
    static create(value: string): EAN {
        const normalized = value?.trim() ?? '';

        if (!EAN.isValid(normalized)) {
            throw new Error(
                `Invalid EAN: "${value}". Must be exactly 13 digits with valid check digit.`
            );
        }

        return new EAN(normalized);
    }

    /**
     * Creates an EAN without check digit validation (for legacy data).
     * Only validates format (13 digits).
     * @param value - The EAN-13 barcode string
     * @throws Error if format is invalid
     */
    static createUnchecked(value: string): EAN {
        const normalized = value?.trim() ?? '';

        if (!EAN.isValidFormat(normalized)) {
            throw new Error(
                `Invalid EAN format: "${value}". Must be exactly 13 digits.`
            );
        }

        return new EAN(normalized);
    }

    /**
     * Validates if a value is a valid EAN-13 (format + check digit).
     * @param value - The value to validate
     * @returns true if valid, false otherwise
     */
    static isValid(value: string): boolean {
        if (!EAN.isValidFormat(value)) return false;
        return EAN.isValidCheckDigit(value);
    }

    /**
     * Validates only the format (13 digits).
     * @param value - The value to validate
     * @returns true if format is valid
     */
    static isValidFormat(value: string): boolean {
        if (typeof value !== 'string') return false;
        if (value.length !== EAN.LENGTH) return false;
        return /^\d{13}$/.test(value);
    }

    /**
     * Validates the EAN-13 check digit.
     * @param value - The 13-digit EAN string
     * @returns true if check digit is valid
     */
    static isValidCheckDigit(value: string): boolean {
        if (value.length !== EAN.LENGTH) return false;

        const digits = value.split('').map(Number);
        const checkDigit = digits[12];

        // Calculate expected check digit
        let sum = 0;
        for (let i = 0; i < 12; i++) {
            sum += digits[i] * (i % 2 === 0 ? 1 : 3);
        }
        const expectedCheckDigit = (10 - (sum % 10)) % 10;

        return checkDigit === expectedCheckDigit;
    }

    /**
     * Calculates the check digit for a 12-digit prefix.
     * @param prefix - First 12 digits of EAN
     * @returns The check digit (0-9)
     */
    static calculateCheckDigit(prefix: string): number {
        if (!/^\d{12}$/.test(prefix)) {
            throw new Error('Prefix must be exactly 12 digits');
        }

        const digits = prefix.split('').map(Number);
        let sum = 0;
        for (let i = 0; i < 12; i++) {
            sum += digits[i] * (i % 2 === 0 ? 1 : 3);
        }
        return (10 - (sum % 10)) % 10;
    }

    /**
     * Returns the string value.
     */
    get value(): string {
        return this._value;
    }

    /**
     * Returns the country/system prefix (first 3 digits).
     */
    get prefix(): string {
        return this._value.substring(0, 3);
    }

    /**
     * Returns the manufacturer code (digits 4-7).
     */
    get manufacturerCode(): string {
        return this._value.substring(3, 7);
    }

    /**
     * Returns the product code (digits 8-12).
     */
    get productCode(): string {
        return this._value.substring(7, 12);
    }

    /**
     * Returns the check digit (last digit).
     */
    get checkDigit(): string {
        return this._value.substring(12);
    }

    /**
     * Checks equality with another EAN.
     */
    equals(other: EAN): boolean {
        return this._value === other._value;
    }

    /**
     * Returns string representation.
     */
    toString(): string {
        return this._value;
    }

    /**
     * Returns formatted representation (XXX-XXXX-XXXXX-X).
     */
    toFormattedString(): string {
        return `${this.prefix}-${this.manufacturerCode}-${this.productCode}-${this.checkDigit}`;
    }
}
