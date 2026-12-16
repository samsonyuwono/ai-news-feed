-- Starter topics and keywords. Safe to re-run: it upserts on slug.
-- Tune the keyword lists once real stories arrive (Stage 1 topic tagging).
INSERT INTO topics (slug, name, keywords) VALUES
  ('llms', 'LLMs', ARRAY['llm', 'large language model', 'gpt', 'claude', 'gemini', 'llama', 'transformer', 'fine-tuning', 'context window', 'tokenizer']),
  ('agents', 'Agents', ARRAY['agent', 'agentic', 'tool use', 'function calling', 'mcp', 'autonomous', 'multi-agent', 'computer use']),
  ('research', 'Research', ARRAY['paper', 'arxiv', 'benchmark', 'dataset', 'state-of-the-art', 'interpretability', 'alignment', 'reinforcement learning']),
  ('open-source-models', 'Open-source models', ARRAY['open source', 'open-source', 'open weights', 'open-weight', 'hugging face', 'mistral', 'qwen', 'deepseek', 'gguf']),
  ('tools', 'Tools', ARRAY['sdk', 'framework', 'library', 'api', 'copilot', 'cursor', 'langchain', 'vector database', 'rag', 'cli']),
  ('policy', 'Policy', ARRAY['regulation', 'policy', 'eu ai act', 'copyright', 'lawsuit', 'safety', 'government', 'executive order', 'export controls']),
  ('industry', 'Industry', ARRAY['funding', 'raises', 'acquisition', 'acquires', 'startup', 'ipo', 'valuation', 'layoffs', 'partnership', 'revenue'])
ON CONFLICT (slug) DO UPDATE
  SET name = EXCLUDED.name,
      keywords = EXCLUDED.keywords;
