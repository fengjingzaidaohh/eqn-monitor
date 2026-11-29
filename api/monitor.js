import https from 'https';

// 你的两个SPT
const SPT_LIST = [
  "SPT_m2DdU6QMetSYkzlvKSZCoasyTE22",
  "SPT_S5zJehBYa32q0yhW9sxRpwoXNne1"
];
const blockKeyword = ["马斯克"];
const blockChannel = ["三线交易所"];
const WINDOW = 90 * 1000; // 90秒时间窗口

function httpGet(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, (res) => {
      let buf = '';
      res.on('data', d => buf += d);
      res.on('end', () => {
        try {
          resolve(JSON.parse(buf));
        } catch (e) {
          console.log("原始返回内容：", buf);
          reject(e);
        }
      })
    });
    req.on('error', reject);
    req.end();
  })
}

function isBlockText(text) {
  return blockKeyword.some(k => text.includes(k));
}
function isBlockChannel(channelName) {
  return blockChannel.includes(channelName);
}

async function sendWx(content) {
  for (const spt of SPT_LIST) {
    // 这里用 spt 参数，对应你的SPT
    const url = `https://wxpusher.zjiecode.com/api/send/message?spt=${spt}&content=${encodeURIComponent(content)}`;
    await httpGet(url);
  }
}

export default async function handler(req, res) {
  try {
    const nowTs = Date.now();
    const eqnData = await httpGet("https://api.eqn.news/public/v1/news/?limit=10");
    const list = eqnData.data || [];
    for (const item of list) {
      const msgTs = new Date(item.time).getTime();
      if (nowTs - msgTs > WINDOW) continue;
      if (isBlockChannel(item.channel) || isBlockText(item.zh)) continue;
      const msg = `【方程式快讯-${item.channel}】\n${item.zh}\n来源：${item.source}`;
      await sendWx(msg);
    }
    res.status(200).json({ok:true})
  } catch (err) {
    console.error(err);
    res.status(500).json({ok:false,err:err.message})
  }
}
