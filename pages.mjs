// Run from any directory with Node.js. No dependencies or network required.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
const root = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] ? resolve(process.argv[2]) : root;
const target=join(out,out.toLowerCase()===root.toLowerCase()?"standalone.html":"index.html");
function resource(name) {
  let file = root;
  for (const part of name.replace(/^\.\//,"").split("/")) {
    if (!readdirSync(file).includes(part)) throw Error("Missing resource or incorrect case: "+name);
    file=join(file,part);
  }
  return readFileSync(file);
}
const text = name => resource(name).toString("utf8").replace(/^\uFEFF/,"");
const packed = text("eyrdan.js").match(/modelData\s*=\s*"([^"]+)"/)[1];
if (!gunzipSync(Buffer.from(packed,"base64")).equals(resource("eyrdan.glb")))
  throw Error("GLB and embedded model differ");
if (!text("slate.js").includes(resource("slate.png").toString("base64")))
  throw Error("Embedded texture differs from slate.png");
const html = text("index.html")
 .replace(/<link rel="stylesheet" href="([^"]+)"\s*\/?>/g, (_,src)=>{
    const css=text(src).replace(/url\((?:["']?)([^'")]+)["']?\)/g,(_,path)=>{
      if (!path.endsWith(".png")) throw Error("Unexpected CSS resource: "+path);
      return 'url("data:image/png;base64,'+resource(path).toString("base64")+'")';
    });
    return "<style>"+css+"</style>";
 })
 .replace(/<script src="([^"]+)"><\/script>/g,(_,src)=>{
   const code=text(src).replace(/<\/script/gi,"<\\/script");
   return "<script>\n"+code+"\n</script>";
 })
 .replace("</body>",()=> "<!--\n"+text("Three-LICENSE.txt")+"\n--></body>");
mkdirSync(out,{recursive:true});
writeFileSync(target,html);
writeFileSync(join(out,".nojekyll"),"");
console.log(target);
