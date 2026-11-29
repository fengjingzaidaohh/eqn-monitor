const express = require('express');
const axios = require('axios');
const app = express();
const PORT = process.env.PORT || 10000;

const SPT_LIST = [
  "SPT_m2DdU6QMetSYkzlvKSZCoasyTE22",
  "SPT_S5zJehBYa32q0yhW9sxRpwoXNne1"
];
const WXPUSH_API = "https://wxpusher.zjiecode.com/api/send/message";
// 缓存已经推送过的id
const sentIds = new Set();

async function fetchNews() {
  try {
    const res = await axios.get("https://eqn.news/api/articles");
    return res.data;
  } catch (e) {
    console.error("拉取新闻失败", e.message);
    return [];
  }
}

async function sendWxMsg(content, spt) {
  try {
    await axios.post(WXPUSH_API, {
      content,
      spt,
      contentType: 1
    });
    console.log("推送成功 spt:", spt);
  } catch (e) {
    console.error("推送失败", e.response?.data || e.message);
  }
}

app.get('/', async (req, res) => {
  const list = await fetchNews();
  console.log("本次拿到新闻数量：", list.length);

  for (const item of list) {
    if (sentIds.has(item.id)) {
      continue;
    }
    // 新消息，执行推送
    const msg = `【EQN快讯】\n${item.title}\n${item.url}`;
    for (const spt of SPT_LIST) {
      await sendWxMsg(msg, spt);
    }
    sentIds.add(item.id);
    console.log("已推送并记录id：", item.id, item.title);
  }
  res.json({ok:true});
});

app.listen(PORT, ()=>{
  console.log("server running on port", PORT);
})
