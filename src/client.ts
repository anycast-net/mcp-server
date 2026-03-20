/**
 * Anycast Platform API client for the MCP server.
 */

export interface AnycastConfig {
  apiUrl: string;
  apiKey: string;
}

export function loadConfig(): AnycastConfig {
  const apiKey = process.env.ANYCAST_API_KEY || '';
  const apiUrl = process.env.ANYCAST_API_URL || 'http://localhost:3002';

  if (!apiKey) {
    console.error('Warning: ANYCAST_API_KEY not set');
  }

  return { apiUrl, apiKey };
}

export class AnycastClient {
  constructor(private config: AnycastConfig) {}

  private async request(path: string, opts?: RequestInit): Promise<unknown> {
    const url = `${this.config.apiUrl}${path}`;
    const res = await fetch(url, {
      ...opts,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.config.apiKey,
        ...opts?.headers,
      },
    });

    const text = await res.text();
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }

    if (!res.ok) {
      const errMsg = (data as Record<string, string>)?.error || `HTTP ${res.status}`;
      throw new Error(errMsg);
    }

    return data;
  }

  // Agents
  async listAgents(params?: { status?: string; search?: string; page?: number; limit?: number }) {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    return this.request(`/api/agents?${qs}`);
  }

  async getAgent(id: string) {
    return this.request(`/api/agents/${id}`);
  }

  async updateAgent(id: string, data: { name?: string; labels?: Record<string, string> }) {
    return this.request(`/api/agents/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
  }

  async deleteAgent(id: string) {
    return this.request(`/api/agents/${id}`, { method: 'DELETE' });
  }

  async getAgentConnections(id: string, params?: { status?: string; page?: number }) {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.page) qs.set('page', String(params.page));
    return this.request(`/api/agents/${id}/connections?${qs}`);
  }

  // Tokens
  async listTokens() {
    return this.request('/api/agents/tokens');
  }

  async createToken(data: { name: string; usageLimit?: number; expiresAt?: string }) {
    return this.request('/api/agents/tokens', { method: 'POST', body: JSON.stringify(data) });
  }

  async revokeToken(id: string) {
    return this.request(`/api/agents/tokens/${id}`, { method: 'DELETE' });
  }

  // Groups
  async listGroups() {
    return this.request('/api/agents/groups');
  }

  async createGroup(data: { name: string; description?: string }) {
    return this.request('/api/agents/groups', { method: 'POST', body: JSON.stringify(data) });
  }

  async addAgentToGroup(groupId: string, agentId: string) {
    return this.request(`/api/agents/groups/${groupId}/members`, {
      method: 'POST',
      body: JSON.stringify({ agentIds: [agentId] }),
    });
  }

  async removeAgentFromGroup(groupId: string, agentId: string) {
    return this.request(`/api/agents/groups/${groupId}/members`, {
      method: 'DELETE',
      body: JSON.stringify({ agentId }),
    });
  }

  // Discovery
  async getDiscovery() {
    // Public endpoint, no auth needed
    const url = `${this.config.apiUrl}/api/agents/discover`;
    const res = await fetch(url);
    return res.json();
  }

  // Connections
  async listConnections(params?: { status?: string; type?: string; days?: number; page?: number }) {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.type) qs.set('type', params.type);
    if (params?.days) qs.set('days', String(params.days));
    if (params?.page) qs.set('page', String(params.page));
    return this.request(`/api/agents/connections?${qs}`);
  }

  async getStats() {
    return this.request('/api/agents/stats');
  }

  // Destinations (Ramps)
  async listDestinations() {
    return this.request('/api/destinations');
  }

  async createDestination(data: { name?: string; url: string; maxRetries?: number }) {
    return this.request('/api/destinations', { method: 'POST', body: JSON.stringify(data) });
  }

  // Events
  async listEvents(params?: { status?: string; provider?: string; page?: number; limit?: number }) {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.provider) qs.set('provider', params.provider);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    return this.request(`/api/events?${qs}`);
  }
}
