import { Session } from "./sessions"
import type { ChatMessage } from "./types/type"

export class ContextManagement{
    private content:ChatMessage[]

    constructor(content:ChatMessage[], private session:Session){
        this.content = content
        this.session = session
    }

    calculateTokens(sessionId:string, inputToken:number, outputToken:number, totalToken:number){
        const currentSession = this.session.session_token_map.get(sessionId)
        if(!currentSession){
            throw new Error("this sessionId does not exist, or there is no current session")
        }
        currentSession.input += inputToken
        currentSession.output += outputToken
        currentSession.total += totalToken
    }

    compact(sessionId:string){

    }

    summarize(sessionId:string){

    }

    isolate(sessionId:string){

    }

}