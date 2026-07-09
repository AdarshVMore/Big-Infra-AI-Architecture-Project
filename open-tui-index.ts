import {
  Box,
  createCliRenderer,
  Input,
  InputRenderableEvents,
  ScrollBox,
  Text,
} from "@opentui/core";
import { debug } from "console";
import fs from "fs"
import { promisify } from "util";


type MessageRole = "user" | "assistant" | "system";

export type ChatMessage = {
  role: MessageRole;
  text: string;
};

export type AgentHandler = (prompt: string) => Promise<string> | string;
const fsAsync = promisify(fs.appendFileSync)

async function debugInFile(...args: any[]){
    fs.appendFileSync("debug.log", args.map(String).join(" ") + "\n")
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

const outputText = Text({
  content: formatMessages(messages),
  wrapMode: "word",
  fg: "#c0caf5",
});

const outputArea = ScrollBox(
  {
    flexGrow: 1,
    scrollY: true,
    stickyScroll: true,
    stickyStart: "bottom",
    border: true,
    borderStyle: "rounded",
    title: "Output",
    padding: 1,
  },
  outputText,
);

const promptInput = Input({
  id: "prompt",
  placeholder: "Ask the agent…",
  width: "100%",
  backgroundColor: "#24283b",
  focusedBackgroundColor: "#414868",
  textColor: "#c0caf5",
  cursorColor: "#7aa2f7",
});

function refreshOutput() {
  (outputText as unknown as { content: string }).content =
    formatMessages(messages);
  renderer.requestRender();
}

export function appendMessage(message: ChatMessage) {
  debugInFile(message)
  messages.push(message);
  refreshOutput();
}

export function updateLastAssistantMessage(text: string) {
  const last = messages.at(-1);
  if (last?.role === "assistant") {
    last.text = text;
  } else {
    messages.push({ role: "assistant", text });
  }
  refreshOutput();
}

async function handleSubmit(raw: string) {
    debugInFile(raw);
  const prompt = raw.trim();
  if (!prompt) return;

  appendMessage({ role: "user", text: prompt });
  promptInput.value = "";

  appendMessage({ role: "assistant", text: "Thinking…" });

  try {
    const response = await agentHandler(prompt);
    updateLastAssistantMessage(response);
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
