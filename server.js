const express = require('express');
const WebSocket = require('ws');
const axios = require('axios');
const app = express();
const PORT = process.env.PORT || 10000;

// 你的两个推送令牌
const SPT_LIST = [
  "SPT_S5zJehBYa32q0yhW9sxRpwoXNne1",
  "SPT_m2DdU6QMetSYkzlvKSZCoasyTE22"
];
const sent = new Set();
let ws;
let reconnectTimer;

async function push(msg) {
  const title = "【方程式新闻快讯】";
  const coins = Array.isArray(msg.coins_included) ? msg.coins_included.join('、') : '';
  const desp = `来源：${msg.source_name || '-'}\n标题：${msg.news_title || ''}\n币种：${coins || '-'}\n链接：${msg.url || ''}`;

  for (const spt of SPT_LIST) {
    try {
      await axios.post(`https://push.ft07.com/send/${spt}.send`, { title, desp }, { timeout: 6000 });
      console.log("✅ 推送成功 |", msg.news_title);
    } catch (e) {
      console.error("❌ 推送失败", e.message);
    }
  }
}

function connect() {
  console.log("🔌 连接 wss://api.eqn.news/public/ws");
  ws = new WebSocket("wss://api.eqn.news/public/ws");

  ws.on('open', () => {
    console.log("✅ WS 已连接，等待快讯");
    clearTimeout(reconnectTimer);
  });

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw);
      // 去重键：时间戳+标题，防止重复推送
      const key = `${msg.timestamp}-${msg.news_title}`;
      if (sent.has(key)) return;
      sent.add(key);
      // 防止Set无限膨胀
      if (sent.size > 200) sent.clear();
      push(msg);
    } catch (err) {
      console.error("消息解析失败：", err.message);
    }
  });

  ws.on('close', () => {
    console.log("🔌 WS断开，5s后重连");
    reconnectTimer = setTimeout(connect, 5000);
  });

  ws.on('error', (err) => {
    console.error("WS错误：", err.message);
    ws.close();
  });
}

// 启动连接
connect();

// 保活页面，Render 访问这个地址就知道服务在线
app.get('/', (req, res) => {
  res.send("EquationNews WS 监控正在运行");
});

app.listen(PORT, () => {
  console.log("✅ Web服务监听端口：", PORT);
});
