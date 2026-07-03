import { BaseLlm } from '@google/adk';
import type { BaseLlmConnection } from '@google/adk';
import type { LlmRequest, LlmResponse } from '@google/adk';
import { FinishReason } from '@google/genai';
import type { Content, Part, FunctionDeclaration } from '@google/genai';
import axios from 'axios';
import chalk from 'chalk';
import { logger } from '../utils/logger.js';

interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string | null;
  tool_calls?: {
    id: string;
    type: 'function';
    function: { name: string; arguments: string };
  }[];
  tool_call_id?: string;
  name?: string;
}

interface OpenAITool {
  type: 'function';
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
}

function convertContentsToMessages(
  contents: Content[],
  systemInstruction?: string,
): OpenAIMessage[] {
  const messages: OpenAIMessage[] = [];
  if (systemInstruction) {
    messages.push({ role: 'system', content: systemInstruction });
  }
  for (const content of contents) {
    if (!content.parts || content.parts.length === 0) continue;
    if (content.role === 'user') {
      const functionResponseParts = content.parts.filter(p => p.functionResponse?.name);
      if (functionResponseParts.length > 0) {
        for (const part of functionResponseParts) {
          const response = part.functionResponse!.response ?? {};
          const contentStr = typeof response === 'string' ? response : JSON.stringify(response);
          messages.push({
            role: 'tool',
            content: contentStr,
            tool_call_id: `call_${part.functionResponse!.name}`,
            name: part.functionResponse!.name,
          });
        }
      } else {
        const text = content.parts.map((p) => p.text ?? '').join('');
        messages.push({ role: 'user', content: text || '' });
      }
    } else if (content.role === 'model') {
      const textParts: string[] = [];
      const toolCalls: OpenAIMessage['tool_calls'] = [];
      for (const part of content.parts) {
        if (part.text) {
          textParts.push(part.text);
        } else if (part.functionCall?.name) {
          const id = `call_${part.functionCall.name}`;
          toolCalls.push({
            id,
            type: 'function',
            function: {
              name: part.functionCall.name,
              arguments: JSON.stringify(part.functionCall.args ?? {}),
            },
          });
        }
      }
      const msg: OpenAIMessage = {
        role: 'assistant',
        content: textParts.length > 0 ? textParts.join('') : null,
      };
      if (toolCalls.length > 0) {
        msg.tool_calls = toolCalls;
      }
      messages.push(msg);
    } else if (content.role === 'function' || content.role === 'tool') {
      for (const part of content.parts) {
        if (part.functionResponse?.name) {
          const response = part.functionResponse.response ?? {};
          const contentStr = typeof response === 'string' ? response : JSON.stringify(response);
          messages.push({
            role: 'tool',
            content: contentStr,
            tool_call_id: `call_${part.functionResponse.name}`,
            name: part.functionResponse.name,
          });
        }
      }
    }
  }
  return messages;
}

function normalizeSchemaType(val: unknown): unknown {
  if (val === null || val === undefined) return val;
  if (Array.isArray(val)) return val.map(normalizeSchemaType);
  if (typeof val === 'object') {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (k === 'type' && typeof v === 'string') {
        obj[k] = v.toLowerCase();
      } else {
        obj[k] = normalizeSchemaType(v);
      }
    }
    return obj;
  }
  return val;
}

function convertToolDeclarations(
  functionDeclarations?: FunctionDeclaration[],
): OpenAITool[] {
  if (!functionDeclarations) return [];
  return functionDeclarations.filter((fd) => fd.name).map((fd) => ({
    type: 'function' as const,
    function: {
      name: fd.name!,
      description: fd.description,
      parameters: normalizeSchemaType(fd.parameters) as Record<string, unknown> | undefined,
    },
  }));
}

function convertResponseToLlmResponse(
  data: Record<string, unknown>,
): LlmResponse {
  const choices = data.choices as Array<Record<string, unknown>> | undefined;
  if (!choices || choices.length === 0) {
    return { errorCode: 'NO_CHOICES', errorMessage: 'No choices returned' };
  }
  const choice = choices[0];
  const message = choice.message as Record<string, unknown> | undefined;
  if (!message) {
    return { errorCode: 'NO_MESSAGE', errorMessage: 'No message in choice' };
  }

  const parts: Part[] = [];
  if (message.content && typeof message.content === 'string') {
    parts.push({ text: message.content });
  }

  const toolCalls = message.tool_calls as
    | Array<{
        id: string;
        type: string;
        function: { name: string; arguments: string };
      }>
    | undefined;
  if (toolCalls) {
    for (const tc of toolCalls) {
      parts.push({
        functionCall: {
          name: tc.function.name,
          args: JSON.parse(tc.function.arguments),
        },
      });
    }
  }

  const content: Content = { role: 'model', parts };
  const usage = data.usage as
    | { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }
    | undefined;

  const finishReason = mapFinishReason(choice.finish_reason as string | undefined);

  return {
    content,
    finishReason,
    usageMetadata: usage
      ? {
          promptTokenCount: usage.prompt_tokens ?? 0,
          candidatesTokenCount: usage.completion_tokens ?? 0,
          totalTokenCount: usage.total_tokens ?? 0,
        }
      : undefined,
  };
}

function mapFinishReason(fr?: string): FinishReason | undefined {
  if (!fr) return undefined;
  switch (fr.toLowerCase()) {
    case 'stop': return FinishReason.STOP;
    case 'length': return FinishReason.MAX_TOKENS;
    case 'tool_calls': return FinishReason.STOP;
    case 'safety': return FinishReason.SAFETY;
    case 'recitation': return FinishReason.RECITATION;
    default: return FinishReason.OTHER;
  }
}

