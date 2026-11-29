const express = require('express');
const axios = require('axios');
const app = express();
const PORT = process.env.PORT || 10000;

// 存放已经推送过的新闻编号
const sentSet = new Set();

async function fetchNews() {
  try {
    const url = "https://api.eqn.news/public/v1/news?limit=5";
    const res = await axios.get(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      }
    });
    return res.data;
  } catch (e) {
    console.error("拉取新闻失败", e.message);
    return [];
  }
}

// 这里改成你自己的微信推送webhook（例如Server酱）
const PUSH_URL = "在这里填你的推送地址";

async function pushMsg(item) {
  const text = `【方程式快讯】\n${item.zh}\n频道：${item.channels.join(',')}\n币种：${item.coins.join(',')}`;
  try {
    await axios.post(PUSH_URL, {
      text: text
    });
    console.log("已推送并记录id：", item.no);
    sentSet.add(item.no);
  } catch (e) {
    console.error("推送失败", e.message);
  }
}

app.get('/', async (req, res) => {
  const list = await fetchNews();
  console.log("本次拿到新闻数量：", list.length);
  for (const item of list) {
    if (!sentSet.has(item.no)) {
      await pushMsg(item);
    }
  }
  res.send("ok");
});

app.listen(PORT, () => {
  console.log("server running on port", PORT);
});
