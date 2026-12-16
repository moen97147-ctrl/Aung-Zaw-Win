import { apiRequest } from '../lib/apiClient';
import { clampText, slugify } from '../lib/format';
import type {
  MessengerAiSettings,
  MessengerConversation,
  MessengerConversationStatus,
  MessengerHandoverItem,
  MessengerHandlingMode,
  MessengerKnowledgeItem,
  MessengerMessage,
  MessengerOverviewData,
  MessengerStaffMember,
  MessengerSystemLog,
  MessengerTestChatResult,
  MessengerTestStatusData,
  MessengerWarrantyItem,
} from '../types/models';

export async function fetchMessengerOverview(): Promise<MessengerOverviewData> {
  return apiRequest<MessengerOverviewData>('/api/messenger/overview');
}

export async function fetchMessengerConversations(): Promise<MessengerConversation[]> {
  const res = await apiRequest<{ conversations?: MessengerConversation[] }>('/api/messenger/conversations');
  return Array.isArray(res.conversations) ? res.conversations : [];
}

export async function fetchMessengerConversationThread(psid: string): Promise<{
  conversation: MessengerConversation;
  messages: MessengerMessage[];
  handovers: MessengerHandoverItem[];
}> {
  return apiRequest(`/api/messenger/conversations/${encodeURIComponent(psid)}`);
}

export async function sendMessengerManualReply(
  psid: string,
  messageText: string,
  staffName: string
): Promise<{ ok: boolean; deliveryStatus: string; apiError: string }> {
  return apiRequest(`/api/messenger/conversations/${encodeURIComponent(psid)}/reply`, {
    method: 'POST',
    body: JSON.stringify({
      messageText: clampText(messageText, 1950),
      staffName: clampText(staffName || 'XING TAI Staff', 120),
    }),
  });
}

export async function updateMessengerConversationMode(
  psid: string,
  updates: {
    handlingMode?: MessengerHandlingMode;
    status?: MessengerConversationStatus;
    assignedStaffId?: string;
    assignedStaffName?: string;
    staffNotes?: string;
    createHandover?: boolean;
  }
): Promise<void> {
  await apiRequest(`/api/messenger/conversations/${encodeURIComponent(psid)}/mode`, {
    method: 'POST',
    body: JSON.stringify(updates),
  });
}

export async function fetchMessengerSettings(): Promise<MessengerAiSettings> {
  const res = await apiRequest<{ settings: MessengerAiSettings }>('/api/messenger/settings');
  return res.settings;
}

