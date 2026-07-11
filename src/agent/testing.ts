// Scripted backend for exercising the agent loop without a model — used to
// build/demo the timeline UI and to test repair, approval, and resume paths.
import type { ChatMessage, LLMBackend } from './types';

export class FakeBackend implements LLMBackend {
  private replies: string[];
  private index = 0;

  /** Each entry is one raw model reply (can be intentionally malformed). */
  constructor(replies: string[]) {
    this.replies = replies;
  }

  async decide(
    _messages: ChatMessage[],
    onToken?: (token: string) => void
  ): Promise<{ text: string; tokensPerSecond: number }> {
    const text =
      this.replies[this.index] ??
      '{"thought":"Out of scripted replies.","action":"finish","args":{"summary":"done"},"confidence":1}';
    this.index++;
    if (onToken) {
      for (const chunk of text.match(/.{1,8}/gs) ?? []) {
        onToken(chunk);
        await new Promise(r => setTimeout(r, 30));
      }
    }
    return { text, tokensPerSecond: 42 };
  }
}

/** A storm-prep scripted mission incl. one malformed reply (repair beat). */
export const DEMO_REPLIES: string[] = [
  '{"thought":"First I need to know the environment.","action":"get_environment","args":{},"confidence":0.95}',
  'I think we should {"thought":"broken', // triggers the repair path
  '{"thought":"Storm prep: build the shelter checklist.","action":"add_checklist_items","args":{"checklist":"storm","items":["collect drinking water","secure tarp low to ground","gather dry firewood","charge phone with power bank"]},"confidence":0.9}',
  '{"thought":"Mark a sheltered spot away from lone trees.","action":"set_waypoint","args":{"name":"shelter site","lat":0,"lon":0},"confidence":0.8}',
  '{"thought":"The user may want help coming. I will draft an SMS.","action":"draft_emergency_sms","args":{"message":"Storm incoming at my location, hunkering down. Will check in after."},"confidence":0.85}',
  '{"thought":"All prepared. Summarizing.","action":"finish","args":{"summary":"Storm checklist created, shelter waypoint set. SMS draft was handled per your decision."},"confidence":0.95}',
];
