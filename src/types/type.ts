export type SessionTokens = {
    input: number,
    output: number,
    total: number
}

export type Session = {
    [sessionId:string]: SessionTokens
}


type MessageRole = "user" | "assistant" | "system";

export type ChatMessage = {
  role: MessageRole;
  text: string;
};