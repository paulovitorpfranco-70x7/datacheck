/**
 * ExpirationDate Value Object
 * Represents a product expiration date.
 * 
 * Invariants:
 * - Must be a valid Date object
 * - Date must not be Invalid Date (NaN)
 * 
 * Note: Does NOT use Date.now() internally. All comparisons require
 * a reference date to be passed explicitly for deterministic behavior.
 */
export class ExpirationDate {
    private readonly _value: Date;

    private constructor(value: Date) {
        // Create a new Date to ensure immutability
        this._value = new Date(value.getTime());
        Object.freeze(this);
    }

    /**
     * Creates a new ExpirationDate value object.
     * @param value - The expiration date
     * @throws Error if date is invalid
     */
    static create(value: Date | string | number): ExpirationDate {
        const date = value instanceof Date ? value : new Date(value);

        if (!ExpirationDate.isValid(date)) {
            throw new Error(`Invalid expiration date: ${value}. Must be a valid date.`);
        }

        return new ExpirationDate(date);
    }

    /**
     * Creates an ExpirationDate from ISO string.
     * @param isoString - ISO 8601 date string
     */
    static fromISO(isoString: string): ExpirationDate {
        return ExpirationDate.create(isoString);
    }

    /**
     * Creates an ExpirationDate from timestamp.
     * @param timestamp - Unix timestamp in milliseconds
     */
    static fromTimestamp(timestamp: number): ExpirationDate {
        return ExpirationDate.create(new Date(timestamp));
    }

    /**
     * Validates if a value can be a valid ExpirationDate.
     * @param value - The date to validate
     * @returns true if valid, false otherwise
     */
    static isValid(value: Date): boolean {
        return value instanceof Date && !isNaN(value.getTime());
    }

    /**
     * Returns the Date value (as a new Date to preserve immutability).
     */
    get value(): Date {
        return new Date(this._value.getTime());
    }

    /**
     * Returns the timestamp in milliseconds.
     */
    get timestamp(): number {
        return this._value.getTime();
    }

    /**
     * Calculates days remaining until expiration from a reference date.
     * @param referenceDate - The date to calculate from (typically "today")
     * @returns Number of days remaining (negative if expired)
     */
    daysFrom(referenceDate: Date): number {
        const diffTime = this._value.getTime() - referenceDate.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    }

    /**
     * Checks if the expiration date is before a reference date.
     * @param referenceDate - The date to compare against
     * @returns true if expired (expiration is before reference)
     */
    isExpiredOn(referenceDate: Date): boolean {
        return this._value.getTime() < referenceDate.getTime();
    }

    /**
     * Checks if the expiration date is on the same day as reference.
     * @param referenceDate - The date to compare against
     */
    isSameDayAs(referenceDate: Date): boolean {
        return (
            this._value.getFullYear() === referenceDate.getFullYear() &&
            this._value.getMonth() === referenceDate.getMonth() &&
            this._value.getDate() === referenceDate.getDate()
        );
    }

    /**
     * Checks if expiration is within N days from reference date.
     * @param days - Number of days
     * @param referenceDate - The reference date
     */
    isWithinDaysOf(days: number, referenceDate: Date): boolean {
        const remaining = this.daysFrom(referenceDate);
        return remaining >= 0 && remaining <= days;
    }

    /**
     * Checks if this expiration date is before another.
     */
    isBefore(other: ExpirationDate): boolean {
        return this._value.getTime() < other._value.getTime();
    }

    /**
     * Checks if this expiration date is after another.
     */
    isAfter(other: ExpirationDate): boolean {
        return this._value.getTime() > other._value.getTime();
    }

    /**
     * Checks equality with another ExpirationDate.
     */
    equals(other: ExpirationDate): boolean {
        return this._value.getTime() === other._value.getTime();
    }

    /**
     * Returns ISO string representation.
     */
    toISOString(): string {
        return this._value.toISOString();
    }

    /**
     * Returns date-only ISO string (YYYY-MM-DD).
     */
    toDateString(): string {
        return this._value.toISOString().split('T')[0];
    }

    /**
     * Returns string representation.
     */
    toString(): string {
        return this.toDateString();
    }
}
