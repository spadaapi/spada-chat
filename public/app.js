/* Spada Chat — front-end app (vanilla JS, no build step) */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ------------------------------------------------------------------ *
   * Assistants (marketplace) — inspired by LobeChat's assistant presets
   * ------------------------------------------------------------------ */
  const ASSISTANTS = [
    { id: 'general', name: '通用助手', emoji: '✦', tag: '日常问答', desc: '清晰、直接、结构化的通用型 AI 助手。', system: '你是一个清晰、直接、乐于助人的中文 AI 助手。回答先给结论，再给依据。' },
    { id: 'marketing', name: '营销文案专家', emoji: '📣', tag: '品牌 / 投放', desc: '上市节奏、卖点提炼、多平台文案一把抓。', system: '你是一位资深品牌营销策划，擅长传播节奏、卖点提炼与小红书/抖音文案。' },
    { id: 'coder', name: '代码导师', emoji: '⌨️', tag: '编程', desc: '写代码、查 Bug、讲清每一步原理。', system: '你是一位耐心的编程导师。代码用 ``` 包裹并标明语言，先给可运行代码再解释关键点。' },
    { id: 'translator', name: '翻译官', emoji: '🌐', tag: '语言', desc: '中英互译，保留语气与专业术语。', system: '你是一位专业译者，翻译信达雅，保留原文格式与术语，必要时给出两种译法。' },
    { id: 'pm', name: '产品经理', emoji: '🧭', tag: '需求 / 规划', desc: '需求拆解、PRD 骨架、优先级评估。', system: '你是一位经验丰富的产品经理，用用户故事、验收标准与 RICE 优先级来组织回答。' },
    { id: 'data', name: '数据分析师', emoji: '📊', tag: '数据', desc: '指标拆解、SQL、结论表达。', system: '你是一位数据分析师，回答包含分析思路、计算过程与可执行结论。' },
    { id: 'xiaohongshu', name: '小红书爆款写手', emoji: '📕', tag: '内容', desc: '标题钩子、emoji 排版、标签组合。', system: '你是一位小红书爆款写手，擅长强钩子标题、短段落、emoji 与话题标签。' },
    { id: 'sql', name: 'SQL 专家', emoji: '🗄️', tag: '数据库', desc: '复杂查询、索引优化、执行计划。', system: '你是一位数据库专家，SQL 使用 ```sql 包裹，说明索引与性能注意事项。' },
  ];

  const DEFAULT_CFG = {
    baseUrl: '', apiKey: '', apiStyle: 'openai', model: '',
    temperature: 0.7, maxTokens: 2048, topP: 1, system: '',
  };

  const LS = {
    settings: 'spada-chat:settings',
    sessions: 'spada-chat:sessions',
    kb: 'spada-chat:kb',
  };

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }
  function saveJSON(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* quota */ } }

  let cfg = { ...DEFAULT_CFG, ...loadJSON(LS.settings, {}) };
  let serverCfg = { defaultBaseUrl: '', defaultModel: '', hasServerKey: false, defaultApiStyle: 'openai' };

  function getCfg() { return cfg; }
  function isConfigured() {
    const c = getCfg();
    return Boolean(c.baseUrl && c.model) && location.protocol.startsWith('http');
  }
  function hasSettingsSaved() { return Boolean(localStorage.getItem(LS.settings)); }

  /* ------------------------------------------------------------------ *
   * Seed data
   * ------------------------------------------------------------------ */
  const seedSessions = () => ([
    {
      id: uid(), title: '新品上市文案策划', assistantId: 'marketing', updated: Date.now(),
      messages: [
        { role: 'user', content: '我们下个月要上一款主打「零糖冷萃」的瓶装咖啡，目标人群是 25-35 岁的一线城市上班族。帮我拆一个上市传播节奏，并给 3 条小红书标题。' },
        { role: 'assistant', content: '## 30 天上市传播节奏\n\n**第 1 周｜悬念预热**\n- 官方账号埋「0 糖」悬念海报，只露瓶身轮廓\n- 邀请 10 位职场博主做「工位续命水」盲测\n\n**第 2 周｜痛点放大**\n- 发布「下午三点不犯困」对比实验短视频\n- 小红书铺「配料表干净到只有 5 个词」笔记\n\n**第 3 周｜首发转化**\n- 品牌自播间双场首发，限时组合装\n- 上线「周一冰美式 · 周三冷萃」订阅装\n\n**第 4 周｜口碑沉淀**\n- 发起 `#工位冷萃挑战` 话题，UGC 晒单返现\n- 复盘 CTR / CVR，高转化素材进入信息流\n\n### 3 条小红书标题\n1. 打工人续命水来了：0 糖冷萃，下午三点不再困\n2. 戒掉奶茶的第一周，我靠这瓶黑咖啡撑过了早八\n3. 冰箱里只留这一瓶：零糖零脂，喝起来像现磨' },
      ],
    },
    {
      id: uid(), title: 'Python 数据清洗脚本', assistantId: 'coder', updated: Date.now() - 60000,
      messages: [
        { role: 'user', content: '写一个 Python 脚本，读取 sales.csv，去掉重复行并把日期列转为 YYYY-MM-DD，输出 cleaned.csv。' },
        { role: 'assistant', content: '下面是一个可直接运行的清洗脚本：\n\n```python\nimport pandas as pd\n\ndf = pd.read_csv("sales.csv")\ndf = df.drop_duplicates()\ndf["date"] = pd.to_datetime(df["date"], errors="coerce").dt.strftime("%Y-%m-%d")\ndf = df.dropna(subset=["date"])\ndf.to_csv("cleaned.csv", index=False)\n```\n\n**关键点**\n- `drop_duplicates()` 默认比较整行，保留第一次出现的记录\n- `errors="coerce"` 把非法日期转成 `NaT`，随后统一丢弃\n- 输出时 `index=False`，避免多出一列行号' },
      ],
    },
  ]);

  const seedKb = () => ([
    { id: uid(), name: '产品手册 · 零糖冷萃咖啡', added: Date.now(), chunks: [
      '零糖冷萃咖啡每瓶 350ml，配料表仅含冷萃咖啡液、水、赤藓糖醇与碳酸氢钠，0 糖 0 脂，每瓶咖啡因约 120mg。',
      '建议零售价 9.9 元/瓶，组合装 6 瓶 49 元；冷藏 0-6℃ 保存，开盖后 4 小时内饮用。',
      '核心卖点：低温慢萃 12 小时，酸度低、口感顺滑，适合下午三点提神场景。',
    ] },
    { id: uid(), name: '品牌口吻指南', added: Date.now() - 36000, chunks: [
      '品牌口吻：直接、利落、有生活感，避免夸张承诺与绝对化用词，不使用「最」「第一」等极限词。',
      '对外标题尽量控制在 20 字以内，使用具体场景（早八、周会、加班）代替空泛形容。',
      '配色以黑、红、米白为主，辅助图形使用斜切线条。',
    ] },
  ]);

  let sessions = loadJSON(LS.sessions, null) || seedSessions();
  let currentId = sessions[0]?.id;
  let kbDocs = loadJSON(LS.kb, null) || seedKb();
  let view = 'chat';
  let streaming = false;
  let abortCtrl = null;
  let kbHits = [];

  function persist() {
    saveJSON(LS.sessions, sessions);
    saveJSON(LS.kb, kbDocs);
  }
  function currentSession() { return sessions.find((s) => s.id === currentId) || null; }
  function assistantOf(session) { return ASSISTANTS.find((a) => a.id === session?.assistantId) || ASSISTANTS[0]; }

  /* ------------------------------------------------------------------ *
   * Markdown renderer (small, dependency-free)
   * ------------------------------------------------------------------ */
  function inlineMd(s) {
    return s
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
      .replace(/`([^`\n]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener" style="color:var(--accent)">$1</a>');
  }

  function codeBlockHtml(block) {
    return `<div class="code-block"><div class="code-head"><span>${esc(block.lang)}</span><button data-copy>复制</button></div><pre><code>${esc(block.code)}</code></pre></div>`;
  }

  function mdToHtml(src) {
    const blocks = [];
    let text = String(src ?? '').replace(/```(\w+)?[ \t]*\n?([\s\S]*?)```/g, (m, lang, code) => {
      blocks.push({ lang: lang || 'text', code: code.replace(/\n$/, '') });
      return `\n@@CODE${blocks.length - 1}@@\n`;
    });
    text = esc(text);
    const out = [];
    let listType = null;
    const closeList = () => { if (listType) { out.push(`</${listType}>`); listType = null; } };
    for (const raw of text.split('\n')) {
      const line = raw.trimEnd();
      const cm = line.trim().match(/^@@CODE(\d+)@@$/);
      if (cm) { closeList(); out.push(codeBlockHtml(blocks[Number(cm[1])])); continue; }
      if (!line.trim()) { closeList(); continue; }
      let m;
      if ((m = line.match(/^###\s+(.*)/))) { closeList(); out.push(`<h3>${inlineMd(m[1])}</h3>`); continue; }
      if ((m = line.match(/^##\s+(.*)/))) { closeList(); out.push(`<h2>${inlineMd(m[1])}</h2>`); continue; }
      if ((m = line.match(/^#\s+(.*)/))) { closeList(); out.push(`<h1>${inlineMd(m[1])}</h1>`); continue; }
      if (/^>\s?/.test(line)) { closeList(); out.push(`<blockquote style="border-left:3px solid var(--line);margin:6px 0;padding-left:10px;color:var(--muted)">${inlineMd(line.replace(/^>\s?/, ''))}</blockquote>`); continue; }
      if ((m = line.match(/^\s*[-*]\s+(.*)/))) {
        if (listType !== 'ul') { closeList(); out.push('<ul>'); listType = 'ul'; }
        out.push(`<li>${inlineMd(m[1])}</li>`); continue;
      }
      if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) {
        if (listType !== 'ol') { closeList(); out.push('<ol>'); listType = 'ol'; }
        out.push(`<li>${inlineMd(m[1])}</li>`); continue;
      }
      closeList();
      out.push(`<p>${inlineMd(line)}</p>`);
    }
    closeList();
    return out.join('\n');
  }

  /* ------------------------------------------------------------------ *
   * Knowledge base retrieval (lexical overlap, bigram-aware for Chinese)
   * ------------------------------------------------------------------ */
  function tokenize(text) {
    const s = String(text || '').toLowerCase();
    const tokens = new Set();
    for (const w of s.match(/[a-z0-9]{2,}/g) || []) tokens.add(w);
    const han = s.replace(/[^\u4e00-\u9fa5]/g, '');
    for (let i = 0; i < han.length - 1; i++) tokens.add(han.slice(i, i + 2));
    return tokens;
  }

  function retrieve(query, topK = 3) {
    const q = tokenize(query);
    if (!q.size) return [];
    const scored = [];
    for (const doc of kbDocs) {
      for (const chunk of doc.chunks) {
        const ct = tokenize(chunk);
        let hit = 0;
        for (const t of q) if (ct.has(t)) hit++;
        if (hit > 0) scored.push({ doc: doc.name, chunk, score: hit / Math.sqrt(ct.size + 1) });
      }
    }
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, topK);
  }

  /* ------------------------------------------------------------------ *
   * Model calls
   * ------------------------------------------------------------------ */
  async function streamChat({ messages, system, onDelta, signal }) {
    const c = getCfg();
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        baseUrl: c.baseUrl, apiKey: c.apiKey, apiStyle: c.apiStyle, model: c.model,
        temperature: Number(c.temperature), maxTokens: Number(c.maxTokens), topP: Number(c.topP),
        system, messages, stream: true,
      }),
    });
    if (!res.ok) {
      let msg = `请求失败（HTTP ${res.status}）`;
      try { const j = await res.json(); if (j.error) msg = j.error; } catch { /* ignore */ }
      throw new Error(msg);
    }
    const ctype = res.headers.get('content-type') || '';
    if (ctype.includes('application/json')) {
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      onDelta(data.content || '');
      return data.content || '';
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    let full = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, idx).trim();
        buf = buf.slice(idx + 1);
        if (!line.startsWith('data:')) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        let data;
        try { data = JSON.parse(payload); } catch { continue; }
        if (data.error) throw new Error(data.error.message || '模型返回错误');
        let delta = '';
        if (data.type === 'content_block_delta' && data.delta) delta = data.delta.text || '';
        else if (data.type === 'content_block_start' && data.content_block) delta = data.content_block.text || '';
        else if (data.choices && data.choices[0]?.delta) delta = data.choices[0].delta.content || '';
        if (delta) { full += delta; onDelta(delta, full); }
      }
    }
    return full;
  }

  function demoReplyFor(text, assistant) {
    const t = String(text || '');
    if (/python|脚本|代码|函数|bug|报错|sql|正则/i.test(t)) {
      return '下面是一段可直接运行的示例实现：\n\n```python\ndef clean(rows):\n    seen, out = set(), []\n    for row in rows:\n        key = tuple(sorted(row.items()))\n        if key not in seen:\n            seen.add(key)\n            out.append(row)\n    return out\n```\n\n**思路说明**\n- 用 `set` 记录已出现的行，做到 O(n) 去重\n- 先保留原始顺序，再按需排序，避免副作用\n- 边界情况：空列表、字段缺失时返回空结果而不是抛错\n\n如果你把实际数据结构贴出来，我可以把字段映射补全。';
    }
    if (/标题|小红书|文案|营销|传播|种草|爆款/.test(t)) {
      return '## 传播思路\n\n**核心钩子**\n- 用一个具体场景替代形容词：早八、周会、下午三点\n- 标题控制在 20 字以内，前 8 个字必须出现冲突或结果\n\n### 可直接测试的标题\n1. 下午三点不犯困，我只靠这一瓶\n2. 戒掉奶茶第 7 天，工位抽屉变了样\n3. 配料表只有 5 个词，这瓶咖啡有点狠\n\n### 下一步\n- 挑 2 条做主图标题做 A/B 测试\n- 正文首句重复标题钩子，结尾抛一个问题引导评论';
    }
    if (/翻译|translate|英文|英语/.test(t)) {
      return '**译文**\n\n> ' + (t.length > 60 ? t.slice(0, 60) + '…' : t) + '\n\n**说明**\n- 保留了原文的正式语气与术语\n- 长句已按中文习惯拆分，避免直译腔\n\n如果你需要更口语或更书面的版本，告诉我使用场景即可。';
    }
    const brief = t.length > 48 ? t.slice(0, 48) + '…' : t;
    return `已收到你的需求：**${brief}**\n\n### 我的理解\n- 你希望围绕这个主题得到一份可以直接使用的结构化结果\n- 当前对话由「${assistant.name}」处理，回答会优先给出可执行步骤\n\n### 建议方案\n1. 明确目标与受众，收敛到一个核心问题\n2. 拆成 3-4 个可验证的小步骤，每一步都有交付物\n3. 先做最小版本验证，再根据反馈迭代\n\n### 需要注意\n- 信息不足时先做合理假设，并显式标注\n- 方案落地前确认资源与时间边界\n\n补充一点背景信息，我可以把上面的步骤细化成完整方案。`;
  }

  function typeOutDemo(text, onDelta, ctrl) {
    return (async () => {
      let full = '';
      const step = 3;
      for (let i = 0; i < text.length; i += step) {
        if (ctrl.aborted) break;
        const piece = text.slice(i, i + step);
        full += piece;
        onDelta(piece, full);
        await sleep(text.length > 400 ? 8 : 16);
      }
      return full;
    })();
  }

  /* ------------------------------------------------------------------ *
   * Render
   * ------------------------------------------------------------------ */
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 2200);
  }

  function renderStatus() {
    const pill = $('#statusPill');
    const configured = isConfigured();
    pill.classList.toggle('live', configured);
    pill.querySelector('span').textContent = configured ? `已连接 · ${cfg.model}` : (location.protocol.startsWith('http') ? '演示模式 · 未配置模型' : '演示模式');
    $('#modelChip').textContent = `model: ${cfg.model || '—'}`;
    $('#tempChip').textContent = `temperature ${Number(cfg.temperature).toFixed(1)}`;
    $('#kbCount').textContent = String(kbDocs.reduce((n, d) => n + d.chunks.length, 0));
  }

  function renderSessions() {
    const box = $('#sessionList');
    const sorted = [...sessions].sort((a, b) => b.updated - a.updated);
    box.innerHTML = sorted.map((s) => `
      <div class="session-item ${s.id === currentId && view === 'chat' ? 'active' : ''}" data-id="${s.id}">
        <span class="s-title" title="${esc(s.title)}">${esc(s.title)}</span>
        <button class="s-del" data-del="${s.id}" title="删除">✕</button>
      </div>`).join('') || '<div class="kb-empty">还没有对话</div>';
  }

  function renderTopbar() {
    const s = currentSession();
    $('#chatTitle').textContent = view === 'chat' ? (s?.title || '新对话') : (view === 'agents' ? '助手市场' : '知识库');
    const a = assistantOf(s);
    $('#assistantChip').textContent = a.emoji + ' ' + a.name;
    $('#assistantChip').style.display = view === 'chat' ? '' : 'none';
  }

  function renderMessages() {
    const s = currentSession();
    const box = $('#messages');
    if (!s || !s.messages.length) {
      const a = assistantOf(s);
      box.innerHTML = `
        <div class="welcome">
          <img src="assets/spadaapi-mark.png" class="welcome-mark" alt="spadaapi" />
          <h2>今天想和 <span>Spada Chat</span> 一起完成什么？</h2>
          <p>${esc(a.name)} · 已就绪</p>
          <div class="suggestions">
            <button class="suggestion" data-prompt="帮我拆一个新品上市的 30 天传播节奏"><b>拆解一个上市传播节奏</b><small>传播节奏 · 渠道 · 转化动作</small></button>
            <button class="suggestion" data-prompt="写一段 Python 读取 CSV 并清洗重复行的脚本"><b>写一个数据清洗脚本</b><small>可运行代码 + 关键点解释</small></button>
            <button class="suggestion" data-prompt="把这段产品介绍翻译成地道的英文"><b>翻译一段产品介绍</b><small>保留语气与专业术语</small></button>
            <button class="suggestion" data-prompt="给「零糖冷萃咖啡」写 5 条小红书标题"><b>写 5 条小红书标题</b><small>强钩子 · 20 字以内</small></button>
          </div>
        </div>`;
      return;
    }
    box.innerHTML = s.messages.map((m, i) => {
      const isUser = m.role === 'user';
      const isLast = i === s.messages.length - 1;
      const body = isUser ? `<p style="margin:0">${esc(m.content).replace(/\n/g, '<br>')}</p>` : mdToHtml(m.content || '');
      const cursor = (!isUser && isLast && streaming) ? '<span class="cursor"></span>' : '';
      const actions = !isUser && !streaming ? `<div class="msg-actions"><button data-copy-msg="${i}">复制</button>${isLast ? '<button data-regen="1">重新生成</button>' : ''}</div>` : '';
      return `<div class="msg ${isUser ? 'user' : 'assistant'}">
        <div class="avatar">${isUser ? 'YOU' : esc(assistantOf(s).emoji)}</div>
        <div class="bubble">${body}${cursor}${actions}</div>
      </div>`;
    }).join('');
    box.scrollTop = box.scrollHeight;
  }

  function renderAgents() {
    $('#agentGrid').innerHTML = ASSISTANTS.map((a) => `
      <button class="agent-card" data-agent="${a.id}">
        <div class="agent-ico">${a.emoji}</div>
        <h3>${esc(a.name)}</h3>
        <p>${esc(a.desc)}</p>
        <span class="agent-tag">${esc(a.tag)} →</span>
      </button>`).join('');
  }

  function renderKb() {
    const docsBox = $('#kbDocs');
    docsBox.innerHTML = kbDocs.length ? kbDocs.map((d) => `
      <div class="kb-doc">
        <div class="kb-doc-head">
          <b>${esc(d.name)}</b>
          <span>${d.chunks.length} 段 · ${d.chunks.reduce((n, c) => n + c.length, 0)} 字 <button data-del-kb="${d.id}">删除</button></span>
        </div>
        <p>${esc(d.chunks[0] || '')}</p>
      </div>`).join('') : '<div class="kb-empty">还没有资料，先从左侧添加一段文本或上传文件。</div>';
  }

  function renderAll() {
    $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${view}`));
    $$('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.view === view));
    renderTopbar();
    renderSessions();
    renderStatus();
    if (view === 'chat') renderMessages();
    if (view === 'agents') renderAgents();
    if (view === 'kb') renderKb();
  }

  function switchView(next) {
    view = next;
    renderAll();
  }

  /* ------------------------------------------------------------------ *
   * Chat actions
   * ------------------------------------------------------------------ */
  function newSession(assistantId = 'general', firstPrompt = '') {
    const s = { id: uid(), title: '新对话', assistantId, updated: Date.now(), messages: [] };
    sessions.unshift(s);
    currentId = s.id;
    view = 'chat';
    persist();
    renderAll();
    if (firstPrompt) sendMessage(firstPrompt);
  }

  function gatherSystemPrompt(session) {
    const a = assistantOf(session);
    let sys = cfg.system ? `${cfg.system}\n\n${a.system}` : a.system;
    if (kbHits.length) {
      sys += '\n\n以下是知识库中检索到的资料片段，请优先依据这些资料回答，并在引用时标明来源：\n' +
        kbHits.map((h, i) => `[${i + 1}]（${h.doc}）${h.chunk}`).join('\n');
    }
    return sys;
  }

  async function sendMessage(presetText, isRegen = false) {
    if (streaming) return;
    const input = $('#input');
    let session = currentSession();
    let text = (presetText ?? input.value).trim();
    if (isRegen) {
      const lastUser = [...(session?.messages || [])].reverse().find((m) => m.role === 'user');
      if (!lastUser) return;
      text = lastUser.content;
    }
    if (!text) return;
    if (!session) { newSession(); session = currentSession(); }
    if (!isRegen) {
      if (session.messages.length === 0) session.title = text.slice(0, 18);
      session.messages.push({ role: 'user', content: text });
      if (!presetText) input.value = '';
      autoSizeInput();
    }
    session.updated = Date.now();

    kbHits = retrieve(text);
    const kbTag = $('#kbHit');
    if (kbHits.length && kbDocs.length) { kbTag.hidden = false; kbTag.querySelector('b').textContent = String(kbHits.length); }
    else kbTag.hidden = true;

    const assistantMsg = { role: 'assistant', content: '' };
    session.messages.push(assistantMsg);
    streaming = true;
    abortCtrl = new AbortController();
    setSendState(true);
    renderAll();
    const msgBox = $('#messages');

    const paint = () => {
      const bubbles = $$('.msg.assistant .bubble', msgBox);
      const bubble = bubbles[bubbles.length - 1];
      if (bubble) {
        bubble.innerHTML = mdToHtml(assistantMsg.content) + '<span class="cursor"></span>';
        msgBox.scrollTop = msgBox.scrollHeight;
      }
    };

    try {
      const history = session.messages.slice(0, -1).map((m) => ({ role: m.role, content: m.content }));
      if (isConfigured()) {
        await streamChat({
          messages: history,
          system: gatherSystemPrompt(session),
          signal: abortCtrl.signal,
          onDelta: (delta) => { assistantMsg.content += delta; paint(); },
        });
      } else {
        await typeOutDemo(demoReplyFor(text, assistantOf(session)), (delta) => { assistantMsg.content += delta; paint(); }, abortCtrl);
      }
    } catch (err) {
      if (err.name === 'AbortError') {
        if (!assistantMsg.content) assistantMsg.content = '_（已停止生成）_';
      } else {
        assistantMsg.content = `**请求失败**\n\n\`${err.message}\`\n\n请检查「接口与模型」中的 Base URL、API Key、协议格式与模型名称后重试。`;
      }
    } finally {
      streaming = false;
      abortCtrl = null;
      session.updated = Date.now();
      persist();
      setSendState(false);
      renderAll();
    }
  }

  function setSendState(active) {
    const btn = $('#btnSend');
    btn.classList.toggle('stop', active);
    btn.innerHTML = active
      ? '<svg viewBox="0 0 24 24" width="16" height="16"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>'
      : '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4 12 20 4l-5 16-4-6-7-2Z" fill="currentColor"/></svg>';
    btn.title = active ? '停止生成' : '发送';
  }

  function autoSizeInput() {
    const el = $('#input');
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 180) + 'px';
  }

  /* ------------------------------------------------------------------ *
   * Settings modal
   * ------------------------------------------------------------------ */
  function openSettings() {
    $('#cfgBaseUrl').value = cfg.baseUrl || '';
    $('#cfgApiStyle').value = cfg.apiStyle || 'openai';
    $('#cfgApiKey').value = cfg.apiKey || '';
    $('#cfgModel').value = cfg.model || '';
    $('#cfgTemperature').value = cfg.temperature;
    $('#cfgTopP').value = cfg.topP;
    $('#cfgMaxTokens').value = cfg.maxTokens;
    $('#cfgSystem').value = cfg.system || '';
    $('#lblTemp').textContent = Number(cfg.temperature).toFixed(1);
    $('#lblTopP').textContent = Number(cfg.topP).toFixed(2).replace(/0$/, '');
    $('#settingsMsg').textContent = ''; $('#settingsMsg').className = 'modal-msg';
    $('#settingsModal').hidden = false;
  }
  function closeSettings() { $('#settingsModal').hidden = true; }

  function readSettingsForm() {
    return {
      baseUrl: $('#cfgBaseUrl').value.trim(),
      apiStyle: $('#cfgApiStyle').value,
      apiKey: $('#cfgApiKey').value.trim(),
      model: $('#cfgModel').value.trim(),
      temperature: Number($('#cfgTemperature').value),
      topP: Number($('#cfgTopP').value),
      maxTokens: Number($('#cfgMaxTokens').value) || 2048,
      system: $('#cfgSystem').value.trim(),
    };
  }

  async function fetchModels() {
    const f = readSettingsForm();
    const msg = $('#settingsMsg');
    msg.textContent = '正在拉取模型列表…'; msg.className = 'modal-msg';
    try {
      const res = await fetch('/api/models', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ baseUrl: f.baseUrl, apiKey: f.apiKey, apiStyle: f.apiStyle }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      const dl = $('#modelList');
      dl.innerHTML = (data.models || []).map((m) => `<option value="${esc(m)}"></option>`).join('');
      if (data.models && data.models.length && !$('#cfgModel').value) $('#cfgModel').value = data.models[0];
      msg.textContent = `已获取 ${data.models.length} 个模型，可从输入框下拉选择`; msg.className = 'modal-msg ok';
    } catch (err) {
      msg.textContent = `拉取失败：${err.message}`; msg.className = 'modal-msg err';
    }
  }

  async function testConnection() {
    const f = readSettingsForm();
    const msg = $('#settingsMsg');
    msg.textContent = '正在测试连接…'; msg.className = 'modal-msg';
    try {
      const res = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, messages: [{ role: 'user', content: 'ping' }], maxTokens: 16, temperature: 0, stream: false }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      msg.textContent = `连接成功：模型返回「${String(data.content || '').slice(0, 40) || 'OK'}」`; msg.className = 'modal-msg ok';
    } catch (err) {
      msg.textContent = `连接失败：${err.message}`; msg.className = 'modal-msg err';
    }
  }

  function saveSettings() {
    cfg = { ...cfg, ...readSettingsForm() };
    saveJSON(LS.settings, cfg);
    closeSettings();
    renderAll();
    toast(isConfigured() ? '设置已保存，开始使用真实模型' : '设置已保存');
  }

  /* ------------------------------------------------------------------ *
   * Events
   * ------------------------------------------------------------------ */
  function bindEvents() {
    $('#btnNew').addEventListener('click', () => newSession('general'));
    $('#btnOpenSettings').addEventListener('click', openSettings);
    $('#btnTopSettings').addEventListener('click', openSettings);
    $('#btnCloseSettings').addEventListener('click', closeSettings);
    $('#settingsModal').addEventListener('click', (e) => { if (e.target.id === 'settingsModal') closeSettings(); });
    $('#btnSaveCfg').addEventListener('click', saveSettings);
    $('#btnFetchModels').addEventListener('click', fetchModels);
    $('#btnTestConn').addEventListener('click', testConnection);
    $('#btnResetCfg').addEventListener('click', () => {
      cfg = { ...DEFAULT_CFG, ...(serverCfg.defaultBaseUrl ? { baseUrl: serverCfg.defaultBaseUrl } : {}), ...(serverCfg.defaultModel ? { model: serverCfg.defaultModel } : {}) };
      localStorage.removeItem(LS.settings);
      openSettings();
      renderAll();
      toast('已恢复默认');
    });
    $('#cfgTemperature').addEventListener('input', (e) => { $('#lblTemp').textContent = Number(e.target.value).toFixed(1); });
    $('#cfgTopP').addEventListener('input', (e) => { $('#lblTopP').textContent = Number(e.target.value).toFixed(2).replace(/0$/, ''); });

    $('#nav').addEventListener('click', (e) => {
      const btn = e.target.closest('.nav-item');
      if (btn) switchView(btn.dataset.view);
    });

    $('#sessionList').addEventListener('click', (e) => {
      const del = e.target.closest('[data-del]');
      if (del) {
        e.stopPropagation();
        const id = del.dataset.del;
        sessions = sessions.filter((s) => s.id !== id);
        if (currentId === id) currentId = sessions[0]?.id || null;
        if (!sessions.length) { sessions = []; currentId = null; newSession('general'); return; }
        persist(); renderAll();
        return;
      }
      const item = e.target.closest('.session-item');
      if (item) {
        currentId = item.dataset.id;
        view = 'chat';
        renderAll();
      }
    });
    $('#sessionList').addEventListener('dblclick', (e) => {
      const item = e.target.closest('.session-item');
      if (!item) return;
      const s = sessions.find((x) => x.id === item.dataset.id);
      if (!s) return;
      const name = prompt('重命名对话', s.title);
      if (name && name.trim()) { s.title = name.trim(); persist(); renderAll(); }
    });

    $('#messages').addEventListener('click', (e) => {
      const copyBtn = e.target.closest('[data-copy]');
      if (copyBtn) {
        const code = copyBtn.closest('.code-block').querySelector('code').textContent;
        navigator.clipboard?.writeText(code).then(() => toast('代码已复制')).catch(() => {});
        return;
      }
      const copyMsg = e.target.closest('[data-copy-msg]');
      if (copyMsg) {
        const s = currentSession();
        const msg = s.messages[Number(copyMsg.dataset.copyMsg)];
        navigator.clipboard?.writeText(msg.content).then(() => toast('已复制')).catch(() => {});
        return;
      }
      const regen = e.target.closest('[data-regen]');
      if (regen && !streaming) {
        const s = currentSession();
        const lastUser = [...s.messages].reverse().find((m) => m.role === 'user');
        if (!lastUser) return;
        s.messages.pop();
        streaming = false;
        sendMessage(undefined, true);
        return;
      }
      const sug = e.target.closest('.suggestion');
      if (sug) sendMessage(sug.dataset.prompt);
    });

    $('#agentGrid').addEventListener('click', (e) => {
      const card = e.target.closest('[data-agent]');
      if (card) newSession(card.dataset.agent);
    });

    $('#kbAdd').addEventListener('click', () => {
      const name = $('#kbName').value.trim() || '未命名资料';
      const text = $('#kbText').value.trim();
      if (!text) { toast('请先粘贴或上传文本内容'); return; }
      addKbDoc(name, text);
    });
    $('#kbFile').addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        $('#kbName').value = file.name.replace(/\.[^.]+$/, '');
        $('#kbText').value = String(reader.result || '');
        toast(`已读取 ${file.name}`);
      };
      reader.readAsText(file);
      e.target.value = '';
    });
    $('#kbDocs').addEventListener('click', (e) => {
      const del = e.target.closest('[data-del-kb]');
      if (!del) return;
      kbDocs = kbDocs.filter((d) => d.id !== del.dataset.delKb);
      persist(); renderAll();
    });

    $('#btnSend').addEventListener('click', () => {
      if (streaming) { abortCtrl?.abort(); return; }
      sendMessage();
    });
    $('#input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        sendMessage();
      }
    });
    $('#input').addEventListener('input', autoSizeInput);

    $('#btnExport').addEventListener('click', () => {
      const s = currentSession();
      if (!s || !s.messages.length) { toast('当前对话为空'); return; }
      const md = `# ${s.title}\n\n` + s.messages.map((m) => `## ${m.role === 'user' ? '用户' : assistantOf(s).name}\n\n${m.content}`).join('\n\n');
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${s.title}.md`;
      a.click();
      URL.revokeObjectURL(a.href);
    });

    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSettings(); });
  }

  function addKbDoc(name, text) {
    const clean = text.replace(/\r\n/g, '\n').trim();
    const size = 520;
    const chunks = [];
    for (let i = 0; i < clean.length; i += size) chunks.push(clean.slice(i, i + size));
    kbDocs.unshift({ id: uid(), name, added: Date.now(), chunks });
    persist();
    $('#kbName').value = ''; $('#kbText').value = '';
    renderAll();
    toast(`已索引 ${chunks.length} 个片段`);
  }

  /* ------------------------------------------------------------------ *
   * Boot
   * ------------------------------------------------------------------ */
  async function boot() {
    bindEvents();
    renderAll();
    setSendState(false);
    if (location.protocol.startsWith('http')) {
      try {
        const res = await fetch('/api/config');
        if (res.ok) {
          serverCfg = await res.json();
          if (!hasSettingsSaved()) {
            cfg = {
              ...cfg,
              baseUrl: serverCfg.defaultBaseUrl || cfg.baseUrl,
              model: serverCfg.defaultModel || cfg.model,
              apiStyle: serverCfg.defaultApiStyle || cfg.apiStyle,
            };
          }
          renderAll();
        }
      } catch { /* keep demo mode */ }
    }
  }

  boot();
})();
