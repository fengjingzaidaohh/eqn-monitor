const express = require('express');
const axios = require('axios');
const app = express();
const PORT = process.env.PORT || 10000;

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

// 两个SPT，同时推送
const SPT_LIST = [
  "SPT_S5zJehBYa32q0yhW9sxRpwoXNne1",
  "SPT_m2DdU6QMetSYkzlvKSZCoasyTE22"
];

async function pushMsg(item) {
  const title = "【方程式快讯】";
  const desp = `${item.zh}
频道：${item.channels.join(',')}
币种：${item.coins.join(',')}
时间：${item.time}`;

  for (const spt of SPT_LIST) {
    const pushUrl = `https://push.ft07.com/send/${spt}.send`;
    try {
      await axios.post(pushUrl, {
        title: title,
        desp: desp
      });
      console.log("✅ 推送成功，spt:", spt, "no:", item.no);
    } catch (e) {
      console.error("❌ 推送失败 spt:", spt, e.response?.data || e.message);
    }
  }
  sentSet.add(item.no);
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