export async function saveMessengerSettings(
  settings: Omit<MessengerAiSettings, 'updatedAt'>
): Promise<MessengerAiSettings> {
  const res = await apiRequest<{ ok: boolean; settings: MessengerAiSettings }>('/api/messenger/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
  return res.settings;
}

export async function fetchMessengerKnowledge(): Promise<MessengerKnowledgeItem[]> {
  const res = await apiRequest<{ items?: MessengerKnowledgeItem[] }>('/api/messenger/knowledge');
  return Array.isArray(res.items) ? res.items : [];
}

export async function saveMessengerKnowledge(
  item: Omit<MessengerKnowledgeItem, 'updatedAt'>
): Promise<string> {
  const id = item.id ? slugify(item.id, 120) : slugify(item.title || `kb-${Date.now()}`, 120);
  const res = await apiRequest<{ id: string }>(
    item.id ? `/api/messenger/knowledge/${encodeURIComponent(id)}` : '/api/messenger/knowledge',
    {
      method: item.id ? 'PUT' : 'POST',
      body: JSON.stringify({ ...item, id }),
    }
  );
  return res.id || id;
}

export async function deleteMessengerKnowledge(id: string): Promise<void> {
  await apiRequest(`/api/messenger/knowledge/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchMessengerWarranties(): Promise<MessengerWarrantyItem[]> {
  const res = await apiRequest<{ items?: MessengerWarrantyItem[] }>('/api/messenger/warranties');
  return Array.isArray(res.items) ? res.items : [];
}

export async function saveMessengerWarranty(
  item: Omit<MessengerWarrantyItem, 'updatedAt'>
): Promise<string> {
  const id = item.id
    ? slugify(item.id, 120)
    : slugify(item.productModel || item.productName || `war-${Date.now()}`, 120);
  const res = await apiRequest<{ id: string }>(
    item.id ? `/api/messenger/warranties/${encodeURIComponent(id)}` : '/api/messenger/warranties',
    {
      method: item.id ? 'PUT' : 'POST',
      body: JSON.stringify({ ...item, id }),
    }
  );
  return res.id || id;
}

export async function deleteMessengerWarranty(id: string): Promise<void> {
  await apiRequest(`/api/messenger/warranties/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchMessengerStaff(): Promise<MessengerStaffMember[]> {
  const res = await apiRequest<{ items?: MessengerStaffMember[] }>('/api/messenger/staff');
  return Array.isArray(res.items) ? res.items : [];
}

export async function saveMessengerStaff(
  member: Omit<MessengerStaffMember, 'updatedAt'>
): Promise<string> {
  const id = member.id ? slugify(member.id, 80) : slugify(member.name || `staff-${Date.now()}`, 80);
  const res = await apiRequest<{ id: string }>(
    member.id ? `/api/messenger/staff/${encodeURIComponent(id)}` : '/api/messenger/staff',
    {
      method: member.id ? 'PUT' : 'POST',
      body: JSON.stringify({ ...member, id }),
    }
  );
  return res.id || id;
}

export async function deleteMessengerStaff(id: string): Promise<void> {
  await apiRequest(`/api/messenger/staff/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function fetchMessengerHandovers(): Promise<MessengerHandoverItem[]> {
  const res = await apiRequest<{ items?: MessengerHandoverItem[] }>('/api/messenger/handovers');
  return Array.isArray(res.items) ? res.items : [];
}

export async function updateMessengerHandover(
  id: number,
  updates: { status: 'open' | 'in_progress' | 'resolved'; assignedStaffId: string; assignedStaffName: string }
): Promise<void> {
  await apiRequest(`/api/messenger/handovers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

export async function fetchMessengerHistory(): Promise<MessengerMessage[]> {
  const res = await apiRequest<{ messages?: MessengerMessage[] }>('/api/messenger/history');
  return Array.isArray(res.messages) ? res.messages : [];
}

export async function fetchMessengerSystemLogs(): Promise<MessengerSystemLog[]> {
  const res = await apiRequest<{ logs?: MessengerSystemLog[] }>('/api/messenger/logs');
  return Array.isArray(res.logs) ? res.logs : [];
}

export async function clearMessengerSystemLogs(): Promise<void> {
  await apiRequest('/api/messenger/logs', { method: 'DELETE' });
}

export async function fetchMessengerTestStatus(pingMeta = false): Promise<MessengerTestStatusData> {
  return apiRequest<MessengerTestStatusData>(
    `/api/messenger/test/status${pingMeta ? '?pingMeta=1' : ''}`
  );
}

export async function runMessengerTestChat(
  message: string,
  saveToSandboxInbox = true,
  psid = 'test_sandbox_user'
): Promise<MessengerTestChatResult> {
  const res = await apiRequest<{ result: MessengerTestChatResult }>('/api/messenger/test/chat', {
    method: 'POST',
    body: JSON.stringify({ message: clampText(message, 2000), saveToSandboxInbox, psid }),
  });
  return res.result;
}

export async function sendMessengerTestPsid(
  psid: string,
  message: string
): Promise<{ ok: boolean; messageId: string }> {
  return apiRequest<{ ok: boolean; messageId: string }>('/api/messenger/test/send', {
    method: 'POST',
    body: JSON.stringify({ psid: clampText(psid, 100), message: clampText(message, 1000) }),
  });
}
