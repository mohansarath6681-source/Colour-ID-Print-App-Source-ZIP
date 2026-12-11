const fileInput=document.getElementById('pdfFile'), makeBtn=document.getElementById('make'), statusEl=document.getElementById('status'), download=document.getElementById('download');
pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
let pdfDoc=null, pageCanvases=[];
fileInput.addEventListener('change',async()=>{
  makeBtn.disabled=true;download.hidden=true;pageCanvases=[];
  const f=fileInput.files[0]; if(!f)return;
  if(f.type!=='application/pdf'){statusEl.textContent='कृपया PDF फाइल चुनें।';return;}
  try{
    const bytes=await f.arrayBuffer();pdfDoc=await pdfjsLib.getDocument({data:bytes}).promise;
    if(pdfDoc.numPages<1)throw new Error('PDF में पेज नहीं मिला।');
    for(let n=1;n<=Math.min(2,pdfDoc.numPages);n++){
      const page=await pdfDoc.getPage(n), vp=page.getViewport({scale:1.5});
      const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
      await page.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;pageCanvases.push(c);
      const target=document.getElementById(n===1?'front':'back');target.width=c.width;target.height=c.height;target.getContext('2d').drawImage(c,0,0);
    }
    if(pageCanvases.length===1)document.getElementById('back').getContext('2d').clearRect(0,0,document.getElementById('back').width,document.getElementById('back').height);
    statusEl.textContent=`${pdfDoc.numPages} पेज मिले। पहले दो पेज इस्तेमाल होंगे।`;
    makeBtn.disabled=false;
  }catch(e){statusEl.textContent='PDF पढ़ने में समस्या: '+e.message;}
});
makeBtn.addEventListener('click',async()=>{
  try{
    const w=Number(document.getElementById('cw').value),h=Number(document.getElementById('ch').value);
    if(!(w>0&&h>0&&w<=180&&h<=120))throw new Error('कार्ड साइज सही दर्ज करें।');
    statusEl.textContent='PDF तैयार हो रही है…';
    const {PDFDocument}=PDFLib, out=await PDFDocument.create();
    const page=out.addPage([595.28,841.89]); // A4 points
    const mmToPt=72/25.4, cardW=w*mmToPt, cardH=h*mmToPt, gap=28;
    const x=(595.28-cardW)/2, yTop=841.89-(841.89-(cardH*2+gap))/2-cardH;
    for(let i=0;i<pageCanvases.length;i++){
      const png=await out.embedPng(pageCanvases[i].toDataURL('image/png'));
      const y=i===0?yTop:yTop-cardH-gap;
      page.drawImage(png,{x,y,width:cardW,height:cardH});
    }
    const bytes=await out.save(), blob=new Blob([bytes],{type:'application/pdf'}), url=URL.createObjectURL(blob);
    download.href=url;download.download='ID-card-print-layout-A4.pdf';download.textContent='तैयार PDF डाउनलोड करें';download.hidden=false;
    statusEl.textContent='तैयार। प्रिंट में Actual Size / 100% चुनें।';
  }catch(e){statusEl.textContent=e.message;}
});
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));