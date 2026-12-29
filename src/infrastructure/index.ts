/**
 * Infrastructure Layer
 *
 * This layer provides implementations for the ports defined
 * in the Application Layer. It handles external concerns like:
 * - HTTP communication with backend APIs
 * - Data persistence (localStorage, IndexedDB)
 * - External service integrations
 *
 * Structure:
 * - http/         → HTTP client abstraction
 * - adapters/     → Port implementations (e.g., StockHttpAdapter)
 * - composition/  → Factory functions for dependency injection
 *
 * Rules:
 * - Infrastructure implements Application Ports
 * - Infrastructure can import from Application and Domain
 * - Presentation should NOT import directly from Infrastructure
 *   (use Composition Root via Context/Provider)
 */

// HTTP
export * from './http/HttpClient';

// Adapters
export * from './adapters/StockHttpAdapter';

// Composition
export * from './composition/createStockUseCases';
