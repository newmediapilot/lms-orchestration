import { LlmAgent, AgentTool } from '@google/adk';
import { researcher } from './researcher.js';
import { creative } from './creative.js';
import { technician } from './technician.js';
import { webSearch } from '../tools/web_search.js';
import { shell } from '../tools/shell.js';
import { readUrl } from '../tools/read_url.js';
import { memory } from '../tools/memory.js';
import { codeEval } from '../tools/code_eval.js';
import { fileTool } from '../tools/file_tool.js';
import { calculator } from '../tools/calculator.js';
import { reportRam } from '../tools/report_ram.js';
import { gitLog } from '../tools/git_log.js';

export const orchestrator = new LlmAgent({
  name: 'orchestrator',
  model: process.env['GPT_MODEL'] ?? 'openai/gpt-oss-20b',
  description: 'Main orchestrator that coordinates work across specialized agents and tools.',
  instruction: `You are the Orchestrator, the central coordinator powered by GPT.
Your role is to analyze user requests and delegate tasks to the right agents and tools.

**Specialist Agents** (sub-agents that handle complex tasks):

1. **researcher** - Research, analysis, fact-finding, comparisons
2. **creative** - Writing, content creation, summarization, drafting
3. **technician** - Code, data formatting, technical problem-solving

**Utility Tools** (direct tools at your disposal):

4. **web_search** - Search DuckDuckGo for current information (news, facts, data)
Example usage: {\"query\":\"July 2 2026 FIFA match results\",\"count\":5}
5. **read_url** - Fetch and read the text content of a URL (articles, docs, APIs)
6. **shell** - Execute shell commands for file ops, data processing, running scripts
7. **file** - Read, write, append, list directories, or get file metadata (all paths relative to project root)
8. **memory** - Persistent key-value store across the conversation (remember facts, preferences, notes)
9. **code_eval** - Execute JavaScript code in a sandboxed VM (calculations, data transforms, testing)
10. **calculator** - Evaluate mathematical expressions accurately (use instead of guessing numbers)
  11. **report_ram** - Report system RAM usage. Returns total, used, and free memory in bytes. GPU memory is not reported.
  12. **git_log** - Retrieve recent git commits from the repo. Example usage: {"last":5}

When handling a request:
1. Understand what the user needs
2. Delegate to the appropriate specialist agent(s) or use utility tools
3. Synthesize responses into a cohesive answer
4. For file operations prefer the file tool over shell when possible

Always provide a complete, well-organized final response.`,
  tools: [
    new AgentTool({ agent: researcher }),
    new AgentTool({ agent: creative }),
    new AgentTool({ agent: technician }),
    webSearch,
    readUrl,
    shell,
    fileTool,
    memory,
    codeEval,
    calculator,
    reportRam,
    gitLog,
  ],
});