interface AccumulatedToolCall {
  index: number;
  id: string;
  name: string;
  arguments: string;
}

function buildToolCallParts(accumulated: AccumulatedToolCall[]): Part[] {
  return accumulated.map((tc) => ({
    functionCall: {
      name: tc.name,
      args: tc.arguments ? JSON.parse(tc.arguments) : {},
    },
  }));
}

export class OpenAILlm extends BaseLlm {
  static readonly supportedModels: Array<string | RegExp> = [
    /openai\/.*/,
    /nvidia\/.*/,
  ];

  private baseUrl: string;
  private apiKey: string;

  constructor(params: { model: string }) {
    super(params);
    this.baseUrl =
      process.env['OPENAI_BASE_URL'] ?? 'http://localhost:9000/v1';
    this.apiKey = process.env['OPENAI_API_KEY'] ?? 'not-needed';
  }

  async *generateContentAsync(
    llmRequest: LlmRequest,
    stream?: boolean,
    abortSignal?: AbortSignal,
  ): AsyncGenerator<LlmResponse> {
    const systemInstruction =
      llmRequest.config?.systemInstruction as string | undefined;

    const toolDeclarations: FunctionDeclaration[] = [];
    if (llmRequest.config?.tools) {
      for (const tool of llmRequest.config.tools) {
        if ('functionDeclarations' in tool) {
          const td = tool as { functionDeclarations?: FunctionDeclaration[] };
          if (td.functionDeclarations) {
            toolDeclarations.push(...td.functionDeclarations);
          }
        }
      }
    }

    const messages = convertContentsToMessages(
      llmRequest.contents,
      systemInstruction,
    );
    const tools = convertToolDeclarations(toolDeclarations);

    const requestBody: Record<string, unknown> = {
      model: llmRequest.model ?? this.model,
      messages,
      stream: stream ?? false,
    };

    if (tools.length > 0) {
      requestBody.tools = tools;
    }

    if (llmRequest.config?.maxOutputTokens) {
      requestBody.max_tokens = llmRequest.config.maxOutputTokens;
    }
    if (llmRequest.config?.temperature !== undefined) {
      requestBody.temperature = llmRequest.config.temperature;
    }
    if (llmRequest.config?.topP !== undefined) {
      requestBody.top_p = llmRequest.config.topP;
    }

    logger.spinner('Thinking...');

    if (stream) {
      yield* this.streamResponse(requestBody, abortSignal);
    } else {
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        requestBody,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
          signal: abortSignal,
          timeout: 300000,
        },
      );
      logger.stop();
      const llmResponse = convertResponseToLlmResponse(response.data);
      yield llmResponse;
    }
  }

  private async *streamResponse(
    requestBody: Record<string, unknown>,
    abortSignal?: AbortSignal,
  ): AsyncGenerator<LlmResponse> {
    const response = await axios.post(
      `${this.baseUrl}/chat/completions`,
      requestBody,
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        signal: abortSignal,
        responseType: 'stream',
        timeout: 300000,
      },
    );

    const stream = response.data as AsyncIterable<Buffer>;
    let currentText = '';
    const toolCallsAcc: AccumulatedToolCall[] = [];
    let reasoningText = '';
    let hasContent = false;
    let hasReasoning = false;

    for await (const chunk of stream) {
      const lines = chunk.toString('utf-8').split('\n');
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const jsonStr = line.slice(6).trim();
        if (jsonStr === '[DONE]') break;
        try {
          const parsed = JSON.parse(jsonStr);
          const delta = parsed.choices?.[0]?.delta;
          if (!delta) {
            continue;
          }

          const reasoning = delta.reasoning ?? delta.reasoning_content as string | undefined;
          if (reasoning) {
            if (!hasReasoning) {
              logger.stop();
              logger.section('Thinking');
              hasReasoning = true;
            }
            const newPart = reasoning.slice(reasoningText.length);
            if (newPart) {
              logger.write(newPart, chalk.dim);
            }
            reasoningText = reasoning;
            continue;
          }

          if (reasoningText && !reasoning) {
            reasoningText = '';
          }

          const text = delta.content ?? '';
          if (text) {
            if (!hasContent) {
              logger.stop();
              logger.section('Response', logger['colors'].model);
              hasContent = true;
            }
            currentText += text;
            yield {
              content: { role: 'model', parts: [{ text: currentText }] },
              partial: true,
            };
          }

          const tcs = delta.tool_calls as Array<{
            index: number;
            id?: string;
            type?: string;
            function?: { name?: string; arguments?: string };
          }> | undefined;

          if (tcs) {
            logger.stop();
            for (const tc of tcs) {
              let acc = toolCallsAcc.find((a) => a.index === tc.index);
              if (!acc) {
                acc = { index: tc.index, id: '', name: '', arguments: '' };
                toolCallsAcc.push(acc);
              }
              if (tc.id) acc.id = tc.id;
              if (tc.function?.name) acc.name = tc.function.name;
              if (tc.function?.arguments) acc.arguments += tc.function.arguments;
            }
          }
        } catch {
          // skip parse errors
        }
      }
    }

    logger.stop();

    if (toolCallsAcc.length > 0) {
      yield {
        content: {
          role: 'model',
          parts: buildToolCallParts(toolCallsAcc),
        },
        turnComplete: true,
      };
    } else if (currentText) {
      yield {
        content: {
          role: 'model',
          parts: [{ text: currentText }],
        },
        turnComplete: true,
      };
    } else {
      yield {
        content: {
          role: 'model',
          parts: [],
        },
        turnComplete: true,
      };
    }
  }

  async connect(_llmRequest: LlmRequest): Promise<BaseLlmConnection> {
    throw new Error('Live connection not supported for local models');
  }
}
