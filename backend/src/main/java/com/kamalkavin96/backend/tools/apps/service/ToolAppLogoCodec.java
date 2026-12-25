package com.kamalkavin96.backend.tools.apps.service;

import java.awt.AlphaComposite;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.*;
import java.nio.ByteBuffer;
import java.util.*;
import javax.imageio.*;
import javax.imageio.stream.MemoryCacheImageInputStream;

/** Only accept square PNG pixels from the browser's crop editor; re-encode without metadata. */
public final class ToolAppLogoCodec {
    public static final int SIZE=256;
    public static final int MAX_BYTES=512*1024;
    private static final int MAX_BASE64=((MAX_BYTES+2)/3)*4;
    private static final byte[] PNG_SIGNATURE={(byte)0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a};

    private ToolAppLogoCodec(){}
    public static String normalize(String value){
        if(value==null||value.isEmpty()||value.length()>MAX_BASE64)
            throw new IllegalArgumentException("Upload a cropped 256 × 256 PNG logo (maximum 512 KiB).");
        try {
            byte[] bytes=Base64.getDecoder().decode(value);
            if(bytes.length<33||bytes.length>MAX_BYTES||!Arrays.equals(PNG_SIGNATURE,Arrays.copyOf(bytes,8)))
                throw new IllegalArgumentException();
            ByteBuffer header=ByteBuffer.wrap(bytes);
            if(header.getInt(8)!=13||header.getInt(12)!=0x49484452||header.getInt(16)!=SIZE||header.getInt(20)!=SIZE)
                throw new IllegalArgumentException();
            Iterator<ImageReader> readers=ImageIO.getImageReadersByFormatName("PNG");
            if(!readers.hasNext())throw new IllegalStateException("PNG image reader unavailable.");
            ImageReader reader=readers.next();
            BufferedImage image;
            try(var input=new MemoryCacheImageInputStream(new ByteArrayInputStream(bytes))){
                reader.setInput(input,true,true);
                if(reader.getWidth(0)!=SIZE||reader.getHeight(0)!=SIZE)throw new IllegalArgumentException();
                image=reader.read(0);
            }finally{reader.dispose();}
            if(image==null||image.getWidth()!=SIZE||image.getHeight()!=SIZE)throw new IllegalArgumentException();
            BufferedImage normalized=new BufferedImage(SIZE,SIZE,BufferedImage.TYPE_INT_ARGB);
            Graphics2D graphics=normalized.createGraphics();
            try{graphics.setComposite(AlphaComposite.Src);graphics.drawImage(image,0,0,null);}
            finally{graphics.dispose();image.flush();}
            ByteArrayOutputStream out=new ByteArrayOutputStream();
            try{
                if(!ImageIO.write(normalized,"png",out))throw new IllegalStateException("PNG image writer unavailable.");
            }finally{normalized.flush();}
            if(out.size()>MAX_BYTES)throw new IllegalArgumentException();
            return Base64.getEncoder().encodeToString(out.toByteArray());
        }catch(IOException|IllegalArgumentException ex){
            throw new IllegalArgumentException("Invalid logo. Choose an image and apply the 256 × 256 crop.");
        }
    }
}
