/** Shared square-crop geometry; independent of React and the canvas. */
export const LOGO_SIZE=256;
export const MAX_LOGO_BYTES=512*1024;
export const MAX_SOURCE_BYTES=16*1024*1024;
export const MAX_SOURCE_PIXELS=36_000_000;
export const MAX_SOURCE_SIDE=8192;
export type CropMode='fill'|'fit';
export type Point={x:number;y:number};
export type CropGeometry={x:number;y:number;width:number;height:number;pan:Point;bounds:Point};

export const clamp=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));
export function cropGeometry(width:number,height:number,mode:CropMode,zoom:number,pan:Point):CropGeometry {
  if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)throw new Error('Invalid image dimensions.');
  const base=mode==='fill'?Math.max(LOGO_SIZE/width,LOGO_SIZE/height):Math.min(LOGO_SIZE/width,LOGO_SIZE/height);
  const scale=base*clamp(Number.isFinite(zoom)?zoom:1,1,4);
  const w=width*scale,h=height*scale;
  const bounds={x:Math.abs(w-LOGO_SIZE)/2,y:Math.abs(h-LOGO_SIZE)/2};
  const position={x:clamp(Number.isFinite(pan.x)?pan.x:0,-bounds.x,bounds.x),y:clamp(Number.isFinite(pan.y)?pan.y:0,-bounds.y,bounds.y)};
  return {x:(LOGO_SIZE-w)/2+position.x,y:(LOGO_SIZE-h)/2+position.y,width:w,height:h,pan:position,bounds};
}
export function canDecodeDimensions(width:number,height:number){
  return Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0&&width<=MAX_SOURCE_SIDE&&height<=MAX_SOURCE_SIDE&&width*height<=MAX_SOURCE_PIXELS;
}
export function drawLogo(canvas:HTMLCanvasElement,image:HTMLImageElement,geometry:CropGeometry){
  const ctx=canvas.getContext('2d');
  if(!ctx)throw new Error('Image editing is unavailable in this browser.');
  ctx.clearRect(0,0,LOGO_SIZE,LOGO_SIZE);
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
  ctx.drawImage(image,geometry.x,geometry.y,geometry.width,geometry.height);
}
export function encodeLogo(canvas:HTMLCanvasElement):string {
  const data=canvas.toDataURL('image/png');
  const prefix='data:image/png;base64,';
  if(!data.startsWith(prefix))throw new Error('Could not create a PNG image.');
  const png=data.slice(prefix.length);
  if(!png||png.length>Math.ceil(MAX_LOGO_BYTES/3)*4)throw new Error('The cropped logo is too large.');
  return png;
}
