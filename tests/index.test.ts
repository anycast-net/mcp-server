import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('@anycast/mcp', () => {
  beforeEach(() => {
    vi.stubEnv('ANYCAST_API_KEY', 'test-key');
    vi.stubEnv('ANYCAST_API_URL', 'http://localhost:3002');
  });

  it('should load config from env vars', async () => {
    const { loadConfig } = await import('../src/client.js');
    const config = loadConfig();
    expect(config.apiKey).toBe('test-key');
    expect(config.apiUrl).toBe('http://localhost:3002');
  });

  it('should default API URL to localhost', async () => {
    vi.stubEnv('ANYCAST_API_URL', '');
    const { loadConfig } = await import('../src/client.js');
    const config = loadConfig();
    expect(config.apiUrl).toBe('http://localhost:3002');
  });

  it('should create client with config', async () => {
    const { AnycastClient, loadConfig } = await import('../src/client.js');
    const config = loadConfig();
    const client = new AnycastClient(config);
    expect(client).toBeDefined();
  });
});
