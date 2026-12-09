"use strict";
const {execFile} = require("node:child_process");
const {host,webPort,server} = require("./transfer.cjs");

const url="http://"+host+":"+webPort+"/";
const helper=server();

function openBrowser() {
  console.log("Open TAC Designs at "+url);
  const options={
    darwin:["/usr/bin/open",[url]],
    win32:["rundll32.exe",["url.dll,FileProtocolHandler",url]],
    linux:["xdg-open",[url]]
  };
  const opener=options[process.platform];
  if (opener) execFile(opener[0],opener[1],{windowsHide:true},error=>{
    if (error) console.log("Paste the address above into your browser.");
  });
}

helper.once("listening",()=>{
  console.log("TAC Designs is running. Leave this window open while you work.");
  openBrowser();
});
helper.once("error",async error=>{
  if (error.code==="EADDRINUSE") {
    const current=await fetch(url+"health",{signal:AbortSignal.timeout(2000)})
      .then(response=>response.ok?response.json():null)
      .catch(()=>null);
    if (current?.app==="TAC Designs") {
      openBrowser();
      return;
    }
    console.error("The TAC Designs port is in use. Close the other app using port "+webPort+" and try again.");
  } else {
    console.error("TAC Designs could not start: "+error.message);
  }
  process.exitCode=1;
});
helper.listen(webPort,host);
