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
      },
      timeout: 8000
    });
    // 方程式新闻直接返回数组，不是包在data里
    const raw = res.data;
    if (Array.isArray(raw)) return raw;
    return [];
  } catch (e) {
    console.error("拉取新闻失败", e.message);
    return [];
  }
}

const SPT_LIST = [
  "SPT_S5zJehBYa32q0yhW9sxRpwoXNne1",
  "SPT_m2DdU6QMetSYkzlvKSZCoasyTE22"
];

async function pushMsg(item) {
  // 字段容错，防止某个字段不存在报错
  const zh = item.zh || "";
  const channels = Array.isArray(item.channels) ? item.channels.join(',') : "";
  const coins = Array.isArray(item.coins) ? item.coins.join(',') : "";
  const time = item.time || "";
  const no = item.no;

  const title = "【方程式快讯】";
  const desp = `${zh}
频道：${channels}
币种：${coins}
时间：${time}`;

  for (const spt of SPT_LIST) {
    const pushUrl = `https://push.ft07.com/send/${spt}.send`;
    try {
      await axios.post(pushUrl, { title, desp }, { timeout: 6000 });
      console.log("✅ 推送成功，spt:", spt, "no:", no);
    } catch (e) {
      console.error("❌ 推送失败 spt:", spt, e.response?.data || e.message);
    }
  }
  sentSet.add(no);
}

app.get('/', async (req, res) => {
  const list = await fetchNews();
  console.log("本次拿到新闻数量：", list.length);
  if (!Array.isArray(list)) {
    return res.send("ok");
  }
  for (const item of list) {
    if (item.no && !sentSet.has(item.no)) {
      await pushMsg(item);
    }
  }
  res.send("ok");
});

app.listen(PORT, () => {
  console.log("server running on port", PORT);
});
