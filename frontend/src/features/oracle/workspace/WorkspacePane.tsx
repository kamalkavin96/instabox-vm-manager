import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/** Keep the workspace in the viewport while its internal lists change. */
export default function WorkspacePane({children}:{children:ReactNode}){
  const ref=useRef<HTMLDivElement>(null);
  const [height,setHeight]=useState<number>();
  useLayoutEffect(()=>{
    const el=ref.current;if(!el)return;
    let frame=0;
    const measure=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{
      const viewport=window.visualViewport?.height??window.innerHeight;
      const top=Math.max(0,el.getBoundingClientRect().top);
      const next=Math.max(320,Math.floor(viewport-top-16));
      setHeight(old=>old===next?old:next);
    });};
    measure();
    const observer=new ResizeObserver(measure);if(el.parentElement)observer.observe(el.parentElement);
    window.addEventListener('resize',measure);window.visualViewport?.addEventListener('resize',measure);
    return()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('resize',measure);window.visualViewport?.removeEventListener('resize',measure);};
  },[]);
  return <div ref={ref} style={{overflowAnchor:"none",height:height??'max(320px, calc(100dvh - 230px))'}} className="flex min-w-0 flex-col overflow-hidden">{children}</div>;
}
