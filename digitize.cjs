"use strict";
const {execFile} = require("node:child_process");
const {promisify} = require("node:util");
const {existsSync} = require("node:fs");
const {mkdtemp,readFile,rm,writeFile} = require("node:fs/promises");
const {tmpdir} = require("node:os");
const {join} = require("node:path");
const run = promisify(execFile);
const windows=process.platform==="win32";
const bundled=join(__dirname,"runtime",windows?"zigzag-cli.exe":"zigzag");
const macApp="/Applications/ZigZag.app/Contents/MacOS/zigzag";
const zigzag=process.env.ZIGZAG_BIN ||
  (existsSync(bundled)?bundled:process.platform==="darwin" && existsSync(macApp)?macApp:windows?"zigzag-cli.exe":"zigzag");
const fabrics = {shirt:"knit",hat:"thin-cap",towel:"pile",bag:"standard"};

function designSvg(spec) {
  const {width,height,hoop,shapes,item} = spec ?? {};
  if (!Array.isArray(hoop) || hoop.length!==2 || !hoop.every(n=>Number.isFinite(n) && n>=5 && n<=310) ||
      !Number.isFinite(width) || width<=0 || width>hoop[0] ||
      !Number.isFinite(height) || height<=0 || height>hoop[1] ||
      !Object.hasOwn(fabrics,item) || !Array.isArray(shapes) ||
      shapes.length<1 || shapes.length>12) throw new Error("The artwork or hoop size is invalid.");
  const elements = shapes.map(({path,color,kind,finish="standard"},index)=>{
    if (typeof path!=="string" || path.length>550000 || !/^M[MLZ0-9. ,+-]+$/.test(path) ||
        typeof color!=="string" || !/^#[0-9a-f]{6}$/i.test(color) ||
        !["Picture","Lettering"].includes(kind) || !["standard","raised"].includes(finish) ||
        (kind!=="Lettering" && finish!=="standard")) throw new Error("The artwork could not be prepared.");
    const style=kind==="Lettering"
      ? (finish==="raised"?"satin ul=center+zigzag":"satin ul=center")
      : "fill";
    const name=`layer_${index} ${style} o=${index+1}`
      .replace(/[ =+]/g,char=>"_x"+char.charCodeAt(0).toString(16).toUpperCase()+"_");
    return `<path id="${name}" fill="${color}" fill-rule="evenodd" d="${path}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="${-width/2} ${-height/2} ${width} ${height}">${elements.join("")}</svg>`;
}

async function digitize(spec, checkFile) {
  const source=designSvg(spec);
  const directory=await mkdtemp(join(tmpdir(),"tac-stitches-"));
  try {
    const input=join(directory,"design.svg"), output=join(directory,"design.dst");
    await writeFile(input,source);
    const args=["convert",input,"-o",output,"--hoop",spec.hoop.join("x"),
      "--fabric",fabrics[spec.item],"--min-stitch","0.35","--lock","back:0.4:3"];
    if (spec.item==="hat") args.push("--hat");
    const {stdout,stderr}=await run(zigzag,args,{timeout:16000,maxBuffer:1024*1024,windowsHide:true});
    const file=await readFile(output);
    if (!checkFile(file)) throw new Error("The stitch file could not be verified.");
    const colors=Array.from(`${stdout}\n${stderr}`.matchAll(/^\s*color \d+: (#[a-f\d]{6}),/gmi),match=>match[1]);
    const changes=Number(file.toString("ascii",0,125).match(/\bCO:\s*(\d+)/)?.[1]);
    if (!colors.length || colors.length!==changes+1) throw new Error("The stitch file’s thread order could not be verified.");
    const warnings=Array.from(new Set(`${stdout}\n${stderr}`.split("\n")
      .filter(line=>/^warning:/i.test(line)).map(line=>line.trim().slice(0,160)))).slice(0,5);
    return {file:file.toString("base64"),colors,warnings};
  } catch (error) {
    if (error.code==="ENOENT") throw new Error("The ZigZag digitizer is missing. Extract the full TAC Designs release, or set ZIGZAG_BIN to the ZigZag command-line tool.");
    throw error;
  } finally {
    await rm(directory,{recursive:true,force:true});
  }
}
module.exports={digitize,designSvg};
