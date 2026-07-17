import type { ChatMessage, SessionTokens } from "./types/type";
import fs from "fs";

export class Session {
  public session_token_map = new Map<string, SessionTokens>();
  private path = "/sessions";

  createSession(sessionName: string) {
    fs.promises.writeFile(`${this.path}/${sessionName}`, JSON.stringify({}));
    this.session_token_map.set(sessionName, { input: 0, output: 0, total: 0 });
  }

  listSession() {
    return Array.from(this.session_token_map.keys());
  }

  async getSession(sessionName: string) {
    const content = await fs.promises.readFile(`${this.path}/${sessionName}`, "utf8")
      .then((content) => JSON.parse(content));
    const tokens = this.session_token_map.get(sessionName);
    return { content: content, tokens };
  }

  async writeSession(sessionName: string, content: ChatMessage) {
    const wrote = await fs.promises.writeFile(
      `${this.path}/${sessionName}`,
      JSON.stringify(content),
    );
    console.log(`wrote ${content} to ${sessionName} here is the proof ${wrote}`);
  }
}
