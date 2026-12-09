"use strict";
// Ricoma wire framing reference:
// https://github.com/LeineLab/ChromaTransferWeb/blob/main/app/protocol.py
const http = require("node:http");
const net = require("node:net");
const {randomBytes} = require("node:crypto");
const {readFileSync} = require("node:fs");
const {join} = require("node:path");
const {digitize} = require("./digitize.cjs");

const host = "127.0.0.1";
const webPort = 41783;

function isPrivateIpv4(ip) {
  if (typeof ip!=="string" || !net.isIPv4(ip)) return false;
  const [first,second]=ip.split(".").map(Number);
  return first===10 || (first===172 && second>=16 && second<=31) ||
    (first===192 && second===168) || (first===169 && second===254);
}

function machineTarget() {
  let saved={};
  try { saved=JSON.parse(readFileSync(join(__dirname,"ricoma.local.json"),"utf8")); }
  catch (error) {
    if (error.code!=="ENOENT") throw new Error("Check ricoma.local.json. It must contain valid JSON.");
  }
  const address=process.env.TAC_RICOMA_IP || saved.address;
  const wired=process.env.TAC_WIRED_IP || saved.wiredAddress;
  if (!isPrivateIpv4(address)) throw new Error("Set the Ricoma’s private IPv4 address in ricoma.local.json before sending.");
  if (wired && !isPrivateIpv4(wired)) throw new Error("Enter a private IPv4 address for this computer’s wired connection.");
  return {host:address,port:222,...(wired?{localAddress:wired}:{})};
}
const limit = 900000;
const chunkSize = 1024;
let sending = false;
let planning = 0;

function packet(file, number, name) {
  const start = (number - 1) * chunkSize;
  const payload = file.subarray(start, start + chunkSize);
  const header = Buffer.alloc(50);
  header.writeUInt16BE(file.length % 65536,6);
  header.writeUInt16BE(number,10);
  header[12] = start+payload.length === file.length ? 1 : 0;
  header.write(name,13,8,"ascii");
  header.write("dst",21,3,"ascii");
  header.writeUInt16BE(payload.length,29);
  header[32] = (111+number) % 256;
  return Buffer.concat([header,payload]);
}

function sendPacket(target, bytes) {
  return new Promise((resolve,reject) => {
    const socket = net.createConnection(target);
    let greetTimer;
    let sent = false;
    let received = Buffer.alloc(0);
    function finish(error) {
      clearTimeout(greetTimer);
      clearTimeout(deadline);
      socket.destroy();
      if (error) reject(error);
      else resolve();
    }
    function write() {
      if (sent) return;
      clearTimeout(greetTimer);
      sent = true;
      socket.write(bytes);
    }
    const deadline = setTimeout(()=>finish(new Error("The Ricoma timed out.")),10000);
    socket.once("connect",()=>{ greetTimer=setTimeout(write,500); });
    socket.on("data",part=>{
      received=Buffer.concat([received,part]);
      if (!sent && received.length>=6) {
        received=received.subarray(6);
        write();
      }
      if (sent && received.length>=50) finish();
    });
    socket.once("error",finish);
    socket.once("end",()=>finish(new Error("The Ricoma closed the connection before confirming the transfer.")));
  });
}

function verifyDst(file) {
  return file.length>=515 && file.length<=limit && (file.length-512)%3===0 &&
    file.toString("ascii",0,3)==="LA:" &&
    file.subarray(-3).equals(Buffer.from([0,0,243]));
}

async function sendDesign(file, name, target = machineTarget()) {
  if (!verifyDst(file)) throw new Error("The design is not a valid DST file or is too large.");
  const payload = Buffer.from(file);
  payload.write(name.padEnd(16," "),3,16,"ascii");
  const chunks = Math.ceil(payload.length/chunkSize);
  for (let number=1; number<=chunks; number++) {
    await sendPacket(target,packet(payload,number,name));
  }
}

function reply(res, code, value) {
  res.writeHead(code,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
  res.end(JSON.stringify(value));
}

function readDesign(req, maxBytes = limit) {
  return new Promise((resolve,reject) => {
    const chunks=[];
    let length=0;
    req.on("data",chunk=>{
      length+=chunk.length;
      if (length>maxBytes) {
        reject(new Error("This design is too large to send."));
        chunks.length=0;
      } else chunks.push(chunk);
    });
    req.once("end",()=>resolve(Buffer.concat(chunks)));
    req.once("error",reject);
    req.once("aborted",()=>reject(new Error("The browser cancelled the upload.")));
  });
}

function server() {
  return http.createServer(async(req,res)=>{
    if (req.headers.host !== host+":"+webPort) return reply(res,403,{error:"Open TAC Designs using its launcher."});
    if (req.method==="GET" && req.url==="/health") return reply(res,200,{app:"TAC Designs"});
    if (req.method==="GET" && req.url==="/") {
      res.writeHead(200,{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
      return res.end(readFileSync(join(__dirname,"TAC Designs.html")));
    }

    if (req.method==="POST" && req.url==="/digitize") {
      if (req.headers.origin!=="http://"+host+":"+webPort || req.headers["content-type"]!=="application/json") {
        return reply(res,403,{error:"Open TAC Designs using its launcher."});
      }
      if (planning>=3) return reply(res,429,{error:"Another design is being prepared. Try again in a moment."});
      planning++;
      try {
        const spec=JSON.parse((await readDesign(req,2300000)).toString("utf8"));
        const plan=await digitize(spec,verifyDst);
        if (!res.destroyed) reply(res,200,plan);
      } catch (error) {
        const message=error.code || error.killed?"ZigZag could not finish this design. Try a simpler picture or fewer colors.":error.message;
        if (!res.destroyed) reply(res,422,{error:message});
      } finally { planning--; }
      return;
    }
    if (req.method!=="POST" || req.url!=="/send") return reply(res,404,{error:"Page not found."});
    if (req.headers.origin!== "http://"+host+":"+webPort || req.headers["content-type"]!=="application/octet-stream") {
      return reply(res,403,{error:"Use the Save to Machine button in TAC Designs."});
    }
    if (sending) return reply(res,409,{error:"A design is already being sent. Wait for it to finish."});
    sending=true;
    try {
      const file=await readDesign(req);
      if (!verifyDst(file)) return reply(res,400,{error:"This design could not be read as a DST file."});
      const prefix=String(req.headers["x-design-name"] || "").replace(/[^A-Z0-9]/g,"").slice(0,4).padEnd(4,"X");
      const name=prefix+randomBytes(2).toString("hex").toUpperCase();
      const target=machineTarget();
      try {
        await sendDesign(file,name,target);
        reply(res,200,{name:name+".DST"});
      } catch (error) {
        const disconnected=["EADDRNOTAVAIL","ENETUNREACH","EHOSTUNREACH","ECONNREFUSED"].includes(error.code);
        reply(res,502,{error:disconnected
          ?"Plug the Ethernet cable into this computer, turn on the Ricoma, and leave the machine stopped. Then try again."
          :"The Ricoma did not confirm the full transfer. Check the cable and machine, then try again."});
      }
    } catch (error) {
      reply(res,400,{error:error.message});
    } finally {
      sending=false;
    }
  });
}

if (require.main===module) server().listen(webPort,host);
module.exports={packet,sendDesign,server,verifyDst,isPrivateIpv4,host,webPort};
