const https = require('https');
const http = require('http');
const url = require('url');

const SPT_LIST = [
  "SPT_m2DdU6QMetSYkzlvKSZCoasyTE22",
  "SPT_S5zJehBYa32q0yhW9sxRpwoXNne1"
];
const blockKeyword = ["马斯克"];
const blockChannel = ["三线交易所"];
const WINDOW = 90 * 1000;

function httpGet(reqUrl) {
  return new Promise((resolve, reject) => {
    const req = https.get(reqUrl, (res) => {
      let buf = '';
      res.on('data', d => buf += d);
      res.on('end', () => {
        try {
          resolve(JSON.parse(buf));
        } catch (e) {
          resolve(buf);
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
    const pushUrl = `https://wxpusher.zjiecode.com/api/send/message?spt=${spt}&content=${encodeURIComponent(content)}`;
    await httpGet(pushUrl);
  }
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  if(parsedUrl.pathname === '/'){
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
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ok:true}));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ok:false,err:err.message}));
    }
  }else{
    res.writeHead(404);
    res.end("Not Found");
  }
})

const PORT = process.env.PORT || 3000;
server.listen(PORT, ()=>{
  console.log(`server running on port ${PORT}`)
})
