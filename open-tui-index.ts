import {
  Box,
  createCliRenderer,
  InputRenderable,
  InputRenderableEvents,
  ScrollBoxRenderable,
  Text,
  TextRenderable,
} from "@opentui/core";
import fs from "fs";

type MessageRole = "user" | "assistant" | "system";

export type ChatMessage = {
  role: MessageRole;
  text: string;
};

export type AgentHandler = (prompt: string) => Promise<string> | string;

function debugInFile(...args: unknown[]) {
  const line = args
    .map((arg) =>
      typeof arg === "string" ? arg : JSON.stringify(arg, null, 2),
    )
    .join(" ");
  fs.appendFileSync("debug.log", line + "\n");
}

function toDisplayText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value == null) return "";
  return JSON.stringify(value, null, 2);
}

const messages: ChatMessage[] = [
  {
    role: "system",
    text: "Agent TUI ready. Type a prompt and press Enter.",
  },
  {
    role: "user",
    text: "this is my prompt.",
  },
];

let agentHandler: AgentHandler = async (prompt) => {
  await new Promise((r) => setTimeout(r, 2000));
  return `Echo: ${prompt}`;
};
export function setAgentHandler(handler: AgentHandler) {
  agentHandler = handler;
}

function formatMessages(msgs: ChatMessage[]): string {
  return msgs
    .map((message) => {
      const label =
        message.role === "user"
          ? "You"
          : message.role === "assistant"
            ? "Agent"
            : "System";

      return `${label}\n${message.text}`;
    })
    .join("\n\n");
}

const renderer = await createCliRenderer({ exitOnCtrlC: true });

const outputText = new TextRenderable(renderer, {
  id: "output-text",
  content: formatMessages(messages),
  wrapMode: "word",
  fg: "#c0caf5",
});

const outputArea = new ScrollBoxRenderable(renderer, {
  flexGrow: 1,
  scrollY: true,
  stickyScroll: true,
  stickyStart: "bottom",
  border: true,
  borderStyle: "rounded",
  title: "Output",
  padding: 1,
});

outputArea.content.add(outputText);

const promptInput = new InputRenderable(renderer, {
  id: "prompt",
  placeholder: "Ask the agent…",
  width: "100%",
  backgroundColor: "#24283b",
  focusedBackgroundColor: "#414868",
  textColor: "#c0caf5",
  cursorColor: "#7aa2f7",
});

function refreshOutput() {
  outputText.content = formatMessages(messages);
  renderer.requestRender();
}

export function appendMessage(message: ChatMessage) {
  messages.push(message);
  refreshOutput();
}

export function updateLastAssistantMessage(text: unknown) {
  const displayText = toDisplayText(text);
  const last = messages.at(-1);
  if (last?.role === "assistant") {
    last.text = displayText;
  } else {
    messages.push({ role: "assistant", text: displayText });
  }
  refreshOutput();
}

async function handleSubmit(raw: unknown) {
  const prompt = toDisplayText(raw).trim();
  if (!prompt) return;

  appendMessage({ role: "user", text: prompt });
  promptInput.value = "";

  appendMessage({ role: "assistant", text: "Thinking…" });

  try {
    const response = await agentHandler(prompt);
    updateLastAssistantMessage(toDisplayText(response));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    updateLastAssistantMessage(`Error: ${message}`);
  }

  promptInput.focus();
}

promptInput.on(InputRenderableEvents.ENTER, handleSubmit);
promptInput.focus();

renderer.root.add(
  Box(
    {
      width: "100%",
      height: "100%",
      flexDirection: "column",
      gap: 1,
      padding: 1,
      backgroundColor: "#1a1b26",
    },
    outputArea,
    Box(
      {
        width: "100%",
        flexDirection: "column",
        gap: 0,
      },
      Text({ content: "Prompt", fg: "#565f89" }),
      promptInput,
    ),
  ),
);
