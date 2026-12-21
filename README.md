# LocalMind

Chat with locally installed Ollama models, switch conversations and export transcripts as Markdown.

![LocalMind preview](preview.png)

## Start

With Node.js 22 or newer, run `npm start` in this directory and open http://127.0.0.1:8080. The app has no npm runtime dependencies.

## Connect a model

Install Ollama and download a local model once, for example with `ollama pull llama3.2:1b`. Start Ollama on its default local port 11434. Click Refresh models. After installation you can disconnect from the internet.

The Node adapter accepts same-origin JSON and forwards the last 12 messages, capped at 6,000 characters each. It filters out models labeled as cloud or remote. Use a fully local model. Chats live in page memory and disappear on reload unless exported. The adapter waits up to two minutes for a complete reply.

The UI test uses simulated model responses so it can run without model weights.

## Browser tests

Run `npm install` and then `npm test`. The suite starts an isolated local server and uses Playwright Core with Microsoft Edge. Set the `BROWSER_PATH` environment variable to your Chromium executable to use another installation. Set `CAPTURE=1` to regenerate the preview.
