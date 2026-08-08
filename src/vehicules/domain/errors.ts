export type ErrorContext = Record<string, unknown>;

interface IngestionErrorOptions {
  cause?: unknown;
  context?: ErrorContext;
}

export abstract class IngestionError extends Error {
  abstract readonly code: string;

  readonly cause?: unknown;
  readonly context?: ErrorContext;

  constructor(message: string, options?: IngestionErrorOptions) {
    super(message);
    this.name = new.target.name;
    this.cause = options?.cause;
    this.context = options?.context;
  }
}

export class VehicleDataSourceError extends IngestionError {
  readonly code = 'VEHICLE_DATA_SOURCE_ERROR';
}

export class XmlParseError extends IngestionError {
  readonly code = 'XML_PARSE_ERROR';
}

export class TransformationError extends IngestionError {
  readonly code = 'TRANSFORMATION_ERROR';
}

export class PersistenceError extends IngestionError {
  readonly code = 'PERSISTENCE_ERROR';
}
