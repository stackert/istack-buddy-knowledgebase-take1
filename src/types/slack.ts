export interface SlackMessageInput {
  channelId: string;
  threadId?: string;
  authorId: string;
  slackMessageDateMs: number;
  messageText: string;
  embedding?: number[];
  isIssueResolved?: boolean;
}

export interface SlackMessageWithId extends SlackMessageInput {
  id: string;
  createdAtMs: number;
  updatedAtMs: number;
  deletedAtMs?: number;
}

export interface MessageStats {
  totalMessages: number;
  resolvedIssues: number;
  unresolvedIssues: number;
  deletedMessages: number;
  channels: string[];
}

export interface SearchResult {
  id: string;
  messageText: string;
  distance?: number;
  channelId: string;
  authorId: string;
  slackMessageDateMs: number;
}
