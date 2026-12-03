import {expect,test} from "vitest";
import {cleanDocument,safeUrl,videoUrl} from "../lib/content";

test("rejects unsafe links and unapproved iframe hosts",()=>{
  for (const url of ["javascript:alert(1)","//unapproved.example","https://good.example@bad.example","/\\bad.example","data:text/html,test"])expect(safeUrl(url,true)).toBeUndefined();
  expect(videoUrl("https://player.vimeo.com.example/video/123")).toBeUndefined();
  expect(videoUrl("https://player.vimeo.com/video/123")).toBe("https://player.vimeo.com/video/123");
  expect(safeUrl("#source-1",true)).toBe("#source-1");
});

test("filters active attributes, unsafe links and unsupported document nodes",()=>{
  const doc=cleanDocument({type:"doc",content:[{type:"paragraph",attrs:{onClick:"bad"},content:[{type:"text",text:"<script>文字</script>",marks:[{type:"link",attrs:{href:"javascript:alert(1)"}}]}]}]});
  expect(doc.content?.[0].attrs).toBeUndefined();
  expect(doc.content?.[0].content?.[0].marks).toEqual([]);
  expect(()=>cleanDocument({type:"doc",content:[{type:"iframe"}]})).toThrow();
  expect(()=>cleanDocument({type:"doc",content:[{type:"image",attrs:{src:"https://example.com/image.png"}}]})).toThrow();
});
