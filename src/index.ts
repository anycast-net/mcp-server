#!/usr/bin/env node
/**
 * @anycast/mcp — MCP server for the Anycast Platform
 *
 * Enables AI assistants (Claude, Cursor, etc.) to manage agents,
 * webhooks, and connectivity on the Anycast Edge Platform.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { AnycastClient, loadConfig } from './client.js';

const config = loadConfig();
const client = new AnycastClient(config);

const server = new McpServer({
  name: 'anycast',
  version: '0.1.0',
});

// ---------------------------------------------------------------------------
// Tools — Agents
// ---------------------------------------------------------------------------

server.tool(
  'list_agents',
  'List all registered agents with their status, IP, and version',
  { status: z.enum(['ONLINE', 'OFFLINE', 'CONNECTING']).optional().describe('Filter by agent status'), search: z.string().optional().describe('Search by agent name'), limit: z.number().optional().describe('Max results (default 20)') },
  async ({ status, search, limit }) => {
    const data = await client.listAgents({ status, search, limit });
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'get_agent',
  'Get details for a specific agent including groups, connections, and labels',
  { id: z.string().describe('Agent ID') },
  async ({ id }) => {
    const data = await client.getAgent(id);
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'update_agent',
  'Update an agent name or labels',
  { id: z.string().describe('Agent ID'), name: z.string().optional().describe('New name'), labels: z.record(z.string()).optional().describe('Key-value labels') },
  async ({ id, name, labels }) => {
    const data = await client.updateAgent(id, { name, labels });
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'delete_agent',
  'Delete an agent — disconnects active connections and removes from all groups',
  { id: z.string().describe('Agent ID to delete') },
  async ({ id }) => {
    const data = await client.deleteAgent(id);
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'get_agent_connections',
  'Get connection history for a specific agent',
  { id: z.string().describe('Agent ID'), status: z.enum(['PENDING', 'CONNECTED', 'DISCONNECTED', 'FAILED']).optional() },
  async ({ id, status }) => {
    const data = await client.getAgentConnections(id, { status });
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

// ---------------------------------------------------------------------------
// Tools — Tokens
// ---------------------------------------------------------------------------

server.tool(
  'list_tokens',
  'List all agent registration tokens (prefixes only, not full tokens)',
  {},
  async () => {
    const data = await client.listTokens();
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'create_token',
  'Create a new agent registration token — the full token is shown only once',
  { name: z.string().describe('Token name'), usageLimit: z.number().optional().describe('Max number of agents that can register with this token'), expiresAt: z.string().optional().describe('ISO 8601 expiry date') },
  async ({ name, usageLimit, expiresAt }) => {
    const data = await client.createToken({ name, usageLimit, expiresAt });
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'revoke_token',
  'Revoke an agent registration token — agents already registered are not affected',
  { id: z.string().describe('Token ID to revoke') },
  async ({ id }) => {
    const data = await client.revokeToken(id);
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

// ---------------------------------------------------------------------------
// Tools — Groups
// ---------------------------------------------------------------------------

server.tool(
  'list_groups',
  'List agent groups with member and policy counts',
  {},
  async () => {
    const data = await client.listGroups();
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'create_group',
  'Create a new agent group for organizing agents and applying policies',
  { name: z.string().describe('Group name'), description: z.string().optional().describe('Group description') },
  async ({ name, description }) => {
    const data = await client.createGroup({ name, description });
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'add_agent_to_group',
  'Add an agent to a group',
  { groupId: z.string().describe('Group ID'), agentId: z.string().describe('Agent ID to add') },
  async ({ groupId, agentId }) => {
    const data = await client.addAgentToGroup(groupId, agentId);
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'remove_agent_from_group',
  'Remove an agent from a group',
  { groupId: z.string().describe('Group ID'), agentId: z.string().describe('Agent ID to remove') },
  async ({ groupId, agentId }) => {
    const data = await client.removeAgentFromGroup(groupId, agentId);
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

// ---------------------------------------------------------------------------
// Tools — Connectivity
// ---------------------------------------------------------------------------

server.tool(
  'get_discovery',
  'Get the rendezvous server URL for agent connections (public, no auth needed)',
  {},
  async () => {
    const data = await client.getDiscovery();
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'list_connections',
  'List P2P connections between agents',
  { status: z.enum(['PENDING', 'CONNECTED', 'DISCONNECTED', 'FAILED']).optional(), type: z.enum(['DIRECT', 'RELAYED']).optional(), days: z.number().optional().describe('Lookback window in days (default 7)') },
  async ({ status, type, days }) => {
    const data = await client.listConnections({ status, type, days });
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'get_connection_stats',
  'Get agent and connection statistics — online counts, bandwidth, totals',
  {},
  async () => {
    const data = await client.getStats();
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

// ---------------------------------------------------------------------------
// Tools — Ramps (webhook delivery)
// ---------------------------------------------------------------------------

server.tool(
  'list_destinations',
  'List webhook delivery destinations with retry config and alert settings',
  {},
  async () => {
    const data = await client.listDestinations();
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'create_destination',
  'Create a new webhook delivery destination',
  { url: z.string().describe('Webhook endpoint URL'), name: z.string().optional().describe('Display name'), maxRetries: z.number().optional().describe('Max retry attempts (0-10)') },
  async ({ url, name, maxRetries }) => {
    const data = await client.createDestination({ url, name, maxRetries });
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

server.tool(
  'list_events',
  'List webhook events with filtering by status, provider, and time',
  { status: z.enum(['RECEIVED', 'PROCESSING', 'DELIVERED', 'FAILED', 'RETRYING', 'DEAD']).optional(), provider: z.string().optional().describe('Filter by provider (moonpay, transak, etc.)'), limit: z.number().optional().describe('Max results') },
  async ({ status, provider, limit }) => {
    const data = await client.listEvents({ status, provider, limit });
    return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] };
  }
);

// ---------------------------------------------------------------------------
// Resources
// ---------------------------------------------------------------------------

server.resource(
  'agents',
  'anycast://agents',
  async (uri) => {
    const data = await client.listAgents({ limit: 100 });
    return { contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(data, null, 2) }] };
  }
);

server.resource(
  'connections',
  'anycast://connections',
  async (uri) => {
    const data = await client.listConnections({ days: 1 });
    return { contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(data, null, 2) }] };
  }
);

server.resource(
  'stats',
  'anycast://stats',
  async (uri) => {
    const data = await client.getStats();
    return { contents: [{ uri: uri.href, mimeType: 'application/json', text: JSON.stringify(data, null, 2) }] };
  }
);

// ---------------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------------

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error('MCP server error:', err);
  process.exit(1);
});
