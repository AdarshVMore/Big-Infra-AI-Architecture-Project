// import { GoogleGenAI } from "@google/genai";
// import { promisify } from "node:util";
// import { exec } from "node:child_process";
// import { stderr, stdout } from "node:process";

// const execAsync = promisify(exec);

// const ai = new GoogleGenAI({});

// const userPrompt = "list all the files present in current folder";
// const systemPrompt = "";

// const GEMINI_API_KEY = "";

// const bashTool = {
//   type: "function",
//   name: "bash_tool",
//   description: "runs bash commands",
//   parameters: {
//     type: "object",
//     properties: {
//       command: {
//         type: "string",
//         description: "command to run in bash",
//       },
//     },
//     required: ["command"],
//   },
// };

// const availableFunctions = {
//   async bash_tool({ command }) {
//     try{
//         const {stdout, stderr} = await execAsync(command)
//         return {sucess:true , stderr, stdout}
//     }
//     catch(err){
//         return {
//             sucess: false,
//             stdout: err.stdout ?? "",
//             stderr: err.stderr ?? err.message
//         }
//     }
//   }
// };

// const history = [
//   {
//     type: "user_input",
//     content: [{ type: "text", text: "list all the files present in current folder" }],
//   },
// ];

// let interaction;

// async function AIResponse(prompt){
//     interaction = await ai.interactions.create({
//       model: "gemini-3.5-flash",
//       prompt,
//       tools: [bashTool],
//       previous_interaction_id: previousId,
//     });

//     return interaction
// }

// async function agentLoop(prompt) {

//   while (true) {
//     const currentInteraction = await AIResponse(prompt)

//     const functionResults = [];
//     for (const step of currentInteraction.steps) {
//       if (step.type === "function_call") {
//         const result = await availableFunctions[step.name](step.arguments);
//         console.log(
//           `Called ${step.name}(${JSON.stringify(step.arguments)}) →`,
//           result,
//         );
//         const fnResult = {
//           type: "function_result",
//           name: step.name,
//           call_id: step.id,
//           result: [{ type: "text", text: JSON.stringify(result) }],
//         };
//         functionResults.push(fnResult);
//         history.push(fnResult);
//       }
//     }

//     if (functionResults.length === 0) break;

//     let input = functionResults;
//     await AIResponse(input)

//     previousId = currentInteraction.id;
//   }

//   console.log(currentInteraction.output_text);
//   console.log(history)
// }

// agentLoop(userPrompt)

import { GoogleGenAI } from "@google/genai";
import { exec } from "node:child_process";
import { promisify } from "node:util";

const execAsync = promisify(exec);

console.log(process.env.GEMINI_API_KEY);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const bashTool: any = {
  type: "function",
  name: "bash_tool",
  description: "Runs bash commands on the machine.",
  parameters: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "The bash command to execute.",
      },
    },
    required: ["command"],
  },
};

const availableFunctions = {
  async bash_tool({ command }: { command: string }) {
    try {
      const { stdout, stderr } = await execAsync(command);

      return {
        success: true,
        stdout,
        stderr,
      };
    } catch (err: any) {
      return {
        success: false,
        stdout: err.stdout ?? "",
        stderr: err.stderr ?? err.message,
      };
    }
  },
};

async function AIResponse(input: any, previousInteractionId?: string) {
  return ai.interactions.create({
    model: "gemini-2.5-flash",
    input,
    tools: [bashTool],
    previous_interaction_id: previousInteractionId,
  });
}

export async function agentLoop(userPrompt: string) {
  let input: any = userPrompt;
  let previousInteractionId: string | undefined;

  while (true) {
    const interaction: any = await AIResponse(input, previousInteractionId);

    console.log("interaction ====> ", interaction);

    const functionResults = [];

    for (const step of interaction.steps) {
      if (step.type !== "function_call") continue;

      const tool =
        availableFunctions[step.name as keyof typeof availableFunctions];

      if (!tool) {
        throw new Error(`Unknown tool: ${step.name}`);
      }

      console.log(`Running: ${step.arguments.command}`);

      const result = await tool(step.arguments);

      console.log(result);

      functionResults.push({
        type: "function_result",
        name: step.name,
        call_id: step.id,
        result: [
          {
            type: "text",
            text: JSON.stringify(result),
          },
        ],
      });
    }

    if (functionResults.length === 0) {
      console.log(interaction.output_text);
      return {
        response: interaction.output_text,
        inputToken: interaction.usage.total_input_tokens,
        outputToken: interaction.usage.total_output_tokens,
        totalToken: interaction.usage.total_tokens,
      };
    }

    input = functionResults;
    previousInteractionId = interaction.id;
    // this previousInteractId is used to get the resaoning did at this interaction Id to get this current result,
    // reasoning for a specific response from AI is stored beside this InteractionId
    // without it AI loses the chain of reasoning, on how did this response come from
  }
}

agentLoop("hii");
