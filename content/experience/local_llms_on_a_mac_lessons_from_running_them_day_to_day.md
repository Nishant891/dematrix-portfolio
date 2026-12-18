---
date: 2026-12-15
---

# Local LLMs on a Mac: Lessons from Running Them Day to Day

[Ollama](https://ollama.com/) to [oMLX](https://github.com/jundot/omlx) to [Magnitude](https://github.com/magnitudedev/magnitude): a beginner’s map of model names, quantization, inference engines, and why 32 GB isn’t as much as it sounds.

I’ve been running AI models locally for quite sometime. The idea was simple: run one good model on my Mac, and use it from my other devices, like my Lenovo laptop and my phone. No API bills, no data leaving my machines, and a chance to finally understand what happens between “type a prompt” and “get an answer.”

It didn’t go as planned, but the my mistakes taught me more than a smooth setup would have. Here’s the path I took and what I’d tell anyone starting out.

**My hardware:** a Mac with a base M4 chip and 32 GB of memory, and a Lenovo laptop running Linux.

![My setup. The model runs on the Mac, and my laptop reaches it over Tailscale.](/images/writing/local-llms-on-a-mac-setup.webp)
*My setup. The model runs on the Mac, and my laptop reaches it over Tailscale.*

**How the devices talk:** Tailscale puts all my devices on one private, encrypted network, so the laptop can call the model on the Mac without opening any ports to the internet. Tailscale’s servers only help my devices find each other and swap keys; my prompts don’t pass through them. When both devices are on the same Wi-Fi or LAN, they connect directly using their local addresses, so the traffic stays inside my home network. Away from home, Tailscale still tries a direct connection first and only falls back to an encrypted relay if that fails. Run `tailscale status` to check: "direct" means the devices are talking to each other, "relay" means traffic is going through a relay.

## A few words you’ll keep seeing

- **Model:** a big file of numbers (called *parameters* or *weights*) that predicts the next word.
- **Token:** a word or a piece of a word. Models read and write in tokens.
- **Inference:** running a model to get an answer. Training makes the model; inference uses it.
- **Tokens per second (tok/s):** how fast the model writes. Above 10 feels usable; below 5 feels slow.
- **Harness:** the app or agent you actually talk to, like Pi, OpenCode or Claude Code. It sends your prompt to the model and provides tool_calls for it.

## Ollama, and the “32 GB is plenty” myth

I started where most people start: Ollama. One install, one command, and it worked. I ran Inkling 2 Mini, an open model, and connected it to Pi, a coding agent on my laptop.

I assumed 32 GB would let me run big models, maybe 27 billion parameters. That’s where I learned my first real lesson:

- **macOS doesn’t give the GPU all of your memory.** On my 32 GB Mac, the GPU could use about 25 GB by default. The rest belongs to macOS and your apps.
- **Model size = parameters × bits per number ÷ 8 approx.** A 27B model stored in 16-bit is about 54 GB. It simply doesn’t fit.
- **It fits once you compress it** (more on that below), but it’s still slow, for a reason I didn’t know about yet: memory bandwidth.

In Ollama, Inkling took 18.8 GiB (about 20 GB) of memory, leaving little room for anything else. Each Pi turn took 15–21 seconds. After five idle minutes Ollama unloaded the model, so the next request waited about 16 extra seconds while it reloaded.

## Learning to read a model’s name

To find better models, I started downloading them from Hugging Face (think of it as the GitHub of AI models). First I had to learn to read their names: they look like gibberish, but every piece meant something.

![Each part of a model’s file name tells you something. This is a typical GGUF file name, as you’d see it on Hugging Face.](/images/writing/local-llms-on-a-mac-model-name.webp)
*Each part of a model’s file name tells you something. This is a typical GGUF file name, as you’d see it on Hugging Face.*

Two parts matter most for beginners:

- **Instruct vs Thinking.** An *Instruct* model answers directly. A *Thinking* model reasons step by step first. It’s smarter on hard problems, but it writes more tokens, so it’s slower.
- **Quantization (Q4_K_M, 4-bit, 3-bit).** Each number in a model is normally stored in 16 bits. Quantization stores it in fewer, like 4 or 3. It’s like saving a photo by compressing it: the file shrinks a lot, and the quality drops only a little. A 27B model goes from about 54 GB at 16-bit to about 15 GB at 4-bit.

## llama.cpp, GGUF, and the four layers

The `.gguf` at the end of a file name is a file format. GGUF files are made for llama.cpp, the engine Ollama was originally built on. I downloaded GGUF models and ran them with llama.cpp directly. On my Mac it didn't work well for me, so I went looking for something built for Apple's chips.

That’s when the whole picture clicked. “Running a model” is really four layers stacked on top of each other:

![The same model can be served three ways. The harness on top doesn’t care which path is underneath.](/images/writing/local-llms-on-a-mac-four-layers.webp)
*The same model can be served three ways. The harness on top doesn’t care which path is underneath.*

- **Model file:** the format on disk (GGUF, or a folder of [safetensors](https://github.com/safetensors/safetensors) files).
- **Engine:** the code that does the math (llama.cpp, Apple’s MLX, or PyTorch with NVIDIA’s CUDA).
- **Server:** the program that loads the model and answers requests over an API (Ollama, oMLX, vLLM).
- **Harness:** the agent you use (Pi, OpenCode).

So what’s the difference between vLLM and oMLX? Both are servers. **vLLM** is built for NVIDIA GPU machines that serve many users at once. **oMLX** is built for one person on a Mac, on top of MLX, Apple’s own engine for its chips. Same job, different hardware.

## oMLX, and the trick that made Pi fast

oMLX is a Mac-only server built for coding agents. I moved to it with a smaller 3-bit build of the same model, and memory use dropped from 18.8 GiB to about 14 GB. Reading speed stayed about the same (around 120 tok/s), and it now writes at about 15 tok/s. It turned out my Ollama was also using MLX underneath, so the math was the same. The real difference was how oMLX handles memory and the cache.

Here’s the problem it solved. A coding agent like Pi resends the *whole* conversation every turn: its instructions, the list of tools, and everything said so far. Without a cache, the model re-reads all of it, every turn. In my Ollama logs, 75–90% of each turn was spent re-reading.

![A prefix cache keeps the model’s “notes” from the previous turn, so it only reads what’s new.](/images/writing/local-llms-on-a-mac-prefix-cache.webp)
*A prefix cache keeps the model’s “notes” from the previous turn, so it only reads what’s new.*

oMLX keeps those notes (the *prefix cache*, built from the model’s [*KV cache*](https://huggingface.co/blog/not-lain/kv-caching)) and saves them to the SSD, so they survive restarts. In a real Pi session, while Pi was building a slide deck for me, the dashboard showed:

- 94% of 812,309 prompt tokens came straight from the cache
- a 100% prefix hit rate
- about 114 tok/s reading the new part, and about 14 tok/s writing

I also tried a [**LoRA adapter**](https://medium.com/@shelikohan/low-rank-adapter-lora-explained-0d3677395639): a small add-on (about 108 MB) trained to make Inkling better at using Pi’s tools. Its makers report 22–33% fewer tool calls on long tasks. The trade-off: running an adapter on top of the model costs about 20% in speed. Every optimization has a price.

## The real speed limit is memory bandwidth

Even with all of this, long tasks still crawled.

The answer was the most important thing I learned. **How much memory you have decides what fits. How fast that memory is decides how fast the model writes.**

![Memory size decides if a model fits. Memory speed (bandwidth) decides how fast it writes.](/images/writing/local-llms-on-a-mac-memory-bandwidth.webp)
*Memory size decides if a model fits. Memory speed (bandwidth) decides how fast it writes.*

To write each new token, the chip has to read the model’s weights from memory. On a Mac, memory is *unified*: the CPU and GPU share one pool, which is why Macs can run big models at all. But the pipe between that memory and the GPU has a fixed width:

- base M4: 120 GB/s
- M4 Pro: 273 GB/s

A rough rule for “dense” models (ones that read every weight for every token): **tokens per second = bandwidth ÷ model size approx.** A 27B model at 4-bit is about 15 GB, so a base M4 tops out around 120 ÷ 15 = ~8 tok/s. That’s why “it fits” doesn’t mean “it’s usable.”

Models can beat this ceiling: Inkling wrote about 15 tok/s from a 14 GB file. Tricks like [*speculative decoding*](https://en.wikipedia.org/wiki/Speculative_decoding) (a fast helper drafts several tokens and the model checks them in one read) and [*mixture-of-experts*](https://en.wikipedia.org/wiki/Mixture_of_experts) designs (only part of the model runs per token) mean the full model isn’t read for every token. Still, the lesson stands: your chip matters as much as your RAM.

## Magnitude + a tiny 1.7B model, my best result

Then I tried two new things together.

**Magnitude** is an open-source inference engine built to run models bigger than your memory. As it’s been described, it treats GPU memory, RAM and the SSD as three tiers. It keeps the parts used for every token in the fastest place and fetches the rest just before they’re needed. On a PC with a separate graphics card that’s three tiers. On a Mac, where the CPU and GPU share memory, it’s really two: memory and the SSD.

![Magnitude’s idea: keep the busy parts of the model close. Many new models use only a small part of their weights per token, so the rest can wait in slower storage.](/images/writing/local-llms-on-a-mac-magnitude-tiers.webp)
*Magnitude’s idea: keep the busy parts of the model close. Many new models use only a small part of their weights per token, so the rest can wait in slower storage.*

**LFM3–1.7B** is a small model from Liquid AI, built for agents and tool calling. At 4-bit it’s about 1 GB, so it fits almost anywhere.

I paired them with **OpenCode**, an open-source coding agent. This tiny model wrote code and even used a browser to finish tasks on its own. On my hardware, a small model built for tool use, inside a good harness, did better than a bigger general model that was always fighting for memory. Magnitude’s tiering matters most for big models, and a 1.7B model fits in memory easily, so this pair was simply the best combination I tried.

## What I’d tell a beginner

- **Do the size math first.** Model size = ~(parameters × bits ÷ 8). On a 32 GB Mac, aim for model files of about 15 GB or less, so there’s room left for the cache and your apps.
- **Check your memory bandwidth, not just your RAM.** It sets your writing speed. Look up your chip before you buy a machine or download a model.
- **Use tools built for your hardware.** On a Mac, MLX-based servers like oMLX. On NVIDIA, vLLM or llama.cpp.
- **For agents, the prompt cache matters more than raw speed.** Watch the cache hit rate on your server’s dashboard.
- **Try small, specialised models.** LFM3–1.7B with OpenCode beat bigger models for me.
- **Every trick has a trade-off.** Adapters cost speed, fewer bits cost a little quality, and reasoning costs tokens. Measure before and after.

Running models locally taught me how the whole inference stack fits together: file formats, engines, servers, harnesses, and the hardware limits underneath. If you’re curious, start small, measure everything, and let the numbers guide you.
