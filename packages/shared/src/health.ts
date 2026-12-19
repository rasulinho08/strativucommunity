export interface HealthResponse {
  status: 'ok' | 'error';
  checks: {
    database: 'up' | 'down';
  };
  uptimeSeconds: number;
  timestamp: string;
}
